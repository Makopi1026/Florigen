/* 床・壁・木・土の素材。実物を撮影した写真（Poly Haven、CC0。pano/tex.py で切り出し）をはる。
   写真がとどくまでは、その写真の平均の色で見せておく。 */
import * as THREE from './lib/three.module.min.js';
const L=new THREE.TextureLoader,jobs=[],made={};
const get=(u,color)=>L.loadAsync('garden/tex/'+u+'.webp').then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t});
/* photoMat('floor','#8d8577',{n:1,r:1},{...}) … n=でこぼこの写真も使う（nt=その写真の名前。色ちがいで同じものを使うとき）、r=つやの写真も使う */
export const photoMat=(k,avg,{n,r,nt=k}={},o={})=>made[k]||(()=>{const m=made[k]=new THREE.MeshStandardMaterial({color:avg,...o});
  left++;jobs.push(Promise.all([get(k,1),n&&get(nt+'-n'),r&&get(k+'-r')]).then(([c,b,g])=>{const q=m.userData.rep;if(q)[c,b,g].forEach(t=>t&&t.repeat.set(...q));m.map=c;m.color.set(o.color||'#fff');if(b){m.normalMap=b;m.normalScale.setScalar(n)}if(g)m.roughnessMap=g;m.needsUpdate=true}).catch(e=>console.warn(e)).then(()=>{left--;setTimeout(()=>tell(),0)}));return m})();
/* 1つの素材に、写真を何枚かはる。maps={map:['leaf/urajiro',1],normalMap:['pot/mochi-n',0,くり返しu,v]} … 2つめは色の写真かどうか。then=とどいたあとにすること */
export const dressUp=(m,maps,then)=>{left++;jobs.push(Promise.all(Object.entries(maps).map(([k,[u,color,a,b]])=>L.loadAsync('garden/'+u+'.webp').then(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;if(a)t.repeat.set(a,b||a);m[k]=t}))).then(()=>{then?.(m);m.needsUpdate=true}).catch(e=>console.warn(e)).then(()=>{left--;setTimeout(()=>tell(),0)}));return m};
/* いままでに頼んだ写真が全部とどいたら（またはあきらめたら）知らせる */
export const texReady=()=>Promise.all(jobs);

/* 鉢の絵（garden/pot。作り方は pano/pot.py）。名前.webp=色  -n=でこぼこ  -m=かげ・つや・金属。とどくまでは平均の色で見せ、とどかなければ、温室を開き直したときにもう一度読む */
const pots=new Map;
const dress=k=>{const p=pots.get(k);p.on=1;left++;Promise.all(['','-n','-m'].map((x,i)=>L.loadAsync('garden/pot/'+k+x+'.webp').then(t=>{t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;if(!i)t.colorSpace=THREE.SRGBColorSpace;return t}))).then(([c,n,m])=>{Object.assign(p.m,{map:c,normalMap:n,aoMap:m,roughnessMap:m,metalnessMap:m,roughness:1,metalness:1});p.m.color.set('#fff');p.m.needsUpdate=true;p.on=2}).catch(e=>{console.warn(e);p.on=0;lost()}).then(()=>{left--;setTimeout(()=>tell(),0)})};
export const potSkin=(k,c,[r,q],o={})=>{if(!pots.has(k)){pots.set(k,{m:new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q,...o}),on:0});dress(k)}return pots.get(k).m};
export const retryPots=()=>{let n=0;pots.forEach((p,k)=>{if(!p.on){dress(k);n++}});return n>0};

/* 植物の葉と樹皮の写真（garden/leaf。作り方は pano/leaf.py）。とどかないときは1度だけやり直し、だめなら null を返す */
let left=0,tell=()=>{},lost=()=>{};
export const onLeaf=(f,g)=>{tell=f;lost=g};
export const leafBusy=()=>left>0;
export const leafPhoto=(k,{cut,wrap,nt=k}={})=>{const one=(n,color)=>{const go=()=>L.loadAsync('garden/leaf/'+n+'.webp');return go().catch(()=>new Promise(r=>setTimeout(r,1500)).then(go)).then(t=>{if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t})};left++;
  return Promise.all([one(k,1),one(nt+'-n'),cut&&one(nt+'-a')]).then(([map,normalMap,alphaMap])=>alphaMap?{map,normalMap,alphaMap}:{map,normalMap}).catch(e=>{console.warn(e);lost();return null}).then(t=>{left--;setTimeout(()=>tell(),0);return t})};
