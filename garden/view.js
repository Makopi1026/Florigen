/* 温室の外の景色。実際に撮影された360度の写真（Poly Haven、CC0）を、大きな球の内側にはる。
   名前.webp＝ガラスごしに見えるように、やわらかくぼかした写真。
   名前-light.webp＝光の強さの写真（1段=1/16。部屋の明かりと映りこみに使う）。
   どちらも pano/soft.py で、同じ1枚の写真から作っている。leaf.webp＝木もれ日（森の写真を下から見上げて作った）。 */
import * as THREE from './lib/three.module.min.js';
/* sun=[方位（正面0、右が+）, 高さ]。e=日ざしの強さ、sc=日ざしの色、leaf=木もれ日、x=明るさの合わせ方、env=まわりからの光、hue=その色の濃さ、mist=窓のくもりの色と濃さ、bulb=電球 */
export const VIEWS={
  forest:{en:'Forest',sun:[90,48],e:26,sc:'#fff0d2',leaf:1,x:.88,env:.75,hue:.6,mist:['#eef6f1',.6],bulb:0},
  woods:{en:'Woods',sun:[71,46],e:20,sc:'#fff0d2',leaf:1,x:1.1,env:.75,hue:.6,mist:['#eef6f1',.6],bulb:0},
  stream:{en:'Stream',sun:[78,54],e:18,sc:'#fff0d2',leaf:1,x:1.85,env:.75,hue:.6,mist:['#eef6f1',.6],bulb:0},
  night:{en:'Night',sun:[71,46],e:1.6,sc:'#a9c4ff',leaf:1,x:1.05,env:.8,hue:.8,mist:['#6d86a6',.4],bulb:1},
  garden:{en:'Garden',sun:[-111,59],e:5.6,sc:'#fff4e4',x:1.25,env:1.15,hue:.48,mist:['#f1f6f7',.6],bulb:0},
  hills:{en:'Hills',sun:[72,43],e:9.5,sc:'#fff0da',x:.78,env:1.45,hue:.5,mist:['#f1f6f7',.6],bulb:0},
  roses:{en:'Roses',sun:[80,66],e:5.2,sc:'#fff4e4',x:1.05,env:1.1,hue:.5,mist:['#f1f6f7',.6],bulb:0}
};
export const sunDir=v=>{const[a,e]=v.sun.map(d=>d*Math.PI/180);return new THREE.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))};
const VS='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const AT='vec2 at(vec3 n){return vec2(atan(n.x,-n.z)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.14159265+.5);}';
export const makeView=(R,redraw)=>{const L=new THREE.TextureLoader,get=(u,mip)=>L.loadAsync('garden/view/'+u+'.webp').then(t=>{t.colorSpace=THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=!!mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;return t});
  const ball=(uniforms,frag)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(30,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms,vertexShader:VS,fragmentShader:'varying vec3 d;'+AT+frag}));o.frustumCulled=false;return o};
  const u={pic:{value:null},on:{value:0},lod:{value:0},base:{value:new THREE.Color('#c4d6cc')}};
  const dome=ball(u,`uniform sampler2D pic;uniform float on,lod;uniform vec3 base;
/* 縮小した写真を、なめらかに引きのばして取り出す（lodが1ふえるごとに、ぼけが2倍になる） */
vec4 w(float v){vec4 n=vec4(1.,2.,3.,4.)-v,s=n*n*n;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;return vec4(x,y,z,6.-x-y-z)/6.;}
vec3 cubic(vec2 uv,float l){vec2 z=vec2(textureSize(pic,int(l))),p=uv*z-.5,f=fract(p);p-=f;vec4 a=w(f.x),b=w(f.y),c=p.xxyy+vec2(-.5,1.5).xyxy,s=vec4(a.xz+a.yw,b.xz+b.yw),o=(c+vec4(a.yw,b.yw)/s)/z.xxyy;float x=s.x/(s.x+s.y),y=s.z/(s.z+s.w);
 return mix(mix(textureLod(pic,o.yw,l).rgb,textureLod(pic,o.xw,l).rgb,x),mix(textureLod(pic,o.yz,l).rgb,textureLod(pic,o.xz,l).rgb,x),y);}
void main(){vec2 q=at(normalize(d));float l=floor(lod);vec3 c=mix(base,mix(cubic(q,l),cubic(q,l+1.),lod-l),on);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(g-.5)/255.,1.);}`);dome.renderOrder=-10;
  /* 光の写真をはった球。映りこみ用の絵を作るときだけ使う */
  const h={t:{value:null},q:{value:1}},glow=ball(h,'uniform sampler2D t;uniform float q;void main(){vec3 c=exp2(texture2D(t,at(normalize(d))).rgb*16.-8.);gl_FragColor=vec4(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,q),1.);}');
  let want='';const drop=x=>{if(x.value){x.value.dispose();x.value=null}};
  /* lit()は光の写真がとどいたとき、部屋の明かりを作り直すために呼ぶ */
  const load=async(k,lit)=>{want=k;const[p,l]=await Promise.all([get(k,1),get(k+'-light')]);if(want!==k){p.dispose();l.dispose();return}drop(u.pic);drop(h.t);u.pic.value=p;h.t.value=l;u.on.value=0;lit();
    const t0=performance.now(),step=()=>{if(want!==k)return;u.on.value=Math.min(1,(performance.now()-t0)/350);redraw();if(u.on.value<1)requestAnimationFrame(step)};step()};
  return{dome,glow,load,hue:v=>{h.q.value=v},leaf:()=>get('leaf'),
    /* 画面に小さく映るとき（スマホなど）も、くっきり見えすぎないようにする。deg=ぼけの大きさ（度）。もとの写真のぼけは約0.2度 */
    soft:deg=>{u.lod.value=Math.max(0,Math.min(5,Math.log2(Math.sqrt(Math.max(1e-6,deg*deg-.04))/.115)))}}};
