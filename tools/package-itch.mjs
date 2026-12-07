// Stage the approved HTML game only. No upload, deployment or ZIP dependency.
import {readFileSync,mkdirSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {itchManifest} from './itch-manifest.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=resolve(process.argv[2]||'itch-staging');
if(existsSync(out))throw Error('Choose a new empty output path; refusing to overwrite.');
const sw=readFileSync(resolve(root,'sw.js'),'utf8');
const list=sw.match(/const FILES\s*=\s*\[([\s\S]*?)\];/);
if(!list)throw Error('Missing precache list');
const files=[...new Set([...list[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]).filter(x=>x!=='./').map(x=>x.replace(/^\.\//,'')))].sort();
for(const p of ['index.html','manifest.webmanifest','favicon.svg'])if(!files.includes(p))throw Error('Missing required file '+p);
files.push('sw.js');files.sort();
const manifest=files.map(p=>{
 if(isAbsolute(p)||p.split('/').some(x=>!x||x==='..'||x==='.')||p.includes('\\'))throw Error('Unsafe path '+p);
 const source=resolve(root,p),rel=relative(root,source);
 if(rel.startsWith('..'+sep)||isAbsolute(rel)||!statSync(source).isFile())throw Error('Invalid source '+p);
 const original=readFileSync(source);
 const data=p==='manifest.webmanifest'?itchManifest(original):original;
 return {data,path:p,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
});
mkdirSync(out,{recursive:true});
for(const f of manifest){const dst=resolve(out,f.path);mkdirSync(dirname(dst),{recursive:true});writeFileSync(dst,f.data)}
console.log(JSON.stringify({output:out,files:manifest.map(({data,...entry})=>entry)},null,2));
