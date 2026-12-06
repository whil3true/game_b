import { Buffer } from 'node:buffer';
import { build } from 'esbuild';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { browserSession } from './browser.mjs';
await mkdir('artifacts/bake',{recursive:true});
await build({entryPoints:['scripts/bake-entry.ts'],bundle:true,format:'esm',outfile:'dist/bake.js',minify:true});
await writeFile('dist/bake.html','<!doctype html><link rel="icon" href="./art/seal.png"><style>html,body,canvas{width:100%;height:100%;margin:0}</style><canvas></canvas><script type="module" src="./bake.js"></script>');
const session=await browserSession();const {page}=session;
try{
 await page.goto(session.base+'bake.html');await page.waitForFunction(()=>typeof window.bakeTile==='function');
 await page.waitForLoadState('networkidle');const photo=await page.evaluate(()=>window.bakeTitle());
 await writeFile('artifacts/bake/title.png',Buffer.from(photo,'base64'));
 for(const channel of ['colour','depth','colour-cut','depth-cut']){
   for(let y=0;y<4;y++)for(let x=0;x<4;x++){
     const bytes=await page.evaluate(([i,j,d,c])=>window.bakeTile(i,j,d,c),[x,y,channel.startsWith('depth'),channel.endsWith('cut')]);
     await writeFile('artifacts/bake/'+channel+'-'+x+'-'+y+'.png',Buffer.from(bytes,'base64'));
   }
 }
 execFileSync('python3',['scripts/stitch.py'],{stdio:'inherit'});
 if(session.errors.length)throw Error(session.errors.join('\n'));
}finally{await session.close();await rm('dist/bake.html',{force:true});await rm('dist/bake.js',{force:true});}
