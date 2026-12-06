import { TAU, courts, stations, wells, cover, clamp, rng, dist, linePoint, moveOnDeck, walkable, inside, type Vec } from './world';
import type { ViewFrame, ViewActor, Warning, Effect } from './render';
import type { Species } from './actors';

export const stepTime=1/60;
export const etchings=['fork','wake','snare','mend','range','echo'] as const;
export type Etching=typeof etchings[number];
type Form=Exclude<Species,'keeper'>;
type Attack='lunge'|'bolt'|'slam'|'fan'|'undertow';
type EnemyMode='hunt'|'tell'|'strike'|'rest'|'down';
export type Enemy=ViewActor & {
  kind:Form; home:number; hp:number; max:number; mode:EnemyMode; timer:number; duration:number; attack:Attack;
  aim:number; cycle:number; hit:boolean; slow:number; mark:number; stun:number; open?:number; sounding?:Vec;
};
type Spindle=Vec & {mode:'out'|'anchored'|'back';vx:number;vz:number;left:number;age:number;hit:number[];snared:number[];returned:number[];marks:number;ox?:number;oz?:number;crossed?:boolean};
type Shot=Vec & {vx:number;vz:number;life:number;damage:number;delay?:number;source?:Form};
type Wave=Vec & {r:number;max:number;hit:boolean;speed:number;damage:number};
export type Player=ViewActor & {hp:number;max:number;charge:number;immune:number;dashLeft:number;dashCd:number;dx:number;dz:number;castCd:number; casts:number;returns:number};
export type Run={
  version:1; seed:number;time:number; phase:'play'|'reward'|'won'|'lost';player:Player;enemies:Enemy[];
  visited:number[];tuned:number[];usedWells:number[];perks:Etching[];choices:Etching[];kills:number;
  spindle:Spindle|null;shots:Shot[];waves:Wave[];area:number;harmFrom:Form|null;chorus?:boolean;crossings?:number;openingAt?:number|null;
};
export type Input={x:number;z:number;aim?:Vec;cast?:boolean;recall?:boolean;dash?:boolean;pulse?:boolean;use?:boolean};
export const still:Input={x:0,z:0};
const baseActor={facing:0,stride:0,moving:0,action:0,wind:0,hurt:0,dead:0,dash:0,marked:false};
export function createRun(seed:number):Run{
  const player:Player={...baseActor,id:0,kind:'keeper',x:.4,z:14.03,facing:Math.PI,hp:90,max:90,charge:0,immune:0,dashLeft:0,dashCd:0,dx:0,dz:-1,castCd:0,casts:0,returns:0};
  const r:Run={version:1,seed:seed>>>0,time:0,phase:'play',player,openingAt:null,enemies:[],visited:[],tuned:[],usedWells:[],perks:[],choices:[],kills:0,spindle:null,shots:[],waves:[],area:0,harmFrom:null};
  enter(r,0);return r;
}
const stats:Record<Form,{hp:number;speed:number;radius:number;damage:number}>={
  skitter:{hp:30,speed:2.4,radius:.48,damage:12},ray:{hp:36,speed:2.05,radius:.44,damage:10},
  bell:{hp:66,speed:1.55,radius:.53,damage:18},regent:{hp:285,speed:2.1,radius:.83,damage:19}
};
export function enter(r:Run,id:number){
  r.area=id;if(r.visited.includes(id))return;r.visited.push(id);
  const c=courts[id],rd=rng((r.seed^(id+1)*0x6ab8)>>>0);
  const types:Form[]=id===0?['skitter','skitter']:id===1?['bell','ray','skitter',rd()>.5?'skitter':'ray']:id===2?['ray','skitter','ray',rd()>.5?'bell':'skitter']:['regent'];
  for(let i=0;i<types.length;i++){
    const kind=types[i],st=stats[kind];let pos:Vec={x:c.x,z:c.z};
    for(let k=0;k<48;k++){
      const a=rd()*TAU,radius=2.3+rd()*2.2;
      const v=id===3?{x:c.x,z:c.z-1}:{x:c.x+Math.cos(a)*radius,z:c.z+Math.sin(a)*radius};
      if(walkable(v,[0,1,2],st.radius+.1)&&dist(v,r.player)>3.6&&!r.enemies.some(e=>dist(e,v)<1.55)){pos=v;break;}
    }
    const hp=st.hp;
    r.enemies.push({...baseActor,...pos,id:id*16+i+1,kind,home:id,hp,max:hp,mode:'hunt',timer:1.20+i*.43,duration:1,attack:'lunge',aim:0,cycle:0,hit:false,slow:0,mark:0,stun:0,facing:Math.atan2(r.player.x-pos.x,r.player.z-pos.z)});
  }
}
export function crossBearing(r:Run){
  const s=r.spindle;if(!s)return false;
  return !!s.crossed||Math.abs((r.player.x-(s.ox??r.player.x))*s.vz-(r.player.z-(s.oz??r.player.z))*s.vx)>=1.18;
}
export function armoured(e:Enemy){return (e.kind==='regent'||e.kind==='bell')&&!(e.open&&e.open>0)&&e.mode!=='rest';}
function has(r:Run,p:Etching){return r.perks.includes(p);}
function event(out:Effect[],kind:Effect['kind'],p:Vec,n?:number){out.push({kind,x:p.x,z:p.z,n});}
export function localEnemies(r:Run){return r.enemies.filter(e=>e.home===r.area&&e.hp>0);}
export function promptAt(r:Run):'tune'|'well'|null{
  if(r.phase!=='play')return null;
  if(!r.tuned.includes(r.area)&&localEnemies(r).length===0&&dist(r.player,stations[r.area])<2.35)return 'tune';
  if(r.area>0&&r.area<3&&!r.usedWells.includes(r.area)&&dist(r.player,wells[r.area-1])<1.90)return 'well';
  return null;
}
function interact(r:Run,out:Effect[]){
  const prompt=promptAt(r);
  if(prompt==='well'){
    r.usedWells.push(r.area);r.player.hp=Math.min(r.player.max,r.player.hp+26);r.player.charge=Math.min(3,r.player.charge+1);event(out,'heal',r.player);return;
  }
  if(prompt!=='tune')return;
  r.tuned.push(r.area);event(out,'tune',stations[r.area]);
  if(r.area===3){r.phase='won';return;}
  const options=etchings.filter(p=>!has(r,p)),random=rng((r.seed+7547*r.area+133*r.tuned.length)>>>0);
  for(let n=options.length-1;n>0;n--){const j=Math.floor(random()*(n+1));[options[n],options[j]]=[options[j],options[n]];}
  r.choices=options.slice(0,3);r.phase='reward';r.spindle=null;r.shots=[];r.waves=[];
  r.player.hp=Math.min(r.player.max,r.player.hp+14);
}
export function choose(r:Run,p:Etching){
  if(r.phase!=='reward'||!r.choices.includes(p))return false;
  r.perks.push(p);r.choices=[];r.phase='play';return true;
}
function hurtFoe(r:Run,e:Enemy,amount:number,out:Effect[],stun=0){
  if(e.hp<=0)return;
  e.hp=Math.max(0,e.hp-amount);e.hurt=1;e.stun=Math.max(e.stun,stun*(e.kind==='regent'?.25:1));event(out,'hit',e,e.kind==='regent'?1.75:e.kind==='bell'?1.18:e.kind==='ray'?1.06:.64);
  if(e.hp===0){e.mode='down';e.timer=.47;e.wind=0;r.kills++;event(out,'fall',e);}
}
function hurtPlayer(r:Run,amount:number,kind:Form,out:Effect[]){
  const p=r.player;if(p.immune>0||p.dashLeft>0||r.phase!=='play')return;
  p.hp=Math.max(0,p.hp-amount);p.hurt=1;p.immune=.72;r.harmFrom=kind;event(out,'harm',p);
  if(p.hp===0){r.phase='lost';p.dead=1;r.spindle=null;}
}
function nearest(r:Run){
  const p=r.player;let min=Infinity,foe:Enemy|undefined;
  for(const e of r.enemies)if(e.hp>0&&e.home===r.area&&dist(p,e)<min){min=dist(p,e);foe=e;}
  return foe||{x:p.x+Math.sin(p.facing)*8,z:p.z+Math.cos(p.facing)*8};
}
export function cast(r:Run,aim:Vec|undefined,out:Effect[]){
  const p=r.player;if(p.castCd>0)return;
  if(r.spindle){recall(r,out);return;}
  const a=aim||nearest(r),dd=dist(p,a),angle=dd<.15?p.facing:Math.atan2(a.x-p.x,a.z-p.z);
  p.facing=angle;p.action=1;p.castCd=.16;p.casts++;
  const length=clamp(dd+1.05,3.8,has(r,'range')?14:10);
  r.spindle={x:p.x,z:p.z,mode:'out',vx:Math.sin(angle),vz:Math.cos(angle),left:length,age:0,hit:[],snared:[],returned:[],marks:0,ox:p.x,oz:p.z,crossed:false};
  event(out,'cast',p);
}
function recall(r:Run,out:Effect[]){
  const s=r.spindle;if(!s||s.mode==='back')return;
  s.crossed=crossBearing(r);s.mode='back';s.age=0;r.player.action=.83;event(out,'catch',s);
}
function updateSpindle(r:Run,dt:number,out:Effect[]){
  const s=r.spindle,p=r.player;if(!s)return;
  const before={x:s.x,z:s.z};s.age+=dt;
  if(s.mode==='out'){
    const length=Math.min(s.left,dt*22);
    s.x+=s.vx*length;s.z+=s.vz*length;s.left-=length;
    for(const e of r.enemies){
      if(e.hp<=0||s.hit.includes(e.id)||dist(e,linePoint(e,before,s))>stats[e.kind].radius+.24)continue;
      s.hit.push(e.id);e.mark=5;hurtFoe(r,e,armoured(e)?3:12,out,.07);
    }
    if(s.left<=.001){s.mode='anchored';s.age=0;}
  }else if(s.mode==='anchored'){
    for(const e of r.enemies){
      const on=linePoint(e,p,s);
      if(e.hp<=0||on.t<.10||on.t>.97||s.snared.includes(e.id)||dist(e,on)>.43+stats[e.kind].radius*.54)continue;
      s.snared.push(e.id);e.mark=5;e.slow=has(r,'snare')?2.45:.85;event(out,'snare',e);
      if(has(r,'snare'))hurtFoe(r,e,7,out,.18);
    }
    if(s.age>(has(r,'range')?9:6.5)||dist(s,p)>19)recall(r,out);
  }else{
    const dd=dist(p,s),length=Math.min(dd,dt*25.5),vx=(p.x-s.x)/(dd||1),vz=(p.z-s.z)/(dd||1);
    s.x+=vx*length;s.z+=vz*length;
    for(const e of r.enemies){
      if(e.hp<=0||s.returned.includes(e.id)||dist(e,linePoint(e,before,s))>stats[e.kind].radius+.35)continue;
      s.returned.push(e.id);const resonant=e.mark>0;
      const across=resonant&&s.crossed;
      const guarded=armoured(e);
      if(resonant){e.mark=0;s.marks++;p.charge=Math.min(3,p.charge+(across?2:guarded?0:1));p.returns++;}
      if(resonant&&!guarded&&!across)event(out,'resonate',e);
      if(across){e.open=2.1;r.crossings=(r.crossings||0)+1;event(out,'break',e);}
      if(resonant&&guarded&&!across){
        // A straight return rings against the shut plate. Its answering note can be evaded.
        const dx=p.x-e.x,dz=p.z-e.z,length=Math.hypot(dx,dz)||1;
        r.shots.push({x:e.x,z:e.z,vx:dx/length*5.25,vz:dz/length*5.25,life:2.4,delay:.47,
          damage:e.kind==='regent'?17:11,source:e.kind});
        event(out,'parry',e);
      }
      const damage=across?39:guarded?5:resonant?26:14;
      hurtFoe(r,e,damage+(resonant&&has(r,'range')?5:0),out,across?.29:.12);
      if(resonant&&has(r,'fork'))for(const other of r.enemies)if(other!==e&&other.hp>0&&dist(e,other)<2.9)hurtFoe(r,other,11,out,.10);
    }
    if(dd<=length+.045){
      if(s.marks>=2&&has(r,'mend')){p.hp=Math.min(p.max,p.hp+12);event(out,'heal',p);}
      r.spindle=null;p.castCd=.21;
    }
  }
}
function dash(r:Run,dx:number,dz:number,out:Effect[]){
  const p=r.player;if(p.dashCd>0)return;
  const len=Math.hypot(dx,dz);p.dx=len?dx/len:Math.sin(p.facing);p.dz=len?dz/len:Math.cos(p.facing);
  p.dashLeft=.205;p.dashCd=1.38;p.immune=Math.max(p.immune,.245);event(out,'dash',p);
  if(has(r,'wake')&&r.spindle)for(const e of r.enemies)if(e.hp>0&&dist(p,e)<3.15){e.mark=5;hurtFoe(r,e,13,out,.16);}
}
function pulse(r:Run,out:Effect[]){
  const p=r.player;if(p.charge<3)return;p.charge=0;p.action=1;event(out,'burst',p,5.75);
  for(const e of r.enemies)if(e.hp>0&&dist(p,e)<5.75){hurtFoe(r,e,32,out,.52);if(has(r,'echo'))e.mark=5;}
  r.shots=r.shots.filter(s=>dist(s,p)>5.75);
  if(has(r,'echo')){p.dashCd=0;recall(r,out);}
}
function steer(r:Run,e:Enemy,dir:number,amount:number){
  const radius=stats[e.kind].radius*.70;
  const next=(a:number,l:number)=>({x:e.x+Math.sin(a)*l,z:e.z+Math.cos(a)*l});
  let heading=dir;
  // Look ahead at pillars. A consistent handedness prevents oscillation at a tangent.
  for(const offset of [0,.53,-.53,1.02,-1.02,1.48,-1.48]){
    const a=dir+offset*(e.id%2===0?1:-1),q=next(a,.58+radius),end=next(a,amount);
    if(walkable(q,r.tuned,radius)&&inside(courts[e.home],end,radius)){heading=a;break;}
  }
  const q=next(heading,amount);
  if(!inside(courts[e.home],q,radius))return;
  moveOnDeck(e,q.x-e.x,q.z-e.z,r.tuned,radius);e.facing=heading;e.moving=.85;e.stride+=amount*3.1;
}
function begin(e:Enemy,a:Attack,aim:number,target:Vec){
  e.mode='tell';e.attack=a;e.aim=aim;e.facing=aim;e.hit=false;e.cycle++;
  e.duration=a==='slam'?(e.kind==='regent'?1.04:.90):a==='lunge'?(e.kind==='regent'?.84:.64):.88;
  if(a==='undertow'){e.duration=1.28;e.sounding={x:target.x,z:target.z};}
  e.timer=e.duration;
}
function callChorus(r:Run,out:Effect[]){
  const boss=r.enemies.find(v=>v.kind==='regent'&&v.hp>0);
  if(!boss||r.chorus||boss.hp>boss.max*.52)return;
  r.chorus=true;boss.cycle=0;boss.open=1.2;event(out,'tune',boss);
  const c=courts[3];
  for(let i=0;i<2;i++){
    const kind=i===0?'ray':'skitter',hp=stats[kind].hp;
    r.enemies.push({...boss,...baseActor,x:c.x+(i===0?-3.8:3.9),z:c.z-2.8,id:54+i,kind,hp,max:hp,mode:'hunt',attack:kind==='ray'?'bolt':'lunge',timer:1.3+i*.3,duration:1,hit:false,cycle:0,mark:0,stun:0,slow:0,open:0});
  }
}
const slamRadius=(e:Enemy)=>e.kind==='regent'?(e.hp<e.max*.52?6.25:5.25):3.55;
function release(r:Run,e:Enemy,out:Effect[]){
  e.wind=0;e.action=1;event(out,'shot',e);
  if(e.attack==='lunge'){e.mode='strike';e.timer=e.kind==='regent'?.61:.40;return;}
  if(e.attack==='undertow'&&e.sounding){
    // A hollow tidal ring expands from the place marked in the wind-up. The second crest follows it.
    for(const radius of [.28,-2.16])r.waves.push({...e.sounding,r:radius,max:4.85,hit:false,speed:5.2,damage:24});
    event(out,'tide',e.sounding);
  }else if(e.attack==='slam'){r.waves.push({x:e.x,z:e.z,r:.12,max:slamRadius(e),hit:false,speed:5.9,damage:stats[e.kind].damage});}
  else{
    const angles=e.attack==='fan'?[-.56,-.28,0,.28,.56]:[0];
    for(const offset of angles){
      const a=e.aim+offset,v=e.kind==='regent'?7.2:6.25;
      r.shots.push({x:e.x+.48*Math.sin(a),z:e.z+.48*Math.cos(a),vx:Math.sin(a)*v,vz:Math.cos(a)*v,life:2.3,damage:stats[e.kind].damage});
    }
  }
  e.mode='rest';e.timer=e.kind==='regent'?(e.attack==='slam'||e.attack==='undertow'?1.25:.43):.93;
}
function enemyTick(r:Run,e:Enemy,dt:number,out:Effect[]){
  e.open=Math.max(0,(e.open||0)-dt);e.hurt=Math.max(0,e.hurt-dt*4.8);e.action=Math.max(0,e.action-dt*3.6);e.mark=Math.max(0,e.mark-dt);e.slow=Math.max(0,e.slow-dt);e.marked=e.mark>0;e.moving=0;
  if(e.mode==='down'){e.timer-=dt;e.dead=clamp(1-e.timer/.47,0,1);return;}
  if(e.home===0&&(r.openingAt===null||e.id===2&&!r.crossings&&r.time-(r.openingAt??0)<5.5)){e.wind=0;return;}
  if(!inside(courts[e.home],r.player,-3.3)){e.wind=0;e.mode='hunt';e.timer=Math.max(.35,e.timer);return;}
  if(e.stun>0){e.stun-=dt;if(e.kind!=='regent'||e.mode!=='tell')return;}
  const p=r.player,range=dist(e,p),heading=Math.atan2(p.x-e.x,p.z-e.z),st=stats[e.kind];
  e.timer-=dt;if(e.mode==='tell'){e.wind=clamp(1-e.timer/e.duration,0,1);if(e.timer<=0)release(r,e,out);return;}
  if(e.mode==='strike'){
    const before={x:e.x,z:e.z},amount=dt*(e.kind==='regent'?9.4:10.3);
    const q={x:e.x+Math.sin(e.aim)*amount,z:e.z+Math.cos(e.aim)*amount};
    if(walkable(q,r.tuned,st.radius*.66)&&inside(courts[e.home],q,.30)){e.x=q.x;e.z=q.z;}
    else e.timer=0;
    e.action=1;e.moving=1;e.stride+=dt*13;
    if(!e.hit&&dist(p,linePoint(p,before,e))<st.radius+.54){e.hit=true;hurtPlayer(r,st.damage,e.kind,out);}
    if(e.timer<=0){e.mode='rest';e.timer=e.kind==='regent'?.63:.87;}return;
  }
  if(e.mode==='rest'){if(e.timer<=0){e.mode='hunt';e.timer=.34;}return;}
  let attack:Attack='lunge',threshold=3.0,move=heading;
  if(e.kind==='skitter'&&range>2.8&&r.enemies.some(b=>b!==e&&b.hp>0&&b.home===e.home&&dist(b,e)<1.9))move+=e.id%2===0?.37:-.37;
  if(e.kind==='ray'){attack='bolt';threshold=8.5;move=range<4.2?heading+Math.PI:range<6.4?heading+(e.id%2?1.52:-1.52):heading;}
  if(e.kind==='bell'){attack='slam';threshold=2.83;}
  if(e.kind==='regent'){
    const low=e.hp<e.max*.52,seq:Attack[]=low?['undertow','fan','lunge','undertow','slam']:['lunge','slam','fan'];
    attack=seq[e.cycle%seq.length];threshold=attack==='undertow'?15:attack==='fan'?11:attack==='lunge'?6.8:4.15;
  }
  if(range<threshold&&e.timer<=0){begin(e,attack,heading,p);return;}
  steer(r,e,move,dt*st.speed*(e.slow>0?.48:1));
}
function hazards(r:Run,dt:number,out:Effect[]){
  for(const shot of r.shots){
    if(shot.delay&&shot.delay>0){shot.delay-=dt;continue;}
    const from={x:shot.x,z:shot.z};shot.x+=shot.vx*dt;shot.z+=shot.vz*dt;shot.life-=dt;
    if(cover.some(b=>dist(b,linePoint(b,from,shot))<b.r)){shot.life=0;continue;}
    if(r.spindle?.mode==='anchored'){
      const at=linePoint(shot,r.player,r.spindle);
      if(at.t>.15&&at.t<.98&&dist(at,shot)<.30){shot.life=0;event(out,'snare',at);continue;}
    }
    if(dist(r.player,linePoint(r.player,from,shot))<.56){shot.life=0;hurtPlayer(r,shot.damage,shot.source??(shot.damage===stats.regent.damage?'regent':'ray'),out);}
  }
  r.shots=r.shots.filter(s=>s.life>0);
  for(const w of r.waves){
    const prev=w.r;w.r+=w.speed*dt;if(w.r<0)continue;const d=dist(r.player,w);
    if(!w.hit&&d<=w.r+.28&&d>=prev-.38){w.hit=true;hurtPlayer(r,w.damage,w.max>4?'regent':'bell',out);}
  }
  r.waves=r.waves.filter(w=>w.r<w.max);
}
export function tick(r:Run,input:Input,dt=stepTime,out:Effect[]=[]){
  if(r.phase!=='play')return out;
  r.time+=dt;const p=r.player;
  if(r.openingAt===null&&(input.x||input.z||input.cast||input.dash||input.pulse))r.openingAt=r.time;
  p.dashCd=Math.max(0,p.dashCd-dt);p.castCd=Math.max(0,p.castCd-dt);p.immune=Math.max(0,p.immune-dt);
  p.action=Math.max(0,p.action-dt*3.4);p.hurt=Math.max(0,p.hurt-dt*4);p.dashLeft=Math.max(0,p.dashLeft-dt);
  if(input.cast)cast(r,input.aim,out);if(input.recall)recall(r,out);if(input.dash)dash(r,input.x,input.z,out);if(input.pulse)pulse(r,out);
  const dashing=p.dashLeft>0,length=Math.hypot(input.x,input.z),speed=dashing?15.6:4.85;
  const x=dashing?p.dx:input.x/(length||1),z=dashing?p.dz:input.z/(length||1);
  moveOnDeck(p,x*speed*dt,z*speed*dt,r.tuned);
  p.moving=length>.05||dashing?1:0;p.dash=dashing?1:0;p.stride+=dt*(dashing?19:11.2)*p.moving;
  if(p.moving&&p.action<.43)p.facing=Math.atan2(x,z);
  const entered=courts.find(c=>inside(c,p,.42));if(entered&&entered.id!==r.area)enter(r,entered.id);
  updateSpindle(r,dt,out);callChorus(r,out);
  for(const e of r.enemies)enemyTick(r,e,dt,out);
  // Local separation keeps individual tell silhouettes visible.
  for(let i=0;i<r.enemies.length;i++){const a=r.enemies[i];if(a.hp<=0||a.mode!=='hunt')continue;
    for(let j=0;j<i;j++){const b=r.enemies[j];if(b.hp<=0||a.home!==b.home)continue;const d=dist(a,b),min=(stats[a.kind].radius+stats[b.kind].radius)*1.22;
      if(d<min&&d>0){const k=(min-d)*.27/d;moveOnDeck(a,(a.x-b.x)*k,(a.z-b.z)*k,r.tuned,stats[a.kind].radius*.66);}
    }
  }
  r.enemies=r.enemies.filter(e=>e.hp>0||e.timer>0);
  hazards(r,dt,out);
  if(input.use&&r.phase==='play')interact(r,out);
  return out;
}
function boltLane(e:Enemy,angle:number){
  const dx=Math.sin(angle),dz=Math.cos(angle);
  let length=(e.kind==='regent'?7.2:6.25)*2.3+.48;
  for(const block of cover){
    const x=block.x-e.x,z=block.z-e.z,along=x*dx+z*dz,across=x*dz-z*dx;
    if(along>.48&&along<length+block.r&&Math.abs(across)<block.r)
      length=Math.min(length,Math.max(.5,along-Math.sqrt(block.r*block.r-across*across)));
  }
  return length;
}
export function frame(r:Run):ViewFrame{
  const warnings:Warning[]=r.waves.filter(w=>w.r>=0).map(w=>({...w,kind:'ring',size:w.r,angle:0,progress:1}));
  for(const e of r.enemies)if(e.mode==='tell'){
    if(e.attack==='undertow'&&e.sounding){
      warnings.push({...e.sounding,kind:'disc',size:4.85,angle:0,progress:e.wind});continue;
    }
    const slam=e.attack==='slam',lunge=e.attack==='lunge';
    const offsets=e.attack==='fan'?[-.56,-.28,0,.28,.56]:[0];
    for(const off of offsets){
      const angle=e.aim+off,size=slam?slamRadius(e):lunge?(e.kind==='regent'?5.73:4.12):boltLane(e,angle);
      warnings.push({x:e.x,z:e.z,kind:slam?'disc':'lane',size,width:lunge?2*(stats[e.kind].radius+.54):1.12,angle,progress:e.wind});
    }
  }
  return {player:r.player,foes:r.enemies.map(e=>e.kind==='regent'?{...e,opened:!armoured(e)}:e),spool:r.spindle?{...r.spindle,state:crossBearing(r)?'crossed':r.spindle.mode}:null,warnings,shots:r.shots,tuned:r.tuned,time:r.time};
}
