export type Vec = { x: number; z: number };
export type Court = Vec & { id: number; rx: number; rz: number; h: number; key: string };
export const courts: Court[] = [
  { id: 0, key: 'quay', x: 0, z: 10, rx: 10.4, rz: 8.5, h: 0 },
  { id: 1, key: 'archive', x: -18.5, z: -4.1, rx: 8.8, rz: 8.4, h: 1.1 },
  { id: 2, key: 'orchard', x: 18.3, z: -5.8, rx: 9.5, rz: 8.0, h: 0.65 },
  { id: 3, key: 'crown', x: -0.5, z: -24.2, rx: 10.1, rz: 9.0, h: 2.0 }
];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z);
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let n = Math.imul(a ^ a >>> 15, 1 | a);
    n = (n + Math.imul(n ^ n >>> 7, 61 | n)) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}
export function linePoint(p: Vec, a: Vec, b: Vec) {
  const x = b.x - a.x, z = b.z - a.z;
  const t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x*x + z*z || 1), 0, 1);
  return { x: a.x + t*x, z: a.z + t*z, t };
}
// The Crown's eastern spillway sits on a broader, square-shouldered masonry caisson.
function rimDistance(c:Court,dx:number,dz:number,pad=0){
  const u=dx/((c.id===3&&dx>0?1.13:1)*c.rx-pad),v=dz/(c.rz-pad);
  return c.id===3?Math.sqrt(Math.sqrt(u*u*u*u+v*v*v*v)):Math.hypot(u,v);
}
export function courtRim(c:Court,angle:number,scale=1):Vec{
  const dx=Math.cos(angle)*c.rx,dz=Math.sin(angle)*c.rz,k=scale/rimDistance(c,dx,dz);
  return {x:c.x+dx*k,z:c.z+dz*k};
}
function lip(a:Court,b:Court){
  const dx=b.x-a.x,dz=b.z-a.z,k=.90/rimDistance(a,dx,dz);
  return {x:a.x+dx*k,z:a.z+dz*k};
}
export const bridges = [[0,1],[0,2],[1,3],[2,3]].map(([from,to]) => ({
  from, to, start:lip(courts[from],courts[to]), end:lip(courts[to],courts[from]), width:3.25
}));
export const blocks: (Vec & { r:number; court:number; kind:'column'|'tree'|'instrument' })[] = [];
for(const c of courts){
  const kinds = c.id===2 ? ['tree','tree','column'] as const : ['column','column','column'] as const;
  const positions = c.id===0 ? [[-.64,.14],[.52,.46],[.02,-.70]] : c.id===1 ? [[-.60,-.33],[-.48,.46],[.48,-.17]] : c.id===2 ? [[-.22,-.62],[.64,.15],[.1,.64]] : [[-.64,.06],[.63,.18],[-.02,-.71]];
  positions.forEach(([x,z],i)=>blocks.push({x:c.x+x*c.rx,z:c.z+z*c.rz,r:kinds[i]==='tree'?.72:.69,court:c.id,kind:kinds[i]}));
}
export const stations = courts.map(c=>({x:c.x+(c.id===0?-1.4:c.id===3?0:.8), z:c.z+(c.id===0?-1.9:c.id===3?-4.1:-1.6)}));
export const wells = courts.slice(1,3).map(c=>({x:c.x+(c.id===1?-4.1:4.7),z:c.z+2.55}));
// x, z, half-span, facing, capital height and missing crown stones.
export const courtArches=[
  [[-6.72,-5.08,1.92,.92,3.8,0],[-3.02,-7.35,1.28,.27,2.62,3]],
  [[-4.9,-5.4,1.7,-.65,4.35,0],[-7.62,-.95,1.45,1.1,3.1,2]],
  [[4.6,-5.45,1.75,-.62,2.4,2]],
  [[-3.7,-6.55,1.86,.16,3.8,0],[.55,-7.10,1.85,.02,4.55,0],[4.75,-6.20,1.60,-.42,3.42,2]]
];
export const cover:(Vec & {r:number})[]=[...blocks,...stations.map(v=>({...v,r:.71})),...wells.map(v=>({...v,r:.47}))];
for(const c of courts)for(const [x,z,r,angle] of courtArches[c.id])for(const side of [-1,1]){
  cover.push({x:c.x+x+side*r*Math.cos(angle),z:c.z+z-side*r*Math.sin(angle),r:.65});
}
for(const [id,x,z,r] of [[0,7.82,.54,.35],[0,2.15,-9.6,2.32],[1,-8.95,-2.4,2],[2,1.7,-6.24,.45],[2,7.52,-1.92,.34],[3,2.85,-9.32,2.48]]){
  cover.push({x:courts[id].x+x,z:courts[id].z+z,r});
}
for(const [id,x,z,angle,n,step,r] of [[1,-.7,-7.66,.08,5,.83,.43],[1,-8,2.60,.98,5,.83,.43],[3,-4.45,-7.94,.34,9,.55,.36],[3,6.46,-5.62,-.80,9,.55,.36],[2,5.73,-4.58,-.52,2,3.44,.36],[2,7.61,2.72,1.18,2,3.44,.36]]){
  for(let i=0;i<n;i++){const dx=(i-(n-1)/2)*step;cover.push({x:courts[id].x+x+Math.cos(angle)*dx,z:courts[id].z+z-Math.sin(angle)*dx,r});}
}
export function inside(c:Court,p:Vec,pad=0){return rimDistance(c,p.x-c.x,p.z-c.z,pad)<=.989;}
export function courtAt(p:Vec){return courts.find(c=>inside(c,p));}
export function deckHeight(p:Vec){
  const court=courtAt(p);
  if(court)return court.h;
  let best=Infinity, height=0;
  for(const b of bridges){
    const q=linePoint(p,b.start,b.end),d=dist(q,p);
    if(d<best){best=d;height=courts[b.from].h+(courts[b.to].h-courts[b.from].h)*q.t;}
  }
  return height;
}
export function bridgeOpen(b:typeof bridges[number], tuned:readonly number[]){
  return b.from===0 ? tuned.includes(0) : tuned.includes(1)&&tuned.includes(2);
}
export function walkable(p:Vec,tuned:readonly number[],radius=.31) {
  const c=courts.find(c=>inside(c,p,radius));
  if(!c && !bridges.some(b=>bridgeOpen(b,tuned)&&dist(p,linePoint(p,b.start,b.end))<=b.width/2-radius))return false;
  return !cover.some(b=>Math.hypot(b.x-p.x,b.z-p.z)<b.r+radius);
}
export function moveOnDeck(p:Vec, dx:number,dz:number,tuned:readonly number[],radius=.31) {
  const next={x:p.x+dx,z:p.z+dz};
  if(walkable(next,tuned,radius)){p.x=next.x;p.z=next.z;return;}
  if(walkable({x:next.x,z:p.z},tuned,radius))p.x=next.x;
  if(walkable({x:p.x,z:next.z},tuned,radius))p.z=next.z;
}
