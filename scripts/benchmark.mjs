import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {browserSession,click,read} from './browser.mjs';
import {Driver} from './drive.mjs';
const ms=Number(process.env.BENCH_SECONDS||60)*1000,viewport={width:1920,height:1080};
const s=await browserSession(viewport),p=s.page,driver=new Driver(p);
function series(values){
 const a=values.slice().sort((x,y)=>x-y),sum=a.reduce((n,v)=>n+v,0);
 const at=q=>a[Math.min(a.length-1,Math.ceil(q*a.length)-1)];
 return {samples:a.length,mean:sum/a.length,p95:at(.95),p99:at(.99),max:a[a.length-1]};
}
try{
 await p.goto(s.base+'?diagnostics=1&seed=1729');await p.locator('body[data-ready]').waitFor();await click(p,'new');
 await p.waitForTimeout(1000);let q=await read(p);const offset=q.stats.activeMs.length,start=performance.now(),memoryStart=q.memory;let lastScreen='',finished=0,active=0;
 while(active<ms&&performance.now()-start<ms+90000){
   const st=await driver.step();
   if(st.screen==='won'||st.screen==='lost'){if(st.screen==='won')finished++;await click(p,'retry');}
   if(st.screen!==lastScreen){console.log(st.screen,'court',st.run?.area);lastScreen=st.screen;}
   await p.waitForTimeout(75);q=await read(p);active=q.stats.activeMs.slice(offset).reduce((a,v)=>a+v,0);
 }
 const intervals=q.stats.activeMs.slice(offset),interval=series(intervals),cpu=series(q.stats.cpuMs.slice(offset));
 if(active<ms||interval.samples<10)throw Error('Insufficient gameplay sampling');
 const report={browser:s.browser.version(),renderer:q.stats.renderer,viewport,drawing:q.drawing,seed:1729,quality:'Auto',
  method:'Keyboard and mouse through the standard game entry. Active gameplay intervals include draw submission, driver input, browser scheduling and compositing. CSS UI uses the full viewport.',activeSeconds:active/1000,wallSeconds:(performance.now()-start)/1000,
  fps:1000/interval.mean,frameMs:interval,cpuMainFrameMs:cpu,peakDrawCalls:q.stats.maxDraws,peakSubmittedTriangles:q.stats.maxTriangles,memoryStart,memoryEnd:q.memory,firstInteractiveMs:q.stats.loadMs,completedVoyages:finished,errors:s.errors};
 await mkdir('artifacts',{recursive:true});await writeFile('artifacts/benchmark.json',JSON.stringify(report,null,2));await writeFile('artifacts/frame-times.csv','frame,ms\n'+intervals.map((v,i)=>i+','+v.toFixed(3)).join('\n')+'\n');
 console.log(JSON.stringify(report));if(s.errors.length)throw Error(s.errors.join('\n'));
}finally{await s.close();}
