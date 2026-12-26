// Render the README loops from the current examples, including their palettes.
import {execFileSync} from 'node:child_process';
import {launch,openStudio} from './browser.mjs';

const browser=await launch();
try{
  for(const [example,start] of [['apple',.8],['sparkler',1],['cup',4.4]]){
    const studio=await openStudio(browser,'examples/'+example);
    const frames=[];
    for(let i=0;i<50;i++){
      const index=Math.round((start+i*.08)*studio.fps);
      frames.push(await studio.frame(index,300/studio.width));
    }
    await studio.page.close();
    execFileSync(process.env.FFMPEG_PATH||'ffmpeg',[
      '-v','error','-y','-f','image2pipe','-framerate','25/2','-c:v','png','-i','pipe:0',
      '-filter_complex','scale=300:400:flags=lanczos,split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
      '-loop','0','gallery/'+example+'.gif'
    ],{input:Buffer.concat(frames),windowsHide:true});
    console.log(example+' preview complete');
  }
}finally{await browser.close()}
