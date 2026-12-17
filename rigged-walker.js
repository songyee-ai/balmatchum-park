import {supportJoints} from './joint-support.js';
import {finish} from './surface-detail.js';
// The walker as a skinned model (dist/models/walker.glb, made by tools/blender/rig_walker.py).
// The park keeps posing the walker the way it always has: it turns two legs and two
// knees, lowers and tilts the body, and asks for a wrist position per arm. This
// module carries those instructions over to the skeleton, so walking, sitting,
// stroking, the cafe and the photo poses keep working with the new body.
// The file has no baked animations; every number the park needs (shoulder, limb
// lengths, mouth, seat) is read from the bones.
// Expressions are two things changed together: the texture (the drawn face) and a
// morph target of the same name (the eyelids level, the mouth hollows), so the face
// changes shape and not only its paint.
import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

export const walkerUrl=new URL('./models/walker.glb?v=20261216-hair1',import.meta.url).href;
const faceUrl=name=>new URL(`./models/walker-faces/${name}.webp?v=20261212-walker23`,import.meta.url).href;
let pending=null;
export const loadWalker=()=>pending||(pending=new GLTFLoader().loadAsync(walkerUrl).catch(error=>{pending=null;throw error;}));

const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
const HAT_BACK=.14,BRIM_UP=0;  // the park looks down on the walker: the hat sits a little further back and the front of its brim is turned up, or it would hide the face
const SEAT_HEIGHT=.8;       // seat surface above the walker's own ground point: benches put pets at .92 and the walker at .12

// person: what makeHuman() returned. Its group and root stay; the code-built parts
// are hidden and legs, knees, arms and head become handles for the skeleton.
export function dressWalker(person,gltf){
  const model=gltf.scene,root=person.root;
  person.classic.forEach(part=>{part.visible=false;});
  root.add(model);
  const bones={};
  let material=null,shapes=null;
  model.traverse(object=>{
    if(object.isMesh){object.castShadow=object.receiveShadow=true;object.frustumCulled=false;material=object.material;if(object.morphTargetDictionary)shapes=object;}
    if(object.isBone)bones[object.userData.name||object.name]=object;
  });
  const support=supportJoints(shapes);
  finish(material,'cloth',.22);
  // The head shares the clothing atlas. Use bind coordinates so the skin
  // stays smooth as the head turns and the expression texture changes.
  material.onBeforeCompile=shader=>{
    const varying='varying vec4 facePoint;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      facePoint=vec4(position-vec3(0.,2.136,.29),skinIndex.x==4.0 ? smoothstep(1.79,1.845,position.y) : 0.);
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec3 baseNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,baseNormal,facePoint.w));
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      // Feather the neutral nose patch into the adjacent painted cheeks.
      float d=length(facePoint.xyz);
      if(d<.084){
        vec3 skin=mix(vec3(.784,.527,.387),vec3(.839,.604,.451),smoothstep(-.04,.025,facePoint.y));
        skin+=vec3(.115,-.126,-.132)*exp(-1150.*dot(facePoint.xy,facePoint.xy));
        diffuseColor.rgb=mix(diffuseColor.rgb,skin,1.-smoothstep(.062,.084,d));
      }
    `);
  };
  root.updateWorldMatrix(true,true);
  const toRoot=new THREE.Matrix4().copy(root.matrixWorld).invert(),rest={},scale=new THREE.Vector3();
  for(const [name,bone] of Object.entries(bones)){
    const entry={local:bone.quaternion.clone(),model:new THREE.Quaternion(),position:new THREE.Vector3()};
    new THREE.Matrix4().multiplyMatrices(toRoot,bone.matrixWorld).decompose(entry.position,entry.model,scale);
    entry.inverse=entry.model.clone().invert();
    rest[name]=entry;
  }
  const at=name=>rest[name].position;
  const upper=at('upperArm.L').distanceTo(at('foreArm.L')),lower=at('foreArm.L').distanceTo(at('hand.L'));
  const thigh=at('thigh.L').distanceTo(at('shin.L')),shin=at('shin.L').distanceTo(at('foot.L'));
  const shoulderRest=at('upperArm.L'),wristRest=at('hand.L'),hip=at('thigh.L'),mouth=at('mouth'),seatOffset=SEAT_HEIGHT-at('seat').y;
  const armRest={};
  for(const [side,tag] of [[1,'L'],[-1,'R']])armRest[side]={
    tag,upper:at('foreArm.'+tag).clone().sub(at('upperArm.'+tag)).normalize(),fore:at('hand.'+tag).clone().sub(at('foreArm.'+tag)).normalize()
  };

  // A turn given in the park's terms (about the model's own x or y axis), applied on top of the bone's parent.
  const turned=new THREE.Quaternion(),spin=new THREE.Quaternion();
  const turn=(name,delta)=>{const r=rest[name];bones[name].quaternion.copy(r.local).multiply(turned.copy(r.inverse).multiply(delta).multiply(r.model));};
  const about=(axis,angle)=>spin.setFromAxisAngle(axis,angle).clone();

  // Expressions are whole textures that differ only in the face (tools/blender/walker_faces.py).
  // The model's own texture is the resting face; the others arrive a moment later.
  const faces={relaxed:material.map};
  for(const name of ['happy','laugh','surprise','blink'])new THREE.TextureLoader().load(faceUrl(name),texture=>{
    const own=material.map;
    Object.assign(texture,{flipY:false,colorSpace:own.colorSpace,wrapS:own.wrapS,wrapT:own.wrapT,minFilter:own.minFilter,magFilter:own.magFilter,anisotropy:own.anisotropy,channel:own.channel});
    faces[name]=texture;
  });
  let mood='relaxed',blinkIn=2.5,blinkFor=0,shaped='relaxed';
  // The face's shape follows the drawn face: a blink snaps, the other expressions ease in and out.
  const shape=(shown,dt)=>{
    if(!shapes)return;
    const rate=shown==='blink'||shaped==='blink'||dt>=1?1:1-Math.exp(-dt*16);shaped=shown;
    for(const [name,index] of Object.entries(shapes.morphTargetDictionary)){
      if(name==='hemL'||name==='hemR')continue;
      const now=shapes.morphTargetInfluences[index];
      shapes.morphTargetInfluences[index]=now+((name===shown?1:0)-now)*rate;
    }
  };
  if(bones.hat&&bones.brim){turn('hat',about(X,-HAT_BACK));turn('brim',about(X,-BRIM_UP));}

  const dummy=()=>new THREE.Object3D();
  const legs=[dummy(),dummy()],knees=[dummy(),dummy()],head=dummy();    // index 0 is the walker's right leg, as before
  const arms=[-1,1].map(side=>{const hand=dummy();hand.position.set(side*wristRest.x,wristRest.y,wristRest.z);return {upper:dummy(),fore:dummy(),elbow:dummy(),hand,side,wrist:hand.position.clone(),reach:0};});
  const wantTilt=[0,0],tilted=[0,0];let seatBlend=0,crouch=0,wantCrouch=0,clock=0,still=0,gazeYaw=0,gazePitch=0;
  const gazePoint=new THREE.Vector3(),neckPoint=new THREE.Vector3();
  const stride=[0,0],bend=[0,0],headTurn=new THREE.Quaternion(),euler=new THREE.Euler();
  const shoulderPoint=new THREE.Vector3(),rootTurn=new THREE.Quaternion(),parentTurn=new THREE.Quaternion(),upperTurn=new THREE.Quaternion(),foreTurn=new THREE.Quaternion(),arc=new THREE.Quaternion(),direction=new THREE.Vector3(),carried=new THREE.Vector3();

  Object.assign(person,{
    rigged:true,head,legs,knees,arms,
    metrics:{
      upper,lower,handReach:.09,crouch:(thigh+shin)*.54,
      hang:{x:wristRest.x*.93,get y(){return wristRest.y+model.position.y-.03;},lift:.07,swing:.24},
      lap:()=>[hip.x*1.32,hip.y+model.position.y+.292,hip.z+thigh*.86],
      sip:()=>({from:[-hip.x*2,hip.y+model.position.y+.34,hip.z+thigh*.7],to:[mouth.x-.05,mouth.y+model.position.y-.1,mouth.z+.13]}),
      wave:[-(shoulderRest.x+.44),wristRest.y,shoulderRest.y+.3-wristRest.y,.2],
      // Where the shoulder joint is now, in the same space as the wrist targets.
      shoulder(side){
        const bone=bones['upperArm.'+armRest[side].tag];
        return root.worldToLocal(bone.getWorldPosition(shoulderPoint)).clone();
      }
    },
    // Asked by the park while a hand reaches for something lower than the arm can go: how far the hand falls short.
    face(name){mood=name;},
    // Asked by the photo poses: squat this far down (kneeling beside the companion).
    squat(depth){wantCrouch=THREE.MathUtils.clamp(depth,0,person.metrics.crouch);},
    // Asked by the photo poses on a bench: lean the upper body only, so the seated legs stay on the seat.
    tilt(forward,side){wantTilt[0]=forward;wantTilt[1]=side;},
    lower(shortfall){wantCrouch=THREE.MathUtils.clamp(crouch+shortfall,0,person.metrics.crouch);},
    // Legs, body and head. Called before the arms are solved, so the shoulders are where the arms will start.
    // gaze: a point in the world to look at (the companion's head), or null to look ahead.
    // glance: only half turn towards it. The park looks down from above, and a head bowed all the way to a small companion shows nothing but hat.
    pose(dt,{seated=false,walking=false,gaze=null,glance=false}={}){
      const ease=1-Math.exp(-dt*7);
      // Blinks come every few seconds and last a moment; a laughing face already has its eyes shut.
      blinkIn-=Math.min(dt,.05);if(blinkIn<0){blinkFor=.13;blinkIn=2.6+Math.random()*3.4;}
      blinkFor-=Math.min(dt,.05);
      const shown=blinkFor>0&&mood!=='laugh'&&mood!=='surprise'?'blink':mood;
      if(faces[shown]&&material.map!==faces[shown])material.map=faces[shown];
      shape(faces[shown]?shown:'relaxed',dt);
      clock+=Math.min(dt,.05);still=THREE.MathUtils.lerp(still,walking?0:1,1-Math.exp(-dt*3));
      seatBlend=THREE.MathUtils.lerp(seatBlend,seated?1:0,dt>=1?1:ease);
      crouch=seated?0:THREE.MathUtils.lerp(crouch,wantCrouch,ease);wantCrouch=0;
      const fold=Math.acos(THREE.MathUtils.clamp(1-crouch/(thigh+shin),-1,1));
      model.position.y=seatBlend*seatOffset-crouch;
      let sway=0;
      ['R','L'].forEach((tag,i)=>{
        const swing=legs[i].rotation.x;
        // A leg on its way forward lifts its foot: the knee folds while the thigh swings ahead.
        const rate=dt>0?(swing-stride[i])/dt:0;stride[i]=swing;
        const moving=knees[i].rotation.x<.2&&Math.abs(swing)<.8?THREE.MathUtils.clamp(-rate*.22,0,.85):0;
        bend[i]=THREE.MathUtils.lerp(bend[i],moving,1-Math.exp(-dt*14));
        const hipTurn=swing-fold-bend[i]*.35,kneeTurn=knees[i].rotation.x+fold*2+bend[i];
        // Keep the rolled cuffs outside the thighs through a squat or seat transition.
        const hem=shapes?.morphTargetDictionary['hem'+tag];
        if(hem!==undefined)shapes.morphTargetInfluences[hem]=THREE.MathUtils.smoothstep(-hipTurn,.72,Math.PI/2);
        turn('thigh.'+tag,about(Z,legs[i].rotation.z).multiply(about(X,hipTurn)));turn('shin.'+tag,about(X,kneeTurn));
        // The shoe stays flat on the ground once the knee is folded (sitting, crouching).
        const flat=THREE.MathUtils.smoothstep(knees[i].rotation.x+fold*2,.25,.9);
        turn('foot.'+tag,about(X,-(hipTurn+kneeTurn)*flat));
        sway+=(i?-1:1)*swing;
      });
      // Walking turns the chest a little against the legs and the head stays facing ahead.
      const twist=THREE.MathUtils.clamp(sway*.11,-.14,.14)*(1-seatBlend),lean=crouch*.5;
      // Standing still, the walker breathes and shifts its weight a little instead of freezing.
      const breath=Math.sin(clock*1.7)*.012*still,shift=Math.sin(clock*.45)*.018*still*(1-seatBlend);
      turn('hips',about(Z,shift));
      tilted[0]=THREE.MathUtils.lerp(tilted[0],wantTilt[0],dt>=1?1:ease);tilted[1]=THREE.MathUtils.lerp(tilted[1],wantTilt[1],dt>=1?1:ease);wantTilt[0]=wantTilt[1]=0;
      turn('chest',about(Y,twist).multiply(about(X,lean+breath+tilted[0])).multiply(about(Z,tilted[1]-shift*1.4)));
      // The head turns towards the companion, as far as a neck comfortably goes.
      let yaw=0,pitch=0;
      if(gaze){
        root.worldToLocal(gazePoint.copy(gaze));neckPoint.copy(rest.head.position).y+=model.position.y;gazePoint.sub(neckPoint).y-=.25;
        yaw=THREE.MathUtils.clamp(Math.atan2(gazePoint.x,gazePoint.z),-1.05,1.05)*(glance?.5:1);
        pitch=THREE.MathUtils.clamp(-Math.atan2(gazePoint.y,Math.hypot(gazePoint.x,gazePoint.z)),-.25,glance?.12:.5);
      }
      const follow=1-Math.exp(-dt*4);gazeYaw=THREE.MathUtils.lerp(gazeYaw,yaw,follow);gazePitch=THREE.MathUtils.lerp(gazePitch,pitch,follow);
      headTurn.setFromEuler(euler.set(head.rotation.x-lean*.6-breath+gazePitch,head.rotation.y-twist*.8+gazeYaw,head.rotation.z+shift*.6,'YXZ'));
      turn('head',headTurn);support();
      model.updateWorldMatrix(true,true);
    },
    // Arms: the park has placed shoulder, elbow and wrist for each arm in the body's own space.
    sync(){
      root.getWorldQuaternion(rootTurn);
      for(const arm of arms){
        const r=armRest[arm.side],upperBone=bones['upperArm.'+r.tag],foreBone=bones['foreArm.'+r.tag];
        const shoulder=person.metrics.shoulder(arm.side);
        direction.copy(arm.elbow.position).sub(shoulder).normalize();
        arc.setFromUnitVectors(r.upper,direction);
        upperTurn.copy(arc).multiply(rest['upperArm.'+r.tag].model);
        upperBone.parent.getWorldQuaternion(parentTurn);
        upperBone.quaternion.copy(parentTurn.invert().multiply(rootTurn)).multiply(upperTurn);
        // The forearm keeps the upper arm's twist and only folds at the elbow.
        carried.copy(r.fore).applyQuaternion(arc);
        direction.copy(arm.wrist).sub(arm.elbow.position).normalize();
        foreTurn.setFromUnitVectors(carried,direction).multiply(arc).multiply(rest['foreArm.'+r.tag].model);
        foreBone.quaternion.copy(upperTurn).invert().multiply(foreTurn);
      }
      support();
    }
  });
  person.pose(1,{});
  return person;
}
