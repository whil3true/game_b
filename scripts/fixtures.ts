import {voyage,route} from '../test/voyage';
import {createRun,tick,still,type Run} from '../src/simulation';
import {courts,dist} from '../src/world';
function walkTo(run:Run,destination:{x:number;z:number}){
  const path=route(run.player,destination,run.tuned,.58);
  for(const waypoint of [...path,destination]){
    for(let i=0;i<100&&dist(run.player,waypoint)>.14;i++)
      tick(run,{x:waypoint.x-run.player.x,z:waypoint.z-run.player.z});
  }
  if(dist(run.player,destination)>.6||run.phase!=='play')throw Error('Unreachable review position '+JSON.stringify(destination));
  return run;
}
export function fixtures(){
  const {r,samples}=voyage(1729,'weave',false,true);
  if(r.phase!=='won'||!samples.finish||!samples.second)throw Error('The review chart no longer reaches its checkpoints');
  const reviewKeys=['line','gold','closedCore','openCore','undertow','overlap'];
  for(const [seed,style] of [[912,'direct'],[99,'chime'],[15,'direct'],[32788,'weave']] as const){
    if(reviewKeys.every(k=>samples[k]))break;
    const other=voyage(seed,style,false,true).samples;
    for(const key of reviewKeys)if(other[key])samples[key]??=other[key];
  }
  const lookout=structuredClone(samples.finish),crown=courts[3];
  const destination={x:crown.x+8.8,z:crown.z-.45};
  samples.spillway=walkTo(lookout,destination);
  // A real walking route beneath the Crown's middle arch, with the Regent still active.
  samples.coverFight=walkTo(structuredClone(samples.boss),{x:-2.9,z:-31.9});
  const idle=createRun(1729);let nearLoss=structuredClone(idle);tick(idle,{x:1,z:0});
  while(idle.phase==='play'&&idle.time<150){if(idle.player.hp>0&&idle.player.hp<=12&&idle.player.immune>.6)nearLoss=structuredClone(idle);tick(idle,still);}
  if(idle.phase!=='lost')throw Error('Expected passive loss');
  return {...samples,nearLoss};
}
