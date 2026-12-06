// Build a local, reproducible itch.io archive. No upload or deployment.
// Node 22+; standard library only. Archive uses STORE (no compression).
import {readFileSync,writeFileSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {crc32} from 'node:zlib';
import {itchManifest} from './itch-manifest.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const APPROVED=Object.freeze(['art/night-garden.svg','art/victory-woodland-frame.svg','favicon.svg','icons/apple-touch-icon.png','icons/favicon-32.png','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','index.html','manifest.webmanifest','sw.js'].sort());
const hash=data=>createHash('sha256').update(data).digest('hex');
export function collect(root=ROOT){
 root=realpathSync(root);
 const safeRead=p=>{
  const src=resolve(root,p),rel=relative(root,src);
  if(rel.startsWith('..'+sep)||isAbsolute(rel)||!lstatSync(src).isFile()||realpathSync(src)!==src)throw Error('Unsafe runtime file '+p);
  const data=readFileSync(src);if(data.length===0||data.length>16*1024*1024)throw Error('Invalid runtime file size '+p);
  return data;
 };
 const sw=safeRead('sw.js').toString('utf8'),m=sw.match(/const FILES\s*=\s*\[([\s\S]*?)\];/);
 if(!m)throw Error('Missing precache list');
 const listed=[...m[1].matchAll(/"([^"]+)"/g)].map(x=>x[1]).map(x=>x.replace(/^\.\//,''));
 const actual=[...listed,'sw.js'].sort();
 if(JSON.stringify(actual)!==JSON.stringify(APPROVED))throw Error('Unexpected runtime list; review and explicitly update approved files');
 const entries=APPROVED.map(path=>({path,data:safeRead(path)}));
 const manifestEntry=entries.find(e=>e.path==='manifest.webmanifest');
 manifestEntry.data=itchManifest(manifestEntry.data);
 const manifest=JSON.parse(manifestEntry.data.toString('utf8'));
 if(manifest.start_url!=='./index.html'||manifest.scope!=='./'||!Array.isArray(manifest.icons)||manifest.icons.some(i=>!APPROVED.includes(i.src)))throw Error('Unexpected app scope or icon reference');
 return entries;
}
export function archive(entries){
 if(entries.length!==APPROVED.length||JSON.stringify(entries.map(e=>e.path))!==JSON.stringify(APPROVED))throw Error('Unexpected archive contents');
 const local=[],central=[];let offset=0;
 for(const {path,data} of entries){
  if(!Buffer.isBuffer(data)||!data.length||data.length>16*1024*1024)throw Error('Invalid entry '+path);
  const name=Buffer.from(path,'utf8'),crc=crc32(data);
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(0x21,12);h.writeUInt32LE(crc,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(0x21,14);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(offset,42);
  local.push(h,name,data);central.push(c,name);offset+=h.length+name.length+data.length;
 }
 const cd=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(cd.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...local,cd,end]);
}
export function build(out,root=ROOT){
 if(existsSync(out))throw Error('Refusing to overwrite existing archive');
 const entries=collect(root),zip=archive(entries);
 writeFileSync(out,zip,{flag:'wx'});
 return {bytes:zip.length,sha256:hash(zip),files:entries.map(e=>({path:e.path,bytes:e.data.length,sha256:hash(e.data)}))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=resolve(process.argv[2]||'lantern-garden-qa.zip');
 console.log(JSON.stringify({output:out,...build(out)},null,2));
}
