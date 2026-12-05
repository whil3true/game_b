import { words, locationKeys,fmtTime,type Word } from './locale';
import type { Options } from './storage';
import { armoured,crossBearing,localEnemies,promptAt, type Run } from './simulation';
import { courts, courtRim, bridges, bridgeOpen } from './world';

export type Screen='title'|'play'|'pause'|'atlas'|'settings'|'confirm'|'reward'|'won'|'lost'|'guide';
type UIState={screen:Screen;run:Run|null;saved:boolean;options:Options;storageWarning:'noStorage'|'invalidSave'|null};
const button=(act:string,label:string,primary=false)=>'<button data-act="'+act+'" class="'+(primary?'primary':'secondary')+'">'+label+(primary?'<span class="arrow" aria-hidden="true">→</span>':'')+'</button>';
const icon=(name:string)=>'<img src="./art/'+name+'.png" alt="" draggable="false">';
const key=(s:string)=>'<kbd>'+s+'</kbd>';
const objective=(r:Run):Word=>{
  if(!r.tuned.includes(r.area)){
    if(localEnemies(r).length)return r.area===3?'bossObjective':'defeat';
    return r.area===3?'lastObjective':'tuneObjective';
  }
  if(r.tuned.includes(1)&&r.tuned.includes(2))return 'toCrown';
  return r.tuned.includes(1)?'otherOrchard':r.tuned.includes(2)?'otherArchive':'explore';
};
export class UI{
  private key='';
  constructor(private root:HTMLElement){}
  reset(){this.key='';}
  show(s:UIState){
    const t=words(s.options.lang),r=s.run,view=s.screen;
    const token=[view,s.options.lang,s.saved,s.options.quality,s.options.shake,s.options.muted,s.storageWarning,r?.area,r?.phase,r?.choices.join(',')].join('|');
    if(this.key!==token){
      this.key=token;document.documentElement.lang=s.options.lang;document.title=t.title1+' '+t.title2;document.body.dataset.screen=view;
      let html='';
      const brand='<img class="brand-seal" src="./art/seal.png" alt="">';
      const language='<button class="locale" data-act="language" aria-label="'+t.language+'">'+(s.options.lang==='en'?'EN <i>/</i> <em>РУ</em>':'РУ <i>/</i> <em>EN</em>')+'</button>';
      const label=(w:Word)=>'<div class="eyebrow">'+t[w]+'</div>';
      const panel=(name:string,body:string,wide=false)=>'<div class="veil"><section class="panel '+(wide?'wide':'')+'">'+name+body+'</section></div>';
      const head=(title:string,top?:string)=>'<header>'+(top?'<div class="eyebrow">'+top+'</div>':'')+'<h2>'+title+'</h2></header>';
      if(view==='title'){
        html='<div class="title-shade"></div><div class="top-tools">'+language+'</div><main class="title-page">'+brand+label('location')+'<h1>'+t.title1+'<br><i>'+t.title2+'</i></h1><p class="story">'+t.tagline+'</p><nav class="voyage-nav">'+(s.saved?button('continue',t.continue,true):'')+button('new',t.newRun,!s.saved)+'<div class="menu-links">'+button('settings',t.settings)+button('guide',t.guide)+'</div></nav></main><footer class="title-footer"><span>'+t.region+'</span><span>'+t.keyboard+'</span></footer>';
      }else if(view==='play'&&r){
        html='<div class="hud-vignette"></div><aside class="vitals"><div class="vitals-seal">'+brand+'</div><div class="vitals-main"><div class="hud-row"><span>'+t.hp+'</span><b id="hp"></b></div><div class="meter"><i id="hpbar"></i></div><div class="res-line"><span id="pips"></span><small>'+t.charge+'</small></div></div></aside><aside class="bearing"><div class="hud-row"><span>'+t.objective+'</span><button data-act="atlas" class="key-link">'+key(t.tab)+' '+t.chart+'</button></div><strong id="objective"></strong><small id="court-name"></small></aside><div class="boss" hidden><div>'+t.regent+'</div><div class="meter"><i id="bossbar"></i></div><small id="guard-state"></small></div><div id="thread-caption" hidden></div><div id="interaction"></div><div id="entry"></div><div class="tutorial" id="tutorial"></div><div class="actions">'+(['cast','recall','dash','pulse'] as const).map((w,i)=>'<div class="skill" id="skill-'+w+'">'+icon(w)+'<div>'+key([t.mouse1,t.mouse2,t.space,'Q'][i])+'<span>'+t[w]+'</span></div></div>').join('')+'</div><button class="pause-key" data-act="pause">'+key(t.esc)+' '+t.pause+'</button><div class="damage-wash"></div>';
      }else if(view==='settings'){
        const opt=s.options;
        html=panel(head(t.settings),'<div class="setting-row"><label>'+t.language+'</label>'+language+'</div><div class="setting-row"><label for="volume">'+t.volume+'</label><input id="volume" type="range" min="0" max="100" value="'+Math.round(opt.volume*100)+'"><output id="vol-num">'+Math.round(opt.volume*100)+'%</output></div><div class="setting-row"><label>'+t.sound+'</label>'+button('mute',opt.muted?t.off:t.on)+'</div><div class="setting-row"><label>'+t.quality+'</label><div class="seg">'+(['auto','low','medium','high'] as const).map(q=>'<button data-act="quality-'+q+'" aria-pressed="'+(q===opt.quality)+'">'+t[q]+'</button>').join('')+'</div></div><div class="setting-row"><label>'+t.shake+'</label>'+button('shake',opt.shake?t.on:t.off)+'</div><nav>'+button('back',t.back,true)+'</nav>');
      }else if(view==='guide'){
        html=panel(head(t.guide,t.controls),'<p>'+t.aimText+'</p><div class="bindings">'+[[t.moves,'WASD / ↑↓←→'],[t.cast,t.mouse1+' / J'],[t.recall,t.mouse2+' / K'],[t.dash,t.space],[t.pulse,'Q'],[t.tune,'E'],[t.chart,t.tab]].map(([a,b])=>'<div><span>'+a+'</span>'+key(b)+'</div>').join('')+'</div><p class="small">'+t.keyText+' '+t.crossHint+'</p><nav>'+button('back',t.back,true)+'</nav>');
      }else if(view==='pause'){
        html=panel(head(t.paused,r?t[locationKeys[r.area]]:t.location),'<p class="small">'+(s.storageWarning?t[s.storageWarning]:t.statusSaved)+'</p><nav class="pause-nav">'+button('resume',t.resume,true)+button('atlas',t.atlas)+button('settings',t.settings)+button('guide',t.guide)+button('title',t.main)+'</nav>');
      }else if(view==='confirm'){
        html=panel(head(t.newConfirm),'<p>'+t.replace+'</p><nav>'+button('begin',t.newRun,true)+button('back',t.cancel)+'</nav>');
      }else if(view==='atlas'&&r){
        html=panel(head(t.atlas,t.region),'<canvas id="chart" width="1000" height="420" aria-label="'+t.atlas+'"></canvas><div class="chart-key"><span>◆ '+t.legendHere+'</span><span>○ '+t.legendOpen+'</span><span>● '+t.legendDone+'</span><span>┄ '+t.legendClosed+'</span></div><p class="small">'+t.mapHint+'</p><div class="etch-line">'+label('etched')+'<span>'+(r.perks.length?r.perks.map(k=>t[k]).join(' · '):t.none)+'</span></div><nav>'+button('back',t.back,true)+'</nav>',true);
      }else if(view==='reward'&&r){
        html=panel(head(t.reward,t[locationKeys[r.area]]),'<p>'+t.rewardSub+'</p><div class="rewards">'+r.choices.map((v,i)=>'<button data-act="etch-'+v+'"><small>'+key(String(i+1))+'</small>'+icon(v)+'<strong>'+t[v]+'</strong><span>'+t[(v+'Desc') as Word]+'</span></button>').join('')+'</div>',true);
      }else if((view==='won'||view==='lost')&&r){
        const win=view==='won';
        const stats:[[string,string|number],...[string,string|number][]]=[[t.time,fmtTime(r.time)],[t.kills,r.kills],[t.returns,r.player.returns],[t.tuned,r.tuned.length+' / 4']];
        html=panel(brand+head(t[view],t[locationKeys[r.area]]),'<p>'+t[win?'wonDesc':'lostDesc']+'</p>'+(!win&&r.harmFrom?'<p class="small">'+t.fellTo+' · '+t[r.harmFrom]+'</p>':'')+'<dl class="stats">'+stats.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl><div class="seed">'+t.seed+' '+r.seed.toString(16).toUpperCase()+'</div><nav>'+button('again',t.again,true)+button('retry',t.retry)+button('title',t.main)+'</nav>',true);
      }
      if(s.storageWarning&&view==='title')html+='<div class="storage-note">'+t[s.storageWarning]+'</div>';
      this.root.innerHTML=html;
      if(view==='atlas'&&r)this.chart(r,s.options);
      if(view!=='play'&&view!=='title')this.root.querySelector<HTMLButtonElement>('.primary,.rewards button')?.focus({preventScroll:true});
    }
    if(view==='play'&&r){
      const set=(id:string,v:string)=>{const a=document.getElementById(id);if(a&&a.textContent!==v)a.textContent=v;};
      set('hp',Math.ceil(r.player.hp)+' / '+r.player.max);document.getElementById('hpbar')!.style.width=(100*r.player.hp/r.player.max)+'%';
      set('pips','◆'.repeat(r.player.charge)+'◇'.repeat(3-r.player.charge));
      const goal=objective(r),foes=localEnemies(r);set('objective',t[goal]+(goal==='defeat'?' · '+foes.length:''));
      set('court-name',t[locationKeys[r.area]]+'  /  '+r.tuned.length+' · 4');
      const prompt=promptAt(r),i=document.getElementById('interaction')!;i.hidden=!prompt;if(prompt)set('interaction','E   '+t[prompt]);
      let hint:Word|null=null;
      if(r.player.casts===0&&r.area===0&&foes.length)hint='hintMove';
      else if(r.player.returns===0&&r.area===0&&foes.length&&r.player.casts>0)hint='hintRecall';
      else if((foes.some(e=>armoured(e))||r.area===0&&r.spindle&&foes.length>0)&&!(r.crossings||0))hint='crossHint';
      else if(foes.length&&r.player.charge===3&&r.time<54)hint='hintCharge';
      else if(foes.length===0&&!r.tuned.includes(r.area))hint='hintTune';
      else if(r.tuned.length===1&&r.area===0)hint='hintBridge';
      else if(foes.length&&r.time>10&&r.time<17)hint='hintDash';
      const hi=document.getElementById('tutorial')!;hi.hidden=!hint||!!prompt;if(hint)set('tutorial',t[hint]);
      document.getElementById('skill-recall')!.classList.toggle('dim',!r.spindle);document.getElementById('skill-cast')!.classList.toggle('dim',!!r.spindle);
      document.getElementById('skill-dash')!.classList.toggle('dim',r.player.dashCd>0);document.getElementById('skill-pulse')!.classList.toggle('dim',r.player.charge<3);
      const boss=foes.find(v=>v.kind==='regent'),bar=this.root.querySelector<HTMLElement>('.boss')!;bar.hidden=!boss;
      if(boss){document.getElementById('bossbar')!.style.width=100*boss.hp/boss.max+'%';set('guard-state',t[armoured(boss)?'armour':'unarmoured']);}
      const ct=document.getElementById('thread-caption')!,sp=r.spindle;ct.hidden=!sp;
      if(sp){const cross=crossBearing(r);ct.classList.toggle('crossed',cross);set('thread-caption',t[cross?'cross':sp.mode==='anchored'?'anchored':sp.mode==='out'?'outbound':'returning']);}
      const flash=this.root.querySelector<HTMLElement>('.damage-wash')!;flash.style.opacity=String(r.player.hurt*.67);
    }
  }
  arrival(area:number,opt:Options){const p=document.getElementById('entry');if(p){const t=words(opt.lang),n=locationKeys[area];p.innerHTML='<strong>'+t[n]+'</strong><span>'+t[(n+'Lore') as Word]+'</span>';p.className='arriving';}}
  private chart(r:Run,opt:Options){
    const canvas=document.getElementById('chart') as HTMLCanvasElement,c=canvas.getContext('2d')!,t=words(opt.lang);
    c.clearRect(0,0,1000,420);c.save();c.lineWidth=1;
    const px=(x:number)=>500+x*13.8,pz=(z:number)=>220+(z+7)*7.6;
    for(let i=0;i<13;i++){c.strokeStyle='rgba(158,167,137,.12)';c.beginPath();c.arc(500,210,30+i*29,0,Math.PI*2);c.stroke();}
    for(const b of bridges){
      c.strokeStyle=bridgeOpen(b,r.tuned)?'#d5bc7e':'#788e86';c.setLineDash(bridgeOpen(b,r.tuned)?[]:[6,8]);c.lineWidth=3;c.beginPath();c.moveTo(px(b.start.x),pz(b.start.z));c.lineTo(px(b.end.x),pz(b.end.z));c.stroke();
    }
    c.setLineDash([]);c.textAlign='center';
    for(const a of courts){
      const x=px(a.x),y=pz(a.z),tuned=r.tuned.includes(a.id);
      c.fillStyle=tuned?'#344f4b':'#243a3e';c.strokeStyle=tuned?'#d8bd80':'#90a69a';c.lineWidth=2;
      c.beginPath();
      for(let i=0;i<48;i++){const edge=courtRim(a,i*Math.PI/24),dx=(edge.x-a.x)*7,dz=(edge.z-a.z)*3.1;
        if(!i)c.moveTo(x+dx,y+dz);else c.lineTo(x+dx,y+dz);}
      c.closePath();c.fill();c.stroke();
      c.fillStyle=tuned?'#ecd18f':'#adc6ba';c.beginPath();c.arc(x,y,5,0,Math.PI*2);if(tuned)c.fill();else c.stroke();
      c.fillStyle='#efe5c9';c.font='600 25px Cormorant, Georgia, serif';c.fillText(t[locationKeys[a.id]],x,y+44);
    }
    const x=px(r.player.x),y=pz(r.player.z);c.fillStyle='#ffb574';c.beginPath();c.moveTo(x,y-8);c.lineTo(x+7,y);c.lineTo(x,y+8);c.lineTo(x-7,y);c.closePath();c.fill();
    c.restore();
  }
}
