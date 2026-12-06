const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function harness(){
 const S={muted:false},document={hidden:false},nodes=[],gains=[];
 const a={currentTime:10,destination:{},createOscillator:()=>{const o={frequency:{},stops:0,connect:g=>g,start(t){o.at=t},stop(){o.stops++},disconnect(){o.disconnected=true}};nodes.push(o);return o},createGain:()=>{const g={gain:{setValueAtTime(){},linearRampToValueAtTime(v){g.peak=v},exponentialRampToValueAtTime(v){g.tail=v}},connect(){},disconnect(){g.disconnected=true}};gains.push(g);return g}};
 let volume=1,calls=0;
 const src=html.slice(html.indexOf('const fxNodes='),html.indexOf('/* Optional background audio:'));
 const api=new Function('S','document','audio','level',src+'\nreturn {tone,stopEffects,size:()=>fxNodes.size};')(S,document,()=>{calls++;return a},()=>volume);
 return {S,document,nodes,gains,api,volume:v=>volume=v,calls:()=>calls};
}
test('queued effects stop and registry clears on cancellation',()=>{
 const h=harness();h.api.tone(440,.3,'sine',.2,1);h.api.tone(500);assert.equal(h.api.size(),2);h.api.stopEffects();assert.equal(h.api.size(),0);assert.ok(h.nodes.every(n=>n.stops===2));h.api.stopEffects();assert.ok(h.nodes.every(n=>n.stops===2));
});
test('ended effects disconnect both audio nodes',()=>{
 const h=harness();h.api.tone(440);h.nodes[0].onended();assert.equal(h.api.size(),0);assert.equal(h.nodes[0].disconnected,true);assert.equal(h.gains[0].disconnected,true);
});
test('muted, hidden and zero-volume effects do not create a context',()=>{
 const h=harness();h.S.muted=true;h.api.tone(440);h.S.muted=false;h.document.hidden=true;h.api.tone(440);h.document.hidden=false;h.volume(0);h.api.tone(440);assert.equal(h.calls(),0);
});
test('low volume decay stays below the peak',()=>{
 const h=harness();h.volume(.0001);h.api.tone(440);assert.ok(h.gains[0].tail>0&&h.gains[0].tail<h.gains[0].peak);
});
test('lifecycle hooks cancel queued effects',()=>{
 for(const key of ['if(document.hidden){stopBackground();stopEffects()}','pagehide",()=>{stopBackground();stopEffects()}','if(id!=="game"){stopBackground();stopEffects();}','if(S.muted){stopBackground();stopEffects();}','againBtn").onclick = () => { stopEffects();'])assert.ok(html.includes(key),key);
});
