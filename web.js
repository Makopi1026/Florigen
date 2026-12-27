/* Florigen 配布版だけの処理：ファイルの保存、ホーム画面への追加の案内、電波のない所での動作、新しい版への入れかえ。
   学習の記録は、この端末のブラウザの中（localStorage の sd1.*）にある。先生への送信は school.js がする */
(()=>{
const V='2026.12.27-1402',ua=navigator.userAgent,ipad=/iPad/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,ios=ipad||/iPhone|iPod/.test(ua),app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const el=(t,x={},...c)=>{const n=document.createElement(t);for(const[k,v]of Object.entries(x))k in n&&k!=='style'?n[k]=v:n.setAttribute(k,v);n.append(...c);return n},br=t=>t.replace(/\|/g,'<wbr>');

/* ---- ファイルの保存 ---- iPadとiPhoneは共有の画面（「“ファイル”に保存」、AirDrop、Classroomなど）、ほかはダウンロード */
const share=f=>navigator.share({files:[f]}).catch(e=>{throw e.name==='AbortError'?{code:'declined'}:e});
/* ファイル作りに時間がかかると、共有の画面を自動では開けない。そのときは、もう一度押してもらう */
const again=f=>new Promise((ok,ng)=>{const d=el('dialog',{innerHTML:br(`<h3>ファイルが|できました</h3><p style="margin-top:8px;word-break:keep-all;overflow-wrap:anywhere">保存する|場所や、|送る|相手を|選んでください。</p><div class="row" style="margin-top:20px;justify-content:flex-end"><button class="k" data-x>やめる</button><button class="k hot" data-o>保存・共有</button></div>`)}),end=()=>{d.close();d.remove()};
  d.querySelector('[data-x]').onclick=()=>{end();ng({code:'declined'})};d.addEventListener('cancel',()=>{d.remove();ng({code:'declined'})});d.querySelector('[data-o]').onclick=()=>share(f).then(()=>{end();ok()},e=>{end();ng(e)});document.body.append(d);d.showModal()});
const save=async(name,blob)=>{const f=new File([blob],name,{type:blob.type});if(ios&&navigator.canShare?.({files:[f]})){try{return await share(f)}catch(e){if(e?.name==='NotAllowedError')return again(f);throw e}}
  const u=URL.createObjectURL(blob),a=el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
window.SDWEB={v:V,ios,ipad,app,save};

/* 画面の上のふちの色を、ページの色に合わせる */
const root=document.documentElement,tint=()=>document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(root).getPropertyValue('--bg').trim());new MutationObserver(tint).observe(root,{attributes:true,attributeFilter:['data-body']});

/* ---- ホーム画面への追加の案内 ---- Safariのままだと、しばらく開かないうちに記録が消えることがある。ホーム画面のアプリとは記録も別になるので、使い始める前に追加してもらう */
const icon=`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.2M8 6.800l4-3.900 4 3.900M8.500 9.500H6.200A1.200 1.200 0 0 0 5 10.700v9.100A1.200 1.200 0 0 0 6.200 21h11.600a1.200 1.200 0 0 0 1.200-1.200v-9.100a1.200 1.200 0 0 0-1.200-1.200h-2.300"/></svg>`;
const intro=()=>{const safari=/Safari\//.test(ua)&&!/CriOS|FxiOS|EdgiOS|GSA|Line\//.test(ua),used=(()=>{try{return JSON.parse(localStorage.getItem('sd1.log')||'[]').length}catch(e){return 0}})();
  const n=el('div',{id:'ins',role:'dialog','aria-modal':'true','aria-labelledby':'inst'});n.innerHTML=br(`<style>#ins{position:fixed;inset:0;z-index:95;overflow:auto;background:var(--bg);display:grid;padding:28px 20px}#ins>div{margin:auto;width:min(620px,100%);background:var(--body);border-radius:34px;padding:clamp(22px,4vw,38px);box-shadow:0 26px 50px -24px var(--shade)}#ins header{display:flex;gap:18px;align-items:center}#ins header img{width:84px;height:84px;border-radius:19px;box-shadow:0 6px 16px -6px var(--shade),0 0 0 1px var(--edge);flex:none}#ins h2{font-size:clamp(23px,3.4vw,30px);line-height:1.3;word-break:keep-all}#ins p,#ins li{word-break:keep-all;overflow-wrap:anywhere;line-break:strict}#ins ol{list-style:none;margin:24px 0 20px;padding:0;counter-reset:s;display:grid;gap:14px}#ins li{counter-increment:s;display:grid;grid-template-columns:38px minmax(0,1fr);gap:12px;align-items:start;font-size:17px;line-height:1.6}#ins li::before{content:counter(s);display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--hot);color:var(--hotink);font:600 18px/1 "Outfit",sans-serif}#ins li>span{padding-top:4px}#ins li b{white-space:nowrap}#ins li svg{vertical-align:-6px;color:var(--teal);margin:0 1px}#ins .why{background:var(--body2);border-radius:18px;padding:12px 16px;font-size:15px}#ins .lnk{margin-top:16px;min-height:44px}</style><div><header><img src="icons/icon-180.png" alt=""><h2 id="inst">ホーム画面に|追加して|使います</h2></header>
  <ol>${safari?'':'<li><span><b>Safariで|開き直す</b><br>いまは|別の|アプリの|中で|開いています。</span></li>'}<li><span>${ipad?'画面の|右上の|':''}共有ボタン${icon}を|押す</span></li><li><span><b>「ホーム画面に追加」</b>を|選ぶ<br><span class="sub">見あたらない|ときは、|「表示を増やす」か|「その他」を|押します。</span></span></li><li><span><b>「追加」</b>を|押す<br><span class="sub">「ウェブアプリとして開く」が|出たら、|オンの|ままに|します。</span></span></li><li><span>ホーム画面に|できた|<b>Florigen</b>から|開く</span></li></ol>
  <p class="why">${used?'この|Safariに、|もう|記録が|あります。|追加した|あと、|ここで|「ファイルに保存」した|ものを、|アプリで|読み込んでください。':'Safariの|まま|使うと、|1週間|使わなかった|ときに|記録が|消える|ことが|あります。|ホーム画面から|開いた|ときの|記録とも、|別々に|なります。'}</p><button class="lnk" id="insx">${used?'この|Safariの|記録を|開く':'追加せずに、|ためしてみる'}</button></div>`);
  document.body.append(n);const rest=[...document.body.children].filter(x=>x!==n&&!/SCRIPT|STYLE/.test(x.tagName));rest.forEach(x=>x.inert=true);n.querySelector('#insx').onclick=()=>{try{sessionStorage.setItem('sd-skip','1')}catch(e){}rest.forEach(x=>x.inert=false);n.remove();window.SDSCHOOL?.start()}};

/* ---- 新しい版 ---- 開いた直後か、もどってきた直後で、何もしていないときは自動で入れかえる。学習や入力の途中なら知らせるだけにする */
const SW=navigator.serviceWorker;let next=null,seen=performance.now(),told=false,mine=false,late=false;
const apply=()=>{if(!next)return;mine=true;try{sessionStorage.setItem('sd-up','1')}catch(e){}next.postMessage('go')};
const offer=w=>{next=w;const busy=!window.SD||SD.busy()||!!document.getElementById('reg');if(!busy&&performance.now()-seen<8000)apply();else if(!told&&window.SD){told=true;SD.toast('新しい\u200b版が\u200bあります。\u200b記録は\u200bそのまま\u200b残ります。','更新する',apply)}};
const watch=async()=>{const had=!!SW.controller,reg=await SW.register('sw.js',{updateViaCache:'none'}),chk=()=>reg.update().catch(()=>{});
  SW.addEventListener('controllerchange',()=>{if(!had&&!mine)return;if(mine||!SD.busy())location.reload();else late=true});
  const see=w=>w&&(w.state==='installed'?SW.controller&&offer(w):w.addEventListener('statechange',()=>{if(w.state==='installed'&&SW.controller)offer(w)}));see(reg.waiting);see(reg.installing);reg.addEventListener('updatefound',()=>see(reg.installing));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)return;seen=performance.now();told=false;if(late&&!SD.busy())return location.reload();if(reg.waiting)offer(reg.waiting);else chk()});setInterval(()=>{if(!document.hidden)chk()},36e5);if(had)chk()};

document.addEventListener('DOMContentLoaded',()=>{tint();document.querySelector('#bk p')?.insertAdjacentHTML('beforeend',br((window.SDCONF?.send?'|先生に|届いた|記録は、|アプリには|もどせません。':'|記録は|この|端末の|中だけに|あります。')+'|故障や|初期化に|備えて、|ときどき|保存して|おくと|安心です。'));document.getElementById('guide')?.append(el('p',{className:'sub',style:'margin-top:22px',textContent:'Version '+V}));let skip=false,up=false;try{skip=sessionStorage.getItem('sd-skip');up=sessionStorage.getItem('sd-up');sessionStorage.removeItem('sd-up')}catch(e){}
  if(ios&&!app&&!skip)intro();if(app)navigator.storage?.persist?.().catch(()=>{});if(up)setTimeout(()=>window.SD?.toast('新しい\u200b版に\u200bなりました。\u200b記録は\u200bそのままです。'),900);
  if(SW)addEventListener('load',()=>watch().catch(()=>{}))});
})();
