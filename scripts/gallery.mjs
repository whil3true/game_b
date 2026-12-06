import {mkdir} from 'node:fs/promises';
import {browserSession,click,until,read} from './browser.mjs';
import {fixtures} from './fixtures.ts';
import {restore} from './scenes.mjs';
const f=fixtures(),s=await browserSession({width:1440,height:900}),p=s.page;
const dir=process.env.CAPTURE_DIR||'docs/media';await mkdir(dir,{recursive:true});
const shot=async n=>{await p.screenshot({path:dir+'/'+n+'.jpg',type:'jpeg',quality:90});console.log(n);};
try{
 await p.goto(s.base+'?diagnostics=1&seed=1729');await p.locator('body[data-ready=true]').waitFor();await p.evaluate(()=>document.fonts.ready);await shot('title');
 await click(p,'new');await shot('quay');await p.keyboard.down('d');await p.waitForTimeout(330);await p.keyboard.press('Space');await shot('stride');await p.keyboard.up('d');
 await restore(p,s.base,f.line);await shot('thread');await p.mouse.click(690,460,{button:'right'});await shot('return');
 if(f.gold){await restore(p,s.base,f.gold);await shot('cross-bearing');}
 await restore(p,s.base,f.archive);await shot('archive');await restore(p,s.base,f.orchard);await shot('orchard');
 await p.keyboard.press('Tab');await shot('chart');
 await restore(p,s.base,f.reward,'ru');await shot('etchings-ru');
 await restore(p,s.base,f.closedCore||f.warning||f.boss);await shot('regent');await restore(p,s.base,f.second);await shot('chorus');
 if(f.openCore){await restore(p,s.base,f.openCore);await shot('open-core');}
 if(f.overlap){await restore(p,s.base,f.overlap);await shot('silhouette');}
 if(f.undertow){await restore(p,s.base,f.undertow);await shot('undertow');}
 await restore(p,s.base,f.spillway);await shot('spillway');
 await restore(p,s.base,f.spillway,'en','high');await p.waitForTimeout(500);await shot('spillway-fine');
 await restore(p,s.base,f.coverFight);await until(p,()=>window.tideglassReadout(false).cover[0]>.55);await shot('arch-combat');
 await restore(p,s.base,f.coverFight,'en','high');await until(p,()=>window.tideglassReadout(false).cover[0]>.55);await shot('arch-combat-fine');
 if(f.returnProof){
   await restore(p,s.base,f.returnProof);await p.locator('.combat-call.break').waitFor({timeout:5000});await shot('gold-return');
 }
 if(f.chime){await restore(p,s.base,f.chime);await p.keyboard.press('q');await shot('chime');}
 await restore(p,s.base,f.finish,'ru');await p.keyboard.press('e');await until(p,()=>window.tideglassReadout().screen==='won');await shot('tide-ru');
 await restore(p,s.base,f.nearLoss);await until(p,()=>window.tideglassReadout().screen==='lost');await shot('loss');
 if(s.errors.length)throw Error(s.errors.join('\n'));console.log('Captured in '+s.browser.version()+'; renderer '+(await read(p)).stats.renderer);
}finally{await s.close();}
