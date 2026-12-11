import * as THREE from './vendor/three.module.min.js';
import {saveCanvasPhoto} from './photo-album.js';

const el = id => document.getElementById(id);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const {lerp, smoothstep} = THREE.MathUtils;

// One unfolded blanket is carried between the two picnic spots.
function picnicSetting(scene, box, ball, cylinder) {
  const spread = new THREE.Group();
  scene.add(spread);
  spread.visible = false;
  const cloth = box('#c3b5cc', [0,.067,0], [4.2,.055,3.8], spread, false);
  for (const side of [-1,1]) {
    for (const inset of [.10,.18]) {
      box('#eee3d3', [side*(2.1-inset),.097,0], [.032,.005,3.75], spread, false);
      box('#eee3d3', [0,.098,side*(1.9-inset)], [4.16,.006,.032], spread, false);
    }
    for (let i=-9; i<=9; i++) {
      box('#e5d9c7', [i*.21,.052,side*1.94], [.04,.025,.10], spread, false);
    }
  }
  cloth.material = cloth.material.clone();
  const weave=document.createElement('canvas');
  weave.width=weave.height=32;
  const ink=weave.getContext('2d');
  ink.fillStyle='#fff';ink.fillRect(0,0,32,32);
  ink.fillStyle='rgba(144,130,126,.23)';
  ink.fillRect(0,0,8,32);ink.fillRect(0,0,32,8);
  const pattern=new THREE.CanvasTexture(weave);
  pattern.colorSpace=THREE.SRGBColorSpace;
  pattern.wrapS=pattern.wrapT=THREE.RepeatWrapping;
  pattern.repeat.set(10,9);
  cloth.material.map=pattern;
  const lunch = new THREE.Group();
  lunch.position.set(1.32,.11,1.14);
  lunch.rotation.y = -.16;
  spread.add(lunch);
  box('#9e7056', [0,.065,0], [.82,.13,.57], lunch);
  box('#f5e7c9', [0,.14,0], [.74,.025,.49], lunch);
  const gimbap = new THREE.Group(), sandwich = new THREE.Group();
  lunch.add(gimbap,sandwich);
  for (const x of [-.23,0,.23]) for (const z of [-.12,.12]) {
    cylinder('#474f43', [x,.22,z], [.104,.15,.104], gimbap);
    cylinder('#fff1ce', [x,.298,z], [.084,.009,.084], gimbap);
    ball('#e8a653', [x-.018,.306,z], [.035,.012,.028], gimbap);
    ball('#78966a', [x+.035,.306,z+.015], [.024,.01,.026], gimbap);
  }
  const slice = new THREE.Shape();
  slice.moveTo(-.15,-.19);slice.lineTo(.16,-.19);slice.lineTo(-.15,.19);slice.closePath();
  const breadGeometry = new THREE.ExtrudeGeometry(slice,{depth:.025,bevelEnabled:false});
  for (const x of [-.18,.18]) {
    for (const [y,color] of [[.18,'#c68e59'],[.205,'#eee1b2'],[.23,'#a4ad68'],[.255,'#d79071'],[.28,'#f5e4b6']]) {
      const piece = new THREE.Mesh(breadGeometry, new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
      piece.rotation.x=-Math.PI/2;
      const filling=y===.23||y===.255;
      piece.scale.setScalar(filling?1.13:1);
      piece.position.set(x+(filling?.018:0),y,0);sandwich.add(piece);
    }
  }
  cylinder('#958f80', [1.63,.17,.54], [.2,.14,.2], spread);
  cylinder('#86b4bc', [1.63,.244,.54], [.169,.009,.169], spread);
  return {spread,cloth,lunch,gimbap,sandwich};
}

export function setupPicnic({renderer,scene,camera,person,getPet,state,poseArms,labels,plantMeshes,box,ball,cylinder,reducedMotion,openAlbum}) {
  const setting = picnicSetting(scene,box,ball,cylinder);
  const view = new THREE.OrthographicCamera(-4,4,4,-4,.1,100);
  const dialog = el('picnic-scene'), captureButton = el('picnic-photo');
  let visit = null;

  function open(spot) {
    const pet = getPet();
    visit = {spot,personStart:person.group.position.clone(),petStart:pet.group.position.clone(),
      personRotation:person.group.rotation.clone(),petRotation:pet.group.rotation.clone(),
      meal:null,start:0,pending:false,saving:false};
    el('picnic-title').textContent='뭐 먹을까요?';
    el('picnic-status').textContent='';
    el('picnic-status').hidden=true;
    el('leave-picnic').hidden=false;
    el('picnic-lunch').hidden=false;
    el('picnic-actions').hidden=true;
    captureButton.disabled=true;
    dialog.showModal();
  }
  for (const button of el('picnic-lunch').querySelectorAll('button')) button.onclick=()=>{
    if (!visit || visit.meal) return;
    visit.meal=button.dataset.lunch;
    visit.start=performance.now();
    visit.entryView=camera.clone();
    const {spot}=visit;
    setting.spread.position.set(spot.x,0,spot.z);
    setting.cloth.material.color.set(spot.color);
    setting.gimbap.visible=visit.meal==='gimbap';
    setting.sandwich.visible=!setting.gimbap.visible;
    spot.folded.visible=false;
    setting.spread.visible=true;
    // The wider, unfolded cloth presses down the tufts and wildflowers underneath it.
    visit.covered=[];
    const original=new THREE.Matrix4(),flattened=new THREE.Matrix4();
    for(const mesh of plantMeshes){
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,original);
        const x=original.elements[12],z=original.elements[14];
        if(Math.abs(x-spot.x)>2.16 || Math.abs(z-spot.z)>1.96)continue;
        visit.covered.push({mesh,i,original:original.clone()});
        flattened.copy(original);flattened.elements[13]-=1;
        mesh.setMatrixAt(i,flattened);mesh.instanceMatrix.needsUpdate=true;
      }
    }
    el('picnic-title').textContent=state.name+' 곁에서 쉬는 시간';
    el('picnic-status').hidden=false;
    el('picnic-status').textContent=setting.gimbap.visible?'김밥을 꺼냈어요.':'샌드위치를 꺼냈어요.';
    el('picnic-lunch').hidden=true;
    el('picnic-actions').hidden=false;
    el('leave-picnic').hidden=true;
    el('picnic-rise').focus();
  };
  el('picnic-album').onclick=openAlbum;
  function leave(){
    restoreWalk();
    dialog.close();
  }
  el('leave-picnic').onclick=el('picnic-rise').onclick=leave;
  dialog.addEventListener('cancel',event=>{event.preventDefault();leave();});
  function restoreWalk(){
    if(!visit)return;
    const pet=getPet();
    person.group.position.copy(visit.personStart);
    person.group.rotation.copy(visit.personRotation);
    pet.group.position.copy(visit.petStart);
    pet.group.rotation.copy(visit.petRotation);
    person.legs.forEach(leg=>leg.rotation.z=0);
    pet.legs.forEach(leg=>leg.rotation.z=0);
    pet.head.rotation.set(0,0,0);
    pet.root.position.y=0;
    for(const plant of visit.covered||[]){
      plant.mesh.setMatrixAt(plant.i,plant.original);
      plant.mesh.instanceMatrix.needsUpdate=true;
    }
    visit.spot.folded.visible=true;
    setting.spread.visible=false;
    visit=null;
  }
  captureButton.onclick=()=>{
    if(!visit || captureButton.disabled)return;
    captureButton.disabled=true;
    visit.pending=true;
  };
  async function capture(session) {
    session.pending=false;
    session.saving=true;
    try {
      await saveCanvasPhoto(renderer.domElement,{name:state.name,species:state.pet,style:state.style,breed:getPet().style.name,
        place:session.spot.name,pose:'나란히 누운 항공샷',taken:Date.now()});
      if(visit===session)el('picnic-status').textContent='피크닉 사진을 사진첩에 담았어요.';
    } catch {
      if(visit===session)el('picnic-status').textContent='사진을 저장하지 못했어요. 다시 찍어 주세요.';
    } finally {
      session.saving=false;
      if(visit===session)captureButton.disabled=false;
    }
  }
  function render(now,dt) {
    if(!visit?.meal || !dialog.open)return false;
    const seconds=reducedMotion?4:(now-visit.start)/1000;
    const settle=smoothstep(seconds,0,1.45),rest=smoothstep(seconds,.95,2.3);
    const rise=smoothstep(seconds,1.7,3.25),approach=smoothstep(seconds,0,1.15);
    const {spot,personStart,petStart}=visit,pet=getPet(),cat=state.pet==='cat';
    const breath=reducedMotion?0:Math.sin(now*.0018)*.012;
    const walker=person.group;
    walker.position.set(lerp(personStart.x,spot.x-.65,settle),lerp(personStart.y,.64+breath,settle),
      lerp(personStart.z,spot.z+1.24,settle));
    walker.rotation.set(-settle*Math.PI/2,lerp(visit.personRotation.y%(Math.PI*2),0,settle),0);
    person.legs.forEach((leg,i)=>{leg.rotation.set(0,0,(i?1:-1)*.18*settle);person.knees[i].rotation.x=0;});
    person.face?.('happy');
    const reach=person.metrics.upper+person.metrics.lower,wrists={};
    for(const side of [-1,1]){
      const shoulder=person.metrics.shoulder(side);
      wrists[side]=shoulder.add(v(side*reach*.84,-reach*.36,.06));
    }
    poseArms(false,false,now/1000,dt,wrists);

    const friend=pet.group;
    friend.position.set(lerp(petStart.x,spot.x+.91,approach),lerp(petStart.y,.10,approach),
      lerp(petStart.z,spot.z-.42,approach));
    const restYaw=cat?-2.65:-2.45;
    const yawDelta=restYaw-visit.petRotation.y;
    friend.rotation.set(0,visit.petRotation.y+Math.atan2(Math.sin(yawDelta),Math.cos(yawDelta))*approach,(cat?.64:.79)*rest,'YXZ');
    const stride=Math.sin(approach*Math.PI);
    if(pet.rigged)pet.animate(dt,{speed:stride*2,stride,picnicRest:rest});
    else {
      pet.root.position.y=-.34*rest;
      pet.legs.forEach((leg,i)=>leg.rotation.set((i%2?-1.21:1.15)*rest,0,(i<2?-1:1)*.12*rest));
      pet.head.rotation.set(-.40*rest,cat?.52*rest:.35*rest,0);
    }
    labels.forEach(label=>label.visible=false);
    const aspect=innerWidth/innerHeight, height=Math.max(5.9,4.95/aspect);
    const span=lerp(height*1.18,height,rise);
    const focus=v(spot.x,.18,spot.z+.20);
    const pitch=lerp(.57,Math.PI/2,rise);
    view.up.set(0,Math.cos(pitch),-Math.sin(pitch));
    view.position.copy(focus).add(v(0,Math.sin(pitch)*12,Math.cos(pitch)*12));
    view.lookAt(focus);
    view.left=-span*aspect/2;view.right=-view.left;view.top=span/2;view.bottom=-view.top;
    view.near=8.7;
    const enter=smoothstep(seconds,0,.95);
    if(enter<1){
      const start=visit.entryView;
      view.position.lerp(start.position,1-enter);
      view.quaternion.slerp(start.quaternion,1-enter);
      view.top=lerp(start.top/start.zoom,view.top,enter);
      view.bottom=-view.top;view.right=view.top*aspect;view.left=-view.right;
      view.near=lerp(start.near,view.near,enter);
    }
    view.updateProjectionMatrix();
    renderer.render(scene,view);
    if(rise===1 && !visit.pending && !visit.saving)captureButton.disabled=false;
    if(visit.pending)capture(visit);
    return true;
  }
  return {open,render,active:()=>dialog.open};
}
