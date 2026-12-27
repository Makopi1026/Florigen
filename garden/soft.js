/* やわらかい日ざしと、くもった窓。
   日の光は、遠くに置いたスポットライト（ほぼ平行な光）で表す。木もれ日の写真を、その光に重ねられるため。 */
import * as THREE from './lib/three.module.min.js';
import {rng} from './plants.js';
const D=40,NEAR=D-6.5,FAR=D+6.5,HALF=4.6; /* 光までの距離、影を調べる範囲、日のあたる範囲の半径（メートル） */

/* 影のふち。さえぎる物から離れるほどぼける。SPREAD=1m離れるごとに広がる幅（ガラスごしの光なので、晴れた日の直射より大きい） */
const SPREAD=.055,MAXR=.085,f=x=>x.toFixed(6);
const C=THREE.ShaderChunk,i=C.shadowmap_pars_fragment.indexOf('float getShadow('),j=C.shadowmap_pars_fragment.indexOf('return mix( 1.0, shadow, shadowIntensity );',i);
if(i>0&&j>i)C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.slice(0,i)+`float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
	vec3 p = shadowCoord.xyz / shadowCoord.w, dx = dFdx( p ), dy = dFdy( p );
	float shadow = 1.0, det = dx.x * dy.y - dx.y * dy.x;
	/* 面のかたむきの分だけ、比べる深さをずらす（面が自分の影で汚れないように） */
	vec2 g = abs( det ) > 1e-14 ? vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det : vec2( 0.0 );
	float reach = min( 1.0, 1.4 / max( length( g ), 1e-6 ) );
	p.z += shadowBias;
	if ( p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0 && p.z <= 1.0 ) {
		float t = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), sum = 0.0, n = 0.0;
		t += shadowRadius * 2.3999632; /* 重ねて描くとき、1枚ごとに向きを変える */
		for ( int k = 0; k < 9; k ++ ) {
			float a = float( k ) * 2.3999632 + t; vec2 o = sqrt( ( float( k ) + 0.5 ) / 9.0 ) * reach * ${f(MAXR/HALF/2)} * vec2( cos( a ), sin( a ) );
			float z = unpackRGBAToDepth( texture2D( shadowMap, p.xy + o ) );
			if ( z < p.z + dot( g, o ) ) { sum += z; n += 1.0; }
		}
		if ( n > 0.0 ) {
			float gap = ${f(NEAR*FAR)} / ( ${f(FAR)} - p.z * ${f(FAR-NEAR)} ) - ${f(NEAR*FAR)} / ( ${f(FAR)} - sum / n * ${f(FAR-NEAR)} );
			float w = clamp( gap * ${f(SPREAD/HALF/4)}, ${f(.004/HALF/2)}, reach * ${f(MAXR/HALF/2)} );
			shadow = 0.0;
			for ( int k = 0; k < 16; k ++ ) {
				float a = float( k ) * 2.3999632 + t; vec2 o = sqrt( ( float( k ) + 0.5 ) / 16.0 ) * w * vec2( cos( a ), sin( a ) );
				shadow += texture2DCompare( shadowMap, p.xy + o, p.z + dot( g, o ) );
			}
			shadow /= 16.0;
		}
	}
	`+C.shadowmap_pars_fragment.slice(j);

export const makeSun=()=>{const sun=new THREE.SpotLight('#fff',3,0,Math.atan(HALF/D),0,0),white=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;sun.map=white;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.near=NEAR;sun.shadow.camera.far=FAR;sun.shadow.radius=0;sun.shadow.bias=-.0003;sun.shadow.normalBias=.012;sun.target.position.set(.1,.4,.2);
  sun.aimFrom=d=>sun.position.copy(d).multiplyScalar(D).add(sun.target.position);sun.leaves=t=>{sun.map=t||white};return sun};

/* 窓のくもり。白いほど曇っている。2×2のます：[腰窓A][腰窓B] / [上の窓][屋根] */
export const mistTexture=()=>{const S=512,c=document.createElement('canvas'),r=rng(23);c.width=c.height=S*2;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,S*2,S*2);
  const puff=(x,y,q,a)=>{const l=g.createRadialGradient(x,y,0,x,y,q);l.addColorStop(0,`rgba(255,255,255,${a})`);l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(x-q,y-q,q*2,q*2)};
  [[0,0,.42,1],[1,0,.36,1],[0,1,.17,.45],[1,1,.12,.3]].forEach(([X,Y,k,w])=>{g.save();g.translate(X*S,Y*S);g.beginPath();g.rect(0,0,S,S);g.clip();g.fillStyle='rgba(255,255,255,.07)';g.fillRect(0,0,S,S);
    const l=g.createLinearGradient(0,S,0,S*.25);l.addColorStop(0,`rgba(255,255,255,${k})`);l.addColorStop(.35,`rgba(255,255,255,${k*.42})`);l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,S,S);
    for(let i=0;i<70*w;i++){const y=1-Math.pow(r(),2.2)*.8;puff(r()*S,y*S,30+r()*90,.05+.05*r())}
    for(const[x,y]of[[0,1],[1,1],[0,0],[1,0]])puff(x*S,y*S,110+r()*60,y?.3*w+.06:.1);
    for(let i=0;i<4;i++){const e=[[0,0,14,S],[S-14,0,14,S],[0,0,S,10],[0,S-20,S,20]][i];g.fillStyle='rgba(255,255,255,.07)';g.fillRect(...e)}
    /* 水のつぶと、流れたあと */
    for(let i=0;i<900*w;i++){const y=1-Math.pow(r(),1.7),q=.5+r()*1.1;g.globalAlpha=.1+.22*r();g.fillStyle=r()<.7?'#fff':'#000';g.beginPath();g.arc(r()*S,y*S,q,0,7);g.fill()}
    for(let i=0;i<4*w;i++){const x=20+r()*(S-40),y0=S*(.35+.4*r()),y1=S*(.8+.2*r());let u=x;g.strokeStyle='#000';g.globalAlpha=.16;g.lineWidth=1.4+r()*1.4;g.beginPath();g.moveTo(u,y0);for(let y=y0;y<y1;y+=14){u+=(r()-.5)*2.4;g.lineTo(u,y)}g.stroke();g.globalAlpha=.3;g.fillStyle='#fff';g.beginPath();g.ellipse(u,y1,1.5,2.2,0,0,7);g.fill()}
    g.globalAlpha=1;g.restore()});
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
