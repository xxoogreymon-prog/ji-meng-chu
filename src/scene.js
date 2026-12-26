import {makeCanvas} from './canvas';
import * as T from 'three';
import {launchTable,MAX_RAYS,HISTORY} from './launches.mjs';
import {orbit} from './orbit';
import {toss} from './toss';
import * as paint from './paint';
import { makeGlints } from './glints';
import { makeFlyby } from './flyby';
import { makeStars } from './stars';

const {sin,cos,exp,PI}=Math, V=(...p)=>new T.Vector3(...p);
function surface(nx,ny,fn) {
  const g=new T.PlaneGeometry(1,1,nx,ny);
  const {position:p,uv}=g.attributes;
  for(let i=0;i<p.count;i++){
    const a=fn(uv.getX(i),uv.getY(i));
    p.setXYZ(i,a.x,a.y,a.z);
  }
  g.computeVertexNormals();
  return g;
}
function profile(u,v,amount=1){
  const a=2*PI*u, b=PI*v, h=cos(b), s=sin(b);
  // 先建立平滑基形，在不同位置单独调整肩部、腹部和果底，保持梗洼中心固定。
  const r=s*(1+.122*h+.043*h*h);
  const y=.977*h-.385*exp(-15*(1-h))+.175*exp(-23*(1+h));
  const x=r*sin(a), z=r*cos(a);
  if(!amount)return V(x,y,z);
  const bump=(cx,cy,cz,w)=>exp(-((x-cx)**2+(y-cy)**2+(z-cz)**2)/(w*w));
  const left=bump(-.58,.84,.08,.48), right=bump(.54,.81,.18,.5);
  const cheek=bump(.9,.12,-.03,.59), base=bump(-.37,-.84,.1,.41);
  const scale=1+amount*(.034*cheek-.027*right+.018*left-.022*bump(-.93,-.19,.16,.34));
  const shift=amount*(.038*(h-1)*h-.025*s*s);
  return V(x*scale+shift,
    y+amount*(.057*left-.031*right-.04*base+.016*bump(.48,-.81,.24,.44))*s,
    z*scale+amount*.018*s*s*h);
}
function makeApple(group,material) {
  function add(geometry,mat,obj=group) {
    const mesh=new T.Mesh(geometry,mat);
    obj.add(mesh);
    return mesh;
  }
  // 由上往下生成经线，翻转参数确保法线朝外
  const fruitMesh=amount=>surface(256,180,(u,v)=>profile(u,1-v,amount));
  const smooth=fruitMesh(0), natural=fruitMesh(1);
  // 模板缓冲只标记可见的果皮。果柄遮住的像素在深度测试通过时写回 0。
  const mask={stencilWrite:true,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp};
  const body=add(natural.clone(),material(paint.flesh,{vertexShader:paint.fruitVertex,...mask,stencilRef:1}));
  const progress=new T.BufferAttribute(new Float32Array(body.geometry.attributes.position.count),1);
  body.geometry.setAttribute('pathProgress',progress);
  // 网格每一列都是一条独立经线，按弧长重新参数化，防止经过凹陷时突然加速。
  function measurePaths(){
    const points=body.geometry.attributes.position;
    const stride=body.geometry.parameters.widthSegments+1;
    const prev=V(),cur=V();
    for(let x=0;x<stride;x++){
      let distance=0;
      prev.fromBufferAttribute(points,x);
      for(let i=x+stride;i<points.count;i+=stride){
        cur.fromBufferAttribute(points,i);
        distance+=cur.distanceTo(prev);
        progress.setX(i,distance);
        prev.copy(cur);
      }
      for(let i=x;i<points.count;i+=stride)progress.setX(i,progress.getX(i)/distance);
    }
    progress.needsUpdate=true;
  }
  measurePaths();
  let lastAmount=1;
  function shape(amount){
    if(amount===lastAmount)return;
    lastAmount=amount;
    const positions=body.geometry.attributes.position;
    const a=smooth.attributes.position.array, b=natural.attributes.position.array;
    for(let i=0;i<a.length;i++)positions.array[i]=a[i]+amount*(b[i]-a[i]);
    positions.needsUpdate=true;
    body.geometry.computeVertexNormals();
    body.geometry.computeBoundingSphere();
    measurePaths();
  }
  const path=new T.CubicBezierCurve3(V(0,.56,0),V(.061,.812,.012),V(-.045,1.156,0),V(-.195,1.201,.008));
  const stem=material(paint.twig,{...mask,stencilRef:0});
  const branch=new T.TubeGeometry(path,80,.026,24,false);
  const {position,uv}=branch.attributes;
  const centerLine=new Float32Array(position.array.length);
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),angle=uv.getY(i)*PI*2;
    const p=path.getPointAt(u);
    p.toArray(centerLine,3*i);
    const width=1-.37*u+.115*cos(6*u)+.034*sin(angle*3+u*4);
    const point=V().fromBufferAttribute(position,i).sub(p).multiplyScalar(width).add(p);
    position.setXYZ(i,point.x,point.y,point.z);
  }
  branch.computeVertexNormals();
  add(branch,stem);
  const tip=add(new T.SphereGeometry(.019,24,20),stem);
  tip.position.copy(path.v3);
  const bow=new T.Group();
  group.add(bow);
  bow.position.copy(path.getPoint(.47));
  bow.rotation.set(.04,-.08,-.044);
  const silk=material(paint.silk,{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:false});
  const knot=add(new T.SphereGeometry(.065,28,18),material('void main(){gl_FragColor=vec4(1.,.987,.90,.97);}',{transparent:true}),bow);
  knot.scale.set(.85,1.16,.91);
  knot.position.z=.05;
  knot.renderOrder=5;
  const ribbons=[];
  for(const side of [-1,1]){
    const loop=(u,v)=>{
      const b=u*PI, s=sin(b), w=v*2-1;
      let x=.58*s+.084*sin(b*2)+w*.122*s*sin(b*2-.34)-.031*s*w*w+.055*s*cos(w*3.9);
      let y=(side===1?.188:.138)*s+.098*sin(b*2)+w*(.018+.207*s**1.36);
      let z=-.203*sin(2*b)*s+.055*cos(w*4+b*2)*s+.02;
      return V(side*x,y,z);
    };
    const ribbon=add(surface(96,32,loop),silk,bow);
    ribbon.renderOrder=3;
    ribbons.push(loop);
  }
  const root=V(0,.592,0), original=position.array.slice(), tie=bow.position.clone();
  let length=1;
  function setStemLength(factor){
    if(factor===length)return;
    length=factor;
    // 只缩放各截面的圆心，保持果柄粗细与末端半径。
    for(let i=0;i<position.count;i++){
      const j=i*3;
      position.setXYZ(i,original[j]+(factor-1)*centerLine[j],
        original[j+1]+(factor-1)*(centerLine[j+1]-root.y),
        original[j+2]+(factor-1)*centerLine[j+2]);
    }
    position.needsUpdate=true;
    branch.computeVertexNormals();
    branch.computeBoundingSphere();
    tip.position.lerpVectors(root,path.v3,factor);
    bow.position.lerpVectors(root,tie,factor);
  }
  return {body,bow,ribbons,shape,setStemLength};
}
export function makeScene(canvas,config){
  const {width:W,height:H}=config;
  const {renderer,U,mat,quad,random,image,finishFrame}=makeCanvas(canvas,config);
  const camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,5000);
  camera.position.z=2200;
  const table=launchTable();
  U.launches={value:new T.DataTexture(table.data,MAX_RAYS,HISTORY,T.RGFormat,T.FloatType)};
  const fireKeys=['ignite','rays','ribbonWidth','fireLight','inkLight'];
  for(const key of fireKeys)U[key]={value:config[key]};
  const colors=['mint','jade','peach','blush','ice','sun','aqua','coral','violet'];
  for(const key of colors)U[key]={value:new T.Color()};
  const scene=new T.Scene(), apple=new T.Group();

  const bg=new T.Mesh(quad,mat(paint.sky,{depthTest:false,depthWrite:false},paint.screen));
  bg.frustumCulled=false; bg.renderOrder=-5;
  scene.add(bg,apple);
  const shapes=makeApple(apple,mat);
  const glints=makeGlints(apple,shapes.body.geometry);
  // 远景独立于近景推镜，避免视角变化时星点穿过果皮。
  const sky=new T.Group();
  scene.add(camera);
  const flyby=makeFlyby(camera,apple);
  camera.add(sky);
  sky.position.z=-2200;
  const stars=makeStars(sky,shapes,random,config);
  function render(t,c){
    U.t.value=t;
    table.update(t,c);
    U.launches.value.needsUpdate=true;
    for(const key of fireKeys)U[key].value=c[key];
    for(const key of ['grain','grainSize','fiber','glow','skin','bounce','bow'])U[key].value=c[key];
    for(const key of colors)U[key].value.setHex(parseInt(c[key].slice(1),16),T.LinearSRGBColorSpace);
    toss(apple,t,c);
    apple.scale.setScalar(c.size*372);
    shapes.shape(c.asymmetry);
    shapes.setStemLength(c.stemLength);
    shapes.bow.visible=c.bow>.01;
    const screen=orbit(camera,apple,t,c);
    sky.scale.set(1/camera.zoom,1/camera.zoom,1);
    U.center.value.set(.5+.5*screen.x,(.5+.5*screen.y)*H/W);
    stars(t,c,camera.zoom);
    glints(t,c,camera);
    flyby(t,c);
    renderer.setRenderTarget(image);
    renderer.render(scene,camera);
    finishFrame(c);
  }
  return render;
}
