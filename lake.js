import {CatmullRomCurve3,Vector3} from './vendor/three.module.min.js';

// B-1 map outlines in park units. Use these same contours for the land mask,
// water mesh and both maps. Each row ends at the start of the next cubic.
function outline(x,z,segments){
  const points=[];
  for(const [a,b,c,d,e,f] of segments){
    for(let i=0;i<32;i++){
      const t=i/32,u=1-t;
      points.push({x:u**3*x+3*u*u*t*a+3*u*t*t*c+t**3*e-80,
        z:u**3*z+3*u*u*t*b+3*u*t*t*d+t**3*f-84});
    }
    x=e;z=f;
  }
  return points;
}
export const shore=outline(83,61,[[67,60,66,44,72,32],[77,22,95,12,106,15],
  [116,17,123,30,123,43],[123,56,109,61,98,59],[94,59,88,61,83,61]]);
export const island=outline(88,46,[[80,41,87,31,94,29],[103,25,111,33,109,40],[107,48,96,51,88,46]]);
export const bridge={x:22,z:-40,dx:9,dz:19,length:Math.hypot(9,19),half:2.65};
bridge.yaw=Math.atan2(bridge.dx,bridge.dz);
export function bridgePoint(t,side=0){
  const b=bridge;
  return {x:b.x+t*b.dx+side*b.dz/b.length,z:b.z+t*b.dz-side*b.dx/b.length};
}
export function bridgeCoords(x,z){
  const b=bridge,dx=x-b.x,dz=z-b.z;
  return {t:(dx*b.dx+dz*b.dz)/(b.length*b.length),side:(dx*b.dz-dz*b.dx)/b.length};
}
export function bridgeHeight(t){
  return t<=0||t>=1?0:4.65*Math.sin(t*Math.PI)**1.5;
}
export function bridgeDeck(x,z,margin=0){
  if(x<18||x>35||z< -43||z> -18)return false;
  const {t,side}=bridgeCoords(x,z);
  return t>=0&&t<=1&&Math.abs(side)<=bridge.half-margin;
}
export const bridgeApproach=[[23,-2],[23,-8],[26,-14],[31,-21]];
export const moorings=[[5,-36,.4],[2,-41,-1.2]];
const course=new CatmullRomCurve3([[3,-27.1],[-3,-30],[-4,-39],[-1,-49],[8,-57],
  [21,-63],[30,-60],[35,-51],[36,-42],[32,-34],[23,-30],[13,-29.5]]
  .map(([x,z])=>new Vector3(x,0,z)),true);
course.arcLengthDivisions=700;
export function lakeCourse(progress){
  const u=Math.min(1,Math.max(0,progress));
  const t=(u<.1?5*u*u:u>.9 ? .9-5*(1-u)**2:u-.05)/.9;
  const {x,z}=course.getPointAt(t),a=course.getTangentAt(t===1?0:t);
  return {x,z,yaw:Math.atan2(a.x,a.z)};
}

// Lanes beside the boat course, measured outward from the island toward the shore.
// `share` is the fraction of the course-to-shore gap, so a lane never leaves the water.
const islandCenter={x:16.5,z:-46};
function lane(t,share){
  const {x,z}=course.getPointAt(t),a=course.getTangentAt(t);
  let nx=a.z,nz=-a.x;
  if(Math.hypot(x+nx-islandCenter.x,z+nz-islandCenter.z)<Math.hypot(x-islandCenter.x,z-islandCenter.z)){nx=-nx;nz=-nz;}
  const gap=Math.min(...shore.map(p=>Math.hypot(p.x-x,p.z-z)));
  return {x:x+nx*gap*share,z:z+nz*gap*share};
}
// The duck family swims up the east shore and back down a slightly inner lane.
export const duckLoop=[
  ...Array.from({length:12},(_,i)=>lane(.5+i*.02,.72)),
  ...Array.from({length:12},(_,i)=>lane(.72-i*.02,.47))
];
// Floating paper lanterns for evening rides, clear of the jetty and the bridge.
export const lanternSpots=[.13,.21,.29,.37,.45,.57,.65,.73].map((t,i)=>lane(t,i%2?.62:.68));

// Manual steering: the boat turns toward the requested world direction and
// pedals forward as it lines up. `fits` rejects poses that touch land or boats.
export const boatHandling={top:2.6,accel:1.7,turn:1.5};
export function steerBoat(pose,{dx=0,dz=0},dt,fits){
  const amount=Math.min(1,Math.hypot(dx,dz));
  let {x,z,yaw,speed}=pose;
  // A pose that already overlaps something may move anywhere, so it can never stick.
  const stuck=!fits(x,z,yaw),ok=(px,pz,a)=>stuck||fits(px,pz,a);
  let throttle=0;
  if(amount>.05){
    const want=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(want-yaw),Math.cos(want-yaw));
    const step=Math.sign(diff)*Math.min(Math.abs(diff),boatHandling.turn*dt);
    // When the bow would swing into the bank, back off a little before turning.
    if(ok(x,z,yaw+step)){yaw+=step;throttle=amount*Math.max(0,Math.cos(diff));}
    else throttle=-.35*amount;
  }
  speed+=(throttle*boatHandling.top-speed)*Math.min(1,boatHandling.accel*dt);
  const nx=x+Math.sin(yaw)*speed*dt,nz=z+Math.cos(yaw)*speed*dt;
  if(ok(nx,nz,yaw)){x=nx;z=nz;}
  else if(ok(nx,z,yaw)){x=nx;speed*=.6;}
  else if(ok(x,nz,yaw)){z=nz;speed*=.6;}
  else speed*=-.2;
  return {x,z,yaw,speed};
}
