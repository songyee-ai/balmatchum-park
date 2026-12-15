import {bridgeDeck,bridgePoint,island,insidePark} from './park-data.js?v=20261215-hills';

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
// A* uses the same clearance check for diagonals and their adjoining cells.
export function findPath(start,destination,validPosition){
  if(!validPosition(destination.x,destination.z))return [];
  const origin={x:Math.round(start.x),z:Math.round(start.z)};
  const key=(x,z)=>`${x},${z}`;
  const open=[{...origin,g:0,f:0,parent:null}],best=new Map([[key(origin.x,origin.z),0]]);
  let end=null,iterations=0;
  while(open.length&&iterations++<18000){
    open.sort((a,b)=>a.f-b.f);const node=open.shift();
    if(Math.hypot(node.x-destination.x,node.z-destination.z)<.8){end=node;break;}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const x=node.x+dx,z=node.z+dz;
      if(!validPosition(x,z)||!validPosition(node.x+dx,node.z)||!validPosition(node.x,node.z+dz))continue;
      const g=node.g+Math.hypot(dx,dz),k=key(x,z);if((best.get(k)??Infinity)<=g)continue;
      best.set(k,g);open.push({x,z,g,f:g+Math.hypot(x-destination.x,z-destination.z),parent:node});
    }
  }
  if(!end||!validPosition(destination.x,destination.z))return [];
  const path=[];while(end.parent){path.unshift({x:end.x,z:end.z});end=end.parent;}
  path.push({x:destination.x,z:destination.z});return path;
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
  // Allow for the walker rounding grid corners as it approaches a waypoint.
  // A diagonal beside a tree or the narrow end of a bench needs extra clearance.
  const cells=new Map();
  function clearForPicnic(x,z){
    const key=x+','+z;
    if(!cells.has(key)){
      const clear=validPosition(x,z)&&validPosition(x-.5,z)&&validPosition(x+.5,z)
        &&validPosition(x,z-.5)&&validPosition(x,z+.5);
      cells.set(key,clear);
    }
    return cells.get(key);
  }
  return nearestReachableBench(position,picnicSpots,clearForPicnic,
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
