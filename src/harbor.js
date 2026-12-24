// 独立绘制背景与手持物。坐标以画布短边为 1000。
export function randomStream(seed){
  let n=seed>>>0;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
export function haze(g,x,y,r,color,alpha){
  const f=g.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,color);
  f.addColorStop(.33,color+'68');
  f.addColorStop(1,color+'00');
  g.save();g.globalAlpha*=alpha;g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
export function star(g,x,y,r,color,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);
  g.fillStyle=color;g.beginPath();g.moveTo(0,-r);
  for(let i=0;i<4;i++){
    g.bezierCurveTo(.09*r,-.22*r,.16*r,-.12*r,r,0);
    g.rotate(Math.PI/2);
  }
  g.fill();g.restore();
}
function line(g,x,y,u,v,width,color){
  g.strokeStyle=color;g.lineWidth=width;
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
}
export function harbor(g,t,c,w,h){
  const rnd=randomStream(c.seed+119);
  const horizon=h*.78,sky=g.createLinearGradient(0,0,0,h);
  for(const [n,col] of [[0,c.sky],[.38,c.dusk],[.65,'#ca81a9'],[.773,'#ffc5a0'],[.78,'#9e80b5'],[1,'#282656']])sky.addColorStop(n,col);
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  haze(g,w*.03,h*.31,w*.67,'#70ceff',.32);
  haze(g,w*.94,h*.63,w*.52,'#ff9d9b',.52);
  for(let i=0;i<150;i++){
    const x=rnd()*w,y=rnd()*h*.69;
    g.globalAlpha=.52+.36*Math.cos(t*1.6+6*i+3*y);
    star(g,x,y,i%9?1+rnd()*3:6+rnd()*9,i%3?'#fff6ce':'#aeffff',rnd()*.4);
  }
  g.globalAlpha=1;
  const mx=w*.825,my=h*.148;
  haze(g,mx,my,136,'#ffdfce',.44);
  g.fillStyle='#fff2cb';g.beginPath();
  g.arc(mx,my,39,-.65,3.62);g.bezierCurveTo(mx-38,my+13,mx+29,my+23,mx+31,my-24);
  g.fill();
  star(g,mx-4,my-21,10,'#ffffde');
  // Thin banks of sunset cloud
  for(let i=0;i<24;i++){
    const x=rnd()*w,y=h*(.54+rnd()*.21);
    g.fillStyle=i%2?'#ffe2b435':'#ba76b441';
    g.beginPath();g.ellipse(x,y,40+170*rnd(),1+rnd()*5,-.06,0,7);g.fill();
  }
  // Hills, lights, and their reflections
  for(let k=0;k<3;k++){
    g.fillStyle=['#a26994','#734f89','#43386e'][k];g.beginPath();g.moveTo(0,horizon);
    for(let i=0;i<=100;i++){
      const x=i/100,y=.756-.08*Math.abs(2*x-1)+.023*k+.014*Math.sin(13*x+k*4)+.004*Math.cos(52*x+k);
      g.lineTo(w*x,Math.min(horizon,h*y));
    }
    g.lineTo(w,horizon);g.fill();
  }
  for(let x=-5;x<w;){
    const a=6+17*rnd(),b=rnd()**2*45+9;
    g.fillStyle=rnd()>.5?'#342e62':'#453365';
    g.fillRect(x,horizon-b,a+1,b+1);
    if(rnd()>.5)line(g,x+4,horizon-b,x+4,horizon-b-14,1.5,'#463464');
    for(let j=4;j<b;j+=7)if(rnd()>.4){g.fillStyle='#ffce9e';g.fillRect(x+3,horizon-j,3,2)}
    x+=a;
  }
  g.lineCap='round';
  for(let i=0;i<450;i++){
    const x=w*rnd(),p=rnd(),y=horizon+p*h*.22;
    const lit=Math.abs(x-w*.39)<(28+115*p)*rnd();
    line(g,x,y,x+3+rnd()*(8+p*50),y,1+rnd()*2,lit?'#ffdcafb5':i%3?'#ffbfa535':'#48367c55');
  }
  for(let i=0;i<32;i++){
    const x=rnd()*w,y=horizon-rnd()*13;
    haze(g,x,y,15,'#ffa857',.8);star(g,x,y,3+rnd()*6,'#fffbb4');
  }
}
export function wand(g,[x,y],t,c){
  g.save();g.translate(x,y);g.rotate(-.325+.047*Math.sin(t*1.95));
  g.lineCap='round';
  const span=1.6*Math.max(c.width,c.height)/Math.min(c.width,c.height)*1000;
  line(g,0,0,0,span,9,'#35244e');
  line(g,-2,0,-2,span,2.5,'#ffdda4');
  line(g,0,6,0,326,19,'#642d53');
  line(g,-3,6,-3,326,12,'#be6681');
  for(let i=0;i<54;i++)line(g,-8,6*i,7,6*i+6,2.8,i%3?'#ffb483':'#ffdfb9');
  // Two silk loops and loose ends, tied to the handle
  g.translate(0,351);
  for(const side of [1,-1]){
    g.save();g.scale(side,1);g.rotate(side*.07*Math.sin(t*2));
    g.fillStyle=side===1?'#fc648c':'#eb5389';
    g.fill(new Path2D('M0 0 C46 15 102 -9 123 60 S174 96 222 82 L188 119 L203 132 C73 164 122 1 0 16Z'));
    g.fillStyle='#ffc0b4';
    g.fill(new Path2D('M0 0 Q135 -103 105 -17 Q90 19 0 15Z'));
    g.fillStyle='#c54376';
    g.fill(new Path2D('M0 7 Q112 -68 97 -21 Q89 -5 0 7Z'));
    g.restore();
  }
  g.fillStyle='#ffe4a1';g.beginPath();g.arc(0,5,15,0,7);g.fill();
  star(g,0,5,31,'#fff8d1');g.restore();
}
