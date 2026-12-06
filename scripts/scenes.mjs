import {click} from './browser.mjs';
const armed=new WeakSet();
export async function restore(page,base,run,lang='en',quality='auto'){
  if(!armed.has(page)){
    await page.addInitScript(()=>{
      const k='tideglass.review.next',s=window.sessionStorage.getItem(k);
      if(!s)return;
      const [r,l,q]=JSON.parse(s);window.sessionStorage.removeItem(k);
      localStorage.setItem('tideglass.voyage.1',JSON.stringify(r));
      localStorage.setItem('tideglass.options.1',JSON.stringify({lang:l,quality:q,volume:.55,shake:true}));
    });armed.add(page);
  }
  if(!page.url().startsWith(base))await page.goto(base+'?diagnostics=1&seed=1729');
  await page.evaluate(v=>window.sessionStorage.setItem('tideglass.review.next',JSON.stringify(v)),[run,lang,quality]);
  await page.reload();await click(page,'continue');
}
