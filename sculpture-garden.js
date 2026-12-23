import * as T from './vendor/three.module.min.js';
import {createRiggedPet,loadRiggedPet} from './rigged-pet.js?v=sculpture1';
import {sculptures,sculptureBench as seat,companionHill as hill,terrainHeight} from './park-data.js?v=20261223-garden';
import {touchAt} from './garden-pose.js';

function butterfly(ball,parent){
  const body=new T.Group();
  for(const side of [-1,1]){
    const wing=new T.Group();body.add(wing);
    for(const j of [0,1]){
      const m=ball(j?'#dc9738':'#ffcb5a',[side*(j?.049:.075),j?-.04:.05,0],[j?.056:.078,j?.064:.11,.024],wing,false);
      m.rotation.z=-side*.53;
    }
  }
  parent.add(body);
  return body;
}

// Bake the posed skin once. No animation mixers or moving skeletons for scenery.
async function castFigure(parent,key,kind,x,y,yaw,size,ball){
  await loadRiggedPet(key);
  const actor=createRiggedPet(key);
  const pose=kind?{kind,t:2.58,flip:yaw>0}:null;
  actor.animate(.42,{pose,seated:!kind,speed:0,stride:0});
  const figure=new T.Group(),v=new T.Vector3(),bounds=new T.Box3();
  actor.group.updateMatrixWorld(true);
  actor.group.traverse(mesh=>{
    if(!mesh.isSkinnedMesh)return;
    mesh.skeleton.update();
    const src=mesh.geometry,geom=new T.BufferGeometry();
    geom.setIndex(src.index);
    geom.setAttribute('position',src.attributes.position.clone());
    geom.setAttribute('uv',src.attributes.uv);
    for(let j=0;j<src.attributes.position.count;j++){
      mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
      geom.attributes.position.setXYZ(j,v.x,v.y,v.z);
      bounds.expandByPoint(v);
    }
    geom.computeVertexNormals();
    const bronze=new T.MeshStandardMaterial({color:'#a3b58e',metalness:.24,roughness:.49,map:mesh.material.map});
    // Retain the carved-looking eyes and nose while muting the original coat.
    bronze.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#ifdef USE_MAP\nfloat shade=dot(texture2D(map,vMapUv).rgb,vec3(.299,.587,.114));\ndiffuseColor.rgb*=.39+.61*smoothstep(.002,.13,shade);\n#endif');
    };
    const sculpture=new T.Mesh(geom,bronze);
    sculpture.castShadow=sculpture.receiveShadow=true;figure.add(sculpture);
  });
  if(kind==='butterfly'){
    const insect=butterfly(ball,figure);
    insect.position.copy(actor.gardenPaw(pose.flip)).add(v.set(0,.14,.085));
  }
  actor.dispose();
  const span=bounds.getSize(v);
  const scale=size/Math.max(span.x,span.y,span.z);
  figure.scale.setScalar(scale);figure.rotation.y=yaw;
  const center=bounds.getCenter(v);center.y=bounds.min.y;
  figure.position.set(x,y,0).sub(center.multiplyScalar(scale).applyQuaternion(figure.quaternion));
  parent.add(figure);
}

export function buildSculptureGarden({scene,place,box,ball,cylinder,onRoad,reducedMotion}){
  const bench=place(seat.x,seat.z);
  bench.userData.bench=seat;
  for(let j=-2;j<=2;j++)box('#d1a573',[0,.85,j*.245],[5.94,.15,.224],bench);
  for(const x of [-2.35,2.35]){
    box('#9b774e',[x,.41,0],[.29,.84,1],bench);
    box('#ab865b',[x,.93,-.57],[.16,.49,.16],bench);
  }
  box('#c09a6a',[0,1.09,-.58],[5.92,.28,.13],bench);
  const jobs=[
    castFigure(bench,'dog:retriever',null,-2.19,.93,.4,1.99,ball),
    castFigure(bench,'cat:cheese',null,2.21,.93,-.45,1.59,ball)
  ];
  const groups=sculptures.map(s=>{
    const g=place(s.x,s.z);
    cylinder('#cdbd9b',[0,.14,0],[s.r,.28,s.r],g);
    cylinder('#f4e5c3',[0,.313,0],[s.r+.03,.1,s.r+.03],g);
    cylinder('#c29a55',[0,.249,0],[s.r+.008,.024,s.r+.008],g);
    jobs.push(castFigure(g,s.breed,s.kind,0,.363,s.yaw,s.kind==='bow'?1.92:1.6,ball));
    return g;
  });
  const ready=Promise.all(jobs).catch(e=>{console.error('조각 모델을 불러오지 못했어요.',e);return false});
  const decor=new T.Group();scene.add(decor);
  for(let j=0;j<9;j++){
    const z=seat.z+8.7-j*.76,x=seat.x+(j%2?.13:-.13);
    const pad=(dx,dz,r)=>ball('#eddbb6',[x+dx,terrainHeight(x+dx,z+dz)+.009,z+dz],[r,.035,r*.82],decor,false);
    pad(0,0,.194);
    for(const d of [-1.5,-.5,.5,1.5])pad(.145*d,-.226+.056*d*d,.069);
  }
  const blooms=[],dummy=new T.Object3D();
  function dot(x,y,z,w,h,color){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,w);dummy.updateMatrix();
    blooms.push([dummy.matrix.clone(),new T.Color(color)]);
  }
  // Offsets from the photo bench, so the beds move with the garden.
  for(const [dx,dz,n] of [[-3.05,.05,18],[3.05,.1,16],[-3.98,3.6,8],[4.71,2.48,10],[2.9,6.29,9],[-2.79,6.54,6],[-4.5,-1.2,16],[-1.6,-1.8,20],[1.6,-1.8,16]]){
    const cx=seat.x+dx,cz=seat.z+dz;
    for(let j=0;j<n;j++){
      const r=Math.sqrt(j)*.24,x=cx+r*Math.cos(j*2.4),z=cz+r*Math.sin(j*2.4);
      if(onRoad(x,z,.16)||sculptures.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+.06))continue;
      const y=terrainHeight(x,z),h=.19+.083*(j%4);
      dot(x,y+.11,z,.184,.155,'#94ac68');dot(x,y+h/2,z,.024,h*.5,'#819757');
      for(let k=0;k<5;k++)dot(x+.094*Math.sin(k*1.257),y+h,z+.094*Math.cos(k*1.257),.077,.05,j%3?'#fff9e5':'#ffcf66');
      dot(x,y+h+.036,z,.073,.058,'#efa538');
    }
  }
  const flowers=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshStandardMaterial(),blooms.length);
  blooms.forEach(([matrix,color],i)=>{flowers.setMatrixAt(i,matrix);flowers.setColorAt(i,color)});
  decor.add(flowers);
  const insect=butterfly(ball,scene);
  insect.visible=false;
  const focus=new T.Vector3();
  let active=null,blend=0,featured=null;
  function finish(){active=null;insect.visible=false}
  return {ready,focus,finish,
    get blend(){return blend},get active(){return active},
    pick(ray){
      const hit=ray.intersectObjects([...groups,bench],true)[0];
      if(!hit)return null;
      let node=hit.object;
      while(node.parent!==scene)node=node.parent;
      return node===bench?seat:sculptures[groups.indexOf(node)];
    },
    nearby(p){
      let best=null,distance=3.05;
      for(const s of sculptures){
        const d=Math.hypot(s.x-p.x,s.z-p.z);
        if(d<distance){distance=d;best=s}
      }
      return best;
    },
    start(s){
      featured=s;
      const [x,z]=s.spot;
      active={site:s,kind:s.kind,flip:s.yaw>0,t:0,walking:0,arrived:false,goal:new T.Vector3(x,terrainHeight(x,z),z)};
      focus.set((s.x+x)/2,active.goal.y+.86,(s.z+z)/2);
    },
    advance(dt,pet){
      if(active){
        const a=active,p=pet.group.position;
        if(!a.arrived){
          a.walking+=dt;
          if(Math.hypot(p.x-a.goal.x,p.z-a.goal.z)<.12)a.arrived=true;
          else if(a.walking>6)finish();
        }
        if(a.arrived){
          a.t+=dt;
          const delta=a.site.yaw-pet.group.rotation.y;
          pet.group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*9));
          if(a.t>=5.9)finish();
        }
      }
      const target=Number(Boolean(active?.arrived));
      blend=reducedMotion?target:T.MathUtils.damp(blend,target,5,dt);
      if(Math.abs(blend-target)<.001)blend=target;

    },
    decorate(pet,currentSeat){
      const seated=currentSeat&&Math.hypot(currentSeat.x-hill.x,currentSeat.z-hill.z)<hill.r;
      bench.visible=!seated||currentSeat===seat;
      const a=active;
      groups.forEach((g,i)=>g.visible=!seated&&(blend<.45||featured===sculptures[i]));
      insect.visible=Boolean(a?.arrived&&a.kind==='butterfly'&&a.t<5.2);
      if(!insect.visible)return;
      const t=a.t,tap=touchAt(t);
      const size=T.MathUtils.smoothstep(t,0,.48)*(1-T.MathUtils.smoothstep(t,4.2,5.2));
      insect.position.copy(pet.head.getWorldPosition(new T.Vector3()));
      insect.position.y+=.22+.068*Math.sin(4*t);
      insect.position.z+=.5;
      insect.position.lerp(pet.gardenPaw(a.flip).add(new T.Vector3(0,.14,.08)),tap);
      insect.scale.setScalar(.76*size);
      insect.children.forEach((w,j)=>w.rotation.y=(j?1:-1)*(reducedMotion?.25:.59+.5*Math.sin(28*t)));
    }
  };
}
