// Privacy guard: the game must stay offline and store only the three documented keys.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const html=read('index.html'), sw=read('sw.js'), manifest=read('manifest.webmanifest');

test('game makes no network requests of its own',()=>{
 for(const api of ['fetch(','XMLHttpRequest','sendBeacon','new WebSocket','EventSource','navigator.geolocation','mediaDevices','document.cookie','indexedDB','sessionStorage','<iframe','<link rel="preconnect"'])
  assert.ok(!html.includes(api),`index.html must not use ${api}`);
});

test('no external URLs in game files (SVG namespaces aside)',()=>{
 for(const [name,src] of [['index.html',html],['sw.js',sw],['manifest.webmanifest',manifest]]){
  const urls=(src.match(/https?:\/\/[^\s"'<>)]+/g)||[]).filter(u=>!u.startsWith('http://www.w3.org/'));
  assert.deepEqual(urls,[],`${name} has external URLs`);
 }
});

test('service worker only handles same-origin GETs',()=>{
 assert.match(sw,/req\.method !== "GET" \|\| new URL\(req\.url\)\.origin !== location\.origin\) return;/);
});

test('localStorage keys are exactly lg.stars, lg.bname, lg.bdate',()=>{
 const calls = [...html.matchAll(/(?<!function )\bls(?:Get|Set)\s*\(\s*([^,)]*)/g)];
 const keys = new Set();
 for (const [,arg] of calls) {
  const literal = arg.trim().match(/^(['"])([^'"]+)\1$/);
  assert.ok(literal, 'storage helper needs a documented literal key: '+arg);
  keys.add(literal[2]);
 }
 assert.deepEqual([...keys].sort(), ['lg.bdate','lg.bname','lg.stars']);
 const uses=html.match(/localStorage\.\w+\([^)]*\)/g)||[];
 assert.ok(uses.length>0 && uses.every(u=>/^localStorage\.(getItem|setItem|removeItem)\(k[,)]/.test(u)),'storage goes through the one helper: '+uses.join(' '));
});

test('no hard-coded birthday dates',()=>{
 assert.ok(!/Dec(ember)?\s*\d{1,2}\s*[-–]\s*Jan/i.test(html));
 assert.ok(!/new Date\(\s*\d{4}\s*,\s*\d/.test(html),'no fixed calendar dates (a fixed year with a variable month, used for days-in-month, is fine)');
});
