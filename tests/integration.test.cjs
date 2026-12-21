// Integration guard: exercise the actual runtime audio and landing code with deterministic stubs.
// Not a browser or audible listening test.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function audioHarness(){
 const start=html.indexOf('/* Optional background audio:');
 const end=html.indexOf('const PENT =',start);
 assert.ok(start>=0&&end>start,'audio runtime found');
 const levels={musicLevel:{value:'0'},ambientLevel:{value:'0'},effectsLevel:{value:'100'}};
 const game={classList:{contains:()=>true},addEventListener:(k,fn)=>{listeners['game:'+k]=fn}};
 const listeners={},timers=new Map(),nodes=[];let sequence=0,created=0;
 const S={muted:false},document={hidden:false,addEventListener:(k,fn)=>listeners[k]=fn},window={addEventListener:(k,fn)=>listeners[k]=fn};
 const actx={state:'running',currentTime:10,destination:{},resume:async()=>{actx.state='running'},createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}),createOscillator:()=>{
  const o={frequency:{},connect:g=>g,start(){},stop(){o.stops++},disconnect(){},stops:0};nodes.push(o);return o;
 }};
 const $=id=>id==='game'?game:levels[id];
 const audio=()=>{created++;return actx};
 const setTimeout=(fn,delay)=>{const id=++sequence;timers.set(id,{fn,delay});return id};
 const clearTimeout=id=>timers.delete(id);
 const api=new Function('$','S','document','window','actx','audio','setTimeout','clearTimeout','stopEffects',html.slice(start,end)+'\nreturn {startBackground,stopBackground,woodland,status:()=>({active:bgActive,nodes:bgNodes.size})};')($,S,document,window,actx,audio,setTimeout,clearTimeout,()=>{});
 return {api,S,document,levels,listeners,timers,nodes,actx,created:()=>created};
}
test('background audio is opt-in and does not create a context at zero volume',async()=>{
 const h=audioHarness();await h.api.startBackground();assert.equal(h.created(),0);assert.equal(h.nodes.length,0);assert.equal(h.timers.size,0);
});
test('music schedules one bounded loop and stops all queued nodes when hidden',async()=>{
 const h=audioHarness();h.levels.musicLevel.value='50';await h.api.startBackground();
 assert.equal(h.api.status().nodes,30);assert.equal(h.timers.size,1);
 h.document.hidden=true;h.listeners.visibilitychange();assert.equal(h.api.status().active,false);assert.equal(h.api.status().nodes,0);assert.equal(h.timers.size,0);assert.ok(h.nodes.every(o=>o.stops===2));
 h.document.hidden=false;assert.equal(h.timers.size,0);
});
test('explicit interaction restarts ambience and repeated starts cancel old loops',async()=>{
 const h=audioHarness();h.levels.ambientLevel.value='50';await h.api.startBackground();assert.equal(h.api.status().nodes,5);
 await h.api.startBackground();assert.equal(h.timers.size,1);assert.equal(h.api.status().nodes,5);assert.ok(h.nodes.slice(0,5).every(o=>o.stops===2));
 h.listeners.pagehide();assert.equal(h.timers.size,0);assert.equal(h.api.status().nodes,0);
});
test('pending audio resume cannot restart after a stop',async()=>{
 const h=audioHarness();h.levels.musicLevel.value='50';h.actx.state='suspended';let resolve;
 h.actx.resume=()=>new Promise(r=>{resolve=()=>{h.actx.state='running';r()}});
 const pending=h.api.startBackground();h.api.stopBackground();resolve();await pending;assert.equal(h.timers.size,0);assert.equal(h.api.status().nodes,0);
});
test('birthday and ordinary landings have distinct cues and identical destinations',async()=>{
 const start=html.indexOf('async function landSpecial('),end=html.indexOf('function tapStep(',start);assert.ok(start>=0&&end>start);
 for(const birthday of [false,true])for(const pos of [3,7]){
  let p={pos},seen=[],sounds=[];
  const run=new Function('LANTERNS','GHOSTS','S','sleep','bday','popNumber','say','sfx','END','placeToken','hopToken','juice',html.slice(start,end)+'\nreturn landSpecial;')({3:5},{7:-2},{turnToken:1},async()=>{},()=>birthday,x=>seen.push(String(x)),()=>{},Object.fromEntries(['up','boo','bday'].map(k=>[k,()=>sounds.push(k)])),30,()=>{},()=>{},()=>{});
  await run(p,0,1);assert.equal(p.pos,pos===3?8:5);assert.equal(sounds[0],pos===7?'boo':birthday?'bday':'up');assert.equal(seen[0],pos===7?'Boo!':birthday?'🎂':'↑');
 }
});
