import {bridgeDeck,bridgePoint,island,insidePark} from './park-data.js?v=20261223-garden';

// Route through both landings instead of letting a grid diagonal graze a railing.
// A single straight segment between landings keeps both companions on the deck.
export function findParkPath(start,destination,valid){
  const side=p=>bridgeDeck(p.x,p.z)?'deck':insidePark(p.x,p.z,island)?'island':'shore';
  const from=side(start),to=side(destination);
  if(from===to)return from==='deck'?(valid(destination.x,destination.z)?[destination]:[]):findPath(start,destination,valid);
  const landing=which=>bridgePoint(which==='island'?-.055:1.055);
  const lead=from==='deck'?[]:findPath(start,landing(from),valid);
  if(from!=='deck'&&!lead.length)return [];
  if(to==='deck')return valid(destination.x,destination.z)?[...lead,destination]:[];
  const exit=landing(to);
  const tail=findPath(exit,destination,valid);
  return tail.length?[...lead,exit,...tail]:[];
}
// Is the whole straight line walkable, and not only its two ends? The start itself may be blocked:
// whoever stands there needs a way out.
export function clearLine(from,to,valid,step=.12){
  const dx=to.x-from.x,dz=to.z-from.z,count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/step));
  for(let i=1;i<=count;i++)if(!valid(from.x+dx*i/count,from.z+dz*i/count))return false;
  return true;
}
// The closest walkable point within reach, for a tap on a bench or a tree and for anyone left inside one.
export function nearestValid(point,valid,reach=3.2){
  if(valid(point.x,point.z))return {x:point.x,z:point.z};
  for(let r=.2;r<=reach;r+=.2)for(let i=0;i<24;i++){
    const a=i/24*Math.PI*2,x=point.x+Math.cos(a)*r,z=point.z+Math.sin(a)*r;
    if(valid(x,z))return {x,z};
  }
  return null;
}
// One step that slides along an obstacle it meets at an angle. Walking straight into a wall still stops.
const slideTurns=[0,.35,-.35,.7,-.7,1.05,-1.05];
export function slideStep(from,dx,dz,valid){
  for(const turn of slideTurns){
    const c=Math.cos(turn),s=Math.sin(turn),x=from.x+(dx*c-dz*s)*c,z=from.z+(dx*s+dz*c)*c;
    if(valid(x,z))return {x,z};
  }
  return null;
}
// A* over a 1 m grid. Every leg, the first and the last included, is checked along its whole length,
// so a path never asks anyone to walk through the corner of a bench between two free cells.
export function findPath(start,destination,validPosition){
  if(!validPosition(destination.x,destination.z))return [];
  const direct=Math.hypot(start.x-destination.x,start.z-destination.z);
  const begin={x:start.x,z:start.z},standing=validPosition(start.x,start.z);
  if(direct<2&&clearLine(begin,destination,validPosition))return [{x:destination.x,z:destination.z}];
  const cells=new Map(),key=(x,z)=>x*4096+z;
  const free=(x,z)=>{const k=key(x,z);let v=cells.get(k);if(v===undefined)cells.set(k,v=validPosition(x,z));return v;};
  const open=[],closed=new Set();
  const push=node=>{let i=open.length;open.push(node);while(i){const up=(i-1)>>1;if(open[up].f<=node.f)break;open[i]=open[up];i=up;}open[i]=node;};
  const pop=()=>{
    const top=open[0],last=open.pop();
    if(open.length){
      let i=0;
      for(;;){let k=i*2+1;if(k>=open.length)break;if(k+1<open.length&&open[k+1].f<open[k].f)k++;if(open[k].f>=last.f)break;open[i]=open[k];i=k;}
      open[i]=last;
    }
    return top;
  };
  const add=(x,z,g,parent)=>{
    push({x,z,g,k:key(x,z),f:g+Math.hypot(x-destination.x,z-destination.z),parent});
  };
  // Join the grid at any nearby cell that can be reached in a straight line. From inside an obstacle
  // every free cell around it will do, the near ones first: the nearest alone may be a dead end.
  const ox=Math.round(begin.x),oz=Math.round(begin.z);
  const join=!standing?4:ox===begin.x&&oz===begin.z?0:2;
  for(let dx=-join;dx<=join;dx++)for(let dz=-join;dz<=join;dz++){
    const x=ox+dx,z=oz+dz;
    if(free(x,z)&&(!standing||clearLine(begin,{x,z},validPosition)))add(x,z,Math.hypot(x-begin.x,z-begin.z)*(standing?1:4),null);
  }
  let end=null;
  while(open.length){
    const node=pop();if(closed.has(node.k))continue;
    // The line into a cell is checked when its turn comes: most candidates never need it.
    if(node.parent&&!clearLine(node.parent,node,validPosition,.25))continue;
    closed.add(node.k);
    if(Math.hypot(node.x-destination.x,node.z-destination.z)<1.5&&clearLine(node,destination,validPosition)){end=node;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const x=node.x+dx,z=node.z+dz;
      if(closed.has(key(x,z))||!free(x,z)||!free(x,node.z)||!free(node.x,z))continue;
      add(x,z,node.g+Math.hypot(dx,dz),node);
    }
  }
  if(!end)return [];
  const path=[];for(let node=end;node;node=node.parent)path.unshift({x:node.x,z:node.z});
  path.push({x:destination.x,z:destination.z});
  // The first cells may lie behind the walker: start at the furthest early one in plain sight.
  let skip=0;for(let i=1;i<Math.min(4,path.length);i++)if(clearLine(begin,path[i],validPosition))skip=i;
  return path.slice(skip);
}
export function nearestReachableBench(position,benches,validPosition,pointForBench){
  const sorted=[...benches].sort((a,b)=>Math.hypot(position.x-a.x,position.z-a.z)-Math.hypot(position.x-b.x,position.z-b.z));
  for(const bench of sorted){
    // A blocked center approach must not make an otherwise usable bench vanish.
    for(const [x,z] of [[0,2.4],[-1.2,2.4],[1.2,2.4],[0,3.1],[-1.8,2.1],[1.8,2.1]]){
      const approach=pointForBench(bench,x,z);
      if(!validPosition(approach.x,approach.z))continue;
      const path=findParkPath(position,approach,validPosition);if(path.length)return {bench,approach,path};
    }
  }
  return null;
}
export function findPicnicRoute(position,picnicSpots,validPosition){
  return nearestReachableBench(position,picnicSpots,validPosition,
    (spot,dx,dz)=>({x:spot.x+dx,z:spot.z+dz}));
}
export function trailGraph(trails){
  const adjacency=new Map();
  trails.forEach((edge,index)=>{for(const node of [edge.from,edge.to]){if(!adjacency.has(node))adjacency.set(node,[]);adjacency.get(node).push(index);}});
  return adjacency;
}
export function nextTrail(trails,graph,node,previous,visits){
  const choices=(graph.get(node)||[]).filter(i=>i!==previous);
  if(!choices.length)throw new Error(`Disconnected walking trail at ${node}`);
  choices.sort((a,b)=>(visits[a]||0)-(visits[b]||0)||a-b);
  const index=choices[0];return {index,forward:trails[index].from===node};
}
