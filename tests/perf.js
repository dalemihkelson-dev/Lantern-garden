#!/usr/bin/env node
// Slow-phone frame-time check for Lantern Garden. No dependencies. Node 22+ and Chrome/Chromium.
// Usage: node tests/perf.js [--runs N] [--rate 4] [--json]   (CHROME env var picks the browser)
// Emulates a 360x740 phone with the CPU throttled (default 4x), plays 8 turns of a 2-player 'tap' game at
// normal speed, a lantern slide and a ghost slide, then the win screen with 3 s of confetti. A requestAnimationFrame
// recorder in the page collects frame deltas per phase. Exit 1 only if a budget is exceeded (median over runs).
// Caveat: headless Chrome with --disable-gpu rasterises in software, so absolute numbers are pessimistic for real
// phones' GPUs but the main-thread (script/style/layout) cost scales with the throttle. Compare before/after, not absolutes.
'use strict';
const {spawn} = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {summarize} = require('./studio-performance.mjs');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const RUNS = +arg('runs', 1), RATE = +arg('rate', 4), JSON_OUT = process.argv.includes('--json');

// Budgets at 4x CPU throttle, per phase, medians over runs. Measured on origin/main (3 runs): p95 16.8 ms, 0-0.1% long frames,
// main thread ~15% busy. Budgets leave a wide margin so only real regressions trip them: p95 < 50 ms (3 dropped frames),
// long frames (>50 ms) < 10%, and main thread busy < 50% of wall time (TaskDuration / frames*16.7 ms; catches
// animation or style cost that still hits 60 fps at 4x but would not on a slower phone).
const BUDGET = {p95: 50, longPct: 10, busy: 50};
const PHASES = ['hops', 'slides', 'confetti'];

async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-perf-'));
  // Let Chrome select a free port, then read its profile's DevToolsActivePort file.
  // Capture bounded diagnostics rather than silently swallowing startup errors.
  const ch = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${dir}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'],
    {stdio: ['ignore','ignore','pipe']});
  let stderr = '', spawnError = null;
  ch.stderr.on('data', d => { stderr = (stderr + d.toString()).slice(-6000); });
  ch.on('error', e => { spawnError = e; });
  try {
    for (let i = 0; i < 150; i++) {
      if (spawnError || ch.exitCode !== null || ch.signalCode !== null) break;
      try {
        const port = Number(fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
        if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('invalid devtools port');
        const list = await new Promise((res, rej) => {
          const req = http.get(`http://127.0.0.1:${port}/json/list`, r => {
            let b = ''; r.on('data', d => b += d); r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
          }).on('error', rej);
          req.setTimeout(1000, () => req.destroy(new Error('DevTools request timed out')));
        });
        const pg = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
        if (pg) return {ch, ws: pg.webSocketDebuggerUrl, dir};
      } catch (e) { /* not up yet */ }
      await sleep(200);
    }
    throw new Error('Chrome did not start: ' + (spawnError?.message || ('exit=' + ch.exitCode + ', signal=' + ch.signalCode)) + '\n' + stderr);
  } catch(e) {
    ch.kill(); try { fs.rmSync(dir, {recursive:true,force:true}); } catch {}
    throw e;
  }
}

const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };
const median = a => pct(a, 0.5);

async function oneRun() {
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
    await send('Page.navigate', {url: URL}); await sleep(1000);
    await send('Emulation.setCPUThrottlingRate', {rate: RATE});
    // Frame recorder: every rAF delta is filed under the current label.
    await ev(`window.__fr={label:null,d:{},last:0};(function f(t){const r=window.__fr;if(r.label&&r.last)(r.d[r.label]=r.d[r.label]||[]).push(t-r.last);r.last=t;requestAnimationFrame(f)})(0);0`);
    const WAIT = `const W=(c,ms)=>new Promise((res,rej)=>{const t0=Date.now();(function k(){if(c())return res();if(Date.now()-t0>ms)return rej(new Error('timeout waiting: '+c));setTimeout(k,30)})()});`;
    const out = {};
    const run = async (name, label, body) => {
      const m0 = await metrics();
      await ev(`__fr.label=${JSON.stringify(label)};__fr.last=0;0`);
      await ev(`(async()=>{${WAIT}const L=__lg,S=L.S;${body}})()`);
      await ev('__fr.label=null;0');
      const m1 = await metrics();
      const d = await ev(`__fr.d[${JSON.stringify(label)}]||[]`);
      const f = d.slice(1); // first delta can include the label switch
      const summary = summarize(f, 50); // empty or invalid captures fail instead of looking fast
      out[name] = {frames: summary.count, p95: summary.p95Ms, p99: summary.p99Ms, max: summary.maxMs, long: summary.overBudget,
        longPct: 100 * summary.overBudget / summary.count,
        task: m1.TaskDuration - m0.TaskDuration, script: m1.ScriptDuration - m0.ScriptDuration,
        layout: m1.LayoutDuration - m0.LayoutDuration, style: m1.RecalcStyleDuration - m0.RecalcStyleDuration, secs: 0};
    };
    await ev(`(()=>{const S=__lg.S;S.mode='tap';S.fast=false;S.level=1;S.selected=new Set(['pumpkin','cat']);__lg.startGame();0})()`);
    // 1. Eight turns of hopping and counting (forced roll of 2 never lands on a lantern/ghost square for 4 turns each).
    await run('hops', 'hops', `
      let turns=0;const seen=new Set();
      while(turns<8){await W(()=>S.phase==='roll',20000);const key=S.turnToken;
        L.roll(2);await W(()=>S.phase==='tap',20000);
        while(S.phase==='tap'||S.phase==='moving'||S.phase==='rolling'){ if(S.phase==='tap')L.tapStep(); await new Promise(r=>setTimeout(r,120)); if(S.turnToken!==key)break; }
        turns++;}`);
    // 2. A lantern (square 3, floats forward) and a ghost (square 7, slides back).
    await run('slides', 'slides', `
      const go=async(from,r)=>{await W(()=>S.phase==='roll',20000);const p=S.players[S.turn];p.pos=from;L.placeAll(true);L.roll(r);const k=S.turnToken;
        await W(()=>S.phase==='tap',20000);
        while(S.turnToken===k&&S.phase!=='roll'&&S.phase!=='wait'){ if(S.phase==='tap')L.tapStep(); await new Promise(r=>setTimeout(r,120)); }
        return p.pos;};
      const up=await go(2,1), down=await go(6,1);
      if(up!==8||down!==5) throw new Error('slides did not happen: lantern ended at '+up+' (want 8), ghost at '+down+' (want 5)');`);
    // 3. Win screen: jump to 28, roll 2, wait for the win, then record 3 s of confetti.
    await run('confetti', 'confetti', `
      await W(()=>S.phase==='roll',20000);S.players[S.turn].pos=28;L.placeAll(true);L.roll(2);
      await W(()=>S.phase==='tap',20000);
      while(S.phase!=='won'){ if(S.phase==='tap')L.tapStep(); await new Promise(r=>setTimeout(r,120)); }
      await new Promise(r=>setTimeout(r,3000));`);
    if (errors.length) throw new Error('JS errors: ' + errors.join(' | '));
    return out;
  } finally { try { sock.close(); } catch (e) {} ch.kill(); try { fs.rmSync(dir, {recursive: true, force: true}); } catch (e) {} }
}

async function main() {
  if (!CHROME) { console.log('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(1); }
  if (typeof WebSocket === 'undefined') { console.log('Node 22+ required (global WebSocket)'); process.exit(1); }
  if (!Number.isSafeInteger(RUNS) || RUNS < 1 || RUNS > 20 || !Number.isFinite(RATE) || RATE < 1 || RATE > 20) throw Error('invalid --runs or --rate');
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await oneRun());
  const med = {};
  let bad = 0;
  console.log(`360x740 mobile, CPU throttle ${RATE}x, ${RUNS} run(s), median per column`);
  console.log('phase      frames  p95ms  p99ms  maxms  long>50ms  long%   busy%   task_s  script_s  layout_s  style_s');
  for (const ph of PHASES) {
    const g = k => median(runs.map(r => r[ph][k]));
    const m = med[ph] = {frames: g('frames'), p95: g('p95'), p99: g('p99'), max: g('max'), long: g('long'), longPct: g('longPct'), task: g('task'), script: g('script'), layout: g('layout'), style: g('style')};
    m.busy = 100 * m.task / (m.frames * 16.7 / 1000);
    const over = m.p95 > BUDGET.p95 || m.longPct > BUDGET.longPct || m.busy > BUDGET.busy;
    if (over) bad++;
    console.log(`${ph.padEnd(10)} ${String(m.frames).padStart(6)} ${m.p95.toFixed(1).padStart(6)} ${m.p99.toFixed(1).padStart(6)} ${m.max.toFixed(1).padStart(6)} ${String(m.long).padStart(9)} ${m.longPct.toFixed(1).padStart(6)} ${m.busy.toFixed(0).padStart(5)}%  ${m.task.toFixed(2).padStart(6)}  ${m.script.toFixed(2).padStart(8)}  ${m.layout.toFixed(2).padStart(8)}  ${m.style.toFixed(2).padStart(7)}${over ? '  OVER BUDGET' : ''}`);
  }
  if (JSON_OUT) console.log(JSON.stringify({runs, med}));
  console.log(`budget: p95 < ${BUDGET.p95} ms and long frames < ${BUDGET.longPct}%, main thread busy < ${BUDGET.busy}% per phase`);
  console.log(bad ? `FAIL ${bad} phase(s) over budget` : 'ok   within budget');
  process.exit(bad ? 1 : 0);
}
main().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });
