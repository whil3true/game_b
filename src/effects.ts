import * as T from 'three';
import {clamp, rng, TAU, deckHeight} from './world';
import type {Effect} from './render';
const capacity=88;
type Mote={x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;max:number;ring:boolean;size:number;spin:number;colour:T.Color};
function batch(geometry:T.BufferGeometry){
  const g=geometry.clone(),fade=new T.InstancedBufferAttribute(new Float32Array(capacity),1);
  fade.setUsage(T.DynamicDrawUsage);g.setAttribute('particleFade',fade);
  const m=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  m.forceSinglePass=true;
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float particleFade; varying float opacityAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nopacityAt=particleFade;');
    shader.fragmentShader='varying float opacityAt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=opacityAt;\n#include <opaque_fragment>');
  };
  const mesh=new T.InstancedMesh(g,m,capacity);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=4;
  return {mesh,fade};
}
function impactTexture(){
  const raster=document.createElement('canvas');raster.width=raster.height=96;
  const ctx=raster.getContext('2d')!;
  const star=(scale:number,fill:string)=>{
    const points=[[0,-40],[5,-9],[24,-18],[11,-3],[40,3],[8,8],[17,28],[1,13],[-12,35],[-9,9],[-38,16],[-13,0],[-26,-18],[-5,-9]];
    ctx.beginPath();
    for(const [i,[x,y]] of points.entries()){
      if(i===0)ctx.moveTo(48+x*scale,48+y*scale);else ctx.lineTo(48+x*scale,48+y*scale);
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  };
  star(1.13,'#683c35');star(.91,'#ffc177');star(.57,'#fff6d5');
  return new T.CanvasTexture(raster);
}
export class BurstPool{
  private shards;private rings;
  private motes:Mote[]=[];
  private cursor=0;
  private random=rng(3431);
  private transform=new T.Object3D();
  private ink=impactTexture();
  private flashes:{sprite:T.Sprite;age:number;duration:number;size:number}[]=[];
  constructor(private scene:T.Scene,shard:T.BufferGeometry,ring:T.BufferGeometry){
    this.shards=batch(shard);this.rings=batch(ring);scene.add(this.shards.mesh,this.rings.mesh);
  }
  clear(){for(const f of this.flashes){f.sprite.visible=false;f.age=f.duration;}this.motes.length=0;this.cursor=0;this.shards.mesh.count=this.rings.mesh.count=0;}
  emit(e:Effect){
    if(e.kind==='hit'||e.kind==='break'){
      let flash=this.flashes.find(f=>f.age>=f.duration);
      if(!flash&&this.flashes.length<12){
        const sprite=new T.Sprite(new T.SpriteMaterial({map:this.ink,transparent:true,depthWrite:false}));
        sprite.renderOrder=5;this.scene.add(sprite);
        flash={sprite,age:0,duration:0,size:1};this.flashes.push(flash);
      }
      if(flash){
        flash.age=0;flash.duration=e.kind==='break'?.26:.17;flash.size=e.kind==='break'?1.36:.92;
        flash.sprite.position.set(e.x,deckHeight(e)+(e.kind==='hit'?e.n??.82:1.75),e.z);
        flash.sprite.material.rotation=this.random()*Math.PI*.75;flash.sprite.visible=true;
      }
    }
    const large=e.kind==='burst'||e.kind==='tune', ring=large||['harm','catch','heal','snare','break'].includes(e.kind);
    const tint=e.kind==='break'?'#ffde7f':e.kind==='harm'?'#ff7857':['heal','catch','snare'].includes(e.kind)?'#8ff5d0':large?'#f8e5a0':'#ffce87';
    const number=large?15:e.kind==='hit'||e.kind==='fall'?9:4;
    for(let i=0;i<number+(ring?1:0);i++){
      const isRing=ring&&i===number,angle=this.random()*TAU,speed=(large?4.7:2.6)*(.35+this.random());
      const m=this.motes[this.cursor]??{colour:new T.Color()} as Mote;
      m.x=e.x;m.y=deckHeight(e)+(isRing?.09:.7);m.z=e.z;m.vx=Math.cos(angle)*speed;m.vz=Math.sin(angle)*speed;m.vy=1.4+this.random()*2.2;
      m.ring=isRing;m.size=isRing?(large?e.n||5:1.1):.07+this.random()*.075;m.spin=angle;m.colour.set(tint);
      m.life=m.max=isRing?.47:.21+this.random()*.31;
      this.motes[this.cursor]=m;this.cursor=(this.cursor+1)%capacity;
    }
  }
  update(dt:number){
    for(const f of this.flashes){
      if(!f.sprite.visible)continue;
      f.age+=dt;const t=Math.min(1,f.age/f.duration);
      f.sprite.scale.setScalar(f.size*(1.12-.60*t));
      f.sprite.material.opacity=Math.min(1,(1-t)*2.3);f.sprite.visible=t<1;
    }
    this.shards.mesh.count=this.rings.mesh.count=0;
    for(const m of this.motes){
      if(m.life<=0)continue;m.life-=dt;const fraction=clamp(m.life/m.max,0,1);
      const group=m.ring?this.rings:this.shards,i=group.mesh.count++;
      if(!m.ring){m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;m.vy-=8.5*dt;m.spin+=dt*6;}
      this.transform.position.set(m.x,m.y,m.z);this.transform.rotation.y=m.spin;
      this.transform.scale.setScalar(m.ring?.2+(1-fraction)*m.size:m.size*(.6+.4*fraction));this.transform.updateMatrix();
      group.mesh.setMatrixAt(i,this.transform.matrix);group.mesh.setColorAt(i,m.colour);group.fade.setX(i,fraction*.94);
    }
    for(const g of [this.shards,this.rings]){
      if(!g.mesh.count)continue;g.mesh.instanceMatrix.needsUpdate=true;g.fade.needsUpdate=true;if(g.mesh.instanceColor)g.mesh.instanceColor.needsUpdate=true;
    }
  }
}
