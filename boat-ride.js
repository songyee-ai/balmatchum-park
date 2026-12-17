import {installSunsetLights} from './boat-sunset.js';
import * as THREE from './vendor/three.module.min.js';

import {lakeCourse,bridgeCoords,shore,island,bridge,lanternSpots,steerBoat} from './lake.js';
export {lakeCourse};
export const lapSeconds=54;

const icons={
  auto:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19.4 4.6 17 7.3l-3.1-.6"/></svg>',
  manual:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/><path d="M12 3.5v6.1M4.2 15l5.6-1.9M19.8 15l-5.6-1.9"/></svg>',
  view:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.6-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.6 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.9"/><circle cx="12" cy="12" r=".6" fill="currentColor"/></svg>',
  back:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4.5 9.5 9 5"/><path d="M5 9.5h9a5.5 5.5 0 0 1 0 11h-3"/></svg>'
};
let glow=null;
function glowTexture(){
  if(glow)return glow;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.5)');g.addColorStop(.6,'rgba(255,255,255,.1)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  glow=new THREE.CanvasTexture(c);glow.colorSpace=THREE.SRGBColorSpace;return glow;
}
const additive=(color,opacity=0)=>({map:glowTexture(),color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});

function buildNightLights(boat,scene,moored,surface){
  const illuminate=installSunsetLights(boat,moored,surface,additive);
  const lantern=new THREE.MeshStandardMaterial({color:'#f6e7bf',roughness:.55,emissive:'#ffbb63',emissiveIntensity:0});
  const halos=[],pole=new THREE.MeshStandardMaterial({color:'#9b7350',roughness:.8});
  const post=new THREE.CylinderGeometry(1,1,1,8);
  // Floating paper lanterns spread around the lake.
  const floats=lanternSpots.map(({x,z},i)=>{
    const g=new THREE.Group();g.position.set(x,.1,z);g.visible=false;scene.add(g);
    const base=new THREE.Mesh(post,pole);base.position.y=.04;base.scale.set(.3,.06,.3);g.add(base);
    const shade=new THREE.Mesh(post,lantern);shade.position.y=.26;shade.scale.set(.2,.34,.2);g.add(shade);
    const halo=new THREE.Sprite(new THREE.SpriteMaterial(additive('#ffc983')));halo.position.y=.3;halo.scale.set(1.6,1.6,1);g.add(halo);halos.push({m:halo.material,k:.42});
    const ring=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial(additive('#ffd9a3')));ring.rotation.x=-Math.PI/2;ring.position.y=-.005;ring.scale.set(2.6,2.6,1);g.add(ring);halos.push({m:ring.material,k:.22});
    return {g,phase:i*1.7};
  });
  return {update(level,t,reducedMotion,riding,dt){
    illuminate(level,t,riding,dt,reducedMotion);
    lantern.emissiveIntensity=1.1*level;
    for(const h of halos)h.m.opacity=h.k*level*(reducedMotion?1:.9+.1*Math.sin(t*2.3));
    for(const f of floats){
      f.g.visible=level>.01;
      if(!reducedMotion){f.g.position.y=.1+.03*Math.sin(t*1.1+f.phase);f.g.rotation.y=t*.08+f.phase;}
    }
  }};
}

export function setupBoatRide({boat,surface,arch,bridgeLamps,person,getPet,getCompanion,poseArms,renderer,scene,reducedMotion,onReturn,
  fits,isEvening,sky,ducks,moored,jetty}){
  const dialog=document.getElementById('boat-ride'),meter=dialog.querySelector('progress'),title=dialog.querySelector('strong');
  const hint=dialog.querySelector('.boat-hint'),modeButtons=[...dialog.querySelectorAll('.boat-mode button')],viewButton=dialog.querySelector('.boat-view');
  const stick=dialog.querySelector('.boat-stick'),knob=stick.firstElementChild;
  const map=dialog.querySelector('canvas'),mapCtx=map.getContext('2d');
  dialog.querySelector('.boat-return').innerHTML=icons.back+'다시 걷기';
  viewButton.innerHTML=icons.view+'고정';
  for(const b of modeButtons)b.innerHTML=icons[b.dataset.mode]+b.textContent;
  const view=new THREE.OrthographicCamera(-4,4,3,-3,.1,60);
  const night=buildNightLights(boat,scene,moored,surface);
  const wake=Array.from({length:4},()=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.97,1,48),
      new THREE.MeshBasicMaterial({color:0xf7fff3,transparent:true,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;
    ring.visible=false;
    scene.add(ring);
    return ring;
  });
  const coarse=matchMedia('(pointer:coarse), (max-width:760px)');
  const daySky={background:new THREE.Color(),sun:0,hemi:0},nightSky=new THREE.Color('#4d5a7a'),sunNight=new THREE.Color('#9fb0e0');
  let trip=null,nightLevel=0;
  const keys=new Set(),stickInput=new THREE.Vector2();
  // `custom`: the user has turned or zoomed the view. An orbiting camera (custom, or
  // while steering by hand) holds its own angle instead of following the bow.
  const cam={custom:false,yaw:0,pitch:.75,zoom:1,a:0,height:15,drag:null,touches:new Map(),pinch:0};

  function setArchOpacity(opacity){
    for(const part of arch.children){
      const m=part.material,fade=opacity<1;
      if(m.transparent!==fade){
        m.transparent=fade;
        m.depthWrite=!fade;
        m.needsUpdate=true;
      }
      m.opacity=opacity;
    }
  }
  function dock(){
    const {x,z,yaw}=lakeCourse(0);
    boat.position.set(x,.1,z);
    boat.rotation.y=yaw;
  }
  dock();
  function updateLabels(){
    const manual=trip?.manual;
    for(const b of modeButtons)b.setAttribute('aria-pressed',String((b.dataset.mode==='manual')===!!manual));
    // Keep keyboard focus on the chosen half, so the focus ring never marks the other one.
    if(modeButtons.includes(document.activeElement))modeButtons.find(b=>b.getAttribute('aria-pressed')==='true').focus({preventScroll:true});
    title.textContent=manual?(coarse.matches?'조이스틱으로 조종':'방향키로 조종'):getCompanion()+' 한 바퀴';
    meter.hidden=!!manual;
    stick.hidden=!manual||!coarse.matches;
    viewButton.hidden=!cam.custom&&cam.zoom===1;
  }
  const orbiting=()=>cam.custom||!!trip?.manual;
  function holdAngle(){cam.yaw=cam.a;cam.pitch=Math.atan2(cam.height,16);}
  function resetView(){
    cam.custom=false;cam.zoom=1;
    if(trip?.manual){cam.yaw=boat.rotation.y+.79;cam.pitch=Math.atan2(15,16);}
    updateLabels();
  }
  function start(){
    const save=group=>({position:group.position.clone(),rotation:group.rotation.clone()});
    trip={elapsed:0,walker:save(person.group),friend:save(getPet().group),manual:null,blend:null,history:[]};
    daySky.background.copy(scene.background);daySky.sun=sky.sun.intensity;daySky.hemi=sky.hemi.intensity;daySky.sunColor=sky.sun.color.clone();
    meter.value=0;cam.custom=false;cam.zoom=1;keys.clear();stickInput.set(0,0);
    hint.textContent='끌어서 시점 바꾸기';
    updateLabels();
    dialog.show();
    modeButtons[0].focus({preventScroll:true});
  }
  function finish(completed){
    if(!trip)return;
    const restore=(group,saved)=>{
      group.position.copy(saved.position);
      group.rotation.copy(saved.rotation);
    };
    restore(person.group,trip.walker);
    restore(getPet().group,trip.friend);
    wake.forEach(ring=>ring.visible=false);
    setArchOpacity(1);
    // Hand the sky back; the park's own loop eases it from here.
    scene.background.copy(daySky.background);scene.fog.color.copy(daySky.background);
    sky.sun.intensity=daySky.sun;sky.hemi.intensity=daySky.hemi;sky.sun.color.copy(daySky.sunColor);
    trip=null;keys.clear();stickInput.set(0,0);knob.style.transform='';
    dock();
    dialog.close();
    onReturn(completed);
  }
  function pose(){return {x:boat.position.x,z:boat.position.z,yaw:boat.rotation.y};}
  function setManual(on){
    if(!trip||!!trip.manual===on)return;
    if(on){
      // Keep today's camera angle fixed so the stick and keys map to the screen.
      trip.manual={...pose(),speed:0};trip.blend=null;
      if(!cam.custom)holdAngle();
    }else{
      // Rejoin the course at its nearest point, gliding there over 2.5 seconds.
      const here=pose();let best=0,bestD=Infinity;
      for(let i=0;i<600;i++){const p=lakeCourse(i/600),d=Math.hypot(p.x-here.x,p.z-here.z);if(d<bestD){bestD=d;best=i/600;}}
      trip.elapsed=Math.min(best,.97)*lapSeconds;trip.blend={from:here,k:0};trip.manual=null;
    }
    updateLabels();
  }
  for(const b of modeButtons)b.onclick=()=>setManual(b.dataset.mode==='manual');
  viewButton.onclick=resetView;
  dialog.querySelector('.boat-return').onclick=()=>finish(false);
  dialog.oncancel=e=>{e.preventDefault();finish(false);};

  const steerKeys={w:[0,1],arrowup:[0,1],s:[0,-1],arrowdown:[0,-1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]};
  addEventListener('keydown',e=>{
    if(!trip)return;
    const key=e.key.toLowerCase();
    if(key==='escape'){e.preventDefault();finish(false);return;}
    if(!steerKeys[key]||e.target instanceof HTMLInputElement)return;
    e.preventDefault();
    if(!trip.manual)setManual(true);
    keys.add(key);
  });
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>{keys.clear();stickInput.set(0,0);knob.style.transform='';});
  function stickMove(e){
    const r=stick.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),len=Math.max(30,Math.hypot(x,y));
    stickInput.set(x/len,-y/len);knob.style.transform=`translate(${x/len*26}px,${y/len*26}px)`;
  }
  stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);stickMove(e);});
  stick.addEventListener('pointermove',e=>{if(stick.hasPointerCapture(e.pointerId))stickMove(e);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,()=>{stickInput.set(0,0);knob.style.transform='';});

  // Drag to orbit, wheel or pinch to zoom. The park's own handlers ignore the canvas during a ride.
  const canvas=renderer.domElement;
  const pinchSpan=()=>{const [a,b]=[...cam.touches.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
  canvas.addEventListener('pointerdown',e=>{
    if(!trip||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='touch'){cam.touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(cam.touches.size>1){cam.pinch=pinchSpan();cam.drag=null;return;}}
    cam.drag={x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!trip)return;
    const t=cam.touches.get(e.pointerId);
    if(t){t.x=e.clientX;t.y=e.clientY;if(cam.touches.size>1){const span=pinchSpan();if(cam.pinch)zoomBy(span/cam.pinch);cam.pinch=span;return;}}
    if(!cam.drag)return;
    const dx=e.clientX-cam.drag.x,dy=e.clientY-cam.drag.y;
    if(!cam.custom&&Math.hypot(dx,dy)<4)return;
    if(!cam.custom){if(!orbiting())holdAngle();cam.custom=true;updateLabels();}
    cam.yaw-=dx*.006;cam.pitch=THREE.MathUtils.clamp(cam.pitch+dy*.004,.16,1.3);
    cam.drag={x:e.clientX,y:e.clientY};
  });
  const release=e=>{cam.touches.delete(e.pointerId);cam.pinch=0;cam.drag=null;};
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  function zoomBy(f){cam.zoom=THREE.MathUtils.clamp(cam.zoom/f,.55,2.2);updateLabels();}
  canvas.addEventListener('wheel',e=>{if(trip){e.preventDefault();zoomBy(1+e.deltaY*-.0012);}},{passive:false});

  // The lake minimap in the top right: course, bridge, jetty, ducks and our boat.
  const bounds={x0:-13,x1:45,z0:-72,z1:-20};
  function drawMap(){
    const w=map.width,h=map.height,s=Math.min(w/(bounds.x1-bounds.x0),h/(bounds.z1-bounds.z0));
    mapCtx.clearRect(0,0,w,h);mapCtx.save();
    mapCtx.translate(w/2,h/2);mapCtx.scale(s,s);mapCtx.translate(-(bounds.x0+bounds.x1)/2,-(bounds.z0+bounds.z1)/2);
    const evening=nightLevel>.5;
    const trace=points=>{points.forEach(({x,z},i)=>i?mapCtx.lineTo(x,z):mapCtx.moveTo(x,z));mapCtx.closePath();};
    mapCtx.fillStyle=evening?'#7f9fb3':'#93c8c6';mapCtx.beginPath();trace(shore);mapCtx.fill();
    mapCtx.fillStyle=evening?'#8ea27f':'#c9d8ab';mapCtx.beginPath();trace(island);mapCtx.fill();
    if(!trip?.manual){
      mapCtx.save();mapCtx.strokeStyle=evening?'#f3e3b8':'#3f807c';mapCtx.globalAlpha=.7;mapCtx.lineWidth=.55;mapCtx.setLineDash([1.6,1.6]);
      mapCtx.beginPath();for(let i=0;i<=80;i++){const p=lakeCourse(i/80);i?mapCtx.lineTo(p.x,p.z):mapCtx.moveTo(p.x,p.z);}mapCtx.stroke();mapCtx.restore();
    }
    mapCtx.save();mapCtx.translate(bridge.x,bridge.z);mapCtx.rotate(-bridge.yaw);
    mapCtx.fillStyle='#b18657';mapCtx.fillRect(-bridge.half,0,2*bridge.half,bridge.length);mapCtx.restore();
    mapCtx.fillStyle='#b18657';mapCtx.fillRect(jetty.x-jetty.hx,jetty.z-jetty.hz,jetty.hx*2,jetty.hz*2);
    if(evening){mapCtx.fillStyle='#ffd58e';for(const {x,z} of lanternSpots){mapCtx.beginPath();mapCtx.arc(x,z,.75,0,7);mapCtx.fill();}}
    mapCtx.fillStyle='#f7f1df';for(const {g} of moored){mapCtx.beginPath();mapCtx.arc(g.position.x,g.position.z,1.5,0,7);mapCtx.fill();}
    mapCtx.fillStyle='#e7b54f';ducks.positions().forEach((p,i)=>{mapCtx.beginPath();mapCtx.arc(p.x,p.z,i?.55:.85,0,7);mapCtx.fill();});
    const {x,z,yaw}=pose();
    mapCtx.translate(x,z);mapCtx.rotate(-yaw);
    mapCtx.fillStyle='#fffdf2';mapCtx.beginPath();mapCtx.arc(0,0,2.4,0,7);mapCtx.fill();
    mapCtx.fillStyle='#4f6a46';mapCtx.beginPath();mapCtx.moveTo(0,2.9);mapCtx.lineTo(1.5,-1.3);mapCtx.lineTo(0,-.4);mapCtx.lineTo(-1.5,-1.3);mapCtx.closePath();mapCtx.fill();
    mapCtx.restore();
  }

  // Runs every frame, riding or not: evening lanterns and bridge lamps.
  function ambient(dt,t){
    const target=isEvening()?1:0;
    nightLevel=reducedMotion?target:THREE.MathUtils.damp(nightLevel,target,2,dt);
    if(!trip)night.update(nightLevel,t,reducedMotion,false,dt);
    if(bridgeLamps)bridgeLamps.emissiveIntensity=1.2*nightLevel;
  }
  function render(dt){
    if(!trip)return false;
    trip.elapsed+=dt;
    const t=trip.elapsed;
    let x,z,yaw,u=t/lapSeconds;
    if(trip.manual){
      const input=new THREE.Vector2(
        (keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+stickInput.x,
        (keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+stickInput.y).clampLength(0,1);
      // Screen directions on the water, from the fixed camera angle.
      const a=cam.yaw,dx=input.x*Math.cos(a)-input.y*Math.sin(a),dz=-input.x*Math.sin(a)-input.y*Math.cos(a);
      trip.manual=steerBoat(trip.manual,{dx,dz},dt,fits);
      ({x,z,yaw}=trip.manual);
    }else{
      if(u>=1){finish(true);return false;}
      meter.value=u;
      ({x,z,yaw}=lakeCourse(u));
      if(trip.blend){
        const b=trip.blend;b.k=Math.min(1,b.k+dt/2.5);
        const k=b.k*b.k*(3-2*b.k);
        x=THREE.MathUtils.lerp(b.from.x,x,k);z=THREE.MathUtils.lerp(b.from.z,z,k);
        yaw=b.from.yaw+Math.atan2(Math.sin(yaw-b.from.yaw),Math.cos(yaw-b.from.yaw))*k;
        if(b.k>=1)trip.blend=null;
      }
    }
    const pet=getPet();
    boat.position.set(x,.1+(reducedMotion ? 0 : .035*Math.sin(2*t)),z);
    boat.rotation.y=yaw;
    const history=trip.history;
    if(!history.length||Math.hypot(history[0].x-x,history[0].z-z)>.08)history.unshift({x,z,t});
    while(history.length>2&&t-history[history.length-1].t>2.4)history.pop();
    if(!reducedMotion)wake.forEach((ring,i)=>{
      const age=(t+i*.55)%2.2;
      const past=history.find(h=>t-h.t>=age);
      ring.visible=!!past;
      if(!past)return;
      ring.position.set(past.x,.14,past.z);
      ring.scale.setScalar(1.28+age*.45);
      ring.material.opacity=.55*(1-age/2.2);
    });
    const place=(group,side,height,forward)=>{
      boat.localToWorld(group.position.set(side,height,forward));
      group.rotation.y=yaw;
    };
    place(person.group,-.64,.13,person.rigged ? -.13 : -.38);
    place(pet.group,.64,.92,-.38);
    person.root.position.y=0;
    person.legs.forEach(leg=>leg.rotation.x=-Math.PI/2);
    person.knees.forEach(k=>k.rotation.x=Math.PI/2);
    if(pet.rigged)pet.animate(dt,{seated:true,stride:0,speed:0});
    else{
      pet.legs.forEach((leg,i)=>leg.rotation.x=i%2 ? .08 : -1.25);
      pet.body.scale.setY(.47).setZ(.46);
      pet.root.rotation.x=-.08;
      pet.head.rotation.z=.08*Math.sin(t);
      pet.tail.rotation.z=.35*Math.sin(t*4);
    }
    poseArms(false,true,t,dt);
    person.face?.('happy');
    // Evening rides deepen into a blue hour so the lanterns read.
    const deep=nightLevel*.82;
    scene.background.lerpColors(daySky.background,nightSky,deep);scene.fog.color.copy(scene.background);
    sky.sun.intensity=THREE.MathUtils.lerp(daySky.sun,.75,deep);sky.hemi.intensity=THREE.MathUtils.lerp(daySky.hemi,.9,deep);
    sky.sun.color.lerpColors(daySky.sunColor,sunNight,deep);
    // Lower the sightline before passing under the bridge so the deck cannot
    // hide the passengers. Ease back into the usual three-quarter view.
    const under=1-THREE.MathUtils.smoothstep(Math.hypot(x-26.5,z+30.5),8,15);
    const {side}=bridgeCoords(x,z);
    const fade=THREE.MathUtils.smoothstep(side,2.7,5.8)*(1-THREE.MathUtils.smoothstep(side,11,14));
    setArchOpacity(1-.92*fade*Number(under>0));
    const aspect=innerWidth/innerHeight,h=Math.max(3.6-under*.52,2.9/aspect)*cam.zoom;
    view.left=-h*aspect;view.right=h*aspect;view.top=h;view.bottom=-h;
    view.near=8.4-2*under;
    view.updateProjectionMatrix();
    if(orbiting()){
      // Keep the camera low enough under the deck when the user has turned it.
      const pitch=Math.min(cam.pitch,THREE.MathUtils.lerp(1.3,.16,under)),r=21.9;
      cam.a=cam.yaw;cam.height=r*Math.sin(pitch);
      view.position.set(x+r*Math.cos(pitch)*Math.sin(cam.yaw),cam.height,z+r*Math.cos(pitch)*Math.cos(cam.yaw));
    }else{
      cam.a=reducedMotion ? -.68 : THREE.MathUtils.lerp(yaw+.79,-.81,under);cam.height=15-under*11.1;
      view.position.set(x+16*Math.sin(cam.a),cam.height,z+16*Math.cos(cam.a));
    }
    view.lookAt(x,1.04+.39*under,z);
    night.update(nightLevel,t,reducedMotion,true,dt);
    drawMap();
    renderer.render(scene,view);
    return true;
  }
  return {start,render,ambient,active:()=>!!trip};
}
