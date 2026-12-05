import { createRun, etchings, type Run } from './simulation';
import type { Lang } from './locale';
export const saveKey='tideglass.voyage.1',prefsKey='tideglass.options.1';
export type Options={lang:Lang;quality:'auto'|'high'|'medium'|'low';volume:number;muted:boolean;shake:boolean;best:number};
export function defaults(language:string):Options{return {lang:language.toLowerCase().startsWith('ru')?'ru':'en',quality:'auto',volume:.7,muted:false,shake:true,best:0};}
const num=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const ids=(x:unknown,max:number)=>Array.isArray(x)&&x.length<=max+1&&x.every(v=>Number.isInteger(v)&&v>=0&&v<=max)&&new Set(x).size===x.length;
const point=(p:{x:number;z:number})=>p&&num(p.x,-150,150)&&num(p.z,-150,150);
function numericShape(value:object,example:object){
  return Object.entries(example).every(([k,s])=>typeof s!=='number'||typeof Reflect.get(value,k)==='number'&&Number.isFinite(Reflect.get(value,k)));
}
export function decodeRun(raw:string|null):Run|null{
  if(!raw||raw.length>100000)return null;
  try{
    const r=JSON.parse(raw) as Run;
    if(!r||r.version!==1||!Number.isInteger(r.seed)||!num(r.seed,0,4294967295)||!num(r.time,0,2e7)||!['play','reward'].includes(r.phase))return null;
    const def=createRun(r.seed);
    if(!point(r.player)||!numericShape(r.player,def.player)||r.player.kind!=='keeper'||r.player.id!==0||r.player.max!==90||!num(r.player.hp,.001,90)||!num(r.player.charge,0,3))return null;
    if(!ids(r.tuned,3)||!ids(r.visited,3)||!ids(r.usedWells,2)||!r.visited.includes(r.area)||!r.visited.includes(0)||r.tuned.some(i=>!r.visited.includes(i)))return null;
    if(![r.perks,r.choices].every(a=>Array.isArray(a)&&a.length<=6&&new Set(a).size===a.length&&a.every(k=>etchings.includes(k))))return null;
    if(r.phase==='reward'&&(r.choices.length!==3||r.choices.some(p=>r.perks.includes(p))))return null;
    if(!num(r.kills,0,100)||!Array.isArray(r.enemies)||r.enemies.length>32||!Array.isArray(r.shots)||r.shots.length>80||!Array.isArray(r.waves)||r.waves.length>10)return null;
    if(!r.enemies.every(e=>point(e)&&numericShape(e,def.enemies[0])&&['skitter','ray','bell','regent'].includes(e.kind)&&r.visited.includes(e.home)&&['hunt','tell','strike','rest','down'].includes(e.mode)&&['lunge','bolt','slam','fan','undertow'].includes(e.attack)&&(e.attack!=='undertow'||point(e.sounding!))&&num(e.hp,0,e.max)&&e.max>0&&(e.open===undefined||num(e.open,0,10))))return null;
    if(r.spindle!==null){
      const s=r.spindle;if(!point(s)||!['out','anchored','back'].includes(s.mode)||![s.left,s.vx,s.vz,s.age,s.marks].every(Number.isFinite)||![s.hit,s.snared,s.returned].every(a=>ids(a,63)))return null;
    }
    if(r.crossings!==undefined&&!num(r.crossings,0,1e7)||r.chorus!==undefined&&typeof r.chorus!=='boolean')return null;
    if(r.spindle&&[r.spindle.ox,r.spindle.oz].some(v=>v!==undefined&&!num(v,-150,150)))return null;
    if(!r.shots.every(s=>point(s)&&[s.vx,s.vz,s.life,s.damage].every(Number.isFinite))||!r.waves.every(w=>point(w)&&[w.r,w.max,w.damage,w.speed].every(Number.isFinite)))return null;
    return r;
  }catch{return null;}
}
export class Ledger{
  unavailable=false;invalid=false;
  constructor(private store:Storage|null){}
  private read(k:string){try{return this.store?.getItem(k)??null;}catch{this.unavailable=true;return null;}}
  save(r:Run|null){try{if(!this.store)throw Error();if(!r||r.phase==='won'||r.phase==='lost')this.store.removeItem(saveKey);else this.store.setItem(saveKey,JSON.stringify(r));}catch{this.unavailable=true;}}
  restore(){const s=this.read(saveKey),r=decodeRun(s);this.invalid=!!s&&!r;return r;}
  options(lang:string):Options{
    const def=defaults(lang);try{const p=JSON.parse(this.read(prefsKey)||'{}');
      return {lang:p.lang==='en'||p.lang==='ru'?p.lang:def.lang,quality:['auto','low','medium','high'].includes(p.quality)?p.quality:def.quality,
        volume:num(p.volume,0,1)?p.volume:def.volume,muted:p.muted===true,shake:p.shake!==false,best:num(p.best,0,2e7)?p.best:0};
    }catch{return def;}
  }
  writeOptions(p:Options){try{if(!this.store)throw Error();this.store.setItem(prefsKey,JSON.stringify(p));}catch{this.unavailable=true;}}
}
