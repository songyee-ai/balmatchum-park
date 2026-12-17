import * as THREE from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const smooth=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b);
export function breeze(x,z,t){
  return sin(t*1.65-x*.46-z*.28)*.65+sin(t*.72-x*.31-z*.12)*.35;
}

// Keep stems rooted. Instance positions provide the phase of the passing gust.
function windGrass(mesh,clock){
  mesh.material=mesh.material.clone();
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.windClock=clock;
    shader.vertexShader='uniform float windClock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 p=instanceMatrix[3].xz;
      float gust=.65*sin(windClock*1.65-dot(p,vec2(.46,.28)))+.35*sin(windClock*.72-dot(p,vec2(.31,.12)));
      float tip=clamp(position.y/.36+.5,0.,1.);
      vec2 dir=vec2(.85,.52);
      transformed.xz+=vec2(dot(dir,normalize(instanceMatrix[0].xz)),dot(dir,normalize(instanceMatrix[2].xz)))*.085*gust*tip*tip;
    `);
  };
}

function planting(scene,birches,clear,height){
  let seed=1216;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const parts=[],blades=[],beds=[];
  const colors=[['#fff4cb','#eeb575'],['#cec1ec','#ffede5'],['#88b5ce','#e2eaff'],['#f5b3ab','#fff0be']];
  // Small crescents, with open sightlines between groups.
  const sites=[...birches.map(([x,z])=>[x,z,0]),[-39,-24,1],[-32,-16,1],[-26,-26,1],
    [46,3,2],[59,5,2],[55,16,2],[45,16,2],[24,-12,2],[31,-7,2],
    [-12,-64,0],[2,-75,0],[14,-79,3],[26,-76,3],[-35,24,1],[-26,17,1],
    [12,41,3],[24,37,3],[-18,31,0],[-61,-22,0],[-51,-17,0],[-52,-24,0]];
  for(const [cx,cz,palette] of sites){
    let center;
    for(let n=0;n<32;n++){
      const a=rand()*PI*2,r=1.5+rand()*3,x=cx+cos(a)*r,z=cz+sin(a)*r;
      if(clear(x,z)&&beds.every(b=>Math.hypot(b.x-x,b.z-z)>2.8)){center={x,z,palette};break;}
    }
    if(!center)continue;
    beds.push(center);
    for(let j=0;j<24;j++){
      const a=rand()*PI*2,r=Math.sqrt(rand()),x=center.x+cos(a)*r*1.85,z=center.z+sin(a)*r*.97;
      if(!clear(x,z)||Math.abs(x+51.65)<.94&&Math.abs(z+20.45)<4.3)continue;
      const y=height(x,z)+.03;
      if(j<3){
        const s=.2+rand()*.25;
        parts.push([x,y,z,s,s*.52,s*.8,'#b1ad97',a]);
        continue;
      }
      for(let k=0;k<5;k++){
        const angle=k*1.26+a,s=.65+rand()*.8;
        blades.push([x+.14*cos(angle),y+.18*s,z+.14*sin(angle),.65*s,s,.65*s,k%2?'#829d62':'#9eb572',angle]);
      }
      if(j%2)continue;
      const h=.28+rand()*.24,tint=colors[palette][j%4?0:1];
      parts.push([x,y+h/2,z,.023,h/2,.023,'#6c925b',0]);
      for(let k=0;k<5;k++){
        const angle=k*PI*.4+a;
        parts.push([x+.092*sin(angle),y+h,z+.092*cos(angle),.068,.052,.106,tint,angle]);
      }
      parts.push([x,y+h+.04,z,.068,.054,.068,'#e4a33e',0]);
    }
  }
  function batch(geo,list){
    const m=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.94}),list.length);
    const o=new THREE.Object3D();
    list.forEach(([x,y,z,w,h,d,color,a],i)=>{
      o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=a;o.updateMatrix();
      m.setMatrixAt(i,o.matrix);m.setColorAt(i,new THREE.Color(color));
    });
    m.receiveShadow=true;scene.add(m);return m;
  }
  batch(new THREE.SphereGeometry(1,6,4),parts);
  return {beds,grass:batch(new THREE.ConeGeometry(.085,.36,4),blades)};
}

function squirrel(scene,ball){
  const g=new THREE.Group(),head=new THREE.Group(),tail=new THREE.Group();
  scene.add(g);g.name='grove-squirrel';g.add(head,tail);
  const fur='#bf6936',cream='#ffe0ae',dark='#482d26';
  head.position.set(0,.47,.2);tail.position.set(0,.25,-.21);
  ball(fur,[0,.29,0],[.205,.25,.3],g);
  ball(cream,[0,.275,.126],[.168,.21,.203],g);
  ball(fur,[0,0,0],[.218,.2,.214],head);
  ball(cream,[0,-.065,.146],[.154,.097,.123],head);
  ball(dark,[0,-.02,.257],[.043,.033,.03],head);
  const paws=[];
  for(const side of [-1,1]){
    ball(fur,[side*.139,.155,-.04],[.07,.117,.06],head);
    ball('#f1ac81',[side*.14,.172,0],[.039,.07,.028],head);
    ball(dark,[side*.127,.026,.157],[.04,.051,.038],head);
    ball('#fff8df',[side*.131,.045,.187],[.013,.013,.012],head,false);
    paws.push(ball('#a95630',[side*.135,.083,-.11],[.091,.083,.159],g),
      ball(fur,[side*.124,.19,.22],[.067,.135,.066],g));
  }
  const curl=new THREE.CatmullRomCurve3([[0,0],[.18,-.24],[.45,-.32],[.65,-.18],[.67,-.04]].map(([y,z])=>new THREE.Vector3(0,y,z)));
  const plume=new THREE.TubeGeometry(curl,16,.2,10,false),points=plume.attributes.position;
  const v=new THREE.Vector3();
  for(let i=0;i<=16;i++){
    const center=curl.getPointAt(i/16),radius=.47+.61*sin(i*PI/16);
    for(let j=0;j<=10;j++){
      const k=i*11+j;
      v.fromBufferAttribute(points,k).sub(center).multiplyScalar(radius).add(center);
      points.setXYZ(k,v.x,v.y,v.z);
    }
  }
  plume.computeVertexNormals();
  const brush=new THREE.Mesh(plume,new THREE.MeshStandardMaterial({color:fur}));
  tail.add(brush);ball(cream,[0,.66,-.036],[.108,.108,.135],tail);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.31,16),new THREE.MeshBasicMaterial({color:0x493c23,transparent:true,opacity:.17,depthWrite:false}));
  shadow.rotation.x=-PI/2;scene.add(shadow);
  let clock=0;
  return (dt,near,actors,reduced)=>{
    g.visible=shadow.visible=near;
    if(!near)return;
    const blocked=actors.some(p=>Math.abs(p.x+51.65)<2&&Math.abs(p.z+20.45)<3);
    if(!reduced&&!(blocked&&clock%10>=2.38&&clock%10<2.5))clock+=dt;
    const side=Math.floor(clock/10)%2?-1:1,phase=clock%10;
    const u=smooth(phase,2.5,5.8),run=sin(PI*u),hop=u*PI*8;
    const x=-51.65+sin(u*PI)*.55,z=-20.45+side*(u-.5)*6.8;
    const ground=.023+.04*run;
    g.position.set(x,ground+.29*Math.abs(sin(hop))*run,z);
    shadow.position.set(x,ground+.005,z);
    g.rotation.y=(side===1?0:PI)+.22*cos(u*PI)*side+1.4*smooth(phase,6,7)*side+side*(PI-1.4)*smooth(phase,8,10);
    g.rotation.x=.33*run+.15*sin(2*hop)*run;
    tail.rotation.x=-.48*run+.11*sin(clock*3);
    head.rotation.y=.44*sin(clock*2)*(1-run);
    head.rotation.z=.19*sin(clock*1.7);
    paws.forEach((paw,i)=>paw.rotation.x=(i%2?-1:1)*run*sin(hop*2)*.85);
  };
}

export function flowerFlight(t,i){
  const a=(t*.105+i*.37)%1;
  return smooth(a,.18,.48)*(1-smooth(a,.69,1));
}

function fireflies(scene,beds){
  const vertices=[];
  for(const {x,z} of beds)for(let i=0;i<4;i++)vertices.push(x+sin(i*23+x),.55+i*.21,z+cos(i*17+z));
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const mat=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{clock:{value:0},light:{value:0}},
    vertexShader:`
      uniform float clock; varying float glow;
      void main(){
        float a=position.x*3.+position.z*5.+position.y*17.;
        float t=clock*(.65+.22*cos(a))+a;
        vec3 p=position+vec3(.44*sin(t),.24*cos(t*1.3),.39*cos(t));
        glow=.14+.86*pow(.5+.5*sin(t*1.5),3.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(65.*projectionMatrix[1][1]/gl_Position.w,6.,22.);
      }`,
    fragmentShader:`
      uniform float light; varying float glow;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.88,.32,light*glow*(exp(-19.*d*d)*.46+exp(-230.*d*d)));
      }`
  });
  const dots=new THREE.Points(geo,mat);scene.add(dots);dots.name='fireflies';
  return (t,level)=>{dots.visible=level>.01;mat.uniforms.clock.value=t;mat.uniforms.light.value=level;};
}

export function createParkLife({scene,ball,birches,crowns,tuftMesh,clear,height,flowers,butterflies,reducedMotion}){
  const {beds,grass}=planting(scene,birches,clear,height);
  const clock={value:0},lights=fireflies(scene,beds),cross=squirrel(scene,ball);
  if(!reducedMotion)for(const m of [grass,tuftMesh])windGrass(m,clock);
  let level=0;
  return (dt,time,evening,walker,pet)=>{
    const t=reducedMotion?0:time;
    clock.value=t;
    level=reducedMotion?Number(evening):THREE.MathUtils.damp(level,Number(evening),1.5,dt);
    lights(t,level);
    const near=Math.hypot(walker.x+57,walker.z+21)<26;
    if(near&&!reducedMotion)crowns.forEach(({mesh,x,z,base},i)=>{
      const gust=breeze(x,z,t-.24-i%2*.12);
      mesh.position.x=base+.154*gust;mesh.position.z=.094*gust;mesh.rotation.z=-.08*gust;
    });
    cross(dt,near,[walker,pet],reducedMotion);
    const garden=Math.hypot(walker.x-10,walker.z+3)<30;
    butterflies.forEach(({g,l,r,phase},i)=>{
      g.visible=garden;if(!garden)return;
      const {x,y,z}=flowers[i],a=t*.78+phase,f=reducedMotion?0:flowerFlight(t,i);
      g.position.set(x+sin(a)*1.45*f,y+.171+(.91+.24*sin(2*a))*f,z+cos(a)*1.24*f);
      g.rotation.y=phase+.84*sin(a)*f;
      const flap=.65+.58*sin(t*(reducedMotion?0:15)+phase)*f+.1*sin(t*2+phase)*(1-f);
      l.rotation.z=-flap;r.rotation.z=flap;
    });
  };
}

// Project the island crowns and floating lights onto the actual water triangles.
// Both walking and boating cameras are orthographic, so the slope is constant.
export function lakeReflections(surface,trees,lanterns,reducedMotion){
  const light={value:0},clock={value:0};
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{clock,light,
      trees:{value:trees.map(({position:p,scale:s})=>new THREE.Vector3(p.x,p.z,s.x))},
      lamps:{value:lanterns.map(p=>new THREE.Vector2(p.x,p.z))}},
    vertexShader:`
      varying vec2 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 world;
      uniform float light,clock;
      uniform vec3 trees[${trees.length}];
      uniform vec2 lamps[${lanterns.length}];
      void main(){
        vec2 slope=vec2(viewMatrix[0][2],viewMatrix[2][2])/max(.27,viewMatrix[1][2]);
        vec2 dir=slope/max(.001,length(slope)),across=vec2(dir.y,-dir.x);
        float d=dot(world,dir),x=dot(world,across);
        float wave=sin(18.*d+clock*1.7+sin(x*2.))+sin(9.*d-clock+x*.8);
        vec2 p=world+across*wave*.14+dir*.09*sin(14.*d+clock);
        float shade=0.,gold=0.;
        for(int i=0;i<${trees.length};i++){
          vec2 v=(p-trees[i].xy)/trees[i].z-4.4*slope;
          vec2 q=vec2(dot(v,across)*.48,dot(v,dir)/(2.+length(slope)));
          shade=max(shade,1.-smoothstep(.32,1.27,dot(q,q)));
        }
        if(light>.01){
          for(int i=0;i<${lanterns.length};i++){
            vec2 v=p-lamps[i]-.47*slope;
            vec2 q=vec2(dot(v,across)*2.4,dot(v,dir)*1.3);
            gold=max(gold,1.-smoothstep(.03,1.3,dot(q,q)));
          }
        }
        gold*=light*(.58+.21*wave);
        gl_FragColor=vec4(mix(vec3(.18,.37,.31),vec3(1.,.83,.43),min(1.,gold*2.)),max(gold,shade*(.31+.06*wave)));
      }`
  });
  const film=new THREE.Mesh(surface.geometry,material);
  film.position.z=.009;film.renderOrder=1;surface.add(film);
  return (dt,t,evening)=>{
    light.value=reducedMotion?Number(evening):THREE.MathUtils.damp(light.value,Number(evening),2,dt);
    clock.value=reducedMotion?0:t;
  };
}
