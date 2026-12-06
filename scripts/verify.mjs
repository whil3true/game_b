import assert from 'node:assert/strict';
import {readdir,readFile,stat} from 'node:fs/promises';
import {join,extname} from 'node:path';
const forbidden=/\.(?:svgz?|eps|ai|wmf|emf|pdf)$/i;
const vectorText=/<\s*svg(?:\s|>)|data\s*:\s*image\/svg|image\/svg\+xml|%3csvg(?:%20|%3e)|\.svgz?(?:["'?#)\s]|$)/i;
async function walk(dir){
  const files=[];for(const it of await readdir(dir,{withFileTypes:true})){const p=join(dir,it.name);if(it.isDirectory())files.push(...await walk(p));else files.push(p);}return files;
}
const files=await walk('dist');let bytes=0;
for(const f of files){
  assert.ok(!forbidden.test(f),'vector file '+f);const b=await readFile(f);bytes+=b.length;
  assert.ok(!vectorText.test(b.toString('latin1')),'vector markup in '+f);
  if(['.html','.css'].includes(extname(f)))assert.doesNotMatch(b.toString(),/https?:\/\/|(?:src|href)=["']\//,'non-local resource '+f);
  if(extname(f)==='.js')assert.doesNotMatch(b.toString(),/https?:\/\/(?:localhost|127\.0\.0\.1)/i);
}
for(const f of [...await walk('public'),...await walk('src')]){assert.ok(!forbidden.test(f));if(/\.(?:ts|html|css)$/.test(f))assert.doesNotMatch(await readFile(f,'utf8'),vectorText);}
for(const f of ['index.html','game.js','style.css','fonts.css','art/coast.webp','art/sounding.png','art/frontispiece.webp','art/coast-cut.webp','art/sounding-cut.png','art/cover-field.png','sound/undertow.ogg','sound/chartroom.ogg','sound/soundings.ogg','licenses/three.txt','licenses/cormorant-garamond.txt','licenses/ibm-plex-mono.txt','THIRD_PARTY_NOTICES.md'])assert.ok((await stat('dist/'+f)).size>0,f);
const assets=await readFile('dist/art/sounding.png');assert.equal(assets.readUInt32BE(16),4096);assert.equal(assets.readUInt32BE(20),3072);
const meta=JSON.parse(await readFile('artifacts/bundle-inputs.json','utf8')),runtime=Object.keys(meta.inputs).filter(k=>k.includes('node_modules'));
assert.ok(runtime.length>0&&runtime.every(k=>k.startsWith('node_modules/three/')),'unexpected shipped code '+runtime);
for(const [pkg,pattern] of [['three',/MIT License|Permission is hereby granted/],['cormorant-garamond',/SIL OPEN FONT LICENSE/i],['ibm-plex-mono',/SIL OPEN FONT LICENSE/i]])assert.match(await readFile('dist/licenses/'+pkg+'.txt','utf8'),pattern);
console.log(files.length+' files, '+bytes+' bytes; resources, code closure, notices and image-format checks passed.');
