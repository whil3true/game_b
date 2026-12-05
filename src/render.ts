import { CoastPlate } from './plate';
import * as T from 'three';
import { palette as C, sculpt } from './mesh';
import { buildCourt, buildBridge, offshore } from './architecture';
import { courts, bridges, stations, TAU, deckHeight, clamp, rng, bridgeOpen, type Vec } from './world';
import { Puppet, type Pose, type Species } from './actors';

export type ViewActor=Vec & { id:number; kind:Species; facing:number; stride:number; moving:number; action:number; wind:number; hurt:number; dead:number; dash:number; opened?:boolean; marked:boolean };
export type Effect={kind:'break'|'hit'|'burst'|'cast'|'dash'|'catch'|'tune'|'snare'|'heal'|'harm'|'fall'|'shot';x:number;z:number;angle?:number;n?:number};
export type Warning=Vec & {kind:'ring'|'lane'|'disc';size:number;angle:number;progress:number};
export type ViewFrame={player:ViewActor;foes:ViewActor[];spool:(Vec & {state:string})|null; shots:Vec[];warnings:Warning[];tuned:number[];time:number};
const skyVert='varying vec3 vWorld;void main(){vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const skyFrag=`
varying vec3 vWorld;
void main(){
 vec3 d=normalize(vWorld);
 vec3 col=mix(vec3(.69,.78,.72),vec3(.30,.57,.60),smoothstep(-.05,.72,d.y));
 vec3 sun=normalize(vec3(-.50,.27,-.82));float dotSun=max(dot(d,sun),0.);
 col+=vec3(.31,.17,.055)*pow(dotSun,14.)+vec3(.36,.25,.13)*smoothstep(.9957,.9975,dotSun);
 gl_FragColor=vec4(col,1.);
}`;
const seaVert=`varying vec3 vWorld;void main(){vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
const seaFrag=`
uniform float clock;uniform sampler2D noiseMap;varying vec3 vWorld;
float coast(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.)*min(r.x,r.y);}
void main(){
 vec2 p=vWorld.xz;float t=clock;
 float c=min(min(coast(p,vec2(0.,10.),vec2(10.4,8.5)),coast(p,vec2(-18.5,-4.1),vec2(8.8,8.4))),min(coast(p,vec2(18.3,-5.8),vec2(9.5,8.)),coast(p,vec2(-.5,-24.2),vec2(10.1,9.))));
 float a=texture2D(noiseMap,p*.035+vec2(t*.006,-t*.004)).r;
 float b=texture2D(noiseMap,p*vec2(.068,.19)+vec2(-t*.012,t*.008)).r;
 float w=sin(p.y*3.4+p.x*.47+a*12.+t*.95);
 float shelf=exp(-max(0.,c)*.22);
 vec3 deep=mix(vec3(.065,.255,.31),vec3(.13,.41,.42),a+.12*b);
 vec3 col=mix(deep,vec3(.24,.57,.51),shelf*.84)+.063*(b-.48);
 float bands=sin(c*5.6+a*10.8+b*2.7-t*.98);
 col=mix(col,vec3(.68,.82,.68),smoothstep(.83,.99,bands)*shelf*shelf*smoothstep(.22,.74,a+b*.27)*(.36+.24*b));
 float spec=smoothstep(.82,.99,w)*smoothstep(.50,.75,b);
 col+=vec3(.29,.30,.21)*spec*(.42+.5*a);
 float distanceFog=smoothstep(42.,135.,length(p-vec2(0.,-5.)));
 gl_FragColor=vec4(mix(col,vec3(.63,.74,.69),distanceFog*.88),1.);
}`;
function tiled(name:string,color=false){
  const t=new T.TextureLoader().load('./art/'+name+'.png');t.wrapS=t.wrapT=T.RepeatWrapping;
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;return t;
}
const material=(c:string,opacity=1)=>new T.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
type Person={puppet:Puppet;shadow:T.Mesh;mark:T.Mesh;};
type Particle={mesh:T.Mesh;life:number;max:number;vx:number;vy:number;vz:number;type:'shard'|'ring';speed:number;};
const vector=new T.Vector3(),v2=new T.Vector3(),normal=new T.Vector3(0,1,0),ray=new T.Raycaster(),plane=new T.Plane(normal,0),mouse=new T.Vector2();
function shadowMat(){
  const cn=document.createElement('canvas');cn.width=cn.height=48;const cx=cn.getContext('2d')!;
  const g=cx.createRadialGradient(24,24,1,24,24,24);g.addColorStop(0,'rgba(22,39,42,.53)');g.addColorStop(.52,'rgba(23,39,42,.34)');g.addColorStop(1,'rgba(23,39,42,0)');cx.fillStyle=g;cx.fillRect(0,0,48,48);
  return new T.MeshBasicMaterial({map:new T.CanvasTexture(cn),transparent:true,depthWrite:false});
}
export class Stage {
  renderer:T.WebGLRenderer;
  scene=new T.Scene();
  gameCam=new T.OrthographicCamera(-12,12,8,-8,.1,160);
  titleCam=new T.PerspectiveCamera(42,1,.1,210);
  camera:T.Camera=this.titleCam;
  private focus=new T.Vector3(0,0,12);
  readonly stillLife=new T.Group();
  private people=new Map<number,Person>();
  private shared=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:tiled('salt',true)});
  private groundShade=shadowMat();
  private shadeGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  private torusGeo=new T.RingGeometry(.93,1,56).rotateX(-Math.PI/2);
  private dotGeo=new T.OctahedronGeometry(1);
  private ringMat=material(C.mint,.82);
  private sea:T.ShaderMaterial;
  readonly water:T.Mesh;
  private sky:T.Mesh;
  private sun=new T.DirectionalLight('#ffe3b5',2.22);
  private thread:T.Mesh;
  private threadEdge:T.Mesh;
  private edgeMat=new T.MeshBasicMaterial({color:'#1d4549',side:T.BackSide});
  private echoMat=new T.MeshBasicMaterial({color:'#a7f6d4',transparent:true,opacity:.76,depthWrite:false,depthTest:true,depthFunc:T.GreaterDepth,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-1.6,polygonOffsetUnits:-4});
  private markGeo=sculpt(material('#b7ffdf'),p=>{
    for(let i=0;i<4;i++){const a=i*TAU/4;p.arc(0,0,0,.88,.88,.13,a+.16,a+.90,'#ffffff',10);
      const x=Math.cos(a)*1.02,z=Math.sin(a)*1.02;p.at([x,.015,z],[0,-a,0],[1,1,1],()=>p.tri([.25,0,0],[.01,0,-.12],[.01,0,.12],'#ffffff'));}
    }).geometry;
  private anchor:T.Mesh;
  private threadMat=material('#baffdf',.94);
  private shotMeshes:T.Mesh[]=[];
  private shotMat=material('#ff9771');
  private warnings:T.Mesh[]=[];
  private warnMat=material('#e75f46',.78);
  private warnFill=material('#d34d37',.17);
  private discGeo=new T.CircleGeometry(1,48).rotateX(-Math.PI/2);
  private laneGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  private gates:T.Mesh[]=[];
  private lamps:T.Mesh[]=[];
  private particles:Particle[]=[];
  private particleCursor=0;
  private wind:T.Points;
  private clock=0;
  private lastFocus=true;
  private aspect=1;
  private lastMode='';
  private quality='high';
  private plate?:CoastPlate;
  private usePlate=false;
  private software=false;
  private kick=0;
  private random=rng(5213);
  detail:'full'|'target';
  constructor(public canvas:HTMLCanvasElement,detail:'full'|'target'='full'){
    this.detail=detail;
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    const gl=this.renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
    this.software=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;
    this.scene.fog=new T.FogExp2('#9cbab3',.0145);
    this.sky=new T.Mesh(new T.SphereGeometry(160,28,12),new T.ShaderMaterial({vertexShader:skyVert,fragmentShader:skyFrag,side:T.BackSide,depthWrite:false}));this.sky.renderOrder=-5;this.scene.add(this.sky);
    this.sea=new T.ShaderMaterial({vertexShader:seaVert,fragmentShader:seaFrag,uniforms:{clock:{value:0},noiseMap:{value:tiled('current')}}});
    const seaMesh=new T.Mesh(new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),this.sea);seaMesh.position.y=-1.87;this.water=seaMesh;this.scene.add(seaMesh);
    this.scene.add(this.stillLife);
    this.shared.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float finish; varying float metal; varying vec3 worldN; varying vec3 worldP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n metal=finish; worldN=normalize(mat3(modelMatrix)*normal);worldP=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying float metal; varying vec3 worldN; varying vec3 worldP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','vec3 nn=normalize(worldN)*(gl_FrontFacing?1.:-1.);vec3 vv=normalize(cameraPosition-worldP);float gloss=pow(max(0.,dot(nn,normalize(vv+normalize(vec3(-.60,.79,-.26))))),22.);float rim=pow(1.-abs(dot(nn,vv)),3.);outgoingLight+=metal*(vec3(.69,.46,.18)*gloss+vec3(.045,.078,.073)*rim);\n#include <opaque_fragment>');
    };
    this.scene.add(new T.HemisphereLight('#f0f3db','#87afbc',1.64));
    this.sun.position.set(-31,46,-15);this.sun.target.position.set(0,0,-6);this.sun.castShadow=true;
    const sc=this.sun.shadow.camera;sc.left=-40;sc.right=40;sc.top=42;sc.bottom=-42;sc.far=104;
    this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.00032;this.sun.shadow.normalBias=.028;
    this.scene.add(this.sun,this.sun.target);
    for(const c of (detail==='target'?[courts[0]]:courts)){
      this.stillLife.add(sculpt(this.shared,p=>buildCourt(p,c),c.id+77));
    }
    for(const b of bridges){
      if(detail==='full')this.stillLife.add(sculpt(this.shared,p=>buildBridge(p,b)));
      const dx=b.end.x-b.start.x,dz=b.end.z-b.start.z,length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
      const t=.16;
      const x=b.start.x+dx*t,z=b.start.z+dz*t,h=deckHeight({x,z});
      const gate=sculpt(this.shared,p=>{
        for(const s of [-1,1]){p.beam([x+s*nx*1.52,h,z+s*nz*1.52],[x+s*nx*1.52,h+1.02,z+s*nz*1.52],.115,.09,C.bronze);}
        for(let i=0;i<16;i++){
          const a=-1.52+i*.19,aa=a+.193;
          p.quad([x+nx*a,h+.68,z+nz*a],[x+nx*aa,h+.68,z+nz*aa],[x+nx*aa,h+.54,z+nz*aa],[x+nx*a,h+.54,z+nz*a],i%3===0?C.brass:C.red);
        }
      });
      this.gates.push(gate);if(detail==='full')this.scene.add(gate);
    }
    this.stillLife.add(sculpt(this.shared,p=>offshore(p)));
    for(let i=0;i<courts.length;i++){
      const glow=new T.Mesh(this.torusGeo,this.ringMat);const s=stations[i];glow.position.set(s.x,courts[i].h+.066,s.z);glow.scale.setScalar(1.05);this.lamps.push(glow);this.scene.add(glow);
    }
    const cord=new T.CylinderGeometry(1,1,1,8);
    this.thread=new T.Mesh(cord,this.threadMat);this.thread.renderOrder=3;this.threadEdge=new T.Mesh(cord,this.edgeMat);this.scene.add(this.threadEdge);this.anchor=sculpt(this.shared,p=>{
      p.profile(0,-.42,0,[[0,.03,.03],[.33,.15,.15],[.59,.1,.1],[.84,.018,.018]],6,[C.cream,C.copper,C.edge]);p.hoop(0,.01,0,.19,.037,C.brass,[0,0,0],16);
    });this.scene.add(this.thread,this.anchor);
    const pos=new Float32Array(150*3);for(let i=0;i<150;i++){pos[i*3]=(this.random()-.5)*68;pos[i*3+1]=.9+this.random()*7;pos[i*3+2]=(this.random()-.5)*67;}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
    this.wind=new T.Points(geo,new T.PointsMaterial({color:'#fff1ab',size:.047,transparent:true,opacity:.67,depthWrite:false}));this.scene.add(this.wind);
    this.resize();
  }
  resize(){
    const w=Math.max(1,this.canvas.clientWidth),h=Math.max(1,this.canvas.clientHeight);this.aspect=w/h;
    const max=this.quality==='low'?.72:this.quality==='medium'?1:1.55;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,max));this.renderer.setSize(w,h,false);
    this.titleCam.aspect=this.aspect;this.titleCam.updateProjectionMatrix();this.gameCam.updateProjectionMatrix();
  }
  setQuality(q:string){
    this.quality=q==='auto'?(this.software?'low':'high'):q;
    this.usePlate=this.quality==='low';
    if(this.usePlate&&!this.plate){this.plate=new CoastPlate();this.scene.add(this.plate.mesh);}
    this.renderer.shadowMap.enabled=this.quality!=='low';this.renderer.shadowMap.needsUpdate=true;
    this.wind.visible=this.quality!=='low';this.resize();
  }
  get illustratedTitle(){return this.usePlate;}
  private updateActor(actor:ViewActor,time:number){
    let el=this.people.get(actor.id);
    if(!el||el.puppet.kind!==actor.kind){
      if(el)this.drop(actor.id,el);
      const puppet=new Puppet(actor.kind,this.shared);puppet.root.traverse(m=>{if(m instanceof T.Mesh)m.castShadow=false;});
      if(actor.kind==='keeper')for(const j of puppet.joints){
        const ghost=new T.Mesh(j.mesh.geometry,this.echoMat);ghost.renderOrder=9;ghost.userData.echo=true;j.mesh.add(ghost);
      }
      const shadow=new T.Mesh(this.shadeGeo,this.groundShade);const mark=new T.Mesh(this.markGeo,this.ringMat);
      this.scene.add(puppet.root,shadow,mark);el={puppet,shadow,mark};this.people.set(actor.id,el);
    }
    const y=deckHeight(actor);el.puppet.root.position.set(actor.x,y+.045,actor.z);el.puppet.root.rotation.y=actor.facing;
    el.puppet.animate({...actor,time} as Pose);
    const scale=actor.kind==='regent'?3.45:actor.kind==='ray'?1.65:1.42;
    el.shadow.position.set(actor.x,y+.051,actor.z);el.shadow.scale.set(scale,1,scale*.79);
    el.mark.visible=actor.marked;el.mark.position.set(actor.x,y+.075,actor.z);el.mark.scale.setScalar((scale*.45)*(1+.045*Math.sin(time*5)));
  }
  private drop(id:number,el:Person){
    this.scene.remove(el.puppet.root,el.shadow,el.mark);el.puppet.root.traverse(v=>{if(v instanceof T.Mesh&&!v.userData.echo){v.geometry.dispose();if(v.material!==this.shared)v.material.dispose();}});this.people.delete(id);
  }
  aim(cx:number,cy:number,player:Vec):Vec{
    const rect=this.canvas.getBoundingClientRect();mouse.set((cx-rect.left)/rect.width*2-1,-((cy-rect.top)/rect.height)*2+1);
    ray.setFromCamera(mouse,this.gameCam);plane.constant=-deckHeight(player)-.7;
    const hit=ray.ray.intersectPlane(plane,vector);return hit?{x:hit.x,z:hit.z}:player;
  }
  project(p:Vec,y=.4){
    vector.set(p.x,deckHeight(p)+y,p.z).project(this.camera);
    return {x:(vector.x*.5+.5)*this.canvas.clientWidth,y:(.5-vector.y*.5)*this.canvas.clientHeight};
  }
  snap(){this.lastFocus=true;}
  effects(events:Effect[]){
    for(const e of events){
      const large=e.kind==='burst'||e.kind==='tune', ring=large||['harm','catch','heal','snare','break'].includes(e.kind);
      const color=e.kind==='break'?'#ffde7f':e.kind==='harm'?'#ff7857':e.kind==='heal'||e.kind==='catch'||e.kind==='snare'?'#8ff5d0':large?'#f8e5a0':'#ffce87';
      if(e.kind==='harm'||large)this.kick=Math.max(this.kick,large?.065:.105);
      const n=large?15:e.kind==='hit'||e.kind==='fall'?9:4;
      for(let i=0;i<n+(ring?1:0);i++){
        const isRing=ring&&i===n;
        let part=this.particles[this.particleCursor];
        if(!part){
          const m=material(color,.94);const mesh=new T.Mesh(this.dotGeo,m);this.scene.add(mesh);
          part={mesh,life:0,max:1,vx:0,vy:0,vz:0,type:'shard',speed:0};this.particles.push(part);
        }
        this.particleCursor=(this.particleCursor+1)%88;
        const a=this.random()*TAU,s=(large?4.7:2.6)*(.35+this.random());
        part.type=isRing?'ring':'shard';part.mesh.geometry=isRing?this.torusGeo:this.dotGeo;
        const mat=part.mesh.material as T.MeshBasicMaterial;mat.color.set(color);mat.opacity=.91;
        part.mesh.visible=true;part.life=part.max=isRing?.45:.20+this.random()*.32;
        part.speed=large?e.n||5.0:1.1;part.vx=Math.cos(a)*s;part.vz=Math.sin(a)*s;part.vy=1.4+this.random()*2.2;
        part.mesh.scale.setScalar(isRing?.15:.07+this.random()*.075);part.mesh.position.set(e.x,deckHeight(e)+(isRing?.09:.7),e.z);
      }
    }
  }
  render(f:ViewFrame,dt:number,mode:'game'|'title'|'portrait'='game',shake=true){
    this.clock+=dt;this.sea.uniforms.clock.value=this.clock;this.wind.position.set(Math.sin(this.clock*.2)*1.3,Math.sin(this.clock*.3)*.33,Math.cos(this.clock*.12)*.7);
    this.camera=mode==='game'?this.gameCam:this.titleCam;
    if(mode==='game'){
      const player=f.player,y=deckHeight(player);const k=this.lastFocus||this.lastMode!==mode?1:1-Math.exp(-dt*12);
      this.focus.lerp(v2.set(player.x,y+.65,player.z),k);this.lastFocus=false;
      const span=this.aspect<1.38?9.5:8.30;
      const cam=this.gameCam;cam.left=-span*this.aspect;cam.right=span*this.aspect;cam.top=span;cam.bottom=-span;cam.updateProjectionMatrix();
      this.kick=Math.max(0,this.kick-dt*.42);
      const shakeX=shake?Math.sin(this.clock*76)*this.kick:0;
      cam.position.copy(this.focus).add(v2.set(8.4+shakeX,16.3,13.4));cam.lookAt(this.focus);
    }else{
      const t=this.clock*.09;
      if(mode==='title'){
        this.titleCam.position.set(7.7+Math.sin(t)*.5,5.25+Math.sin(t*.8)*.16,22.0+Math.cos(t)*.4);
        this.titleCam.lookAt(-6.3,2.58,8.05);
      }else{this.titleCam.position.set(f.player.x+3.68,deckHeight(f.player)+2.4,f.player.z+4.4);this.titleCam.lookAt(f.player.x,deckHeight(f.player)+1.02,f.player.z);}
    }
    this.camera.updateMatrixWorld();this.sky.position.copy(this.camera.position);
    const baked=!!(this.usePlate&&this.plate?.ready&&mode==='game');
    if(this.plate){this.plate.mesh.visible=baked;if(baked)this.plate.update(this.gameCam,this.focus,this.clock);}
    this.stillLife.visible=this.water.visible=this.sky.visible=!baked;
    this.updateActor(f.player,f.time);
    for(const e of f.foes)this.updateActor(e,f.time+e.id*.15);
    for(const [id,el] of this.people)if(id!==f.player.id&&!f.foes.some(e=>e.id===id))this.drop(id,el);
    this.anchor.visible=this.thread.visible=this.threadEdge.visible=!!f.spool;
    if(f.spool){
      this.threadMat.color.set(f.spool.state==='crossed'?'#ffe593':'#baffdf');
      const a=f.spool,x=f.player.x,z=f.player.z,h=deckHeight(f.player)+.94;
      const ah=deckHeight(a)+.72;this.anchor.position.set(a.x,ah,a.z);this.anchor.rotation.set(1.08,this.clock*7,-.3);
      const dir=vector.set(a.x-x,ah-h,a.z-z),len=dir.length();
      this.thread.position.set((x+a.x)/2,(h+ah)/2,(z+a.z)/2);this.thread.scale.set(.048,Math.max(.01,len),.048);this.thread.quaternion.setFromUnitVectors(normal,dir.normalize());
      this.threadEdge.position.copy(this.thread.position);this.threadEdge.quaternion.copy(this.thread.quaternion);this.threadEdge.scale.set(.078,Math.max(.01,len),.078);
    }
    f.shots.forEach((s,i)=>{let o=this.shotMeshes[i];if(!o){o=new T.Mesh(this.dotGeo,this.shotMat);this.scene.add(o);this.shotMeshes.push(o);}o.visible=true;o.scale.set(.20,.17,.23);o.position.set(s.x,deckHeight(s)+.8,s.z);o.rotation.y=this.clock*6;});
    for(let i=f.shots.length;i<this.shotMeshes.length;i++)this.shotMeshes[i].visible=false;
    let wi=0;
    const warn=(w:Warning,fill:boolean)=>{
      let m=this.warnings[wi];if(!m){m=new T.Mesh();this.scene.add(m);this.warnings.push(m);}wi++;m.visible=true;
      m.material=fill?this.warnFill:this.warnMat;m.geometry=w.kind==='lane'?this.laneGeo:fill?this.discGeo:this.torusGeo;
      m.position.set(w.x,deckHeight(w)+.09+(fill?0:.006),w.z);m.rotation.y=w.angle;
      if(w.kind==='lane'){m.scale.set(fill?.85:.13,1,w.size);m.position.x+=Math.sin(w.angle)*w.size/2;m.position.z+=Math.cos(w.angle)*w.size/2;}
      else m.scale.setScalar(w.size*(fill?1:.92+.08*w.progress));
    };
    for(const w of f.warnings){if(w.kind!=='ring')warn(w,true);warn(w,false);}
    for(let i=wi;i<this.warnings.length;i++)this.warnings[i].visible=false;
    for(let i=0;i<this.gates.length;i++)this.gates[i].visible=!bridgeOpen(bridges[i],f.tuned);
    this.lamps.forEach((m,i)=>{m.visible=(this.detail==='full'||i===0)&&!f.tuned.includes(i);m.scale.setScalar(1.05+.035*Math.sin(this.clock*2+i));});
    for(const p of this.particles){
      if(p.life<=0){p.mesh.visible=false;continue;}p.life-=dt;const fraction=clamp(p.life/p.max,0,1);
      (p.mesh.material as T.MeshBasicMaterial).opacity=.94*fraction;
      if(p.type==='ring')p.mesh.scale.setScalar(.2+(1-fraction)*p.speed);
      else{p.mesh.position.x+=p.vx*dt;p.mesh.position.z+=p.vz*dt;p.mesh.position.y+=p.vy*dt;p.vy-=8.5*dt;p.mesh.rotation.y+=dt*6;}
    }
    this.renderer.render(this.scene,this.camera);this.lastMode=mode;
  }
}
