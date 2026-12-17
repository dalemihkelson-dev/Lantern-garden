// CI guard: if a change touches any file the service worker caches (FILES in sw.js), CACHE_VERSION must differ
// from the base branch's, or installed players keep the old game. Usage: node tools/cache-bump-check.mjs <base-ref>
// Exit 0 = fine (or nothing cached changed), 1 = bump missing. Reads git only; no network.
import { execFileSync } from 'node:child_process';

const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
export const versionOf = sw => (sw.match(/const CACHE_VERSION = "([^"]+)";/) || [])[1] || null;
export const cachedFiles = sw => {
  const m = sw.match(/const FILES = \[([^\]]*)\]/);
  if (!m) return null;
  return [...m[1].matchAll(/"\.\/([^"]*)"/g)].map(x => x[1] || 'index.html').concat('sw.js');
};
// Pure decision, tested in tests/cache-bump.test.cjs.
export function decide(changed, baseSw, headSw) {
  const files = cachedFiles(headSw);
  if (!files) return { ok: false, why: 'sw.js: FILES list not found' };
  const hit = changed.filter(f => files.includes(f) && f !== 'sw.js');
  if (!hit.length) return { ok: true, why: 'no cached game file changed' };
  const a = versionOf(baseSw), b = versionOf(headSw);
  if (!b) return { ok: false, why: 'sw.js: CACHE_VERSION not found' };
  if (a === b) return { ok: false, why: `cached files changed (${hit.join(', ')}) but CACHE_VERSION is still "${b}": bump it in sw.js` };
  return { ok: true, why: `CACHE_VERSION "${a}" -> "${b}" for ${hit.join(', ')}` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const base = process.argv[2];
  if (!base || !/^[A-Za-z0-9._\/-]{1,100}$/.test(base)) { console.error('usage: cache-bump-check.mjs <base-ref>'); process.exit(2); }
  const changed = git('diff', '--name-only', base, 'HEAD').split('\n').filter(Boolean);
  const r = decide(changed, git('show', `${base}:sw.js`), git('show', 'HEAD:sw.js'));
  console.log((r.ok ? 'Cache version check: ok, ' : 'Cache version check: FAILED, ') + r.why);
  process.exit(r.ok ? 0 : 1);
}
