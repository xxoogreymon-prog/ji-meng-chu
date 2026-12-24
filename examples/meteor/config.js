window.DREAM = {
  scene:'bloom', background:'#11122f', palette:'Sakura', style:'dream-paper',
  width:640,height:400,duration:2,fps:30,seed:218,
  x:.125,y:.68,track:Array.from({length:61},(_,i)=>[i/30,.746*i/60,-.21*Math.sin(i*Math.PI/60)-.29*i/60]),
  angle:166,spread:77,radius:.29,density:.94,life:.93,gravity:.19,
  sun:'#ffafcc',aqua:'#e991fa',violet:'#ffb7eb',coral:'#ff548c',ribbonWidth:1.55,glintSize:1.14,
  ignite:.04,glow:.52,grain:.72
};
window.artwork={
  behind(g,t,c,w,h) {
    const sky=g.createLinearGradient(0,0,w*.2,h);
    sky.addColorStop(0,'#100f37');sky.addColorStop(.56,'#363269');sky.addColorStop(1,'#8a5590');
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=1;j<=155;j++) {
      let x=(j*1753.33+j*j*432.789)%w,y=(j*2311.877+j*j*356.755)%h;
      g.globalAlpha=.46+.23*Math.cos(t*3.5+j);
      g.fillStyle='#d9efff';
      g.beginPath();g.arc(x,y,1.1+j%5*.43,0,Math.PI*2);g.fill();
      if(j%13===0) {g.fillRect(x-8,y-1,16,2);g.fillRect(x-1,y-11,2,22);}
    }
  },
  front(g,t,c,w,h,[x,y]) {
    g.save();g.translate(x,y);g.rotate(-.29+t*.76);
    g.fillStyle='#fff4b8';g.strokeStyle='#ff9cb0';g.lineWidth=5;g.lineJoin='round';
    g.beginPath();
    for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?33:72;g.lineTo(r*Math.sin(a),-r*Math.cos(a))}
    g.closePath();g.stroke();g.fill();
    g.restore();
  }
};
