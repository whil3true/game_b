import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, tick, still, choose, etchings, enter, promptAt, frame, stepTime } from '../src/simulation';
import { walkable, courts, bridges, stations, wells, dist, rng, deckHeight, cover } from '../src/world';
import { decodeRun, defaults, Ledger } from '../src/storage';
import { words } from '../src/locale';
import { voyage,route } from './voyage';
function advance(r:ReturnType<typeof createRun>,n:number){for(let i=0;i<n;i++)tick(r,still);}
test('seeded patrols are reproducible, physically valid and vary across charts',()=>{
 const placements=new Set<string>();
 for(let seed=0;seed<256;seed++){
  const r=createRun(seed);assert.deepEqual(r,createRun(seed));for(const c of courts.slice(1))enter(r,c.id);
  for(const e of r.enemies)assert.ok(walkable(e,[0,1,2],.30),'seed '+seed+' '+e.kind);
  placements.add(JSON.stringify(r.enemies.slice(0,2).map(e=>[e.x,e.z])));
 }
 assert.equal(placements.size,256);
});
test('bridges unlock in order, slide at a column and vary in world elevation',()=>{
 for(const b of bridges){
  const q={x:(b.start.x+b.end.x)/2,z:(b.start.z+b.end.z)/2};
  assert.equal(walkable(q,[]),false);assert.equal(walkable(q,[0]),b.from===0);assert.ok(walkable(q,[0,1,2]));
  assert.ok(deckHeight(q)>courts[b.from].h&&deckHeight(q)<courts[b.to].h);
 }
 for(const v of cover)assert.equal(walkable(v,[0,1,2]),false);
 const r=createRun(4),p=r.player;const initial={...p};tick(r,{x:1,z:0,dash:true});
 assert.ok(dist(p,initial)>.2);assert.ok(p.dashCd>1);advance(r,16);assert.equal(p.dashLeft,0);assert.ok(p.dashCd>0);
});
test('outgoing mark and changed return segment each apply once and award resonance',()=>{
 const r=createRun(8);const p=r.player,e=r.enemies[0];r.enemies=[e];Object.assign(p,{x:0,z:13});Object.assign(e,{x:2,z:13,hp:80,max:80,stun:20});
 tick(r,{...still,cast:true,aim:{x:4,z:13}});advance(r,18);assert.equal(e.hp,68);assert.ok(e.mark>0);
 tick(r,{...still,recall:true});advance(r,18);assert.equal(e.hp,42);assert.equal(p.charge,1);assert.equal(r.spindle,null);
});
test('ground chime needs three charges, clears darts and can refresh dodge',()=>{
 const r=createRun(3),p=r.player,e=r.enemies[0];Object.assign(e,{x:p.x+1,z:p.z,hp:75,max:75,stun:16});
 r.perks=['echo'];p.charge=2;tick(r,{...still,pulse:true});assert.equal(e.hp,75);
 p.charge=3;p.dashCd=1;r.shots.push({x:p.x+.3,z:p.z,vx:0,vz:0,damage:10,life:2});tick(r,{...still,pulse:true});
 assert.equal(e.hp,43);assert.equal(p.charge,0);assert.equal(p.dashCd,0);assert.equal(r.shots.length,0);assert.ok(e.mark>0);
});
test('a tuned station offers distinct legal choices; a cistern only works once',()=>{
 const r=createRun(22);r.enemies=[];Object.assign(r.player,{x:stations[0].x+1.15,z:stations[0].z});tick(r,{...still,use:true});
 assert.equal(r.phase,'reward');assert.equal(new Set(r.choices).size,3);
 assert.equal(choose(r,etchings.find(p=>!r.choices.includes(p))!),false);const pick=r.choices[0];assert.ok(choose(r,pick));assert.equal(choose(r,pick),false);
 enter(r,1);Object.assign(r.player,{x:wells[0].x+1.1,z:wells[0].z,hp:43});assert.equal(promptAt(r),'well');tick(r,{...still,use:true});assert.equal(r.player.hp,69);assert.equal(promptAt(r),null);
});
test('mid-flight and reward saves resume exactly; corrupt or obsolete data recovers',()=>{
 const r=createRun(3);tick(r,{...still,cast:true});advance(r,3);const back=decodeRun(JSON.stringify(r));assert.deepEqual(back,r);
 advance(r,12);advance(back!,12);assert.deepEqual(r,back);
 const sample=voyage(1729,'chime',false,true).samples.reward;assert.ok(sample);assert.deepEqual(decodeRun(JSON.stringify(sample)),sample);
 for(const bad of ['{','null','{}',JSON.stringify({...r,version:9}),JSON.stringify({...r,player:{hp:-1}}),JSON.stringify({...r,enemies:[null]})])assert.equal(decodeRun(bad),null);
 assert.equal(defaults('ru-RU').lang,'ru');assert.deepEqual(Object.keys(words('en')).sort(),Object.keys(words('ru')).sort());const l=new Ledger(null);l.save(r);assert.equal(l.unavailable,true);
});
test('a passive keeper can lose; defeat freezes actions and has a named source',()=>{
 const r=createRun(9);advance(r,1500);assert.equal(r.player.hp,90);tick(r,{x:1,z:0});advance(r,6000);assert.equal(r.phase,'lost');assert.equal(r.player.hp,0);assert.ok(r.harmFrom);const before=r.time;tick(r,{...still,cast:true});assert.equal(r.time,before);
});
test('both outer routes reach the Regent and support different etching priorities',()=>{
 for(const [seed,style,east] of [[1729,'chime',false],[912,'weave',true],[91,'chime',true]] as const){
  const {r}=voyage(seed,style,east);assert.equal(r.phase,'won',JSON.stringify([seed,r.phase,r.area,r.tuned,r.player.hp,r.time]));assert.equal(r.tuned.length,4);assert.equal(new Set(r.tuned).size,4);assert.equal(r.kills,13);assert.equal(r.perks.length,3);assert.ok(r.player.returns>0);assert.ok(r.time>12);
 }
});
test('fixed steps and chart graph are deterministic and the wave keeps its planar footprint',()=>{
 const a=rng(5),b=rng(5);assert.equal(a(),b());assert.equal(a(),b());
 assert.ok(route(courts[0],stations[2],[0]).length>10);const r=createRun(2);
 r.waves.push({x:r.player.x,z:r.player.z+2,r:.9,max:4,hit:false,speed:5,damage:12});tick(r,still,stepTime);assert.equal(frame(r).warnings[0].kind,'ring');
});
test('a change of bearing breaks brass armour and yields a two-note return',()=>{
 const r=createRun(14),p=r.player,e=r.enemies[0];r.enemies=[e];
 Object.assign(p,{x:0,z:13});Object.assign(e,{kind:'bell',x:3.1,z:13,hp:100,max:100,stun:20});
 tick(r,{...still,cast:true,aim:{x:4,z:13}});advance(r,16);assert.equal(e.hp,97);
 for(let i=0;i<17;i++)tick(r,{x:0,z:1});
 tick(r,{...still,recall:true});advance(r,19);assert.equal(e.hp,58);assert.equal(p.charge,2);assert.equal(r.crossings,1);assert.ok(e.open!>0);
});
test('a taut line intercepts a sail ray bolt even when the keeper is off its course',()=>{
 const r=createRun(16);Object.assign(r.player,{x:0,z:13});r.enemies=[];
 tick(r,{...still,cast:true,aim:{x:4.7,z:13}});advance(r,20);assert.equal(r.spindle?.mode,'anchored');
 r.shots.push({x:2.7,z:12.81,vx:0,vz:3,life:1,damage:10});const events=tick(r,still);
 assert.equal(r.shots.length,0);assert.ok(events.some(e=>e.kind==='snare'));
});
test('original flight saves load without optional cross-bearing and armour fields',()=>{
 const r=createRun(43);tick(r,{...still,cast:true});delete r.openingAt;delete r.chorus;delete r.crossings;delete r.spindle!.ox;delete r.spindle!.oz;delete r.spindle!.crossed;
 for(const e of r.enemies)delete e.open;
 const restored=decodeRun(JSON.stringify(r));assert.ok(restored);advance(restored,120);assert.ok(Number.isFinite(restored.time));
});
test('a Crown sounding locks its point, preserves the wind-up on resume and emits two crests',()=>{
 const r=createRun(1729);enter(r,3);r.tuned=[0,1,2];r.visited=[0,1,2,3];r.chorus=true;
 const boss=r.enemies.find(e=>e.kind==='regent')!;r.enemies=[boss];
 Object.assign(boss,{hp:116,cycle:0,mode:'hunt',timer:0,x:0,z:-25});
 Object.assign(r.player,{x:2,z:-22});
 tick(r,still);assert.equal(boss.attack,'undertow');assert.deepEqual(boss.sounding,{x:2,z:-22});
 const copy=decodeRun(JSON.stringify(r));assert.deepEqual(copy,r);
 for(let i=0;i<64;i++){tick(r,{x:1,z:0});tick(copy!,{x:1,z:0});}
 assert.deepEqual(copy,r);const warning=frame(r).warnings.find(w=>w.kind==='disc')!;
 assert.equal(warning.x,2);assert.equal(warning.z,-22);
 advance(r,16);assert.equal(r.waves.length,2);assert.equal(frame(r).warnings.filter(w=>w.kind==='ring').length,1);
 assert.ok(r.waves.every(w=>w.x===2&&w.z===-22));assert.equal(r.player.hp,90);
});

test('a sealed bell answers a straight return with a delayed, avoidable bolt',()=>{
 const r=createRun(14),e=r.enemies[0];r.enemies=[e];Object.assign(r.player,{x:0,z:13});
 Object.assign(e,{kind:'bell',x:3,z:13,hp:100,max:100,stun:20});
 tick(r,{...still,cast:true,aim:{x:4,z:13}});advance(r,16);
 tick(r,{...still,recall:true});advance(r,18);
 assert.ok(r.shots.some(s=>s.source==='bell'&&s.delay!>0));assert.equal(r.player.hp,90);
 const dodged=decodeRun(JSON.stringify(r))!;
 advance(r,100);
 for(let i=0;i<80;i++)tick(dodged,{x:0,z:-1,dash:i===8});
 assert.equal(r.harmFrom,'bell');assert.equal(r.player.hp,79);assert.equal(dodged.player.hp,90);
});
