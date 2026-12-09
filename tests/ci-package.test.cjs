// Negative fixtures for tools/ci-package.mjs: each broken copy of the runtime must fail, the real one must pass.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const TOOL = path.join(ROOT, 'tools', 'ci-package.mjs');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const runtime = [...sw.match(/const FILES\s*=\s*\[([\s\S]*?)\];/)[1].matchAll(/"([^"]+)"/g)]
  .map(x => x[1]).filter(f => f !== './').map(f => f.replace(/^\.\//, '')).concat('sw.js');

function fixture(mutate) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-pkg-'));
  for (const f of runtime) {
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  }
  if (mutate) mutate(dir);
  return dir;
}
function pack(dir) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-out-'));
  const r = spawnSync(process.execPath, [TOOL, out, '--root', dir], { encoding: 'utf8' });
  const zips = fs.readdirSync(out).filter(f => f.endsWith('.zip'));
  return { code: r.status, text: r.stdout + r.stderr, zip: zips[0] && fs.readFileSync(path.join(out, zips[0])) };
}
const edit = (dir, f, fn) => fs.writeFileSync(path.join(dir, f), fn(fs.readFileSync(path.join(dir, f), 'utf8')));
const addToFiles = entry => dir => edit(dir, 'sw.js', s => s.replace('"./index.html"', `"./index.html", ${JSON.stringify(entry)}`));

test('clean copy packages, and twice gives identical bytes', () => {
  const a = pack(fixture()), b = pack(fixture());
  assert.equal(a.code, 0, a.text);
  assert.ok(a.zip && a.zip.equals(b.zip));
});

const bad = {
  'external URL': [d => edit(d, 'index.html', s => s.replace('</body>', '<img src="https://example.com/x.png"></body>')), /external URL/],
  'absolute path in FILES': [addToFiles('/etc/passwd'), /unsafe runtime path/],
  'backslash in FILES': [addToFiles('./icons\\icon-192.png'), /unsafe runtime path/],
  'dot segment in FILES': [addToFiles('./icons/../index.html'), /unsafe runtime path|dot segment/],
  'symlinked ancestor dir': [d => { fs.renameSync(path.join(d, 'icons'), path.join(d, 'real-icons')); fs.symlinkSync('real-icons', path.join(d, 'icons')); }, /symlink in runtime path: icons/],
  'symlinked file': [d => { fs.renameSync(path.join(d, 'favicon.svg'), path.join(d, 'f.svg')); fs.symlinkSync('f.svg', path.join(d, 'favicon.svg')); }, /symlink in runtime path: favicon.svg/],
  'manifest not precached': [d => edit(d, 'sw.js', s => s.replace('"./manifest.webmanifest", ', '')), /manifest.webmanifest is not in sw.js FILES/],
  'manifest JSON null': [d => fs.writeFileSync(path.join(d, 'manifest.webmanifest'), 'null'), /JSON null/],
  'manifest invalid JSON': [d => fs.writeFileSync(path.join(d, 'manifest.webmanifest'), '{'), /invalid JSON/],
  'manifest array': [d => fs.writeFileSync(path.join(d, 'manifest.webmanifest'), '[]'), /not a JSON object/],
  'wrong icon size': [d => fs.copyFileSync(path.join(d, 'icons/icon-192.png'), path.join(d, 'icons/icon-512.png')), /icon-512.png: is 192x192/],
  'missing runtime file': [d => fs.rmSync(path.join(d, 'favicon.svg')), /missing runtime file: favicon.svg/],
};
for (const [name, [mutate, msg]] of Object.entries(bad)) {
  test(`rejects: ${name}`, () => {
    const r = pack(fixture(mutate));
    assert.notEqual(r.code, 0, `should fail:\n${r.text}`);
    assert.match(r.text, msg);
    assert.equal(r.zip, undefined, 'no ZIP on failure');
  });
}

test('posixRelative gives canonical forward-slash paths on Windows and POSIX', async () => {
  const { posixRelative } = await import('../tools/ci-paths.mjs');
  const w = path.win32, p = path.posix;
  assert.equal(posixRelative('C:\\lg', w.resolve('C:\\lg', 'icons/icon-192.png'), w), 'icons/icon-192.png');
  assert.equal(posixRelative('C:\\lg', 'C:\\other\\x.png', w), null);
  assert.equal(posixRelative('C:\\lg', 'D:\\lg\\x.png', w), null);
  assert.equal(posixRelative('/lg', p.resolve('/lg', 'icons/icon-192.png'), p), 'icons/icon-192.png');
  assert.equal(posixRelative('/lg', '/lg/../etc/passwd', p), null);
});

test('--exact fails outside a git checkout (no commit SHA)', () => {
  const dir = fixture();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-out-'));
  const r = spawnSync(process.execPath, [TOOL, out, '--root', dir, '--exact'], { encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /--exact: git commit SHA unavailable/);
});
