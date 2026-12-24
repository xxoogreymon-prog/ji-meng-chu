import * as T from 'three';

// 所有星芒共用同一枚四角形，透明边缘只做抗锯齿，柔光由全画面后处理提供。
const vertexShader=`
attribute vec3 anchor,tint;
attribute vec2 params;
attribute float alpha;
uniform float unit;
varying vec2 v;
varying vec4 color;
void main(){
  vec4 p=modelViewMatrix*vec4(anchor,1.);
  float a=params.y;
  p.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*params.x*unit;
  gl_Position=projectionMatrix*p;
  v=uv*2.-1.;
  color=vec4(tint,alpha);
}`;
export const starShape=`
float fourPoint(vec2 v,float softness){
  // 上下芒约为左右芒的两倍，四条双曲线从饱满的星心收至针尖。
  vec2 q=abs(v)/vec2(.51,.97);
  float d=q.x*q.y-.053*(1.-q.x)*(1.-q.y);
  float edge=max(.65*fwidth(d),.001)+softness;
  return (1.-smoothstep(-edge,edge,d))*(1.-smoothstep(.71,1.,max(q.x,q.y)));
}`;
const fragmentShader=`
varying vec2 v;
varying vec4 color;
${starShape}
void main(){
  gl_FragColor=vec4(color.rgb,color.a*fourPoint(v,0.));
}`;

export function batch(parent,stars,order,shape=fragmentShader){
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  geometry.instanceCount=stars.length;
  function attribute(name,n,values){
    const a=new T.InstancedBufferAttribute(new Float32Array(values),n);
    geometry.setAttribute(name,a);
    return a;
  }
  const anchor=attribute('anchor',3,stars.flatMap(s=>s.pos));
  const tint=attribute('tint',3,stars.flatMap(s=>s.tint));
  const params=attribute('params',2,stars.flatMap(s=>[s.size,s.angle]));
  const alpha=attribute('alpha',1,stars.length);
  const unit={value:1};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader:shape,transparent:true,depthWrite:false,uniforms:{unit}});
  const points=new T.Mesh(geometry,material);
  points.frustumCulled=false;
  points.renderOrder=order;
  parent.add(points);
  return {alpha,params,unit,points,anchor,tint};
}

export function makeStars(scene,{bow,ribbons},random,config){
  const white=[1,1,1], yellow=[1,.94,.62];
  const sky=[],lace=[];
  // 预先排好闪烁时间和位置，拖动时间轴或逐帧渲染时，相同帧的星空一致。
  // 前景构图和总时长调整时，开场星点保持不变。
  const next=[];
  function schedule(until){
   for(let slot=0;slot<44;slot++){
    let start=next[slot]??-random()*1.8;
    while(start<until){
      const life=1.05+random()*.86;
      const size=43+random()**1.6*76;
      const margin=size*.5+8;
      // 从随机候选点中选与同一时间亮起的星间距较大的位置。
      let x,y,best=-Infinity;
      const neighbors=sky.filter(s=>start<s.start+s.life && s.start<start+life);
      for(let attempt=0;attempt<9;attempt++){
        const px=(random()-.5)*(config.width-2*margin);
        const py=(random()-.5)*(config.height-2*margin);
        let score=Math.min(config.width*.5-Math.abs(px),config.height*.5-Math.abs(py))*2;
        for(const s of neighbors){
          const gap=Math.abs(start+life*.5-s.start-s.life*.5);
          score=Math.min(score,Math.hypot(px-s.pos[0],py-s.pos[1])-.4*(size+s.size)+gap*85);
        }
        if(score>best){best=score;x=px;y=py}
      }
      sky.push({slot,start,life,size,pos:[x,y,-850],tint:random()<.51?white:yellow,angle:(random()-.5)*.045});
      start+=life+.08+random()*.42;
    }
    next[slot]=start;
   }
  }
  schedule(Math.min(3.6,config.duration));
  schedule(config.duration);
  for(const loop of ribbons){
    for(const [u,w,size] of [[.78,.68,71],[.60,.39,54],[.70,.43,29],[.82,.26,30],[.54,.72,23],[.61,.8,38],[.73,.80,15]]){
      const p=loop(u,w);p.z+=.012;
      lace.push({pos:p.toArray(),size:size*.6,tint:white,angle:-.17,phase:random()*6.28});
    }
  }
  const bg=batch(scene,sky,0), silk=batch(bow,lace,6);
  return (t,c,zoom)=>{
    bg.unit.value=1/zoom;
    bg.points.visible=c.sparkle>0;
    sky.forEach(({slot,start,life,size},i)=>{
      const u=(t-start)/life;
      const pulse=slot<c.starCount && u>0 && u<1 ? Math.sin(Math.PI*u)**2 : 0;
      bg.alpha.setX(i,Math.min(1,pulse*c.sparkle*1.22));
      bg.params.setX(i,size*1.48*(.55+.45*pulse));
    });
    bg.alpha.needsUpdate=bg.params.needsUpdate=true;
    silk.unit.value=c.size;
    lace.forEach(({phase},i)=>silk.alpha.setX(i,(.79+.205*Math.sin(t*2.95+phase))*c.bow));
    silk.alpha.needsUpdate=true;
  };
}
