import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {crc32} from 'node:zlib';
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

test('file-only release requires an explicit launch file and no directory precache entry',()=>{
 const dir=mkdtempSync(join(tmpdir(),'lg-file-host-fixture-'));try{
  for(const e of collect()){const dest=join(dir,e.path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,e.data)}
  const sw=join(dir,'sw.js'),originalSW=readFileSync(sw,'utf8');
  writeFileSync(sw,originalSW.replace('"./index.html"','"./", "./index.html"'));
  assert.throws(()=>collect(dir),/Unexpected runtime list/);
  writeFileSync(sw,originalSW);
  const manifestPath=join(dir,'manifest.webmanifest');
  const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  manifest.start_url='./';
  writeFileSync(manifestPath,JSON.stringify(manifest));
  assert.throws(()=>collect(dir),/Unexpected app scope or icon reference/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
