import {voyage,route} from '../test/voyage';
import {createRun,tick,still} from '../src/simulation';
import {courts,dist} from '../src/world';
export function fixtures(){
  const {r,samples}=voyage(1729,'weave',false,true);
  if(r.phase!=='won'||!samples.finish||!samples.second)throw Error('The review chart no longer reaches its checkpoints');
  const reviewKeys=['gold','closedCore','openCore','undertow','overlap'];
  for(const [seed,style] of [[912,'direct'],[99,'chime'],[15,'direct'],[32788,'weave']] as const){
    if(reviewKeys.every(k=>samples[k]))break;
    const other=voyage(seed,style,false,true).samples;
    for(const key of reviewKeys)if(other[key])samples[key]??=other[key];
  }
  const lookout=structuredClone(samples.finish),crown=courts[3];
  const destination={x:crown.x+8.8,z:crown.z-.45};
  const path=route(lookout.player,destination,lookout.tuned);
  for(const waypoint of [...path,destination]){
    for(let i=0;i<180&&dist(lookout.player,waypoint)>.18;i++)
      tick(lookout,{x:waypoint.x-lookout.player.x,z:waypoint.z-lookout.player.z});
  }
  if(dist(lookout.player,destination)>1)throw Error('Spillway lookout is unreachable');
  samples.spillway=lookout;
  const idle=createRun(1729);let nearLoss=structuredClone(idle);tick(idle,{x:1,z:0});
  while(idle.phase==='play'&&idle.time<150){if(idle.player.hp>0&&idle.player.hp<=12&&idle.player.immune>.6)nearLoss=structuredClone(idle);tick(idle,still);}
  if(idle.phase!=='lost')throw Error('Expected passive loss');
  return {...samples,nearLoss};
}
