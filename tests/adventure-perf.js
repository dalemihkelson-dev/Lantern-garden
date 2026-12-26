#!/usr/bin/env node
// 8x slow-phone frame check for the Adventure count-the-frogs mini-game. No dependencies.
// Usage: node tests/adventure-perf.js [--rate 8] [--json]
// Same budgets as tests/perf.js on the slow-phone branch (p95 < 50ms, long frames < 10%, busy < 50%),
// measured while the pond is open: frogs appearing, a short idle, a gentle miss, then the correct tap.
// Headless Chrome rasterises without a GPU, so the numbers are a pessimistic main-thread check.
'use strict';
const {spawn} = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html') + '?play=adventure&seed=1';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const RATE = +arg('rate', 8);
const JSON_OUT = process.argv.includes('--json');
const BUDGET = {p95: 50, longPct: 10, busy: 50};

async function launch() {
  const port = 9300 + Math.floor(Math.random() * 600);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-adv-perf-'));
  const ch = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], {stdio: 'ignore'});
  for (let i = 0; i < 75; i++) {
    try {
      const list = await new Promise((res, rej) => http.get(`http://127.0.0.1:${port}/json`, r => {
        let b = ''; r.on('data', d => b += d); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
      }).on('error', rej));
      const pg = list.find(x => x.type === 'page');
      if (pg) return {ch, ws: pg.webSocketDebuggerUrl, dir, send: null, ev: null};
    } catch (e) { /* not up yet */ }
    await sleep(200);
  }
  ch.kill(); throw new Error('Chrome did not start');
}

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };

async function main() {
  if (!CHROME) { console.log('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(1); }
  if (typeof WebSocket === 'undefined') { console.log('Node 22+ required (global WebSocket)'); process.exit(1); }
  const {ch, ws, dir} = await launch();
  const sock = new WebSocket(ws);
  await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
  let id = 0; const pend = {}; const errors = [];
  sock.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; sock.send(JSON.stringify({id: i, method, params})); });
  const ev = async expr => {
    const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true});
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result.result.value;
  };
  const metrics = async () => { const r = await send('Performance.getMetrics'); const o = {}; r.result.metrics.forEach(m => o[m.name] = m.value); return o; };
  try {
    await send('Runtime.enable'); await send('Page.enable'); await send('Performance.enable');
    await send('Emulation.setDeviceMetricsOverride', {width: 360, height: 740, deviceScaleFactor: 1, mobile: true});
    await send('Page.navigate', {url: URL}); await sleep(800);
    await send('Emulation.setCPUThrottlingRate', {rate: RATE});
    await ev(`window.__fr={on:false,d:[],last:0};(function f(t){const r=window.__fr;if(r.on&&r.last)r.d.push(t-r.last);r.last=t;requestAnimationFrame(f)})(0);0`);
    const m0 = await metrics();
    await ev(`__fr.on=true;__fr.last=0;0`);
    await ev(`(async()=>{const L=__lg,S=L.S;
      if(!L.adventure) throw new Error('adventure flag off');
      S.fast=false; S.mode='tap'; S.level=1; S.muted=true; S.selected=new Set(['pumpkin']);
      L.startGame();
      const until=(c,ms)=>{const t0=Date.now();return new Promise((res,rej)=>{const k=()=>{if(c())return res();if(Date.now()-t0>ms)return rej(new Error('timeout '+S.phase));setTimeout(k,30)};k();});};
      await until(()=>S.phase==='roll', 15000);
      S.players[0].pos=5; L.placeAll(true); L.roll(1);
      await until(()=>S.phase==='tap', 15000); L.tapStep();
      await until(()=>S.phase==='frogs' && document.getElementById('pondChoices').classList.contains('on'), 20000);
      await new Promise(r=>setTimeout(r,2000));
      L.tapPond(1);
      await new Promise(r=>setTimeout(r,400));
      L.tapPond(S.frogAnswer);
      await until(()=>S.phase==='roll' || S.phase==='wait', 15000);
      if(!S.frogWon) throw new Error('mini-game did not finish positively');
    })()`);
    await ev('__fr.on=false;0');
    const m1 = await metrics();
    const d = await ev('__fr.d.slice(1)');
    if (errors.length) throw new Error('JS errors: ' + errors.join(' | '));
    const frames = d.length;
    const p95 = pct(d, .95);
    const max = Math.max(0, ...d);
    const long = d.filter(x => x > 50).length;
    const longPct = frames ? 100 * long / frames : 0;
    const task = m1.TaskDuration - m0.TaskDuration;
    const script = m1.ScriptDuration - m0.ScriptDuration;
    const layout = m1.LayoutDuration - m0.LayoutDuration;
    const style = m1.RecalcStyleDuration - m0.RecalcStyleDuration;
    const busy = frames ? 100 * task / (frames * 16.7 / 1000) : 0;
    const over = p95 > BUDGET.p95 || longPct > BUDGET.longPct || busy > BUDGET.busy;
    console.log(`count-the-frogs, 360x740 mobile, CPU throttle ${RATE}x`);
    console.log('phase      frames  p95ms  maxms  long>50ms  long%   busy%   task_s  script_s  layout_s  style_s');
    console.log(`${'frogs'.padEnd(10)} ${String(frames).padStart(6)} ${p95.toFixed(1).padStart(6)} ${max.toFixed(1).padStart(6)} ${String(long).padStart(9)} ${longPct.toFixed(1).padStart(6)} ${busy.toFixed(0).padStart(5)}%  ${task.toFixed(2).padStart(6)}  ${script.toFixed(2).padStart(8)}  ${layout.toFixed(2).padStart(8)}  ${style.toFixed(2).padStart(7)}${over ? '  OVER BUDGET' : ''}`);
    console.log(`budget: p95 < ${BUDGET.p95} ms and long frames < ${BUDGET.longPct}%, main thread busy < ${BUDGET.busy}%`);
    if (JSON_OUT) console.log(JSON.stringify({rate: RATE, frames, p95, max, long, longPct, busy, task, script, layout, style}));
    console.log(over ? 'FAIL frogs over budget' : 'ok   within budget');
    process.exitCode = over ? 1 : 0;
  } finally {
    try { sock.close(); } catch (e) {}
    ch.kill();
    try { fs.rmSync(dir, {recursive: true, force: true}); } catch (e) {}
  }
}
main().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
