#!/usr/bin/env node
// Headless smoke + layout test for Lantern Garden. No dependencies.
// Needs Node 22+ (global WebSocket) and Chrome/Chromium.
// Usage: node tests/run.js            (uses CHROME env var or common paths)
// Exit code 0 = all checks passed, 1 = a check failed.
'use strict';
const {spawn} = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const SHOTS = process.env.SHOTS; // optional folder for screenshots

// Portrait phones, landscape phones (short), tablet/desktop.
const VIEWPORTS = [[360, 740], [390, 800], [568, 320], [640, 360], [667, 375], [844, 390], [1024, 768]];

let failures = 0;
const fail = (where, msg) => { failures++; console.log(`FAIL ${where}: ${msg}`); };
const pass = (where, msg) => console.log(`ok   ${where}: ${msg}`);

async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lg-chrome-'));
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

async function session({w = 390, h = 800, reduced = false, hash = '', search = ''} = {}) {
  const {ch, ws, dir} = await launch();
  const sock = new WebSocket(ws);
  await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
  let id = 0; const pend = {}; const errors = []; const requests = [];
  sock.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    else if (d.method === 'Network.requestWillBeSent') requests.push(d.params.request.url);
  };
  const send = (method, params = {}) => new Promise((r,j) => { const i = ++id; const timer=setTimeout(()=>{delete pend[i];j(new Error('CDP '+method+' timed out'));}, 75000); pend[i] = d => {clearTimeout(timer);if(d.error)j(new Error('CDP '+method+': '+d.error.message));else r(d);}; try{sock.send(JSON.stringify({id: i, method, params}));}catch(e){clearTimeout(timer);delete pend[i];j(e)} });
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: 1, mobile: w < 700});
  if (reduced) await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
  await send('Page.navigate', {url: URL + search + hash}); await sleep(700);
  const ev = async expr => {
    const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true});
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result.result.value;
  };
  const shot = async file => { const r = await send('Page.captureScreenshot', {format: 'png'}); fs.writeFileSync(file, Buffer.from(r.result.data, 'base64')); };
  const close = () => { try { sock.close(); } catch (e) {} ch.kill(); try { fs.rmSync(dir, {recursive: true, force: true}); } catch (e) {} };
  return {ev, send, shot, errors, requests, close};
}

// Measures setup screen: buttons on screen, >=48px, no overlap with cake button, no scroll/overflow.
const SETUP_CHECK = `(()=>{const sv=document.getElementById('setup');const cake=document.getElementById('cakeBtn').getBoundingClientRect();
 const small=[],off=[],overlap=[];
 document.querySelectorAll('#setup button').forEach(b=>{const q=b.getBoundingClientRect();if(!q.width)return;const n=b.id||b.getAttribute('aria-label')||b.className;
  if(q.width<48||q.height<48)small.push(n+' '+Math.round(q.width)+'x'+Math.round(q.height));
  if(q.bottom>innerHeight+1||q.top<-1||q.right>innerWidth+1||q.left<-1)off.push(n);
  if(b.id!=='cakeBtn'&&!(q.right<=cake.left||q.left>=cake.right||q.bottom<=cake.top||q.top>=cake.bottom))overlap.push(n)});
 return {small,off,overlap,scroll:sv.scrollHeight-sv.clientHeight,hOverflow:document.documentElement.scrollWidth-innerWidth}})()`;

// Plays one game to the end through the debug hook.
const PLAY = (players, mode) => `(async()=>{const L=__lg,S=L.S;S.fast=true;S.mode=${JSON.stringify(mode)};S.selected=new Set(${JSON.stringify(players)});L.startGame();
 const t0=Date.now();let last='',lastT=Date.now();
 while(S.phase!=='won'){if(Date.now()-t0>60000)return 'timeout';
  const sig=S.phase+S.turn+S.players.map(p=>p.pos).join();if(sig!==last){last=sig;lastT=Date.now()}else if(Date.now()-lastT>8000)return 'stall in '+S.phase;
  if(S.phase==='roll')L.roll();else if(S.phase==='tap')L.tapStep();else if(S.phase==='self')L.tapSquare(Math.min(30,S.players[S.turn].pos+S.value));
  await new Promise(r=>setTimeout(r,5))}
 const ov=document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1;
 return ov?'overflow after game':'won'})()`;

async function main() {
  if (!CHROME) { console.log('No Chrome found. Set CHROME=/path/to/chrome'); process.exit(1); }
  if (typeof WebSocket === 'undefined') { console.log('Node 22+ required (global WebSocket)'); process.exit(1); }
  if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});

  for (const [w, h] of VIEWPORTS) {
    const where = `${w}x${h}`;
    const s = await session({w, h});
    try {
      const r = await s.ev(SETUP_CHECK);
      const probs = [];
      if (r.small.length) probs.push('targets under 48px: ' + r.small.join(', '));
      if (r.off.length) probs.push('off screen: ' + r.off.join(', '));
      if (r.overlap.length) probs.push('covered by cake button: ' + r.overlap.join(', '));
      if (r.scroll > 1) probs.push(`setup scrolls ${r.scroll}px`);
      if (r.hOverflow > 1) probs.push(`horizontal overflow ${r.hOverflow}px`);
      probs.length ? fail(where + ' setup', probs.join('; ')) : pass(where + ' setup', 'all choices and Play visible');
      if (SHOTS) await s.shot(path.join(SHOTS, `setup-${where}.png`));
      const b = await s.ev(`(async()=>{__lg.S.selected=new Set(['pumpkin','cat','owl','ghost']);__lg.startGame();await new Promise(r=>setTimeout(r,500));
        const q=document.getElementById('board').getBoundingClientRect(),t=document.getElementById('top').getBoundingClientRect();
        const clip=[...document.querySelectorAll('.tok')].filter(e=>{const r=e.getBoundingClientRect();return r.left<q.left-1||r.right>q.right+1||r.top<q.top-1}).length;
        return {top:Math.round(q.top),bottom:Math.round(q.bottom),h:Math.round(q.height),barBottom:Math.round(t.bottom),ih:innerHeight,clip}})()`);
      (b.h > 100 && b.bottom <= b.ih + 1 && b.top >= b.barBottom - 1 && !b.clip) ? pass(where + ' board', `fits (${b.top}-${b.bottom} of ${b.ih}px)`)
        : fail(where + ' board', `board ${b.top}-${b.bottom} (h ${b.h}) vs top bar bottom ${b.barBottom}, viewport ${b.ih}, ${b.clip} start token(s) clipped`);
      // Controls on screen at every level, including level 2's two tall dice and the Step button.
      const ctl = await s.ev(`(async()=>{const L=__lg,S=L.S,bad=[];
        // Worst case: 4 players, biggest roll (level 2 [6,6] shows 12 tally circles).
        for(const lvl of [1,2,3]){S.level=lvl;S.mode='tap';S.fast=false;L.startGame(['pumpkin','cat','owl','ghost']);
          await new Promise(r=>setTimeout(r,1300));L.roll(lvl===2?[6,6]:6);await new Promise(r=>setTimeout(r,lvl===3?3200:1700));
          const bar=document.getElementById('top').getBoundingClientRect().bottom;
          for(const id of ['die','stepBtn','homeBtn','muteBtn']){const e=document.getElementById(id),q=e.getBoundingClientRect();
            if(getComputedStyle(e).display==='none'||!q.width){bad.push('L'+lvl+' '+id+' hidden');continue}
            if(q.top<-1||q.left<-1||q.bottom>innerHeight+1||q.right>innerWidth+1)bad.push('L'+lvl+' '+id+' off screen');
            if((id==='die'||id==='stepBtn')&&q.top<bar-1)bad.push('L'+lvl+' '+id+' under top bar')}}
        S.level=1;return bad})()`);
      ctl.length ? fail(where + ' controls', ctl.join(', ')) : pass(where + ' controls', 'die, Step, home and mute on screen at levels 1-3');
      const res = await s.ev(PLAY(['pumpkin', 'cat', 'owl', 'ghost'], 'tap'));
      res === 'won' ? pass(where + ' play', '4 players, tap mode, reached the end') : fail(where + ' play', res);
      if (SHOTS) await s.shot(path.join(SHOTS, `end-${where}.png`));
      if (s.errors.length) fail(where, 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail(where, e.message); }
    s.close();
  }

  // Turn chip and characters: with 3+ players at phone width the chip shows only the icon (name kept for screen readers);
  // the whole top row (home, chip, roster, mute) stays on screen; ghost squares use their own symbol.
  for (const [w, h] of [[320, 640], [360, 740], [390, 800], [667, 375], [844, 390]]) {
    const where = `${w}x${h}`;
    const s = await session({w, h});
    try {
      const r = await s.ev(`(async()=>{const bad=[];const W=innerWidth;
        const shown=e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2};
        const row=n=>{for(const id of ['homeBtn','who','roster','muteBtn']){const e=document.getElementById(id),r=e.getBoundingClientRect();if(r.left<-1||r.right>W+1)bad.push(n+'p '+id+' off screen ('+Math.round(r.left)+'..'+Math.round(r.right)+')')}
          document.querySelectorAll('#roster .pip').forEach((e,i)=>{const r=e.getBoundingClientRect();if(r.right>W+1)bad.push(n+'p roster pip '+i+' off screen')})};
        for(const n of [3,4]){__lg.S.selected=new Set(['pumpkin','cat','owl','ghost'].slice(0,n));__lg.startGame();await new Promise(r=>setTimeout(r,300));
          const sp=document.querySelector('#who span');
          if(W<=600&&shown(sp))bad.push(n+'p chip still shows the name');
          if(!sp||!sp.textContent.trim())bad.push(n+'p chip lost its accessible name');
          if(shown(sp)&&sp.scrollWidth>sp.clientWidth+1)bad.push(n+'p chip name truncated');
          if(!document.querySelector('#roster .pip[aria-current="true"]'))bad.push(n+'p no aria-current');
          row(n);}
        if(document.querySelector('#board [data-n] use[href="#ch-ghost"]'))bad.push('ghost square uses the player symbol');
        if(!document.querySelector('#board [data-n] use[href="#sq-ghost"]'))bad.push('no ghost-square symbol');
        __lg.S.selected=new Set(['pumpkin','cat']);__lg.startGame();await new Promise(r=>setTimeout(r,300));
        if(!shown(document.querySelector('#who span')))bad.push('2p chip lost its visible name');
        row(2);
        return bad})()`);
      r.length ? fail(where + ' turn chip', r.join('; ')) : pass(where + ' turn chip', 'icon only with 3-4 players (name kept for screen readers), top row on screen, ghost squares distinct');
      if (s.errors.length) fail(where + ' turn chip', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail(where + ' turn chip', e.message); }
    s.close();
  }

  // Accessibility basics: every button has a name; setup toggles expose aria-pressed that matches the selection; squares describe specials.
  {
    const s = await session({w: 390, h: 800});
    try {
      const r = await s.ev(`(async()=>{const nm=e=>(e.getAttribute('aria-label')||e.textContent||'').trim();const bad=[];
        document.querySelectorAll('button').forEach(b=>{if(!nm(b))bad.push('unnamed '+(b.id||b.className))});
        document.querySelectorAll('#setup .cnt,#setup .char-card,#setup .lvl,#setup .mode').forEach(b=>{if(b.getAttribute('aria-pressed')!==String(b.classList.contains('on')))bad.push('aria-pressed '+nm(b))});
        document.querySelector('#chars .char-card:not(.on)').click();await new Promise(r=>setTimeout(r,50));
        document.querySelectorAll('#setup .char-card').forEach(b=>{if(b.getAttribute('aria-pressed')!==String(b.classList.contains('on')))bad.push('aria-pressed after tap '+nm(b))});
        __lg.S.selected=new Set(['pumpkin']);__lg.startGame();await new Promise(r=>setTimeout(r,500));
        const labels=[...document.querySelectorAll('#board [data-n]')].map(g=>g.getAttribute('aria-label'));
        if(!labels.some(l=>/lantern, up [0-9]/.test(l))||!labels.some(l=>/ghost, back [0-9]/.test(l))||!/finish/.test(labels[29]||''))bad.push('square labels: '+labels.filter(l=>l.includes(',')).join('|'));
        const tab=()=>[...document.querySelectorAll('#board [data-n]')].filter(g=>g.getAttribute('tabindex')==='0').length;
        if(tab())bad.push('squares tabbable outside self phase: '+tab());
        const pips=[...document.querySelectorAll('#roster .pip')];
        if(!pips.length||pips.some(e=>!e.getAttribute('aria-label')))bad.push('roster pips unnamed');
        if(!document.querySelector('#roster .pip[aria-current="true"]'))bad.push('no aria-current in roster');
        __lg.S.fast=true;__lg.S.mode='self';
        for(let k=0;k<40&&__lg.S.phase!=='roll';k++)await new Promise(r=>setTimeout(r,50));
        __lg.roll(2);for(let k=0;k<80&&__lg.S.phase!=='self';k++)await new Promise(r=>setTimeout(r,50));
        if(!/^Rolled 2/.test(document.getElementById('die').getAttribute('aria-label')||''))bad.push('die label after roll: '+document.getElementById('die').getAttribute('aria-label'));
        if(__lg.S.phase!=='self')bad.push('did not reach self phase: '+__lg.S.phase);
        else if(tab()!==30)bad.push('squares not tabbable in self phase: '+tab());
        __lg.tapSquare(Math.min(30,__lg.S.players[__lg.S.turn].pos+__lg.S.value));await new Promise(r=>setTimeout(r,100));
        if(tab())bad.push('squares still tabbable after choosing: '+tab());
        return bad})()`);
      r.length ? fail('accessibility', r.join('; ')) : pass('accessibility', 'buttons named, aria-pressed in sync, squares describe specials and are tabbable only when choosing, roster and die labelled');
    } catch (e) { fail('accessibility', e.message); }
    s.close();
  }

  // Win screen: focus moves to Play again, and the stars have a text label.
  {
    const s = await session({w: 390, h: 800});
    try {
      const res = await s.ev(PLAY(['pumpkin'], 'tap'));
      const r = await s.ev(`[document.activeElement && document.activeElement.id, document.getElementById('winStars').getAttribute('aria-label')]`);
      (res === 'won' && r[0] === 'againBtn' && /of 3 stars/.test(r[1] || '')) ? pass('win screen', 'focus on Play again, stars labelled "' + r[1] + '"')
        : fail('win screen', `result ${res}, focus ${r[0]}, stars label ${r[1]}`);
    } catch (e) { fail('win screen', e.message); }
    s.close();
  }

  // Every counting mode and player count, plus reduced motion.
  for (const [mode, players, reduced] of [['auto', ['pumpkin'], false], ['self', ['pumpkin', 'cat'], false], ['tap', ['cat', 'owl', 'ghost'], true]]) {
    const where = `mode ${mode}, ${players.length}p${reduced ? ', reduced motion' : ''}`;
    const s = await session({w: 390, h: 800, reduced});
    try {
      const res = await s.ev(PLAY(players, mode));
      res === 'won' ? pass(where, 'reached the end') : fail(where, res);
      if (s.errors.length) fail(where, 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail(where, e.message); }
    s.close();
  }

  // Mashing buttons and going home mid-move must not throw or leave stale loops.
  {
    const s = await session({w: 390, h: 800});
    try {
      const r = await s.ev(`(async()=>{const L=__lg,S=L.S;S.fast=true;S.mode='tap';S.selected=new Set(['pumpkin','cat']);L.startGame();const t0=Date.now();
       while(S.phase!=='won'&&Date.now()-t0<20000){for(const id of ['die','die','stepBtn','stepBtn'])document.getElementById(id).click();await new Promise(r=>setTimeout(r,3))}
       const a=S.phase;S.fast=false;S.mode='auto';L.startGame();await new Promise(r=>setTimeout(r,1200));L.roll();await new Promise(r=>setTimeout(r,900));
       document.getElementById('homeBtn').click();L.startGame();const seen=new Set();
       for(let i=0;i<8;i++){await new Promise(r=>setTimeout(r,400));seen.add(S.players.map(p=>p.pos).join())}
       return {a,pos:S.players.map(p=>p.pos)}})()`);
      r.a === 'won' ? pass('button mashing', 'game still finishes') : fail('button mashing', 'ended in ' + r.a);
      r.pos.every(p => p >= 0 && p <= 30) ? pass('home mid-move', 'positions valid after restart') : fail('home mid-move', 'bad positions ' + r.pos);
      if (s.errors.length) fail('mash/home', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('mash/home', e.message); }
    s.close();
  }

  // "Play again" rotates who goes first; a new game from setup starts with player 1.
  {
    const s = await session({w: 390, h: 800});
    try {
      const r = await s.ev(`(async()=>{const L=__lg,S=L.S,a=document.getElementById('againBtn'),out=[];S.mode='auto';
        L.startGame(['pumpkin','cat','owl']);out.push(S.turn);for(let i=0;i<3;i++){a.click();out.push(S.turn)}
        document.getElementById('homeBtn').click();L.startGame(['pumpkin','cat']);out.push(S.turn);
        await new Promise(r=>setTimeout(r,1300));out.push(S.phase);return out.join()})()`);
      r === '0,1,2,0,0,roll' ? pass('play again', 'first player rotates; new game starts with player 1') : fail('play again', 'turns ' + r);
      if (s.errors.length) fail('play again', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('play again', e.message); }
    s.close();
  }

  // Persistent count: the step number stays on screen between Tap steps; lanterns count up and ghosts count down square by square.
  {
    const s = await session({w: 390, h: 800});
    try {
      const r = await s.ev(`(async()=>{const L=__lg,S=L.S,pop=document.getElementById('pop'),bad=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
        const until=async(fn,ms=10000)=>{const end=Date.now()+ms;while(!fn()){if(Date.now()>end)throw Error('timeout in phase '+S.phase);await wait(10)}};
        // 1) Tap mode: after one tap the "1" is still visible 1.5 s later
        S.level=1;S.mode='tap';S.fast=false;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');
        L.roll(4);await until(()=>S.phase==='tap');L.tapStep();await until(()=>S.phase==='tap'&&S.players[0].pos===1);await wait(1500);
        if(pop.textContent!=='1'||+getComputedStyle(pop).opacity<0.4)bad.push('tap count not held: "'+pop.textContent+'" opacity '+getComputedStyle(pop).opacity);
        // 2) record every number shown during a lantern and a ghost jump
        const seen=[];new MutationObserver(()=>{if(pop.textContent)seen.push(pop.textContent+(pop.classList.contains('ghost')?'g':''))}).observe(pop,{childList:true,characterData:true,subtree:true});
        const lan=Object.entries(LANTERNS).map(([k,v])=>[+k,v]).find(([k])=>k>=1&&k<=6);
        S.mode='auto';S.fast=true;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');seen.length=0;
        L.roll(lan[0]);await until(()=>S.phase==='roll'||S.phase==='won');
        const lanSeq=seen.filter(x=>/^[0-9]+$/.test(x)).slice(lan[0]).join(',');
        const wantLan=Array.from({length:lan[1]},(_,k)=>k+1).join(',');
        if(lanSeq!==wantLan)bad.push('lantern count '+lanSeq+' want '+wantLan);
        if(S.players[0].pos!==lan[0]+lan[1])bad.push('lantern destination '+S.players[0].pos);
        if(pop.textContent!=='')bad.push('count not cleared after move');
        const gh=Object.entries(GHOSTS).map(([k,v])=>[+k,v]).sort((a,b)=>a[1]-b[1])[0];   // biggest ghost
        L.startGame(['pumpkin']);await until(()=>S.phase==='roll');S.players[0].pos=gh[0]-3;seen.length=0;
        L.roll(3);await until(()=>S.phase==='roll'||S.phase==='won');
        const ghSeq=seen.filter(x=>/g$/.test(x)).join(',');
        const wantGh=Array.from({length:-gh[1]},(_,k)=>(-gh[1]-k)+'g').join(',');
        if(ghSeq!==wantGh)bad.push('ghost count '+ghSeq+' want '+wantGh);
        if(S.players[0].pos!==gh[0]+gh[1])bad.push('ghost destination '+S.players[0].pos+' want '+(gh[0]+gh[1]));
        // the live region announces each special-step number too
        const cue=document.getElementById('voiceCue'),heard=[];new MutationObserver(()=>heard.push(cue.textContent)).observe(cue,{childList:true,characterData:true,subtree:true});
        L.startGame(['pumpkin']);await until(()=>S.phase==='roll');S.players[0].pos=gh[0]-3;
        L.roll(3);await until(()=>S.phase==='roll'||S.phase==='won');await wait(50);
        const wantCue=Array.from({length:-gh[1]},(_,k)=>String(-gh[1]-k)).join(',');
        if(!heard.join(',').includes(wantCue))bad.push('live region did not announce ghost count '+wantCue+': '+heard.join(','));
        return bad})()`);
      r.length ? fail('persistent count', r.join('; ')) : pass('persistent count', 'held between Tap steps; lantern counts up, ghost counts down, same destinations, cleared after');
      if (s.errors.length) fail('persistent count', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('persistent count', e.message); }
    s.close();
  }

  // Reduced motion: with animations off, the landing cue ("Boo!") and held counts are still visible.
  {
    const s = await session({w: 390, h: 800, reduced: true});
    try {
      const r = await s.ev(`(async()=>{const L=__lg,S=L.S,pop=document.getElementById('pop'),bad=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
        const until=async(fn,ms=10000)=>{const end=Date.now()+ms;while(!fn()){if(Date.now()>end)throw Error('timeout in phase '+S.phase);await wait(10)}};
        const gh=Object.entries(GHOSTS).map(([k,v])=>[+k,v])[0];
        S.mode='auto';S.level=1;S.fast=false;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');S.players[0].pos=gh[0]-1;
        L.roll(1);await until(()=>pop.textContent==='Boo!');await wait(400);
        if(+getComputedStyle(pop).opacity<0.5)bad.push('Boo! invisible with reduced motion (opacity '+getComputedStyle(pop).opacity+')');
        await until(()=>pop.classList.contains('ghost'));await wait(100);
        if(+getComputedStyle(pop).opacity<0.4)bad.push('ghost count invisible with reduced motion');
        return bad})()`);
      r.length ? fail('reduced-motion cues', r.join('; ')) : pass('reduced-motion cues', 'Boo! and the ghost count stay visible without animation');
      if (s.errors.length) fail('reduced-motion cues', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('reduced-motion cues', e.message); }
    s.close();
  }

  // The win confetti is a canvas loop, which the reduced-motion CSS rule does not stop.
  // With the preference on, it must be one still frame that stays put. Without it, pieces keep falling.
  {
    const s = await session({w: 390, h: 800, reduced: true});
    try {
      const r = await s.ev(`(async()=>{const bad=[],cv=document.getElementById('confetti'),wait=ms=>new Promise(r=>setTimeout(r,ms));
        const L=__lg,S=L.S;
        const until=async(fn,ms=8000)=>{const end=Date.now()+ms;while(!fn()){if(Date.now()>end)throw Error('timeout '+S.phase);await wait(10)}};
        if(!L.reducedMotion()) bad.push('prefers-reduced-motion was not reduce');
        S.fast=true;S.mode='auto';S.level=1;L.startGame(['pumpkin']);
        await until(()=>S.phase==='roll');
        S.players[0].pos=28;L.placeAll(true);L.roll(2);
        await until(()=>S.phase==='won');
        await wait(500);
        if(L.confettiFrames!==1) bad.push('still frame drew '+L.confettiFrames+' times');
        const img=cv.getContext('2d').getImageData(0,0,cv.width,Math.min(cv.height,420)).data;
        let ink=0; for(let i=3;i<img.length;i+=40) if(img[i]>20) ink++;
        if(ink<5) bad.push('still frame is empty ('+ink+')');
        const again=document.getElementById('againBtn').getBoundingClientRect();
        if(again.width<48||again.height<48) bad.push('Play again target '+Math.round(again.width)+'x'+Math.round(again.height));
        return bad})()`);
      r.length ? fail('reduced-motion confetti', r.join('; ')) : pass('reduced-motion confetti', 'one still celebratory frame, loop not running');
      if (s.errors.length) fail('reduced-motion confetti', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('reduced-motion confetti', e.message); }
    s.close();
  }
  {
    const s = await session({w: 390, h: 800});
    try {
      const r = await s.ev(`(async()=>{const bad=[],wait=ms=>new Promise(r=>setTimeout(r,ms));
        if(__lg.reducedMotion()) bad.push('reduced motion unexpectedly on');
        __lg.confetti(); await wait(450);
        if(__lg.confettiFrames<3) bad.push('confetti barely moved ('+__lg.confettiFrames+' frames)');
        return bad})()`);
      r.length ? fail('confetti motion', r.join('; ')) : pass('confetti motion', 'pieces keep falling when motion is allowed');
      if (s.errors.length) fail('confetti motion', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('confetti motion', e.message); }
    s.close();
  }

  // Restart during roll, a pending input, or a special-square animation.
  {
    const s = await session({w: 390, h: 800});
    try {
      const result = await s.ev(`(async()=>{
        const L=__lg,S=L.S,wait=ms=>new Promise(r=>setTimeout(r,ms));
        const until=async fn=>{const end=Date.now()+10000;while(!fn()){if(Date.now()>end)throw Error('phase timeout: '+S.phase);await wait(10)}};
        const failures=[];
        const fresh=()=>{document.getElementById('homeBtn').click();S.mode='auto';S.level=1;S.fast=false;L.startGame(['pumpkin']);};
        const check=async label=>{fresh();await wait(2500);if(S.phase!=='roll'||S.turn!==0||S.players.length!==1||S.players[0].pos!==0||S.value!==0||document.getElementById('die').classList.contains('rolling')||S.stepDone||S.selfDone||document.getElementById('pop').textContent!=='')failures.push(label)};
        fresh();await until(()=>S.phase==='roll');L.roll(6);await wait(150);await check('rolling');
        for(const mode of ['tap','self']){
          fresh();S.mode=mode;await until(()=>S.phase==='roll');L.roll(2);await until(()=>S.phase===mode);await check(mode);
        }
        // Discover a reachable lantern from the actual board so balance changes
        // do not silently turn this into an ordinary movement test.
        const lantern=Object.keys(LANTERNS).map(Number).find(n=>n>=1&&n<=6);
        if(!lantern)throw Error('No first-roll lantern available for restart scenario');
        for(const delay of [100,500,1400,2000]){
          fresh();await until(()=>S.phase==='roll');L.roll(lantern);await until(()=>S.players[0].pos===lantern);await wait(900+delay);await check('lantern '+lantern+' / '+delay);
        }
        return failures;
      })()`);
      result.length ? fail('restart isolation', result.join(', ')) : pass('restart isolation', 'roll, tap, self and lantern animation');
      if (s.errors.length) fail('restart isolation', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('restart isolation', e.message); }
    s.close();
  }

  // Birthday theme preview must not throw; theme off by default.
  {
    const s = await session({w: 390, h: 800});
    try {
      const off = await s.ev(`document.body.classList.contains('bday')`);
      !off ? pass('birthday', 'off by default') : fail('birthday', 'theme on without a date');
      s.close();
      const t = await session({w: 390, h: 800, hash: '#birthday'});
      const on = await t.ev(`document.body.classList.contains('bday')`);
      on ? pass('birthday', '#birthday preview turns it on') : fail('birthday', '#birthday did not turn it on');
      // Birthday mode: lanterns celebrate (cake), ghost squares still say "Boo!" (a setback, not a party).
      const cue = await t.ev(`(async()=>{const L=__lg,S=L.S,seen=[],orig=window.popNumber;window.popNumber=(x,...r)=>{seen.push(String(x));return orig(x,...r)};
        const first=(o)=>+Object.keys(o).map(Number).filter(n=>n>1).sort((a,b)=>a-b)[0];
        const run=async sq=>{seen.length=0;S.fast=true;S.mode='auto';L.startGame(['pumpkin']);await new Promise(r=>setTimeout(r,300));
          S.players[0].pos=sq-1;L.placeAll(true);L.roll(1);const t0=Date.now();while(S.players[0].pos===sq-1&&Date.now()-t0<5000)await new Promise(r=>setTimeout(r,20));
          await new Promise(r=>setTimeout(r,2500));return seen.slice(0,3).join(' ')};
        const g=await run(first(GHOSTS)),l=await run(first(LANTERNS));window.popNumber=orig;return {g,l}})()`);
      (cue.g.includes('Boo!') && !cue.g.includes('\u{1F382}') && cue.l.includes('\u{1F382}'))
        ? pass('birthday cues', 'ghost squares say Boo!, lanterns show the cake')
        : fail('birthday cues', `ghost: "${cue.g}", lantern: "${cue.l}"`);
      const res = await t.ev(PLAY(['pumpkin', 'cat'], 'tap'));
      res === 'won' ? pass('birthday play', 'reached the end') : fail('birthday play', res);
      if (t.errors.length) fail('birthday', 'JS errors: ' + t.errors.join(' | '));
      t.close();
    } catch (e) { fail('birthday', e.message); s.close(); }
  }

  // Upgrade pack: mix-up gardens, growing garden, lit trail, number sentences, character voices and reactions.
  for (const [w, h, reduced] of [[390, 800, false], [844, 390, false], [568, 320, true]]) {
    const where = `${w}x${h}${reduced ? ' reduced motion' : ''}`;
    const s = await session({w, h, reduced});
    try {
      const r = await s.ev(`(async()=>{const L=__lg,S=L.S,bad=[],$=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
        const until=async(fn,ms=10000)=>{const end=Date.now()+ms;while(!fn()){if(Date.now()>end)throw Error('timeout in phase '+S.phase);await wait(10)}};
        const cue=$('voiceCue'),heard=[];new MutationObserver(()=>heard.push(cue.textContent)).observe(cue,{childList:true,characterData:true,subtree:true});
        // 1) every garden keeps the rules and can be played to the end
        if(L.GARDENS.length<4)bad.push('fewer than 4 gardens');
        for(let g=0;g<L.GARDENS.length;g++){
          L.setGarden(g);const lan=Object.entries(LANTERNS).map(([k,v])=>[+k,v]),gho=Object.entries(GHOSTS).map(([k,v])=>[+k,v]),sp=new Set([...lan,...gho].map(x=>x[0]));
          if(JSON.stringify(LANTERNS)!==JSON.stringify(L.GARDENS[g][0])||JSON.stringify(GHOSTS)!==JSON.stringify(L.GARDENS[g][1]))bad.push('garden '+g+' not applied');
          if(lan.length!==4||gho.length!==4||sp.size!==8)bad.push('garden '+g+' needs 4 lanterns and 4 ghosts on different squares');
          if(!lan.some(([k])=>k<=6))bad.push('garden '+g+' has no lantern within the first roll');
          for(const [k,v] of [...lan,...gho]){const to=k+v;
            if(k<1||k>=30||Math.abs(v)<2||Math.abs(v)>6||to<1||to>=30||sp.has(to))bad.push('garden '+g+' square '+k+' jump '+v+' breaks the rules');}
          if(lan.some(([,v])=>v<0)||gho.some(([k,v])=>v>0||k<4))bad.push('garden '+g+' has a jump in the wrong direction or a ghost before square 4');
          S.fast=true;S.mode='auto';S.level=1;L.startGame(['pumpkin','cat']);
          const shown=document.querySelectorAll('#board use[href="#sq-ghost"]').length;if(shown!==4)bad.push('garden '+g+' draws '+shown+' ghosts');
          const t0=Date.now();while(S.phase!=='won'){if(Date.now()-t0>30000){bad.push('garden '+g+' timeout');break}if(S.phase==='roll')L.roll();await wait(5)}
          $('menuBtn').click();await wait(30);
        }
        // 2) the Play buttons move to a different garden each game; the debug hook does not
        L.setGarden(0);S.stars={1:0,2:0,3:0};S.games=0;const seen=[];
        $('goBtn').click();seen.push(S.garden);await wait(30);$('homeBtn').click();$('goBtn').click();seen.push(S.garden);
        await until(()=>S.phase==='roll');S.players[S.turn].pos=28;L.placeAll(true);L.roll(2);await until(()=>S.phase==='won');
        $('againBtn').click();seen.push(S.garden);L.startGame(['pumpkin']);seen.push(S.garden);$('homeBtn').click();
        if(seen.join()!=='0,1,3,3')bad.push('garden order '+seen.join()+' want 0,1,3,3 (third game follows the star just won)');
        // 3) the garden grows with stars, stays clear of the stones and stops at the cap
        L.setGarden(0);
        for(const [stars,want] of [[{1:0,2:0,3:0},0],[{1:2,2:1,3:0},3],[{1:9,2:9,3:9},20]]){
          S.stars=stars;S.fast=true;L.startGame(['pumpkin','cat','owl','ghost']);
          const us=[...document.querySelectorAll('#grown use')];if(us.length!==want)bad.push(us.length+' decorations for '+JSON.stringify(stars)+', want '+want);
          const q=$('board').getBoundingClientRect(),stones=[...document.querySelectorAll('#board [data-n] .st')].map(e=>e.getBoundingClientRect());
          for(const u of us){const b=u.getBoundingClientRect();
            if(b.left<q.left-1||b.right>q.right+1||b.top<q.top-1||b.bottom>q.bottom+1){bad.push('decoration outside the board');break}
            if(stones.some(t=>!(b.right<=t.left||b.left>=t.right||b.bottom<=t.top||b.top>=t.bottom))){bad.push('decoration on a stone');break}}
        }
        const winWith=async stars=>{S.stars=stars;S.fast=true;S.mode='auto';S.level=1;L.startGame(['cat']);await until(()=>S.phase==='roll');S.players[0].pos=28;L.placeAll(true);L.roll(2);await until(()=>S.phase==='won');await wait(60);
          const o={grow:!!document.querySelector('#winStars .grow'),label:$('winStars').getAttribute('aria-label'),over:document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1};$('menuBtn').click();return o};
        const w1=await winWith({1:1,2:0,3:0}),w2=await winWith({1:15,2:5,3:0});
        if(!w1.grow||!/grew/.test(w1.label))bad.push('win did not show the new garden item');
        if(w2.grow||/grew/.test(w2.label))bad.push('win showed a garden item past the cap');
        if(w1.over)bad.push('win screen overflows with the garden item');
        // 4) trail: counted stones stay lit during the move and clear on the next turn
        S.stars={1:0,2:0,3:0};S.level=1;S.mode='tap';S.fast=true;L.startGame(['pumpkin','cat']);await until(()=>S.phase==='roll');
        L.roll(6);await until(()=>S.phase==='tap');L.tapStep();await until(()=>S.phase==='tap'&&S.players[0].pos===1);L.tapStep();await until(()=>S.phase==='tap'&&S.players[0].pos===2);
        const litNow=[...document.querySelectorAll('#board .lit')].map(g=>g.dataset.n).join();if(litNow!=='1,2')bad.push('trail lit "'+litNow+'" want 1,2');
        const st=document.querySelector('#board [data-n="1"] .st');if(parseFloat(getComputedStyle(st).strokeWidth)<8)bad.push('lit stone has no thicker outline');
        while(S.turn===0&&S.phase!=='won'){L.tapStep();await wait(5)}await until(()=>S.phase==='roll');
        if(document.querySelectorAll('#board .lit').length)bad.push('trail not cleared on the next turn');
        // 5) number sentences: two dice, and lantern/ghost jumps
        S.level=2;S.mode='auto';S.fast=true;heard.length=0;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');S.players[0].pos=9;L.placeAll(true);
        L.roll([3,5]);await until(()=>S.phase==='roll'&&S.players[0].pos===17);
        const h=heard.join('|');if(!h.includes('3 + 5|1|')||!h.includes('|8|3 + 5 = 8'))bad.push('two-dice sentence missing: '+h);
        S.level=1;heard.length=0;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');L.roll(3);await until(()=>S.phase==='roll'&&S.players[0].pos===8);
        if(!heard.includes('3 + 5 = 8'))bad.push('lantern sentence missing: '+heard.join('|'));
        heard.length=0;S.players[0].pos=5;L.placeAll(true);L.roll(2);await until(()=>S.phase==='roll'&&S.players[0].pos===5);
        if(!heard.includes('7 \u2212 2 = 5'))bad.push('ghost sentence missing: '+heard.join('|'));
        S.level=2;S.mode='self';heard.length=0;L.startGame(['pumpkin']);await until(()=>S.phase==='roll');L.roll([3,5]);await until(()=>S.phase==='self');
        if(heard.some(x=>/3 \\+ 5/.test(x)))bad.push('Count it yourself gave the sum away');
        L.tapSquare(8);await until(()=>S.phase==='roll');
        // 6) characters: a voice each, a hello wiggle, a happy leap on a lantern, a shiver at a ghost, sparkles unless motion is reduced
        for(const c of ['pumpkin','cat','owl','ghost']){if(typeof L.VOICE[c]!=='function'){bad.push('no voice for '+c);continue}try{L.VOICE[c]()}catch(e){bad.push('voice '+c+' threw '+e.message)}}
        S.level=1;S.mode='auto';S.fast=false;L.startGame(['owl']);await wait(50);
        if(!$('hop0').classList.contains('hi'))bad.push('no hello wiggle at turn start');
        await until(()=>S.phase==='roll');L.roll(3);await until(()=>$('pop').textContent==='\u2191',15000);await wait(60);
        if(!$('hop0').classList.contains('yay'))bad.push('no happy leap on the lantern');
        const sparks=document.querySelectorAll('#board .sp circle').length;
        if(${reduced}?sparks!==0:sparks!==8)bad.push(sparks+' sparkle dots (reduced motion: ${reduced})');
        await wait(1100);if(document.querySelector('#board .sp'))bad.push('sparkles not removed');
        S.fast=true;await until(()=>S.phase==='roll');S.fast=false;S.players[0].pos=6;L.placeAll(true);L.roll(1);await until(()=>$('pop').textContent==='Boo!',15000);await wait(60);
        if(!$('hop0').classList.contains('eek'))bad.push('no shiver at the ghost');
        S.fast=true;await until(()=>S.phase==='roll');$('homeBtn').click();
        // tapping a character on the setup screen keeps working with voices on
        const card=document.querySelector('#chars [data-c="owl"]');const had=S.selected.has('owl');card.click();if(S.selected.has('owl')===had)bad.push('character card did not toggle');
        return bad})()`);
      r.length ? fail(where + ' upgrade pack', r.join('; ')) : pass(where + ' upgrade pack', 'gardens, growing garden, trail, number sentences, voices and reactions');
      if (s.errors.length) fail(where + ' upgrade pack', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail(where + ' upgrade pack', e.message); }
    s.close();
  }

  // Privacy: record every request the browser actually makes during setup, birthday dialog, play,
  // Play again and back home. Only the game's own files (and inline data:/blob:) are allowed.
  {
    const s = await session({w: 390, h: 800});
    try {
      const flow = await s.ev(`(async()=>{const $=id=>document.getElementById(id),w=ms=>new Promise(r=>setTimeout(r,ms));
        $('cakeBtn').click();await w(200);$('nameIn').value='Sam';$('bdM').value='6';$('bdD').value='15';$('nameOk').click();await w(200);
        const L=__lg,S=L.S;S.fast=true;S.mode='tap';S.selected=new Set(['pumpkin','cat']);L.startGame();
        const t0=Date.now();while(S.phase!=='won'){if(Date.now()-t0>60000)return 'timeout';
          if(S.phase==='roll')L.roll();else if(S.phase==='tap')L.tapStep();else if(S.phase==='self')L.tapSquare(Math.min(30,S.players[S.turn].pos+S.value));await w(5)}
        await w(300);$('againBtn').click();await w(500);$('homeBtn').click();await w(300);
        $('cakeBtn').click();await w(200);$('nameClear').click();await w(200);return 'done'})()`);
      const own = 'file://' + ROOT;
      const outside = s.requests.filter(u => !(u.startsWith(own) || u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank'));
      if (flow !== 'done') fail('network', 'flow did not finish: ' + flow);
      else outside.length ? fail('network', 'requests outside the game: ' + [...new Set(outside)].join(', '))
        : pass('network', `${s.requests.length} request(s), all to the game's own files`);
      if (s.errors.length) fail('network', 'JS errors: ' + s.errors.join(' | '));
    } catch (e) { fail('network', e.message); }
    s.close();
  }

  // Classic Mode: the board game does not consult mystery squares.
  // On: seeded triggers, count-the-frogs (gentle misses, then a positive end), scenery and treasure.
  {
    const EXPECT = ["frogs","treasure","scenery","treasure","null","null","peek","treasure","scenery","treasure","null","null","peek","treasure","scenery","treasure","null","null","peek","treasure","scenery","treasure","null","null","peek","treasure","scenery","treasure","null","null","frogs","treasure","scenery","treasure","null","null"].join(",");
    const UNTIL = `const until=(c,ms=8000)=>new Promise((res,rej)=>{const t0=Date.now();(function k(){try{if(c())return res();}catch(e){return rej(e)}if(Date.now()-t0>ms)return rej(new Error("timeout"));setTimeout(k,20)})()});`;
    // Enter from the ordinary menu. Cross discoveries on long rolls in each layout.
    const journey = await session({w:360,h:740});
    try {
      const result = await journey.ev(`(async()=>{${UNTIL}
        const L=__lg,S=L.S,seen=new Set(),click=id=>document.getElementById(id).click();
        S.fast=true; S.selected=new Set(["cat"]);
        for(const mode of ["auto","self","tap","auto"]){
          S.mode=mode; S.level=2;
          if(!seen.size) click("explore"); else click("againBtn");
          seen.add(S.garden);
          if(!L.adventure || Object.keys(L.MYSTERY).some(n=>LANTERNS[n]||GHOSTS[n])) throw Error("layout "+S.garden);
          let pond=false,bloom=false;
          for(let turn=0;turn<10 && S.phase!=="won";turn++){
            await until(()=>S.phase==="roll");
            L.roll([6,6]);
            await until(()=>{
              if(S.phase==="self") L.tapSquare(Math.min(30,S.players[0].pos+12));
              if(S.phase==="tap") L.tapStep();
              if(S.phase==="frogs" && S.frogsDone){pond=true;L.tapPond(S.frogAnswer);}
              if(S.phase==="treasure" && S.gemDone){
                const row=document.querySelectorAll("#clue use");
                if(row.length!==1 && row.length!==4) throw Error("missing clue");
                const match=[...document.querySelectorAll("#picks button")].find(b=>b.querySelector("use").getAttribute("href")===row[0].getAttribute("href"));
                if(!match || match.offsetWidth<48) throw Error("no playable answer");
                match.click();
              }
              if(S.phase==="bloom"){bloom=true;click("bloomBtn");}
              return S.phase==="roll"||S.phase==="won";
            });
          }
          if(!pond||!bloom||S.phase!=="won"||document.querySelectorAll("#winStars .find").length!==4) throw Error("incomplete "+mode);
        }
        click("menuBtn"); click("goBtn");
        if(L.adventure||document.querySelector("[data-mystery]")||S.stars[2]!==4) throw Error("return to Classic");
        // Leaving during either activity must unblock Classic and cancel pending input.
        for(const scene of ["frogs","bloom","treasure"]){
          click("homeBtn"); S.level=1; S.mode="auto"; click("explore");
          const kind=scene==="frogs"?"pond":scene==="bloom"?"scenery":"treasure";
          const square=+Object.keys(L.MYSTERY).find(n=>L.MYSTERY[n]===kind);
          S.players[0].pos=square-1; L.roll(1);
          await until(()=>S.phase===scene && (S.frogsDone||S.bloomDone||S.gemDone));
          if(scene==="frogs") L.tapPond(1);
          click("homeBtn"); click("goBtn");
          await until(()=>S.phase==="roll");
          if(L.pondRunning()||S.frogsDone||S.bloomDone||S.gemDone||S.players[0].pos||
             document.querySelector("#pond.on,#bloom.on,#treasure.on,#bottom[inert],#boardWrap[inert]"))
            throw Error("leftover scene "+scene);
        }
        return seen.size;
      })()`);
      if(result!==4 || journey.errors.length) fail("mode selection",result+" gardens "+journey.errors.join(" "));
      else pass("mode selection","four adventures, all movement styles, replay, scene exits and return to Classic");
    } catch(e){ fail("mode selection",e.message); }
    finally { journey.close(); }

    const s = await session({w: 360, h: 740});
    try {
      const off = await s.ev(`(async()=>{${UNTIL}const L=__lg,S=L.S,bad=[];
        if(L.adventure) bad.push("flag on");
        const vec=[]; for(const seed of [1,2,7]) for(const v of [1,2]) for(const sq of [6,12,16,24,3,8]) vec.push(String(L.mysteryKind(seed,sq,v)));
        const vec2=[]; for(const seed of [1,2,7]) for(const v of [1,2]) for(const sq of [6,12,16,24,3,8]) vec2.push(String(L.mysteryKind(seed,sq,v)));
        if(vec.join(",")!==vec2.join(",")) bad.push("seed not stable");
        if(vec.join(",")!==${JSON.stringify(EXPECT)}) bad.push("vector "+vec.join(","));
        if(L.frogCount(1,6,1)!==4 || L.frogCount(2,6,1)!==4) bad.push("frog count");
        S.fast=true; S.mode="tap"; S.level=1; S.muted=true; S.selected=new Set(["pumpkin","cat"]);
        L.startGame(); await until(()=>S.phase==="roll");
        if(document.querySelector("[data-mystery]")) bad.push("mystery mark without the flag");
        const lab=document.querySelector('[data-n="6"]').getAttribute("aria-label");
        if(lab!=="Square 6") bad.push("square 6 label "+lab);
        async function land(from){
          await until(()=>S.phase==="roll"); const me=S.turn;
          S.players[me].pos=from; L.placeAll(true); L.roll(1);
          await until(()=>S.phase==="tap"); L.tapStep();
          await until(()=>S.phase==="roll"); return S.players[me].pos;
        }
        if(await land(5)!==6) bad.push("did not stop on 6");
        if(await land(11)!==12) bad.push("did not stop on 12");
        if(await land(15)!==16) bad.push("did not stop on 16");
        if(await land(23)!==24) bad.push("did not stop on 24");
        if(S.mysteryChecks) bad.push("mystery checks "+S.mysteryChecks);
        if(S.lastSurprise) bad.push("surprise "+S.lastSurprise);
        if(document.getElementById("pond").classList.contains("on")||document.getElementById("bloom").classList.contains("on")) bad.push("overlay open");
        if(L.pondRunning()) bad.push("animation loop");
        return bad;})()`);
      off.length ? fail("adventure off", off.join("; ")) : pass("adventure off", "same board, no mystery trigger, seed table stable");
      if (s.errors.length) fail("adventure off", "JS errors: " + s.errors.join(" | "));
    } catch (e) { fail("adventure off", e.message); }
    s.close();

    const on = await session({w: 360, h: 740, search: "?play=adventure&seed=1"});
    try {
      const hit = await on.ev(`(async()=>{${UNTIL}const L=__lg,S=L.S,bad=[];
        if(!L.adventure) bad.push("flag off");
        S.fast=true; S.mode="tap"; S.level=1; S.muted=true; S.selected=new Set(["pumpkin","cat"]);
        L.startGame(); await until(()=>S.phase==="roll");
        const marks=[...document.querySelectorAll("[data-mystery]")].map(e=>e.getAttribute("data-mystery")).sort().join(",");
        if(marks!=="pond,scenery,treasure,treasure") bad.push("marks "+marks);
        if(!document.querySelector('[data-n="6"]').getAttribute("aria-label").includes("pond")) bad.push("pond label");
        S.players[0].pos=5; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep();
        await until(()=>S.phase==="frogs" && document.getElementById("pondChoices").classList.contains("on"));
        const shown=document.querySelectorAll("#pondScene .frog.show").length;
        if(shown!==4 || S.frogAnswer!==4) bad.push("frogs "+shown+" answer "+S.frogAnswer);
        const small=[];
        document.querySelectorAll("#pondChoices button").forEach(b=>{const q=b.getBoundingClientRect(); if(q.width<48||q.height<48) small.push(Math.round(q.width)+"x"+Math.round(q.height));});
        if(document.querySelectorAll("#pondChoices button").length!==6) bad.push("choices");
        if(small.length) bad.push("choice targets "+small.join(" "));
        const hb=document.getElementById("homeBtn").getBoundingClientRect();
        const top=document.elementFromPoint(hb.left+hb.width/2, hb.top+hb.height/2);
        if(!top || top.id!=="homeBtn") bad.push("home covered");
        const ov=document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1;
        if(ov) bad.push("overflow");
        S.pondForceHidden=true; L.onPondVisibility();
        if(L.pondRunning()) bad.push("loop still running while hidden");
        const pose=document.querySelector("#frog0").getAttribute("transform");
        L.stepPond(1000);
        if(document.querySelector("#frog0").getAttribute("transform")!==pose) bad.push("moved while paused");
        S.pondForceHidden=false; L.onPondVisibility();
        if(!L.pondRunning()) bad.push("loop did not resume");
        L.tapPond(1);
        if(S.phase!=="frogs" || S.frogMisses!==1 || S.frogWon) bad.push("first miss changed the outcome");
        if(document.querySelector("#pondChoices .hint")) bad.push("hint too soon");
        L.tapPond(2);
        const hint=document.querySelector("#pondChoices .hint");
        if(!hint || hint.getAttribute("data-c")!=="4") bad.push("no glow hint");
        L.tapPond(4);
        await until(()=>S.phase==="roll");
        if(document.getElementById("pond").classList.contains("on")) bad.push("pond stuck");
        if(S.players[0].pos!==6 || !S.frogWon || S.lastSurprise!=="frogs") bad.push("frogs end pos "+S.players[0].pos+" won "+S.frogWon+" "+S.lastSurprise);
        if(L.sparkPeak()<1 || L.sparkPeak()>8) bad.push("sparks "+L.sparkPeak());
        S.adventureSeed=2; S.mysteryVisits={};
        await until(()=>S.phase==="roll");
        let me=S.turn; S.players[me].pos=5; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep(); await until(()=>S.phase==="roll");
        if(S.lastSurprise!=="peek" || S.players[me].pos!==6 || document.getElementById("pond").classList.contains("on")) bad.push("peek "+S.lastSurprise);
        S.mysteryVisits={}; await until(()=>S.phase==="roll");
        me=S.turn; S.players[me].pos=11; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep(); await until(()=>S.phase==="treasure");
        const picks=[...document.querySelectorAll("#picks button")];
        picks.filter(b=>b.dataset.pick!==S.gemAnswer).forEach(b=>b.click());
        const answer=picks.find(b=>b.dataset.pick===S.gemAnswer);
        if(!answer.classList.contains("hint")) bad.push("missing match hint");
        answer.click(); await until(()=>S.phase==="roll");
        if(S.lastSurprise!=="treasure" || S.players[me].pos!==12) bad.push("treasure "+S.lastSurprise+" "+S.players[me].pos);
        S.mysteryVisits={}; await until(()=>S.phase==="roll");
        me=S.turn; S.players[me].pos=15; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep(); await until(()=>S.phase==="bloom");
        const bb=document.getElementById("bloomBtn").getBoundingClientRect();
        if(bb.width<48||bb.height<48) bad.push("flower target "+Math.round(bb.width));
        L.tapBloom(); await until(()=>S.phase==="roll");
        if(document.getElementById("bloom").classList.contains("on") || S.lastSurprise!=="scenery" || S.players[me].pos!==16) bad.push("bloom "+S.lastSurprise);
        S.adventureSeed=1; S.fast=true; S.mode="tap"; S.selected=new Set(["pumpkin"]); L.startGame();
        const t0=Date.now(); let last="", lastT=Date.now();
        while(S.phase!=="won"){
          if(Date.now()-t0>60000){ bad.push("timeout "+S.phase); break; }
          const sig=S.phase+"/"+S.turn+"/"+S.players.map(p=>p.pos).join();
          if(sig!==last){ last=sig; lastT=Date.now(); } else if(Date.now()-lastT>8000){ bad.push("stall "+S.phase); break; }
          if(S.phase==="roll") L.roll();
          else if(S.phase==="tap") L.tapStep();
          else if(S.phase==="self") L.tapSquare(Math.min(30, S.players[S.turn].pos+S.value));
          else if(S.phase==="frogs" && document.getElementById("pondChoices").classList.contains("on")) L.tapPond(S.frogAnswer);
          else if(S.phase==="treasure" && S.gemDone) document.querySelector('[data-pick="'+S.gemAnswer+'"]').click();
          else if(S.phase==="bloom") L.tapBloom();
          await new Promise(r=>setTimeout(r,5));
        }
        if(S.phase!=="won") bad.push("not won");
        return bad;})()`);
      hit.length ? fail("adventure on", hit.join("; ")) : pass("adventure on", "frogs, peek, treasure, flower, and a full game");
      if (on.errors.length) fail("adventure on", "JS errors: " + on.errors.join(" | "));
      const own = "file://" + ROOT;
      const outside = on.requests.filter(u => !(u.startsWith(own) || u.startsWith("data:") || u.startsWith("blob:") || u === "about:blank"));
      outside.length ? fail("adventure on", "requests outside the game: " + [...new Set(outside)].join(", ")) : pass("adventure on", "no outside requests");
    } catch (e) { fail("adventure on", e.message); }
    on.close();

    const land = await session({w: 667, h: 375, search: "?play=adventure&seed=1"});
    try {
      const wide = await land.ev(`(async()=>{${UNTIL}const L=__lg,S=L.S,bad=[];
        S.fast=true; S.mode="tap"; S.level=1; S.muted=true; S.selected=new Set(["pumpkin"]);
        L.startGame(); await until(()=>S.phase==="roll");
        S.players[0].pos=5; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep();
        await until(()=>S.phase==="frogs" && document.getElementById("pondChoices").classList.contains("on"));
        document.querySelectorAll("#pondChoices button").forEach(b=>{const q=b.getBoundingClientRect(); if(q.width<48||q.height<48||q.bottom>innerHeight+1||q.right>innerWidth+1) bad.push("choice "+Math.round(q.width)+"x"+Math.round(q.height));});
        const ov=document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1;
        if(ov) bad.push("overflow");
        L.tapPond(S.frogAnswer); await until(()=>S.phase==="roll");
        return bad;})()`);
      wide.length ? fail("adventure landscape", wide.join("; ")) : pass("adventure landscape", "frog choices fit a short phone");
      if (land.errors.length) fail("adventure landscape", "JS errors: " + land.errors.join(" | "));
    } catch (e) { fail("adventure landscape", e.message); }
    land.close();

    // Repeatable timing sample through the real controls; only the die RNG is fixed.
    const paced = await session({w: 360, h: 740, search: "?play=adventure&seed=1"});
    try {
      const r = await paced.ev(`(async()=>{${UNTIL}
        const byId=id=>document.getElementById(id);
        byId("count").querySelector('[data-n="1"]').click();
        byId("modes").querySelector('[data-m="tap"]').click();
        byId("explore").click();
        const t0=performance.now(); Math.random=()=>0.99; byId("die").click();
        const pond=byId("pond"), prompt=byId("pondCue"), choices=byId("pondChoices");
        const timer=setInterval(()=>{if(getComputedStyle(byId("stepBtn")).display!=="none") byId("stepBtn").click();},30);
        try { await until(()=>pond.classList.contains("on")); } catch { throw Error("first roll never opened the pond"); } finally { clearInterval(timer); }
        const opened=performance.now();
        const promptAtOpen=prompt.textContent, focusAtOpen=document.activeElement.id;
        const inertAtOpen=byId("boardWrap").inert && byId("bottom").inert;
        const initialChoices=choices.classList.contains("on"), initialCount=byId("pondFrogs").childElementCount;
        let end, final;
        await new Promise(resolve=>{
          const obs=new MutationObserver(()=>{
            if(pond.querySelectorAll(".frog.show").length===4 && final===undefined) final=performance.now();
            if(choices.classList.contains("on")){end=performance.now(); obs.disconnect(); clearTimeout(timeout); resolve();}
          });
          const timeout=setTimeout(()=>{obs.disconnect(); resolve();},5500);
          obs.observe(pond,{subtree:true,attributes:true,attributeFilter:["class"]});
        });
        if(end===undefined) throw Error("choices never opened");
        return {intro:Math.round(opened-t0),ready:Math.round(end-opened),finalDelay:Math.round(end-final),
          promptAtOpen,focusAtOpen,inertAtOpen,initialChoices,initialCount,
          promptAtReady:prompt.textContent,visible:document.elementFromPoint(prompt.getBoundingClientRect().x+4,prompt.getBoundingClientRect().y+4)===prompt,
          labels:[...byId("pondFrogs").children].map(x=>x.textContent)};
      })()`);
      const problems=[];
      if(r.promptAtOpen!=="Watch for frogs!" || r.focusAtOpen!=="pondTitle" || !r.inertAtOpen || r.initialChoices || r.initialCount!==1) problems.push("reveal starts without a focused visible instruction or isolation");
      if(!r.visible || r.promptAtReady!=="Count the frogs. Pick the matching dots!" || r.labels.join(",")!=="Frog,Frog,Frog,Frog") problems.push("visible prompt or revisitable frog list missing");
      if(!Number.isFinite(r.finalDelay) || r.finalDelay>100 || r.ready>3600) problems.push("choices lagged behind final frog");
      const press=async(key,code,vk)=>{
        const event={key,code,windowsVirtualKeyCode:vk};
        await paced.send("Input.dispatchKeyEvent",key==="Enter"
          ? {...event,type:"keyDown",text:"\r",unmodifiedText:"\r"} : {...event,type:"rawKeyDown"});
        await paced.send("Input.dispatchKeyEvent",{type:"keyUp",key,code,windowsVirtualKeyCode:vk});
      };
      await press("Tab","Tab",9);
      if(await paced.ev("document.activeElement.dataset.c")!=="1") problems.push("keyboard did not reach first choice");
      await press("Enter","Enter",13);
      if(await paced.ev("document.getElementById('pondCue').textContent")!=="Almost! Count the frogs again.") problems.push("wrong answer feedback is not shown");
      for(let i=0;i<3;i++) await press("Tab","Tab",9);
      if(await paced.ev("document.activeElement.dataset.c")!=="4") problems.push("keyboard did not reach right choice");
      await press("Enter","Enter",13);
      if(await paced.ev("document.getElementById('pondCue').textContent")!=="Yes! Great counting!") problems.push("correct answer feedback is not shown");
      const resumed=await paced.ev(`(async()=>{${UNTIL}
        const die=document.getElementById("die"); try { await until(()=>die.classList.contains("ready")); } catch { throw Error("next turn never became ready after keyboard answer"); }
        return document.activeElement===die && !document.getElementById("bottom").inert && !document.getElementById("pond").classList.contains("on");
      })()`);
      if(!resumed) problems.push("focus or board did not return for next turn");
      problems.length ? fail("adventure timing and keyboard",problems.join("; ")) : pass("adventure timing and keyboard",
        `roll to pond ${r.intro} ms; pond to choices ${r.ready} ms; final frog to choices ${r.finalDelay} ms; keyboard completes and resumes`);
      if(paced.errors.length) fail("adventure timing and keyboard",paced.errors.join(" | "));
    } catch(e) { fail("adventure timing and keyboard",e.message); }
    paced.close();

    const quiet = await session({w: 360, h: 740, reduced: true, search: "?play=adventure&seed=1"});
    try {
      const rm = await quiet.ev(`(async()=>{${UNTIL}const L=__lg,S=L.S,bad=[];
        if(!matchMedia("(prefers-reduced-motion: reduce)").matches) bad.push("reduce not emulated");
        S.fast=true; S.mode="tap"; S.level=1; S.muted=true; S.selected=new Set(["pumpkin"]);
        L.startGame(); await until(()=>S.phase==="roll");
        S.players[0].pos=5; L.placeAll(true); L.roll(1);
        await until(()=>S.phase==="tap"); L.tapStep();
        await until(()=>S.phase==="frogs" && document.getElementById("pondChoices").classList.contains("on"));
        const pose=()=>document.querySelector("#frog0").getAttribute("transform");
        const a=pose(); await new Promise(r=>setTimeout(r,250)); const b=pose();
        if(a!==b || !/^translate\\(0 0(\\.00)?\\)$/.test(a)) bad.push("frog moved: "+a+" -> "+b);
        L.tapPond(1);
        const btn=document.querySelector("#pondChoices button.nope");
        if(!btn || getComputedStyle(btn).animationName!=="none") bad.push("miss still animates");
        L.tapPond(2);
        if(!document.querySelector("#pondChoices .hint")) bad.push("hint missing");
        L.tapPond(4);
        await until(()=>S.phase==="roll");
        if(!S.frogWon || document.getElementById("pond").classList.contains("on")) bad.push("did not finish");
        if(L.sparkPeak()!==0) bad.push("sparks "+L.sparkPeak());
        if(L.pondRunning()) bad.push("loop left running");
        return bad;})()`);
      rm.length ? fail("adventure reduced", rm.join("; ")) : pass("adventure reduced", "frogs stay still, no sparks, still finishes");
      if (quiet.errors.length) fail("adventure reduced", "JS errors: " + quiet.errors.join(" | "));
    } catch (e) { fail("adventure reduced", e.message); }
    quiet.close();
  }

  // Service worker file list must match what is in the repo.
  {
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const m = sw.match(/FILES\s*=\s*\[([\s\S]*?)\]/);
    if (!m) fail('sw.js', 'FILES list not found');
    else {
      const files = [...m[1].matchAll(/["']([^"']+)["']/g)].map(x => x[1]).filter(f => f !== './' && f !== '.');
      const missing = files.filter(f => !fs.existsSync(path.join(ROOT, f.replace(/^\.\//, ''))));
      missing.length ? fail('sw.js', 'FILES lists missing files: ' + missing.join(', ')) : pass('sw.js', `${files.length} cached files exist`);
    }
  }

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}
main().catch(e => { console.log('FAIL runner: ' + e.stack); process.exit(1); });
