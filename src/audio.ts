import type { Effect } from './render';
type Cue=Effect['kind']|'step'|'select'|'win'|'lose'|'choose'|'error';
export class Sound {
  private ctx?:AudioContext;
  private bus?:GainNode;
  private output?:GainNode;
  private recorder?:MediaStreamAudioDestinationNode;
  private send?:ConvolverNode;
  private noise?:AudioBuffer;
  private music:HTMLAudioElement[]=[];
  private mix=[0,0,0];
  private recent=new Map<Cue,number>();
  unlocked=false;
  constructor(public volume=.70,public muted=false){}
  unlock(){
    if(!this.ctx){
      this.ctx=new AudioContext();const ctx=this.ctx;this.output=ctx.createGain();this.output.connect(ctx.destination);this.bus=ctx.createGain();this.bus.connect(this.output);
      this.send=ctx.createConvolver();const ir=ctx.createBuffer(2,Math.floor(ctx.sampleRate*.65),ctx.sampleRate);
      for(let j=0;j<2;j++){const a=ir.getChannelData(j);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)*.14;}
      this.send.buffer=ir;const wet=ctx.createGain();wet.gain.value=.18;this.send.connect(wet).connect(this.bus);
      this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=this.noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      this.music=['chartroom','soundings','undertow'].map(name=>{const el=new Audio('./sound/'+name+'.ogg');el.preload='auto';el.loop=true;el.volume=0;ctx.createMediaElementSource(el).connect(this.output!);return el;});
    }
    this.unlocked=true;void this.ctx.resume().catch(()=>{});
  }
  recordingStream(){
    if(!this.ctx||!this.output)return null;
    if(!this.recorder){this.recorder=this.ctx.createMediaStreamDestination();this.output.connect(this.recorder);}
    return this.recorder.stream;
  }
  diagnostics(){return {state:this.ctx?.state??'locked',tracks:this.music.map(el=>({time:el.currentTime,paused:el.paused,volume:el.volume,error:el.error?.code??null}))};}
  suspend(){for(const el of this.music)el.pause();if(this.ctx)void this.ctx.suspend().catch(()=>{});}
  update(menu:boolean,active:boolean,battle:boolean,dt:number){
    if(!this.ctx||!this.bus||!this.unlocked)return;
    const gain=this.muted?0:this.volume;this.bus.gain.setTargetAtTime(gain*.55,this.ctx.currentTime,.04);
    const targets=menu?[.66,0,0]:active?[0,.59,battle?.42:.10]:[0,.13,0];
    for(let i=0;i<3;i++){
      const a=this.music[i];this.mix[i]+=(targets[i]-this.mix[i])*(1-Math.exp(-dt*3.1));a.volume=Math.max(0,Math.min(1,this.mix[i]*gain));
      if(gain>0&&this.ctx.state==='running'&&a.paused&&(targets[i]>.01||this.mix[i]>.012)){
        if(i===2&&this.music[1].readyState>=2)a.currentTime=this.music[1].currentTime;void a.play().catch(()=>{});
      }else if((gain===0||targets[i]===0&&this.mix[i]<.009)&&!a.paused)a.pause();
    }
  }
  private tone(hz:number,end:number,len:number,level:number,type:OscillatorType='sine',delay=0){
    const c=this.ctx!,start=c.currentTime+delay,g=c.createGain(),o=c.createOscillator();o.type=type;
    o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(Math.max(12,end),start+len);
    g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level),start+.008);g.gain.exponentialRampToValueAtTime(.0001,start+len);
    o.connect(g);g.connect(this.bus!);g.connect(this.send!);o.start(start);o.stop(start+len+.01);o.onended=()=>{o.disconnect();g.disconnect();};
  }
  private breath(low:number,high:number,len:number,volume:number,type:BiquadFilterType='bandpass'){
    const c=this.ctx!,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),t=c.currentTime;
    s.buffer=this.noise!;f.type=type;f.frequency.setValueAtTime(low,t);f.frequency.exponentialRampToValueAtTime(high,t+len);f.Q.value=1.1;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    s.connect(f).connect(g).connect(this.bus!);g.connect(this.send!);s.start(t,.19);s.stop(t+len);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};
  }
  cue(kind:Cue){
    if(this.muted||!this.ctx||this.ctx.state!=='running')return;
    const now=this.ctx.currentTime;if(now-(this.recent.get(kind)??-10)<(kind==='hit'?.065:.045))return;this.recent.set(kind,now);
    if(kind==='step'){this.breath(740,180,.085,.16);this.tone(88,53,.08,.08,'triangle');return;}
    if(kind==='cast'||kind==='dash'){this.breath(kind==='cast'?1700:650,kind==='cast'?3600:2200,.19,.35);this.tone(480,180,.155,.095,'triangle');return;}
    if(kind==='harm'||kind==='hit'||kind==='fall'){this.breath(2100,260,.18,.5);this.tone(kind==='harm'?94:155,48,.23,.39);this.tone(640,320,.095,.15,'triangle');return;}
    if(kind==='parry'){this.tone(169,91,.38,.35,'triangle');this.tone(796,620,.19,.15,'sine',.042);return;}
    if(kind==='tide'){this.breath(300,1700,.48,.42,'lowpass');this.tone(138.59,69.30,.64,.27);this.tone(207.65,103.83,.57,.17,'triangle',.13);return;}
    if(kind==='shot'){this.breath(740,1950,.26,.27);this.tone(165,260,.24,.14,'triangle');return;}
    if(kind==='lose'){[220,185,146,110].forEach((n,i)=>this.tone(n,n*.996,.95,.18,'triangle',i*.18));return;}
    const notes=kind==='resonate'?[329.63,493.88]:kind==='break'?[392,587.33,783.99]:kind==='win'?[293.66,369.99,440,587.33]:kind==='tune'||kind==='choose'?[293.66,440,587.33]:kind==='burst'?[146.83,293.66,440,659.26]:kind==='heal'?[369.99,554.36]:kind==='catch'?[440,659.26]:kind==='snare'?[392,523.25]:kind==='error'?[120]:[587.33];
    notes.forEach((n,i)=>{this.tone(n,n*.997,.44+(notes.length*.09),.18,'sine',i*.065);this.tone(n*2.72,n*2.69,.20,.048,'sine',i*.065);});
  }
}
