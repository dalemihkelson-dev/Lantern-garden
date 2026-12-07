// Regression: the game must cache and reload when the host serves files but
// answers HTTP 403 for directory requests. No external host is contacted.
'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const PREFIX = '/qa/game/';
const CHROME = process.env.CHROME || [
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(existsSync);
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const until = async (label, check, timeout = 10000) => {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await sleep(100);
  }
  throw Error(label + ' (timed out)');
};
const localFetch = url => fetch(url, { signal: AbortSignal.timeout(1000) });

async function main() {
  assert.ok(CHROME, 'Chrome is required for file-host QA; set CHROME');
  const { collect } = await import('../tools/build-itch.mjs');
  const files = new Map(collect().map(entry => [entry.path, entry.data]));
  let offline = false;
  const server = http.createServer((req, res) => {
    if (offline) { req.socket.destroy(); return; }
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (!pathname.startsWith(PREFIX)) { res.writeHead(404).end(); return; }
    if (pathname.endsWith('/')) { res.writeHead(403).end(); return; }
    const file = pathname.slice(PREFIX.length);
    const type = MIME[path.extname(file)], data = files.get(file);
    if (!type || !data) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(data);
  });
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'lg-file-host-'));
  let chrome, exited, ws, launchError;
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const folder = 'http://127.0.0.1:' + server.address().port + PREFIX;
    const manifest = await (await localFetch(folder + 'manifest.webmanifest')).json();
    assert.equal(manifest.start_url, './index.html', 'the packaged launch URL must name the entry file');
    const page = new URL(manifest.start_url, folder).href;
    assert.equal((await localFetch(folder)).status, 403, 'fixture must reject the directory URL');

    chrome = spawn(CHROME, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
      '--disable-background-networking', '--remote-debugging-port=0',
      '--remote-debugging-address=127.0.0.1', '--user-data-dir=' + profile, 'about:blank',
    ], { stdio: 'ignore' });
    exited = new Promise(resolve => {
      chrome.once('exit', resolve);
      chrome.once('error', error => { launchError = error; resolve(); });
    });
    let tab;
    await until('Chrome debugging target was not available', async () => {
      if (launchError) throw launchError;
      if (chrome.exitCode !== null) throw Error('Chrome exited before QA could start');
      try {
        const port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
        const targets = await (await localFetch('http://127.0.0.1:' + port + '/json/list')).json();
        tab = targets.find(x => x.type === 'page')?.webSocketDebuggerUrl;
      } catch { /* Chrome is still starting. */ }
      return tab;
    });
    ws = new WebSocket(tab);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Chrome WebSocket did not open')), 3000);
      ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(timer); reject(Error('Chrome WebSocket failed')); }, { once: true });
    });
    let id = 0;
    const pending = new Map();
    ws.addEventListener('message', ({ data }) => {
      const m = JSON.parse(data);
      pending.get(m.id)?.(m);
    });
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const token = ++id;
      const timer = setTimeout(() => { pending.delete(token); reject(Error('Chrome timed out: ' + method)); }, 3000);
      pending.set(token, m => {
        clearTimeout(timer); pending.delete(token);
        if (m.error) reject(Error(method + ': ' + m.error.message)); else resolve(m.result);
      });
      ws.send(JSON.stringify({ id: token, method, params }));
    });
    const evalPage = async expression => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw Error(r.exceptionDetails.text);
      return r.result.value;
    };
    const loaded = 'location.href === ' + JSON.stringify(page) +
      ' && document.readyState === "complete" && typeof window.__lg?.startGame === "function"';
    const tryPage = async expression => {
      try { return await evalPage(expression); }
      catch (error) { if (/context|navigat/i.test(error.message)) return false; throw error; }
    };

    await send('Page.navigate', { url: page });
    await until('The explicit entry file did not load', () => tryPage(loaded));
    await until('Service worker did not install while the directory returned 403',
      () => tryPage('navigator.serviceWorker.controller?.scriptURL === ' + JSON.stringify(folder + 'sw.js')));
    const cacheName = await evalPage('caches.keys().then(keys => keys.find(k => k.startsWith("lantern-garden-")))');
    assert.ok(cacheName, 'an app cache should exist');
    assert.equal(await evalPage('caches.match(location.href, {cacheName:' + JSON.stringify(cacheName) +
      '}).then(r => r?.ok === true)'), true, 'app cache must contain the exact index.html request');

    await evalPage('window.__qaPreviousDocument = true');
    offline = true;
    await send('Page.navigate', { url: page });
    await until('The game did not load a new document from the offline cache',
      () => tryPage('!window.__qaPreviousDocument && (' + loaded + ')'));
    console.log('PASS: folder 403, service worker active, index.html cached, game loaded offline');
  } finally {
    if (ws && ws.readyState < 2) ws.close();
    if (chrome) chrome.kill();
    if (exited) await Promise.race([exited, sleep(1000)]);
    server.closeAllConnections();
    server.close();
    await fs.rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}
main().catch(error => { console.error('FAIL: ' + error.message); process.exitCode = 1; });
