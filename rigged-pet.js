import {createGardenPose,seatedPose,napBlend} from './garden-pose.js';
import {supportJoints} from './joint-support.js';
import {finish} from './surface-detail.js?v=20261216-coat2';
// Rigged (skeleton-animated) pets loaded from GLB files made in Blender.
// The park keeps deciding where a pet stands and what it is doing; this module
// only turns that state into skeletal animation. A rigged pet exposes the same
// parts as the code-built one (group, root, head, legs, tail, body, nibble), so
// the park can swap between them, and falls back to the old model when a file
// is missing.
import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {clone} from './vendor/SkeletonUtils.js';

// One entry per companion, keyed species:id like the park's own choice (park-data.js petStyles).
// headCentre is the middle of the skull in the model; headScale maps the park's
// old head offsets (crown, mouth) onto this model's head size; mouth is where
// the lips are in the model, used to bring them to a water bowl. The numbers come
// from design/blender/rig/<id>.json, written by tools/blender/rig_pet.py.
const model=(id,version)=>new URL(`./models/${id}.glb?v=${version}-coat3`,import.meta.url).href;
export const riggedPets={
  'dog:corgi':{url:model('corgi','20261203-corgi9'),headCentre:[0,.9,.559],headScale:.58,mouth:[0,.8,.84],cycleDistance:.9},
  'dog:maltipoo':{url:model('maltipoo','20261203-park1'),headCentre:[0,.969,.394],headScale:.513,mouth:[0,.881,.633],cycleDistance:.818},
  'dog:bichon':{url:model('bichon','20261216-face5'),headCentre:[0,1.012,.377],headScale:.535,mouth:[0,.92,.627],cycleDistance:.705},
  'dog:jindo':{url:model('jindo','20261203-park1'),headCentre:[0,1.212,.483],headScale:.713,mouth:[0,1.088,.816],cycleDistance:1.175},
  'dog:bordercollie':{url:model('bordercollie','20261203-park1'),headCentre:[0,1.294,.485],headScale:.713,mouth:[0,1.171,.817],cycleDistance:1.156},
  'dog:retriever':{url:model('retriever','20261203-park1'),headCentre:[0,1.435,.58],headScale:.758,mouth:[0,1.304,.933],cycleDistance:1.212},
  'cat:russianblue':{url:model('russianblue','20261203-park1'),headCentre:[0,.85,.307],headScale:.513,mouth:[0,.762,.546],cycleDistance:.846},
  'cat:cheese':{url:model('cheese','20261203-park1'),headCentre:[0,.872,.404],headScale:.513,mouth:[0,.783,.643],cycleDistance:.836},
  'cat:tuxedo':{url:model('tuxedo','20261203-park1'),headCentre:[0,.835,.379],headScale:.513,mouth:[0,.747,.618],cycleDistance:.832},
  'cat:koreanshorthair':{url:model('koreanshorthair','20261203-park1'),headCentre:[0,.859,.403],headScale:.513,mouth:[0,.771,.642],cycleDistance:.815},
  'cat:angora':{url:model('angora','20261203-park1'),headCentre:[0,.91,.36],headScale:.535,mouth:[0,.818,.609],cycleDistance:.869},
  'cat:siamese':{url:model('siamese','20261203-park1'),headCentre:[0,.832,.406],headScale:.513,mouth:[0,.744,.645],cycleDistance:.843}
};
// Ground fits sampled on the skinned models. Pairs are milliradians about X
// and vertical correction in thousandths of a model unit at quarter steps
// of picnicRest, followed by the settled seated pair.
const groundFit={
  corgi:[0,0,12,11,13,18,-15,25,-89,37,193,33],
  maltipoo:[0,0,-12,27,-9,36,-14,27,-127,32,184,57],
  bichon:[0,0,0,24,1,35,-9,31,-137,39,157,48],
  jindo:[0,0,-12,55,-12,67,-8,37,-56,-5,5,-17],
  bordercollie:[0,0,5,43,6,58,-33,57,-126,50,13,-24],
  retriever:[0,0,-6,46,-3,61,-19,52,-111,44,1,-20],
  russianblue:[0,0,-11,34,34,57,65,55,-53,-23,-4,-11],
  cheese:[0,0,-37,24,-47,31,-61,16,-90,-19,-21,-20],
  tuxedo:[0,0,-53,17,-65,22,-86,2,-151,-25,-1,-19],
  koreanshorthair:[0,0,-9,21,-39,25,-76,6,-135,-27,74,-2],
  angora:[0,0,-9,32,-17,40,-27,23,-43,-16,6,-11],
  siamese:[0,0,-14,36,-27,44,-42,26,-63,-16,-4,-11]
};
const loaded=new Map(),pending=new Map();
export const riggedPetReady=key=>loaded.has(key);
export function loadRiggedPet(key){
  if(!riggedPets[key])return Promise.reject(new Error('no rigged model for '+key));
  if(!pending.has(key))pending.set(key,new GLTFLoader().loadAsync(riggedPets[key].url).then(gltf=>{loaded.set(key,gltf);return gltf;}).catch(error=>{pending.delete(key);throw error;}));
  return pending.get(key);
}
export function createRiggedPet(key){
  const config=riggedPets[key],gltf=loaded.get(key),group=new THREE.Group(),root=new THREE.Group(),model=clone(gltf.scene);
  group.add(root);root.add(model);
  const bones={};
  model.traverse(object=>{
    if(object.isMesh){object.castShadow=object.receiveShadow=true;object.frustumCulled=false;}
    if(object.isBone)bones[object.userData.name||object.name]=object;
  });
  const supports=[];
  model.traverse(object=>{
    if(object.isSkinnedMesh){
      supports.push(supportJoints(object));
      const curly=key==='dog:maltipoo'||key==='dog:bichon';
      const long=key==='cat:angora'||key==='dog:bordercollie'||key==='dog:retriever';
      finish(object.material,curly?'curls':long?'plume':'fur',curly?.47:long?.37:.21);
    }
  });
  const headBone=bones.head;
  // The head anchor follows the head bone, so the petting hand and the snack
  // find the crown and the mouth whatever the animation is doing.
  const head=new THREE.Object3D();head.matrixAutoUpdate=false;root.add(head);
  model.updateWorldMatrix(true,true);
  const modelInverse=new THREE.Matrix4().copy(model.matrixWorld).invert();
  const restOffset=new THREE.Matrix4().multiplyMatrices(modelInverse,headBone.matrixWorld).invert()
    .multiply(new THREE.Matrix4().compose(new THREE.Vector3(...config.headCentre),new THREE.Quaternion(),new THREE.Vector3().setScalar(config.headScale)));
  const placeHead=()=>{
    model.updateWorldMatrix(true,true);
    head.matrix.copy(modelInverse.copy(model.matrixWorld).invert()).multiply(headBone.matrixWorld).multiply(restOffset);
    head.matrixWorldNeedsUpdate=true;
  };
  placeHead();
  // Reaching: after the animation has posed the skeleton, the neck and head turn
  // a little further so the lips arrive at a point in the world (the water bowl).
  const mouthLocal=new THREE.Vector3(...config.mouth).applyMatrix4(model.matrixWorld).applyMatrix4(new THREE.Matrix4().copy(headBone.matrixWorld).invert());
  const reachBones=[bones.head,bones.neck].filter(Boolean),lips=new THREE.Vector3(),joint=new THREE.Vector3(),want=new THREE.Vector3(),swing=new THREE.Quaternion(),worldTurn=new THREE.Quaternion(),parentTurn=new THREE.Quaternion();
  // A bone the playing clip does not animate keeps whatever it was last given, so
  // the turn added here is taken off again before the next frame is posed.
  let posed=null;
  const reach=(target,blend)=>{
    posed=reachBones.map(bone=>bone.quaternion.clone());
    for(let pass=0;pass<5;pass++)for(const bone of reachBones){
      model.updateWorldMatrix(true,true);
      headBone.localToWorld(lips.copy(mouthLocal));bone.getWorldPosition(joint);
      swing.setFromUnitVectors(lips.sub(joint).normalize(),want.copy(target).sub(joint).normalize());
      bone.getWorldQuaternion(worldTurn);bone.parent.getWorldQuaternion(parentTurn);
      bone.quaternion.copy(parentTurn.invert().multiply(swing.multiply(worldTurn)));
    }
    reachBones.forEach((bone,i)=>{const solved=bone.quaternion.clone();bone.quaternion.copy(posed[i]).slerp(solved,blend);});
  };
  // Fold each leg under its own hip height. The front elbows bend back and the paws reach forward.
  const cat=key.startsWith('cat:');
  const gardenPose=createGardenPose(bones,root,cat);
  const jointHeight=name=>bones[name].getWorldPosition(new THREE.Vector3()).y;
  const foreThigh=jointHeight('frontUpper.L')-jointHeight('frontLower.L');
  const foreShin=jointHeight('frontLower.L')-jointHeight('frontPaw.L');
  const upperAngle=cat?.92:-.82,lowerAngle=cat?-1.26:-1.52;
  const restDrop=foreThigh*(1-Math.cos(upperAngle))+foreShin*(1-Math.cos(lowerAngle));
  const picnicJoints=[],rotation=new THREE.Quaternion(),angles=new THREE.Euler();
  function picnicJoint(name,pitch,yaw=0,roll=0){
    const bone=bones[name];
    if(!bone)return;
    const axes=bone.getWorldQuaternion(new THREE.Quaternion());
    const offset=rotation.setFromEuler(angles.set(pitch,yaw,roll,'YXZ')).clone();
    offset.premultiply(axes.clone().invert()).multiply(axes);
    picnicJoints.push({bone,offset,original:new THREE.Quaternion()});
  }
  for(const [side,sign] of [['R',-1],['L',1]]){
    picnicJoint('frontUpper.'+side,upperAngle,0,sign*.09);
    picnicJoint('frontLower.'+side,lowerAngle-upperAngle);
    picnicJoint('frontPaw.'+side,-lowerAngle);
    picnicJoint('hindUpper.'+side,-1.22,0,sign*.21);
    picnicJoint('hindLower.'+side,2.45);
    picnicJoint('hindPaw.'+side,-1.23);
  }
  picnicJoint('neck',cat?-.20:-.24,cat?.32:.19);
  picnicJoint('head',cat?-.23:-.34,cat?.40:.24,.12);
  if(cat){
    picnicJoint('hips',0,-.38);
    picnicJoint('chest',0,.30);
    picnicJoint('tail',-.56,-.76,.68);
    picnicJoint('tail2',-.25,-.70,.24);
    picnicJoint('tail3',-.12,-.46);
  }
  let picnicPosed=false;
  const mixer=new THREE.AnimationMixer(model),actions={};
  for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
  let current=null;
  const play=name=>{
    const next=actions[name]||actions.Idle;if(!next||next===current)return;
    next.reset().play();
    if(current)current.crossFadeTo(next,name==='Walk'||current===actions.Walk?.18:.3,false);
    current=next;
  };
  play('Idle');
  const fit=groundFit[key.split(':')[1]];
  const weight=a=>a?.isRunning()?a.getEffectiveWeight():0;
  const neckBase=new THREE.Quaternion();
  const neckAxis=new THREE.Vector3(1,0,0).applyQuaternion(bones.neck.getWorldQuaternion(new THREE.Quaternion()).invert());
  let neckAdjusted=false;
  const spare=()=>new THREE.Object3D();
  // walkSpeed: ground covered per second when the walk plays at its own pace
  return {group,root,head,rigged:true,walkSpeed:actions.Walk?config.cycleDistance/actions.Walk.getClip().duration:0,legs:[spare(),spare(),spare(),spare()],tail:spare(),body:spare(),nibble:spare(),
    // state: seated, stride (0..1), speed (units per second), petting, drinking, eating,
    // reach (world point for the lips, or null) and reachBlend (0..1)
    gardenPaw:gardenPose.paw,
    animate(dt,state){
      gardenPose.restore();
      play(state.eating?'Eat':(state.seated||seatedPose(state.pose))?(state.petting?'SitPet':'SitIdle'):state.petting?'Pet':state.drinking?'Drink':state.stride>.25?'Walk':'Idle');
      // Steps keep pace with the ground actually covered, so the paws do not skate.
      if(actions.Walk)actions.Walk.timeScale=THREE.MathUtils.clamp(state.speed/(config.cycleDistance/actions.Walk.getClip().duration),.5,2.4);
      root.position.y=0;root.rotation.x=0;
      if(posed){reachBones.forEach((bone,i)=>bone.quaternion.copy(posed[i]));posed=null;}
      if(picnicPosed)for(const joint of picnicJoints)joint.bone.quaternion.copy(joint.original);
      if(neckAdjusted)bones.neck.quaternion.copy(neckBase);
      mixer.update(dt);
      const rest=THREE.MathUtils.clamp(state.picnicRest||(!cat?napBlend(state.pose):0),0,1);
      picnicPosed=rest>0;
      if(picnicPosed){
        root.position.y=-restDrop*rest;
        for(const joint of picnicJoints){
          joint.original.copy(joint.bone.quaternion);
          joint.bone.quaternion.multiply(rotation.identity().slerp(joint.offset,rest));
        }
      }
      const sit=Math.min(1,weight(actions.SitIdle)+weight(actions.SitPet))*(1-rest);
      const step=Math.min(3,Math.floor(rest*4)),i=step*2,f=rest*4-step;
      root.rotation.x=(fit[i]*(1-f)+fit[i+2]*f+fit[10]*sit)*.001;
      root.position.y+=(fit[i+1]*(1-f)+fit[i+3]*f+fit[11]*sit)*.001;
      // Keep the gaze on the walker when the short-legged dogs tip forward.
      neckAdjusted=sit>0&&fit[10]>100;
      if(neckAdjusted){
        neckBase.copy(bones.neck.quaternion);
        bones.neck.quaternion.multiply(rotation.setFromAxisAngle(neckAxis,-sit*fit[10]*.001));
      }
      if(state.reach&&state.reachBlend>0)reach(state.reach,Math.min(1,state.reachBlend));
      if(state.pose)gardenPose.apply(state.pose);
      for(const support of supports)support();
      placeHead();
    },
    dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);}
  };
}
