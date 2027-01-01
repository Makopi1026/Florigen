/* 鏡餅：2027年1月1日に15分以上勉強した人への贈り物。高さは人の背丈ほど（約1.6 m）。
   下から、三方（ひのきの台）、四方紅（赤いふちの紙）、裏白（シダの葉）、大小2つの餅、御幣（紅白の紙）、橙。単位はメートル、手前が +z。
   餅の肌、橙の皮、裏白の絵は mochi/bake.py で作った */
import * as THREE from './lib/three.module.min.js';
import {dressUp} from './tex.js';
const {sin,cos,PI,exp,min,max,abs,hypot,pow,sign,atan2,sqrt}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>min(b,max(a,x)),sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
/* 点の格子をならべて、面にする。f(u,v,i,j) は [位置, 絵の横, 絵の縦, 明るさ(数か[r,g,b])] を返す */
class Geo{constructor(){this.p=[];this.t=[];this.c=[];this.i=[];this.w=[]}
  get n(){return this.p.length/3}
  grid(nu,nv,f,{flip=false,loop=false}={}){const o=this.n;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const[q,a,b,s=1]=f(i/nu,j/nv,i,j),c=typeof s==='number'?[s,s,s]:s;this.p.push(q.x,q.y,q.z);this.t.push(a,b);this.c.push(...c)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;flip?this.i.push(a,b,a+1,a+1,b,b+1):this.i.push(a,a+1,b,b,a+1,b+1)}if(loop)for(let j=0;j<=nv;j++)this.w.push(o+j,o+nu*(nv+1)+j)}
  mesh(m){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeVertexNormals();const n=g.attributes.normal;for(let k=0;k<this.w.length;k+=2){const a=this.w[k],b=this.w[k+1],x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}}

/* ---- 寸法 ---- */
const BH=.500,BW=.335,BC=.050,/* 台の高さ、幅の半分、角の切り落とし */TY=.514,/* 折敷の底 */RIM=.590,E0=.506,E1=.536,EC=.080,TH=.015;/* 折敷のふちの高さ、底とふちの幅の半分、角、板の厚み */
const M1={R:.474,H:.405,y:TY+.007,b:.43,a:2.55,z:3.5,k:1},M2={R:.346,H:.322,b:.43,a:2.5,z:3.2,k:2};M2.y=M1.y+M1.H-.018;
const OR=.136,OY=M2.y+M2.H+OR*.80;/* 橙の半径と、中心の高さ */

/* 餅1つの形。q=-1(底のまん中)〜1(てっぺん)、f=まわりの角度。手でまるめたように、少しだけゆがませる */
const mochi=(M,q,f)=>{const a=q*PI/2,n=q>0?M.a:M.z,c=pow(max(0,cos(a)),2/n),s=pow(abs(sin(a)),2/n),w=1+.010*sin(f*2+M.k*1.7)+.007*sin(f*3+M.k*2.9)+.0045*sin(f*5+M.k+q*2.2)+.006*sin(q*3.1+f+M.k*4);const r=M.R*c*w,y=q>0?M.b+(1-M.b)*s:M.b-M.b*s;return[r,M.y+M.H*(y+.010*c*sin(f+M.k*2.2)*(1+q)*.5+(q>.2?.006*sin(f*2+M.k)*c:0))]};
const pack=(G,M,sh)=>{const nq=54;G.grid(96,nq,(u,v)=>{const f=u*TAU+PI,q=v*2-1,[r,y]=mochi(M,q,f);return[V(r*sin(f),y,r*cos(f)),u*(M.k===1?4:3)+M.k*.37,(y-M.y+(q<0?-1:1)*(M.R-r)*.8)/.62+M.k*.21,sh(r,y,f,q)]},{loop:true,flip:true})};

let parts=null;
const model=()=>{if(parts)return parts;const out=new THREE.Group;
  /* ---- 餅 ---- */
  const warm=k=>[1-.30*k,1-.37*k,1-.46*k]/* かげは、少しあたたかい色に */,rice=dressUp(new THREE.MeshPhysicalMaterial({color:'#efeae0',roughness:.60,vertexColors:true,sheen:.35,sheenRoughness:.55,sheenColor:new THREE.Color('#fffaf0'),specularIntensity:.55}),{normalMap:['pot/mochi-n']},m=>m.normalScale.setScalar(.50)),g=new Geo;
  pack(g,M1,(r,y,f,q)=>{let k=.95*exp(-max(0,y-M1.y)/.040)*(q<0?1:0);if(q>0)k+=.85*exp(-max(0,r-M2.R*.80)/.050);return warm(cl(k))});pack(g,M2,(r,y,f,q)=>{let k=.95*exp(-max(0,y-M2.y)/.045)*(q<0?1:0);if(q>0)k+=.75*exp(-max(0,r-OR*.50)/.034);return warm(cl(k))});out.add(g.mesh(rice));

  /* ---- 三方 ---- 板の目は横向き。胴の前と左右に、宝珠の形の穴 */
  const wood=dressUp(new THREE.MeshStandardMaterial({color:'#dfc296',roughness:.62,vertexColors:true,side:THREE.DoubleSide}),{map:['tex/hinoki',1],normalMap:['tex/oak-n']},m=>{m.color.setRGB(.93,.90,.86);m.normalScale.setScalar(.45)}),w=new Geo,GR=.26,LN=.90;
  const AO=y=>(1-.52*exp(-max(0,BH-y)/.085))*(1-.34*exp(-y/.05));
  const face=(a,hw,z,hole,k,dim=1)=>{const c=cos(a),s=sin(a),at=(x,y,d=0)=>V(x*c+(z-d)*s,y,-x*s+(z-d)*c),uv=(x,y)=>[y/GR+k*.29,x/LN+k*.41];
    if(!hole)return w.grid(4,10,(u,v)=>{const x=mix(-hw,hw,u),y=v*BH;return[at(x,y),...uv(x,y),AO(y)*dim]},{flip:true});
    const hy=.215,N=96,rH=f=>{const t=abs(((f+PI)%TAU+TAU)%TAU-PI);return .080*(1+.50*exp(-pow(t/.30,1.5))-.06*exp(-pow((PI-t)/.9,2)))},H=f=>[rH(f)*sin(f)*1.06,hy+rH(f)*cos(f)],ang=[];for(let i=0;i<=N;i++)ang.push(i/N*TAU);
    /* 長方形の角に、ちょうど点がくるようにする */for(const[x,y]of[[hw,BH-hy],[hw,-hy],[-hw,-hy],[-hw,BH-hy]]){let t=atan2(x,y);if(t<0)t+=TAU;let b=0;ang.forEach((q,i)=>{if(i&&i<N&&abs(q-t)<abs(ang[b]-t))b=i});ang[b]=t}
    w.grid(N,9,(u,v,i)=>{const f=ang[i],[x0,y0]=H(f),dx=sin(f),dy=cos(f),t=min(hw/max(1e-6,abs(dx)),(dy>0?BH-hy:hy)/max(1e-6,abs(dy))),X=dx*t,Y=hy+dy*t,q=pow(v,1.25),x=mix(x0,X,q),y=mix(y0,Y,q);return[at(x,y),...uv(x,y),AO(y)*dim]},{flip:true});
    if(dim===1)w.grid(N,1,(u,v,i)=>{const[x,y]=H(ang[i]);return[at(x,y,v*.017),y/GR+k*.29+v*.05,x/LN+k*.41,AO(y)*(v?.45:.8)]})};
  for(let k=0;k<4;k++){face(k*PI/2,BW-BC,BW,k!==2,k);face(k*PI/2+PI/4,BC/sqrt(2),(2*BW-BC)/sqrt(2),0,k+5);/* 内がわの面は暗く */face(k*PI/2,BW-BC,BW-.018,k!==2,k,.30);face(k*PI/2+PI/4,BC/sqrt(2),(2*BW-BC)/sqrt(2)-.013,0,k+5,.30)}
  /* 折敷：底の板と、外へ少し開いたふち */
  const ring=(h,c)=>{const P=[];for(let k=0;k<4;k++){const a=k*PI/2,e=(x,z)=>P.push([x*cos(a)+z*sin(a),-x*sin(a)+z*cos(a)]);e(-(h-c),h);e(h-c,h)}return P};
  const wallOf=(A,ya,B,yb,sh,flip,nv=3)=>{for(let k=0;k<8;k++){const a=A[k],a2=A[(k+1)%8],b=B[k],b2=B[(k+1)%8],l=hypot(a2[0]-a[0],a2[1]-a[1]);w.grid(k%2?2:12,nv,(u,v)=>{const x=mix(mix(a[0],a2[0],u),mix(b[0],b2[0],u),v),z=mix(mix(a[1],a2[1],u),mix(b[1],b2[1],u),v),y=mix(ya,yb,v);return[V(x,y,z),(y+v*.02)/GR+k*.17,(u-.5)*l/LN+k*.23,sh(v)]},{flip})}};
  const o0=ring(E0+TH,EC),o1=ring(E1+TH*.4,EC),i1=ring(E1-TH*.6,EC-TH*.4),i0=ring(E0,EC-TH*.4);wallOf(o0,BH,o1,RIM,v=>.80+.2*v,true);wallOf(o1,RIM,i1,RIM,()=>1,true,1);wallOf(i1,RIM,i0,TY,v=>1-.42*v,true);
  {const P=ring(E0+TH,EC);for(const[y,flip,s]of[[TY,true,.86],[BH,false,.42]])for(let k=0;k<8;k++){const a=P[k],b=P[(k+1)%8];w.grid(4,6,(u,v)=>{const x=mix(a[0],b[0],u)*v,z=mix(a[1],b[1],u)*v;return[V(x,y,z),z/GR,x/LN,s]},{flip})}}
  out.add(w.mesh(wood));

  /* ---- 紙：四方紅と御幣 ---- 1枚の絵の、赤いふちと白い所を使い分ける */
  const cv=document.createElement('canvas');cv.width=cv.height=1024;{const x=cv.getContext('2d');x.fillStyle='#b9201f';x.fillRect(0,0,1024,1024);x.fillStyle='#f6f2e9';x.fillRect(31,31,962,962)}const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  const paper=new THREE.MeshStandardMaterial({map:tx,roughness:.82,vertexColors:true,side:THREE.DoubleSide}),p=new Geo,S=1.165,A0=.445;
  /* まん中から外へ a 進んだ所の [横, 高さ]。折敷の底 → ふちをのぼる → 外へたれる */
  const P0=new THREE.CatmullRomCurve3([V(0,TY+.003,0),V(.20,TY+.003,0),V(A0,TY+.003,0),V(.492,TY+.018,0),V(E1-.018,RIM-.006,0),V(E1+.004,RIM+.006,0),V(E1+.020,RIM-.012,0),V(E1+.027,RIM-.06,0),V(E1+.032,RIM-.16,0),V(E1+.034,RIM-.42,0)],false,'centripetal'),PL=P0.getLength(),fold=a=>P0.getPointAt(cl(a/PL));
  p.grid(84,84,(u,v)=>{const a=(u-.5)*S,b=(v-.5)*S,x=(a-b)/sqrt(2),z=(a+b)/sqrt(2),X=abs(x)>abs(z),m=X?x:z,l=X?z:x,q=fold(abs(m)),over=sm(.56,.80,abs(m)),r=hypot(x,z);return[V(X?sign(m)*(q.x+over*.008*sin(l*16)):l,q.y,X?l:sign(m)*(q.x+over*.008*sin(l*16+1))),u,v,(1-.50*exp(-max(0,r-M1.R*.84)/.045))*(1-.16*over*(X?.6:1))]});
  /* 御幣：いなずまの形に折った紙を、橙の下から左右の手前にたらす。両はしが赤い */
  {const QS=[-1,-.71,0,.71,1],US=[.004,.0303,.5,.9697,.996],strip=(f,side)=>{const pts=[];for(let i=0;i<=60;i++){const[r,y]=mochi(M2,1-i/60*.78,f);pts.push(V(r+.008*i/60,y+.007,0))}const e=pts.at(-1);pts.push(V(e.x+.010,e.y-.050,0),V(e.x+.013,e.y-.16,0),V(e.x+.014,e.y-.34,0));const C=new THREE.CatmullRomCurve3(pts,false,'centripetal');C.arcLengthDivisions=500;const CL=C.getLength(),g=f*.80,T=V(cos(g),0,-sin(g)),w0=.104,step=.052,sl=.024,len=.108;
    for(let k=0;k<4;k++){const a0=.046+k*len-(k?.040:0),a1=.046+(k+1)*len;p.grid(8,4,(u,v,i,j)=>{const q=QS[j],a=mix(a0,a1,u)+q*side*sl,t=cl(a/CL),c=C.getPointAt(t),d=C.getTangentAt(t),h=.0042*(3-k)+.004*sin(u*PI);return[V((c.x-d.y*h)*sin(f),c.y+d.x*h,(c.x-d.y*h)*cos(f)).addScaledVector(T,(k*step-.058)*side+q*w0/2),US[j],.2+u*.6,1-.10*(k%2)-(k?.22*(1-sm(0,.45,u)):0)]},{flip:side>0})}};
    for(const s of[-1,1])strip(s*.50,s)}
  out.add(p.mesh(paper));

  /* ---- 裏白 ---- 餅の下から、ふちをこえてたれる */
  const rimAt=f=>{const a=abs(sin(f)),b=abs(cos(f)),h=E1;return min(h/max(a,b),(2*h-EC)/(a+b))},fern=[new Geo,new Geo];
  const frond=(f,L,W,r0,dy,tw,o=1)=>{const D=rimAt(f),C=new THREE.CatmullRomCurve3([V(r0,TY+.012+dy),V(mix(r0,D-.10,.6),TY+.016+dy),V(D-.085,TY+.040+dy),V(D-.012,RIM+.016+dy),V(D+.055*o,RIM+.012+dy),V(D+.125*o,RIM-.045+dy),V(D+.170*o,RIM-.140+dy),V(D+.190*o,RIM-.26+dy),V(D+.196*o,RIM-.40+dy)],false,'centripetal'),CL=C.getLength(),T=V(cos(f),0,-sin(f));
    fern.forEach((G,b)=>G.grid(30,10,(u,v)=>{const a=min(1,u*L/CL),c=C.getPointAt(a),d=C.getTangentAt(a),s=(v-.5)*2,l=s*W/2,h=-.16*W*s*s*(.5+u)+.006*sin(u*26+v*9+f)*abs(s);return[V((c.x-d.y*h)*sin(f),c.y+d.x*h,(c.x-d.y*h)*cos(f)).addScaledVector(T,l+tw*u*u),(v*.5)*.996+.001+b*.5,mix(.004,.996,u),.55+.45*sm(.02,.34,u)]},{flip:true}))};
  frond(-.56,.74,.34,.24,0,-.03);frond(.56,.74,.34,.24,0,.03);frond(-1.36,.68,.32,.26,.003,.05,.72);frond(1.36,.68,.32,.26,.003,-.05,.72);
  const leafy=side=>dressUp(new THREE.MeshStandardMaterial({color:'#7c9a5c',roughness:.62,vertexColors:true,side,alphaTest:.42,opacity:1}),{map:['leaf/urajiro',1]},m=>side===THREE.FrontSide?m.color.setRGB(.56,.64,.50):m.color.setRGB(.80,.84,.78));out.add(fern[0].mesh(leafy(THREE.FrontSide)),fern[1].mesh(leafy(THREE.BackSide)));out.children.at(-1).castShadow=false;

  /* ---- 橙と、その葉 ---- */
  const peel=dressUp(new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.44,vertexColors:true,clearcoat:.18,clearcoatRoughness:.38}),{normalMap:['pot/daidai-n',0]},m=>m.normalScale.setScalar(.62)),O=new Geo,col=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},lerp3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t)),ora=col('#de640c'),yel=col('#e98b1c'),grn=col('#a9a032');
  O.grid(72,44,(u,v)=>{const f=u*TAU+PI,a=(v-.5)*PI,c=cos(a),s=sin(a),r=OR*c*(1+.012*sin(f*2+1)+.007*sin(f*5+2)),y=OR*.885*s-.016*exp(-pow(r/.030,2))*(s>0?1:.35)+.0022*cos(f*9)*exp(-pow((r-.035)/.022,2))*(s>0?1:0);return[V(r*sin(f),OY+y,r*cos(f)),u*5,v*2.6,lerp3(lerp3(ora,yel,cl(.30+.25*sin(f*1+2.2+s*2)+.2*s)),grn,s>0?.55*exp(-pow(r/.045,2)):0).map(x=>x*(1-.5*exp(-max(0,y+OR*.80)/.030)))]},{loop:true,flip:true});out.add(O.mesh(peel));
  const twig=new THREE.MeshStandardMaterial({color:'#6b6b3c',roughness:.8}),top=OY+OR*.885-.012,add=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;out.add(o);return o};{const sh=new THREE.Shape;for(let i=0;i<=50;i++){const f=i/50*TAU,r=.0185*(1+.34*cos(f*5));i?sh.lineTo(r*sin(f),r*cos(f)):sh.moveTo(r*sin(f),r*cos(f))}const g=new THREE.ExtrudeGeometry(sh,{depth:.003,bevelSize:.002,bevelThickness:.003,bevelSegments:2,curveSegments:1});g.rotateX(-PI/2);g.translate(0,top-.001,0);add(g,twig)}
  const stem=new THREE.CatmullRomCurve3([V(0,top-.004,0),V(.002,top+.022,-.002),V(.010,top+.050,-.006)]);add(new THREE.TubeGeometry(stem,10,.0066,9),twig);{const g=new THREE.CircleGeometry(.0066,9),d=stem.getTangentAt(1);g.lookAt(d);g.translate(...stem.getPointAt(1).toArray());add(g,new THREE.MeshStandardMaterial({color:'#b9a878',roughness:.9}))}
  const lf=dressUp(new THREE.MeshStandardMaterial({color:'#2f5f34',roughness:.40,vertexColors:true,side:THREE.DoubleSide}),{map:['leaf/benghalensis',1],normalMap:['leaf/benghalensis-n',0]},m=>{m.color.setRGB(2.1,1.95,1.5);m.normalScale.setScalar(.8)}),F=new Geo;
  const leaf=(t,az,el,L,W,bend,roll,k)=>{const b=stem.getPointAt(t),M=new THREE.Matrix4().makeTranslation(b.x,b.y,b.z).multiply(new THREE.Matrix4().makeRotationY(az)).multiply(new THREE.Matrix4().makeRotationX(el)).multiply(new THREE.Matrix4().makeRotationY(roll)),wd=u=>pow(max(0,sin(PI*pow(u,.84))),.80)*(1-.10*u);
    F.grid(22,10,(u,v)=>{const s=v*2-1,pet=.10,q=cl((u-pet)/(1-pet)),x=s*(u<pet?.0032:max(.0032*(1-q*6),wd(q)*W/2)),a=bend*u,y=bend?L*sin(a)/bend:L*u,z=bend?L*(1-cos(a))/bend:0,h=.26*abs(x)+.05*W*sin(q*9+s*2)*s*s;return[V(x,y+sin(a)*h,z-cos(a)*h).applyMatrix4(M),(k+.5+s*.48)/4,mix(.01,.99,q),.9]},{flip:false})};
  leaf(.55,1.75,1.02,.225,.098,.95,.15,0);leaf(.72,-1.35,.86,.240,.104,1.05,-.2,1);leaf(.9,2.75,.42,.175,.080,.85,.1,2);out.add(F.mesh(lf));
  return parts={out}};

/* 1つ作る。room.js の make と同じ形で返す */
export const makeMochi=()=>{const G=new THREE.Group,pt=model().out.clone(),l=new THREE.Group,y=new THREE.Group;G.add(pt);y.add(l);G.add(y);return{G,pt,y,l,u:{kind:'floor',z:0,r:.5,R:.58,h:BH,feet:[[0,0,.36]]},R:.58,H:BH,top:1.6,bs:V(1.08,1.06,1.08),bc:V(0,.53,0),s:1,k:1,gr:null,cm:160}};
