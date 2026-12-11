// Shared geometry data: the view, map, and navigation use the same boundary.
export const woodlandEdge = Array.from({length:96}, (_,i) => {
  const a=i/96*Math.PI*2;
  const r=Math.max(47,52+5*Math.sin(3*a+.4)+3*Math.cos(5*a-.7)+2*Math.sin(7*a));
  return {x:Math.sin(a)*r*1.13,z:Math.cos(a)*r};
});
// Keep the original tree belt as the entrance to the new northern clearings.
export const boundary=woodlandEdge.map(({x,z})=>{
  const north=Math.min(1,Math.max(0,(-z-20)/24));
  const sweep=(Math.atan2(-x,-z)-.87)/.72;
  const northwest=Math.abs(sweep)<1?Math.cos(sweep*Math.PI/2)**2:0;
  return {x:x-34*northwest,z:z-25*north*north*(3-2*north)-20*northwest};
});
// The fence runs x -64..-30 and z -65..-41; the gate opens in the east fence (x -30).
export const playgroundSite={x:-47,z:-53,rx:17,rz:12,entryX:-32,entryZ:-48,gateHalf:2.2};
// The approach leaves the lake trail, bends once, and runs straight west into the
// gate, square to the fence. In front of the gate it widens into a small forecourt.
export const playgroundApproach=[[-20,-35],[-20.2,-39.8],[-21.5,-44],[-23.4,-46.9],[-25.2,-47.9],[-26.6,-48],[-29,-48],[-32,-48]];
export const playgroundPlaza={x:-27.15,z:-50.2,hx:2.55,hz:6.2};
// The hut and the rent sign stand in one line outside the east fence, their backs to
// it and their fronts to the forecourt (rotation PI/2 faces +x): the hut on the south
// side of the gate and the sign right beside the hut, on its far side from the gate.
// Toys go back at the same sign, or by walking out of the gate.
const frontageX=-28.55;
export const playgroundSigns={
  rent:{x:frontageX,z:-55.3,rotation:Math.PI/2,label:'장난감 대여'}
};
export const playgroundBooth={x:frontageX,z:-52.4,rotation:Math.PI/2,hx:1.65,hz:1.28,promptX:playgroundSigns.rent.x,promptZ:playgroundSigns.rent.z};
// The tap stands in the corner by the fence at x -64, z -41 and pours toward the field.
const tapX=-60,tapZ=-44.2,tapRotation=Math.atan2(playgroundSite.x-tapX,playgroundSite.z-tapZ);
export const playgroundWater={x:tapX,z:tapZ,rotation:tapRotation,petX:tapX+Math.sin(tapRotation)*1.25,petZ:tapZ+Math.cos(tapRotation)*1.25};
export const playgroundHill={x:-55,z:-57.5,r:4.4,height:1.28};
// Agility props. Round ones block a circle (r); the long ones block a box of half
// sizes hx (along their length) and hz, turned by rotation like a bench. The weave
// cones are blocked as one row. The middle of the field stays open for the ball.
export const playgroundObstacles=[
  {kind:'hurdle',x:-49,z:-59,r:.86},
  {kind:'hoop',x:-45,z:-58.5,r:.77},
  {kind:'weave',x:-49.75,z:-45.4,rotation:0,hx:2.6,hz:.45,count:6,spacing:.9},
  {kind:'steps',x:-42.6,z:-45.6,rotation:0,hx:1.9,hz:.8},
  {kind:'tunnel',x:-60.6,z:-51.6,rotation:Math.PI/2,hx:1.6,hz:.75},
  {kind:'seesaw',x:-40.5,z:-60.2,rotation:0,hx:1.85,hz:.45}
];
export function playgroundObstacleHit(o,x,z,margin=0){
  const dx=x-o.x,dz=z-o.z;
  if(o.r!==undefined)return Math.hypot(dx,dz)<o.r+margin;
  const c=Math.cos(o.rotation),s=Math.sin(o.rotation);
  return Math.abs(dx*c-dz*s)<o.hx+margin&&Math.abs(dx*s+dz*c)<o.hz+margin;
}
// Two benches stand in an L in the two south corners; the gate corner keeps only the
// bench along the gate fence, and the tap corner has none. Each backs onto
// its own fence (1.7 away) and faces straight into the field: rotation PI looks
// toward -z, 0 toward +z, -PI/2 toward -x and PI/2 toward +x. Along each fence the
// near end of a bench keeps 3.35 clear of the corner, which leaves about 1 between the
// two benches of a corner. The gate corner has only 4.8 of fence before the gate, so
// its bench along that fence fills it.
export const spectatorCornerGap=3.35;
const spectatorSeats=[
  [-31.7,-43.6,-Math.PI/2],                          // gate corner (x -30, z -41)
  [-31.7,-59.4,-Math.PI/2],[-35.6,-63.3,0],          // corner x -30, z -65
  [-58.4,-63.3,0],[-62.3,-59.4,Math.PI/2]            // hill corner x -64, z -65
];
export const playgroundBenches=spectatorSeats.map(([x,z,rotation],i)=>[x,z,rotation,`운동장 관람 벤치 ${i+1}`,true]);
export function insidePlayground(x,z,inset=0){
  return Math.abs(x-playgroundSite.x)<playgroundSite.rx-inset&&Math.abs(z-playgroundSite.z)<playgroundSite.rz-inset;
}
export function playgroundBlocked(x,z){
  const s=playgroundSite,dx=Math.abs(x-s.x),dz=Math.abs(z-s.z),rail=.43;
  if(Math.abs(dz-s.rz)<rail&&dx<s.rx+rail)return true;
  if(Math.abs(dx-s.rx)<rail&&dz<s.rz+rail&&(x<s.x||Math.abs(z-s.entryZ)>s.gateHalf-.35))return true;
  if(playgroundObstacleHit(playgroundBooth,x,z))return true;
  if(Object.values(playgroundSigns).some(sign=>Math.hypot(x-sign.x,z-sign.z)<.75))return true;
  const w=playgroundWater,sin=Math.sin(w.rotation),cos=Math.cos(w.rotation);
  if(Math.hypot(x-w.x+sin*.57,z-w.z+cos*.57)<.42||Math.hypot(x-w.x-sin*.44,z-w.z-cos*.44)<.55)return true;
  return playgroundObstacles.some(o=>playgroundObstacleHit(o,x,z));
}
// Plantings stay out of the default camera's line of sight to the gate, the hut,
// its signs, the forecourt and the approach from its bend on (the camera starts at
// yaw .55 and looks down about 44 degrees, so a crown up to ~10 in front can cover).
const viewX=Math.sin(.55),viewZ=Math.cos(.55);
const playgroundViewTargets=[
  {x:playgroundSite.entryX+2,z:playgroundSite.entryZ,w:playgroundSite.gateHalf+1},
  {x:playgroundBooth.x,z:playgroundBooth.z,w:2.4},
  ...Object.values(playgroundSigns).map(({x,z})=>({x,z,w:1.4})),
  ...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>({x:playgroundPlaza.x+i*playgroundPlaza.hx,z:playgroundPlaza.z+j*playgroundPlaza.hz,w:1.4}))),
  ...playgroundApproach.slice(2).flatMap(([ax,az],i,points)=>i?[0,.25,.5,.75].map(f=>{
    const [px,pz]=points[i-1];return {x:px+(ax-px)*f,z:pz+(az-pz)*f,w:1.6};
  }):[])
];
export function playgroundViewCovered(x,z,canopy=2.2){
  return playgroundViewTargets.some(t=>{
    const dx=x-t.x,dz=z-t.z,depth=dx*viewX+dz*viewZ;
    return depth>-1&&depth<10&&Math.abs(dx*viewZ-dz*viewX)<t.w+canopy;
  });
}
export const junctions={A:[0,20],B:[-13,17],C:[-23,7],D:[-21,-5],E:[-12,-16],F:[1,-19],G:[14,-13],H:[23,-2],I:[20,11],J:[9,18],K:[-29,-27],L:[3,-40],M:[22,-28],N:[33,-14],O:[31,23],P:[17,33],Q:[-27,25],R:[-3,34],W:[1,7],T:[-30,36],U:[39,1],V:[19,44],Pine:[-19,-52],Clover:[1,-59],Blossom:[22,-58]};
const trail=(id,name,from,to,middle=[])=>({id,name,from,to,points:[junctions[from],...middle,junctions[to]]});
// Every end joins another trail. Outer loops, inner shortcuts, and a lake circuit
// share exact junction coordinates rather than visually overlapping dead ends.
export const trails = [
  trail('main-ab','초록 산책길','A','B',[[-7,20]]),
  trail('main-bc','초록 산책길','B','C',[[-21,14]]),
  trail('main-cd','초록 산책길','C','D',[[-24,0]]),
  trail('main-de','초록 산책길','D','E',[[-18,-12]]),
  trail('main-ef','초록 산책길','E','F',[[-6,-20]]),
  trail('main-fg','초록 산책길','F','G',[[8,-18]]),
  trail('main-gh','초록 산책길','G','H',[[21,-9]]),
  trail('main-hi','초록 산책길','H','I',[[24,5]]),
  trail('main-ij','초록 산책길','I','J',[[17,17]]),
  trail('main-ja','초록 산책길','J','A',[[5,21]]),
  trail('birch-ek','자작나무 숲길','E','K',[[-22,-20]]),
  trail('birch-kd','자작나무 숲길','K','D',[[-36,-23],[-36,-16],[-30,-11]]),
  trail('lake-kl','호수 북쪽 산책길','K','L',[[-20,-35],[-8,-40]]),
  trail('lake-lm','호수 북쪽 산책길','L','M',[[14,-39],[23,-35]]),
  trail('lake-fl','호수 서쪽 산책길','F','L',[[-8,-24],[-10,-32],[-5,-39]]),
  trail('picnic-mg','광장길','M','G',[[22,-20],[18,-17]]),
  trail('picnic-mn','광장길','M','N',[[30,-25],[35,-20]]),
  trail('picnic-nh','수국 정원길','N','H',[[33,-7],[29,-2]]),
  trail('hill-ho','조각상 언덕길','H','O',[[29,7],[35,14]]),
  trail('hill-op','노을 순환길','O','P',[[30,29],[24,33]]),
  trail('hill-pj','노을 순환길','P','J',[[12,29],[12,23]]),
  trail('meadow-cq','들꽃 오솔길','C','Q',[[-32,9],[-36,17],[-32,23]]),
  trail('meadow-qb','들꽃 오솔길','Q','B',[[-21,23]]),
  trail('grove-ar','느티나무 쉼길','A','R',[[0,27]]),
  trail('grove-rb','느티나무 쉼길','R','B',[[-11,30],[-16,24]]),
  trail('grove-qr','꽃그늘 연결길','Q','R',[[-20,31],[-11,35]]),
  trail('grove-rp','잔디광장길','R','P',[[5,38],[12,37]]),
  trail('plaza-aw','물결 광장길','A','W',[[2,14]]),
  trail('plaza-wg','꽃밭 연결길','W','G',[[8,8],[18,2],[19,-7]]),
  trail('plaza-bw','연못 남쪽길','B','W',[[-7,7]]),
  trail('gazebo-qt','숲정자 순환길','Q','T',[[-35,29],[-35,34]]),
  trail('gazebo-tr','숲정자 순환길','T','R',[[-20,40],[-10,39]]),
  trail('garden-nu','수국 순환길','N','U',[[41,-9],[42,-3]]),
  trail('garden-ui','분수 정원길','U','I',[[38,7],[30,11]]),
  trail('picnic-rv','나눔 피크닉 순환길','R','V',[[-6,42],[-4,53],[9,56],[23,54]]),
  trail('picnic-vp','나눔 피크닉 순환길','V','P',[[18,40],[17,36]]),
  trail('north-pine','솔바람길','L','Pine',[[3,-46],[-3,-51],[-11,-52]]),
  trail('north-clover','토끼풀길','Pine','Clover',[[-14,-56],[-7,-58]]),
  trail('north-blossom','꽃그늘길','Clover','Blossom',[[9,-61],[16,-60]]),
  trail('north-return','북쪽 숲 연결길','Blossom','M',[[28,-54],[32,-48],[32,-43],[33,-35],[27,-31]])
];
export const waterAreas=[{id:'pond',x:-7,z:-3,rx:7.35,rz:5.55},{id:'lake',x:3,z:-30,rx:9.2,rz:7.1}];
export function inWater(x,z){return waterAreas.some(w=>((x-w.x)/w.rx)**2+((z-w.z)/w.rz)**2<1);}
export function terrainHeight(x,z){
  const r=Math.hypot(x-30,z-20)/6.8;
  const hill=playgroundHill,d=Math.hypot(x-hill.x,z-hill.z)/hill.r;
  return (r<1?2.1*(1-r*r)**2:0)+(d<1?hill.height*(1-d*d)**2:0);
}
// Place each bench around a view, then derive the seated facing direction.
export const benchViews=[
  {x:11,z:11,lookX:-7,lookZ:-3,name:'햇살 벤치',view:'연못과 공원 중심'},
  {x:-17,z:3,lookX:-7,lookZ:-3,name:'연못 벤치',view:'연꽃 연못'},
  {x:8,z:-12,lookX:10,lookZ:-3,name:'꽃향기 벤치',view:'바람 꽃밭'},
  {x:4.8,z:3.5,lookX:-7,lookZ:-3,name:'물결 벤치',view:'데크 너머 연꽃 연못'},
  {x:-24.8,z:-16.38,rotation:2.727,lookX:-20.77,lookZ:-25.53,name:'자작나무 벤치',view:'자작나무 숲길',reference:'021911',operation:'move',source:[-32,-17]},
  {x:33.62,z:-25.8,rotation:-.816,lookX:26.34,lookZ:-18.95,name:'피크닉 벤치',view:'길 건너 정원',reference:'020453',operation:'move',source:[17,-25]},
  {x:24,z:29,lookX:-35,lookZ:18,name:'노을 벤치',view:'서쪽 하늘과 공원'},
  {x:-28,z:19,lookX:-30,lookZ:20,name:'들꽃 벤치',view:'들꽃 오솔길'},
  {x:-13,z:-29,lookX:3,lookZ:-30,name:'호숫가 벤치',view:'호수 서쪽에서 물가'},
  {x:16,z:-31,lookX:3,lookZ:-30,name:'오리배 벤치',view:'호수 동쪽에서 오리배'},
  {x:10,z:-21,lookX:3,lookZ:-30,name:'호수 데크 벤치',view:'호수 남쪽에서 선착장'},
  {x:-1,z:-43,lookX:3,lookZ:-30,name:'북쪽 호수 벤치',view:'호수 북쪽에서 물가'},
  {x:27,z:17,lookX:29,lookZ:22,name:'조각상 벤치',view:'동행 조각상'},
  {x:37,z:23,lookX:29,lookZ:22,name:'언덕 전망 벤치',view:'동행 조각상과 언덕'},
  {x:36.39,z:.7,lookX:42,lookZ:3,name:'수국 벤치',view:'길 안쪽에서 물빛 분수',reference:'020655',operation:'move',source:[36,-5]},
  {x:-8,z:26,lookX:-7,lookZ:-3,name:'느티나무 벤치',view:'나무 그늘에서 공원 중심'},
  {x:-14.58,z:36.06,rotation:2.719,lookX:-10.48,lookZ:26.94,name:'꽃그늘 벤치',view:'숲정자 연결길',reference:'021521',operation:'move',source:[-23,33]},
  {x:-30,z:-34,lookX:3,lookZ:-30,name:'숲바람 벤치',view:'숲 가장자리에서 호수'},
  {x:5,z:33,lookX:10,lookZ:40,name:'잔디광장 벤치',view:'길을 향해 반대 방향으로 착석',reference:'021243',operation:'rotate',source:[5,33]},
  {x:6.48,z:-44.49,rotation:.155,lookX:8.02,lookZ:-34.61,name:'호수 북동쪽 벤치',view:'호수 북쪽 길가',reference:'020400',operation:'add'},
  {x:25.35,z:-7.39,rotation:-1.397,lookX:15.5,lookZ:-5.66,name:'정원길 벤치',view:'꽃밭 옆 길과 나란히',reference:'020655',operation:'add'}
];
export const benchConfigurations=benchViews.map(b=>[b.x,b.z,b.rotation??Math.atan2(b.lookX-b.x,b.lookZ-b.z),b.name]);
export const picnicZone={x:7,z:46,rx:13,rz:10};
export const picnicTables=[[2,41.5],[8,42],[14,42],[0,50],[6.5,47.5],[14,48]];
export function reservedForPicnic(x,z){return ((x-picnicZone.x)/picnicZone.rx)**2+((z-picnicZone.z)/picnicZone.rz)**2<1;}
export const landmarkColliders=[{x:29,z:22,r:1.1,name:'동행 조각상'},{x:42,z:3,r:1.8,name:'분수'},...picnicTables.map(([x,z])=>({x,z,r:1.7,name:'피크닉 테이블'}))];
// The twelve companions. Each has a rigged model in dist/models/<id>.glb (see rigged-pet.js);
// the colours draw the choice icon and the simple stand-in shown while a model loads.
export const petStyles={
  dog:[
    {id:'maltipoo',name:'말티푸',description:'은빛 곱슬 털의 애교쟁이',coat:'#cdc8c2',light:'#ebe7e1',dark:'#a8a29b',curly:true,size:.9},
    {id:'bichon',name:'비숑',description:'솜사탕처럼 동그란 하얀 친구',coat:'#f5f2ea',light:'#fffdf6',dark:'#ddd6c8',curly:true,size:.95},
    {id:'corgi',name:'웰시코기',description:'짧은 다리, 길쭉한 몸',coat:'#c99a64',light:'#fff4df',dark:'#a47a4b',pointy:true,short:true,size:1},
    {id:'jindo',name:'진돗개',description:'쫑긋한 귀와 말린 꼬리의 백구',coat:'#f1ebdc',light:'#fffaf0',dark:'#d9cfba',pointy:true,size:1.15},
    {id:'bordercollie',name:'보더콜리',description:'검정과 하양의 영리한 친구',coat:'#4a4b50',light:'#f4f0e8',dark:'#33343a',bib:true,longTail:true,size:1.15},
    {id:'retriever',name:'리트리버',description:'듬직한 크림빛 산책 친구',coat:'#e6d3a3',light:'#f5e9c8',dark:'#c9ac72',size:1.18,longTail:true}
  ],
  cat:[
    {id:'russianblue',name:'러시안블루',description:'푸른 회색 털과 초록 눈',coat:'#8f96a3',light:'#b9bfc9',dark:'#6f7682',eyes:'#5fa884'},
    {id:'cheese',name:'치즈',description:'따뜻한 주황 줄무늬',coat:'#d9ad72',light:'#f7e1bc',dark:'#af7d47',stripes:true},
    {id:'tuxedo',name:'턱시도',description:'까만 코트와 하얀 양말',coat:'#4b4d53',light:'#f4f0e8',dark:'#34363c',bib:true},
    {id:'koreanshorthair',name:'코리안숏헤어',description:'갈색 고등어 줄무늬',coat:'#9a7d5f',light:'#f4ede0',dark:'#4f4035',stripes:true,eyes:'#8a9a55'},
    {id:'angora',name:'터키쉬앙고라',description:'풍성한 꼬리의 하얀 장모',coat:'#f5f2ea',light:'#fffdf6',dark:'#e2dbcd',eyes:'#6fa6cf'},
    {id:'siamese',name:'샴',description:'짙은 얼굴과 푸른 눈',coat:'#ddceb4',light:'#eadfc9',dark:'#6d605b',mask:true,eyes:'#6e9eae'}
  ]
};
export function getPetStyle(species,id){return petStyles[species].find(p=>p.id===id)||petStyles[species][0];}
export function insidePark(x,z,outline=boundary){
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const a=outline[i],b=outline[j];
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
}
export function benchPoint(bench,x,z,y=0){
  return {x:bench.x+Math.cos(bench.rotation)*x+Math.sin(bench.rotation)*z,y:(bench.y||0)+y,z:bench.z-Math.sin(bench.rotation)*x+Math.cos(bench.rotation)*z};
}
export function portraitTreeVisible(position,bench){
  if(!bench)return true;
  const dx=position.x-bench.x,dz=position.z-bench.z;
  const inFront=dx*Math.sin(bench.rotation)+dz*Math.cos(bench.rotation)>-3;
  return !(inFront&&Math.hypot(dx,dz)<14);
}

// Physical deck footprints are shared by rendering and bench clearance checks.
export const woodenDecks=[{id:'pond-deck',x:-.25,z:2,hx:1.91,hz:1.6},{id:'lake-jetty',x:3,z:-23.54,hx:1.6,hz:1.8}];
export function benchAreaReserved(x,z,clearance=4){return benchConfigurations.some(b=>Math.hypot(x-b[0],z-b[1])<Math.max(4,clearance));}

// Landscape is pinned to the reference scene, never regenerated around moved benches.
export const landscapeBenchSites=[[11,11],[-17,3],[8,-12],[4.8,3.5],[-32,-17],[17,-25],[24,29],[-28,19],[-13,-29],[16,-31],[10,-21],[-1,-43],[27,17],[37,23],[36,-5],[-8,26],[-23,33],[-46,-12],[-30,-34],[5,33]];
export function landscapeAreaReserved(x,z,clearance=4){return landscapeBenchSites.some(([bx,bz])=>Math.hypot(x-bx,z-bz)<Math.max(4,clearance));}
export const picnicMats=[
  [25.5,-19.35,'#b7b9cf','수국 뜰'],[28.5,-15,'#d3b7a6','정원 잔디밭'],
  [-11.5,-61.2,'#a3b5a5','솔바람터'],[1,-63.3,'#d9bd79','토끼풀 마당'],[22.3,-62.3,'#d5aab1','꽃그늘터']
];

// The northwest woods around the playground: small groves and open gaps at uneven
// spacing and depth, like the rest of the park's edge. A fixed seed keeps every load
// identical. Trees keep clear of the field, its gate, hut, signs and approach, the
// northern trails and picnic mats, and of any spot in front of the fence from which
// they would hide the field from the default camera.
function polylineDistance(x,z,points){
  let nearest=Infinity;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],lx=bx-ax,lz=bz-az;
    const f=Math.max(0,Math.min(1,((x-ax)*lx+(z-az)*lz)/(lx*lx+lz*lz)));
    nearest=Math.min(nearest,Math.hypot(x-ax-lx*f,z-az-lz*f));
  }
  return nearest;
}
export function hidesPlayground(x,z){
  for(const depth of [.5,2,3.5,5,6.5])for(const side of [-1.6,0,1.6]){
    if(insidePlayground(x-viewX*depth+viewZ*side,z-viewZ*depth-viewX*side,-.3))return true;
  }
  return false;
}
// Trees and shrubs keep well back from the way in: 6.5 either side of the approach,
// 6 around the hut, 5 around each sign and 4 around the forecourt.
export const playgroundEntranceClearance={approach:6.5,booth:6,sign:5,plaza:4};
export function playgroundEntranceClear(x,z){
  const c=playgroundEntranceClearance,p=playgroundPlaza;
  return polylineDistance(x,z,playgroundApproach)>c.approach&&Math.hypot(x-playgroundBooth.x,z-playgroundBooth.z)>c.booth&&
    Object.values(playgroundSigns).every(s=>Math.hypot(x-s.x,z-s.z)>c.sign)&&
    !(Math.abs(x-p.x)<p.hx+c.plaza&&Math.abs(z-p.z)<p.hz+c.plaza);
}
const northTrails=trails.filter(t=>t.id.startsWith('north-')).map(t=>t.points);
function northwestPlantingClear(x,z){
  return insidePark(x,z)&&!insidePark(x,z,woodlandEdge)&&!insidePlayground(x,z,-2.6)&&!hidesPlayground(x,z)&&!playgroundViewCovered(x,z)&&
    playgroundEntranceClear(x,z)&&northTrails.every(points=>polylineDistance(x,z,points)>2.6)&&
    picnicMats.every(([mx,mz])=>Math.hypot(x-mx,z-mz)>4);
}
export const northwestPlantings=[];
{
  let seed=20261211;
  const random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  let travelled=0,nextStop=random()*3,groveLeft=0;
  for(const [i,edge] of boundary.entries()){
    const next=boundary[(i+1)%boundary.length],length=Math.hypot(next.x-edge.x,next.z-edge.z);
    while(nextStop<travelled+length){
      const f=(nextStop-travelled)/length,bx=edge.x+(next.x-edge.x)*f,bz=edge.z+(next.z-edge.z)*f;
      if(groveLeft<=0)groveLeft=2+Math.floor(random()*4);
      groveLeft--;
      nextStop+=groveLeft>0?1.2+random()*1.2:3+random()*4.4;
      const depth=.8+random()*.17,x=bx*depth+(random()-.5)*2.4,z=bz*depth+(random()-.5)*2.4;
      const size=.68+random()*.52,variant=random()<.45?1:0;
      if(x<-37&&z<-33&&northwestPlantingClear(x,z)&&northwestPlantings.every(([px,pz])=>Math.hypot(x-px,z-pz)>1.9))northwestPlantings.push([x,z,size,variant]);
    }
    travelled+=length;
  }
}
