'use strict';
// tools/cache-bump-check.mjs: a change to a cached file needs a new CACHE_VERSION in sw.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const sw = v => `const CACHE_VERSION = "${v}";\nconst FILES = ["./", "./index.html", "./manifest.webmanifest",\n  "./icons/icon-192.png"];\n`;

test('cache bump rule', async () => {
  const { decide, cachedFiles } = await import('../tools/cache-bump-check.mjs');
  assert.ok(cachedFiles(sw('v1')).includes('index.html'));
  assert.strictEqual(decide(['index.html'], sw('v1'), sw('v1')).ok, false);
  assert.strictEqual(decide(['index.html'], sw('v1'), sw('v2')).ok, true);
  assert.strictEqual(decide(['icons/icon-192.png'], sw('v1'), sw('v1')).ok, false);
  assert.strictEqual(decide(['README.md', 'tests/run.js'], sw('v1'), sw('v1')).ok, true);
  assert.strictEqual(decide(['sw.js'], sw('v1'), sw('v1')).ok, true);
  assert.strictEqual(decide(['index.html'], sw('v1'), 'nothing').ok, false);
});

test('the real sw.js parses', async () => {
  const { cachedFiles, versionOf } = await import('../tools/cache-bump-check.mjs');
  const real = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(versionOf(real));
  assert.ok(cachedFiles(real).includes('index.html'));
});
