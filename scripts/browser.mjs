import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { serve } from './serve.mjs';
export async function browserSession(viewport={width:1280,height:720},extra={}){
  const server=await serve(0);const port=server.address().port;
  const executablePath=process.env.CHROMIUM_PATH||(existsSync(chromium.executablePath())?undefined:existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const flags=['--disable-dev-shm-usage','--enable-unsafe-swiftshader'];
  if(process.env.SOFTWARE_GL==='1')flags.push('--use-gl=angle','--use-angle=swiftshader');
  let browser;
  try{browser=await chromium.launch({executablePath,args:flags,headless:process.env.HEADED!=='1'});}catch(e){server.close();throw e;}
  const context=await browser.newContext({viewport,deviceScaleFactor:1,locale:'en-US',...extra});
  const page=await context.newPage();page.setDefaultTimeout(45000);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  return {page,context,browser,errors,base:'http://127.0.0.1:'+port+'/game_b/',async close(){await context.close();await browser.close();await new Promise(ok=>server.close(ok));}};
}
export const read=page=>page.evaluate(()=>window.tideglassReadout());
export const click=(page,act)=>page.locator('[data-act="'+act+'"]').click({timeout:45000});
export async function until(page,condition,arg){
  await page.waitForFunction(condition,arg,{timeout:45000,polling:150});
}
