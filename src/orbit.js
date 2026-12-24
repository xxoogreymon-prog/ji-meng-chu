import {Vector3, Quaternion, Euler, MathUtils} from 'three';
const smooth=MathUtils.smootherstep,rad=Math.PI/180;
const vec=(...args)=>new Vector3(...args);
export const orbitStart=c=>c.rise+c.hold;

// 正交相机推近后锁定倍率。以果柄根部为锚点，构图偏移使用输出画幅的像素。
export function orbit(camera,apple,t,c){
  const dt=t-orbitStart(c);
  const push=dt>=c.pushTime-1e-9?1:smooth(dt,0,c.pushTime);
  const time=dt-c.pushTime;
  const drift=c.cruise*smooth(time,-.45,.85);
  const pitch=(c.elevation+1.55*drift*Math.sin(time*.89))*rad;
  const yaw=(-c.turn+3.6*drift*Math.sin(time*.68))*rad;
  const local=new Quaternion().setFromEuler(new Euler(-pitch,yaw,.07+.009*drift*Math.sin(time*.74),'YXZ'));
  camera.quaternion.identity().slerp(apple.quaternion.clone().multiply(local),push);
  camera.zoom=Math.pow(c.closeZoom,push);
  camera.updateProjectionMatrix();
  const x=c.focusX+15*drift*Math.sin(time*.97);
  const y=c.focusY+11*drift*Math.sin(time*1.21);
  const target=apple.position.clone().multiplyScalar(push)
    .add(vec(0,.592*apple.scale.y,0).applyQuaternion(apple.quaternion).multiplyScalar(push));
  const offset=vec(-x*push/camera.zoom,-y*push/camera.zoom,2200).applyQuaternion(camera.quaternion);
  camera.position.copy(target).add(offset);
  camera.updateMatrixWorld();
  return apple.position.clone().project(camera);
}
