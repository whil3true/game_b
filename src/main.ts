import {DesktopBenchmark, GpuTimers, series} from './performance';
import { Stage, type ViewActor, type ViewFrame, type Effect } from './render';
import { courts, type Vec } from './world';
import { createRun, tick, stepTime, frame, choose, localEnemies, type Etching, type Input } from './simulation';
import { Ledger } from './storage';
import { UI, type Screen } from './ui';
import { words } from './locale';
import {CombatLabels} from './labels';
import { Sound } from './audio';

const canvas=document.querySelector<HTMLCanvasElement>('#world')!,root=document.getElementById('ui')!;
let storage:Storage|null=null;try{storage=localStorage;}catch{}
const ledger=new Ledger(storage),options=ledger.options(navigator.language);
const feedback=new CombatLabels(),ui=new UI(root),sound=new Sound(options.volume,options.muted);
let saved=ledger.restore(),run=saved,screen:Screen='title',backTo:Screen='title';
let stage:Stage;
const query=new URLSearchParams(location.search);
const seedArg=query.get('seed');
const newSeed=()=>seedArg&&/^[0-9]{1,10}$/.test(seedArg)?Number(seedArg)>>>0:crypto.getRandomValues(new Uint32Array(1))[0];
let pressed:Input={x:0,z:0},cursor:Vec|null=null;
const keys=new Set<string>();
let accum=0,last=0,displayTime=0,uiClock=0,saveClock=0,steps=0,walkClock=0,freeze=0,foreground=true;
const stats={activeFrames:0,totalActiveMs:0,ms:[] as number[],activeMs:[] as number[],cpuMs:[] as number[],draws:0,triangles:0,maxDraws:0,maxTriangles:0,renderer:'',loadMs:0,frames:0};
const diagnostic=query.has('diagnostics'),manualBench=query.has('benchmark');
let benchmark:DesktopBenchmark|undefined,gpu:GpuTimers|undefined;
let visiblePeak=0,minDrawingWidth=Infinity,maxDrawingWidth=0;
const visitedDuringSample=new Set<number>();
function device(){
  const gl=stage.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  return {browser:navigator.userAgent,renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),
    viewport:{width:window.innerWidth,height:window.innerHeight},devicePixelRatio:window.devicePixelRatio,
    drawing:[canvas.width,canvas.height],foregroundWidthRange:[minDrawingWidth,maxDrawingWidth],quality:options.quality,
    gpuTimerMs:series(gpu?.samples??[]),peakVisibleDrawablesSampled:visiblePeak,
    firstInteractiveMs:stats.loadMs,memory:memoryReading()};
}
function memoryReading(){
  return {...stage.renderer.info.memory,heap:(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null};
}
function clearInput(){keys.clear();pressed={x:0,z:0};accum=0;freeze=0;}
function save(){if(run){ledger.save(run);saved=run.phase==='won'||run.phase==='lost'?null:run;}}
function updateUI(){benchmark?.refreshLanguage();ui.show({run,screen,saved:!!saved,options,storageWarning:ledger.unavailable?'noStorage':ledger.invalid?'invalidSave':null});}
function go(next:Screen){clearInput();feedback.clear();screen=next;ui.reset();updateUI();}
function returnScreen(){if(!run)return 'title';return run.phase==='play'?'play':run.phase;}
function begin(seed:number){
  run=createRun(seed);ledger.invalid=false;stage.snap();save();go('play');ui.arrival(0,options);sound.cue('choose');saveClock=0;
}
function action(act:string){
  sound.unlock();const t=words(options.lang);
  if(act==='language'){options.lang=options.lang==='en'?'ru':'en';ledger.writeOptions(options);updateUI();sound.cue('select');return;}
  if(act==='new'){if(saved){backTo='title';go('confirm');}else begin(newSeed());return;}
  if(act==='begin'||act==='again'){begin(newSeed());return;}if(act==='retry'&&run){begin(run.seed);return;}
  if(act==='continue'&&saved){run=saved;stage.snap();go(returnScreen());return;}
  if(act==='pause'&&screen==='play'){save();go('pause');return;}
  if(act==='title'){save();go('title');return;}
  if(act==='resume'){go(returnScreen());return;}
  if(act==='back'){go(backTo);return;}
  if(act==='settings'||act==='atlas'||act==='guide'){backTo=screen;if(screen==='play')save();go(act);sound.cue('select');return;}
  if(act==='mute'||act==='shake'||act.startsWith('quality-')){
    if(act==='mute'){options.muted=!options.muted;sound.muted=options.muted;}
    if(act==='shake')options.shake=!options.shake;
    if(act.startsWith('quality-')){const q=act.slice(8);if(q==='auto'||q==='low'||q==='medium'||q==='high'){options.quality=q;stage.setQuality(q);}}
    ledger.writeOptions(options);updateUI();sound.cue('select');return;
  }
  if(act.startsWith('etch-')&&run&&choose(run,act.slice(5) as Etching)){
    save();go('play');sound.cue('choose');return;
  }
  document.title=t.title1+' '+t.title2;
}
root.addEventListener('click',e=>{const el=(e.target as HTMLElement).closest<HTMLElement>('[data-act]');if(el)action(el.dataset.act!);});
root.addEventListener('input',e=>{const el=e.target as HTMLInputElement;if(el.id==='volume'){options.volume=Number(el.value)/100;sound.volume=options.volume;ledger.writeOptions(options);document.getElementById('vol-num')!.textContent=el.value+'%';}});
function pauseForBlur(){
  foreground=false;clearInput();if(screen==='play'){save();go('pause');}else if(run&&screen!=='title')save();sound.suspend();
}
window.addEventListener('blur',pauseForBlur);
window.addEventListener('focus',()=>{foreground=true;last=performance.now();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseForBlur();else{foreground=true;last=performance.now();}});
function inTitle(){return screen==='title'||((screen==='settings'||screen==='guide'||screen==='confirm')&&backTo==='title');}
window.addEventListener('pagehide',()=>{if(run&&!inTitle())save();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointermove',e=>{cursor={x:e.clientX,z:e.clientY};});
canvas.addEventListener('pointerdown',e=>{
  if(screen!=='play'||!run)return;sound.unlock();cursor={x:e.clientX,z:e.clientY};
  if(e.button===0){pressed.cast=true;pressed.aim=stage.aim(e.clientX,e.clientY,run.player);}
  if(e.button===2)pressed.recall=true;
});
const movement=['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if((screen==='play'&&(movement.includes(e.code)||['Tab','Space','KeyQ','KeyJ','KeyK','KeyE'].includes(e.code)))||e.code==='Escape'||screen==='atlas'&&e.code==='Tab')e.preventDefault();
  if(e.repeat)return;
  if(screen==='play'){
    if(e.code==='Escape'){action('pause');return;}if(e.code==='Tab'){action('atlas');return;}
    keys.add(e.code);sound.unlock();
    if(e.code==='KeyJ'){pressed.cast=true;pressed.aim=undefined;}if(e.code==='KeyK')pressed.recall=true;
    if(e.code==='Space')pressed.dash=true;if(e.code==='KeyQ'){pressed.pulse=true;if(run&&run.player.charge<3)sound.cue('error');}
    if(e.code==='KeyE')pressed.use=true;
  }else if(e.code==='Escape'){
    if(screen==='pause')action('resume');
    else if(['guide','settings','atlas','confirm'].includes(screen))action('back');
  }else if(e.code==='Tab'&&screen==='atlas'){action('back');}
  else if(screen==='reward'&&run&&/^Digit[123]$/.test(e.code)){action('etch-'+run.choices[Number(e.code.slice(5))-1]);}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function direction(){
  const right=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  const down=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
  const c=.847286,z=.531138;return {x:right*c+down*z,z:down*c-right*z};
}
const hero:ViewActor={x:.54,z:12.1,kind:'keeper',id:0,facing:.63,stride:0,moving:0,action:0,wind:0,hurt:0,dead:0,dash:0,marked:false};
const titleFrame:ViewFrame={player:hero,foes:[{...hero,id:4,kind:'skitter',x:3.24,z:9.3,facing:-1.35}],spool:null,warnings:[],shots:[],tuned:[],time:0};
function animate(now:number){
  const cpuStart=performance.now();const playing=screen==='play';
  const elapsed=last?Math.max(0,(now-last)/1000):0;last=now;
  const dt=Math.min(.18,elapsed);displayTime+=dt;
  if(!foreground){requestAnimationFrame(animate);return;}
  const menu=inTitle();
  if(run&&screen==='play'){
    accum+=dt;const out:Effect[]=[],move=direction();const oldArea=run.area;
    while(accum>=stepTime&&run.phase==='play'){
      accum-=stepTime;
      if(freeze>0){freeze-=stepTime;continue;}
      tick(run,{...pressed,...move},stepTime,out);pressed={x:0,z:0};steps++;
    }
    for(const ev of out){
      if(ev.kind==='resonate'||ev.kind==='break'||ev.kind==='parry')feedback.add(ev,options.lang);
      sound.cue(ev.kind);if(ev.kind==='harm')freeze=.045;else if(ev.kind==='hit')freeze=Math.max(.018,freeze);
    }
    if(out.length)stage.effects(out);
    walkClock+=dt;if(run.player.moving&&walkClock>.32){sound.cue('step');walkClock=0;}
    if(run.phase!=='play'){
      if(run.phase==='won'){if(!options.best||run.time<options.best){options.best=run.time;ledger.writeOptions(options);}sound.cue('win');}
      if(run.phase==='lost')sound.cue('lose');save();go(run.phase);
    }else if(oldArea!==run.area){save();updateUI();ui.arrival(run.area,options);}
    saveClock+=dt;if(saveClock>=3){save();saveClock=0;}
  }
  titleFrame.time=displayTime;
  const f=menu||!run?titleFrame:frame(run);
  const plateTitle=menu&&stage.illustratedTitle;document.body.classList.toggle('plate-title',plateTitle);
  if(playing)gpu?.begin(stats.frames);
  if(!plateTitle)stage.render(f,screen==='play'||menu||screen==='won'||screen==='lost'?dt:0,menu?'title':'game',options.shake);
  if(playing)gpu?.end();
  if(screen==='play')feedback.update(stage,dt);
  sound.update(menu,screen==='play',!!run&&localEnemies(run).length>0,dt);
  uiClock+=dt;if(uiClock>.085||!stats.frames){updateUI();uiClock=0;}
  stats.frames++;if(!stats.loadMs){stats.loadMs=performance.now();document.body.dataset.ready='true';}
  if(diagnostic||manualBench){
    if(diagnostic&&elapsed>0){stats.ms.push(elapsed*1000);if(stats.ms.length>9000)stats.ms.shift();}
    stats.draws=stage.renderer.info.render.calls;stats.triangles=stage.renderer.info.render.triangles;
    if(playing&&run&&elapsed>0){
      const cpu=performance.now()-cpuStart;
      minDrawingWidth=Math.min(minDrawingWidth,canvas.width);maxDrawingWidth=Math.max(maxDrawingWidth,canvas.width);
      if(stats.frames%30===0)visiblePeak=Math.max(visiblePeak,stage.visibleDrawables());
      visitedDuringSample.add(run.area);
      if(diagnostic){
        stats.activeFrames++;stats.totalActiveMs+=elapsed*1000;stats.activeMs.push(elapsed*1000);stats.cpuMs.push(cpu);
        stats.maxDraws=Math.max(stats.maxDraws,stats.draws);stats.maxTriangles=Math.max(stats.maxTriangles,stats.triangles);
        if(stats.activeMs.length>12000){stats.activeMs.shift();stats.cpuMs.shift();}
      }
      benchmark?.sample({elapsed:elapsed*1000,cpu,seed:run.seed,court:run.area,draws:stats.draws,triangles:stats.triangles});
    }
  }
  requestAnimationFrame(animate);
}
try{
  stage=new Stage(canvas);stage.setQuality(options.quality);window.addEventListener('resize',()=>stage.resize());
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pauseForBlur();root.innerHTML='<div class="error-card">'+words(options.lang).restored+'</div>';});
  canvas.addEventListener('webglcontextrestored',()=>{
    foreground=!document.hidden;last=performance.now();if(gpu)gpu=new GpuTimers(stage.renderer.getContext() as WebGL2RenderingContext);stage.snap();stage.resize();stage.renderer.shadowMap.needsUpdate=true;ui.reset();updateUI();
  });
  if(diagnostic||manualBench)gpu=new GpuTimers(stage.renderer.getContext() as WebGL2RenderingContext);
  if(manualBench)benchmark=new DesktopBenchmark(()=>options.lang,device);
  if(diagnostic){
    if(query.has('recording'))Object.defineProperty(window,'tideglassAudioStream',{value:()=>sound.recordingStream()});
    const gl=stage.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');stats.renderer=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
    Object.defineProperty(window,'tideglassFramesSince',{value:(start:number)=>{
      const oldest=stats.activeFrames-stats.activeMs.length,offset=Math.max(0,start-oldest);
      return {first:Math.max(start,oldest),end:stats.activeFrames,frameMs:stats.activeMs.slice(offset),cpuMs:stats.cpuMs.slice(offset)};
    }});
    Object.defineProperty(window,'tideglassReadout',{value:(history=true)=>({run:run?structuredClone(run):null,screen,steps,audio:sound.diagnostics(),stats:history?structuredClone(stats):{...stats,ms:[],activeMs:[],cpuMs:[]},cursor,
      actors:run?run.enemies.filter(e=>e.hp>0).map(e=>({id:e.id,...stage.project(e,.72)})):[],playerScreen:run?stage.project(run.player,.7):null,
      places:courts.map(c=>stage.project(c,.2)),memory:memoryReading(),performanceSample:{courts:[...visitedDuringSample],visiblePeak,gpuMs:history?gpu?.samples.slice()??[]:[],widthRange:[minDrawingWidth,maxDrawingWidth]},cover:stage.cut.windows.map(w=>w.w),drawing:[stage.canvas.width,stage.canvas.height]})});
  }
  updateUI();requestAnimationFrame(animate);
}catch(e){console.error(e);root.innerHTML='<div class="error-card">'+words(options.lang).webgl+'</div>';}
