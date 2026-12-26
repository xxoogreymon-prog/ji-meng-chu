import {writeFileSync} from 'node:fs';
import {launch,openStudio} from './browser.mjs';
const browser=await launch();
try{
  for(const [name,i] of [['apple',195],['sparkler',29],['bloom',41],['cup',392],['launch',70]]){
    const {page}=await openStudio(browser,'examples/'+name);
    const jpg=await page.evaluate(i=>{
      studio.draw(i);
      const source=studio.canvas,c=document.createElement('canvas');
      c.width=660;c.height=Math.round(source.height*660/source.width);
      c.getContext('2d').drawImage(source,0,0,c.width,c.height);
      return c.toDataURL('image/jpeg',.93).split(',')[1];
    },i);
    writeFileSync('gallery/'+name+'.jpg',Buffer.from(jpg,'base64'));
    if(name==='sparkler'){
      await page.screenshot({path:'gallery/studio.jpg',quality:91});
    }
    await page.close();
  }
}finally{await browser.close()}
