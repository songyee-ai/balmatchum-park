import * as THREE from './vendor/three.module.min.js';

// A mother duck and her ducklings paddle a slow loop on the lake. The ducklings
// follow the mother's actual wake, so they also trace any detour she makes when
// a pedal boat comes close.
const sphere=new THREE.SphereGeometry(1,12,9);
const cone=new THREE.ConeGeometry(1,1,8);
const materials=new Map();
function mat(color){
  if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.82}));
  return materials.get(color);
}
function part(geo,color,pos,scale,parent){
  const m=new THREE.Mesh(geo,mat(color));
  m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;parent.add(m);
  return m;
}
function duck(size,{body,chest,head,bill}){
  const g=new THREE.Group(),inner=new THREE.Group();
  g.add(inner);inner.scale.setScalar(size);
  part(sphere,body,[0,.2,0],[.34,.24,.5],inner);
  part(sphere,chest,[0,.17,.24],[.27,.19,.24],inner);
  part(cone,body,[0,.31,-.47],[.14,.24,.1],inner).rotation.x=-1.9;
  const neck=new THREE.Group();neck.position.set(0,.4,.3);inner.add(neck);
  part(sphere,head,[0,.08,0],[.17,.16,.18],neck);
  part(sphere,bill,[0,.05,.2],[.08,.035,.1],neck);
  for(const s of [-1,1])part(sphere,'#2e2d28',[s*.115,.12,.1],[.025,.03,.025],neck);
  return {g,neck,inner};
}

export function createDuckFamily({scene,path,inLake,ducklings=4,reducedMotion=false}){
  const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(p.x,0,p.z)),true,'centripetal');
  curve.arcLengthDivisions=400;
  const length=curve.getLength(),speed=.42,gap=.62;
  const mother=duck(1,{body:'#8e7152',chest:'#b39673',head:'#6f5741',bill:'#e1a24c'});
  const babies=Array.from({length:ducklings},()=>duck(.5,{body:'#efd27a',chest:'#f6e3a0',head:'#ebcb6c',bill:'#e49a43'}));
  const ducks=[mother,...babies];
  for(const d of ducks)scene.add(d.g);
  // The wake: newest position first, spaced about 0.05 apart.
  const wake=[];
  let s=0,elapsed=0,rest=0;
  for(let back=0;back<=ducklings*gap+2;back+=.05){
    const p=curve.getPointAt(((s-back/length)%1+1)%1);wake.push({x:p.x,z:p.z});
  }
  const offset=new THREE.Vector2(),away=new THREE.Vector2();
  function along(distance){
    let left=distance;
    for(let i=1;i<wake.length;i++){
      const a=wake[i-1],b=wake[i],step=Math.hypot(b.x-a.x,b.z-a.z);
      if(step>=left){const k=step?left/step:0;return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,yaw:Math.atan2(a.x-b.x,a.z-b.z)};}
      left-=step;
    }
    const last=wake[wake.length-1];return {...last,yaw:0};
  }
  function update(dt,t,boats=[]){
    elapsed+=dt;
    const phase=elapsed%36;
    const safe=boats.every(b=>ducks.every(({g})=> (g.position.x-b.x)**2+(g.position.z-b.z)**2>36));
    const pause=!reducedMotion&&safe&&phase>=8&&phase<15;
    rest=THREE.MathUtils.damp(rest,Number(pause),pause?1.55:4,dt);
    s=((s+speed*(1-rest)*Math.max(0,dt)/length)%1+1)%1;
    const p=curve.getPointAt(s);
    // Swim aside from any boat within 5 units, never onto land.
    away.set(0,0);
    for(const b of boats){
      const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz);
      if(d<5&&d>.01)away.add(new THREE.Vector2(dx/d,dz/d).multiplyScalar(5-d));
    }
    offset.lerp(away.clampLength(0,2.4),1-Math.exp(-dt*1.6));
    let x=p.x+offset.x,z=p.z+offset.y;
    for(let k=0;k<4&&!inLake(x,z);k++){offset.multiplyScalar(.5);x=p.x+offset.x;z=p.z+offset.y;}
    const head=wake[0];
    if(Math.hypot(x-head.x,z-head.z)>=.05){
      wake.unshift({x,z});
      if(wake.length>(ducklings*gap+2)/.05+20)wake.pop();
    }
    ducks.forEach((d,i)=>{
      const spot=i?along(.55+i*gap-rest*(.25+i*.085)):along(0);
      const yaw=i?spot.yaw:Math.atan2(x-(wake[3]?.x??x),z-(wake[3]?.z??z))||d.g.rotation.y;
      d.g.position.set(spot.x,.06+(reducedMotion?0:.018*Math.sin(t*3+i*1.3)),spot.z);
      d.g.rotation.y=yaw;
      if(i&&rest>.001){
        const side=(i%2?1:-1)*rest*.37;
        const dx=side*Math.cos(yaw),dz=-side*Math.sin(yaw);
        if(inLake(spot.x+dx,spot.z+dz)){d.g.position.x+=dx;d.g.position.z+=dz;}
      }
      if(!reducedMotion){
        const preen=rest*THREE.MathUtils.smoothstep(Math.sin(elapsed*1.34+i*1.3),-.75,.62);
        const turn=preen*(i%2?-1:1);
        d.neck.rotation.y=turn*2.42;
        d.neck.position.set(turn*.19,.4-preen*.042,.3-preen*.14);
        d.inner.rotation.z=.06*Math.sin(t*4.4+i);
        d.neck.rotation.x=preen*(.55+.19*Math.sin(elapsed*6+i))+.1*Math.sin(t*1.7+i*.8)+(i===0&&Math.sin(t*.35)>.93?.55:0);
      }
    });
  }
  return {update,get resting(){return rest>.5;},positions:()=>ducks.map(d=>d.g.position)};
}
