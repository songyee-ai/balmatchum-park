import {Vector3} from './vendor/three.module.min.js';

// One step of the walk. Leg 0 is the right leg and turns back when positive; arm side -1 is the right
// arm and reaches forward when positive. So giving an arm the number of the leg on its own side makes
// the two go opposite ways: the right hand comes forward with the left foot.
export const legSwing=(cycle,leg)=>Math.sin(cycle+leg*Math.PI);
export const armSwing=(cycle,side)=>legSwing(cycle,side>0?1:0);

// Two-bone arm placement. The wrist stays on its target and no arm stretches
// beyond the model's limb lengths. The elbow is steered towards a pole that
// points behind, below and slightly outside the shoulder, the way a human elbow
// folds: back when the hand hangs, down and out when the hand reaches forward.
export function solveArm(shoulder,target,side=1,upperLength=.52,lowerLength=.54,elbowDirection=null){
  const direction=target.clone().sub(shoulder),rawDistance=direction.length();
  const d=Math.min(upperLength+lowerLength-.001,Math.max(.04,rawDistance));
  if(rawDistance<1e-8)direction.set(0,-1,0);else direction.divideScalar(rawDistance);
  const along=(upperLength**2-lowerLength**2+d*d)/(2*d);
  const height=Math.sqrt(Math.max(0,upperLength**2-along**2));
  const pole=elbowDirection||new Vector3(side*.5,-.35,-.8);
  const bend=pole.clone().addScaledVector(direction,-pole.dot(direction));
  if(bend.length()<.01)bend.set(side,0,0);bend.normalize();
  const elbow=shoulder.clone().addScaledVector(direction,along).addScaledVector(bend,height);
  const wrist=shoulder.clone().addScaledVector(direction,d);
  return {elbow,wrist,error:wrist.distanceTo(target)};
}
