import * as T from './vendor/three.module.min.js';

const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const pulse=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));
export const seatedPose=pose=>pose?.kind==='paw'||pose?.kind==='butterfly';
export const touchAt=t=>pulse(t,1.95,2.58,2.76,3.26);

// Apply offsets in the bind axes of each breed. Restore before the mixer writes
// the next frame, including joints with no track in the current animation.
export function createGardenPose(bones,root,cat){
  const pos=b=>b.getWorldPosition(new T.Vector3());
  const axes={},saved=new Map(),q=new T.Quaternion(),e=new T.Euler();
  for(const [name,b] of Object.entries(bones))axes[name]=b.getWorldQuaternion(new T.Quaternion());
  const upper=pos(bones['frontUpper.L']),lower=pos(bones['frontLower.L']),ankle=pos(bones['frontPaw.L']);
  const h=upper.y-lower.y,k=lower.y-ankle.y,leg=h+k;
  const pivot=pos(bones.chest),base=upper.clone().sub(pivot);
  const reachAxis=new T.Vector3(0,0,1).applyQuaternion(axes.chest.clone().invert());
  const sides=['L','R'],shoulders=sides.map(s=>bones['frontUpper.'+s]);
  const origins=shoulders.map(b=>b.position.clone());
  const left=upper.x>0?'L':'R',mirror=left==='L'?'R':'L';
  function turn(name,pitch,yaw=0,roll=0){
    const bone=bones[name];if(!bone)return;
    if(!saved.has(bone))saved.set(bone,bone.quaternion.clone());
    q.setFromEuler(e.set(pitch,yaw,roll,'YXZ'));
    bone.quaternion.multiply(q.premultiply(axes[name].clone().invert()).multiply(axes[name]));
  }
  function restore(){
    if(!saved.size)return;
    for(const [b,r] of saved)b.quaternion.copy(r);
    saved.clear();
    shoulders.forEach((b,i)=>b.position.copy(origins[i]));
  }
  function apply({kind,t,flip=false}){
    const a=pulse(t,.68,2.08,3.92,5.16),look=pulse(t,.26,1.37,4.23,5.58);
    const sway=look*Math.sin(2.1*t),sign=flip?-1:1;
    if(kind==='bow'){
      // Scale the chest angle and forward reach to leg length, especially for the corgi.
      const drop=Math.min(.49,.64*leg/base.z)*a*(1+.024*Math.sin(5*t));
      const reach=leg*.28*a;
      const dy=leg+base.y*(Math.cos(drop)-1)-(base.z+reach)*Math.sin(drop);
      const dz=Math.sqrt(Math.max(0,leg*leg-dy*dy))*.996;
      const elbow=Math.acos(T.MathUtils.clamp((dy*dy+dz*dz-h*h-k*k)/(2*h*k),-1,1));
      const thigh=-Math.atan2(dz,dy)+Math.atan2(k*Math.sin(elbow),h+k*Math.cos(elbow));
      const tilt=.066*a**3;
      root.rotation.x-=tilt;
      root.position.y+=tilt*Math.abs(posInBindHindZ);
      turn('chest',drop);
      shoulders.forEach((b,i)=>{
        b.position.addScaledVector(reachAxis,reach);
        turn('frontUpper.'+sides[i],thigh-drop);
        turn('frontLower.'+sides[i],-elbow);
        turn('frontPaw.'+sides[i],elbow-thigh+tilt);
      });
      turn('neck',-.32*drop+.027*sway);
      turn('head',-.25*drop+.085*pulse(t,.21,.59,.69,1.18),.064*sway,-.08*a);
      turn('tail',-.14*a,.31*Math.sin(t*6.28)*look);
      turn('tail2',0,.12*Math.sin(t*6.28-.55)*look);
    }else if(kind==='nap'){
      const settle=pulse(t,.35,2.24,3.8,5.52),curl=pulse(t,1.26,2.79,3.72,4.83);
      if(cat){
        const bend=1.475*settle;
        root.position.y-=leg*(1-Math.cos(bend))-.005*settle;
        for(const s of sides)for(const part of ['front','hind']){
          const angle=part==='front'?bend:-bend;
          turn(part+'Upper.'+s,angle,0,(s===left?1:-1)*.15*settle);
          turn(part+'Lower.'+s,-2*angle);
          turn(part+'Paw.'+s,angle);
        }
        turn('tail',.48*settle,1.06*settle);turn('tail2',.13*settle,.88*settle);turn('tail3',.07*settle,.5*settle);
      }
      turn('neck',(cat?.63:.35)*curl,-.29*curl);
      turn('head',(cat?.51:.41)*curl+.024*sway,-.14*curl,.1*curl);
    }else{
      const paw=flip?mirror:left,reach=kind==='butterfly',tap=reach?touchAt(t):0;
      const lift=pulse(t,.91,2.16,3.63,4.81);
      // Transfer weight before lifting a paw. Let the wrist uncurl last.
      turn('chest',0,0,sign*.028*pulse(t,.6,1.52,4.18,5.04));
      turn('frontUpper.'+paw,-(reach?1.12*lift+.38*tap:1.29*lift),0,sign*.085*lift);
      turn('frontLower.'+paw,-(reach?.88*lift-.24*tap:.67*lift));
      turn('frontPaw.'+paw,.79*pulse(t,1.08,2.21,3.74,4.72)-.29*tap);
      turn('neck',(reach?.03:-.09)*look,sign*.08*look);
      turn('head',reach?.075*look+.21*tap:.036*sway,sign*.095*look,sign*(reach?-.1:.26)*look);
    }
  }
  const posInBindHindZ=pos(bones['hindPaw.L']).z;
  return {apply,restore,paw:flip=>pos(bones['frontPaw.'+(flip?mirror:left)])};
}
export function napBlend(pose){return pose?.kind==='nap'?pulse(pose.t,.35,2.24,3.8,5.52):0}
