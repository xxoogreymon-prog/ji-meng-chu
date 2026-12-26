import * as T from 'three';
import {batch,starShape} from './stars';
import {orbitStart} from './orbit';

// 在与烟花完全相同的经线上单独排程。避免连续点亮相邻方位，保留少许随机时间差。
function plan(c,rate,salt){
  if(!rate)return [];
  let state=(c.seed^salt)>>>0;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const events=[], recent=[];
  for(let i=0;;i++){
    const start=c.ignite+(i+(.6*random()+.2))/rate;
    if(start>=c.duration)break;
    const available=[];
    for(let j=0;j<c.rays;j++)if(!recent.includes(j))available.push(j);
    const lane=available[Math.floor(random()*available.length)];
    recent.push(lane);
    if(recent.length>Math.floor(.62*c.rays))recent.shift();
    events.push({start,u:(lane+.5)/c.rays,size:.71+random()*.68,phase:random()*6.28,
      tone:random(),kind:random()});
  }
  return events;
}

// 反查着色器使用的弧长属性，两列之间插值以适配不对称的苹果。
function sampler(mesh){
  const {position,normal,pathProgress}=mesh.attributes;
  const {widthSegments:w,heightSegments:h}=mesh.parameters;
  const stride=w+1, tmp=new T.Vector3();
  function column(x,p,a,n){
    let low=0,high=h;
    while(high-low>1){
      const mid=(low+high)>>1;
      if(pathProgress.getX(x+mid*stride)<p)low=mid;else high=mid;
    }
    const i=x+low*stride,j=i+stride;
    const f=(p-pathProgress.getX(i))/(pathProgress.getX(j)-pathProgress.getX(i));
    a.fromBufferAttribute(position,i).lerp(tmp.fromBufferAttribute(position,j),f);
    n.fromBufferAttribute(normal,i).lerp(tmp.fromBufferAttribute(normal,j),f);
  }
  const other=new T.Vector3(),otherNormal=new T.Vector3();
  return (u,p,a,n,side)=>{
    const x=Math.floor(u*w);
    column(x,p,a,n);
    column(x+1,p,other,otherNormal);
    side.subVectors(other,a).normalize();
    a.lerp(other,u*w-x);
    n.lerp(otherNormal,u*w-x).normalize();
  };
}

// 绘制在果皮合成层，使用锚点的朝向判断正反面。星尖不再和梗洼曲面相交。
// 模板测试保留果柄的正确遮挡，并在外轮廓处裁切。
function onSkin(material){
  material.depthTest=false;
  material.stencilWrite=true;
  material.stencilWriteMask=0;
  material.stencilFunc=T.EqualStencilFunc;
  material.stencilRef=1;
}
function spriteLayer(parent,count,order,fragment){
  const layer=batch(parent,Array.from({length:count},()=>({
    pos:[0,0,0],tint:[1,1,1],size:1,angle:0
  })),order,fragment);
  onSkin(layer.points.material);
  return layer;
}

function commitSprites(layer,count){
  layer.points.geometry.instanceCount=count;
  for(const attr of [layer.alpha,layer.anchor,layer.params,layer.tint])attr.needsUpdate=true;
}

// 入场闪光固定在果皮上。用低差异序列铺开星位，增加数量时保留已有位置。
function twinklePlan(seed){
  let state=(seed^0x5dab)>>>0;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const offset=rand();
  return Array.from({length:144},(_,i)=>({
    u:(offset+.754877666*i)%1,p:.18+.64*((.5+.569840291*i)%1),
    phase:rand(),period:.73+rand()*.6,size:.162+.274*rand()**1.15,
    tilt:(rand()-.5)*.35,tint:rand()<.36?[1,.94,.56]:[1,1,.98]
  }));
}
const twinkleShader=`
varying vec2 v;
varying vec4 color;
${starShape}
void main(){
  float glow=exp(-7.*dot(v,v));
  float shape=fourPoint(v,0.);
  vec3 ink=mix(color.rgb,vec3(1.,1.,.95),.55*glow);
  gl_FragColor=vec4(ink,clamp(color.a*(shape+.30*glow),0.,1.));
}`;

const circleShader=`
varying vec2 v;
varying vec4 color;
void main(){
  float r=length(v);
  float aa=clamp(fwidth(r),.025,.24);
  float edge=1.-smoothstep(.77-aa,.77+aa,r);
  float hollow=smoothstep(.54-aa,.54+aa,r);
  gl_FragColor=vec4(color.rgb,abs(color.a)*edge*(color.a<0.?hollow:1.));
}`;
const vertexShader=`
attribute vec3 paint,tint;
varying vec3 v,col;
void main(){
  v=paint;
  col=tint;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader=`
varying vec3 v,col;
void main(){
  float x=abs(v.x);
  float core=1.-smoothstep(.045,.26,x);
  float mist=exp(-5.*x*x);
  vec3 c=mix(vec3(1.,.83,.45),vec3(1.,.995,.925),.22+.78*core)*col;
  float a=.76*core+.48*mist;
  if(v.z>0.){
    // 短线有圆头和轻微的笔锋，不共用长线的渐隐尾迹。
    a=1.-smoothstep(.46,.95,x);
    c=col;
  }
  gl_FragColor=vec4(c,clamp(v.y*a,0.,1.));
}`;
function strips(parent,capacity,steps,order){
  const g=new T.BufferGeometry();
  const make=name=>{
    const a=new T.BufferAttribute(new Float32Array(capacity*(steps+1)*6),3);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  };
  const position=make('position'),paint=make('paint'),tint=make('tint');
  const indices=[];
  for(let i=0;i<capacity;i++){
    for(let j=0;j<steps;j++){
      const k=2*(i*(steps+1)+j);
      indices.push(k,k+1,k+2,k+2,k+1,k+3);
    }
  }
  g.setIndex(indices);
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  onSkin(mat);
  const mesh=new T.Mesh(g,mat);
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  parent.add(mesh);
  return {g,position,paint,tint,steps};
}

const smooth=T.MathUtils.smoothstep;
const colors=[[1,.995,.91],[1,.935,.55],[.69,.984,1],[1,.82,.89]];
function color(tone){
  return colors[tone<.45?0:tone<.73?1:tone<.88?2:3];
}

export function makeGlints(parent,geometry){
  const twinkles=spriteLayer(parent,144,2,twinkleShader);
  const heads=spriteLayer(parent,128,2);
  const tail=strips(parent,128,32,1);
  const dashes=strips(parent,352,12,1);
  const dots=spriteLayer(parent,352,2,circleShader);
  const sample=sampler(geometry);
  const a=new T.Vector3(),n=new T.Vector3(),side=new T.Vector3(),eye=new T.Vector3();
  const inverse=new T.Quaternion();
  let key,stars,marks,beads;
  let twinkleSeed,spots;

  function entrance(t,c){
    // 最后半段推镜逐渐交给烟花，随手调的点火、推镜时间一起变化。
    const end=Math.min(c.ignite+.08,orbitStart(c)+c.pushTime);
    const fade=1-smooth(t,end-Math.min(.58,c.pushTime*.55),end);
    twinkles.points.visible=fade>0 && c.twinkleCount>0 && c.twinkleLight>0;
    if(!twinkles.points.visible)return;
    if(twinkleSeed!==c.seed){spots=twinklePlan(c.seed);twinkleSeed=c.seed}
    twinkles.unit.value=parent.scale.x;
    let count=0;
    for(let i=0;i<Math.min(spots.length,c.twinkleCount);i++){
      const e=spots[i];
      const phase=(e.phase+t*c.twinkleSpeed/e.period)%1;
      // 快速亮起，慢慢收尖，再留一段暗场。
      const pulse=smooth(phase,0,.20)*(1-smooth(phase,.20,.68));
      if(!pulse)continue;
      sample(e.u,e.p,a,n,side);
      const facing=smooth(n.dot(eye),.14,.56);
      if(!facing)continue;
      const strength=Math.sqrt(pulse)*fade*facing;
      const size=e.size*c.twinkleSize*(.24+.76*strength);
      twinkles.anchor.setXYZ(count,a.x,a.y,a.z);
      twinkles.tint.setXYZ(count,...e.tint);
      twinkles.params.setXY(count,size,e.tilt+.1*(phase-.2));
      twinkles.alpha.setX(count,1.6*strength*c.twinkleLight);
      count++;
    }
    commitSprites(twinkles,count);
  }

  function visibility(p){
    const facing=smooth(n.dot(eye),.005,.25);
    // 内洼局部斜率很高，不能把近侧凹面误判成背面。
    const well=1-smooth(p,.10,.17);
    return smooth(p,.008,.055)*smooth(1-p,.004,.05)*Math.max(well,facing);
  }

  function sprites(layer,events,t,c,round){
    let count=0;
    layer.unit.value=parent.scale.x;
    for(const e of events){
      const p=(t-e.start)/c.flowTime;
      if(p<0)break;
      if(p>=1)continue;
      sample(e.u,p,a,n,side);
      const opacity=visibility(p);
      if(!opacity)continue;
      const hollow=round && e.kind<c.ringRatio;
      const pulse=.9+.1*Math.cos(13*t+e.phase);
      const size=round?(hollow?.030:.014)*c.dotSize:.098*c.glintSize;
      const rgb=round?color(e.tone):e.tone<.43?[1,.956,.65]:[1,1,.968];
      layer.anchor.setXYZ(count,a.x,a.y,a.z);
      layer.tint.setXYZ(count,...rgb.map(v=>v*c.inkLight));
      layer.params.setXY(count,size*e.size*pulse*(.48+.52*opacity),.09*Math.sin(e.phase));
      layer.alpha.setX(count,opacity*(hollow?-1:1));
      count++;
    }
    commitSprites(layer,count);
  }

  function strokes(layer,events,t,c,short){
    const {position,paint,tint,steps}=layer;
    let count=0;
    for(const e of events){
      const head=(t-e.start)/c.flowTime;
      if(head<=0)break;
      const span=short?(.014+.026*e.kind)*c.dashLength:c.glintTail/c.flowTime;
      if(!span||head>=1+span)continue;
      const start=Math.min(1,head),end=Math.max(0,head-span);
      const rgb=(short?color(e.tone):[1,1,1]).map(v=>v*c.inkLight);
      for(let j=0;j<=steps;j++){
        const p=start+(end-start)*j/steps;
        sample(e.u,p,a,n,side);
        const f=T.MathUtils.clamp((head-p)/span,0,1);
        const cap=Math.sqrt(Math.max(0,1-(Math.max(0,Math.abs(2*f-1)-.76)/.24)**2));
        const width=e.size*(short?.0046*(1-.34*f)*cap:.017*c.glintSize*(1-.76*f));
        const brightness=visibility(p)*(short?.96:1-f);
        const k=2*(count*(steps+1)+j);
        position.setXYZ(k,a.x-width*side.x,a.y-width*side.y,a.z-width*side.z);
        position.setXYZ(k+1,a.x+width*side.x,a.y+width*side.y,a.z+width*side.z);
        paint.setXYZ(k,-1,brightness,short?1:0);
        paint.setXYZ(k+1,1,brightness,short?1:0);
        tint.setXYZ(k,...rgb);
        tint.setXYZ(k+1,...rgb);
      }
      count++;
    }
    layer.g.setDrawRange(0,count*steps*6);
    position.needsUpdate=paint.needsUpdate=tint.needsUpdate=true;
  }

  return (t,c,camera)=>{
    const next=[c.glintRate,c.dashRate,c.dotRate,c.ignite,c.rays,c.seed,c.duration].join('/');
    if(next!==key){
      stars=plan(c,c.glintRate,0x2711);
      marks=plan(c,c.dashRate,0x3157);
      beads=plan(c,c.dotRate,0x5299);
      key=next;
    }
    eye.set(0,0,1).applyQuaternion(camera.quaternion).applyQuaternion(inverse.copy(parent.quaternion).invert());
    entrance(t,c);
    sprites(heads,stars,t,c,false);
    strokes(tail,stars,t,c,false);
    strokes(dashes,marks,t,c,true);
    sprites(dots,beads,t,c,true);
  };
}
