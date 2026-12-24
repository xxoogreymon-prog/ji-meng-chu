import {resolve,join,extname,dirname} from 'node:path';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {parseArgs} from 'node:util';
import {launch,openStudio} from './browser.mjs';

const {values:o,positionals:[project]}=parseArgs({allowPositionals:true,options:{
  preset:{type:'string',default:'original'},out:{type:'string'},start:{type:'string',default:'0'},
  count:{type:'string'},alpha:{type:'boolean'}
}});
const preset=o.preset;
const types={frames:'',still:'.png',preview:'.mp4',original:'.mp4',master:'.mov',transparent:'.mov'};
if(!project||!Object.hasOwn(types,preset))throw Error('node scripts/render.mjs PROJECT --preset '+Object.keys(types).join('|')+' [--out PATH] [--start FRAME] [--count N]');
const alpha=preset==='transparent'||o.alpha;
if(alpha&&!['frames','still','transparent'].includes(preset))throw Error('For alpha use transparent, or still/frames --alpha');
const target=resolve(o.out||join(project,preset+types[preset]));
if(existsSync(target))throw Error('Output exists, choose another --out: '+target);
if(types[preset]&&extname(target).toLowerCase()!==types[preset])throw Error('Output should end in '+types[preset]);
const browser=await launch();
let enc,done,fail;
try{
  const s=await openStudio(browser,project,alpha);
  const first=Number(o.start),count=preset==='still'?1:Number(o.count??(s.total-first));
  if(![first,count].every(Number.isSafeInteger)||first<0||count<1||first+count>s.total)throw Error('Invalid frame range, total '+s.total);
  const scale=preset==='preview'?Math.min(1,720/Math.max(s.width,s.height)):1;
  mkdirSync(dirname(target),{recursive:true});
  if(preset==='frames')mkdirSync(target);
  else if(preset!=='still'){
    const mov=types[preset]==='.mov';
    if(!mov&&scale===1&&(s.width%2||s.height%2))throw Error('MP4 needs even width and height');
    const codec=mov?['-c:v','prores_ks','-profile:v','4','-pix_fmt',alpha?'yuva444p10le':'yuv444p10le']:
      ['-c:v','libx264','-crf',preset==='preview'?'19':'16','-pix_fmt','yuv420p','-movflags','+faststart'];
    enc=spawn(process.env.FFMPEG_PATH||'ffmpeg',[
      '-v','error','-n','-f','image2pipe','-framerate',String(s.fps),'-c:v','png','-i','pipe:0',
      '-vf','scale=out_color_matrix=bt709:out_range=tv,setsar=1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      ...codec,target],{windowsHide:true,stdio:['pipe','ignore','inherit']});
    enc.stdin.on('error',e=>{fail=e});
    done=once(enc,'close').catch(e=>{fail=e;return [-1]});
    await once(enc,'spawn');
  }
  for(let i=0;i<count;i++){
    const png=await s.frame(first+i,scale);
    if(enc){
      if(fail)throw fail;
      await new Promise((ok,bad)=>enc.stdin.write(png,e=>e?bad(e):ok()));
    }else{
      const name=preset==='frames'?join(target,'dream_'+String(first+i).padStart(4,'0')+'.png'):target;
      writeFileSync(name,png,{flag:'wx'});
    }
    if(i%30===29)console.log(i+1+'/'+count);
  }
  if(enc){
    enc.stdin.end();
    const [code]=await done;
    if(code!==0||fail)throw fail||Error('FFmpeg exit '+code);
  }
  console.log(target,count+' frames @ '+s.fps+' fps');
}finally{
  if(enc&&enc.exitCode===null)enc.kill();
  await browser.close();
}
