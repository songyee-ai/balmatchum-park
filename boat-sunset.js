import * as THREE from './vendor/three.module.min.js';

// Reuse the lake's triangulation, including the hole around Forest Island.
// View-aligned ripples follow the boat without projecting onto the banks.
function reflection(surface){
  const uniforms={level:{value:0},time:{value:0},center:{value:new THREE.Vector2()}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 w; uniform float level,time; uniform vec2 center;
    float hash(vec2 p){return fract(sin(dot(p,vec2(137.2,47.7)))*43758.54);}
    void main(){
      vec2 right=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0]));
      vec2 delta=w.xz-center;
      vec2 uv=vec2(dot(delta,vec2(-right.y,right.x)),dot(delta,right));
      float d=uv.x, x=uv.y;
      // Keep the flecks moving past the boat while the sky follows the view.
      vec2 drift=vec2(dot(center,vec2(-right.y,right.x)),dot(center,right))*.28;
      float row=floor((d+drift.x)*11.);
      float col=(x+drift.y)*1.8+hash(vec2(row,.1))*11.;
      float h=hash(vec2(floor(col),row));
      float wave=sin(x*4.+sin(d*14.+time*.8))*0.024+sin(x*1.4+d*7.)*.037;
      float fleck=1.-smoothstep(.05,.5,abs(fract(col)-.5));
      fleck*=1.-smoothstep(.012,.24,abs(fract((d+drift.x+wave)*11.)-.5));
      float u=x-.19*d+2.03+wave*3.;
      float shine=exp(-u*u*.42);
      vec3 c=mix(vec3(.105,.24,.32),vec3(.53,.38,.48),smoothstep(-1.,4.,-d+wave));
      c+=vec3(.32,.135,.05)*shine+vec3(.97,.72,.41)*(.13+shine)*fleck*smoothstep(.47,.95,h);
      c+=.014*sin(33.*d+sin(x*4.)*1.6)*sin(d*2.3+x*.68);
      c+=.015*h*fleck;
      float radius=length(delta);
      c+=vec3(.56,.32,.07)*exp(-pow(abs(radius-1.93)*1.8,2.))*(.57+fleck);
      gl_FragColor=vec4(c,level);
    }`
  });

  const film=new THREE.Mesh(surface.geometry,material);
  film.position.z=.006;
  film.visible=false;
  surface.add(film);
  return (level,time,position)=>{
    film.visible=level>.01;
    uniforms.level.value=level;
    uniforms.time.value=time;
    uniforms.center.value.set(position.x,position.z);
  };
}

export function createSunsetRig(additive){
  const root=new THREE.Group();
  root.name='sunset-rig';
  const brass=new THREE.MeshStandardMaterial({color:'#b8753d',metalness:.32,roughness:.49,transparent:true});
  const gold=new THREE.MeshBasicMaterial({color:'#ffdf88',toneMapped:false,transparent:true});
  const ivory=new THREE.MeshBasicMaterial({color:'#fff4be',toneMapped:false,transparent:true});
  const halos=[];
  function line(points,r,material,loop=false){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),loop);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(12,points.length*3),r,8,loop),material));
  }
  function glow(x,y,z,r,color,alpha){
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial(additive(color,alpha)));
    sprite.scale.set(r,r,1);sprite.position.set(x,y,z);root.add(sprite);
    halos.push({material:sprite.material,alpha});
  }
  function jewel(x,y,z,r,moon=false){
    const s=new THREE.Shape();
    if(moon){
      s.moveTo(.28,.98);s.bezierCurveTo(-1.6,.92,-1.1,-1.65,.57,-.79);
      s.quadraticCurveTo(.99,-.48,.99,-.15);s.bezierCurveTo(.16,-.76,-.59,.43,.28,.98);
    }else{
      for(let i=0;i<10;i++){const t=Math.PI*i/5,a=i%2 ? .49 : 1;s[i?'lineTo':'moveTo'](Math.sin(t)*a,Math.cos(t)*a)}
    }
    s.closePath();
    const j=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.2,bevelSize:.06,bevelThickness:.06,bevelSegments:3}),ivory);
    j.position.set(x,y,z);root.add(j);
    j.scale.setScalar(r);j.rotation.y=.48;glow(x,y,z,r*6,'#ffb441',.65);
  }
  const outline=new THREE.Shape(),w=1.766,h=1.921,r=1.36;
  outline.moveTo(-w+r,-h);outline.lineTo(w-r,-h);outline.quadraticCurveTo(w,-h,w,-h+r);
  outline.lineTo(w,h-r);outline.quadraticCurveTo(w,h,w-r,h);outline.lineTo(-w+r,h);
  outline.quadraticCurveTo(-w,h,-w,h-r);outline.lineTo(-w,-h+r);outline.quadraticCurveTo(-w,-h,-w+r,-h);
  const points=[];
  for(let i=0;i<80;i++){
    const v=outline.getPointAt(i/80);points.push([v.x,.29,.03+v.y]);
  }
  line(points,.027,gold,true);
  for(let i=0;i<80;i+=2){const [x,y,z]=points[i];glow(x,y,z,.61,'#ffb24b',.26)}
  const chain=[];
  for(let i=0;i<36;i++){const a=i*Math.PI/18;chain.push([.222*Math.cos(a),1.23-.08*Math.sin(a),1.66+.24*Math.sin(a)])}
  line(chain,.017,brass,true);jewel(.07,1.06,1.92,.144);
  line([[-1.37,.57,-1.09],[-1.37,2.33,-1.09],[-1.13,2.94,-1.09],[0,3.23,-1.09],[1.13,2.94,-1.09],[1.37,2.33,-1.09],[1.37,.57,-1.09]],.034,brass);
  for(const [x,y,h,r] of [[-1.13,2.94,2.46,.105],[-.36,3.19,2.96,.08],[.37,3.19,2.79,.245],[1.07,2.98,2.37,.112]]){
    const moon=r>.2;
    line([[x,y,-1.09],[x,h+(moon ? .72 : .8)*r,-1.09]],.009,brass);
    jewel(x,h,-1.09,r,moon);
  }

  const pool=new THREE.Mesh(new THREE.PlaneGeometry(6.3,6.3),new THREE.MeshBasicMaterial(additive('#ffbf60',.4)));
  pool.rotation.x=-Math.PI/2;pool.position.y=.025;root.add(pool);
  return {root,fade(level){
    brass.opacity=gold.opacity=ivory.opacity=level;
    pool.material.opacity=.42*level;
    for(const {material,alpha} of halos)material.opacity=alpha*level;
  }};
}

export function installSunsetLights(boat,moored,surface,additive){
  const {root,fade}=createSunsetRig(additive);
  boat.add(root);
  // All three share the same geometry and fading materials. Only the ride
  // boat needs real lights for the seated companions.
  const rigs=[root,...moored.map(({g})=>{const copy=root.clone();g.add(copy);return copy;})];
  const moon=new THREE.PointLight('#ffaf5a',0,4,1.55);
  moon.position.set(.35,2.6,-.95);
  const bow=new THREE.PointLight('#ffe1ac',0,4,1.55);
  bow.position.set(.85,2.74,1.62);
  boat.add(moon,bow);
  const reflect=reflection(surface);
  let blend=0;
  return (level,time,riding,dt,reducedMotion)=>{
    blend=reducedMotion?Number(riding):THREE.MathUtils.damp(blend,Number(riding),3,dt);
    for(const rig of rigs)rig.visible=level>.01;
    fade(level);
    moon.intensity=2.3*level;bow.intensity=2.55*level;
    reflect(level*(.38+.62*blend),reducedMotion?0:time,boat.position);
  };
}
