// 산책자와 반려동물을 가리는 나무 수관만 부드럽게 반투명하게 만든다.
// 조정값: 이 상수들만 고치면 된다.
export const FADE_OPACITY=.3;      // 흐려졌을 때의 불투명도
export const FADE_SECONDS=.25;     // 불투명 <-> 흐림 전환에 걸리는 시간
export const NEAR_RANGE=22;        // 산책자 기준 수평 거리 (이 안의 나무만 판정)
export const CROWN_MARGIN=.9;      // 수관 반경 배율 (작을수록 확실히 가릴 때만 흐려짐)
const SHADOW_OFF_BELOW=.65;        // 이 불투명도 아래에서는 그림자를 끈다

// 순수 계산: 화면 평면에서 수관 구가 대상 점을 덮고, 나무가 대상보다 카메라 쪽인지.
// axes: {right,up,back} 각각 {x,y,z} 단위 벡터 (back은 카메라 쪽 방향).
export function crownCovers(crown,target,axes,margin=CROWN_MARGIN){
  const dx=crown.x-target.x,dy=crown.y-target.y,dz=crown.z-target.z;
  const depth=dx*axes.back.x+dy*axes.back.y+dz*axes.back.z;
  if(depth<=0)return false;
  const sx=dx*axes.right.x+dy*axes.right.y+dz*axes.right.z;
  const sy=dx*axes.up.x+dy*axes.up.y+dz*axes.up.z;
  const r=crown.radius*margin;
  return sx*sx+sy*sy<r*r;
}

export function createTreeFade({THREE,trees,camera,reducedMotion}){
  const box=new THREE.Box3(),size=new THREE.Vector3(),center=new THREE.Vector3();
  const axes={right:{x:1,y:0,z:0},up:{x:0,y:1,z:0},back:{x:0,y:0,z:1}};
  const records=[];
  for(const root of trees){
    root.updateWorldMatrix(true,true);
    const meshes=root.children.filter(c=>c.isMesh&&!c.isInstancedMesh&&!c.material.transparent);
    const crowns=meshes.filter(m=>m.geometry.type==='SphereGeometry'||m.geometry.type==='ConeGeometry');
    if(!crowns.length)continue;
    box.makeEmpty();crowns.forEach(m=>box.expandByObject(m));
    box.getSize(size);box.getCenter(center);
    records.push({
      root,meshes,
      crown:{x:center.x,y:center.y,z:center.z,radius:.5*Math.max(size.x,size.z)},
      alpha:1,faded:false,originals:null,clones:null,shadows:null
    });
  }
  const active=[];
  const tmpTarget={x:0,y:0,z:0};

  function begin(rec){
    rec.originals=rec.meshes.map(m=>m.material);
    rec.shadows=rec.meshes.map(m=>m.castShadow);
    rec.clones=rec.originals.map(m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;return c;});
    rec.meshes.forEach((m,i)=>{m.material=rec.clones[i];});
    rec.faded=true;active.push(rec);
  }
  function end(rec){
    rec.meshes.forEach((m,i)=>{m.material=rec.originals[i];m.castShadow=rec.shadows[i];});
    rec.clones.forEach(c=>c.dispose());
    rec.originals=rec.clones=rec.shadows=null;
    rec.faded=false;rec.alpha=1;
    active.splice(active.indexOf(rec),1);
  }
  function apply(rec){
    rec.clones.forEach(c=>{c.opacity=rec.alpha;});
    const shadowOn=rec.alpha>=SHADOW_OFF_BELOW;
    rec.meshes.forEach((m,i)=>{m.castShadow=shadowOn&&rec.shadows[i];});
  }

  // targets: 산책자·반려동물 몸통 높이의 점 목록 ({x,y,z}). targets[0] 기준으로 근처 나무만 본다.
  function update(dt,targets,enabled){
    const e=camera.matrixWorld.elements;
    axes.right.x=e[0];axes.right.y=e[1];axes.right.z=e[2];
    axes.up.x=e[4];axes.up.y=e[5];axes.up.z=e[6];
    axes.back.x=e[8];axes.back.y=e[9];axes.back.z=e[10];
    const origin=targets[0],range2=NEAR_RANGE*NEAR_RANGE;
    const step=dt*(1-FADE_OPACITY)/FADE_SECONDS;
    for(const rec of records){
      let want=false;
      if(enabled&&rec.root.visible){
        const dx=rec.root.position.x-origin.x,dz=rec.root.position.z-origin.z;
        if(dx*dx+dz*dz<range2){
          for(const t of targets){
            tmpTarget.x=t.x;tmpTarget.y=t.y;tmpTarget.z=t.z;
            if(crownCovers(rec.crown,tmpTarget,axes)){want=true;break;}
          }
        }
      }
      if(!want&&!rec.faded)continue;
      if(!rec.faded)begin(rec);
      const goal=want?FADE_OPACITY:1;
      rec.alpha=reducedMotion?goal:rec.alpha<goal?Math.min(goal,rec.alpha+step):Math.max(goal,rec.alpha-step);
      if(!want&&rec.alpha>=1)end(rec);else apply(rec);
    }
  }
  // 사진·피크닉 장면 등 별도 렌더링 때 모든 나무를 즉시 불투명하게 되돌린다.
  function reset(){while(active.length)end(active[active.length-1]);}
  return {update,reset};
}
