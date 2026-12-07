import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {crc32} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {collect,archive,build} from '../tools/build-itch.mjs';
test('archive includes exactly runtime files with valid CRC and central directory',()=>{
 const entries=collect(),zip=archive(entries);assert.equal(entries.length,11);assert.ok(entries.some(e=>e.path==='index.html'));
 const end=zip.length-22;assert.equal(zip.readUInt32LE(end),0x06054b50);assert.equal(zip.readUInt16LE(end+10),11);
 const centralStart=zip.readUInt32LE(end+16);let off=0,cd=centralStart;
 for(const e of entries){
  assert.equal(zip.readUInt32LE(off),0x04034b50);assert.equal(zip.readUInt16LE(off+8),0);
  const size=zip.readUInt32LE(off+18),len=zip.readUInt16LE(off+26),start=off+30+len;
  assert.equal(zip.subarray(off+30,start).toString(),e.path);const data=zip.subarray(start,start+size);
  assert.deepEqual(data,e.data);assert.equal(zip.readUInt32LE(off+14),crc32(data));
  assert.equal(zip.readUInt32LE(cd),0x02014b50);assert.equal(zip.readUInt32LE(cd+42),off);assert.equal(zip.readUInt32LE(cd+16),crc32(data));assert.equal(zip.subarray(cd+46,cd+46+len).toString(),e.path);
  cd+=46+len;off=start+size;
 }
 assert.equal(off,centralStart);assert.equal(cd,end);assert.equal(zip.readUInt32LE(end+12),end-centralStart);
 assert.deepEqual(archive(entries),zip);
});
test('actual archive writes identical bytes twice and refuses overwrite',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lg-package-'));try{
  const a=join(dir,'a.zip'),b=join(dir,'b.zip'),ma=build(a),mb=build(b);
  assert.equal(ma.sha256,mb.sha256);assert.equal(ma.sha256,createHash('sha256').update(readFileSync(a)).digest('hex'));assert.deepEqual(readFileSync(a),readFileSync(b));assert.throws(()=>build(a),/overwrite/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('rejects unexpected runtime paths and missing runtime assets',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lg-package-fixture-'));try{
  for(const e of collect()){const dest=join(dir,e.path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,e.data)}
  const sw=join(dir,'sw.js'),original=readFileSync(sw,'utf8');writeFileSync(sw,original.replace('"./index.html"','"./index.html", "./tests/private.txt"'));assert.throws(()=>collect(dir),/Unexpected runtime list/);
  writeFileSync(sw,original);rmSync(join(dir,'art/night-garden.svg'));assert.throws(()=>collect(dir));
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('standalone keeps its legacy identity while both itch outputs use an explicit launch file',()=>{
 const source=readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8');
 assert.equal(JSON.parse(source).start_url,'./');
 assert.equal(Object.hasOwn(JSON.parse(source),'id'),false);
 const entries=collect(),packaged=entries.find(e=>e.path==='manifest.webmanifest').data;
 assert.deepEqual(JSON.parse(packaged),{...JSON.parse(source),start_url:'./index.html'});
 const dir=mkdtempSync(join(tmpdir(),'lg-manifest-targets-'));try{
  const staged=join(dir,'staged');
  const report=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('../tools/package-itch.mjs',import.meta.url)),staged],{encoding:'utf8'}));
  assert.deepEqual(readFileSync(join(staged,'manifest.webmanifest')),packaged);
  assert.equal(report.files.find(e=>e.path==='manifest.webmanifest').sha256,createHash('sha256').update(packaged).digest('hex'));
  assert.equal(readFileSync(new URL('../manifest.webmanifest',import.meta.url),'utf8'),source);
  for(const e of entries){const dest=join(dir,e.path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,e.data)}
  const manifestPath=join(dir,'manifest.webmanifest');
  assert.throws(()=>collect(dir),/Unexpected hosted manifest identity or scope/);
  writeFileSync(manifestPath,source);
  assert.equal(JSON.parse(collect(dir).find(e=>e.path==='manifest.webmanifest').data).start_url,'./index.html');
  const sw=join(dir,'sw.js');
  writeFileSync(sw,readFileSync(sw,'utf8').replace('"./index.html"','"./", "./index.html"'));
  assert.throws(()=>collect(dir),/Unexpected runtime list/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
