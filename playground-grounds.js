import * as THREE from './vendor/three.module.min.js';
import {fieldWorld,playgroundSite as site,playgroundBooth as booth,playgroundSigns,playgroundWater as station,playgroundObstacles,terrainHeight} from './park-data.js?v=20261223-garden';

// A chalkboard stand built and lettered like the cafe menu board (same frame, board
// colour, type sizes and line positions), so the two read as one family of signs.
function standingSign({x,z,rotation},box){
  const sign=new THREE.Group();sign.position.set(x,0,z);sign.rotation.y=rotation;
  for(const side of [-.55,.55]){const leg=box('#a48d6d',[side,1.1,0],[.11,2.2,.2],sign);leg.rotation.x=-.12;}
  box('#a48d6d',[0,1.5,0],[1.5,1.65,.18],sign);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=320;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#52634e';ctx.fillRect(0,0,256,320);ctx.textAlign='center';ctx.fillStyle='#f3eddb';
  ctx.font='24px "Malgun Gothic",sans-serif';ctx.fillText('장난감 대여소',128,65);ctx.font='36px serif';ctx.fillText('TOYS',128,130);
  ctx.font='22px "Malgun Gothic",sans-serif';ctx.fillText('공 · 낚싯대',128,195);ctx.fillText('놀고 나면 간식 한 봉',128,244);ctx.font='18px sans-serif';ctx.fillText('가까이 와서 빌리기',128,285);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.48),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
  face.position.set(0,1.5,.105);sign.add(face);
  return sign;
}

export function buildPlaygroundGrounds({scene,box,ball,cylinder,mat}){
  const field=new THREE.PlaneGeometry(site.rx*2,site.rz*2,88,64);
  field.rotateX(-Math.PI/2);
  field.rotateY(-site.angle);
  field.translate(site.x,0,site.z);
  const points=field.attributes.position;
  for(let i=0;i<points.count;i++)points.setY(i,terrainHeight(points.getX(i),points.getZ(i))+.048);
  field.computeVertexNormals();
  const lawn=new THREE.Mesh(field,mat('#a9bd83'));
  lawn.receiveShadow=true;
  scene.add(lawn);
  const left=site.x-site.rx,right=site.x+site.rx,top=site.z-site.rz,bottom=site.z+site.rz;
  function fence(ax,az,bx,bz){
    const a=fieldWorld(ax,az),b=fieldWorld(bx,bz);
    ax=a.x;az=a.z;bx=b.x;bz=b.z;
    const length=Math.hypot(bx-ax,bz-az),panels=Math.ceil(length/2.65),step=length/panels;
    const rail=new THREE.Group();rail.position.set(ax,0,az);rail.rotation.y=-Math.atan2(bz-az,bx-ax);scene.add(rail);
    for(let i=0;i<=panels;i++)box('#9f7953',[i*step,.63,0],[.18,1.26,.19],rail);
    for(const y of [.47,.91])box('#bd9969',[length/2,y,0],[length,.14,.11],rail);
  }
  fence(left,top,right,top);fence(left,bottom,right,bottom);fence(left,top,left,bottom);
  fence(right,top,right,site.localGateZ-site.gateHalf);fence(right,site.localGateZ+site.gateHalf,right,bottom);

  // The hut carries no lettering: the toys on its counter show what it lends. The roof
  // stops short of the counter so the default camera sees the display from above.
  const shed=new THREE.Group();shed.position.set(booth.x,0,booth.z);shed.rotation.y=booth.rotation;scene.add(shed);
  box('#c7a77c',[0,.14,0],[2.9,.28,2.08],shed);
  box('#ad8866',[0,1.05,-.83],[2.9,1.85,.15],shed);
  box('#d7b789',[0,.56,.66],[2.9,.98,.55],shed);
  box('#8c6c50',[0,1.07,.7],[3.02,.12,.63],shed);
  for(const side of [-1,1])for(const z of [-.81,.42])box('#8d6d51',[side*1.35,1.22,z],[.16,2.25,.16],shed);
  box('#818a64',[0,2.43,-.3],[3.3,.21,1.78],shed).rotation.x=-.12;
  const counterTop=1.13;
  // Tennis balls stacked in a little pyramid, then two rubber balls.
  for(const [x,y,z] of [[-1.17,.13,.74],[-.91,.13,.74],[-1.04,.13,.95],[-1.04,.35,.81]]){
    ball('#bad56b',[x,counterTop+y,z],[.13,.13,.13],shed);
    box('#f3efd8',[x,counterTop+y,z],[.27,.025,.04],shed,false).rotation.z=.5;
  }
  ball('#d68b62',[-.56,counterTop+.14,.8],[.14,.14,.14],shed);
  ball('#c97a9a',[-.3,counterTop+.12,.92],[.12,.12,.12],shed);
  // A felt mouse with its tail curling off the counter edge.
  const mouse=new THREE.Group();mouse.position.set(.02,counterTop,.84);mouse.rotation.y=.5;shed.add(mouse);
  ball('#ad7274',[0,.08,0],[.12,.09,.17],mouse);
  ball('#af7779',[0,.1,.15],[.08,.07,.08],mouse);
  for(const side of [-1,1])ball('#e4b69f',[side*.06,.17,.13],[.04,.05,.03],mouse);
  cylinder('#dfae9a',[0,.06,-.27],[.018,.22,.018],mouse).rotation.x=Math.PI/2-.4;
  // A feather wand leans against the counter, its feathers above the counter top.
  const wand=new THREE.Group();wand.position.set(.42,counterTop,.98);wand.rotation.set(-.28,0,-.2);shed.add(wand);
  cylinder('#a47958',[0,.55,0],[.025,1.1,.025],wand);
  ball('#ad6466',[-.05,1.16,0],[.07,.2,.035],wand).rotation.z=.4;
  ball('#e4b274',[.05,1.14,0],[.06,.19,.04],wand).rotation.z=-.35;
  ball('#8fa7c4',[0,1.2,.02],[.05,.17,.03],wand);
  // Sealed treat parcels, one for every returned toy.
  for(const [i,color] of ['#d4a875','#ddd091','#aab890'].entries()){
    box(color,[.72+i*.23,counterTop+.13,.78],[.18,.26,.13],shed);
    box('#f1dfb2',[.72+i*.23,counterTop+.28,.78],[.15,.055,.13],shed);
  }
  scene.add(standingSign(playgroundSigns.rent,box));

  // Agility props, built along their local x so they turn like the blocking boxes.
  const cone=new THREE.ConeGeometry(.17,.62,14),tube=new THREE.CylinderGeometry(.56,.56,3.1,22,1,true);
  for(const o of playgroundObstacles){
    const base=new THREE.Group();base.position.set(o.x,terrainHeight(o.x,o.z),o.z);base.rotation.y=o.rotation??0;scene.add(base);
    if(o.kind==='hurdle'){
      for(const side of [-1,1])box('#ad855b',[side*.67,.31,0],[.15,.62,.75],base);
      cylinder('#d1a568',[0,.52,0],[.085,1.56,.085],base).rotation.z=Math.PI/2;
    }else if(o.kind==='hoop'){
      const hoop=new THREE.Mesh(new THREE.TorusGeometry(.63,.069,8,32),mat('#ad8666'));
      hoop.position.y=.76;hoop.castShadow=true;base.add(hoop);
      for(const side of [-1,1])box('#8c755a',[side*.54,.28,0],[.13,.56,.56],base);
    }else if(o.kind==='weave'){
      // A row of soft orange cones with a cream band, like weave poles.
      for(let i=0;i<o.count;i++){
        const x=(i-(o.count-1)/2)*o.spacing;
        box('#d99a6c',[x,.025,0],[.36,.05,.36],base);
        const c=new THREE.Mesh(cone,mat('#eaa877'));c.position.set(x,.36,0);c.castShadow=true;base.add(c);
        cylinder('#f6efdc',[x,.4,0],[.083,.09,.083],base);
      }
    }else if(o.kind==='steps'){
      // Three wooden steps up each side to a small landing.
      box('#c9a77c',[0,.36,0],[.9,.72,1.2],base);box('#dcc19a',[0,.735,0],[.94,.04,1.24],base,false);
      for(const side of [-1,1])for(let k=0;k<3;k++){
        const h=.18*(k+1),x=side*(1.575-k*.45);
        box('#c9a77c',[x,h/2,0],[.45,h,1.2],base);box('#dcc19a',[x,h+.015,0],[.47,.03,1.24],base,false);
      }
      for(const z of [-.64,.64])box('#ad8a63',[0,.2,z],[3.6,.4,.06],base);
    }else if(o.kind==='tunnel'){
      // A short fabric tunnel with darker hoops holding its shape.
      const cloth=new THREE.Mesh(tube,mat('#a9c0cf',{side:THREE.DoubleSide}));
      cloth.rotation.z=Math.PI/2;cloth.position.y=.58;cloth.castShadow=true;base.add(cloth);
      for(const x of [-1.5,-.75,0,.75,1.5]){
        const ring=new THREE.Mesh(new THREE.TorusGeometry(.57,.035,6,24),mat('#87a1b3'));
        ring.rotation.y=Math.PI/2;ring.position.set(x,.58,0);base.add(ring);
      }
      for(const x of [-1.5,1.5])for(const z of [-.5,.5])box('#87a1b3',[x,.04,z],[.1,.08,.16],base);
    }else if(o.kind==='seesaw'){
      // A low plank on a pivot, one end resting on the grass.
      box('#a48d6d',[0,.2,0],[.34,.4,.62],base);
      const tilt=.2,plank=box('#d1a568',[0,.44,0],[3.6,.07,.5],base);plank.rotation.z=tilt;
      for(const side of [-1,1])box('#b8925f',[side*1.2*Math.cos(tilt),.44+side*1.2*Math.sin(tilt)+.04,0],[.06,.02,.5],base,false).rotation.z=tilt;
    }
  }

  // The whole tap turns so the spout pours toward the middle of the field.
  const tap=new THREE.Group();tap.position.set(station.x,0,station.z);tap.rotation.y=station.rotation;scene.add(tap);
  box('#d1c5ab',[0,.07,0],[2.15,.14,2.3],tap);
  cylinder('#777e71',[0,.73,-.57],[.095,1.28,.095],tap);
  const spout=cylinder('#858d81',[0,1.35,-.08],[.072,.98,.072],tap);spout.rotation.x=Math.PI/2;
  cylinder('#8b958a',[0,1.27,.38],[.08,.22,.08],tap);
  box('#596d61',[0,1.46,-.57],[.39,.085,.087],tap);
  cylinder('#879f93',[0,.19,.44],[.44,.2,.44],tap);
  cylinder('#b8c5b5',[0,.244,.44],[.43,.03,.43],tap);
  const bowlRim=new THREE.Mesh(new THREE.TorusGeometry(.39,.045,8,24),mat('#9aafa2'));
  bowlRim.rotation.x=-Math.PI/2;bowlRim.position.set(0,.31,.44);tap.add(bowlRim);
  const water=cylinder('#90bfca',[0,.294,.44],[.346,.022,.346],tap,false);
  const stream=cylinder('#a2d0dc',[0,.75,.39],[.035,.95,.035],tap,false);
  water.visible=stream.visible=false;
  const waterSurface=new THREE.Vector3(station.x+Math.sin(station.rotation)*.44,.31,station.z+Math.cos(station.rotation)*.44);
  const petStand=new THREE.Vector3(station.petX,0,station.petZ);
  return {waterSurface,petStand,setWater(fill,running){
    water.visible=fill>0;
    water.scale.x=water.scale.z=.346*Math.max(.15,fill);
    water.position.y=.265+.037*fill;
    waterSurface.y=water.position.y+.011;
    stream.visible=running;
  }};
}
