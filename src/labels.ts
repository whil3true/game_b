import {words,type Lang} from './locale';
import type {Effect,Stage} from './render';

export class CombatLabels {
  private notes:{node:HTMLElement;x:number;z:number;age:number;life:number}[]=[];
  private layer=document.createElement('div');
  constructor(){this.layer.className='combat-labels';this.layer.setAttribute('aria-hidden','true');document.body.append(this.layer);}
  clear(){this.layer.replaceChildren();this.notes.length=0;}
  add(ev:Effect,lang:Lang){
    const type=ev.kind;
    if(type!=='break'&&type!=='resonate'&&type!=='parry')return;
    // Keep multi-target returns legible while the closest notes share a screen position.
    for(const other of this.notes){
      if(Math.hypot(ev.x-other.x,ev.z-other.z)<1.9&&other.age<.20){
        if(type!=='break')return;
        other.age=other.life;
      }
    }
    if(this.notes.length>=3)this.notes.shift()!.node.remove();
    const node=document.createElement('span'),t=words(lang);
    node.className='combat-call '+type;
    node.textContent=t[type==='break'?'crossCall':type==='parry'?'parryCall':'resonantCall'];
    this.layer.append(node);this.notes.push({node,x:ev.x,z:ev.z,age:0,life:type==='break'?1.03:.78});
  }
  update(stage:Stage,dt:number){
    for(let i=this.notes.length-1;i>=0;i--){
      const n=this.notes[i];n.age+=dt;
      if(n.age>=n.life){n.node.remove();this.notes.splice(i,1);continue;}
      const p=stage.project(n,1.85+n.age*.47);
      n.node.style.left=p.x.toFixed(1)+'px';n.node.style.top=p.y.toFixed(1)+'px';
      n.node.style.opacity=String(Math.min(1,(n.life-n.age)*5.5));
    }
  }
}
