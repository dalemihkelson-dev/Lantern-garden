// Path helper for tools/ci-package.mjs, separate so it can be tested with path.win32 on Linux.
import path from 'node:path';
// Relative path from root to abs with forward slashes on every platform ("" if same, null if outside).
export function posixRelative(root, abs, p = path) {
  const r = p.relative(root, abs);
  if (r === '..' || r.startsWith('..' + p.sep) || p.isAbsolute(r)) return null;
  return r.split(p.sep).join('/');
}
