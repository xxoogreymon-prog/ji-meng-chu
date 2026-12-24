import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

export async function launch(){
  const options={headless:true,args:['--enable-unsafe-swiftshader']};
  if(process.env.CHROME_PATH)return chromium.launch({...options,executablePath:process.env.CHROME_PATH});
  let last;
  for(const channel of ['msedge','chrome',undefined]){
    try{return await chromium.launch({...options,channel})}catch(e){last=e}
  }
  throw Error('Set CHROME_PATH to Chrome / Edge / Chromium. '+last.message);
}
export async function openStudio(browser,project,alpha=false){
  const page=await browser.newPage({viewport:{width:1360,height:920}});
  let error;
  page.on('pageerror',e=>{error=e;console.error(e)});
  page.on('console',m=>{if(m.type()==='error'){error=Error(m.text());console.error(m.text())}});
  await page.addInitScript(alpha=>{window.offlineRender={alpha}},alpha);
  await page.goto(pathToFileURL(resolve(project,'index.html')).href);
  if(error)throw error;
  await page.waitForFunction(()=>window.studio||document.getElementById('error')?.textContent,null,{timeout:20000});
  if(error)throw error;
  const spec=await page.evaluate(()=>{
    const {canvas,total,fps}=window.studio;
    return {total,fps,width:canvas.width,height:canvas.height};
  });
  async function frame(index,scale=1){
    if(error)throw error;
    const png=await page.evaluate(([index,k])=>{
      const {canvas,draw}=window.studio;
      draw(index);
      let target=canvas;
      if(k!==1){
        target=document.createElement('canvas');
        target.width=Math.max(2,Math.round(canvas.width*k/2)*2);
        target.height=Math.max(2,Math.round(canvas.height*k/2)*2);
        target.getContext('2d').drawImage(canvas,0,0,target.width,target.height);
      }
      return target.toDataURL().split(',')[1];
    },[index,scale]);
    if(error)throw error;
    return Buffer.from(png,'base64');
  }
  return {page,frame,...spec};
}
