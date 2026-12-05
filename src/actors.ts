import * as T from 'three';
import { palette as C, sculpt, type Clay, type P } from './mesh';
import { TAU } from './world';

export type Species='keeper'|'skitter'|'ray'|'bell'|'regent';
export type Pose={ stride:number; moving:number; action:number; wind:number; hurt:number; dead:number; dash:number; opened?:boolean; time:number };
type Joint={mesh:T.Mesh; role:string; side:number; phase:number; home:P};
export class Puppet {
  root=new T.Group();
  joints:Joint[]=[];
  private aperture=0;
  private poseTime?:number;
  constructor(public kind:Species,private mat:T.Material){
    if(kind==='keeper')this.keeper();
    if(kind==='skitter')this.skitter();
    if(kind==='ray')this.ray();
    if(kind==='bell')this.bell();
    if(kind==='regent')this.regent();
  }
  private part(role:string,home:P,draw:(p:Clay)=>void,side=1,phase=0){
    const mesh=sculpt(this.mat,draw);mesh.position.set(...home);this.root.add(mesh);this.joints.push({mesh,role,side,phase,home});return mesh;
  }
  private keeper(){
    this.part('body',[0,0,0],p=>{
      p.profile(0,.63,0,[[0,.30,.23],[.21,.32,.24],[.44,.27,.20],[.69,.42,.26],[.84,.30,.23],[.89,.20,.17]],9,[C.navy,C.red,C.bronze,C.red,C.wine]);
      p.profile(0,.87,0,[[0,.327,.25],[.10,.32,.245]],10,C.bronze);
      p.box(0,.88,.235,.14,.12,.045,C.edge);p.box(-.25,.78,.13,.18,.23,.15,C.deep,-.19);
      // Cross-body strap and the ceramic breastplate.
      p.beam([.27,1.43,.16],[-.18,.99,.25],.048,.055,C.brass,5);
      p.profile(0,1.31,0,[[0,.42,.25],[.10,.49,.28],[.17,.35,.23]],10,[C.wine,C.orange,C.edge]);
      p.profile(0,1.42,0,[[0,.24,.21],[.13,.25,.23],[.18,.19,.19]],10,[C.cream,C.brass]);
      // A sealed brass diving helmet, protective cheek plates and a dark glass visor.
      p.profile(0,1.54,0,[[0,.17,.16],[.09,.29,.26],[.29,.31,.29],[.47,.24,.23],[.52,.11,.13]],12,[C.bronze,C.brass,C.edge,C.cream]);
      p.profile(0,1.66,.19,[[0,.18,.09],[.04,.245,.111],[.175,.235,.12],[.21,.16,.07]],10,[C.edge,C.deep,C.brass]);
      p.box(0,1.735,.306,.24,.034,.02,C.mint,0,.005);
      for(const d of [-1,1]){p.beam([d*.23,1.79,-.015],[d*.328,1.79,-.015],.11,.085,C.bronze,10);p.beam([d*.33,1.79,0],[d*.35,1.79,0],.061,.061,C.teal,8);}
      for(let i=0;i<10;i++){const a=i*TAU/10;p.profile(Math.cos(a)*.281,1.72,Math.sin(a)*.253,[[0,.024,.024],[.038,.027,.027]],6,C.cream);}
      p.beam([-.12,1.98,-.09],[-.23,2.13,-.14],.052,.035,C.bronze);p.beam([-.23,2.13,-.14],[-.33,2.27,-.28],.059,.018,C.red);
      p.box(0,1.31,-.27,.44,.28,.16,C.copper);
      p.profile(-.20,1.04,-.26,[[0,.075,.075],[.35,.095,.095],[.42,.06,.06]],7,C.brass);
    });
    this.part('cape',[0,1.48,-.17],p=>{
      for(const side of [-1,1]){
        const a:P=[side*.12,-.05,-.21],b:P=[side*.18,-.34,-.42],c:P=[side*.30,-.69,-.47],d:P=[side*.39,-.93,-.62];
        p.quad(a,[a[0]+.10,a[1],a[2]], [b[0]+.10,b[1],b[2]],b,C.cream);p.quad(b,[b[0]+.10,b[1],b[2]],[c[0]+.09,c[1],c[2]],c,C.cream);p.tri(c,[c[0]+.09,c[1],c[2]],d,C.brass);
      }
      for(let i=0;i<8;i++){
        const a=Math.PI*(.03+.94*i/8),b=Math.PI*(.03+.94*(i+1)/8);
        const point=(t:number,w:number,h:number,back:number):P=>[Math.cos(t)*w,h,-Math.sin(t)*back];
        p.quad(point(a,.34,0,.15),point(b,.34,0,.15),point(b,.46,-.64,.31),point(a,.46,-.64,.31),i%3===0?C.orange:C.red);
        p.quad(point(a,.46,-.64,.31),point(b,.46,-.64,.31),point(b,.48,-.72,.34),point(a,.48,-.72,.34),C.edge);
        p.quad(point(a,.48,-.72,.34),point(b,.48,-.72,.34),point(b,.53,-.90+.1*Math.cos(b*4),.37),point(a,.53,-.90+.1*Math.cos(a*4),.37),C.wine);
      }
    });
    for(const d of [-1,1]){
      this.part('leg',[d*.17,.76,0],p=>{
        p.beam([0,0,0],[d*.04,-.33,.03],.129,.105,C.deep);p.beam([d*.04,-.31,.04],[d*.03,-.63,-.04],.121,.102,C.navy);
        p.box(d*.03,-.72,.053,.205,.18,.36,C.bronze,0,.045);p.profile(0,-.52,0,[[0,.113,.11],[.07,.116,.11]],9,C.brass);
      },d);
      this.part('arm',[d*.39,1.38,.01],p=>{
        p.profile(0,-.2,0,[[0,.135,.13],[.16,.22,.21],[.23,.15,.15]],9,[C.red,C.brass]);
        p.beam([0,-.13,0],[d*.08,-.34,.04],.12,.1,C.wine);p.beam([d*.08,-.34,.04],[d*.06,-.47,.22],.11,.09,C.copper);
        p.profile(d*.06,-.48,.21,[[0,.096,.10],[.12,.106,.11]],8,C.brass);
        if(d>0){
          p.hoop(.05,-.38,.26,.23,.044,C.edge,[1.36,0,0],22);
          p.beam([0,-.58,.26],[.12,-.17,.26],.027,.023,C.cream);
        }
      },d);
    }
  }
  private skitter(){
    this.part('body',[0,0,0],p=>{
      p.profile(0,.34,0,[[0,.40,.48],[.15,.58,.64],[.32,.56,.58],[.45,.36,.48],[.50,.17,.27]],8,[C.deep,C.wine,'#c45b49',C.orange]);
      for(let i=0;i<4;i++){const z=-.40+i*.22,w=.42-Math.abs(i-1.6)*.045;p.beam([-w,.64,z],[0,.85,z+.08],.064,.05,C.brass,5);p.beam([0,.85,z+.08],[w,.64,z],.05,.065,C.brass,5);}
      p.profile(0,.42,.45,[[0,.19,.15],[.16,.27,.21],[.30,.16,.12]],7,C.navy);
      for(const d of [-1,1]){p.box(d*.148,.61,.596,.115,.065,.09,C.lamp);p.beam([d*.16,.49,.58],[d*.24,.34,.86],.082,.026,C.cream);}
    });
    for(const d of [-1,1])for(let i=0;i<3;i++){
      const z=-.35+i*.34;
      this.part('claw',[d*.39,.51,z],p=>{
        p.beam([0,0,0],[d*.38,.10,.08],.115,.095,C.wine);p.beam([d*.38,.10,.08],[d*.55,-.29,.17],.12,.06,C.red);
        p.beam([d*.55,-.29,.17],[d*.66,-.48,.23],.065,.013,C.cream);
      },d,i*2.15);
    }
  }
  private ray(){
    this.part('float',[0,.99,0],p=>{
      p.profile(0,0,0,[[-.19,.12,.34],[0,.32,.55],[.23,.25,.52],[.32,.105,.27]],8,[C.bronze,'#49698b','#9c90a4']);
      p.profile(0,.035,.43,[[0,.13,.15],[.13,.19,.18],[.24,.08,.08]],9,[C.wine,C.lamp]);
      p.beam([0,.09,-.38],[.13,-.03,-.99],.13,.066,C.deep);p.beam([.13,-.03,-.99],[.06,-.22,-1.34],.067,.012,C.brass);
    });
    for(const d of [-1,1])this.part('wing',[d*.19,1.06,0],p=>{
      const root:P=[0,0,.46],tip:P=[d*1.12,.28,-.38],back:P=[d*.30,-.10,-.61],ridge:P=[d*.54,.17,.03];
      p.tri(root,tip,ridge,'#8499ab');p.tri(tip,back,ridge,'#897387');p.tri(back,[0,-.03,-.46],ridge,'#607c8b');p.tri([0,-.03,-.46],root,ridge,C.copper);
      p.beam(root,tip,.074,.022,C.edge);p.beam(ridge,back,.034,.015,C.brass);
    },d);
  }
  private bell(){
    this.part('body',[0,0,0],p=>{
      p.profile(0,.46,0,[[0,.62,.48],[.12,.68,.52],[.25,.53,.42],[.83,.41,.35],[1.02,.37,.31],[1.17,.21,.23]],12,[C.bronze,C.brass,C.copper,C.deep,C.brass]);
      for(let i=0;i<8;i++){const a=i*TAU/8;p.beam([.58*Math.cos(a),.60,.46*Math.sin(a)],[.36*Math.cos(a),1.46,.30*Math.sin(a)],.047,.031,C.edge);}
      p.profile(0,1.53,0,[[0,.33,.32],[.23,.37,.31],[.40,.26,.23],[.49,.12,.10]],9,[C.deep,C.brass,C.bronze]);
      p.box(0,1.71,.295,.33,.11,.05,C.lamp);
    });
    for(const d of [-1,1]){
      this.part('leg',[d*.29,.65,0],p=>{p.beam([0,0,0],[d*.065,-.49,0],.16,.12,C.bronze);p.box(d*.06,-.61,.07,.29,.19,.39,C.deep);},d);
      this.part('arm',[d*.43,1.43,0],p=>{p.beam([0,0,0],[d*.31,-.37,.07],.18,.13,C.deep);p.profile(d*.33,-.80,.10,[[0,.28,.25],[.09,.31,.27],[.51,.19,.17]],10,[C.brass,C.copper]);},d);
    }
  }
  private regent(){
    this.part('body',[0,.68,0],p=>{
      p.profile(0,0,0,[[0,.54,.67],[.42,.96,.93],[.86,.89,.86],[1.29,.62,.72],[1.60,.32,.41]],12,[C.wine,C.deep,C.copper,C.pale]);
      p.profile(0,.28,.66,[[0,.32,.29],[.23,.47,.30],[.39,.38,.26],[.49,.20,.17]],9,[C.bronze,C.deep,C.cream]);
      p.box(0,.53,.935,.42,.09,.06,C.lamp);
    });
    // Two ribbed valves hinge at the outer flanks and cover the pearl at rest.
    for(const side of [-1,1])this.part('shell',[side*.94,1.46,-.08],p=>{
      const ribs=12, bands=9;
      const shell=(i:number,j:number):P=>{
        const length=i/ribs, arc=j/bands*Math.PI*.51;
        const waist=Math.pow(Math.max(.02,Math.sin(length*Math.PI)),.58);
        const ridge=.052*Math.sin(length*Math.PI*6)**2;
        return [side*((.045+.99*Math.sin(arc))*waist-.94),
          (.10+1.14*Math.cos(arc)+ridge)*waist,-1.16+length*2.18];
      };
      const inside=(v:P):P=>[v[0]-side*.055,v[1]-.115,v[2]];
      const ceramic=['#638d99','#82a299','#72969a','#818ba3','#96afa4','#728a9c'];
      for(let i=0;i<ribs;i++){
        for(let j=0;j<bands;j++){
          const a=shell(i,j),b=shell(i+1,j),c=shell(i+1,j+1),d=shell(i,j+1);
          p.quad(a,b,c,d,ceramic[(Math.floor(i/2)+(j>6?1:0))%ceramic.length]);
          p.quad(inside(d),inside(c),inside(b),inside(a),j<2?'#a1757b':'#64475c');
          if(j===0)p.quad(inside(a),inside(b),b,a,C.bronze);
          if(j===bands-1)p.quad(d,c,inside(c),inside(d),C.copper);
          if(i%3===0&&i!==0)p.beam(a,d,.029,.026,j<6?C.edge:C.bronze,5);
          if(j===0)p.beam(a,b,.045,.045,C.copper,6);
        }
      }
      p.beam([side*.04,-.04,-.66],[side*.04,-.04,.59],.13,.13,C.bronze,10);
    },side);
    const heart=this.part('heart',[0,1.96,.06],p=>{
      p.profile(0,0,0,[[-.55,.09,.09],[-.38,.35,.36],[-.12,.47,.47],[.16,.46,.44],[.39,.31,.29],[.48,.08,.08]],18,
        ['#ac6b76','#f2a599','#ffe3bd','#fff6cb','#e6fff1']);
      for(const side of [-1,1])p.hoop(0,.01,0,.54,.026,C.edge,[.44,side*.56,side*.62],34);
    });
    heart.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    for(const d of [-1,1])for(let i=0;i<3;i++){
      this.part('claw',[d*.63,.86,-.56+i*.46],p=>{
        p.beam([0,0,0],[d*.55,.27,.17],.18,.15,C.bronze);
        p.beam([d*.55,.27,.17],[d*.87,-.25,.32],.21,.13,i===2?C.red:C.copper);
        p.beam([d*.87,-.25,.32],[d*1.06,-.75,.48],.14,.024,C.pale);
        if(i===2)p.beam([d*.82,-.21,.30],[d*.66,-.42,.72],.13,.023,C.brass);
      },d,i*1.8);
    }
    this.part('collar',[0,1.42,0],p=>{
      p.hoop(0,0,0,.95,.072,C.bronze,[.12,0,0],48);
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        p.profile(Math.cos(a)*.95,-.045,Math.sin(a)*.95,[[0,.054,.054],[.11,.042,.042]],7,C.edge);
      }
    });
  }
  animate(v:Pose){
    const bob=Math.sin(v.stride*2)*.045*v.moving, idle=Math.sin(v.time*2.4)*.022;
    if(this.kind==='regent'){
      const target=v.opened?1:0;
      const blend=this.poseTime===undefined?1:1-Math.exp(-Math.max(0,v.time-this.poseTime)*15);
      this.aperture+=(target-this.aperture)*blend;this.poseTime=v.time;
    }
    for(const j of this.joints){
      const o=j.mesh, s=j.side, wave=Math.sin(v.stride+(s<0?Math.PI:0)+j.phase);
      o.position.y=j.home[1]+bob+idle;o.rotation.set(0,0,0);
      if(j.role==='leg'){o.rotation.x=wave*.63*v.moving;o.position.y+=Math.max(0,-wave)*.13*v.moving;}
      if(j.role==='arm'){o.rotation.x=-wave*.44*v.moving-(s===1?v.action*1.30:0)-v.wind*.72;}
      if(j.role==='cape')o.rotation.x=.1+v.moving*.29+Math.sin(v.time*5.2)*.055+v.dash*.43;
      if(j.role==='claw'){o.rotation.z=s*(wave*.25*v.moving+v.wind*.28);o.rotation.x=wave*.30*v.moving-v.action*.5;}
      if(j.role==='wing'){o.rotation.z=s*(Math.sin(v.time*4.3)*.26+v.wind*.41);o.position.y+=Math.sin(v.time*3)*.11;}
      if(j.role==='float')o.position.y+=Math.sin(v.time*3)*.11;
      if(j.role==='shell'){
        o.position.x=j.home[0]+s*this.aperture*.21;
        o.rotation.z=-s*this.aperture*1.63;
        o.rotation.x=-this.aperture*.17+v.wind*.10;
      }
      if(j.role==='heart'){
        o.visible=this.aperture>.15;
        o.position.y+=this.aperture*.77;
        o.rotation.y=v.time*1.76;
        o.scale.setScalar(this.aperture*(1.1+.08*Math.sin(v.time*6.4)));
      }
      if(j.role==='body')o.rotation.x=v.wind*-.18+v.action*.16+v.dash*.36;
      o.position.z=j.home[2]-v.hurt*.07;
    }
    const size=this.kind==='regent'?1.12:1;
    this.root.scale.set(size*(1-v.dead*.48),size*(1-v.dead*.83),size*(1-v.dead*.48));
    this.root.rotation.z=v.hurt*(this.kind==='regent'?.22:.18)+v.dead*.45;
  }
}
