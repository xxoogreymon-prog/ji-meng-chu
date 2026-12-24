const {sin,exp,PI}=Math;
const rad=PI/180;

// 苹果和镜头各走自己的时间线。最高点只有竖直速度归零，水平惯性和自转继续。
export function toss(apple,t,c){
  const before=Math.max(0,c.rise-t);
  const after=Math.max(0,t-c.rise);
  const k=2.7, decay=exp(-k*after);
  const settle=(1+k*after)*decay;
  const left=58, speed=115/c.rise;
  // 靠近最高点时，将入场抛物线的曲率平滑接到回落曲线。
  const phase=before/c.rise;
  const blend=exp(-25*phase*phase);
  function approach(distance,accel){
    return distance*phase*phase*(1-blend)+.5*accel*before*before*blend;
  }
  const dx=approach(985+105*c.size-c.x+left-speed*c.rise,2*k*speed+k*k*left)
    +speed*(before-after*decay)-left*settle;
  const dy=c.arc*settle-approach(1160+270*c.size+c.y+c.arc,k*k*c.arc);
  const drift=(1-settle)**2*c.float;
  apple.position.set(c.x+dx+drift*12*sin(after*2.6),
    c.y+dy+drift*18*sin(after*3.35+.15),80*settle);

  // 旋转比上升稍晚收住，镜头开始移动时仍有余势。
  const spin=Math.max(0,1-t/(c.rise+.34))**2.35;
  apple.rotation.set((c.pitch-55*spin+6*settle+2*drift*sin(after*2.6))*rad,
    .31-c.spin*rad*1.55*spin+.12*drift*sin(after*1.86),
    (c.tilt-c.spin*spin-9*settle+2.8*drift*sin(after*2.5))*rad,'ZXY');
}
