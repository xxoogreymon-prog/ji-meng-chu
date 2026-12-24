// 颜料在 sRGB 空间混色，渲染目标和自定义材质均不再执行色调映射。
import {fireShader,fireUniforms} from './fireworks';
export const screen = `
varying vec2 v;
void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}
`;
export const common = `
varying vec2 v;
uniform sampler2D paper;
uniform float t,grain,grainSize,glow,skin,bounce;
uniform vec3 jade,mint,blush,peach,ice;
float noise(vec2 p){return texture2D(paper,p/512.).r-.5;}
float wash(vec2 p){
  return noise(p)*.56+noise(p*2.27)*.28+noise(p*5.6)*.16;
}
float mist(vec2 p, vec2 r){
  vec2 q=p/r;return exp(-dot(q,q));
}
`;
export const sky = common + `
uniform vec2 center;
void main(){
  vec2 p=v*vec2(1.,1.33655);
  float n=wash(p*4.+t*.032);
  float dust=noise(p*63.)*.012+noise(p*245.)*.010;
  float u=p.y+.18*p.x+.22*n+dust;
  vec3 col=mix(jade,mint,smoothstep(.03,1.39,u));
  col=mix(col, vec3(.42,.69,.78), .52*mist(p-vec2(.10,.03),vec2(.60,.41)));
  col=mix(col, vec3(1.,.963,.73),.40*mist(p-vec2(.10,1.34),vec2(.56,.36))+.22*mist(p-vec2(.91,.41),vec2(.34,.43)));
  float cloud=p.y-.30*p.x+.32*n+.04*sin(p.x*9.+t*.22)+dust;
  col+=vec3(.062,.05,.034)*(exp(-pow(abs(cloud-.82)*6.,2.))+exp(-pow(abs(cloud-.14)*9.,2.)));
  col+=n*.092+dust*.53;
  vec2 d=p-center;
  col=mix(col, vec3(1.,.808,.833),.51*mist(d-vec2(0.,.045),vec2(.407,.367))*glow);
  col+=vec3(.132,.094,.143)*(.45+.55*bounce)*mist(d+vec2(0.,.185),vec2(.33,.27))*glow;
  gl_FragColor=vec4(col,1.);
}`;
export const mesh = `
varying vec2 v;
varying vec3 N,P;
void main(){
  v=uv;N=normalMatrix*normal;P=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const fruitVertex = `
attribute float pathProgress;
varying float distanceAlong;
varying vec2 v;
varying vec3 N,P;
void main(){
  v=uv;N=normalMatrix*normal;P=position;distanceAlong=pathProgress;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const flesh = common + fireUniforms + fireShader + `
varying vec3 N,P;
void main(){
  // 颜色和笔触固定在果皮经纬上，光影只作轻微平涂。
  float h=P.y, r=length(P.xz);
  float az=v.x*6.2831853;
  vec2 ring=vec2(sin(az),cos(az));
  vec2 local=P.xy+P.z*vec2(.53,.37);
  float dry=noise(local*163.);
  float tooth=wash(local*53.);
  float patchy=wash(ring*3.4+vec2(h*.85,h*1.32));
  float washout=wash(local*4.2+7.);
  float g=h+.062*P.x+.055*washout;
  float warm=.29+.11*patchy+.28*mist(P.xy-vec2(-.53,.42),vec2(.47,.68));
  vec3 c=mix(blush,peach,warm);
  c=mix(c,vec3(.966,.267,.311),.19+.13*washout);
  // 果肩泛黄，梗洼中心偏暖棕。底部保留少量冷色反光。
  float crown=(1.-smoothstep(.035,.58,r+.14*patchy+.06*tooth))*smoothstep(.3,.61,h);
  c=mix(c,vec3(1.,.851,.556),crown*.94);
  c=mix(c,vec3(.744,.304,.182),.56*(1.-smoothstep(.0,.195,r))*step(.4,h));
  float lower=smoothstep(.01,.79,-g);
  c=mix(c,vec3(.742,.358,.529),.31*lower);
  c=mix(c,mix(vec3(.82,.649,.84),ice,smoothstep(.31,.85,-g)),bounce*lower);
  // 用不同长度的干刷笔触叠出苹果皮的短色纹。取样沿经线弯曲，接缝处连续。
  float coverage=smoothstep(.08,.55,r)*skin;
  vec2 direction=ring+vec2(ring.y,-ring.x)*(.022*washout+.006*tooth);
  float red=wash(direction*17.+h*vec2(2.8,4.3));
  float streak=wash(direction*54.+h*vec2(5.1,6.3)+17.);
  float broken=streak+.35*red+.16*tooth+.062*dry;
  float ink=smoothstep(.035,.28,broken);
  float gold=smoothstep(.11,.32,-broken);
  c=mix(c,vec3(.815,.163,.242),coverage*(.29*ink+.17*smoothstep(.02,.34,red)));
  c=mix(c,vec3(1.,.771,.461),coverage*gold*(.17+.12*smoothstep(-.4,.76,h)));
  c+=coverage*vec3(.03,.066,.032)*(patchy+tooth*.45);
  // 不规则散布的浅色皮孔，少量为暖褐色。每个点的间距、大小和浓淡独立。
  vec2 cell=v*vec2(96.,48.);
  vec4 seed=texture2D(paper,(floor(cell)+.5)/512.);
  vec2 pt=(fract(cell)-.17-.66*seed.xy)*vec2(1.,1.14);
  float radius=.053+.116*seed.w*seed.w;
  float mark=1.-smoothstep(radius*.55,radius+.04,length(pt)+.024*dry);
  vec3 dotColor=seed.z>.96?vec3(.637,.234,.165):vec3(1.,.945,.722);
  c=mix(c,dotColor,min(1.,coverage*mark*step(.76,seed.z)*(.64+.35*seed.w)));
  // 两块断边粉彩亮色，避免硬质镜面高光。
  vec2 q=P.xy-vec2(-.54,.46);
  q=mat2(.844,.536,-.536,.844)*q;
  float paint=mist(q,vec2(.088,.192))+.74*mist(q-vec2(.15,.054),vec2(.042,.099));
  float light=smoothstep(.30,.54,paint+tooth*.42+dry*.215)*smoothstep(.05,.4,P.z);
  c=mix(c,vec3(1.,.881,.726),.46*light);
  c=bloomOnSkin(c,v,P,tooth+.38*dry);
  c+=dry*.014*grain;
  gl_FragColor=vec4(c,1.);
}`;
export const twig = common+fireUniforms+`
varying vec3 N,P;
void main(){
  vec3 n=normalize(N);
  float shade=smoothstep(.14,.47,dot(n,normalize(vec3(-.65,.25,.47))));
  vec3 c=mix(vec3(.604,.261,.197),vec3(.983,.68,.435),shade*.29+.26);
  c+=.085*noise(P.xy*330.)+.072*noise(v*vec2(3.,42.));
  float hot=smoothstep(ignite-.36,ignite+.12,t)*fireLight;
  float wood=wash(P.xy*174.)+.45*noise(P.xy*470.);
  c=mix(c,vec3(1.,.824,.558),clamp(hot*(.25+.28*(1.-smoothstep(.6,.99,P.y))),0.,.75));
  c+=hot*(wood*.28+vec3(.11,.095,.055)*smoothstep(.22,.49,shade));
  gl_FragColor=vec4(c,1.);
}`;
export const silk=common+`
uniform float bow;
varying vec3 N,P;
void main(){
  float x=v.x, y=v.y;
  float side=min(y,1.-y);
  float trim=1.-smoothstep(.008,.039,side);
  float fold=exp(-pow(abs(x-.50)*38.,2.));
  float wave=.5+.5*sin(y*14.+sin(x*8.));
  float edge=pow(1.-abs(normalize(N).z),2.);
  vec3 col=mix(vec3(.81,.965,1.),vec3(1.,.966,.877),wave);
  float op=.139+.135*wave+.38*edge+.67*trim+.69*fold+.32*exp(-pow(abs(y-.44)*48.,2.));
  gl_FragColor=vec4(col,min(1.,op*bow));
}`;
// 分离高斯模糊，先缩小再扩散
export const blur = `
varying vec2 v;
uniform vec2 delta;
uniform sampler2D src;
void main(){
 vec4 col=texture2D(src,v)*.227027;
 col+=(texture2D(src,v+delta*1.384615)+texture2D(src,v-delta*1.384615))*.316216;
 col+=(texture2D(src,v+delta*3.230769)+texture2D(src,v-delta*3.230769))*.070270;
 gl_FragColor=col;
}`;
export const finish = common+`
uniform sampler2D src,nearFog,farFog;
uniform vec2 resolution;
uniform float fiber;
void main(){
 vec2 px=v*resolution;
 // 旋转采样网格，避免颗粒尺度与屏幕像素对齐造成周期性明暗。
 vec2 paperUV=mat2(.8,.6,-.6,.8)*px/max(1.,grainSize);
 vec4 f=texture2D(paper,paperUV/512.);
 // 带轻微弯曲的纵向纤维，叠加短纤维和纸浆的细小凹凸。纸纹固定在画布上。
 vec2 warp=texture2D(paper,px/vec2(23552.,31744.)).gb-.5;
 vec2 q=px+warp*5.;
 float tooth=noise(q*vec2(.30,.23));
 float thread=noise(q*vec2(.196,.069));
 float lint=noise(mat2(.91,-.41,.41,.91)*q*vec2(.44,.106));
 float pulp=wash(q*vec2(.058,.039));
 vec2 u=v+((f.rg-.5)*.79*grain+vec2(tooth,thread)*fiber*1.15)/resolution;
 vec3 c=texture2D(src,u).rgb;
 vec3 soft=texture2D(nearFog,u).rgb;
 vec3 wide=texture2D(farFog,u).rgb;
 c=mix(c,soft,.53*glow);
 c=mix(c,wide,.228*glow);
 float l=dot(soft,vec3(.30,.55,.15));
 c+=glow*(.195*max(soft-.755,vec3(0.))+.073*max(wide-.66,vec3(0.))+.05*smoothstep(.82,.98,l));
 float fibers=.085*tooth+.066*thread+.035*lint+.042*pulp;
 float dust=(f.r+f.g+f.b-1.5)*.066;
 float pigment=grain*dust*(1.+fiber*.5*tooth)+fiber*fibers;
#ifdef DREAM_ALPHA
 // Blur coverage together with premultiplied ink. Empty pixels stay empty.
 float a=mix(texture2D(src,u).a,texture2D(nearFog,u).a,min(1.,.53*glow));
 a=mix(a,texture2D(farFog,u).a,.228*glow);
 c+=pigment*(1.2*a-.53*c)+grain*.007*(f.gba-.5)*a;
 gl_FragColor=vec4(min(c,vec3(a)),a);
#else
 c+=pigment*(1.2-.53*c)+grain*.007*(f.gba-.5);
 gl_FragColor=vec4(c,1.);
#endif
}`;
