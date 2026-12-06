import {walkable,stations,dist} from '../src/world.ts';
import {localEnemies,promptAt} from '../src/simulation.ts';
import {route,Pilot} from '../test/voyage.ts';
import {click} from './browser.mjs';
function clearLine(a,b,tuned){
 const n=Math.max(1,Math.ceil(dist(a,b)/.19));
 for(let j=1;j<=n;j++){const t=j/n;if(!walkable({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t},tuned,.34))return false;}return true;
}
export class Driver{
 held=new Set();pilot=new Pilot('weave',true);lastRecall=0;lastPos=null;stuck=0;order=[0,2,1,3];
 constructor(page){this.page=page;}
 async move(x,z){
   const right=.847286*x-.531138*z,down=.531138*x+.847286*z,a=Math.atan2(down,right),keys=[];
   if(Math.hypot(x,z)>.025){
     const n=(Math.round(a/(Math.PI/4))+8)%8;
     if([7,0,1].includes(n))keys.push('d');if([1,2,3].includes(n))keys.push('s');
     if([3,4,5].includes(n))keys.push('a');if([5,6,7].includes(n))keys.push('w');
   }
   for(const k of [...this.held])if(!keys.includes(k)){await this.page.keyboard.up(k);this.held.delete(k);}
   for(const k of keys)if(!this.held.has(k)){await this.page.keyboard.down(k);this.held.add(k);}
 }
 async step(){
   const data=await this.page.evaluate(()=>{const a=window.tideglassReadout(false);return {run:a.run,screen:a.screen,actors:a.actors,steps:a.steps};});
   const {run:r,screen,actors}=data,p=r?.player;
   if(screen!=='play'){
     await this.move(0,0);
     if(screen==='reward'){await this.page.keyboard.press('1');}
     else if(screen==='pause'){await click(this.page,'resume');}
     return data;
   }
   const foes=localEnemies(r),nearest=foes.sort((a,b)=>dist(p,a)-dist(p,b))[0];let input={x:0,z:0};
   if(nearest){
     input=this.pilot.input(r);
     if(r.spindle?.mode==='anchored'&&r.spindle.age>.43)input.recall=true;
     if(input.cast){
       const screenPos=actors.find(a=>a.id===nearest.id);
       if(screenPos&&await this.page.evaluate(q=>document.elementFromPoint(q.x,q.y)?.id==='world',screenPos))await this.page.mouse.click(screenPos.x,screenPos.y);
       else await this.page.keyboard.press('j');
     }
     if(input.recall)await this.page.keyboard.press('k');if(input.pulse)await this.page.keyboard.press('q');if(input.dash)await this.page.keyboard.press('Space');
   }else if(promptAt(r)==='tune'){await this.move(0,0);await this.page.keyboard.press('e');return data;}
   else{
     const id=this.order.find(v=>!r.tuned.includes(v))??3,dest=stations[id],steps=route(p,dest,r.tuned);
     let next=dest;
     for(const q of steps){if(dist(p,q)>2.0||!clearLine(p,q,r.tuned))break;next=q;}
     if(steps.length&&next===dest&&dist(p,dest)>2.35)next=steps[0];
     input={x:next.x-p.x,z:next.z-p.z};
     if(this.lastPos&&dist(p,this.lastPos)<.042)this.stuck++;else this.stuck=0;
     if(this.stuck>4){input={x:-input.z,z:input.x};if(this.stuck>9)this.stuck=0;}
   }
   this.lastPos={x:p.x,z:p.z};await this.move(input.x,input.z);return data;
 }
}
