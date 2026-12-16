import * as THREE from './vendor/three.module.min.js';

// Seamless height fields. The same slopes supply tangent normals at every mip level.
const maps=new Map();
function relief(kind){
  if(maps.has(kind))return maps.get(kind);
  const size=128,field=new Float32Array(size*size),tau=2*Math.PI;
  let seed=91;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*tau/size,v=y*tau/size;
    const grain=v*9+1.1*Math.sin(u+Math.sin(v*3))+.4*Math.sin(2*u+3*v);
    const height=kind==='wood'?.22*Math.sin(grain)+.09*Math.sin(3*grain)+.13*random():
      kind==='cloth'?.15*(Math.cos(u*32)+Math.cos(v*32))+.13*random():
      kind==='curls'?.17*Math.sin(13*u+2*Math.sin(v*9))*.9*Math.cos(14*v+2*Math.cos(7*u))+.32*random():
      kind==='plume'?.12*Math.sin(35*u+3*Math.sin(3*v+Math.sin(8*u)))+.14*Math.cos(22*u+6*v)+.22*random():
      kind==='fur'?.19*Math.sin(25*u+2*Math.sin(7*v+Math.sin(6*u)))+.31*random():
      .16*Math.sin(4*u+Math.sin(5*v))+.12*Math.cos(6*v+Math.sin(3*u))+.4*random();
    field[y*size+x]=.5+height;
  }
  const at=(x,y)=>field[(y&127)*size+(x&127)];
  const normal=new Uint8Array(field.length*4),height=new Uint8Array(field.length),tint=new Uint8Array(field.length*4);
  for(let i=0;i<field.length;i++){
    const x=i%size,y=i>>7,dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1);
    const k=127/Math.hypot(dx,dy,1);
    normal.set([128+dx*k,128+dy*k,128+k,255],4*i);
    height[i]=255*field[i];
    const value=kind==='wood'?215+40*field[i]:222+31*field[i]+2*Math.sin(x*tau/size);
    tint.set([value,value,value,255],4*i);
  }
  function texture(data,format){
    const t=new THREE.DataTexture(data,size,size,format);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;
    t.needsUpdate=true;
    return t;
  }
  const result={tint:texture(tint,THREE.RGBAFormat),normalMap:texture(normal,THREE.RGBAFormat),height:texture(height,THREE.RedFormat)};
  maps.set(kind,result);
  return result;
}

export function finish(material,kind,strength){
  material.normalMap=relief(kind).normalMap;
  material.normalScale.setScalar(strength);
  if(kind==='earth'||kind==='wood'){
    material.map=relief(kind).tint;
    material.color.multiplyScalar(1.06);
  }
  return material;
}

const terrainMaterials=new Map();
export function ground(geo,color,kind,axis='z',lift=0){
  const p=geo.attributes.position,uv=[],tile=kind==='path'?2.5:4;
  for(let i=0;i<p.count;i++)uv.push(p.getX(i)/tile,(axis==='z'?p.getZ(i):-p.getY(i))/tile);
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const key=[color,kind,lift].join('/');
  if(terrainMaterials.has(key))return terrainMaterials.get(key);
  const material=finish(new THREE.MeshStandardMaterial({color,roughness:.95,side:kind==='path'?THREE.DoubleSide:THREE.FrontSide}),'earth',kind==='path'?.45:.63);
  if(lift){
    material.displacementMap=relief('earth').height;
    material.displacementScale=lift;material.displacementBias=-lift/2;
  }
  terrainMaterials.set(key,material);
  return material;
}

// Octagonal cross-section, two end caps. Keep unit dimensions for existing transforms.
const timber=new Set(['#b59976','#c0aa87','#c8b392','#c2ad8a','#cdbb9a','#b9a37f','#c9b594','#bfa98a','#c7b18e','#ab9675','#af9d7d','#bdab86','#a28c6c','#a48d6d','#9f7953','#bd9969','#8c6c50','#8d6d51']);
const boards=new Map(),stains=new Map();
export function wood(color,scale){
  if(!timber.has(color))return;
  if(!stains.has(color))stains.set(color,finish(new THREE.MeshStandardMaterial({color,roughness:.75}),'wood',.64));
  const key=scale.join(',');
  if(!boards.has(key)){
    const a=scale.indexOf(Math.max(...scale)),b=(a+1)%3,c=(a+2)%3;
    const radius=Math.min(.027,Math.min(...scale)*.18),s=.5-radius/scale[b],t=.5-radius/scale[c];
    const ring=[[s,-.5],[.5,-t],[.5,t],[s,.5],[-s,.5],[-.5,t],[-.5,-t],[-s,-.5]];
    const xyz=[],uv=[];
    function point(i,end,cap=false){
      const [v,w]=ring[i%8],p=[];
      p[a]=end;p[b]=v;p[c]=w;xyz.push(...p);
      if(cap)uv.push(v*scale[b],w*scale[c]);
      else uv.push(end*scale[a]/2,i/8);
    }
    for(let i=0;i<8;i++){
      point(i,-.5);point(i+1,-.5);point(i,.5);
      point(i,.5);point(i+1,-.5);point(i+1,.5);
    }
    for(let i=1;i<7;i++){
      point(0,.5,true);point(i,.5,true);point(i+1,.5,true);
      point(0,-.5,true);point(i+1,-.5,true);point(i,-.5,true);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();boards.set(key,geo);
  }
  return [boards.get(key),stains.get(color)];
}
