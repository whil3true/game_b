import * as T from 'three';
import type {Warning} from './render';
import {bridges, courts, deckHeight} from './world';

const floors=courts.map(c=>new T.Vector4(c.x,c.z,c.rx,c.rz));
const crossings=bridges.map(b=>new T.Vector4(b.start.x,b.start.z,b.end.x,b.end.z));
const vertex = 'varying vec2 tile,world;void main(){tile=uv;vec4 p=modelMatrix*vec4(position,1.);world=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}';
const fragment = `
  varying vec2 tile,world;
  uniform vec4 floors[4],crossings[4];
  uniform vec2 extent;
  uniform float shape, windup, clock;
  void main(){
    bool deck=false;
    for(int i=0;i<4;i++){
      vec2 d=(world-floors[i].xy)/floors[i].zw;
      if(i==3){d.x/=d.x>0.?1.13:1.;deck=deck||dot(d*d,d*d)<=.98;}
      else deck=deck||dot(d,d)<=.99;
      vec2 a=crossings[i].xy,b=crossings[i].zw-a;
      float t=clamp(dot(world-a,b)/dot(b,b),0.,1.);
      deck=deck||distance(world,a+b*t)<1.62;
    }
    if(!deck)discard;
    float rim, accent=0., body=.10+.10*windup;
    if(shape<.5){
      float along=(1.-tile.y)*extent.y, side=abs((tile.x-.5)*extent.x);
      rim=min(extent.x*.5-side,min(along,extent.y-along));
      // Chevron tips point toward the strike, leaving the central flight line free.
      float chevron=abs(fract((along+side*.88)*.69-clock*.48)-.5);
      accent=(1.-smoothstep(.028,.075,chevron))*smoothstep(.11,.23,side)*.68;
    }else{
      vec2 p=tile*2.-1.;
      float r=length(p);
      rim=(1.-r)*extent.x*.5;
      if(rim<0.)discard;
      if(shape>1.5){
        if(rim>.24)discard;
        body=.84;
      }else{
        float inner=(r-(.18+.70*windup))*extent.x*.5;
        float tick=step(.49,fract(atan(p.y,p.x)*1.91+.5));
        accent=(1.-smoothstep(.025,.079,abs(inner)))*(.22+.58*tick);
      }
    }
    float border=1.-smoothstep(.034,.091,rim);
    float rail=smoothstep(.04,.087,rim)*(1.-smoothstep(.125,.19,rim));
    vec3 fill=vec3(.75,.16,.13), ink=vec3(.19,.084,.095), light=vec3(1.,.51,.27);
    vec3 colour=mix(mix(fill,light,max(rail,accent)),ink,border);
    gl_FragColor=vec4(colour,max(body,max(border*.87,max(rail*.94,accent*.79))));
  }`;
export class DangerPaint {
  private surface=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  private meshes:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>[]=[];
  constructor(private scene:T.Scene){}
  update(warnings:Warning[],clock:number){
    for(let i=0;i<warnings.length;i++){
      const w=warnings[i],lane=w.kind==='lane',width=lane?w.width??1.12:w.size*2;
      const length=lane?w.size:width;
      let mesh=this.meshes[i];
      if(!mesh){
        const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
          transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
          uniforms:{floors:{value:floors},crossings:{value:crossings},extent:{value:new T.Vector2()},shape:{value:0},windup:{value:0},clock:{value:0}}});
        mesh=new T.Mesh(this.surface,mat);mesh.renderOrder=1;this.scene.add(mesh);this.meshes.push(mesh);
      }
      mesh.visible=true;mesh.rotation.y=w.angle;mesh.scale.set(width,1,length);
      mesh.position.set(w.x,deckHeight(w)+.09,w.z);
      if(lane){mesh.position.x+=Math.sin(w.angle)*length/2;mesh.position.z+=Math.cos(w.angle)*length/2;}
      const u=mesh.material.uniforms;
      u.extent.value.set(width,length);u.shape.value=lane?0:w.kind==='disc'?1:2;u.windup.value=w.progress;u.clock.value=clock;
    }
    for(let i=warnings.length;i<this.meshes.length;i++)this.meshes[i].visible=false;
  }
}
