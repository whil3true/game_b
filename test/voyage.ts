import { createRun, tick, choose, armoured, crossBearing, localEnemies, promptAt, stepTime, type Run, type Input } from '../src/simulation';
import { stations, dist, walkable, type Vec } from '../src/world';
type Style='weave'|'chime'|'direct';
const cell=.65;
const directions=[[1,0],[-1,0],[0,1],[0,-1],[-1,-1],[-1,1],[1,-1],[1,1]];
export function route(a:Vec,b:Vec,tuned:number[],arrival=1.70):Vec[]{
  const sx=Math.round(a.x/cell),sz=Math.round(a.z/cell);
  const tag=(x:number,z:number)=>(x+120)*256+z+120;
  const start=tag(sx,sz),queue=[{x:sx,z:sz,id:start}],seen=new Map<number,number>([[start,-1]]);
  let end=-1;
  for(let i=0;i<queue.length;i++){
    const v=queue[i];if(dist({x:v.x*cell,z:v.z*cell},b)<arrival){end=v.id;break;}
    for(const [dx,dz] of directions){
      const x=v.x+dx,z=v.z+dz,id=tag(x,z);if(seen.has(id))continue;
      if(!walkable({x:x*cell,z:z*cell},tuned,.37)||!walkable({x:(v.x+dx*.5)*cell,z:(v.z+dz*.5)*cell},tuned,.35))continue;
      seen.set(id,v.id);queue.push({x,z,id});
    }
  }
  const path=[];
  while(end!==-1&&end!==start){path.push({x:(Math.floor(end/256)-120)*cell,z:((end%256)-120)*cell});end=seen.get(end)!;}
  return path.reverse();
}
export class Pilot{
  path:Vec[]=[];goal='';constructor(public style:Style,private east:boolean){}
  input(r:Run):Input{
    const p=r.player,foes=localEnemies(r).sort((a,b)=>dist(p,a)-dist(p,b)),enemy=foes[0];
    const input:Input={x:0,z:0};
    if(enemy){
      this.goal='';
      const d=dist(enemy,p),x=(enemy.x-p.x)/(d||1),z=(enemy.z-p.z)/(d||1);
      const side=r.seed%2===0?1:-1;
      if(d>7.5){input.x=x;input.z=z;}
      else if(this.style!=='direct'){
        const danger=enemy.mode==='tell'&&enemy.wind>.68||enemy.mode==='strike';
        const k=d<2.8?-.85:d>6?.55:0;
        input.x=x*k+z*side*.70;input.z=z*k-x*side*.70;
        if(!walkable({x:p.x+input.x*.85,z:p.z+input.z*.85},r.tuned,.4)){input.x=-z*side*.8;input.z=x*side*.8;}
        if(danger&&d<4.2&&p.dashCd===0)input.dash=true;
      }
      if(!r.spindle&&p.castCd===0){input.cast=true;input.aim=enemy;}
      if(r.spindle?.mode==='anchored'&&r.spindle.age>(this.style==='weave'?.24:.045))input.recall=true;
      if(this.style!=='direct'&&p.charge===3&&d<5.4)input.pulse=true;
      return input;
    }
    const prompt=promptAt(r);
    if(prompt==='tune'){input.use=true;return input;}
    const order=this.east?[0,2,1,3]:[0,1,2,3],id=order.find(i=>!r.tuned.includes(i))??3;
    const dest=stations[id],goal=id+'/'+r.tuned.join(',');
    if(this.goal!==goal||!this.path.length&&dist(p,dest)>2.0){this.path=route(p,dest,r.tuned);this.goal=goal;if(!this.path.length&&dist(p,dest)>2.5)throw Error('Disconnected court '+goal+' from '+JSON.stringify([p.x,p.z]));}
    while(this.path.length&&dist(p,this.path[0])<.17)this.path.shift();
    const next=this.path[0]||dest;input.x=next.x-p.x;input.z=next.z-p.z;return input;
  }
}
export type Samples=Record<string,Run>;
export function voyage(seed:number,style:Style,east=false,sample=false){
  const r=createRun(seed),pilot=new Pilot(style,east),samples:Samples={};
  const keep=(name:string)=>{if(sample&&!samples[name])samples[name]=structuredClone(r);};
  keep('start');
  for(let i=0;i<60*230;i++){
    if(r.phase==='won'||r.phase==='lost')break;
    if(r.phase==='reward'){
      keep('reward');const pick=(style==='chime'?['echo','fork','range']:style==='weave'?['wake','mend','snare']:['range','fork','snare']).find(k=>r.choices.includes(k as typeof r.choices[number]));
      choose(r,pick as typeof r.choices[number]||r.choices[0]);continue;
    }
    const input=pilot.input(r);if(input.pulse)keep('chime');
    const beforeCross=sample&&!samples.returnProof&&r.spindle?.mode==='back'&&r.spindle.crossed?structuredClone(r):null;
    const events=tick(r,input,stepTime);
    if(beforeCross&&events.some(e=>e.kind==='break'))samples.returnProof=beforeCross;
    if(r.spindle?.mode==='anchored'&&!crossBearing(r)&&localEnemies(r).length)keep('line');
    if(events.some(e=>e.kind==='hit')&&r.spindle)keep('impact');
    if(r.area===1&&localEnemies(r).length>1)keep('archiveFight');
    if(r.area===1&&promptAt(r)==='tune')keep('archive');
    if(r.area===2&&localEnemies(r).length>1)keep('orchardFight');
    if(r.area===2&&promptAt(r)==='tune')keep('orchard');
    if(r.area!==0&&r.spindle?.mode==='anchored'&&crossBearing(r)&&dist(r.player,r.spindle)>4&&localEnemies(r).some(e=>e.mark>0))keep('gold');
    if(r.area===3){
      const boss=localEnemies(r).find(e=>e.kind==='regent');
      if(boss){
        keep('boss');
        if(boss.wind>.72)keep('warning');
        if(boss.hp<125)keep('second');
        if(!armoured(boss)&&(boss.open||0)>1.0)keep('openCore');
        if(armoured(boss)&&boss.mode==='tell'&&boss.timer>.43)keep('closedCore');
        if(boss.mode==='tell'&&boss.attack==='undertow'&&boss.timer>.45)keep('undertow');
        const dx=r.player.x-boss.x,dz=r.player.z-boss.z;
        if(Math.abs(dx*.847-dz*.531)<.68&&dx*.531+dz*.847<-.40&&dist(boss,r.player)<2.25)keep('overlap');
      }
    }
    if(r.area===3&&promptAt(r)==='tune')keep('finish');
  }
  return {r,samples};
}
