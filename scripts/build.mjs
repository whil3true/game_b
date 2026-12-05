import { build } from 'esbuild';
import { mkdir, cp, rm, writeFile, readFile } from 'node:fs/promises';
const out = 'dist';
await rm(out,{recursive:true,force:true});
await mkdir(out+'/fonts',{recursive:true});
await mkdir(out+'/licenses',{recursive:true});
await cp('public',out,{recursive:true});
await cp('licenses',out+'/licenses',{recursive:true});
await cp('THIRD_PARTY_NOTICES.md',out+'/THIRD_PARTY_NOTICES.md');
let fontCSS='';
for(const [pkg,name,weight] of [['cormorant-garamond','Cormorant',600],['ibm-plex-mono','Plex',400]]){
  for(const subset of ['cyrillic','latin']){
    const file=pkg+'-'+subset+'-'+weight+'-normal.woff2';
    await cp('node_modules/@fontsource/'+pkg+'/files/'+file,out+'/fonts/'+file);
    const range=subset==='cyrillic'?'U+0400-052F,U+2116':'U+0000-024F,U+2000-206F,U+2190-21FF';
    fontCSS+="@font-face{font-family:"+name+";font-style:normal;font-weight:"+weight+";font-display:swap;src:url('./fonts/"+file+"') format('woff2');unicode-range:"+range+"}\n";
  }
}
await writeFile(out+'/fonts.css',fontCSS);
await cp('node_modules/three/LICENSE',out+'/licenses/three.txt');
for(const pkg of ['cormorant-garamond','ibm-plex-mono'])await cp('node_modules/@fontsource/'+pkg+'/LICENSE',out+'/licenses/'+pkg+'.txt');
const result=await build({entryPoints:['src/main.ts'],bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'eof',outfile:out+'/game.js',metafile:true});
await mkdir('artifacts',{recursive:true});await writeFile('artifacts/bundle-inputs.json',JSON.stringify(result.metafile,null,2));
await writeFile(out+'/.nojekyll','');
console.log('Static release built from '+Object.keys(result.metafile.inputs).length+' modules; JS '+(await readFile(out+'/game.js')).length+' bytes.');
