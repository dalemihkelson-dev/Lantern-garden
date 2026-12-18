// Static colour checks complement browser focus, sizing and screen-reader tests.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {contrast,touchTarget}=require('./studio-accessibility.mjs');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
function css(selector){const pattern=selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const m=html.match(new RegExp(pattern+'\\{([^}]+)\\}'));assert.ok(m,'Missing rule '+selector);return m[1]}
function value(rule,name){const m=rule.match(new RegExp('(?:^|;)\\s*'+name+'\\s*:\\s*([^;]+)'));assert.ok(m,'Missing '+name);return m[1].trim()}
const root=css(':root'),birthday=css('body.bday');
function resolve(v,theme){if(v==='#fff'||v==='white')return '#ffffff';const m=v.match(/^var\((--[\w-]+)(?:,[^)]+)?\)$/);if(m){const key=m[1];return resolve(theme==='birthday'&&birthday.includes(key+':')?value(birthday,key):value(root,key),theme)}return v}
const pairs=[['Play/Done button','.big-btn','color','background'],['Live counting cue','#voiceCue','color','background'],['Sound settings dialog','#audioSettings','color','background'],['Player count','.cnt','color','background']];
test('critical opaque text colours meet 4.5:1 in normal and birthday themes',()=>{
 for(const theme of ['normal','birthday'])for(const [name,sel,fg,bg] of pairs){const rule=css(sel),ratio=contrast(resolve(value(rule,fg),theme),resolve(value(rule,bg),theme));assert.ok(ratio>=4.5,name+' '+theme+' '+ratio.toFixed(2));}
});
test('selected control indicators and focus rings meet 3:1 against their opaque panels',()=>{
 for(const theme of ['normal','birthday']){
  const panel=resolve('var(--panel)',theme),teal=resolve('var(--teal)',theme),amber=resolve('var(--amber)',theme);
  assert.ok(contrast(teal,panel)>=3);assert.ok(contrast(amber,panel)>=3);
 }
});
test('declared sound sliders and short-screen corner buttons meet 48px sizing target',()=>{
 const slider=css('#audioSettings input');assert.equal(parseInt(value(slider,'min-height')),48);
 const corners=[...html.matchAll(/#(?:cakeBtn|audioOpen)\{([^}]+)\}/g)].map(m=>m[1]).filter(r=>r.includes('width:')&&r.includes('height:'));
 assert.ok(corners.length>=4);for(const c of corners)assert.ok(touchTarget(parseInt(value(c,'width')),parseInt(value(c,'height'))));
});
