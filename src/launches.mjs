// 独立计时，每条经线的下一次发射只取决于自己的上次发射和随机间隔。
// 密集轨迹使用帧内不同的时间点，避免 60 fps 把发射频率截断在每秒 60 条。
export const MAX_RAYS=112;
export const HISTORY=10; // 最慢 3.1 s * 1.54，单线最短间隔 0.8 s * 0.76

export function schedule({rays,seed,interval,ignite,duration,fps}){
  let state=seed>>>0;
  const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  const lines=Array.from({length:rays},()=>[]);
  const order=Array.from({length:rays},(_,i)=>i);
  for(let i=rays-1;i>0;i--){
    const j=Math.floor(rand()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  const next=order.map((rank)=>ignite+(rank===0?0:rank+.65*(rand()-.5))*interval/rays);
  const ticks=fps*Math.max(1,Math.ceil(1.25*rays/(interval*fps)));
  let last=-1;
  while(true){
    const earliest=Math.min(...next);
    const lane=next.indexOf(earliest);
    const tick=Math.max(last+1,Math.ceil(earliest*ticks-1e-8));
    const time=tick/ticks;
    if(time>=duration)break;
    const line=lines[lane];
    line.push({time,variant:Math.floor(rand()*512)});
    next[lane]=time+interval*(.76+.48*rand());
    last=tick;
  }
  return lines;
}

export function launchTable(){
  const data=new Float32Array(MAX_RAYS*HISTORY*2);
  let lastKey,lines;
  function update(t,c){
    const key=[c.rays,c.seed,c.interval,c.ignite,c.duration,c.fps].join('/');
    if(key!==lastKey){lines=schedule(c);lastKey=key}
    data.fill(-1);
    lines.forEach((line,lane)=>{
      let row=0;
      for(let i=line.length-1;i>=0&&row<HISTORY;i--){
        const {time,variant}=line[i];
        if(time>t)continue;
        const head=(t-time)/c.flowTime;
        if(head>1.54)break;
        const index=2*(lane+MAX_RAYS*row++);
        data[index]=head;
        data[index+1]=variant;
      }
    });
  }
  return {data,update};
}
