import * as THREE from './vendor/three.module.min.js';
import {shore,island,bridge,bridgePoint,bridgeHeight,moorings} from './lake.js';

function contour(points){
  return new THREE.Shape(points.map(({x,z})=>new THREE.Vector2(x,-z)));
}

export function buildLake({scene,mesh,mat,box,cylinder,ball,addStone}){
  const water=contour(shore);
  water.holes.push(contour(island));
  const surface=mesh(new THREE.ShapeGeometry(water),mat('#87c6c6'),[0,.08,0],null,scene,false);
  surface.rotation.x=-Math.PI/2;
  for(const points of [shore,island]){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p.x,-.67,p.z)),true);
    mesh(new THREE.TubeGeometry(path,points.length,.85,10,true),mat('#e1d6b9'),null,null,scene,false);
    for(let i=1;i<points.length;i+=5){
      const {x,z}=points[i];
      if(Math.abs(x-3)<2.6&&z>-26||Math.abs(x-26)<6&&z>-40&&z<-23)continue;
      const r=.32+.18*Math.cos(i);
      addStone('#c1c6ac',[x,.16,z],[r,.55*r,r*.9]);
    }
  }
  // Separate deck meshes allow clicks on the raised surface instead of the
  // water behind it. The walking mask uses the same longitudinal profile.
  const arch=new THREE.Group();scene.add(arch);
  const boards=[],lamps=[];
  const count=48;
  for(let i=0;i<count;i++){
    const t=i/count,u=(i+1)/count,p=bridgePoint((t+u)/2);
    const y=bridgeHeight(t),h=bridgeHeight(u),pitch=-Math.atan2(h-y,bridge.length/count);
    const len=Math.hypot(bridge.length/count,h-y);
    const plank=box(i%3?'#d8b586':'#e3c596',[p.x,(y+h)/2-.085,p.z],[bridge.half*2,.22,len+.014],arch);
    plank.rotation.set(pitch,bridge.yaw,0,'YXZ');
    boards.push(plank);
    for(const side of [-1,1]){
      const edge=bridgePoint((t+u)/2,side*2.49);
      for(const level of [-.24,.55,1.05]){
        const girder=box(level<0?'#956646':'#b78256',[edge.x,(y+h)/2+level,edge.z],[.17,level<0?.36:.12,len+.025],arch);
        girder.rotation.copy(plank.rotation);
      }
      if(i%4===0||i===count-1){
        const at=i===count-1?u:t,pole=bridgePoint(at,side*2.49);
        cylinder('#986c4b',[pole.x,bridgeHeight(at)+.52,pole.z],[.135,1.48,.135],arch);
        lamps.push(ball('#fff1cb',[pole.x,bridgeHeight(at)+1.29,pole.z],[.18,.15,.18],arch));
      }
    }
  }
  // Instance repeated planks, railings and posts by finish. Only the deck
  // batches are used for picking. Keep the arch finishes local to this bridge.
  const batches=new Map();
  for(const part of arch.children){
    if(!batches.has(part.material))batches.set(part.material,[]);
    batches.get(part.material).push(part);
  }
  const deckHits=[];
  // Post caps get their own glowing finish so evening rides can light the bridge.
  const bridgeLamps=new THREE.MeshStandardMaterial({color:'#fff1cb',roughness:.6,emissive:'#ffc274',emissiveIntensity:0});
  arch.clear();
  for(const [material,parts] of batches){
    const batch=new THREE.InstancedMesh(parts[0].geometry,lamps.includes(parts[0])?bridgeLamps:material.clone(),parts.length);
    parts.forEach((part,i)=>{part.updateMatrix();batch.setMatrixAt(i,part.matrix);});
    batch.castShadow=batch.receiveShadow=true;
    if(boards.includes(parts[0]))deckHits.push(batch);
    arch.add(batch);
  }
  const white='#fff6df',green='#83ad97',wood='#d4aa72';
  const rideBoat=new THREE.Group(),bow=new THREE.Group();
  scene.add(rideBoat);
  cylinder('#f6f0df',[0,.92,.56],[.2,1.15,.22],bow);
  ball('#f9f4e5',[0,1.51,.64],[.4,.36,.4],bow);
  for(const side of [-1,1])ball('#53544a',[side*.3,1.57,.86],[.04,.05,.035],bow);
  bow.position.set(0,.35,1.1);
  ball('#e4a24e',[0,1.445,1.04],[.219,.092,.226],bow);
  for(const s of [-1,1]){
    ball('#efb899',[s*.322,1.47,.85],[.052,.034,.044],bow);
    ball('#fffef8',[s*.311,1.59,.891],[.011,.011,.011],bow);
  }
  rideBoat.add(bow);
  cylinder('#cb9254',[0,.97,1.66],[.218,.095,.218],rideBoat);
  function outline(w,h,r,z){
    const s=new THREE.Shape(),x=w/2,y=h/2;
    s.moveTo(-x+r,z-y);s.lineTo(x-r,z-y);s.quadraticCurveTo(x,z-y,x,z-y+r);s.lineTo(x,z+y-r);s.quadraticCurveTo(x,z+y,x-r,z+y);s.lineTo(-x+r,z+y);s.quadraticCurveTo(-x,z+y,-x,z+y-r);s.lineTo(-x,z-y+r);s.quadraticCurveTo(-x,z-y,-x+r,z-y);
    return s;
  }
  function slab(shape,y,depth,c,bevel=.025,hole=null){
    if(hole)shape.holes.push(hole);
    const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:10});
    const o=mesh(geo,mat(c),[0,y,0],null,rideBoat);
    o.rotation.x=-Math.PI/2;return o;
  }
  const panel=(w,h,r)=>outline(w,h,r,-.69);
  slab(outline(3.25,3.56,1.21,-.03),.12,.36,white,.115,panel(2.13,1.03,.21));
  slab(outline(3.37,3.68,1.28,-.03),.26,.052,green,.065,panel(2.13,1.03,.21));
  slab(panel(2.34,1.26,.30),.59,.028,wood,.025,panel(2.08,1,.20));
  slab(panel(2.09,1.015,.21),.565,.035,'#3d7776',.012,panel(1.97,.89,.17));
  const glass=slab(panel(1.965,.89,.17),.56,.024,'#75c4cc',.008);
  glass.material=mat('#76c5d7',{transparent:true,opacity:.68,roughness:.12,depthWrite:false});
  glass.castShadow=false;
  for(const [x,w] of [[-.58,.12],[-.4,.045],[.42,.16],[.63,.04]]){
    const shine=box('#f8fffe',[x,.6,.69],[w,.006,.85],rideBoat,false);
    shine.rotation.y=-.53;shine.material=mat('#f5ffff',{transparent:true,opacity:.72,depthWrite:false});
  }
  slab(outline(2.73,1.08,.22,.48),.59,.23,wood,.055);
  for(const s of [-1,1]){
    const cushion=slab(outline(1.22,.86,.20,.48),.86,.047,'#abc7ac',.032);cushion.position.x=s*.644;
    const back=slab(outline(1.29,.74,.19,0),0,.16,green,.056);back.rotation.x=-.12;back.position.set(.66*s,1.195,-1.04);
    ball(white,[s*1.49,.61,-.15],[.23,.28,.95],rideBoat);
    for(let i=0;i<3;i++) ball('#eddfbd',[s*1.65,.65,-.53+i*.21],[.075,.095,.24],rideBoat).rotation.x=.25;
  }

  const duckBoats=moorings.map(([x,z,yaw])=>{
    const g=rideBoat.clone();
    g.position.set(x,.1,z);g.rotation.y=yaw;scene.add(g);
    return {g,x,z,yaw};
  });
  return {surface,rideBoat,duckBoats,boards:deckHits,arch,bridgeLamps};
}
