/* 温室の3D表示。部屋は最初、何も置かれていない。
   createRoom(canvas) が、並べる・選ぶ・動かす・写真をとる、の道具を返す。描くのは変化があったときだけ。 */
import * as THREE from './lib/three.module.min.js';
import {makePlant,hardEdges,leavesReady,retryLeaves,rng} from './plants.js';
import {VIEWS,sunDir,makeView} from './view.js';
import {makePot,shiny} from './pots.js';
import {photoMat,texReady,leafBusy,onLeaf,retryPots} from './tex.js';
import {makeSun,mistTexture} from './soft.js';
import {makeBell,HITS} from './bell.js';
import {makeMochi} from './mochi.js';
const {sin,cos,PI,min,max,abs,sqrt,pow,hypot,floor,round}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;

/* 部屋の寸法（メートル）。奥行きは手前のカメラの後ろまで続く */
const HW=2.4,ZB=-2,ZF=6.4,EAVE=2.2,RIDGE=3.2,BASE=.5,TOP=.545,LD=.3,DOOR=.8,TIES=[-1.3,-.1,1.1];
const FX=HW-LD-.03,FZ0=ZB+LD+.03,FZ1=2.15;
/* 壁に掛けられる柱の位置 */
const WALL=[];for(const y of[1.72,1.12]){for(const x of[-1.6,-.86,.86,1.6])WALL.push({x,y,z:ZB+.035,r:0});for(const z of[-1.1,0,1.1])for(const s of[-1,1])WALL.push({x:s*(HW-.035),y,z,r:-s*PI/2})}

/* 小さな写真（お店や一覧）をとるときの明かり */
const STUDIO={sky:['#4f93d6','#9cc9ec','#e6f2fa'],hg:'#b9a88c'},METAL={sky:['#707a84','#8f989f','#5d646a'],hg:'#8b7f6e',strip:[[-1.05,1.5,7],[-.10,.7,1.6],[1.15,1.1,6],[2.6,2.2,3.5],[-2.4,1.6,3]]}; /* METAL=金属の鉢の写真用。明るい帯と暗い所が写りこむ */
const paint=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const texture=(c,rx=1,ry=1,color=true)=>{const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t};
const soft=(g,x,y,r,c,a)=>{const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(.55,c+'c0');l.addColorStop(1,c+'00');g.globalAlpha=a;g.fillStyle=l;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1};

const fade=(f)=>{const t=new THREE.CanvasTexture(paint(128,128,f));return t};
const blob=()=>fade((g,w,h)=>{const l=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);l.addColorStop(0,'rgba(38,30,22,.62)');l.addColorStop(.5,'rgba(38,30,22,.42)');l.addColorStop(1,'rgba(38,30,22,0)');g.fillStyle=l;g.fillRect(0,0,w,h)});
const touch=()=>fade((g,w,h)=>{const l=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);l.addColorStop(0,'rgba(26,20,14,.86)');l.addColorStop(.62,'rgba(26,20,14,.84)');l.addColorStop(.68,'rgba(26,20,14,.5)');l.addColorStop(.78,'rgba(26,20,14,.2)');l.addColorStop(1,'rgba(26,20,14,0)');g.fillStyle=l;g.fillRect(0,0,w,h)});
const strip=()=>fade((g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(38,30,22,.42)');l.addColorStop(.35,'rgba(38,30,22,.16)');l.addColorStop(1,'rgba(38,30,22,0)');g.fillStyle=l;g.fillRect(0,0,w,h)});

/* 建物 */
const building=()=>{const root=new THREE.Group,steel=new THREE.MeshStandardMaterial({color:'#17191b',roughness:.5}),bars=[],over=[];
  const bar=(a,b,w=.045,h=w)=>(a.y>=EAVE&&b.y>EAVE&&!(a.z===ZB&&b.z===ZB)?over:bars).push([a,b,w,h]);
  const roofY=x=>EAVE+(RIDGE-EAVE)*(1-abs(x)/HW);
  /* 奥の壁 */
  for(const x of[-HW,-1.6,-DOOR,DOOR,1.6,HW])bar(V(x,0,ZB),V(x,roofY(x),ZB),abs(x)===HW?.055:.036);bar(V(0,EAVE,ZB),V(0,RIDGE,ZB),.026);
  bar(V(-HW,EAVE,ZB),V(HW,EAVE,ZB),.05);for(const s of[-1,1]){bar(V(s*DOOR,1.42,ZB),V(s*HW,1.42,ZB),.028);bar(V(s*HW,EAVE,ZB),V(0,RIDGE,ZB),.05)}
  /* 両開きのドア */
  for(const s of[-1,1]){bar(V(s*.02,0,ZB),V(s*.02,EAVE,ZB),.036,.04);bar(V(s*(DOOR-.045),0,ZB),V(s*(DOOR-.045),EAVE,ZB),.036,.04);for(const y of[.05,.72,1.42,EAVE-.055])bar(V(0,y,ZB),V(s*DOOR,y,ZB),y<.1?.1:.032,.04);bar(V(s*.075,.92,ZB+.055),V(s*.075,1.16,ZB+.055),.016);for(const y of[.93,1.15])bar(V(s*.075,y,ZB),V(s*.075,y,ZB+.06),.012)}
  /* 横の壁と屋根 */
  for(let z=ZB,i=0;z<=ZF+.01;z+=.55,i++){const big=i%2===0;for(const s of[-1,1]){if(big&&i)bar(V(s*HW,0,z),V(s*HW,EAVE,z),.04);if(i)bar(V(s*HW,EAVE,z),V(0,RIDGE,z),big?.036:.018)}}
  for(const s of[-1,1]){bar(V(s*HW,EAVE,ZB),V(s*HW,EAVE,ZF),.055);bar(V(s*HW,1.42,ZB),V(s*HW,1.42,ZF),.028);for(const k of[.36,.7])bar(V(s*HW*(1-k),mix(EAVE,RIDGE,k),ZB),V(s*HW*(1-k),mix(EAVE,RIDGE,k),ZF),.018)}
  bar(V(0,RIDGE,ZB),V(0,RIDGE,ZF),.05);for(const z of TIES)bar(V(-HW,EAVE-.02,z),V(HW,EAVE-.02,z),.028);
  const q=new THREE.Quaternion,m=new THREE.Matrix4,frames=(L,mat)=>{const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,L.length);L.forEach(([a,b,w,h],i)=>{const d=b.clone().sub(a),l=d.length();d.normalize();const x=abs(d.y)>.99?V(1,0,0):V().crossVectors(V(0,1,0),d).normalize(),y=V().crossVectors(d,x);m.makeBasis(x,y,d);q.setFromRotationMatrix(m);m.compose(a.clone().lerp(b,.5),q,V(w,h,l+w*.5));im.setMatrixAt(i,m)});im.castShadow=im.receiveShadow=true;root.add(im);return im},im=frames(bars,steel),roof=frames(over,steel.clone()),line=new THREE.Group;root.add(line);
  /* 腰壁と、鉢を置ける木の棚板 */
  const bm=photoMat('wall','#b4aa9e',{n:1}, {roughness:.94}),wm=photoMat('wood','#a17756',{},{roughness:.62}),fm=photoMat('floor','#8d8577',{n:1,r:1});
  /* 写真を実物の大きさではる：レンガは2.1mで1枚（高さ7段）、板は1.9mで1枚、敷石は2.6mで1枚 */
  const lay=(g,f)=>{const u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++){const[a,b]=f(u.getX(i),u.getY(i),n.getY(i),n.getZ(i));u.setXY(i,a,b)}return g};let run=0;
  const wall=(l,x,z,ry)=>{const o=run+=.37,g=new THREE.Group,w=new THREE.Mesh(lay(new THREE.BoxGeometry(l,BASE,.16),(u,v)=>[u*l/2.1+o,v]),bm),t=new THREE.Mesh(lay(new THREE.BoxGeometry(l,.036,LD),(u,v,ny,nz)=>[u*l/1.9+o,abs(nz)>.5?.3+v*.12:v]),wm);w.position.set(0,BASE/2,.08);t.position.set(0,BASE+.026,LD/2);g.add(w,t);g.position.set(x,0,z);g.rotation.y=ry;[w,t].forEach(o=>o.castShadow=o.receiveShadow=true);root.add(g)};
  const bl=HW-DOOR-.03;wall(bl,-(DOOR+.03+bl/2),ZB-.02,0);wall(bl,DOOR+.03+bl/2,ZB-.02,0);wall(ZF-ZB,-HW-.02,(ZF+ZB)/2,PI/2);wall(ZF-ZB,HW+.02,(ZF+ZB)/2,-PI/2);
  /* 床 */
  const fl=new THREE.Mesh(lay(new THREE.PlaneGeometry(HW*2+.1,ZF-ZB+.1),(u,v)=>[u*(HW*2+.1)/2.6+.11,v*(ZF-ZB+.1)/2.6]),fm);fl.rotation.x=-PI/2;fl.position.set(0,0,(ZF+ZB)/2);fl.receiveShadow=true;root.add(fl);
  /* 壁ぎわのやわらかい影 */
  const st=strip(),ao=(l,x,z,ry,y=.003,d=.5)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(l,d),new THREE.MeshBasicMaterial({map:st,transparent:true,depthWrite:false}));o.rotation.set(-PI/2,0,ry);o.position.set(x,y,z);o.renderOrder=1;root.add(o)};
  ao(bl+.1,-(DOOR+bl/2),ZB+.16+.25,0);ao(bl+.1,DOOR+bl/2,ZB+.16+.25,0);ao(ZF-ZB,-HW+.16+.25,(ZF+ZB)/2,PI/2);ao(ZF-ZB,HW-.16-.25,(ZF+ZB)/2,-PI/2);
  /* 窓。ガラス1枚ごとに、下のほうとふちがうっすらくもる。[左下,右下,右上,左上]の順に置く */
  const T=mistTexture(),Q={wall:{p:[],t:[],i:[]},roof:{p:[],t:[],i:[]}};let nth=0;
  const pane=(to,kind,...v)=>{const q=Q[to],o=q.p.length/3,k=nth++,flip=(k*7919%5)<2,[X,Y]=kind===0?[k%2,0]:kind===1?[0,1]:[1,1];v.forEach((a,n)=>{q.p.push(a.x,a.y,a.z);const u=(n===1||n===2)!==flip?.996:.004,w=n>1?.996:.004;q.t.push((X+u)/2,1-(Y+1-w)/2)});q.i.push(o,o+1,o+2,o,o+2,o+3)};
  const ys=[BASE,1.42,EAVE],xs=[-HW,-1.6,-DOOR,DOOR,1.6,HW];
  xs.slice(0,-1).forEach((a,n)=>{const b=xs[n+1];if(n!==2)for(let y=0;y<2;y++)pane('wall',y,V(a,ys[y],ZB),V(b,ys[y],ZB),V(b,ys[y+1],ZB),V(a,ys[y+1],ZB));for(const[c,d]of a<0&&b>0?[[a,0],[0,b]]:[[a,b]])pane('wall',1,V(c,EAVE,ZB),V(d,EAVE,ZB),V(d,roofY(d),ZB),V(c,roofY(c),ZB))});
  for(const s of[0,1])[.05,.72,1.42,EAVE].forEach((y,n,L)=>n<3&&pane('wall',n<2?0:1,V(s?0:-DOOR,y,ZB),V(s?DOOR:0,y,ZB),V(s?DOOR:0,L[n+1],ZB),V(s?0:-DOOR,L[n+1],ZB)));
  for(const s of[-1,1])for(let z=ZB;z<ZF-.01;z+=.55){const a=s<0?z:z+.55,b=s<0?z+.55:z;[0,.36,.7,1].forEach((k,n,L)=>{if(n>2)return;const m=L[n+1],P=(k,z)=>V(s*HW*(1-k),mix(EAVE,RIDGE,k),z);pane('roof',2,P(k,a),P(k,b),P(m,b),P(m,a))})}
  for(const s of[-1,1])for(let z=ZB;z<ZF-.01;z+=1.1){const e=min(ZF,z+1.1),a=s<0?e:z,b=s<0?z:e;for(let y=0;y<2;y++)pane('wall',y,V(s*HW,ys[y],a),V(s*HW,ys[y],b),V(s*HW,ys[y+1],b),V(s*HW,ys[y+1],a))}
  const mist=['wall','roof'].map(k=>{const q=Q[k],g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(q.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(q.t,2));g.setIndex(q.i);const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({alphaMap:T,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));o.renderOrder=-1;root.add(o);return o});
  /* 電球のあかり（夜だけともる） */
  const cord=new THREE.MeshStandardMaterial({color:'#1b1d1f',roughness:.8}),lamp=new THREE.MeshStandardMaterial({color:'#fff4de',emissive:'#ffc684',emissiveIntensity:0,roughness:.25,transparent:true,opacity:.95}),cap=new THREE.CylinderGeometry(.012,.014,.032,8),ball=new THREE.SphereGeometry(.03,14,10);
  for(const s of[-1,1]){const P=[],n=5;for(let i=0;i<=n*8;i++){const u=i/(n*8),z=mix(ZB+.05,ZF-1,u),w=(u*n)%1;P.push(V(s*.62,mix(EAVE,RIDGE,1-.62/HW)-.05-.2*4*w*(1-w),z))}const c=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),160,.004,5),cord);line.add(c);for(let i=1;i<n*4;i++){const p=P[i*2];const q=new THREE.Mesh(cap,cord),b=new THREE.Mesh(ball,lamp);q.position.set(p.x,p.y-.018,p.z);b.position.set(p.x,p.y-.056,p.z);line.add(q,b)}}
  return{root,im,roof,line,mist,lamp}};

/* ---- 本体 ---- */
export const createRoom=(canvas,on={})=>{
  const R=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;const shade=()=>{R.shadowMap.needsUpdate=true};R.toneMapping=THREE.ACESFilmicToneMapping;R.setClearColor(0,0);
  const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(42,1,.05,60),B=building(),plants=new THREE.Group;scene.add(B.root,plants);
  const sun=makeSun();scene.add(sun,sun.target);
  const lights=[[0,2.5,-.9],[0,2.5,1.3]].map(p=>{const l=new THREE.PointLight('#ffd2a1',0,7,1.6);l.position.set(...p);scene.add(l);return l});
  const out=makeView(R,()=>dirty());scene.add(out.dome);
  const pm=new THREE.PMREMGenerator(R);let look='',env=null,thumbEnv=[],full=0,wait=true;Promise.race([texReady(),new Promise(r=>setTimeout(r,4000))]).then(()=>{wait=false;shade();dirty()}); /* 素材の写真がそろうまで（長くて4秒）、一覧用の写真をとるのは待つ */
  onLeaf(()=>{shade();dirty()},()=>on.lost?.()); /* 葉の写真がとどいたら、影も描き直す */
  const envOf=L=>{const s=new THREE.Scene,m=(g,c,k=1)=>{const o=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));s.add(o);return o};m(new THREE.SphereGeometry(10,24,12),L.sky[1]);const u=m(new THREE.SphereGeometry(8,24,8,0,TAU,0,.9),L.sky[0]);const g=m(new THREE.CylinderGeometry(7,7,2.6,24,1,true),L.sky[2]);g.position.y=-.6;m(new THREE.CircleGeometry(7,24),L.hg,.8).rotation.x=PI/2;s.children[3].position.y=-2.4;for(const x of[-3,0,3]){const w=m(new THREE.PlaneGeometry(1.8,5),L.sky[2],L.bulb===1?1.6:4);w.position.set(x,4.5,0);w.rotation.x=PI/2}for(const[a,b,k]of L.strip||[]){const w=m(new THREE.PlaneGeometry(b,4.4),'#ffffff',k);w.position.set(Math.sin(a)*5,1.2,Math.cos(a)*5);w.lookAt(0,.2,0)}const t=pm.fromScene(s,.03).texture;return t};
  /* 部屋の明かり。まず外の写真だけで部屋を照らし、次にその部屋の中から見た景色（床の照り返しや窓わくも入る）を写し取って、植物や鉢の明かりと映りこみに使う */
  const probe=v=>{out.hue(v.hue??.55);const g=new THREE.Scene;g.add(out.glow);const a=pm.fromScene(g,0,.1,60);scene.environment=a.texture;scene.environmentIntensity=v.env;const hide=[plants,ring,out.dome,...B.mist];const was=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false);scene.add(out.glow);shade();const e=pm.fromScene(scene,0,.1,60,{size:256,position:V(0,.95,.5)});scene.remove(out.glow);hide.forEach((o,i)=>o.visible=was[i]);env?.dispose();env=e;scene.environment=e.texture;a.dispose();shade()};
  let leaf=null;out.leaf().then(t=>{leaf=t;if(look&&VIEWS[look].leaf){sun.leaves(t);if(env)probe(VIEWS[look]);dirty()}}).catch(()=>{});
  const setLook=(k,again)=>{if(!VIEWS[k])k='forest';if(k===look&&!again)return;look=k;const v=VIEWS[k];sun.color.set(v.sc);sun.intensity=v.e;sun.aimFrom(sunDir(v));sun.leaves(v.leaf&&leaf);R.toneMappingExposure=v.x;B.mist.forEach(o=>{o.material.color.set(v.mist[0]);o.material.opacity=v.mist[1]});B.lamp.emissiveIntensity=v.bulb*2.4;B.lamp.opacity=v.bulb?.96:.4;lights.forEach(l=>l.intensity=v.bulb*5.5);if(!env){scene.environment=envOf(STUDIO);scene.environmentIntensity=.6}out.load(k,()=>{probe(v);if(!full)texReady().then(()=>{full=1;if(look===k){probe(v);dirty()}})}).catch(e=>{console.error(e);on.lost?.()});shade();dirty()};

  /* カメラ：部屋の中に立って見回す */
  const home={x:0,y:1.0,z:-.35,d:5.1,a:0,e:.13},eye={...home},to={...home};let fly=0,W=1,H=1,pad=[0,0,0,0];
  const lim=e=>{e.d=cl(e.d,.62,6);e.a=cl(e.a,-.62,.62);e.e=cl(e.e,-.06,e.top?1.5:.42);e.x=cl(e.x,-1.9,1.9);e.y=cl(e.y,.15,2);e.z=cl(e.z,-1.9,2);if(!e.top){for(let i=0;i<12;i++){const x=e.x+sin(e.a)*cos(e.e)*e.d,y=e.y+sin(e.e)*e.d;if(abs(x)<HW-.25&&y<EAVE+(RIDGE-EAVE)*(1-abs(x)/HW)-.12&&y>.2)break;e.d*=.96}}return e};
  const aim=()=>{const e=eye;cam.position.set(e.x+sin(e.a)*cos(e.e)*e.d,e.y+sin(e.e)*e.d,e.z+cos(e.a)*cos(e.e)*e.d);cam.lookAt(e.x,e.y,e.z);cam.updateMatrixWorld()};
  const size=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;W=w;H=h;R.setPixelRatio(min(devicePixelRatio||1,2));R.setSize(w,h,false);frame()};
  /* pad=[上,右,下,左] パネルに隠れる分。見える部分の中央に部屋が来るようにずらす */
  const frame=()=>{const vw=max(80,W-pad[1]-pad[3]),vh=max(80,H-pad[0]-pad[2]),as=vw/vh,want=.62,v0=2*Math.atan(max(want/as*.62,.36));const vf=cl(v0,.62,1.12);const full=2*Math.atan(Math.tan(vf/2)*H/vh);cam.fov=full*180/PI;out.soft(2.3*cam.fov/H);cam.aspect=W/H;shift();dirty()};
  const shift=(x=0,y=0)=>{cam.setViewOffset(W,H,(pad[1]-pad[3])/2+x,(pad[2]-pad[0])/2+y,W,H);cam.updateProjectionMatrix()};
  let raf=0,anims=[],last=0,shown=0;const dirty=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 止まっているあいだに、ほんの少しずつずらして何枚も描き、重ねて平均する。影のざらつきと、細い線のギザギザが消える */
  const fine=document.createElement('canvas'),fx=fine.getContext('2d',{alpha:false}),PASS=14;fine.className='gfine';fine.hidden=true;canvas.after(fine);let pass=0,hold=0,step=0,goal=PASS,cost=0; /* cost=1枚にかかる時間。遅い端末では枚数をへらし、間をあけて、操作のじゃまをしない */
  const live=()=>{clearTimeout(hold);cancelAnimationFrame(step);if(pass){pass=0;fine.hidden=true;sun.shadow.radius=0;shift()}};
  const refine=()=>{if(raf||document.hidden||!W||!canvas.clientWidth)return;const i=pass,t0=performance.now(),h=(n,b)=>{let f=1,r=0;for(;n;n=floor(n/b))r+=(f/=b)*(n%b);return r};shift(i?h(i,2)-.5:0,i?h(i,3)-.5:0);sun.shadow.radius=i;R.render(scene,cam);
    /* 葉のふちの半透明が平均をくるわせないように、不透明にそろえてから写す */
    const gl=R.getContext();gl.colorMask(false,false,false,true);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,true);gl.clearColor(0,0,0,0);
    if(!i&&(fine.width!==canvas.width||fine.height!==canvas.height)){fine.width=canvas.width;fine.height=canvas.height}fx.globalAlpha=1/(i+1);fx.drawImage(canvas,0,0);fine.hidden=false;const dt=performance.now()-t0;cost=cost?mix(cost,dt,.4):dt;goal=cost>120?5:cost>40?9:PASS;if(++pass>=goal)shift();else if(cost>25)hold=setTimeout(refine,min(400,cost*1.2));else step=requestAnimationFrame(refine)};
  const tick=t=>{raf=0;live();let go=false;const dt=last?min(250,t-last):17;if(fly){const k=still()?1:1-Math.exp(-dt/95);let d=0;for(const n of['x','y','z','d','a','e']){const q=to[n]-eye[n];eye[n]+=q*k;d+=abs(q)}if(d<.002){Object.assign(eye,to);fly=0}else go=true}anims=anims.filter(f=>f(t));if(anims.length)go=true;aim();const over=!!eye.top&&eye.e>.5;B.roof.material.colorWrite=B.roof.material.depthWrite=!over;B.line.visible=B.mist[1].visible=!over;R.render(scene,cam);if(!shown){shown=1;canvas.style.background='#000'}last=go?t:0;if(go)dirty();else hold=setTimeout(refine,cost>40?450:120)};
  const flyTo=o=>{Object.assign(to,{...eye,top:0},o);lim(to);if(to.top)eye.top=1;else eye.top=0;fly=1;dirty()};

  /* ---- 植物と鉢 ---- */
  const items=new Map,geo=new Map,blobT=blob(),touchT=touch(),pick=[],tmp=new THREE.Box3,ray=new THREE.Raycaster;let sel=null,touchM=null;const touchG=new THREE.PlaneGeometry(1,1);
  const ringM=new THREE.MeshBasicMaterial({color:'#ef7f45',toneMapped:false,transparent:true,opacity:.95}),ring=new THREE.Mesh(new THREE.TorusGeometry(1,.022,8,72),ringM);ring.visible=false;ring.renderOrder=3;scene.add(ring);
  const wallAt=i=>WALL[i]||WALL[0];
  /* 植物の形は作るのに時間がかかるので、同じ育ち具合なら使い回す */
  const leafy=(p,u,s,drop)=>{const g=round(p.g*90)/90,k=[p.sp,g,p.seed,u.kind,u.kind==='wall'?0:round(u.r*s*100),round(drop*20),p.st||0].join();let o=geo.get(k);if(!o){o=makePlant(p.sp,g,p.seed,drop,{wall:u.kind==='wall',rad:u.kind==='wall'?0:u.r*s,st:p.st});o.userData.k=k;o.userData.n=0;geo.set(k,o)}const c=o.clone();o.userData.n++;c.userData={k};return c};
  const free=o=>{const g=geo.get(o.userData.k);if(g&&--g.userData.n<=0){g.traverse(m=>m.isMesh&&m.geometry.dispose());geo.delete(o.userData.k)}};
  /* 大きな鉢では、植物も大きく育つ。横の梁(高さ2.2 m)につかえず、広がりすぎない所まで（もともと背の高い木は、そのままの大きさ）。BODY=成株の高さと幅(m) */
  const BODY={pothos:[.17,1.27],airplant:[.17,.28],sansevieria:[.71,.41],kinshachi:[.33,.45],gajumaru:[.54,.45],monstera:[.76,1.17],agave:[.27,.49],strelitzia:[1.5,1.56],umbellata:[1.68,.91],staghorn:[.34,.92],burgundy:[1.13,.6],olive:[.98,.58],yucca:[1.2,1.02],benghalensis:[1.58,.86],albo:[.8,1.13],gracilius:[.54,.47],eborispina:[.28,.41],pachypus:[.49,.56]};
  const sizeIn=(sp,u,H)=>{const b=BODY[sp];return u.big&&b?cl(min((2.16-H)/b[0],1.5/b[1]),1,u.big):1};
  /* 成長肥料が効いている間だけ見える、土の上の粒。土の面の上から、ばらばらに場所を選ぶ */
  let grainG=null,grainM=null;const grains=(bed,r,seed)=>{const A=bed.geometry.attributes.position,I=bed.geometry.index,R=rng(seed*31+5),n=round(16+r*110),up=bed.position.y+(A.count>400?.0026:.0006)/* 砂利の土では、小石の上にのせる */,m=new THREE.InstancedMesh(grainG||(grainG=new THREE.IcosahedronGeometry(1,2)),grainM||(grainM=new THREE.MeshStandardMaterial({roughness:.72})),n),q=new THREE.Quaternion,M=new THREE.Matrix4,c=new THREE.Color,a=V(),b=V(),d=V();
    for(let i=0;i<n;i++){const t=(72*(2+floor(R()*4.99))+floor(R()*72))*3;a.fromBufferAttribute(A,I.getX(t));b.fromBufferAttribute(A,I.getX(t+1));d.fromBufferAttribute(A,I.getX(t+2));let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const k=.0027+.0013*R();a.multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(d,v);a.y+=k*.55+up;m.setMatrixAt(i,M.compose(a,q,V(k,k*.92,k)));m.setColorAt(i,c.set(['#c9b27a','#b3965c','#d8c795','#8fa35c'][floor(R()*4)]))}m.castShadow=m.receiveShadow=true;return m};
  const make=p=>{if(p.deco)return p.sp==='mochi'?makeMochi():makeBell(p.at&&p.at.k==='h');const G=new THREE.Group,pt=makePot(p.pot,p.soil),u=pt.userData,s=u.kind==='floor'?p.ps:1;pt.scale.setScalar(s);const drop=u.kind==='hang'?1.4:u.kind==='wall'?1:u.h*s+(p.at&&p.at.k==='l'?.3:0),k=p.bare?1:sizeIn(p.sp,u,u.h*s),l=p.bare?new THREE.Group:leafy(p,{...u,r:u.rv/k},s,drop/k);l.scale.setScalar(k);l.position.set(0,u.h*s,u.z);const y=new THREE.Group;y.add(l);y.position.copy(l.position);l.position.set(0,0,0);G.add(pt,y);const gr=p.fd&&u.bed?grains(u.bed,u.r,p.seed):null;if(gr)pt.add(gr);
    if(p.g<.15&&!p.bare&&u.kind!=='wall'&&p.pot!=='driftwood'){const t=tag(p.label);t.position.set(-u.r*s*.5,u.h*s,-u.r*s*.42);t.rotation.y=.12;/* 芽をかくさないよう、名札は左うしろ */G.add(t)}
    tmp.setFromObject(l);if(tmp.isEmpty())tmp.set(V(-.03,0,-.03),V(.03,.05,.03));const bs=tmp.getSize(V()),bc=tmp.getCenter(V());return{G,pt,y,l,u,s,k,gr,top:u.h*s+tmp.max.y,R:u.R*s,H:u.h*s,bs,bc,cm:max(1,round((p.sp==='pothos'?bs.y:tmp.max.y)*100))}};
  const tags={};const tag=text=>{const g=new THREE.Group,m=tags[text]||(tags[text]=new THREE.MeshStandardMaterial({roughness:.6,map:texture(paint(256,96,(c,w,h)=>{c.fillStyle='#f6efe0';c.fillRect(0,0,w,h);c.fillStyle='#4b4036';c.textAlign='center';c.textBaseline='middle';let f=44;const n=text.replace(/（.*/,'').replace(/^(フィカス|アガベ|ストレリチア|パキポディウム|オペルクリカリア)・/,'');do{c.font=`700 ${f}px "Zen Maru Gothic",sans-serif`;f-=2}while(c.measureText(n).width>w-26&&f>16);c.fillText(n,w/2,h/2+2)}))})),b=new THREE.Mesh(new THREE.BoxGeometry(.075,.028,.002),m),k=new THREE.Mesh(new THREE.BoxGeometry(.007,.06,.002),new THREE.MeshStandardMaterial({color:'#cdb288',roughness:.8}));b.position.y=.052;k.position.y=.012;g.add(b,k);g.traverse(o=>o.castShadow=o.isMesh);return g};
  const put=(it,at)=>{const G=it.o.G,u=it.o.u;it.at=at;shade();G.rotation.set(0,at.r||0,0);if(u.kind==='wall'){const w=wallAt(at.i);G.position.set(w.x,w.y,w.z);G.rotation.y=w.r}else if(u.kind==='hang')G.position.set(at.x,EAVE-.036-u.top,TIES[at.i]??TIES[0]);else G.position.set(at.x,at.k==='l'?TOP:0,at.z);if(it.sh){it.sh.position.set(G.position.x,G.position.y+.004,G.position.z)}if(sel===it.id)mark()};
  /* 1鉢を作って部屋に加える。育ち具合や鉢が変わったときは作り直す */
  const keyOf=p=>[p.sp,round(p.g*90),p.pot,p.seed,p.at.k==='l',p.g<.15,p.st||0,p.fd||0,p.deco?p.at.k==='h':''].join();
  const build=p=>{const o=make(p);let it=items.get(p.id);if(it){free(it.o.l);it.o.gr?.dispose();plants.remove(it.o.G)}else{it={id:p.id};items.set(p.id,it)}it.o=o;it.k=keyOf(p);plants.add(o.G);if(it.sh){plants.remove(it.sh);it.sh=null}if(o.u.kind==='floor'){it.sh=new THREE.Mesh(new THREE.PlaneGeometry(o.R*3.3,o.R*3.3),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}));it.sh.rotation.x=-PI/2;it.sh.renderOrder=1;const tm=touchM||(touchM=new THREE.MeshBasicMaterial({map:touchT,transparent:true,depthWrite:false}));for(const[x,z,r]of o.u.feet){const t=new THREE.Mesh(touchG,tm);t.scale.setScalar(r*o.s*3.1);t.rotation.x=-PI/2;t.position.set(x*o.s,.0015,z*o.s);t.renderOrder=2;o.G.add(t)}plants.add(it.sh)}
    it.hit=[new THREE.Mesh(new THREE.CylinderGeometry(o.R*1.15,o.R*1.15,max(.12,o.u.kind==='wall'?.3:o.H*1.1),10)),new THREE.Mesh(new THREE.SphereGeometry(.5,10,8))];it.hit[0].position.y=o.u.kind==='wall'?0:o.H/2;it.hit[1].position.set(o.bc.x,o.H+o.bc.y,o.bc.z+o.u.z);it.hit[1].scale.set(max(.1,o.bs.x*.86),max(.08,o.bs.y*.95),max(.1,o.bs.z*.86));it.hit.forEach(h=>{h.visible=false;h.userData.id=p.id;o.G.add(h)});it.p=p;put(it,p.at)};
  /* たくさんあるときは少しずつ作り、画面が止まらないようにする */
  const todo=new Map;let pumping=0;const pump=()=>{if(pumping||!todo.size)return;pumping=1;requestAnimationFrame(()=>{pumping=0;const t=performance.now();for(const[id,p]of todo){todo.delete(id);build(p);if(performance.now()-t>10)break}dirty();pump()})};
  const need=id=>{const p=todo.get(id);if(p){todo.delete(id);build(p)}},needAll=()=>[...todo.keys()].forEach(need);
  const set=list=>{const keep=new Set,fresh=[];todo.clear();for(const p of list){if(!p.at)continue;keep.add(p.id);const it=items.get(p.id);if(it&&it.k===keyOf(p)){it.p=p;put(it,p.at)}else fresh.push(p)}
    for(const[id,it]of items)if(!keep.has(id)){free(it.o.l);it.o.gr?.dispose();plants.remove(it.o.G);if(it.sh)plants.remove(it.sh);items.delete(id);if(sel===id)select(null)}
    if(fresh.length<2)fresh.forEach(build);else{fresh.forEach(p=>todo.set(p.id,p));pump()}shade();dirty()};
  const mark=()=>{const it=items.get(sel);ring.visible=!!it;if(!it)return;const o=it.o,g=o.G.position;if(o.u.kind==='wall'){ring.rotation.set(0,o.G.rotation.y,0);ring.scale.setScalar(.25);ring.position.set(g.x+sin(o.G.rotation.y)*.03,g.y,g.z+cos(o.G.rotation.y)*.03)}else{ring.rotation.set(PI/2,0,0);ring.scale.set(o.R*1.22,o.R*1.22,.7);ring.position.set(g.x,o.u.kind==='hang'?g.y+.06:g.y+.012,g.z)}};
  const select=id=>{need(id);sel=items.has(id)?id:null;mark();dirty()};
  const focus=id=>{need(id);const it=items.get(id);if(!it)return;const o=it.o,g=o.G.position,h=o.H+o.bs.y,big=max(h,o.bs.x*.9,.35);const v={x:g.x*.94,y:o.u.look?g.y+o.u.look:o.u.kind==='hang'?g.y-.1:o.u.kind==='wall'?g.y:g.y+h*.48,z:g.z,d:cl(big*1.9+.75,1.35,3.7),e:o.u.look?.02:.16,top:0};
    /* 手前の植物に隠れない向きをさがす */
    let best=1e9,A=0;const ow=hypot(o.bs.x,o.bs.z)*.3,oh=h*.5;for(const a of[0,.2,-.2,.4,-.4,.58,-.58]){const e=lim({...v,a}),cx=sin(a)*cos(e.e)*e.d,cy=sin(e.e)*e.d,cz=cos(a)*cos(e.e)*e.d;let s=abs(a)*.35;for(const t of items.values()){if(t===it)continue;const q=t.o,p=q.G.position,mx=p.x-e.x,my=p.y+q.H+q.bc.y-e.y,mz=p.z+q.u.z-e.z,k=cl((mx*cx+my*cy+mz*cz)/(e.d*e.d)),w=hypot(q.bs.x,q.bs.z)*.36+.06+ow*(1-k),ty=q.bs.y*.5+q.H*.5+.05+oh*(1-k);if(k<.12)continue;const dx=hypot(mx-cx*k,mz-cz*k),dy=abs(my-cy*k);if(dx<w&&dy<ty)s+=(1-dx/w)*(k>.9?3:1.2)}if(s<best){best=s;A=a}}
    flyTo({...v,a:A})};

  /* ---- 置き場所 ---- */
  const LEDGE=[{a:'x',p:ZB+.13,u:-HW+.17,v:-DOOR-.16},{a:'x',p:ZB+.13,u:DOOR+.16,v:HW-.17},{a:'z',p:-HW+.13,u:ZB+LD+.14,v:FZ1},{a:'z',p:HW-.13,u:ZB+LD+.14,v:FZ1}];
  const others=(id,k)=>[...items.values()].filter(t=>t.id!==id&&t.at.k===k);
  const okF=(id,R,x,z)=>abs(x)<=HW-.16-R&&(z>=ZB+LD+R||abs(x)<DOOR-.02&&z>=ZB+R+.04)&&z<=FZ1&&(abs(x)<=FX-R+.02)&&others(id,'f').every(t=>hypot(t.at.x-x,t.at.z-z)>=R+t.o.R+.012);
  const floorAt=(id,R,x,z)=>{x=cl(x,-(FX-R),FX-R);z=cl(z,FZ0+R*.6,FZ1);for(let q=0;q<60;q++){const n=q?6+q*5:1;for(let i=0;i<n;i++){const a=i/n*TAU+q*.7,X=x+cos(a)*q*.06,Z=z+sin(a)*q*.06;if(okF(id,R,X,Z))return{k:'f',x:X,z:Z}}}return{k:'f',x,z}};
  const ledgeAt=(id,R,x,z)=>{let best=null;for(const L of LEDGE){const t0=L.a==='x'?x:z,lo=L.u+R*.5,hi=L.v-R*.5;for(let q=0;q<90;q++)for(const s of q?[-1,1]:[1]){const t=cl(t0+s*q*.03,lo,hi),X=L.a==='x'?t:L.p,Z=L.a==='x'?L.p:t;if(!others(id,'l').every(o=>hypot(o.at.x-X,o.at.z-Z)>=R+o.o.R+.01))continue;const d=hypot(X-x,Z-z);if(!best||d<best.d)best={d,k:'l',x:X,z:Z};q=99;break}}return best&&{k:'l',x:best.x,z:best.z}};
  const isBell=id=>id==='gift:bell26',apart=(id,o)=>isBell(id)||isBell(o.id)?.66:.36;/* 鐘は幅があるので、となりとの間を広くとる */
  const hangAt=(id,x,i)=>{const e=isBell(id)?.46:.3;for(let q=0;q<70;q++)for(const s of q?[-1,1]:[1]){const X=cl(x+s*q*.05,-HW+e,HW-e);if(others(id,'h').every(o=>o.at.i!==i||abs(o.at.x-X)>=apart(id,o)))return{k:'h',i,x:X}}return null};
  /* 鐘をつるす場所。はじめは奥の梁の真ん中（ドアの上、正面から見て中央）。そこがうまっているか、正面から見て手前の植物に隠れるときは、いちばんよく見える所 */
  const bellSpot=id=>{needAll();const cx=home.x,cy=home.y+sin(home.e)*home.d,cz=home.z+cos(home.e)*home.d,Y=EAVE-.30;let best=null;
    [[1,0],[2,0],[1,-.8],[1,.8],[0,0],[2,-.9],[2,.9],[0,-.8],[0,.8],[1,-1.5],[1,1.5],[0,-1.5],[0,1.5]].forEach(([i,x],n)=>{const z=TIES[i],a=hangAt(id,x,i);if(!a||abs(a.x-x)>.02)return;let s=n*.1;
      for(const t of items.values()){if(t.id===id)continue;const o=t.o,p=o.G.position,tx=p.x+o.bc.x,tz=p.z+o.u.z,lo=p.y-.05,hi=p.y+o.H+o.bc.y+o.bs.y*.5;if(tz>=cz-.3)continue;
        if(abs(tz-z)<o.bs.z*.45+.2&&abs(tx-x-.05)<o.bs.x*.45+.33&&hi>EAVE-.56)s+=2;/* ぶつかる */
        const k=(cz-tz)/(cz-z),w=tz>z+.05?.4:.16;/* 手前のものは鐘を隠し、奥のものは鐘に隠れる */
        for(const dx of[-.16,0,.16])for(const dy of[-.17,.02]){const X=cx+(x+dx-cx)*k,H=cy+(Y+dy-cy)*k;if(abs(X-tx)<o.bs.x*.42+.03&&H<hi&&H>lo)s+=w}}
      if(!best||s<best.s)best={s,at:{k:'h',i,x,r:0}}});
    if(best)return best.at;for(const i of[1,2,0]){const a=hangAt(id,0,i);if(a)return{...a,r:0}}return{k:'h',i:1,x:0,r:0}};
  /* 大きな飾り（鏡餅）の場所。はじめは奥のまん中、ドアの前（鐘の真下）。うまっていれば、ほかの植物とぶつからず、植物を隠さない所。どこも空いていなければ、重なりがいちばん小さい所 */
  const bigSpot=id=>{needAll();const cx=home.x,cy=home.y+sin(home.e)*home.d,cz=home.z+cos(home.e)*home.d,R=.58,T=1.55,L=others(id,'f');let best=null;
    for(let z=-1.34;z<=1.7;z+=.08)for(let x=-1.44;x<=1.45;x+=.08){const X=abs(x)<.03?0:x,free=okF(id,R,X,z);let s=free?0:60;if(!free&&!(abs(X)<=FX-R+.02&&(z>=ZB+LD+R||abs(X)<DOOR-.02&&z>=ZB+R+.04)))continue;s+=hypot(X*1.15,(z+1.3)*.62)+(X?.28:0)/* まん中を優先 */;
      for(const t of items.values()){if(t.id===id)continue;const o=t.o,p=o.G.position,tx=p.x+o.bc.x,tz=p.z+o.bc.z+o.u.z,lo=t.at.k==='h'?p.y+o.H+o.bc.y-o.bs.y*.5:p.y,hi=p.y+o.H+o.bc.y+o.bs.y*.5,w=max(o.bs.x,o.bs.z)*.5;
        if(!free&&t.at.k==='f')s+=20*max(0,R+o.R-hypot(tx-X,tz-z));if(lo<T)s+=2.2*max(0,1-hypot(tx-X,tz-z)/(.46+w*.8));/* 葉がつきささらないように */if(tz>cz-.3)continue;
        /* 正面から見て、手前のものにどれだけ隠れるか、奥のものをどれだけ隠すか（鏡餅のある面に写して、重なる広さを比べる） */
        const k=(cz-z)/(cz-tz),c=cx+(tx-cx)*k,v=w*k*.8,l=cy+(lo-cy)*k,h=cy+(hi-cy)*k,A=max(0,min(X+.47,c+v)-max(X-.47,c-v))*max(0,min(T,h)-max(0,l));s+=tz>z?3.5*A/(.94*T)+/* 橙が隠れるとき */13*max(0,min(X+.15,c+v)-max(X-.15,c-v))*max(0,min(1.5,h)-max(1.18,l)):2*A/max(.02,2*v*(h-l))}
      if(!best||s<best.s)best={s,at:{k:'f',x:X,z,r:0}}}
    return best?best.at:{k:'f',x:0,z:-1.3,r:0}};
  const wallFree=id=>{const u=new Set(others(id,'w').map(t=>t.at.i));return WALL.map((w,i)=>i).filter(i=>!u.has(i))};
  /* 新しい鉢の、とりあえずの置き場所。育ったときの広がり（WIDE）をよけ、大きくなるものは壁ぎわ、小さいものは手前から埋める */
  const WIDE={pothos:.27,airplant:.2,sansevieria:.24,kinshachi:.24,gajumaru:.3,monstera:.46,agave:.27,strelitzia:.52,umbellata:.42,staghorn:.32,burgundy:.3,olive:.32,yucca:.4,benghalensis:.42,eborispina:.25,albo:.46,gracilius:.27,pachypus:.32,bell:.28,mochi:.60};
  const BIG=[[-1.42,-1.3],[1.42,-1.3],[-1.5,-.3],[1.5,-.3],[-1.5,.7],[1.5,.7],[-.62,-1.3],[.62,-1.3],[-1.5,1.6],[1.5,1.6]],LOW=[[-.42,.35],[.42,.35],[0,-.25],[-.85,-.1],[.85,-.1],[0,.95],[-.9,.85],[.9,.85],[-.5,-.75],[.5,-.75],[0,-1.2],[-.45,1.5],[.45,1.5]];
  const roomy=(id,R,sp)=>{const w=(WIDE[sp]||.3)*(R>.24?1.3:1),big=w>.29,L=big?[...BIG,...LOW]:[...LOW,...BIG];for(const k of[.95,.7,.5])for(const[x,z]of L)if(okF(id,R,x,z)&&others(id,'f').every(t=>hypot(t.at.x-x,t.at.z-z)>=k*(w+(WIDE[t.p.sp]||.3)*t.o.k)))return{k:'f',x,z};return null};
  const spot=(kind,R,id,sp)=>{needAll();if(kind==='h'){for(const i of[1,0,2]){const a=hangAt(id,0,i);if(a&&abs(a.x)<1.9)return{...a,r:0}}return{k:'h',i:1,x:0,r:0}}if(kind==='b'){const f=wallFree(id);return{k:'w',i:f[0]??0,r:0}}return{...(roomy(id,R,sp)||floorAt(id,R,0,.35)),r:0}};
  const pt2=new THREE.Vector2,plane=new THREE.Plane,hitP=V(),aimRay=(x,y)=>{pt2.set(x/W*2-1,1-y/H*2);aim();ray.setFromCamera(pt2,cam)};
  const cross=(n,c)=>{plane.set(n,c);return ray.ray.intersectPlane(plane,hitP)};
  const moveTo=(id,x,y)=>{const it=items.get(id);if(!it)return null;aimRay(x,y);const R=it.o.R,k=it.o.u.kind,r=it.at.r||0;let at=null;
    if(k==='wall'){let b=1e9;for(const i of wallFree(id)){const w=WALL[i],q=V(w.x,w.y,w.z).project(cam),d=hypot((q.x+1)/2*W-x,(1-q.y)/2*H-y);if(q.z<1&&d<b){b=d;at={k:'w',i,r:0}}}}
    else if(k==='hang'){let b=1e9;TIES.forEach((z,i)=>{const h=cross(V(0,0,1),-z);if(!h)return;const d=abs(h.y-(EAVE-.55));if(d<b){const a=hangAt(id,h.x,i);if(a){b=d;at={...a,r}}}})}
    else{const l=cross(V(0,1,0),-TOP)&&hitP.clone(),on=l&&R<=.185&&it.o.top<1.76/* 背の高いものは、屋根につかえるので床に置く */&&(l.z<ZB+LD+.06&&abs(l.x)>DOOR||abs(l.x)>HW-LD-.06)&&l.z<FZ1+.1&&l.z>ZB-.3&&abs(l.x)<HW+.3;if(on)at=ledgeAt(id,R,l.x,l.z);if(!at){const f=cross(V(0,1,0),0);if(f)at=floorAt(id,R,f.x,min(f.z,FZ1))}if(at)at.r=r}
    if(at){if((at.k==='l')!==(it.at.k==='l')&&it.p.sp==='pothos'){it.at=at;build({...it.p,at});mark()}else put(it,at);dirty()}return at};
  const hits=(x,y)=>{aimRay(x,y);const L=[];for(const it of items.values()){it.o.G.updateMatrixWorld(true);it.hit.forEach(h=>h.visible=true);L.push(...ray.intersectObjects(it.hit,false));it.hit.forEach(h=>h.visible=false)}return L.sort((a,b)=>a.distance-b.distance).map(h=>h.object.userData.id)},hitAt=(x,y)=>hits(x,y)[0]||null;

  /* ---- 指やマウスの操作 ---- */
  const foot=it=>{const u=it.o.u.kind,g=it.o.G.position,v=u==='hang'?V(g.x,EAVE-.55,g.z):V(g.x,g.y,g.z);v.project(cam);return[(v.x+1)/2*W,(1-v.y)/2*H]};
  const P=new Map;let gx=0,gy=0,mode='',mv=0,sx=0,sy=0,pd=0,down=null;const xy=e=>{const b=canvas.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{if(e.button)return;const q=xy(e);P.set(e.pointerId,q);canvas.setPointerCapture(e.pointerId);if(P.size===1){[sx,sy]=q;mv=0;const h=hits(...q);down=h[0]||null;mode=sel&&h.includes(sel)?'grab':'turn';if(mode==='grab'){const b=foot(items.get(sel));gx=q[0]-b[0];gy=q[1]-b[1]}}else{mode='pinch';const[a,b]=[...P.values()];pd=hypot(a[0]-b[0],a[1]-b[1])}});
  canvas.addEventListener('pointermove',e=>{const q=xy(e),o=P.get(e.pointerId);if(!o){if(e.pointerType==='mouse')canvas.style.cursor=hitAt(...q)?'pointer':'grab';return}const dx=q[0]-o[0],dy=q[1]-o[1];P.set(e.pointerId,q);if(P.size===1){mv=max(mv,hypot(q[0]-sx,q[1]-sy));if(mv<5)return;if(mode==='grab'){canvas.style.cursor='grabbing';moveTo(sel,q[0]-gx,q[1]-gy)}else if(mode==='turn'){fly=0;eye.a-=dx*.0042;eye.e+=dy*.0036;lim(eye);Object.assign(to,eye);dirty()}}
    else if(P.size===2&&mode==='pinch'){const[a,b]=[...P.values()],d=hypot(a[0]-b[0],a[1]-b[1]);fly=0;if(pd)eye.d*=pd/max(20,d);pd=d;const c=eye.d*.0011;eye.x-=(dx*cos(eye.a)*c)/2;eye.y+=dy*c/2;lim(eye);Object.assign(to,eye);dirty()}});
  const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size)return;canvas.style.cursor='';if(mode==='grab'&&mv>=5){const it=items.get(sel);if(it)on.move?.(sel,{...it.at})}else if(mv<5&&mode!=='pinch'&&e.type==='pointerup')on.tap?.(down);mode=''};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();fly=0;eye.d*=Math.exp(cl(e.deltaY,-80,80)*.0022);lim(eye);Object.assign(to,eye);dirty()},{passive:false});
  canvas.tabIndex=0;canvas.addEventListener('keydown',e=>{const k={ArrowLeft:['a',-.08],ArrowRight:['a',.08],ArrowUp:['e',.05],ArrowDown:['e',-.05],'+':['d',-.3],'-':['d',.3]}[e.key];if(!k)return;e.preventDefault();fly=0;eye[k[0]]+=k[1];lim(eye);Object.assign(to,eye);dirty()});

  /* ---- 小さな演出：水やり、アイテム、段階が変わったとき ---- */
  const burst=(id,color,upward,grain)=>{const it=items.get(id);if(!it||still())return;const n=36,m=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,5),new THREE.MeshStandardMaterial({color,roughness:grain?.7:.15,emissive:color,emissiveIntensity:upward?.9:.12}),n),r=rng(n+id.length),o=it.o,b=o.G.position,D=[],q=new THREE.Quaternion,M=new THREE.Matrix4;const w=max(.1,min(.32,o.bs.x*.4)),h=o.H+o.bs.y;for(let i=0;i<n;i++){const a=r()*TAU,k=sqrt(r())*w;D.push([cos(a)*k,sin(a)*k,r()*.5,.7+r()*.6,.004+.004*r()])}m.frustumCulled=false;scene.add(m);let t0=0;
    anims.push(t=>{t0=t0||t;const u=(t-t0)/1150;D.forEach(([x,z,d,sp,s],i)=>{const v=cl((u-d)/(.5/sp)),y=upward?h*.35+v*(h*.75+.12):h+.16-v*(h+.16-o.H),k=v<=0||v>=1?0:s*(upward?1.3*(1-v):1);M.compose(V(b.x+x,b.y+y,b.z+z+o.u.z),q,V(k,upward||grain?k:k*1.9,k));m.setMatrixAt(i,M)});m.instanceMatrix.needsUpdate=true;const e=Math.exp(-u*3)*sin(u*17)*.035;o.y.rotation.z=e;if(upward)o.y.scale.setScalar(1+.05*sin(min(1,u*1.3)*PI));if(u>=1.12){scene.remove(m);m.geometry.dispose();m.material.dispose();o.y.rotation.z=0;o.y.scale.setScalar(1);return false}return true});dirty()};

  /* ---- 写真：一覧や栽培記録で使う小さな絵 ---- */
  const ts=new THREE.Scene,tc=new THREE.PerspectiveCamera(24,1,.05,40),tl=new THREE.DirectionalLight('#fff4e2',2.9),th=new THREE.HemisphereLight('#eef5f6','#b9ab95',.7);tl.position.set(1.7,3,2.4);ts.add(tl,th);
  const photo=(p,px=220,more=false)=>{const o=make(p.now?p:{...p,at:{k:'f'},fd:0})/* now：温室にある鉢と同じ姿 */;const g=new THREE.Group;g.add(o.G);o.G.traverse(m=>{if(m.isMesh)m.castShadow=false});hardEdges(o.G);ts.add(g);const mt=shiny(p.pot)?1:0;ts.environment=thumbEnv[mt]||(thumbEnv[mt]=envOf(mt?METAL:STUDIO));ts.environmentIntensity=mt?.78:.55;tmp.setFromObject(o.G);const z=tmp.getSize(V()),c=tmp.getCenter(V());let q=max(z.y,hypot(z.x,z.z)*.79,.22)*.56;if(o.u.kind==='hang'){c.y-=z.y*.12;q*=.86}const d=q/Math.tan(12*PI/180)*1.1;tc.position.set(c.x+d*.26,c.y+d*.27,c.z+d*.93);tc.lookAt(c);
    const pr=R.getPixelRatio(),e0=R.toneMappingExposure,W0=canvas.width,H0=canvas.height;const big=min(px*2,W0,H0),w=big/pr;R.toneMappingExposure=1;R.setScissorTest(true);R.setViewport(0,0,w,w);R.setScissor(0,0,w,w);R.clear();R.render(ts,tc);const cv=document.createElement('canvas');cv.width=cv.height=px;const cx=cv.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(canvas,0,H0-big,big,big,0,0,px,px);
    R.setScissorTest(false);R.setViewport(0,0,W,H);R.toneMappingExposure=e0;ts.remove(g);free(o.l);o.gr?.dispose();if(!more){aim();R.render(scene,cam)}return{url:cv.toDataURL('image/webp',.86),cm:o.cm}};
  /* 端末がスリープなどで描画を失ったあと、もどったときに描き直す */
  canvas.addEventListener('webglcontextrestored',()=>{thumbEnv=[];env=null;setLook(look||'forest',1);frame()});
  return{R,scene,cam,setLook,size,setPad(p){pad=p;frame()},flyTo,home:()=>flyTo({...home,top:0}),top:()=>flyTo({x:0,y:0,z:.15,d:5.4,a:0,e:1.35,top:1}),get isTop(){return!!eye.top},eye,to,dirty,set,select,focus,spot,bellSpot,bigSpot,moveTo,hitAt,photo,items,
    get sel(){return sel},get busy(){return wait||todo.size>0||leafBusy()},ready:(sp,pot)=>{if(pot)makePot(pot);return leavesReady(sp)&&!leafBusy()},retry:()=>{const a=retryLeaves(),b=retryPots();return a||b},get done(){return pass>=goal},turn(id){const it=items.get(id);if(!it||it.o.u.kind==='wall')return null;const at={...it.at,r:((it.at.r||0)+PI/6)%TAU};put(it,at);dirty();return at},water:id=>burst(id,'#9fd6ee',false),cheer:id=>burst(id,'#ffd76a',true),tonic:id=>burst(id,'#86d79a',false),feed:id=>burst(id,'#c9b27a',false,true),
    /* 鐘を撞く。当たるまでの秒数を返す（まだ撞いている途中なら -1） */
    ring(id){const it=items.get(id);if(!it||!it.o.pose)return 0;const n=performance.now();if(n-(it.hitAt||-1e9)<HITS*1000+120)return -1;it.hitAt=n;if(still())return 0;let t0=0;anims.push(t=>{t0=t0||t;if(it.hitAt!==n||!items.has(id))return false;const on=it.o.pose((t-t0)/1000);if(!on){it.o.rest();shade()}return on});dirty();return HITS},
    /* 今の場所のまま大きな鉢にかえるとき、壁やとなりにぶつからない、いちばん近い所 */
    near:(id,R,at)=>({...floorAt(id,R,at.x,at.z),r:at.r||0}),
    R0:(p)=>{const u=makePot(p.pot,p.soil).userData;return u.R*(u.kind==='floor'?p.ps:1)},stop(){live();cancelAnimationFrame(raf);raf=0},THREE,render(){aim();R.render(scene,cam)}}
};
