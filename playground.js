import * as THREE from './vendor/three.module.min.js';
import {playgroundSite,insidePlayground,terrainHeight} from './park-data.js?v=20261212-scene5';

const up=new THREE.Vector3(0,1,0);
// A thrown ball must land this far inside the fence and this far from the walker.
const throwInset=.85,minimumThrow=2;
const clamp01=value=>THREE.MathUtils.clamp(value,0,1);
const ballRadius=.19;
const ballSeam=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
  const t=i/48*Math.PI*2,roll=Math.sin(t*2)*.54;
  return new THREE.Vector3(Math.cos(t)*Math.cos(roll),Math.sin(roll),Math.sin(t)*Math.cos(roll)).multiplyScalar(ballRadius);
}),true),48,.011,5,true);
const mouseTail=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
  new THREE.Vector3(0,0,-.12),new THREE.Vector3(.01,.03,-.24),new THREE.Vector3(.085,.09,-.31),new THREE.Vector3(.13,.16,-.37)
]),12,.018,5);

// How the other dogs and cats on the field react to play. Plain numbers in and out,
// so the rules can be checked without three.js. Only the walker's own friend ever
// touches the ball; the others follow part of the way and stop to watch.
export const visitorRules={ballShare:.5,ballMax:3.5,ballKeep:2.2,wandNear:2.75,wandFar:3.25,friendKeep:1.8,spacing:1.4,inset:1.2};
const keepOnField=({x,z})=>({
  x:Math.min(playgroundSite.x+playgroundSite.rx-visitorRules.inset,Math.max(playgroundSite.x-playgroundSite.rx+visitorRules.inset,x)),
  z:Math.min(playgroundSite.z+playgroundSite.rz-visitorRules.inset,Math.max(playgroundSite.z-playgroundSite.rz+visitorRules.inset,z))
});
// Where a visitor that stood at `from` when the ball was thrown stops to watch it land.
export function visitorBallSpot(from,ball){
  const {ballShare,ballMax,ballKeep}=visitorRules;
  const dx=ball.x-from.x,dz=ball.z-from.z,distance=Math.hypot(dx,dz);
  if(distance<1e-6)return keepOnField({x:from.x+ballKeep,z:from.z});
  // Already too close: step back to the watching distance instead.
  if(distance<ballKeep)return keepOnField({x:ball.x-dx/distance*ballKeep,z:ball.z-dz/distance*ballKeep});
  const run=Math.min(ballMax,distance*ballShare,distance-ballKeep);
  return keepOnField({x:from.x+dx/distance*run,z:from.z+dz/distance*run});
}
// Where a visitor sits or stands to follow the wand tip: on its own side of the tip,
// 2.75 or 3.25 away (by slot), clear of the walker's friend and of the other watchers.
export function visitorWandSpot(from,tip,friend,slot=0,others=[]){
  const {wandNear,wandFar,friendKeep,spacing}=visitorRules;
  const radius=slot%2?wandFar:wandNear,base=Math.atan2(from.x-tip.x,from.z-tip.z);
  let fallback=null;
  for(let k=0;k<=14;k++){
    const turn=(k%2?1:-1)*Math.ceil(k/2)*.45,angle=base+turn;
    const spot={x:tip.x+Math.sin(angle)*radius,z:tip.z+Math.cos(angle)*radius};
    const onField=keepOnField(spot);
    if(Math.hypot(onField.x-spot.x,onField.z-spot.z)>1e-9)continue;
    fallback??=spot;
    if(Math.hypot(spot.x-friend.x,spot.z-friend.z)<friendKeep)continue;
    if(others.some(o=>Math.hypot(spot.x-o.x,spot.z-o.z)<spacing))continue;
    return spot;
  }
  return fallback??keepOnField({x:tip.x+Math.sin(base)*radius,z:tip.z+Math.cos(base)*radius});
}

export function createPlayground({scene,ball,cylinder,reducedMotion}){
  function toySphere(parent,color,seam=false){
    const group=new THREE.Group();parent.add(group);
    ball(color,[0,0,0],[ballRadius,ballRadius,ballRadius],group);
    if(seam)group.add(new THREE.Mesh(ballSeam,new THREE.MeshStandardMaterial({color:'#f6f1d9'})));
    return group;
  }
  function mouseToy(parent){
    const group=new THREE.Group();parent.add(group);
    ball('#ad7274',[0,0,-.036],[.116,.09,.165],group,false);
    ball('#af7779',[0,.012,.105],[.08,.071,.083],group,false);
    for(const side of [-1,1]){
      ball('#e4b69f',[side*.067,.071,.07],[.038,.047,.03],group,false);
      ball('#443332',[side*.047,.034,.161],[.014,.013,.012],group,false);
    }
    ball('#70474b',[0,.007,.184],[.022,.015,.016],group,false);
    group.add(new THREE.Mesh(mouseTail,new THREE.MeshStandardMaterial({color:'#dfae9a',roughness:1})));
    return group;
  }
  const toyBall=new THREE.Group();scene.add(toyBall);
  const tennis=toySphere(toyBall,'#bad56b',true),rubber=toySphere(toyBall,'#d68b62');
  const rod=cylinder('#a47958',[0,0,0],[.032,1,.032],scene,false);
  const linePoints=new THREE.BufferAttribute(new Float32Array(6),3);
  const line=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',linePoints),new THREE.LineBasicMaterial({color:'#655346'}));
  line.frustumCulled=false;scene.add(line);
  const mouse=new THREE.Group();scene.add(mouse);
  const feltMouse=mouseToy(mouse),feather=new THREE.Group();mouse.add(feather);
  ball('#ad6466',[0,.04,0],[.08,.24,.036],feather,false).rotation.z=-.42;
  ball('#e4b274',[.07,.02,0],[.063,.215,.045],feather,false).rotation.z=.25;
  const ballTarget=new THREE.Vector3(),launch=new THREE.Vector3(),tip=new THREE.Vector3(),rodDirection=new THREE.Vector3();
  const catAim=new THREE.Vector3(),catOffset=new THREE.Vector3(),dogWrist=new THREE.Vector3(),catWrist=new THREE.Vector3();
  // While the ball waits in the hand, a faint ring marks the nearest allowed throw and
  // a faint band traces where the throwable lawn ends inside the fence.
  const rangeMaterial=new THREE.MeshBasicMaterial({color:'#fbf6dc',transparent:true,opacity:.5,depthWrite:false});
  const reachRing=new THREE.Mesh(new THREE.RingGeometry(minimumThrow-.06,minimumThrow+.06,56),rangeMaterial);
  reachRing.rotation.x=-Math.PI/2;scene.add(reachRing);
  const edgeX=playgroundSite.rx-throwInset,edgeZ=playgroundSite.rz-throwInset,band=.14;
  const edgeShape=new THREE.Shape([new THREE.Vector2(-edgeX,-edgeZ),new THREE.Vector2(edgeX,-edgeZ),new THREE.Vector2(edgeX,edgeZ),new THREE.Vector2(-edgeX,edgeZ)]);
  edgeShape.holes.push(new THREE.Path([new THREE.Vector2(-edgeX+band,-edgeZ+band),new THREE.Vector2(-edgeX+band,edgeZ-band),new THREE.Vector2(edgeX-band,edgeZ-band),new THREE.Vector2(edgeX-band,-edgeZ+band)]));
  const fieldEdge=new THREE.Mesh(new THREE.ShapeGeometry(edgeShape),rangeMaterial);
  fieldEdge.rotation.x=-Math.PI/2;fieldEdge.position.set(playgroundSite.x,.1,playgroundSite.z);scene.add(fieldEdge);
  let play=null;

  function stop(){
    play=null;
    toyBall.visible=rod.visible=line.visible=mouse.visible=reachRing.visible=fieldEdge.visible=false;
  }
  stop();

  // Play starts wherever the walker stands inside the fence. A cat's wand works in a
  // fan in front of the walker, who first turns toward the open middle of the field.
  function start(cat,petPosition,toy,personPosition,facing){
    const origin=personPosition.clone();origin.y=0;
    const toMiddle=Math.hypot(playgroundSite.x-origin.x,playgroundSite.z-origin.z);
    const yaw=cat&&toMiddle>.5?Math.atan2(playgroundSite.x-origin.x,playgroundSite.z-origin.z):facing;
    play={cat,elapsed:0,goal:petPosition.clone(),gaze:null,hop:0,round:null,wrist:cat?catWrist:dogWrist,origin,yaw,center:new THREE.Vector3()};
    if(cat){
      play.center.set(origin.x+Math.sin(yaw)*2.3,.35,origin.z+Math.cos(yaw)*2.3);
      setCatAim(2.75,0);
    }else play.center.set(playgroundSite.x,.35,playgroundSite.z);
    mouse.position.copy(catAim);
    reachRing.position.set(origin.x,terrainHeight(origin.x,origin.z)+.09,origin.z);
    tennis.visible=toy==='tennis';rubber.visible=toy==='rubber';
    feltMouse.visible=toy==='mouse';feather.visible=toy==='feather';
    toyBall.visible=!cat;
    rod.visible=line.visible=mouse.visible=cat;
  }

  function setCatAim(forward,side){
    const {origin,yaw}=play,sin=Math.sin(yaw),cos=Math.cos(yaw),inset=1.2;
    const x=THREE.MathUtils.clamp(origin.x+sin*forward+cos*side,playgroundSite.x-playgroundSite.rx+inset,playgroundSite.x+playgroundSite.rx-inset);
    const z=THREE.MathUtils.clamp(origin.z+cos*forward-sin*side,playgroundSite.z-playgroundSite.rz+inset,playgroundSite.z+playgroundSite.rz-inset);
    catAim.set(x,terrainHeight(x,z)+.48,z);
  }

  // Returns 'thrown', or why the ball cannot go there: 'outside', 'too-close' or 'blocked'.
  function throwBall(point,personPosition,petPosition,clearGround){
    if(!play||play.cat||play.round)return null;
    const range=Math.hypot(point.x-personPosition.x,point.z-personPosition.z);
    if(!insidePlayground(point.x,point.z,throwInset))return 'outside';
    if(range<minimumThrow)return 'too-close';
    if(!clearGround(petPosition,point))return 'blocked';
    ballTarget.set(point.x,terrainHeight(point.x,point.z)+ballRadius,point.z);
    play.round={elapsed:0,landAt:.42+Math.min(1.55,.54+range*.064),timeout:5+range*.52,caughtAt:null,home:petPosition.clone(),target:ballTarget};
    return 'thrown';
  }

  function aimCat(point){
    if(!play?.cat)return;
    const dx=point.x-play.origin.x,dz=point.z-play.origin.z,sin=Math.sin(play.yaw),cos=Math.cos(play.yaw);
    setCatAim(THREE.MathUtils.clamp(dx*sin+dz*cos,1.5,4.2),THREE.MathUtils.clamp(dx*cos-dz*sin,-1.8,1.8));
    play.lastAim=play.elapsed;
  }

  function advance(dt,petPosition){
    if(!play)return null;
    play.elapsed+=dt;
    if(play.cat){
      const moving=mouse.position.distanceTo(catAim)>.08;
      mouse.position.lerp(catAim,1-Math.exp(-dt*8));
      catOffset.subVectors(catAim,mouse.position);
      if(moving)mouse.rotation.y=Math.atan2(catOffset.x,catOffset.z);
      play.goal.copy(mouse.position).add(catOffset.set(.62,0,.08));
      play.gaze=mouse.position;
      const reacted=play.elapsed-(play.lastAim??-10)<.7;
      const close=Math.hypot(petPosition.x-mouse.position.x,petPosition.z-mouse.position.z)<1.4;
      play.hop=reacted&&close&&!reducedMotion?Math.max(0,Math.sin(play.elapsed*12)-.72)*.8:0;
      const side=(catAim.x-play.origin.x)*Math.cos(play.yaw)-(catAim.z-play.origin.z)*Math.sin(play.yaw);
      catWrist.set(.43+THREE.MathUtils.clamp(side*.12,-.2,.2),1.36,.54);
      return null;
    }
    const round=play.round,t=round?.elapsed??0;
    reachRing.visible=fieldEdge.visible=!round;
    rangeMaterial.opacity=reducedMotion?.5:.42+Math.sin(play.elapsed*2.2)*.1;
    dogWrist.set(.43,1.16+Math.sin(Math.PI*clamp01(t/.62))*.22,t<.59 ? .61 : .24);
    if(!round)return null;
    round.elapsed+=dt;
    if(t>=.38)play.goal.copy(round.caughtAt===null?ballTarget:round.home);
    if(t>=round.landAt&&round.caughtAt===null&&Math.hypot(petPosition.x-ballTarget.x,petPosition.z-ballTarget.z)<.68)round.caughtAt=t;
    const returned=round.caughtAt!==null&&t>round.caughtAt+.25&&Math.hypot(petPosition.x-round.home.x,petPosition.z-round.home.z)<.42;
    if(!returned&&t<round.timeout)return null;
    play.round=null;
    play.goal.copy(round.home);
    return returned?'returned':'ended';
  }

  function afterPose(hand,pet){
    if(!play)return;
    if(play.cat){
      rodDirection.copy(mouse.position).sub(hand);rodDirection.y=.56;
      rodDirection.normalize().multiplyScalar(1.52);
      tip.copy(hand).add(rodDirection);
      rod.position.copy(hand).lerp(tip,.5);
      rod.scale.y=rodDirection.length();
      rod.quaternion.setFromUnitVectors(up,rodDirection.normalize());
      linePoints.setXYZ(0,tip.x,tip.y,tip.z);
      linePoints.setXYZ(1,mouse.position.x,mouse.position.y+.13,mouse.position.z);
      linePoints.needsUpdate=true;
      return;
    }
    const {round}=play;
    if(!round||round.elapsed<.42){
      launch.copy(hand);toyBall.position.copy(hand);
    }else if(round.caughtAt!==null){
      toyBall.position.copy(pet.head.localToWorld(new THREE.Vector3(0,-.1,.52)));
    }else{
      const travel=clamp01((round.elapsed-.42)/(round.landAt-.42));
      toyBall.position.lerpVectors(launch,ballTarget,travel);
      toyBall.position.y+=Math.sin(travel*Math.PI)*1.36;
      toyBall.rotation.x=round.elapsed*8;
    }
  }

  return {start,stop,throwBall,aimCat,advance,afterPose,active:()=>play};
}
