import * as T from 'three';
import { TAU, rng } from './world';

export type P = [number,number,number];
export type Row = [number,number,number,number?,number?];
const colorCache = new Map<string,T.Color>();
const vector = new T.Vector3(), a3 = new T.Vector3(), b3 = new T.Vector3(), axis = new T.Vector3(0,1,0);
const euler = new T.Euler(), quat = new T.Quaternion(), matrix = new T.Matrix4(), scale3 = new T.Vector3();
export const palette = {
  stone:'#bbaf94', pale:'#ded0a9', darkstone:'#686f68', grout:'#7b7f70', basalt:'#344751', slate:'#4c6469', lamp:'#ffcf73', sun:'#f2ca75',
  brass:'#ba9655', edge:'#e1bc71', bronze:'#876441', copper:'#337d79', teal:'#428f87', deep:'#234b53',
  navy:'#1d3644', ink:'#172e37', wine:'#873e39', red:'#d75f43', orange:'#f18149', cream:'#f1e4be', mint:'#9be7cf', danger:'#f17355'
};
const metals=new Set<string>([palette.brass,palette.bronze,palette.edge,palette.copper,palette.teal]);
const shells=new Set<string>([palette.cream,palette.mint,palette.lamp,'#e6d9bb','#99bdb1','#c4b5c5']);
function color(s:string) { let c=colorCache.get(s);if(!c){c=new T.Color(s);colorCache.set(s,c);}return c; }
export class Clay {
  private positions:number[]=[];
  private colors:number[]=[];
  private uvs:number[]=[];
  private finish:number[]=[];
  private transform=new T.Matrix4();
  private random:()=>number;
  constructor(seed=123){this.random=rng(seed);}
  at(p:P,angle:P,size:P,draw:()=>void){
    const old=this.transform;
    quat.setFromEuler(euler.set(angle[0],angle[1],angle[2],'YXZ'));
    const local=matrix.compose(vector.set(...p),quat,scale3.set(...size));
    this.transform=new T.Matrix4().multiplyMatrices(old,local);
    draw();this.transform=old;
  }
  tri(a:P,b:P,c:P,tint:string,variation=.06){
    const tone=color(tint), k=1+(this.random()-.5)*variation;
    for(const p of [a,b,c]){
      vector.set(...p).applyMatrix4(this.transform);
      this.positions.push(vector.x,vector.y,vector.z);
      this.colors.push(tone.r*k,tone.g*k,tone.b*k);
      this.finish.push(metals.has(tint)?.85:shells.has(tint)?.40:.06);
      this.uvs.push((vector.x+.37*vector.y)*.41,(vector.z+.73*vector.y)*.41);
    }
  }
  quad(a:P,b:P,c:P,d:P,tint:string){this.tri(a,b,d,tint,.025);this.tri(b,c,d,tint,.025);}
  profile(x:number,y:number,z:number,rows:Row[],sides:number,tint:string|string[],rot=0){
    const rings=rows.map(([h,rx,rz,dx=0,dz=0])=>Array.from({length:sides},(_,i):P=>[x+dx+Math.cos(i*TAU/sides+rot)*rx,y+h,z+dz+Math.sin(i*TAU/sides+rot)*rz]));
    const tone=(j:number)=>typeof tint==='string'?tint:tint[Math.min(j,tint.length-1)];
    for(let j=1;j<rings.length;j++){
      for(let i=0;i<sides;i++){const k=(i+1)%sides;this.quad(rings[j-1][i],rings[j][i],rings[j][k],rings[j-1][k],tone(j-1));}
    }
    const last=rings.length-1;
    for(let i=1;i<sides-1;i++){this.tri(rings[last][0],rings[last][i+1],rings[last][i],tone(last));this.tri(rings[0][0],rings[0][i],rings[0][i+1],tone(0));}
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,tint:string,rot=0,bevel=.08){
    this.at([x,y,z],[0,rot,0],[1,1,1],()=>{
      const a=w/2,b=d/2,f=Math.min(bevel,a*.35,b*.35,h*.32), corners=[[-a+f,-b],[a-f,-b],[a,-b+f],[a,b-f],[a-f,b],[-a+f,b],[-a,b-f],[-a,-b+f]];
      const ring=(yy:number,k:number)=>corners.map(([x,z]):P=>[x*k,yy,z*k]);
      const low=ring(0,.98),mid=ring(h-f,1),top=ring(h,1-f/Math.max(.1,Math.min(w,d)));
      for(let i=0;i<8;i++){const n=(i+1)%8;this.quad(low[i],mid[i],mid[n],low[n],tint);this.quad(mid[i],top[i],top[n],mid[n],tint);}
      for(let i=1;i<7;i++)this.tri(top[0],top[i+1],top[i],tint);
    });
  }
  beam(a:P,b:P,r:number,tip:number,tint:string,sides=7) {
    a3.set(...a);b3.set(...b).sub(a3);const len=b3.length();if(len<.0001)return;
    const old=this.transform;
    this.transform=new T.Matrix4().multiplyMatrices(old,matrix.compose(a3,quat.setFromUnitVectors(axis,b3.normalize()),scale3.set(1,1,1)));
    this.profile(0,0,0,[[0,r,r],[len,tip,tip]],sides,tint);this.transform=old;
  }
  arc(x:number,y:number,z:number,rx:number,rz:number,width:number,from:number,to:number,tint:string,n=48){
    const at=(a:number,s:number):P=>[x+Math.cos(a)*(rx+s),y,z+Math.sin(a)*(rz+s)];
    for(let i=0;i<n;i++){const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n;this.quad(at(a,0),at(b,0),at(b,width),at(a,width),tint);}
  }
  hoop(x:number,y:number,z:number,r:number,tube:number,tint:string,tilt:P=[0,0,0],n=48){
    this.at([x,y,z],tilt,[1,1,1],()=>{
      const pt=(i:number,j:number):P=>{const a=TAU*i/n,b=TAU*j/6;return [Math.cos(a)*(r+tube*Math.cos(b)),tube*Math.sin(b),Math.sin(a)*(r+tube*Math.cos(b))];};
      for(let i=0;i<n;i++)for(let j=0;j<6;j++)this.quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),tint);
    });
  }
  mesh(material:T.Material) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    g.setAttribute('finish',new T.Float32BufferAttribute(this.finish,1));g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2));g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;return m;
  }
}
export function sculpt(mat:T.Material,draw:(p:Clay)=>void,seed=12){const c=new Clay(seed);draw(c);return c.mesh(mat);}
