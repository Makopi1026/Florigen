/* 植物の3Dモデル。makePlant(種類, 成長 0〜1, 個体番号, 下にたれる余地) が、土の中心を原点にした立体を返す。
   形は計算で作り、表面には本物の葉や樹皮を撮った写真（ambientCG・Poly Haven、CC0）をはる。写真のない種類（サンスベリアのしま、ビカクシダの角など）は、近い葉の写真をもとに模様を作った。
   成長の数字を変えると、葉の数・大きさ・幹の高さが少しずつ変わる。 */
import * as THREE from './lib/three.module.min.js';
import {leafPhoto} from './tex.js';
const {sin,cos,PI,min,max,abs,sqrt,pow,atan2,floor,round,hypot,exp}=Math,TAU=PI*2,GA=2.39996;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const C=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]},mc=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],sh=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],mul=(a,b)=>[a[0]*b[0],a[1]*b[1],a[2]*b[2]];
const noise=(x,y,s=0)=>{const f=(a,b)=>{const v=sin(a*127.1+b*311.7+s*74.7)*43758.5453;return v-floor(v)},i=floor(x),j=floor(y),u=x-i,v=y-j,k=u*u*(3-2*u),l=v*v*(3-2*v);return mix(mix(f(i,j),f(i+1,j),k),mix(f(i,j+1),f(i+1,j+1),k),l)};
/* 葉1枚ごとの色のちがい。y>0で若い葉（明るい黄緑） */
const tone=(r,k=.14,y=0)=>{const b=1+(r()-.5)*2*k,q=(r()-.5)*k;return[b*(1+q)*(1+y*.55),b*(1+y*.42),b*(1-q)]},ONE=[1,1,1];

/* ---- 葉と樹皮の写真 ---- 葉先を上、付け根を下にそろえて、何枚かずつ1つの絵にならべてある（作り方は pano/leaf.py）。
   ハート形の葉は、写真の葉の輪郭もそのまま使う。OUT=付け根から見た、葉先までを1000としたときの輪郭までの距離（葉先に近いほど細かい） */
const OUT={pothos:[[62,64,60,60,66,94,194,272,310,336,366,408,440,458,484,520,558,594,628,676,734,788,838,868,890,994,932,882,822,764,696,648,596,570,536,494,454,390,338,304,262,216,174,138,78,62,64,64,62],[62,64,76,84,118,156,186,218,258,308,354,404,436,478,522,558,598,648,694,734,786,854,914,976,1006,960,892,838,786,724,682,640,602,568,540,504,466,406,362,320,284,238,188,122,76,62,58,64,62],[62,64,74,78,94,176,270,356,384,408,440,472,516,548,590,626,654,684,716,754,798,850,902,954,1004,976,908,864,824,784,742,704,662,626,588,550,514,460,408,346,300,252,206,160,116,74,68,64,62],[62,64,80,78,86,108,194,266,302,336,382,434,482,508,532,582,624,662,700,754,812,876,922,980,1016,978,932,878,830,780,728,680,652,620,584,554,522,480,424,358,310,266,214,114,82,70,68,64,62]],umbellata:[[62,64,66,88,184,254,290,318,338,360,382,404,426,450,474,502,540,570,602,646,690,730,810,932,1012,932,822,752,696,648,610,570,544,516,488,474,456,430,400,370,354,346,324,262,128,90,82,64,62],[62,64,122,224,312,356,382,396,394,394,410,432,454,482,504,534,556,586,618,652,698,750,800,862,946,964,860,762,702,656,612,590,562,532,514,490,468,446,426,412,404,392,368,330,256,166,114,64,62],[54,64,94,92,98,118,214,260,288,308,324,348,380,430,468,494,518,546,578,606,652,700,762,864,988,930,852,794,744,696,656,620,580,544,502,460,434,410,382,360,328,286,240,172,60,52,50,54,54],[62,64,72,68,78,172,268,316,350,368,390,420,472,512,536,566,602,632,668,702,730,760,802,880,996,944,894,838,786,732,692,662,626,580,542,510,470,438,420,408,380,350,316,258,98,68,64,64,62]]};
const BY=.3,LY=.68,LX=1.42*LY; /* 絵の1マスの中で、付け根の高さ、葉の長さ、横の引きのばし */
/* 材質。r=つや（小さいほど光る） tr=裏から光がすける量 un=裏の色とその強さ n=でこぼこの強さ cut=形を切りぬく wrap=くり返してはる k=明るさの倍率 c=写真がとどかなかったときの色 */
const MAT={
  pothos:{r:.4,tr:.26,un:['#6f9c55',.42],c:'#3a6a2b'},umbellata:{r:.5,tr:.32,un:['#85b064',.46],c:'#44753a'},benghalensis:{r:.46,tr:.18,un:['#88a878',.56],c:'#35633a'},burgundy:{r:.24,tr:.05,un:['#6b363a',.6],c:'#2c2124'},gajumaru:{r:.33,tr:.2,un:['#66904f',.42],c:'#2f5f30'},olive:{r:.52,tr:.12,un:['#b0bba4',.8],c:'#516849'},
  yucca:{r:.44,tr:.14,un:['#5a824b',.3],c:'#3a6438'},airplant:{r:.8,tr:.16,un:['#a3b099',.4],c:'#8c9e84'},strelitzia:{r:.44,tr:.24,n:.45,un:['#6a9c5a',.5],cut:1,c:'#346a36'},sansevieria:{r:.4,tr:.04,un:['#5d7f5c',.1],wrap:1,c:'#4a6a4c'},agave:{r:.6,tr:0,wrap:1,c:'#6b8878'},eborispina:{r:.57,tr:0,wrap:1,c:'#667f62'},
  monstera:{r:.34,tr:.2,un:['#5c9450',.52],cut:1,c:'#2c6033'},staghorn:{r:.68,tr:.18,un:['#94ab86',.5],cut:1,c:'#5a7f54'},
  albo:{r:.36,tr:.17,un:['#cdd8bb',.24],cut:1,nt:'monstera',c:'#8fae86'},albo2:{r:.36,tr:.17,un:['#cdd8bb',.24],cut:1,nt:'monstera',c:'#8fae86'},gracilius:{r:.5,tr:.16,un:['#86a86e',.5],c:'#3b682f'},pachyleaf:{r:.44,tr:.16,un:['#5d7d48',.35],tex:'gajumaru',c:'#2f4f2c'},
  gracskin:{r:.6,wrap:1,k:1.42,n:.7,c:'#a5a398'},pachybark:{r:.93,wrap:1,k:1.5,n:1.1,c:'#837d73'},
  bark:{r:.94,wrap:1,k:1.85,n:1.2},bark2:{r:.84,wrap:1,k:1.75},bark3:{r:.94,wrap:1,k:1.85,n:1.2},stem:{r:.46,tr:.08,wrap:1,k:1.18},cactus:{r:.54,tr:.03,wrap:1,k:1.35},soft:{r:.5,tr:.25,plain:1},thorn:{r:.5,tr:.3,plain:1}
};
/* 写真は、その植物が部屋に来たときに初めて読みこむ。とどくまでは見せない */
const made={},skins={};
const load=(o,k)=>{o.ok=false;leafPhoto(MAT[k].tex||k,{cut:MAT[k].cut,wrap:MAT[k].wrap,nt:MAT[k].nt}).then(t=>{o.t=t;o.ok=true;o.mats.forEach(m=>wear(m,o))});return o};
const skinOf=k=>skins[k]||(skins[k]=load({mats:[],t:null,ok:false},k));
const wear=(m,s)=>{const o=MAT[m.userData.k];m.visible=s.ok&&!!(s.t||!o.cut);if(!s.ok)return;if(s.t){Object.assign(m,s.t);m.color.setScalar(o.k||1)}else m.color.set(o.c||'#fff');m.needsUpdate=true};
/* とどかなかった写真を、温室を開き直したときに読みこみ直す */
export const retryLeaves=()=>{const L=Object.keys(skins).filter(k=>skins[k].ok&&!skins[k].t);L.forEach(k=>load(skins[k],k));return L.length>0};
const mat=(k,flat)=>{const id=k+(flat?'*':'');if(made[id])return made[id];const o=MAT[k],n=o.n??1,m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:o.r});m.normalScale.set(n,n);m.userData.k=k;if(o.cut){m.alphaTest=.5;m.alphaToCoverage=!flat}if(!o.plain){const s=skinOf(k);s.mats.push(m);wear(m,s)}
  const un=o.un?[...C(o.un[0]),o.un[1]]:[0,0,0,0];
  m.onBeforeCompile=s=>{s.uniforms.uTr={value:o.tr||0};s.uniforms.uUn={value:new THREE.Vector4(...un)};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 ao;varying vec2 vAo;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=ao;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAo;uniform float uTr;uniform vec4 uUn;')
      .replace('#include <color_fragment>','#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,uUn.rgb*(.5+dot(diffuseColor.rgb,vec3(1.6))),uUn.a);\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.245,.105)*(.42+2.6*dot(diffuseColor.rgb,vec3(.3,.6,.1))),vAo.y);') /* 葉の裏と、乾いた色 */
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0||NUM_SPOT_LIGHTS>0
{float back=max(0.,dot(-normal,directLight.direction));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,1.3,.42)*directLight.color*back*uTr;} /* 裏からすける日の光 */
#endif`)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vAo.x*(NUM_SPOT_LIGHTS>0?vec3(1.36,1.30,1.02):vec3(1.,.98,.88));reflectedLight.indirectSpecular*=vAo.x*vAo.x*(1.-.7*vAo.y);reflectedLight.directDiffuse*=mix(1.,vAo.x,.3);reflectedLight.directSpecular*=vAo.x*(1.-.8*vAo.y);')}; /* 葉のかげになる奥ほど暗い */
  m.customProgramCacheKey=()=>'plant';return made[id]=m};
/* 小さな写真をとるとき用。切りぬきのふちが半透明にならない材質に替える */
export const hardEdges=g=>g.traverse(m=>{const k=m.isMesh&&m.material.userData.k;if(k&&MAT[k].cut)m.material=mat(k,1)});

/* ---- 形を組み立てる道具 ---- */
class Geo{
  constructor(){this.p=[];this.c=[];this.t=[];this.i=[];this.w=[];this.dry=null}
  get n(){return this.p.length/3}
  put(v,c,s=0,t=0){this.p.push(v.x,v.y,v.z);this.c.push(c[0],c[1],c[2]);this.t.push(s,t)}
  grid(nu,nv,f,ring){const o=this.n;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const[v,c,s,t]=f(i/nu,j/nv,i,j);this.put(v,c,s,t)}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,d=a+nv+1;this.i.push(a,d,a+1,a+1,d,d+1)}
    if(ring)for(let i=0;i<=nu;i++)this.w.push(o+i*(nv+1),o+i*(nv+1)+nv)}
  /* 太さの変わる管。P=通る点、R=半径。模様は8cmでひと回り */
  tube(P,R,ns,col){const T=P.map((p,i)=>P[min(P.length-1,i+1)].clone().sub(P[max(0,i-1)]).normalize());let n=V(1,0,0);if(abs(T[0].x)>.9)n=V(0,0,1);
    const N=[],B=[],D=[0];T.forEach((t,i)=>{n=n.clone().addScaledVector(t,-n.dot(t)).normalize();N[i]=n;B[i]=V().crossVectors(t,n);if(i)D[i]=D[i-1]+P[i].distanceTo(P[i-1])/.08});const at0=typeof R==='function'?R(0,0):R[0],k=max(1,round(TAU*at0/.08));
    this.grid(P.length-1,ns,(u,v,i)=>{const a=v*TAU,r=typeof R==='function'?R(u,a):R[i];return[P[i].clone().addScaledVector(N[i],cos(a)*r).addScaledVector(B[i],sin(a)*r),typeof col==='function'?col(u,v):col,v*k,D[i]]},true)}
  /* 細いとげ */
  spike(a,b,r,c1,c2=c1,ns=3){const t=b.clone().sub(a).normalize(),n=abs(t.y)<.9?V(0,1,0):V(1,0,0),x=V().crossVectors(t,n).normalize().multiplyScalar(r),y=V().crossVectors(t,x).normalize().multiplyScalar(r),o=this.n;
    for(let k=0;k<ns;k++){const q=k*TAU/ns;this.put(a.clone().addScaledVector(x,cos(q)).addScaledVector(y,sin(q)),c1)}this.put(b,c2);for(let k=0;k<ns;k++)this.i.push(o+k,o+(k+1)%ns,o+ns)}
  mesh(m,ao){if(!this.i.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.t,2));g.setAttribute('ao',new THREE.BufferAttribute(ao(this),2));g.setIndex(this.i);g.computeVertexNormals();
    const n=g.attributes.normal;for(let k=0;k<this.w.length;k+=2){const a=this.w[k],b=this.w[k+1],x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
    const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
}
/* 葉のしげり具合を荒います目で数え、空の光がどれだけ届くかを頂点ごとに求める（0=暗い 1=明るい） */
const shade=geos=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const G of geos)for(let i=0;i<G.p.length;i++){const k=i%3;if(G.p[i]<lo[k])lo[k]=G.p[i];if(G.p[i]>hi[k])hi[k]=G.p[i]}const ext=max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2],.02),s=max(ext/20,.006),N=[0,1,2].map(k=>min(24,floor((hi[k]-lo[k])/s)+1)),D=new Float32Array(N[0]*N[1]*N[2]),cell=(x,y,z)=>x<0||y<0||z<0||x>=N[0]||y>=N[1]||z>=N[2]?-1:x+N[0]*(y+N[1]*z);
  for(const G of geos){const p=G.p;for(let i=0;i<G.i.length;i+=3){const a=G.i[i]*3,b=G.i[i+1]*3,c=G.i[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],A=hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/2,q=cell(floor(((p[a]+p[b]+p[c])/3-lo[0])/s),floor(((p[a+1]+p[b+1]+p[c+1])/3-lo[1])/s),floor(((p[a+2]+p[b+2]+p[c+2])/3-lo[2])/s));if(q>=0)D[q]+=A/(s*s)}}
  const dirs=[[0,1,0,1.4]];for(let i=0;i<6;i++){const a=i*TAU/6;dirs.push([cos(a)*.75,.66,sin(a)*.75,1]);if(i%2)dirs.push([cos(a)*.98,.12,sin(a)*.98,.6])}const tw=dirs.reduce((a,d)=>a+d[3],0);
  return G=>{const o=new Float32Array(G.n*2);for(let i=0;i<G.n;i++){const x=(G.p[i*3]-lo[0])/s,y=(G.p[i*3+1]-lo[1])/s,z=(G.p[i*3+2]-lo[2])/s;let t=0;for(const d of dirs){let q=0;for(let k=1.3;k<8;k+=1.15){const c=cell(floor(x+d[0]*k),floor(y+d[1]*k),floor(z+d[2]*k));if(c<0)break;q+=D[c]}t+=d[3]*exp(-q*.42)}o[i*2]=.2+.8*t/tw;o[i*2+1]=G.dry?G.dry[i]:0}return o}};
/* 葉の置き場所。base=付け根、az=向き(y軸まわり)、el=立ち上がり(0で真上、PI/2で水平)、roll=ねじれ */
/* しおれ具合（0=元気 1=枯れた）。葉がたれ、内側に巻き、枯れると一部が落ちる */
let WT=0,WN=0,WE=2.5,WB=1;const lost=()=>WT===1&&noise(++WN*3.7,1.3,9)<.26;
const at=(base,az,el=0,roll=0)=>new THREE.Matrix4().makeTranslation(base.x,base.y,base.z).multiply(new THREE.Matrix4().makeRotationY(az)).multiply(new THREE.Matrix4().makeRotationX(WT?mix(el,max(el,min(WE,el*.55+1.55)),WT*.8):el)).multiply(new THREE.Matrix4().makeRotationY(roll));
const arc=(y,a0,k)=>abs(k)<1e-4?[y*cos(a0),y*sin(a0),a0]:[(sin(a0+k*y)-sin(a0))/k,(cos(a0)-cos(a0+k*y))/k,a0+k*y];
/* 細長い葉：付け根から+Yへのび、+Z側へ曲がる。表は-Z側。uv(s,u)で模様の場所を選ぶ */
const blade=(G,M,o)=>{const{L,W,prof,a0=0,bend=1,fold=.22,wave=0,wf=3,ph=0,twist=0,nu=8,nv=4,rib,tn=ONE,col,uv=(s,u)=>[s*.5+.5,u]}=o,k=(bend+WT*.9)/L;if(lost())return;G.grid(nu,nv,(u,v)=>{const q=v*2-1,s=rib?Math.sign(q)*pow(abs(q),rib):q,w=prof(u)*W/2*(1-.34*WT),[y,z,a]=arc(u*L,a0,k),tw=twist*u,X=s*w,H=abs(s)*w*(fold+WT*.7)+wave*w*sin(u*wf*TAU+ph+(s>0?0:1.7))*s*s,x=X*cos(tw)-H*sin(tw),h=X*sin(tw)+H*cos(tw),[S,T]=uv(s,u);return[V(x,y+sin(a)*h,z-cos(a)*h).applyMatrix4(M),col?mul(tn,col(u,s)):tn,S,T]})};
/* ハート形の葉。写真の葉 i 枚目の輪郭の内がわを、付け根から放射状に区切って曲げる。na=48の約数 */
const cord=(G,M,o)=>{const{L,sp,i=0,flip=1,wide=1,a0=0,bend=.8,fold=.18,wave=0,nr=4,na=24,tn=ONE,wn=7,ph=0,curl=0}=o,k=(bend+WT*.9)/L,Q=OUT[sp][i],cx=(i%2)*.5+.25,cy=(i>>1?0:.5)+BY*.5;if(lost())return;
  G.grid(nr,na,(r,t,_,j)=>{const s=t*2-1,f=Math.sign(s)*pow(abs(s),1.5)*PI,q=Q[flip>0?j*48/na:48-j*48/na]/1000*pow(r,.85),X=q*sin(f),y=L*q*cos(f),x=X*L*wide*(1-.3*WT),[Y,Z,a]=arc(y,a0,k*(.78+1.1*X*X)),h=(fold+WT*.8)*abs(x)+(wave*sin(f*wn+ph)+curl*(1-cos(f*2+ph)))*r*r*L*abs(X)*2;return[V(x,Y+sin(a)*h,Z-cos(a)*h).applyMatrix4(M),tn,cx+X*flip*LX*.5,cy+q*cos(f)*LY*.5]})};
/* 模様で形を切りぬく葉。画用紙1ますぶんの四角を、葉のように曲げる。y0=付け根の高さ(0〜1) */
const card=(G,M,o)=>{const{L,W,y0=0,a0=0,bend=1,fold=.15,cup=0,wave=0,ph=0,nu=10,nv=8,tn=ONE,cell:[cx,cy,cs],flip=1}=o,k=(bend+WT*.9)/L;if(lost())return;G.grid(nu,nv,(u,v)=>{const s=v*2-1,x=s*W/2*(1-.3*WT),y=(u-y0)*L,[Y,Z,a]=arc(y,a0,k*(.72+.75*s*s)),h=(fold+WT*.8)*abs(x)-cup*x*x/W+wave*W*sin(u*7+ph+(s>0?0:2))*s*s;return[V(x,Y+sin(a)*h,Z-cos(a)*h).applyMatrix4(M),tn,cx+cs*(.5+s*flip*.496),cy+cs*mix(.004,.996,u)]})};
/* 肉厚の葉（アガベ） */
const fat=(G,M,o)=>{const{L,W,T,prof,a0=0,bend=.6,nu=10,nv=12,tn=ONE,col}=o,k=(bend+WT*WB*.7)/L;G.grid(nu,nv,(u,v)=>{const q=v*TAU,w=prof(u)*W/2,t=T*pow(prof(u),.7)*(1-u*.35)*(1-.6*WT),s=sin(q),c=cos(q),x=c*w,h=s>0?s*t*.12+abs(c)*t*.55-t*.15:s*t*.85,[y,z,a]=arc(u*L,a0,k);return[V(x,y+sin(a)*h,z-cos(a)*h).applyMatrix4(M),col?mul(tn,col(u,s)):tn,v<=.5?(.5+.5*c)*.5:1-(.5+.5*c)*.5,u]},true)};
const lance=u=>pow(max(0,sin(PI*pow(cl(u),.72))),.85),oval=u=>pow(max(0,sin(PI*pow(cl(u),.86))),.62);
const audrey=u=>pow(max(0,sin(PI*pow(cl(u),.96))),.6);
/* 横にならべた n 枚の葉の写真から1枚をえらぶ。左右を裏返したものも使う */
const pick=(r,n)=>{const k=floor(r()*n),m=r()<.5?1:-1;return(s,u)=>[(k+.5+s*m*.487)/n,mix(.003,.997,u)]};

/* ---- 種から芽 ----
   双子葉の植物（オリーブ、フィカスのなかま、グラキリス、パキプス）は、2枚の子葉から始まる。
   単子葉の植物は、1枚の葉から始まる（アガベとユッカは細くとがった葉、ほかは、はじめからその植物らしい葉） */
const cotyl=(G,p,k,c,z,el)=>{if(z>.02)for(const s of[0,1])blade(G,at(p,s*PI+.5,el),{L:(.012+.038*k)*z,W:(.006+.026*k)*z,prof:oval,bend:.7,nu:9,nv:6,col:(u,s)=>mc(mc(c,C('#7fae4c'),u*.35),C('#a9cc7c'),sm(.16,.0,abs(s))*.6)})};
const sprout=(k,c,z)=>{const G=new Geo,S=new Geo,h=(.012+.05*k)*z;S.tube([V(0,-.01,0),V(.002*k*z,h*.3,0),V(.0036*k*z,h*.6,.0006),V(0,h,.002*z)],[.0034,.0032,.0029,.0024].map(x=>x*mix(.55,1,z)),8,sh(c,.8));if(k>.12)cotyl(G,V(0,h,0),k,c,z,mix(.15,.62,k));return{soft:G,stem:S}};
const spear=(k,c,z)=>{const G=new Geo;blade(G,at(V(0,-.003,0),.5,.05+.08*k),{L:(.016+.05*k)*z,W:(.005+.0065*k)*z,prof:u=>mix(.7,1,sm(0,.3,u))*pow(max(0,1-pow(cl(u),2.2)),.8),bend:.15+.35*k,fold:.5,nu:12,nv:4,col:u=>mc(mc(C('#cfe0a8'),c,sm(0,.22,u)),C('#8fbb5c'),u*.35)});return{soft:G}};
/* 芽の色、芽の大きさ、若い株が出はじめるときの大きさ、子葉がつく高さ（0なら単子葉）と、その幹の素材 */
const SEEDL={olive:['#3f7f35',.95,.5,.34,'bark'],umbellata:['#3f7f35',1,.5,.32,'bark2'],benghalensis:['#3f7f35',1,.5,.32,'bark2'],burgundy:['#5f6a3c',1,.5,.3,'bark2'],gajumaru:['#3f7f35',.72,.5,.5,'bark2'],gracilius:['#5c8246',.45,.68,.66,'gracskin'],pachypus:['#4d6b3c',.6,.6,.46,'pachybark'],agave:['#4f7f68',.55,.5,0],eborispina:['#557d58',.55,.5,0],yucca:['#3f7f35',1,.5,0]};
const NOSPROUT=new Set(['airplant','staghorn','kinshachi']);
/* i番目の葉の育ち具合：順番に出てきて、少しずつ大きくなる */
const grow=(g,i,n,span=.35,g0=.06)=>sm(0,1,(g-g0-(1-g0-span*.6)*i/max(1,n))/span);

const S={};
/* ポトス */
S.pothos=(g,r,drop)=>{const G=new Geo,W=new Geo,n=7,A=C('#4d7f34'),B=C('#7ea04c');
  const leaf=(p,az,el,s,y,ro=0)=>cord(G,at(p,az,el,(r()-.5)*.4+ro),{L:.108*s,sp:'pothos',i:[0,0,1,1,1,2,3,3][floor(r()*8)],flip:r()<.5?1:-1,wide:mix(.94,1.1,r()),bend:mix(.7,1.2,r()),fold:.22,wave:.03,ph:r()*6,nr:4,na:24,tn:tone(r,.13,y)});
  /* はじめは1本のくきに葉が1枚。ほかのつるは、あとから土の中から出てくる */
  for(let i=0;i<n;i++){const az=i*GA+r()*.5,q=grow(g,i,n,.75,.05),len=mix(mix(i?.004:.06,.03,sm(0,.4,q)),.95,pow(q,1.25))*mix(.75,1.1,r());if(i&&len<.012)continue;const P=[];const rim=.135,up=.07+.05*r();let N=22;
    for(let k=0;k<=N;k++){const t=k/N*len;let x,y;const e=up*2.1;if(t<e){const u=t/e;x=rim*u*1.05;y=sin(u*PI*.62)*up}else{const d=t-e;x=rim*1.05+.045*(1-exp(-d*7));y=sin(PI*.62)*up-d*.96;const f=-drop+.012;if(y<f){x+=(f-y)*.9;y=f+.012*sin(d*40)}}const w=sin(t*9+i*2)*.02;P.push(V(cos(az)*x-sin(az)*w,y,sin(az)*x+cos(az)*w))}
    W.tube(P,u=>mix(.0042,.0022,u)*mix(.45,1,sm(0,.3,len)),6,u=>mc(A,B,u));
    const step=.058;for(let d=.045,j=0;d<len;d+=step,j++){const u=d/len*N,k=floor(u),p=P[k].clone().lerp(P[min(N,k+1)],u-k),s=sm(0,.16,len-d)*mix(1.08,.72,d)*mix(.8,1.12,r());if(s<.08)continue;const side=j%2?1:-1,ph=-az+PI/2+side*mix(1.15,.45,sm(0,.3,d))+(r()-.5)*.3,hang=sm(.1,.3,d);const q=p.clone().add(V(sin(ph)*.035*s,.02*s*(1-hang),cos(ph)*.035*s));W.tube([p,p.clone().lerp(q,.5).add(V(0,.008,0)),q],[.002,.0018,.0016],5,B);leaf(q,ph,mix(.75,1.75,hang)+(r()-.5)*.25,s,sm(.14,0,len-d)*.5)}
    const e=P[N],z=sm(0,.12,len)*mix(.95,.6,sm(.2,.9,len));if(z>.1)leaf(e,-az+PI/2,mix(1.15,1.9,sm(.08,.3,len)),z,.45,mix(1,0,sm(.1,.35,len)))}
  return{pothos:G,stem:W}};
/* アガベの基本形 */
const agave=(G,K,g,r,o)=>{const{n,L,W,T,tip,teeth,open,prof}=o;const N=max(4,floor(mix(5,n,sm(.08,.9,g)))),k=mix(.2,1,pow(sm(.05,1,g),.8));
  for(let i=0;i<N;i++){const f=(i+.5)/N,az=i*GA+.55+r()*.1,el=mix(open,.1,pow(f,.85)),l=L*k*mix(1,.62,pow(f,1.6))*mix(.93,1.05,r()),w=W*k*mix(1,.66,f),M=at(V(cos(PI/2-az)*.012*k*(1-f),.012*k+.05*k*f,sin(PI/2-az)*.012*k*(1-f)),az,el),bend=mix(-.35,.12,f),q0=tone(r,.07);
    fat(G,M,{L:l,W:w,T:T*k,prof,bend,tn:sh(q0,mix(.86,1.14,f)),col:u=>{const q=mix(.7,1,sm(0,.35,u));return[q,q,q]}});
    const pt=(u,s,h=0)=>{const[y,z,a]=arc(u*l,0,(bend+WT*WB*.7)/l);const x=s*prof(u)*w/2;return V(x,y+sin(a)*h,z-cos(a)*h).applyMatrix4(M)};
    const e=pt(1,0),d=e.clone().sub(pt(.93,0)).normalize(),tl=tip*k*mix(.8,1.25,r());if(o.flame){/* 陽炎：ゆらめくように波うつ長いとげ */const x=V().crossVectors(d,V(.3,1,.2)).normalize(),y=V().crossVectors(d,x),p1=r()*TAU,p2=r()*TAU,am=tl*mix(.035,.085,r()),cu=(r()-.5)*.5,P=[],R=[],m=12;for(let q=0;q<=m;q++){const u=q/m;P.push(e.clone().addScaledVector(d,tl*u-.004).addScaledVector(x,am*sin(p1+u*9)*u+cu*tl*u*u*.5).addScaledVector(y,am*sin(p2+u*7.5)*u));R.push(.0046*k*pow(1-u,.85)+.00045)}K.tube(P,R,6,u=>mc(o.tc1,o.tc2,sm(0,.35,u)))}else K.spike(e.clone().addScaledVector(d,-.006*k),e.clone().addScaledVector(d,tl),.0034*k+.0006,o.tc1,o.tc2,6);
    for(const s of[-1,1])for(let q=0;q<teeth;q++){const u=mix(.12,.93,(q+.5)/teeth)+(r()-.5)*.03,a=pt(u,s*.97),b=pt(u+(r()-.62)*.03,s,0).add(pt(u,s).sub(pt(u,0)).normalize().multiplyScalar(o.tl*k*mix(.7,1.4,r())));K.spike(a,b,o.tr*k,o.tc1,o.tc2,4)}}};
S.agave=(g,r)=>{const G=new Geo,K=new Geo;agave(G,K,g,r,{n:26,L:.25,W:.108,T:.028,tip:.03,teeth:9,tl:.011,tr:.0036,tc1:C('#7a5a3a'),tc2:C('#33231a'),open:1.38,prof:u=>mix(.62,1,sm(0,.55,u))*pow(max(0,1-pow(cl(u),3.2)),.62)});return{agave:G,thorn:K}};
S.eborispina=(g,r)=>{const G=new Geo,K=new Geo;agave(G,K,g,r,{n:36,L:.125,W:.044,T:.02,tip:.115,teeth:8,tl:.02,tr:.0027,tc1:C('#a8926c'),tc2:C('#f7efdb'),flame:1,open:1.36,prof:u=>mix(.86,1,sm(0,.35,u))*pow(max(0,1-pow(cl(u),2.6)),.7)});return{eborispina:G,thorn:K}};
/* サンスベリア */
S.sansevieria=(g,r)=>{const G=new Geo,n=14;for(let i=0;i<n;i++){const k=grow(g,i,n,.42,.05);if(k<.02)continue;const f=sqrt((i+.4)/n),az=i*GA,p=V(cos(az)*.062*f,0,sin(az)*.062*f),L=mix(.12,.68,k)*mix(.74,1.06,r()),t0=r(),w=.066*mix(.5,1,k)*mix(.88,1.12,r());
    blade(G,at(p,PI/2-az+(r()-.5)*1.2,.04+.13*f),{L,W:w,prof:u=>mix(.62,1,sm(0,.45,u))*pow(max(0,1-pow(cl(u),4.5)),.7),bend:.12+r()*.22,fold:.34,twist:(r()-.5)*1.7,wave:.05,wf:2.2,ph:r()*6,nu:26,nv:8,tn:tone(r,.09),col:u=>{const q=mix(.62,1,sm(0,.3,u));return[q,q,q]},uv:(s,u)=>[s*.496+.5,t0+u*L/.75]})}return{sansevieria:G}};
/* エアプランツ */
S.airplant=(g,r)=>{const G=new Geo,F=new Geo,n=floor(mix(10,86,sm(.05,.95,g))),k=mix(.3,1,sm(.03,.9,g)),red=sm(.72,1,g),Rd=[2.3,.62,.95];for(let i=0;i<n;i++){const f=i/n,az=i*GA,L=.17*k*mix(1,.5,f)*mix(.82,1.14,r()),q0=tone(r,.1);blade(G,at(V(0,.012+.03*f*k,0),az,mix(1.25,.08,pow(f,.7))),{L,W:.0125*k,prof:u=>pow(1-cl(u),.75),uv:pick(r,6),bend:mix(-.5,.95,f*f)+(r()-.5)*.45,fold:.55,twist:(r()-.5)*.8,nu:10,nv:2,tn:q0,col:u=>mc([1,1,1],Rd,red*sm(.42,.95,f)*sm(0,.4,u)*.85)})}
  if(red>.3)for(let i=0;i<4;i++){const a=i*1.7,p=V(cos(a)*.006,.06*k,sin(a)*.006);F.tube([p,p.clone().add(V(cos(a)*.008,.06*red,sin(a)*.008)),p.clone().add(V(cos(a)*.016,.1*red,sin(a)*.016))],[.0021,.0021,.0005],8,u=>mc(C('#4a2c98'),C('#7a55cc'),u));for(let q=0;q<3;q++){const e=p.clone().add(V(cos(a)*.016,.1*red,sin(a)*.016));F.tube([e.clone().add(V(0,-.01,0)),e.clone().add(V((r()-.5)*.006,.008,(r()-.5)*.006))],[.0004,.0006],4,C('#e6c94a'))}}return{airplant:G,soft:F}};
/* ビカクシダ。wall=板付けのときは前へ、鉢のときは上へのびる */
S.staghorn=(g,r,drop,o={})=>{const G=new Geo,wall=o.wall,k=mix(.25,1,sm(.05,1,g));
  const nS=floor(mix(2,5,sm(.1,.8,g)));for(let i=0;i<nS;i++){const a=i*2.2+r(),z=min(mix(.13,.29,k)*mix(.85,1.1,r()),(o.rad||9)*1.9),v=i===nS-1,tn=v?[.92,1.14,.84]:tone(r,.14);card(G,wall?at(V(cos(a)*.014,sin(a)*.014,.012+i*.005),PI,0,0).multiply(new THREE.Matrix4().makeRotationZ((r()-.5)*.8)):at(V(cos(a)*.02,(o.rad?.02:.006)+i*.004,sin(a)*.02),a,1.42),{L:z,W:z,y0:.4,bend:-.35,fold:0,cup:.45,nu:8,nv:8,cell:[.515,.002,.47],tn,ph:r()*6,wave:.02})}
  const n=9;for(let i=0;i<n;i++){const q=grow(g,i,n,.5,.07);if(q<.05)continue;const f=(i*.618)%1,az=wall?mix(-1.45,1.45,f):i*GA,el=wall?mix(.35,1.0,r()):mix(.3,.95,f),L=mix(.1,.43,q)*mix(.82,1.1,r()),c=floor(r()*3);
    card(G,at(V(sin(az)*.012,wall?.03:.012,wall?.03:cos(az)*.012),az,el,(r()-.5)*.5),{L,W:L,y0:.035,bend:mix(1.15,1.9,r())*(wall?1:.85),fold:.05,cup:-.25,wave:.03,ph:r()*6,nu:14,nv:8,cell:[(c%2)*.5,c>>1?0:.5,.5],flip:r()<.5?1:-1,tn:tone(r,.13,(1-q)*.4)})}
  return{staghorn:G}};
/* 金鯱 */
S.kinshachi=(g,r)=>{const G=new Geo,K=new Geo,k=pow(sm(.02,1,g),.75),R=mix(.018,.165,k),n=floor(mix(11,25,sm(.1,.9,g))),cy=R*.82,A=C('#24592c'),B=C('#4b8a3f'),W=C('#e6dcb0');const rad=(t,a)=>{const w=pow(abs(cos(a*n/2)),.8);return R*mix(.83,1.035,w)};
  G.grid(24,n*8,(u,v)=>{const t=mix(-.88,1.571,u),a=v*TAU,q=rad(u,a),dip=1-.1*sm(.9,1,u),w=abs(cos(a*n/2)),m=noise(t*22,a*n*.7,3);return[V(cos(t)*q*cos(a),cy+sin(t)*q*.94*dip,cos(t)*q*sin(a)),mc(mc(sh(A,.62+.3*m),B,pow(w,1.6)*(.65+.35*m)),W,sm(.955,1,u)*.9),v*n*.5,u*3]},true);
  const m=floor(mix(5,12,k));for(let i=0;i<n;i++){const a=(i*2)*PI/n;for(let j=0;j<m;j++){const t=mix(-.45,1.4,(j+.5)/m),q=R*1.034,p=V(cos(t)*q*cos(a),cy+sin(t)*q*.95,cos(t)*q*sin(a)),o=V(cos(t)*cos(a),sin(t),cos(t)*sin(a)),ax=V(-sin(a),0,cos(a)),up=V().crossVectors(ax,o).normalize(),l=mix(.012,.043,k)*mix(1,.7,sm(.8,1.35,t));for(let s=0;s<11;s++){const c=s<3,f=c?s/3*TAU+j:(s-3)/8*TAU+j*.7,d=o.clone().multiplyScalar(c?1.15:.42).addScaledVector(ax,cos(f)*(c?.3:.85)).addScaledVector(up,sin(f)*(c?.3:.85)-(c?.18:0)).normalize();K.spike(p,p.clone().addScaledVector(d,l*(c?1.15:.82)*mix(.78,1.15,r())),.001+.0008*k*(c?1.2:.8),C('#a8741f'),C(c?'#f0cf6a':'#f3dd8e'))}}}
  for(let i=0;i<340*k;i++){const q=sqrt(r())*R*.3,a=r()*TAU,y=cy+R*.94*(1-.1*sm(.9,1,1-q/R*.6))-q*q*2.2;K.spike(V(cos(a)*q,y-.004,sin(a)*q),V(cos(a)*q*1.1+(r()-.5)*.008,y+mix(.006,.017,r())*k,sin(a)*q*1.1+(r()-.5)*.008),.0012,C('#c9b47a'),C('#f4ecc8'))}return{cactus:G,thorn:K}};
/* モンステラ。斑入り（v=1）は、白と緑の入り方がちがう葉の写真を2枚使い、葉柄にも白いすじを入れる */
const monstera=(g,r,v)=>{const G=new Geo,G2=new Geo,W=new Geo,n=v?10:11,A=C('#4a7c38'),B=C('#67984c'),Wh=C('#e9e8cf');for(let i=0;i<n;i++){const q=grow(g,i,n,.42,.06);if(q<.03)continue;const f=i/(n-1),az=i*GA+.75+r()*.3,h=mix(.2,.62,f)*mix(.55,1.05,q)*mix(.95,1.08,r()),out=mix(.34,.16,f)*mix(.5,1,q),s=mix(.3,mix(.62,1.12,f),q)*mix(.94,1.06,r()),b=V(sin(az)*.03,0,cos(az)*.03),e=V(sin(az)*out,h,cos(az)*out),m=b.clone().lerp(e,.5).add(V(-sin(az)*out*.32,h*.12,-cos(az)*out*.32)),P=[];for(let t=0;t<=9;t++){const u=t/9;P.push(b.clone().multiplyScalar((1-u)*(1-u)).addScaledVector(m,2*u*(1-u)).addScaledVector(e,u*u))}
    W.tube(P,u=>mix(.0098,.0056,u)*mix(.5,1,q)*(1+.35*sm(.9,1,u)),v?12:8,v?(u,q)=>mc(mc(A,B,u),Wh,sm(.47,.53,noise(cos(q*TAU)*1.3+i*3.1+9,sin(q*TAU)*1.3+u*.9+5,7))*.92):u=>mc(A,B,u));const sp=sm(.2,.55,g)*sm(.1,.5,f+.12),c=sp<.18?0:sp<.55?1:i%2?2:3,L=(v?.42:.44)*s;
    card(v&&(i*5+floor(g*3))%7>2?G2:G,at(e,az,1.6+cos(az)*mix(.2,.46,f)+(r()-.5)*.3,.62*sin(az)+(r()-.5)*.35),{L,W:L,y0:.2,bend:mix(.4,.85,r()),fold:.24,cup:.5,wave:.035,ph:r()*6,nu:12,nv:12,cell:[(c%2)*.5,c>>1?0:.5,.5],flip:r()<.5?1:-1,tn:tone(r,v?.045:.12,f>.92&&q<.98?(v?.16:.5):0)})}return v?{albo:G,albo2:G2,stem:W}:{monstera:G,stem:W}};
S.monstera=(g,r)=>monstera(g,r,0);S.albo=(g,r)=>monstera(g,r,1);
/* ストレリチア・オーガスタ */
S.strelitzia=(g,r)=>{const G=new Geo,W=new Geo,n=9,A=C('#4d7a3f'),B=C('#7d9c52');for(let i=0;i<n;i++){const q=grow(g,i,n,.45,.06);if(q<.03)continue;const f=i/(n-1),sd=i%2?1:-1,lean=sd*mix(.62,.1,f)*mix(.5,1,q),off=(r()-.5)*.35,h=mix(.42,1.02,f)*mix(.25,1,q),P=[];for(let t=0;t<=10;t++){const u=t/10,a=lean*u*.75;P.push(V(sd*.016*(1-u)+sin(a)*h*u*.95,h*u*cos(a*.8),off*.18*u))}const e=P[10],d=e.clone().sub(P[9]).normalize(),s=mix(.25,1,q)*mix(.86,1.05,r());
    W.tube(P,u=>mix(.02,.0075,pow(u,.6))*mix(.4,1,q),10,u=>mc(A,B,u));const M=new THREE.Matrix4();const X=V(-d.z,0,1).normalize(),Z=V().crossVectors(X,d).normalize();if(Z.x*sd<0){X.negate();Z.negate()}M.makeBasis(X,d,Z).setPosition(e);M.multiply(new THREE.Matrix4().makeRotationY((r()-.5)*1.1));
    const pf=u=>pow(max(0,sin(PI*pow(cl(u),.8))),.55),k=r()<.5?0:.5,m=r()<.5?1:-1;blade(G,M,{L:.68*s,W:.28*s,prof:pf,bend:mix(1.25,.7,f),fold:.34,wave:.075,wf:3.3,ph:r()*6,nu:24,nv:10,rib:1.5,tn:tone(r,.1,f>.95&&q<.98?.5:0),uv:(x,u)=>[k+.25+x*m*.2485,mix(.004,.996,u)]})}return{strelitzia:G,stem:W}};
/* 木の幹 */
const trunk=(W,o)=>{const{h,rad,bend=0,col,n=12,sway=.03,r,flare=1.35}=o,P=[],a=r()*TAU;for(let i=0;i<=n;i++){const u=i/n;P.push(V(cos(a)*sin(u*PI*1.1)*bend+sin(u*9+a)*sway*u*.35,h*u-.012*(i===0),sin(a)*sin(u*PI*1.1)*bend+cos(u*7+a)*sway*u*.35))}W.tube(P,(u,q)=>rad*mix(flare,.62,pow(u,.5))*(1+.07*sin(q*3+u*8+a)*(1-u*.6)),11,u=>col(u));return P};
/* オリーブ */
S.olive=(g,r)=>{const G=new Geo,W=new Geo,F=new Geo,k=sm(.05,1,g),h=mix(.06,.72,pow(k,.8)),bk=()=>C('#857a6a');if(g>.05){const P=trunk(W,{h,rad:mix(.004,.02,k),bend:.035,col:bk,r,n:10});const nb=floor(mix(3,25,sm(.1,.95,g)));
    const twig=(p,d,len,dep)=>{const Q=[p.clone()],seg=5;let t=d.clone();for(let i=0;i<seg;i++){t.add(V((r()-.5)*.35,.1-.05*dep,(r()-.5)*.35)).normalize();Q.push(Q[i].clone().addScaledVector(t,len/seg))}W.tube(Q,u=>mix(.0042,.0015,u)*mix(.5,1,k)*(dep?.7:1),5,sh(bk(),.9));const m=max(3,floor(len/.021));for(let j=1;j<=m;j++){const u=j/m*seg,i=min(seg-1,floor(u)),q=Q[i].clone().lerp(Q[i+1],u-i),az0=j*1.57+r()*.5,y=sm(.75,1,j/m)*.45;for(const s of[0,PI]){const l=mix(.044,.07,r())*mix(.7,1,k);blade(G,at(q,az0+s,mix(.7,1.2,r()),(r()-.5)*.9),{L:l,W:l*.215,prof:lance,uv:pick(r,4),bend:mix(.1,.6,r()),fold:.28,nu:4,nv:2,tn:tone(r,.15,y)})}if(g>.86&&r()<.05){const c=r()<.55?C('#5b7030'):C('#2c2033'),o=q.clone().add(V((r()-.5)*.03,-.016,(r()-.5)*.03));F.grid(7,9,(a,b)=>{const t=a*PI,f=b*TAU;return[V(o.x+.0068*sin(t)*cos(f),o.y+.0092*cos(t),o.z+.0068*sin(t)*sin(f)),c]},true)}}
      if(!dep&&len>.1)for(let z=0;z<3;z++){const i=1+z,tt=d.clone().applyAxisAngle(V(0,1,0),(z%2?1:-1)*mix(.5,1.1,r())).add(V(0,.2,0)).normalize();twig(Q[i],tt,len*mix(.45,.7,r()),1)}};
    for(let i=0;i<nb;i++){const f=(i+.5)/nb,u=mix(.5,1,pow(f,.8)),p=P[floor(u*10)].clone(),az=i*GA,el=mix(1.2,.12,pow(f,1.3));twig(p,V(sin(az)*sin(el),cos(el),cos(az)*sin(el)),mix(.07,.31,k)*mix(.72,1.05,sin(cl(f*1.15)*PI))*mix(.8,1.12,r()),0)}}
  return{olive:G,bark:W,stem:F}};
/* フィカス・バーガンディ */
S.burgundy=(g,r)=>{const G=new Geo,W=new Geo,T=new Geo,st=3;for(let s=0;s<st;s++){const q=grow(g,s,st,.72,.05);if(q<.03)continue;const a=s*TAU/3+.4,b=V(cos(a)*.035,0,sin(a)*.035),h=mix(.08,[1.05,.82,.62][s],q),P=[];for(let i=0;i<=12;i++){const u=i/12;P.push(b.clone().add(V(cos(a)*.1*u*u+sin(u*8+s)*.006,h*u-.01*(i===0),sin(a)*.1*u*u)))}W.tube(P,u=>mix(.0125,.0058,u)*mix(.45,1,q),9,u=>mc(C('#6b5a4c'),C('#6a4a42'),u));const n=floor(mix(3,[18,15,12][s],q));for(let j=0;j<n;j++){const f=(j+.6)/n,u=mix(.1,.985,f),k=min(11,floor(u*12)),p=P[k].clone().lerp(P[k+1],u*12-k),az=j*GA*1.02+s,z=mix(.55,1,sm(0,.3,q))*mix(.82,1.06,r())*mix(1,.55,sm(.86,1,f)),el=mix(1.25,.5,pow(f,2.2))+(r()-.5)*.25,e=p.clone().add(V(sin(az)*.032*z,.018*z,cos(az)*.032*z)),y=sm(.82,1,f);T.tube([p,p.clone().lerp(e,.5).add(V(0,.004,0)),e],[.003,.0027,.0026],6,C('#7a3432'));
      blade(G,at(e,az,el+.12*cos(az),.25*sin(az)+(r()-.5)*.4),{L:.24*z,W:.122*z,prof:oval,uv:pick(r,3),bend:mix(.4,.85,r()),fold:.24,wave:.03,wf:1.6,ph:r()*6,nu:12,nv:8,rib:1.7,tn:mc(tone(r,.14),[2.1,1.25,1.15],y*.8)})}const t=P[12];T.spike(t,t.clone().add(V(0,.075*mix(.5,1,q),0)),.006*mix(.5,1,q),C('#a5322c'),C('#d0564a'),7)}return{burgundy:G,bark2:W,stem:T}};
/* ウンベラータとベンガレンシス */
const ficusTree=(g,r,o)=>{const G=new Geo,W=new Geo,T=new Geo,k=sm(.05,1,g);if(g>.05){const h=mix(.07,o.h,pow(k,.85)),P=trunk(W,{h:h*.72,rad:mix(.0045,o.rad,k),bend:o.bend*k,col:()=>o.bark,r,n:14}),top=P[14],nb=floor(mix(1,o.nb,sm(.35,.85,g)));for(let b=0;b<nb;b++){const az=b*TAU/max(1,nb)+r()*.8,len=h*mix(.36,.5,r()),el=nb>1?mix(.35,.78,r()):.08,Q=[top.clone().lerp(P[13],.4)];let t=V(sin(az)*sin(el),cos(el),cos(az)*sin(el));for(let i=0;i<8;i++){t.add(V((r()-.5)*.2,.09,(r()-.5)*.2)).normalize();Q.push(Q[i].clone().addScaledVector(t,len/8))}W.tube(Q,u=>mix(o.rad*.62,.0035,u)*mix(.5,1,k),8,u=>mc(o.bark,o.twig,sm(.4,1,u)));const n=floor(mix(4,o.nl,sm(.08,1,g)));for(let j=0;j<n;j++){const f=(j+.5)/n,u=mix(.12,1,f)*7.99,i=floor(u),p=Q[i].clone().lerp(Q[i+1],u-i),a=j*GA+b*1.3,z=mix(.5,1,k)*mix(.78,1.08,r())*mix(1,.6,sm(.86,1,f)),pl=o.pet*z*mix(.8,1.2,r()),e=p.clone().add(V(sin(a)*pl,pl*.55,cos(a)*pl));T.tube([p,p.clone().lerp(e,.55).add(V(0,pl*.12,0)),e],[.0026,.0022,.002],6,o.petc);o.leaf(G,e,a+(r()-.5)*.3,mix(o.hang,.6,pow(f,o.hp))+.2*cos(a)+(r()-.5)*.35,z,r,sm(.84,1,f)*.45,.35*sin(a))}}}return{[o.mat]:G,bark2:W,stem:T}};
S.umbellata=(g,r)=>ficusTree(g,r,{h:1.38,rad:.0145,bend:.1,nb:4,nl:13,pet:.085,petc:C('#8fae5a'),mat:'umbellata',hang:2.05,hp:3,bark:C('#9d9384'),twig:C('#7d8a5a'),leaf:(G,e,a,el,z,r,y,ro)=>cord(G,at(e,a,el,ro+(r()-.5)*.35),{L:.225*z,sp:'umbellata',i:floor(r()*4),flip:r()<.5?1:-1,wide:mix(1.12,1.28,r()),bend:mix(.65,1.2,r()),fold:.14,wave:.05,wn:5,ph:r()*6,nr:6,na:48,tn:tone(r,.12,y)})});
S.benghalensis=(g,r)=>ficusTree(g,r,{h:1.3,rad:.018,bend:.075,nb:4,nl:20,pet:.045,petc:C('#b9c48c'),mat:'benghalensis',hang:1.7,hp:2,bark:C('#b7b0a2'),twig:C('#9a9c78'),leaf:(G,e,a,el,z,r,y,ro)=>blade(G,at(e,a,el,ro+(r()-.5)*.35),{L:.205*z,W:.134*z,prof:audrey,uv:pick(r,4),bend:mix(.35,.75,r()),fold:.18,wave:.06,wf:2,ph:r()*6,nu:14,nv:8,rib:1.5,tn:tone(r,.12,y)})});
/* ユッカ */
S.yucca=(g,r)=>{const G=new Geo,W=new Geo,H=[[0,0,.86],[.075,.03,.52]];H.forEach(([x,z,H0],s)=>{const q=sm(.05,1,s?cl((g-.32)/.68):g);if(q<=(s?.02:.002))return;const h=mix(.02,H0,pow(q,.85)),rad=mix(.012,.034,q)*(s?.85:1),P=[];for(let i=0;i<=16;i++)P.push(V(x+sin(i*.3+s)*.006,h*i/16-.01*(i===0),z));W.tube(P,(u,a)=>rad*mix(1.2,.94,u)*(1+.05*sin(a*5+u*30)+.05*sin(u*h*150)),14,u=>sh(C('#a28763'),.85+.15*sin(u*h*150)));W.grid(1,14,(u,v)=>[V(x+cos(v*TAU)*rad*.94*(1-u)+sin(4.8+s)*.006,h+u*.002,z+sin(v*TAU)*rad*.94*(1-u)),C('#a58f6e'),v,u*.1],true);
    const c=V(x+sin(4.8+s)*.006,h,z),n=floor(mix(10,48,q));for(let i=0;i<n;i++){const f=i/n,az=i*GA+s,L=mix(.12,.48,q)*mix(1,.62,f)*mix(.86,1.1,r());blade(G,at(c.clone().add(V(sin(az)*rad*.35*(1-f),-.022+.035*f,cos(az)*rad*.35*(1-f))),az,mix(1.55,.08,pow(f,.8)),(r()-.5)*.3),{L,W:.035*mix(.6,1,q),prof:u=>mix(.6,1,sm(0,.25,u))*pow(max(0,1-pow(cl(u),2.2)),.85),uv:pick(r,6),bend:mix(.8,.1,f)+(r()-.5)*.3,fold:.4,nu:9,nv:4,tn:tone(r,.12,sm(.85,1,f)*.35)})}});return{yucca:G,bark3:W}};
/* ガジュマル */
S.gajumaru=(g,r)=>{const G=new Geo,W=new Geo,k=sm(.05,1,g),bk=C('#a3957f');if(g>.05){const h=mix(.03,.2,k),R=mix(.006,.03,k),nr=6;for(let i=0;i<nr;i++){const a=i*TAU/nr+.35*r(),o=mix(.02,.092,k)*mix(.75,1.12,r()),P=[],tw=mix(.4,1,r()),fat=i%2?1:mix(.55,.85,r());for(let t=0;t<=11;t++){const u=t/11,x=o*pow(1-u,1.5)*(1+.25*sin(u*PI));P.push(V(cos(a+u*tw)*x,h*u-.014*(1-u),sin(a+u*tw)*x))}W.tube(P,(u,q)=>R*mix(.55,1,sin(cl(u*1.05)*PI*.62))*fat*(1+.16*sin(u*8+i)+.06*sin(q*2+u*9)),11,u=>sh(bk,mix(.8,1.02,u)))}
    const T=[V(0,h*.86,0),V(.006,h*1.15,.004),V(.012,h*1.5,-.004)];W.tube(T,[R*1.25,R*.95,R*.6],11,bk);const c=T[2],nc=floor(mix(2,10,sm(.12,.9,g)));for(let i=0;i<nc;i++){const f=i/max(1,nc-1),a=i*GA,ro=mix(.03,.125,k)*(i?mix(.6,1,r()):0),p=V(c.x+cos(a)*ro,c.y+mix(.03,.15,k)*(i?mix(.24,.8,((i*.618)%1)):1),c.z+sin(a)*ro);W.tube([c.clone().add(V(0,-.02,0)),c.clone().lerp(p,.5).add(V(0,-.008,0)),p],[R*.42,R*.26,R*.12],7,sh(bk,.85));const rr=mix(.028,.08,k),m=floor(mix(14,88,k));for(let j=0;j<m;j++){const y=1-2*(j+.5)/m,q=sqrt(1-y*y),b=j*GA,d=V(cos(b)*q,y,sin(b)*q);if(y<-.6)continue;const v=mix(.72,1.08,r()),e=p.clone().add(V(d.x*rr*v,d.y*rr*.72*v,d.z*rr*v)),l=mix(.024,.042,k)*mix(.8,1.15,r());blade(G,at(e,atan2(d.x,d.z)+(r()-.5)*.9,mix(.3,1.6,r()),(r()-.5)*.8),{L:l,W:l*.56,prof:oval,uv:pick(r,4),bend:mix(.2,.9,r()),fold:.22,nu:5,nv:4,tn:tone(r,.16,d.y>.55&&r()<.4?.55:0)})}}}
  return{gajumaru:G,bark2:W}};

/* ---- 塊根植物 ---- */
/* 向き d(長さ1の矢印)ごとになめらかに変わる数字 0〜1。球のどこにも継ぎ目ができない */
const n3=(d,f,k=0)=>(noise(d.x*f+11.3,d.y*f+7.1,k)+noise(d.y*f+3.7,d.z*f+19.9,k+1)+noise(d.z*f+5.2,d.x*f+13.4,k+2))/3;
const dirOf=(th,az)=>V(sin(th)*cos(az),cos(th),sin(th)*sin(az)),dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const smax=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return max(a,b)+h*h*k*.25};
/* 枝の付け根が、幹へなめらかにつながるふくらみ。A=枝の一覧(d=向き ra=太さ e=幹の表面までの長さ)。ふくらみは先へ行くほど細くし、枝の中にかくれて終わる */
const roots=(q,d,A,k)=>{for(const a of A){const c=dot(d,a.d);if(c<.2)continue;q=smax(q,min(a.ra*2.1/(sqrt(max(0,1-c*c))+a.ra*1.16/a.e),a.e*1.5),k)}return q};
/* ふくらんだ幹。R(d)=中心cから向きdの表面までの距離、q=模様1まいの大きさ(m)。模様は、表面にそった実際の長さで割りつける */
const caudex=(G,c,R,nu,nv,q,R0,col)=>{const k=max(1,round(TAU*R0/q)),L=[],W=[];G.grid(nu,nv,(u,v,_,j)=>{const t=mix(-1.1,PI/2,u),a=v*TAU,d=V(cos(t)*cos(a),sin(t),cos(t)*sin(a)),l=R(d),p=c.clone().addScaledVector(d,l);W[j]=(W[j]||0)+(L[j]?L[j].distanceTo(p):0);L[j]=p;return[p,col(d,l),v*k,W[j]/q]},true)};
/* 曲がりながらのびる枝の通り道 */
const limb=(p,d,len,up,r,n,wob=.1)=>{const P=[p.clone()],t=d.clone();for(let i=0;i<n;i++){t.add(V((r()-.5)*wob,up/n,(r()-.5)*wob)).normalize();P.push(P[i].clone().addScaledVector(t,len/n))}return P};
/* 幹の中心から出て、表面をこえてから曲がりはじめる枝。M=表面に出る所の番号 */
const arm=(c,a,len,up,r,n,wob)=>[c.clone().addScaledVector(a.d,a.e*.55),c.clone().addScaledVector(a.d,a.e*.85),c.clone().addScaledVector(a.d,a.e*1.08),...limb(c.clone().addScaledVector(a.d,a.e*1.26),a.d,len,up,r,n,wob)],M=2;
const tipOf=P=>P[P.length-1].clone().sub(P[P.length-2]).normalize(),flat=t=>{const x=V().crossVectors(t,V(0,1,0));if(x.lengthSq()<.01)x.set(1,0,0);return x.normalize()};
const cap=(i,n)=>i>=n?.02:i>n-1.5?.8:1,flare=i=>1+.6*exp(-pow(max(0,i-.9)/1.15,2)); /* 枝先を閉じる。付け根は、幹にむかって広げる */
/* グラキリスの花。細い筒の先に、5枚の花びらが開く */
const bloom=(F,p,d,z,open,r)=>{const a=C('#9aa53a'),b=C('#f2c813'),q=p.clone().addScaledVector(d,.017*z),X=V().crossVectors(d,abs(d.y)<.9?V(0,1,0):V(1,0,0)).normalize(),Y=V().crossVectors(d,X);F.tube([p,p.clone().addScaledVector(d,.008*z),p.clone().addScaledVector(d,.013*z),q],[.0011*z,.0014*z,.0027*z,.0042*z],7,u=>mc(a,b,sm(.1,.7,u)));
  const s=r()*TAU;for(let i=0;i<5;i++){const f=s+i*TAU/5,o=V().addScaledVector(X,cos(f)).addScaledVector(Y,sin(f)),e=mix(1.35,.30,open),y=o.clone().multiplyScalar(cos(e)).addScaledVector(d,sin(e)),n=o.clone().multiplyScalar(sin(e)).addScaledVector(d,-cos(e)),x=V().crossVectors(y,n);blade(F,new THREE.Matrix4().makeBasis(x,y,n).setPosition(q.clone().addScaledVector(o,.0036*z)),{L:.0155*z,W:.0135*z*mix(.6,1,open),prof:u=>pow(max(0,sin(PI*pow(mix(.1,1,cl(u)),1.25))),.55),bend:mix(-.5,.22,open),fold:.1,wave:.05,ph:i,nu:5,nv:4,col:(u,v)=>mc(C('#e3ab08'),C('#ffdc2e'),sm(.0,.45,u))})}};
/* パキポディウム・グラキリス：風船のようにふくらんだ銀色の幹、細くなりながら立ち上がる枝、対になったとげ、枝先に集まる葉、長い柄の黄色い花 */
S.gracilius=(g,r)=>{const B=new Geo,T=new Geo,L=new Geo,F=new Geo,k=pow(sm(.03,1,g),.85),R=mix(.0135,.105,k),sd=r()*40,na=floor(mix(1.2,5.99,sm(.12,.8,g))),c=V(0,R*.64,0),A=[],sk=[.95,.985,1.04],yg=[.74,.67,.56];
  const egg=d=>(1+.20*(n3(d,1.5,sd)-.5)+.07*(n3(d,4.2,sd+3)-.5))/sqrt((d.x*d.x+d.z*d.z)/(R*R)+d.y*d.y/(R*R*.76));
  for(let i=0;i<na;i++){const d=dirOf(i?mix(.46,1.05,((i*.618)%1))*mix(.75,1,k):.14*k,i*GA+sd);A.push({d,e:egg(d),ra:mix(.0056,.0200,k)*mix(.85,1.15,r())})}
  const rad=d=>roots(egg(d),d,A,R*.42);
  caudex(B,c,rad,58,92,.17,R,d=>{const m=n3(d,2.1,sd+9),y=mix(.62,1.04,sm(-.75,.1,d.y));return sh(mc(sk,[.87,.93,.91],sm(.45,.75,m)*.5),y*(1+.20*(n3(d,3.2,sd+5)-.5)))});
  const thorn=(p,o,ax,l)=>{for(const s of[-1,1])T.spike(p.clone().addScaledVector(ax,s*l*.30),p.clone().addScaledVector(o,l*.94).addScaledVector(ax,s*l*.62).add(V(0,l*.16,0)),l*.17,C('#8b7d6b'),C('#4b4139'),5)};
  const branch=(P,r0,r1,m0,lv)=>{const n=P.length-1,W=i=>mix(r0,r1,sm(0,1,cl((i-m0)/(n-m0))))*(lv?1:flare(i)),D=[0];P.forEach((p,i)=>i&&(D[i]=D[i-1]+p.distanceTo(P[i-1])));B.tube(P,(u,a)=>W(u*n)*cap(u*n,n)*(1+.055*sin(a*2+u*7+lv)),lv?11:16,(u,v)=>sh(mc(sk,yg,sm(.2,1,(lv+cl((u*n-m0)/(n-m0)))/2)),1));
    const len=D[n]-D[m0],m=floor(len/mix(.0095,.0125,k));for(let j=0;j<m;j++){const s=D[m0]+len*mix(.1,.97,(j+.5)/m);let i=m0;while(i<n-1&&D[i+1]<s)i++;const u=(s-D[i])/(D[i+1]-D[i]),p=P[i].clone().lerp(P[i+1],u),t=P[i+1].clone().sub(P[i]).normalize(),x=flat(t),o=x.clone().applyAxisAngle(t,j*GA+lv);thorn(p.addScaledVector(o,W(i+u)*.9),o,V().crossVectors(o,t),mix(.0035,.0080,k)*mix(.7,1.15,r()))}};
  const tips=[];A.forEach((a,i)=>{const P=arm(c,a,mix(.010,.088,k)*mix(.75,1.15,r()),.5,r,11,.08),n=P.length-1,two=k>.42&&(i%3!==2||k>.8),r1=mix(.0042,.0112,k);branch(P,a.ra,r1,M,0);if(!two){tips.push([P[n],tipOf(P),r1]);return}
    const nf=k>.7&&i%2===0?3:2,e=P[n-1],t=tipOf(P),x=flat(t).applyAxisAngle(t,i*1.9);for(let j=0;j<nf;j++){const d=t.clone().addScaledVector(x.clone().applyAxisAngle(t,j*TAU/nf),mix(.45,.85,r())).normalize(),Q=limb(e.clone().addScaledVector(t,-.006),d,mix(.03,.080,sm(.42,1,k))*mix(.7,1.15,r()),.5,r,9,.1);branch(Q,r1*.92,r1*.76,0,1);tips.push([Q[9],tipOf(Q),r1*.76])}});
  /* ずんぐりした幹の上の方に残る、小さなとげのあと */
  for(let i=0;i<floor(30*k);i++){const d=dirOf(mix(.35,1.35,sqrt(r())),r()*TAU);if(A.some(a=>dot(d,a.d)>.96))continue;thorn(c.clone().addScaledVector(d,rad(d)-.0008),d,flat(d),mix(.002,.0042,k)*mix(.6,1.1,r()))}
  const fl=WT>.5?0:sm(.84,1,g),Y=V(0,1,0);tips.forEach(([p,t,q],i)=>{const m=floor(mix(4,tips.length>7?9.9:12.9,k)),Qn=new THREE.Quaternion().setFromUnitVectors(Y,t);for(let j=0;j<m;j++){const f=(j+.4)/m,az=j*GA+i,l=mix(.026,.080,k)*mix(1,.55,pow(f,1.7))*mix(.8,1.12,r()),b=p.clone().addScaledVector(t,-q*mix(1.5,.15,f)),K=new THREE.Matrix4().compose(b,Qn,V(1,1,1)).multiply(at(V(sin(az)*q*.62*(1-f*.6),0,cos(az)*q*.62*(1-f*.6)),az,mix(1.36,.22,pow(f,1.1))+(r()-.5)*.25,(r()-.5)*.35));blade(L,K,{L:l,W:l*mix(.23,.29,r()),prof:u=>pow(max(0,sin(PI*pow(mix(.03,1,cl(u)),.9))),.72),uv:pick(r,4),bend:mix(.85,.05,f)+(r()-.5)*.3,fold:.24,wave:.02,ph:r()*6,nu:9,nv:4,tn:tone(r,.12,sm(.75,1,f)*.45)})}
    if(fl>.15&&i%3===(tips.length>4?1:0)&&i<8){const h=mix(.05,.15,fl)*mix(.8,1.15,r()),a0=r()*TAU,P=limb(p,t.clone().add(V(cos(a0)*.35,.55,sin(a0)*.35)).normalize(),h,.35,r,9,.07);F.tube(P,[.0019,.0017,.0016,.0015,.0015,.0014,.0014,.0014,.0015,.0017],6,u=>mc(C('#7b8a4a'),C('#6c5a3a'),sm(.2,1,u)*.7));const e=P[9],te=tipOf(P),nb=3+floor(r()*2);for(let j=0;j<nb;j++){const f=a0+j*TAU/nb,d=te.clone().multiplyScalar(.62).add(V(cos(f)*.8,.12,sin(f)*.8)).normalize(),w=e.clone().addScaledVector(d,mix(.008,.016,r()));F.tube([e,e.clone().lerp(w,.5).add(V(0,.0012,0)),w],[.0012,.001,.0011],5,C('#8a9148'));const op=j<nb-1?sm(.35,.9,fl)*mix(.85,1,r()):.08;bloom(F,w,d.clone().add(V(0,.25,0)).normalize(),mix(.75,1.12,fl)*(op<.3?.8:1.05),op,r)}}});
  return{gracskin:B,gracilius:L,thorn:T,soft:F}};
/* でこぼこの幹の、こぶの高さ 0〜1。x=ひとまわり n 個ぶんの位置、y=上への位置 */
const knob=(x,y,n,s)=>{let b=0;const X=floor(x),Y=floor(y);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const p=((X+i)%n+n)%n,h=noise(p*7.13+.5,(Y+j)*5.7+.5,s),u=X+i+.5+.55*(noise(p*3.3+.5,(Y+j)*9.1+.5,s+1)-.5)-x,v=Y+j+.5+.55*(noise(p*8.7+.5,(Y+j)*2.9+.5,s+2)-.5)-y,q=mix(.45,.86,h),d=(u*u+v*v)/(q*q);if(d<1)b=max(b,sqrt(1-d)*q)}return b/.86};
/* 小さな丸い葉1枚。a=付け根 d=のびる向き x=横 n=表の向き */
const BIT=[[0,0],[-.9,.3],[-.92,.66],[0,1],[.92,.66],[.9,.3],[0,.5]];
const bit=(G,a,d,x,n,l,w,tn,uv)=>{const o=G.n,f=.16+WT*.5;for(const[s,u]of BIT){const X=s*w*.5,Y=u*l,Z=abs(s)*w*f-u*u*l*.12,[S,T]=uv(s,u);G.p.push(a.x+d.x*Y+x.x*X+n.x*Z,a.y+d.y*Y+x.y*X+n.y*Z,a.z+d.z*Y+x.z*X+n.z*Z);G.c.push(tn[0],tn[1],tn[2]);G.t.push(S,T)}for(let i=0;i<6;i++)G.i.push(o+6,o+i,o+(i+1)%6)};
/* オペルクリカリア・パキプス：こぶだらけの円すい形の幹、ジグザグに折れる細い枝、小さな丸い葉がならぶ羽のような葉 */
S.pachypus=(g,r)=>{const B=new Geo,L=new Geo,k=pow(sm(.03,1,g),.85),R=mix(.0125,.102,k),sd=r()*40,nt=floor(mix(1.2,3.99,sm(.2,.75,g))),c=V(0,R*.5,0),A=[],N=[],bk=[.93,.98,1.05];
  const egg=d=>(1+.24*(n3(d,1.7,sd)-.5))/sqrt((d.x*d.x+d.z*d.z)/(R*R)+d.y*d.y/(R*R*1.12));
  for(let i=0;i<nt;i++){const d=dirOf(i?mix(.55,.85,r())*mix(.7,1,k):.16,i*TAU/max(1,nt-1)*(1+.16*(r()-.5))+sd);A.push({d,e:egg(d),ra:R*(i?mix(.24,.30,r()):.36)})}
  for(let i=0;i<floor(mix(30,170,k));i++){const w=mix(.10,.24,pow(r(),1.7));N.push([dirOf(Math.acos(mix(.995,-.55,r())),r()*TAU),w*w,w*mix(.40,.74,r())])}
  let H=0;const rad=d=>{H=0;for(const[n,w,h]of N){const x=(2-2*dot(d,n))/w;if(x<1)H=max(H,h*sqrt(1-x))}return roots(egg(d),d,A,R*.8)+R*(H*mix(.6,1,k)-.06)};
  caudex(B,c,rad,64,108,.15,R,d=>sh(bk,(.46+.70*sm(0,.13,H))*mix(.74,1.04,sm(-.7,.05,d.y))*(1+.16*(n3(d,5,sd+5)-.5))));
  const leaf=(p,d,l,y)=>{if(lost()||WT===1&&r()<.45)return;const t=d.clone();if(WT)t.lerp(V(d.x*.3,-1,d.z*.3),WT*.75).normalize();const x=flat(t),n=V().crossVectors(x,t).normalize(),m=l>.03?4:3,q0=tone(r,.15,y*.5),tn=mc(sh(q0,.86),mul(q0,[1.45,.74,.55]),cl(y*.75+(r()<.22?.35:0))),uv=pick(r,4),e=p.clone().addScaledVector(t,l).addScaledVector(n,-l*.18);B.tube([p,e],[.0006,.0004],3,[.75,.5,.36]);
    for(let j=1;j<=m;j++){const u=mix(.2,.86,(j-1)/(m-1)),b=p.clone().lerp(e,u),z=l*.32*sin(mix(.26,.8,u)*PI)*mix(.9,1.1,r());for(const s of[-1,1]){const w=x.clone().multiplyScalar(s).addScaledVector(t,.42).addScaledVector(n,.12).normalize();bit(L,b,w,V().crossVectors(w,n).normalize(),n,z,z*.66,tn,uv)}}bit(L,e,t,x,n,l*.29,l*.2,tn,uv)};
  /* 節ごとに向きを変える、細い枝 */
  const twig=(p,d,len,r0,lv)=>{const st=mix(.009,.0165,k)*(lv?.88:1),n=max(2,round(len/st)),P=[p.clone()],t=d.clone().normalize();let x=V().crossVectors(t,V(r()-.5,.3,r()-.5)).normalize();for(let i=0;i<n;i++){const z=t.clone().addScaledVector(x,(i%2?1:-1)*mix(.34,.62,r())).normalize();P.push(P[i].clone().addScaledVector(z,st*mix(.85,1.15,r())));t.add(V((r()-.5)*.16,.045,(r()-.5)*.16)).normalize();x.applyAxisAngle(t,(r()-.5)*.8)}
    B.tube(P,u=>mix(r0,.00085,pow(u,.75))*(lv?1:1.05),lv?4:6,u=>mc([.70,.72,.76],[.50,.45,.43],u));
    for(let i=1;i<=n;i++){const u=i/n,s=i%2?-1:1,o=x.clone().multiplyScalar(s).add(V((r()-.5)*.5,.35,(r()-.5)*.5)).normalize();if(u>(lv?.12:.3)&&(r()<.86||i===n)){const m=i===n?2:r()<.45?2:1;for(let j=0;j<m;j++)leaf(P[i],o.clone().addScaledVector(t,.55).applyAxisAngle(t,j*2.1+(r()-.5)*.6).normalize(),mix(.014,.036,k)*mix(.72,1.12,r()),sm(.7,1,u))}
      if(!lv&&i<n&&i>1&&i%2===0&&r()<mix(.35,.9,k))twig(P[i],o.clone().addScaledVector(t,.75).normalize(),len*mix(.28,.5,r())*(1-u*.45),r0*mix(.6,.4,u),1)}};
  A.forEach((a,i)=>{const P=arm(c,a,mix(.012,i?.115:.15,k)*mix(.85,1.12,r()),i?.5:.12,r,14,.12),n=P.length-1,r1=mix(.0022,.0056,k),D=[0];P.forEach((p,j)=>j&&(D[j]=D[j-1]+p.distanceTo(P[j-1])));const nk=max(4,round(TAU*a.ra/.018)),W=j=>mix(a.ra,r1,pow(cl((j-M)/(n-M)),.72))*(1+(flare(j)-1)*.55),hi=u=>{const j=u*n,b=min(n-1,floor(j));return(D[b]+(D[b+1]-D[b])*(j-b))/.016},bump=u=>1-sm(.35,.95,cl((u*n-M)/(n-M)));
    B.tube(P,(u,z)=>W(u*n)*cap(u*n,n)*(1+.55*bump(u)*mix(.4,1,k)*(knob(z/TAU*nk,hi(u),nk,sd+i)-.4)),k>.4?32:12,(u,z)=>sh(mc(bk,[.70,.68,.68],sm(.45,1,u)),mix(1,.5+.68*knob(z*nk,hi(u),nk,sd+i),bump(u))));
    const nb=floor(mix(1.5,7.99,k))+(i?0:1);for(let j=0;j<nb;j++){const f=nb>1?j/(nb-1):1,u=mix(M+2+(i?0:1.5),n,f),b=min(n-1,floor(u)),pt=P[b].clone().lerp(P[b+1],u-b),t=P[b+1].clone().sub(P[b]).normalize(),x=flat(t).applyAxisAngle(t,j*GA+i),d=t.clone().multiplyScalar(mix(.35,1.1,f)).addScaledVector(x,mix(1,.35,f)).normalize();twig(pt,d,mix(.028,.17,k)*mix(.72,1.12,r())*mix(1,.85,f),mix(.0016,.0040,k),0)}});
  return{pachybark:B,pachyleaf:L}};

/* 乾いた色のまだら。0=みずみずしい 1=すっかり枯れた */
const HARD=new Set(['bark','bark2','bark3','pachybark']);
const dry=(G,st)=>{const a=[0,.16,.5,1][st];G.dry=new Float32Array(G.n);for(let i=0;i<G.n;i++){const x=G.p[i*3],y=G.p[i*3+1],z=G.p[i*3+2];G.dry[i]=st===3?.86+.14*noise(x*30+y*9,z*30-y*17,4):cl(a*(1.9*noise(x*24+y*11,z*24-y*19,4)-.1)+.05*st)}};
/* 水をためる丸い幹（サボテン、グラキリス）は、水がなくなるとしぼむ */
const shrink=(G,k)=>{for(let i=0;i<G.n;i++){const y=G.p[i*3+1];G.p[i*3]=G.p[i*3]*(1-.2*k)+y*.14*k;G.p[i*3+1]=y*(1-.27*k);G.p[i*3+2]*=1-.2*k}};

export const SPECIES=Object.keys(S);
/* その植物の写真がそろったか（まだなら読みこみを始める） */
const NEED={albo:['albo','albo2','stem'],gracilius:['gracilius','gracskin'],pachypus:['pachyleaf','pachybark'],kinshachi:['cactus'],pothos:['pothos','stem'],monstera:['monstera','stem'],strelitzia:['strelitzia','stem'],olive:['olive','bark','stem'],yucca:['yucca','bark3'],gajumaru:['gajumaru','bark2'],burgundy:['burgundy','bark2','stem'],umbellata:['umbellata','bark2','stem'],benghalensis:['benghalensis','bark2','stem']};
export const leavesReady=sp=>!S[sp]||(NEED[sp]||[sp]).map(k=>skinOf(k).ok).every(x=>x);
/* 芽の時期（k=0〜1）。前半は芽、後半は若い株が大きくなり、子葉は幹に残って、しだいにしおれる。終わりが、いつもの姿（9%）につながる */
const G0=.13;   // 芽の時期が終わったときの、若い株の育ち具合
const young=(sp,k,r,drop,opt)=>{const s=SEEDL[sp],size=(L,q)=>{for(const[,G]of L)for(let i=0;i<G.p.length;i++)G.p[i]*=q;return L},own=q=>size(Object.entries(S[sp](G0,r,drop,opt)),q);
  if(!s)return own(mix(.1,1,pow(k,.9)));const[c0,z,q1,hc,bark]=s,c=C(c0);if(k<.5)return Object.entries((hc?sprout:spear)(min(1,k/.45),c,z));
  const t=(k-.5)/.5,L=own(mix(q1,1,t)),w=z*(1-sm(.1,.92,t));if(w<.05)return L;if(!hc)return[...L,...Object.entries(spear(1,c,w))];
  let top=0;for(const[,G]of L)for(let i=1;i<G.p.length;i+=3)top=max(top,G.p[i]);const y=top*hc,T=L.find(x=>x[0]===bark)[1].p;let n=0,x=0,o=0;for(let d=.004;!n&&d<.2;d*=2)for(let i=0;i<T.length;i+=3)if(abs(T[i+1]-y)<d){x+=T[i];o+=T[i+2];n++}
  const G=new Geo;cotyl(G,V(n?x/n:0,y,n?o/n:0),1,mc(c,C('#a3a457'),t*.7),w*.8,mix(.75,1.45,t));return[...L,['soft',G]]};
/* 植物を1つ作る。グループにまとめて返す */
export const makePlant=(sp,g,seed=1,drop=.2,opt={})=>{g=cl(g);const st=opt.st||0;WT=[0,.2,.55,1][st];WN=seed;[WE,WB]={agave:[1.42,.25],eborispina:[1.4,.25],airplant:[1.75,1]}[sp]||[2.5,1];const r=rng(seed*7919+17),grp=new THREE.Group,L=(g<.012?[]:g<.09&&!NOSPROUT.has(sp)?young(sp,(g-.012)/.078,r,drop,opt):Object.entries(S[sp](NOSPROUT.has(sp)?g:G0+(1-G0)*(g-.09)/.91,r,drop,opt))).filter(([,G])=>G.i.length);WT=0;
  if(L.length){if(st)for(const[k,G]of L){if(!HARD.has(k)){dry(G,st);if(k==='gracskin')G.dry=G.dry.map(x=>x*.5)}if(sp==='kinshachi'||sp==='gracilius')shrink(G,[0,.12,.4,1][st]*(sp==='gracilius'?.7:1))}const ao=shade(L.map(x=>x[1]));for(const[k,G]of L)grp.add(G.mesh(mat(k),ao))}grp.userData={sp,g};return grp};
