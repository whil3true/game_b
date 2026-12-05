import {voyage} from '../test/voyage';
import {createRun,tick,still} from '../src/simulation';
export function fixtures(){
  const {r,samples}=voyage(1729,'weave',false,true);
  if(r.phase!=='won'||!samples.finish||!samples.second)throw Error('The review chart no longer reaches its checkpoints');
  if(!samples.openCore||!samples.overlap){
    for(const seed of [912,99,15,32788]){
      const other=voyage(seed,'weave',false,true).samples;
      samples.openCore??=other.openCore;samples.overlap??=other.overlap;
      if(samples.openCore&&samples.overlap)break;
    }
  }
  const idle=createRun(1729);let nearLoss=structuredClone(idle);tick(idle,{x:1,z:0});
  while(idle.phase==='play'&&idle.time<150){if(idle.player.hp>0&&idle.player.hp<=12&&idle.player.immune>.6)nearLoss=structuredClone(idle);tick(idle,still);}
  if(idle.phase!=='lost')throw Error('Expected passive loss');
  return {...samples,nearLoss};
}
