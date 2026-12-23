import {ground as groundMaterial,wood,finish} from './surface-detail.js';
import {setupBoatRide} from './boat-ride.js?v=20261217-unify1';
import {lanternSpots} from './lake.js';
import {createParkLife,lakeReflections} from './park-life.js';
import {createDuckFamily} from './duck-family.js?v=20261216-life';
import {createNatureSound} from './nature-sound.js?v=20261203-calm2';
import * as THREE from './vendor/three.module.min.js';
import {buildSculptureGarden} from './sculpture-garden.js?v=20261223-garden';
import {riggedPets,riggedPetReady,loadRiggedPet,createRiggedPet} from './rigged-pet.js?v=sculpture1';
import {buildLake} from './lake-scene.js?v=20261215-moon';
import {buildPlaza,createShow} from './south-plaza.js?v=20261217-plaza2';
import {createSunsetHill,watchingSunset} from './sunset-hill.js?v=20261218-2';
import {southPath,stumps,gardenSeats,plazaSeat,boatFits,duckLoop,sunsetHill,companionHill,landscapeHill,landscapeTrails,sculptures,sculptureBench,playgroundHill,gazeboSite,fountainSite,birchGrove,trailCurve,shore,island,bridge,lakeCourse,bridgeCoords,bridgePoint,bridgeDeck,bridgeApproach,inLake,fieldWorld,borderTrees,boundary,woodlandEdge,trails,junctions,inWater,terrainHeight,benchConfigurations,landscapeAreaReserved,woodenDecks,picnicMats,picnicTables,picnicZone,playgroundSite,playgroundApproach,playgroundPlaza,playgroundEntranceClear,playgroundEntranceClearance,hidesPlayground,playgroundBooth,playgroundSigns,playgroundViewCovered,playgroundWater,playgroundBenches,insidePlayground,playgroundBlocked,reservedForPicnic,petStyles,getPetStyle,insidePark,benchPoint,portraitTreeVisible} from './park-data.js?v=20261223-garden';
import {findParkPath as findPath,findPicnicRoute,nearestReachableBench,trailGraph,nextTrail,clearLine,nearestValid,slideStep} from './navigation.js?v=20261223-garden';
import {solveArm,legSwing,armSwing} from './arm-pose.js?v=20261216-gait1';
import {loadWalker,dressWalker} from './rigged-walker.js?v=20261216-hair1';
import {createDuskLighting} from './dusk-lighting.js?v=20261217-plaza1';
import {createTreeFade} from './tree-fade.js?v=20261212-signs4';
import {cafeGoal,cafeKey,readCafeProgress,cafeUnlocked,cafeBuilding,cafePoint,cafeLocal,cafeTables,cafeTreeSites,menuBoard,cafeMenuAt,snackBasket,snackSpot,inCafeBuilding,cafeFurnitureBlocked,reservedForCafe,petDrinkBlend} from './cafe-progress.js?v=20261218-open1';
import {createForestCafe} from './forest-cafe.js?v=20261218-open1';
import {setupPicnic} from './picnic.js?v=20261217-unify1';
import {setupWalkPhotos} from './walk-photos.js?v=20261223-garden';
import {createPlayground,visitorBallSpot,visitorWandSpot,visitorRules} from './playground.js?v=20261223-garden';
import {buildPlaygroundGrounds} from './playground-grounds.js?v=20261223-garden';
import {createEventScene,discoverySceneId} from './event-scene.js?v=20261218-stage';

const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;

const togetherName=()=>{const c=state.name.charCodeAt(state.name.length-1);return state.name+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28?'과':'와');};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { started: false, pet: 'dog', style:'maltipoo', selectionStep:1, name: '설기', auto: false, rest: false, restPhase:'idle', bench:null, evening: false, sound: false, steps: 0, elapsed: 0, discovered: new Set(), target: null, petting: 0 };
let cafeSaved=readCafeProgress(null);try{cafeSaved=readCafeProgress(localStorage.getItem(cafeKey));}catch{}
// Discoveries intentionally start empty on every page load.
let cafeSnacks=cafeSaved.snacks,cafeTrip=false,cafeDrinking=false,sipTime=0,snackTrip=false,snackFeeding=false,snackTime=0;
let parkWaterElapsed=null,parkWaterFill=0,parkDrinkAt=null,playgroundTreatTime=0;
const parkWaterRoute=[];
let bagWater=null,bagBowl=null;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  $('loading').hidden = true;
  $('error').hidden = false;
  throw err;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight, false); // CSS sizes the canvas; a fixed inline width would keep a phone zoomed out after it turns upright.
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
$('world').appendChild(renderer.domElement);
renderer.domElement.setAttribute('aria-label', '3D 공원. 방향키 또는 WASD로 이동하고, 땅을 클릭해 걸어갈 수 있어요.');
renderer.domElement.tabIndex = 0;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e8eede');
scene.fog = new THREE.Fog('#e8eede', 68, 130);
const camera = new THREE.OrthographicCamera(-40, 40, 25, -25, .1, 230);
const minWalkZoom=.75,maxWalkZoom=1.8;
let cameraYaw = .55, cameraPitch = .76, zoom = 1;
let restBlend=0,seatProgress=0,bridgeView=0;
// On a playground spectator bench the view starts behind the bench and can then be
// turned by dragging; these offsets are added to that starting view.
let stumpTime=0,stumpRest=0;
let spectateYaw=0,spectatePitch=0;
let savedView=null;
const cameraFocus = new THREE.Vector3(-3, 0, 0);
const hemi = new THREE.HemisphereLight('#fffae9', '#a0ae81', 2.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1d1', 3.3);
sun.position.set(-25, 43, 18);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 150 });
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = .045;
sun.shadow.bias = -.00015;
sun.shadow.radius = 4;
scene.add(sun);
const duskLighting=createDuskLighting(scene,terrainHeight,{reducedMotion});
const fadeTrees=[];

const mats = new Map();
function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .87, ...extra }));
  return mats.get(key);
}
const sphereGeo = new THREE.SphereGeometry(1, 12, 9);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const roundGeo = new THREE.CylinderGeometry(1,1,1,24);
const cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
function mesh(geo, material, pos, scale, parent = scene, shadow = true) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function ball(color, pos, scale, parent, shadow = true) { return mesh(sphereGeo, mat(color), pos, scale, parent, shadow); }
function box(color, pos, scale, parent, shadow = true) { const board=wood(color,scale);
  return mesh(board?.[0]??boxGeo,board?.[1]??mat(color),pos,scale,parent,shadow); }
function cylinder(color, pos, scale, parent, shadow = true) { return mesh(scale[0]>=.6?roundGeo:cylinderGeo, mat(color), pos, scale, parent, shadow); }
function disk(color, x, z, rx, rz, y = .055, opacity = 1, parent = scene) {
  const m = mesh(new THREE.CircleGeometry(1, 40), mat(color, { transparent: opacity < 1, opacity, depthWrite: opacity === 1 }), [x, y, z], [rx, rz, 1], parent, false);
  m.rotation.x = -Math.PI / 2;
  return m;
}
let seed = 1029;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function rand(a,b) { return a + (b-a)*random(); }

// An irregular forest edge and branching paths, shared with the minimap.
const landShape=new THREE.Shape();
boundary.forEach((p,i)=>i?landShape.lineTo(p.x,-p.z):landShape.moveTo(p.x,-p.z));landShape.closePath();
const land=mesh(new THREE.ExtrudeGeometry(landShape,{depth:1.1,bevelEnabled:false,steps:1}),mat('#bacb9d'),[0,-1.12,0],null,scene,false);land.rotation.x=-Math.PI/2;
const lawn=new THREE.ShapeGeometry(landShape);
const surface=mesh(lawn,groundMaterial(lawn,'#c5d2ad','grass','y'),[0,0,0],null,scene,false);surface.rotation.x=-Math.PI/2;
for(const site of [sunsetHill,companionHill]){
  const geo=new THREE.PlaneGeometry(site.r*2,site.r*2,72,72);
  geo.rotateX(-Math.PI/2);geo.translate(site.x,0,site.z);
  const v=geo.attributes.position;
  for(let i=0;i<v.count;i++)v.setY(i,terrainHeight(v.getX(i),v.getZ(i))-.005);
  geo.computeVertexNormals();mesh(geo,groundMaterial(geo,site===sunsetHill?'#c2ca83':'#b5c895','grass','z',.009),null,null,scene,false);
}
const meadow=disk('#c7d3ae', 2, 0, 30, 27, .005);
const meadowUV=meadow.geometry.attributes.uv;
for(let i=0;i<meadowUV.count;i++)meadowUV.setXY(i,meadowUV.getX(i)*15,meadowUV.getY(i)*13.5);
meadow.material=finish(meadow.material.clone(),'earth',.63);
const trailCurves=trails.map(t=>trailCurve(t.points));
const playgroundPath=trailCurve(playgroundApproach);
const playgroundPathSamples=playgroundPath.getPoints(70);
// Every trail piece shares one colour, one height and one material, and each
// junction is closed with a round cap of the road's own width, so the network
// reads as a single surface with no joints between segments.
const trailColor='#ede3cc',trailLift=.045;
const trailWidth=t=>t.id.startsWith('main')?3.4:2.85;
// Lamps, signposts and trees that would stand on a road are set on its edge instead:
// the nearest point where the road gives way to grass, and a little past it.
// Use the same sampled bands for the map and scenery clearance, including spur paths.
function onRoad(x,z,margin=0){
  return roadBands.some(({points,r,minX,maxX,minZ,maxZ})=>{
    const d=r+margin+.025;
    return x>=minX-d&&x<=maxX+d&&z>=minZ-d&&z<=maxZ+d&&points.some(p=>(x-p.x)**2+(z-p.z)**2<d*d);
  });
}
function besideRoad(x,z,margin=.55){
  if(!onRoad(x,z,margin))return [x,z];
  for(let r=.1;r<6;r+=.1)for(let i=0;i<32;i++){
    const angle=i*Math.PI/16,px=x+Math.cos(angle)*r,pz=z+Math.sin(angle)*r;
    if(!onRoad(px,pz,margin))return [px,pz];
  }
  return [x,z];
}
function trailMesh(vertices,indices){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return mesh(geo,groundMaterial(geo,trailColor,'path'),null,null,scene,false);
}
function ribbon(curve,width){
  // Several strips across the width keep the road on top of the curved hill.
  const points=curve.getPoints(180);
  const hilly=points.some(p=>bridgeDeck(p.x,p.z,-width/2)||[sunsetHill,companionHill,playgroundHill].some(h=>Math.hypot(p.x-h.x,p.z-h.z)<h.r+width/2));
  const across=hilly?6:1,vertices=[],indices=[];
  points.forEach((p,i)=>{
    const tangent=curve.getTangent(i/(points.length-1)),nx=-tangent.z,nz=tangent.x;
    for(let j=0;j<=across;j++){const offset=(j/across-.5)*width,x=p.x+nx*offset,z=p.z+nz*offset;vertices.push(x,trailLift+terrainHeight(x,z),z);}
    if(i<points.length-1)for(let j=0;j<across;j++){const n=i*(across+1)+j,m=n+across+1;indices.push(n,n+1,m,n+1,m+1,m);}
  });
  return trailMesh(vertices,indices);
}
function trailCap(x,z,radius){
  const rings=[sunsetHill,companionHill,playgroundHill].some(h=>Math.hypot(x-h.x,z-h.z)<h.r+radius)||bridgeDeck(x,z,-radius)?4:1,segments=40,vertices=[x,trailLift+terrainHeight(x,z),z],indices=[];
  for(let r=1;r<=rings;r++)for(let s=0;s<segments;s++){const a=s/segments*Math.PI*2,px=x+Math.sin(a)*radius*r/rings,pz=z+Math.cos(a)*radius*r/rings;vertices.push(px,trailLift+terrainHeight(px,pz),pz);}
  for(let s=0;s<segments;s++){
    const n=(s+1)%segments;indices.push(0,1+s,1+n);
    for(let r=1;r<rings;r++){const a=1+(r-1)*segments+s,b=1+(r-1)*segments+n,c=a+segments,d=b+segments;indices.push(a,c,b,b,c,d);}
  }
  return trailMesh(vertices,indices);
}
trailCurves.forEach((curve,i)=>ribbon(curve,trailWidth(trails[i])));
const trailSamples=trailCurves.map(c=>c.getPoints(Math.max(24,Math.ceil(c.getLength()*4))).map(p=>p.setY(terrainHeight(p.x,p.z))));
Object.entries(junctions).forEach(([id,[x,z]])=>{const widths=trails.filter(t=>t.from===id||t.to===id).map(trailWidth);if(widths.length)trailCap(x,z,Math.max(...widths)/2);});
const cafeDoor=cafePoint(0,4.2);
const pathsToPlaces=[bridgeApproach,[[22,-40],[20,-43],[18,-44.5]],
  [[-32,9],[-34,8],[cafeDoor.x,cafeDoor.z]],southPath];
const extraPaths=pathsToPlaces.map(trailCurve);
const extraWidths=[2.85,2.85,2.5,2.27];
extraPaths.forEach((c,i)=>{
  ribbon(c,extraWidths[i]);
  for(const p of [c.getPoint(0),c.getPoint(1)])trailCap(p.x,p.z,extraWidths[i]/2);
});
const roadBands=[...trailCurves,...extraPaths,playgroundPath].map((c,i)=>{
  const points=c.getSpacedPoints(Math.ceil(c.getLength()*5)),xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  const width=trails[i]?trailWidth(trails[i]):extraWidths[i-trails.length]??1.65;
  return {points,r:width/2,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
});
// Plants keep their places from before the statue hill moved: they are scattered around its first site and trails,
// and anything that would now stand on the hill or its new trails is left out without changing a random draw.
const landscapeTrailSamples=roadBands.map((b,i)=>{
  const first=landscapeTrails[trails[i]?.id];
  if(!first)return b.points;
  const c=trailCurve(first);return c.getSpacedPoints(Math.ceil(c.getLength()*5));
});
const movedTrailBands=roadBands.filter((b,i)=>landscapeTrails[trails[i]?.id]);
function hillMoved(x,z,clearance=2.5){
  return Math.hypot(x-companionHill.x,z-companionHill.z)<companionHill.r+1.5||movedTrailBands.some(b=>b.points.some(p=>Math.hypot(x-p.x,z-p.z)<clearance));
}
function nearTrail(x,z,clearance=2.4){return landscapeTrailSamples.some(points=>points.some(p=>Math.hypot(x-p.x,z-p.z)<clearance));}
function reservedForExistingLandscape(x,z,clearance=4){
  return [sunsetHill,landscapeHill,fountainSite].some(h=>Math.hypot(x-h.x,z-h.z)<h.r+1.5)||reservedForCafe(x,z)||reservedForPicnic(x,z)||(x>-58&&x<-31&&z>-10&&z<14)||landscapeAreaReserved(x,z,clearance)||
    inLake(x,z)||bridgeDeck(x,z,-2)||Math.hypot(x+32,z+23)<5.4||
    shore.some(p=>Math.hypot(x-p.x,z-p.z)<2.75)||picnicMats.some(([a,b])=>Math.hypot(a-x,b-z)<4.3);
}
const obstacles = [];
const stoneCandidates=[],stones=[],plantFootprints=[];
function addStone(color,[x,y,z],scale){stoneCandidates.push({color,x,y,z,scale,r:Math.max(scale[0],scale[2])});}
const benches=[];
const portraitOccluders=[];
function protectPlaygroundPlanting(x,z){
  return insidePlayground(x,z,-1.5)||!playgroundEntranceClear(x,z)||playgroundViewCovered(x,z)||hidesPlayground(x,z)||
    playgroundPathSamples.some(point=>Math.hypot(point.x-x,point.z-z)<playgroundEntranceClearance.approach);
}
const northTrailSamples=trailSamples.filter((_,i)=>trails[i].id.startsWith('north-'));
// A plant in the way of the playground entrance moves well clear of it; if no free
// spot is found it is left out rather than kept in the sightline.
function movePlaygroundPlant(x,z){
  if(!protectPlaygroundPlanting(x,z))return [x,z];
  for(const distance of [7,10,14,20,26,32])for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,px=x+Math.cos(angle)*distance,pz=z+Math.sin(angle)*distance;
    if(insidePark(px,pz)&&!protectPlaygroundPlanting(px,pz)&&!nearTrail(px,pz,3.15)&&!inWater(px,pz)&&
      !reservedForExistingLandscape(px,pz)&&!obstacles.some(o=>Math.hypot(o.x-px,o.z-pz)<2.3)&&
      !northTrailSamples.some(points=>points.some(p=>Math.hypot(p.x-px,p.z-pz)<2.6))&&picnicMats.every(([mx,mz])=>Math.hypot(mx-px,mz-pz)>4))return [px,pz];
  }
  return null;
}
// The pink blossom grove that stood east of the gate is gone, so the field can be
// seen from the approach. It is matched by its planned spot; its random draws are
// still taken so the rest of the park keeps its layout.
const gateBlossomGrove=(x,z)=>x>-30&&x<-8&&z>-56&&z<-36;
function tree(x, z, size = 1, variant = 0, explicitPlanting=false) {
  const spot=variant===2&&gateBlossomGrove(x,z)?null:movePlaygroundPlant(x,z);
  if(!spot){random();random();return;}
  [x,z]=besideRoad(...spot,.35*size);
  if(!explicitPlanting&&(reservedForExistingLandscape(x,z)||nearTrail(x,z,2.5)||hillMoved(x,z)||
    obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<2.6))){random();random();return;}
  const g = new THREE.Group(); g.position.set(x, terrainHeight(x,z), z); g.rotation.y = random()*6.28; g.scale.setScalar(size); scene.add(g);
  portraitOccluders.push(g);
  duskLighting.registerTree(g);fadeTrees.push(g);
  const trunk =cylinder('#a79371', [0, 2, 0], [.28, 4, .28], g); trunk.rotation.z = rand(-.07,.07);
  if (variant === 1) {
    for (let i=0;i<3;i++) mesh(new THREE.ConeGeometry(2.05-i*.35, 3, 8), mat(['#6c8c61','#7f9b69','#91a975'][i]), [0, 3.1+i*1.35, 0], [1,1,1], g);
  } else {
    const colors = variant === 2 ? ['#dcc3ba','#e8d3c6','#e4c7bc'] : ['#8ea571','#a0b47e','#b0bf8a'];
    ball(colors[0], [0, 4.4, 0], [2.05,2.5,1.95],g);
    ball(colors[1], [-.95, 4.3, .55], [1.55,1.9,1.6],g);
    ball(colors[2], [.8, 5.2, .3], [1.5,1.7,1.55],g);
  }
  disk('#91a67d',0,0,1.4,1.25,.025,.22,g);
  obstacles.push({x,z,r:.6*size});
  return g;
}
// Clustered groves follow the uneven boundary, with clear openings for paths.
for(let i=0;i<82;i++) {
  const p=woodlandEdge[Math.floor(i/82*woodlandEdge.length)],factor=rand(.86,.98),x=p.x*factor,z=p.z*factor;
  if(nearTrail(x,z,3.5)||reservedForExistingLandscape(x,z)||inWater(x,z))continue;
  tree(x,z,rand(.7,1.2),i%9===0?2:i%4===0?1:0);
}
[[14,-8,.75],[-16,4,.8],[13,6,.7],[-2,-10,.9],[-12,-13,.8],[18,2,.7],[-18,-9,.7]].forEach((p,i)=>{if(!nearTrail(p[0],p[1],2.1)&&!reservedForExistingLandscape(p[0],p[1]))tree(...p,i===4?2:0);});

function bush(x,z,s=1,color='#9aad7a') {
  const spot=movePlaygroundPlant(x,z);
  if(!spot)return new THREE.Group();
  [x,z]=spot;
  if(onRoad(x,z,1.5*s)||reservedForCafe(x,z)||hillMoved(x,z,2))return new THREE.Group();
  plantFootprints.push({x,z,r:1.5*s});
  const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);scene.add(g);portraitOccluders.push(g);
  ball(color,[0,.55*s,0],[1.05*s,.75*s,.85*s],g);
  ball(color,[.65*s,.4*s,.2*s],[.7*s,.55*s,.6*s],g);
  return g;
}
for(let i=0;i<52;i++) {
  const p=woodlandEdge[Math.floor(random()*woodlandEdge.length)],f=rand(.74,.94),x=p.x*f,z=p.z*f;
  if(!nearTrail(x,z,2.5)&&!reservedForExistingLandscape(x,z)&&!inWater(x,z))bush(x,z,rand(.55,1.25),i%3?'#a2b381':'#a9bb8b');
}

// Pond, river stones, lilies, water rings and reeds.
const pondCenter = new THREE.Vector2(-7,-3);
disk('#a1b58d', -7,-3,7.7,5.8,.04);
disk('#e6dfc7', -7,-3,7.25,5.4,.06);
const water = mesh(new THREE.CircleGeometry(1,64), mat('#97c9c3',{roughness:.3,metalness:.08}),[-7,.085,-3],[6.8,4.95,1],scene,false);water.rotation.x=-Math.PI/2;
disk('#afd8cc',-8,-4,4.3,3.2,.09,.25);
const ripples=[];
for(let i=0;i<5;i++) {
  const m=mesh(new THREE.RingGeometry(.95,1,52),mat('#d4ebe0',{transparent:true,opacity:.45,depthWrite:false}),[-7+rand(-4,4),.11,-3+rand(-2.5,2.5)],[1,1,1],scene,false);m.rotation.x=-Math.PI/2;ripples.push(m);
}
for(let i=0;i<25;i++) {
  const a=i/25*Math.PI*2;if(reservedForExistingLandscape(-7+Math.sin(a)*7.1,-3+Math.cos(a)*5.25))continue;
  addStone(i%2?'#c9c6b3':'#b8bba7',[-7+Math.sin(a)*7.1,.21,-3+Math.cos(a)*5.25],[rand(.3,.7),rand(.2,.45),rand(.3,.6)]);
}
for(let i=0;i<13;i++) {
  const x=-7+rand(-4.8,4.8),z=-3+rand(-3.1,3.1);
  plantFootprints.push({x,z,r:.45});
  disk('#89ae7e',x,z,.44,.35,.13);
  if(i%3===0){ball('#edd4d0',[x,.22,z],[.18,.15,.18]);ball('#f4e6bc',[x,.31,z],[.07,.07,.07]);}
}
for(let i=0;i<35;i++) {
  const a=rand(0,Math.PI*2),x=-7+Math.sin(a)*7.2,z=-3+Math.cos(a)*5.5;
  if(reservedForExistingLandscape(x,z))continue;
  plantFootprints.push({x,z,r:.55});
  for(let j=0;j<3;j++){const reed=cylinder('#81976b',[x+j*.12,.45+rand(0,.2),z],[.025,rand(.7,1.1),.025]);reed.rotation.z=rand(-.25,.25);}
}

const {surface:lakeSurface,rideBoat,duckBoats,boards,arch,bridgeLamps}=buildLake({addStone,scene,mesh,mat,box,ball,cylinder});
const islandTrees=[[8,-46,.8,0],[13,-52,.9,1],[19,-53,.84,2],[25,-47,.75,0],[12,-40,.68,1]];
const islandCrowns=islandTrees.map(args=>tree(...args,true)).filter(Boolean);
for(let i=0;i<27;i++){
  const p=shore[i*5],x=p.x*.88+2,z=p.z*.88-5;
  if(!inLake(x,z))continue;
  const ring=mesh(new THREE.RingGeometry(.96,1,48),new THREE.MeshBasicMaterial({color:'#d7ece0',transparent:true,opacity:.25,depthWrite:false}),[x,.12,z],null,scene,false);
  ring.rotation.x=-Math.PI/2;ripples.push(ring);
}
// Jetty and mooring posts on the south shore; the water remains non-walkable.
const lakeJetty=woodenDecks[1];
for(let i=0;i<15;i++)box(i%2?'#c2ad8a':'#cdbb9a',[lakeJetty.x,.18,lakeJetty.z+1.54-i*.22],[2.9,.18,.19]);
for(const x of [lakeJetty.x-lakeJetty.hx,lakeJetty.x+lakeJetty.hx])for(const z of [lakeJetty.z+1.54,lakeJetty.z-1.46])cylinder('#ad9675',[x,.42,z],[.08,.85,.08]);

function bench(x,z,rotation=0,name='작은 벤치',backless=false) {
  const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);g.rotation.y=rotation;scene.add(g);
  for(let i=0;i<5;i++)box('#b59976',[0,.85,-.5+i*.25],[4.5,.13,.21],g);
  const lowBack=x===sunsetHill.x&&z===sunsetHill.z;
  if(lowBack)box('#bb8650',[0,1.15,-.6],[4.5,.32,.14],g);
  else if(!backless)for(let i=0;i<3;i++)box('#b59976',[0,1.32+i*.25,-.65],[4.5,.2,.12],g);
  for(const x of [-1.75,1.75]){
    if(lowBack)box('#976339',[x,.66,-.12],[.22,1.32,1.05],g);
    else{
      box('#67715e',[x,.42,0],[.12,.85,1.15],g);
      if(!backless)box('#67715e',[x,1.1,-.62],[.12,1.6,.12],g);
    }
  }
  const b={id:`bench-${benches.length}`,x,z,y:terrainHeight(x,z),rotation,name,backless};benches.push(b);
  g.userData.bench=b;
  obstacles.push({x,z,bench:b});
}
benchConfigurations.forEach(b=>bench(...b));
playgroundBenches.forEach(b=>bench(...b));
// A wooden deck beside the water.
const pondDeck=woodenDecks[0];
for(let i=0;i<11;i++)box(i%2?'#c0aa87':'#c8b392',[pondDeck.x-1.75+i*.35,.16,pondDeck.z],[.32,.22,pondDeck.hz*2]);

// Branch destinations: a birch grove, picnic garden, and sunset terrace.
disk('#bdcda0',birchGrove.x,birchGrove.z,11,12,.012);
const birches=[],crowns=[];
for(let i=0;i<75;i++){
  const x=birchGrove.x+rand(-10,10),z=birchGrove.z+rand(-10,10);
  if(nearTrail(x,z,2.65)||reservedForExistingLandscape(x,z)||protectPlaygroundPlanting(x,z)||
    obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<3.15))continue;
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);portraitOccluders.push(g);
  duskLighting.registerTree(g);fadeTrees.push(g);
  birches.push([x,z,.82,0]);
  cylinder('#e6e0c9',[0,2.6,0],[.15,5.2,.15],g);
  for(let j=0;j<5;j++){const bark=box('#9e9e87',[0,1+j*.75,.14],[.16,.07,.025],g,false);bark.rotation.z=.1;}
  for(const mesh of [ball('#adc18d',[0,5.6,0],[1.2,1.5,1.2],g),ball('#bdcc9d',[.7,5.9,0],[1,1.3,1],g)]){
    crowns.push({mesh,x,z,base:mesh.position.x});
  }
  obstacles.push({x,z,r:.35});
}
const picnicSpots=[];
const picnicReach=4.5;
for(const [x,z,c,name] of picnicMats){
  const folded=new THREE.Group();
  folded.position.set(x,0,z);scene.add(folded);
  box(c,[0,.06,0],[2.7,.08,2.1],folded,false);
  box('#ece1c4',[.4,.18,0],[.6,.3,.45],folded);
  cylinder('#b39575',[-.5,.3,-.3],[.25,.5,.25],folded);
  picnicSpots.push({x,z,color:c,name,folded});
}
const sunsetBench=benches.find(b=>b.x===sunsetHill.x&&b.z===sunsetHill.z);
obstacles.push({...benchPoint(sunsetBench,3.52,0),r:.61,name:'등나무'});
// Small stepping-stone nooks and flowering shrubs distinguish the side paths.
for(let i=0;i<20;i++){const x=-29+rand(-6,6),z=20+rand(-5,5);if(nearTrail(x,z,1.9)||reservedForExistingLandscape(x,z,3.5))continue;const shrub=bush(x,z,.45,i%2?'#b6bc98':'#b8c99b');ball(i%3?'#dfc6cf':'#eee3bf',[0,.65,0],[.28,.22,.28],shrub);}

// Softly raised flowerbeds, made with instanced flowers to keep the scene light.
disk('#9fb184',10,-3,5.1,4.4,.055);
disk('#b6bb95',10,-3,4.8,4.1,.07);
const blooms=[];
const flowerColors=['#e5c4a8','#e7dbb8','#c7b9d0','#ede3c4','#d4bdcd'];
const flowerGeo = new THREE.SphereGeometry(1,6,5);
const flowerMeshes=flowerColors.map(c=>new THREE.InstancedMesh(flowerGeo,mat(c),100));
flowerMeshes.forEach(m=>{m.castShadow=false;m.receiveShadow=true;scene.add(m);});
const stemMesh=new THREE.InstancedMesh(cylinderGeo,mat('#8a9e70'),260);scene.add(stemMesh);
const dummy=new THREE.Object3D(),flowerCounts=[0,0,0,0,0];
for(let i=0;i<260;i++) {
  const a=rand(0,6.28),r=Math.sqrt(random()),x=10+Math.sin(a)*r*4.4,z=-3+Math.cos(a)*r*3.8,y=rand(.3,.75),c=i%5;
  blooms.push({x,y,z});
  dummy.position.set(x,y/2,z);dummy.scale.set(.025,y,.025);dummy.updateMatrix();stemMesh.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x,y,z);dummy.scale.set(.16,.13,.16);dummy.updateMatrix();flowerMeshes[c].setMatrixAt(flowerCounts[c]++,dummy.matrix);
}
flowerMeshes.forEach((m,i)=>{m.count=flowerCounts[i];});

// Places to linger fill the connected circuits, with sightlines kept clear.
function place(x,z){const g=new THREE.Group();g.position.set(x,terrainHeight(x,z),z);scene.add(g);return g;}
benches.push(sculptureBench);
obstacles.push(...sculptures,{x:sculptureBench.x,z:sculptureBench.z,bench:sculptureBench});
const gazebo=place(gazeboSite.x,gazeboSite.z);gazebo.rotation.y=gazeboSite.rotation;cylinder('#d9c9aa',[0,.12,0],[3.5,.24,3.5],gazebo);
for(let i=0;i<6;i++){const a=i/6*6.28;cylinder('#b29b79',[Math.sin(a)*2.9,1.9,Math.cos(a)*2.9],[.1,3.6,.1],gazebo);}
mesh(new THREE.ConeGeometry(4,1.6,6),mat('#91a184'),[0,4.35,0],[1,1,1],gazebo);
portraitOccluders.push(gazebo);
const fountain=place(fountainSite.x,fountainSite.z),basin=fountainSite.r;
cylinder('#c5c9b8',[0,.33,0],[basin,.66,basin],fountain);
cylinder('#ede3cb',[0,.69,0],[basin,.17,basin],fountain);
cylinder('#91cfc9',[0,.79,0],[basin-.36,.04,basin-.36],fountain);
cylinder('#dad8c5',[0,1.35,0],[.55,1.12,.55],fountain);
cylinder('#ede3cb',[0,1.93,0],[1.45,.23,1.45],fountain);
cylinder('#a5dcd6',[0,2.06,0],[1.32,.04,1.32],fountain);
ball('#c9eee4',[0,2.48,0],[.25,.84,.25],fountain);
obstacles.push({...fountainSite});
const fountainDrops=[];
for(let i=0;i<10;i++){
  const a=i*Math.PI/5,point=(r,y)=>new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r);
  const jet=new THREE.QuadraticBezierCurve3(point(.8,2.06),point(2.3,3.85),point(3.25,.81));
  mesh(new THREE.TubeGeometry(jet,20,.05,6,false),mat('#c5e9e4'),null,null,fountain,false);
  fountainDrops.push({jet,b:ball('#effff8',[0,0,0],[.08,.11,.08],fountain,false)});
}

// Keep the central lawn clear for the audience.
disk('#cbd3aa',picnicZone.x,picnicZone.z,picnicZone.rx,picnicZone.rz,.018);
for(const [x,z] of [[-23,32],[37,-7],[34,5],[-29,14],[-17,-28],[14,-38],[4,29],[30,-20],[-40,19],[20,38]]){
  for(let i=0;i<5;i++){const bx=x+rand(-1.5,1.5),bz=z+rand(-1.5,1.5);if(nearTrail(bx,bz,2)||reservedForExistingLandscape(bx,bz,3)||inWater(bx,bz))continue;
    const shrub=bush(bx,bz,.62,'#a8bc91');for(let j=0;j<3;j++)ball(i%2?'#d0bfd6':'#d6d8bc',[rand(-.3,.3),.8+rand(0,.2),rand(-.3,.3)],[.25,.23,.25],shrub);
  }
}
for(const [cx,cz] of [[-39,-6],[-40,22],[-18,43],[21,43],[45,16],[43,-24],[26,-43],[-15,-43],[-38,-32]])for(let i=0;i<5;i++){
  const x=cx+rand(-3.5,3.5),z=cz+rand(-3.5,3.5);if(insidePark(x,z,woodlandEdge)&&!nearTrail(x,z,3)&&!reservedForExistingLandscape(x,z)&&!inWater(x,z))tree(x,z,rand(.65,.95),i%4===0?2:0);
}
const extraFlowers=new THREE.InstancedMesh(flowerGeo,mat('#ead7ba'),450);scene.add(extraFlowers);
const extraStems=new THREE.InstancedMesh(cylinderGeo,mat('#96ab7a'),450);scene.add(extraStems);
let extraCount=0;
for(let i=0;i<650;i++){
  const x=rand(-43,45),z=rand(-43,42);if(!insidePark(x,z,woodlandEdge)||inWater(x,z)||nearTrail(x,z,2)||reservedForExistingLandscape(x,z,2.8))continue;
  if(extraCount>=450)break;const kept=hillMoved(x,z,2)?0:1;if(kept)plantFootprints.push({x,z,r:.16});dummy.position.set(x,.3+terrainHeight(x,z),z);dummy.scale.set(.13,.15,.13).multiplyScalar(kept);dummy.updateMatrix();extraFlowers.setMatrixAt(extraCount,dummy.matrix);
  dummy.position.y=.15+terrainHeight(x,z);dummy.scale.set(.025,.3,.025).multiplyScalar(kept);dummy.updateMatrix();extraStems.setMatrixAt(extraCount++,dummy.matrix);
}extraFlowers.count=extraStems.count=extraCount;
// Patches of grass and small flowers outside the path.
const tuftMesh=new THREE.InstancedMesh(new THREE.ConeGeometry(.085,.36,4),mat('#a0b580'),420);scene.add(tuftMesh);
for(let i=0;i<420;i++) {
  const x=rand(-32,32),z=rand(-29,29),radius=Math.sqrt(x*x/576+z*z/324);
  dummy.position.set(x,.14,z);
  const valid=!inWater(x,z)&&!nearTrail(x,z,1.95)&&!reservedForExistingLandscape(x,z,2.5);
  dummy.position.y=.14+terrainHeight(x,z);
  const kept=valid&&!hillMoved(x,z,1.95);
  if(kept)plantFootprints.push({x,z,r:.15});
  dummy.scale.setScalar(valid?rand(.65,1.7):0);if(!kept)dummy.scale.setScalar(0);dummy.rotation.y=rand(0,6);dummy.updateMatrix();tuftMesh.setMatrixAt(i,dummy.matrix);
}
const parkLamps=[];
function lamp(x,z) {
  if(reservedForExistingLandscape(x,z))return;
  [x,z]=besideRoad(x,z);
  if(inWater(x,z)||onRoad(x,z,.5))return;
  const root=place(x,z);
  parkLamps.push(root);
  cylinder('#7a836c',[0,1.35,0],[.065,2.7,.065],root);
  box('#65765e',[0,2.77,0],[.55,.12,.55],root);
  mesh(boxGeo,duskLighting.lanternMaterial,[0,2.48,0],[.37,.5,.37],root);
  mesh(new THREE.ConeGeometry(.46,.3,4),mat('#718262'),[0,2.95,0],[1,1,1],root).rotation.y=Math.PI/4;
  duskLighting.addLantern(root);
}
[[-4,20],[4,20],[21,5],[-21,-6],[2,-17]].forEach(p=>lamp(...p));
[[12,-23],[-12,-34],[14,-41],[29,-30],[38,-17],[37,9],[-31,30],[-20,38],[5,40.2],[20,35],[-38,-18],[-31,5]].forEach(p=>lamp(...p));
const landscapeSeed=seed;
cafeTreeSites.forEach((t,i)=>tree(t.x,t.z,t.size,i===2?1:0,true));
// A pine grove, white clover and flowering trees give each clearing its own view.
[[-26,-58,.96],[-24,-63,1.1],[-16,-63,.85],[-31,-53,1.2]].forEach(([x,z,size])=>tree(x,z,size,1));
[[16,-79,.9],[27,-78,1.05],[31,-74,.9]].forEach(([x,z,size])=>tree(x,z,size,2));
// Batch the clover leaves and flowers so the meadow adds just two draw calls.
const cloverBeds=[[-9,-70],[2,-74],[4,-75],[-2,-76]];
const cloverCount=cloverBeds.length*7;
const cloverLeaves=new THREE.InstancedMesh(flowerGeo,mat('#89a47c'),cloverCount*3);
const cloverFlowers=new THREE.InstancedMesh(flowerGeo,mat('#f2eed7'),cloverCount);
const cloverPart=new THREE.Object3D();
let cloverIndex=0;
for(const [x,z] of cloverBeds){
  for(let i=0;i<7;i++){
    const cx=x+rand(-1.1,1.1),cz=z+rand(-.8,.8);
    cloverPart.scale.set(.17,.07,.17);
    for(let leaf=0;leaf<3;leaf++){
      const angle=leaf*Math.PI*2/3;
      cloverPart.position.set(cx+.14*Math.sin(angle),.12,cz+.14*Math.cos(angle));
      cloverPart.updateMatrix();cloverLeaves.setMatrixAt(cloverIndex*3+leaf,cloverPart.matrix);
    }
    cloverPart.position.set(cx,.26,cz);cloverPart.scale.set(.13,.12,.13);
    cloverPart.updateMatrix();cloverFlowers.setMatrixAt(cloverIndex++,cloverPart.matrix);
  }
}
scene.add(cloverLeaves,cloverFlowers);
lamp(-10,-54.5);lamp(13,-77);
borderTrees.forEach(([x,z,size,variant],i)=>tree(x,z,size,i%11===0?2:variant,true));
seed=landscapeSeed;
const stageMics=buildPlaza({scene,place,ball,box,cylinder,bench,tree,onRoad,obstacles,duskLighting,picnicTables,stumps});
const gardenTables=scene.children.filter(object=>object.userData.gardenTable);
seed=landscapeSeed;
duskLighting.decorateTrees(trailSamples);
for(const node of ['B','E','F','H','R','N']){
  const [x,z]=junctions[node];if(reservedForExistingLandscape(x+2.2,z+1.8))continue;const g=place(...besideRoad(x+2.2,z+1.8,.92));cylinder('#b29e7c',[0,1.2,0],[.07,2.4,.07],g);
  const a=box('#d4c5a2',[.15,2.1,0],[1.3,.27,.09],g);a.rotation.z=.08;
  const b=box('#b4bf9c',[-.15,1.65,0],[1.3,.27,.09],g);b.rotation.z=-.08;
}
// Entrance arch and welcome sign.
box('#ab9675',[-2.5,1.8,26],[.22,3.6,.22]);box('#ab9675',[2.5,1.8,26],[.22,3.6,.22]);
box('#af9d7d',[0,3.5,26],[5.6,.25,.35]);
for(let i=0;i<8;i++)ball('#a8b98b',[-2.5+i*.7,3.68+Math.sin(i)*.12,26],[.5,.3,.35]);

// Check the entire stone footprint after nearby furniture and plants are known.
const shoreKeepouts=[...plantFootprints,...obstacles,...parkLamps.map(({position})=>({...position,r:.5})),
  ...picnicMats.map(([x,z])=>({x,z,r:2.8})),...duckBoats.map(({x,z})=>({x,z,r:2.8}))];
for(const stone of stoneCandidates){
  const {x,y,z,r,color,scale}=stone,pad=r+.22;
  if(onRoad(x,z,pad)||bridgeDeck(x,z,-pad-.3)||
    woodenDecks.some(d=>Math.abs(x-d.x)<d.hx+pad&&Math.abs(z-d.z)<d.hz+pad)||
    shoreKeepouts.some(o=>Math.hypot(x-o.x,z-o.z)<pad+(o.bench?2.5:o.r))||
    stones.some(o=>Math.hypot(x-o.x,z-o.z)<pad+o.r))continue;
  stones.push(stone);ball(color,[x,y,z],scale);
}
const show=createShow(stageMics);
const worldLabels=[];
const garden=buildSculptureGarden({scene,place,box,ball,cylinder,onRoad,reducedMotion});
const hillView=createSunsetHill({scene,bench:sunsetBench,benchPoint,terrainHeight,onRoad,reducedMotion});
const treeFade=createTreeFade({THREE,trees:fadeTrees,camera,reducedMotion});
const treeFadeTargets=[new THREE.Vector3(),new THREE.Vector3()];
function textSprite(text,x,y,z,scale=1,background='#faf7eafa',color='#69795a') {
  const c=document.createElement('canvas');let ctx=c.getContext('2d');
  ctx.font='600 44px "Malgun Gothic",sans-serif';c.width=Math.ceil(ctx.measureText(text).width)+64;c.height=96;
  ctx=c.getContext('2d');ctx.fillStyle=background;ctx.beginPath();ctx.roundRect(3,3,c.width-6,90,44);ctx.fill();
  ctx.font='600 44px "Malgun Gothic",sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,49);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));s.position.set(x,y,z);s.scale.set(c.width/c.height*scale,scale,1);scene.add(s);worldLabels.push(s);return s;
}
const forestCafe=createForestCafe({scene,box,ball,cylinder,mat,duskLighting,reducedMotion});
const playground=createPlayground({scene,box,ball,cylinder,reducedMotion});
const grounds=buildPlaygroundGrounds({scene,box,ball,cylinder,mat});
const playgroundEntry={x:playgroundSite.entryX,z:playgroundSite.entryZ};
// The rent and return signs beside the hut each call up their own button.
const rentSign=playgroundSigns.rent;
const playgroundReach=3.6;
const playgroundLabel=textSprite('반려동물 운동장',playgroundBooth.x,2.88,playgroundBooth.z,.8);
textSprite('수돗가',playgroundWater.x,1.75,playgroundWater.z,.63);
ribbon(playgroundPath,1.65).position.y=.006;
// The forecourt in front of the gate, hut and signs: a rounded patch of path.
{
  const {hx,hz}=playgroundPlaza,x=0,z=0,round=1.4,shape=new THREE.Shape();
  shape.moveTo(x-hx+round,-(z-hz));
  shape.lineTo(x+hx-round,-(z-hz));shape.absarc(x+hx-round,-(z-hz)-round,round,Math.PI/2,0,true);
  shape.lineTo(x+hx,-(z+hz)+round);shape.absarc(x+hx-round,-(z+hz)+round,round,0,-Math.PI/2,true);
  shape.lineTo(x-hx+round,-(z+hz));shape.absarc(x-hx+round,-(z+hz)+round,round,-Math.PI/2,-Math.PI,true);
  shape.lineTo(x-hx,-(z-hz)-round);shape.absarc(x-hx+round,-(z-hz)-round,round,Math.PI,Math.PI/2,true);
  mesh(new THREE.ShapeGeometry(shape,6),mat(trailColor),[playgroundPlaza.x,trailLift+.008,playgroundPlaza.z],null,scene,false)
    .rotation.set(-Math.PI/2,playgroundPlaza.rotation,0,'YXZ');
}
forestCafe.setSnacks(cafeSnacks);
// A clear little connector from the existing meadow loop to the cafe terrace.

textSprite('숲속 카페',cafeBuilding.x,4.1,cafeBuilding.z,.95);
textSprite('연꽃 연못',-8,2.0,-5,.9);textSprite('바람 꽃밭',10,1.8,-4,.9);textSprite('햇살 쉼터',11,2.6,10,.9);
textSprite('발맞춤 공원',0,2.8,26,.8,'#e9e5d4','#6a7659');
textSprite('자작나무 숲길',birchGrove.x,2.3,birchGrove.z,1.1);textSprite('소풍 무대',8,6.55,52.45,1.1);textSprite('피크닉 정원',32,5.5,60,1.1);textSprite('노을 언덕',sunsetHill.x,sunsetHill.height+7.45,sunsetHill.z,1.1);textSprite('들꽃 오솔길',-31,2,21,1.1);
textSprite('오리배 호수',2,2.6,-34,1.25);
const bridgeLabel=textSprite('구름다리',26.5,7.4,-30.5,1);
textSprite('숲섬',16,3.2,-46,1);
textSprite('조각정원',sculptureBench.x,sculptureBench.y+4.5,sculptureBench.z,1.1);textSprite('숲정자',-32,5.6,-23,1);textSprite('물빛 분수',fountainSite.x,4.3,fountainSite.z,1);

function makeHuman() {
  const g=new THREE.Group();scene.add(g);
  const root=new THREE.Group();g.add(root);
  const legs=[],knees=[];
  [-.22,.22].forEach(x=>{
    const pivot=new THREE.Group();pivot.position.set(x,.88,0);root.add(pivot);
    cylinder('#7e8972',[0,-.18,0],[.17,.36,.17],pivot);
    const knee=new THREE.Group();knee.position.y=-.36;pivot.add(knee);
    cylinder('#7e8972',[0,-.16,0],[.155,.32,.155],knee);
    ball('#ece2cc',[0,-.33,.08],[.19,.14,.3],knee);legs.push(pivot);knees.push(knee);
  });
  ball('#e6d3af',[0,1.25,0],[.55,.65,.36],root);
  const arms=[];
  [-1,1].forEach(side=>{
    const upper=cylinder('#e6d3af',[side*.52,1.3,0],[.13,.52,.13],root);
    const fore=cylinder('#e6d3af',[side*.52,.83,0],[.115,.54,.115],root);
    const hand=ball('#e2bea0',[side*.52,.55,0],[.13,.065,.17],root);
    // Round joints hide the cut ends of the two arm segments when they bend.
    ball('#e6d3af',[side*.52,1.57,0],[.14,.14,.14],root);
    const elbow=ball('#e6d3af',[side*.52,1.05,0],[.125,.125,.125],root);
    arms.push({upper,fore,hand,elbow,side,wrist:hand.position.clone(),reach:0});
  });
  const head=new THREE.Group();head.position.y=1.75;root.add(head);
  ball('#ebc6a7',[0,.32,.04],[.39,.44,.37],head);
  ball('#76634e',[0,.57,-.07],[.39,.24,.34],head);
  cylinder('#eee4c6',[0,.65,0],[.58,.1,.55],head);
  ball('#e4d7b5',[0,.77,0],[.4,.26,.37],head);
  cylinder('#9ba77b',[0,.71,0],[.405,.1,.38],head);
  [-.14,.14].forEach(x=>ball('#675448',[x,.33,.37],[.027,.033,.02],head));
  box('#aab08d',[0,1.3,-.38],[.59,.7,.22],root);
  box('#b9c2a0',[0,1.25,-.52],[.42,.32,.1],root);
  // The numbers the arm poses are built from. The skinned walker (rigged-walker.js) replaces them with its own.
  const metrics={upper:.52,lower:.54,handReach:.07,crouch:0,hang:{x:.58,y:.57,lift:.1,swing:.3},lap:()=>[.3,1.08,.34],
    sip:()=>({from:[-.35,1.12,.5],to:[-.15,1.87,.5]}),wave:[-.98,.57,1.65,.22],shoulder:side=>new THREE.Vector3(side*.52,1.57,0)};
  return {group:g,root,head,legs,knees,arms,metrics,classic:root.children.slice()};
}
const person=makeHuman();person.root.add(forestCafe.heldCup);
// The skinned walker replaces the code-built one as soon as its file has loaded; ?classic keeps the old one.
if(!new URLSearchParams(location.search).has('classic'))loadWalker().then(gltf=>dressWalker(person,gltf)).catch(()=>{});
// The walk begins in front of the park gate, with its sign ahead.
person.group.position.set(0,0,28.5);
let petModel;
// Coat textures are painted once per fur type: tiling strokes (curls, short
// hairs or longer strands) tint the coat colour and give the surface relief.
const furTextures=new Map(),furMaterials=new Map();
function furTexture(kind){
  if(furTextures.has(kind))return furTextures.get(kind);
  const size=256,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#ececec';ctx.fillRect(0,0,size,size);ctx.lineCap='round';
  let s=kind==='curly'?77:kind==='short'?131:29;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  // Each mark is repeated across the edges so the texture tiles without a seam.
  const tiled=draw=>{for(const ox of [-size,0,size])for(const oy of [-size,0,size]){ctx.save();ctx.translate(ox,oy);draw();ctx.restore();}};
  for(let i=0;i<36;i++){
    const x=rnd()*size,y=rnd()*size,r=22+rnd()*30,tone=rnd()<.5?'255,255,255':'96,88,80',alpha=.1+rnd()*.1;
    tiled(()=>{const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,`rgba(${tone},${alpha})`);glow.addColorStop(1,`rgba(${tone},0)`);ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);});
  }
  const count=kind==='curly'?620:kind==='short'?2400:1500;
  for(let i=0;i<count;i++){
    const x=rnd()*size,y=rnd()*size,bright=rnd()<.5,alpha=bright?.3+rnd()*.45:.12+rnd()*.2;
    const color=bright?`rgba(255,255,255,${alpha})`:`rgba(92,84,76,${alpha})`;
    if(kind==='curly'){
      const r=5+rnd()*7,start=rnd()*Math.PI*2,width=2+rnd()*1.6;
      tiled(()=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,start,start+Math.PI*1.45);ctx.stroke();});
    }else{
      const length=kind==='short'?5+rnd()*7:15+rnd()*16,lean=(rnd()-.5)*(kind==='short'?.9:.6),width=kind==='short'?1+rnd()*.6:1.2+rnd()*1.1,sway=(rnd()-.5)*5;
      tiled(()=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.sin(lean)*length*.5+sway,y+length*.5,x+Math.sin(lean)*length,y+Math.cos(lean)*length);ctx.stroke();});
    }
  }
  const make=colour=>{const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(3,2);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(colour)texture.colorSpace=THREE.SRGBColorSpace;return texture;};
  const textures={map:make(true),bump:make(false)};furTextures.set(kind,textures);return textures;
}
function furMaterial(color,kind){
  const key=kind+color;
  if(!furMaterials.has(key)){const {map,bump}=furTexture(kind);furMaterials.set(key,new THREE.MeshStandardMaterial({color,roughness:.97,map,bumpMap:bump,bumpScale:kind==='curly'?1.5:1}));}
  return furMaterials.get(key);
}
// A pet that has a rigged GLB (the corgi for now) uses skeletal animation; every
// other pet keeps the code-built model. ?classic brings the code-built corgi back.
// The files are fetched at start, so the friend does not change shape mid-walk.
const useRiggedPets=!new URLSearchParams(location.search).has('classic');
// Twelve models are too much to fetch up front: the first companion loads now, the rest of a
// species when its appearance choices are shown.
const preloadRigged=keys=>{if(useRiggedPets)for(const key of keys)if(riggedPets[key])loadRiggedPet(key).catch(()=>{});};
preloadRigged(['dog:maltipoo']);
function makePet(type) {
  const riggedKey=type+':'+state.style;
  if(useRiggedPets&&riggedPets[riggedKey]){
    if(riggedPetReady(riggedKey)){const pet=createRiggedPet(riggedKey);pet.style=getPetStyle(type,state.style);scene.add(pet.group);return pet;}
    loadRiggedPet(riggedKey).then(()=>{if(state.pet+':'+state.style===riggedKey&&!petModel.rigged)refreshPet();}).catch(error=>console.warn('rigged pet unavailable, keeping the built-in model',error));
  }
  const g=new THREE.Group(),root=new THREE.Group();g.add(root);scene.add(g);
  const style=getPetStyle(type,state.style);
  const dog=type==='dog',coat=style.coat,light=style.light,dark=style.dark;
  const furKind=style.curly?'curly':dog&&style.id!=='retriever'?'short':'long';
  // Furry parts shadow the scene helpers; eyes, nose, collar and whiskers stay smooth.
  const fur=color=>furMaterial(color,furKind);
  const ball=(color,pos,scale,parent,shadow=true)=>mesh(sphereGeo,fur(color),pos,scale,parent,shadow);
  const cylinder=(color,pos,scale,parent,shadow=true)=>mesh(cylinderGeo,fur(color),pos,scale,parent,shadow);
  const smooth=(color,pos,scale,parent,shadow=true)=>mesh(sphereGeo,mat(color),pos,scale,parent,shadow);
  g.scale.setScalar(style.size||1);
  if(style.short)g.scale.set(1.08,.76,1.25);
  const legs=[];
  [-.24,.24].forEach(x=>[-.4,.4].forEach(z=>{const p=new THREE.Group();p.position.set(x,.53,z);root.add(p);cylinder(coat,[0,-.22,0],[.11,.45,.11],p);ball(light,[0,-.42,.06],[.13,.1,.18],p);legs.push(p);}));
  const body=ball(coat,[0,.65,0],[.4,.4,.66],root);
  if(style.bib||dog)ball(light,[0,.7,.48],[.31,.29,.22],root);
  const head=new THREE.Group();head.position.set(0,1,.5);root.add(head);
  ball(style.mask?dark:coat,[0,0,0],[.41,.4,.38],head);
  ball(light,[0,-.11,.28],[.27,.2,.22],head);
  if(dog&&!style.pointy) {
    [-1,1].forEach(s=>{const e=ball(dark,[s*.37,-.02,-.035],[.16,.32,.22],head);e.rotation.z=s*.3;});
    smooth('#e6a8a7',[0,-.22,.45],[.07,.1,.035],head);
  } else {
    [-1,1].forEach(s=>{
      const ear=mesh(new THREE.ConeGeometry(.2,.4,4),fur(style.mask?dark:coat),[s*.27,.35,-.01],[1,1,.65],head);ear.rotation.z=-s*.2;
      const inner=mesh(new THREE.ConeGeometry(.12,.25,3),mat('#d6aeb7'),[s*.27,.36,.08],[1,1,.3],head);inner.rotation.z=-s*.2;
      if(!dog)for(let i=0;i<2;i++){const whisk=box('#8f839a',[s*.4,-.12-i*.08,.32],[.25,.012,.015],head,false);whisk.rotation.z=s*(i===0?.15:-.12);}
    });
    if(style.stripes)for(let i=0;i<3;i++)box(dark,[0,.38,.04+i*.12],[.07,.025,.13],head);
  }
  [-.15,.15].forEach(x=>{if(style.eyes)smooth(style.eyes,[x,.04,.335],[.057,.059,.027],head);smooth('#373635',[x,.04,.36],[.027,.038,.018],head);smooth('#fff8ed',[x-.009,.055,.378],[.009,.012,.008],head);});
  smooth(dog?'#53493d':'#c28e9f',[0,-.07,.48],[.063,.045,.045],head);
  const collar=mesh(cylinderGeo,mat(dog?'#899d70':'#a38fb6'),[0,.91,.41],[.3,.085,.28],root);collar.rotation.x=Math.PI/2;
  smooth('#d7bc79',[0,.7,.62],[.065,.08,.04],root);
  const tail=new THREE.Group();tail.position.set(0,.8,-.54);root.add(tail);
  const curve=style.longTail?new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.12,-.4),new THREE.Vector3(.12,.05,-.85)]):dog?new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.25,-.3),new THREE.Vector3(0,.6,-.22),new THREE.Vector3(0,.65,.01)]):new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.32,-.3),new THREE.Vector3(0,.85,-.35),new THREE.Vector3(.14,1,-.22)]);
  mesh(new THREE.TubeGeometry(curve,12,dog?.12:.075,7,false),fur(style.mask?dark:coat),null,null,tail);
  if(style.curly){
    for(let i=0;i<17;i++){const a=i*2.399;ball(i%3?coat:light,[Math.sin(a)*.29,.69+Math.cos(a)*.22,(i/16-.5)*1.04],[.18,.19,.18],root);}
    for(let i=0;i<11;i++){const a=i/11*Math.PI*2;ball(coat,[Math.sin(a)*.3,.14+Math.cos(a)*.22,-.02],[.17,.17,.17],head);}
    [-1,1].forEach(s=>{for(let i=0;i<4;i++)ball(coat,[s*.39,-.2+i*.13,-.01],[.17,.15,.19],head);});
  }
  if(style.stripes){for(let i=0;i<5;i++){
    const z=-.43+i*.2;ball(dark,[0,1.03,z],[.23,.025,.035],root);
    [-1,1].forEach(s=>{const stripe=ball(dark,[s*.38,.73,z],[.025,.18,.035],root);stripe.rotation.x=-.3;});
  }}
  if(style.spots||style.patches){
    const spots=style.patches?[[.35,.8,-.22,.25],[ -.34,.65,.1,.22],[.1,1,-.25,.27]]:Array.from({length:13},(_,i)=>[Math.sin(i*2.4)*.35,.69+Math.cos(i*2.4)*.29,-.46+(i%5)*.22,.09+(i%3)*.025]);
    spots.forEach((p,i)=>ball(style.patches&&i%2?'#c89159':dark,[p[0],p[1],p[2]],[p[3],p[3]*.7,p[3]],root));
    ball(dark,[-.26,.16,.24],[.14,.19,.11],head);if(style.patches)ball('#c89159',[.25,.23,.15],[.18,.15,.17],head);
  }
  const nibble=smooth('#dfaaa5',[0,-.16,.48],[.04,.025,.065],head);nibble.visible=false;
  return {group:g,root,head,legs,tail,body,style,nibble};
}
petModel=makePet('dog');petModel.group.position.set(-1.4,0,28.9);
let petLabel=textSprite('설기',-1.4,1.95,28.9,.75,'#fffdf0ee','#758663');
const heart=new THREE.Group();scene.add(heart);heart.visible=false;
const heartShape=new THREE.Shape();heartShape.moveTo(0,0);heartShape.bezierCurveTo(-.6,.4,-.7,.9,-.3,.9);heartShape.bezierCurveTo(0,.9,0,.6,0,.6);heartShape.bezierCurveTo(0,.6,0,.9,.3,.9);heartShape.bezierCurveTo(.7,.9,.6,.4,0,0);
const heartMesh=mesh(new THREE.ShapeGeometry(heartShape),new THREE.MeshBasicMaterial({color:'#d598a4',side:THREE.DoubleSide}),[0,0,0],[.6,.6,.6],heart,false);

const marker=mesh(new THREE.RingGeometry(.32,.41,36),mat('#fbf9e6',{transparent:true,opacity:.9}),[0,.13,0],null,scene,false);marker.rotation.x=-Math.PI/2;marker.visible=false;
const birds=[];
for(let i=0;i<5;i++) {
  const g=new THREE.Group();scene.add(g);
  const l=box('#f1eee0',[-.17,0,0],[.4,.04,.12],g,false),r=box('#f1eee0',[.17,0,0],[.4,.04,.12],g,false);
  ball('#ece9dc',[0,0,.04],[.09,.08,.2],g,false);birds.push({g,l,r,phase:random()*6.28});
}
function makeButterfly(color){
  const g=new THREE.Group();scene.add(g);
  const l=new THREE.Group(),r=new THREE.Group();g.add(l,r);
  ball('#614634',[0,0,0],[.028,.029,.14],g,false);
  for(const [wing,s] of [[l,-1],[r,1]]){
    ball(color,[s*.125,0,.067],[.138,.023,.122],wing,false);
    ball(color,[s*.088,0,-.091],[.094,.019,.085],wing,false);
    ball('#fff4d7',[s*.177,.017,.088],[.035,.01,.036],wing,false);
  }
  return {g,l,r};
}
const butterflies=Array.from({length:7},(_,i)=>({...makeButterfly(i%2?'#ed9945':'#9582d8'),phase:i*2}));

function toast(message) {
  $('toast').textContent=message;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),3500);
}
function refreshPet() {
  const position=petModel.group.position.clone();
  scene.remove(petModel.group);if(petModel.rigged)petModel.dispose();else petModel.group.traverse(o=>{if(o.geometry&&![sphereGeo,boxGeo,cylinderGeo].includes(o.geometry))o.geometry.dispose();});petModel=makePet(state.pet);petModel.group.position.copy(position);
  scene.remove(petLabel);worldLabels.splice(worldLabels.indexOf(petLabel),1);petLabel.material.map.dispose();petLabel.material.dispose();
  petLabel=textSprite(state.name,position.x,2,position.z,.75);
  $('companion-name').textContent=state.name;
  $('companion-emoji').innerHTML=petIcon(state.pet,getPetStyle(state.pet,state.style));
  $('companion-style').textContent=getPetStyle(state.pet,state.style).name;
}
// The choice icons are drawings in dist/pet-icons/<id>.svg, one per companion.
function petIcon(species,s){
  return `<img src="./pet-icons/${s.id}.svg?v=20261203-icon1" alt="" width="96" height="96" draggable="false">`;
}
const selectedStyles={dog:'maltipoo',cat:'russianblue'};
function renderStyles(){
  const container=$('style-options');container.replaceChildren();preloadRigged(petStyles[state.pet].map(style=>state.pet+':'+style.id));
  for(const style of petStyles[state.pet]){
    const b=document.createElement('button');b.className='style-option';b.dataset.style=style.id;b.setAttribute('aria-pressed',String(style.id===state.style));b.innerHTML=petIcon(state.pet,style)+`<span>${style.name}</span>`;
    b.addEventListener('click',()=>{state.style=style.id;selectedStyles[state.pet]=style.id;renderStyles();refreshPet();});container.appendChild(b);
  }
  $('style-description').textContent=getPetStyle(state.pet,state.style).description;
}
function showSelectionStep(step){
  state.selectionStep=step;$('welcome').classList.toggle('selection-step-one',step===1);$('appearance').hidden=step===1;$('name-fields').hidden=step===1;
  $('selection-title').innerHTML=step===1?'오늘은,<br>누구와 걸을까요<span class="title-dot">?</span>':'어떤 친구를<br> 만나볼까요<span class="title-dot">?</span>';
  $('start').querySelector('.start-label').textContent=step===1?'다음 · 친구의 모습 고르기':'함께 산책하기';
  $('appearance-title').textContent=state.pet==='dog'?'강아지 친구들':'고양이 친구들';
  if(step===2)renderStyles();$('welcome').scrollTop=0;
}
$('back-species').addEventListener('click',()=>showSelectionStep(1));
document.querySelectorAll('[data-pet]').forEach(button=>button.addEventListener('click',()=>{
  state.pet=button.dataset.pet;
  state.style=selectedStyles[state.pet];
  document.querySelectorAll('[data-pet]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});
  const input=$('pet-name');
  if(input.value==='설기'||input.value==='구름')input.value=state.pet==='dog'?'설기':'구름';
  state.name=input.value.trim()||(state.pet==='dog'?'설기':'구름');refreshPet();showSelectionStep(2);
}));
$('start').addEventListener('click',()=>{
  if(state.selectionStep===1){showSelectionStep(2);return;}
  state.name=$('pet-name').value.trim()||(state.pet==='dog'?'설기':'구름');refreshPet();
  state.started=true;state.target=null;beginMemoryWalk();
  zoom=maxWalkZoom;cameraFocus.copy(person.group.position).lerp(petModel.group.position,.3);
  $('welcome').hidden=true;$('walk-panel').hidden=false;$('walk-controls').hidden=false;$('keyboard-help').hidden=false;$('joystick').hidden=false;$('bottom-note').hidden=true;$('app').classList.add('started');
  resize();
  toast(`${togetherName()} 함께, 천천히 걸어볼까요?`);
  renderer.domElement.focus({preventScroll:true});
});
$('pet-name').addEventListener('keydown',event=>{if(event.key==='Enter')$('start').click();});
$('change-pet').addEventListener('click',()=>{
  state.started=false;setAuto(false);setRest(false);state.target=null;keys.clear();
  closeBag();
  $('welcome').hidden=false;$('walk-panel').hidden=true;$('walk-controls').hidden=true;$('keyboard-help').hidden=true;$('joystick').hidden=true;$('bottom-note').hidden=false;$('app').classList.remove('started');
  resize();
  showSelectionStep(1);
});
const autoGraph=trailGraph(trails),autoVisits=trails.map(()=>0);
let autoEdge=0,autoDirection=1,autoIndex=0,autoEntry=[];
function advanceAutoTrail(){
  const points=trailSamples[autoEdge];autoIndex+=autoDirection;
  if(autoIndex<0||autoIndex>=points.length){
    const node=autoDirection===1?trails[autoEdge].to:trails[autoEdge].from;
    const next=nextTrail(trails,autoGraph,node,autoEdge,autoVisits);
    autoEdge=next.index;autoVisits[autoEdge]++;autoDirection=next.forward?1:-1;
    autoIndex=next.forward?1:trailSamples[autoEdge].length-2;
  }
}
function startAutoWalk(){
  // The closest point of every trail, nearest trail first, until one can be reached.
  const entries=trailSamples.map((points,edge)=>{
    let nearest=Infinity,index=0;
    points.forEach((point,i)=>{const distance=person.group.position.distanceToSquared(point);if(distance<nearest){nearest=distance;index=i;}});
    return {edge,index,nearest};
  }).sort((a,b)=>a.nearest-b.nearest);
  let path=[];
  for(const {edge,index} of entries.slice(0,6)){
    autoEdge=edge;autoIndex=index;path=findPath(person.group.position,trailSamples[edge][index],validPosition);
    if(path.length)break;
  }
  autoDirection=1;autoVisits[autoEdge]++;
  autoEntry=path.map(p=>new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z));
}
function setAuto(value){state.auto=value;$('auto').setAttribute('aria-pressed',String(value));$('auto').querySelector('span').textContent=value?'산책 멈추기':'자동 산책';}
function setRest(value){
  garden.finish();
  endPetDiscovery();
  endPlayground();
  stopGroundActions();
  endBagWater();
  if(!value){cafeTrip=false;cafeDrinking=false;sipTime=0;snackTrip=false;snackFeeding=false;snackTime=0;forestCafe.heldTreat.visible=false;forestCafe.crumbs.forEach(c=>c.visible=false);$('app').classList.remove('snack-mode');forestCafe.heldCup.visible=false;$('cafe-sip').hidden=true;$('app').classList.remove('cafe-mode');}
  if(value){beginBenchRest();return;}
  if(state.bench?.stage){show.stop();$('take-photo').disabled=$('petting').disabled=false;}
  if(state.restPhase!=='idle')$('pet-mood').textContent='당신 곁에서 행복해요';
  if(state.restPhase==='seated'||state.restPhase==='seating'){
    // Stand up where there is room; the spot right in front may hold a table or a tree.
    const standAt=spots=>{const points=spots.map(([x,z])=>benchPoint(state.bench,x,z));return points.find(q=>validPosition(q.x,q.z))??nearestValid(points[0],validPosition)??points[0];};
    const exit=standAt(state.bench.garden?[[-2.13,0]]:[[-.7,2.4],[-1.4,2.4],[-.7,3.1],[-1.8,2.1]]);person.group.position.set(exit.x,0,exit.z);
    const petExit=standAt(state.bench.garden?[[-2.13,1.3]]:[[.8,2.4],[1.5,2.4],[.8,3.1],[1.8,2.1]]);petModel.group.position.set(petExit.x,0,petExit.z);
  }
  $('rest-status').classList.remove('sunset-seat');
  stumpRest=stumpTime=0;state.rest=false;state.restPhase='idle';state.bench=null;seatProgress=0;state.target=null;route.length=0;marker.visible=false;
  person.group.position.y=0;petModel.group.position.y=0;petModel.root.rotation.x=0;
  $('rest').setAttribute('aria-pressed','false');$('rest').querySelector('span').textContent='잠깐 쉬기';$('rest-status').hidden=true;$('app').classList.remove('bench-mode','playground-spectating','plaza-rest');
  if(savedView){cameraYaw=savedView.yaw;cameraPitch=savedView.pitch;zoom=savedView.zoom;savedView=null;}
}
function beginBenchRest(selected=null){
  garden.finish();
  endPetDiscovery();
  endPlayground();
  stopGroundActions();
  endBagWater();
  const found=nearestReachableBench(person.group.position,selected?[selected]:[...benches,...stumps,...gardenSeats],validPosition,
    (b,x,z)=>b.garden?benchPoint(b,-2.13,x):benchPoint(b,x,b.stump?z*.66:z));
  if(!found){toast('벤치까지 길이 없어요. 산책길로 조금 이동해 주세요.');return;}
  setAuto(false);keys.clear();touchMove.set(0,0);state.petting=0;state.rest=false;state.restPhase='walking';state.bench=found.bench;
  state.target=new THREE.Vector3(found.approach.x,0,found.approach.z);plannedTarget=state.target;
  route.splice(0,route.length,...found.path.map(p=>new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z)));marker.position.copy(state.target);marker.position.y=.14+terrainHeight(marker.position.x,marker.position.z);marker.visible=true;
  $('rest').setAttribute('aria-pressed','true');$('rest').querySelector('span').textContent='이동 취소';$('rest-status').hidden=false;
  $('rest-kicker').textContent=found.bench.stump?'그루터기로 가는 중':found.bench.garden?'정원으로 가는 중':'가까운 벤치로 가는 중';$('rest-message').textContent=`${found.bench.name}에서 함께 쉬어요`;$('rest-hint').textContent='산책길을 따라 친구와 함께 걸어가요.';
  toast(`가까운 ${found.bench.name}로 걸어가요.`);
}
function updateSunsetHint(){
  $('rest-hint').textContent=state.evening
    ? '등나무 조명이 켜졌어요.'
    : '아래의 ‘노을 보기’를 누르면 등나무 조명이 켜져요.';
}
function sitOnBench(){
  state.target=null;route.length=0;marker.visible=false;state.rest=true;state.restPhase='seating';seatProgress=0;spectateYaw=spectatePitch=0;
  savedView={yaw:cameraYaw,pitch:cameraPitch,zoom};
  $('rest').querySelector('span').textContent='다시 걷기';$('app').classList.add('bench-mode');
  $('rest-kicker').textContent='함께 앉아 쉬는 시간';$('rest-message').textContent=`${togetherName()} 나란히, ${state.bench.name}`;$('rest-hint').textContent='다시 걷기를 누르면 산책으로 돌아가요.';
  if(state.bench.sculpture){
    $('rest-kicker').textContent='조각정원';
    $('rest-hint').textContent='아래의 ‘사진 찍기’를 눌러 동상과 함께 찍어 봐요.';
  }
  if(state.bench===sunsetBench){
    $('rest-kicker').textContent='노을 언덕 · 등나무 아래';
    $('rest-status').classList.add('sunset-seat');
    updateSunsetHint();
  }
  if(state.bench.backless){
    $('app').classList.add('playground-spectating');
    $('rest-kicker').textContent='운동장 구경하기';
    $('rest-message').textContent='잠깐 앉아 노는 친구들을 바라봐요';
  }
  if(state.bench.stage){
    $('rest-kicker').textContent='숲속 소풍 음악회';
    $('rest-message').textContent=state.bench.dance?'함께 춤추기':'함께 노래하기';
    $('rest-hint').textContent='다시 걷기로 공연을 마칠 수 있어요.';
    $('pet-mood').textContent='신나게 무대에 올랐어요';
    $('app').classList.add('plaza-rest');return;
  }
  if(state.bench.stump){
    $('rest-kicker').textContent='소풍 무대 앞 그루터기';
    $('rest-message').textContent=togetherName()+' 나란히 무대를 바라봐요';
    $('rest-hint').textContent='화면을 끌어 둘러보세요. 잠시 후 친구가 풀밭에 엎드려요.';
  }
  if(state.bench.garden){$('rest-kicker').textContent='등나무 아래 피크닉';$('rest-hint').textContent='화면을 끌어 둘러보세요.';}
  $('app').classList.toggle('plaza-rest',Boolean(state.bench.stump||state.bench.garden));
  $('pet-mood').textContent='당신 옆에 앉아 쉬고 있어요';
  if(cafeTrip){cafeTrip=false;cafeDrinking=true;sipTime=4;forestCafe.heldCup.visible=true;$('cafe-sip').hidden=false;$('app').classList.add('cafe-mode');$('rest-kicker').textContent='숲속 카페 · 테라스';$('rest-message').textContent=`${togetherName()} 함께, 따뜻한 한 잔`;$('rest-hint').textContent='친구에게는 신선한 물 한 그릇을 준비했어요.';toast('새소리를 들으며 천천히 마셔요.');}
  if(snackTrip){snackTrip=false;snackFeeding=true;snackTime=8;cafeSnacks--;saveCafeProgress();$('app').classList.add('snack-mode');$('rest-kicker').textContent='나눔 간식 · 작은 선물';$('rest-message').textContent=`${state.name}에게 건네는 한 입`;$('rest-hint').textContent='친구가 오물오물 맛있게 먹고 있어요.';$('pet-mood').textContent='간식을 맛있게 오물오물 먹어요';}
}
$('auto').addEventListener('click',()=>{const next=!state.auto;setRest(false);setAuto(next);if(next){startAutoWalk();toast('이어지는 산책길을 따라 새로운 풍경을 만나러 가요.');}state.target=null;});
$('rest').addEventListener('click',()=>{if(state.restPhase!=='idle')setRest(false);else beginBenchRest();});
$('petting').addEventListener('click',()=>{
  endPetDiscovery();
  endPlayground();
  stopGroundActions();
  endBagWater();
  if(cafeDrinking||snackFeeding)setRest(false);
  state.petting=6.5;setAuto(false);if(state.restPhase==='walking')setRest(false);state.target=null;
  $('pet-mood').textContent=state.pet==='dog'?'꼬리를 신나게 흔들어요':'기분 좋게 가르랑거려요';
  toast(state.pet==='dog'?`${state.name}가 꼬리를 살랑살랑 흔들어요 ♡`:`${state.name}가 기분 좋게 가르랑거려요 ♡`);
});
$('daylight').addEventListener('click',()=>{
  state.evening=!state.evening;$('daylight').setAttribute('aria-pressed',String(state.evening));$('daylight').querySelector('span').textContent=state.evening?'햇살 보기':'노을 보기';
  if(state.rest&&state.bench===sunsetBench)return updateSunsetHint();
  toast(state.evening?'따뜻한 노을이 공원에 내려앉아요.':'포근한 오후의 햇살이 돌아왔어요.');
});

// The chosen forest recording is bundled locally and plays only after a click.
const volumeSlider=$('sound-volume');
// Original continuous field recording with overlapping fades; no phrase gaps.
const natureLoop=createNatureSound('./audio-previews/forest-birds.ogg');
const loadNature=()=>natureLoop.load();
const applyNatureVolume=()=>natureLoop.volume(soundVolume);
const resumeNature=()=>natureLoop.resume();
const pauseNature=()=>natureLoop.pause();
const volumeKey='little-paw-park.nature-volume';
const soundDock=$('sound-dock');
let soundVolume=0,lastAudibleVolume=30,soundRequest=0,volumeDragging=false,volumeCloseTimer;
try{
  for(const key of [volumeKey+'.audible',volumeKey]){const saved=Number(localStorage.getItem(key));if(Number.isFinite(saved)&&saved>0){lastAudibleVolume=clamp(saved,1,100);break;}}
}catch{}
function updateSoundUI(){
  const on=state.sound&&soundVolume>0,button=$('sound');
  button.setAttribute('aria-pressed',String(on));
  button.setAttribute('aria-label',on?'자연 소리 끄기':'자연 소리 켜기');button.title=on?'자연 소리 끄기':'자연 소리 켜기';
  button.innerHTML=on?'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm4 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>':'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5Zm5 4 5 6m0-6-5 6"/></svg>';
  volumeSlider.value=String(on?soundVolume:0);volumeSlider.setAttribute('aria-valuetext',on?`${soundVolume}%`:'음소거');
}
async function setSoundVolume(value){
  const request=++soundRequest;
  soundVolume=clamp(Number(value)||0,0,100);state.sound=soundVolume>0;applyNatureVolume();
  if(soundVolume>0)lastAudibleVolume=soundVolume;
  try{localStorage.setItem(volumeKey,String(soundVolume));localStorage.setItem(volumeKey+'.audible',String(lastAudibleVolume));}catch{}
  updateSoundUI();
  if(!state.sound){pauseNature();return;}
  try{
    await loadNature();
    if(request!==soundRequest)return;
    applyNatureVolume();
    if(document.hidden)pauseNature();else await resumeNature();
  }catch{
    if(request!==soundRequest)return;
    state.sound=false;soundVolume=0;updateSoundUI();toast('새소리를 재생하지 못했어요. 소리 버튼을 다시 눌러 주세요.');
  }
}
function openVolume(){clearTimeout(volumeCloseTimer);closeBag();soundDock.classList.add('is-open');$('app').classList.add('volume-open');$('sound').setAttribute('aria-expanded','true');}
function closeVolume(){soundDock.classList.remove('is-open');$('app').classList.remove('volume-open');$('sound').setAttribute('aria-expanded','false');}
soundDock.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')openVolume();});
soundDock.addEventListener('pointerleave',()=>{volumeCloseTimer=setTimeout(()=>{if(!volumeDragging&&!volumeSlider.matches(':focus-visible'))closeVolume();},150);});
soundDock.addEventListener('focusin',openVolume);
soundDock.addEventListener('focusout',event=>{if(!soundDock.contains(event.relatedTarget))closeVolume();});
volumeSlider.addEventListener('pointerdown',()=>{volumeDragging=true;openVolume();});
document.addEventListener('pointerup',()=>{volumeDragging=false;if(!soundDock.matches(':hover')&&!volumeSlider.matches(':focus-visible'))closeVolume();});
document.addEventListener('pointercancel',()=>{volumeDragging=false;closeVolume();});
document.addEventListener('pointerdown',event=>{if(!soundDock.contains(event.target))closeVolume();});
volumeSlider.addEventListener('input',()=>setSoundVolume(volumeSlider.value));
$('sound').addEventListener('click',()=>{openVolume();setSoundVolume(state.sound?0:lastAudibleVolume);});
updateSoundUI();
document.addEventListener('visibilitychange',()=>{
  keys.clear();
  if(document.hidden)pauseNature();
  else if(state.sound&&natureLoop.buffer)resumeNature().catch(()=>{state.sound=false;updateSoundUI();});
});

const keys=new Set(),movementKeys=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'];
addEventListener('keydown',event=>{
  if($('stage-choice').open||boatRide.active()||event.target instanceof HTMLInputElement||!state.started||photos.active()||picnic.active()||$('cafe-dialog').open||$('snack-dialog').open||$('playground-booth').open||$('big-map').open||eventScene.busy())return;
  const key=event.key.toLowerCase();
  if(garden.active&&key==='escape'){garden.finish();return;}
  if(playground.active()&&key==='escape'){event.preventDefault();endPlayground();return;}
  if(petDiscovery&&key==='escape'){event.preventDefault();endPetDiscovery();return;}
  if(petDiscovery&&event.repeat&&movementKeys.includes(key)){event.preventDefault();return;}
  if(movementKeys.includes(key)){event.preventDefault();keys.add(key);setAuto(false);setRest(false);state.target=null;}
  if(event.code==='Space'&&event.target===renderer.domElement){event.preventDefault();$('rest').click();}
});
addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();touchMove.set(0,0);});
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
let drag=null,pinchDistance=0,playgroundPointer=null;
const cameraTouches=new Map();
function touchDistance(){const [a,b]=cameraTouches.values();return a&&b?a.distanceTo(b):0;}
function changeZoom(value){zoom=clamp(value,minWalkZoom,maxWalkZoom);}
function playgroundPoint(event){
  const rect=renderer.domElement.getBoundingClientRect();
  pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
  camera.updateMatrixWorld();
  raycaster.setFromCamera(pointer,camera);
  return raycaster.ray.intersectPlane(groundPlane,new THREE.Vector3());
}
renderer.domElement.addEventListener('pointerdown',event=>{
  if(boatRide.active()||event.button!==0)return;
  renderer.domElement.setPointerCapture(event.pointerId);
  if(playground.active()){
    if(playgroundPointer===null){
      playgroundPointer=event.pointerId;
      const point=playgroundPoint(event);
      if(point&&playground.active().cat)playground.aimCat(point);
    }
    return;
  }
  if(event.pointerType==='touch'){
    cameraTouches.set(event.pointerId,new THREE.Vector2(event.clientX,event.clientY));
    if(cameraTouches.size>=2){pinchDistance=touchDistance();drag=null;return;}
  }
  drag={x:event.clientX,y:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false};
});
renderer.domElement.addEventListener('pointermove',event=>{
  if(boatRide.active())return;
  if(playgroundPointer===event.pointerId){
    const point=playgroundPoint(event);
    if(point&&playground.active()?.cat)playground.aimCat(point);
    return;
  }
  const point=cameraTouches.get(event.pointerId);
  if(point){
    point.set(event.clientX,event.clientY);
    const distance=touchDistance();
    if(distance>0){if(pinchDistance>0)changeZoom(zoom*distance/pinchDistance);pinchDistance=distance;return;}
  }
  if(!drag)return;
  if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>5)drag.moved=true;
  if(drag.moved&&(state.bench?.backless||state.bench?.garden||cafeDrinking)&&state.restPhase!=='idle'&&state.restPhase!=='walking'){
    spectateYaw-=(event.clientX-drag.lastX)*.004;spectatePitch=clamp(spectatePitch+(event.clientY-drag.lastY)*.002,-.2,.4);
  }else if(drag.moved){cameraYaw-=(event.clientX-drag.lastX)*.004;cameraPitch=clamp(cameraPitch+(event.clientY-drag.lastY)*.002,.4,1.1);}
  drag.lastX=event.clientX;drag.lastY=event.clientY;
});
renderer.domElement.addEventListener('pointerup',event=>{
  if(boatRide.active()){drag=null;return;}
  if(playgroundPointer===event.pointerId){
    playgroundPointer=null;
    const point=playgroundPoint(event);
    if(point&&!playground.active()?.cat)throwPlaygroundBall(point);
    return;
  }
  cameraTouches.delete(event.pointerId);pinchDistance=0;
  if(drag&&!drag.moved&&state.started){
    const rect=renderer.domElement.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);const point=new THREE.Vector3();
    if(state.restPhase==='idle'&&!petDiscovery&&(nearbySculpture()||distanceTo(sculptureBench)<9)){
      const exhibit=garden.pick(raycaster);
      if(exhibit===sculptureBench){beginBenchRest(exhibit);drag=null;return;}
      if(exhibit&&nearbySculpture()){imitate(exhibit);drag=null;return;}
    }
    if(forestCafe.menuHits.some(hit=>hit.parent.visible&&raycaster.intersectObject(hit,false).length)){openCafeMenu();drag=null;return;}
    if(raycaster.intersectObject(forestCafe.basketHit,false).length){openSnackBasket();drag=null;return;}
    const mat=picnicSpots.find(spot=>raycaster.intersectObject(spot.folded,true).length);
    if(mat){
      if(matDistance(mat)<=picnicReach)openPicnic(mat);else walkToMat(mat);
      drag=null;return;
    }
    if(state.restPhase==='idle'){
      const hit=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-.65),point);
      const seat=hit&&stumps.find(b=>Math.hypot(hit.x-b.x,hit.z-b.z)<b.r+.24);
      if(seat){beginBenchRest(seat);drag=null;return;}
    }
    const deckHit=raycaster.intersectObjects(boards,false)[0];
    if(deckHit?point.copy(deckHit.point):raycaster.ray.intersectPlane(groundPlane,point)){
      if(!insidePark(point.x,point.z)||inPond(point.x,point.z)){toast('공원 안의 산책길을 골라 주세요.');}
      else{const open=nearestValid(point,validPosition);if(open)point.set(open.x,point.y,open.z);setAuto(false);setRest(false);state.target=point;marker.position.set(point.x,terrainHeight(point.x,point.z)+.14,point.z);marker.visible=true;}
    }
  }
  drag=null;
});
renderer.domElement.addEventListener('pointercancel',event=>{
  if(playgroundPointer===event.pointerId)playgroundPointer=null;
  cameraTouches.delete(event.pointerId);pinchDistance=0;drag=null;
});
// ?inspect: parkInspect(zoom, pitch, yaw) in the console brings the camera right up to the walker, for checking poses.
let inspectView=false;
if(new URLSearchParams(location.search).has('inspect'))window.parkInspect=(z=6,pitch=.25,yaw=cameraYaw)=>{inspectView=z>0;zoom=z||1;cameraPitch=z?pitch:.76;cameraYaw=yaw;resize();};
// Also for checking: the park's own objects, so a pose can be set up without walking there.
if(window.parkInspect)window.parkDebug={showScene:(breed,sceneId)=>eventScene.play(breed,sceneId),memory:()=>memory,state,person,scene,obstacles,parkLamps,pet:()=>petModel,walkToCafe,get zoom(){return zoom;},
  playground:playground.active,camera,nav:{validPosition,benches,cafeTables,places:()=>bigMapPlaces,go:(x,z)=>{stopForInteraction();state.target=new THREE.Vector3(x,0,z);},get target(){return state.target;}},get water(){return {elapsed:parkWaterElapsed,fill:parkWaterFill,drinking:parkDrinkAt!==null};}};
renderer.domElement.addEventListener('wheel',event=>{if(boatRide.active())return;event.preventDefault();changeZoom(zoom-event.deltaY*.0005);},{passive:false});
const touchMove=new THREE.Vector2();
const joystick=$('joystick'),knob=joystick.firstElementChild;
function joystickMove(event){const rect=joystick.getBoundingClientRect(),x=event.clientX-(rect.left+rect.width/2),y=event.clientY-(rect.top+rect.height/2),length=Math.max(30,Math.hypot(x,y));touchMove.set(x/length,-y/length);knob.style.transform=`translate(${x/length*28}px,${y/length*28}px)`;}
joystick.addEventListener('pointerdown',event=>{joystick.setPointerCapture(event.pointerId);joystickMove(event);setAuto(false);setRest(false);state.target=null;});
joystick.addEventListener('pointermove',event=>{if(joystick.hasPointerCapture(event.pointerId))joystickMove(event);});
['pointerup','pointercancel','lostpointercapture'].forEach(name=>joystick.addEventListener(name,()=>{touchMove.set(0,0);knob.style.transform='';}));

function inPond(x,z){return inWater(x,z);}
function validPosition(x,z){return insidePark(x,z)&&!inPond(x,z)&&!inCafeBuilding(x,z)&&!cafeFurnitureBlocked(x,z)&&!playgroundBlocked(x,z)&&!obstacles.some(o=>{
  if(o.bench){const dx=x-o.x,dz=z-o.z,c=Math.cos(o.bench.rotation),s=Math.sin(o.bench.rotation);return Math.abs(dx*c-dz*s)<(o.bench.sculpture?3.2:2.5)&&Math.abs(dx*s+dz*c)<.98;}
  return (x-o.x)**2+(z-o.z)**2<(o.r+.3)**2;
});}
const route=[];let blockedTime=0;
function planRoute(destination){
  const path=findPath(person.group.position,destination,validPosition);
  route.splice(0,route.length,...path.map(p=>new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z)));
  return route.length>0;
}
let plannedTarget=null;
// The friend's own way around whatever stands between it and its place beside the walker.
const petRoute=[],petRouteGoal=new THREE.Vector3();let petRouteAge=0;
// Its usual place may be inside a bench or behind a tree: take the closest open place around the walker.
function openSideFor(walker,goal){
  if(clearLine(walker,goal,validPosition))return;
  const usual=Math.atan2(goal.x-walker.x,goal.z-walker.z);
  for(const reach of [1.25,.9])for(const turn of [.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,Math.PI]){
    const x=walker.x+Math.sin(usual+turn)*reach,z=walker.z+Math.cos(usual+turn)*reach;
    if(clearLine(walker,{x,z},validPosition)){goal.x=x;goal.z=z;return;}
  }
}
const mapTrees=[...borderTrees,...birches,...islandTrees];
const courseLine=Array.from({length:100},(_,i)=>lakeCourse(i/100));
const minimap=$('minimap'),mapContext=minimap.getContext('2d');
const xs=boundary.map(p=>p.x),zs=boundary.map(p=>p.z);
const mapCenterX=(Math.min(...xs)+Math.max(...xs))/2,mapCenterZ=(Math.min(...zs)+Math.max(...zs))/2;
const mapScale=Math.min((minimap.width-10)/(Math.max(...xs)-Math.min(...xs)),(minimap.height-10)/(Math.max(...zs)-Math.min(...zs)));
minimap.title='지도를 누르면 그곳으로 걸어가요';minimap.style.cursor='pointer';
// On a phone the small map is too small to aim at: the whole card opens the large one.
// Browsers focus the first button of an opened dialog; show its ring only to keyboard users.
addEventListener('pointerdown',()=>document.documentElement.classList.add('pointer-input'),true);
addEventListener('keydown',()=>document.documentElement.classList.remove('pointer-input'),true);
const phoneMap=()=>innerWidth<=760;
minimap.parentElement.addEventListener('click',event=>{if(phoneMap()&&!event.target.closest('button'))openBigMap();});
minimap.addEventListener('click',event=>{
  if(!state.started||phoneMap())return;
  const rect=minimap.getBoundingClientRect(),x=((event.clientX-rect.left)/rect.width*minimap.width-minimap.width/2)/mapScale+mapCenterX,z=((event.clientY-rect.top)/rect.height*minimap.height-minimap.height/2)/mapScale+mapCenterZ;
  const mat=nearestMat(x,z);
  // Give the small canvas symbols a finger-sized hit area; nearby symbols share the midpoint.
  const hitRadius=(event.pointerType==='touch'?11:5)*minimap.width/(rect.width*mapScale);
  if(Math.hypot(mat.x-x,mat.z-z)<=hitRadius){walkToMat(mat);return;}
  const open=insidePark(x,z)&&!inPond(x,z)?nearestValid({x,z},validPosition):null;
  if(!open){toast('지도에서 산책길이나 빈 마당을 골라 주세요.');return;}
  setAuto(false);setRest(false);state.target=new THREE.Vector3(open.x,0,open.z);marker.position.set(open.x,terrainHeight(open.x,open.z)+.14,open.z);marker.visible=true;
});
// The minimap and the large map share one drawing; each passes its own canvas context and scale.
function drawMap(ctx=mapContext,scale=mapScale){
  const w=ctx.canvas.width,h=ctx.canvas.height;ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);ctx.scale(scale,scale);ctx.translate(-mapCenterX,-mapCenterZ);
  ctx.fillStyle='#e2e9d2';ctx.beginPath();boundary.forEach((p,i)=>i?ctx.lineTo(p.x,p.z):ctx.moveTo(p.x,p.z));ctx.closePath();ctx.fill();
  for(const h of [sunsetHill,companionHill,fountainSite]){
    ctx.fillStyle=h===sunsetHill?'#e1ca94':h===companionHill?'#b1c998':'#89c4c1';
    ctx.beginPath();ctx.arc(h.x,h.z,h.r,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#798b6c';ctx.fillRect(sculptureBench.x-3,sculptureBench.z-.55,6,1.1);
  for(const s of sculptures){ctx.beginPath();ctx.arc(s.x,s.z,s.r,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='#fff9e8';ctx.lineWidth=.6;ctx.beginPath();ctx.arc(fountainSite.x,fountainSite.z,2,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#fbf5df';ctx.lineCap='round';ctx.lineJoin='round';
  for(const {points,r} of roadBands){
    ctx.lineWidth=r*2;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.z):ctx.moveTo(p.x,p.z));ctx.stroke();
  }
  ctx.fillStyle='#add1c6';ctx.beginPath();ctx.ellipse(-7,-3,7,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#8fc2c2';ctx.beginPath();
  for(const polygon of [shore,island]){
    polygon.forEach(({x,z},i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();
  }
  ctx.fill('evenodd');
  if(ctx!==mapContext){
    ctx.save();ctx.strokeStyle='#387e7b';ctx.lineWidth=1.5/scale;
    ctx.setLineDash([4/scale,4/scale]);ctx.beginPath();
    courseLine.forEach(({x,z},i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.closePath();ctx.stroke();ctx.restore();
  }
  ctx.save();ctx.translate(bridge.x,bridge.z);ctx.rotate(-bridge.yaw);
  ctx.fillStyle='#b18657';ctx.fillRect(-bridge.half,0,2*bridge.half,bridge.length);
  ctx.fillStyle='#f9deb1';ctx.fillRect(-1.85,0,3.7,bridge.length);ctx.restore();
  ctx.fillStyle='#b18657';
  for(const d of woodenDecks)ctx.fillRect(d.x-d.hx,d.z-d.hz,d.hx*2,d.hz*2);
  if(ctx!==mapContext){
    ctx.fillStyle='#a3ab99';
    for(const {x,z,r} of stones){ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();}
  }
  ctx.fillStyle='#d1c4ce';ctx.beginPath();ctx.ellipse(10,-3,4.5,3.7,0,0,Math.PI*2);ctx.fill();
  for(const [x,z,size,variant] of mapTrees){
    ctx.fillStyle=variant?'#adc397':'#c0d19f';ctx.beginPath();ctx.arc(x,z,size*1.8,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#cb875f';ctx.fillRect(3.3,50,9.4,4.6);
  ctx.fillStyle='#916442';for(const b of stumps){ctx.beginPath();ctx.arc(b.x,b.z,.65,0,Math.PI*2);ctx.fill();}
  benches.forEach(b=>{ctx.save();ctx.translate(b.x,b.z);ctx.rotate(-b.rotation);ctx.fillStyle='#b79e7c';ctx.fillRect(-2.2,-.5,4.4,1);ctx.restore();});
  ctx.save();ctx.translate(cafeBuilding.x,cafeBuilding.z);ctx.rotate(-cafeBuilding.rotation);ctx.fillStyle='#8a9b70';ctx.fillRect(-2.8,-1.8,5.6,3.6);ctx.restore();ctx.fillStyle='#c4b18a';for(const t of cafeTables){ctx.beginPath();ctx.arc(t.x,t.z,1.25,0,Math.PI*2);ctx.fill();}for(const [x,z]of picnicTables)ctx.fillRect(x-1.3,z-.7,2.6,1.4);
  for(const spot of picnicSpots){
    ctx.fillStyle=spot.color;ctx.fillRect(spot.x-2.25,spot.z-1.65,4.5,3.3);
    ctx.strokeStyle='#847b70';ctx.lineWidth=.72;ctx.strokeRect(spot.x-2.25,spot.z-1.65,4.5,3.3);
    ctx.fillStyle='#fff5dc';ctx.fillRect(spot.x-1.3,spot.z-1.35,.65,2.7);
  }
  // The playground: a soft sand patch with a thin edge that stays about 1.2px wide on either map.
  ctx.save();ctx.translate(playgroundSite.x,playgroundSite.z);ctx.rotate(playgroundSite.angle);
  ctx.fillStyle='#e6dcb8';ctx.strokeStyle='#a99a6e';ctx.lineWidth=1.2/scale;ctx.beginPath();ctx.roundRect(-playgroundSite.rx,-playgroundSite.rz,playgroundSite.rx*2,playgroundSite.rz*2,2.4);ctx.fill();ctx.stroke();ctx.restore();
  // One dot stands for the walker and the pet together, on both maps.
  const p=person.group.position,phone=phoneMap(),small=phone&&ctx===mapContext;
  ctx.fillStyle='#fdfdf1';ctx.beginPath();ctx.arc(p.x,p.z,small?11:phone?3.2:2.4,0,6.28);ctx.fill();ctx.fillStyle=phone?'#cf5a2e':'#637e4e';ctx.beginPath();ctx.arc(p.x,p.z,small?7.6:phone?2.1:1.4,0,6.28);ctx.fill();ctx.restore();
}
const discoveries=[{id:'pond',x:-7,z:-3,r:10,name:'연꽃 연못',message:'물결을 바라보니 마음도 잔잔해져요.'},{id:'flowers',x:10,z:-3,r:6,name:'바람 꽃밭',message:'꽃향기에 친구도 잠깐 발걸음을 멈춰요.'},{id:'bench',x:9,z:10,r:3.7,name:'햇살 쉼터',message:'따뜻한 햇살 아래, 잠깐 쉬어갈까요?'},{id:'birch',...birchGrove,r:9,name:'자작나무 숲길',message:'하얀 나무 사이로 바람이 속삭여요.'},{id:'picnic',x:picnicZone.x,z:picnicZone.z,r:12,name:'만남의 광장',message:'나무로 둘러싸인 광장에서 잠깐 쉬어가요.'},{id:'sunset',...sunsetHill,r:10,name:'노을 언덕',message:'넓은 하늘과 따뜻한 노을이 반겨요.'},{id:'meadow',x:-30,z:20,r:9,name:'들꽃 오솔길',message:'구불구불한 길에서 작은 꽃을 만나요.'}];
discoveries.push({id:'lake',x:3,z:-30,r:13,name:'오리배 호수',message:'물 위를 둥둥 떠다니는 오리배를 만났어요.'},{id:'statue',...companionHill,r:10,name:'조각정원',message:'동상 곁에서 친구와 포즈를 따라 해 봐요.'},{id:'gazebo',x:-32,z:-23,r:6,name:'숲정자',message:'나무 그늘 아래 오래 머물러도 좋아요.'},{id:'fountain',...fountainSite,r:10,name:'물빛 분수',message:'정원의 작은 물방울이 반짝여요.'});
function checkDiscoveries(){
  const p=person.group.position;let location='초록 산책길';
  if(p.z>20)location='작은 숲의 입구';
  for(const d of discoveries){
    if(Math.hypot(p.x-d.x,p.z-d.z)<d.r||(d.id==='lake'&&(bridgeDeck(p.x,p.z)||insidePark(p.x,p.z,island)))){
      location=d.name;
      if(!state.discovered.has(d.id)&&state.started){const wasUnlocked=cafeUnlocked(state.discovered);state.discovered.add(d.id);tourDone=state.discovered.size>=discoveries.length;surprisedAt=animationTime;document.querySelector(`[data-place="${d.id}"]`)?.classList.add('visited');updateDiscoveryMarks();saveCafeProgress();$('discovery').textContent=d.message;toast(!wasUnlocked&&cafeUnlocked(state.discovered)?'장소 3곳 발견! 숲속 카페에서 한 잔 마실 수 있어요 ☕':`작은 발견 · ${d.name}에 도착했어요`);}
    }
  }
  if(Math.abs(p.x-32)<5&&Math.abs(p.z-60)<7)location='피크닉 정원';
  if(Math.hypot(p.x-cafeBuilding.x,p.z-cafeBuilding.z)<18)location='숲속 카페';
  if(bridgeDeck(p.x,p.z))location='구름다리';
  else if(insidePark(p.x,p.z,island))location='숲섬';
  if(insidePlayground(p.x,p.z)||Math.hypot(p.x-playgroundSigns.rent.x,p.z-playgroundSigns.rent.z)<7)location='반려동물 운동장';
  const mat=nearbyPicnicSpot();
  $('location').textContent=mat?.name??location;
}
// The large map: the minimap drawing at full size, with a real button for every place.
const bigMap=$('big-map'),bigMapCanvas=$('big-map-canvas'),bigMapContext=bigMapCanvas.getContext('2d');
const bigMapScale=Math.min((bigMapCanvas.width-24)/(Math.max(...xs)-Math.min(...xs)),(bigMapCanvas.height-24)/(Math.max(...zs)-Math.min(...zs)));
const placeLabels={pond:'연못',flowers:'꽃밭',bench:'쉼터',birch:'자작나무 숲',picnic:'소풍 무대',sunset:'노을 언덕',meadow:'들꽃길',lake:'오리배 호수',statue:'조각정원',gazebo:'숲정자',fountain:'분수'};
// Labels of places that sit close together lean away from each other.
const placeAnchors={'솔바람터':'left','숲섬 쉼터':'island-mat','숲섬':'down-right',lake:'lake',fountain:'up',birch:'left',gazebo:'right',sunset:'down',statue:'up',pond:'left',flowers:'flower','수국 뜰':'up-left','정원 잔디밭':'up','꽃그늘터':'right'};
function walkToPlace(x,z,reach,name){
  const here=person.group.position;
  if(Math.hypot(here.x-x,here.z-z)<reach*.7){toast(`지금 ${name}에 있어요.`);return;}
  stopForInteraction();
  const spots=[];
  for(const f of [0,.3,.5,.7])for(let i=0;i<(f?16:1);i++){
    const a=i/16*Math.PI*2,px=x+Math.cos(a)*reach*f,pz=z+Math.sin(a)*reach*f;
    if(validPosition(px,pz))spots.push(new THREE.Vector3(px,0,pz));
  }
  spots.sort((a,b)=>Math.hypot(a.x-here.x,a.z-here.z)-Math.hypot(b.x-here.x,b.z-here.z));
  const destination=spots.slice(0,8).find(spot=>planRoute(spot));
  if(!destination){toast(`${name}까지 길이 없어요. 조금 이동해 주세요.`);return;}
  state.target=plannedTarget=destination;
  marker.position.set(destination.x,terrainHeight(destination.x,destination.z)+.14,destination.z);marker.visible=true;
  const finalConsonant=(name.charCodeAt(name.length-1)-0xac00)%28;
  toast(name+(finalConsonant&&finalConsonant!==8?'으로':'로')+' 걸어가요.');
}
// Every place with something to do carries a small mark before its name.
const playMarks={statue:'📸',lake:'🦆',picnic:'🎵'};
const bigMapPlaces=[
  {kind:'facility',label:'🧺 피크닉 정원',name:'피크닉 정원',x:32,z:60,go:()=>walkToPlace(29,60,1,'피크닉 정원')},
  {kind:'spot',label:'구름다리',name:'구름다리',x:27,z:-30,go:()=>walkToPlace(26.5,-30.5,1.3,'구름다리')},
  {kind:'spot',label:'숲섬',name:'숲섬',x:16,z:-46,go:()=>walkToPlace(16,-46,2.5,'숲섬')},
  ...discoveries.map(d=>({id:d.id,kind:'place',play:d.id in playMarks,label:(playMarks[d.id]?playMarks[d.id]+' ':'')+placeLabels[d.id],name:d.id==='picnic'?'소풍 무대, 만남의 광장':d.name,x:d.x,z:d.id==='picnic'?50.5:d.z,go:()=>d.id==='statue'?walkToPlace(sculptureBench.x,sculptureBench.z+5.6,1.2,d.name):d.id==='sunset'?walkToPlace(d.x,d.z,3,d.name):d.id==='lake'?walkToPlace(lakeJetty.x,-22,1,'오리배 선착장'):d.id==='picnic'?walkToPlace(stageEntry.x,stageEntry.z-1.2,1.6,'소풍 무대'):walkToPlace(d.x,d.z,d.r,d.name)})),
  {kind:'facility',label:'☕ 숲속 카페',name:'숲속 카페',x:cafeBuilding.x,z:cafeBuilding.z,go:()=>walkToPlace(menuBoard.x,menuBoard.z,5,'숲속 카페')},
  {kind:'facility',label:'🐾 운동장',name:'반려동물 운동장',x:playgroundSite.x,z:playgroundSite.z,go:()=>walkToPlace(playgroundSigns.rent.x,playgroundSigns.rent.z,3.2,'운동장 장난감 대여소')},
  ...picnicSpots.map(spot=>({kind:'mat',label:spot.name,name:`${spot.name} 돗자리`,x:spot.x,z:spot.z,go:()=>walkToMat(spot)}))
];
const bigMapButtons=bigMapPlaces.map(place=>{
  const button=document.createElement('button');
  button.type='button';button.className='big-map-place';button.dataset.kind=place.kind;if(place.play||place.kind==='facility')button.dataset.play='';
  if(place.id)button.dataset.place=place.id;
  const anchor=placeAnchors[place.id??place.label];if(anchor)button.dataset.anchor=anchor;
  button.style.left=`${(((place.x-mapCenterX)*bigMapScale+bigMapCanvas.width/2)/bigMapCanvas.width*100).toFixed(2)}%`;
  button.style.top=`${(((place.z-mapCenterZ)*bigMapScale+bigMapCanvas.height/2)/bigMapCanvas.height*100).toFixed(2)}%`;
  button.addEventListener('click',()=>{bigMap.close();place.go();});
  $('big-map-places').append(button);
  return {place,button};
});
function updateDiscoveryMarks(){
  const count=state.discovered.size,total=discoveries.length;
  $('discovery-count').textContent=`${count} / ${total}`;$('discovery-count').setAttribute('aria-label',`발견한 장소 ${count}곳, 모두 ${total}곳`);
  $('big-map-count').textContent=`발견 ${count} / ${total}`;
  for(const {place,button} of bigMapButtons){
    if(place.kind!=='place'){button.textContent=place.label;button.setAttribute('aria-label',place.name);continue;}
    const found=state.discovered.has(place.id);
    button.classList.toggle('visited',found);
    button.textContent=found?`✓ ${place.label}`:place.label;
    button.setAttribute('aria-label',`${place.name}, ${found?'발견한 곳':'아직 못 간 곳'}`);
  }
}
updateDiscoveryMarks();
function openBigMap(){
  if(!state.started||document.querySelector('dialog[open]'))return;
  closeBag();closeVolume();keys.clear();touchMove.set(0,0);
  updateDiscoveryMarks();drawMap(bigMapContext,bigMapScale);bigMap.showModal();
  // On a phone the map is wider than the window, so it opens with the walker in view.
  const scroller=bigMap.querySelector('.big-map-scroll'),frame=scroller.firstElementChild,p=person.group.position;
  scroller.scrollLeft=((p.x-mapCenterX)*bigMapScale/bigMapCanvas.width+.5)*frame.offsetWidth-scroller.clientWidth/2;
  scroller.scrollTop=((p.z-mapCenterZ)*bigMapScale/bigMapCanvas.height+.5)*frame.offsetHeight-scroller.clientHeight/2;
}
$('map-label-toggle').addEventListener('click',()=>{
  const places=$('big-map-places');
  places.hidden=!places.hidden;
  $('map-label-toggle').textContent=places.hidden?'이름 보기':'이름 숨기기';
  $('big-map-hint').textContent=places.hidden?'산책로와 지형을 볼 수 있어요.':'장소 이름을 누르면 그곳으로 걸어가요.';
});
$('open-big-map').addEventListener('click',openBigMap);
$('big-map-close').addEventListener('click',()=>bigMap.close());
bigMap.addEventListener('click',event=>{if(event.target!==bigMap)return;const r=bigMap.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)bigMap.close();});
bigMap.addEventListener('close',()=>{keys.clear();touchMove.set(0,0);});
function saveCafeProgress(){
  try{localStorage.setItem(cafeKey,JSON.stringify({snacks:cafeSnacks}));}catch{toast('바구니 기록은 현재 산책 동안만 유지돼요.');}
  updateCafeMenu();updateSnackBasket();
}
function updateCafeMenu(){
  const unlocked=cafeUnlocked(state.discovered),count=state.discovered.size;
  $('cafe-count').textContent=`${Math.min(count,cafeGoal)} / ${cafeGoal}`;$('cafe-progress').value=Math.min(count,cafeGoal);
  $('cafe-mission-hint').textContent=unlocked?`카페가 열렸어요. 지금까지 ${count}곳 발견 · 이번 산책 동안 이용할 수 있어요.`:`${cafeGoal-count}곳만 더 발견하면 나를 위한 한 잔이 열려요.`;
  $('cafe-drink').disabled=!unlocked;$('cafe-drink').textContent=unlocked?'테라스에서 함께 마시기 ↗':'장소 3곳을 발견하면 마실 수 있어요';
  $('cafe-stamps').replaceChildren(...discoveries.map(d=>{const el=document.createElement('span');el.textContent=(state.discovered.has(d.id)?'✓ ':'◌ ')+d.name;el.classList.toggle('found',state.discovered.has(d.id));return el;}));
  forestCafe.setSnacks(cafeSnacks);
}
function closeCafe(){if($('cafe-dialog').open)$('cafe-dialog').close();}
function stopForInteraction(){setAuto(false);keys.clear();touchMove.set(0,0);setRest(false);state.petting=0;state.target=null;route.length=0;marker.visible=false;}
function openCafeMenu(){
  if(!state.started)return;
  if(distanceTo(cafeMenuAt(person.group.position))>=9){toast('메뉴판 가까이로 걸어가 보세요.');return;}
  stopForInteraction();updateCafeMenu();$('cafe-dialog').showModal();
}
$('cafe-board').addEventListener('click',openCafeMenu);
$('cafe-close').addEventListener('click',closeCafe);
$('cafe-dialog').addEventListener('click',event=>{if(event.target!==$('cafe-dialog'))return;const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeCafe();});
for(const id of ['cafe-dialog','snack-dialog'])$(id).addEventListener('close',()=>{keys.clear();touchMove.set(0,0);});
function walkToCafe(){
  if(!cafeUnlocked(state.discovered))return;
  stopForInteraction();
  const found=nearestReachableBench(person.group.position,cafeTables,validPosition,benchPoint);
  if(!found){toast('테이블까지 갈 수 없어요. 산책길로 조금 이동해 주세요.');return;}
  closeCafe();beginRestRoute(found.bench,found.approach,found.path);cafeTrip=true;
  forestCafe.setDrink(document.querySelector('input[name="drink"]:checked').value);
  $('rest-kicker').textContent='카페 테이블로 가는 중';$('rest-message').textContent='가까운 테이블에 한 잔을 준비했어요';$('rest-hint').textContent='친구와 함께 길을 따라 걸어가요.';
}
function beginRestRoute(seat,approach,path){
  keys.clear();touchMove.set(0,0);state.target=new THREE.Vector3(approach.x,0,approach.z);plannedTarget=state.target;
  route.splice(0,route.length,...path.map(p=>new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z)));marker.position.set(approach.x,.14,approach.z);marker.visible=true;
  state.bench=seat;state.restPhase='walking';$('rest').setAttribute('aria-pressed','true');$('rest').querySelector('span').textContent='이동 취소';$('rest-status').hidden=false;
}
$('cafe-drink').addEventListener('click',walkToCafe);
$('cafe-sip').addEventListener('click',()=>{if(cafeDrinking){state.petting=0;sipTime=4;toast('나도 한 모금, 친구도 찹찹 한 모금.');}});
function updateSnackBasket(){
  $('snack-stock').textContent=`바구니에 남은 간식 ${cafeSnacks}봉`;
  $('snack-feed').disabled=cafeSnacks===0;$('snack-feed').textContent=cafeSnacks?'간식 꺼내 친구에게 주기 ♡':'바구니가 비어 있어요';
  $('snack-share').disabled=cafeSnacks>=9;forestCafe.setSnacks(cafeSnacks);
}
function openSnackBasket(){
  if(!state.started||Math.hypot(person.group.position.x-snackBasket.x,person.group.position.z-snackBasket.z)>9)return;
  stopForInteraction();updateSnackBasket();$('snack-dialog').showModal();
}
$('snack-basket').addEventListener('click',openSnackBasket);
$('snack-close').addEventListener('click',()=>$('snack-dialog').close());
$('snack-share').addEventListener('click',()=>{if(cafeSnacks<9){cafeSnacks++;saveCafeProgress();updateSnackBasket();}});
$('snack-feed').addEventListener('click',()=>{
  if(!cafeSnacks)return;
  const approach=benchPoint(snackSpot,0,1.6),path=findPath(person.group.position,approach,validPosition);
  if(!path.length){toast('바구니 앞의 빈 공간으로 조금 이동해 주세요.');return;}
  $('snack-dialog').close();stopForInteraction();beginRestRoute(snackSpot,approach,path);snackTrip=true;
  $('rest-kicker').textContent='친구에게 간식을 건네러 가는 중';$('rest-message').textContent='나눔 바구니 앞에서 만나요';$('rest-hint').textContent='발견 미션과 관계없이 간식을 나눌 수 있어요.';
});
function nearbySculpture(){
  return state.started&&petModel.rigged&&!garden.active&&state.petting<=0?garden.nearby(person.group.position):null;
}
$('imitate').onclick=()=>imitate(nearbySculpture());
function imitate(site){
  if(!site||state.restPhase!=='idle'||petDiscovery)return;
  stopForInteraction();garden.start(site);
  toast(site.name+' · '+state.name+'의 포즈를 지켜봐요.');
}
function updateWorldInteractions(){
  const sculpture=nearbySculpture();
  const mat=nearbyPicnicSpot();
  const rentPoint=!loan&&distanceTo(rentSign)<=playgroundReach?rentSign:null;
  const seat=nearbySpectatorBench();
  const seatLabel=seat?.sculpture?'기념사진 벤치에 앉기':'앉기';
  if($('playground-sit').textContent!==seatLabel){$('playground-sit').textContent=seatLabel;delete promptSizes['playground-sit'];}
  const water=distanceTo(playgroundWater)<3.6?playgroundWater:null;
  const plaza=nearbyPlazaSeat();
  const prompts=[['imitate',sculpture,companionHill.height+2.67],['stage-start',distanceTo(stageEntry)<4.6?stageEntry:null,2.2],['plaza-sit',plaza,1.12],['board-boat',canBoard()?lakeJetty:null,1.45],['cafe-board',cafeMenuAt(person.group.position),2.7],['snack-basket',snackBasket,1.8],['picnic-spot',mat,.75],['playground-start',rentPoint,2.7],['playground-sit',seat,(seat?.sculpture?3.14:1.13)+(seat?.y??0)],['playground-water',water,1.06]];
  for(const [id,point,y] of prompts){
    if(!point){$(id).hidden=true;continue;}
    const el=$(id),near=Math.hypot(person.group.position.x-point.x,person.group.position.z-point.z)<9;
    const v=new THREE.Vector3(point.x,y,point.z).project(camera);
    // On narrow screens the board can sit outside the frame even at the counter.
    if(id==='cafe-board'&&near&&(Math.abs(v.x)>.68||Math.abs(v.y)>.78)){
      const counter=cafePoint(0,point===menuBoard?2:-2);
      v.set(counter.x,2.2,counter.z).project(camera);
      v.x=clamp(v.x,-.68,.68);v.y=clamp(v.y,-.45,.3);
    }
    el.hidden=!state.started||!!garden.active||!near||state.restPhase!=='idle'||petDiscovery||playground.active()||parkWaterElapsed!==null||playgroundTreatTime>0||$('cafe-dialog').open||$('snack-dialog').open||$('playground-booth').open||picnic.active()||Math.abs(v.x)>.9||Math.abs(v.y)>.9||v.z<-1||v.z>1;
    if(!el.hidden){
      const size=promptSizes[id]??=[el.offsetWidth,el.offsetHeight];
      const left=clamp((v.x+1)/2*innerWidth,size[0]/2+6,innerWidth-size[0]/2-6);
      let top=(1-v.y)/2*innerHeight;
      if(id==='playground-sit'&&sculpture){
        for(const [l,t,r,b] of coverRects){
          if(left+size[0]/2>l&&left-size[0]/2<r&&top>t&&top-size[1]-8<b)top=t-3;
        }
      }
      el.style.left=left+'px';el.style.top=top+'px';
      coverRects.push([left-size[0]/2,top-size[1]-8,left+size[0]/2,top]);
    }
  }
  hideCoveredLabels();
}
// A place name gives way while a prompt button or the walk panel sits on top of it.
const promptSizes={},coverRects=[],labelPoint=new THREE.Vector3(),overlays=[$('walk-panel'),document.querySelector('.map-card'),$('walk-controls')];
let panelRects=[],panelRectAge=0;
const pairCenterHeight=1.05;
let freeOffset=0,freeOffsetAge=0;
// How far (px) below the screen centre to place the pair: halfway to the middle of the space between the top cards and the walk tools.
function freeCenterOffset(){
  if(--freeOffsetAge<0){
    freeOffsetAge=45;
    const top=$('walk-panel').getBoundingClientRect().bottom,bottom=$('walk-controls').getBoundingClientRect().top;
    if(bottom>top)freeOffset=(top+bottom-innerHeight)/4;
  }
  return freeOffset;
}
addEventListener('resize',()=>{panelRectAge=freeOffsetAge=0;for(const id in promptSizes)delete promptSizes[id];});
function hideCoveredLabels(){
  if(--panelRectAge<0){
    panelRectAge=45;
    panelRects=overlays.filter(panel=>!panel.hidden&&(panel.checkVisibility?.({visibilityProperty:true,opacityProperty:true})??true))
      .map(panel=>panel.getBoundingClientRect()).filter(box=>box.width).map(box=>[box.left,box.top,box.right,box.bottom]);
  }
  coverRects.push(...panelRects);
  const unit=innerHeight/(camera.top-camera.bottom)*camera.zoom,gap=6;
  for(const label of worldLabels){
    if(label===petLabel||!label.visible)continue;
    labelPoint.copy(label.position).project(camera);
    const x=(labelPoint.x+1)/2*innerWidth,y=(1-labelPoint.y)/2*innerHeight;
    const halfWidth=label.scale.x*unit/2+gap,halfHeight=label.scale.y*unit/2+gap;
    if(coverRects.some(([left,top,right,bottom])=>x+halfWidth>left&&x-halfWidth<right&&y+halfHeight>top&&y-halfHeight<bottom))label.visible=false;
  }
  coverRects.length=0;
}
updateCafeMenu();updateSnackBasket();
function resize(){
  const aspect=innerWidth/innerHeight,view=state.started?(innerWidth<760?28:34):(innerWidth<760?65:82);
  camera.left=-view*aspect/2;camera.right=view*aspect/2;camera.top=view/2;camera.bottom=-view/2;camera.zoom=zoom;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);
}
addEventListener('resize',resize);resize();
const forward=new THREE.Vector3(),right=new THREE.Vector3(),velocity=new THREE.Vector3(),temp=new THREE.Vector3();
const boneAxis=new THREE.Vector3(0,1,0);
function setArmBone(bone,a,b,radius){
  const direction=b.clone().sub(a);bone.position.copy(a).add(b).multiplyScalar(.5);bone.scale.set(radius,direction.length(),radius);bone.quaternion.setFromUnitVectors(boneAxis,direction.normalize());
}
const handSide=new THREE.Vector3(),handThin=new THREE.Vector3(),handBasis=new THREE.Matrix4(),handTurn=new THREE.Quaternion(),flatHand=new THREE.Euler();
const gazeTarget=new THREE.Vector3();
let surprisedAt=-9;
function poseArms(walking,seated,t,dt,photoWrists=null,onSeat=seated,playWrist=null){
  const m=person.metrics;
  person.root.updateWorldMatrix(true,false);if(person.pose){
    // The walker looks at its companion whenever they are not walking somewhere, and always while stroking or feeding.
    // Face: a round-eyed moment at a new place, smiles and closed-eye laughs while stroking, a smile while sharing a snack.
    const sinceFind=t-surprisedAt;
    if(!photoWrists)person.face?.(state.petting>0?(state.petting%1.5<.55?'laugh':'happy'):snackFeeding&&snackTime>0?'happy':sinceFind<1.3?'surprise':sinceFind<3.4?'happy':'relaxed');
    const attentive=!photoWrists&&(!walking||state.petting>0||snackFeeding);
    person.pose(dt,{seated:onSeat,walking,gaze:attentive?petModel.head.getWorldPosition(gazeTarget):null,glance:!(state.petting>0||snackFeeding)});
  }
  const lap=m.lap(),cup=m.sip();
  petModel.head.updateWorldMatrix(true,false);
  const crown=petModel.head.localToWorld(new THREE.Vector3(Math.sin(t*5)*.055,.39,.03));crown.y+=.025;
  const localCrown=person.root.worldToLocal(crown);
  const ease=1-Math.exp(-dt*12);
  for(const arm of person.arms){
    const shoulder=m.shoulder(arm.side);
    // Resting arms hang almost straight and swing opposite the legs; a forward
    // swing lifts the hand a little. Seated, the hands rest on the lap.
    const swing=walking?armSwing(walkCycle,arm.side):0;
    const idle=seated?new THREE.Vector3(arm.side*lap[0],lap[1],lap[2]):new THREE.Vector3(arm.side*m.hang.x,m.hang.y+Math.max(0,swing)*m.hang.lift,walking?swing*m.hang.swing:.03);
    const active=state.petting>0&&arm.side===(seated&&state.bench.stump?state.bench.side:1);
    const feeding=((snackFeeding&&snackTime>0)||playgroundTreatTime>0)&&arm.side===1;
    const mouth=petModel.head.localToWorld(new THREE.Vector3(0,-.12,.48));
    const localMouth=person.root.worldToLocal(mouth);
    const sipping=cafeDrinking&&arm.side===-1;
    const sip=sipTime>0?Math.sin((4-sipTime)/4*Math.PI):0;
    const target=photoWrists?.[arm.side] ?? (arm.side===1?playWrist:null) ?? (feeding?localMouth:active?localCrown:sipping?new THREE.Vector3(...cup.from).lerp(temp.set(...cup.to),sip):idle);
    // A short-armed walker bends the knees to reach a head or a mouth that is too low.
    if((active||feeding)&&!photoWrists&&person.lower)person.lower(target.distanceTo(shoulder)-(m.upper+m.lower)*.96);
    const pose=solveArm(shoulder,arm.wrist.lerp(target,ease),arm.side,m.upper,m.lower);
    if(!person.rigged){setArmBone(arm.upper,shoulder,pose.elbow,.13);setArmBone(arm.fore,pose.elbow,pose.wrist,.115);}
    arm.elbow.position.copy(pose.elbow);arm.wrist.copy(pose.wrist);
    // The hand continues the forearm; while stroking or feeding it lies flat.
    const forearm=pose.wrist.clone().sub(pose.elbow).normalize(),flat=active||feeding;
    if(flat)handTurn.setFromEuler(flatHand.set(-.1,0,active?Math.sin(t*5)*.06:0));
    else{
      if(Math.abs(forearm.y)>.6)handThin.set(arm.side,0,0);else handThin.set(0,1,0);
      handThin.addScaledVector(forearm,-handThin.dot(forearm)).normalize();handSide.crossVectors(handThin,forearm);
      handTurn.setFromRotationMatrix(handBasis.makeBasis(handSide,handThin,forearm));
    }
    arm.hand.quaternion.slerp(handTurn,ease);
    arm.reach=THREE.MathUtils.lerp(arm.reach,flat?0:m.handReach,ease);
    arm.hand.position.copy(pose.wrist).addScaledVector(forearm,arm.reach);
  }
  person.sync?.();
}
let lastTime=performance.now(),lakeTime=0,animationTime=0,uiTime=0,walkCycle=0;
let petFollowing=false,petSpeed=0,petGait=0;
function seatLayout(){
  const bench=state.bench;
  if(bench.stump||bench.garden)return plazaSeat(bench);
  return {
    // The skinned walker's thighs are short: on a bench it sits nearer the front edge so its shins hang in front of the seat instead of inside it.
    person:benchPoint(bench,cafeDrinking?-1.85:bench.sculpture?-.6:-.85,person.rigged&&!cafeDrinking&&!snackFeeding?.30:.02,snackFeeding?-.3:.12),
    pet:benchPoint(bench,cafeDrinking?1.85:bench.sculpture?.55:state.petting>0?.4:.95,.05,snackFeeding?0:.92),
    personYaw:bench.rotation+(cafeDrinking?Math.PI/2:0),
    petYaw:bench.rotation-(cafeDrinking||snackFeeding||state.petting>0?Math.PI/2:0)
  };
}
const photos=setupWalkPhotos({
  renderer,scene,person,getPet:()=>petModel,state,getYaw:()=>cameraYaw,canStand:validPosition,
  prepare(){
    if(state.rest && state.bench){
      const seat=seatLayout();
      state.restPhase='seated';seatProgress=1;
      person.group.position.copy(seat.person);petModel.group.position.copy(seat.pet);
      person.group.rotation.y=seat.personYaw;petModel.group.rotation.y=seat.petYaw;
      return {...seat,bench:state.bench,backdropZ:state.bench.stump?53.9:0,maxDistance:state.bench.garden?7.4:0,sharedBench:!state.bench.stump&&!state.bench.garden&&!cafeDrinking&&!snackFeeding};
    }
    stopForInteraction();
    restBlend=0;
    heart.visible=false;
    checkDiscoveries();
    forestCafe.setPortrait(null,false);
    portraitOccluders.forEach(object=>{object.visible=true;});
    $('pet-mood').textContent='당신 곁에서 행복해요';
  },
  restore(){ resize(); },
  labels:worldLabels,poseArms,
  clearInput(){keys.clear();touchMove.set(0,0);knob.style.transform='';drag=null;}
});
const picnic=setupPicnic({
  renderer,scene,camera,person,getPet:()=>petModel,state,poseArms,labels:worldLabels,
  plantMeshes:[extraFlowers,extraStems,tuftMesh],box,ball,cylinder,reducedMotion,openAlbum:photos.openAlbum
});
function canBoard(){
  return distanceTo(lakeJetty)<4.2&&state.restPhase==='idle'&&!bagWater&&!petDiscovery&&
    !playground.active()&&parkWaterElapsed===null&&playgroundTreatTime<=0&&!eventScene.busy();
}
const flowers=[];
for(const bloom of blooms){
  if(bloom.y>.62&&flowers.every(p=>Math.hypot(p.x-bloom.x,p.z-bloom.z)>1.45))flowers.push(bloom);
  if(flowers.length===butterflies.length)break;
}
// A few taller, open flowers among the round buds.
const petals=new THREE.InstancedMesh(flowerGeo,mat('#ffffff'),blooms.length*7);
let petalCount=0;
for(const {x,y,z} of blooms){
  if(y<.57)continue;
  for(let i=0;i<7;i++){
    const leaf=i>=5,a=leaf?x+i*Math.PI:i*Math.PI*.4+x,r=leaf?.09:.148;
    dummy.position.set(x+r*Math.sin(a),leaf?y*(.42+.14*(i-5)):y+.018,z+r*Math.cos(a));
    dummy.scale.set(leaf?.062:.094,.045,leaf?.135:.114);dummy.rotation.set(leaf?-.41:-.22,a,0,'YXZ');dummy.updateMatrix();
    petals.setMatrixAt(petalCount,dummy.matrix);
    petals.setColorAt(petalCount++,new THREE.Color(leaf?'#87a269':y>.69?'#fff5da':'#f6d5cc'));
  }
}
petals.count=petalCount;petals.receiveShadow=true;scene.add(petals);
const reflections=lakeReflections(lakeSurface,islandCrowns,lanternSpots,reducedMotion);
const life=createParkLife({scene,ball,birches,crowns,tuftMesh,flowers,butterflies,reducedMotion,height:terrainHeight,
  clear:(x,z)=>insidePark(x,z)&&!onRoad(x,z,.56)&&!inWater(x,z)&&!protectPlaygroundPlanting(x,z)&&
    !reservedForExistingLandscape(x,z,3)&&!obstacles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.68)&&
    !parkLamps.some(({position:p})=>Math.hypot(x-p.x,z-p.z)<.9)
});
const ducks=createDuckFamily({scene,path:duckLoop,inLake,reducedMotion});
const boatRide=setupBoatRide({
  boat:rideBoat,surface:lakeSurface,arch,bridgeLamps,fits:boatFits,isEvening:()=>state.evening,sky:{sun,hemi},ducks,moored:duckBoats,jetty:lakeJetty,person,getPet:()=>petModel,getCompanion:togetherName,poseArms,renderer,scene,reducedMotion,
  onReturn(completed){
    renderer.domElement.focus({preventScroll:true});
    toast(completed?'호수를 한 바퀴 돌았어요.':'선착장에서 내렸어요.');
  }
});
$('board-boat').onclick=()=>{
  if(!canBoard()||document.querySelector('dialog[open]'))return;
  stopForInteraction();
  closeBag();
  drag=null;
  knob.style.transform='';
  heart.visible=false;
  treeFade.reset();
  worldLabels.forEach(label=>label.visible=false);
  boatRide.start();
};
const matDistance=(spot)=>Math.hypot(person.group.position.x-spot.x,person.group.position.z-spot.z);
function nearestMat(x,z){
  const distance=spot=>(spot.x-x)**2+(spot.z-z)**2;
  return picnicSpots.reduce((a,b)=>distance(a)<=distance(b)?a:b);
}
function nearbyPicnicSpot(){
  const closest=nearestMat(person.group.position.x,person.group.position.z);
  return matDistance(closest)<=picnicReach?closest:null;
}
function openPicnic(spot){
  if(!spot||!state.started||state.restPhase!=='idle'||matDistance(spot)>picnicReach||document.querySelector('dialog[open]'))return;
  stopForInteraction();
  heart.visible=false;
  picnic.open(spot);
}
$('picnic-spot').onclick=()=>openPicnic(nearbyPicnicSpot());

const playgroundHand=new THREE.Vector3(),playFocus=new THREE.Vector3(playgroundSite.x,.35,playgroundSite.z);
const playgroundControls=$('playground-controls'),playgroundHint=$('playground-hint'),boothDialog=$('playground-booth');
const playgroundPlay=$('playground-play'),playgroundStop=$('playground-stop');
const boothToys=[...boothDialog.querySelectorAll('[data-toy]')];
const loanNames={tennis:'테니스공',rubber:'고무공',mouse:'쥐 장난감 낚싯대',feather:'깃털 낚싯대'};
const rodToy=toy=>toy==='mouse'||toy==='feather';
const treatKey='little-paw-park.playground-treats.v1';
// A loan is returned automatically only after the walker has been inside the fence with it.
let loan=null,loanEntered=false,loanSince=0,treats=0,visitorLoading=false;
// A borrowed toy that is not carried into the field within this long goes back by itself.
const loanEntryLimit=60000;
try{treats=Math.max(0,Math.floor(Number(localStorage.getItem(treatKey))||0));}catch{}
const spectators=benches.filter(bench=>bench.backless);
const visitors=[];
let playView=0;
function distanceTo(point){
  const {x,z}=person.group.position;
  return Math.hypot(x-point.x,z-point.z);
}
const stageEntry={x:8,z:48.15};
$('stage-start').onclick=()=>{
  stopForInteraction();
  $('stage-choice').returnValue='';
  $('stage-choice').showModal();
};
$('stage-choice').querySelector('form').onsubmit=event=>{
  const mode=event.submitter?.value;
  if(mode!=='dance'&&mode!=='song')return;
  const route=findPath(person.group.position,stageEntry,validPosition);
  if(!route.length){toast('무대 계단 앞으로 조금 더 가까이 와 주세요.');return;}
  const stage={x:8,y:0,z:51,name:'소풍 무대',rotation:Math.PI,stage:true,dance:mode==='dance'};
  show.start();
  if(!eventScene.seen(state.style,'stage'))eventScene.prepare(state.style,'stage');
  $('petting').disabled=$('take-photo').disabled=true;
  beginRestRoute(stage,stageEntry,route);
  $('rest-kicker').textContent='무대로 가는 중';
  $('rest-message').textContent='친구와 공연을 준비해요';
  $('rest-hint').textContent='계단 앞에서 함께 올라가요.';
};
function nearbyPlazaSeat(){
  return [...stumps,...gardenSeats].reduce((best,b)=>distanceTo(b)<(best?distanceTo(best):3.8)?b:best,null);
}
$('plaza-sit').onclick=()=>{const b=nearbyPlazaSeat();if(b)beginBenchRest(b);};
function nearbySpectatorBench(){
  // Every bench in the park, not only the playground's: the same bubble as the stumps and the garden tables.
  // The photo bench is longer and stands back from its statues, so it answers from further away.
  return benches.reduce((nearest,bench)=>distanceTo(bench)<(bench.sculpture?5.2:3.5)&&(!nearest||distanceTo(bench)<distanceTo(nearest))?bench:nearest,null);
}
function stopGroundActions(){
  if(parkWaterElapsed!==null){
    parkWaterElapsed=parkDrinkAt=null;parkWaterRoute.length=0;
    grounds.setWater(parkWaterFill,false);$('pet-mood').textContent='당신 곁에서 행복해요';
  }
  if(playgroundTreatTime>0){playgroundTreatTime=0;forestCafe.heldTreat.visible=false;$('pet-mood').textContent='당신 곁에서 행복해요';}
}
function updateGroundWater(dt){
  if(parkWaterElapsed===null)return 0;
  parkWaterElapsed+=dt;
  const time=parkWaterElapsed;
  const pet=petModel.group.position,stand=grounds.petStand;
  if(parkDrinkAt===null&&time>=1.65&&Math.hypot(pet.x-stand.x,pet.z-stand.z)<.47)parkDrinkAt=time;
  const drinkingFor=parkDrinkAt===null?0:time-parkDrinkAt;
  parkWaterFill=time<1.6?clamp(time/1.6,0,1):1-clamp((drinkingFor-.55)/4,0,.55);
  grounds.setWater(parkWaterFill,time<1.6);
  if(drinkingFor>=4||(parkDrinkAt===null&&time>=9)){
    stopGroundActions();
    return 0;
  }
  if(parkDrinkAt===null)return 0;
  const active=petDrinkBlend(4-drinkingFor);
  if(active>.25)$('pet-mood').textContent='시원한 물을 마시고 있어요';
  return active;
}
function updateVisitors(t,dt){
  const nearby=state.started&&distanceTo(playgroundSite)<31;
  if(nearby&&!visitorLoading){
    visitorLoading=true;
    for(const [slot,key,x,z] of [[0,'dog:corgi',-40,-52],[1,'cat:tuxedo',-53,-50]])loadRiggedPet(key).then(()=>{
      const visitor=createRiggedPet(key);
      visitor.group.visible=false;visitor.group.position.set(x,terrainHeight(x,z),z);scene.add(visitor.group);
      visitor.visit={slot,cat:key.startsWith('cat:'),goal:null,wait:slot*1.5,round:null,from:null,speed:0,look:new THREE.Vector3()};
      visitors.push(visitor);
    }).catch(()=>{});
  }
  // Visitors wander the field. When a ball flies they turn, run part of the way and
  // stop short to watch; when the wand plays they gather round its tip at a distance.
  const play=playground.active(),round=play&&!play.cat?play.round:null;
  const friend=petModel.group.position,walker=person.group.position;
  visitors.forEach(visitor=>{
    visitor.group.visible=nearby;
    if(!nearby)return;
    const pos=visitor.group.position,v=visitor.visit;
    let goal=null,watch=null,speed=1.25;
    if(play?.cat&&play.gaze){
      v.mode='wand';
      const others=[walker,...visitors.filter(o=>o!==visitor&&o.visit.goal).map(o=>o.visit.goal)];
      goal=visitorWandSpot(pos,play.gaze,friend,v.slot,others);watch=play.gaze;speed=2.2;
    }else if(round){
      v.mode='ball';
      if(v.round!==round){v.round=round;v.from={x:pos.x,z:pos.z};}
      if(round.caughtAt===null){watch=round.target;if(round.elapsed>.42){goal=visitorBallSpot(v.from,round.target);speed=3.4;}}
      else watch=friend;
    }else{
      if(v.mode!=='wander'){v.mode='wander';v.goal=null;v.wait=.6+Math.random();}
      v.round=null;
      if(v.goal&&Math.hypot(v.goal.x-pos.x,v.goal.z-pos.z)<.15){v.goal=null;v.wait=1.5+Math.random()*3.5;}
      v.wait-=dt;
      if(!v.goal&&v.wait<=0)for(let tries=0;tries<12&&!v.goal;tries++){
        const {x,z}=fieldWorld(playgroundSite.x+(Math.random()*2-1)*(playgroundSite.rx-2.4),playgroundSite.z+(Math.random()*2-1)*(playgroundSite.rz-2.4));
        if(validPosition(x,z)&&Math.hypot(x-pos.x,z-pos.z)>3)v.goal={x,z};
      }
      goal=v.goal;
    }
    if(v.mode!=='wander')v.goal=goal;
    // The friend and the walker do not steer round visitors, so a visitor they come up to steps aside.
    for(const [other,room] of [[friend,1.2],[walker,1.1]]){
      const gap=Math.hypot(pos.x-other.x,pos.z-other.z);
      if(gap<room&&gap>1e-6){goal={x:pos.x+(pos.x-other.x)/gap*1.5,z:pos.z+(pos.z-other.z)/gap*1.5};speed=Math.max(speed,2.6);break;}
    }
    // The same way around obstacles as the friend uses, plus room for everyone on the field.
    const crowds=(x,z,cx,cz,room)=>{const d=Math.hypot(x-cx,z-cz);return d<room&&d<Math.hypot(pos.x-cx,pos.z-cz);};
    const free=(x,z)=>validPosition(x,z)&&insidePlayground(x,z,visitorRules.inset)&&!crowds(x,z,friend.x,friend.z,1.3)&&!crowds(x,z,walker.x,walker.z,1.2)&&
      !visitors.some(o=>o!==visitor&&crowds(x,z,o.group.position.x,o.group.position.z,visitorRules.spacing));
    const fromX=pos.x,fromZ=pos.z;
    if(goal){
      const dx=goal.x-pos.x,dz=goal.z-pos.z,distance=Math.hypot(dx,dz);
      if(distance>.12){
        const step=Math.min(distance,dt*speed),heading=Math.atan2(dx,dz);
        let moved=false;
        for(const turn of [0,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2]){
          const x=pos.x+Math.sin(heading+turn)*step,z=pos.z+Math.cos(heading+turn)*step;
          if(free(x,z)){pos.x=x;pos.z=z;moved=true;break;}
        }
        if(!moved&&v.mode==='wander')v.goal=null;
      }
    }
    pos.y=terrainHeight(pos.x,pos.z);
    const moved=Math.hypot(pos.x-fromX,pos.z-fromZ);
    v.speed=THREE.MathUtils.lerp(v.speed,dt>0?moved/dt:0,1-Math.exp(-dt*10));
    const face=moved>1e-4?Math.atan2(pos.x-fromX,pos.z-fromZ):watch?Math.atan2(watch.x-pos.x,watch.z-pos.z):null;
    if(face!==null){const r=visitor.group.rotation;r.y=THREE.MathUtils.lerp(r.y,face+Math.round((r.y-face)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*7));}
    if(watch)v.look.set(watch.x,Math.max(.45,watch.y??0),watch.z);
    const stride=Math.min(1,v.speed/1.4);
    visitor.animate(dt,{seated:Boolean(play?.cat)&&v.cat&&stride<.2,stride,speed:v.speed,reach:watch?v.look:null,reachBlend:watch?.5:0});
  });
}
function endPlayground(){
  if(!playground.active())return;
  const restoreFocus=playgroundControls.contains(document.activeElement);
  playground.stop();
  playgroundPointer=null;
  $('app').classList.remove('playing');
  playgroundControls.hidden=true;
  $('pet-mood').textContent='당신 곁에서 행복해요';
  if(restoreFocus)renderer.domElement.focus({preventScroll:true});
}
function throwPlaygroundBall(point){
  const play=playground.active();
  if(!play||play.cat||play.round)return;
  const result=playground.throwBall(point,person.group.position,petModel.group.position,clearGroundSegment);
  const hints={thrown:'친구가 공을 가져오는 중이에요.',outside:'울타리 안쪽 잔디를 눌러 주세요.','too-close':'조금 더 먼 곳을 눌러 주세요.',blocked:'친구가 달려갈 수 있는 빈 잔디를 골라 주세요.'};
  if(hints[result])playgroundHint.textContent=hints[result];
}
function goToPlaygroundEntry(){
  const destination=new THREE.Vector3(playgroundEntry.x,0,playgroundEntry.z);
  if(!planRoute(destination)){toast('운동장 입구 쪽으로 조금 더 가까이 와 주세요.');return false;}
  state.target=plannedTarget=destination;
  marker.position.set(destination.x,terrainHeight(destination.x,destination.z)+.14,destination.z);marker.visible=true;
  return true;
}
// Play starts wherever the walker stands inside the fence with a toy that suits the pet.
function startLoanPlay(){
  const cat=state.pet==='cat',p=person.group.position;
  if(!loan||rodToy(loan)!==cat||!insidePlayground(p.x,p.z,.3)||playground.active())return;
  stopForInteraction();
  playground.start(cat,petModel.group.position,loan,p,person.group.rotation.y);
  person.group.rotation.y=playground.active().yaw;
  $('app').classList.add('playing');$('app').classList.remove('play-ready');
  playgroundControls.hidden=false;playgroundPlay.hidden=true;playgroundHint.hidden=playgroundStop.hidden=false;
  playgroundHint.textContent=cat?'잔디 위를 끌어 낚싯대를 움직여요.':'공을 던질 잔디를 누르세요.';
  $('pet-mood').textContent=cat?'장난감을 바라봐요':'공을 기다려요';
  playgroundStop.focus({preventScroll:true});
}
function setLoan(toy){
  loan=toy;loanEntered=false;loanSince=performance.now();
  const badge=$('companion-loan');
  if(badge){badge.hidden=!toy;badge.textContent=toy?`${loanNames[toy]} 대여 중`:'';}
}
function returnLoan(message,treat=true){
  if(!loan)return;
  endPlayground();
  setLoan(null);
  if(treat){treats++;savePlaygroundTreats();updateBag();}
  toast(message);
}
// Runs every frame: returns the toy when the walker leaves the fence (after having been
// inside with it), when the pet changed species, or (without a treat) when the toy was
// never carried in within loanEntryLimit, and offers "놀이 시작" inside the fence.
function updatePlaygroundLoan(){
  const p=person.group.position;
  if(loan&&state.started&&rodToy(loan)!==(state.pet==='cat'))returnLoan('친구가 바뀌어 빌린 장난감을 반납했어요. 간식 한 봉을 가방에 넣었어요.');
  else if(loan&&insidePlayground(p.x,p.z))loanEntered=true;
  else if(loan&&loanEntered)returnLoan('운동장을 나서며 장난감을 반납했어요. 간식 한 봉을 가방에 넣었어요.');
  else if(loan&&!boothDialog.open&&performance.now()-loanSince>loanEntryLimit)returnLoan('운동장에 들어가지 않아 빌린 장난감을 대여소에 돌려놓았어요.',false);
  if(playground.active())return;
  const ready=Boolean(loan)&&state.started&&insidePlayground(p.x,p.z,.3)&&state.restPhase==='idle'&&!petDiscovery&&
    parkWaterElapsed===null&&!bagWater&&playgroundTreatTime===0&&!picnic.active()&&!document.querySelector('dialog[open]');
  if(playgroundControls.hidden!==ready)return;
  if(!ready&&playgroundControls.contains(document.activeElement))renderer.domElement.focus({preventScroll:true});
  playgroundControls.hidden=playgroundPlay.hidden=!ready;
  playgroundHint.hidden=playgroundStop.hidden=ready;
  $('app').classList.toggle('play-ready',ready);
}
function renderBooth(){
  const cat=state.pet==='cat';
  $('playground-how').textContent=`${cat?'낚싯대를':'공을'} 빌려 운동장 안 어디서든 놀 수 있어요. 문을 나서면 자동으로 반납돼요. 빌리고 1분 안에 들어가지 않아도 반납돼요.`;
  for(const button of boothToys)button.hidden=rodToy(button.dataset.toy)!==cat;
}
function savePlaygroundTreats(){try{localStorage.setItem(treatKey,String(treats));}catch{}}
$('playground-start').onclick=()=>{
  if(!state.started||loan||distanceTo(rentSign)>playgroundReach||state.restPhase!=='idle'||petDiscovery||playground.active()||boothDialog.open)return;
  stopForInteraction();renderBooth();boothDialog.showModal();
};
for(const button of boothToys)button.onclick=()=>{
  if(loan||rodToy(button.dataset.toy)!==(state.pet==='cat'))return;
  setLoan(button.dataset.toy);
  boothDialog.close();
  toast("빌린 장난감을 들고 운동장 안에서 '놀이 시작'을 눌러요.");
};
$('playground-booth-close').onclick=()=>boothDialog.close();
playgroundPlay.onclick=()=>startLoanPlay();
$('playground-sit').onclick=()=>{const bench=nearbySpectatorBench();if(bench)beginBenchRest(bench);};
$('playground-water').onclick=()=>{
  if(distanceTo(playgroundWater)>3.6||parkWaterElapsed!==null)return;
  const pet=petModel.group.position;
  let approachStart=pet;
  if(!validPosition(pet.x,pet.z)){
    // A pet leaving a seat can briefly be in a bench's footprint.
    const nearby=[];
    for(const radius of [.45,.85,1.25,1.65])for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      nearby.push(new THREE.Vector3(pet.x+Math.cos(angle)*radius,0,pet.z+Math.sin(angle)*radius));
    }
    approachStart=nearby.find(point=>validPosition(point.x,point.z))??pet;
  }
  const routeToWater=validPosition(approachStart.x,approachStart.z)?findPath(approachStart,grounds.petStand,validPosition):[];
  if(!routeToWater.length){toast('친구가 수돗가 가까이 올 수 있게 조금 이동해 주세요.');return;}
  stopForInteraction();parkWaterElapsed=0;parkDrinkAt=null;
  if(approachStart!==pet)pet.copy(approachStart);
  parkWaterRoute.push(...routeToWater.map(p=>new THREE.Vector3(p.x,terrainHeight(p.x,p.z),p.z)));
  toast('수돗물을 그릇에 채워요.');
};
playgroundStop.onclick=()=>{endPlayground();toast('놀이를 마쳤어요. 자리를 옮겨 다시 놀이 시작을 눌러도 돼요.');};

// Tapping a distant blanket is an ordinary walk to that spot.
function walkToMat(spot){
  stopForInteraction();
  const found=findPicnicRoute(person.group.position,[spot],validPosition);
  if(!found){toast('돗자리 옆 산책길로 조금 더 가까이 와 주세요.');return;}
  state.target=new THREE.Vector3(found.approach.x,0,found.approach.z);
  plannedTarget=state.target;
  route.splice(0,route.length,...found.path.map(p=>new THREE.Vector3(p.x,0,p.z)));
  marker.position.set(state.target.x,.14,state.target.z);marker.visible=true;
  const finalConsonant=(spot.name.charCodeAt(spot.name.length-1)-0xac00)%28;
  toast(spot.name+(finalConsonant&&finalConsonant!==8?'으로':'로')+' 걸어가요.');
}

// The bag in the top bar: water and playground treats can be shared anywhere on the walk.
const bagDock=$('bag-dock'),bagMenu=$('bag-menu'),bagButton=$('open-bag');
function updateBag(){
  $('bag-treat').disabled=!treats;
  $('bag-treat-label').textContent=`간식 주기 (${treats}봉)`;
  $('bag-treat-note').textContent=treats?'친구에게 한 봉 건네요':'운동장에서 장난감을 반납하면 받아요';
}
function openBag(){
  closeVolume();updateBag();
  bagMenu.hidden=false;bagButton.setAttribute('aria-expanded','true');$('app').classList.add('bag-open');
}
function closeBag(restoreFocus=false){
  if(bagMenu.hidden)return;
  bagMenu.hidden=true;bagButton.setAttribute('aria-expanded','false');$('app').classList.remove('bag-open');
  if(restoreFocus)bagButton.focus({preventScroll:true});
}
bagButton.addEventListener('click',()=>{if(bagMenu.hidden)openBag();else closeBag();});
document.addEventListener('pointerdown',event=>{if(!bagDock.contains(event.target))closeBag();});
bagDock.addEventListener('focusout',event=>{if(event.relatedTarget&&!bagDock.contains(event.relatedTarget))closeBag();});
bagDock.addEventListener('keydown',event=>{if(event.key==='Escape'&&!bagMenu.hidden){event.preventDefault();event.stopPropagation();closeBag(true);}});
function bagBlocked(){
  if(!state.started)return '산책을 시작하면 가방을 쓸 수 있어요.';
  if(document.querySelector('dialog[open]')||photos.active()||picnic.active())return '지금 하던 일을 마친 뒤에 꺼내 주세요.';
  if(state.restPhase!=='idle')return '쉬러 가거나 앉아 있는 동안에는 꺼낼 수 없어요.';
  if(playground.active())return '놀이를 마친 뒤에 꺼내 주세요.';
  if(petDiscovery)return `${state.name}가 무언가에 푹 빠져 있어요. 잠시 뒤에 꺼내 주세요.`;
  if(bagWater||parkWaterElapsed!==null)return `${state.name}가 물을 마시는 중이에요.`;
  if(playgroundTreatTime>0||snackFeeding)return `${state.name}가 간식을 먹는 중이에요.`;
  return null;
}
$('bag-treat').addEventListener('click',()=>{
  const blocked=bagBlocked();
  closeBag(true);
  if(blocked){toast(blocked);return;}
  if(!treats)return;
  if(person.group.position.distanceTo(petModel.group.position)>2.7){toast('친구가 가까이 오면 간식을 줄 수 있어요.');return;}
  stopForInteraction();
  treats--;savePlaygroundTreats();playgroundTreatTime=3.2;
  $('pet-mood').textContent='가방에서 꺼낸 간식을 먹어요';
  updateBag();
});
// A folding silicone bowl, made once and reused.
function makeBagBowl(){
  const g=new THREE.Group();scene.add(g);
  cylinder('#6f8f80',[0,.015,0],[.25,.03,.25],g);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(.31,.25,.12,24,1,true),mat('#8aa99a',{side:THREE.DoubleSide}));
  wall.position.y=.08;wall.castShadow=true;g.add(wall);
  for(const [y,r,tube,color] of [[.055,.276,.01,'#789a89'],[.1,.296,.01,'#789a89'],[.14,.31,.02,'#a9c3b5']]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(r,tube,6,28),mat(color));
    ring.rotation.x=-Math.PI/2;ring.position.y=y;g.add(ring);
  }
  g.userData.water=cylinder('#90bfca',[0,.06,0],[.27,.012,.27],g,false);
  return g;
}
$('bag-water').addEventListener('click',()=>{
  const blocked=bagBlocked();
  closeBag(true);
  if(blocked){toast(blocked);return;}
  const p=person.group.position,pet=petModel.group.position;
  // The bowl goes down in front of the walker; the friend drinks from the far side, facing back.
  for(const turn of [0,.6,-.6,1.2,-1.2]){
    const face=person.group.rotation.y+turn,fx=Math.sin(face),fz=Math.cos(face);
    const bowl=new THREE.Vector3(p.x+fx*.95,0,p.z+fz*.95),stand=new THREE.Vector3(bowl.x+fx*.8,0,bowl.z+fz*.8);
    if(!validPosition(bowl.x,bowl.z)||!validPosition(stand.x,stand.z))continue;
    const path=validPosition(pet.x,pet.z)?findPath(pet,stand,validPosition):[stand];
    if(!path.length)continue;
    stopForInteraction();
    bagBowl??=makeBagBowl();
    const ground=terrainHeight(bowl.x,bowl.z);
    bagBowl.position.set(bowl.x,ground,bowl.z);bagBowl.scale.setScalar(.001);bagBowl.visible=true;bagBowl.userData.water.visible=false;
    bagWater={elapsed:0,drinkAt:null,face,stand,surface:new THREE.Vector3(bowl.x,ground,bowl.z),route:path.map(q=>new THREE.Vector3(q.x,terrainHeight(q.x,q.z),q.z))};
    $('pet-mood').textContent='물그릇을 기다려요';
    toast('가방에서 접이식 그릇을 꺼내 물을 따라요.');
    return;
  }
  toast('그릇을 놓을 빈자리가 없어요. 산책길로 조금 이동해 주세요.');
});
function updateBagWater(dt){
  if(!bagWater)return 0;
  const w=bagWater,pet=petModel.group.position;
  w.elapsed+=dt;
  if(w.drinkAt===null&&w.elapsed>=1.2&&Math.hypot(pet.x-w.stand.x,pet.z-w.stand.z)<.47)w.drinkAt=w.elapsed;
  const drinkingFor=w.drinkAt===null?0:w.elapsed-w.drinkAt;
  if(drinkingFor>=4.6||(w.drinkAt===null&&w.elapsed>=9)){endBagWater();return 0;}
  const size=clamp(w.elapsed/.45,0,1)*(1-clamp((drinkingFor-4)/.5,0,1));
  bagBowl.scale.setScalar(Math.max(.001,size));
  const fill=clamp((w.elapsed-.5)/.7,0,1)*(1-clamp((drinkingFor-.55)/4,0,.55));
  const water=bagBowl.userData.water,level=.035+.075*fill,radius=.24+(level-.02)/.12*.06;
  water.visible=fill>0;water.position.y=level;water.scale.set(radius,.012,radius);
  w.surface.y=bagBowl.position.y+(level+.006)*size;
  if(w.drinkAt===null)return 0;
  const active=petDrinkBlend(4-drinkingFor);
  if(active>.25)$('pet-mood').textContent='시원한 물을 마시고 있어요';
  return active;
}
function endBagWater(){
  if(!bagWater)return;
  bagWater=null;bagBowl.visible=false;
  $('pet-mood').textContent='당신 곁에서 행복해요';
}
updateBag();

const discoveryAreas=[[-7,-58,6],[-29,-23,7],[10,-10,7]];
const discoveryButterfly=makeButterfly('#e49740');
discoveryButterfly.l.position.x=-.13;
discoveryButterfly.r.position.x=.13;
ball('#79532e',[0,0,.01],[.032,.035,.15],discoveryButterfly.g,false);
discoveryButterfly.g.scale.setScalar(1.35);
discoveryButterfly.g.visible=false;
const discoveryMark=$('pet-discovery-mark');
const discoveryProjection=new THREE.Vector3();
const alertDuration=.85,dogSniffStart=2.35,dogReturn=4.45,dogEnd=6.05,catEnd=4.35;
let petDiscovery=null,discoveryView=0,walkTime=0;
let lastDiscoveryArea=null,areaDiscoveryPending=false,areaReadyAt=10;
let timedDiscoveryAt=70+Math.random()*40;
// The event picture opens once the friend has settled toward the leaves or the butterfly.
const discoverySceneAt={sniff:1.8,butterfly:1.4};
const eventScene=createEventScene({reducedMotion,getName:()=>state.name,
  breedName:id=>[...petStyles.dog,...petStyles.cat].find(style=>style.id===id)?.name??id,
  canOpen:()=>state.started&&!document.querySelector('dialog[open]')&&!photos.active()&&!picnic.active()&&!playground.active()&&state.restPhase==='idle'&&!state.rest});
function updateDiscoveryScene(){
  const discovery=petDiscovery;
  if(!discovery){eventScene.setReplay(null);return;}
  if(!discovery.sceneAsked&&discovery.elapsed>=discoverySceneAt[discovery.sceneId]){
    discovery.sceneAsked=true;
    eventScene.autoPlay(discovery.breed,discovery.sceneId,()=>petDiscovery===discovery).then(opened=>{discovery.sceneShown=opened;});
  }
  eventScene.setReplay(discovery.sceneShown?null:discovery);
}

// Memory scenes follow what the walker does: the first hello, the first game,
// a sunset on a bench, the whole park found. Each shows once per friend.
let memoryClock=0,fetchedBall=false,wandTime=0,sunsetTime=0,tourDone=false;
// Walk counts, steps and the last visit are kept per friend for the scenes that build up.
const MEMORY_KEY='little-paw-park.memories.v1',LONG_AWAY_DAYS=3,PAL_WALKS=5,STEP_GOAL=1000;
const memory={walks:{},steps:{},lastVisit:0};
try{const saved=JSON.parse(localStorage.getItem(MEMORY_KEY));
  if(saved&&typeof saved==='object'){if(saved.walks&&typeof saved.walks==='object')memory.walks=saved.walks;if(saved.steps&&typeof saved.steps==='object')memory.steps=saved.steps;if(Number.isFinite(saved.lastVisit))memory.lastVisit=saved.lastVisit;}
}catch{/* a broken record starts again from nothing */}
const saveMemory=()=>{try{localStorage.setItem(MEMORY_KEY,JSON.stringify(memory));}catch{/* storage unavailable: counts last for this visit only */}};
let stepBase=0,stepStart=0,stepSeen=0,stepSaved=0,shadowTime=0,longAway=false,metBefore=false;
function beginMemoryWalk(){
  const breed=state.style,now=Date.now();
  memoryClock=0;sunsetTime=0;fetchedBall=false;tourDone=false;shadowTime=0;
  metBefore=eventScene.seen(breed,'meet');
  longAway=memory.lastVisit>0&&now-memory.lastVisit>=LONG_AWAY_DAYS*864e5;
  memory.walks[breed]=(Number(memory.walks[breed])||0)+1;memory.lastVisit=now;
  stepBase=Number(memory.steps[breed])||0;stepStart=stepSeen=state.steps;stepSaved=0;
  saveMemory();
}
// The wand scene waits for a moment when no finger or button is held, so a drag in progress is not cut off.
let pointersHeld=0,pointerFreeAt=0;
addEventListener('pointerdown',()=>{pointersHeld++;},true);
for(const type of ['pointerup','pointercancel'])addEventListener(type,()=>{pointersHeld=Math.max(0,pointersHeld-1);pointerFreeAt=performance.now();},true);
addEventListener('blur',()=>{pointersHeld=0;});
const handsFree=()=>pointersHeld===0&&performance.now()-pointerFreeAt>350;
const memoryOpen=()=>state.started&&!document.querySelector('dialog[open]')&&!photos.active()&&!picnic.active();
function updateMemoryScenes(dt){
  if(!state.started)return;
  memoryClock+=dt;
  wandTime=playground.active()?.cat?wandTime+dt:0;
  sunsetTime=watchingSunset(state,sunsetBench)?sunsetTime+dt:0;
  const breed=state.style,walked=stepBase+state.steps-stepStart;
  if(state.steps>stepSeen&&state.evening&&!state.rest)shadowTime+=dt;
  stepSeen=state.steps;
  if(memoryClock-stepSaved>5){stepSaved=memoryClock;memory.steps[breed]=Math.floor(walked);saveMemory();}
  if(eventScene.busy()||garden.active||petDiscovery||state.bench?.stage)return;
  if(memoryClock>1.2){eventScene.autoPlay(breed,'meet');if(longAway&&metBefore)eventScene.autoPlay(breed,'back');}
  if(memoryClock>12&&eventScene.count('meet')>=12&&eventScene.count('all')===0)eventScene.autoPlay(breed,'all');
  if(memoryClock>20&&memory.walks[breed]>=PAL_WALKS)eventScene.autoPlay(breed,'pal');
  // Counted like the step number on screen, so the scene never comes before the counter reads 1,000.
  if(state.steps-stepStart>=STEP_GOAL)eventScene.autoPlay(breed,'steps');
  if(shadowTime>6)eventScene.autoPlay(breed,'shadow');
  if(fetchedBall)eventScene.autoPlay(breed,'fetch',undefined,memoryOpen);
  if(wandTime>4&&handsFree())eventScene.autoPlay(breed,'wand',undefined,()=>memoryOpen()&&handsFree());
  if(sunsetTime>=4)eventScene.autoPlay(breed,'sunset',()=>watchingSunset(state,sunsetBench),memoryOpen);
  if(tourDone)eventScene.autoPlay(breed,'tour');
}

function endPetDiscovery(){
  if(!petDiscovery)return;
  petDiscovery=null;
  eventScene.setReplay(null);
  discoveryMark.hidden=true;
  discoveryButterfly.g.visible=false;
  $('pet-discovery-status').textContent='';
}

function clearGroundSegment(from,to){
  for(let i=1;i<=12;i++){
    const f=i/12;
    if(!validPosition(THREE.MathUtils.lerp(from.x,to.x,f),THREE.MathUtils.lerp(from.z,to.z,f)))return false;
  }
  return true;
}

function tryPetDiscovery(position,dt){
  walkTime+=dt;
  const area=discoveryAreas.find(([x,z,radius])=>Math.hypot(position.x-x,position.z-z)<radius);
  if(area!==lastDiscoveryArea){
    lastDiscoveryArea=area;
    areaDiscoveryPending=Boolean(area)&&walkTime>=areaReadyAt&&Math.random()<.75;
  }
  if(!areaDiscoveryPending&&walkTime<timedDiscoveryAt)return;

  const home=petModel.group.position.clone();
  if(Math.hypot(home.x-position.x,home.z-position.z)>2.7||!validPosition(home.x,home.z))return;
  const cat=state.pet==='cat';
  // Put the cat on the open side of the walker in the current view.
  const screenRight=new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));
  const side=home.clone().sub(position).dot(screenRight);
  const heading=cat?cameraYaw:Math.atan2(velocity.x,velocity.z);
  const turn=side>=0?Math.PI/2:-Math.PI/2;
  for(const offset of cat?[turn,-turn]:[.38,-.38,0]){
    const direction=heading+offset;
    const front=new THREE.Vector3(Math.sin(direction),0,Math.cos(direction));
    const watchFrom=home.clone();
    if(cat){
      const currentSeparation=home.clone().sub(position).dot(front);
      const step=Math.max(0,1.5-currentSeparation);
      if(step>1.8)continue;
      watchFrom.addScaledVector(front,step);
      if(!clearGroundSegment(home,watchFrom))continue;
      watchFrom.y=terrainHeight(watchFrom.x,watchFrom.z);
    }
    const target=watchFrom.clone().addScaledVector(front,cat?1.45:3.6);
    if(!clearGroundSegment(watchFrom,target))continue;
    petDiscovery={cat,home,watchFrom,target,direction,elapsed:0,breed:state.style,sceneId:discoverySceneId(cat)};
    eventScene.prepare(state.style,petDiscovery.sceneId);
    areaDiscoveryPending=false;
    areaReadyAt=walkTime+45+Math.random()*25;
    timedDiscoveryAt=walkTime+70+Math.random()*40;
    $('pet-discovery-status').textContent=cat?`${state.name}의 눈길이 나비를 따라가요.`:`${state.name}의 발걸음이 길가의 냄새를 따라가요.`;
    return;
  }
}

function updateDiscoveryButterfly(discovery){
  const {elapsed,watchFrom,target,direction}=discovery;
  const time=Math.max(0,elapsed-alertDuration);
  const depart=clamp((elapsed-3.45)/.9,0,1);
  const drift=(!reducedMotion?Math.sin(time*2.2)*.19:0)+depart*1.15;
  discoveryButterfly.g.visible=elapsed>=alertDuration*.55;
  discoveryButterfly.g.position.set(target.x+Math.sin(direction)*drift,
    watchFrom.y+1.35+(!reducedMotion?Math.sin(time*3)*.16:0)+depart*.72,
    target.z+Math.cos(direction)*drift);
  discoveryButterfly.g.rotation.y=direction;
  const flap=reducedMotion ? .32 : Math.sin(time*18)*.85;
  discoveryButterfly.l.rotation.z=flap;
  discoveryButterfly.r.rotation.z=-flap;
}

if(window.parkDebug){
  Object.defineProperty(window.parkDebug,'discovery',{get:()=>petDiscovery});
  // The next step taken on the trail starts a "!" discovery.
  window.parkDebug.discoverSoon=()=>{timedDiscoveryAt=walkTime;};
}

function animate(now){
  requestAnimationFrame(animate);
  const dt=THREE.MathUtils.clamp((now-lastTime)/1000,0,.05);lastTime=now;
  if(document.hidden)return;
  lakeTime+=dt;
  reflections(dt,lakeTime,state.evening);
  life(dt,lakeTime,state.evening,person.group.position,petModel.group.position);
  ducks.update(dt,lakeTime,[rideBoat.position]);
  boatRide.ambient(dt,lakeTime);
  hillView.vista.visible=false;
  if(boatRide.render(dt))return;
  if($('photo-album').open||picnic.render(now,dt)||photos.render(now,dt)){
    treeFade.reset();
    endPetDiscovery();
    endPlayground();
    stopGroundActions();
    endBagWater();
    return;
  }
  animationTime+=dt;uiTime+=dt;
  const t=animationTime,p=person.group.position;
  const finishedRound=playground.advance(dt,petModel.group.position);
  if(finishedRound){
    if(finishedRound==='returned')fetchedBall=true;
    playgroundHint.textContent=finishedRound==='returned'?'공을 물고 돌아왔어요. 다른 곳에 던져볼까요?':'다시 던질 잔디를 골라 주세요.';
  }
  const play=playground.active();
  playView=reducedMotion?Number(Boolean(play)):THREE.MathUtils.lerp(playView,Number(Boolean(play)),1-Math.exp(-dt*4));
  if(petDiscovery){
    // Time stands still for the "!" while its event picture is open (or about to open).
    if(!eventScene.busy())petDiscovery.elapsed+=dt;
    if(petDiscovery.elapsed>=(petDiscovery.cat?catEnd:dogEnd))endPetDiscovery();
  }
  if(state.petting>0||bagWater||!state.started)garden.finish();
  garden.advance(dt,petModel);
  updateDiscoveryScene();
  updateMemoryScenes(dt);
  if(sipTime>0)sipTime=Math.max(0,sipTime-dt);
  const groundWaterBlend=updateGroundWater(dt);
  const bagWaterBlend=updateBagWater(dt);
  const waterBlend=cafeDrinking&&state.petting<=0?petDrinkBlend(sipTime):Math.max(groundWaterBlend,bagWaterBlend);
  if(playgroundTreatTime>0){
    playgroundTreatTime=Math.max(0,playgroundTreatTime-dt);
    if(!playgroundTreatTime)$('pet-mood').textContent='당신 곁에서 행복해요';
  }
  updateVisitors(t,dt);
  if(snackTime>0){snackTime=Math.max(0,snackTime-dt);if(snackTime===0){$('rest-hint').textContent='맛있게 잘 먹었어요. 다시 걷기를 누르면 산책을 이어가요.';toast(`${state.name}가 간식을 맛있게 먹었어요 ♡`);}}
  forestCafe.update(t,cafeDrinking?state.bench:null,waterBlend>.5);
  velocity.set(0,0,0);
  if(state.started){
    state.elapsed+=dt;
    let onPlannedLeg=false;
    if(!garden.active&&!state.rest&&!picnic.active()&&state.petting<=0&&!petDiscovery&&!play&&parkWaterElapsed===null&&!bagWater&&playgroundTreatTime===0&&!$('cafe-dialog').open&&!$('snack-dialog').open&&!boothDialog.open){
      if(state.auto){
        let target=autoEntry.length?autoEntry[0]:trailSamples[autoEdge][autoIndex];
        if(Math.hypot(p.x-target.x,p.z-target.z)<(autoEntry.length?.02:.25)){if(autoEntry.length)autoEntry.shift();else advanceAutoTrail();target=autoEntry.length?autoEntry[0]:trailSamples[autoEdge][autoIndex];}
        velocity.copy(target).sub(p);onPlannedLeg=autoEntry.length>0;
      }else if(state.target){
        if(plannedTarget!==state.target){plannedTarget=state.target;if(!planRoute(state.target)){toast('조금 더 가까운 산책길을 골라 주세요.');state.target=null;marker.visible=false;}}
        // Reach every corner before turning: cutting it could clip the bench the path goes around.
        while(route.length&&Math.hypot(route[0].x-p.x,route[0].z-p.z)<.02)route.shift();
        if(route.length){velocity.copy(route[0]).sub(p);onPlannedLeg=true;}
        else {state.target=null;marker.visible=false;if(state.restPhase==='walking')sitOnBench();}
      }else{
        const x=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+touchMove.x;
        const z=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+touchMove.y;
        forward.set(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw));right.set(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));velocity.addScaledVector(forward,z).addScaledVector(right,x);
      }
      velocity.y=0;
      const standing=validPosition(p.x,p.z),wantsToMove=velocity.lengthSq()>1e-8;
      if(!standing&&wantsToMove&&!onPlannedLeg){
        // Left inside an obstacle, by a pose or a scene: step out to open ground first.
        const out=nearestValid(p,validPosition);if(out)velocity.set(out.x-p.x,0,out.z-p.z);
      }
      if(onPlannedLeg?wantsToMove:velocity.length()>.03||!standing&&wantsToMove){
        velocity.clampLength(0,dt*2.75);
        const old=p.clone();
        // Planned legs were checked along their whole length; free steering slides along what it meets.
        if(onPlannedLeg||!standing)p.add(velocity);
        else{const next=slideStep(p,velocity.x,velocity.z,validPosition);if(next){p.x=next.x;p.z=next.z;}}
        const moved=old.distanceTo(p);state.steps+=moved*1.7;
        if(moved<.001&&state.target&&!onPlannedLeg){blockedTime+=dt;if(blockedTime>1){state.target=null;marker.visible=false;route.length=0;blockedTime=0;if(state.restPhase==='walking')setRest(false);toast('다른 방향의 산책길을 골라 주세요.');}}else blockedTime=0;
        velocity.copy(p).sub(old);
        if(moved>.001){person.group.rotation.y=THREE.MathUtils.lerp(person.group.rotation.y,Math.atan2(velocity.x,velocity.z)+Math.round((person.group.rotation.y-Math.atan2(velocity.x,velocity.z))/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*10));walkCycle+=dt*8;}
      }
    }
  }
  updatePlaygroundLoan();
  if(!playground.active()&&state.restPhase==='idle'&&velocity.lengthSq()>1e-6)tryPetDiscovery(p,dt);
  const discovery=petDiscovery;
  const discoveryTime=discovery?.elapsed??0;
  const sniffBlend=discovery&&!discovery.cat?clamp(Math.min(discoveryTime-dogSniffStart,dogReturn-discoveryTime)*3,0,1):0;
  const sniffWave=sniffBlend>0&&!reducedMotion?Math.sin(t*13):0;
  const catWatching=discovery?.cat&&discoveryTime>=alertDuration;
  if(discovery?.cat)updateDiscoveryButterfly(discovery);
  discoveryView=reducedMotion?0:THREE.MathUtils.lerp(discoveryView,Number(Boolean(discovery)),1-Math.exp(-dt*3));
  const performancePose=state.rest&&state.bench?.stage?show.advance(dt,state.bench.dance,reducedMotion):null;
  // Both routines share one memory. Stay on stage until the picture closes.
  if(performancePose?.finished&&!state.bench.finale){
    const stage=state.bench;
    stage.finale=true;
    eventScene.autoPlay(state.style,'stage',()=>state.bench===stage,memoryOpen);
  }
  if(performancePose?.done&&!eventScene.busy()){setRest(false);toast('친구와 함께한 공연을 마쳤어요!');return;}
  const seated=state.restPhase==='seating'||state.restPhase==='seated';
  const hillSeat=seated&&state.bench===sunsetBench;
  if(!seated)p.y=terrainHeight(p.x,p.z);
  worldLabels.forEach(label=>label.visible=garden.blend>.15?false:label===petLabel?!discovery&&!play&&!performancePose&&!hillSeat&&!(seated&&state.bench.sculpture)&&!(seated&&(state.bench.stump||state.bench.garden)):!seated&&!picnic.active());
  if(bridgeDeck(p.x,p.z,-1))bridgeLabel.visible=false;
  if(play){
    playgroundLabel.visible=false;
    const target=play.gaze??play.round?.target??playgroundSite;
    const angle=Math.atan2(target.x-p.x,target.z-p.z);
    const rotation=person.group.rotation;
    rotation.y=THREE.MathUtils.lerp(rotation.y,angle+Math.round((rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*7));
  }
  forestCafe.setPortrait(cafeDrinking?state.bench:null,snackFeeding);
  portraitOccluders.forEach(object=>{
    object.visible=portraitTreeVisible(object.position,seated?state.bench:null);
  });
  const layout=performancePose?.layout??(seated?seatLayout():null);
  if(seated){
    seatProgress=Math.min(1,seatProgress+dt*.9);if(seatProgress===1)state.restPhase='seated';
    p.lerp(layout.person,1-Math.exp(-dt*5));
    const angle=layout.personYaw;
    person.group.rotation.y=THREE.MathUtils.lerp(person.group.rotation.y,angle+Math.round((person.group.rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*5));
  }
  const walking=velocity.length()>.001&&!state.rest;
  person.legs.forEach((leg,i)=>leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,performancePose?Math.min(0,(i?1:-1)*performancePose.step):walking?legSwing(walkCycle,i)*.5:seated?-Math.PI/2:0,.2));
  person.knees.forEach((k,i)=>k.rotation.x=THREE.MathUtils.lerp(k.rotation.x,performancePose?Math.max(0,(i?-1:1)*performancePose.step):seated?Math.PI/2:0,.2));
  person.root.position.y=THREE.MathUtils.lerp(person.root.position.y,walking?Math.abs(Math.sin(walkCycle))*.055:0,.15);
  const petPos=petModel.group.position;
  const side=state.petting>0?1.02:1.2,ahead=state.petting>0?.25:-.65;
  const petGoal=new THREE.Vector3(p.x+Math.cos(person.group.rotation.y)*side+Math.sin(person.group.rotation.y)*ahead,0,p.z-Math.sin(person.group.rotation.y)*side+Math.cos(person.group.rotation.y)*ahead);
  const strolling=!play&&parkWaterElapsed===null&&!bagWater&&!discovery&&!seated;
  if(garden.active)petGoal.copy(garden.active.goal);
  else if(strolling)openSideFor(p,petGoal);
  if(play)petGoal.copy(play.goal);
  if(parkWaterElapsed!==null){
    if(parkWaterRoute.length&&Math.hypot(petPos.x-parkWaterRoute[0].x,petPos.z-parkWaterRoute[0].z)<.25)parkWaterRoute.shift();
    petGoal.copy(parkWaterRoute[0]??grounds.petStand);
  }
  if(bagWater){
    if(bagWater.route.length&&Math.hypot(petPos.x-bagWater.route[0].x,petPos.z-bagWater.route[0].z)<.25)bagWater.route.shift();
    petGoal.copy(bagWater.route[0]??bagWater.stand);
  }
  if(bridgeDeck(p.x,p.z,-.5)&&!bagWater){
    const {t,side}=bridgeCoords(petGoal.x,petGoal.z);
    const companion=bridgePoint(t,THREE.MathUtils.clamp(side,-1.64,1.64));
    petGoal.set(companion.x,0,companion.z);
  }
  if(discovery){
    if(discovery.cat&&discoveryTime>=alertDuration*.55)petGoal.copy(discovery.watchFrom);
    else if(!discovery.cat&&discoveryTime>=alertDuration&&discoveryTime<dogReturn)petGoal.copy(discovery.target);
    else petGoal.copy(discovery.home);
  }
  if(seated){
    const seat=layout.pet;
    petPos.x=THREE.MathUtils.lerp(petPos.x,seat.x,1-Math.exp(-dt*5));petPos.z=THREE.MathUtils.lerp(petPos.z,seat.z,1-Math.exp(-dt*5));
    petPos.y=performancePose?seat.y:THREE.MathUtils.lerp(terrainHeight(petPos.x,petPos.z),seat.y,seatProgress)+(state.bench.stump?0:Math.sin(seatProgress*Math.PI)*.4);
    const angle=layout.petYaw;petModel.group.rotation.y=THREE.MathUtils.lerp(petModel.group.rotation.y,angle+Math.round((petModel.group.rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*5));
  }
  // The friend keeps following until it reaches its place beside the walker,
  // and its legs are driven by the ground it actually covers. (A distance
  // threshold used to freeze the legs while it trotted along just inside it.)
  temp.copy(petGoal).sub(petPos);temp.y=0;const distance=temp.length(),petFromX=petPos.x,petFromZ=petPos.z;
  if(seated||(distance<.03&&velocity.lengthSq()<1e-8))petFollowing=false;else if(distance>(garden.active?.04:.3))petFollowing=true;
  if(petFollowing){
    temp.normalize();const speed=play?(play.cat?2.7:4.4):discovery?2.8:distance>4?4.8:3.2;
    const step=Math.min(distance,dt*speed),nx=petPos.x+temp.x*step,nz=petPos.z+temp.z*step;
    if(seated||clearLine(petPos,petGoal,validPosition)){petRoute.length=0;petPos.x=nx;petPos.z=nz;}
    else{
      // Something stands between the pair: walk around it instead of pushing against it.
      petRouteAge-=dt;
      if(petRouteAge<=0&&(!petRoute.length||Math.hypot(petRouteGoal.x-petGoal.x,petRouteGoal.z-petGoal.z)>.8)){
        petRouteAge=.35;petRouteGoal.copy(petGoal);
        const open=nearestValid(petGoal,validPosition),path=open?findPath(petPos,open,validPosition):[];
        petRoute.splice(0,petRoute.length,...path);
        if(!path.length&&strolling&&distance>4)petPos.copy(petGoal);
      }
      while(petRoute.length&&Math.hypot(petRoute[0].x-petPos.x,petRoute[0].z-petPos.z)<.02)petRoute.shift();
      if(petRoute.length){
        temp.set(petRoute[0].x-petPos.x,0,petRoute[0].z-petPos.z);
        const leg=Math.min(temp.length(),dt*speed);temp.normalize();
        petPos.x+=temp.x*leg;petPos.z+=temp.z*leg;
      }
    }
    if(distance>.02){const angle=Math.atan2(temp.x,temp.z);petModel.group.rotation.y=THREE.MathUtils.lerp(petModel.group.rotation.y,angle+Math.round((petModel.group.rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*8));}
  }
  if(catWatching){
    const angle=discovery.direction,rotation=petModel.group.rotation;
    rotation.y=THREE.MathUtils.lerp(rotation.y,angle+Math.round((rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*6));
  }
  if(parkWaterElapsed!==null&&!petFollowing){
    const target=grounds.waterSurface;
    const angle=Math.atan2(target.x-petPos.x,target.z-petPos.z),rotation=petModel.group.rotation;
    rotation.y=THREE.MathUtils.lerp(rotation.y,angle+Math.round((rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*8));
  }
  if(bagWater){
    // The walker turns to the bowl; the friend faces it once it has arrived.
    const face=bagWater.face,walker=person.group.rotation;
    walker.y=THREE.MathUtils.lerp(walker.y,face+Math.round((walker.y-face)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*8));
    if(!petFollowing){
      const angle=Math.atan2(bagWater.surface.x-petPos.x,bagWater.surface.z-petPos.z),rotation=petModel.group.rotation;
      rotation.y=THREE.MathUtils.lerp(rotation.y,angle+Math.round((rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*8));
    }
  }
  if(!seated){petPos.y=terrainHeight(petPos.x,petPos.z)+(play?.hop??0);if(state.petting>0){const angle=person.group.rotation.y-Math.PI/2;petModel.group.rotation.y=THREE.MathUtils.lerp(petModel.group.rotation.y,angle+Math.round((petModel.group.rotation.y-angle)/(Math.PI*2))*Math.PI*2,1-Math.exp(-dt*7));}}
  const petMoved=seated?0:Math.min(Math.hypot(petPos.x-petFromX,petPos.z-petFromZ),dt*6);
  petSpeed=THREE.MathUtils.lerp(petSpeed,dt>0?petMoved/dt:0,1-Math.exp(-dt*10));petGait+=petMoved*4;
  const petStride=Math.min(1,petSpeed/1.4),petWalking=petStride>.25;
  petModel.legs.forEach((leg,i)=>leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,seated?(i%2===0?-1.25:.08):Math.sin(petGait+(i===0||i===3?0:Math.PI))*.5*petStride,.35));
  petModel.root.position.y=Math.abs(Math.sin(petGait))*.055*petStride+Math.sin(t*2)*.015*(1-petStride);
  petModel.root.rotation.x=THREE.MathUtils.lerp(petModel.root.rotation.x,seated?-.08:0,.08);
  petModel.body.scale.z=THREE.MathUtils.lerp(petModel.body.scale.z,seated?.46:.66,.12);petModel.body.scale.y=THREE.MathUtils.lerp(petModel.body.scale.y,seated?.47:.4,.12);
  petModel.head.rotation.z=state.petting>0?Math.sin(t*5)*.15:!petWalking?Math.sin(t*.8)*.07:0;
  petModel.tail.rotation.z=Math.sin(t*(state.petting>0?18:state.pet==='dog'?6:2))*(state.petting>0?.7:.28);
  petModel.head.position.set(0,1-sniffBlend*.27,.5);
  petModel.head.rotation.x=waterBlend*.45+sniffBlend*(.55+sniffWave*.08);
  const toyGaze=play?.gaze??(catWatching?discoveryButterfly.g.position:null);
  if(toyGaze&&!petModel.rigged){
    const gaze=toyGaze;
    const tilt=Math.atan2(gaze.y-petPos.y-1,Math.hypot(gaze.x-petPos.x,gaze.z-petPos.z));
    petModel.head.rotation.x=-tilt;
  }
  let petReach=null;
  if(waterBlend>0){
    petModel.root.updateWorldMatrix(true,false);
    const waterPoint=bagWaterBlend>0?bagWater.surface.clone():groundWaterBlend>0?grounds.waterSurface.clone():forestCafe.bowlFor(state.bench).getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,.12,0));
    waterPoint.y+=Math.sin(t*18)*.012;petReach=waterPoint.clone();
    const mouthOffset=new THREE.Vector3(0,-.07,.48).applyQuaternion(petModel.head.quaternion);
    const headTarget=petModel.root.worldToLocal(waterPoint).sub(mouthOffset);
    petModel.head.position.lerp(headTarget,waterBlend);
  }
  if(sniffBlend>0&&petModel.rigged){
    const angle=petModel.group.rotation.y;
    petReach=new THREE.Vector3(petPos.x+Math.sin(angle)*.8,petPos.y+.15+sniffWave*.045,petPos.z+Math.cos(angle)*.8);
  }
  if(toyGaze&&petModel.rigged)petReach=toyGaze;
  const chewing=(snackFeeding&&snackTime>0&&snackTime<6.6)||(playgroundTreatTime>0&&playgroundTreatTime<2.3);
  petModel.nibble.visible=waterBlend>.5||chewing;
  petModel.nibble.scale.z=.065*(1+Math.sin(t*22)*.5);
  if(snackFeeding&&snackTime>0){petModel.head.rotation.z=Math.sin(t*18)*.045;petModel.head.position.y+=Math.sin(t*16)*.025;}
  if(seated&&state.bench.stump){
    stumpTime=state.petting>0?0:stumpTime+dt;
    const lying=stumpTime%24>=6&&stumpTime%24<20;
    stumpRest=THREE.MathUtils.damp(stumpRest,lying?1:0,4,dt);
    if(!state.petting){
      const mood=lying?'풀밭에 엎드려 쉬고 있어요':'옆에 앉아 무대를 바라봐요';
      if($('pet-mood').textContent!==mood)$('pet-mood').textContent=mood;
    }
  }
  if(!petModel.rigged){
    petModel.root.position.y=-.25*stumpRest;
    if(stumpRest>0){
      petModel.legs.forEach((leg,i)=>leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,i%2?-1.13:1.13,stumpRest));
      petModel.body.scale.y-=.04*stumpRest;
    }
  }
  if(petModel.rigged)petModel.animate(dt,{pose:garden.active?.arrived?garden.active:null,seated:seated&&!performancePose&&stumpRest<.01,picnicRest:stumpRest,stride:performancePose?Math.abs(performancePose.step):petStride,speed:petSpeed,petting:state.petting>0,drinking:waterBlend>.3,eating:chewing,reach:petReach,reachBlend:toyGaze ? .65 : Math.max(waterBlend,sniffBlend*.85)});
  garden.decorate(petModel,seated?state.bench:null);
  poseArms(walking,seated&&!performancePose,t,dt,performancePose?.wrists,seated&&!performancePose,play?.wrist);
  if(performancePose)person.face?.(performancePose.finished?'happy':'laugh');
  if(play){
    const hand=person.arms.find(arm=>arm.side===1).hand;
    person.root.localToWorld(playgroundHand.copy(hand.position));
    playground.afterPose(playgroundHand,petModel);
  }
  forestCafe.heldTreat.visible=(snackFeeding&&snackTime>2)||playgroundTreatTime>1.25;
  if(snackFeeding||playgroundTreatTime>0){
    const arm=person.arms.find(a=>a.side===1);person.root.updateWorldMatrix(true,false);
    forestCafe.heldTreat.position.copy(person.root.localToWorld(arm.hand.position.clone()));
    forestCafe.heldTreat.scale.set(.11*Math.min(1,snackFeeding?snackTime/6:playgroundTreatTime/2.5),.06,.07);
    const mouth=petModel.head.localToWorld(new THREE.Vector3(0,-.12,.48));
    forestCafe.crumbs.forEach((c,i)=>{c.visible=snackTime>0&&snackTime<6.6;const f=(t*1.5+i*.2)%1;c.position.set(mouth.x+Math.sin(i*2.4)*f*.14,mouth.y-f*.3,mouth.z+Math.cos(i*2.4)*f*.14);});
  }
  if(cafeDrinking){const hand=person.arms.find(a=>a.side===-1).hand;forestCafe.heldCup.position.copy(hand.position);forestCafe.heldCup.rotation.z=sipTime>0?-.22*Math.sin((4-sipTime)/4*Math.PI):0;}
  petLabel.position.set(petPos.x,petPos.y+2.02+Math.sin(t)*.035,petPos.z);
  if(state.petting>0){state.petting-=dt;heart.visible=true;heart.position.set(petPos.x,petPos.y+2.4+((4.5-state.petting)%1.5)*.45,petPos.z);heart.quaternion.copy(camera.quaternion);heartMesh.scale.setScalar(.55+Math.sin(t*5)*.05);if(state.petting<=0)$('pet-mood').textContent=seated?'당신 옆에 앉아 쉬고 있어요':'당신 곁에서 행복해요';}else heart.visible=false;
  ripples.forEach((m,i)=>{const phase=(t*.16+i*.2)%1;m.scale.setScalar(.6+phase*1.6);m.material.opacity=.3*(1-phase);});
  duckBoats.forEach((boat,i)=>{boat.g.position.set(boat.x+Math.sin(t*.13+i)*.35,.1+Math.sin(t*.8+i)*.035,boat.z+Math.cos(t*.11+i)*.22);boat.g.rotation.y=boat.yaw+Math.sin(t*.09+i)*.13;});
  fountainDrops.forEach(({b,jet},i)=>jet.getPoint((t*.82+i*.37)%1,b.position));
  if(!reducedMotion){
    birds.forEach((b,i)=>{const a=t*.09+b.phase;b.g.position.set(Math.sin(a)*(18+i),10+i*.6,Math.cos(a)*12);b.g.rotation.y=-a+Math.PI/2;b.l.rotation.z=Math.sin(t*5+i)*.4;b.r.rotation.z=-Math.sin(t*5+i)*.4;});
  }
  const evening=state.evening;
  duskLighting.update(dt,evening,p);
  const targetSky=new THREE.Color(evening?'#eddbc9':'#e8eede');scene.background.lerp(targetSky,dt*.8);scene.fog.color.copy(scene.background);
  sun.color.lerp(new THREE.Color(evening?'#ffb37c':'#fff1d1'),dt*.7);sun.intensity=THREE.MathUtils.lerp(sun.intensity,evening?2.3:3.3,dt*.6);hemi.intensity=THREE.MathUtils.lerp(hemi.intensity,evening?1.9:2.5,dt*.6);
  const nearBridge=state.started&&p.x>4&&p.x<38&&p.z< -16&&
    (insidePark(p.x,p.z,island)||bridgeDeck(p.x,p.z,-3)||Math.hypot(p.x-31,p.z+21)<5);
  $('app').classList.toggle('on-bridge',nearBridge);
  bridgeView=THREE.MathUtils.lerp(bridgeView,nearBridge&&innerWidth<760&&!inspectView?1:0,1-Math.exp(-dt*4));
  const focus=state.started?new THREE.Vector3(p.x-2,p.y,p.z-2):new THREE.Vector3(-3,0,1);
  const followPair=state.started&&innerWidth<=760&&!inspectView;
  if(innerWidth<760&&!state.started)focus.set(p.x-2,0,5);
  if(state.started)focus.y=p.y;
  // On a phone the walker and the friend stay centred at every zoom and from every side.
  if(followPair){focus.lerpVectors(p,petPos,.5);focus.y+=pairCenterHeight;}
  else if(state.started)focus.lerp(temp.lerpVectors(p,petPos,.3),clamp((zoom-1)/(maxWalkZoom-1),0,1));
  if(parkWaterElapsed!==null)focus.lerp(grounds.waterSurface,.45);
  if(inspectView)focus.set(p.x,p.y+1.4,p.z);
  if(playView>.001){
    if(play)playFocus.copy(play.center);
    focus.lerp(playFocus,playView);
  }
  if(discoveryView>.001){
    const subject=catWatching?discoveryButterfly.g.position:petPos;
    temp.lerpVectors(p,subject,.65);
    if(catWatching)temp.lerp(petPos,.4);
    focus.lerp(temp,discoveryView);
  }
  restBlend=THREE.MathUtils.lerp(restBlend,seated?1:0,1-Math.exp(-dt*(reducedMotion?12:1.8)));
  const spectating=seated&&state.bench.backless;
  if(seated){
    // Turned away from the field, the view centres nearer the bench so the walker stays in frame.
    const center=hillSeat?benchPoint(sunsetBench,.56,0,3.16):performancePose?{x:8,y:2.85,z:51.6}:benchPoint(state.bench,0,state.bench.stump?.5+3.45*Math.max(0,Math.cos(spectateYaw)):spectating?.9+1.1*Math.max(0,Math.cos(spectateYaw)):0,state.bench.stump?2.65:state.bench.garden?1.65:spectating?1.45:1.18);
    focus.lerp(new THREE.Vector3(center.x,center.y,center.z),restBlend);
  }
  // The slow follow trails about 1.4 m behind a walk, which is a third of a phone's half width.
  const poseView=garden.blend;
  $('app').classList.toggle('imitating',poseView>.1);
  if(poseView>0)focus.lerp(garden.focus,poseView);
  const pairView=followPair?1-Math.max(restBlend,playView,discoveryView):0;
  cameraFocus.lerp(focus,1-Math.exp(-dt*(state.started?2+6*pairView:.5)));
  // Keep the open counter behind rear tables while retaining a side view of both chairs.
  const cafeSeat=cafeDrinking&&cafeLocal(state.bench.x,state.bench.z);
  const rearAngle=cafeSeat&&cafeSeat.z<0?Math.PI-clamp(Math.atan2(cafeSeat.x,-cafeSeat.z),-.24,.24):0;
  const desiredYaw=hillSeat?sunsetBench.rotation+Math.PI:cafeDrinking ? state.bench.rotation+spectateYaw+rearAngle : seated?state.bench.rotation+(spectating?Math.PI+spectateYaw:state.bench.garden?-.3+spectateYaw:0):cameraYaw;
  const normalYaw=cameraYaw+((desiredYaw-cameraYaw+Math.PI*3)%(Math.PI*2)-Math.PI)*restBlend;
  const targetYaw=normalYaw+Math.atan2(-Math.sin(normalYaw),Math.cos(normalYaw))*poseView;
  const pitch=THREE.MathUtils.lerp(THREE.MathUtils.lerp(cameraPitch,.5,discoveryView)+(.22-cameraPitch)*poseView,hillSeat ? .18 : spectating ? (state.bench.stump?.36:.64)+spectatePitch : cafeDrinking?clamp(.14+spectatePitch,.08,.45):seated&&state.bench.garden?clamp(.215+spectatePitch,.1,.36):.12,restBlend);
  const viewSin=Math.sin(targetYaw),viewCos=Math.cos(targetYaw);
  if(play){
    // Use the same temporary foreground hiding as bench portraits.
    for(const object of portraitOccluders){
      const dx=object.position.x-play.center.x,dz=object.position.z-play.center.z;
      const depth=dx*viewSin+dz*viewCos;
      if(depth>1.8&&depth<13&&Math.abs(dx*viewCos-dz*viewSin)<(play.cat?6.8:11.4))object.visible=false;
    }
  }
  // Seated in the garden, the other table steps aside while it stands between the camera and the seat.
  for(const table of gardenTables){
    const depth=(table.position.x-cameraFocus.x)*viewSin+(table.position.z-cameraFocus.z)*viewCos;
    table.visible=!(seated&&state.bench.garden&&restBlend>.5&&depth>2.6);
  }
  // A foreground lamp may cover the pet in the closer view, especially on narrow screens.
  for(const lamp of parkLamps){
    const dx=lamp.position.x-petPos.x,dz=lamp.position.z-petPos.z;
    const depth=dx*viewSin+dz*viewCos;
    lamp.visible=!(discovery||play)||depth<.2||depth>4.5||Math.abs(dx*viewCos-dz*viewSin)>.75;
  }
  const radius=67;camera.position.set(cameraFocus.x+viewSin*Math.cos(pitch)*radius,cameraFocus.y+Math.sin(pitch)*radius,cameraFocus.z+viewCos*Math.cos(pitch)*radius);camera.lookAt(cameraFocus);
  camera.near=THREE.MathUtils.lerp(.1,radius-(state.bench?.sculpture?2.1:hillSeat?14:cafeDrinking?4.5:seated&&state.bench.garden?5:seated&&state.bench.stump?23:9),spectating&&!state.bench.stump?0:restBlend);
  const normalView=state.started?(innerWidth<760?28:34):(innerWidth<760?65:82);
  const aspect=innerWidth/innerHeight;
  const portraitView=seated&&state.bench.sculpture?Math.max(6.6,7.2/aspect):hillSeat?Math.max(12.4,11.8/aspect):performancePose?Math.max(8,8/aspect):seated&&state.bench.stump?Math.max(13.6,12.5/aspect):seated&&state.bench.garden?Math.max(6.2,5/aspect):spectating?Math.max(19,17/aspect):snackFeeding?(innerWidth<760?7:6):cafeDrinking?Math.max(9,5.25/aspect):innerWidth<760?12:9;
  const discoverySize=THREE.MathUtils.lerp(normalView,innerWidth<760?14:12,discoveryView);
  const playSize=Math.max(play?.cat?13:26,(play?.cat?10:34)/aspect);
  const sceneView=THREE.MathUtils.lerp(discoverySize,playSize,playView);
  const view=THREE.MathUtils.lerp(THREE.MathUtils.lerp(sceneView,portraitView,restBlend),Math.max(4.65,5.25/aspect),poseView);
  camera.near=THREE.MathUtils.lerp(camera.near,radius-2.05,poseView);
  camera.left=-view*aspect/2;camera.right=view*aspect/2;camera.top=view/2;camera.bottom=-view/2;camera.zoom=THREE.MathUtils.lerp(zoom*(1-.3*bridgeView),1,Math.max(restBlend,discoveryView,playView,poseView));
  if(followPair){
    // Lean from the screen centre towards the open space under the top cards.
    const shift=freeCenterOffset()/innerHeight*view/camera.zoom*(1-Math.max(restBlend,playView,poseView));
    camera.top+=shift;camera.bottom+=shift;
  }
  camera.updateProjectionMatrix();
  if(discovery&&discoveryTime<alertDuration){
    camera.updateMatrixWorld();
    const mark=discoveryProjection.set(petPos.x,petPos.y+(state.pet==='dog'?1.9:1.45),petPos.z).project(camera);
    discoveryMark.hidden=Math.abs(mark.x)>.94||Math.abs(mark.y)>.9||Math.abs(mark.z)>1;
    if(!discoveryMark.hidden){
      discoveryMark.style.left=`${(mark.x+1)*innerWidth/2}px`;
      discoveryMark.style.top=`${(1-mark.y)*innerHeight/2}px`;
    }
  }else discoveryMark.hidden=true;
  marker.material.opacity=.55+Math.sin(t*5)*.25;
  if(uiTime>.25){uiTime=0;$('steps').textContent=Math.floor(state.steps).toLocaleString('ko-KR');const seconds=Math.floor(state.elapsed);$('duration').textContent=`${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`;drawMap();if(bigMap.open)drawMap(bigMapContext,bigMapScale);checkDiscoveries();}
  updateWorldInteractions();
  camera.updateMatrixWorld();
  treeFadeTargets[0].set(p.x,p.y+1.1,p.z);treeFadeTargets[1].set(petPos.x,petPos.y+.6,petPos.z);
  treeFade.update(dt,treeFadeTargets,!seated||spectating);
  hillView.update(dt,t,evening,hillSeat&&restBlend>.84,view/camera.zoom,renderer.domElement.height,camera,treeFadeTargets);
  if(poseView>.64)person.group.visible=false;
  renderer.render(scene,camera);
  if(poseView>.64)person.group.visible=true;
}
renderer.compile(scene,camera);
// Only with ?rig=<id> (a model on trial): lets a check script follow the friend around.

// Maker note and feedback link. The link stays hidden until index.html carries a form address.
const aboutDialog=$('about-dialog');
$('about-open').addEventListener('click',()=>{if(state.started)stopForInteraction();aboutDialog.showModal();});
$('about-close').addEventListener('click',()=>aboutDialog.close());
aboutDialog.addEventListener('click',event=>{if(event.target===aboutDialog)aboutDialog.close();});
{const ready=!!$('about-feedback').getAttribute('href');$('about-feedback').hidden=!ready;$('about-pending').hidden=ready;}

requestAnimationFrame(animate);
requestAnimationFrame(()=>{$('loading').classList.add('done');setTimeout(()=>$('loading').hidden=true,900);});
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();$('error').hidden=false;});
