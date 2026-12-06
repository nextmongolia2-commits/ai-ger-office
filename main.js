import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { LAND } from './land.js';

const Q = new URLSearchParams(location.search);
const SHOT = Q.has('shot');
const TZ = 'Asia/Hovd';
const MANUAL = Q.has('manual');
let T=0;
const clockMs = () => MANUAL ? T*1000 : performance.now();

/* ---------------- data ---------------- */
const BOTS = [
  { name:'Удирдагч', role:'Бүх ажлыг зохицуулна. Өдөр бүр 19:00-д 5 reel гаргаж, Buffer-т товлоно.', sched:'Өдөр бүр · 19:00', hour:19, city:'Дубай', cityTag:'Төв · зохицуулалт', ll:[25.2,55.3], log:['5 reel-ийн дарааллыг гаргалаа','Судлаачийн hook-ийг баталгаажууллаа','Эзэнд тайлан илгээлээ'] },
  { name:'Судлаач', role:'Өдөр бүр 17:00-д тренд, hook, шинэ мэдээ судалж багт авчирна.', sched:'Өдөр бүр · 17:00', hour:17, city:'Стамбул', cityTag:'Тренд · hook судалгаа', ll:[41.0,29.0], log:['TikTok-ийн 40 тренд шүүлээ','3 шинэ hook олдлоо','Тайланг Удирдагчид өглөө'] },
  { name:'Баатар', role:'Гадаад, дотоодын шилдэг контентийг харж reel-ийг сайжруулна.', sched:'Тасралтгүй', city:'Москва', cityTag:'Шилдэг контент', ll:[55.8,37.6], log:['12 шилдэг reel-ийг задаллаа','Эхний 2 секундийг шинэчиллээ','Сайжруулалт → Видео хийгч'] },
  { name:'DM бичигч', role:'Comment бичсэн хүн бүрт DM-ийн бичвэр бэлдэнэ. Илгээхийг эзэн батална.', sched:'24/7 · comment ирэх бүрт', city:'Сөүл', cityTag:'Comment → DM', ll:[37.6,127.0], log:['Шинэ comment: «МОД»','DM-ийн бичвэр бэлэн','Эзний баталгааг хүлээж байна'] },
  { name:'Видео хийгч', role:'Дуу хоолой, хөгжим, эвлүүлгийг нийлүүлж reel-ийг эвлүүлнэ.', sched:'Өдөр бүр · 18:00–19:00', city:'Токио', cityTag:'Reel эвлүүлэг', ll:[35.7,139.7], log:['Reel 3/5 эвлүүлж байна','Хөгжмийн дууг намсгалаа','Хадмал текст нэмлээ'] },
  { name:'Тоо хэмжигч', role:'Ням гараг бүр 10:00-д 7 хоногийн дүнг гаргаж, юу ажилласан, юуг сайжруулахыг шийднэ.', sched:'Ням · 10:00', hour:10, sunday:true, city:'Дели', cityTag:'7 хоногийн дүн', ll:[28.6,77.2], log:['Үзэлт, хадгалалтыг нэгтгэлээ','Шилдэг 3 reel-ийг тодрууллаа','Дараагийн 7 хоногийн төлөвлөгөө'] },
  { name:'Bot бүтээгч', role:'Шинэ ажил гарч, шинэ бот хэрэгтэй болоход түүнийг бүтээнэ.', sched:'Хэрэгцээ гарахад', city:'Сингапур', cityTag:'Шинэ бот', ll:[1.35,103.8], log:['Шинэ ажлын хэрэгцээг судаллаа','Ботын дүрмийг бичлээ','Туршилт амжилттай'] },
  { name:'Жонон Хонгор', role:'Хоёр брэндийн TikTok, Facebook-ийн 9:16 reel-ийг бэлдэнэ.', sched:'Өдөр бүр · reel бүрт', city:'Парис', cityTag:'TikTok · FB reel 9:16', ll:[48.9,2.3], log:['9:16 хэмжээнд тааруулж байна','TikTok-ийн хувилбар бэлэн','FB-ийн хувилбар бэлэн'] },
];
const FEED = [
  ['DM бичигч','шинэ comment-д DM бэлдлээ'],['Судлаач','тренд hook олдлоо'],['Видео хийгч','reel эвлүүлж дууслаа'],
  ['Баатар','шилдэг reel-ийг задаллаа'],['Удирдагч','reel-ийг Buffer-т товлолоо'],['DM бичигч','«МОД» гэсэн comment ирлээ'],
  ['Тоо хэмжигч','үзэлтийн өгөгдлийг шинэчиллээ'],['Bot бүтээгч','шинэ ботын дүрмийг шалгалаа'],['Жонон Хонгор','reel-ийг 9:16 болгож бэлдлээ'],['Удирдагч','эзэнд баталгаа хүслээ'],
];

/* ---------------- time ---------------- */
function hovdNow(){
  const d = new Date();
  const p = new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour12:false,weekday:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(d);
  const g = t => p.find(x=>x.type===t)?.value;
  let h = +g('hour'); if(h===24) h=0;
  return { h, m:+g('minute'), s:+g('second'), wd:g('weekday') };
}
if (Q.has('hour')) { const fh=+Q.get('hour'); hovdNow.fixed = fh; }
function now(){ const t=hovdNow(); if(hovdNow.fixed!==undefined){ t.h=hovdNow.fixed; t.m=4; } if(Q.has('wd')) t.wd=Q.get('wd'); return t; }
const WD = {Mon:'Даваа',Tue:'Мягмар',Wed:'Лхагва',Thu:'Пүрэв',Fri:'Баасан',Sat:'Бямба',Sun:'Ням'};
function activeBot(t){
  if (t.wd==='Sun' && t.h===10) return 5;
  if (t.h===17) return 1;
  if (t.h===18) return 4;
  if (t.h===19) return 0;
  if (t.h>=20 || t.h<7) return 3;
  return 2;
}

/* ---------------- renderer ---------------- */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, SHOT?1:1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const FOG = new THREE.Color(0x0c1119);
scene.fog = new THREE.FogExp2(FOG, 0.022);
scene.background = FOG.clone();

const camera = new THREE.PerspectiveCamera(36, innerWidth/innerHeight, 0.05, 2000);

/* ---------------- utils ---------------- */
const rand = (()=>{ let s=1337; return ()=> (s = (s*16807)%2147483647)/2147483647; })();
const R = (a,b)=> a + (b-a)*rand();
function hash(x,y){ const s=Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s); }
function vnoise(x,y){ const ix=Math.floor(x), iy=Math.floor(y), fx=x-ix, fy=y-iy;
  const u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy);
  const a=hash(ix,iy), b=hash(ix+1,iy), c=hash(ix,iy+1), d=hash(ix+1,iy+1);
  return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }
function fbm(x,y){ let f=0, a=.5; for(let i=0;i<5;i++){ f+=a*vnoise(x,y); x*=2.03; y*=2.03; a*=.5; } return f; }
const smooth=(e0,e1,x)=>{ const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0))); return t*t*(3-2*t); };
const ease = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
function canvasTex(w,h,draw,rep){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;} return t; }

/* rim-lit matte material (gold fresnel) */
function rimMat(color, rimColor=0xe7b268, rimPow=2.6, rimStr=1.4, rough=.62){
  const m = new THREE.MeshStandardMaterial({ color, roughness:rough, metalness:.15 });
  m.onBeforeCompile = sh => {
    sh.uniforms.rimC = { value:new THREE.Color(rimColor) };
    sh.uniforms.rimS = { value:rimStr };
    m.userData.sh = sh;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rimC; uniform float rimS;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal)*-1.0+0.0,0.0,1.0), ${rimPow.toFixed(2)});
        fr = pow(1.0 - abs(dot(normalize(-vViewPosition), normal)), ${rimPow.toFixed(2)});
        totalEmissiveRadiance += rimC * fr * rimS;`);
  };
  return m;
}

/* ---------------- sky ---------------- */
const MOON_DIR = new THREE.Vector3(-0.78, 0.15, -0.62).normalize();
const skyU = { moonDir:{value:MOON_DIR}, space:{value:0}, night:{value:1} };
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.ShaderMaterial({
  side:THREE.BackSide, depthWrite:false, fog:false, uniforms:skyU,
  vertexShader:`varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }`,
  fragmentShader:`varying vec3 vD; uniform vec3 moonDir; uniform float space; uniform float night;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
  void main(){
    vec3 d=normalize(vD); float y=d.y;
    vec3 top = mix(vec3(.10,.13,.18), vec3(.012,.016,.026), night);
    vec3 hor = mix(vec3(.30,.33,.36), vec3(.055,.072,.098), night);
    vec3 c = mix(hor, top, smoothstep(-.02,.45,y));
    if(y<0.) c = mix(hor, hor*.6, smoothstep(0.,-.2,y));
    float md = max(dot(d,moonDir),0.);
    c += vec3(.55,.62,.72)*pow(md,500.)*.4*night + vec3(.25,.3,.38)*pow(md,14.)*.05*night;
    c += vec3(1.,.98,.92)*smoothstep(.99988,.99993,md)*1.6;
    vec3 sp = floor(d*420.); float st = step(.9975,h(sp)) * smoothstep(.02,.35,y) * (0.5+0.5*h(sp+1.));
    c += vec3(.85,.9,1.)*st*mix(.25,1.,space)*night;
    vec3 spaceC = vec3(.008,.010,.016) + vec3(.9,.93,1.)*step(.9985,h(floor(d*700.)))*(.3+.6*h(floor(d*700.)+2.));
    c = mix(c, spaceC, space);
    gl_FragColor=vec4(c,1.);
  }`
}));
scene.add(sky);

/* ---------------- sea ---------------- */
const seaU = { t:{value:0}, moonDir:{value:MOON_DIR}, fogC:{value:FOG}, fogD:{value:.022}, op:{value:1}, night:{value:1} };
const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600,1600,1,1).rotateX(-Math.PI/2), new THREE.ShaderMaterial({
  uniforms:seaU, transparent:true, depthWrite:true,
  vertexShader:`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`varying vec3 vW; uniform float t; uniform vec3 moonDir; uniform vec3 fogC; uniform float fogD; uniform float op; uniform float night;
  float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
  float H(vec2 p){ float a=0.; a+=n(p*.35+vec2(t*.05,t*.03))*.5; a+=n(p*.9-vec2(t*.09,-t*.04))*.25; a+=n(p*2.3+vec2(t*.15,t*.11))*.13; a+=n(p*5.1-vec2(t*.21,0.))*.06; return a; }
  void main(){
    vec2 p=vW.xz; float e=.06;
    float h0=H(p); vec3 N=normalize(vec3((h0-H(p+vec2(e,0.)))/e*.55,1.,(h0-H(p+vec2(0.,e)))/e*.55));
    vec3 V=normalize(cameraPosition-vW);
    float fres = pow(1.-max(dot(N,V),0.),5.)*.9+.03;
    vec3 deep = mix(vec3(.05,.07,.08), vec3(.010,.016,.022), night);
    vec3 skyc = mix(vec3(.22,.25,.28), vec3(.035,.045,.062), night);
    vec3 c = mix(deep, skyc, fres);
    vec3 Hh=normalize(moonDir+V); float sp=pow(max(dot(N,Hh),0.),600.)*1.0 + pow(max(dot(N,Hh),0.),60.)*.05;
    c += vec3(.82,.88,1.)*sp*mix(.35,1.,night);
    float r=length(p); float shore = smoothstep(11.5,8.5,r)*(.5+.5*sin(r*5.-t*1.3))*smoothstep(6.,8.,r);
    c += vec3(.5,.55,.6)*shore*.06;
    float dist=length(cameraPosition-vW); float f=1.-exp(-pow(fogD*dist,2.)*1.0);
    c = mix(c, fogC, clamp(f,0.,1.));
    gl_FragColor=vec4(c,op);
  }`
}));
sea.renderOrder = -1;
scene.add(sea);

/* ---------------- world group (island) ---------------- */
const world = new THREE.Group(); scene.add(world);

/* island terrain */
const islandR = (a) => 8.4 + 1.6*Math.sin(a*2+.6) + 1.1*Math.sin(a*3.7+1.9) + .6*Math.sin(a*7.3);
function islandH(x,z){
  const r=Math.hypot(x,z), a=Math.atan2(z,x), edge=islandR(a);
  const k = smooth(edge+1.8, edge-1.6, r);
  let h = -2.4 + k*3.5;
  h += (fbm(x*.35+10,z*.35)-.5)*2.2*k + (fbm(x*1.3,z*1.3)-.5)*.35;
  // rocky ridge behind ger
  h += Math.max(0, 1.3 - Math.hypot(x+3.5, z+6.2)*.32)*1.6*k*fbm(x*.8,z*.8);
  // flatten ger yard
  const f = smooth(5.6, 4.2, Math.hypot(x, z-.2));
  h = h*(1-f) + (1.05 + (fbm(x*.9,z*.9)-.5)*.06)*f;
  return h;
}
{
  const g = new THREE.PlaneGeometry(34,34,220,220).rotateX(-Math.PI/2);
  const pos=g.attributes.position, col=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i); pos.setY(i, islandH(x,z)); }
  g.computeVertexNormals();
  const nrm=g.attributes.normal, cA=new THREE.Color(), rock=new THREE.Color(0x3a3936), rock2=new THREE.Color(0x24252a), grass=new THREE.Color(0x3d4029), dirt=new THREE.Color(0x4a3f31), wet=new THREE.Color(0x101214);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i), ny=nrm.getY(i);
    const n=fbm(x*.7,z*.7);
    cA.copy(rock).lerp(rock2, n);
    const flat = smooth(.78,.93,ny)*smooth(-.1,.25,y);
    cA.lerp(grass.clone().lerp(dirt, fbm(x*1.7+5,z*1.7)), flat*(.55+.45*fbm(x*2.2,z*2.2)));
    const yard = smooth(4.4,3.2,Math.hypot(x,z-.2)); cA.lerp(dirt, yard*.55);
    cA.lerp(wet, smooth(.05,-.35,y));
    col[i*3]=cA.r; col[i*3+1]=cA.g; col[i*3+2]=cA.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col,3));
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.96, metalness:0 });
  const island = new THREE.Mesh(g, m); island.receiveShadow = true; island.castShadow = true;
  world.add(island);
}
/* boulders */
{
  const geo = new THREE.DodecahedronGeometry(1,1); const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){ const v=new THREE.Vector3().fromBufferAttribute(p,i); v.multiplyScalar(1+ (hash(v.x*3,v.y*3+v.z)-.5)*.35); p.setXYZ(i,v.x,v.y,v.z); }
  geo.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color:0x34343a, roughness:.95, flatShading:true });
  for(let i=0;i<34;i++){
    const a=R(0,Math.PI*2), r=R(5.8, islandR(a)+.6), x=Math.cos(a)*r, z=Math.sin(a)*r;
    if (Math.hypot(x,z-.2)<5.6) continue;
    const s=R(.18,.75)*(r>islandR(a)-.5?1.4:1);
    const b=new THREE.Mesh(geo,m); b.position.set(x, islandH(x,z)-s*.3, z); b.scale.set(s*R(.8,1.5),s*R(.6,1),s*R(.8,1.3)); b.rotation.set(R(0,3),R(0,3),R(0,3));
    b.castShadow=b.receiveShadow=true; world.add(b);
  }
}
/* grass tufts */
{
  const blade = new THREE.ConeGeometry(.025,.42,3,1,true).translate(0,.21,0);
  const N=2600, inst=new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({color:0x6b6a44, roughness:1, side:THREE.DoubleSide}), N);
  const M=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); let k=0;
  for(let i=0;i<N*3 && k<N;i++){
    const x=R(-11,11), z=R(-11,11), y=islandH(x,z), r=Math.hypot(x,z-.2);
    if (y<.15 || r<3.9) continue;
    if (fbm(x*.8+3,z*.8) < .5) continue;
    for(let j=0;j<5 && k<N;j++){
      const xx=x+R(-.15,.15), zz=z+R(-.15,.15);
      e.set(R(-.5,.5), R(0,6), R(-.5,.5)); q.setFromEuler(e); const s=R(.5,1.3);
      M.compose(new THREE.Vector3(xx, islandH(xx,zz)-.02, zz), q, new THREE.Vector3(s,s*R(.7,1.4),s));
      inst.setMatrixAt(k, M); c.setHSL(R(.12,.17), R(.15,.3), R(.18,.32)); inst.setColorAt(k, c); k++;
    }
  }
  inst.count=k; inst.castShadow=false; inst.receiveShadow=true; world.add(inst);
}
/* bent bare tree */
function branch(parent, start, dir, len, rad, depth){
  const pts=[start.clone()]; let p=start.clone(), d=dir.clone();
  for(let i=0;i<5;i++){ d.add(new THREE.Vector3(R(-.25,.25), R(-.08,.12), R(-.25,.25))).normalize(); d.x+= .06*(depth<2?1:0); p=p.clone().addScaledVector(d, len/5); pts.push(p); }
  const curve=new THREE.CatmullRomCurve3(pts);
  const g=new THREE.TubeGeometry(curve, 10, rad, 6, false);
  // taper
  const pa=g.attributes.position;
  for(let i=0;i<pa.count;i++){ const ring=Math.floor(i/7)/10; const c=curve.getPointAt(Math.min(1,ring)); const v=new THREE.Vector3().fromBufferAttribute(pa,i).sub(c).multiplyScalar(1-ring*.65).add(c); pa.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals();
  const m=new THREE.Mesh(g, treeMat); m.castShadow=true; parent.add(m);
  if(depth<3){ const n=depth===0?3:2; for(let i=0;i<n;i++){ const t=R(.45,.95); branch(parent, curve.getPointAt(t), d.clone().add(new THREE.Vector3(R(-.9,.9),R(.1,.6),R(-.9,.9))).normalize(), len*R(.45,.65), rad*.55, depth+1); } }
}
const treeMat = new THREE.MeshStandardMaterial({ color:0x2a2420, roughness:1 });
{
  const tx=6.3, tz=-3.2; const tree=new THREE.Group(); world.add(tree);
  branch(tree, new THREE.Vector3(tx, islandH(tx,tz)-.1, tz), new THREE.Vector3(.55,1,.15).normalize(), 3.8, .16, 0);
}

/* ---------------- ancient ger ---------------- */
const GR=3.4, WH=1.32, RT=2.55, TR=.5;
const ger = new THREE.Group(); ger.position.set(0,1.05,.2); world.add(ger);
const DOOR_A = 0; // facing +z
const barkTex = canvasTex(256,512,(c,w,h)=>{
  c.fillStyle='#8c857a'; c.fillRect(0,0,w,h);
  for(let i=0;i<340;i++){ const x=Math.random()*w; const dark=Math.random()<.6; c.strokeStyle= dark? `rgba(28,24,20,${.25+Math.random()*.55})` : `rgba(200,192,178,${.10+Math.random()*.25})`; c.lineWidth=dark? 1+Math.random()*3.5 : 1+Math.random()*2; c.beginPath(); c.moveTo(x,0); let y=0, xx=x; while(y<h){ y+=6+Math.random()*26; xx+=(Math.random()-.5)*5; c.lineTo(xx,y);} c.stroke(); }
  for(let i=0;i<120;i++){ c.fillStyle=`rgba(20,16,12,${.3+Math.random()*.4})`; const x=Math.random()*w, y=Math.random()*h; c.fillRect(x,y,2+Math.random()*10,1+Math.random()*2); }
  for(let i=0;i<90;i++){ c.fillStyle=`rgba(225,218,205,${Math.random()*.2})`; c.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*16,2+Math.random()*4); }
  // irregular torn edges -> alpha
  c.globalCompositeOperation='destination-out';
  for(let y=0;y<h;y+=4){ const l=4+Math.abs(Math.sin(y*.05))*10+Math.random()*10, r=4+Math.abs(Math.cos(y*.037))*10+Math.random()*10; c.fillRect(0,y,l,4); c.fillRect(w-r,y,r,4); }
  for(let x=0;x<w;x+=4){ c.fillRect(x,0,4,2+Math.random()*12); c.fillRect(x,h-2-Math.random()*10,4,12); }
  c.globalCompositeOperation='source-over';
});
const feltTex = canvasTex(256,256,(c,w,h)=>{
  c.fillStyle='#6d665c'; c.fillRect(0,0,w,h);
  for(let i=0;i<3000;i++){ const v=Math.random(); c.fillStyle=`rgba(${v>.5?150:20},${v>.5?125:15},${v>.5?100:10},${Math.random()*.12})`; c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*6,1+Math.random()*6); }
  for(let i=0;i<14;i++){ c.strokeStyle=`rgba(25,18,12,${.2+Math.random()*.3})`; c.lineWidth=1; c.beginPath(); c.moveTo(Math.random()*w,Math.random()*h); c.bezierCurveTo(Math.random()*w,Math.random()*h,Math.random()*w,Math.random()*h,Math.random()*w,Math.random()*h); c.stroke(); }
});
/* wall bark slabs: wide, irregular, leaning in */
const barkMat = new THREE.MeshStandardMaterial({ map:barkTex, bumpMap:barkTex, bumpScale:2.2, roughness:1, alphaTest:.5, side:THREE.DoubleSide });
{
  const N=30; const geo=new THREE.BoxGeometry(1,1,1);
  const inst=new THREE.InstancedMesh(geo, barkMat, N*2);
  const M=new THREE.Matrix4(), q=new THREE.Quaternion(), c=new THREE.Color(); let k=0;
  for(let layer=0;layer<2;layer++) for(let i=0;i<N;i++){
    const a=(i+.5+layer*.5+R(-.15,.15))/N*Math.PI*2; if (Math.abs(Math.atan2(Math.sin(a-DOOR_A),Math.cos(a-DOOR_A)))<.17+layer*.04) continue;
    const w=2*Math.PI*GR/N*R(1.05,1.4), h=WH*R(.95,1.12), rr=GR+.1+layer*.05+R(-.01,.03);
    q.setFromEuler(new THREE.Euler(-.12+R(-.03,.03), a+R(-.04,.04), R(-.04,.04),'YXZ'));
    M.compose(new THREE.Vector3(Math.sin(a)*rr, h/2-.06, Math.cos(a)*rr), q, new THREE.Vector3(w,h,R(.05,.09)));
    inst.setMatrixAt(k,M); c.setHSL(R(.07,.1),R(.06,.16),R(.62,1.0)); inst.setColorAt(k,c); k++;
  }
  inst.count=k; inst.castShadow=inst.receiveShadow=true; ger.add(inst);
}
/* inner felt wall + lattice (khana) */
const khanaTex = canvasTex(512,128,(c,w,h)=>{
  c.clearRect(0,0,w,h); c.strokeStyle='#b07a43'; c.lineWidth=5;
  for(let x=-h;x<w+h;x+=26){ c.beginPath(); c.moveTo(x,0); c.lineTo(x+h,h); c.stroke(); c.beginPath(); c.moveTo(x+h,0); c.lineTo(x,h); c.stroke(); }
},true);
khanaTex.repeat.set(10,1);
const innerWall = new THREE.Mesh(new THREE.CylinderGeometry(GR-.07,GR-.07,WH-.05,64,1,true,.2,Math.PI*2-.4),
  new THREE.MeshStandardMaterial({ color:0x8f7f69, roughness:.95, side:THREE.BackSide }));
innerWall.position.y=WH/2; innerWall.rotation.y=0; ger.add(innerWall);
const lattice = new THREE.Mesh(new THREE.CylinderGeometry(GR-.11,GR-.11,WH-.1,64,1,true,.2,Math.PI*2-.4),
  new THREE.MeshStandardMaterial({ map:khanaTex, transparent:true, alphaTest:.3, roughness:.8, side:THREE.BackSide, color:0x9a6a3c }));
lattice.position.y=WH/2; ger.add(lattice);
/* roof */
const roof = new THREE.Group(); ger.add(roof);
const roofMats=[];
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(TR+.05, GR+.3, RT-WH, 48, 1, true), new THREE.MeshStandardMaterial({ map:feltTex, color:0x5a544b, roughness:1, side:THREE.DoubleSide, transparent:true }));
  base.position.y = WH+(RT-WH)/2-.02; base.castShadow=true; base.receiveShadow=true; roof.add(base); roofMats.push(base.material);
  const R1=GR+.55, R2=TR+.12, h1=WH-.2, h2=RT+.04;
  const geo=new THREE.BoxGeometry(1,1,1);
  const mats=[ new THREE.MeshStandardMaterial({ map:feltTex, roughness:1, transparent:true }), new THREE.MeshStandardMaterial({ map:barkTex, bumpMap:barkTex, bumpScale:2, roughness:1, transparent:true, alphaTest:.5, side:THREE.DoubleSide }) ];
  roofMats.push(...mats);
  const insts=mats.map(m=>new THREE.InstancedMesh(geo,m,140));
  const cnt=[0,0]; const M=new THREE.Matrix4(), c=new THREE.Color();
  const up=new THREE.Vector3(0,1,0);
  const rings=[[0.1,18],[0.38,15],[0.64,11],[0.86,7]];
  for(const [s0,n] of rings){
    for(let i=0;i<n;i++){
      const s=s0+R(-.04,.05), a=(i+R(0,.6))/n*Math.PI*2;
      const r=R1+(R2-R1)*s, y=h1+(h2-h1)*s;
      const u=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
      const tan=new THREE.Vector3(Math.cos(a),0,-Math.sin(a));
      const d=u.clone().multiplyScalar(R2-R1).add(up.clone().multiplyScalar(h2-h1)).normalize();
      const nrm=new THREE.Vector3().crossVectors(tan,d).normalize(); if(nrm.dot(u)<0) nrm.negate();
      const m4=new THREE.Matrix4().makeBasis(tan,d,nrm);
      m4.multiply(new THREE.Matrix4().makeRotationZ(R(-.12,.12)));
      const w=2*Math.PI*r/n*R(1.25,1.6), L=R(1.0,1.4);
      m4.scale(new THREE.Vector3(w,L,R(.04,.07)));
      m4.setPosition(u.clone().multiplyScalar(r).add(new THREE.Vector3(0,y,0)).addScaledVector(nrm,.04+s0*.02));
      const which = rand()<.25?0:1; const im=insts[which];
      im.setMatrixAt(cnt[which], m4); c.setHSL(R(.07,.1),R(.05,.15),R(.55,.95)); im.setColorAt(cnt[which], c); cnt[which]++;
    }
  }
  insts.forEach((im,i)=>{ im.count=cnt[i]; im.castShadow=im.receiveShadow=true; roof.add(im); });
  // ropes around roof + wall
  const ropeM = new THREE.MeshStandardMaterial({ color:0x2a2520, roughness:1 });
  for(const [rr,yy] of [[GR+.13,.5],[GR+.09,.98],[R1-.35,h1+.22],[ (R1+R2)/2+.12, (h1+h2)/2+.12 ]]){
    const t=new THREE.Mesh(new THREE.TorusGeometry(rr,.011,5,120), ropeM); t.rotation.x=Math.PI/2; t.position.y=yy; t.castShadow=true; (yy>1.2?roof:ger).add(t);
  }
  // diagonal ropes over roof (weights)
  for(let i=0;i<4;i++){
    const a=i/4*Math.PI*2+.4; const pts=[];
    for(let s=0;s<=1.0001;s+=.1){ const r=R2+.05+(R1+.05-R2)*s, y=h2-(h2-h1)*s+.07; pts.push(new THREE.Vector3(Math.sin(a+s*.5)*r,y,Math.cos(a+s*.5)*r)); }
    pts.push(new THREE.Vector3(Math.sin(a+.5)*(GR+.2),.3,Math.cos(a+.5)*(GR+.2)));
    const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.011,4,false), ropeM); roof.add(tube);
    const st=new THREE.Mesh(new THREE.DodecahedronGeometry(.16,0), new THREE.MeshStandardMaterial({color:0x2f2f33,roughness:1,flatShading:true}));
    st.position.set(Math.sin(a+.5)*(GR+.28), -.25, Math.cos(a+.5)*(GR+.28)); ger.add(st);
  }
}
/* uni poles (visible in cutaway) */
const uniGroup = new THREE.Group(); ger.add(uniGroup);
{
  const m=new THREE.MeshStandardMaterial({ color:0x7a3a22, roughness:.7 });
  const N=56;
  for(let i=0;i<N;i++){
    const a=i/N*Math.PI*2;
    const p1=new THREE.Vector3(Math.sin(a)*(GR-.1), WH-.02, Math.cos(a)*(GR-.1)), p2=new THREE.Vector3(Math.sin(a)*TR, RT-.08, Math.cos(a)*TR);
    const L=p1.distanceTo(p2); const g=new THREE.CylinderGeometry(.018,.022,L,5); const mesh=new THREE.Mesh(g,m);
    mesh.position.copy(p1).add(p2).multiplyScalar(.5); mesh.userData.front = Math.cos(a)>-.1; mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), p2.clone().sub(p1).normalize()); uniGroup.add(mesh);
  }
}
/* toono */
const toonoGlowMat = new THREE.MeshBasicMaterial({ color:0xffb35c, transparent:true, opacity:.9, fog:false });
{
  const ring=new THREE.Mesh(new THREE.TorusGeometry(TR,.06,8,40), new THREE.MeshStandardMaterial({color:0x6b3b1f,roughness:.8})); ring.rotation.x=Math.PI/2; ring.position.y=RT-.04; ger.add(ring);
  for(let i=0;i<4;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(TR*2,.04,.05), ring.material); b.position.y=RT-.02; b.rotation.y=i*Math.PI/4; ger.add(b); }
  const glow=new THREE.Mesh(new THREE.CircleGeometry(TR-.04,32), toonoGlowMat); glow.rotation.x=-Math.PI/2; glow.position.y=RT-.1; ger.add(glow);
}
/* door */
{
  const dw=.56, dh=.98;
  const frame=new THREE.MeshStandardMaterial({ color:0x3b3128, roughness:.95 });
  const zz=GR+.1;
  const post1=new THREE.Mesh(new THREE.BoxGeometry(.07,dh+.08,.12),frame); post1.position.set(-dw/2-.03,dh/2,zz); ger.add(post1);
  const post2=post1.clone(); post2.position.x=dw/2+.03; ger.add(post2);
  const lintel=new THREE.Mesh(new THREE.BoxGeometry(dw+.2,.08,.13),frame); lintel.position.set(0,dh+.04,zz); ger.add(lintel);
  const doorTex=canvasTex(128,256,(c,w,h)=>{ c.fillStyle='#5e554b'; c.fillRect(0,0,w,h); for(let i=0;i<4;i++){ c.fillStyle=`rgba(0,0,0,.5)`; c.fillRect(i*w/4,0,3,h);} for(let i=0;i<500;i++){c.fillStyle=`rgba(255,220,180,${Math.random()*.06})`;c.fillRect(Math.random()*w,Math.random()*h,1,8);} });
  const door=new THREE.Mesh(new THREE.BoxGeometry(dw,dh,.05), new THREE.MeshStandardMaterial({ map:doorTex, roughness:.85 }));
  const hinge=new THREE.Group(); hinge.position.set(-dw/2,0,zz+.04); ger.add(hinge);
  door.position.set(dw/2,dh/2,0); hinge.add(door); hinge.rotation.y=-.75;
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(dw,dh), new THREE.MeshBasicMaterial({ color:0xd9772e, fog:false })); spill.position.set(0,dh/2,zz-.02); ger.add(spill); ger.userData.spill=spill;
  // light pool on ground in front of door
  const pool=new THREE.Mesh(new THREE.CircleGeometry(1.6,32), new THREE.MeshBasicMaterial({ color:0xff9a3c, transparent:true, opacity:.12, depthWrite:false, blending:THREE.AdditiveBlending,
    map:canvasTex(128,128,(c,w,h)=>{ const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,'#fff'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); }) }));
  pool.rotation.x=-Math.PI/2; pool.position.set(.1,.03,zz+1.1); pool.scale.set(1,1.5,1); ger.add(pool);
  const dl=new THREE.PointLight(0xff9a48, 9, 7, 1.6); dl.position.set(0,.8,zz+.5); ger.add(dl);
  const lan=new THREE.PointLight(0xffa860, 3.5, 4.5, 1.6); lan.position.set(1.1,1.25,zz+.35); ger.add(lan);
  const lanM=ger.userData.lanM=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8), new THREE.MeshBasicMaterial({color:0xffc488})); lanM.position.copy(lan.position); ger.add(lanM);
  const lanS=ger.userData.lanS=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.3,4), new THREE.MeshBasicMaterial({color:0x222222})); lanS.position.set(1.1,1.42,zz+.35); ger.add(lanS);
}
/* leaning pole with tattered cloth */
{
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.055,5.2,6), treeMat);
  pole.position.set(-3.95,2.45,1.5); pole.rotation.z=-.3; pole.rotation.x=.04; pole.castShadow=true; ger.add(pole);
  const cloth=new THREE.Mesh(new THREE.PlaneGeometry(.32,1.3,6,12), new THREE.MeshStandardMaterial({ color:0x7d93a8, emissive:0x223040, roughness:1, side:THREE.DoubleSide }));
  cloth.position.set(-3.33,4.25,1.6); ger.add(cloth); ger.userData.cloth=cloth;
  const base0=cloth.geometry.attributes.position.array.slice(); cloth.userData.base=base0;
}
/* stove + chimney */
const stoveLight = new THREE.PointLight(0xff8a3a, 9, 6.5, 1.4); stoveLight.position.set(0,.7,0); stoveLight.castShadow=false; ger.add(stoveLight);
{
  const iron=new THREE.MeshStandardMaterial({ color:0x1b1a1a, roughness:.55, metalness:.6 });
  const st=new THREE.Mesh(new THREE.BoxGeometry(.62,.42,.5), iron); st.position.y=.21; st.castShadow=true; ger.add(st);
  const mouth=new THREE.Mesh(new THREE.PlaneGeometry(.24,.12), new THREE.MeshBasicMaterial({ color:0xff7a22 })); mouth.position.set(0,.2,.252); ger.add(mouth);
  const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,RT+.6,10), iron); pipe.position.set(0,(RT+.6)/2+.4,-.1); ger.add(pipe);
  const bag=new THREE.MeshStandardMaterial({ color:0x8e3f22, roughness:.6 });
  for(const x of [-.32,.32]){ const b=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,RT-.05,8), bag); b.position.set(x,(RT-.05)/2,-.45); ger.add(b); }
}
/* floor carpet */
{
  const tex=canvasTex(1024,1024,(c,w,h)=>{
    c.fillStyle='#3a2219'; c.fillRect(0,0,w,h);
    const cx=w/2; c.lineWidth=3;
    for(const [r,col,lw] of [[500,'#6b2c1c',40],[455,'#c08a4a',3],[440,'#1e1310',22],[300,'#5c2618',2],[160,'#c08a4a',2]]){ c.strokeStyle=col; c.lineWidth=lw; c.beginPath(); c.arc(cx,cx,r,0,7); c.stroke(); }
    c.strokeStyle='#b37a40'; c.lineWidth=3;
    for(let i=0;i<48;i++){ const a=i/48*Math.PI*2; const r=470; c.save(); c.translate(cx+Math.cos(a)*r, cx+Math.sin(a)*r); c.rotate(a); c.strokeRect(-9,-9,18,18); c.beginPath(); c.moveTo(-14,0); c.lineTo(14,0); c.stroke(); c.restore(); }
    for(let i=0;i<9000;i++){ c.fillStyle=`rgba(${Math.random()>.5?255:0},${Math.random()>.5?220:0},180,${Math.random()*.04})`; c.fillRect(Math.random()*w,Math.random()*h,2,2); }
  });
  const f=new THREE.Mesh(new THREE.CircleGeometry(GR-.06,64), new THREE.MeshStandardMaterial({ map:tex, roughness:1 }));
  f.rotation.x=-Math.PI/2; f.position.y=.012; f.receiveShadow=true; ger.add(f);
}
/* chest (avdar) */
if(false){
  const tex=canvasTex(256,128,(c,w,h)=>{ c.fillStyle='#7a2a18'; c.fillRect(0,0,w,h); c.strokeStyle='#d8a050'; c.lineWidth=3; c.strokeRect(10,10,w-20,h-20); c.beginPath(); for(let i=0;i<7;i++){ c.moveTo(30+i*30,30); c.lineTo(45+i*30,h-30);} c.stroke(); });
  const a=Math.PI*2*(328/360), r=GR-.45;
  const ch=new THREE.Mesh(new THREE.BoxGeometry(.9,.55,.45), new THREE.MeshStandardMaterial({ map:tex, roughness:.7 }));
  ch.position.set(Math.sin(a)*r,.28,Math.cos(a)*r); ch.rotation.y=a+Math.PI; ch.castShadow=true; ger.add(ch);
}

/* ---------------- bots ---------------- */
const botMat = rimMat(0x17181b, 0xe0a85c, 3.4, .75, .5);
const botMatActive = rimMat(0x1c1a17, 0xffc477, 2.4, 1.8, .45);
const visorMat = new THREE.MeshBasicMaterial({ color:0xffcf8a });
const deskMat = new THREE.MeshStandardMaterial({ color:0x4a2f1c, roughness:.75 });
const darkMat = new THREE.MeshStandardMaterial({ color:0x111214, roughness:.4, metalness:.5 });
const screenU = []; const bots = []; const hitTargets=[];
function screenMaterial(seed, accent){
  const u={ t:{value:0}, seed:{value:seed}, acc:{value:new THREE.Color(accent)}, boost:{value:1} };
  screenU.push(u);
  return new THREE.ShaderMaterial({ uniforms:u, toneMapped:false,
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 vUv; uniform float t,seed,boost; uniform vec3 acc;
    float h(float x){ return fract(sin(x*91.7+seed*13.1)*43758.5); }
    void main(){
      vec2 uv=vUv; vec3 bg=vec3(.03,.05,.07);
      vec3 c=bg;
      // header bar
      if(uv.y>.86) c=mix(c, acc*.35, .8);
      // code / list lines scrolling
      float line=floor((uv.y+t*.08)*22.); float lw=.25+.65*h(line);
      float inL = step(.08,uv.x)*step(uv.x,.08+lw*.55)*step(.35,fract((uv.y+t*.08)*22.));
      if(uv.y<.84 && uv.x<.62) c += acc*inL*(.35+.5*h(line+3.))*1.2;
      // side chart
      if(uv.x>.66 && uv.y<.84 && uv.y>.1){ float bx=floor((uv.x-.66)*24.); float bh=.15+.6*h(bx+floor(t*.7)); c += acc*step(uv.y,.1+bh*.7)*.8*step(.25,fract((uv.x-.66)*24.)); }
      // cursor blink
      float cur=step(.5,fract(t*1.6))*step(abs(uv.x-.1-fract(t*.3)*.4),.01)*step(abs(uv.y-.2),.03);
      c+=vec3(1.)*cur;
      c *= .85+.15*sin(uv.y*400.)*.5+.15;
      c *= 1.0 - .5*pow(length(uv-.5)*1.2,3.);
      gl_FragColor=vec4(c*1.6*boost,1.);
    }` });
}
function makeBot(i){
  const g=new THREE.Group();
  // stool
  const stool=new THREE.Mesh(new THREE.CylinderGeometry(.17,.15,.3,10), deskMat); stool.position.set(0,.15,-.05); stool.castShadow=true; g.add(stool);
  // body
  const body=new THREE.Group(); body.position.set(0,.3,0); g.add(body);
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.26,6,14), botMat); torso.position.y=.27; torso.rotation.x=.12; torso.castShadow=true; body.add(torso);
  const head=new THREE.Group(); head.position.set(0,.62,.04); body.add(head);
  const skull=new THREE.Mesh(new THREE.SphereGeometry(.12,24,18), botMat); skull.scale.set(1,1.12,1); skull.castShadow=true; head.add(skull);
  const visor=new THREE.Mesh(new THREE.CapsuleGeometry(.02,.1,4,8), visorMat); visor.rotation.z=Math.PI/2; visor.position.set(0,.01,.112); visor.scale.set(1,1,.5); head.add(visor);
  const legs=new THREE.Mesh(new THREE.CapsuleGeometry(.06,.24,4,8), botMat); legs.rotation.x=Math.PI/2; 
  for(const x of [-.08,.08]){ const l=legs.clone(); l.position.set(x,.04,.16); body.add(l); const sh=new THREE.Mesh(new THREE.CapsuleGeometry(.05,.2,4,8), botMat); sh.position.set(x,-.12,.3); body.add(sh); }
  const arms=[];
  for(const s of [-1,1]){
    const sh=new THREE.Group(); sh.position.set(.17*s,.42,.02); body.add(sh);
    const up=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.16,4,8), botMat); up.position.y=-.1; sh.add(up);
    const el=new THREE.Group(); el.position.y=-.2; sh.add(el);
    const fo=new THREE.Mesh(new THREE.CapsuleGeometry(.035,.16,4,8), botMat); fo.position.y=-.09; el.add(fo);
    sh.rotation.set(-.55, 0, .12*s); el.rotation.x=-1.1;
    arms.push({sh,el,s});
  }
  // desk
  const desk=new THREE.Group(); desk.position.set(0,0,.5); g.add(desk);
  const top=new THREE.Mesh(new THREE.BoxGeometry(.85,.05,.42), deskMat); top.position.y=.5; top.castShadow=top.receiveShadow=true; desk.add(top);
  for(const [x,z] of [[-.38,-.17],[.38,-.17],[-.38,.17],[.38,.17]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.04,.5,.04), deskMat); l.position.set(x,.25,z); desk.add(l); }
  const kb=new THREE.Mesh(new THREE.BoxGeometry(.32,.015,.1), darkMat); kb.position.set(0,.533,-.08); desk.add(kb);
  const mon=new THREE.Group(); mon.position.set(0,.53,.1); desk.add(mon);
  const stand=new THREE.Mesh(new THREE.BoxGeometry(.04,.14,.04), darkMat); stand.position.y=.07; mon.add(stand);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(.56,.34,.025), darkMat); frame.position.y=.3; frame.rotation.x=-.08; mon.add(frame);
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(.52,.3), screenMaterial(i*1.7+.3, [0xffc27a,0x9fd0ff,0xffd9a8,0xa8ffd0,0xffb0a0,0xc7b8ff,0xffe08a,0xff9fc4][i]));
  scr.position.set(0,.3,-.014); scr.rotation.set(-.08,Math.PI,0); mon.add(scr);
  // screen light
  const sl=new THREE.PointLight([0xffc27a,0x9fd0ff,0xffd9a8,0xa8ffd0,0xffb0a0,0xc7b8ff,0xffe08a,0xff9fc4][i], 1.4, 1.8, 1.5); sl.position.set(0,.85,.3); g.add(sl);
  // mug / small detail
  if(i%2===0){ const mug=new THREE.Mesh(new THREE.CylinderGeometry(.03,.028,.07,10), new THREE.MeshStandardMaterial({color:0xcfc6b6,roughness:.6})); mug.position.set(.32,.56,-.08); desk.add(mug); }
  // hit
  const hit=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,1.2,8), new THREE.MeshBasicMaterial({visible:false})); hit.position.y=.6; hit.userData.idx=i; g.add(hit); hitTargets.push(hit);
  const parts=[torso,skull,...body.children.filter(m=>m.isMesh&&m!==torso)];
  arms.forEach(a=>{ a.sh.children[0].userData.p=1; parts.push(a.sh.children[0], a.el.children[0]); });
  return { g, body, head, arms, scr, light:sl, parts, idx:i };
}
const SEAT_A = [143,106,69,32,217,254,291,328].map(d=>d*Math.PI/180);
const botOrder = [0,1,2,3,4,5,6]; // Удирдагч nearest owner (143)
BOTS.forEach((b,i)=>{
  const bot=makeBot(i); const a=SEAT_A[i], r=GR-1.05;
  bot.g.position.set(Math.sin(a)*r,0,Math.cos(a)*r); bot.g.rotation.y=a;
  ger.add(bot.g); bots.push(bot);
});
/* owner's empty chair + spotlight */
const ownerPos = new THREE.Vector3(0,0,-(GR-1.0));
{
  const ch=new THREE.Group(); ch.position.copy(ownerPos); ger.add(ch);
  const wood=new THREE.MeshStandardMaterial({ color:0x6b3f22, roughness:.6 });
  const seat=new THREE.Mesh(new THREE.BoxGeometry(.5,.06,.46), wood); seat.position.y=.42; ch.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(.5,.62,.06), wood); back.position.set(0,.74,-.22); back.rotation.x=-.08; ch.add(back);
  const orn=new THREE.Mesh(new THREE.TorusGeometry(.12,.015,6,24), new THREE.MeshStandardMaterial({color:0xd9a352, metalness:.8, roughness:.3})); orn.position.set(0,.8,-.19); ch.add(orn);
  for(const [x,z] of [[-.22,-.2],[.22,-.2],[-.22,.2],[.22,.2]]){ const l=new THREE.Mesh(new THREE.BoxGeometry(.05,.42,.05), wood); l.position.set(x,.21,z); ch.add(l); }
  ch.children.forEach(m=>{ m.castShadow=true; });
  const spot=new THREE.SpotLight(0xfff1dc, 26, 6, .32, .6, 1.2); spot.position.set(0,RT-.2,ownerPos.z+.3); spot.target=ch; spot.castShadow=true; spot.shadow.mapSize.set(512,512); ger.add(spot);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(.75,RT-.3,32,1,true), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide,
    vertexShader:`varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY=uv.y; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float e=pow(abs(dot(vN,vV)),1.5); gl_FragColor=vec4(vec3(1.,.93,.8)*(1.-vY)*.10*e,1.); }` }));
  cone.position.set(0,(RT-.3)/2,ownerPos.z+.15); ger.add(cone);
}

/* ---------------- moon light, fill ---------------- */
const hemi = new THREE.HemisphereLight(0x6a7c98, 0x14110d, .75); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xb6c8e6, 1.6);
moon.position.copy(MOON_DIR).multiplyScalar(40); moon.target.position.set(0,0,0);
moon.castShadow=true; moon.shadow.mapSize.set(SHOT?2048:1536, SHOT?2048:1536);
Object.assign(moon.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:1,far:90}); moon.shadow.bias=-.0006; moon.shadow.normalBias=.03;
scene.add(moon, moon.target);
const rimLight = new THREE.DirectionalLight(0x9fb3d0, .95); rimLight.position.set(8,5,10); scene.add(rimLight);

/* smoke from chimney */
const smoke=[]; {
  const tex=canvasTex(128,128,(c,w,h)=>{ const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,'rgba(255,255,255,.55)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); });
  for(let i=0;i<22;i++){ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, color:0x8d929a, transparent:true, opacity:0, depthWrite:false })); s.userData.o=i/22; ger.add(s); smoke.push(s); }
}

/* ---------------- incoming light streaks (comments/DM/orders) ---------------- */
const streakU={ t:{value:0}, op:{value:1} };
const streakMat = new THREE.ShaderMaterial({ uniforms:streakU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false,
  vertexShader:`attribute float off; varying float vU; varying float vO; void main(){ vU=uv.x; vO=off; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying float vU; varying float vO; uniform float t; uniform float op;
  void main(){ float p=fract(t*.07+vO); float d=vU-p; float head=smoothstep(-.22,0.,d)*step(d,0.); float tip=smoothstep(.006,0.,abs(d));
    float base=.05*smoothstep(0.,.25,vU);
    vec3 c=mix(vec3(.75,.85,1.),vec3(1.,.78,.45),vU);
    gl_FragColor=vec4(c*(head*1.8+tip*5.+base*.9)*op*smoothstep(1.,.95,vU),1.); }` });
const streaks = new THREE.Group(); scene.add(streaks);
for(let i=0;i<16;i++){
  const a = (i/16)*Math.PI*2 + R(-.15,.15);
  const far = 120+R(0,90);
  const p0=new THREE.Vector3(Math.sin(a)*far, .4, Math.cos(a)*far);
  const p2=new THREE.Vector3(Math.sin(a+.05)*7.8, 1.0, Math.cos(a+.05)*7.8);
  const p1=p0.clone().lerp(p2,.6).add(new THREE.Vector3(0,R(1,6),0));
  const curve=new THREE.QuadraticBezierCurve3(p0,p1,p2);
  const g=new THREE.TubeGeometry(curve, 200, .06, 4, false);
  const off=new Float32Array(g.attributes.position.count).fill(rand()); g.setAttribute('off', new THREE.BufferAttribute(off,1));
  streaks.add(new THREE.Mesh(g, streakMat));
}

/* ---------------- globe ---------------- */
const GLR = 40; const GC = new THREE.Vector3(0,-GLR,0);
const globe = new THREE.Group(); globe.position.copy(GC); scene.add(globe); globe.visible=false;
const ll2v=(lat,lon)=>{ const la=lat*Math.PI/180, lo=lon*Math.PI/180; return new THREE.Vector3(Math.cos(la)*Math.cos(lo), Math.sin(la), -Math.cos(la)*Math.sin(lo)); };
const HOME_LL=[47.5, 97.0];
const gInner = new THREE.Group(); globe.add(gInner);
{ // home -> +Y, geographic north -> -Z (screen up), east -> +X
  const h=ll2v(...HOME_LL), N=new THREE.Vector3(0,1,0);
  const n=N.clone().addScaledVector(h,-N.dot(h)).normalize(); const e=new THREE.Vector3().crossVectors(n,h).normalize();
  const S=new THREE.Matrix4().makeBasis(e,h,n); const Tm=new THREE.Matrix4().makeBasis(new THREE.Vector3(1,0,0),new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,-1));
  gInner.quaternion.setFromRotationMatrix(Tm.multiply(S.transpose()));
}
const globeMats=[];
{
  const core=new THREE.Mesh(new THREE.SphereGeometry(GLR*.995,96,64), new THREE.MeshStandardMaterial({ color:0x07090c, roughness:.9, metalness:.1, transparent:true }));
  core.renderOrder=1; gInner.add(core); globeMats.push(core.material);
  const atm=new THREE.Mesh(new THREE.SphereGeometry(GLR*1.12,96,64), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.BackSide, blending:THREE.AdditiveBlending, uniforms:{op:{value:0}},
    vertexShader:`varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying vec3 vN; varying vec3 vP; uniform float op; void main(){ float d=-dot(vN,normalize(-vP)); float i=pow(clamp(d/.47,0.,1.),6.); gl_FragColor=vec4(vec3(1.,.74,.45)*i*.10*op,1.); }` }));
  globe.add(atm); globeMats.push(atm.material);
  const fres=new THREE.Mesh(new THREE.SphereGeometry(GLR*1.002,96,64), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{op:{value:0}},
    vertexShader:`varying vec3 vN; varying vec3 vP; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`varying vec3 vN; varying vec3 vP; uniform float op; void main(){ float f=pow(1.-abs(dot(vN,normalize(-vP))),3.); gl_FragColor=vec4(vec3(.85,.7,.5)*f*.22*op,1.); }` }));
  globe.add(fres); globeMats.push(fres.material);
  // graticule
  const lineM=new THREE.LineBasicMaterial({ color:0xc99a5c, transparent:true, opacity:0 }); globeMats.push(lineM);
  for(let lat=-60;lat<=60;lat+=30){ const pts=[]; for(let lo=0;lo<=360;lo+=4) pts.push(ll2v(lat,lo).multiplyScalar(GLR*1.003)); { const L=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM); L.renderOrder=2; gInner.add(L); } }
  for(let lo=0;lo<360;lo+=30){ const pts=[]; for(let la=-90;la<=90;la+=4) pts.push(ll2v(la,lo).multiplyScalar(GLR*1.003)); const L=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM); L.renderOrder=2; gInner.add(L); }
  // land dots
  const n=LAND.length/2; const dot=new THREE.CircleGeometry(.2,6);
  const dm=new THREE.MeshBasicMaterial({ color:0xd9a35c, transparent:true, opacity:0, side:THREE.DoubleSide, toneMapped:false }); globeMats.push(dm);
  const inst=new THREE.InstancedMesh(dot, dm, n); const M=new THREE.Matrix4(), q=new THREE.Quaternion(), z=new THREE.Vector3(0,0,1), c=new THREE.Color();
  for(let i=0;i<n;i++){ const v=ll2v(LAND[i*2],LAND[i*2+1]); q.setFromUnitVectors(z,v); const s=.75+hash(i,1)*.5; M.compose(v.clone().multiplyScalar(GLR*1.004), q, new THREE.Vector3(s,s,s)); inst.setMatrixAt(i,M);
    c.setRGB(1,1,1).multiplyScalar(.45+hash(i,7)*.75); inst.setColorAt(i,c); }
  inst.renderOrder=2; gInner.add(inst);
}
/* home beacon + city nodes + arcs */
const arcU={ t:{value:0}, op:{value:0}, prog:{value:0} };
const arcMat=new THREE.ShaderMaterial({ uniforms:arcU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:`attribute float off; varying float vU; varying float vO; void main(){ vU=uv.x; vO=off; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying float vU; varying float vO; uniform float t,op,prog;
  void main(){ float shown=step(vU,prog); float p=fract(t*.25+vO); float d=abs(vU-p); float pulse=smoothstep(.06,0.,d);
    gl_FragColor=vec4(vec3(1.,.76,.42)*(.55+pulse*2.6)*shown*op,1.); }` });
const inArcMat=new THREE.ShaderMaterial({ uniforms:arcU, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:`attribute float off; varying float vU; varying float vO; void main(){ vU=uv.x; vO=off; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`varying float vU; varying float vO; uniform float t,op;
  void main(){ float p=fract(t*.18+vO); float d=vU-p; float head=smoothstep(-.15,0.,d)*step(d,0.);
    gl_FragColor=vec4(vec3(.7,.82,1.)*(head*1.2+.04)*op,1.); }` });
function arcCurve(a,b,lift){ const va=ll2v(...a), vb=ll2v(...b); const pts=[];
  for(let i=0;i<=64;i++){ const t=i/64; const v=va.clone().lerp(vb,t).normalize(); const r=GLR*(1.005+lift*Math.sin(Math.PI*t)); pts.push(v.multiplyScalar(r)); }
  return new THREE.CatmullRomCurve3(pts); }
const cityNodes=[]; const flyers=[];
const glowTex=canvasTex(128,128,(c,w,h)=>{ const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2); g.addColorStop(0,'rgba(255,240,215,1)'); g.addColorStop(.2,'rgba(255,190,110,.8)'); g.addColorStop(1,'rgba(255,160,60,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); });
BOTS.forEach((b,i)=>{
  const curve=arcCurve(HOME_LL,b.ll, .12+ i*.012);
  const g=new THREE.TubeGeometry(curve,96,.07,5,false); g.setAttribute('off', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(i*.13),1));
  gInner.add(new THREE.Mesh(g, arcMat));
  const v=ll2v(...b.ll);
  const node=new THREE.Group(); node.position.copy(v.clone().multiplyScalar(GLR)); node.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), v); gInner.add(node);
  const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,3.2,6), new THREE.MeshBasicMaterial({ color:0xffc27a, transparent:true, opacity:.7, toneMapped:false })); pillar.position.y=1.6; node.add(pillar);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.5,.62,40), new THREE.MeshBasicMaterial({ color:0xffc27a, transparent:true, opacity:.8, side:THREE.DoubleSide, toneMapped:false })); ring.rotation.x=-Math.PI/2; ring.position.y=.06; node.add(ring);
  // mini bot at city
  const mini=makeBot(i); mini.g.scale.setScalar(1.6); mini.g.position.y=.05; mini.g.rotation.y=R(0,6); node.add(mini.g);
  hitTargets.pop(); mini.g.remove(mini.light); // don't click minis, no extra lights
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false })); glow.scale.setScalar(3.4); glow.position.y=.6; node.add(glow);
  node.userData={ring,mini,glow,pillar}; node.scale.setScalar(.001);
  cityNodes.push(node);
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false })); fl.scale.setScalar(2.6); fl.visible=false; gInner.add(fl);
  flyers.push({ s:fl, curve });
});
// incoming world arcs (from other places to home)
const SRC=[[51.5,-0.1],[-6.2,106.8],[22.3,114.2],[-33.9,151.2],[19.1,72.9],[59.9,30.3],[30.0,31.2],[-1.3,36.8],[35.7,51.4],[24.7,46.7],[13.7,100.5],[39.9,116.4],[43.2,76.9],[52.5,13.4],[14.6,121.0],[31.2,121.5]];
SRC.forEach((s,i)=>{ const curve=arcCurve(s,HOME_LL,.08); const g=new THREE.TubeGeometry(curve,80,.045,4,false);
  g.setAttribute('off', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(hash(i,3)),1)); gInner.add(new THREE.Mesh(g,inArcMat)); });
const homeBeacon=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0, toneMapped:false }));
homeBeacon.scale.setScalar(7); homeBeacon.position.set(0,.8,0); scene.add(homeBeacon);

/* ---------------- post ---------------- */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .62, .55, .82);
composer.addPass(bloom);
const finalPass = new ShaderPass({
  uniforms:{ tDiffuse:{value:null}, t:{value:0}, vig:{value:1.05}, ca:{value:.0012} },
  vertexShader:`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform sampler2D tDiffuse; uniform float t,vig,ca; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t*7.)*43758.5453); }
  void main(){ vec2 d=vUv-.5; float r2=dot(d,d);
    vec3 c; c.r=texture2D(tDiffuse,vUv+d*ca*r2*8.).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv-d*ca*r2*8.).b;
    c *= 1.-smoothstep(.18,.75,r2*vig*1.6)*.75;
    c += (h(vUv*vec2(1600.,1000.))-.5)*.045;
    c = mix(c, c*vec3(1.03,1.0,.95), .5);
    gl_FragColor=vec4(c,1.); }` });
composer.addPass(finalPass);
composer.addPass(new OutputPass());

/* ---------------- labels ---------------- */
const labelsEl=document.getElementById('labels');
function mkLabel(html, cls, onclick){ const d=document.createElement('div'); d.className='lb '+(cls||''); d.innerHTML=html; labelsEl.appendChild(d); if(onclick) d.addEventListener('click',onclick); return d; }
const botLabels = BOTS.map((b,i)=> mkLabel(`<div class="l1"><i></i>${b.name}</div><div class="l2">${b.sched}</div>`, '', ()=>openCard(i)));
const ownerLabel = mkLabel(`<div class="l1"><i></i>Эзэн</div><div class="l2">зөвхөн батална</div>`, 'owner');
const cityLabels = BOTS.map((b,i)=> mkLabel(`<div class="l1"><i></i>${b.city} · ${b.name}</div><div class="l2">${b.cityTag}</div>`, 'city hide', ()=>openCard(i)));
const homeLabel = mkLabel(`<div class="l1"><i></i>Гэр · Арал</div><div class="l2">эзэн энд батална</div>`, 'city owner hide');

/* ---------------- states / transitions ---------------- */
const STATES = {
  island:{ pos:new THREE.Vector3(8.2,3.7,11.2), tgt:new THREE.Vector3(-.4,2.05,0), fov:36, roof:1, space:0, globe:0, islandS:1, fog:.022 },
  inside:{ pos:new THREE.Vector3(0,6.4,8.0), tgt:new THREE.Vector3(0,1.15,-.7), fov:38, roof:0, space:0, globe:0, islandS:1, fog:.018 },
  globe:{ pos:new THREE.Vector3(0,0,0), tgt:GC.clone(), fov:38, roof:1, space:1, globe:1, islandS:.012, fog:0 },
};
{ // globe camera position: from a direction above Asia-Pacific
  const dir=new THREE.Vector3(-.12,.93,.36).normalize(); STATES.globe.pos.copy(GC).addScaledVector(dir, 190);
  STATES.globe.tgt = GC.clone().add(new THREE.Vector3(-3,4,0));
}
let cur = { pos:STATES.island.pos.clone(), tgt:STATES.island.tgt.clone(), fov:36, roof:1, space:0, globe:0, islandS:1, fog:.022 };
let from=null, to=STATES.island, tStart=0, dur=1, mode='island', orbit=0, orbitSpeed=1, userYaw=0, userPitch=0;
function lerpState(a,b,k){
  const o={}; o.fov=a.fov+(b.fov-a.fov)*k; o.roof=a.roof+(b.roof-a.roof)*k; o.space=a.space+(b.space-a.space)*k; o.globe=a.globe+(b.globe-a.globe)*k;
  o.islandS=Math.exp(Math.log(a.islandS)+(Math.log(b.islandS)-Math.log(a.islandS))*k); o.fog=a.fog+(b.fog-a.fog)*k;
  o.tgt=a.tgt.clone().lerp(b.tgt,k);
  // camera path: spherical interpolation around target-ish for big moves
  const ap=a.pos.clone(), bp=b.pos.clone();
  if (a.globe!==b.globe){
    const kk = b.globe ? Math.pow(k,1.6) : 1-Math.pow(1-k,1.6);
    o.pos=ap.clone().lerp(bp,kk);
    o.pos.y += Math.sin(Math.PI*k)*25*(b.globe?1:1);
  } else o.pos=ap.lerp(bp,k);
  return o;
}
let globeT=0; // time since entering globe
function setMode(m, instant){
  if (m==='org'){ document.getElementById('org').classList.add('show'); setBtn('org'); return; }
  document.getElementById('org').classList.remove('show');
  from = { ...cur, pos:cur.pos.clone(), tgt:cur.tgt.clone() };
  to = STATES[m]; tStart=clockMs(); dur = (m==='globe'||mode==='globe') ? 4200 : 2200;
  if (instant) { tStart -= dur; }
  if (m==='globe') { globeT = instant? 99 : 0; }
  mode=m; userYaw=0; userPitch=0; orbit=0;
  document.body.classList.toggle('globe', m==='globe'); document.body.classList.toggle('inside', m==='inside');
  setBtn(m); closeCard();
  document.querySelector('.modes .go').firstChild.textContent = m==='globe' ? 'Гэртээ буцах ' : 'Дэлхийд тараах ';
}
function setBtn(m){ document.querySelectorAll('.modes button').forEach(b=>b.classList.toggle('on', b.dataset.mode===m)); }
document.querySelectorAll('.modes button').forEach(b=> b.addEventListener('click', ()=>{
  const m=b.dataset.mode; if (m==='globe' && mode==='globe') { setMode('island'); return; }
  if (m==='org' && document.getElementById('org').classList.contains('show')) { document.getElementById('org').classList.remove('show'); setBtn(mode); return; }
  setMode(m); }));


/* ---------------- card ---------------- */
const card=document.getElementById('card'); let cardIdx=-1;
function openCard(i){
  const b=BOTS[i]; cardIdx=i; const t=now(); const act=activeBot(t)===i;
  document.getElementById('cNo').textContent = `АЖИЛТАН № 0${i+1} / 08`;
  document.getElementById('cName').textContent=b.name;
  document.getElementById('cRole').textContent=b.role;
  document.getElementById('cSched').textContent=b.sched;
  document.getElementById('cState').textContent= act ? 'Одоо ажиллаж байна' : 'Бэлэн · дараалал хүлээж байна';
  document.getElementById('cLog').innerHTML = b.log.map((l,k)=>`› ${l}`).join('<br>');
  card.classList.add('show');
}
function closeCard(){ card.classList.remove('show'); cardIdx=-1; }
document.getElementById('cardX').addEventListener('click', closeCard);

/* pointer: hover / click / drag */
const ray=new THREE.Raycaster(), mouse=new THREE.Vector2(); let dragging=false, lastX=0, lastY=0, moved=0, hoverIdx=-1;
canvas.addEventListener('pointerdown',e=>{ dragging=true; lastX=e.clientX; lastY=e.clientY; moved=0; });
addEventListener('pointerup',e=>{ if(dragging && moved<5){ pick(e,true); } dragging=false; });
addEventListener('pointermove',e=>{ if(dragging){ const dx=e.clientX-lastX, dy=e.clientY-lastY; moved+=Math.abs(dx)+Math.abs(dy); userYaw-=dx*.004; userPitch=Math.max(-.35,Math.min(.35,userPitch+dy*.002)); lastX=e.clientX; lastY=e.clientY; } else pick(e,false); });
function pick(e, click){
  mouse.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); ray.setFromCamera(mouse,camera);
  const hit=ray.intersectObjects(hitTargets,false)[0]; hoverIdx = hit? hit.object.userData.idx : -1;
  canvas.style.cursor = hoverIdx>=0 ? 'pointer' : '';
  if (click && hit) { openCard(hit.object.userData.idx); if(mode==='island') setMode('inside'), setTimeout(()=>openCard(hit.object.userData.idx),50); }
}

/* ---------------- HUD ---------------- */
const $=id=>document.getElementById(id);
const feedList=$('feedList'); let events = 180 + Math.floor(Math.random()*40), feedI=0;
function pushFeed(){
  const t=now(); const [who,what]=FEED[feedI++%FEED.length];
  const li=document.createElement('li'); li.innerHTML=`<time>${String(t.h).padStart(2,'0')}:${String(t.m).padStart(2,'0')}</time><span><b>${who}</b> ${what}</span>`;
  feedList.appendChild(li); while(feedList.children.length>6) feedList.removeChild(feedList.firstChild);
  events++; $('pEvents').textContent=events;
}
for(let i=0;i<6;i++) pushFeed();
setInterval(pushFeed, 3800);
// org kids + timeline
{
  const kids=$('kids'); BOTS.slice(1).forEach((b,k)=>{ const i=k+1; const d=document.createElement('div'); d.className='node'; d.dataset.i=i;
    d.innerHTML=`<div class="n-no">0${i+1}</div><div><div class="n-name">${b.name}</div><div class="n-role">${b.role.split('.')[0]}.</div></div>`; kids.appendChild(d); });
  const track=$('tlTrack');
  const EV=[[10,'Ням 10:00','Тоо хэмжигч','7 хоногийн дүн',5,0],[17,'17:00','Судлаач','тренд, hook',1,0],[18,'18:00','Видео хийгч','эвлүүлэг',4,1],[19,'19:00','Удирдагч','5 reel гарна',0,2]];
  EV.forEach(([h,lbl,who,what,i,row])=>{ const e=document.createElement('div'); e.className='ev'; e.dataset.i=i; e.style.left=(h/24*100)+'%'; e.style.top=(10+row*46)+'px'; e.innerHTML=`<b>${lbl}</b><span>${who}</span><em>${what}</em>`; track.appendChild(e); });
  const dm=document.createElement('div'); dm.className='ev'; dm.style.left='1.5%'; dm.style.borderLeftStyle='dashed'; dm.innerHTML='<b>24/7</b><span>DM бичигч</span><em>comment → DM</em>'; track.appendChild(dm);
  const hrs=$('tlHours'); for(let h=0;h<=24;h+=3){ const s=document.createElement('span'); s.textContent=String(h).padStart(2,'0'); hrs.appendChild(s); }
}
function updateHUD(){
  const t=now(); const hh=String(t.h).padStart(2,'0'), mm=String(t.m).padStart(2,'0'), ss=String(t.s).padStart(2,'0');
  $('clock').textContent=`${hh}:${mm}:${ss}`; $('dayname').textContent=WD[t.wd]||t.wd; $('tlNow').textContent=`${hh}:${mm} · одоо`;
  const a=activeBot(t); const b=BOTS[a];
  $('nowName').textContent=b.name; $('nowTask').textContent=b.role.split('.')[0]+'.';
  const nextH=[17,19].find(h=>h>t.h); $('nowNext').textContent = nextH ? `ДАРААГИЙН ЭЭЛЖ · ${nextH}:00 · ${nextH===17?'Судлаач':'Удирдагч'}` : 'ДАРААГИЙН ЭЭЛЖ · МАРГААШ 17:00 · Судлаач';
  $('tlNeedle').style.left=((t.h+t.m/60)/24*100)+'%';
  document.querySelectorAll('.kids .node, .ev').forEach(n=> n.classList.toggle('active', +n.dataset.i===a));
  document.querySelectorAll('.ev').forEach(n=> n.classList.toggle('on', +n.dataset.i===a));
  botLabels.forEach((l,i)=>{ l.classList.toggle('active', i===a); l.querySelector('.l2').textContent = i===a ? 'ажиллаж байна · '+BOTS[i].sched : BOTS[i].sched; });
  return a;
}
let activeIdx = updateHUD(); setInterval(()=>{ activeIdx=updateHUD(); }, 1000);

/* night tint */
function nightAmount(){ if(Q.get('night')==='1') return 1; if(Q.get('night')==='0') return 0; const t=now(); const h=t.h+t.m/60; return (h>=19.5||h<6.5)?1: (h>=17.5? (h-17.5)/2 : h<8.5? 1-(h-6.5)/2 : .35); }

/* ---------------- loop ---------------- */
const clock=new THREE.Clock(); const tmpV=new THREE.Vector3();
let lastPX=0, lastPY=0;
function project(obj3OrVec, el, yOff=0, hideBehindGlobe=false){
  if (obj3OrVec.isObject3D) obj3OrVec.getWorldPosition(tmpV); else tmpV.copy(obj3OrVec);
  tmpV.y+=yOff;
  let behind=false;
  if (hideBehindGlobe){ const n=tmpV.clone().sub(GC).normalize(); const vc=camera.position.clone().sub(tmpV).normalize(); behind = n.dot(vc) < .05; }
  const p=tmpV.project(camera);
  const vis = p.z<1 && Math.abs(p.x)<1.1 && Math.abs(p.y)<1.1 && !behind;
  lastPX=(p.x*.5+.5)*innerWidth; lastPY=(-p.y*.5+.5)*innerHeight; el.style.transform=`translate(-50%,-100%) translate(${lastPX}px,${lastPY - 10}px)`; el.style.setProperty('--lead','8px');
  return vis;
}
function frame(){
  const dt=Math.min(clock.getDelta(), .05); T += SHOT ? 1/30 : dt;
  if (SHOT && Q.has('t')) T = +Q.get('t') + (T%0.0001);
  // transition
  let k = Math.min(1,(clockMs()-tStart)/dur); if (SHOT && Q.has('instant')) k=1;
  const ek=ease(k);
  if (from && k<1) cur = lerpState(from, to, ek); else if (from) { cur = { ...to, pos:to.pos.clone(), tgt:to.tgt.clone() }; from=null; }
  if (mode==='globe') globeT += SHOT ? 1/30 : dt;
  // orbit
  orbit += (SHOT?1/30:dt) * (mode==='globe' ? .025 : mode==='inside' ? .02 : .028);
  const center = mode==='globe' ? GC : new THREE.Vector3(0,0,0);
  const rel = cur.pos.clone().sub(center);
  const yaw = (SHOT && Q.has('yaw') ? +Q.get('yaw') : Math.sin(orbit)*.35) + userYaw;
  rel.applyAxisAngle(new THREE.Vector3(0,1,0), yaw);
  const asp=innerWidth/innerHeight; if(asp<1 && mode!=='globe') rel.multiplyScalar(1+(1/asp-1)*.5); else if(asp<1) rel.multiplyScalar(1+(1/asp-1)*.6);
  if (userPitch) { const ax=new THREE.Vector3().crossVectors(rel,new THREE.Vector3(0,1,0)).normalize(); rel.applyAxisAngle(ax,userPitch); }
  camera.position.copy(center).add(rel);
  camera.lookAt(cur.tgt);
  camera.fov = cur.fov * (innerWidth<innerHeight ? 1.12 : 1); camera.updateProjectionMatrix();

  // scene params
  const night=nightAmount();
  skyU.space.value=cur.space; skyU.night.value=night*.85+.15; seaU.night.value=night*.85+.15;
  seaU.op.value = 1-smooth(.15,.6,cur.space); sea.visible = seaU.op.value>.01;
  scene.fog.density = cur.fog; seaU.fogD.value=cur.fog;
  FOG.setRGB(.047+(1-night)*.12,.066+(1-night)*.12,.098+(1-night)*.11); scene.fog.color.copy(FOG); seaU.fogC.value.copy(FOG);
  hemi.intensity=.75+(1-night)*.9; moon.intensity=1.5+(1-night)*.8;
  world.scale.setScalar(cur.islandS); streakU.op.value = (1-smooth(.0,.12,cur.space))*(1-smooth(.0,.15,1-cur.islandS));
  streaks.visible = streakU.op.value>.01; streaks.scale.setScalar(Math.max(cur.islandS,.0001));
  // roof cutaway
  roof.visible = cur.roof>.02; ger.userData.spill.visible = ger.userData.lanM.visible = ger.userData.lanS.visible = cur.roof>.5; uniGroup.children.forEach(m=>{ if(m.userData.front) m.visible = cur.roof>.5; }); roofMats.forEach(m=>{ m.opacity=cur.roof; m.depthWrite=cur.roof>.95; }); toonoGlowMat.opacity=.9*cur.roof;
  // globe
  const gk = smooth(.6,.98,cur.globe); globe.visible = gk>.005;
  globeMats.forEach(m=>{ if(m.uniforms) m.uniforms.op.value=gk; else m.opacity = m.isLineBasicMaterial ? .14*gk : m.isMeshBasicMaterial ? .85*gk : gk; }); globe.scale.setScalar(.92+.08*gk);
  arcU.t.value=T; arcU.op.value=gk;
  const fly = mode==='globe' ? smooth(.4,3.4,globeT) : 0;
  arcU.prog.value = fly;
  homeBeacon.material.opacity = smooth(.55,.95,cur.space)*.9; homeBeacon.scale.setScalar(camera.position.distanceTo(homeBeacon.position)*(.03+Math.sin(T*2)*.003));
  flyers.forEach((f,i)=>{ const p=Math.min(1, Math.max(0,(globeT-.6-i*.12)/2.6)); f.s.visible = mode==='globe' && p>0 && p<1; if(f.s.visible){ f.s.position.copy(f.curve.getPointAt(ease(p))); } });
  cityNodes.forEach((n,i)=>{ const p=mode==='globe' ? smooth(2.6+i*.12, 3.6+i*.12, globeT) : 0; n.scale.setScalar(Math.max(.001,p)); n.userData.ring.scale.setScalar(1+((T*.6+i*.2)%1)*1.6); n.userData.ring.material.opacity=.8*(1-((T*.6+i*.2)%1)); });

  // animate bots
  const allBots=[...bots, ...cityNodes.map(n=>n.userData.mini)];
  allBots.forEach((b,j)=>{ const i=b.idx; const act = i===activeIdx;
    const sp = act? 16 : 9;
    b.arms.forEach((a,k)=>{ a.el.rotation.x = -1.1 + Math.sin(T*sp + k*1.9 + i)*.12; a.sh.rotation.x = -.55 + Math.sin(T*sp*.5 + k + i)*.04; });
    b.head.rotation.x = .12 + Math.sin(T*.7+i)*.04; b.head.rotation.y = Math.sin(T*.31+i*2)*.12;
    b.body.position.y = .3 + Math.sin(T*1.3+i)*.004;
    b.parts.forEach(m=>{ m.material = act? botMatActive : botMat; });
    b.light.intensity = (act? 2.6 : 1.2) * (.85+.15*Math.sin(T*9+i*3));
  });
  screenU.forEach((u,i)=>{ u.t.value=T + i*3.3; const idx=i%8; u.boost.value = idx===activeIdx ? 1.35 : .95; });
  streakU.t.value=T;
  stoveLight.intensity = 8 + Math.sin(T*7.3)*1.5 + Math.sin(T*13.1)*1.1 + (hash(Math.floor(T*12),2)-.5)*2;
  // smoke
  smoke.forEach(s=>{ const u=(T*.06+s.userData.o)%1; s.position.set(Math.sin(u*5+s.userData.o*9)*.3*u - u*1.6, RT+.8+u*4.2, -.1+u*.6); s.scale.setScalar(.4+u*2.4); s.material.opacity=.22*Math.sin(Math.PI*u)*cur.roof*(1-cur.space); });
  // cloth flutter
  { const c=ger.userData.cloth, pa=c.geometry.attributes.position, b0=c.userData.base; for(let i=0;i<pa.count;i++){ const x=b0[i*3], y=b0[i*3+1]; const w=(x+.16)*1.6; pa.setZ(i, Math.sin(T*3+y*4+x*6)*.06*w*2 + Math.sin(T*5.3+y*7)*.02*w); } pa.needsUpdate=true; }

  // labels
  const insideK = 1-cur.roof; const islandVis = cur.space<.3;
  bots.forEach((b,i)=>{ const v=project(b.head, botLabels[i], .32); botLabels[i].classList.toggle('hide', !(v && mode!=='globe' && islandVis && (insideK>.5 || mode==='island'))); botLabels[i].style.opacity = mode==='island' ? '0' : ''; });
  if (mode==='island') botLabels.forEach(l=>l.classList.add('hide'));
  { const v=project(ownerPos.clone().add(ger.position).add(new THREE.Vector3(0,1.25,0)), ownerLabel); ownerLabel.classList.toggle('hide', !(v && islandVis && insideK>.5)); }
  { const items=[]; cityNodes.forEach((n,i)=>{ const v=project(n.userData.pillar, cityLabels[i], 1.9, true); const show=v && mode==='globe' && n.scale.x>.6; cityLabels[i].classList.toggle('hide', !show); if(show) items.push({el:cityLabels[i], x:lastPX, y:lastPY}); });
    if(cur.space>.9){ const hv=project(new THREE.Vector3(0,1.5,0), homeLabel, 0); if(hv) items.push({el:homeLabel, x:lastPX, y:lastPY, fixed:true}); }
    items.sort((a,b)=>a.y-b.y); const placed=[];
    for(const it of items){ const w=it.el.offsetWidth||150, h=(it.el.offsetHeight||32)+6; let y=it.y;
      for(let pass=0;pass<8;pass++){ let hit=false; for(const p of placed){ if(Math.abs(p.x-it.x)<(p.w+w)/2+6 && Math.abs(p.y-y)<h){ y=p.y-h; hit=true; } } if(!hit) break; }
      placed.push({x:it.x,y,w}); const dy=it.y-y; it.el.style.transform=`translate(-50%,-100%) translate(${it.x}px,${y-10}px)`; it.el.style.setProperty('--lead', (8+dy)+'px'); }
  }
  homeLabel.classList.toggle('hide', !(mode==='globe' && cur.space>.9));

  finalPass.uniforms.t.value=T;
  composer.render();
  if(!MANUAL) requestAnimationFrame(frame);
}
addEventListener('resize',()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); composer.setSize(innerWidth,innerHeight); });

/* boot */
const startMode = Q.get('mode') || 'island';
if (startMode!=='island') setMode(startMode, true);
if (Q.has('card')) setTimeout(()=>openCard(+Q.get('card')), 100);
if(!MANUAL) requestAnimationFrame(frame); else frame();
window.__step=()=>frame();
setTimeout(()=>{ $('loader').classList.add('done'); window.__ready=true; }, SHOT?200:900);
window.__setMode=setMode; window.__openCard=openCard;
