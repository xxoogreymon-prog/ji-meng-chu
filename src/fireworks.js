import {HISTORY} from './launches.mjs';
// 每束烟花沿固定的经线流动，用归一化的果面弧长控制进度。
// 以时间求解烟花头部和尾迹，任意次序渲染同一帧的效果相同。
export const fireUniforms=`
uniform float ignite,rays,ribbonWidth,fireLight,inkLight;
uniform vec3 sun,aqua,coral,violet;
`;
export const fireShader=`
uniform highp sampler2D launches;
varying float distanceAlong;
vec3 sparkColor(float id){
  if(id<.22)return aqua;
  if(id<.40)return coral;
  if(id<.57)return violet;
  if(id<.79)return sun;
  return vec3(1.,.774,.63);
}

vec3 bloomOnSkin(vec3 base,vec2 uv,vec3 pos,float graininess){
  float age=t-ignite;
  if(age<-.36)return base;
  float p=1.-uv.y;
  float r=length(pos.xz);
  float pulse=.38;
  float alive=smoothstep(-.36,.12,age);
  float power=alive*fireLight;
  float dist=p+.032*graininess;
  float warmth=1.-smoothstep(.005,.107+.031*pulse,dist);
  vec3 c=mix(base,vec3(1.,.78,.735),.105*power);
  vec3 ivory=vec3(1.,.982,.886);
  float tipMask=smoothstep(.003,.031,min(p,1.-p));
  float dust=0.;
  float radiance=0.;
  float count=floor(rays+.5);
  // 宽度以原来 56 条轨迹时的角距为单位，密度只决定中心线位置。
  float spacing=56./count;
  float center=fract(uv.x)*count-.5;
  float aa=clamp(fwidth(uv.x)*56.*.65,.002,.05);
  // 只遍历笔触和柔边能覆盖此处的经线。跨过 UV 接缝时环绕取样。
  float reach=max(.50,2.*(.105*ribbonWidth*2.+.015))/spacing;
  int first=int(ceil(center-reach));
  int last=int(floor(center+reach));
  vec3 washSum=vec3(0.),inkSum=vec3(0.);
  float washWeight=0.,inkWeight=0.;
  float washClear=1.,inkClear=1.,whiteClear=1.;
  vec3 glowSum=vec3(0.);
  for(int k=first;k<=last;k++){
    float id=mod(float(k),count);
    float offset=(center-float(k))*spacing;
    float side=abs(offset);
    // 发射表从新到旧排列，同一经线上的 lag 递增。
    for(int j=0;j<${HISTORY};j++){
      vec2 entry=texelFetch(launches,ivec2(int(id),j),0).rg;
      float lead=entry.x;
      float lag=lead-distanceAlong;
      if(lead<0. || lag>.54)break;
      if(lag<-.018)continue;
      vec4 a=texture2D(paper,(vec2(id,entry.y)+vec2(67.5,91.5))/512.);
      vec4 b=texture2D(paper,(vec2(id,entry.y)+vec2(218.5,34.5))/512.);
      float trail=.32+.21*a.w;
      float fade=(1.-smoothstep(.075,trail,max(lag,0.)))*smoothstep(-.009,.005,lag);
      float arc=tipMask*alive*smoothstep(.0,.035,lead);
      float life=arc*fade;
      float taper=.36+.64*sqrt(fade);
      float width=(.029+.076*b.x)*ribbonWidth*taper;
      float line=1.-smoothstep(width*.48,width+aa,side);
      float d=side/(width*2.+.015);
      float edge=1.-smoothstep(1.35,2.,d);
      float haze=exp(-d*d)*edge;
      float brush=smoothstep(.08,.82,haze+graininess*.86)*edge;
      float tip=length(vec2(offset/(width*1.24),lag/(.003+.008*b.x)));
      float bead=1.-smoothstep(.45,1.13,tip);
      vec3 pigment=sparkColor(a.z);
      float washAlpha=clamp(life*brush*.39,0.,1.);
      float inkAlpha=clamp((line*life*.92+bead*arc*.88)*(.92+.08*b.w),0.,1.);
      washSum+=mix(pigment,sun,.25)*washAlpha;
      washWeight+=washAlpha;
      washClear*=1.-washAlpha;
      inkSum+=pigment*inkAlpha;
      inkWeight+=inkAlpha;
      inkClear*=1.-inkAlpha;
      // 奶白笔锋单独叠在颜料上，避免被邻近的宽色带盖住。
      float thin=abs(offset-(.11+.13*b.z)*(b.w>.5?1.:-1.));
      float wick=1.-smoothstep(.005,.016*ribbonWidth+aa,thin);
      float dash=smoothstep(-.14,.55,sin(105.*lag+6.28*b.x));
      float thread=abs(offset+.32);
      float filament=(1.-smoothstep(.002,.008+aa,thread))*smoothstep(.1,.87,cos(lag*44.+b.y*12.));
      whiteClear*=(1.-clamp(.84*filament*life,0.,1.))*(1.-clamp(wick*dash*life,0.,1.));
      float headGlow=exp(-tip*tip*.09)*edge;
      glowSum+=arc*headGlow*vec3(.09,.076,.031);
      radiance+=life*haze*.023+arc*bead*.12;
      dust=max(dust,arc*exp(-abs(lag)*11.)*(1.-smoothstep(.24,.50,side)));
    }
  }
  // 累积透明度，按颜料覆盖量混色，交界处不因遍历顺序发生跳色。
  c=mix(c,washSum*inkLight/max(washWeight,.00001),1.-washClear);
  c=mix(c,inkSum*inkLight/max(inkWeight,.00001),1.-inkClear);
  c=mix(c,ivory*inkLight,1.-whiteClear);
  // 果皮上的金色花粉随波前亮起，不随镜头滑移。
  vec2 cell=uv*vec2(202.,116.);
  vec4 bits=texture2D(paper,(floor(cell)+.5)/512.);
  vec2 delta=(fract(cell)-.19-bits.xy*.62)*vec2(max(.25,r),.84);
  float dotMask=1.-smoothstep(.012,.058+.139*bits.w,length(delta));
  float speck=dotMask*step(.65,bits.z)*(.6+.4*sin(t*14.+bits.x*52.));
  c=mix(c,mix(sun,ivory,bits.w)*inkLight,clamp(speck*(dust*2.94+warmth*alive)*tipMask,0.,1.));
  c=mix(c,mix(sun,ivory,.21+pulse*.26),clamp(warmth*power*(.39+.15*pulse),0.,.72));
  vec3 light=fireLight*(glowSum+vec3(1.,.78,.47)*(radiance+.021*alive*warmth));
  return c+max(vec3(0.),1.-c)*(1.-exp(-2.*light));
}
`;
