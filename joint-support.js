import * as THREE from './vendor/three.module.min.js';

// Pet clones share vertex buffers, but each skeleton needs independent pivots.
const prepared=new WeakMap();
export function supportJoints(mesh){
  const {geometry,skeleton}=mesh;

  const bones=skeleton.bones.slice(),inverses=skeleton.boneInverses.slice(),pairs=[];
  skeleton.bones.forEach((bone,index)=>{
    if(!/^(shin|foreArm|frontLower|hindLower)\./.test(bone.userData.name||bone.name))return;
    const parent=bones.indexOf(bone.parent);
    if(parent<0)return;
    const pivot=new THREE.Bone();
    pivot.name='support_'+bone.name;
    pivot.position.copy(bone.position);
    pivot.quaternion.copy(bone.quaternion);
    pivot.scale.copy(bone.scale);
    bone.parent.add(pivot);
    pairs.push({index,parent,bone,pivot,rest:bone.quaternion.clone(),slot:bones.length});
    bones.push(pivot);
    inverses.push(inverses[index].clone());
  });
  if(!pairs.length)return ()=>{};
  if(!prepared.has(geometry)){
    // Leave the loader's template valid. Only these two attributes need new buffers.
    const shared=new THREE.BufferGeometry();
    shared.index=geometry.index;
    shared.attributes={...geometry.attributes};
    shared.morphAttributes=geometry.morphAttributes;
    shared.morphTargetsRelative=geometry.morphTargetsRelative;
    const skinIndex=shared.attributes.skinIndex=geometry.attributes.skinIndex.clone();
    const skinWeight=shared.attributes.skinWeight=geometry.attributes.skinWeight.clone();
    const ids=skinIndex.array,w=skinWeight.array;
    // Move equal shares from the two endpoints to the half-angle pivot.
    // Preserve all unrelated influences and the four-weight GPU layout.
    for(let i=0;i<w.length;i+=4){
      for(const {index,parent,slot} of pairs){
        let a=-1,b=-1,free=-1;
        for(let j=i;j<i+4;j++){
          if(!w[j])free=j;
          else if(ids[j]===index)a=j;
          else if(ids[j]===parent)b=j;
        }
        if(a<0||b<0||w[a]+w[b]<.55)continue;
        const small=w[a]<w[b]?a:b;
        const share=w[small]*(free<0?1:.78);
        w[a]-=share;w[b]-=share;
        const target=free<0?small:free;
        ids[target]=slot;w[target]=share*2;
        break;
      }
    }
    prepared.set(geometry,shared);
  }
  mesh.geometry=prepared.get(geometry);
  mesh.skeleton=new THREE.Skeleton(bones,inverses);
  return ()=>{
    for(const {pivot,rest,bone} of pairs)pivot.quaternion.copy(rest).slerp(bone.quaternion,.5);
  };
}
