import { Clay, palette as C, type P } from './mesh';
import { TAU, rng } from './world';

function string(p:Clay,a:P,b:P,sag:number,tone:string,width=.025){
  let last=a;
  for(let i=1;i<=8;i++){const t=i/8,next:P=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t];p.beam(last,next,width,width,tone,5);last=next;}
}
function roof(p:Clay,y:number,r:number,h:number){
  const n=20,tones=['#397f79','#438d81','#528e7e','#367871','#5e9783'];
  const levels=[[0,1.10],[.07,1.15],[.14,1.12],[.31,.86],[.53,.66],[.73,.46],[.87,.28],[1,.105]];
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n;
    for(let j=1;j<levels.length;j++){
      const lo=levels[j-1],hi=levels[j],pt=(t:number,s:number,v:number):P=>[Math.cos(t)*r*s,y+h*v,Math.sin(t)*r*s];
      p.quad(pt(a,lo[1],lo[0]),pt(b,lo[1],lo[0]),pt(b,hi[1],hi[0]),pt(a,hi[1],hi[0]),j===1?C.bronze:j===2?C.edge:tones[(i*3+j)%5]);
      if(i%2===0)p.beam(pt(a,lo[1]+.006,lo[0]),pt(a,hi[1]+.006,hi[0]),.027,.023,C.brass,5);
    }
  }
  p.beam([0,y+h,0],[0,y+h+.76,0],.085,.024,C.brass);
  p.hoop(0,y+h+.47,0,.24,.029,C.edge,[1.52,0,0],20);
  p.beam([-.34,y+h+.47,0],[.44,y+h+.47,0],.035,.015,C.brass,5);
}
export function chartHouse(p:Clay,x:number,y:number,z:number,scale:number,rot:number){
  p.at([x,y,z],[0,rot,0],[scale,scale,scale],()=>{
    p.profile(0,-3.3,0,[[0,2.4,2.25],[1.27,2.52,2.3],[2.52,1.9,1.83],[2.85,2.18,2.03],[3.17,2.21,2.07],[3.32,2.15,2.02]],10,[C.basalt,C.slate,C.grout,C.deep,C.brass,C.pale]);
    p.profile(0,0,0,[[0,1.74,1.6],[.26,1.84,1.69],[.45,1.58,1.48],[2.09,1.46,1.36],[2.23,1.66,1.53],[2.40,1.61,1.5]],10,[C.grout,C.pale,'#b3a286',C.brass,C.grout],.14);
    for(let i=0;i<10;i++){
      const a=i*TAU/10+.14;
      p.at([Math.cos(a)*1.46,.01,Math.sin(a)*1.36],[0,-a+Math.PI*.5,0],[1,1,1],()=>{
        p.box(0,.52,.025,.66,1.35,.13,C.darkstone);p.box(0,.66,.097,.48,1.13,.052,C.deep);
        p.box(0,1.67,.11,.44,.12,.064,C.brass);p.box(0,.69,.129,.036,1.01,.04,C.brass);
        for(let j=0;j<3;j++)p.box(0,.78+j*.26,.13,.43,.027,.035,C.brass);
        p.box(0,.54,.11,.72,.10,.26,C.pale);
      });
    }
    for(let i=0;i<10;i++){
      const a=i*TAU/10;const xx=Math.cos(a)*1.39,zz=Math.sin(a)*1.31;
      p.beam([xx,2.31,zz],[xx,3.98,zz],.103,.084,C.bronze,7);
      p.beam([xx,2.46,zz],[xx,3.82,zz],.122,.107,C.pale,7);
    }
    p.profile(0,2.33,0,[[0,.44,.44],[.28,.51,.51],[.48,.21,.21]],8,[C.deep,C.brass]); 
    p.hoop(0,3.18,0,.65,.065,C.edge,[1.57,.35,0],36);
    p.hoop(0,3.18,0,.55,.033,C.copper,[.35,0,.66],32);
    p.profile(0,3.05,0,[[-.39,.025,.025],[0,.27,.25],[.16,.27,.25],[.50,.02,.02]],8,[C.brass,'#fedb8b',C.pale]);
    roof(p,3.94,1.79,1.58);
  });
}
export function boat(p:Clay,x:number,y:number,z:number,rot:number,size:number){
  const hull='#814e37',plank='#b78351';
  p.at([x,y,z],[.025,rot,.055],[size,size,size],()=>{
    const n=10;
    const point=(i:number,side:number,l:number):P=>{const t=i/n,w=Math.pow(Math.max(.004,Math.sin(t*Math.PI)),.69);return [side*w*(.29+l*.51),-.35+l*.57+.45*Math.pow(Math.abs(2*t-1),2.6),-2.45+t*4.9];};
    for(let i=0;i<n;i++)for(const d of [-1,1]){
      for(let k=0;k<4;k++)p.quad(point(i,d,k/4),point(i+1,d,k/4),point(i+1,d,(k+1)/4),point(i,d,(k+1)/4),k===3?C.copper:k%2===0?hull:plank);
      p.beam(point(i,d,1),point(i+1,d,1),.065,.065,C.brass,6);
      if(d===1)p.quad(point(i,-1,.50),point(i+1,-1,.50),point(i+1,1,.50),point(i,1,.50),hull);
    }
    for(let i=2;i<n;i+=2){const a=point(i,-1,.85),b=point(i,1,.85);p.box(0,a[1],a[2],b[0]-a[0],.10,.28,plank);}
    p.beam([0,-.04,-.35],[.07,3.70,-.35],.075,.035,C.bronze);
    p.beam([-.93,3.12,-.29],[1.29,3.43,-.40],.048,.04,plank);
    for(let j=0;j<9;j++){
      const t=j/9,u=(j+1)/9,point=(q:number,v:number):P=>[-.91+2.17*q+v*.28,3.1+.31*q-v*(1.76+.15*Math.sin(q*3.1)),-.34+Math.sin(v*Math.PI)*.52+q*.17];
      for(let k=0;k<4;k++)p.quad(point(t,k/4),point(u,k/4),point(u,(k+1)/4),point(t,(k+1)/4),j%4===0?'#ab5c47':'#d7c6a2');
    }
    string(p,[.06,3.50,-.35],[0,.44,2.31],.13,C.bronze);
    string(p,[.06,3.50,-.35],[0,.41,-2.36],.12,C.bronze);
  });
}
export function quayTools(p:Clay,x:number,y:number,z:number,angle:number){
  p.at([x,y,z],[0,angle,0],[1,1,1],()=>{
    for(let i=0;i<10;i++)p.box(-1.88+i*.415,0,0,.40,.16,2.15,i%3===0?'#9b7955':'#927254',0,.025);
    for(const a of [-1.76,1.76])for(const b of [-.9,.9]){
      p.beam([a,-2.9,b],[a,.64,b],.16,.12,C.bronze);
      for(let k=0;k<3;k++)p.hoop(a,.19+k*.07,b,.13,.025,C.pale,[0,0,0],12);
    }
    for(const [a,b] of [[-.85,.31],[-1.28,-.04]]){
      p.profile(a,.16,b,[[0,.25,.25],[.12,.28,.28],[.48,.29,.29],[.64,.25,.25]],12,[C.bronze,'#a97b4e',C.bronze]);
      for(const h of [.19,.61])p.hoop(a,h,b,.266,.027,C.deep,[0,0,0],12);
    }
    for(let i=0;i<5;i++)p.hoop(.7,.19+i*.034,.14,.27,.038,C.pale,[0,0,.019*i],22);
    string(p,[.72,.35,.12],[1.76,.49,.9],.25,C.pale,.035);
  });
}
export function shoreFlowers(p:Clay,x:number,y:number,z:number,s:number,seed:number){
  const rd=rng(seed);
  for(let i=0;i<9;i++){
    const a=rd()*TAU,d=rd()*.46*s,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d,h=(.29+rd()*.52)*s;
    p.beam([xx,y,zz],[xx+.12*s,y+h,zz+.05*s],.020*s,.012*s,'#547c68',4);
    for(let k=0;k<4;k++){
      const r=(.044+.045*(1-k/4))*s;
      p.profile(xx+.12*s,y+h+k*.065*s,zz+.05*s,[[0,r*.5,r*.5],[r*.75,r,r],[r*1.50,r*.3,r*.3]],5,k%2?'#e1ba7e':'#c88172');
    }
  }
}

export function archiveWall(p:Clay,x:number,y:number,z:number,angle:number){
  p.at([x,y,z],[0,angle,0],[1,1,1],()=>{
    for(let i=0;i<5;i++){
      const a=i*.83-1.66,h=2.16-Math.abs(i-2)*.22;
      p.box(a,-.08,0,.81,.19,.89,C.darkstone);p.box(a,.10,0,.69,h,.54,i%2?C.stone:C.pale);
      p.box(a,h+.10,0,.78,.13,.69,C.brass);p.box(a,.48,.276,.48,h-.57,.032,C.deep);
      // A set of tide tables with engraved graduations and brass binding pins.
      for(let j=0;j<7;j++){
        const w=.08+.27*(.50+.50*Math.sin(i*.72+j*.8));p.box(a-.18+w/2,.61+j*.135,.302,w,.023,.023,j%3?C.teal:C.edge);
      }
      for(const s of [-1,1])p.box(a+s*.26,.48,.313,.045,.095,.037,C.brass);
    }
    p.beam([-1.85,.30,.34],[1.85,.30,.34],.048,.048,C.bronze);
  });
}
export function glassBower(p:Clay,x:number,y:number,z:number,rot:number){
  p.at([x,y,z],[0,rot,0],[1,1,1],()=>{
    for(const dir of [-1,1]){
      p.profile(dir*1.72,0,0,[[0,.44,.42],[.12,.47,.46],[.25,.34,.31],[.59,.23,.23]],8,[C.grout,C.pale,C.copper]);
      p.beam([dir*1.72,.5,0],[dir*1.68,2.77,0],.08,.054,C.brass);
      p.beam([dir*1.69,2.13,0],[dir*.93,2.86,0],.055,.046,C.bronze);
    }
    p.beam([-1.88,2.79,0],[1.88,2.79,0],.075,.074,C.brass);string(p,[-1.71,2.72,.06],[1.71,2.72,.06],.24,C.deep);
    for(let i=0;i<7;i++){
      const a=-1.38+i*.46,l=.29+.42*(.5+.5*Math.sin(i*1.77)),h=2.55-l;
      p.beam([a,2.67,.04],[a,h,.04],.018,.017,C.bronze);
      p.profile(a,h-.46,.04,[[0,.03,.03],[.16,.13,.13],[.28,.14,.14],[.41,.065,.065],[.47,.038,.038]],7,[C.mint,i%2?'#7dbfb2':'#82aaa9','#a8d7c1',C.brass]);
      p.hoop(a,h-.24,.04,.14,.021,C.edge,[0,0,.12],14);
    }
  });
}
export function tideOrgan(p:Clay,x:number,y:number,z:number,rot:number){
  p.at([x,y,z],[0,rot,0],[1,1,1],()=>{
    for(let i=0;i<11;i++){
      const xx=(i-5)*.49,h=2.5+2.32*(.5+.5*Math.cos((i-5)*.48))+(i%2)*.50;
      p.profile(xx,0,0,[[0,.27,.25],[.18,.27,.25],[.26,.19,.20],[h-.5,.19,.20],[h-.4,.23,.24],[h-.31,.20,.21],[h,.20,.21]],12,[C.grout,C.brass,'#4e8e87',C.bronze,C.brass,C.copper,C.ink]);
      p.box(xx,.55,.192,.15,.46,.035,C.ink);p.box(xx,.97,.20,.21,.048,.045,C.edge);
    }
    for(const h of [.31,1.43])p.beam([-2.65,h,.10],[2.65,h,.10],.086,.087,C.bronze,8);
  });
}

export function courtMosaic(p:Clay,id:number,x:number,y:number,z:number){
  p.at([x,y,z],[0,id===1?.26:0,0],[1,1,1],()=>{
    if(id===1){
      for(const side of [-1,1]){
        p.box(0,0,side*2.85,7.8,.017,.07,C.bronze);p.box(side*3.86,0,0,.08,.017,5.75,C.bronze);
      }
      for(let i=0;i<28;i++){
        const a=-3.63+i*.26,b=a+.26;p.box(a,.003,2.64,.035,.012,i%4===0?.34:.14,C.brass);
        for(let j=0;j<2;j++){const h=(q:number)=>Math.sin(q*1.14+j*.76)*(.55+.35*Math.cos(q*.53))+(j-.5)*1.85;
          p.beam([a,.015,h(a)],[b,.015,h(b)],.032,.032,j===0?C.bronze:C.copper,5);}
      }
    }else if(id===2){
      for(let i=0;i<7;i++){
        const a=i*TAU/7;
        p.at([0,0,0],[0,a,0],[1,1,1],()=>{
          for(let j=0;j<9;j++){const t=j/9,u=(j+1)/9,leaf=(v:number)=>Math.sin(v*Math.PI)*.44;
            for(const s of [-1,1])p.beam([s*leaf(t),.012,.81+t*2.65],[s*leaf(u),.012,.81+u*2.65],.033,.033,C.copper,5);}
        });
      }
    }else if(id===3){
      for(let j=0;j<3;j++)for(let i=0;i<24;i++){
        if((i+j)%3===0)continue;const a=i*TAU/24+.11*j;
        p.arc(0,.005*j,0,2.25+j*1.12,2.25+j*1.12,j===1?.24:.13,a+.019,a+TAU/24-.019,j%2?C.deep:C.bronze,4);
      }
      for(let i=0;i<12;i++){
        const a=i*TAU/12;p.at([0,0,0],[0,a,0],[1,1,1],()=>p.tri([0,.021,1.03],[-.16,.021,2.14],[.16,.021,2.14],i%2?C.brass:C.copper));
      }
    }
  });
}

export function crownSpillway(p:Clay,x:number,y:number,z:number){
  p.at([x,y,z],[0,0,0],[1,1,1],()=>{
    for(const bay of [-1,0,1]){
      const zz=bay*1.70,head=.72-Math.abs(bay)*.24;
      p.box(.58,-.40,zz,1.54,.55,1.67,C.darkstone);
      p.box(.23,.15,zz,.42,head+.32,1.49,C.deep);
      for(let i=0;i<6;i++)p.box(.47,.16,zz-.59+i*.235,.07,head,.052,C.bronze);
      p.box(.57,head+.27,zz,.42,.13,1.59,C.brass);
      const lip=1.30;
      // Glazed nacre streams bend over the lip and separate above the surf.
      for(let k=0;k<8;k++){
        const a=zz-.67+k*.17,w=.16;
        const point=(t:number,d:number):P=>{const q=spillwayFlow(y,(bay+1)*8+k,t);q[2]+=d;return q;};
        const tint=['#5b9294','#88b8ab','#c2d4c2','#75aaa4'][k%4];
        for(let j=0;j<6;j++)p.quad(point(j/6,0),point((j+1)/6,0),point((j+1)/6,w),point(j/6,w),tint);
        p.quad([.44,.19,a],[lip,.19,a],[lip,.19,a+w],[.44,.19,a+w],tint);
      }
    }
    for(const zz of [-2.57,-.85,.85,2.57]){
      p.box(.55,-y-2.0,zz,1.91,y+2.42,.29,C.grout);
      p.box(.49,.39,zz,1.85,.22,.38,C.pale);
      p.box(.11,.61,zz,.60,.82,.38,C.bronze);
      p.box(.11,1.41,zz,.68,.17,.48,C.brass);
    }
    p.beam([.10,1.24,-3.04],[.10,1.24,2.93],.095,.095,C.deep);
    for(const zz of [-2.92,2.92]){
      p.hoop(.10,1.24,zz,.86,.09,C.copper,[Math.PI/2,0,0],34);
      for(let i=0;i<8;i++){const a=i*TAU/8;p.beam([.10,1.24,zz],[.10+Math.cos(a)*.86,1.24+Math.sin(a)*.86,zz],.045,.04,C.brass);}
    }
  });
}

export function spillwayFlow(height:number,lane:number,t:number):P{
  const bay=Math.floor(lane/8)-1,index=lane%8;
  const bend=.18+.06*Math.sin(index*1.7+bay);
  return [1.30+.68*t+bend*Math.sin(t*Math.PI),.18+(-height-2.06)*t*t,bay*1.7-.67+index*.17+.036*Math.sin(t*7+index)];
}
