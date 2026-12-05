import {mkdir,writeFile,rm} from 'node:fs/promises';
import {Buffer} from 'node:buffer';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import {browserSession,click,read} from './browser.mjs';
import {Driver} from './drive.mjs';
const dir='artifacts/film',s=await browserSession({width:1152,height:720}),p=s.page,driver=new Driver(p);
await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
const cdp=await p.context().newCDPSession(p),samples=[],writes=[];
cdp.on('Page.screencastFrame',e=>{
 const name='frame-'+String(samples.length).padStart(6,'0')+'.jpg';
 samples.push({name,time:e.metadata.timestamp??Date.now()/1000});writes.push(writeFile(dir+'/'+name,Buffer.from(e.data,'base64')));
 void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{});
});
try{
 await p.goto(s.base+'?diagnostics=1&seed=1729');await p.locator('body[data-ready]').waitFor();await p.evaluate(()=>document.fonts.ready);
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:76,maxWidth:1152,maxHeight:720,everyNthFrame:2});
 await p.waitForTimeout(1100);await click(p,'new');
 let last='',outcome=null;const start=performance.now();
 while(performance.now()-start<140000){
  const q=await driver.step();const name=q.screen+'/'+q.run.area;
  if(name!==last){console.log(name,Math.round(q.run.time),q.run.player.hp);last=name;}
  if(q.screen==='won'||q.screen==='lost'){outcome=q;break;}await p.waitForTimeout(65);
 }
 await driver.move(0,0);await p.waitForTimeout(1000);await cdp.send('Page.stopScreencast');await Promise.all(writes);
 if(samples.length<5)throw Error('Screen recording empty');
 const ff=['ffconcat version 1.0'];
 samples.forEach((s,i)=>{ff.push('file '+s.name);ff.push('duration '+(i+1<samples.length?Math.max(.015,samples[i+1].time-s.time):.25).toFixed(4));});ff.push('file '+samples.at(-1).name);
 await writeFile(dir+'/frames.txt',ff.join('\n')+'\n');await mkdir('docs/media',{recursive:true});
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',dir+'/frames.txt','-vf','fps=20,scale=960:-2','-pix_fmt','yuv420p','-c:v','libx264','-preset','veryfast','-crf','25','-movflags','+faststart','docs/media/voyage.mp4']);
 const q=await read(p);await writeFile('artifacts/playthrough.json',JSON.stringify({seed:1729,screen:q.screen,time:q.run.time,kills:q.run.kills,courts:q.run.visited,tuned:q.run.tuned,casts:q.run.player.casts,returns:q.run.player.returns,crossings:q.run.crossings,perks:q.run.perks,hp:q.run.player.hp,frameCount:samples.length,recordingSeconds:samples.at(-1).time-samples[0].time,errors:s.errors},null,2));
 if(!outcome||s.errors.length)throw Error('Incomplete real-input voyage '+JSON.stringify(s.errors));
}finally{await s.close();}
