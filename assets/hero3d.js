/* 3D-Header: Holzente wird zum Adirondack-Stuhl.
   Braucht three.js r128. Stuhlmaße entsprechen chair3d.js. */
try{(()=>{
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),N=72,PI=Math.PI;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=t=>t*t*(3-2*t);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

/* ---------- Umrisse ---------- */
const BASIS={x:[V(0,0,-1),V(0,1,0),V(1,0,0)],y:[V(1,0,0),V(0,0,-1),V(0,1,0)],z:[V(1,0,0),V(0,1,0),V(0,0,1)]};
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0)/2;
function roundPoly(p,r){
  const o=[],n=p.length;
  p.forEach((c,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n],la=Math.hypot(a[0]-c[0],a[1]-c[1]),lb=Math.hypot(b[0]-c[0],b[1]-c[1]);
    const da=[(a[0]-c[0])/la,(a[1]-c[1])/la],db=[(b[0]-c[0])/lb,(b[1]-c[1])/lb];
    if(PI-Math.acos(clamp(da[0]*db[0]+da[1]*db[1],-1,1))<.35){o.push(c);return}
    const q=Math.min(r,la*.45,lb*.45);
    for(let k=0;k<=6;k++){const t=k/6,u=(1-t)*(1-t)*q,w=t*t*q;o.push([c[0]+da[0]*u+db[0]*w,c[1]+da[1]*u+db[1]*w])}});
  return o;
}
function resample(p){
  if(area(p)<0)p=p.slice().reverse();
  const n=p.length,us=p.map(q=>q[0]),vs=p.map(q=>q[1]);
  const cx=(Math.max(...us)+Math.min(...us))/2,cy=(Math.max(...vs)+Math.min(...vs))/2;
  let st=0,best=9;p.forEach((q,i)=>{const a=Math.abs(Math.atan2(q[1]-cy,q[0]-cx));if(a<best){best=a;st=i}});
  p=p.map((_,i)=>p[(i+st)%n]);
  const len=p.map((q,i)=>{const b=p[(i+1)%n];return Math.hypot(b[0]-q[0],b[1]-q[1])}),L=len.reduce((a,b)=>a+b);
  const turn=p.map((q,i)=>{const a=p[(i+n-1)%n],b=p[(i+1)%n];let d=Math.atan2(b[1]-q[1],b[0]-q[0])-Math.atan2(q[1]-a[1],q[0]-a[0]);d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)/(2*PI)});
  const w=len.map((l,i)=>l/L+.9*(turn[i]+turn[(i+1)%n])/2),W=w.reduce((a,b)=>a+b),o=[];
  let i=0,acc=0;
  for(let k=0;k<N;k++){const t=k/N*W;while(acc+w[i]<t&&i<n-1)acc+=w[i++];const f=clamp((t-acc)/w[i]),b=p[(i+1)%n];o.push([lerp(p[i][0],b[0],f),lerp(p[i][1],b[1],f)])}
  return{pts:o,cx,cy};
}
const inset=(p,d)=>{
  if(!d)return p;
  const us=p.map(q=>q[0]),vs=p.map(q=>q[1]);d=Math.min(d,.3*Math.min(Math.max(...us)-Math.min(...us),Math.max(...vs)-Math.min(...vs)));
  return p.map((q,i)=>{const a=p[(i+N-1)%N],b=p[(i+1)%N];let x=b[0]-a[0],y=b[1]-a[1];const l=Math.hypot(x,y)||1;return[q[0]-y/l*d,q[1]+x/l*d]})};
const FR=[.12,.3,.5,.7,.88];
const levels=(w0,w1,b,warp)=>{const f=warp||(t=>lerp(w0,w1,t));
  return[[w0,b],[w0+.3*b,.3*b],[w0+b,0],...FR.map(t=>[clamp(f(t),w0+b,w1-b),0]),[w1-b,0],[w1-.3*b,.3*b],[w1,b]]};

/* ---------- Stuhl: Maße aus chair3d.js ---------- */
const root0=new T.Object3D(),seat=new T.Object3D(),back=new T.Object3D();
seat.position.y=.46;seat.rotation.x=-.12;back.position.set(0,.5,-.43);back.rotation.x=-.38;root0.add(seat,back);
const chair={};
function board(name,axis,poly,d,pos,parent=root0,rz=0,r=.012){
  const o=new T.Object3D();o.position.copy(pos);o.rotation.z=rz;parent.add(o);root0.updateMatrixWorld(true);
  const s=resample(roundPoly(poly,r)),[u,v,w]=BASIS[axis];
  const m=o.matrixWorld.clone().multiply(new T.Matrix4().makeBasis(u,v,w)).multiply(new T.Matrix4().makeTranslation(s.cx,s.cy,0));
  const pts=s.pts.map(q=>[q[0]-s.cx,q[1]-s.cy]);
  const us=pts.map(q=>q[0]),vs=pts.map(q=>q[1]);
  chair[name]={m,rings:levels(-d/2,d/2,Math.min(.007,d*.3)).map(([w,i])=>({w,pts:inset(pts,i)})),flat:pts,along:Math.max(...us)-Math.min(...us)>Math.max(...vs)-Math.min(...vs)?0:1};
}
const rect=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
const box=(n,sx,sy,sz,pos,p,r)=>{const m=Math.min(sx,sy,sz);
  if(m===sx)board(n,'x',rect(sz,sy),sx,pos,p,0,r);else if(m===sy)board(n,'y',rect(sx,sz),sy,pos,p,0,r);else board(n,'z',rect(sx,sy),sz,pos,p,0,r)};
const sh=f=>{const s=new T.Shape();f(s);const p=s.getPoints(16).map(q=>[q.x,q.y]),a=p[0],b=p[p.length-1];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6)p.pop();return p};
const zy=p=>p.map(q=>[-q[0],q[1]]);
for(let i=0;i<7;i++)box('seat'+i,.96,.034,.11,V(0,0,(i-3)*.125),seat);
box('apron',.9,.08,.05,V(0,-.06,.42),seat);
const leg=sh(s=>{s.moveTo(.3,.4);s.bezierCurveTo(0,.38,-.4,.3,-.62,.09);s.lineTo(-.74,0);s.lineTo(-.58,0);s.bezierCurveTo(-.4,.12,-.05,.22,.3,.26)});
const gus=sh(s=>{s.moveTo(.4,.72);s.lineTo(0,.72);s.quadraticCurveTo(.02,.55,-.25,.46);s.lineTo(.4,.46)});
const arm=sh(s=>{s.moveTo(-.115,.54);s.lineTo(.115,.54);s.lineTo(.15,-.46);s.quadraticCurveTo(.15,-.54,.08,-.54);s.lineTo(-.08,-.54);s.quadraticCurveTo(-.15,-.54,-.15,-.46)});
[[-1,'L'],[1,'R']].forEach(([k,n])=>{
  box('rail'+n,.05,.1,.92,V(k*.46,-.07,0),seat);
  box('post'+n,.09,.74,.0901,V(k*.5,.37,.42));
  board('leg'+n,'x',zy(leg),.05,V(k*.545,0,0));
  board('gus'+n,'x',zy(gus),.03,V(k*.53,0,0));
  board('arm'+n,'y',arm,.045,V(k*.58,.745,.04));
  box('brace'+n,.06,.5,.04,V(k*.44,.25,-.04),back);
});
box('stretch',.9,.07,.05,V(0,.2,.42));
const top=x=>1.1-.95*x*x;
[-2,-1,0,1,2].forEach(i=>{const c=i*.19;board('back'+(i+2),'z',[[-.085,0],[.085,0],[.085,top(c+.085)],[-.085,top(c-.085)]],.052,V(c,0,0),back,-i*.035)});
[.3,.66].forEach((y,i)=>box('cross'+i,.98,.07,.03,V(0,y,-.04),back));

/* ---------- Ente: glatter Körper, in dieselben Bretter geschnitten ---------- */
const PART=[];
function piece(target,axis,w0,w1,outline,o={}){
  const th=[...Array(N)].map((_,i)=>i/N*2*PI),[u,v,w]=BASIS[axis];
  const raw=levels(w0+.0012,w1-.0012,o.bevel||.005,o.warp).map(([x,i])=>({w:x,pts:inset(th.map(t=>outline(t,x)),i)}));
  const all=raw.flatMap(r=>r.pts),us=all.map(q=>q[0]),vs=all.map(q=>q[1]);
  const c=[(Math.max(...us)+Math.min(...us))/2,(Math.max(...vs)+Math.min(...vs))/2,(w0+w1)/2];
  const m=new T.Matrix4().makeBasis(u,v,w).multiply(new T.Matrix4().makeTranslation(...c));
  const rings=raw.map(r=>({w:r.w-c[2],pts:r.pts.map(q=>[q[0]-c[0],q[1]-c[1]])}));
  PART.push({target,m,rings,axis,c,head:!!o.head,wing:o.wing||0,tint:o.tint||'#b06c2e',delay:o.delay||0});
}
const ball=(W,a,b)=>t=>W*Math.sin(lerp(Math.asin(clamp(a/W,-1,1)),Math.asin(clamp(b/W,-1,1)),t));
/* Rumpf, 11 Scheiben */
const BW=.47,body=(t,x)=>{const s=Math.pow(1-Math.pow(Math.min(.999,Math.abs(x)/BW),2.5),1/2.1),c=Math.cos(t),n=Math.sin(t);
  const z=.72*c*(c<0?1:.9),y=(n>0?.4:.44)*n*(1-.1*c);return[z*s,Math.max(.004,.40+y*s-.07*c*s)]};
const order=['legL','gusL','postL','railL','stretch','cross0','apron','railR','postR','gusR','legR'],bs=2*BW*.985/11;
order.forEach((n,i)=>{const a=-BW*.985+i*bs,b=a+bs;piece(n,'x',a,b,body,{warp:ball(BW,a,b),delay:.1+.03*Math.abs(i-5),tint:i%2?'#aa6729':'#b87434'})});
/* Hals */
const nr=y=>.165+.1*Math.pow(clamp((.95-y)/.27),2);
[[.7,.81],[.81,.92]].forEach(([a,b],i)=>piece('seat'+(2+i),'y',a,b,(t,y)=>[nr(y)*Math.cos(t),-(.35+(y-.7)*.2)+nr(y)*1.05*Math.sin(t)],{head:true,delay:.24+.03*i,tint:i?'#aa6729':'#b87434'}));
/* Kopf, 6 Scheiben */
const HR=.275,hs=2*HR*.985/6,head=(t,x)=>{const s=Math.sqrt(1-Math.pow(Math.min(.999,Math.abs(x)/HR),2.15));return[-.4+.295*Math.cos(t)*s,1.13+(Math.sin(t)>0?.275:.255)*Math.sin(t)*s]};
['back0','back1','cross1','back2','back3','back4'].forEach((n,i)=>{const a=-HR*.985+i*hs,b=a+hs;piece(n,'x',a,b,head,{head:true,warp:ball(HR,a,b),delay:.3+.03*Math.abs(i-2.5),tint:i%2?'#b87434':'#aa6729'})});
/* Schnabel */
const bill=(a,len,s)=>(t,y)=>{const k=s(y),c=Math.cos(t),n=Math.sin(t);return[a*c*k*(1+.12*n),-.7+len*n*(n>0?1:1)*k*-1*-1]};
piece('seat5','y',1.075,1.15,bill(.125,.2,y=>Math.sqrt(1-Math.pow(clamp((y-1.075)/.082),2)*.8)),{head:true,delay:.2,tint:'#b4521c',bevel:.008});
piece('seat6','y',1.03,1.073,bill(.105,.165,y=>Math.sqrt(1-Math.pow(clamp((1.073-y)/.05),2)*.75)),{head:true,delay:.16,tint:'#9f4516',bevel:.008});
/* Flügel: spitz nach hinten oben */
const wing=(L,H,x0,x1,p)=>(t,x)=>{const c=Math.cos(t),n=Math.sin(t),k=Math.sqrt(1-Math.pow(clamp((Math.abs(x)-x0)/(x1-x0)),2)*p),a=.3,U=L*c*k,W=H*n*k*(1-.42*c);return[.13+U*Math.cos(a)-W*Math.sin(a),.5+U*Math.sin(a)+W*Math.cos(a)]};
[[-1,'L'],[1,'R']].forEach(([k,n])=>{const p=(a,b)=>k>0?[a,b]:[-b,-a];
  piece('arm'+n,'x',...p(.37,.505),wing(.44,.215,.37,.52,.55),{wing:k,delay:0,tint:'#6b3515',bevel:.01});
  piece('brace'+n,'x',...p(.507,.55),wing(.3,.13,.507,.565,.5),{wing:k,delay:.12,tint:'#8a4d20',bevel:.01})});
/* Schwanz */
const tail=(L,H,a,k0)=>(t,x)=>{const c=Math.cos(t),n=Math.sin(t),k=1-Math.pow(Math.abs(x)/.2,2)*k0,U=L*c*k,W=H*n*(1-.4*c)*k;return[.66+U*Math.cos(a)-W*Math.sin(a),.62+U*Math.sin(a)+W*Math.cos(a)]};
piece('seat0','x',-.17,-.062,tail(.27,.12,.55,.35),{delay:.2,tint:'#8a4d20'});
piece('seat1','x',-.06,.06,tail(.33,.135,.62,.1),{delay:.22,tint:'#6b3515'});
piece('seat4','x',.062,.17,tail(.27,.12,.55,.35),{delay:.2,tint:'#8a4d20'});

/* ---------- Material: Holz als Volumen, nicht als aufgeklebtes Bild ---------- */
const col=h=>new T.Color(h).convertSRGBToLinear();
const GLSL=`
varying vec3 vWood;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float woodRing(vec3 p){float d=length(p.yz+vec2(n3(p*vec3(1.6,3.,3.)),n3(p*vec3(1.6,3.,3.)+9.))*.16);float r=fract(d*24.+n3(p*vec3(2.,9.,9.))*.7);return smoothstep(0.,.72,r)*(1.-smoothstep(.86,1.,r));}
`;
function woodMat(){
  const m=new T.MeshPhysicalMaterial({roughness:.58,clearcoat:SOFT?0:.12,clearcoatRoughness:.45,envMapIntensity:.62,morphTargets:true,morphNormals:true});
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute vec3 woodA;attribute vec3 woodB;varying vec3 vWood;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWood=mix(woodA,woodB,clamp(morphTargetInfluences[0],0.,1.));');
    s.fragmentShader=GLSL+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat wr=woodRing(vWood),wf=n3(vWood*vec3(7.,95.,95.)),wl=n3(vWood*vec3(1.2,5.,5.));\ndiffuseColor.rgb*=mix(1.12,.6,wr*.62)*mix(.86,1.12,wf)*mix(.86,1.12,wl);')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(wf-.5)*.22+wr*.08,.2,1.);');
  };
  return m;
}
const R=PART[0].rings.length;
function build(A,B){
  const g=new T.BufferGeometry(),pos=r=>{const p=[];r.forEach(q=>q.pts.forEach(k=>p.push(k[0],k[1],q.w)));[0,R-1].forEach(j=>r[j].pts.forEach(k=>p.push(k[0],k[1],r[j].w)));return p};
  const ix=[];for(let j=0;j<R-1;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=a+N,d=b+N;ix.push(a,b,d,a,d,c)}
  const f=T.ShapeUtils.triangulateShape(B.flat.map(q=>new T.Vector2(...q)),[]);
  f.forEach(t=>{const[p,q,r]=t.map(i=>B.flat[i]);const s=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]);const k=s>0?t:[t[0],t[2],t[1]];
    ix.push(R*N+k[0],R*N+k[2],R*N+k[1],(R+1)*N+k[0],(R+1)*N+k[1],(R+1)*N+k[2])});
  g.setIndex(ix);
  const pa=new T.Float32BufferAttribute(pos(A.rings),3),pb=new T.Float32BufferAttribute(pos(B.rings),3);
  g.setAttribute('position',pb);g.computeVertexNormals();const nb=g.attributes.normal.clone();
  g.deleteAttribute('normal');g.setAttribute('position',pa);g.computeVertexNormals();
  g.morphAttributes.position=[pb];g.morphAttributes.normal=[nb];
  const wa=[],wb=[],o=[rnd()*3,rnd()*.5+.12,rnd()*.5+.1],q=[rnd()*3,rnd()*.4+.12,rnd()*.4+.1];
  for(let i=0;i<pa.count;i++){
    const x=pa.getX(i)+A.c[0],y=pa.getY(i)+A.c[1],w=pa.getZ(i)+A.c[2];
    if(A.axis==='x')wa.push(x+o[0],y+o[1]-.4,w+o[2]);else wa.push(y+o[0],x+o[1],w+o[2]);
    const U=pb.getX(i),W=pb.getY(i);wb.push((B.along?W:U)+q[0],(B.along?U:W)+q[1],pb.getZ(i)+q[2]);
  }
  g.setAttribute('woodA',new T.Float32BufferAttribute(wa,3));g.setAttribute('woodB',new T.Float32BufferAttribute(wb,3));
  g.boundingSphere=new T.Sphere(V(0,0,0),3);
  return g;
}

/* ---------- Szene ---------- */
const hero=document.getElementById('hero');if(!hero)return;
const scene=new T.Scene(),model=new T.Group();scene.add(model);
/* Rechnet der Browser 3D ohne Grafikkarte (Hardwarebeschleunigung aus)? */
const SOFT=(()=>{const g=document.createElement('canvas').getContext('webgl');if(!g)return false;
  const x=g.getExtension('WEBGL_debug_renderer_info'),n=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|software|warp|basic render/i.test(n)})();
const ren=new T.WebGLRenderer({antialias:!SOFT,alpha:true});hero.prepend(ren.domElement);
ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.92;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
const small=()=>innerWidth<=900;
{ /* Fotostudio als Umgebung: große weiche Lichtflächen */
  const e=new T.Scene(),b=(c,k,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(new T.BoxGeometry(sx,sy,sz),new T.MeshBasicMaterial({color:col(c).multiplyScalar(k)}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
  e.add(new T.Mesh(new T.BoxGeometry(20,12,20),new T.MeshBasicMaterial({color:col('#8d6d4e').multiplyScalar(.55),side:T.BackSide})));
  b('#fff1dd',9,-6,4.5,4,4,4,.1);b('#ffd9ac',5,7,3,-2,2,5,.1);b('#ffffff',5,0,5.8,0,6,6,.1);b('#ffe3c2',3,2,1,9,5,1.4,.1);
  const pm=new T.PMREMGenerator(ren);scene.environment=pm.fromScene(e,.03).texture;pm.dispose();
}
const key=new T.DirectionalLight(0xffe6c8,1.55);key.position.set(-3,5.2,3.4);key.castShadow=true;key.shadow.mapSize.set(small()?1024:2048,small()?1024:2048);
Object.assign(key.shadow.camera,{left:-2,right:2,top:2.2,bottom:-1.6,near:1,far:12});key.shadow.bias=-.0004;key.shadow.normalBias=.015;key.shadow.radius=5;scene.add(key);
const rim=new T.DirectionalLight(0xffc68c,.9);rim.position.set(4,3,-4);scene.add(rim);
const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.3,color:0x1c0d04}));floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
const bc=document.createElement('canvas');bc.width=bc.height=128;{const x=bc.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(28,12,3,.8)');g.addColorStop(.5,'rgba(28,12,3,.42)');g.addColorStop(1,'rgba(28,12,3,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}
const blob=new T.Mesh(new T.PlaneGeometry(2.3,2.5),new T.MeshBasicMaterial({map:new T.CanvasTexture(bc),transparent:true,depthWrite:false}));blob.rotation.x=-PI/2;blob.position.y=.003;model.add(blob);

const TEAK=['#a5622c','#9c5a27','#ad6a33','#955423'],mid=V(0,.6,0);
PART.forEach((p,i)=>{
  const B=chair[p.target];if(!B)throw Error('Kein Brett '+p.target);
  p.mesh=new T.Mesh(build(p,B),woodMat());p.mesh.castShadow=p.mesh.receiveShadow=true;p.mesh.matrixAutoUpdate=false;model.add(p.mesh);
  p.ca=col(p.tint);p.cb=col(TEAK[i%4]);
  p.pa=V();p.qa=new T.Quaternion();p.pb=V();p.qb=new T.Quaternion();const s=V();p.m.decompose(p.pa,p.qa,s);B.m.decompose(p.pb,p.qb,s);
  const c=p.pa.clone().add(p.pb).multiplyScalar(.5).sub(mid);c.x+=(rnd()-.5)*.3;c.z+=(rnd()-.5)*.3;c.y=Math.abs(c.y)*.6+.25;p.out=c.normalize().multiplyScalar(.34+rnd()*.2);
  p.q=new T.Quaternion();p.v=V();
});
/* Augen werden zu Schrauben */
const eyeM=new T.MeshPhysicalMaterial({color:0x0b0705,roughness:.12,clearcoat:1,clearcoatRoughness:.04}),eyeG=new T.SphereGeometry(1,28,20),BOLT=[];
[-1,1].forEach(k=>{
  const e=new T.Mesh(eyeG,eyeM),g=new T.Mesh(eyeG,new T.MeshBasicMaterial({color:0xffffff}));g.scale.setScalar(.2);g.position.set(k*.72,.5,.48);e.add(g);model.add(e);
  BOLT.push({e,g,a:V(k*.228,1.195,.545),b:V(k*.548,.55,.42),ra:.04});
  const n=new T.Mesh(eyeG,eyeM);model.add(n);BOLT.push({e:n,a:V(k*.4,.4,.42),b:V(k*.548,.15,.42),ra:0});
});
/* Hobelspäne */
const SN=54,chips=new T.InstancedMesh(new T.CylinderGeometry(.02,.024,.016,12,1,true,0,4.4),new T.MeshStandardMaterial({color:col('#dda566'),roughness:.8,side:T.DoubleSide}),SN);
chips.castShadow=true;chips.frustumCulled=false;model.add(chips);
const CH=[...Array(SN)].map(()=>{const a=rnd()*2*PI;return{o:V(Math.cos(a)*.25,.4+rnd()*.7,Math.sin(a)*.35),d:V(Math.cos(a)*(.5+rnd()*.6),.7+rnd()*.7,Math.sin(a)*(.5+rnd()*.6)),t:rnd()*.4,s:.6+rnd()*.9,r:V(rnd(),rnd(),rnd()).normalize(),w:4+rnd()*8}});

/* ---------- Bewegung ---------- */
const cam=new T.PerspectiveCamera(27,1,.1,60),Q=new T.Quaternion(),Q2=new T.Quaternion(),M4=new T.Matrix4(),ONE=V(1,1,1),E=new T.Euler(),PIV=V(0,.78,.34),tmp=V();
const SPAN=.56;let mx=0,my=0,sx=0,sy=0;
function pose(p,time){
  const idle=1-clamp(p*8);
  E.set(.035*Math.sin(time*1.7)*idle,(.16*Math.sin(time*.9)+sx*.22)*idle,.05*Math.sin(time*1.25)*idle);Q2.setFromEuler(E);
  for(const k of PART){
    const e=ease(clamp((p-k.delay)/SPAN)),b=Math.sin(PI*e),m=smooth(clamp((e-.08)/.84));
    k.v.copy(k.pa);k.q.copy(k.qa);
    if(k.head){k.v.sub(PIV).applyQuaternion(Q2).add(PIV);k.q.premultiply(Q2)}
    if(k.wing){Q.setFromAxisAngle(tmp.set(0,0,1),k.wing*.07*(1+Math.sin(time*2.4))*idle);k.v.y-=.7;k.v.applyQuaternion(Q);k.v.y+=.7;k.q.premultiply(Q)}
    k.v.lerp(k.pb,e).addScaledVector(k.out,b);k.q.slerp(k.qb,e);
    k.mesh.matrix.compose(k.v,k.q,ONE);k.mesh.morphTargetInfluences[0]=m;
    k.mesh.material.color.copy(k.ca).lerp(k.cb,m);
  }
  const bl=(time%3.7)<.13?.12:1;
  for(const k of BOLT){const e=ease(clamp((p-.3)/.6)),r=lerp(k.ra,.0145,e);
    tmp.copy(k.a);if(k.ra)tmp.sub(PIV).applyQuaternion(Q2).add(PIV);
    k.e.position.copy(tmp).lerp(k.b,e);k.e.position.x+=Math.sign(k.a.x)*.3*Math.sin(PI*e);
    k.e.scale.set(r*lerp(.75,.6,e),r*(p<.02?bl:1),r);if(k.g)k.g.visible=e<.25}
  CH.forEach((c,i)=>{const t=clamp((p-.08-c.t)/.5),s=Math.sin(PI*t)*c.s;tmp.copy(c.o).addScaledVector(c.d,t*1.25);tmp.y=Math.max(.02,tmp.y-1.9*t*t);
    Q.setFromAxisAngle(c.r,t*c.w);M4.compose(tmp,Q,V(s,s,s));chips.setMatrixAt(i,M4)});
  chips.visible=p>.05&&p<.99;chips.instanceMatrix.needsUpdate=true;
  model.rotation.y=lerp(-.98,-.52+2*PI,ease(clamp(p)))+sx*.12+Math.sin(time*.45)*.16*clamp((p-.9)*10);
}
/* Qualitätsstufen (Auflösung). Langsame Geräte rutschen automatisch herunter,
   die letzte Stufe zeigt nur noch den fertigen Stuhl als Standbild. */
const STUFEN=[2,1,.75,.5];let stufe=0;
function setStufe(n){
  stufe=n;hero.dataset.stufe=n;
  const s=[2048,2048,1024,512][n];if(key.shadow.mapSize.x>s){key.shadow.mapSize.set(s,s);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null}}
  size();
}
function size(){
  const w=hero.clientWidth,h=hero.clientHeight,a=w/h;ren.setPixelRatio(Math.min(devicePixelRatio,small()?Math.min(1.5,STUFEN[stufe]):STUFEN[stufe]));ren.setSize(w,h,false);cam.aspect=a;
  const mob=small();cam.userData.d=mob?Math.max(6,3.9/a):Math.max(5,7.2/a);
  if(mob)cam.setViewOffset(w,h,0,-h*.2,w,h);else cam.setViewOffset(w,h,-w*.21,0,w,h);
  cam.updateProjectionMatrix();
}
function view(){sx+=(mx-sx)*.05;sy+=(my-sy)*.05;const d=cam.userData.d;cam.position.set(sx*.25,1.55-sy*.25,d);cam.lookAt(0,.66,0)}
/* Ablauf in Sekunden: Ente, Verwandlung, Stuhl, zurück */
const DUR=[3.4,4.8,6.5,4.4],TOT=DUR.reduce((a,b)=>a+b);
const prog=t=>{t%=TOT;if(t<DUR[0])return 0;t-=DUR[0];if(t<DUR[1])return t/DUR[1];t-=DUR[1];if(t<DUR[2])return 1;return 1-(t-DUR[2])/DUR[3]};
let clock=0,wall=0,last=0,raf=0,seen=true;
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1}});
let bild=0;
const draw=p=>{view();pose(p,wall);if(stufe===3){ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=bild++%3===0}else ren.shadowMap.autoUpdate=true;ren.render(scene,cam)};
setStufe(SOFT?3:0);
const standbild=()=>{stufe=1;hero.dataset.stufe='standbild';size();draw(1);addEventListener('resize',()=>{size();draw(1)})};
if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  /* Wer Animationen abgeschaltet hat, sieht den fertigen Stuhl als Standbild */
  standbild();
}else{
  /* Alle paar Bilder messen: Median zu langsam -> eine Stufe leichter */
  let mess=[],warm=12,aus=false;
  const pruefe=ms=>{
    if(warm>0){warm--;return false}
    mess.push(ms);if(mess.length<24)return false;
    const med=mess.sort((a,b)=>a-b)[12];mess=[];
    if(stufe<3&&med>25){setStufe(stufe+1);warm=6}
    else if(stufe===3&&med>75){aus=true;cancelAnimationFrame(raf);removeEventListener('resize',size);standbild();return true}
    return false;
  };
  const loop=now=>{raf=requestAnimationFrame(loop);const ms=Math.max(0,now-last),dt=Math.min(.1,ms/1000);last=now;if(pruefe(ms))return;clock+=dt;wall+=dt;draw(prog(clock))};
  const go=()=>{cancelAnimationFrame(raf);if(seen&&!aus){mess=[];warm=Math.max(warm,3);last=performance.now();raf=requestAnimationFrame(loop)}};
  addEventListener('resize',size);
  /* Nur rechnen, solange der Header zu sehen ist */
  new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;go()}).observe(hero);
}
})()}catch(e){
  /* Kein WebGL: normales Foto statt 3D */
  console.warn('3D-Header nicht verfuegbar:',e);
  const h=document.getElementById('hero');if(h){h.querySelector('canvas')?.remove();h.classList.add('foto')}
}
