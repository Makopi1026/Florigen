/* 温室の入口：タイマーの画面のカードと、温室を開く処理。3Dの部品は、はじめて開いたときに読みこむ */
import {garden,SP,STAGE,TH,brk,own} from './core.js';
const SD=window.SD,G=SD&&garden(SD),$=i=>document.getElementById(i),h=s=>SD.h(s);
let ui=null,opening=null;if(G)SD.G=G;/* 引き継ぎで使う */
const name=p=>p.name||SP[p.sp].ja;
const draw=()=>{const P=G.plants(),pts=G.points();$('gpts').textContent=pts;
  const n=P.length,th=SD.ls.get('gthumb4',{}),M=P.map(p=>G.mood(p)),c=k=>M.filter(m=>m===k).length,low=c(2),now=P.filter((p,i)=>M[i]===1&&G.thirst(p).n>2).length,dry=c(1)-now,dead=c(3),need=P.filter((p,i)=>M[i]<2),left=need.filter(p=>!G.wet(p)).length;
  $('gcs').innerHTML=n?(n>dead?`${n-dead}鉢を\u200b育てています。`:'')+(low?`<span class="gcd">${low}鉢が\u200b弱っています。\u200b活力剤を\u200bあげてください。</span>`:'')+(now?`<span class="gcd">${now}鉢は、\u200b今日中に\u200b水を\u200bあげないと\u200b弱ります。</span>`:dry?`<span class="gcd">${dry}鉢の\u200b土が\u200b乾いています。\u200b明日までに\u200b水を\u200bあげてください。</span>`:'')+(dead?`${dead}鉢が\u200b枯れています。`:''):'学習して\u200bStudy Memoを\u200b全部\u200b記入すると、\u200b1分で\u200b1 pt。\u200bポイントで\u200b種と\u200b鉢を\u200b買い、\u200b3Dの\u200b温室で\u200b育てます。';
  $('gcl').innerHTML=P.slice().sort((a,b)=>G.growth(b)-G.growth(a)).slice(0,6).map(p=>`<li><img src="${h(th[p.id]||`garden/img/${G.growth(p)<TH[2]?'pot-'+p.pot:p.sp}.webp`)}" alt="" loading="lazy"><span>${p.name?h(own(p.name)):brk(h(SP[p.sp].s||SP[p.sp].ja))}</span></li>`).join('');$('gcl').hidden=!n;
  $('gopen').textContent=n?'温室に入る':'温室をのぞく';
  /* 水やりだけなら、温室に入らなくてもここでできる */
  const w=$('gwater');w.hidden=!need.length;w.disabled=!left;w.className=now+dry?'k hot':'k';w.textContent=left?'まとめて\u200b水やり':'今日の\u200b水やりずみ';
  const b=$('ghn');b.hidden=!(low+now+dry);b.textContent=low+now+dry;$('ghb').setAttribute('aria-label',low+now+dry?`Greenhouse、${low+now+dry}鉢が水か活力剤を待っています`:'Greenhouse')};
const news=()=>{const N=G.news();if(ui&&ui.isOpen)return ui.news(N);if(!N.length)return;const D=N.filter(x=>x.dead),W=N.filter(x=>x.weak),L=D.length?D:W.length?W:N.slice(-1),{p,s}=L[0],t=(L.length>1?`${L.length}鉢`:name(p))+'が\u200b'+(D.length?'枯れました':W.length?'弱っています。\u200b活力剤を\u200bあげてください。':STAGE[s][0]+'に\u200bなりました');/* 「保存しました」のお知らせと重ならないように、少し待つ */setTimeout(()=>{if(!(ui&&ui.isOpen))SD.toast(t,'温室へ',()=>open(L.length>1?'':p.id))},2600)};
export const open=async id=>{if(opening)return;const b=$('gopen'),t=b.textContent;try{if(!ui){opening=1;b.disabled=true;b.textContent='温室を開いています…';ui=await(await import('./ui.js')).createUI(SD,G)}opening=null;b.disabled=false;b.textContent=t;ui.open(id)}catch(e){console.error(e);opening=null;b.disabled=false;b.textContent=t;SD.toast('温室を\u200b読み込めませんでした。\u200b通信を\u200b確かめて、\u200bもう一度\u200b開いてください。')}};
if(G){draw();news();G.on(()=>{draw();news()});addEventListener('sd:log',()=>G.emit());let was='';setInterval(()=>{if(document.hidden)return;const k=G.plants().map(p=>G.mood(p)+(G.wet(p)?'w':'')+G.thirst(p).n+(G.fedTill(p)?'x':'')).join();if(was&&was!==k)G.emit();else draw();was=k},60000);
  $('gwater').onclick=()=>{const n=G.water(G.plants().map(p=>p.id));SD.toast(n?`${n}鉢に水をあげました`:'今日の水やりは終わっています。')};
  document.querySelectorAll('[data-gh]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();open()}));
  const go=()=>{if(location.hash==='#greenhouse'&&!(ui&&ui.isOpen))open()};addEventListener('hashchange',go);go()}
export const current=()=>({G,ui});
