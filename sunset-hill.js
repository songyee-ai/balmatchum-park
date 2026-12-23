import * as THREE from './vendor/three.module.min.js';

export function watchingSunset(state,bench){
  return state.started && state.rest && state.restPhase==='seated' && state.bench===bench && state.evening;
}

// Local +Z points west, towards the sunset. The tree is on the left when viewed from behind.
export function createSunsetHill({scene,bench,benchPoint,terrainHeight,onRoad,reducedMotion}){
  const root=new THREE.Group();
  root.name='Wisteria hill';
  root.position.set(bench.x,bench.y,bench.z);root.rotation.y=bench.rotation;scene.add(root);
  let seed=1729;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {sin,cos,PI}=Math;
  const v=(...xyz)=>new THREE.Vector3(...xyz);
  const batches=new Map(),dummy=new THREE.Object3D();
  function oval(batch,color,x,y,z,w,h,d,tilt=0,yaw=0){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw,tilt,'YXZ');dummy.updateMatrix();
    if(!batches.has(batch))batches.set(batch,[]);
    batches.get(batch).push([dummy.matrix.clone(),new THREE.Color(color)]);
  }
  function tube(points,r,color){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>v(...p)));
    const branch=new THREE.Mesh(new THREE.TubeGeometry(curve,20,r,8,false),new THREE.MeshStandardMaterial({color}));
    root.add(branch);branch.castShadow=true;
    return curve;
  }
  for(let k=0;k<3;k++){
    const path=[];
    for(let j=0;j<=12;j++){
      const a=2*PI*k/3+j*.42,t=j/12;
      path.push([3.52+.31*cos(a)-t*t*.75,3.98*t-.19,.3*sin(a)]);
    }
    tube(path,.245,['#968065','#a79371','#b39a78'][k]);
    tube([[3.5,.55,0],[3.5+.48*cos(k*2),.17,.48*sin(k*2)],[3.5+cos(k*2),-.12,sin(k*2)]],.16,'#a18a6c');
  }
  for(const [x,y,z] of [[-2.6,4.7,0],[.3,5.2,1],[1,5,-1],[4.9,4.7,0],[4,5,.8]]){
    tube([[3.42,2.45,0],[3+(x-3)*.27,3.64,z*.5],[x*.76+.75,4.03,z],[x,y,z]],.15,'#a79371');
  }
  // Overlapping crowns with a fringe of individual leaves and pendant racemes.
  for(let i=0;i<33;i++){
    const a=i*2.4,r=Math.sqrt(i/33);
    const x=1+3.95*r*cos(a),z=1.98*r*sin(a),y=5.72-r*r+rand()*.28;
    oval('crown',['#8ea571','#a0b47e','#b0bf8a','#92a977'][i%4],x,y,z,1.22,.84,1.03);
    for(let j=0;j<20;j++){
      const u=rand()*6.28,b=rand()*2-1,s=Math.sqrt(1-b*b);
      if(j<6)oval('leaves',['#a0b47e','#8ea571','#9daf79','#b0bf8a'][j%4],x+s*1.16*cos(u),y+.79*b,z+s*sin(u),.14,.29,.09,u,u*.5);
    }
  }
  for(let i=0;i<52;i++){
    const a=i*2.4,r=.74+rand()*.28,x=1+4.25*r*cos(a),z=2.35*r*sin(a);
    const length=.55+rand()*.74,base=4.76+rand()*.22;
    if(i>=30)continue;
    for(let j=0;j<22;j++){
      const t=j/22,w=.129*(1-.66*t),u=j*2.4;
      oval('wisteria',['#c4b5d5','#ac9dbf','#dbcee1','#b9a8ce'][j%4],x+w*cos(u),base-length*t,z+w*sin(u),w,w*1.27,w,.28*cos(u));
    }
  }
  // Three strings follow the outer green canopy, leaving the blossoms unlit.
  const bulbs=[],wires=[];
  for(let row=0;row<3;row++){
    const path=[];
    for(let j=0;j<=120;j++){
      const a=j*PI/60;
      path.push([1+(4.59-.65*row)*cos(a),4.85+row*.58+.14*cos(8*a+row), (3.06-.33*row)*sin(a)]);
    }
    const wire=tube(path,.014,'#747538');
    wires.push(root.children.at(-1));
    for(const p of wire.getSpacedPoints(52-row*6).slice(0,-1)){
      bulbs.push(p);oval('bulbs','#fff4ba',p.x,p.y,p.z,.052,.058,.052);
    }
  }
  function ground(x,z,margin){
    const p=benchPoint(bench,x,z);
    return onRoad(p.x,p.z,margin)?null:terrainHeight(p.x,p.z)-bench.y;
  }
  for(let i=0;i<100;i++){
    const x=(i%2?1:-1)*(2.41+rand()*2.3),z=rand()*3.3-1.8;
    if(Math.hypot(x-3.5,z)<.69)continue;
    const y=ground(x,z,.32);if(y===null)continue;
    const h=.28+rand()*.52;
    oval('flowers','#7c9a42',x,y+h/2,z,.022,h*.55,.022);
    oval('flowers','#93b14b',x+.08,y+h*.32,z,.084,.23,.07,-.72);
    const color=['#f097ab','#fff1df','#ffc060','#fdc4cd'][Math.floor(rand()*4)];
    for(let j=0;j<6;j++){
      const a=j*PI/3;
      oval('flowers',color,x+.119*cos(a),y+h+.083*sin(a),z+.082*sin(a),.094,.069,.077,a);
    }
    oval('flowers','#ffb233',x,y+h+.045,z-.043,.074,.065,.068);
  }
  for(let i=0;i<255;i++){
    const a=i*2.4,r=5.3+rand()*5.9,x=cos(a)*r,z=sin(a)*r;
    if(Math.abs(x)<2.8&&z<0)continue;
    const y=ground(x,z,.72);if(y===null)continue;
    for(let j=0;j<6;j++){
      const dx=x+rand()*.76-.38,dz=z+rand()*.6-.3,h=.53+rand()*.71;
      const slope=ground(dx,dz,.23);if(slope===null)continue;
      const lean=rand()*.64-.17;
      oval('grass',j%2?'#b2b45a':'#98a04c',dx,slope+h*.4,dz,.055,h*.68,.043,lean);
      if(j%2===0)continue;
      const tip=dx-h*.86*sin(lean);
      oval('grass','#cbb668',tip,slope+h*.78,dz,.026,h*.53,.022,lean);
      for(let q=0;q<5;q++)oval('grass',j===1?'#ffe7bb':'#f8d79e',tip-.07*q,slope+h*1.16+.115*q-.009*q*q,dz,.086-.009*q,.18-.012*q,.065,.32+.17*q);
    }
  }
  for(let i=0;i<680;i++){
    const x=rand()*16-8,z=rand()*14-9;
    if(Math.hypot(x,z)>9||Math.abs(x)<2.2&&Math.abs(z)<1.2)continue;
    const y=ground(x,z,.16);if(y===null)continue;
    const h=.04+.084*rand();
    for(const dir of [-1,1])oval('turf',i%2?'#b5ba62':'#9bad54',x+dir*.04,y+h*.45,z,.023,h,.023,-dir*.4);
  }
  const parts={};
  for(const [kind,list] of batches){
    const geo=new THREE.SphereGeometry(1,kind==='crown'?12:6,kind==='crown'?8:4);
    const material=kind==='bulbs'?new THREE.MeshBasicMaterial({toneMapped:false}):new THREE.MeshStandardMaterial({roughness:.93});
    const mesh=new THREE.InstancedMesh(geo,material,list.length);
    list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    mesh.castShadow=kind==='crown';mesh.receiveShadow=kind!=='bulbs';
    root.add(mesh);parts[kind]=mesh;
  }
  const glow=new THREE.Points(new THREE.BufferGeometry().setFromPoints(bulbs),new THREE.ShaderMaterial({
    uniforms:{light:{value:0},size:{value:24}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'uniform float size; void main(){gl_PointSize=size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float light;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.52,.09,light*pow(max(0.,1.-2.*d),3.));}'
  }));
  root.add(glow);
  const light=new THREE.PointLight('#ffb956',0,7);light.position.set(1,3.7,-1.6);root.add(light);
  const vista=makeVista();root.add(vista);
  let level=0,opacity=1;
  const foliage=[parts.crown,parts.leaves,parts.wisteria,...wires];
  const sample=v(0,0,0);
  function coversWalker(targets){
    if(root.position.distanceToSquared(targets[0])>256)return false;
    for(const target of targets)for(const x of [-2,1,4]){
      sample.set(x,5,0).applyMatrix4(root.matrixWorld).sub(target).applyQuaternion(inverse);
      if(sample.z>0&&sample.x**2/7+sample.y**2/4<1)return true;
    }
    return false;
  }
  const inverse=new THREE.Quaternion();
  return {vista,update(dt,time,evening,watching,viewHeight,pixels,camera,targets){
    inverse.copy(camera.quaternion).invert();
    const fade=!watching&&coversWalker(targets);
    const next=fade ? .26:1;
    opacity=reducedMotion||Math.abs(opacity-next)<.01?next:THREE.MathUtils.damp(opacity,next,13,dt);
    for(const mesh of foliage){
      mesh.material.transparent=opacity<1;
      mesh.material.depthWrite=opacity===1;
      mesh.material.opacity=opacity;
    }
    for(const wire of wires)wire.visible=level>.03;
    level=reducedMotion?Number(evening):THREE.MathUtils.damp(level,Number(evening),1.65,dt);
    vista.visible=watching;vista.material.uniforms.dusk.value=level;
    parts.bulbs.visible=glow.visible=level>.015&&opacity>.6;
    parts.bulbs.material.color.setScalar(level);
    glow.material.uniforms.light.value=level*.62;
    glow.material.uniforms.size.value=Math.max(2,pixels/viewHeight*.49);
    light.intensity=level*4.5;
    if(!reducedMotion){
      parts.leaves.position.x=.034*sin(time*1.22);
      parts.wisteria.position.x=.046*sin(time*1.22-.6);
      parts.grass.position.x=.056*sin(time*1.42);
    }
  }};
}

// A distant valley for the orthographic bench view only. Keep the real foreground and hill.
function makeVista(){
  const vista=new THREE.Mesh(new THREE.PlaneGeometry(96,38),new THREE.ShaderMaterial({
    uniforms:{dusk:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){ p=position.xy+vec2(0.,9.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 p;uniform float dusk;
    void main(){
      float h=smoothstep(.4,10.,p.y);
      vec3 horizon=mix(vec3(1.,.94,.78),vec3(1.,.56,.24),dusk);
      vec3 sky=mix(horizon,mix(vec3(.32,.66,1.),vec3(.28,.13,.5),dusk),h);
      float w=p.y+.20*sin(p.x*.83)+.09*sin(p.x*2.1);
      float clouds=smoothstep(.4,1.,sin(w*4.3+.5*sin(p.x)+.2*sin(9.*w))*.5+.5)*smoothstep(.1,.9,sin(p.x*.7+w))*.54;
      sky+=vec3(.19,.125,.086)*clouds;
      float d=distance(p,vec2(2.78,5.6-3.93*dusk));
      sky+=dusk*vec3(.95,.44,.075)*exp(-d*.77);
      sky=mix(sky,vec3(1.,.96,.46),dusk*(1.-smoothstep(.45,.47,d)));
      for(int i=0;i<5;i++){
        float n=float(i),x=p.x+n*13.;
        float ridge=1.19-.45*n+.26*sin(x*.63)+.12*sin(x*1.58)+.028*sin(x*5.3);
        vec3 hills=mix(vec3(.55,.69,.68)-n*vec3(.081,.046,.117),vec3(.82,.39,.35)-n*vec3(.134,.052,.05),dusk);
        sky=mix(sky,hills,1.-smoothstep(ridge-.015,ridge+.015,p.y));
      }
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  }));
  vista.position.set(0,9,5.7);vista.rotation.y=Math.PI;vista.visible=false;
  return vista;
}
