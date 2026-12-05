const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
test('visual cues do not dispatch synthetic narration',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const body=html.match(/function say\(text\)\{([\s\S]*?)\n\}/)[1];
 const el={textContent:''};
 let calls=0;
 const say=new Function('$','speechSynthesis','SpeechSynthesisUtterance','text',body);
 for(const cue of ["Pumpkin's turn!",'3','Happy birthday!']){
  say(()=>el,{speak:()=>calls++},function(){calls++},cue);
  assert.equal(el.textContent,cue);
 }
 assert.equal(calls,0);
});
