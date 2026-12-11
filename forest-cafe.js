import * as THREE from './vendor/three.module.min.js';
import {cafeBuilding,cafeTables,menuBoard,snackBasket} from './cafe-progress.js?v=20261202-sound1';
export function createForestCafe({scene,box,ball,cylinder,mat}){
  const root=new THREE.Group();root.position.set(cafeBuilding.x,0,cafeBuilding.z);root.rotation.y=cafeBuilding.rotation;scene.add(root);
  box('#dacfb2',[0,1.5,0],[5.6,3,3.6],root);
  box('#7b8b68',[0,3.12,0],[6.2,.24,4.1],root);
  box('#687762',[0,1.95,1.84],[4.5,1.35,.12],root);
  box('#c1d2bc',[0,2.05,1.92],[4.15,1.05,.08],root);
  box('#bdab86',[0,1.35,2.1],[5,.2,.9],root);
  for(let i=0;i<9;i++){
    const stripe=box(i%2?'#eee5cf':'#8c9d7d',[-2.8+i*.7,2.95,2.22],[.7,.12,1.65],root);stripe.rotation.x=.15;
    box(i%2?'#eee5cf':'#8c9d7d',[-2.8+i*.7,2.74,3.02],[.7,.32,.12],root);
  }
  for(const x of [-2.65,2.65])box('#a28c6c',[x,1.5,1.8],[.14,3,.18],root);
  box('#59624e',[-1.1,1.75,2.02],[.8,.6,.55],root);
  cylinder('#f8edda',[.8,1.59,2.15],[.14,.28,.14],root);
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
  return {menuHit,basketHit,heldTreat,crumbs,heldCup,setPortrait(activeTable,snack){for(const [id,g] of tableRoots)g.visible=!snack&&(!activeTable||id===activeTable.id);},bowlFor(table){return bowls.get(table.id);},setDrink(type){liquid.material=mat(type==='tea'?'#a4ae70':'#795640');},
    setSnacks(count){treats.forEach((c,i)=>c.visible=i<count);},
    update(t,activeTable,drinking){steam.forEach((s,i)=>{s.position.y=.4+(t*.16+i*.13)%.4;s.position.x=Math.sin(t*1.5+i)*.06;});for(const [id,r] of ripples){r.material.opacity=(activeTable?.id===id&&drinking) ? .5 : 0;r.scale.setScalar(.7+(t*2)%1);}}};
}
