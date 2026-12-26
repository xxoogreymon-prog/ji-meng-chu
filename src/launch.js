import {haze,star,randomStream} from './harbor';
const {sin,PI}=Math;
const clamp=v=>Math.max(0,Math.min(1,v));

// Sample the source at launch, then keep the target fixed even if the source moves.
// Without an explicit score, repeat once per period. Omit shots outside the active window.
export function launchPlan(c,w,h,t,anchor){
  const events=[];
  function add(shot,i){
    const start=c.ignite+(shot.round??0)*c.period+(shot.delay??0);
    const duration=c.rise*(shot.riseScale??1),end=start+duration;
    const life=shot.lifeScale??1;
    if(t<start-.36||t>end+Math.max(1.7,c.life*life+.4))return;
    const [sx,sy]=shot.from?[shot.from[0]*w,shot.from[1]*h]:anchor(start);
    const [dx,dy]=shot.offset??[0,0];
    events.push({start,duration,end,sx,sy,x:(c.x+dx)*w,y:(c.y+dy)*h,
      k:shot.size??1,life,color:c[shot.hue??'coral'],seed:c.seed+3517*i,direction:i%2?1:-1});
  }
  if(c.shots)c.shots.forEach(add);
  else {
    const first=Math.max(0,Math.floor((t-c.ignite-c.rise-Math.max(1.7,c.life+.4))/c.period));
    const last=Math.floor((t+.36-c.ignite)/c.period);
    for(let i=first;i<=last;i++)add({round:i},i);
  }
  return events;
}
function position(s,p){
  const bend=sin(PI*p);
  return [s.sx+(s.x-s.sx)*p+s.direction*bend*(15+6*sin(6*p)),
    s.sy+(s.y-s.sy)*p*(1.87-.87*p)];
}
function ascent(g,l,t,c,s){
  const age=t-s.start,u=age/s.duration;
  if(age<-.19||age>s.duration+.85)return;
  const p=clamp(u),[x,y]=position(s,p);
  const power=clamp((age+.19)*6)*clamp((s.end+.14-t)*8);
  const rnd=randomStream(s.seed);
  g.save();l.save();
  const k=.7+.3*s.k;
  const tone=col=>c.inkLight===1?col:'#'+col.slice(1).match(/../g)
    .map(pair=>Math.min(255,Math.round(parseInt(pair,16)*c.inkLight)).toString(16).padStart(2,'0')).join('');
  const hue=tone(s.color),sun=tone(c.sun),cream=tone('#fffddf');
  // Light streaks lag behind the projectile on the same ballistic arc.
  const span=.42*c.trail/s.duration;
  if(span>0){
    for(let j=0;j<3;j++){
      const from=clamp(u-span*(1-.16*j));
      if(p<=from)continue;
      const [ax,ay]=position(s,from);
      const grad=g.createLinearGradient(ax,ay,x,y);
      grad.addColorStop(0,hue+'00');grad.addColorStop(.54,j===0?hue:tone('#ffb045'));
      grad.addColorStop(1,cream);
      g.globalAlpha=clamp((1-u+span)/span);
      g.beginPath();
      for(let i=0;i<=24;i++){
        const v=from+(p-from)*i/24,[X,Y]=position(s,v);
        g.lineTo(X+(j-1)*sin(v*13+1)*5*(1-i/24),Y);
      }
      g.lineCap='round';g.lineWidth=(j===0?7:j===1?3:1.4)*k;
      g.strokeStyle=grad;g.stroke();
    }
  }
  // Each spark is born on the path and drifts away with its own remaining velocity.
  for(let j=0;j<128;j++){
    const v=rnd(),life=.18+.52*rnd(),d=(age-v*s.duration)/life;
    const dx=(rnd()-.5)*90,dy=40*rnd(),size=1.4+2.5*rnd();
    if(d<0||d>=1)continue;
    const [X,Y]=position(s,v);
    const px=X+dx*d,py=Y+dy*d*d;
    g.globalAlpha=clamp((1-d)*1.5*c.trail);
    const col=j%4===0?hue:j%3?cream:sun;
    if(j%7===0)star(g,px,py,size*3.5*(1-d*.5),col,v);
    else{g.fillStyle=col;g.beginPath();g.arc(px,py,size*(1-d*.68),0,2*PI);g.fill()}
  }
  // Short-lived sparks at the launch point.
  for(let j=0;j<28;j++){
    const v=age/(.29+.38*rnd()),dx=165*(rnd()-.5),dy=100*rnd()+13;
    const size=3+5*rnd();
    if(v<0||v>=1)continue;
    g.globalAlpha=(1-v)*.98;
    star(g,s.sx+dx*v,s.sy-4*dy*v*(1-v),size,j%3?cream:hue,v*2);
  }
  const r=k*power*(21+3*sin(t*24));
  haze(l,x,y,96,s.color,clamp(power*c.fireLight*.77));
  haze(l,x,y,51,'#ffe67a',clamp(power*c.fireLight));
  g.globalAlpha=power;
  star(g,x,y,r*1.32,sun,t*2.7);
  star(g,x,y,r,tone('#fffceb'),-.24+t*1.3);
  g.restore();l.restore();
}

export function drawLaunch(ink,glow,t,c,w,h,shots,emit){
  if(!c.density)return;
  for(const s of shots){
    ascent(ink,glow,t,c,s);
    const z=t-s.end,life=c.life*s.life;
    if(z<0||z>life+.32)continue;
    const burst={...c,mode:'burst',track:null,sway:0,seed:s.seed,x:s.x/w,y:s.y/h,ignite:s.end,period:c.duration+1,
      radius:c.radius*s.k,life,density:c.density*(.35+.65*s.k),
      glintSize:c.glintSize*(.62+.38*s.k),ribbonWidth:c.ribbonWidth*(.8+.2*s.k)};
    emit(ink,glow,t,burst,w,h);
    // A delayed inner crown keeps the core readable as the outer trails fall away.
    emit(ink,glow,t,{...burst,seed:s.seed+53,ignite:s.end+.19,
      density:burst.density*.32,life:life*.65,radius:burst.radius*.52,
      coral:s.color,violet:s.color,glintSize:burst.glintSize*.7,fireLight:c.fireLight*.45},w,h);
  }
}
