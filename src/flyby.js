import * as T from 'three';
import {starShape} from './stars';

// 每束光由一条渐细光尾和一枚可选的四角星组成。坐标在相机空间，
// xy 以输出像素为单位，z 保留真实深度，刚升起时仍能被果柄遮挡。
const vertexShader=`
attribute vec3 head,tail,tint;
attribute vec4 style;
uniform float sourceZ;
varying vec2 v;
varying vec4 color;
varying float star,blur;
void main(){
  v=position.xy;
  star=position.z;
  color=vec4(tint,style.w);
  blur=smoothstep(.67,.92,1.-head.z/sourceZ);
  vec3 p;
  if(star>.5){
    float a=style.z;
    p=head;
    p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*v*style.x;
  }else{
    float f=(v.y+1.)*.5;
    vec2 delta=head.xy-tail.xy;
    vec2 side=vec2(delta.y,-delta.x)/max(.001,length(delta));
    p=mix(tail,head,f);
    p.xy+=side*v.x*style.y*mix(.14,1.,f);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

const fragmentShader=`
uniform float flyLight,inkLight,fireLight;
varying vec2 v;
varying vec4 color;
varying float star,blur;
${starShape}
void main(){
  vec3 ink=color.rgb;
  float a;
  if(star>.5){
    float glow=exp(-dot(v,v)*7.);
    a=fourPoint(v,.048*blur)+.23*glow*fireLight;
    ink=mix(ink,vec3(1.,1.,.97),.8*glow);
  }else{
    float f=(v.y+1.)*.5;
    float core=1.-smoothstep(.09,.32+.22*blur,abs(v.x));
    float mist=exp(-5.*v.x*v.x);
    a=(.85*core+.54*mist*fireLight)*pow(f,.85)*(1.-smoothstep(.965,1.,f));
    ink=mix(ink,vec3(1.,1.,.95),core*(.33+.59*f));
  }
  gl_FragColor=vec4(ink*inkLight*flyLight,clamp(a*color.a,0.,1.));
}`;

function plan(c){
  const events=[];
  let seed=(c.seed^0x95e2)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<c.flyRate*(c.duration-c.ignite);i++){
    const start=c.ignite+(i+.65*rand())/c.flyRate;
    const angle=i*2.399963+1.4*rand();
    // 小横向速度的光束从镜头正前方掠过，其余从画幅四周飞出。
    const speed=48+225*rand();
    events.push({start,life:.8+.38*rand(),x:Math.cos(angle)*speed,y:Math.sin(angle)*speed,
      size:.68+.7*rand(),tilt:rand()-.5,kind:rand(),tone:rand(),span:.105+.13*rand()});
  }
  return events;
}

export function makeFlyby(camera,apple){
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0,
    -1,-1,1, 1,-1,1, 1,1,1, -1,1,1
  ],3));
  geo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const attr=(name,n)=>{
    // 最高 48 束/秒，最长 2.4 秒，含每束飞行时长的随机差异。
    const a=new T.InstancedBufferAttribute(new Float32Array(144*n),n);
    geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
    return a;
  };
  const head=attr('head',3),tail=attr('tail',3),tint=attr('tint',3),style=attr('style',4);
  const sourceZ={value:-2200};
  const uniforms={sourceZ,flyLight:{value:1},inkLight:{value:1},fireLight:{value:1}};
  const mat=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=8;
  camera.add(mesh);
  const origin=new T.Vector3(),active=[];
  let key,events;
  return (t,c)=>{
    mesh.visible=t>c.ignite && c.flyRate>0;
    if(!mesh.visible)return;
    for(const key of ['flyLight','inkLight','fireLight'])uniforms[key].value=c[key];
    const next=[c.seed,c.ignite,c.duration,c.flyRate].join('/');
    if(key!==next){events=plan(c);key=next}
    apple.localToWorld(origin.set(0,.592,0)).applyMatrix4(camera.matrixWorldInverse);
    sourceZ.value=origin.z;
    origin.x*=camera.zoom;
    origin.y*=camera.zoom;
    mesh.scale.set(1/camera.zoom,1/camera.zoom,1);
    active.length=0;
    for(const e of events){
      if(e.start>=t)break;
      e.p=(t-e.start)/(c.flyTime*e.life);
      if(e.p<1)active.push(e);
    }
    active.sort((a,b)=>a.p-b.p);
    // 只给离开苹果的光束按深度放大。光尾取更早时刻的位置，
    // 距离镜头越近，星芒越大，等时光尾越长，正交相机保持不变。
    function point(buffer,i,e,p){
      const depth=1-.92*p;
      buffer.setXYZ(i,origin.x+e.x*p/depth,origin.y+e.y*p/depth,origin.z*depth);
    }
    active.forEach((e,i)=>{
      const p=e.p,star=e.kind<c.flyStars;
      point(head,i,e,p);
      point(tail,i,e,Math.max(0,p-e.span*c.flyTrail));
      const size=e.size*(1+(c.flySize-1)*p)/(1-.92*p);
      const alpha=T.MathUtils.smoothstep(p,.1,.43)*(1-T.MathUtils.smoothstep(p,.85,1));
      style.setXYZW(i,star?(36+52*p*p)*size:0,(star?7:12)*size,e.tilt*(.32+.56*p),alpha);
      const rgb=e.tone<.42?[1,1,.95]:e.tone<.72?[1,.91,.48]:e.tone<.88?[.52,.95,1]:[1,.63,.82];
      tint.setXYZ(i,...rgb);
    });
    geo.instanceCount=active.length;
    for(const a of [head,tail,tint,style])a.needsUpdate=true;
  };
}
