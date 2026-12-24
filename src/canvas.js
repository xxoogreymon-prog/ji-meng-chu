import * as T from 'three';
import * as paint from './paint';

export function makeCanvas(canvas,config){
  const {width:W,height:H}=config;
  const renderer=new T.WebGLRenderer({canvas,alpha:!!config.transparent,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.setSize(W,H,false);
  let seed=config.seed;
  function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
  const paper=new T.DataTexture(Uint8Array.from({length:512*512*4},()=>random()*256),512,512);
  paper.wrapS=paper.wrapT=T.RepeatWrapping;
  paper.magFilter=paper.minFilter=T.LinearFilter;
  paper.needsUpdate=true;
  const U={};
  for(const [k,value] of Object.entries({paper,resolution:new T.Vector2(W,H),center:new T.Vector2(),delta:new T.Vector2(),t:0,grain:1,grainSize:1,fiber:1,skin:1,bounce:.28,glow:1,bow:1,src:null,nearFog:null,farFog:null})){
    U[k]={value};
  }
  function mat(fragmentShader,opts={},vertexShader=paint.mesh){
    return new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader,...opts});
  }
  const quad=new T.PlaneGeometry(2,2);
  const camera=new T.Camera();
  const target=(div)=>new T.WebGLRenderTarget(Math.round(W/div),Math.round(H/div),{depthBuffer:div===1,stencilBuffer:div===1});
  const image=target(1), bl1=target(2), bl2=target(2), bl3=target(8), bl4=target(8);
  U.nearFog.value=bl2.texture; U.farFog.value=bl4.texture;
  const blur=mat(paint.blur,{depthTest:false,depthWrite:false},paint.screen);
  const finish=mat((config.transparent?'#define DREAM_ALPHA\n':'')+paint.finish,{depthTest:false,depthWrite:false},paint.screen);
  const pass=new T.Mesh(quad,blur);
  pass.frustumCulled=false;
  function paintPass(src,out,x,y,material=blur){
    U.src.value=src.texture;
    U.delta.value.set(x/W,y/H);
    pass.material=material;
    renderer.setRenderTarget(out);
    renderer.render(pass,camera);
  }
  function finishFrame(c){
    for(const key of ['grain','grainSize','fiber','glow'])U[key].value=c[key];
    paintPass(image,bl1,2.2,0);
    paintPass(bl1,bl2,0,2.2);
    paintPass(bl2,bl3,12,0);
    paintPass(bl3,bl4,0,12);
    paintPass(image,null,0,0,finish);
  }
  return {renderer, U, mat, quad, random, image, finishFrame};
}

export function makeIllustration(canvas,config,draw){
  const {renderer, U, mat, quad, image, finishFrame}=makeCanvas(canvas,config);
  const layer=document.createElement('canvas');
  layer.width=config.width;
  layer.height=config.height;
  // Use a raster backing store for repeatable gradient and stroke antialiasing.
  const ctx=layer.getContext('2d',{willReadFrequently:true});
  const sheet=new T.CanvasTexture(layer);
  sheet.premultiplyAlpha=true;
  sheet.generateMipmaps=false;
  sheet.minFilter=T.LinearFilter;
  const copy=new T.Mesh(quad,mat('varying vec2 v;uniform sampler2D src;void main(){gl_FragColor=texture2D(src,v);}',{},paint.screen));
  copy.frustumCulled=false;
  const camera=new T.Camera();
  return (t,c)=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,layer.width,layer.height);
    ctx.save();
    draw(ctx,t,c);
    ctx.restore();
    sheet.needsUpdate=true;
    U.src.value=sheet;
    renderer.setRenderTarget(image);
    renderer.render(copy,camera);
    finishFrame(c);
  };
}
