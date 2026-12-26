import {harbor,wand,star,haze,randomStream} from './harbor';
import {launchPlan,drawLaunch} from './launch';
import {cupBackdrop} from './cup';
export const palettes={
  'Candy Dream':['#fff2ac','#76d9df','#ff94a8','#b3abff'],
  Moonlight:['#fff8e2','#b9f4ff','#95b2ff','#d5baff'],
  Champagne:['#fff6ce','#ffda95','#ff9356','#ffc8b3'],
  Sakura:['#fff0af','#fff5e1','#ff7ea0','#ffb3da'],
  Aurora:['#f9ffa8','#6cfff0','#7fb7ff','#d19bff']
};
export const styles={
  'dream-paper':{grain:1.4,fiber:.64,glow:1},
  'soft-glow':{grain:.29,fiber:.14,glow:1.18},
  'photo-blend':{grain:.12,fiber:.05,glow:.14}
};
export function tones(name){
  const [sun,aqua,coral,violet]=palettes[name];
  return {sun,aqua,coral,violet};
}
export function defaults(c){
  if(c.scene==='apple')return {inkLight:1,...c};
  return {width:1080,height:1440,duration:6,fps:30,seed:1222,ignite:.22,
    x:.46,y:.41,sway:0,radius:.42,density:1,gravity:.17,life:1.36,
    ribbonWidth:1,glintSize:1,fireLight:1,inkLight:1,grainSize:1,sky:'#282051',dusk:'#6665a8',
    mode:'radial',period:2,angle:-90,spread:360,
    launchX:.5,launchY:.78,rise:1,trail:1,
    ...styles[c.style||'dream-paper'],...tones(c.palette||'Candy Dream'),...c};
}

function cover(g,img,w,h){
  const k=Math.max(w/img.width,h/img.height);
  g.drawImage(img,(w-img.width*k)/2,(h-img.height*k)/2,img.width*k,img.height*k);
}
export function tip(t,c,w,h){
  let x=c.x,y=c.y;
  if(c.track?.length){
    const a=c.track.findLast(p=>p[0]<=t)||c.track[0];
    const b=c.track.find(p=>p[0]>t)||a;
    const u=Math.max(0,(t-a[0])/(b[0]-a[0]||1));
    x+=a[1]+u*(b[1]-a[1]); y+=a[2]+u*(b[2]-a[2]);
  }
  return [x*w+29*c.sway*Math.sin(t*1.6),y*h+15*c.sway*Math.sin(t*2.2)];
}
function anchor(t,c,w,h){
  return c.mode==='launch'?tip(t,{...c,x:c.launchX,y:c.launchY},w,h):tip(t,c,w,h);
}
function disk(g,x,y,r,col,ring=false){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);
  if(ring){g.lineWidth=r*.35;g.strokeStyle=col;g.stroke()}
  else {g.fillStyle=col;g.fill()}
}
function trailGradient(ctx,A,B,X,Y,ink,tip){
  const grad=ctx.createLinearGradient(A,B,X,Y);
  grad.addColorStop(0,ink+'00');
  grad.addColorStop(.68,ink);
  grad.addColorStop(1,tip);
  return grad;
}
// Every particle remembers the tip at birth, so sparks in the air never follow a moving hand.
function emit(g,light,t,c,w,h){
  const age=t-c.ignite;
  if(age<0||!c.density)return;
  const origin=tip(t,c,w,h), pulse=c.mode==='burst',R=1000*c.radius;
  const gain=Math.min(1,age*10);
  const heat=gain*(pulse?Math.exp(-4*(age%c.period)):.84+.08*Math.cos(t*26));
  // Change pigment RGB only. Coverage follows the particle's lifetime.
  const tone=hex=>c.inkLight===1?hex:'#'+hex.slice(1).match(/../g).map(pair=>
    Math.min(255,Math.round(parseInt(pair,16)*c.inkLight)).toString(16).padStart(2,'0')).join('');
  const colors=[c.sun,c.aqua,c.coral,c.violet,'#fffee3','#fff6cf'];
  const pigments=colors.map(tone);
  const strength=Math.min(2,Math.max(0,c.fireLight));
  const rate=195*c.density,batch=Math.max(1,Math.round(rate*1.1));
  const first=Math.max(0,Math.floor(pulse?(age-c.life-.24)/c.period:(age-c.life)*rate));
  const last=Math.floor(pulse?age/c.period:age*rate);
  g.save();light.save();
  haze(light,...origin,R*.92,c.coral,heat*strength*.42);
  haze(light,...origin,R*.39,c.sun,heat*strength*.47);
  haze(light,...origin,R*.21,'#fff8cd',heat*strength*.5);
  for(let i=first*(pulse?batch:1);i<(last+1)*(pulse?batch:1);i++){
    const rnd=randomStream((c.seed^Math.imul(i+1,0x9e3779b9))>>>0);
    const birth=pulse?Math.floor(i/batch)*c.period+rnd()*.21:(i+rnd())/rate;
    const type=rnd(),life=c.life*(.56+.44*rnd()),u=(age-birth)/life;
    if(u<=0||u>=1)continue;
    const [x,y]=tip(birth+c.ignite,c,w,h);
    const a=(c.angle+c.spread*(rnd()-.5))*Math.PI/180;
    const length=R*(.36+.76*rnd()),dx=length*Math.cos(a),dy=length*Math.sin(a);
    const bend=(rnd()-.5)*.23;
    function point(p){
      const k=p*(1.68-.68*p);
      return [x+dx*k+dy*bend*p*p,y+dy*k+(R*c.gravity-dx*bend)*p*p];
    }
    const hue=rnd(),slot=hue<.29?0:hue<.51?1:hue<.76?2:3,highlight=rnd()<.62?4:0;
    const ink=pigments[slot],white=pigments[highlight];
    const alpha=Math.min(1,gain*12*u,gain*3.6*(1-u));
    const [X,Y]=point(u);
    const size=.45+rnd()**2;
    g.globalAlpha=alpha;
    if(type<.55){
      const tail=type<.31?.18+.29*rnd():.025+.08*rnd();
      const p=Math.max(0,u-tail),[A,B]=point(p);
      const width=(type<.31?8:3)*size*c.ribbonWidth*(1.3-u*.58);
      const angle=Math.atan2(Y-B,X-A);
      const nx=Math.sin(angle)*width/2,ny=-Math.cos(angle)*width/2;
      const [M,N]=point((p+u)/2),cx=2*M-(A+X)/2,cy=2*N-(B+Y)/2;
      const grad=trailGradient(g,A,B,X,Y,ink,white);
      g.beginPath();g.moveTo(A,B);g.quadraticCurveTo(cx+nx,cy+ny,X+nx,Y+ny);
      g.lineTo(X-nx,Y-ny);g.quadraticCurveTo(cx-nx,cy-ny,A,B);
      g.fillStyle=grad;g.fill();
      if(type<.31){
        g.beginPath();g.moveTo(A,B);g.quadraticCurveTo(cx,cy,X,Y);
        light.beginPath();light.moveTo(A,B);light.quadraticCurveTo(cx,cy,X,Y);
        light.lineWidth=width*2.8;
        light.strokeStyle=trailGradient(light,A,B,X,Y,colors[slot],colors[highlight]);
        light.globalAlpha=alpha*strength*.19;light.stroke();
        g.lineWidth=width*.16;g.strokeStyle=white;g.globalAlpha=alpha*.68*Math.min(1,p*12);g.stroke();
      }
      g.globalAlpha=alpha;
      disk(g,X,Y,width*.49,white);
    }else if(type<.68){
      const r=22*c.glintSize*size*(.74+.26*Math.sin(i+u*16));
      light.globalAlpha=alpha;
      haze(light,X,Y,r*2.8,colors[slot],.5*strength);
      star(g,X,Y,r,white,u*.85-.34);
    }else{
      disk(g,X,Y,4.3*size,white,type>.93);
    }
  }
  g.globalAlpha=Math.min(1,heat);
  star(g,...origin,R*(.12+.023*Math.sin(t*21)),pigments[5],t*.32);
  g.restore();light.restore();
}
function layer(){
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  return ({width,height},scale)=>{
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
    }
    ctx.resetTransform();
    ctx.clearRect(0,0,width,height);
    ctx.scale(scale,scale);
    return ctx;
  };
}
export function illustration(media){
  const pigmentLayer=layer(),glowLayer=layer();
  return (g,t,c)=>{
    const scale=Math.min(c.width,c.height)/1000,w=c.width/scale,h=c.height/scale;
    g.scale(scale,scale);
    if(!c.transparent){
      if(media.photo)cover(g,media.photo,w,h);
      else if(c.background){g.fillStyle=c.background;g.fillRect(0,0,w,h)}
      else harbor(g,t,c,w,h);
      if(c.scene==='sparkler')wand(g,anchor(t,c,w,h),t,c);
      g.save();window.artwork?.behind?.(g,t,c,w,h,anchor(t,c,w,h));g.restore();
    }
    // All emitters share one bounded glow pass. Overlapping strokes never screen each other.
    const ink=pigmentLayer(c,scale),light=glowLayer(c,scale);
    function drawEmitter(settings){
      if(settings.mode!=='launch')return emit(ink,light,t,settings,w,h);
      const shots=launchPlan(settings,w,h,t,start=>anchor(start,settings,w,h));
      if(settings===c&&c.scene==='cup'&&!c.transparent)cupBackdrop(g,t,c,w,h,shots);
      drawLaunch(ink,light,t,settings,w,h,shots,emit);
    }
    drawEmitter(c);
    for(const [i,extra] of (c.extra||[]).entries())drawEmitter({...c,seed:c.seed+1009*(i+1),...extra});
    g.save();
    g.resetTransform();
    g.globalCompositeOperation='screen';
    g.globalAlpha=.72;
    g.drawImage(light.canvas,0,0);
    g.globalCompositeOperation='source-over';
    g.globalAlpha=1;
    g.drawImage(ink.canvas,0,0);
    g.restore();
    if(media.front){
      if(c.transparent)g.globalCompositeOperation='destination-out';
      cover(g,media.front,w,h);
    }
    if(!c.transparent)window.artwork?.front?.(g,t,c,w,h,anchor(t,c,w,h));
  };
}
