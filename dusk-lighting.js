import * as THREE from './vendor/three.module.min.js';

export function createDuskLighting(scene,heightAt,{reducedMotion=false}={}){
  const lanternMaterial=new THREE.MeshStandardMaterial({color:'#f5e8bd',roughness:.6,emissive:'#ffc16e',emissiveIntensity:0});
  const bulbMaterial=new THREE.MeshBasicMaterial({color:'#ffd99d',toneMapped:false,transparent:true,opacity:0});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.2,'rgba(255,255,255,.55)');gradient.addColorStop(.55,'rgba(255,255,255,.12)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const glowTexture=new THREE.CanvasTexture(canvas);glowTexture.colorSpace=THREE.SRGBColorSpace;
  const trees=[],effects=[],sources=[],halos=[],pools=[];
  const bulbGeometry=new THREE.SphereGeometry(1,7,5),poolGeometry=new THREE.PlaneGeometry(1,1);
  const nearbyLights=Array.from({length:4},()=>{const light=new THREE.PointLight('#ffcc89',0,8,2);light.castShadow=false;scene.add(light);return light;});
  let level=0,selectionTime=0,selected=[];
  function halo(parent,y,size,strength){
    const material=new THREE.SpriteMaterial({map:glowTexture,color:'#ffc77e',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
    const sprite=new THREE.Sprite(material);sprite.position.y=y;sprite.scale.set(size,size,1);parent.add(sprite);halos.push({material,strength});
  }
  function pool(parent,size,strength){
    const material=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ffd79e',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
    const mesh=new THREE.Mesh(poolGeometry,material);mesh.rotation.x=-Math.PI/2;mesh.position.y=.065;mesh.scale.set(size,size,1);parent.add(mesh);pools.push({material,strength});
  }
  function addBulb(parent,position){
    const effect=new THREE.Group();parent.add(effect);effect.position.copy(position);
    effect.visible=false;effects.push(effect);halo(effect,0,1.12,.48);
  }
  function addLantern(root,height=2.48){
    const effect=new THREE.Group();root.add(effect);effect.visible=false;effects.push(effect);
    halo(effect,height,1.65,.34);pool(effect,6.4,.17);
    sources.push({root,offset:height-.2,strength:8});
  }
  function registerTree(root){trees.push(root);}
  function decorateTrees(trailSamples){
    const points=trailSamples.flat();
    const candidates=trees.map(root=>({root,distance:points.reduce((best,p)=>Math.min(best,(p.x-root.position.x)**2+(p.z-root.position.z)**2),Infinity)}));
    candidates.sort((a,b)=>a.distance-b.distance);
    for(const {root}of candidates.filter(t=>t.distance<121).slice(0,30)){
      const effect=new THREE.Group();root.add(effect);effect.visible=false;effects.push(effect);
      const bulbs=new THREE.InstancedMesh(bulbGeometry,bulbMaterial,7),dummy=new THREE.Object3D();
      for(let i=0;i<7;i++){const angle=i*2.1;dummy.position.set(Math.sin(angle)*.35,1.15+i*.25,Math.cos(angle)*.35);dummy.scale.setScalar(.075);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);}
      effect.add(bulbs);halo(effect,2,1.3,.13);pool(effect,4.2,.075);
      sources.push({root,offset:2.1*root.scale.y,strength:4.5});
    }
  }
  function update(dt,evening,observer){
    level=reducedMotion?(evening?1:0):THREE.MathUtils.damp(level,evening?1:0,2.2,dt);
    if(level<.001)level=0;if(level>.999)level=1;
    lanternMaterial.emissiveIntensity=level*1.35;bulbMaterial.opacity=level*.9;
    for(const effect of effects)effect.visible=level>.005;
    for(const h of halos)h.material.opacity=level*h.strength;
    for(const p of pools)p.material.opacity=level*p.strength;
    selectionTime-=dt;
    if(selectionTime<=0){
      selectionTime=.3;
      selected=sources.filter(s=>s.root.visible).map(s=>({source:s,distance:(s.root.position.x-observer.x)**2+(s.root.position.z-observer.z)**2})).sort((a,b)=>a.distance-b.distance).slice(0,nearbyLights.length).map(s=>s.source);
    }
    nearbyLights.forEach((light,i)=>{
      const source=selected[i];light.intensity=source?level*source.strength:0;
      if(source){light.position.copy(source.root.position);light.position.y=heightAt(light.position.x,light.position.z)+source.offset;}
    });
  }
  return {lanternMaterial,registerTree,decorateTrees,addLantern,addBulb,update};
}
