import {makeIllustration} from './canvas';
import {defaults,illustration,tip,tones,styles,palettes} from './bloom';
import {MAX_RAYS} from './launches.mjs';
import {makeScene} from './scene';
import {orbitStart} from './orbit';
import {sequence,png,filename,download} from './export';

const $=id=>document.getElementById(id);
const base=defaults(window.DREAM), apple=base.scene==='apple',media={};
const overrides={};
const storage='dream-1:'+location.pathname;
if(!window.offlineRender){
  try{Object.assign(overrides,JSON.parse(localStorage.getItem(storage)||'{}'))}catch{}
}
for(const k of Object.keys(overrides))if(base[k]===overrides[k])delete overrides[k];
const c={...base,...overrides};
const launch=c.mode==='launch',cup=c.scene==='cup';
if(cup){
  document.title='寄梦处 · 杯中花火';
  document.querySelector('h1').textContent='杯中花火';
}
const canvas=document.querySelector('canvas');
const total=Math.round(c.duration*c.fps);
if(![c.width,c.height,total,c.fps].every(n=>Number.isSafeInteger(n)&&n>0))
  throw Error('Use positive integer width, height and fps, and at least one frame');
if(apple&&(c.rays<1||c.rays>MAX_RAYS||!(c.interval>0)))throw Error('Invalid apple launch settings');
for(const emitter of [c,...(c.extra||[]).map(e=>({...c,...e}))]){
  if(emitter.mode==='launch'){
    if(!(emitter.rise>0)||!(emitter.trail>=0))throw Error('Use positive rise and nonnegative trail');
    for(const shot of emitter.shots??[]){
      if(!((shot.riseScale??1)>0&&(shot.lifeScale??1)>0&&(shot.size??1)>0))
        throw Error('Use positive shot size, riseScale and lifeScale');
      if(shot.hue&&!['sun','coral','aqua','violet'].includes(shot.hue))throw Error('Unknown launch hue');
    }
  }
  if(!apple&&(!(emitter.period>=.3)||!(emitter.life>0)||!(emitter.density>=0&&emitter.density<=3)))
    throw Error('Use period >= 0.3, positive life and density from 0 to 3');
}
$('frame').style.setProperty('--ratio',c.width/c.height);
$('dimensions').textContent=c.width+' × '+c.height;
$('fps').textContent=c.fps+' FPS';
$('length').textContent=total+' 帧';
$('time').max=total-1;
let render;
if(window.offlineRender?.alpha||c.transparent){
  if(apple)throw Error('苹果曲面是完整场景，请使用 master 输出');
  c.transparent=true;
}
try{render=apple?makeScene(canvas,c):makeIllustration(canvas,c,illustration(media))}catch(e){
  $('error').hidden=false;
  $('error').textContent='无法启动 WebGL 2。请使用开启硬件加速的 Edge 或 Chrome。';
  throw e;
}
let frame=total-1,playing=false,loop=false,busy=false,cancel=false,begin=0,pending=0;
function fill(input){
  input.style.setProperty('--fill',100*(input.value-input.min)/(input.max-input.min)+'%');
}
function draw(f=frame){
  frame=f;
  $('time').value=f;fill($('time'));
  $('clock').textContent=(f/c.fps).toFixed(2)+' s';
  $('count').textContent=String(f+1).padStart(3,'0')+' / '+total;
  const start=apple?orbitStart(c):c.ignite;
  $('shot1').classList.toggle('on',f/c.fps<start);
  $('shot2').classList.toggle('on',f/c.fps>=start);
  canvas.classList.toggle('adjustable',!apple||f/c.fps>=start+c.pushTime-1e-9);
  render(f/c.fps,c);
}
function tick(now){
  if(!playing)return;
  let f=Math.max(0,Math.floor((now-begin)*c.fps/1000));
  if(f>=total){
    if(loop)f%=total;
    else {draw(total-1);play(false);return}
  }
  if(f!==frame)draw(f);
  pending=requestAnimationFrame(tick);
}
function play(state,reset=false){
  cancelAnimationFrame(pending);
  playing=state;
  $('toggle').querySelector('use').setAttribute('href',state?'#pause':'#play');
  if(state){
    if(reset||frame===total-1)draw(0);
    begin=performance.now()-frame*1000/c.fps;
    pending=requestAnimationFrame(tick);
  }
}
const frameAt=t=>Math.min(total-1,Math.max(0,Math.round(t*c.fps)));
function peak(){
  if(apple)return frameAt(Math.max(orbitStart(c)+c.pushTime,c.ignite+c.interval*.73+.16*c.flowTime));
  if(!launch)return frameAt(c.ignite+(c.mode==='burst'?.57:.91)*c.life);
  const shot=c.shots?.[0]??{};
  return frameAt(c.ignite+(shot.round??0)*c.period+(shot.delay??0)+c.rise*(shot.riseScale??1)+.46*c.life*(shot.lifeScale??1));
}
$('restart').onclick=$('shot1').onclick=()=>play(true,true);
$('shot2').onclick=$('orbitPlay').onclick=()=>{
  play(false);draw(frameAt(apple?orbitStart(c):c.ignite));play(true);
};
$('burstStill').onclick=()=>{play(false);draw(peak())};
$('toggle').onclick=()=>play(!playing);
$('repeat').onclick=()=>$('repeat').setAttribute('aria-pressed',loop=!loop);
$('time').oninput=e=>{play(false);draw(+e.target.value)};
window.onkeydown=e=>{
  if(busy||$('copyDialog').open||e.target.type==='number'||e.target.type==='color')return;
  if(e.code==='Space'){e.preventDefault();play(!playing)}
  if(e.code==='Home'){e.preventDefault();play(true,true)}
  if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
    e.preventDefault();play(false);
    draw(Math.min(total-1,Math.max(0,frame+(e.code==='ArrowRight'?1:-1))));
  }
};
for(const button of document.querySelectorAll('nav button')){
  button.onclick=()=>{
    for(const item of document.querySelectorAll('nav button')){
      item.classList.toggle('active',item===button);
      $(item.dataset.tab).hidden=item!==button;
    }
    $('params').scrollTop=0;
  };
}
const bindings=[];
const focusBindings={};
function status(){
  $('status').textContent=Object.keys(overrides).length?'手调已保留':'默认配置';
}
let queued=false;
function change(key,value){
  c[key]=value;
  if(value===base[key])delete overrides[key];else overrides[key]=value;
  status();
  try{localStorage.setItem(storage,JSON.stringify(overrides))}catch{$('status').textContent='仅本次有效'}
  if(!queued){
    queued=true;
    requestAnimationFrame(()=>{queued=false;if(!busy)draw()});
  }
}
function section(id,title){
  const group=document.createElement('section');
  group.className='group';
  group.innerHTML='<h2>'+title+'</h2>';
  $(id).append(group);
  return group;
}
function sliders(tab,title,items){
  const group=section(tab,title);
  for(const [key,label,min,max,step,unit] of items){
    const row=document.createElement('div');
    row.className='row';
    row.innerHTML='<label for="'+key+'">'+label+'</label><input id="'+key+'" type="range"><div class="pair"><input type="number" aria-label="'+label+'数值">'+unit+'</div>';
    group.append(row);
    const [input,num]=row.querySelectorAll('input');
    for(const el of [input,num])Object.assign(el,{min,max,step});
    function sync(){num.value=input.value=c[key];fill(input)}
    if(key==='focusX'||key==='focusY')focusBindings[key]=sync;
    bindings.push(sync);sync();
    input.oninput=()=>{change(key,+input.value);sync()};
    input.ondblclick=()=>{change(key,base[key]);sync()};
    num.onchange=()=>{input.value=num.value||c[key];input.oninput()};
  }
}
sliders('fire','烟花明暗',[
  ['inkLight','本体亮度',.35,1.25,.01,'×'],['fireLight','发光强度',0,2,.01,'×']
]);
if(apple){
sliders('motion','抛入轨迹',[
  ['rise','上升时间',.4,2.5,.01,'s'],['hold','推镜延迟',0,1,.01,'s'],
  ['arc','抛起高度',25,340,1,'px'],
  ['spin','旋转幅度',0,180,1,'°'],['float','悬浮幅度',0,2.5,.05,'×']
]);
sliders('motion','构图与角度',[
  ['size','苹果大小',.6,1.36,.01,'×'],['x','左右位置',-280,280,1,'px'],['y','上下位置',-340,340,1,'px'],
  ['tilt','侧倾角度',-45,45,1,'°'],['pitch','俯视角度',-20,65,1,'°']
]);
sliders('look','插画质感',[
  ['grain','颗粒强度',0,2,.01,'×'],['grainSize','颗粒大小',1,5,.1,'px'],
  ['fiber','纸纹强度',0,2,.01,'×'],['asymmetry','不对称度',0,1.6,.05,'×'],
  ['glow','柔光强度',0,2,.01,'×'],
  ['skin','果皮纹理',0,1.5,.01,'×'],['bounce','底部反光',0,1,.01,'×'],
  ['sparkle','星光亮度',0,1.6,.01,'×'],['starCount','星光数量',0,44,1,'颗'],
  ['bow','蝴蝶结',0,1.4,.01,'×']
]);
sliders('look','入场星芒',[
  ['twinkleCount','果面星位',0,144,1,'处'],['twinkleSize','星芒大小',.3,2.5,.05,'×'],
  ['twinkleLight','星芒亮度',0,1.6,.01,'×'],['twinkleSpeed','闪烁速度',.3,2.5,.05,'×']
]);
sliders('fire','特写构图',[
  ['focusX','左右位置',-620,620,1,'px'],['focusY','上下位置',-830,830,1,'px'],
  ['closeZoom','特写倍率',1,6,.05,'×'],['stemLength','果柄长度',.25,1.8,.01,'×']
]);
sliders('fire','镜头运动',[
  ['pushTime','推近时长',.5,3.2,.05,'s'],['elevation','俯视角度',35,78,1,'°'],
  ['turn','环绕角度',-75,80,1,'°'],['cruise','巡航幅度',0,2,.01,'×']
]);
sliders('fire','迎面烟花',[
  ['flyRate','每秒发射',0,48,1,'束'],['flyTime','飞行时长',.5,2.4,.05,'s'],
  ['flySize','近景大小',.3,2.5,.05,'×'],['flyTrail','光尾长度',.2,2,.05,'×'],
  ['flyStars','星芒占比',0,1,.01,''],['flyLight','前景亮度',.35,1.5,.01,'×']
]);
sliders('fire','流动星芒',[
  ['glintRate','每秒星芒',0,32,1,'颗'],['glintSize','星芒大小',.35,1.8,.05,'×'],
  ['glintTail','拖尾时长',0,.55,.01,'s']
]);
sliders('fire','流动短线',[
  ['dashRate','每秒短线',0,100,1,'条'],['dashLength','短线长度',.25,2,.05,'×']
]);
sliders('fire','圆点与圆圈',[
  ['dotRate','每秒数量',0,100,1,'颗'],['dotSize','点圈大小',.35,2,.05,'×'],
  ['ringRatio','空心占比',0,1,.01,'']
]);
sliders('fire','果皮烟花',[
  ['ignite','点火时刻',.8,9,.01,'s'],['interval','单线间隔',.8,2.4,.01,'s'],
  ['flowTime','流动时长',1.2,3.1,.05,'s'],['rays','轨迹数量',10,MAX_RAYS,1,'条'],
  ['ribbonWidth','色带宽度',.4,5,.01,'×']
]);
// 拖动已到位的特写，屏幕位移换算成输出像素，Y 轴向上。
let drag=null;
canvas.onpointerdown=e=>{
  if(busy||!e.isPrimary||e.button!==0||!canvas.classList.contains('adjustable'))return;
  play(false);
  canvas.setPointerCapture(e.pointerId);
  const box=canvas.getBoundingClientRect();
  drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:c.focusX,up:c.focusY,
    sx:c.width/box.width,sy:c.height/box.height};
};
canvas.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.pointer||busy)return;
  const move=(key,value)=>{
    const field=$(key);
    const px=Math.max(+field.min,Math.min(+field.max,Math.round(value)));
    if(px!==c[key]){change(key,px);focusBindings[key]()}
  };
  move('focusX',drag.left+(e.clientX-drag.x)*drag.sx);
  move('focusY',drag.up-(e.clientY-drag.y)*drag.sy);
};
canvas.onlostpointercapture=()=>{drag=null};
}else{
  $('shot1').textContent=cup?'01　水面':'01　序幕';
  $('shot2').textContent=launch?'02　升空':'02　点火';
  $('shot2').title='从点火时刻播放';
  $('orbitPlay').lastChild.textContent='从点火播放';
  const movableSource=launch&&!c.shots?.every(s=>s.from);
  document.querySelector('.dragNote').textContent=!launch?'点击或拖动画布定位花心':
    cup?'拖动调整炸开位置，起点固定在水面':movableSource?'拖动设置炸开位置，按 Shift 拖动设置起点':'拖动调整整组烟花的炸开位置';
  if(movableSource)sliders('fire','升空起点',[
    ['launchX','起点左右',0,1,.001,''],['launchY','起点上下',0,1,.001,'']
  ]);
  sliders('fire',launch?'空中绽放':'发射源',[
    ['x','左右位置',0,1,.001,''],['y','上下位置',0,1,.001,''],
    ['radius','半径',.02,1.3,.01,'×'],['density','密度',0,3,.01,'×'],
    ['ribbonWidth','色带宽度',.1,4,.01,'×'],['glintSize','星芒大小',.1,3,.01,'×']
  ]);
  if(launch)sliders('motion',cup?'杯中升起':'升空与拖尾',[
    ['rise','上升时长',.2,4,.01,'s'],['trail','光尾长度',0,2,.01,'×'],
    ...(cup?[['ripple','涟漪强度',0,2,.01,'×']]:[])
  ]);
  sliders('motion','流动与节奏',[
    ['ignite','点火时刻',0,c.duration,.01,'s'],['life','流动时长',.2,5,.01,'s'],
    ...(!launch||movableSource?[['sway','摇摆幅度',0,3,.01,'×']]:[]),['gravity','下坠',-1,2,.01,'×'],
    ['angle','方向',-180,180,1,'°'],['spread','角度范围',1,360,1,'°'],
    ...(c.mode==='burst'||launch?[['period',launch?'轮次间隔':'绽放间隔',.3,Math.max(6,c.duration),.01,'s']]:[])
  ]);
  sliders('look','插画质感',[
    ...(cup?[['twilight','暮色强度',0,.85,.01,'×']]:[]),
    ['grain','颗粒强度',0,2,.01,'×'],['grainSize','颗粒大小',1,5,.1,'px'],
    ['fiber','纸纹强度',0,2,.01,'×'],['glow','柔光强度',0,1.8,.01,'×']
  ]);
  const position=e=>{
    if(busy||!e.isPrimary)return;
    const box=canvas.getBoundingClientRect();
    const clip=n=>Math.round(1000*Math.min(1,Math.max(0,n)))/1000;
    const scale=Math.min(c.width,c.height)/1000;
    const source=movableSource&&e.shiftKey;
    const [dx,dy]=launch&&!source?[0,0]:tip(frame/c.fps,{...c,x:0,y:0},c.width/scale,c.height/scale);
    change(source?'launchX':'x',clip((e.clientX-box.left)/box.width-dx*scale/c.width));
    change(source?'launchY':'y',clip((e.clientY-box.top)/box.height-dy*scale/c.height));
    bindings.forEach(sync=>sync());
  };
  canvas.onpointerdown=e=>{
    if(busy||e.button!==0)return;
    play(false);canvas.setPointerCapture(e.pointerId);position(e);
  };
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))position(e)};
  if(c.scene==='photo'||c.scene==='launch'){
    const input=document.createElement('input');
    input.type='file';input.accept='image/jpeg,image/png,image/webp';
    const note=document.createElement('div');note.className='dragNote';
    note.textContent='本地预览 · 选择照片替换背景，居中裁切';
    $('fire').prepend(input,note);
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;
      const url=URL.createObjectURL(file);
      try{
        play(false);media.photo=await decode(url);
        delete media.front;
        note.textContent='仅本次预览和网页导出有效，配置不含照片。';
        draw();
      }catch{note.textContent='图片无法读取，请换一张'}
      finally{URL.revokeObjectURL(url)}
    };
  }
  if(!window.DREAM_MEDIA?.photo&&!c.background)palette('look','暮色',{sky:'天顶',dusk:'远空'});
  if(c.background&&!window.artwork?.behind)palette('look','底色',{background:'背景'});
  choices('look','画布预设',styles,k=>styles[k]);
}
function choices(tab,title,options,values){
  const box=section(tab,title);
  for(const key of Object.keys(options)){
    const button=document.createElement('button');
    button.textContent=key;
    button.onclick=()=>{
      for(const [name,x] of Object.entries(values(key)))change(name,x);
      bindings.forEach(fn=>fn());
    };
    box.append(button);
  }
}
choices('fire','烟花色板',palettes,tones);
function palette(tab,name,labels){
 const colors=document.createElement('div');
 colors.className='colors';
 section(tab,name).append(colors);
 for(const [key,title] of Object.entries(labels)){
  const label=document.createElement('label'),input=document.createElement('input');
  input.type='color';input.value=c[key];input.id=key;
  input.oninput=()=>change(key,input.value);
  label.append(input,title);colors.append(label);
  bindings.push(()=>input.value=c[key]);
 }
}
if(apple)palette('look','调色板',{blush:'果红',peach:'蜜桃',ice:'冰蓝',mint:'天光',jade:'底色'});
palette('fire','烟花配色',{sun:'奶黄',aqua:'湖蓝',coral:'珊瑚',violet:'藤紫'});
$('resetAll').onclick=()=>{
  for(const k of Object.keys(overrides))change(k,base[k]);
  bindings.forEach(fn=>fn());
};
const copyButton=$('copyConfig');
const copyLabel=copyButton.querySelector('span');
let copyTimer;
copyButton.onclick=async()=>{
  const script='window.DREAM = '+JSON.stringify(c,null,2)+';\n';
  clearTimeout(copyTimer);
  copyButton.classList.remove('copied');
  copyLabel.textContent='复制配置';
  try{
    await navigator.clipboard.writeText(script);
    copyButton.classList.add('copied');
    copyLabel.textContent='已复制';
    copyTimer=setTimeout(()=>{
      copyButton.classList.remove('copied');
      copyLabel.textContent='复制配置';
    },1800);
  }catch{
    const field=$('configText');
    field.value=script;
    $('copyDialog').showModal();
    field.focus();
    field.select();
  }
};
$('png').onclick=async()=>{
  play(false);
  const name=filename(frame);
  download(await png(canvas),name);
};
const zipLabel=$('zip').querySelector('span');
$('zip').onclick=async()=>{
  if(busy){cancel=true;return}
  play(false);
  const old=frame;
  busy=true;cancel=false;
  $('result').hidden=true;
  const disable=state=>document.querySelectorAll('button:not(#zip),input').forEach(el=>el.disabled=state);
  disable(true);
  try {
    await sequence(canvas,total,i=>{
      draw(i);zipLabel.textContent='取消 · '+(i+1)+' / '+total;
    },()=>cancel);
    $('result').textContent='已导出 '+total+' 帧 PNG';
  } catch(e){
    $('result').textContent=e.name==='AbortError'?'已取消导出':'导出失败 · '+e.message;
  } finally {
    $('result').hidden=false;
    busy=false;disable(false);zipLabel.textContent='导出 PNG 序列';draw(old);
  }
};
async function decode(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
async function boot(){
  for(const [k,src] of Object.entries(window.DREAM_MEDIA||{}))media[k]=await decode(src);
  status();
  draw(peak());
  window.studio={total,fps:c.fps,draw,canvas};
}
boot().catch(e=>{$('error').hidden=false;$('error').textContent=e.message;throw e});
