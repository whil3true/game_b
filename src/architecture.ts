import { chartHouse, boat, quayTools, shoreFlowers, archiveWall, glassBower, tideOrgan, crownSpillway, courtMosaic } from './landmarks';
import { Clay, palette as C, type P } from './mesh';
import { courts, courtRim, courtArches, bridges, blocks, stations, wells, rng, TAU, type Court } from './world';

type Rand=()=>number;
const stoneTones=['#b5ab92','#b9ac8e','#c5b99c','#c3b598','#b5b39a','#c9bea3','#aaa994'];
const reefTones=['#37515b','#334854','#425a60','#536763','#455963'];
const choose=(a:string[],r:Rand)=>a[Math.floor(r()*a.length)];
export function dial(p:Clay,x:number,y:number,z:number,r:number,major=true){
  p.arc(x,y,z,r,r,.045,0,TAU,C.bronze);p.arc(x,y+.002,z,r*.95,r*.95,.023,0,TAU,C.edge);
  for(let i=0;i<48;i++){
    const a=TAU*i/48, length=i%6===0?.31:i%2===0?.16:.09;
    const px=x+(r-length/2)*Math.cos(a),pz=z+(r-length/2)*Math.sin(a);
    p.box(px,y+.003,pz,length,.014,i%6===0?.052:.025,i%6===0?C.bronze:C.brass,-a,.005);
  }
  if(!major)return;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, len=r*(i%2?.39:.67);
    const pt=(f:number,s:number):P=>[x+Math.cos(a)*f-Math.sin(a)*s,y+.021,z+Math.sin(a)*f+Math.cos(a)*s];
    p.tri(pt(len,0),pt(.14,.11),pt(.07,0),C.brass);p.tri(pt(len,0),pt(.07,0),pt(.14,-.11),C.bronze);
  }
}
function sector(p:Clay,c:Court,a:number,b:number,inner:number,outer:number,y:number,depth:number,tone:string){
  const pos=(ang:number,r:number,h:number):P=>{const at=courtRim(c,ang,r);return [at.x,h,at.z];};
  for(let j=0;j<2;j++){
    const t=a+(b-a)*j/2,end=a+(b-a)*(j+1)/2;
    p.quad(pos(t,inner,y),pos(end,inner,y),pos(end,outer,y),pos(t,outer,y),tone);
    p.quad(pos(t,outer,y),pos(end,outer,y),pos(end,outer,y-depth),pos(t,outer,y-depth),tone);
  }
}
function rock(p:Clay,x:number,y:number,z:number,r:number,h:number,rd:Rand){
  p.at([x,y,z],[0,rd()*5,(rd()-.5)*.24],[1,1,.65+rd()*.5],()=>p.profile(0,0,0,
    [[0,r*.86,r*.81],[h*.26,r,r],[h*.72,r*.78,r*.67,r*.1],[h*.93,r*.43,r*.41,r*.13],[h,r*.19,r*.15,r*.13]],
    7,[choose(reefTones,rd),choose(reefTones,rd),C.slate,'#78837a',C.darkstone]));
}
function course(p:Clay,c:Court,rd:Rand){
  const h=c.h;
  const courses=[[-4,.89],[-2.2,1.03],[-.65+h,.98],[-.47+h,1],[-.38+h,1],[-.32+h,1.005],[-.04+h,1],[h,.988]];
  const tones=[C.basalt,C.slate,C.basalt,C.brass,C.deep,C.grout,C.grout];
  for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64;
    const at=(angle:number,layer:number):P=>{const q=courtRim(c,angle,courses[layer][1]);return [q.x,courses[layer][0],q.z];};
    for(let j=0;j<courses.length-1;j++)p.quad(at(a,j),at(a,j+1),at(b,j+1),at(b,j),tones[j]);
    p.tri([c.x,h,c.z],at(b,7),at(a,7),C.grout);
  }
  for(let i=0;i<43;i++){
    const q=courtRim(c,TAU*i/43,.99);
    rock(p,q.x,-3.35,q.z,.52+rd()*.84,1.3+rd()*2.0,rd);
  }
  const paving=c.id===3?['#8e9c98','#a6b0a4','#8d9f9b','#b2b7a7','#9ea89d']:c.id===1?['#adb19e','#9ba69a','#bdc0aa','#b2b7ac','#a1b0aa']:stoneTones;
  for(let j=0;j<8;j++){
    const out=(j+1)/8-.0025,inn=j/8+.0022,n=j===0?9:8+4*j,offset=rd()*.35;
    for(let i=0;i<n;i++){
      const a=i*TAU/n+offset,b=(i+1)*TAU/n+offset;
      sector(p,c,a+.0025,b-.0025,inn,out,h+.009+rd()*.011,.095,choose(paving,rd));
    }
  }
  for(let i=0;i<96;i++){
    const a=TAU*i/96,b=TAU*(i+1)/96;
    for(const [k,width,tone] of [[.967,.0045,C.bronze],[.91,.003,C.edge]] as const){
      const on=(angle:number,r:number):P=>{const q=courtRim(c,angle,r);return [q.x,h+.026,q.z];};
      p.quad(on(a,k),on(b,k),on(b,k+width),on(a,k+width),tone);
    }
  }
  for(let i=0;i<76;i++){
    const a=TAU*i/76,w=i%5===0?.18:.08,q=courtRim(c,a,.94);
    p.box(q.x,h+.028,q.z,w,.012,.028,C.bronze,-a,.004);
  }
}
export function column(p:Clay,x:number,y:number,z:number,h:number,broken=false){
  p.profile(x,y,z,[[0,.78,.78],[.12,.84,.84],[.29,.75,.75],[.40,.61,.61],[.51,.61,.61],[.56,.51,.51]],8,[C.darkstone,C.stone,C.pale,C.bronze,C.brass,C.brass],Math.PI/8);
  p.profile(x,y+.52,z,[[0,.48,.48],[h*.09,.53,.53],[h*.72,.39,.39],[h*.79,.42,.42],[h*.82,.51,.51]],12,[C.pale,C.stone,C.grout,C.pale],Math.PI/12);
  for(let i=0;i<8;i++){
    const a=i*TAU/8,ux=Math.cos(a),uz=Math.sin(a);
    p.beam([x+.49*ux,y+.8,z+.49*uz],[x+.40*ux,y+.51+h*.72,z+.40*uz],.035,.029,C.pale,4);
  }
  const cap=y+.5+h*.82;
  p.profile(x,cap,z,[[0,.54,.54],[.10,.53,.53],[.18,.63,.63],[.28,.6,.6]],8,[C.bronze,C.brass,C.pale],Math.PI/8);
  if(broken)p.profile(x,cap+.27,z,[[0,.44,.44],[.21,.38,.30,.1],[.58,.12,.1,.19]],5,C.grout);
}
export function arch(p:Clay,x:number,y:number,z:number,r:number,rise:number,angle:number,damage=0){
  p.at([x,y,z],[0,angle,0],[1,1,1],()=>{
    for(const dir of [-1,1])column(p,dir*r,0,0,rise);
    const spring=.78+rise*.82,n=15;
    for(let i=0;i<n;i++){
      if(damage && i>7-damage && i<8+damage)continue;
      const a=i*Math.PI/n+.011,b=(i+1)*Math.PI/n-.011,keystone=i===7,outer=r+(keystone?.56:.4);
      const at=(t:number,d:number,z:number):P=>[Math.cos(t)*d,spring+Math.sin(t)*d,z];
      const tone=i%4===0?C.pale:C.stone;
      for(const depth of [-.32,.32])p.quad(at(a,r-.14,depth),at(b,r-.14,depth),at(b,outer,depth),at(a,outer,depth),tone);
      p.quad(at(a,outer,-.32),at(b,outer,-.32),at(b,outer,.32),at(a,outer,.32),C.pale);
      p.quad(at(a,r-.14,.32),at(b,r-.14,.32),at(b,r-.14,-.32),at(a,r-.14,-.32),C.grout);
      p.quad(at(a,r-.14,-.32),at(a,outer,-.32),at(a,outer,.32),at(a,r-.14,.32),C.grout);
      p.quad(at(b,r-.14,-.32),at(b,outer,-.32),at(b,outer,.32),at(b,r-.14,.32),C.grout);
    }
    if(!damage){
      p.beam([0,spring+r-.09,0],[0,spring+r-.77,0],.035,.025,C.bronze);
      p.profile(0,spring+r-1.10,0,[[0,.24,.24],[.08,.22,.22],[.17,.12,.12],[.36,.09,.09]],10,[C.bronze,C.brass,C.brass]);
    }
  });
}
function leaf(p:Clay,a:P,b:P,w:number,rot:number,tone:string){
  const m:P=[a[0]*.37+b[0]*.63,(a[1]+b[1])*.5+.15,a[2]*.37+b[2]*.63];
  const l:P=[m[0]+Math.cos(rot)*w,m[1],m[2]+Math.sin(rot)*w],r:P=[2*m[0]-l[0],m[1],2*m[2]-l[2]];
  const ridge:P=[m[0],m[1]+w*.34,m[2]];p.quad(a,l,b,ridge,tone);p.quad(a,ridge,b,r,tone);
}
export function grasses(p:Clay,x:number,y:number,z:number,s:number,rd:Rand,gold=false){
  const tones=gold?['#cb8941','#d5a052','#ebba69','#a3693c']:['#498379','#639d87','#86a986','#598c70'];
  for(let j=0;j<8;j++){
    const a=rd()*TAU,r=(.36+rd()*.7)*s;
    leaf(p,[x,y,z],[x+Math.cos(a)*r,y+s*(.47+rd()),z+Math.sin(a)*r],s*(.07+rd()*.10),a+Math.PI/2,choose(tones,rd));
  }
}
export function tree(p:Clay,x:number,y:number,z:number,s:number,rd:Rand){
  const wood='#604e44',bark='#87715a',tones=['#d79251','#de9e54','#eab963','#ca7949','#edc47a','#d28b49'];
  p.at([x,y,z],[0,rd()*TAU,0],[s,s,s],()=>{
    p.beam([0,0,0],[.22,1.6,.02],.34,.23,wood);
    p.beam([.22,1.6,.02],[-.25,2.65,.21],.23,.14,bark);
    for(let j=0;j<13;j++){
      const a=j*2.39996,t=j/13,l=.65+1.05*(1-t),y=1.55+t*1.85,end:P=[-.25+Math.cos(a)*l,y+.72+rd()*.32,.18+Math.sin(a)*l];
      const bend:P=[end[0]*.75,y+.05,end[2]*.75];
      p.beam([-.16,y-.37,.10],bend,.14-.06*t,.075,wood);p.beam(bend,end,.08,.035,bark);
      for(let k=0;k<4;k++){
        const aa=k*1.61+a,rr=.36+rd()*.28,xx=end[0]+Math.cos(aa)*rr*.68,zz=end[2]+Math.sin(aa)*rr*.64;
        p.profile(xx,end[1]+rd()*.2,zz,[[0,rr*.6,rr*.7],[.14,rr*1.3,rr],[.37,rr*.9,rr*.79,-.08],[.48,rr*.25,rr*.28]],7,choose(tones,rd),aa);
      }
    }
    for(let i=0;i<5;i++){const a=i*1.27;p.beam([Math.cos(a)*.95,.05,Math.sin(a)*.7],[.04,.45,0],.035,.19,wood);}
  });
}
export function instrument(p:Clay,x:number,y:number,z:number,size:number){
  p.at([x,y,z],[0,.32,0],[size,size,size],()=>{
    p.profile(0,0,0,[[0,.87,.87],[.11,.94,.94],[.20,.85,.85],[.29,.67,.67],[.42,.64,.64],[.47,.72,.72],[.58,.61,.61],[.67,.43,.43]],12,[C.grout,C.pale,C.brass,C.deep,C.brass,C.copper,C.edge]);
    for(const dir of [-1,1]){
      p.beam([dir*.38,.59,0],[dir*.77,1.44,0],.14,.095,C.bronze);
      p.profile(dir*.77,1.38,0,[[0,.14,.14],[.18,.14,.14]],8,C.brass);
    }
    p.hoop(0,1.49,0,.78,.065,C.brass,[Math.PI/2,0,0]);
    p.hoop(0,1.49,0,.67,.042,C.edge,[.35,.2,.65]);
    p.hoop(0,1.49,0,.60,.044,C.copper,[1.15,.85,-.35]);
    p.beam([-.46,1.00,-.05],[.46,1.99,.05],.032,.032,C.edge);
    p.profile(0,1.49,0,[[-.27,.05,.05],[-.06,.22,.22],[.09,.22,.22],[.30,.025,.025]],8,[C.copper,C.mint,C.cream]);
  });
}
export function banner(p:Clay,x:number,y:number,z:number,h:number,angle:number){
  p.at([x,y,z],[0,angle,0],[1,1,1],()=>{
    p.beam([0,0,0],[0,h,0],.068,.04,C.bronze);p.beam([-.10,h-.19,0],[1.11,h-.19,.02],.052,.035,C.brass);
    for(let j=0;j<6;j++){
      const xx=j*.16+.055,yy=h-.23,zz=.14*Math.sin(j*.95),zz2=.14*Math.sin((j+1)*.95);
      const len=1.0+.45*Math.sin(j*.58);
      p.quad([xx,yy,zz],[xx+.16,yy,zz2],[xx+.23,yy-len,zz2+.16],[xx+.07,yy-len-.11,zz+.16],j===1||j===4?C.orange:C.red);
      p.quad([xx+.057,yy-.76,zz+.10],[xx+.216,yy-.76,zz2+.10],[xx+.22,yy-.84,zz2+.11],[xx+.06,yy-.84,zz+.11],C.edge);
    }
  });
}
export function buildCourt(p:Clay,c:Court){
  const rd=rng(90+c.id),y=c.h;
  course(p,c,rd);if(c.id===0)dial(p,c.x,y+.032,c.z,c.rx*.60);else courtMosaic(p,c.id,c.x,y+.035,c.z);
  const s=stations[c.id];instrument(p,s.x,y+.032,s.z,1);
  for(const b of blocks.filter(v=>v.court===c.id)){
    if(b.kind==='tree')tree(p,b.x,y,b.z,1.11,rd);
    else {rd();p.profile(b.x,y-.02,b.z,[[0,.79,.79],[.16,.81,.81],[.22,.72,.72]],8,[C.darkstone,C.grout,C.stone],Math.PI/8);}
    grasses(p,b.x+.40,y+.03,b.z+.31,.53,rd);
  }
  for(let i=0;i<34;i++){
    const a=rd()*TAU,f=.85+rd()*.12,x=c.x+Math.cos(a)*c.rx*f,z=c.z+Math.sin(a)*c.rz*f;
    if(bridges.some(b=>[b.start,b.end].some(v=>Math.hypot(x-v.x,z-v.z)<2.9)))continue;
    if(i%4===0){rock(p,x,y-.14,z,.27+rd()*.49,.29+rd()*.28,rd);}
    grasses(p,x,y+.015,z,.31+rd()*.49,rd,i%6===0);
  }
  for(let j=0;j<9;j++){
    const a=rd()*TAU,f=.81+rd()*.15;
    const x=c.x+Math.cos(a)*c.rx*f,z=c.z+Math.sin(a)*c.rz*f;
    if(!bridges.some(b=>[b.start,b.end].some(v=>Math.hypot(x-v.x,z-v.z)<2.5)))shoreFlowers(p,x,y+.035,z,.74+rd()*.43,j+117*c.id);
  }
  // The cutaway leaves the support sockets on the playable deck.
  for(const [x,z,r,angle] of courtArches[c.id])for(const side of [-1,1]){
    const xx=c.x+x+side*r*Math.cos(angle),zz=c.z+z-side*r*Math.sin(angle);
    p.profile(xx,y-.02,zz,[[0,.79,.79],[.16,.81,.81],[.22,.72,.72]],8,[C.darkstone,C.grout,C.stone],Math.PI/8);
  }
  if(c.id===0){
    chartHouse(p,c.x+2.15,y-.30,c.z-9.60,1.14,.36);
    quayTools(p,c.x-4.25,y-1.10,c.z+8.45,-.58);boat(p,c.x-5.3,-1.62,c.z+10.55,1.83,.77);
    
    tree(p,c.x+7.82,y,c.z+.54,.92,rd);banner(p,c.x-2.7,y,c.z-6.72,3.7,-.27);
  } else if(c.id===1){
    archiveWall(p,c.x-.7,y,c.z-7.66,.08);archiveWall(p,c.x-8.0,y,c.z+2.60,.98);
    chartHouse(p,c.x-8.95,y-.65,c.z-2.4,1.06,1.03);quayTools(p,c.x-6.86,y-1.16,c.z+6.78,.78);
    
    for(let i=0;i<6;i++)p.box(c.x-3.7+.3*i,y,c.z+4.0,1.55,.18+(i%3)*.10,.61,C.stone,i*.34);
    banner(p,c.x+2.25,y,c.z-6.85,4.1,.35);
  } else if(c.id===2){
    glassBower(p,c.x+5.73,y,c.z-4.58,-.52);glassBower(p,c.x+7.61,y,c.z+2.72,1.18);
    boat(p,c.x+9.18,-1.65,c.z+3.62,.55,.89);
    tree(p,c.x+1.7,y,c.z-6.24,1.35,rd);
    tree(p,c.x+7.52,y,c.z-1.92,.81,rd);banner(p,c.x-5.9,y,c.z+.95,3.26,.52);
  } else {
    crownSpillway(p,c.x+c.rx*1.13-.20,y,c.z-.5);
    tideOrgan(p,c.x-4.45,y,c.z-7.94,.34);tideOrgan(p,c.x+6.46,y,c.z-5.62,-.80);
    chartHouse(p,c.x+2.85,y-.47,c.z-9.32,1.31,-.23);
    
    
    for(const d of [-1,1])banner(p,c.x+d*6.8,y,c.z-3.65,4.6,d*.44);
  }
  if(c.id===1||c.id===2){
    const w=wells[c.id-1];
    p.profile(w.x,y,w.z,[[0,.63,.63],[.12,.67,.67],[.28,.45,.45],[.49,.62,.62],[.58,.60,.60]],10,[C.grout,C.pale,C.copper,C.brass]);
    p.arc(w.x,y+.585,w.z,.04,.04,.46,0,TAU,C.mint,24);
  }
}
export function courtCover(p:Clay,c:Court){
  for(const [x,z,r,angle,height,missing] of courtArches[c.id])arch(p,c.x+x,c.h,c.z+z,r,height,angle,missing);
  const rd=rng(391+c.id);
  for(const b of blocks.filter(v=>v.court===c.id&&v.kind==='column'))column(p,b.x,c.h,b.z,.80+rd()*1.32,true);
}
export function buildBridge(p:Clay,b:typeof bridges[number]){
  const a=b.start,e=b.end,dx=e.x-a.x,dz=e.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
  const point=(t:number,side:number,h:number):P=>[a.x+dx*t+nx*side,courts[b.from].h+(courts[b.to].h-courts[b.from].h)*t+h,a.z+dz*t+nz*side];
  const sides=[-1,1],n=Math.ceil(len/.58);
  p.quad(point(0,-1.62,-.09),point(1,-1.62,-.09),point(1,1.62,-.09),point(0,1.62,-.09),C.darkstone);
  for(let j=0;j<n;j++){
    const t=(j+.03)/n,u=(j+.97)/n,tone=stoneTones[(j*3)%stoneTones.length];
    p.quad(point(t,-1.63,.023),point(u,-1.63,.023),point(u,1.63,.023),point(t,1.63,.023),tone);
    for(const s of sides)p.quad(point(t,s*1.64,.025),point(u,s*1.64,.025),point(u,s*1.64,-.42),point(t,s*1.64,-.42),C.grout);
  }
  for(const dir of sides){
    p.beam(point(0,dir*1.65,-.42),point(1,dir*1.65,-.42),.095,.095,C.bronze);
    const count=Math.ceil(len/2.5);
    for(let i=0;i<=count;i++){
      const t=i/count;p.beam(point(t,dir*1.62,-.38),point(t,dir*1.62,.74),.085,.06,C.bronze);
      if(i<count){
        const m=(i+.5)/count,end=(i+1)/count;
        p.beam(point(t,dir*1.62,.57),point(m,dir*1.62,.38),.029,.025,C.deep);
        p.beam(point(m,dir*1.62,.38),point(end,dir*1.62,.57),.025,.03,C.deep);
      }
    }
    for(const t of [.18,.80])p.beam(point(t,dir*1.22,-3.1),point(t,dir*1.22,-.13),.44,.32,C.basalt,8);
  }
}
export function offshore(p:Clay){
  const rd=rng(355);
  for(let j=0;j<65;j++){
    const a=rd()*TAU,r=40+rd()*34,x=Math.cos(a)*r,z=-7+Math.sin(a)*r,h=2.3+rd()*9.7;
    rock(p,x,-3.1,z,1.5+rd()*2.9,h,rd);
    if(j%8===0)arch(p,x,-1.3,z,.9+rd(),3+rd()*3,rd()*2,2);
  }
  // An abandoned ocean-scale sextant anchors the view from the quay.
  const x=6,z=-44;
  for(const side of [-1,1]){
    rock(p,x+side*5.7,-3.0,z,2.75,5.1,rd);column(p,x+side*5.7,1.30,z,7.0);
    p.beam([x+side*5.7,6.65,z],[x+side*4.68,9.3,z],.40,.27,C.copper);
  }
  p.hoop(x,9.22,z,5.0,.22,C.brass,[1.43,.2,0],78);
  p.hoop(x,9.22,z,4.48,.13,C.copper,[.7,.1,.75],70);
  p.hoop(x,9.22,z,4.04,.10,C.brass,[1.35,.96,.20],70);
  p.beam([x-3.2,5.9,z],[x+3.4,12.6,z],.13,.09,C.brass);
}
