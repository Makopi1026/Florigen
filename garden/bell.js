/* 除夜の鐘：2026年12月31日にTimerを使った人への贈り物。梵鐘、撞木、日付の札と、つるす木。温室の梁につるす形と、木の台に置く形がある。単位はメートル。
   肌の絵（garden/pot/joya）は bell/bake.py で、下の PROF と NYU に合わせて作った */
import * as THREE from './lib/three.module.min.js';
import {photoMat,potSkin} from './tex.js';
const {sin,cos,PI,exp,min,max,asin,hypot}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t;
/* 外側の輪郭 [半径, 高さ]。下のふち（駒の爪）から上へ */
const PROF=[[.0815,0],[.0838,.004],[.0834,.0105],[.0793,.0150],[.0776,.030],[.0764,.055],[.0748,.085],[.0728,.115],[.0702,.145],[.0672,.170],[.0634,.187],[.0572,.1985],[.0465,.2065],[.0300,.2115],[.0120,.2135],[0,.2140]];
const LIP=.062,PIV=.318,BEAM=.333,HIT=.090;   // 鐘の下のふちの高さ、つるす所、横木の高さ、撞木が当たる高さ（ふちから）
let parts=null;
const model=()=>{if(parts)return parts;const skin=potSkin('joya','#5b6654',[.63,.5]),wood=photoMat('board','#745842',{n:1,nt:'board'},{roughness:.86}),iron=new THREE.MeshStandardMaterial({color:'#23211e',roughness:.55,metalness:.6}),rope=new THREE.MeshStandardMaterial({color:'#d9cba6',roughness:.9}),dark=new THREE.MeshStandardMaterial({color:'#2a2a22',roughness:.9,side:THREE.BackSide});
  /* 鐘の体。u=まわり（正面が0）、v=輪郭にそった長さ */
  const P=new THREE.CatmullRomCurve3(PROF.map(([r,y])=>V(r,y,0)),false,'catmullrom',.5).getPoints(PROF.length*9-9),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y));
  const N=112,p=[],t=[],ix=[];P.forEach((q,j)=>{for(let i=0;i<=N;i++){const a=i/N*TAU;p.push(max(0,q.x)*sin(a),q.y,max(0,q.x)*cos(a));t.push(i/N,L[j]/L[L.length-1])}});for(let j=0;j<P.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;ix.push(a,a+1,b,b,a+1,b+1)}
  const body=new THREE.BufferGeometry;body.setAttribute('position',new THREE.Float32BufferAttribute(p,3));body.setAttribute('uv',new THREE.Float32BufferAttribute(t,2));body.setIndex(ix);body.computeVertexNormals();{const n=body.attributes.normal;for(let j=0;j<P.length;j++){const a=j*(N+1),b=a+N,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1;for(const k of[a,b])n.setXYZ(k,x/l,y/l,z/l)}}
  const rAt=y=>{for(let i=1;i<P.length;i++)if(P[i].y>=y){const k=(y-P[i-1].y)/(P[i].y-P[i-1].y||1);return mix(P[i-1].x,P[i].x,k)}return 0},bell=new THREE.Group,add=(g,m,o=bell)=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;o.add(x);return x};
  add(body,skin);
  const inn=new THREE.CylinderGeometry(.050,.0745,.180,48,1,true);inn.translate(0,.090,0);add(inn,dark).castShadow=false;const cap=new THREE.CircleGeometry(.050,40);cap.rotateX(-PI/2);cap.translate(0,.180,0);add(cap,dark).castShadow=false;const rim=new THREE.RingGeometry(.0740,.0820,72);rim.rotateX(PI/2);rim.translate(0,.0003,0);{const u=rim.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i),.02)}add(rim,skin);
  /* 乳（いぼ）は108個 */
  const NYU=[];for(let k=0;k<4;k++){for(let i=0;i<5;i++)for(let j=0;j<5;j++)NYU.push([(k/4+.125+(i-2)*.0392)%1,.1262+j*.0104]);for(let j=0;j<2;j++)NYU.push([k/4,.1345+j*.0220])}
  const one=new THREE.SphereGeometry(1,10,6,0,TAU,0,PI*.5),u1=one.attributes.uv;for(let i=0;i<u1.count;i++)u1.setXY(i,.13+u1.getX(i)*.03,.30+u1.getY(i)*.03);const ny=new THREE.InstancedMesh(one,skin,NYU.length),M=new THREE.Matrix4,Q=new THREE.Quaternion,up=V(0,1,0);NYU.forEach(([a,y],i)=>{const r=rAt(y),f=a*TAU;M.compose(V(r*sin(f),y,r*cos(f)),Q.setFromUnitVectors(up,V(sin(f),.12,cos(f)).normalize()),V(.0037,.0048,.0037));ny.setMatrixAt(i,M)});ny.castShadow=ny.receiveShadow=true;bell.add(ny);
  /* 竜頭 */
  const skinUV=g=>{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.36+u.getX(i)*.05,.33+u.getY(i)*.05);return g};
  add(skinUV(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.0225,.205,0),V(-.0245,.219,0),V(-.0170,.236,0),V(0,.2435,0),V(.0170,.236,0),V(.0245,.219,0),V(.0225,.205,0)]),44,.0062,12)),skin);
  for(const s of[-1,1]){const g=skinUV(new THREE.SphereGeometry(.0098,16,12));g.scale(1.15,.95,.9);g.translate(s*.0245,.2155,0);add(g,skin);const e=skinUV(new THREE.ConeGeometry(.0042,.013,8));e.rotateZ(s*-1.0);e.translate(s*.0300,.2235,0);add(e,skin)}{const g=skinUV(new THREE.SphereGeometry(.0072,14,10));g.translate(0,.2495,0);add(g,skin)}
  bell.position.y=LIP-PIV;const swing=new THREE.Group;swing.position.y=PIV;swing.add(bell);
  const hook=new THREE.TorusGeometry(.0085,.0022,8,24);hook.rotateY(PI/2);hook.translate(0,.3115-PIV,0);add(hook,iron,swing);
  /* 木の台。板の目を長いほうにそろえる */
  const frame=new THREE.Group;let k=0;const beam=(a,b,w,d,to=frame)=>{const l=a.distanceTo(b),g=new THREE.BoxGeometry(w,l,d),u=g.attributes.uv,n=g.attributes.normal,q=g.attributes.position;k+=.31;for(let i=0;i<u.count;i++)u.setXY(i,(Math.abs(n.getX(i))>.5?q.getZ(i):q.getX(i))/.30+k,(Math.abs(n.getY(i))>.5?q.getZ(i):q.getY(i))/.30+k*1.7);const m=add(g,wood,to);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());return m};
  beam(V(-.180,.0155,0),V(.180,.0155,0),.017,.190).rotation.set(0,0,-PI/2);for(const x of[-.140,.140])beam(V(x,.0038,-.092),V(x,.0038,.092),.030,.0076);
  for(const x of[-1,1]){for(const z of[-1,1])beam(V(x*.152,.022,z*.074),V(x*.137,.326,z*.046),.0150,.0150);beam(V(x*.1375,.316,-.066),V(x*.1375,.316,.066),.0130,.0150);beam(V(x*.1455,.205,-.060),V(x*.1455,.205,.060),.0090,.0110)}
  beam(V(-.178,BEAM,0),V(.236,BEAM,0),.0190,.0210);
  /* 梁につるすとき：横木を、鉄の帯で温室の梁にとめる */
  const yoke=new THREE.Group;beam(V(-.178,BEAM,0),V(.236,BEAM,0),.0190,.0210,yoke);for(const x of[-.128,.166]){for(const z of[-1,1])add(new THREE.BoxGeometry(.0115,.0430,.0018),iron,yoke).position.set(x,.3432,z*.0116);for(const y of[.3221,.3642])add(new THREE.BoxGeometry(.0115,.0018,.0250),iron,yoke).position.set(x,y,0)}
  /* 撞木。2本のひもで横木からつるす */
  const log=new THREE.Group,XL=[.122,.205],yl=LIP+HIT,x0=.1010,x1=.2330;const lg=new THREE.CylinderGeometry(.0098,.0098,x1-x0,20);{const u=lg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.2+.4,u.getY(i)*.45+.2)}lg.rotateZ(PI/2);lg.translate((x0+x1)/2,yl,0);add(lg,wood,log);for(const x of XL){const g=new THREE.TorusGeometry(.0104,.0016,6,20);g.rotateY(PI/2);g.translate(x,yl,0);add(g,rope,log)}
  const len=BEAM-.008-yl-.010,cords=XL.map(x=>{const c=new THREE.Group;c.position.set(x,BEAM-.008,0);const g=new THREE.CylinderGeometry(.0013,.0013,len,6);g.translate(0,-len/2,0);add(g,rope,c);const r=new THREE.TorusGeometry(.0150,.0016,6,24);r.rotateY(PI/2);r.scale(1,.86,.86);r.translate(0,.009,0);for(const o of[frame,yoke])add(r,rope,o).position.set(x,BEAM-.0085,0);return c});
  /* 日付の札 */
  const cv=document.createElement('canvas');cv.width=640;cv.height=176;const x=cv.getContext('2d');const draw=()=>{const g=x.createLinearGradient(0,0,640,176);g.addColorStop(0,'#cfae68');g.addColorStop(.5,'#ead29a');g.addColorStop(1,'#b8934f');x.fillStyle=g;x.fillRect(0,0,640,176);x.strokeStyle='#5d4623';x.lineWidth=5;x.strokeRect(13,13,614,150);x.fillStyle='#3a2a12';x.textAlign='center';x.textBaseline='middle';x.font='600 98px Outfit,"Zen Maru Gothic",sans-serif';x.fillText('2026.12.31',320,93)};draw();const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;document.fonts?.load('600 98px Outfit').then(()=>{draw();tx.needsUpdate=true}).catch(()=>{});
  const brass=new THREE.MeshStandardMaterial({color:'#b8934f',roughness:.42,metalness:.75}),face=new THREE.MeshStandardMaterial({map:tx,roughness:.45,metalness:.35}),pl=new THREE.Mesh(new THREE.BoxGeometry(.112,.0308,.0036),[brass,brass,brass,brass,face,brass]);pl.position.set(0,.0385,.0815);pl.rotation.x=-.20;pl.castShadow=pl.receiveShadow=true;frame.add(pl);const ph=pl.clone();ph.scale.setScalar(.86);ph.position.set(0,BEAM+.0006,.0150);ph.rotation.x=.16;yoke.add(ph);
  return parts={swing,frame,yoke,log,cords}};
/* 1つ作る。room.js の make と同じ形で返す（形とざらつきの写真は、使い回す）。up=梁につるす（大きさは台のときの UP 倍） */
const UP=1.75;
export const makeBell=up=>{const m=model(),G=new THREE.Group,pt=new THREE.Group,sw=m.swing.clone(),lg=m.log.clone(),co=m.cords.map(c=>c.clone());pt.add((up?m.yoke:m.frame).clone(),sw,lg,...co);if(up)pt.scale.setScalar(UP);G.add(pt);const l=new THREE.Group,y=new THREE.Group;y.add(l);G.add(y);
  const o=up?{u:{kind:'hang',z:0,r:.15,R:.165,h:0,top:(BEAM+.0095)*UP,feet:[],look:.36},R:.165,H:LIP*UP,top:.6,bs:V(.72,.49,.29),bc:V(.05,.245,0)}:{u:{kind:'floor',z:0,r:.17,R:.185,h:.02,feet:[[-.14,0,.075],[.14,0,.075]]},R:.185,H:.02,top:.345,bs:V(.40,.325,.18),bc:V(.02,.1625,0)};
  return{G,pt,y,l,...o,s:1,k:1,gr:null,cm:34,
    /* 撞いてから t 秒後の形。HITS=当たる時刻 */
    pose(t){const L=BEAM-.008-(LIP+HIT);let x=0,a=0;if(t<.46)x=.052*sin(min(1,t/.46)*PI/2)**2*1;else if(t<HITS)x=mix(.052,-.0165,((t-.46)/(HITS-.46))**2);else{const d=t-HITS;x=-.0165*exp(-7*d)+.030*exp(-1.5*d)*Math.abs(sin(d*3.6))*(1-exp(-6*d));a=-.040*exp(-.95*d)*sin(TAU*.95*d)}
      lg.position.set(x,L-Math.sqrt(L*L-x*x),0);co.forEach(c=>c.rotation.z=asin(x/L));sw.rotation.z=a;return t<HITS+4.2},rest(){lg.position.set(0,0,0);co.forEach(c=>c.rotation.z=0);sw.rotation.z=0}}};
export const HITS=.62;
