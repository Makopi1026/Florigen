/* Florigen 配布版：電波がなくても開けるように、ファイルをこの端末にためておく。新しい版が出たら、変わったファイルだけを取り直す。
   学習の記録（localStorage）には、さわらない。このファイルは build.py が作る */
const V='__V__',F=__FILES__,CORE=__CORE__;
const NAME='sd-files',ROOT=registration.scope,keyOf=p=>ROOT+p+'?h='+F[p];
/* 取ってきたものが、この版のものかを確かめてからためる（配信元に古いファイルが残っていることがある） */
const load=async p=>{const r=await fetch(keyOf(p),{cache:'no-cache'});if(!r.ok)return{r};const b=await r.arrayBuffer(),d=new Uint8Array(await crypto.subtle.digest('SHA-256',b)),ok=[...d.slice(0,6)].map(x=>x.toString(16).padStart(2,'0')).join('')===F[p],h={'Content-Type':r.headers.get('Content-Type')||'application/octet-stream','Content-Length':String(b.byteLength)};return{r:new Response(b,{status:200,headers:h}),ok}};
const STUCK=['eb06628326ce','77bc0983d4c6','708ce799cbb0','59eed4c5bf90','3dc2febeecaa','0b5aba4fdd3f','e7402db0d116','27fb9b267cfa'];
const busy=new Map,fill=p=>{let j=busy.get(p);if(!j){j=(async()=>{const c=await caches.open(NAME);if(await c.match(keyOf(p)))return;const{r,ok}=await load(p);if(ok)await c.put(keyOf(p),r)})().finally(()=>busy.delete(p));busy.set(p,j)}return j};
addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(NAME),L=CORE.slice(),run=async()=>{for(let p;p=L.shift();){if(await c.match(keyOf(p)))continue;const{r,ok}=await load(p);if(!ok)throw Error('まだ新しいファイルが届いていません: '+p);await c.put(keyOf(p),r)}};await Promise.all([run(),run(),run(),run()]);
  /* 2026年12月27日18時より前の版は、登録の画面が出ているあいだ、入れかえが止まっていた。その版が残っている端末では、待たずに入れかわる */
  if((await c.keys()).some(q=>STUCK.includes(q.url.split('/web.js?h=')[1])))await skipWaiting()})()));
addEventListener('activate',e=>e.waitUntil((async()=>{const c=await caches.open(NAME),keep=new Set(Object.keys(F).map(keyOf));for(const q of await c.keys())if(!keep.has(q.url))await c.delete(q);await clients.claim()})()));
addEventListener('message',e=>{if(e.data==='go')skipWaiting()});
/* 曲は、一部分ずつ求められる（Range）。ためてあれば必要な所を切り出し、なければそのまま流しながら、裏でためる */
const part=async(res,range)=>{const b=await res.blob(),m=/^bytes=(\d*)-(\d*)$/.exec(range.trim());if(!m||!m[1]&&!m[2])return new Response(b,{headers:{'Content-Type':res.headers.get('Content-Type')}});let a=m[1]?+m[1]:Math.max(0,b.size-+m[2]),z=m[1]&&m[2]?Math.min(+m[2],b.size-1):b.size-1;if(a>=b.size||a>z)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${b.size}`}});return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type'),'Content-Range':`bytes ${a}-${z}/${b.size}`,'Content-Length':String(z-a+1),'Accept-Ranges':'bytes'}})};
addEventListener('fetch',e=>{const q=e.request,u=q.url.split(/[?#]/)[0];if(q.method!=='GET'||!u.startsWith(ROOT))return;const p=decodeURIComponent(u.slice(ROOT.length))||'index.html';if(!Object.hasOwn(F,p))return;
  const range=q.headers.get('range'),media=/^audio\/(piano|guitar)\//.test(p);
  e.respondWith((async()=>{const c=await caches.open(NAME),hit=await c.match(keyOf(p));if(hit)return range?part(hit,range):hit;if(media){e.waitUntil(new Promise(y=>setTimeout(y,4000)).then(()=>fill(p)).catch(()=>{}));return fetch(q)}
    const{r,ok}=await load(p);if(ok)await c.put(keyOf(p),r.clone());return range&&r.ok?part(r,range):r})().catch(err=>{if(q.mode==='navigate')return new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:18px/1.7 sans-serif;padding:24px">通信できませんでした。電波のある所で、もう一度開いてください。</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}});throw err}))});
