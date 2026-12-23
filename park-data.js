import {CatmullRomCurve3,Vector3} from './vendor/three.module.min.js';
import {shore,island,bridgeCoords,bridgeDeck,bridgeHeight,moorings} from './lake.js';
export * from './lake.js';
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
  const bx=x-34*northwest,bz=z-25*north*north*(3-2*north)-20*northwest;
  // Extra forest margin behind Sunset Hill and the two southeast gardens.
  const lobe=(bearing,spread)=>Math.exp(-((Math.atan2(bx,bz)-bearing)**2)/spread);
  const scale=1+(12+27*lobe(.92,.32)+12*lobe(-2.4,.12))/Math.hypot(bx,bz);
  return {x:bx*scale,z:bz*scale};
});
// Local field coordinates retain the original fence and equipment layout.
const center={x:-47,z:-53},angle=11*Math.PI/180;
function turnField(x,z,a){
  const dx=x-center.x,dz=z-center.z,c=Math.cos(a),s=Math.sin(a);
  return {x:center.x+dx*c-dz*s,z:center.z+dx*s+dz*c};
}
export const fieldWorld=(x,z)=>turnField(x,z,angle);
export const fieldLocal=(x,z)=>turnField(x,z,-angle);
const fixture=o=>({...o,...fieldWorld(o.x,o.z),rotation:(o.rotation??0)-angle});
const entry=fieldWorld(-32,-48);
export const playgroundSite={...center,rx:17,rz:12,entryX:entry.x,entryZ:entry.z,localGateZ:-48,gateHalf:2.2,angle};
export function clampField(x,z,inset){
  const p=fieldLocal(x,z),s=playgroundSite;
  return fieldWorld(Math.max(s.x-s.rx+inset,Math.min(s.x+s.rx-inset,p.x)),Math.max(s.z-s.rz+inset,Math.min(s.z+s.rz-inset,p.z)));
}
export const playgroundApproach=[[-20,-35],[-21,-40],...[-23.4,-25.2,-26.6,-29,-32].map(x=>{
  const p=fieldWorld(x,-48);return [p.x,p.z];
})];
export const playgroundPlaza=fixture({x:-27.15,z:-50.2,hx:2.55,hz:6.2});
// The hut and the rent sign stand in one line outside the east fence, their backs to
// it and their fronts to the forecourt (rotation PI/2 faces +x): the hut on the south
// side of the gate and the sign right beside the hut, on its far side from the gate.
// Toys go back at the same sign, or by walking out of the gate.
const frontageX=-28.55;
export const playgroundSigns={
  rent:fixture({x:frontageX,z:-55.3,rotation:Math.PI/2,label:'장난감 대여'})
};
export const playgroundBooth=fixture({x:frontageX,z:-52.4,rotation:Math.PI/2,hx:1.65,hz:1.28,promptX:playgroundSigns.rent.x,promptZ:playgroundSigns.rent.z});
// The tap stands in the corner by the fence at x -64, z -41 and pours toward the field.
const {x:tapX,z:tapZ}=fieldWorld(-60,-44.2),tapRotation=Math.atan2(playgroundSite.x-tapX,playgroundSite.z-tapZ);
export const playgroundWater={x:tapX,z:tapZ,rotation:tapRotation,petX:tapX+Math.sin(tapRotation)*1.25,petZ:tapZ+Math.cos(tapRotation)*1.25};
export const playgroundHill={...fieldWorld(-55,-57.5),r:4.4,height:1.28};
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
].map(fixture);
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
export const playgroundBenches=spectatorSeats.map(([x,z,rotation],i)=>{
  const p=fieldWorld(x,z);
  return [p.x,p.z,rotation-angle,`운동장 관람 벤치 ${i+1}`,true];
});
export function insidePlayground(x,z,inset=0){
  ({x,z}=fieldLocal(x,z));
  return Math.abs(x-playgroundSite.x)<playgroundSite.rx-inset&&Math.abs(z-playgroundSite.z)<playgroundSite.rz-inset;
}
export function playgroundBlocked(x,z){
  const s=playgroundSite,p=fieldLocal(x,z),dx=Math.abs(p.x-s.x),dz=Math.abs(p.z-s.z),rail=.43;
  if(Math.abs(dz-s.rz)<rail&&dx<s.rx+rail)return true;
  if(Math.abs(dx-s.rx)<rail&&dz<s.rz+rail&&(p.x<s.x||Math.abs(p.z-s.localGateZ)>s.gateHalf-.35))return true;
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
export const sunsetHill={x:-71,z:-77,r:12,height:3.35,top:4.6};
export const companionHill={x:50,z:46,r:13,height:2.5,top:7.7};
// The park's plants were scattered around the hill's first site and the three trails that reached it.
// Scatter decisions keep reading these, so moving the hill does not reshuffle the rest of the park.
export const landscapeHill={x:44,z:36,r:13};
export const landscapeTrails={'hill-ho':[[23,-2],[29,7],[35,18],[39,31],[41,39],[47,42]],'hill-op':[[47,42],[39,48],[29,45],[23,37],[17,33]],'east-hill':[[61,13],[62,24],[57,34],[47,42]]};
export const sculptureBench={x:52.2,z:41.6,y:2.5,id:'sculpture-bench',rotation:0,name:'기념사진 벤치',sculpture:true};
export const sculptures=[
  {kind:'butterfly',breed:'cat:cheese',name:'나비를 톡',x:48.9,z:44.5,r:.82,yaw:.62,spot:[50.72,44.02]},
  {kind:'bow',breed:'dog:retriever',name:'놀자!',x:50.3,z:47.7,r:.93,yaw:.85,spot:[52.34,47.7]},
  {kind:'paw',breed:'dog:corgi',name:'앞발 인사',x:56,z:44.3,r:.85,yaw:-.53,spot:[54.17,44.17]},
  {kind:'nap',breed:'cat:russianblue',name:'꾸벅, 낮잠',x:54.3,z:47.5,r:.82,yaw:-.84,spot:[52.52,47.72]}
];
export const fountainSite={x:52,z:9,r:4.35};
export const birchGrove={x:-57,z:-21};
export const pergolaSite={x:sunsetHill.x,z:sunsetHill.z,rotation:.22};
export const gazeboSite={x:-32,z:-23,rotation:-.25};
export const trailCurve=points=>new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal');
export const junctions={A:[0,20],B:[-13,17],C:[-23,7],D:[-21,-5],E:[-12,-16],F:[1,-19],G:[14,-13],H:[23,-2],I:[20,11],J:[9,18],K:[-28,-28],L:[-15,-43],M:[39,-22],N:[33,-14],O:[53,52],P:[17,33],Q:[-27,25],R:[-3,34],W:[1,7],T:[-30,36],U:[43,10],V:[19,44],Pine:[-15,-61],Clover:[-4,-68],Blossom:[20,-74],BirchFork:[-39,-30],Grove:[-57,-21],Sunset:[-77,-73],East:[61,13],LakeSouth:[-7,-22]};
const trail=(id,name,from,to,middle=[])=>({id,name,from,to,points:[junctions[from],...middle,junctions[to]]});
// Every end joins another trail. Outer loops, inner shortcuts, and a lake circuit
// share exact junction coordinates rather than visually overlapping dead ends.
export const trails = [
  trail('main-ab','초록 산책길','A','B',[[-7,20]]),
  trail('main-bc','초록 산책길','B','C',[[-21,14]]),
  trail('main-cd','초록 산책길','C','D',[[-24,0]]),
  trail('main-de','초록 산책길','D','E',[[-18,-12]]),
  trail('main-ef','초록 산책길','E','F',[[-5,-17]]),
  trail('main-fg','초록 산책길','F','G',[[7,-17]]),
  trail('main-gh','초록 산책길','G','H',[[21,-9]]),
  trail('main-hi','초록 산책길','H','I',[[24,5]]),
  trail('main-ij','초록 산책길','I','J',[[17,17]]),
  trail('main-ja','초록 산책길','J','A',[[5,21]]),
  trail('birch-ek','숲정자 산책길','E','K',[[-20,-18],[-25,-22]]),
  trail('birch-fork','숲정자 산책길','K','BirchFork',[[-34,-30]]),
  trail('lake-kl','호수 서쪽 산책길','K','L',[[-20,-35]]),
  trail('lake-west','호수 서쪽 산책길','L','LakeSouth',[[-15,-35],[-12,-27]]),
  trail('lake-lm','호숫가 둘레길','F','M',[[9,-17.25],[19,-20.5],[30,-18]]),
  trail('lake-fl','선착장 가는 길','LakeSouth','F',[[-3,-20]]),
  trail('lake-ke','호숫가 연결길','K','LakeSouth',[[-20,-21],[-14,-21]]),
  trail('grove-gate','자작나무 숲길','BirchFork','Grove',[[-51,-28]]),
  trail('grove-cafe','자작나무 숲길','Grove','D',[[-51,-20],[-43,-20],[-35,-15],[-31,-8]]),
  trail('sunset-west','노을 숲길','Grove','Sunset',[[-67,-29],[-74,-43],[-79,-59]]),
  trail('sunset-ridge','노을 능선길','Sunset','Pine',[[-78,-81],[-71,-85],[-55,-81],[-35,-75],[-22,-66]]),
  trail('picnic-mg','광장길','N','G',[[28,-12],[21,-10]]),
  trail('picnic-mn','수국 정원길','M','N',[[41,-18]]),
  trail('picnic-nh','수국 정원길','N','H',[[33,-7],[29,-2]]),
  trail('hill-ho','조각상 언덕길','H','O',[[29,7],[35,18],[41,28],[45,41],[47,49]]),
  trail('hill-op','조각정원 산책길','O','P',[[46,56.5],[38,51],[29,45],[23,37]]),
  trail('hill-pj','남쪽 잔디길','P','J',[[12,29],[12,23]]),
  trail('meadow-cq','들꽃 오솔길','C','Q',[[-32,9],[-36,17],[-32,23]]),
  trail('meadow-qb','들꽃 오솔길','Q','B',[[-21,23]]),
  trail('grove-ar','느티나무 쉼길','A','R',[[0,27]]),
  trail('grove-rb','느티나무 쉼길','R','B',[[-11,30],[-16,24]]),
  trail('grove-qr','꽃그늘 연결길','Q','R',[[-20,31],[-11,34]]),
  trail('grove-rp','잔디광장길','R','P',[[5,38],[12,37]]),
  trail('plaza-aw','물결 광장길','A','W',[[2,14]]),
  trail('plaza-wg','꽃밭 연결길','W','G',[[8,8],[18,2],[19,-7]]),
  trail('plaza-bw','연못 남쪽길','B','W',[[-7,7]]),
  trail('gazebo-qt','남쪽 숲 순환길','Q','T',[[-35,29],[-35,34]]),
  trail('gazebo-tr','남쪽 숲 순환길','T','R',[[-20,40],[-10,39]]),
  trail('garden-nu','수국 순환길','N','U',[[42,-8],[45,0]]),
  trail('east-shore','분수 바깥길','M','East',[[44,-15],[54,-11],[60,-5],[63,5]]),
  trail('east-garden','물빛 분수길','East','U',[[56,18],[49,18],[45,15]]),
  trail('east-hill','동행 순환길','East','O',[[63,23],[68,34],[63,44]]),
  trail('garden-ui','분수 정원길','U','I',[[34,13],[27,12]]),
  trail('picnic-rv','나눔 피크닉 순환길','R','V',[[-6,42],[-4,53],[5,56.9],[12,56.8],[23,54]]),
  trail('picnic-vp','나눔 피크닉 순환길','V','P',[[18,40],[17,36]]),
  trail('north-pine','솔바람길','L','Pine',[[-15,-51]]),
  trail('north-clover','토끼풀길','Pine','Clover',[[-12,-64],[-9,-66]]),
  trail('north-blossom','꽃그늘길','Clover','Blossom',[[5,-71],[12,-74]]),
  trail('north-return','북쪽 숲 연결길','Blossom','M',[[29,-73],[38,-67],[45,-55],[48,-41],[46,-29]])
];
export const waterAreas=[{id:'pond',x:-7,z:-3,rx:7.35,rz:5.55},{id:'lake',shore,island}];
export function inLake(x,z){
  return x>-13&&x<44&&z< -22&&z> -71&&insidePark(x,z,shore)&&!insidePark(x,z,island);
}
export function inWater(x,z){
  if(((x+7)/7.35)**2+((z+3)/5.55)**2<1)return true;
  if(bridgeDeck(x,z,.57))return false;
  return bridgeDeck(x,z,-.3)||inLake(x,z);
}
export function terrainHeight(x,z){
  if(Math.abs(x-15)<3.2&&Math.abs(z-68)<1.425||Math.abs(x-32)<2.65&&Math.abs(z-60)<5.15)return .16;
  if(bridgeDeck(x,z))return bridgeHeight(bridgeCoords(x,z).t);
  for(const site of [sunsetHill,companionHill]){
    const distance=Math.hypot(x-site.x,z-site.z);
    if(distance>=site.r)continue;
    const t=Math.max(0,(distance-site.top)/(site.r-site.top));
    return site.height*(1-t*t*(3-2*t));
  }
  const hill=playgroundHill,d=Math.hypot(x-hill.x,z-hill.z)/hill.r;
  return d<1?hill.height*(1-d*d)**2:0;
}
// Place each bench around a view, then derive the seated facing direction.
export const benchViews=[
  {x:11,z:11,lookX:-7,lookZ:-3,name:'햇살 벤치',view:'연못과 공원 중심'},
  {x:-17,z:3,lookX:-7,lookZ:-3,name:'연못 벤치',view:'연꽃 연못'},
  {x:8,z:-12,lookX:10,lookZ:-3,name:'꽃향기 벤치',view:'바람 꽃밭'},
  {x:4.8,z:3.5,lookX:-7,lookZ:-3,name:'물결 벤치',view:'데크 너머 연꽃 연못'},
  {x:-24.8,z:-16.38,rotation:2.727,lookX:-20.77,lookZ:-25.53,name:'숲정자 벤치',view:'자작나무 숲길',reference:'021911',operation:'move',source:[-32,-17]},
  {x:44,z:-21,rotation:-.816,lookX:26.34,lookZ:-18.95,name:'피크닉 벤치',view:'길 건너 정원',reference:'020453',operation:'move',source:[17,-25]},
  {...pergolaSite,rotation:undefined,lookX:-86,lookZ:-73.5,name:'노을 벤치',view:'서쪽 하늘과 공원'},
  {x:-28,z:19,lookX:-30,lookZ:20,name:'들꽃 벤치',view:'들꽃 오솔길'},
  {x:-20,z:-26,lookX:3,lookZ:-30,name:'호숫가 벤치',view:'호수 서쪽에서 물가'},
  {x:52,z:-47,lookX:17,lookZ:-45,name:'오리배 벤치',view:'호수 동쪽에서 오리배'},
  {x:10,z:-21,lookX:3,lookZ:-30,name:'호수 데크 벤치',view:'호수 남쪽에서 선착장'},
  {x:7,z:-77,lookX:16,lookZ:-48,name:'북쪽 호수 벤치',view:'호수 북쪽에서 물가'},
  {x:43.15,z:46,lookX:50,lookZ:46,name:'조각정원 벤치',view:'길 건너 조각정원'},
  {x:46.27,z:51.74,lookX:50,lookZ:46,name:'언덕 전망 벤치',view:'길 건너 조각정원'},
  {x:51,z:2,lookX:52,lookZ:9,name:'수국 벤치',view:'길 안쪽에서 물빛 분수',reference:'020655',operation:'move',source:[36,-5]},
  {x:-8,z:26,lookX:-7,lookZ:-3,name:'느티나무 벤치',view:'나무 그늘에서 공원 중심'},
  {x:-14.58,z:36.06,rotation:2.719,lookX:-10.48,lookZ:26.94,name:'꽃그늘 벤치',view:'남쪽 숲 연결길',reference:'021521',operation:'move',source:[-23,33]},
  {x:-30,z:-34,lookX:3,lookZ:-30,name:'숲바람 벤치',view:'숲 가장자리에서 호수'},
  {x:5,z:33,lookX:10,lookZ:40,name:'잔디광장 벤치',view:'길을 향해 반대 방향으로 착석',reference:'021243',operation:'rotate',source:[5,33]},
  {x:42,z:-67,lookX:18,lookZ:-48,name:'호수 북동쪽 벤치',view:'호수 북쪽 길가',reference:'020400',operation:'add'},
  {x:26,z:-6,rotation:-1.397,lookX:15.5,lookZ:-5.66,name:'정원길 벤치',view:'꽃밭 옆 길과 나란히',reference:'020655',operation:'add'}
];
export const benchConfigurations=benchViews.map(b=>[b.x,b.z,b.rotation??Math.atan2(b.lookX-b.x,b.lookZ-b.z),b.name]);
export const picnicZone={x:7,z:46,rx:13,rz:10};
export const picnicTables=[[32,57.42],[32,62.58]];
export const southPath=[[-2,54.5],[2,59],[10,63],[16,65],[24,65],[28,61],[27,56],[23.2,52.4]];
export const stumps=[[2.8,46.8,.55],[3.48,43.44,.58],[5.3,40.7,.51],[13.2,46.65,.53],[12,43.6,.56],[10.55,40.54,.52]].map(([x,z,r],i)=>({
  id:'stump-'+i,x,z,r,y:0,rotation:Math.atan2(8-x,52.45-z),name:'그루터기 '+(i+1)+'번',stump:true,backless:true,side:x<8?1:-1
}));
export const gardenSeats=picnicTables.map(([x,z],i)=>({id:'garden-'+i,x,z:z-1.05,y:0,rotation:0,name:'피크닉 정원',garden:true}));
export function plazaSeat(b){
  if(b.stump)return {person:benchPoint(b,0,.27),pet:benchPoint(b,b.side*1.32,.18),personYaw:b.rotation,petYaw:b.rotation-b.side*.11};
  if(b.garden)return {person:benchPoint(b,-.54,.04),pet:benchPoint(b,.78,0,.80),personYaw:0,petYaw:-.25};
}

export function reservedForPicnic(x,z){return (Math.abs(x-32)<5&&Math.abs(z-60)<7)||((x-picnicZone.x)/picnicZone.rx)**2+((z-picnicZone.z)/picnicZone.rz)**2<1;}
export const landmarkColliders=[...sculptures,{...fountainSite,name:'분수'},...picnicTables.map(([x,z])=>({x,z,r:1.7,name:'피크닉 테이블'}))];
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
// Benches on the statue hill are covered by the hill's own reservation.
const landscapeBenches=benchConfigurations.filter(b=>Math.hypot(b[0]-companionHill.x,b[1]-companionHill.z)>companionHill.r);
export function landscapeAreaReserved(x,z,clearance=4){return landscapeBenches.some(b=>Math.hypot(x-b[0],z-b[1])<Math.max(4,clearance))||landscapeBenchSites.some(([bx,bz])=>Math.hypot(x-bx,z-bz)<Math.max(4,clearance));}
export const picnicMats=[
  [13,-47,'#e5b392','숲섬 쉼터'],
  [18,-16.15,'#b7b9cf','수국 뜰'],[37.5,-6,'#d3b7a6','정원 잔디밭'],
  [-10.7,-57.4,'#a3b5a5','솔바람터'],[-4,-72.4,'#d9bd79','토끼풀 마당'],[20,-78.4,'#d5aab1','꽃그늘터']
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
    !playgroundObstacleHit(p,x,z,c.plaza);
}
// Fixed seed keeps irregular spacing stable across walks, maps and saved photos.
export const borderTrees=[];
{
  let seed=20261215;
  const random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  let travelled=0,nextStop=random()*3,groveLeft=0;
  for(const [i,edge] of boundary.entries()){
    const next=boundary[(i+1)%boundary.length],length=Math.hypot(next.x-edge.x,next.z-edge.z);
    while(nextStop<travelled+length){
      const f=(nextStop-travelled)/length,bx=edge.x+(next.x-edge.x)*f,bz=edge.z+(next.z-edge.z)*f;
      if(groveLeft<=0)groveLeft=2+Math.floor(random()*4);
      groveLeft--;
      nextStop+=groveLeft>0?1.2+random()*1.2:3+random()*4.4;
      const depth=2.8+random()*5.8,factor=1-depth/Math.hypot(bx,bz);
      const x=bx*factor,z=bz*factor,size=.68+random()*.52,variant=random()<.38?1:0;
      if(!insidePark(x,z)||!playgroundEntranceClear(x,z)||insidePlayground(x,z,-4)||hidesPlayground(x,z)||playgroundViewCovered(x,z))continue;
      if(trails.some(t=>polylineDistance(x,z,t.points)<4.7)||picnicMats.some(([a,b])=>Math.hypot(x-a,z-b)<5.5))continue;
      if([sunsetHill,companionHill].some(h=>Math.hypot(x-h.x,z-h.z)<h.r+2))continue;
      if((x<-36&&x>-60&&z>-10&&z<14)||benchAreaReserved(x,z,5)||reservedForPicnic(x,z)||shore.some(p=>Math.hypot(x-p.x,z-p.z)<6))continue;
      if(borderTrees.every(([a,b])=>Math.hypot(x-a,z-b)>2.35))borderTrees.push([x,z,size,variant]);
    }
    travelled+=length;
  }
}
export const northwestPlantings=borderTrees.filter(([x,z])=>x<-37&&z<-33);

// The pedal boat's hull for hand steering: a 2.05 circle plus the duck bow, on water,
// clear of the jetty and moored boats, and only under the bridge where the deck is high.
// Arch top 3.27 + peak waterline .135 + girder .42 + clearance.
export const boatClearance=3.92;
export function boatFits(x,z,yaw){
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,px=x+2.05*Math.sin(a),pz=z+2.05*Math.cos(a);
    if(!inLake(px,pz)||bridgeDeck(px,pz,-.3)&&bridgeHeight(bridgeCoords(px,pz).t)<boatClearance)return false;
  }
  if(!inLake(x+2.35*Math.sin(yaw),z+2.35*Math.cos(yaw)))return false;
  if(moorings.some(([mx,mz])=>Math.hypot(x-mx,z-mz)<4.4))return false;
  const j=woodenDecks[1];
  return !(Math.abs(x-j.x)<j.hx+1.6&&Math.abs(z-j.z)<j.hz+1.6);
}
