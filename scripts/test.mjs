import assert from 'node:assert/strict';
import {launch,openStudio} from './browser.mjs';
import {execFileSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

mkdirSync('.test',{recursive:true});
const root=mkdtempSync('.test/studio-');
const browser=await launch();
const image=async (page,w,h,color,cut=false)=>Buffer.from(await page.evaluate(([w,h,color,cut])=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,cut?w/2:w,h);
  return c.toDataURL().split(',')[1];
},[w,h,color,cut]),'base64');
async function pixel(page,x,y){
  return page.evaluate(([x,y])=>{
    const {canvas}=studio;
    const tmp=document.createElement('canvas');tmp.width=canvas.width;tmp.height=canvas.height;
    const g=tmp.getContext('2d');g.drawImage(canvas,0,0);
    return Array.from(g.getImageData(x,y,1,1).data);
  },[x,y]);
}
try{
  for(const [name,i] of [['apple',195],['sparkler',40],['photo',60],['bloom',22],['meteor',32],['cup',392],['launch',70]]){
    const s=await openStudio(browser,'examples/'+name);
    if(['apple','sparkler','launch','cup'].includes(name))assert.equal(await s.page.inputValue('#coral'),'#ff94a8');
    const a=await s.frame(i);
    assert.equal(a.equals(await s.frame(i+9)),false,name+' frozen');
    assert.ok(a.equals(await s.frame(i)),name+' time seek mismatch');
    if(name==='apple')assert.deepEqual([s.width,s.height,s.total,s.fps],[1242,1660,900,60]);
    if(name==='cup'){
      assert.deepEqual([s.width,s.height,s.total,s.fps],[1080,1440,504,60]);
      assert.ok((await s.frame(0)).equals(await s.frame(503)));
      const project=join(root,'cup');
      execFileSync(process.execPath,['scripts/create.mjs','cup',project]);
      const copy=await openStudio(browser,project);
      for(const f of [25,48,129,244,392])assert.ok((await copy.frame(f)).equals(await s.frame(f)));
      await copy.page.close();
    }
    if(name==='launch'){
      const canvas=s.page.locator('canvas');
      const xy=async()=>s.page.evaluate(()=>['launchX','launchY','x','y'].map(id=>document.getElementById(id).value));
      const before=await xy();
      await canvas.click({position:{x:170,y:260},modifiers:['Shift']});
      const moved=await xy();
      assert.deepEqual(moved.slice(2),before.slice(2));
      assert.notDeepEqual(moved.slice(0,2),before.slice(0,2));
      await canvas.click({position:{x:125,y:125}});
      assert.deepEqual((await xy()).slice(0,2),moved.slice(0,2));
      assert.notDeepEqual((await xy()).slice(2),before.slice(2));
      const project=join(root,'launch');
      execFileSync(process.execPath,['scripts/create.mjs','launch',project,'--photo',join(root,'background.png')]);
      const copy=await openStudio(browser,project);
      assert.ok(!(await copy.frame(70)).equals(a));
      assert.equal(await copy.page.evaluate(()=>DREAM.style),'photo-blend');
      await copy.page.close();
      const shot=await openStudio(browser,project,true);
      await shot.frame(0);
      assert.equal((await pixel(shot.page,414,922))[3],0);
      await shot.frame(12);
      assert.ok((await pixel(shot.page,412,905))[3]>50);
      await shot.frame(47);
      assert.ok((await pixel(shot.page,387,426))[3]>100);
      assert.equal((await pixel(shot.page,5,5))[3],0);
      await shot.page.close();
    }
    if(name==='sparkler'){
      const canvas=s.page.locator('canvas');
      await canvas.click({position:{x:80,y:100}});
      assert.ok(+await s.page.inputValue('#x')<.25);
      await s.page.getByText('Sakura',{exact:true}).click();
      assert.equal(await s.page.inputValue('#coral'),'#ff7ea0');
      await s.page.getByText('Candy Dream',{exact:true}).click();
      assert.equal(await s.page.inputValue('#coral'),'#ff94a8');
      await s.page.click('#resetAll');
      assert.ok(a.equals(await s.frame(i)));
    }
    if(name==='photo'){
      const photo=join(root,'background.png'),front=join(root,'front.png');
      writeFileSync(photo,await image(s.page,120,160,'#123456'));
      writeFileSync(front,await image(s.page,120,160,'#ee3388',true));
      await s.page.locator('input[type=file]').setInputFiles(photo);
      await s.page.getByText(/仅本次预览/).waitFor();
      assert.ok(!a.equals(await s.frame(i)));
      const project=join(root,'photo');
      execFileSync(process.execPath,['scripts/create.mjs','photo',project,'--photo',photo,'--front',front]);
      const combined=await openStudio(browser,project);
      await combined.frame(32);
      assert.ok((await pixel(combined.page,452,604))[0]>210);
      assert.ok((await pixel(combined.page,1070,1420))[0]<30);
      await combined.page.close();
      const layer=await openStudio(browser,project,true);
      await layer.frame(32);
      assert.equal((await pixel(layer.page,452,604))[3],0);
      assert.equal((await pixel(layer.page,1070,1420))[3],0);
      await layer.page.close();
    }
    await s.page.close();
    console.log(name,'ok');
  }
  const alpha=await openStudio(browser,'examples/sparkler',true);
  await alpha.frame(0);
  assert.equal((await pixel(alpha.page,410,480))[3],0);
  await alpha.frame(30);
  assert.ok((await pixel(alpha.page,413,484))[3]>180);
  assert.equal((await pixel(alpha.page,2,2))[3],0);
  const coverage=await alpha.page.evaluate(()=>{
    const {canvas,draw}=studio;
    const tmp=document.createElement('canvas');
    tmp.width=canvas.width;tmp.height=canvas.height;
    const g=tmp.getContext('2d',{willReadFrequently:true});
    function sample(ink,light){
      for(const [id,value] of Object.entries({inkLight:ink,fireLight:light})){
        const input=document.getElementById(id);
        input.value=value;input.dispatchEvent(new Event('input'));
      }
      draw(30);
      g.clearRect(0,0,tmp.width,tmp.height);
      g.drawImage(canvas,0,0);
      return g.getImageData(0,0,tmp.width,tmp.height).data;
    }
    const normal=sample(1,1),dim=sample(.45,1),unlit=sample(1,0);
    let changed=0,darker=0,solid=0,halo=0;
    for(let i=3;i<normal.length;i+=4){
      if(normal[i]!==dim[i])changed++;
      if(normal[i]>160&&normal[i-3]>dim[i-3]+30)darker++;
      if(unlit[i]>160)solid++;
      if(normal[i]>unlit[i]+10)halo++;
    }
    return {changed,darker,solid,halo};
  });
  console.log('Light controls',coverage);
  assert.equal(coverage.changed,0,'Dimming pigments must preserve every alpha value');
  assert.ok(coverage.darker>500&&coverage.solid>500&&coverage.halo>500);
  console.log('alpha ok');
}finally{await browser.close()}
