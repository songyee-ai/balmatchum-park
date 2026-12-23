import * as THREE from './vendor/three.module.min.js';
import {cafeBuilding,cafeTables,menuBoard,rearMenuBoard,cafePoint,cafeLamps,cafePots,snackBasket} from './cafe-progress.js?v=20261218-open1';
export function createForestCafe({scene,box,ball,cylinder,mat,duskLighting,reducedMotion}){
  const root=new THREE.Group();root.position.set(cafeBuilding.x,0,cafeBuilding.z);root.rotation.y=cafeBuilding.rotation;scene.add(root);
  const shades=[],vines=[];
  box('#849461',[0,3.38,0],[6.4,.21,4.35],root);
  box('#d6b381',[0,3.21,0],[6.05,.14,4],root);
  function lantern(point,y,hanging){
    // The dusk light manager expects scene-space positions.
    const lamp=new THREE.Group();lamp.position.set(point.x,0,point.z);scene.add(lamp);
    if(hanging)box('#846343',[0,y+.39,0],[.05,.32,.05],lamp);
    else box('#967350',[0,y/2,0],[.15,y,.15],lamp);
    box('#ffedbd',[0,y,0],[.34,.46,.34],lamp).material=duskLighting.lanternMaterial;
    for(const dy of [-.25,.25])box('#906949',[0,y+dy,0],[.46,.07,.46],lamp);
    for(const x of [-.17,.17])for(const z of [-.17,.17])box('#956e46',[x,y,z],[.035,.46,.035],lamp);
    duskLighting.addLantern(lamp,y);
  }
  for(const side of [-1,1]){
    const face=new THREE.Group();face.rotation.y=side<0?Math.PI:0;root.add(face);
    box('#dcb885',[0,.62,1.48],[5.4,1.24,.64],face);
    box('#b78d5f',[0,.13,1.81],[5.45,.16,.06],face);
    box('#f2d5a5',[0,1.29,1.48],[5.75,.15,1.02],face);
    const shade=new THREE.Group();shade.position.set(0,3.27,1.87);face.add(shade);shades.push(shade);
    for(let i=-5;i<=5;i++){
      const color=i%2?'#899d6d':'#fff1ce',x=i*.56;
      box(color,[x,0,.54],[.56,.08,1.1],shade);
      box(color,[x,-.08,1.06],[.56,.19,.08],shade);
      ball(color,[x,-.15,1.06],[.28,.165,.047],shade,false);
    }
    for(const x of [-2.68,2.68]){
      box('#ba9362',[x,1.6,1.75],[.18,3.2,.18],face);
      lantern(cafePoint(x*side,side*2.3),2.41,true);
      const vine=new THREE.Group();vine.position.set(x*1.13,3.23,2.77);face.add(vine);vines.push(vine);
      for(let i=0;i<9;i++){
        const s=i%2?1:-1;
        const leaf=ball(['#80994c','#a3b963','#64804b'][i%3],[s*.1,-i*.13,0],[.115,.19,.065],vine,false);
        leaf.rotation.z=s*.8;
      }
    }
    for(const x of [-1.2,-.78]){
      cylinder('#fff2d8',[x,1.51,1.55],[.14,.29,.14],face);
      cylinder('#765338',[x,1.66,1.55],[.12,.01,.12],face,false);
    }
  }
  // Keep the central sightline open between the two counters.
  box('#657360',[1.95,1.74,1.31],[.78,.74,.46],root);
  box('#ffebc6',[1.95,2.03,1.54],[.86,.24,.76],root);
  cylinder('#574c3d',[1.95,1.83,1.79],[.095,.22,.095],root);
  box('#514934',[1.95,1.4,1.77],[.83,.07,.37],root);
  for(const p of cafeLamps)lantern(p,1.55,false);
  for(const p of cafePots){
    const pot=new THREE.Group();pot.position.set(p.x,0,p.z);scene.add(pot);
    ball('#efd7ae',[0,.33,0],[.38,.4,.38],pot);
    cylinder('#fcdfb2',[0,.6,0],[.34,.1,.34],pot);
    for(let i=0;i<9;i++){
      const sprig=ball(i%2?'#778f4d':'#a4b85c',[.2*Math.cos(i*2.4),.85+.05*(i%3),.2*Math.sin(i*2.4)],[.08,.34,.08],pot);
      sprig.rotation.z=-.48*Math.cos(i*2.4);sprig.rotation.x=.48*Math.sin(i*2.4);
    }
  }
  // Flush, walkable stepping stones between the back row and the birch trail.
  const path=new THREE.CatmullRomCurve3([[-10,-7.55],[-5,-8.3],[0,-7],[5,-8.4],[10,-8],[12.9,-3],[13,2.5]].map(([x,z])=>new THREE.Vector3(x,0,z)));
  const points=path.getSpacedPoints(Math.floor(path.getLength()/1.19));
  const stones=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,.075,12),mat('#f4dfba'),points.length);
  const step=new THREE.Object3D();
  points.forEach((p,i)=>{
    step.position.set(p.x,.047,p.z+.11*Math.sin(i*2.3));
    step.rotation.y=.47*i;step.scale.set(.5+.045*Math.sin(i),1,.39);
    step.updateMatrix();stones.setMatrixAt(i,step.matrix);
  });
  stones.receiveShadow=true;root.add(stones);
  // Low daisies on the lawn, leaving chair approaches and the stones clear.
  const beds=[[-10,-9],[-6,-6.8],[1,-8.65],[5.6,-9.8],[11,-4],[11.7,.5],[-6,4.1],[6.5,4.2],[-11,.2],[-2,-5.3],[3,-5]];
  const flowers=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),mat('#ffffff'),beds.length*3*7);
  let index=0;
  function bloom(x,y,z,w,h,color){
    step.position.set(x,y,z);step.scale.set(w,h,w);step.updateMatrix();
    flowers.setMatrixAt(index,step.matrix);flowers.setColorAt(index++,new THREE.Color(color));
  }
  for(const [bx,bz] of beds)for(let i=-1;i<=1;i++){
    const x=bx+i*.35,z=bz+i*i*.29,y=.29+i*.07;
    bloom(x,y/2,z,.036,y/2,'#90a365');
    for(let j=0;j<5;j++)bloom(x+.1*Math.sin(j*1.257),y,z+.1*Math.cos(j*1.257),.08,.055,'#fff7df');
    bloom(x,y+.04,z,.067,.052,'#f9b754');
  }
  root.add(flowers);
  const bowls=new Map(),ripples=new Map(),tableRoots=new Map();
  for(const table of cafeTables){
    const g=new THREE.Group();g.position.set(table.x,0,table.z);g.rotation.y=table.rotation;scene.add(g);tableRoots.set(table.id,g);
    cylinder('#cbb38b',[0,1.4,0],[1.22,.14,1.22],g);
    cylinder('#7b8c72',[0,.7,0],[.13,1.4,.13],g);
    cylinder('#7b8c72',[0,.08,0],[.68,.1,.68],g);
    for(const side of [-1,1]){
      const chair=new THREE.Group();chair.position.x=side*1.85;chair.rotation.y=-side*Math.PI/2;g.add(chair);
      cylinder('#a6b59a',[0,.85,0],[.59,.15,.59],chair);
      for(const x of [-.37,.37])for(const z of [-.32,.32])box('#7b8b73',[x,.42,z],[.065,.8,.065],chair);
      const back=box('#a6b59a',[0,1.19,-.48],[.95,.5,.12],chair);back.rotation.x=-.1;
    }
    cylinder('#c2ac85',[0,1.57,-.45],[.12,.2,.12],g);ball('#9eb188',[0,1.8,-.45],[.22,.25,.2],g);
    const bowl=new THREE.Group();bowl.position.set(.86,1.52,0);g.add(bowl);
    cylinder('#b3c8bf',[0,0,0],[.29,.14,.29],bowl);cylinder('#8abfc0',[0,.078,0],[.245,.012,.245],bowl);
    const ripple=new THREE.Mesh(new THREE.RingGeometry(.12,.13,24),new THREE.MeshBasicMaterial({color:'#d8efdf',transparent:true,opacity:0,depthWrite:false}));
    ripple.rotation.x=-Math.PI/2;ripple.position.y=.086;bowl.add(ripple);bowls.set(table.id,bowl);ripples.set(table.id,ripple);
  }
  const board=new THREE.Group();board.position.set(menuBoard.x,0,menuBoard.z);board.rotation.y=cafeBuilding.rotation;scene.add(board);
  for(const x of [-.55,.55]){const leg=box('#a48d6d',[x,1.1,0],[.11,2.2,.2],board);leg.rotation.x=-.12;}
  box('#a48d6d',[0,1.5,0],[1.5,1.65,.18],board);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#52634e';ctx.fillRect(0,0,256,320);ctx.textAlign='center';ctx.fillStyle='#f3eddb';
  ctx.font='24px "Malgun Gothic",sans-serif';ctx.fillText('숲속 카페',128,65);ctx.font='36px serif';ctx.fillText('MENU',128,130);
  ctx.font='22px "Malgun Gothic",sans-serif';ctx.fillText('커피 · 허브차',128,195);ctx.fillText('발견 3곳 → 한 잔',128,244);ctx.font='18px sans-serif';ctx.fillText('눌러서 보기',128,285);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const menuHit=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.48),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));menuHit.position.set(0,1.5,.105);board.add(menuHit);
  menuHit.name="menu";
  const rearBoard=board.clone();
  rearBoard.position.set(rearMenuBoard.x,0,rearMenuBoard.z);rearBoard.rotation.y+=Math.PI;scene.add(rearBoard);
  const menuHits=[menuHit,rearBoard.getObjectByName("menu")];
  const basket=new THREE.Group();basket.position.set(snackBasket.x,0,snackBasket.z);basket.rotation.y=cafeBuilding.rotation;scene.add(basket);
  cylinder('#b59b71',[0,.52,0],[.65,1,.65],basket);
  cylinder('#d6c096',[0,1.06,0],[.7,.12,.7],basket);
  for(let i=0;i<7;i++)cylinder('#c9af84',[0,.16+i*.13,0],[.66,.035,.66],basket);
  const basketHit=box('#d8c8a4',[0,.75,.64],[1.1,.55,.1],basket);
  const treats=[];for(let i=0;i<9;i++)treats.push(ball('#c98d54',[Math.sin(i*2.4)*.38,1.17+(i%3)*.06,Math.cos(i*2.4)*.38],[.13,.07,.09],basket));
  const heldTreat=ball('#c98d54',[0,0,0],[.11,.06,.07],scene);heldTreat.visible=false;
  const crumbs=[];for(let i=0;i<5;i++){const c=ball('#d9b077',[0,0,0],[.025,.025,.025],scene,false);c.visible=false;crumbs.push(c);}
  const heldCup=new THREE.Group();heldCup.visible=false;cylinder('#f5eddd',[0,.13,0],[.16,.28,.16],heldCup);
  const liquid=cylinder('#795640',[0,.275,0],[.135,.012,.135],heldCup);
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,6,12),mat('#f5eddd'));handle.position.set(-.18,.14,0);heldCup.add(handle);
  const steam=[];for(let i=0;i<3;i++)steam.push(ball('#fff8e8',[(i-1)*.09,.4+i*.11,0],[.035,.07,.035],heldCup,false));
  return {menuHits,basketHit,heldTreat,crumbs,heldCup,setPortrait(activeTable,snack){board.visible=rearBoard.visible=!snack&&!activeTable;for(const [id,g] of tableRoots)g.visible=!snack&&(!activeTable||id===activeTable.id);},bowlFor(table){return bowls.get(table.id);},setDrink(type){liquid.material=mat(type==='tea'?'#a4ae70':'#795640');},
    setSnacks(count){treats.forEach((c,i)=>c.visible=i<count);},
    update(t,activeTable,drinking){
      const wind=reducedMotion?0:Math.sin(t*1.7)*.026;
      for(const shade of shades)shade.rotation.x=.2+wind;
      for(const vine of vines)vine.rotation.z=wind*2;
      steam.forEach((s,i)=>{s.position.y=.4+(t*.16+i*.13)%.4;s.position.x=Math.sin(t*1.5+i)*.06;});for(const [id,r] of ripples){r.material.opacity=(activeTable?.id===id&&drinking) ? .5 : 0;r.scale.setScalar(.7+(t*2)%1);}}};
}
