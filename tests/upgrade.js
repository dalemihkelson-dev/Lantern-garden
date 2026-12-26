#!/usr/bin/env node
// Warm offline upgrade test for the service worker. No dependencies (Node 22+, Chrome).
// SYNTHETIC: the "old" build is today's files with a rewritten cache version, not real earlier
// release assets. It proves the cache-swap mechanics only; the real prior-release/device check
// stays in DEVICE_TEST_PLAN.md.
// 1. Serve an "old" build (same files, CACHE_VERSION "v-old", marker "old"), install it, play offline.
// 2. Switch the server to the real build, reload online once: the new worker must install, take over
//    and delete the old cache, and the next load must be the new build.
// 3. Go offline again: the new build must load and play from cache.
// Usage: node tests/upgrade.js   (exit 0 = pass)
// Optional: LG_PRIOR_BUILD=/absolute/path/to/previous/build node tests/upgrade.js
// This serves the actual previous assets and cache version before the candidate.
'use strict';
const {spawn} = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PRIOR_ROOT = process.env.LG_PRIOR_BUILD ? fs.realpathSync(process.env.LG_PRIOR_BUILD) : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const NEW_VERSION = (fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = "([^"]+)"/) || [])[1];

const PRIOR_VERSION = PRIOR_ROOT
  ? (fs.readFileSync(path.join(PRIOR_ROOT, 'sw.js'), 'utf8').match(/CACHE_VERSION = "([^"]+)"/) || [])[1]
  : 'v-old';
if (!PRIOR_VERSION || !NEW_VERSION || PRIOR_VERSION === NEW_VERSION) {
  throw new Error('Previous and candidate builds must have distinct cache versions');
}

let failures = 0;
const fail = (where, msg) => { failures++; console.log(`FAIL ${where}: ${msg}`); };
const pass = (where, msg) => console.log(`ok   ${where}: ${msg}`);

// In synthetic mode only, rewrite the old cache version; tag both pages for this test.
let build = 'old';
let originOffline = false;
const activeRoot = () => build === 'old' && PRIOR_ROOT ? PRIOR_ROOT : ROOT;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png'};
function body(file, rel) {
  let buf = fs.readFileSync(file);
  if (rel === 'index.html') buf = Buffer.from(buf.toString('utf8').replace('<head>', `<head><meta name="lg-build" content="${build}">`));
  if (rel === 'sw.js' && build === 'old' && !PRIOR_ROOT) buf = Buffer.from(buf.toString('utf8').replace(/CACHE_VERSION = "[^"]+"/, 'CACHE_VERSION = "v-old"'));
  return buf;
}
const server = http.createServer((req, res) => {
  if (originOffline) { req.socket.destroy(); return; }
  let rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/Lantern-garden\//, '');
  if (rel === '' ) rel = 'index.html';
  const root = activeRoot();
  const file = path.resolve(root, rel);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': TYPES[path.extname(rel)] || 'application/octet-stream', 'Cache-Control': 'no-cache'});
  res.end(body(file, rel));
});

async function main() {
  if (!CHROME) { console.log('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(1); }
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/Lantern-garden/`;
  const port = 9900 + Math.floor(Math.random() * 90);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-upgrade-'));
  const ch = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, 'about:blank'], {stdio: 'ignore'});
  let wsUrl;
  for (let i = 0; i < 75 && !wsUrl; i++) {
    try {
      const list = await new Promise((res, rej) => http.get(`http://127.0.0.1:${port}/json`, r => { let b = ''; r.on('data', d => b += d); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } }); }).on('error', rej));
      wsUrl = (list.find(x => x.type === 'page') || {}).webSocketDebuggerUrl;
    } catch (e) { /* not up yet */ }
    if (!wsUrl) await sleep(200);
  }
  if (!wsUrl) throw new Error('Chrome did not start');
  const sock = new WebSocket(wsUrl);
  await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
  let id = 0; const pend = {}; const errors = [];
  sock.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.text); };
  // Every CDP request is bounded so a broken registration fails the run instead of hanging CI.
  const send = (method, params = {}, ms = 15000) => new Promise((r, j) => { const i = ++id;
    const t = setTimeout(() => { delete pend[i]; j(new Error(`CDP ${method} timed out after ${ms} ms`)); }, ms);
    pend[i] = d => { clearTimeout(t); r(d); }; sock.send(JSON.stringify({id: i, method, params})); });
  const ev = async expr => { const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true}); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result.result.value; };
  const offline = async on => {
    // A service worker can still reach the origin when only its page target is offline.
    originOffline = on;
    await send('Network.emulateNetworkConditions', {offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  };
  const load = async () => { await send('Page.navigate', {url: BASE}); for (let i = 0; i < 50; i++) { await sleep(100); try { if (await ev('!!(window.__lg && document.readyState==="complete")')) return true; } catch (e) {} } return false; };
  const marker = () => ev(`(document.querySelector('meta[name="lg-build"]')||{}).content||''`);
  const plays = (adventure=false) => ev(`(async()=>{
    const L=__lg, S=L.S;
    S.fast=true;
    S.mode='auto';
    S.selected=new Set(['pumpkin']);
    if(${adventure}){
      document.getElementById("menuBtn").click();
      document.getElementById("explore").click();
      if(!L.adventure) return 'wrong mode';
    } else {
      L.startGame();
    }
    const t=Date.now();
    while(S.phase!=='won'){
      if(Date.now()-t>20000) return 'timeout in '+S.phase;
      if(S.phase==='roll') L.roll();
      if(S.phase==='frogs' && S.frogsDone) L.tapPond(S.frogAnswer);
      if(S.phase==='treasure' && S.gemDone) document.querySelector('[data-pick="'+S.gemAnswer+'"]').click();
      if(S.phase==='bloom') L.tapBloom();
      await new Promise(r=>setTimeout(r,5));
    }
    if(${adventure} && document.querySelectorAll('#winStars .find').length!==4) return 'missing discoveries';
    return 'won';
  })()`);
  const caches = () => ev(`caches.keys().then(k=>k.filter(x=>x.startsWith('lantern-garden-')).sort().join(','))`);
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');

  try {
    // 1. old build installed and offline-capable
    await load();
    const ctl = await ev(`Promise.race([navigator.serviceWorker.ready.then(()=>new Promise(r=>{if(navigator.serviceWorker.controller)return r('ok');navigator.serviceWorker.addEventListener('controllerchange',()=>r('ok'))})),
      new Promise(r=>setTimeout(()=>r('timeout'),10000))])`);
    if (ctl !== 'ok') throw new Error('service worker did not take control within 10 s');
    const c1 = await caches();
    c1 === 'lantern-garden-' + PRIOR_VERSION ? pass('install old', 'worker controls the page, cache ' + c1) : fail('install old', 'caches ' + c1);
    await offline(true);
    const okOld = await load(), m1 = okOld ? await marker() : 'did not load';
    m1 === 'old' && (await plays()) === 'won' ? pass('old offline', 'old build loads and plays offline') : fail('old offline', 'marker ' + m1);
    // Store fictional birthday values through the previous build's own controls.
    await ev(`(()=>{
      const el=id=>document.getElementById(id);
      el("menuBtn").click();
      el("cakeBtn").click();
      el("nameIn").value="Firefly";
      el("bdM").value="4";
      el("bdD").value="12";
      el("nameOk").click();
    })()`);
    const saved = await ev("localStorage.getItem('lg.stars')");
    if (!saved) throw new Error('Previous build did not persist its earned star');
    await offline(false);

    // 2. publish the new build; one online visit upgrades
    build = 'new';
    await load();
    let c2 = '';
    for (let i = 0; i < 100; i++) { c2 = await caches(); if (c2 === 'lantern-garden-' + NEW_VERSION) break; await sleep(150); }
    c2 === 'lantern-garden-' + NEW_VERSION ? pass('upgrade', `new worker took over, old cache deleted (${c2})`) : fail('upgrade', 'caches after online visit: ' + c2);
    await load();
    const kept = await ev("localStorage.getItem('lg.stars')");
    kept === saved ? pass('saved stars', 'previous earned stars retained') : fail('saved stars', 'previous stars changed');
    const m2 = await marker();
    m2 === 'new' ? pass('upgrade', 'next load is the new build') : fail('upgrade', 'next load marker ' + m2);

    // 3. new build offline
    await offline(true);
    const okNew = await load(), m3 = okNew ? await marker() : 'did not load';
    m3 === 'new' && (await plays()) === 'won' ? pass('new offline', 'new build loads and plays offline') : fail('new offline', 'marker ' + m3);
    const result = await plays(true);
    result === 'won' ? pass('Adventure offline', 'all four discoveries and victory') : fail('Adventure offline', result);
    // Reload offline to check the game actually reads its shared saves back.
    if (!await load()) throw new Error('Could not reload after both wins');
    const state = await ev('({stars:__lg.S.stars, birthday:[__lg.S.name,__lg.S.bm,__lg.S.bd]})');
    const expected = JSON.parse(saved);
    expected[1] += 2;
    if ([1,2,3].every(level=>state.stars[level]===expected[level]) &&
        JSON.stringify(state.birthday)==='["Firefly",4,12]') {
      pass('shared saves', 'both wins added to prior progress and birthday settings retained');
    } else fail('shared saves', 'progress or birthday settings changed unexpectedly');
    if (errors.length) fail('errors', errors.join(' | '));
  } catch (e) { fail('upgrade test', e.message); }

  try { sock.close(); } catch (e) {} ch.kill(); server.close();
  try { fs.rmSync(dir, {recursive: true, force: true}); } catch (e) {}
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll upgrade checks passed');
  process.exit(failures ? 1 : 0);
}
// Whole-run watchdog: never let CI hang on this test.
setTimeout(() => { console.log('FAIL watchdog: upgrade test exceeded 120 s'); process.exit(1); }, 120000).unref();
main();
