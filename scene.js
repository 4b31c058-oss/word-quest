// 3D 場景：環境、怪物模型、特效。所有模型都用程式建出來（不使用外部模型檔）。
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const PI=Math.PI, rand=(a,b)=>a+Math.random()*(b-a), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const low=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<700;
let inset={t:0,b:0},R,scene,cam,comp,clock=new THREE.Clock(),W=null,root=null,hero=null,shake=0,mode='menu',envTex;
const tw=[];
const tween=(d,f,done)=>{const o={t:0,d,f,done};tw.push(o);return o};
const ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
const tmp=V(),tmp2=V();

/* ---------- 基本工具 ---------- */
const M=(c,r=.8,m=0,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m,envMapIntensity:.15},o));
const glow=(c,k=3)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),toneMapped:false});
function mk(geo,mat,parent,p=[0,0,0],r=[0,0,0],s){const m=new THREE.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);if(s)typeof s==='number'?m.scale.setScalar(s):m.scale.set(...s);m.castShadow=m.receiveShadow=true;parent&&parent.add(m);return m}
function grp(parent,p=[0,0,0],r=[0,0,0]){const g=new THREE.Group();g.position.set(...p);g.rotation.set(...r);parent&&parent.add(g);return g}
const G={
  box:(x,y,z)=>new THREE.BoxGeometry(x,y,z),
  cap:(r,l,s=12)=>new THREE.CapsuleGeometry(r,l,4,s),
  cyl:(a,b,h,s=16,open=false)=>new THREE.CylinderGeometry(a,b,h,s,1,open),
  sph:(r,w=24,h=16)=>new THREE.SphereGeometry(r,w,h),
  cone:(r,h,s=12)=>new THREE.ConeGeometry(r,h,s),
  tor:(r,t,a=8,b=20,arc=PI*2)=>new THREE.TorusGeometry(r,t,a,b,arc),
  dod:(r,d=0)=>new THREE.DodecahedronGeometry(r,d)
};
function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(...rep);t.anisotropy=4;t.userData.g=g;t.userData.c=c;return t}
function speck(g,w,h,cols,n,a,b,alpha=.5){for(let i=0;i<n;i++){g.globalAlpha=Math.random()*alpha+.05;g.fillStyle=cols[i%cols.length];const s=rand(a,b);g.beginPath();g.arc(Math.random()*w,Math.random()*h,s,0,7);g.fill()}g.globalAlpha=1}
const TC={};
const tex=(k,rep)=>{const t=(TC[k]||(TC[k]=TEX[k]())).clone();t.needsUpdate=true;if(rep)t.repeat.set(...rep);return t};
const TEX={
  rock:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#3b3631';g.fillRect(0,0,w,h);speck(g,w,h,['#211d1a','#4f4740','#2c2724','#625a50'],2600,1,7)}),
  stone:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#4a4640';g.fillRect(0,0,w,h);speck(g,w,h,['#38342f','#5d5850','#2a2723'],1500,1,5);g.strokeStyle='#1e1c19';g.lineWidth=4;for(let y=0;y<h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y/64%2)*64;x<w;x+=128){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+64);g.stroke()}}}),
  crack:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#ff8a2a';g.shadowColor='#ff5a00';g.shadowBlur=8;for(let k=0;k<9;k++){g.lineWidth=rand(1,3);g.beginPath();let x=rand(0,w),y=rand(0,h);g.moveTo(x,y);for(let s=0;s<8;s++){x+=rand(-30,30);y+=rand(-30,30);g.lineTo(x,y)}g.stroke()}}),
  concrete:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#5a5a58';g.fillRect(0,0,w,h);speck(g,w,h,['#4a4a48','#6a6a66','#3e3e3c','#2d2d2b'],3000,1,5,.35);speck(g,w,h,['#2a2a28'],18,10,40,.25)}),
  lane:()=>ctex(256,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#e8e2c8';g.fillRect(124,0,8,200);g.fillStyle='#d8b030';g.fillRect(6,0,6,h);g.fillRect(244,0,6,h)}),
  brick:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#2b2422';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=-((y/32)%2)*32;x<w;x+=64){g.fillStyle=`hsl(${rand(5,18)},${rand(30,45)}%,${rand(18,30)}%)`;g.fillRect(x+3,y+3,58,26)}speck(g,w,h,['#000','#fff'],600,1,3,.15)}),
  metal:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#55585c';g.fillRect(0,0,w,h);for(let i=0;i<400;i++){g.strokeStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?0:255},255,.05)`;g.beginPath();const y=rand(0,h);g.moveTo(0,y);g.lineTo(w,y+rand(-3,3));g.stroke()}g.strokeStyle='#2a2c2f';g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);speck(g,w,h,['#3a2a1a','#6a4a2a'],120,2,8,.35)}),
  tile:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#262a2a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){g.fillStyle=`hsl(170,6%,${rand(22,32)}%)`;g.fillRect(x+1,y+1,30,30)}speck(g,w,h,['#000','#6a3030'],400,1,4,.25)}),
  scales:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#3a4a52';g.fillRect(0,0,w,h);for(let y=-16;y<h+16;y+=14)for(let x=-16;x<w+16;x+=20){const xx=x+((y/14)%2)*10;const gr=g.createRadialGradient(xx,y,2,xx,y,14);gr.addColorStop(0,`hsl(${rand(190,210)},18%,${rand(45,60)}%)`);gr.addColorStop(1,'#1d262b');g.fillStyle=gr;g.beginPath();g.arc(xx,y,13,0,PI);g.fill()}}),
  apron:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#6b6448';g.fillRect(0,0,w,h);speck(g,w,h,['#4a4430','#857c5a'],800,1,6,.4);speck(g,w,h,['#6a0f12','#8a1a1a'],40,3,18,.6)}),
  snow:()=>ctex(256,256,(g,w,h)=>{g.fillStyle='#d8dee8';g.fillRect(0,0,w,h);speck(g,w,h,['#ffffff','#b8c2d0','#9aa6b8'],1600,1,5,.4);speck(g,w,h,['#5a5048'],40,2,8,.2)}),
  galv:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#8a8f92';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){g.fillStyle='#6a6f72';g.fillRect(x,0,5,h);g.fillStyle='#a8adb0';g.fillRect(x+6,0,3,h)}speck(g,w,h,['#5a4a3a','#3a3a3a'],200,1,4,.4)}),
  ribbon:()=>ctex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#ddd';g.fillRect(26,0,12,h);g.fillRect(0,26,w,12)}),
  leather:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#4a2c1a';g.fillRect(0,0,w,h);speck(g,w,h,['#2e1a0e','#5e3a22'],700,1,4,.4);g.strokeStyle='#c9a24a';g.lineWidth=4;g.strokeRect(10,10,w-20,h-20)}),
  salmon:()=>ctex(64,64,(g,w,h)=>{g.fillStyle='#f27a52';g.fillRect(0,0,w,h);g.strokeStyle='#ffd8c4';g.lineWidth=4;for(let x=-64;x<64;x+=14){g.beginPath();g.moveTo(x,0);g.lineTo(x+64,64);g.stroke()}}),
  cloth:()=>ctex(128,128,(g,w,h)=>{g.fillStyle='#777';g.fillRect(0,0,w,h);speck(g,w,h,['#555','#999','#3a2a1a'],900,1,5,.35)}),
  soft:()=>{const t=ctex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.3,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});t.colorSpace=THREE.NoColorSpace;return t}
};
function textTex(lines,w=512,h=128,font='bold 64px "Noto Serif TC",serif',col='#ff3a6a',bg=null){return ctex(w,h,(g)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,w,h)}g.font=font;g.textAlign='center';g.textBaseline='middle';g.shadowColor=col;g.shadowBlur=18;g.fillStyle=col;const L=[].concat(lines);L.forEach((s,i)=>g.fillText(s,w/2,h/(L.length+1)*(i+1)))})}

/* 臉部貼圖：畫在球面的一塊上 */
function faceTex(kind){
  const e=document.createElement('canvas');e.width=e.height=256;const ge=e.getContext('2d');ge.fillStyle='#000';ge.fillRect(0,0,256,256);
  const map=ctex(256,256,(g)=>{
    const ell=(x,y,rx,ry,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()};
    if(kind==='santa'){
      g.fillStyle='#cf9a80';g.fillRect(0,0,256,256);speck(g,256,256,['#b87a64','#e0b098'],500,1,4,.3);
      ell(70,150,34,24,'rgba(190,50,50,.45)');ell(186,150,34,24,'rgba(190,50,50,.45)');
      g.strokeStyle='rgba(80,40,30,.5)';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.moveTo(80,70+i*6);g.quadraticCurveTo(128,62+i*6,176,70+i*6);g.stroke()}
      [[92,112],[164,112]].forEach(([x,y],i)=>{ell(x,y,24,17,'#f4ecd8');g.strokeStyle='#b0302a';g.lineWidth=3;g.stroke();ell(x+(i?-4:5),y+2,7,7,'#2a1a10');ell(x+(i?-4:5),y+2,3,3,'#000')});
      g.strokeStyle='#e8e4dc';g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(62,86);g.lineTo(112,98);g.moveTo(194,86);g.lineTo(144,98);g.stroke();
      ell(128,148,15,19,'#c4705a');
      g.fillStyle='#2a0806';g.beginPath();g.moveTo(66,182);g.quadraticCurveTo(128,170,190,182);g.quadraticCurveTo(128,250,66,182);g.fill();
      g.fillStyle='#e6d6a0';for(let x=76;x<182;x+=11){g.fillRect(x,181-(Math.abs(x-128)/18),9,14)}for(let x=90;x<170;x+=12)g.fillRect(x,212,9,9);
    }else{
      g.fillStyle='#b9bec2';g.fillRect(0,0,256,256);speck(g,256,256,['#9aa0a4','#d4d8da','#6a7074'],700,1,4,.35);
      [[92,112],[164,112]].forEach(([x,y])=>{const r=g.createRadialGradient(x,y,4,x,y,36);r.addColorStop(0,'#000');r.addColorStop(1,'rgba(20,20,30,0)');g.fillStyle=r;g.fillRect(x-40,y-40,80,80);ell(x,y,12,9,'#ff2020');ell(x,y,4,4,'#000');ge.fillStyle='#ff2a2a';ge.beginPath();ge.ellipse(x,y,12,9,0,0,7);ge.fill()});
      ell(128,200,24,30,'#1a0508');g.strokeStyle='#5a0a0a';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();const x=rand(96,160);g.moveTo(x,214);g.lineTo(x+rand(-4,4),250);g.stroke()}
      g.strokeStyle='#08080a';g.lineWidth=5;for(let i=0;i<40;i++){const x=i<20?rand(0,70):rand(186,256);g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rand(-20,20),80,x+rand(-30,30),160,x+rand(-20,20),256);g.stroke()}
      g.fillStyle='#08080a';g.fillRect(0,0,256,40);
    }
  });
  const emi=new THREE.CanvasTexture(e);emi.colorSpace=THREE.SRGBColorSpace;return{map,emi};
}
const faceCap=(r)=>new THREE.SphereGeometry(r,28,20,PI/2-.95,1.9,PI/2-.95,1.7);

/* ---------- 粒子 ---------- */
class Sparks{
  constructor(n,size,blend=THREE.AdditiveBlending){
    this.n=n;this.i=0;this.p=new Float32Array(n*3).fill(-999);this.c=new Float32Array(n*3);this.v=new Float32Array(n*3);this.b=new Float32Array(n*3);this.l=new Float32Array(n);this.m=new Float32Array(n);this.g=new Float32Array(n);this.dr=new Float32Array(n);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(this.p,3));geo.setAttribute('color',new THREE.BufferAttribute(this.c,3));
    this.mesh=new THREE.Points(geo,new THREE.PointsMaterial({size,map:tex('soft'),vertexColors:true,transparent:true,depthWrite:false,blending:blend,toneMapped:false}));this.mesh.frustumCulled=false;
  }
  emit(p,v,col,life,gr=0,drag=0){const i=this.i++%this.n,k=i*3;this.p[k]=p.x;this.p[k+1]=p.y;this.p[k+2]=p.z;this.v[k]=v.x;this.v[k+1]=v.y;this.v[k+2]=v.z;const c=col.isColor?col:new THREE.Color(col);this.b[k]=c.r;this.b[k+1]=c.g;this.b[k+2]=c.b;this.l[i]=this.m[i]=life;this.g[i]=gr;this.dr[i]=drag}
  burst(p,n,col,sp,life,gr=4,up=0,drag=1.5){for(let j=0;j<n;j++){const d=V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(sp*rand(.3,1));d.y+=up;const c=Array.isArray(col)?new THREE.Color(col[j%col.length]):new THREE.Color(col);c.multiplyScalar(rand(1.2,3));this.emit(p,d,c,life*rand(.5,1),gr,drag)}}
  clear(){this.p.fill(-999);this.l.fill(0)}
  update(dt){const{p,v,c,b,l,m,g,dr}=this;for(let i=0;i<this.n;i++){if(l[i]<=0)continue;const k=i*3;l[i]-=dt;if(l[i]<=0){p[k+1]=-999;continue}const f=Math.max(0,1-dr[i]*dt);v[k]*=f;v[k+1]=v[k+1]*f-g[i]*dt;v[k+2]*=f;p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;const a=l[i]/m[i];c[k]=b[k]*a;c[k+1]=b[k+1]*a;c[k+2]=b[k+2]*a}this.mesh.geometry.attributes.position.needsUpdate=this.mesh.geometry.attributes.color.needsUpdate=true}
}
let SP,BIG;

/* ---------- 人形骨架 ---------- */
function humanoid({skin=0xc9a48a,cloth=0x5b5140,pants=0x3d3a33,boots=0x222,clothMat,s=1}={}){
  const g=grp(),cm=clothMat||M(cloth,.95),sm=M(skin,.6),pm=M(pants,.95),bm=M(boots,.5,.1);
  const hips=grp(g,[0,1,0]);mk(G.cap(.2,.18),pm,hips,[0,.05,0]);
  const torso=grp(hips,[0,.1,0]);const chest=mk(G.cap(.26,.5),cm,torso,[0,.42,0],[0,0,0],[1.1,1,.8]);
  const neck=grp(torso,[0,.92,0]);mk(G.cyl(.08,.09,.16),sm,neck,[0,.04,0]);const head=grp(neck,[0,.24,0]);const skull=mk(G.sph(.19),sm,head,[0,0,.01],[0,0,0],[1,1.12,1.05]);
  const arm=[-1,1].map(d=>{const sh=grp(torso,[d*.36,.78,0]);mk(G.cap(.085,.34),cm,sh,[0,-.22,0]);const el=grp(sh,[0,-.46,0]);mk(G.cap(.075,.32),cm,el,[0,-.2,0]);const hand=grp(el,[0,-.42,0]);mk(G.sph(.075),sm,hand,[0,0,0],[0,0,0],[1,1.3,.8]);return{sh,el,hand}});
  const leg=[-1,1].map(d=>{const hp=grp(hips,[d*.13,0,0]);mk(G.cap(.11,.38),pm,hp,[0,-.26,0]);const kn=grp(hp,[0,-.5,0]);mk(G.cap(.095,.36),pm,kn,[0,-.24,0]);mk(G.box(.16,.12,.3),bm,kn,[0,-.5,.07]);return{hp,kn}});
  g.scale.setScalar(s);
  return{g,hips,torso,chest,neck,head,skull,arm,leg};
}
function kneel(h){h.hips.position.y=.56;h.leg.forEach(l=>{l.hp.rotation.x=-.15;l.kn.rotation.x=1.7});h.torso.rotation.x=.35;h.neck.rotation.x=.35;h.arm.forEach(a=>{a.sh.rotation.x=.55;a.el.rotation.x=-.9;a.sh.rotation.z=0})}

/* ---------- 玩家：持杖法師（背影） ---------- */
function makeHero(){
  const g=grp(),cl=M(0x23304a,.9),tr=M(0xc49a3c,.35,.9),dark=M(0x0b0b10,1);
  const pts=[[0,1.62],[.2,1.58],[.36,1.46],[.4,1.2],[.44,.8],[.52,.35],[.6,.02],[.0,.0]].map(([x,y])=>new THREE.Vector2(x,y));
  mk(new THREE.LatheGeometry(pts,40),cl,g);
  mk(G.tor(.3,.035,8,24),tr,g,[0,1.46,0],[PI/2,0,0]);
  const hood=mk(G.sph(.26,24,16),cl,g,[0,1.74,-.02],[0,0,0],[1,1.12,1.15]);mk(G.sph(.2),dark,g,[0,1.72,.1]);
  mk(G.cone(.12,.35,10),cl,g,[0,1.95,-.15],[-.9,0,0]);
  const arm=grp(g,[.38,1.38,0]);mk(G.cap(.1,.45),cl,arm,[0,-.3,.05],[.25,0,0]);
  const staff=grp(arm,[0,-.62,.18]);mk(G.cyl(.035,.045,2.3,8),M(0x4a2e1a,.7),staff,[0,.55,0]);
  [0,1,2,3].forEach(i=>mk(G.cone(.03,.32,6),tr,staff,[Math.cos(i*PI/2)*.1,1.78,Math.sin(i*PI/2)*.1],[Math.sin(i*PI/2)*.4,0,-Math.cos(i*PI/2)*.4]));
  const gem=mk(new THREE.OctahedronGeometry(.1),glow(0x66d9ff,2.2),staff,[0,1.86,0]);
  const gl=new THREE.PointLight(0x66d9ff,3,4);gem.add(gl);
  g.userData={arm,gem,gl,col:new THREE.Color(0x66d9ff)};
  g.userData.update=(dt,t)=>{gem.rotation.y+=dt*2;gem.position.y=1.86+Math.sin(t*3)*.03;if(Math.random()<.3)SP.emit(gem.getWorldPosition(tmp),V(rand(-.2,.2),rand(.2,.6),rand(-.2,.2)),g.userData.col.clone().multiplyScalar(2),.6,-.2)};
  return g;
}
function heroTint(c){if(!hero)return;hero.userData.col.set(c);hero.userData.gem.material.color.set(c).multiplyScalar(2.2);hero.userData.gl.color.set(c)}

/* ---------- 共用：受擊閃光 ---------- */
function flashObj(o,col=0xff2020){const ms=[];o.traverse(m=>{if(m.isMesh&&m.material.emissive&&!ms.includes(m.material))ms.push(m.material)});ms.forEach(m=>{if(!m.userData.e0)m.userData.e0=m.emissive.clone();m.emissive.set(col);m.emissiveIntensity=1});tween(.35,k=>ms.forEach(m=>{m.emissive.copy(m.userData.e0).lerp(new THREE.Color(col),1-k)}),()=>ms.forEach(m=>m.emissive.copy(m.userData.e0)))}
function knock(o,amt=.35){const z=o.position.z;tween(.35,k=>{o.position.z=z-Math.sin(k*PI)*amt})}

/* ========== 第 1 關：流星審判者 ========== */
function stMeteor(){
  scene.background=new THREE.Color(0x0a0810);scene.fog=new THREE.FogExp2(0x1a1018,.03);
  const sky=mk(G.sph(90,32,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,map:ctex(512,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#030206');l.addColorStop(.45,'#120c16');l.addColorStop(.55,'#3a1a14');l.addColorStop(1,'#0a0606');g.fillStyle=l;g.fillRect(0,0,w,h);speck(g,w,h/2,['#2a2030','#1a1420','#4a2a20'],400,10,40,.25);speck(g,w,h/2,['#fff'],200,.5,1.2,.8)})}),root);sky.castShadow=sky.receiveShadow=false;
  root.add(new THREE.HemisphereLight(0x5a6488,0x20140c,.7));
  const d=new THREE.DirectionalLight(0x9aa8d8,1.4);d.position.set(-8,14,8);shadowOn(d,14);root.add(d);
  const fire=new THREE.PointLight(0xff6a20,40,16);fire.position.set(0,1.2,1.5);root.add(fire);
  const gg=new THREE.PlaneGeometry(120,120,90,90);gg.rotateX(-PI/2);const pa=gg.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),r=Math.hypot(x,z);pa.setY(i,(Math.sin(x*.3)*Math.cos(z*.25)+Math.sin(x*.9+z*.7)*.3)*Math.min(1,Math.max(0,(r-6)/10))*2.2+rand(-.06,.06))}gg.computeVertexNormals();
  mk(gg,M(0xffffff,.95,0,{map:tex('rock',[24,24])}),root);
  const rm=M(0x8a8078,.9,0,{map:tex('rock',[1,1])});for(let i=0;i<46;i++){const a=rand(0,PI*2),r=rand(6.5,30);mk(G.dod(rand(.3,1.6)),rm,root,[Math.cos(a)*r,rand(-.2,.3),Math.sin(a)*r-4],[rand(0,3),rand(0,3),0],[1,rand(.5,1),1])}
  const sm=M(0xbbb4a8,.85,0,{map:tex('stone',[1,2])});for(let i=0;i<9;i++){const a=PI+i/8*PI,h=rand(2,8);const p=mk(G.cyl(.55,.65,h,14),sm,root,[Math.cos(a)*10,h/2-.2,Math.sin(a)*8-3],[rand(-.12,.12),0,rand(-.12,.12)]);mk(G.box(1.5,.4,1.5),sm,p,[0,h/2+.1,0],[0,rand(0,1),rand(-.2,.2)])}
  const lava=[];for(let i=0;i<14;i++){const a=rand(0,PI*2),r=rand(3,14);lava.push(V(Math.cos(a)*r,.05,Math.sin(a)*r-3))}
  // 審判者
  const b=grp(root,[0,0,0]),body=grp(b);
  const rg=new THREE.ConeGeometry(1.6,3.6,48,22,true);rg.translate(0,1.8,0);const base=rg.attributes.position.array.slice(),jag=Array.from({length:49},()=>rand(0,.9));
  const robeM=M(0x16121e,1,0,{side:THREE.DoubleSide,map:tex('cloth',[4,2])});robeM.color.set(0x2a2236);const robe=mk(rg,robeM,body);
  const torn=[];for(let i=0;i<7;i++){const a=rand(0,PI*2);const s=mk(new THREE.PlaneGeometry(.5,2.2,2,8),robeM,body,[Math.cos(a)*1.25,.9,Math.sin(a)*1.25],[0,-a+PI/2,0]);torn.push(s)}
  const tm=M(0x1c1824,.9);mk(G.cap(.62,1.2),tm,body,[0,3.4,0],[0,0,0],[1.1,1,.8]);
  const stoneM=M(0x9a948c,.75,.25,{map:tex('stone',[1,1])});
  mk(G.box(1.1,.9,.3),stoneM,body,[0,3.6,.45],[.1,0,0]);
  [-1,1].forEach(s=>{const sh=mk(new THREE.SphereGeometry(.62,18,12,0,PI*2,0,PI/2),stoneM,body,[s*.95,3.95,0],[0,0,s*-.35]);for(let k=0;k<4;k++)mk(G.cone(.09,.55,6),stoneM,sh,[rand(-.3,.3),.35,rand(-.35,.35)],[rand(-.4,.4),0,s*-.4])});
  const arms=[-1,1].map(s=>{const sh=grp(body,[s*1.05,3.8,0]);mk(G.cap(.24,.8),tm,sh,[0,-.55,0]);mk(G.box(.42,.5,.42),stoneM,sh,[0,-.35,0]);const el=grp(sh,[0,-1.1,0]);mk(G.cap(.21,.75),stoneM,el,[0,-.45,0]);const hd=grp(el,[0,-1.0,0]);mk(G.box(.34,.36,.3),M(0x3a3632,.5,.6),hd);return{sh,el,hd}});
  // 法槌
  const ham=grp(arms[1].hd,[0,0,0]);mk(G.cyl(.075,.085,1.9,10),M(0x4a3020,.75),ham,[0,-.75,0]);
  const hamHead=mk(G.box(1.05,.65,.65),M(0x6a645c,.8,.1,{map:tex('stone',[1,1]),emissive:0xff6a1a,emissiveMap:tex('crack'),emissiveIntensity:1.2}),ham,[0,-1.75,0]);
  // 書
  const book=grp(arms[0].hd,[.05,.05,.25],[0,.2,0]);mk(G.box(.75,.95,.2),M(0xffffff,.6,0,{map:tex('leather')}),book);mk(G.box(.7,.9,.17),M(0xe8dcc0,.9),book,[.03,0,0]);
  arms[0].sh.rotation.set(-.4,0,-.25);arms[0].el.rotation.set(-1.3,0,0);arms[1].sh.rotation.set(-.15,0,.15);arms[1].el.rotation.set(-.5,0,0);
  // 漩渦頭
  const head=grp(body,[0,4.7,0]);mk(G.sph(.36),M(0x050308,1),head);
  const N=900,pp=new Float32Array(N*3),pc=new Float32Array(N*3);for(let i=0;i<N;i++){const r=rand(.15,1.15),a=r*7+(i%3)*2.1+rand(-.2,.2);pp[i*3]=Math.cos(a)*r;pp[i*3+1]=Math.sin(a)*r*.95;pp[i*3+2]=rand(-.15,.15)-r*.2;const c=new THREE.Color().setHSL(r<.6?.75:.06,.8,.25+(1.2-r)*.2).multiplyScalar(r>.9?1.8:1);pc.set([c.r,c.g,c.b],i*3)}
  const vg=new THREE.BufferGeometry();vg.setAttribute('position',new THREE.BufferAttribute(pp,3));vg.setAttribute('color',new THREE.BufferAttribute(pc,3));
  const vort=new THREE.Points(vg,new THREE.PointsMaterial({size:.12,map:tex('soft'),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));head.add(vort);
  const eyes=[-1,1].map(s=>mk(G.sph(.06),glow(0xcfe4ff,3),head,[s*.15,.04,.34]));const el=new THREE.PointLight(0x9ab8ff,6,4);el.position.z=.6;head.add(el);
  let met=[],next=1,judge=false;
  function meteor(fast){const from=V(rand(-25,25),rand(28,36),rand(-40,-8)),to=V(rand(-16,16),0,rand(-18,2));const m=mk(G.dod(rand(.25,.5)),glow(0xffa040,4),root,from.toArray());const l=new THREE.PointLight(0xff8030,12,10);m.add(l);met.push({m,from,to,t:0,d:fast?rand(.6,1):rand(1.2,2)})}
  return{
    boss:b,cam:V(.6,2.7,10.2),look:V(0,2.7,0),heroAt:[-1.3,0,7.2],
    aim:()=>head.getWorldPosition(V()),hand:()=>hamHead.getWorldPosition(V()),
    update(dt,t){
      body.position.y=Math.sin(t*1.3)*.08;vort.rotation.z-=dt*1.6;head.rotation.y=Math.sin(t*.7)*.2;
      const a=robe.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],f=1-y/3.6,ang=Math.atan2(z,x);const w=Math.sin(t*2.6+ang*4+y*1.7)*.14*f;a.setXYZ(i,x+Math.cos(ang)*w,y+(y<.05?jag[Math.round((ang+PI)/(2*PI)*48)]:0),z+Math.sin(ang)*w)}a.needsUpdate=true;robe.geometry.computeVertexNormals();
      torn.forEach((s,i)=>s.rotation.x=Math.sin(t*3+i)*.25);
      if(Math.random()<.5)SP.emit(head.getWorldPosition(tmp).add(V(rand(-1,1),rand(-1,1),rand(-.3,.3))),V(rand(-.5,.5),rand(.3,1.2),rand(-.3,.3)),new THREE.Color(0xff7a20).multiplyScalar(2.5),rand(.8,1.6),-.3);
      if(Math.random()<.25){const p=lava[Math.floor(Math.random()*lava.length)];SP.emit(p,V(rand(-.2,.2),rand(.6,1.4),rand(-.2,.2)),new THREE.Color(0xff5a10).multiplyScalar(2),1.5,-.1)}
      hamHead.material.emissiveIntensity=judge?2.5+Math.sin(t*12):1.2;fire.intensity=judge?70:40+Math.sin(t*7)*6;
      if((next-=dt)<0){meteor();next=rand(.5,1.6)}
      met=met.filter(o=>{o.t+=dt/o.d;const k=Math.min(1,o.t);o.m.position.lerpVectors(o.from,o.to,k);for(let j=0;j<3;j++)SP.emit(o.m.position,V(rand(-.3,.3),rand(-.3,.3),rand(-.3,.3)),new THREE.Color(0xffb050).multiplyScalar(2),.5);if(k>=1){BIG.burst(o.to,40,[0xffa040,0xff5010,0xffe0a0],7,1.2,6,4);root.remove(o.m);if(o.to.length()<9)shake=Math.max(shake,.15);return false}return true});
    },
    judge(on){judge=on;if(on){for(let i=0;i<8;i++)setTimeout(()=>meteor(true),i*90)}},
    shower(){for(let i=0;i<5;i++)setTimeout(()=>meteor(true),i*120)},
    attack(heavy){return new Promise(res=>{const s=arms[1].sh,el=arms[1].el;tween(.35,k=>{s.rotation.x=-.15-ease(k)*2.6;el.rotation.x=-.5+ease(k)*.3},()=>tween(.16,k=>{s.rotation.x=-2.75+k*1.95},()=>{const p=hamHead.getWorldPosition(V());p.y=.1;BIG.burst(p,heavy?120:70,[0xffa040,0xff5010,0xffffff],heavy?10:7,1.2,7,5);shake=heavy?.9:.55;res();tween(.5,k=>{s.rotation.x=-.8+k*.65;el.rotation.x=-.2-k*.3})}))})}
  };
}

/* ========== 第 2 關：夜騎幽靈（停車場追逐） ========== */
function scooter(col,lightsFront=true){
  const g=grp(),body=M(col,.25,.6),blk=M(0x111214,.5,.3),chrome=M(0xdddddd,.15,1);
  mk(G.box(.5,.35,1.5),body,g,[0,.55,0]);mk(G.box(.46,.5,.5),body,g,[0,.75,.62],[-.35,0,0]);mk(G.box(.42,.18,.8),blk,g,[0,.85,-.25]);
  mk(G.cyl(.04,.04,.8),chrome,g,[0,1.15,.78],[0,0,PI/2]);mk(G.cyl(.03,.03,.7),chrome,g,[0,.75,.72],[-.35,0,0]);
  const wheels=[.72,-.62].map(z=>{const w=grp(g,[0,.28,z]);mk(G.tor(.2,.08,10,20),blk,w,[0,0,0],[0,PI/2,0]);mk(G.cyl(.13,.13,.1,12),chrome,w,[0,0,0],[0,0,PI/2]);return w});
  const hl=[-.12,.12].map(x=>mk(G.sph(.06),glow(0xdfefff,2.5),g,[x,.88,.88]));
  const tl=[-.15,.15].map(x=>mk(G.box(.12,.05,.03),glow(0xff1020,6),g,[x,.72,-.76],[0,0,x*-2]));
  return{g,wheels,hl,tl};
}
function stRider(){
  scene.background=new THREE.Color(0x020304);scene.fog=new THREE.Fog(0x020304,6,40);
  root.add(new THREE.HemisphereLight(0x4a5a70,0x0a0a0a,.5));
  const floor=mk(new THREE.PlaneGeometry(14,240),M(0x55554f,.45,.15,{map:tex('concrete',[3,50])}),root,[0,0,-60],[-PI/2,0,0]);
  const lane=mk(new THREE.PlaneGeometry(14,240),new THREE.MeshStandardMaterial({map:tex('lane',[1,24]),transparent:true,roughness:.4,polygonOffset:true,polygonOffsetFactor:-1}),root,[0,.01,-60],[-PI/2,0,0]);
  mk(new THREE.PlaneGeometry(16,240),M(0x2a2a2a,.9,0,{map:tex('concrete',[3,50])}),root,[0,4.4,-60],[PI/2,0,0]);
  const wallM=M(0x8a8a86,.8,0,{map:tex('concrete',[30,2])});mk(new THREE.PlaneGeometry(240,4.4),wallM,root,[-7.5,2.2,-60],[0,PI/2,0]);mk(new THREE.PlaneGeometry(240,4.4),wallM,root,[7.5,2.2,-60],[0,-PI/2,0]);
  const mov=[],pm=M(0xa8a8a2,.7,0,{map:tex('concrete',[1,2])}),stripe=M(0xd8b030,.5);
  for(let z=-100;z<24;z+=8){[-5,5].forEach(x=>{const p=mk(G.box(.7,4.4,.7),pm,root,[x,2.2,z]);mk(G.box(.72,.5,.72),stripe,p,[0,-1.6,0]);mov.push(p)});
    const tube=mk(G.box(.18,.08,2.2),glow(0xe8f4ff,1.6),root,[0,4.3,z+4]);mov.push(tube);
    if(Math.random()<.6){const c=grp(root,[Math.random()<.5?-6.3:6.3,0,z+4]);const cc=new THREE.Color().setHSL(Math.random(),.4,.3);mk(G.box(1.7,.7,3.8),M(cc,.25,.6),c,[0,.6,0]);mk(G.box(1.5,.55,2),M(0x111318,.1,.8),c,[0,1.2,-.2]);[-1,1].forEach(a=>[-1,1].forEach(b2=>mk(G.cyl(.32,.32,.25,14),M(0x111,.6),c,[a*.8,.32,b2*1.3],[0,0,PI/2])));mov.push(c)}}
  const pls=[0,1,2,3].map(i=>{const l=new THREE.PointLight(0xdde8ff,14,12);l.position.set(0,4,-i*12+6);root.add(l);return l});
  // 玩家機車手把（第一人稱）
  const me=scooter(0x2a3a5a);root.add(me.g);me.g.position.set(0,.05,.15);me.g.scale.setScalar(1);me.g.rotation.y=PI;me.hl.forEach(h=>h.visible=false);
  const myLight=new THREE.SpotLight(0xffffff,20,40,.5,.5);myLight.position.set(0,1,-.5);myLight.target.position.set(0,0,-20);root.add(myLight,myLight.target);
  const dash=mk(new THREE.PlaneGeometry(.16,.06),new THREE.MeshBasicMaterial({map:textTex(['88 km/h'],256,96,'bold 52px "Cinzel",serif','#7cf0ff','#04131a'),toneMapped:false}),root,[0,1.2,-.6],[-.7,0,0]);
  // 幽靈騎士
  const bk=grp(root,[0,0,7]),sc=scooter(0x15161a);bk.add(sc.g);sc.g.rotation.y=PI;
  const hs=sc.hl.map(()=>0);const spot=new THREE.SpotLight(0xeaf2ff,10,26,.4,.7);spot.position.set(0,.9,.9);spot.target.position.set(0,.4,10);sc.g.add(spot,spot.target);
  const tlL=new THREE.PointLight(0xff1020,8,5);tlL.position.set(0,.8,-.95);sc.g.add(tlL);
  const h=humanoid({cloth:0x111114,pants:0x0e0e10,skin:0x9aa0a4,clothMat:M(0x16161a,.35,.5)});sc.g.add(h.g);
  h.g.position.set(0,.15,-.15);h.hips.position.y=.95;h.leg.forEach(l=>{l.hp.rotation.x=-1.35;l.kn.rotation.x=1.5;l.hp.rotation.z=0});h.leg[0].hp.rotation.y=.15;h.leg[1].hp.rotation.y=-.15;h.torso.rotation.x=.4;h.neck.rotation.x=-.3;h.arm.forEach((a,i)=>{a.sh.rotation.set(-1.1,0,(i?-1:1)*.2);a.el.rotation.x=-.4});
  const helm=mk(G.sph(.22,24,16),M(0x0a0a0c,.2,.6),h.head,[0,.04,0],[0,0,0],[1,1,1.05]);mk(G.cyl(.23,.23,.06,20),M(0x0a0a0c,.85,.1),h.head,[0,.14,.12],[.35,0,0],[1,1,1.3]);
  mk(G.box(.32,.12,.12),M(0x050505,.05,.9),h.head,[0,.0,.17]);
  const {map,emi}=faceTex('ghost');const gface=mk(faceCap(.235),new THREE.MeshStandardMaterial({map,emissive:0xff2020,emissiveMap:emi,emissiveIntensity:2,roughness:.7}),h.head,[0,0,0],[0,PI,0]);gface.visible=false;
  const hair=[];for(let i=0;i<26;i++){const a=rand(PI*.55,PI*1.45);const st=mk(G.box(.03,rand(.5,.9),.02),M(0x050505,.8),h.head,[Math.sin(a)*.22,-.25,Math.cos(a)*.22]);hair.push(st)}
  const cg=new THREE.PlaneGeometry(1.4,1.6,10,10),cb=cg.attributes.position.array.slice();
  const capeM=M(0x0b0b0e,.95,0,{side:THREE.DoubleSide,alphaMap:ctex(128,128,(g,w,hh)=>{g.fillStyle='#fff';g.fillRect(0,0,w,hh);g.fillStyle='#000';for(let x=0;x<w;x+=8){g.beginPath();g.moveTo(x,hh);g.lineTo(x+4,hh-rand(10,50));g.lineTo(x+8,hh);g.fill()}}),alphaTest:.5});
  const cape=mk(cg,capeM,h.torso,[0,.1,-.3],[.3,0,0]);cape.geometry.translate(0,-.8,0);
  let ahead=true,yaw=PI,speed=26,off=0;
  bk.position.set(0,0,7);
  return{
    boss:bk,rider:true,heroAt:null,
    get cam(){return V(Math.sin(yaw)*-.05,1.55,.1)},get look(){return V(-Math.sin(yaw)*10,1.25,-Math.cos(yaw)*10)},
    aim:()=>h.head.getWorldPosition(V()),hand:()=>h.arm[1].hand.getWorldPosition(V()),
    from:()=>yaw<PI/2?V(0,1.15,-.6):V(0,1.3,.6),
    update(dt,t){
      off+=speed*dt;floor.material.map.offset.y=(off/4.8)%1;lane.material.map.offset.y=(off/10)%1;
      mov.forEach(o=>{o.position.z+=speed*dt;if(o.position.z>24)o.position.z-=124});
      pls.forEach(l=>{l.position.z+=speed*dt;if(l.position.z>12)l.position.z-=48;l.intensity=Math.random()<.01?2:14});
      sc.wheels.forEach(w=>w.rotation.x-=dt*40);me.wheels.forEach(w=>w.rotation.x-=dt*40);
      bk.position.y=Math.sin(t*9)*.02;me.g.position.y=.05+Math.sin(t*11)*.01;
      const a=cape.geometry.attributes.position;for(let i=0;i<a.count;i++){const x=cb[i*3],y=cb[i*3+1]-.8,f=-y/1.6;a.setZ(i,cb[i*3+2]-f*f*.9+Math.sin(t*14+x*4+y*5)*.12*f);a.setY(i,y+f*.3)}a.needsUpdate=true;cape.geometry.computeVertexNormals();
      hair.forEach((s,i)=>s.rotation.x=-.6+Math.sin(t*15+i)*.15);
      gface.visible=!ahead||bk.position.z<0;
      gface.material.emissiveIntensity=ahead?1.5:3+Math.sin(t*20)*1.5;
      if(Math.random()<.25)SP.emit(V(rand(-6,6),rand(0,4),rand(-30,8)),V(0,-.5,speed*.8),new THREE.Color(0x222a33),.6);
      if(!ahead&&Math.random()<.3)SP.emit(h.head.getWorldPosition(tmp).add(V(rand(-.3,.3),0,.3)),V(rand(-.3,.3),rand(0,.5),3),new THREE.Color(0xff2030).multiplyScalar(1.2),.8);
      const fwd=yaw<PI/2;me.g.visible=dash.visible=fwd;
    },
    setAhead(a){if(a===ahead)return;ahead=a;const z0=bk.position.z,z1=a?7:-3.6,y0=yaw,y1=a?PI:0;const side=Math.random()<.5?-2.4:2.4;
      tween(1.1,k=>{const e=ease(k);bk.position.z=z0+(z1-z0)*e;bk.position.x=Math.sin(e*PI)*side;bk.rotation.z=Math.sin(e*PI*2)*.25*(side>0?-1:1);yaw=y0+(y1-y0)*ease(Math.min(1,k*1.3))});},
    attack(){return new Promise(res=>{const p=sc.g.localToWorld(V(0,.3,.9));for(let i=0;i<60;i++)BIG.emit(p,V(rand(-2,2),rand(1,4),(yaw>PI/2?-1:1)*-0+ (bk.position.z>0?-1:1)*rand(6,12)),new THREE.Color(0x9ab8d8).multiplyScalar(1.5),.8,6);setTimeout(()=>{shake=.6;res()},350)})}
  };
}

/* ========== 第 3 關：3D 列印機怪人 ========== */
function stPrinter(){
  scene.background=new THREE.Color(0x0b0c0e);scene.fog=new THREE.FogExp2(0x16181c,.035);
  root.add(new THREE.HemisphereLight(0x8a98a8,0x1a1814,.55));
  const d=new THREE.DirectionalLight(0xc8d8ff,1.3);d.position.set(-6,16,8);shadowOn(d,12);root.add(d);
  const key=new THREE.SpotLight(0xfff2e0,700,32,.55,.6);key.position.set(2,12,9);key.target.position.set(0,3,-1);shadowOn(key,0);root.add(key,key.target);
  const warm=[[-9,2,-4],[9,2,-6]].map(p=>{const l=new THREE.PointLight(0xff7a30,30,16);l.position.set(...p);root.add(l);return l});
  mk(new THREE.PlaneGeometry(80,80),M(0x8a8a86,.55,.2,{map:tex('concrete',[16,16])}),root,[0,0,0],[-PI/2,0,0]);
  const wm=M(0x9a9ea4,.5,.6,{map:tex('metal',[10,3])});mk(new THREE.PlaneGeometry(60,16),wm,root,[0,8,-14]);mk(new THREE.PlaneGeometry(40,16),wm,root,[-14,8,0],[0,PI/2,0]);mk(new THREE.PlaneGeometry(40,16),wm,root,[14,8,0],[0,-PI/2,0]);
  const pipeM=M(0x6a5a4a,.4,.8);[3,5.5,9].forEach((y,i)=>mk(G.cyl(.25+i*.08,.25+i*.08,60,12),pipeM,root,[0,y,-13.4],[0,0,PI/2]));[-10,-6,7,11].forEach(x=>mk(G.cyl(.3,.3,16,12),pipeM,root,[x,8,-13.2]));
  for(let i=0;i<6;i++)mk(G.box(.2,.1,4),glow(0xdfeeff,2.5),root,[-10+i*4,11,-4]);
  const crate=M(0x5a4a30,.8,0,{map:tex('cloth',[1,1])});for(let i=0;i<14;i++){const x=rand(5,12)*(Math.random()<.5?-1:1),z=rand(-12,0);mk(Math.random()<.5?G.box(rand(1,2),rand(1,2),rand(1,2)):G.cyl(.5,.5,1.3,14),Math.random()<.5?crate:M(0x2a4a6a,.5,.5),root,[x,.6,z],[0,rand(0,3),0])}
  const vents=[V(-8,0,-10),V(9,0,-8),V(-12,3,-12)];
  // 機器人
  const rb=grp(root,[0,0,-1]),dm=M(0x6a6e74,.5,.35,{map:tex('metal',[1,1])}),jm=M(0x16181a,.3,.9),acc=M(0x8a6a2a,.4,.8);
  const legs=[-1,1].map(s=>{const hp=grp(rb,[s*.8,3.1,0]);mk(G.sph(.32),jm,hp);mk(G.box(.45,1.3,.5),dm,hp,[0,-.7,0]);mk(G.cyl(.07,.07,1.2),M(0xcccccc,.2,1),hp,[s*.3,-.7,.2]);const kn=grp(hp,[0,-1.45,0]);mk(G.sph(.27),jm,kn);mk(G.box(.38,1.3,.42),dm,kn,[0,-.7,0]);const ft=mk(G.box(.6,.25,.9),jm,kn,[0,-1.45,.15]);[-.2,0,.2].forEach(x=>mk(G.cone(.07,.3,6),jm,ft,[x,-.05,.5],[PI/2,0,0]));return{hp,kn}});
  legs.forEach(l=>{l.hp.rotation.x=-.15;l.kn.rotation.x=.3});
  const pelvis=mk(G.box(2,.6,1.1),dm,rb,[0,3.3,0]);
  const body=grp(rb,[0,4.7,0]);mk(G.box(2.3,2.2,1.9),dm,body);mk(G.box(2.4,.18,2),acc,body,[0,1.12,0]);
  const glass=mk(new THREE.PlaneGeometry(1.7,1.5),new THREE.MeshStandardMaterial({color:0x88aacc,transparent:true,opacity:.1,roughness:.05,metalness:.5,depthWrite:false}),body,[0,.05,1.08]);glass.castShadow=false;
  mk(G.box(1.7,1.5,.04),M(0x08090a,.8),body,[0,.05,.96]);[[-.87,.05,.08,1.6],[.87,.05,.08,1.6]].forEach(([x,y,w,h])=>mk(G.box(w,h,.2),M(0x16181a,.3,.9),body,[x,y,1.0]));
  const pc=ctex(512,256,()=>{});const pmat=new THREE.MeshBasicMaterial({map:pc,transparent:true,toneMapped:false});const plate=mk(new THREE.PlaneGeometry(1.5,.75),pmat,body,[0,-.12,.99]);plate.castShadow=false;
  mk(G.box(1.6,.06,.12),M(0x333,.4,.6),body,[0,-.53,1.02]);
  const gantry=mk(G.box(1.6,.06,.06),M(0xaaaaaa,.3,1),body,[0,.4,1.03]);const noz=mk(G.box(.14,.2,.14),M(0xc49a3c,.3,1),body,[0,.28,1.04]);const tip=mk(G.cone(.03,.08,6),glow(0xff8a2a,5),noz,[0,-.13,0],[PI,0,0]);
  const scr=ctex(256,96,()=>{});const scrM=new THREE.MeshBasicMaterial({map:scr,toneMapped:false});mk(new THREE.PlaneGeometry(.8,.3),scrM,body,[.6,-.88,.96]);
  const eye=mk(G.cyl(.14,.14,.12,16),jm,body,[-.7,.85,.98],[PI/2,0,0]);mk(G.sph(.08),glow(0xff2020,6),eye,[0,.06,0]);
  const headG=grp(body,[0,1.55,0]);mk(G.box(2,.9,1.2),M(0x1a1c1e,.4,.8),headG,[0,0,0]);const spools=[0x1ad0e0,0xe02030,0xf0d020,0x2050e0].map((c,i)=>{const s=mk(G.cyl(.32,.32,.36,24),M(c,.35,.1,{emissive:c,emissiveIntensity:.25}),headG,[-.72+i*.48,.35,.1],[0,0,PI/2]);mk(G.cyl(.1,.1,.38,10),M(0x222),s);return s});
  const arms=[-1,1].map(s=>{const sh=grp(body,[s*1.35,.75,0]);mk(G.sph(.34),jm,sh);mk(G.cyl(.16,.14,1.3,12),dm,sh,[0,-.7,0]);mk(G.cyl(.05,.05,1.1),M(0xcccccc,.2,1),sh,[s*.2,-.7,.15]);const el=grp(sh,[0,-1.4,0]);mk(G.sph(.22),jm,el);mk(G.cyl(.13,.11,1.3,12),dm,el,[0,-.7,0]);const cl=grp(el,[0,-1.45,0]);[0,2.1,4.2].forEach(a=>mk(G.cone(.07,.35,6),jm,cl,[Math.cos(a)*.1,-.1,Math.sin(a)*.1],[PI+Math.sin(a)*.4,0,Math.cos(a)*.4]));return{sh,el,cl}});
  arms[0].sh.rotation.z=-.35;arms[1].sh.rotation.z=.35;arms.forEach(a=>a.el.rotation.x=-.25);
  // 兩個被牽著的人類
  const caps=[0,1].map(i=>{const h=humanoid({cloth:i?0x5e5a40:0x4a4030,pants:0x3a3426,skin:0xb08870,clothMat:M(0xffffff,.95,0,{map:tex('cloth'),color:i?0x6a6448:0x5a4c38})});root.add(h.g);h.g.position.set(i?2.4:-2.4,0,1.6);h.g.rotation.y=i?-.25:.25;kneel(h);
    if(i){mk(G.cyl(.12,.14,.18,12),M(0x3a2a1a,.6),h.head,[0,-.05,.18],[PI/2,0,0]);for(let k=0;k<14;k++)mk(G.box(.04,rand(.4,.6),.03),M(0x3a2414,.9),h.head,[rand(-.18,.18),-.2,-.12+rand(-.05,.05)])}
    else{mk(G.sph(.2,20,14),M(0x6a4a2e,.7,0,{map:tex('leather')}),h.head,[0,.02,.03],[0,0,0],[1.05,1.15,1.05])}
    const eyes=[-1,1].map(s=>{const e=mk(G.sph(.03),glow(0xff2020,6),h.head,[s*.07,.04,.2]);e.visible=false;return e});
    const ring=mk(new THREE.RingGeometry(.6,.75,40),glow(0xff7a1a,3),root,[h.g.position.x,.02,h.g.position.z],[-PI/2,0,0]);ring.visible=false;ring.castShadow=false;
    return{h,eyes,ring,dead:false}});
  const linkG=G.tor(.07,.022,6,12),linkM=M(0x707070,.35,.95);
  const chains=[0,1].map(()=>Array.from({length:16},()=>mk(linkG,linkM,root)));
  let phase=1,printW='',printR=0,debris=[],lunge=[0,0],target=0;
  function drawPrint(){const g=pc.userData.g;g.clearRect(0,0,512,256);g.strokeStyle='rgba(120,200,255,.25)';for(let x=0;x<512;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,256);g.stroke()}
    const w=printW.toUpperCase(),n=w.length;if(!n){pc.needsUpdate=true;return}g.font='bold 110px "Bungee",sans-serif';g.textBaseline='bottom';const tw2=g.measureText(w).width,sc2=Math.min(1,480/tw2);g.save();g.translate(256-tw2*sc2/2,236);g.scale(sc2,sc2);
    const cols=['#1ad0e0','#ff3048','#ffd020','#4a7aff'];let x=0,cx=0;const prog=printR*n;
    for(let i=0;i<n;i++){const cw=g.measureText(w[i]).width;const f=Math.max(0,Math.min(1,prog-i));if(f>0){g.save();g.beginPath();g.rect(x-2,-110*f-6,cw+4,110*f+8);g.clip();g.fillStyle=cols[i%4];g.shadowColor=cols[i%4];g.shadowBlur=10;g.fillText(w[i],x,0);g.restore()}if(f>0&&f<1)cx=x+cw/2;x+=cw}
    g.restore();pc.needsUpdate=true;noz.position.x=((256-tw2*sc2/2+cx*sc2)/512-.5)*1.5;
    const sg=scr.userData.g;sg.fillStyle='#021015';sg.fillRect(0,0,256,96);sg.font='bold 34px "Cinzel",serif';sg.fillStyle='#4af0ff';sg.fillText('PRINT '+Math.round(printR*100)+'%',14,60);scr.needsUpdate=true}
  drawPrint();
  return{
    boss:rb,cam:V(.6,3.4,11.5),look:V(0,3.4,0),heroAt:[-1.5,0,8.4],
    aim:()=>phase===1?body.getWorldPosition(V()):caps[target].h.head.getWorldPosition(V()),
    hand:()=>tip.getWorldPosition(V()),
    update(dt,t){
      if(phase===1){rb.position.y=Math.sin(t*2)*.04;body.rotation.y=Math.sin(t*.6)*.08;spools.forEach((s,i)=>s.rotation.x+=dt*(1+i*.3));gantry.position.y=.4+Math.sin(t*5)*.02;noz.position.y=gantry.position.y-.12;
        if(printR>0&&printR<1&&Math.random()<.5)SP.emit(tip.getWorldPosition(tmp),V(rand(-.3,.3),rand(-.2,.2),rand(.2,.6)),new THREE.Color(0xff9a3a).multiplyScalar(2),.4,3);
        caps.forEach((c,i)=>{const cl=arms[i].cl.getWorldPosition(V()),nk=c.h.neck.getWorldPosition(V());const L=chains[i];L.forEach((l,j)=>{const k=j/(L.length-1);l.position.lerpVectors(cl,nk,k);l.position.y-=Math.sin(k*PI)*(.6-lunge[i]*.5);const nx=V().lerpVectors(cl,nk,Math.min(1,k+.06));nx.y-=Math.sin(Math.min(1,k+.06)*PI)*(.6-lunge[i]*.5);l.lookAt(nx);l.rotateZ(j%2?PI/2:0);l.rotateX(PI/2)})});
        caps.forEach((c,i)=>c.h.torso.rotation.x=.35+Math.sin(t*1.5+i)*.04);
      }else{caps.forEach((c,i)=>{if(!c.dead){c.h.torso.rotation.y=Math.sin(t*2+i)*.15;c.h.g.position.y=Math.abs(Math.sin(t*3+i))*.04}});}
      vents.forEach(v=>{if(Math.random()<.4)SP.emit(v,V(rand(-.3,.3),rand(1,2),rand(-.3,.3)),new THREE.Color(0x404448),2.5,-.2)});
      if(Math.random()<.04){const p=V(rand(-10,10),rand(1,4),-12);BIG.burst(p,20,[0xffd080,0xffffff],4,.6,9)}
      debris=debris.filter(o=>{o.v.y-=12*dt;o.m.position.addScaledVector(o.v,dt);o.m.rotation.x+=o.w.x*dt;o.m.rotation.y+=o.w.y*dt;if(o.m.position.y<.2){o.m.position.y=.2;o.v.multiplyScalar(.4);o.v.y=Math.abs(o.v.y)*.5}o.l-=dt;if(o.l<1)o.m.scale.multiplyScalar(.96);if(o.l<=0){o.m.parent.remove(o.m);return false}return true});
      warm.forEach((l,i)=>l.intensity=30+Math.sin(t*9+i*3)*8);
    },
    print(w,r){printW=w;printR=r;drawPrint()},
    _pc:pc,
    attack(hostage){return new Promise(res=>{
      if(phase===1&&hostage){const i=Math.random()<.5?0:1,c=caps[i].h,z0=c.g.position.z;tween(.25,k=>{c.g.position.z=z0+k*2.2;c.torso.rotation.x=.35+k*.5;lunge[i]=k},()=>{shake=.7;res();tween(.5,k=>{c.g.position.z=z0+2.2*(1-k);c.torso.rotation.x=.85-k*.5;lunge[i]=1-k})})}
      else if(phase===1){const p=tip.getWorldPosition(V());fly(p,playerPos(),[0x1ad0e0,0xff3048,0xffd020],.45,()=>{shake=.45;res()})}
      else{const c=caps[target];const z0=c.h.g.position.z,x0=c.h.g.position.x;tween(.25,k=>{c.h.g.position.z=z0+k*2.6;c.h.g.position.x=x0*(1-k*.5)},()=>{shake=.8;BIG.burst(playerPos(),40,0xff2020,5,.6);res();tween(.4,k=>{c.h.g.position.z=z0+2.6*(1-k);c.h.g.position.x=x0*(.5+k*.5)})})}
    })},
    explode(){return new Promise(res=>{let n=0;const iv=setInterval(()=>{BIG.burst(body.getWorldPosition(V()).add(V(rand(-1.5,1.5),rand(-2,1.5),rand(-.5,.8))),60,[0xffd060,0xff5010,0x1ad0e0,0xffffff],9,1.2,5,2);shake=.8;if(++n>=6){clearInterval(iv);
      const parts=[];rb.traverse(o=>{if(o.isMesh)parts.push(o)});parts.forEach(m=>{root.attach(m);debris.push({m,v:V(rand(-6,6),rand(3,10),rand(-4,6)),w:V(rand(-6,6),rand(-6,6),0),l:rand(2.5,4)})});
      chains.flat().forEach(l=>debris.push({m:l,v:V(rand(-1,1),rand(0,2),rand(-1,1)),w:V(rand(-5,5),0,0),l:3}));
      const fl=new THREE.PointLight(0xffaa50,300,40);fl.position.set(0,4,0);root.add(fl);tween(.8,k=>fl.intensity=300*(1-k),()=>root.remove(fl));setTimeout(res,1200)}},180)})},
    rise(){phase=2;caps.forEach((c,i)=>{const h=c.h;c.eyes.forEach(e=>e.visible=true);const x0=h.g.position.x,x1=i?1.5:-1.5;tween(1.2,k=>{const e=ease(k);h.hips.position.y=.56+e*.44;h.leg.forEach(l=>{l.hp.rotation.x=-.15*(1-e);l.kn.rotation.x=1.7*(1-e)});h.torso.rotation.x=.35*(1-e);h.neck.rotation.x=.35*(1-e)-.15*e;h.arm.forEach((a,j)=>{a.sh.rotation.x=.55*(1-e)-.2*e;a.sh.rotation.z=(j?-1:1)*-.35*e;a.el.rotation.x=-.9*(1-e)-.6*e});h.g.scale.setScalar(1+e*.35);h.g.position.x=x0+(x1-x0)*e;h.g.position.z=1.6+e*.6;c.ring.position.x=h.g.position.x;c.ring.position.z=h.g.position.z})})},
    target(i){target=i;caps.forEach((c,j)=>c.ring.visible=j===i&&!c.dead)},
    hitDuo(i){flashObj(caps[i].h.g);knock(caps[i].h.g,.4)},
    dieDuo(i){const c=caps[i];c.dead=true;c.ring.visible=false;c.eyes.forEach(e=>e.visible=false);BIG.burst(c.h.head.getWorldPosition(V()),60,[0xff2020,0x400000],5,1.2,5);tween(.8,k=>{c.h.g.rotation.x=-ease(k)*PI/2;c.h.g.position.y=ease(k)*.25})},
    get phase(){return phase},
  };
}

/* ========== 第 4 關：生魚片怪人 ========== */
function fishMesh(len=.6,col=0xb8c4cc){const g=grp();mk(G.sph(.5,16,10),M(col,.25,.7),g,[0,0,0],[0,0,0],[len,.32,.18]);mk(G.cone(.15,.25,4),M(col,.3,.6),g,[-len*.55,0,0],[0,0,PI/2],[1,1,.3]);mk(G.sph(.04),M(0x111,.1),g,[len*.36,.05,.07]);return g}
function stFish(){
  scene.background=new THREE.Color(0x0a0b0c);scene.fog=new THREE.Fog(0x1a1612,9,38);
  root.add(new THREE.HemisphereLight(0x8a8070,0x101418,.5));
  const d=new THREE.DirectionalLight(0xffe0c0,.9);d.position.set(4,14,6);shadowOn(d,10);root.add(d);
  mk(new THREE.PlaneGeometry(60,60),M(0xffffff,.18,.25,{map:tex('tile',[20,20])}),root,[0,0,0],[-PI/2,0,0]);
  mk(new THREE.PlaneGeometry(60,20),M(0x3a3430,.9),root,[0,9,-14]);
  const bulbs=[];for(let i=0;i<10;i++){const x=(i%5-2)*4.2,z=i<5?-3:-9;mk(G.cyl(.01,.01,3),M(0x111),root,[x,8.5,z]);const b=mk(G.sph(.13),glow(0xffc070,5),root,[x,7,z]);mk(G.cone(.4,.3,16,true),M(0x2a2a2a,.5,.6,{side:THREE.DoubleSide}),root,[x,7.15,z]);bulbs.push(b);if(i%2===0){const l=new THREE.PointLight(0xffa850,22,11);l.position.set(x,6.7,z);root.add(l)}}
  const tbl=M(0x6a6a6a,.4,.7),sty=M(0xf0f0ea,.9),ice=M(0xe6f2ff,.15,.1,{transparent:true,opacity:.9});
  [-1,1].forEach(s=>{for(let z=-12;z<4;z+=3.2){const t=grp(root,[s*5.4,0,z]);mk(G.box(2.4,.08,2.8),tbl,t,[0,1,0]);[-1,1].forEach(a=>[-1,1].forEach(b2=>mk(G.cyl(.04,.04,1),tbl,t,[a*1.1,.5,b2*1.3])));
    for(let k=0;k<2;k++){const bx=grp(t,[0,1.25,-.7+k*1.4]);mk(G.box(2,.4,1.2),sty,bx);mk(G.box(1.9,.06,1.1),ice,bx,[0,.2,0]);for(let f=0;f<4;f++){const fm=fishMesh(rand(.45,.7),[0xb8c4cc,0xd86a5a,0x8a9aa4][f%3]);fm.position.set(-.7+f*.45,.3,rand(-.2,.2));fm.rotation.set(0,PI/2+rand(-.3,.3),PI/2);bx.add(fm)}}
    mk(G.box(.9,.5,.7),M(Math.random()<.5?0xc02020:0x2050c0,.6),root,[s*4.2,.25,z+1.2])}});
  ['海鮮市場','生魚片','鮮魚直送'].forEach((s,i)=>{const sg=mk(new THREE.PlaneGeometry(3.2,.9),new THREE.MeshStandardMaterial({map:textTex([s],512,144,'900 92px "Noto Serif TC",serif','#c81818','#f2e6d0'),roughness:.8}),root,[(i-1)*6.5,6,-12.5]);sg.castShadow=false});
  // 魚人
  const b=grp(root,[0,0,-.3]),skinM=M(0xffffff,.35,.35,{map:tex('scales',[2,2])}),bootM=M(0x8a8a6a,.3,.1),boneM=M(0xe8e0cc,.6),bloodM=M(0x7a1010,.4);
  const parts=[];const part=(m,pr=5)=>{m.userData.pr=pr;parts.push(m);return m};
  const legs=[-1,1].map(s=>{const hp=grp(b,[s*.38,1.7,0]);part(mk(G.cap(.24,.6),M(0x2a2a30,.9),hp,[0,-.45,0]),2);mk(G.cyl(.05,.05,.8),boneM,hp,[0,-.45,0]);const kn=grp(hp,[0,-.85,0]);part(mk(G.cyl(.25,.22,.85,14),bootM,kn,[0,-.45,0]),1);mk(G.cyl(.04,.04,.8),boneM,kn,[0,-.4,0]);mk(G.box(.2,.1,.35),boneM,kn,[0,-.82,.1]);return{hp,kn}});
  const torso=grp(b,[0,1.75,0]);const tor=part(mk(G.cap(.62,.9,16),skinM,torso,[0,.85,0],[0,0,0],[1.15,1,.85]),9);
  mk(G.cyl(.07,.07,1.9),boneM,torso,[0,.9,-.1]);for(let i=0;i<6;i++)mk(G.tor(.42-i*.02,.025,6,18,PI*1.4),boneM,torso,[0,1.45-i*.16,0],[PI/2,0,PI*.8]);
  const apronG=new THREE.CylinderGeometry(.78,.88,1.6,20,4,true,-1.2,2.4);const apron=part(mk(apronG,M(0xffffff,.8,0,{map:tex('apron'),side:THREE.DoubleSide}),torso,[0,.4,.05]),0);
  const arms=[-1,1].map(s=>{const sh=grp(torso,[s*.85,1.5,0]);part(mk(G.sph(.33),skinM,sh),6);const up=part(mk(G.cap(.22,.6),skinM,sh,[0,-.45,0]));mk(G.cyl(.045,.045,.8),boneM,sh,[0,-.45,0]);const el=grp(sh,[0,-.9,0]);const lo=part(mk(G.cap(.19,.55),M(0x8a7050,.5),el,[0,-.4,0]),3);mk(G.cyl(.04,.04,.75),boneM,el,[0,-.4,0]);const hd=grp(el,[0,-.85,0]);mk(G.sph(.14),M(0x8a7050,.5),hd);return{sh,el,hd}});
  arms[0].sh.rotation.set(-.3,0,-.3);arms[0].el.rotation.set(-1.3,0,0);arms[1].sh.rotation.set(.1,0,.2);arms[1].el.rotation.set(-.4,0,0);
  const cleaver=grp(arms[1].hd,[0,-.1,.1]);mk(G.cyl(.04,.04,.35,8),M(0x3a2010,.6),cleaver,[0,0,0]);mk(G.box(.03,.5,.85),M(0xc8ccd0,.2,1),cleaver,[0,-.12,.45]);mk(G.box(.032,.2,.3),bloodM,cleaver,[0,-.2,.6]);
  const tray=grp(arms[0].hd,[0,.05,.2]);mk(G.box(.8,.05,.5),M(0x7a4a20,.6),tray);for(let i=0;i<5;i++)mk(G.box(.13,.05,.35),M(0xffffff,.4,0,{map:tex('salmon')}),tray,[-.28+i*.14,.05,0],[0,0,.3]);
  // 魚頭
  const head=grp(torso,[0,2.35,.1]);
  mk(G.sph(.75,32,20),skinM,head,[0,.15,0],[0,0,0],[1,.85,1.15]);
  const jaw=grp(head,[0,-.05,.2]);mk(G.sph(.7,28,16,0,PI*2,PI/2,PI/2),skinM,jaw,[0,0,0],[0,0,0],[.95,.6,1.1]);
  mk(G.sph(.58),M(0x4a0a10,.6),head,[0,0,.35],[0,0,0],[.9,.6,.8]);
  for(let i=0;i<14;i++){const a=-PI*.45+i/13*PI*.9;mk(G.cone(.045,.2,6),M(0xf0ead0,.3),head,[Math.sin(a)*.6,.14,.35+Math.cos(a)*.42],[PI,0,0]);mk(G.cone(.04,.17,6),M(0xf0ead0,.3),jaw,[Math.sin(a)*.58,.02,Math.cos(a)*.62])}
  [-1,1].forEach(s=>{const e=mk(G.sph(.17),M(0xd8d060,.1,.1,{emissive:0x403a00}),head,[s*.55,.38,.4]);mk(G.sph(.08),M(0x050505,.05),e,[s*.07,0,.12])});
  const finM=M(0xc87a8a,.5,0,{side:THREE.DoubleSide,transparent:true,opacity:.92});
  const fs=new THREE.Shape();fs.moveTo(0,0);for(let i=0;i<=7;i++){fs.lineTo(i*.17,.55+Math.sin(i)*.15);fs.lineTo(i*.17+.08,.25)}fs.lineTo(1.2,0);
  mk(new THREE.ShapeGeometry(fs),finM,head,[0,.6,.45],[0,PI/2,0]);
  [-1,1].forEach(s=>{const f=mk(new THREE.ShapeGeometry(fs),finM,head,[s*.7,.1,-.1],[0,s*.3,s*-1.2],[.6,.8,1])});
  parts.sort((a,b)=>a.userData.pr-b.userData.pr);
  let fishR=1,removed=0,plate=null,jawT=0;
  function addPlate(wasabi){const p=grp(root);mk(G.cyl(.35,.3,.05,24),M(0xf4f0e8,.25),p);for(let i=0;i<3;i++)mk(G.box(.14,.06,.32),M(0xffffff,.4,0,{map:tex('salmon')}),p,[-.15+i*.15,.05,0],[0,0,.25]);if(wasabi)mk(G.sph(.08),M(0x7ac040,.7),p,[.22,.07,.1],[0,0,0],[1,.6,1]);return p}
  return{
    boss:b,cam:V(.5,2.9,9.3),look:V(0,2.7,0),heroAt:[-1.3,0,6.8],
    aim:()=>head.getWorldPosition(V()),hand:()=>cleaver.getWorldPosition(V()),
    update(dt,t){b.position.y=Math.sin(t*2.2)*.04;torso.rotation.y=Math.sin(t*.9)*.1;jawT+=dt;jaw.rotation.x=.25+Math.sin(jawT*4)*.15;head.rotation.z=Math.sin(t*1.3)*.06;
      bulbs.forEach((bb,i)=>bb.position.x+=Math.sin(t*1.5+i)*.0015);
      if(Math.random()<.3)SP.emit(V(rand(-6,6),1.6,rand(-12,2)),V(rand(-.1,.1),rand(.5,1),0),new THREE.Color(0x303030),2,-.15);
      if(plate){const c=cam.position,f=V();cam.getWorldDirection(f);const tgt=c.clone().addScaledVector(f,3).add(V(.5,-.55,0));plate.position.lerp(tgt,Math.min(1,dt*6));plate.scale.setScalar(.7);plate.rotation.y+=dt;}
    },
    serve(w){if(plate)root.remove(plate);plate=addPlate(w);plate.position.copy(tray.getWorldPosition(V()))},
    eat(){if(!plate)return;BIG.burst(plate.position,30,[0xff8a6a,0xffffff],2,.6,0);root.remove(plate);plate=null},
    dropPlate(){if(!plate)return;const p=plate;plate=null;const v=V(0,0,0);tween(.6,k=>{v.y-=.02;p.position.add(v);p.rotation.x+=.1},()=>root.remove(p))},
    setHP(r){const want=Math.round((1-r)*parts.length);while(removed<want&&removed<parts.length){const m=parts[removed++];const wp=m.getWorldPosition(V());BIG.burst(wp,50,[0xc01010,0xff4040,0xf27a52],4,1,7,1);root.attach(m);const v=V(rand(-2,2),rand(1,4),rand(1,3));tween(1.4,k=>{v.y-=.25;m.position.addScaledVector(v,.016);m.rotation.x+=.08;if(m.position.y<.1)m.position.y=.1;if(k>.7)m.scale.multiplyScalar(.95)},()=>root.remove(m))}},
    selfCut(){const s=arms[1].sh;tween(.3,k=>{s.rotation.x=.1-Math.sin(k*PI)*1.6;s.rotation.z=.2+Math.sin(k*PI)*.9})},
    attack(slash){return new Promise(res=>{const s=arms[1].sh,z0=b.position.z;tween(.3,k=>{s.rotation.x=.1-ease(k)*2.8;b.position.z=z0+ease(k)*(slash?2.5:1)},()=>tween(.15,k=>{s.rotation.x=-2.7+k*3.2},()=>{if(slash){const arc=mk(G.tor(1.3,.06,6,40,PI*1.1),glow(0xff3030,4),root);const c=cam.position,f=V();cam.getWorldDirection(f);arc.position.copy(c).addScaledVector(f,2.2);arc.lookAt(c);arc.rotation.z=-.6;tween(.4,k=>{arc.scale.setScalar(1+k*.5);arc.material.color.setRGB(4*(1-k),.4*(1-k),.4*(1-k))},()=>root.remove(arc));BIG.burst(playerPos(),80,[0xff2020,0x800000],6,1,6)}shake=slash?1:.5;res();tween(.5,k=>{b.position.z=z0+(slash?2.5:1)*(1-k);s.rotation.x=.5-k*.4})}))})},
  };
}

/* ========== 第 5 關：垃圾桶聖誕老怪人 ========== */
function stSanta(){
  scene.background=new THREE.Color(0x05060a);scene.fog=new THREE.FogExp2(0x0c0e16,.05);
  root.add(new THREE.HemisphereLight(0x5a6a90,0x1a1a22,.45));
  mk(new THREE.PlaneGeometry(40,60),M(0xffffff,.85,0,{map:tex('snow',[8,12])}),root,[0,0,-10],[-PI/2,0,0]);
  const bm=M(0xffffff,.9,0,{map:tex('brick',[10,4])});[-1,1].forEach(s=>{mk(G.box(1,9,50),bm,root,[s*6,4.5,-12]);for(let z=-30;z<6;z+=5){mk(G.box(.12,1.4,1.1),Math.random()<.4?glow(0xffb060,1.2):M(0x101418,.1,.6),root,[s*5.44,rand(3,6),z]);if(Math.random()<.5)mk(G.box(.1,2.4,2.4),M(0x5a5e64,.4,.7,{map:tex('galv',[6,1])}),root,[s*5.46,1.2,z+2.5])}
    for(let i=0;i<5;i++)mk(G.sph(rand(.5,1.2),12,8),M(0xdfe6f0,.9),root,[s*5,0,rand(-20,4)],[0,0,0],[1,.35,1.6])});
  const neon=mk(new THREE.PlaneGeometry(3,1),new THREE.MeshBasicMaterial({map:textTex(['聖誕快樂'],512,160,'900 100px "Noto Serif TC",serif','#ff3aa0'),transparent:true,toneMapped:false}),root,[-5.4,5.5,-3],[0,PI/2,0]);
  const nl=new THREE.PointLight(0xff3aa0,25,10);nl.position.set(-4.5,5.5,-3);root.add(nl);
  const open=mk(new THREE.PlaneGeometry(1.6,.6),new THREE.MeshBasicMaterial({map:textTex(['OPEN'],256,96,'bold 70px "Cinzel",serif','#3aff8a'),transparent:true,toneMapped:false}),root,[5.4,3.2,-6],[0,-PI/2,0]);
  const pole=grp(root,[3.6,0,-5]);mk(G.cyl(.08,.12,6.5,10),M(0x1a1c20,.5,.7),pole,[0,3.25,0]);mk(G.cyl(.05,.05,1.6),M(0x1a1c20,.5,.7),pole,[-.7,6.4,0],[0,0,PI/2]);mk(G.sph(.18),glow(0xdfe8ff,2.2),pole,[-1.4,6.2,0]);
  const lamp=new THREE.SpotLight(0xcfe0ff,120,22,.8,.5);lamp.position.set(2.2,6.1,-5);lamp.target.position.set(.5,0,-1);shadowOn(lamp,0);root.add(lamp,lamp.target);
  const bulbs=[];for(let i=0;i<24;i++){const k=i/23;const b2=mk(G.sph(.06),glow([0xff3030,0x30ff60,0xffd030,0x3080ff][i%4],4),root,[-5.4,6.8-Math.sin(k*PI)*.8,-14+k*14]);bulbs.push(b2)}
  for(let i=0;i<7;i++)mk(G.sph(rand(.35,.6),14,10),M(0x08080a,.15,.3),root,[rand(3,5)*(i%2?1:-1),.3,rand(-10,1)],[0,0,0],[1,.75,1]);
  for(let i=0;i<8;i++)mk(G.box(rand(.2,.4),.02,rand(.2,.3)),M([0xc02020,0x20a040,0xd0a020][i%3],.6),root,[rand(-4,4),.02,rand(-6,3)],[0,rand(0,3),0]);
  // 雪
  const SN=low?700:1500,sp=new Float32Array(SN*3);for(let i=0;i<SN;i++){sp[i*3]=rand(-12,12);sp[i*3+1]=rand(0,14);sp[i*3+2]=rand(-25,10)}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));const snow=new THREE.Points(sg,new THREE.PointsMaterial({size:.08,map:tex('soft'),transparent:true,depthWrite:false,color:0xdde6ff}));root.add(snow);
  // 聖誕老怪人
  const fill=new THREE.SpotLight(0xffd8b0,90,20,.5,.7);fill.position.set(1.5,4,6);fill.target.position.set(0,1.8,0);root.add(fill,fill.target);
  const b=grp(root,[0,0,0]),red=M(0xb01c22,.8,0,{map:tex('cloth',[2,2])}),fur=M(0xe8e2d8,1),blk=M(0x111,.4,.2);
  [-1,1].forEach(s=>{mk(G.cap(.2,.6),red,b,[s*.3,.75,0]);mk(G.cyl(.2,.22,.45,14),blk,b,[s*.3,.25,.05]);mk(G.box(.28,.15,.45),blk,b,[s*.3,.07,.12])});
  const torso=grp(b,[0,1.15,0]);torso.rotation.x=.35;
  mk(G.cap(.55,.7,16),red,torso,[0,.6,0],[0,0,0],[1.1,1,.9]);mk(G.tor(.6,.12,8,24),fur,torso,[0,.05,0],[PI/2,0,0]);mk(G.tor(.62,.07,6,24),blk,torso,[0,.45,0],[PI/2,0,0]);mk(G.box(.22,.18,.06),M(0xd4a640,.25,1),torso,[0,.45,.62]);
  mk(G.cyl(.08,.1,.7,8),fur,torso,[0,.9,.5],[.2,0,0]);
  // 頭
  const head=grp(torso,[0,1.55,.1]);head.rotation.x=-.3;mk(G.sph(.32),M(0xcf9a80,.6),head,[0,0,0],[0,0,0],[1,1.1,1]);
  const {map,emi}=faceTex('santa');mk(faceCap(.325),new THREE.MeshStandardMaterial({map,roughness:.6,emissive:0x000000}),head,[0,0,0],[0,0,0],[1,1.1,1]);
  const beard=mk(G.cone(.38,.9,16),fur,head,[0,-.45,.16],[PI-.25,0,0]);for(let i=0;i<22;i++)mk(G.sph(rand(.07,.13),8,6),fur,head,[rand(-.3,.3),rand(-.75,-.1),rand(.12,.32)]);
  mk(G.cap(.06,.3),fur,head,[-.12,-.1,.3],[0,0,1.3]);mk(G.cap(.06,.3),fur,head,[.12,-.1,.3],[0,0,-1.3]);
  const hat=grp(head,[0,.3,-.02]);mk(G.tor(.32,.09,8,24),fur,hat,[0,0,0],[PI/2,0,0]);const h1=mk(G.cone(.3,.7,16),red,hat,[0,.32,-.05],[-.4,0,0]);const pom=mk(G.sph(.12),fur,hat,[0,.55,-.45]);
  // 背後垃圾桶
  const can=grp(torso,[0,.75,-.75],[-.35,0,0]);mk(G.cyl(.55,.48,1.4,24,true),M(0xffffff,.45,.8,{map:tex('galv',[4,1]),side:THREE.DoubleSide}),can);mk(G.cyl(.47,.47,.02,24),M(0x5a5a5a),can,[0,-.68,0]);
  const lid=mk(G.cyl(.6,.6,.08,24),M(0xffffff,.45,.8,{map:tex('galv',[4,1])}),can,[.15,.85,-.35],[-.9,0,.2]);
  const gm=[0xb01818,0x188040,0xd4a030,0x2050b0,0x8a2090];
  for(let i=0;i<7;i++){const s=rand(.25,.4);const gb=mk(G.box(s,s,s),M(gm[i%5],.5,.1,{map:tex('ribbon')}),can,[rand(-.3,.3),.55+rand(0,.4),rand(-.3,.3)],[rand(0,1),rand(0,1),rand(0,1)])}
  const linkG=G.tor(.06,.02,6,10),linkM=M(0x707070,.35,.95);for(let i=0;i<20;i++){const a=i/20*PI*2;const l=mk(linkG,linkM,can,[Math.cos(a)*.56,.1+Math.sin(a*2)*.05,Math.sin(a)*.56],[0,-a,PI/2*(i%2)])}
  // 手抱禮物
  const arms=[-1,1].map(s=>{const sh=grp(torso,[s*.65,1.05,0]);mk(G.cap(.17,.55),red,sh,[0,-.38,0]);const el=grp(sh,[0,-.8,0]);mk(G.cap(.15,.5),red,el,[0,-.32,0]);mk(G.tor(.16,.06,6,16),fur,el,[0,-.62,0],[PI/2,0,0]);mk(G.sph(.12),M(0x1a1410,.6),el,[0,-.72,0]);return{sh,el}});
  arms.forEach((a,i)=>{a.sh.rotation.set(-.9,0,(i?-1:1)*-.35);a.el.rotation.set(-.9,0,(i?-1:1)*-.3)});
  const stack=grp(torso,[0,.6,.95]);const gifts=[];for(let i=0;i<12;i++){const s=rand(.24,.32);const gb=mk(G.box(s,s*.8,s),M(gm[i%5],.5,.1,{map:tex('ribbon')}),stack,[((i%3)-1)*.3+rand(-.03,.03),Math.floor(i/3)*.26-.2,rand(-.05,.05)],[0,rand(-.3,.3),rand(-.1,.1)]);gifts.push(gb)}
  b.scale.setScalar(1.3);let shown=12,phase=1;
  const reye=[-1,1].map(x=>{const e=mk(G.sph(.045),glow(0xff2020,6),head,[x*.1,.06,.3]);e.visible=false;return e});const rl=new THREE.PointLight(0xff2020,0,6);rl.position.set(0,2.5,1);b.add(rl);
  function rage(){return new Promise(res=>{phase=2;gifts.forEach(g=>g.visible=true);shown=12;reye.forEach(e=>e.visible=true);
    let i=0;const next=()=>{if(i>=gifts.length){lift();return}const gb=gifts[i++];const from=gb.getWorldPosition(V()),to=can.getWorldPosition(V()).add(V(0,.9,0));gb.visible=false;const fly2=mk(gb.geometry,gb.material,root,from.toArray());const mid=from.clone().lerp(to,.5);mid.y+=1.4;
      tween(.28,k=>{fly2.position.set(0,0,0).addScaledVector(from,(1-k)**2).addScaledVector(mid,2*k*(1-k)).addScaledVector(to,k*k);fly2.rotation.x+=.3},()=>{root.remove(fly2);SP.burst(to,12,[0xffd030,0xffffff],2,.5,2)});setTimeout(next,110)};
    const lift=()=>{const p0=can.position.clone(),r0=can.rotation.x;tween(.9,k=>{const e=ease(k);can.position.set(0,p0.y+(2.6-p0.y)*e,p0.z+(.25-p0.z)*e);can.rotation.x=r0+(PI*.92-r0)*e;arms.forEach(a=>{a.sh.rotation.x=-.9-e*2.1;a.el.rotation.x=-.9+e*.7});rl.intensity=e*25},()=>{shake=.6;res()})};
    shake=.4;next()})}
  return{
    boss:b,cam:V(.5,2.8,8.2),look:V(0,2.3,0),heroAt:[-1.25,0,5.8],
    aim:()=>phase===2?head.getWorldPosition(V()):stack.getWorldPosition(V()).add(V(0,.3,0)),hand:()=>can.getWorldPosition(V()),rage,
    update(dt,t){b.position.y=Math.sin(t*2)*.03;torso.rotation.z=Math.sin(t*1.1)*.06;head.rotation.y=Math.sin(t*.8)*.25+(Math.random()<.01?rand(-.3,.3):0);pom.position.y=.55+Math.sin(t*3)*.03;
      const a=snow.geometry.attributes.position;for(let i=0;i<SN;i++){let y=a.getY(i)-dt*rand(.6,1.2);if(y<0)y=14;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(t+i)*.004)}a.needsUpdate=true;
      bulbs.forEach((x,i)=>x.visible=Math.sin(t*3+i)>-.6);neon.material.opacity=Math.random()<.02?.3:1;nl.intensity=neon.material.opacity*25;
      if(Math.random()<.15)SP.emit(head.getWorldPosition(tmp).add(V(0,-.2,.4)),V(rand(-.1,.1),.3,.4),new THREE.Color(0x667080),1.2,-.1);
    },
    setGifts(n){n=Math.max(0,Math.min(12,n));while(shown>n){const gb=gifts[--shown];const p=gb.getWorldPosition(V());gb.visible=false;BIG.burst(p,70,[0xff3030,0x30ff60,0xffd030,0x3080ff,0xffffff],6,1.2,5,2);const fl=new THREE.PointLight(0xffc060,60,8);fl.position.copy(p);root.add(fl);tween(.4,k=>fl.intensity=60*(1-k),()=>root.remove(fl))}while(shown<n)gifts[shown++].visible=true},
    attack(){if(phase===2)return new Promise(res=>{const z0=b.position.z,cp=can.position.clone(),cr=can.rotation.x;tween(.3,k=>{b.position.z=z0+ease(k)*2.2;can.position.y=cp.y+ease(k)*.5},()=>tween(.16,k=>{can.position.set(0,cp.y+.5-k*1.6,cp.z+k*1.6);can.rotation.x=cr+k*.9;arms.forEach(a=>a.sh.rotation.x=-3+k*1.6)},()=>{const p=playerPos();BIG.burst(p,110,[0xb0b4b8,0xffd030,0xff3030,0xffffff],8,1.1,6,2);shake=1.1;res();tween(.55,k=>{b.position.z=z0+2.2*(1-k);can.position.set(0,cp.y-1.1+k*1.1,cp.z+1.6*(1-k));can.rotation.x=cr+.9*(1-k);arms.forEach(a=>a.sh.rotation.x=-1.4-k*1.6)})}))});
      return new Promise(res=>{const s=arms[1].sh;tween(.25,k=>s.rotation.x=-.9-k*1.6,()=>{const from=can.getWorldPosition(V()).add(V(0,1,0));const gb=mk(G.box(.35,.3,.35),M(gm[Math.floor(Math.random()*5)],.5,.1,{map:tex('ribbon')}),root,from.toArray());const to=playerPos();const mid=from.clone().lerp(to,.5);mid.y+=2.5;
      tween(.55,k=>{gb.position.set(0,0,0).addScaledVector(from,(1-k)**2).addScaledVector(mid,2*k*(1-k)).addScaledVector(to,k*k);gb.rotation.x+=.2;gb.rotation.y+=.15},()=>{root.remove(gb);BIG.burst(to,90,[0xff3030,0x30ff60,0xffd030,0xffffff],7,1.1,5,2);shake=.8;res()});tween(.4,k=>s.rotation.x=-2.5+k*1.6)})})}
  };
}

/* ---------- 共用特效 ---------- */
function shadowOn(l,s){if(low)return;l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0005;if(s){const c=l.shadow.camera;c.left=c.bottom=-s;c.right=c.top=s;c.near=1;c.far=50}}
function playerPos(){if(W.rider)return cam.position.clone().add(cam.getWorldDirection(V()).multiplyScalar(1.2));return hero?hero.position.clone().add(V(0,1.4,0)):cam.position.clone()}
function heroFrom(){if(W.from)return W.from();return hero.userData.gem.getWorldPosition(V())}
function fly(from,to,col,dur,done,size=.16){const c=new THREE.Color([].concat(col)[0]);const orb=mk(G.sph(size,16,12),glow(c,5),root,from.toArray());orb.castShadow=false;const l=new THREE.PointLight(c,14,7);orb.add(l);const mid=from.clone().lerp(to,.5);mid.y+=1.2;const cols=[].concat(col);
  tween(dur,k=>{orb.position.set(0,0,0).addScaledVector(from,(1-k)**2).addScaledVector(mid,2*k*(1-k)).addScaledVector(to,k*k);for(let j=0;j<4;j++)SP.emit(orb.position,V(rand(-.4,.4),rand(-.4,.4),rand(-.4,.4)),new THREE.Color(cols[j%cols.length]).multiplyScalar(2.5),.45)},()=>{root.remove(orb);BIG.burst(to,50,cols.concat(0xffffff),5,.8,3);done&&done()})}

/* ---------- 對外 API ---------- */
/* ========== 最終關：橋下的乞丐 ========== */
function stBeggar(){
  scene.background=new THREE.Color(0x06070b);scene.fog=new THREE.FogExp2(0x0b0c12,.045);
  root.add(new THREE.HemisphereLight(0x5a6480,0x14100c,.5));
  const key=new THREE.SpotLight(0xffe0c0,160,24,.6,.6);key.position.set(1,6,6);key.target.position.set(0,1.5,0);root.add(key,key.target);
  mk(new THREE.PlaneGeometry(60,60),M(0x6a6a66,.35,.2,{map:tex('concrete',[14,14])}),root,[0,0,-6],[-PI/2,0,0]);
  const cm=M(0x8a8a84,.8,0,{map:tex('concrete',[2,6])});mk(G.box(40,1.4,9),cm,root,[0,7.2,-4]);[-7,7].forEach(x=>[-8,0].forEach(z=>mk(G.box(1.4,7,1.4),cm,root,[x,3.5,z])));
  mk(new THREE.PlaneGeometry(60,12),new THREE.MeshBasicMaterial({map:ctex(512,128,(g,w,h)=>{g.fillStyle='#05060a';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){g.fillStyle=['#ffd27a','#ff9a4a','#9ad0ff','#ffffff'][i%4];g.globalAlpha=Math.random()*.8+.2;const x=Math.random()*w,y=h*.45+Math.random()*h*.45;g.fillRect(x,y,rand(1,3),rand(1,3))}}),fog:false}),root,[0,3,-26]);
  const barrel=grp(root,[2.6,0,-1.2]);mk(G.cyl(.45,.42,1.1,18),M(0x5a3a22,.6,.6,{map:tex('metal')}),barrel,[0,.55,0]);const fire=new THREE.PointLight(0xff7a2a,45,14);fire.position.set(0,1.6,0);barrel.add(fire);
  const box=M(0x9a7a4a,.9,0,{map:tex('cloth',[1,1])});[[-3,-2],[-3.6,-1],[3.8,-3],[-2.4,-3.5]].forEach(([x,z])=>mk(G.box(rand(.6,1.1),rand(.4,.8),rand(.6,1)),box,root,[x,.3,z],[0,rand(0,3),0]));
  mk(new THREE.PlaneGeometry(1.1,.7),new THREE.MeshStandardMaterial({map:textTex(['求救濟','HELP ME'],256,160,'900 52px "Noto Serif TC",serif','#2a1a0a','#c8a878'),roughness:.9}),root,[-1.6,.5,.6],[-.3,.5,0]);
  const h=humanoid({skin:0xb08a70,clothMat:M(0xffffff,.95,0,{map:tex('cloth'),color:0x6a5236}),pants:0x3a3226,boots:0x2a2018,s:1.35});root.add(h.g);
  h.torso.rotation.x=.25;h.neck.rotation.x=-.1;
  mk(G.cyl(.38,.42,.9,16,true),M(0x5a4a30,.95,0,{side:THREE.DoubleSide,map:tex('cloth')}),h.hips,[0,-.25,0]);
  mk(new THREE.SphereGeometry(.21,16,10,0,PI*2,0,PI/2),M(0x2a4a3a,.95),h.head,[0,.05,0]);
  mk(G.cone(.17,.35,12),M(0x8a8a88,1),h.head,[0,-.22,.1],[PI-.2,0,0]);
  const eyes=[-1,1].map(x=>{const e=mk(G.sph(.03),glow(0xff2020,6),h.head,[x*.07,.03,.19]);e.visible=false;return e});
  h.arm[0].sh.rotation.set(-.9,0,.2);h.arm[0].el.rotation.x=-.6;h.arm[1].sh.rotation.set(-.7,0,-.2);h.arm[1].el.rotation.x=-.8;
  const bowl=mk(G.cyl(.16,.1,.1,16,true),M(0xaaaaaa,.3,.9,{side:THREE.DoubleSide}),h.arm[0].hand,[0,-.04,.08]);
  const wallet=grp(h.arm[1].hand,[0,-.05,.08]);mk(G.box(.2,.14,.02),M(0x4a2a1a,.6),wallet,[-.1,0,0],[0,.4,0]);mk(G.box(.2,.14,.02),M(0x4a2a1a,.6),wallet,[.1,0,0],[0,-.4,0]);
  const party=grp(h.head,[0,.2,0]);party.visible=false;mk(G.cone(.14,.4,14),M(0xff3a8a,.5,0,{map:tex('ribbon')}),party,[0,.18,0]);mk(G.sph(.06),glow(0xffd030,2),party,[0,.4,0]);
  let mood=0;
  return{
    boss:h.g,cam:V(.5,2.6,8.4),look:V(0,2,0),heroAt:[-1.3,0,5.8],
    aim:()=>h.head.getWorldPosition(V()),hand:()=>bowl.getWorldPosition(V()),
    update(dt,t){h.torso.rotation.z=Math.sin(t*1.3)*.05;h.neck.rotation.y=Math.sin(t*.7)*.3;h.g.position.y=mood===1?Math.abs(Math.sin(t*4))*.15:0;
      fire.intensity=40+Math.sin(t*13)*8+Math.random()*6;
      if(Math.random()<.8)SP.emit(barrel.position.clone().add(V(rand(-.3,.3),1.1,rand(-.3,.3))),V(rand(-.2,.2),rand(1,2.4),rand(-.2,.2)),new THREE.Color(0xff7a20).multiplyScalar(2.5),rand(.5,1.1),-.3);
      if(Math.random()<.4)SP.emit(V(rand(-8,8),rand(4,6.4),rand(-8,4)),V(0,-6,0),new THREE.Color(0x334455),.8);
      if(mood===1&&Math.random()<.25)BIG.emit(V(rand(-3,3),5,rand(-2,2)),V(rand(-.5,.5),-1.5,rand(-.5,.5)),new THREE.Color([0xff3a8a,0xffd030,0x3aff8a,0x3a8aff][Math.floor(Math.random()*4)]).multiplyScalar(2),3,.3);
      if(mood===2&&Math.random()<.5)SP.emit(h.g.position.clone().add(V(rand(-.8,.8),rand(0,2.5),rand(-.5,.5))),V(0,rand(.5,1.2),0),new THREE.Color(0x6a2aff),1.2,-.2);
    },
    happy(){mood=1;party.visible=true;BIG.burst(h.head.getWorldPosition(V()),120,[0xff3a8a,0xffd030,0x3aff8a,0x3a8aff],6,1.6,3,3)},
    angry(){mood=2;eyes.forEach(e=>e.visible=true);h.torso.rotation.x=.45;BIG.burst(h.head.getWorldPosition(V()),80,[0x6a2aff,0x200040],5,1.2,1,2);shake=.6},
    coin(){const from=bowl.getWorldPosition(V()),to=playerPos();const c=mk(G.cyl(.09,.09,.02,16),M(0xffd030,.2,1,{emissive:0x664400}),root,from.toArray());const mid=from.clone().lerp(to,.5);mid.y+=1.6;tween(.6,k=>{c.position.set(0,0,0).addScaledVector(from,(1-k)**2).addScaledVector(mid,2*k*(1-k)).addScaledVector(to,k*k);c.rotation.x+=.4},()=>{root.remove(c);SP.burst(to,20,[0xffd030,0xffffff],2,.6,2)})},
    attack(){return new Promise(res=>{const z0=h.g.position.z,s=h.arm[1].sh,d=mood===2?2.6:1.4;tween(.28,k=>{h.g.position.z=z0+ease(k)*d;s.rotation.x=-.7-ease(k)*2},()=>tween(.14,k=>s.rotation.x=-2.7+k*2.6,()=>{if(mood===1)BIG.burst(playerPos(),60,[0xffd030,0xff3a8a,0xffffff],4,.8,3,1);else BIG.burst(playerPos(),80,[0x6a2aff,0xff2020,0xffffff],6,1,5,1);shake=mood===2?1:.4;res();tween(.5,k=>{h.g.position.z=z0+d*(1-k);s.rotation.x=-.1-k*.6})}))})},
  };
}

const BUILD={meteor:stMeteor,rider:stRider,printer:stPrinter,fish:stFish,santa:stSanta,beggar:stBeggar};
export const S3={
  async init(canvas){
    R=new THREE.WebGLRenderer({canvas,antialias:!low,powerPreference:'high-performance'});
    R.setPixelRatio(Math.min(devicePixelRatio,low?1.25:1.75));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=!low;R.shadowMap.type=THREE.PCFSoftShadowMap;
    scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(50,1,.1,200);
    const pm=new THREE.PMREMGenerator(R);envTex=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environment=envTex;
    SP=new Sparks(low?1500:3000,.12);BIG=new Sparks(low?1500:3000,.2);scene.add(SP.mesh,BIG.mesh);
    comp=new EffectComposer(R);comp.addPass(new RenderPass(scene,cam));const bl=new UnrealBloomPass(new THREE.Vector2(512,512),.75,.55,.82);comp.addPass(bl);comp.addPass(new OutputPass());
    const rs=()=>{const w=innerWidth,h=innerHeight;R.setSize(w,h,false);comp.setSize(w,h);cam.aspect=w/h;cam.fov=w/h<.75?58:46;if(cam.view)cam.setViewOffset(w,h,0,(inset.b-inset.t)/2*h,w,h);cam.updateProjectionMatrix()};addEventListener('resize',rs);rs();
    R.setAnimationLoop(loop);
  },
  stage(id,m='menu'){
    if(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose()});scene.remove(root)}
    tw.length=0;SP.clear();BIG.clear();shake=0;mode=m;
    root=new THREE.Group();scene.add(root);W=BUILD[id]();
    hero=null;if(W.heroAt&&m==='battle'){hero=makeHero();hero.position.set(...W.heroAt);hero.rotation.y=Math.atan2(-W.heroAt[0],-W.heroAt[2]);root.add(hero)}
  },
  get W(){return W},
  inset(t,b){inset={t,b}},
  cast(color=0x66d9ff,big=1){return new Promise(res=>{
    if(hero){const a=hero.userData.arm;tween(.18,k=>a.rotation.x=ease(k)*1.1,()=>tween(.35,k=>a.rotation.x=1.1*(1-k)))}
    heroTint(color);setTimeout(()=>fly(heroFrom(),W.aim(),[color,0xffffff],.38,()=>{res()},.12+.06*big),hero?120:0);
  })},
  reflect(){return new Promise(res=>{fly(heroFrom(),W.aim(),[0x66d9ff],.35,()=>fly(W.aim(),playerPos(),[0xff2030,0x800010],.35,()=>{shake=.9;res()}))})},
  bossHit(){const o=W.boss;flashObj(o);knock(o);shake=Math.max(shake,.25)},
  attack(...a){return W.attack?W.attack(...a):Promise.resolve()},
  bossDie(){const o=W.boss;const p=W.aim();let n=0;const iv=setInterval(()=>{BIG.burst(p.clone().add(V(rand(-1,1),rand(-2,.5),rand(-.5,.5))),60,[0xffffff,0xffa040,0xff3030,0x9a7aff],6,1.2,2,1);if(++n>6)clearInterval(iv)},120);
    tween(1.6,k=>{o.rotation.x=-ease(k)*.5;o.position.y=-ease(k)*1.5;o.scale.setScalar(1-ease(k)*.3)},()=>{o.visible=false;BIG.burst(p,150,[0xffffff,0xffd060],9,1.5,1,2)});shake=1},
  playerDie(){shake=1;mode='dead'},
  shake(v){shake=Math.max(shake,v)},
  screen(v){const p=v.clone().project(cam);return{x:(p.x+1)/2*innerWidth,y:(1-p.y)/2*innerHeight}},
  bossScreen(){return W?this.screen(W.aim()):{x:innerWidth/2,y:innerHeight/3}},
  playerScreen(){return W?this.screen(playerPos()):{x:innerWidth/2,y:innerHeight*.7}},
  burstAtBoss(cols,n=60){BIG.burst(W.aim(),n,cols,5,1,3,1)},
  heal(){if(hero)BIG.burst(hero.position.clone().add(V(0,1,0)),60,[0x40ff90,0xffffff],3,1,-2,1)},
  shield(on){if(!hero)return;if(on&&!hero.userData.sh){const s=mk(G.sph(1.1,24,16),new THREE.MeshBasicMaterial({color:new THREE.Color(0x66b8ff).multiplyScalar(1.5),transparent:true,opacity:.18,depthWrite:false,toneMapped:false}),hero,[0,1,0]);s.castShadow=false;hero.userData.sh=s}else if(!on&&hero.userData.sh){BIG.burst(hero.userData.sh.getWorldPosition(V()),80,[0x66b8ff,0xffffff],5,.8,2);hero.remove(hero.userData.sh);hero.userData.sh=null}},
};
function loop(){
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  for(let i=tw.length-1;i>=0;i--){const o=tw[i];if(!o)continue;o.t+=dt;const k=Math.min(1,o.t/o.d);o.f(k);if(k>=1){tw.splice(i,1);o.done&&o.done()}}
  if(W){W.update(dt,t);hero&&hero.userData.update(dt,t);
    let p,l;
    if(mode==='menu'&&!W.rider){const a=t*.12;const c=W.look;const r=W.cam.distanceTo(c)*.95;p=V(c.x+Math.sin(a)*r,W.cam.y+.4+Math.sin(t*.3)*.3,c.z+Math.cos(a)*r);l=c}
    else{p=W.cam.clone();l=W.look.clone();if(!W.rider){p.x+=Math.sin(t*.5)*.12;p.y+=Math.sin(t*.7)*.06}}
    const f=1-inset.t-inset.b,dk=Math.min(1.7,Math.max(1,(innerWidth<innerHeight?.72:.6)/f));if(!W.rider)p.sub(l).multiplyScalar(dk).add(l);
    if(mode==='dead'){p.y-=1;l.y-=2.5}
    if(shake>.001){p.add(V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(shake*.25));shake*=Math.pow(.015,dt)}
    cam.position.lerp(p,mode==='menu'?.05:.25);cam.lookAt(l);
  }
  SP.update(dt);BIG.update(dt);
  const oy=(inset.b-inset.t)/2*innerHeight;if(Math.abs((cam.view?.offsetY||0)-oy)>.5){cam.setViewOffset(innerWidth,innerHeight,0,oy,innerWidth,innerHeight)}
  comp.render();
}
