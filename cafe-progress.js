// Discovery stamps belong to this walk only. Only the shared snack basket stock is saved.
export const stampIds=['pond','flowers','bench','birch','picnic','sunset','meadow','lake','statue','gazebo','fountain'];
export const cafeGoal=3;
export const cafeKey='little-paw-park.cafe.v1';
export function readCafeProgress(value){
  let raw;try{raw=JSON.parse(value);}catch{return {snacks:3};}
  return {snacks:Number.isSafeInteger(raw?.snacks)&&raw.snacks>=0?Math.min(raw.snacks,9):3};
}
export function cafeUnlocked(stamps){return new Set([...stamps].filter(id=>stampIds.includes(id))).size>=cafeGoal;}
export const cafeBuilding={x:-41,z:3.5,rotation:Math.atan2(9,5.5)};
export function cafePoint(x,z){const b=cafeBuilding,c=Math.cos(b.rotation),s=Math.sin(b.rotation);return {x:b.x+c*x+s*z,z:b.z-s*x+c*z};}
export function cafeLocal(x,z){const b=cafeBuilding,dx=x-b.x,dz=z-b.z,c=Math.cos(b.rotation),s=Math.sin(b.rotation);return {x:c*dx-s*dz,z:s*dx+c*dz};}
// 095058: remove table 7 (X), add two tables at the empty yellow circles.
export const cafeTableSites=[[-8,-5,1],[-8,2,2],[-15,2,3],[8,-12,4],[8,-5,5],[8,2,6],[-5.6,-13.23,8,Math.PI/2],[2.08,-12.25,9]];
export const cafeTables=cafeTableSites.map(([x,z,id,turn=0])=>({...cafePoint(x,z),id:`cafe-table-${id}`,y:0,rotation:cafeBuilding.rotation+turn,name:`숲속 카페 ${id}번 테이블`,cafe:true}));
export const cafeTreeSites=[[-14.75,-10.31,.9],[-10.89,-12.11,.85],[-18.22,-3.73,.95],[15.3,-11.34,.9],[15.08,-6.62,.85]].map(([x,z,size])=>({...cafePoint(x,z),size}));
export const menuBoard=cafePoint(4.4,3.2);
export const rearMenuBoard=cafePoint(-4.4,-3.2);
export const cafeLamps=[[-9.5,-9.7],[5.3,-10.1],[10.6,-3.6]].map(([x,z])=>cafePoint(x,z));
export const cafePots=[cafePoint(3.48,3.2),cafePoint(-3.48,-3.2)];
const fixtures=[menuBoard,rearMenuBoard,...cafePots,...cafeLamps];
export function cafeMenuAt({x,z}){
  const p=cafeLocal(x,z);
  const side=Math.abs(p.z)<1.8?p.x:p.z;
  return side<0?rearMenuBoard:menuBoard;
}
export const snackBasket=cafePoint(-4.5,3.2);
export const snackSpot={...cafePoint(-5.3,5.3),id:'cafe-snack',y:0,rotation:cafeBuilding.rotation-Math.PI/2,name:'나눔 간식 바구니',snack:true};
export function inCafeBuilding(x,z,padding=.35){const p=cafeLocal(x,z);return Math.abs(p.x)<2.8+padding&&Math.abs(p.z)<1.8+padding;}
export function cafeFurnitureBlocked(x,z,padding=.3){return cafeTables.some(t=>{const dx=x-t.x,dz=z-t.z,c=Math.cos(t.rotation),s=Math.sin(t.rotation),lx=c*dx-s*dz,lz=s*dx+c*dz;return Math.hypot(lx,lz)<1.25+padding||[-1.85,1.85].some(ox=>Math.hypot(lx-ox,lz)<.68+padding);})||fixtures.some(f=>Math.hypot(x-f.x,z-f.z)<(f===menuBoard||f===rearMenuBoard ? .6:.4)+padding)||Math.hypot(x-snackBasket.x,z-snackBasket.z)<.65+padding;}
export function reservedForCafe(x,z){const p=cafeLocal(x,z);return p.x>-18&&p.x<12&&p.z>-16&&p.z<13;}
// Ease into a short lap of water, then lift the head again.
export function petDrinkBlend(secondsLeft){return secondsLeft>0?Math.min(1,Math.max(0,Math.sin((4-secondsLeft)/4*Math.PI)*2)):0;}
