import {Zip,ZipPassThrough} from 'fflate';

export function download(blob,name){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function png(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG 编码失败')),'image/png'));
}
export const filename=i=>'dream_'+String(i).padStart(4,'0')+'.png';

// PNG 已压缩，直接封装。支持文件系统 API 时将每一帧写到磁盘，内存占用与帧数无关。
export async function sequence(canvas,total,draw,cancelled){
  const name='dream_'+total+'f.zip';
  let out;
  if(window.showSaveFilePicker){
    const handle=await window.showSaveFilePicker({suggestedName:name,types:[{description:'PNG 序列',accept:{'application/zip':['.zip']}}]});
    out=await handle.createWritable();
  }
  const chunks=[];
  let error;
  const zip=new Zip((err,chunk)=>{if(err)error=err;else chunks.push(chunk)});
  async function flush(){
    if(error)throw error;
    if(out)for(const chunk of chunks.splice(0))await out.write(chunk);
  }
  try {
    for(let i=0;i<total;i++){
      if(cancelled())throw new DOMException('已取消','AbortError');
      draw(i);
      const data=await (await png(canvas)).arrayBuffer();
      const entry=new ZipPassThrough(filename(i));
      zip.add(entry);
      entry.push(new Uint8Array(data),true);
      await flush();
    }
    if(cancelled())throw new DOMException('已取消','AbortError');
    zip.end();
    await flush();
    if(out)await out.close();
    else download(new Blob(chunks,{type:'application/zip'}),name);
  }catch(e){
    zip.terminate();
    if(out)await out.abort().catch(()=>{});
    throw e;
  }
}
