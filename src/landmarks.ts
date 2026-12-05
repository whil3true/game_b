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
