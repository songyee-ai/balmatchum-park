// Proposed dog and cat models (design review only, not used by the park yet).
// Built from the "추가 시안" boards in design-review: each breed has its own
// proportions, ears, tail and markings instead of one shared body.
// buildPet returns the same parts the park animates: group, root, head, legs
// (left-back, left-front, right-back, right-front), tail, body and nibble.
import * as THREE from './vendor/three.module.min.js';

const dogBase={fur:'short',size:1,leg:.46,legR:.085,len:.58,girth:.3,skull:[.29,.27,.28],headScale:1.18,muzzle:[.14,.115,.2],ears:'drop',earSize:1,tail:'curl',tailR:.09,collar:'plain',marks:{}};
const catBase={fur:'short',size:.9,leg:.38,legR:.06,len:.48,girth:.22,skull:[.3,.26,.27],headScale:1.28,muzzle:[.125,.085,.1],ears:'prick',earSize:1,tail:'cat',tailR:.052,collar:'none',marks:{}};
export const petDesigns={
  dog:[
    {id:'maltipoo',name:'말티푸',description:'곱슬곱슬 애교 가득한 작은 친구',coat:'#d9a67e',light:'#eccaa8',dark:'#b98059',fur:'curly',size:.84,leg:.34,legR:.105,len:.44,girth:.29,muzzle:[.12,.1,.12],earSize:1.25,tail:'stub',tailR:.1,fluff:'wavy',collar:'none',tongue:true,pin:true},
    {id:'bichon',name:'비숑 프리제',description:'동글동글 솜사탕 같은 사랑스러운 친구',coat:'#f7f4ec',light:'#ffffff',dark:'#ddd6c8',fur:'curly',size:.88,leg:.34,legR:.12,len:.44,girth:.31,skull:[.47,.45,.44],headScale:1.14,eyeX:.125,muzzle:[.11,.09,.09],ears:'none',tail:'pom',tailR:.15,fluff:'puff',collar:'frill',smile:true},
    {id:'corgi',name:'웰시코기',description:'짧은 다리와 길쭉한 몸의 에너자이저',coat:'#dc934b',light:'#fbf4e6',dark:'#b9763c',leg:.22,legR:.09,len:.7,girth:.31,skull:[.3,.27,.28],ears:'prick',earSize:1.45,tail:'nub',collar:'none',marks:{blaze:true,bib:true,socks:true,belly:true,muzzle:true}},
    {id:'jindo',name:'진돗개',description:'쫑긋한 귀와 말린 꼬리의 영리한 백구',coat:'#f5efe2',light:'#fffaf0',dark:'#e4d7bd',size:1.05,leg:.52,legR:.082,girth:.27,skull:[.28,.26,.27],muzzle:[.13,.11,.2],ears:'prick',tail:'curl',tailR:.1,collar:'rope'},
    {id:'bordercollie',name:'보더콜리',description:'지치지 않는 열정의 천재견',coat:'#2f2d2e',light:'#f6f2ea',dark:'#1f1e1f',fur:'long',size:1.05,leg:.48,len:.62,girth:.29,skull:[.28,.26,.27],muzzle:[.125,.105,.21],ears:'semi',tail:'flag',tailR:.1,collar:'none',marks:{blaze:true,bib:true,socks:true,muzzle:true,tailTip:true,ruff:true}},
    {id:'retriever',name:'리트리버',description:'온화하고 듬직한 천사 같은 친구',coat:'#dba95f',light:'#eccd95',dark:'#bd8745',fur:'long',size:1.18,leg:.5,legR:.095,len:.64,girth:.32,skull:[.3,.28,.28],muzzle:[.15,.125,.21],tail:'flag',tailR:.085,collar:'bandana',tongue:true,marks:{ruff:true}}
  ].map(design=>({...dogBase,...design})),
  cat:[
    {id:'russianblue',name:'러시안블루',description:'은빛 털과 신비로운 초록 눈의 신사',coat:'#8e99a8',light:'#a9b2bf',dark:'#6f7987',eyes:'#3ea672'},
    {id:'cheese',name:'치즈',description:'따뜻한 주황빛의 장난꾸러기 개냥이',coat:'#e89c4e',light:'#f8e6c8',dark:'#c6772f',stripe:'#c9742b',eyes:'#d89a3a',marks:{muzzle:true,belly:true}},
    {id:'tuxedo',name:'턱시도',description:'신사적인 턱시도와 하얀 양말의 매력',coat:'#2f3038',light:'#f8f5ee',dark:'#22232a',eyes:'#d4a63c',marks:{bib:true,socks:true,muzzle:true}},
    {id:'koreanshorthair',name:'코리안숏헤어',description:'친근하고 활기찬 우리의 이웃',coat:'#9a876a',light:'#e9dec8',dark:'#5a4d3c',stripe:'#3f3327',eyes:'#8f9a4a',marks:{muzzle:true}},
    {id:'angora',name:'터키쉬앙고라',description:'우아하고 풍성한 백설 같은 장모종',coat:'#faf8f2',light:'#ffffff',dark:'#e4dfd3',fur:'long',eyes:['#d6a04a','#6aa8d8'],girth:.27,legR:.07,tailR:.12,fluff:'long',collar:'bell'},
    {id:'siamese',name:'샴고양이',description:'푸른 눈과 매력적인 포인트 컬러',coat:'#e6d6ba',light:'#f1e6d0',dark:'#56413a',eyes:'#3f8fd0',marks:{points:true}}
  ].map(design=>({...catBase,...design}))
};
export function getPetDesign(species,id){return petDesigns[species].find(d=>d.id===id)||petDesigns[species][0];}

const sphere=new THREE.SphereGeometry(1,28,20),taper=new THREE.CylinderGeometry(1,.74,1,14),cone=new THREE.ConeGeometry(1,1,14),ring=new THREE.TorusGeometry(1,.13,8,28);
const coats=new Map(),plains=new Map();
function plain(color,options){
  const key=color+JSON.stringify(options||0);
  if(!plains.has(key))plains.set(key,new THREE.MeshStandardMaterial({color,roughness:.6,...options}));
  return plains.get(key);
}
// The coat colour, its strands and any tabby stripes are painted into one
// tiling texture, so markings follow the body instead of sitting on top of it.
function coatMaterial(color,furKind,stripe){
  const key=[color,furKind,stripe||''].join('|');
  if(coats.has(key))return coats.get(key);
  const size=256,colour=document.createElement('canvas'),relief=document.createElement('canvas');
  colour.width=colour.height=relief.width=relief.height=size;
  const ctx=colour.getContext('2d'),btx=relief.getContext('2d');
  ctx.fillStyle=color;ctx.fillRect(0,0,size,size);btx.fillStyle='#808080';btx.fillRect(0,0,size,size);ctx.lineCap=btx.lineCap='round';
  let seed=furKind==='curly'?77:furKind==='short'?131:29;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
  const base=new THREE.Color(color),lit='#'+base.clone().lerp(new THREE.Color('#ffffff'),.55).getHexString(),shade='#'+base.clone().multiplyScalar(.7).getHexString();
  const tiled=(target,draw)=>{for(const ox of [-size,0,size])for(const oy of [-size,0,size]){target.save();target.translate(ox,oy);draw(target);target.restore();}};
  if(stripe)for(let band=0;band<5;band++){
    const y0=(band+.5)*size/5,width=7+rnd()*5,phase=rnd()*6.28,sway=4+rnd()*5,waves=2+band%2;
    ctx.globalAlpha=.9;
    tiled(ctx,g=>{g.strokeStyle=stripe;g.lineWidth=width;g.beginPath();for(let x=0;x<=size;x+=8){const y=y0+Math.sin(x/size*Math.PI*2*waves+phase)*sway;if(x)g.lineTo(x,y);else g.moveTo(x,y);}g.stroke();});
    ctx.globalAlpha=1;
  }
  const count=furKind==='curly'?560:furKind==='short'?2200:1400;
  for(let i=0;i<count;i++){
    const x=rnd()*size,y=rnd()*size,bright=rnd()<.5,alpha=furKind==='curly'?.18+rnd()*.34:.05+rnd()*.13;
    const shape=furKind==='curly'?(()=>{const r=5+rnd()*8,start=rnd()*Math.PI*2,width=2+rnd()*1.8;return g=>{g.lineWidth=width;g.beginPath();g.arc(x,y,r,start,start+Math.PI*1.4);g.stroke();};})()
      :(()=>{const length=furKind==='short'?5+rnd()*7:16+rnd()*18,lean=(rnd()-.5)*(furKind==='short'?.8:.5),width=furKind==='short'?1+rnd()*.6:1.2+rnd()*1.1,sway=(rnd()-.5)*5;
        return g=>{g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(lean)*length*.5+sway,y+length*.5,x+Math.sin(lean)*length,y+Math.cos(lean)*length);g.stroke();};})();
    ctx.globalAlpha=alpha;ctx.strokeStyle=bright?lit:shade;tiled(ctx,shape);
    btx.globalAlpha=alpha;btx.strokeStyle=bright?'#ffffff':'#000000';tiled(btx,shape);
  }
  ctx.globalAlpha=1;
  const texture=(canvas,srgb)=>{const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const material=new THREE.MeshStandardMaterial({map:texture(colour,true),bumpMap:texture(relief,false),bumpScale:furKind==='curly'?1.1:.22,roughness:.96});
  coats.set(key,material);return material;
}

export function buildPet(species,design){
  const d=design,dog=species==='dog',marks=d.marks||{};
  const g=new THREE.Group(),root=new THREE.Group();g.add(root);g.scale.setScalar(d.size);
  const own=[];
  const add=(geometry,material,pos,scale,parent,rot)=>{const m=new THREE.Mesh(geometry,material);if(pos)m.position.set(...pos);if(scale)m.scale.set(...scale);if(rot)m.rotation.set(...rot);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const fur=(color,striped)=>coatMaterial(color,d.fur,striped&&color===d.coat?d.stripe:null);
  const blob=(color,pos,scale,parent,rot)=>add(sphere,fur(color),pos,scale,parent,rot);
  // An ellipsoid whose texture runs nose to tail, so strands and stripes follow the body.
  const along=(color,pos,[rx,ry,rz],parent)=>add(sphere,fur(color,true),pos,[rx,rz,ry],parent,[Math.PI/2,0,0]);
  const smooth=(color,pos,scale,parent,options)=>add(sphere,plain(color,options),pos,scale,parent);
  const tube=(points,radius,material,parent)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),segments=18,sides=10,frames=curve.computeFrenetFrames(segments,false),position=[],normal=[],uv=[],index=[];
    for(let i=0;i<=segments;i++){
      const t=i/segments,c=curve.getPointAt(t),r=radius(t);
      for(let j=0;j<=sides;j++){const a=j/sides*Math.PI*2,n=new THREE.Vector3().addScaledVector(frames.normals[i],Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));position.push(c.x+n.x*r,c.y+n.y*r,c.z+n.z*r);normal.push(n.x,n.y,n.z);uv.push(j/sides,t);}
    }
    for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;index.push(a,a+1,b,b,a+1,b+1);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(index);own.push(geometry);
    const end=points[points.length-1];add(sphere,material,end,Array(3).fill(radius(1)),parent);
    return add(geometry,material,null,null,parent);
  };

  const {coat,light,dark}=d,R=d.girth,L=d.len,hip=d.leg+.06,by=hip+R*.45,points=marks.points;
  const fluffy=d.fluff==='puff'||d.fluff==='wavy',long=d.fur==='long';

  // Body: a long torso with a deeper chest and rounded hips.
  const body=along(coat,[0,by,0],[R,R*.97,L],root);
  along(coat,[0,by+.015,L*.3],[R*1.03,R*1.07,L*.72],root);
  along(coat,[0,by+.005,-L*.32],[R*1.01,R*1.02,L*.7],root);
  if(marks.belly||dog&&!fluffy&&d.id!=='bordercollie')along(marks.belly?light:d.light,[0,by-R*.36,.03],[R*.8,R*.72,L*.86],root);
  if(marks.bib)blob(light,[0,by-.03,L*.74],[R*.8,R*.92,R*.56],root);
  if(marks.ruff||d.fluff==='long'){
    blob(marks.bib?light:d.fluff==='long'?light:d.light,[0,by-.02,L*.72],[R*.98,R*1.08,R*.72],root);
    along(coat,[0,by-R*.62,-.02],[R*.72,R*.5,L*.8],root);
  }
  if(fluffy){blob(coat,[0,by,L*.66],[R*1.0,R*1.04,R*.8],root);blob(coat,[0,by+.01,-L*.72],[R*.96,R*.98,R*.78],root);}

  // Neck and head.
  const [sx,sy,sz]=d.skull,hs=d.headScale,headY=by+R*.62+sy*.8*hs,headZ=L*.86+.07*hs;
  const neck=blob(coat,[0,by+R*.6,L*.72],[R*.66,R*.95,R*.66],root,[.6,0,0]);
  if(marks.ruff&&marks.bib)blob(light,[0,by+R*.5,L*.76],[R*.74,R*.6,R*.7],root,[.6,0,0]);
  if(d.fluff==='long')blob(light,[0,by+R*.5,L*.74],[R*.95,R*.8,R*.82],root,[.6,0,0]);
  void neck;
  const head=new THREE.Group();head.position.set(0,headY,headZ);head.scale.setScalar(hs);root.add(head);
  const face=points?coat:coat,surface=(x,y)=>sz*Math.sqrt(Math.max(.05,1-(x/sx)**2-(y/sy)**2));
  blob(face,[0,0,0],[sx,sy,sz],head);
  const [mw,mh,ml]=d.muzzle,muzzleColor=points?dark:marks.muzzle||fluffy?light:dog?d.light:coat,muzzleZ=sz*.72;
  if(dog){
    along(muzzleColor,[0,-sy*.3,muzzleZ],[mw,mh,ml],head);
    smooth('#3d3531',[0,-sy*.3+mh*.42,muzzleZ+ml*.9],[.058,.046,.042],head,{roughness:.3});
    if(d.fluff==='wavy')[-1,1].forEach(s=>blob(light,[s*.1,-sy*.42,muzzleZ+.02],[.11,.1,.13],head));
  }else{
    blob(muzzleColor,[0,-sy*.4,muzzleZ+.02],[mw,mh,ml],head);
    [-1,1].forEach(s=>blob(muzzleColor,[s*.055,-sy*.42,muzzleZ+.06],[.07,.06,.065],head));
    smooth('#d59aa0',[0,-sy*.27,muzzleZ+ml+.008],[.03,.022,.02],head,{roughness:.4});
    [-1,1].forEach(s=>{for(let i=0;i<3;i++){const whisker=add(taper,plain('#f4f0ea'),[s*(.13+mw*.5),-sy*.42+(i-1)*.03,muzzleZ+.05],[.0035,.17,.0035],head,[0,-s*.25,Math.PI/2+s*(i-1)*.2]);whisker.castShadow=false;}});
  }
  if(points)blob(dark,[0,-sy*.12,sz*.3],[sx*.78,sy*.8,sz*.78],head);
  if(marks.blaze)blob(light,[0,sy*.2,sz*.52],[sx*.24,sy*.72,sz*.5],head);
  // Eyes sit on the skull surface whatever the head shape is.
  const ex=d.eyeX||(dog?sx*.43:sx*.45),ey=dog?sy*.14:sy*.08,ez=surface(ex,ey);
  [-1,1].forEach(s=>{
    if(dog){
      smooth('#2b2522',[s*ex,ey,ez-.014],[.05,.056,.032],head,{roughness:.2});
      smooth('#fffaf0',[s*ex-.015,ey+.021,ez+.014],[.014,.015,.009],head,{roughness:.2});
    }else{
      smooth(Array.isArray(d.eyes)?d.eyes[s<0?0:1]:d.eyes,[s*ex,ey,ez-.016],[.072,.074,.03],head,{roughness:.2});
      smooth('#1f1c1b',[s*ex,ey,ez+.005],[.026,.05,.014],head,{roughness:.2});
      smooth('#fffaf0',[s*ex-.02,ey+.026,ez+.016],[.015,.016,.008],head,{roughness:.2});
    }
  });
  if(d.smile)smooth('#5a3431',[0,-sy*.3-mh*.62,muzzleZ+ml*.5],[.06,.04,.05],head);
  if(d.tongue||d.smile)smooth('#ea8f98',[0,-sy*.3-mh*.8,muzzleZ+ml*.6],[.04,.018,.06],head,{roughness:.5});
  if(d.pin){const pin=smooth('#f2cb47',[sx*.5,sy*.78,sz*.5],[.07,.028,.03],head,{roughness:.4});pin.rotation.z=-.5;}
  // Ears.
  const earColor=points?dark:marks.earDark?dark:coat,es=d.earSize;
  [-1,1].forEach(s=>{
    if(d.ears==='prick'||d.ears==='semi'){
      const width=(dog?.12:.125)*es,height=(d.ears==='semi'?.2:dog?.27:.25)*es,x=s*sx*.58,y=sy*.72+height*.4;
      add(cone,fur(earColor),[x,y,-.02],[width,height,width*.5],head,[-.08,0,-s*.22]);
      add(cone,plain(dog?'#e2b5a6':'#e8b4b0',{roughness:.8}),[x,y-height*.06,width*.3-.015],[width*.62,height*.72,width*.2],head,[-.08,0,-s*.22]);
      if(d.ears==='semi')blob(earColor,[x+s*.03,y+height*.36,.07],[width*.7,.03,.1],head,[.75,0,-s*.25]);
    }else if(d.ears==='drop'){
      const ear=blob(marks.earDark||!fluffy?dark:coat,[s*sx*.93,-sy*.2,-.03],[.085*es,.22*es,.15*es],head,[.1,0,s*.22]);
      if(d.fluff==='wavy'){ear.scale.set(.12,.27,.17);blob(coat,[s*sx*.98,-sy*.82,-.01],[.12,.13,.14],head);}
    }else if(d.fluff==='puff')blob(coat,[s*sx*.9,-sy*.3,-.02],[.13,.2,.16],head);
  });
  if(d.fluff==='wavy')blob(coat,[0,sy*.72,.04],[.2,.14,.19],head);
  if(long&&dog)[-1,1].forEach(s=>blob(coat,[s*sx*.74,-sy*.45,sz*.05],[.1,.13,.13],head));
  if(d.fluff==='long')[-1,1].forEach(s=>blob(light,[s*sx*.82,-sy*.42,sz*.1],[.12,.13,.12],head,[0,0,s*.5]));
  if(d.stripe){
    for(let i=-1;i<=1;i++)blob(d.stripe,[i*.075,sy*.62-Math.abs(i)*.025,surface(i*.075,sy*.62)*.82],[.018,.085,.03],head,[-.5,0,-i*.25]);
    [-1,1].forEach(s=>{for(let i=0;i<2;i++)blob(d.stripe,[s*sx*.8,-sy*(.05+i*.3),surface(sx*.8,sy*.2)*.6],[.03,.016,.09],head,[0,s*.5,0]);});
  }
  const nibble=smooth('#dfaaa5',[0,-sy*.5,muzzleZ+(dog?ml*.6:ml*.5)],[.04,.025,.06],head);nibble.visible=false;

  // Collar and name tag.
  const neckR=R*(d.fluff==='puff'?.8:fluffy||long?.7:.6),band=new THREE.Group();band.position.set(0,by+R*.74,L*.74+.06);band.rotation.x=.6-Math.PI/2;root.add(band);
  const loop=(color,scale=1,options)=>add(ring,plain(color,{roughness:.85,...options}),null,Array(3).fill(neckR*scale),band);
  const charm=(color,x,size,options)=>smooth(color,[x,-neckR*1.08,.03],Array(3).fill(size),band,options);
  if(d.collar==='plain'){loop(dog?'#8a9a6c':'#a995b8');charm('#d7b65f',0,.05,{roughness:.35,metalness:.4});}
  else if(d.collar==='bell'){loop('#b9a3d2');charm('#d9b64c',0,.055,{roughness:.3,metalness:.5});}
  else if(d.collar==='rope'){loop('#c9463f');const blue=loop('#3d5ea8',1.04);blue.position.z=-.035;charm('#c9463f',-.05,.062);charm('#3d5ea8',.05,.062);}
  else if(d.collar==='frill'){
    loop('#ffffff',1.02);
    ['#ef7b7b','#f3a55f','#f2d35e','#8fcf7d','#6fb6e6','#9a8fe0','#d58fd6'].forEach((color,i)=>{const a=-Math.PI/2+(i-3)*.33;smooth(color,[Math.cos(a)*neckR*1.1,Math.sin(a)*neckR*1.1,.03],[.06,.06,.045],band,{roughness:.7});});
  }else if(d.collar==='bandana'){
    loop('#4f9a52',1.03);
    add(cone,plain('#4f9a52',{roughness:.85}),[0,by+R*.12,L*.74+R*.74],[R*.62,R*.7,.035],root,[Math.PI+.42,0,0]);
  }

  // Legs swing from the hip or shoulder; paws rest on the ground.
  const legs=[],legColor=points?dark:coat,pawColor=marks.socks?light:points?dark:fluffy?coat:d.light;
  [-1,1].forEach(side=>[-1,1].forEach(end=>{
    const p=new THREE.Group();p.position.set(side*R*.6,hip,end*L*.62);root.add(p);
    add(taper,fur(legColor,true),[0,-d.leg/2,0],[d.legR,d.leg,d.legR],p);
    if(end<0)along(coat,[0,-d.leg*.08,-.01],[d.legR*1.15,d.leg*.36,d.legR*1.45],p);
    if(marks.socks)add(taper,fur(light),[0,-d.leg*.76,0],[d.legR*1.04,d.leg*.46,d.legR*1.04],p);
    if(fluffy)blob(coat,[0,-d.leg*.72,0],[d.legR*1.18,d.leg*.3,d.legR*1.22],p);
    if(long&&dog&&end<0)blob(marks.socks?coat:d.light,[0,-d.leg*.3,-d.legR*1.3],[d.legR*.9,d.leg*.36,d.legR*1.2],p);
    blob(pawColor,[0,-d.leg+.01,d.legR*.4],[d.legR*1.08,.055,d.legR*1.5],p);
    legs.push(p);
  }));

  // Tail.
  const tail=new THREE.Group();tail.position.set(0,by+R*.4,-L*.9);root.add(tail);
  const tailColor=points?dark:coat,r=d.tailR,tailFur=fur(tailColor,true);
  const plumeRadius=t=>r*(.55+1.3*Math.sin(Math.PI*Math.min(1,t*1.05)))*(1-.4*t);
  if(d.tail==='nub')blob(coat,[0,.02,-.05],[.11,.11,.12],tail);
  else if(d.tail==='stub'){tube([[0,0,0],[0,.15,-.09],[0,.3,-.04]],t=>r*(1-.2*t),tailFur,tail);blob(coat,[0,.33,-.02],[r*1.15,r*1.1,r*1.1],tail);}
  else if(d.tail==='flag'){const tip=[.03,.64,-.46];tube([[0,0,0],[0,.14,-.26],[0,.4,-.42],tip],plumeRadius,tailFur,tail);if(marks.tailTip)blob(light,tip,[r*.75,.15,r*.75],tail);}
  else if(d.tail==='pom'){tube([[0,0,0],[0,.16,-.1],[0,.3,-.04]],t=>r*.5,tailFur,tail);blob(coat,[0,.36,.02],[r*1.35,r*1.3,r*1.3],tail);blob(coat,[0,.3,.16],[r,r*.95,r],tail);}
  else if(d.tail==='curl')tube([[0,0,0],[0,.2,-.17],[0,.42,-.1],[0,.47,.1],[0,.33,.2]],t=>r*(.62+.75*Math.sin(Math.PI*t))*(1-.3*t),tailFur,tail);
  else if(d.tail==='plume'){
    const tip=[.03,-.2,-.86];
    tube([[0,0,0],[0,-.03,-.28],[0,-.12,-.58],tip],t=>r*(.55+1.3*Math.sin(Math.PI*Math.min(1,t*1.05)))*(1-.4*t),tailFur,tail);
    if(marks.tailTip)blob(light,[.03,-.2,-.8],[r*.72,r*.72,.14],tail);
  }else tube([[0,0,0],[0,.05,-.2],[0,.28,-.44],[0,.58,-.5],[0,.8,-.36],[.04,.85,-.18]],t=>d.fluff==='long'?r*(.7+1.25*Math.sin(Math.PI*Math.min(1,t*1.1)))*(1-.25*t):r*(1-.32*t),tailFur,tail);

  return {group:g,root,head,legs,tail,body,style:d,nibble,dispose(){own.forEach(geometry=>geometry.dispose());}};
}
