// Lantern Garden CI: validate the runtime files, then build a reproducible portable ZIP.
// Node 22+, standard library only. No upload, no deploy, no network.
//
//   node tools/ci-package.mjs <out-dir> [--root <dir>] [--exact]
//
// --root packages another checkout (tests use it for negative fixtures); default is this repo.
// --exact (used by CI) fails if the git SHA is unavailable or runtime files differ from it.
// The runtime file list comes from sw.js FILES (plus sw.js itself), so the package always
// matches what the offline cache serves. Writes to <out-dir>:
//   lantern-garden-<sha7>.zip   portable build (STORE, fixed timestamps, sorted entries)
//   BUILD_INFO.json             commit, cache version, per-file and ZIP sha256, check results
//   summary.md                  short Markdown report (CI appends it to the job summary)
// Exits 1 if any check fails.
import { readFileSync, writeFileSync, mkdirSync, lstatSync, existsSync, realpathSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { crc32, gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { posixRelative } from './ci-paths.mjs';

const rootArg = process.argv.indexOf('--root');
const ROOT = realpathSync(rootArg > 0 ? resolve(process.argv[rootArg + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), '..'));
// Budgets: generous today, so a sudden jump (an accidental embedded asset) fails CI.
const BUDGET = { indexGzip: 40 * 1024, totalRaw: 1024 * 1024, file: 400 * 1024 };
const sha = b => createHash('sha256').update(b).digest('hex');
const problems = [], notes = [];
const fail = m => problems.push(m);

// A runtime path must be a plain relative POSIX path: these same strings become ZIP entry names.
const SAFE_PATH = /^[A-Za-z0-9_-][A-Za-z0-9._-]*(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)*$/;
function pathProblem(rel) {
  if (!SAFE_PATH.test(rel)) return `unsafe runtime path (absolute, backslash, dot segment or odd characters): ${JSON.stringify(rel)}`;
  if (rel.split('/').some(seg => seg === '.' || seg === '..')) return `dot segment in runtime path: ${rel}`;
  return null;
}
function read(rel) {
  const bad = pathProblem(rel);
  if (bad) { fail(bad); return null; }
  const abs = resolve(ROOT, rel);
  if (posixRelative(ROOT, abs) !== rel) { fail(`runtime path is not canonical: ${rel}`); return null; }
  // Every ancestor directory and the file itself must be real (no symlinks).
  const parts = rel.split('/');
  for (let i = 1; i <= parts.length; i++) {
    const p = join(ROOT, ...parts.slice(0, i));
    if (!existsSync(p)) { fail(`missing runtime file: ${rel}`); return null; }
    const st = lstatSync(p);
    if (st.isSymbolicLink()) { fail(`symlink in runtime path: ${parts.slice(0, i).join('/')}`); return null; }
    if (i < parts.length ? !st.isDirectory() : !st.isFile()) { fail(`not a regular file: ${rel}`); return null; }
  }
  return readFileSync(abs);
}

// 1. Runtime list from sw.js
if (!existsSync(join(ROOT, 'sw.js'))) throw Error('sw.js not found in ' + ROOT);
const swText = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const cacheVersion = (swText.match(/CACHE_VERSION\s*=\s*"([^"]+)"/) || [])[1];
if (!cacheVersion) fail('sw.js: CACHE_VERSION not found');
const m = swText.match(/const FILES\s*=\s*\[([\s\S]*?)\];/);
if (!m) throw Error('sw.js: FILES list not found');
const listed = [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
// The release lane precaches "./index.html" without "./" (hosts that 403 folder URLs), so only the file is required.
if (!listed.includes('./index.html')) fail('sw.js FILES should include "./index.html"');
const runtime = [...new Set([...listed.filter(f => f !== './').map(f => f.replace(/^\.\//, '')), 'sw.js'])].sort();
for (const f of runtime) if (/^(tests|tools|\.github)\//.test(f) || f.startsWith('.')) fail(`dev-only path in runtime list: ${f}`);

const files = [];
for (const path of runtime) { const data = read(path); if (data) files.push({ path, data }); }
const get = p => files.find(f => f.path === p)?.data;

// 2. Asset checks
function pngSize(b) {
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47 || b.toString('ascii', 12, 16) !== 'IHDR') return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
const EXTERNAL = /\b(?:https?:)?\/\/(?!www\.w3\.org\/)[a-z0-9.-]+\.[a-z]{2,}/i;
for (const { path, data } of files) {
  if (data.length === 0) fail(`empty file: ${path}`);
  if (data.length > BUDGET.file) fail(`${path} is ${data.length} B (> ${BUDGET.file} B per-file budget)`);
  if (path.endsWith('.png')) {
    const s = pngSize(data);
    if (!s) { fail(`${path}: not a valid PNG`); continue; }
    const want = path.match(/-(\d+)\.png$/);
    if (want && (s[0] !== +want[1] || s[1] !== +want[1])) fail(`${path}: is ${s[0]}x${s[1]}, name says ${want[1]}`);
    if (path.includes('apple-touch') && (s[0] !== 180 || s[1] !== 180)) fail(`${path}: apple-touch-icon should be 180x180, is ${s.join('x')}`);
  }
  if (/\.(svg|html|js|webmanifest|json|css)$/.test(path)) {
    const t = data.toString('utf8');
    if (t.includes('�')) fail(`${path}: not valid UTF-8`);
    // Only the SVG xmlns (w3.org) is allowed; the game makes no network requests.
    const hit = t.match(EXTERNAL);
    if (hit) fail(`${path}: external URL "${hit[0]}" (game must be fully offline)`);
    if (path.endsWith('.svg')) {
      if (!/<svg[\s>]/.test(t) || !/<\/svg>\s*$/.test(t)) fail(`${path}: does not look like a complete SVG`);
      if (/<script|\son\w+\s*=/i.test(t)) fail(`${path}: SVG contains script or event handlers`);
    }
  }
}

// 3. Manifest
// Fail closed: the manifest must be precached, parse, and be a JSON object.
let manifest = null;
const manifestBytes = get('manifest.webmanifest');
if (!runtime.includes('manifest.webmanifest')) fail('manifest.webmanifest is not in sw.js FILES');
else if (manifestBytes) {
  try { manifest = JSON.parse(manifestBytes.toString('utf8')); } catch { fail('manifest.webmanifest: invalid JSON'); }
  if (manifest !== null && (typeof manifest !== 'object' || Array.isArray(manifest))) { fail('manifest.webmanifest: not a JSON object'); manifest = null; }
  else if (manifest === null && !problems.some(p => p.startsWith('manifest.webmanifest'))) fail('manifest.webmanifest: JSON null');
}
if (manifest) {
  if (!Array.isArray(manifest.icons) || !manifest.icons.length) fail('manifest: icons missing or empty');
  if (manifest.start_url !== './' || manifest.scope !== './') fail('manifest: start_url and scope must be "./" (site lives in a subfolder)');
  for (const ic of manifest.icons || []) {
    const d = get(ic.src);
    if (!d) { fail(`manifest icon not in sw.js FILES: ${ic.src}`); continue; }
    const s = pngSize(d), want = (ic.sizes || '').split('x').map(Number);
    if (s && (s[0] !== want[0] || s[1] !== want[1])) fail(`manifest icon ${ic.src}: sizes says ${ic.sizes}, file is ${s.join('x')}`);
  }
  if (!(manifest.icons || []).some(i => (i.purpose || '').includes('maskable'))) fail('manifest: no maskable icon');
}

// 4. index.html references and inline script syntax
const html = get('index.html')?.toString('utf8') ?? '';
for (const [, ref] of html.matchAll(/(?:href|src)="(?!#|data:|javascript:)([^"]+)"/g)) {
  const p = ref.replace(/^\.\//, '').split(/[?#]/)[0];
  if (p && !runtime.includes(p)) fail(`index.html references ${ref}, which is not in sw.js FILES (would break offline)`);
}
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]);
if (!scripts.length) fail('index.html: no inline <script>');
const tmp = join(process.env.RUNNER_TEMP || tmpdir(), `lg-inline-${process.pid}.js`);
writeFileSync(tmp, scripts.join('\n;\n'));
try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); } catch (e) { fail('index.html inline script: syntax error\n' + e.stderr); }

// 5. Size / perf budgets
const total = files.reduce((n, f) => n + f.data.length, 0);
const indexGz = gzipSync(get('index.html') || Buffer.alloc(0), { level: 9 }).length;
if (indexGz > BUDGET.indexGzip) fail(`index.html gzip ${indexGz} B > budget ${BUDGET.indexGzip} B`);
if (total > BUDGET.totalRaw) fail(`runtime total ${total} B > budget ${BUDGET.totalRaw} B`);

// 6. Deterministic ZIP (STORE, DOS time 1980-01-01 00:00, sorted, UTF-8 names)
function zip(entries) {
  const local = [], central = []; let off = 0;
  const names = entries.map(e => e.path);
  if (names.some(n => pathProblem(n)) || new Set(names).size !== names.length || names.join('\n') !== [...names].sort().join('\n'))
    throw Error('ZIP entry names must be unique, sorted, canonical relative paths');
  for (const { path, data } of entries) {
    const name = Buffer.from(path, 'utf8'), crc = crc32(data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6);
    h.writeUInt16LE(0, 10); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(data.length, 22); h.writeUInt16LE(name.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8);
    c.writeUInt16LE(0x21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    local.push(h, name, data); central.push(c, name); off += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...local, cd, end]);
}

// The checked-out commit. With --exact (CI), a missing SHA or changed runtime files fail the build.
const exact = process.argv.includes('--exact');
let commit = 'unknown', dirty = false;
try { commit = execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
try { dirty = execFileSync('git', ['-C', ROOT, 'status', '--porcelain', '--untracked-files=all', '--', ...runtime], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() !== ''; } catch { dirty = commit !== 'unknown'; }
if (exact && !/^[0-9a-f]{40}$/.test(commit)) fail('--exact: git commit SHA unavailable');
if (dirty) (exact ? fail : m => notes.push(m))('runtime files differ from the commit (not an exact-revision build)');

const outDir = resolve(process.argv[2] || 'dist');
mkdirSync(outDir, { recursive: true });
const zipName = `lantern-garden-${commit.slice(0, 7)}.zip`;
const info = {
  game: 'lantern-garden', commit, dirty, cacheVersion, builtBy: process.env.GITHUB_RUN_ID ? `actions run ${process.env.GITHUB_RUN_ID}` : 'local',
  zip: null, files: files.map(f => ({ path: f.path, bytes: f.data.length, sha256: sha(f.data) })),
  budgets: { indexGzip: [indexGz, BUDGET.indexGzip], totalRaw: [total, BUDGET.totalRaw] },
  problems, notes,
};
if (!problems.length) {
  const z = zip(files);
  writeFileSync(join(outDir, zipName), z);
  info.zip = { name: zipName, bytes: z.length, sha256: sha(z) };
}
writeFileSync(join(outDir, 'BUILD_INFO.json'), JSON.stringify(info, null, 2) + '\n');

const md = [
  `### Lantern Garden package ${problems.length ? '❌ FAILED' : '✅ OK'}`,
  '',
  `- Commit: \`${commit}\`${dirty ? ' (dirty)' : ''}`,
  `- Cache version: \`${cacheVersion}\``,
  info.zip ? `- ZIP: \`${zipName}\`, ${info.zip.bytes} B, sha256 \`${info.zip.sha256}\`` : '- ZIP: not built (checks failed)',
  `- Runtime files: ${files.length} (from sw.js FILES), ${total} B total; index.html gzip ${indexGz} B of ${BUDGET.indexGzip} B budget`,
  ...problems.map(p => `- ❌ ${p}`),
  ...notes.map(n => `- ℹ️ ${n}`),
  '',
].join('\n');
writeFileSync(join(outDir, 'summary.md'), md);
console.log(md);
process.exit(problems.length ? 1 : 0);
