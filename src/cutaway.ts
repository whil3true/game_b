import * as T from 'three';
import {plateCamera} from './projection';
import type {ViewActor} from './render';
import {deckHeight,dist} from './world';

const fieldWidth=768,fieldHeight=576;
const reference=plateCamera();
export const cutFragment=`
 uniform vec4 cutWindows[2];
 uniform float viewportAspect;
 float cutWeight(vec2 screen){
   if(max(cutWindows[0].w,cutWindows[1].w)<.01)return 0.;
   float weight=0.;
   for(int i=0;i<2;i++){
     vec4 w=cutWindows[i];vec2 d=(screen-w.xy)*vec2(viewportAspect,1.);
     weight=max(weight,w.w*(1.-smoothstep(w.z*.69,w.z,length(d))));
   }
   return weight;
 }`;
type Slot={actor:number;screen:T.Vector4};
export class Cutaway {
  readonly windows=[new T.Vector4(),new T.Vector4()];
  readonly aspect={value:1};
  readonly buffer={value:new T.Vector2(1,1)};
  private slots:Slot[]=this.windows.map(screen=>({actor:-1,screen}));
  private pixels?:Uint8ClampedArray;
  private point=new T.Vector3();
  constructor(loadField:boolean){
    if(!loadField)return;
    const atlas=new Image();
    atlas.onload=()=>{
      const c=document.createElement('canvas');c.width=fieldWidth;c.height=fieldHeight;
      const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return;
      ctx.drawImage(atlas,0,0);this.pixels=ctx.getImageData(0,0,fieldWidth,fieldHeight).data;
    };
    atlas.src='./art/cover-field.png';
  }
  clear(){for(const s of this.slots){s.actor=-1;s.screen.w=0;}}
  private obstructed(a:ViewActor){
    if(!this.pixels)return false;
    const h=deckHeight(a),top=a.kind==='regent'?2.9:a.kind==='ray'?1.26:a.kind==='skitter'?.8:1.75;
    for(const z of [.22,.66,1.0]){
      const p=this.point.set(a.x,h+top*z,a.z).project(reference);
      const x=Math.floor((p.x*.5+.5)*fieldWidth),y=Math.floor((.5-p.y*.5)*fieldHeight);
      if(x<0||y<0||x>=fieldWidth||y>=fieldHeight)continue;
      const n=(y*fieldWidth+x)*4;
      if(this.pixels[n+2]>100&&(this.pixels[n]*256+this.pixels[n+1])/65535+.0007<p.z*.5+.5)return true;
    }
    return false;
  }
  update(player:ViewActor,foes:ViewActor[],cam:T.Camera,dt:number){
    const enemy=foes.filter(e=>e.dead<.3&&dist(player,e)<7.8&&this.obstructed(e))
      .sort((a,b)=>(a.kind==='regent'?0:1)-(b.kind==='regent'?0:1)||dist(a,player)-dist(b,player))[0];
    const actors=[player,enemy];
    for(let i=0;i<2;i++){
      const s=this.slots[i],a=actors[i];
      const covered=!!a&&(i===1||this.obstructed(a));
      const blend=1-Math.exp(-Math.max(0,dt)*(covered?23:9));
      if(a&&(covered||s.actor===a.id)){
        const p=this.point.set(a.x,deckHeight(a)+(a.kind==='regent'?1.42:.80),a.z).project(cam);
        s.screen.x=p.x*.5+.5;s.screen.y=p.y*.5+.5;s.screen.z=a.kind==='regent'?.208:.153;
        if(s.actor!==a.id){s.actor=a.id;s.screen.w=covered?.54:0;}
      }
      s.screen.w+=((covered?1:0)-s.screen.w)*blend;
      if(!covered&&s.screen.w<.012){s.actor=-1;s.screen.w=0;}
    }
  }
  styleMask(height:number){
    return this.windows.filter(w=>w.w>.012).map(w=>{
      const size=(height*w.z).toFixed(1),pos=(w.x*100).toFixed(2)+'% '+((1-w.y)*100).toFixed(2)+'%';
      return 'radial-gradient(circle '+size+'px at '+pos+',rgba(0,0,0,'+w.w.toFixed(2)+') 0% 69%,transparent 100%)';
    }).join(',');
  }
}
