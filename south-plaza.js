import * as T from './vendor/three.module.min.js';

export function buildPlaza({scene,place,ball,box,cylinder,bench,tree,onRoad,obstacles,duskLighting,picnicTables,stumps}){
 const seats=picnicTables, roots=[];
 function bulb(parent,object){
   object.material=duskLighting.lanternMaterial;
   duskLighting.addBulb(parent,object.position);
 }
 let seed=137;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math;
 const wood='#ae8056',honey='#d2ad79',sage='#74885a';
 function deck(x,z,w,len){
  const g=place(x,z);g.position.y=0;
  const n=Math.round(len/.47);
  for(let i=0;i<n;i++)box(i%3?'#dabe94':'#cfad81',[0,.09,(i+.5)*len/n-len/2],[w,.13,len/n-.018],g);
  for(const s of [-1,1])box(wood,[s*w/2,.09,0],[.12,.16,len],g);
  return g;
 }
 const site=deck(32,60,5.3,10.3);site.userData.seatScenery=true;
 roots.push(site);
 for(const s of [-1,1]){
  for(const t of [-1,0,1]){
    const x=s*2.4,z=t*4.48;
    obstacles.push({x:32+x,z:60+z,r:.29});
    box(wood,[x,1.92,z],[.23,3.7,.23],site);
    box('#9e8265',[x,.36,z],[.39,.43,.39],site);
    for(const r of [-1,1])if(t*r<=0)box(honey,[x,3.18,z+r*.45],[.15,1.36,.15],site).rotation.x=r*.79;
  }
  box(wood,[s*2.4,3.82,0],[.27,.29,10.4],site);
 }
 for(let i=-7;i<=7;i++)box('#c69965',[0,4.04,i*.701],[5.82,.23,.18],site);
 for(let s of [-1,1])for(let i=0;i<43;i++){
  const z=rand()*10-5,x=s*(1.92+rand()*.72);
  ball(['#799859','#91af67','#b1bf71'][i%3],[x,4.15+rand()*.11,z],[.46+rand()*.52,.26,.58],site);
  if(i%2===0)for(let j=0;j<5+i%3;j++)ball(i%2?'#dfbfdc':'#bca0d5',[s*2.69,4-j*.14,z],[.168-.021*j,.14,.168-.021*j],site,false);
 }
 for(const z of [-4.45,0,4.45]){
  const points=[];
  for(let i=0;i<17;i++){
   const x=(i-8)*.3,y=3.72-.56*(1-x*x/5.76);
   points.push(new T.Vector3(x,y,z));
   if(i%2===1){cylinder('#715b43',[x,y-.08,z],[.034,.16,.034],site,false);bulb(site,ball('#fff3bd',[x,y-.2,z],[.11,.14,.11],site,false));}
  }
  site.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),22,.017,5),new T.MeshStandardMaterial({color:'#746346'})));
 }
 seats.forEach(([x,z],i)=>{
  // Each table stays a group of its own (not batched) so the one in front of a seated view can step aside.
  const g=place(x,z);g.position.y=.16;g.userData.seatScenery=g.userData.gardenTable=true;
  box('#bfa98a',[0,1.05,0],[2.6,.17,1.4],g);
  for(const side of [-1,1]){
    box('#c7b18e',[0,.57,side*1.05],[2.6,.14,.45],g);
    box('#87917b',[side*.8,.5,0],[.16,1,1.6],g);
  }
  obstacles.push({x,z,r:1.7});
  // The friend sits at the east end of the bench, so that end of the table is left clear for photos.
  const c=i?'#e59777':'#9caf89';
  box('#ae6840',[-.65,1.31,0],[.65,.33,.51],g);
  box('#edc385',[-.65,1.48,0],[.69,.06,.55],g);
  for(const side of [-1,1])box('#8e5b40',[-.65+side*.18,1.5,0],[.048,.05,.57],g);
  cylinder('#698d80',[-1.12,1.4,.2],[.115,.52,.115],g);
  cylinder('#fff3d3',[-1.12,1.69,.2],[.12,.09,.12],g);
  ball('#df7451',[-.16,1.29,-.3],[.16,.155,.16],g);
  ball('#769450',[-.1,1.46,-.3],[.09,.035,.048],g);
  box(c,[.1,1.149,0],[.74,.025,1.43],g,false);
  for(const s of [-1,1])box(c,[.1,1.03,s*.71],[.74,.24,.023],g,false);
  cylinder('#f1e6c9',[.1,1.305,0],[.117,.29,.117],g);
  for(let k=0;k<5;k++){
   const a=k*2.512;
   cylinder(sage,[.1+cos(a)*.063,1.5,sin(a)*.063],[.014,.34,.014],g,false);
   ball(k%2?'#fff1d4':'#efa873',[.1+cos(a)*.107,1.67-.03*k,sin(a)*.107],[.091,.08,.086],g,false)
  }
 });

 for(const seat of stumps){
  const {x,z,r,rotation}=seat;
  const g=place(x,z), bark='#935b3c';
  g.rotation.y=rotation;
  roots.push(g);
  obstacles.push({x,z,r:r+.08});
  cylinder(bark,[0,.39,0],[r,.78,r],g);
  for(let i=0;i<11;i++){
   const a=i*PI*2/11+rand()*.08,h=.59+rand()*.18;
   const b=cylinder(i%2?'#a56b45':'#b07a50',[cos(a)*r*.86,h/2,sin(a)*r*.86],[.112+rand()*.042,h,.13],g);b.rotation.y=-a;b.rotation.z=.07+rand()*.13;
   if(i%3===0)ball('#95613f',[cos(a)*r,.07,sin(a)*r],[.23,.17,.21],g);
  }
  cylinder('#804f36',[0,.747,0],[r+.045,.068,r+.045],g);
  cylinder('#efc383',[0,.78,0],[r-.03,.04,r-.03],g);
  for(const f of [.22,.52,.78]){
    const ring=new T.Mesh(new T.RingGeometry(r*f-.016,r*f,30),new T.MeshStandardMaterial({color:'#c18a54'}));
    const attr=ring.geometry.attributes.position;
    for(let j=0;j<attr.count;j++){
      const t=j%31*PI/15,scale=1+.043*sin(t*3+x)+.035*cos(t*5+z);
      attr.setXY(j,attr.getX(j)*scale,attr.getY(j)*scale);
    }
    ring.rotation.x=-PI/2;ring.position.set(-.032,.802,.012);g.add(ring)
  }
  for(let i=0;i<6;i++){const a=i*.34+2.77;ball(i%2?'#94b16b':'#7c995b',[cos(a)*.77,.09,sin(a)*.77],[.13,.16,.12],g)}
  const side=x<8?-1:1;
  for(let i=0;i<2;i++){
    const u=side*(r+.17+.18*i),v=-.08-.18*i;
    cylinder('#fae9b9',[u,.09,v],[.046,.18,.046],g);
    ball(i?'#d59559':'#ce6848',[u,.2,v],[.13,.092,.13],g);
  }
 }
 // Tall crowns frame the lawn, with a lower flowering tree on the east.
 for(const [x,z,s,v] of [[-3,43,1.1,0],[-2,50,1.2,2],[0,60,1,1],[4,66,1,0],[7,68,.9,2],[11,69,1,1],[20,70,1.2,0],[23,69,.9,2],[30,68,1,1],[35,66,1.2,2],[37,63,1.3,0],[36,56,1,1],[34,52,1,2],[29,49,1,0],[18.6,41,1.1,0],[15,59,1.1,0],[11,59,.9,2],[5,58.8,1,1],[8,59.1,1.23,0],[1.8,57.5,.91,2],[18.4,58.5,1.1,1]]){
  if(!onRoad(x,z,.65))tree(x,z,s,v,true);
 }
 deck(15,68,6.4,2.85);
 bench(15,68.26,PI,'남쪽 숲 벤치');
 
 function lamp(x,z,h=1.21){
  const g=place(x,z);
  cylinder('#777c63',[0,h*.5,0],[.09,h,.09],g);
  const light=cylinder('#fff0be',[0,h+.17,0],[.184,.34,.184],g);
  light.material=duskLighting.lanternMaterial;duskLighting.addLantern(g,h+.17);
  cylinder('#657355',[0,h+.38,0],[.24,.095,.24],g);
  ball('#657355',[0,h+.43,0],[.19,.088,.19],g);
 }
 for(const [x,z] of [[1,51],[15,51],[10,64.7],[21,66],[29.6,54],[29.6,65]])if(!onRoad(x,z,.36))lamp(x,z);
 const palette=[['#fff2cc','#ecb153','#fff8ee'],['#ecad9d','#ffe3c9','#f7ce88'],['#b4a1d0','#f7e8ff','#eee2d0']];
 const dots=[],stems=[];
 for(const [cx,cz,rx,rz,pal] of [[-1.3,49,1.4,2,0],[16.5,43,.92,2.1,0],[4,58,2,1,1],[11,68,1.6,1,0],[20,68,1.4,1,2],[32,53.7,2.8,.8,2],[32,66,2.5,.7,2],[35.7,59,1,3,1],[23,60,1.3,.74,0]]){

  const n=Math.ceil(rx*rz*12);
  for(let i=0;i<n;i++){
   const a=rand()*PI*2,r=Math.sqrt(rand()),x=cx+rx*r*cos(a),z=cz+rz*r*sin(a);
   if(onRoad(x,z,.36)||seats.some(([a,b])=>Math.hypot(x-a,z-b)<2.01)||(x>2.8&&x<13.2&&z>48.05&&z<54.1))continue;
   if(i%5===0)dots.push([x,.22,z,.46,.43,.51,['#88a862','#a5ba79','#87995c'][i%3]]);
   for(let j=0;j<3;j++){
    const X=x+.245*cos(j*2.09),Z=z+.245*sin(j*2.09),h=.38+rand()*.42;
    stems.push([X,h*.5,Z,.021,h,.021,sage]);
    dots.push([X,h,Z,.148,.129,.148,palette[pal][i%3]],[X+.074,h*.53,Z,.154,.06,.091,'#92ab6e']);
   }
  }
 }
 for(let i=0;i<74;i++){
   const x=-1+rand()*18,z=39+rand()*10;
   if(onRoad(x,z,.42)||stumps.some(s=>Math.hypot(s.x-x,s.z-z)<1.9))continue;
   for(let j=-1;j<=1;j++)dots.push([x+j*.087,.038,z+rand()*.12,.065,.048+rand()*.072,.058,j===1?'#a6ba74':'#91ad6c']);
   if(i%4===0){
     stems.push([x,.1,z,.012,.2,.012,sage]);
     for(let k=0;k<5;k++)dots.push([x+.062*sin(k*1.257),.2,z+.062*cos(k*1.257),.053,.04,.053,'#fff7e0']);
     dots.push([x,.23,z,.052,.04,.052,'#ffbc59']);
   }
 }
 for(const [geo,list] of [[new T.SphereGeometry(1,8,6),dots],[new T.CylinderGeometry(1,1,1,5),stems]]){
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),list.length),o=new T.Object3D();
  list.forEach(([x,y,z,w,h,d,c],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c))});
  mesh.receiveShadow=true;scene.add(mesh);
 }
 const {stage,mics}=concert({place,ball,box,cylinder,bulb});
 roots.push(stage);
 for(let i=-4;i<=4;i++)for(const z of [50.65,51.7,52.75,53.8])obstacles.push({x:8+i,z,r:.73});
 for(const x of [5,6,7,8,9,10,11])obstacles.push({x,z:49.7,r:.66});
 batchDecor(scene,roots);
 return mics;
}
function concert({place,ball,box,cylinder,bulb}){
 const g=place(8,52.45),wood='#ac754c',pale='#e0b880',cream='#fff0c9',green='#6f9364';
 function beam(a,b,r,c){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),line=B.clone().sub(A);
  const m=cylinder(c,A.lerp(B,.5).toArray(),[r,line.length(),r],g);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize());
 }
 for(let i=0;i<16;i++){
  const z=(i-7.5)*.292,w=9.6-.27*Math.max(0,Math.abs(i-7.5)-4);
  box(i%3?'#d5a46d':'#dfb985',[0,.405,z],[w,.8,.282],g);
 }
 for(let i=0;i<3;i++)box('#e2b882',[0,.105*(i+1),-3.39+i*.42],[4.25-i*.2,.21*(i+1),.425],g);
 for(const s of [-1,1]){
  for(const z of [.08,1.91])cylinder(wood,[4.14*s,2.48,z],[.122,4.6,.122],g);
  beam([s*4.14,3.66,1.91],[s*3,4.95,1.91],.084,wood);
  for(let j=0;j<3;j++)box(wood,[s*4.29,1.23+j*.37,1],[.13,.11,2.06],g);
  box('#765e4f',[s*3.64,1.34,-1.25],[.72,1.08,.65],g);
  for(let i=0;i<2;i++)cylinder('#423d39',[s*3.64,1.14+i*.48,-1.59],[i?.132:.22,.055,i?.132:.22],g).rotation.x=1.57;
  box('#aa784e',[s*3.35,.394,-2.59],[2.25,.68,.8],g);
  for(let k=0;k<20;k++){
   const x=s*3.35+Math.sin(5*k)*.96,z=-2.57+Math.cos(9*k)*.29;
   ball(green,[x,.87,z],[.29,.28,.27],g);
   ball([cream,'#f5ac67','#ee9394'][k%3],[x,1.01+.18*Math.cos(k),z],[.144,.16,.139],g);
  }
 }
 const h=x=>4.86+.97*(1-x*x/25);
 for(let i=0;i<17;i++){
  const x=(i-8)*.59,y=h(x),m=box(i%2?'#ce8061':'#ffedc3',[x,y,.76],[.609,.123,3.99],g);
  m.rotation.z=-x*.077;
  const f=ball(i%2?'#ce8061':'#ffedc3',[x,y-.115,-1.22],[.316,.26,.074],g);f.rotation.z=m.rotation.z;
 }
 for(const z of [1.96,-.16])for(let j=0;j<20;j++){
  const x=j*.5-5;beam([x,h(x)-.14,z],[x+.5,h(x+.5)-.14,z],.105,wood);
 }
 for(let i=0;i<25;i++){
  const x=(i-12)*.327;
  box(i%2?'#dda973':'#d19e6a',[x,2.12,2.08],[.312,2.74,.13],g);
 }
 for(const y of [1.1,3.42])box(wood,[0,y,1.97],[8.5,.145,.16],g);
 for(let j=0;j<32;j++){
  const x=j*.25-4,y=4.89-.15*(1-x*x/16);
  beam([x,y,-.28],[x+.25,4.89-.15*(1-(x+.25)**2/16),-.28],.021,'#674a32');
  if(j%2===1)bulb(g,ball('#fff4bd',[x,y-.104,-.28],[.084,.123,.084],g));
 }
 const sign=cylinder('#79986f',[0,3.45,1.81],[.99,.148,.99],g);sign.rotation.x=Math.PI/2;

 ball(cream,[0,3.28,1.71],[.435,.32,.071],g);
 for(const s of [-1,1]){
  ball(cream,[s*.19,3.82,1.71],[.141,.188,.064],g);
  ball(cream,[s*.51,3.64,1.71],[.122,.155,.064],g);
  for(let j=0;j<2;j++){
   const x=s*(1.55+j*.85),y=2.87+.31*j;
   ball(cream,[x,y,1.93],[.155,.107,.051],g);
   beam([x-.12,y,1.93],[x-.12,y+.55,1.93],.036,cream);
   beam([x-.12,y+.55,1.93],[x-.34,y+.49,1.93],.042,cream);
  }
 }
 const mics=new T.Group();g.add(mics);
 for(const [x,y] of [[1.52,2.59],[-1.52,1.45]]){
  const start=g.children.length;
  cylinder('#514b42',[x,.85,-1.23],[.276,.06,.276],g);
  beam([x,.85,-1.23],[x,y,-1.23],.032,'#514b42');
  beam([x,y,-1.36],[x,y+.09,-.93],.062,'#53403a');
  ball('#656565',[x,y+.09,-.93],[.119,.119,.119],g);
  mics.add(...g.children.slice(start));
 }
 return {stage:g,mics};
}

// Batch repeated small ornaments without baking the light sources or the animated trees.
function batchDecor(scene,roots){
 const batches=new Map();
 for(const root of roots){
   root.updateMatrixWorld(true);
   for(const m of root.children){
     if(!m.isMesh||m.material.map||m.material.emissive?.getHex()!==0||m.material.vertexColors)continue;
     const key=m.geometry.uuid+':'+m.castShadow;
     if(!batches.has(key))batches.set(key,[]);
     batches.get(key).push(m);
   }
 }
 for(const items of batches.values()){
   if(items.length<5)continue;
   const first=items[0],batch=new T.InstancedMesh(first.geometry,new T.MeshStandardMaterial({roughness:.87}),items.length);
   batch.castShadow=first.castShadow;batch.receiveShadow=true;
   items.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);batch.setColorAt(i,m.material.color);m.removeFromParent()});
   scene.add(batch);
 }
}

// A short original call-and-response: the walker sings a phrase, the friend answers an octave up.
// A soft bass and chord keep time underneath; the dance adds a light beat. Notes and poses share one clock.
export function createShow(mics){
 let audio,output,elapsed=0,last=-1;
 const motif=[0,4,7,9,7,4,2,4,5,9,12,9,7,4,2,0,4,7,9,12,11,7,5,2,5,4,2,7,4,2,0,null];
 // One chord per four notes: C Am F C, Am G F C.
 const chords=[[0,4,7],[9,12,16],[5,9,12],[0,4,7],[9,12,16],[7,11,14],[5,9,12],[0,4,7]];
 const pitch=tone=>261.626*2**(tone/12);
 function stop(){
   mics.visible=true;
   if(output){const old=output;old.gain.setTargetAtTime(0,audio.currentTime,.08);setTimeout(()=>old.disconnect(),600);}
   output=null;elapsed=0;last=-1;
 }
 function start(){
   stop();
   const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
   if(!Context)return;
   audio??=new Context();
   audio.resume().catch(()=>{});
   // Follows the volume chosen for the park's birdsong (30% until one is chosen).
   let volume=30;
   try{const saved=Number(localStorage.getItem('little-paw-park.nature-volume'));if(saved>0)volume=saved;}catch{/* default volume */}
   const soften=audio.createBiquadFilter();soften.type='lowpass';soften.frequency.value=2600;soften.Q.value=.3;
   output=audio.createGain();output.gain.value=.5*Math.min(1,Math.max(.12,volume/100));
   output.connect(soften).connect(audio.destination);
 }
 // One rounded note: a quick soft attack, then it fades away on its own.
 function voice(hz,at,length,peak,type='triangle',scoop=1){
   const osc=audio.createOscillator(),env=audio.createGain();
   osc.type=type;
   if(scoop===1)osc.frequency.setValueAtTime(hz,at);
   else{osc.frequency.setValueAtTime(hz*scoop,at);osc.frequency.exponentialRampToValueAtTime(hz,at+.07);}
   env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(peak,at+.025);
   env.gain.setTargetAtTime(0,at+.05,length/3.2);
   osc.connect(env).connect(output);osc.start(at);osc.stop(at+length*1.9);
   osc.onended=()=>{osc.disconnect();env.disconnect();};
 }
 // The dance beat: a low thump and a soft brush.
 function thump(at){
   const osc=audio.createOscillator(),env=audio.createGain();
   osc.frequency.setValueAtTime(150,at);osc.frequency.exponentialRampToValueAtTime(58,at+.11);
   env.gain.setValueAtTime(.5,at);env.gain.exponentialRampToValueAtTime(.001,at+.16);
   osc.connect(env).connect(output);osc.start(at);osc.stop(at+.18);
   osc.onended=()=>{osc.disconnect();env.disconnect();};
 }
 function note(i,dance,length){
   if(!output)return;
   const at=audio.currentTime+.02,bar=i>>2,beat=i&3;
   if(i===motif.length){
     // The last chord rings out, rolled from the bottom up.
     [-12,0,4,7,12].forEach((tone,k)=>voice(pitch(tone),at+k*.045,1.1,k?.2:.3,k?'triangle':'sine'));
     return;
   }
   const tone=motif[i],answer=i%8>=4,chord=chords[bar];
   if(tone!==null){
     if(answer){voice(pitch(tone+12),at,length*1.25,.3,'sine',.955);voice(pitch(tone+24),at,length*.7,.035,'sine');}
     else{voice(pitch(tone),at,length*1.5,.4);voice(pitch(tone+12),at,length*.8,.06,'sine');}
   }
   if(beat%2===0)voice(pitch(chord[0]-12-(chord[0]>=9?12:0)),at,length*1.6,.34,'sine');
   else chord.forEach(part=>voice(pitch(part-12),at,length*.9,.085));
   if(dance){
     if(beat%2===0)thump(at);
     voice(pitch(chord[2]),at+length/2,.09,.05);
   }
 }
 function advance(dt,dance,quiet){
   elapsed+=dt;mics.visible=!dance;
   const beat=(elapsed-1.55)/(dance?.32:.415),i=Math.floor(beat);
   if(i>=0&&i<=motif.length&&last!==i){last=i;note(i,dance,dance?.32:.415);}
   const entering=beat<0,finished=beat>=32;
   const phase=Math.PI*Math.max(0,Math.min(32,beat)),swing=Math.sin(phase)*(quiet?.24:1);
   const bounce=Math.abs(swing),side=dance?.36*swing:0;
   const lift=.805*Math.min(1,Math.max(0,(elapsed-.2)/.56));
   const z=48.25+3.75*Math.min(1,elapsed/1.48);
   const yaw=entering&&elapsed<1.1?0:Math.PI;
   const hop=dance?.285*bounce*bounce:(i%8>=4?.085*bounce:0);
   const layout={person:{x:9.22+side,y:lift,z},pet:{x:6.78+side,y:lift+hop,z},personYaw:yaw+side*.58,petYaw:yaw-side*.55};
   const wrists={};
   for(const s of [-1,1])wrists[s]=new T.Vector3(s*(dance?.75:.48),dance?1.78+s*swing*.69:1.56+(s===1?.64+.26*swing:.22*bounce),.32);
   return {layout,wrists:entering||finished?null:wrists,step:entering?Math.sin(elapsed*9)*.52:dance?swing*.69:0,hop,finished,done:beat>=35};
 }
 return {advance,start,stop};
}
