import {haze,randomStream} from './harbor';
const {sin,PI}=Math;
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>clamp(v)**2*(3-2*clamp(v));
const tau=2*PI;

// The water mask and wall gradient are specific to the cup photograph.
function surface(g){
  // Confine rings and reflections to the liquid, behind the curved front lip.
  g.beginPath();g.moveTo(306,692);
  g.bezierCurveTo(334,628,602,628,652,690);
  g.bezierCurveTo(605,764,371,774,306,692);
  g.closePath();g.clip();
}
function ellipseLight(g,x,y,rx,ry,color,a){
  g.save();g.translate(x,y);g.scale(1,ry/rx);
  haze(g,0,0,rx,color,clamp(a));g.restore();
}
function water(g,t,c,s){
  const a=t-s.start,z=t-s.end;
  if(a<-.36||z>1.7)return;
  const takeoff=ease((a+.36)/.36)*Math.exp(-4*Math.max(0,a));
  const flash=clamp((z+.05)*12)*Math.exp(-2.3*Math.max(z,0));
  const shine=c.fireLight*(takeoff+.57*flash)*ease((1.7-z)/.36);
  g.save();
  g.globalCompositeOperation='screen';
  ellipseLight(g,s.sx,s.sy,216,120,'#ffad48',.48*shine);
  ellipseLight(g,480+(s.x-490)*.24,673,192,96,s.color,.45*flash*c.fireLight);
  surface(g);
  ellipseLight(g,s.sx,s.sy,111,41,'#fff2b4',shine);
  // Broken reflections recede across the water as the star rises.
  const rnd=randomStream(s.seed);
  for(let j=0;j<25;j++){
    const y=s.sy+40*rnd()-15;
    const x=s.sx+48*(rnd()-.5)+.17*(s.x-s.sx)*clamp(a);
    g.fillStyle=j%3?'#ffeb96':s.color;
    g.globalAlpha=clamp((shine+.2*c.fireLight*clamp(1-Math.abs(a-.45)*2))*(.44+.35*sin(t*13+j)));
    g.fillRect(x+sin(t*8+j)*4,y,3+rnd()*18,.6+rnd()*1.9);
  }
  for(let j=0;j<3;j++){
    const p=(a+.16-j*.14)/1.15;
    if(p<0||p>1)continue;
    const r=9+148*(1-(1-p)**1.6);
    g.globalAlpha=clamp(1.05*c.ripple*(1-p)*ease(p*8));
    g.strokeStyle='#fff5ba';g.lineWidth=2.7-1.55*p;
    g.beginPath();g.ellipse(s.sx,s.sy,r,r*.215,-.024,0,tau);g.stroke();
    g.lineWidth=1.2;g.strokeStyle='#ffffff';
    g.beginPath();g.ellipse(s.sx,s.sy,r+4,r*.215+2,-.024,1+p,2.48+p);g.stroke();
  }
  g.restore();
}

export function cupBackdrop(g,t,c,w,h,shots){
  // Pull the distant wall toward a cooler tone, leaving the ceramic and table clear.
  const fade=ease(t/.82)*ease((c.duration-t)/.85);
  const sky=g.createLinearGradient(0,0,0,h*.63);
  sky.addColorStop(0,'#292052');sky.addColorStop(.46,'#383065');
  sky.addColorStop(.84,'#66365c33');sky.addColorStop(1,'#66365c00');
  g.save();g.globalAlpha=c.twilight*fade;g.fillStyle=sky;g.fillRect(0,0,w,h);g.restore();
  if(c.density)for(const s of shots)water(g,t,c,s);
}
