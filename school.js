/* Florigen 配布版の「登録」（学年・組・番号・名前。教員は組で「教員」を選び、名前だけ）と「先生への送信」。
   送るもの：登録した内容、日ごとの学習の記録（始めた時刻、時間、教科、やったこと、効率、Set）、最後に使った時刻、植物の数、アプリの版。
   送らないもの：その他（メモ）、栽培記録、設定。送り先は config.js の send だけ */
(()=>{
const C=window.SDCONF||{},TO=C.send||'',GR=['中1','中2','中3','高1','高2','高3'],CL=['松','竹','梅','菊','桜','桃'],TE='教員',NO=42;
const ls={get(k,d){try{const v=localStorage.getItem('sd1.'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('sd1.'+k,JSON.stringify(v))}catch(e){}}};
const p2=n=>String(n).padStart(2,'0'),key=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())},hm=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes())};
const $=i=>document.getElementById(i),h=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),br=t=>t.replace(/\|/g,'<wbr>'),zw=t=>t.replace(/\|/g,'\u200b');
/* 年度は4月に変わる */
const yearOf=t=>{const d=new Date(t);return d.getMonth()>=3?d.getFullYear():d.getFullYear()-1};
const newId=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
/* 登録の中身を確かめる。past=前の年度の学年・組・番号 */
const tea=m=>m.c===TE,one=m=>m&&Number.isInteger(m.y)&&(tea(m)?m.g===''&&m.n===0:GR.includes(m.g)&&CL.includes(m.c)&&Number.isInteger(m.n)&&m.n>=1&&m.n<=NO);
const check=m=>one(m)&&typeof m.name==='string'&&m.name.trim()&&/^[0-9a-f]{32}$/.test(m.uid||'')?{g:m.g,c:m.c,n:m.n,name:m.name.trim().slice(0,20),y:m.y,uid:m.uid,past:(Array.isArray(m.past)?m.past:[]).filter(one).slice(-6).map(({y,g,c,n})=>({y,g,c,n}))}:null;
const label=m=>tea(m)?`${TE}　${m.name}`:`${m.g}${m.c}組 ${m.n}番　${m.name}`;
let me=check(ls.get('me',null)),prev=null;
const keep=m=>{const old=me?label(me):'';me=m;ls.set('me',m);if(m)window.SD?.setName(label(m),old);chip();plan(4,20)};

/* ---- 登録の画面 ---- はじめて使うとき、年度が変わったとき、あとから直すとき */
const css=`#reg{position:fixed;inset:0;z-index:94;overflow:auto;background:var(--bg);display:grid;padding:24px 18px}#reg.ed{background:#22253199}#reg form{margin:auto;width:min(560px,100%);background:var(--body);border-radius:34px;padding:clamp(22px,4vw,36px);box-shadow:0 26px 50px -24px var(--shade)}#reg h2{font-size:clamp(23px,3.4vw,30px);line-height:1.3;word-break:keep-all}#reg p{word-break:keep-all;overflow-wrap:anywhere;line-break:strict}#reg .f3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:20px 0 14px}#reg label{display:block;font-weight:700;font-size:15px}#reg .in{margin-top:5px;font-size:18px;min-height:52px;font-weight:700}#reg .in::placeholder{font-weight:500;opacity:.5}#reg select.in{appearance:none;padding-right:34px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 9' fill='none' stroke='%23858b9c' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1.500 1.500 5.500 5.500 5.500-5.500'/%3E%3C/svg%3E");background-size:14px 9px;background-position:right 13px center;background-repeat:no-repeat}#reg .in.no{border-color:var(--warn);box-shadow:0 0 0 1.5px var(--warn)}#reg .why{background:var(--body2);border-radius:18px;padding:12px 16px;font-size:14.5px;line-height:1.65;margin:18px 0 0}#reg .why b{display:block}#reg .go{display:flex;gap:10px;margin-top:20px}#reg .go .k{min-height:56px;font-size:18px;flex:1}#reg .go .k.hot{flex:2}#reg .err{color:var(--warn);font-weight:700;margin-top:14px}#reg .in:disabled{opacity:.5;background-image:none}#reg .lnk{margin-top:16px;min-height:44px}
.top .tt{min-width:0}.mechip{display:block;border:0;background:none;padding:4px 0;margin-top:1px;min-height:30px;color:var(--sub);font-size:14.5px;font-weight:700;text-align:left;overflow-wrap:anywhere}.mechip::after{content:"変更";margin-left:9px;font-weight:500;font-size:13px;text-decoration:underline;text-underline-offset:3px}@media(max-width:480px){.top .tt{flex:1 1 calc(100% - 164px)}.mechip{font-size:13.5px}}`;
const opt=(L,v,f=x=>x)=>`<option value="">選ぶ</option>`+L.map(x=>`<option value="${x}"${x===v?' selected':''}>${f(x)}</option>`).join('');
const form=mode=>{if($('reg'))return;const m=me||{},up=mode==='year',ed=mode==='edit',nt=mode==='note',i=GR.indexOf(m.g),n=document.createElement('div');n.id='reg';n.setAttribute('role','dialog');n.setAttribute('aria-modal','true');n.setAttribute('aria-labelledby','regt');if(ed)n.className='ed';
  n.innerHTML=`<form novalidate autocomplete="off"><h2 id="regt">${up?'新しい学年の登録':ed?'登録を変える':nt?br('学習の|記録が、|先生に|届きます'):'はじめに登録します'}</h2><p style="margin-top:8px">${br(up?'年度が|変わりました。|新しい|学年・組・番号を|選んでください。|これまでの|記録は|そのまま|残ります。':ed?'学年・組・番号・名前を|直せます。':nt?'これまでの|記録も|ふくめて、|先生が|見られるように|なります。|登録が|合って|いるか、|確かめて|ください。':'学年・組・番号・名前を|入れてください。')}</p>
  <div class="f3"><label>学年<select class="in" name="g">${opt(GR,up?GR[i+1]:m.g)}</select></label><label>組<select class="in" name="c">${opt([...CL,TE],up?'':m.c,x=>x===TE?x:x+'組')}</select></label><label>番号<select class="in" name="n">${opt(Array.from({length:NO},(_,k)=>k+1),up?0:m.n,x=>x+'番')}</select></label></div><label>名前<input class="in" name="name" maxlength="20" value="${h(m.name||'')}" placeholder="例：山田 花子"></label>
  ${TO?`<p class="why">${br('<b>先生が|見られる|こと</b>登録した|内容、|学習を|始めた|日時と|長さ、|教科、|やったこと、|効率、|Set、|最後に|使った|日時、|植物の|数が、|先生に|届きます。|<span style="white-space:nowrap">「その他（メモ）」</span>と|栽培記録は|届きません。')}</p>`:''}<p class="err" role="alert" hidden></p>
  <div class="go">${ed?'<button type="button" class="k" data-x>やめる</button>':''}<button class="k hot">${ed?'保存':up?'登録':nt?'わかりました':'はじめる'}</button></div>${me||ed?'':'<button type="button" class="lnk" data-f>前に使っていた端末のファイルを読み込む</button><input type="file" accept=".json,application/json,text/plain" hidden>'}</form>`;
  document.body.append(n);const rest=[...document.body.children].filter(x=>x!==n&&!/^(SCRIPT|STYLE|DIALOG)$/.test(x.tagName)&&x.id!=='toast');rest.forEach(x=>x.inert=true);const q=s=>n.querySelector(s),F=q('form').elements,E=q('.err');n.end=()=>{rest.forEach(x=>x.inert=false);n.remove()};
  /* 「教員」を選ぶと、学年と番号はいらない */
  const sw=()=>{const t=F.c.value===TE;for(const k of['g','n']){const x=F[k];if(t){if(x.value)x.was=x.value;x.value='';x.classList.remove('no')}else if(!x.value&&x.was)x.value=x.was;x.disabled=t;x.options[0].textContent=t?'—':'選ぶ'}};sw();
  q('form').onsubmit=e=>{e.preventDefault();const v={g:F.g.value,c:F.c.value,n:+F.n.value,name:F.name.value.replace(/[\s\u3000]+/g,' ').trim()},no=[['g',v.g,'学年'],['c',v.c,'組'],['n',v.n,'番号'],['name',v.name,'名前']].filter(x=>!x[1]&&!F[x[0]].disabled);for(const k of['g','c','n','name'])F[k].classList.toggle('no',no.some(x=>x[0]===k));if(no.length){E.textContent=`${no.map(x=>x[2]).join('・')}を入れてください。`;E.hidden=false;F[no[0][0]].focus();return}
    const y=yearOf(Date.now()),past=me&&me.y<y?[...me.past.filter(p=>p.y!==me.y),{y:me.y,g:me.g,c:me.c,n:me.n}]:me?me.past:[];const was=!!me;if(TO)ls.set('told',1);n.end();keep({...v,y,uid:me?me.uid:newId(),past});scrollTo(0,0);window.SD?.toast(zw(nt?'先生への|送信を|始めます。':was?'登録を|変えました。':tea(v)?'登録しました。':`${v.name}さん、|登録しました。`))};
  for(const k of['g','c','n','name'])F[k].oninput=()=>{F[k].classList.remove('no');E.hidden=true};F.c.onchange=sw;if(ed){q('[data-x]').onclick=()=>n.end();n.onclick=e=>{if(e.target===n)n.end()};n.onkeydown=e=>{if(e.key==='Escape')n.end()}}
  const f=q('[type=file]');if(f){q('[data-f]').onclick=()=>f.click();f.onchange=()=>{const x=f.files[0];f.value='';if(x)window.SD?.readBk(x)}}};
const chip=()=>{let b=$('mechip');if(!me)return b?.remove();if(!b){const t=document.querySelector('.top h1');if(!t)return;const d=document.createElement('div');d.className='tt';t.before(d);b=document.createElement('button');b.id='mechip';b.className='mechip';b.onclick=()=>form('edit');d.append(t,b)}b.textContent=label(me);b.setAttribute('aria-label',`登録：${label(me)}。変更する`)};
/* 送信なしで登録した人には、送信が始まるときに一度知らせ、「わかりました」を押してから送る */
const ask=()=>{const y=yearOf(Date.now());/* 教員は、年度がかわっても登録し直さなくてよい */if(me&&tea(me)&&y>me.y)keep({...me,y,past:[...me.past.filter(p=>p.y!==me.y),{y:me.y,g:me.g,c:me.c,n:me.n}]});if(!me)form('new');else if(y>me.y)form('year');else if(TO&&!ls.get('told',0))form('note')};

/* ---- 先生への送信 ---- 日ごとにまとめ、前に送ったときから変わった日だけを送る。送れなかった分は残しておき、あとでまた送る */
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return((b>>>0)*4096+(a>>>20)).toString(36)};
const days=()=>{const D={};for(const e of window.SD?.log||[]){if(!(e.start>0)||!(e.sec>0))continue;(D[key(e.start)]||=[]).push([hm(e.start),Math.round(e.sec),String(e.subject||'').slice(0,20),String(e.memo||'').slice(0,200),+e.eff||0,+e.set||0,e.mode==='manual'?1:0])}for(const k in D){D[k].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);D[k].length=Math.min(D[k].length,80)}return D};
/* その日の年度の、学年・組・番号 */
const who=k=>{const y=yearOf(new Date(k+'T12:00')),p=y===me.y?me:me.past.find(x=>x.y===y)||me;return{y,g:p.g,c:p.c,n:p.n,name:me.name}};
const sent=()=>{const s=ls.get('sent',null),to=hash(TO);return s&&s.uid===me.uid&&s.to===to?s:{uid:me.uid,to,d:{},at:0}};
const todo=()=>{const D=days(),S=sent().d,L=[];for(const k of new Set([...Object.keys(D),...Object.keys(S)])){const v=D[k]?hash(JSON.stringify([D[k],who(k)])):'';if((S[k]||'')!==v)L.push({k,v,e:D[k]||[]})}return L.sort((a,b)=>a.k<b.k?1:-1)};
let tm=0,due=0,on=false,fails=0;
const plan=(a,b)=>{if(!TO||!me)return;const t=Date.now()+1000*(a+Math.random()*(b-a));if(tm&&due<=t)return;clearTimeout(tm);due=t;tm=setTimeout(()=>{tm=0;flush()},t-Date.now())};
const post=async(b,last)=>{const s=JSON.stringify(b),r=await fetch(TO,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:s,keepalive:!!last&&s.length<20000}),j=await r.json();if(!j||!j.ok)throw Error(j&&j.e||'ng')};
const flush=async last=>{if(!TO||!me||on||!ls.get('told',0))return;on=true;clearTimeout(tm);tm=0;try{const L=todo(),S=sent(),drop=ls.get('drop',[]);if(!L.length&&!drop.length&&Date.now()-S.at<6*36e5)return show();show(1);
    const G=new Map;for(const x of L){const y=who(x.k).y;(G.get(y)||G.set(y,[]).get(y)).push(x)}if(!G.size)G.set(me.y,[]);let first=true;
    for(const[y,A]of G)for(let i=0;i<Math.max(1,A.length);i+=30){const B=A.slice(i,i+30),w=B.length?who(B[0].k):{y:me.y,g:me.g,c:me.c,n:me.n,name:me.name};await post({v:1,uid:me.uid,me:w,app:window.SDWEB?.v||'',pl:window.SD?.G?.plants().length||0,days:Object.fromEntries(B.map(x=>[x.k,x.e])),...(first&&drop.length?{drop}:{})},last);first=false;for(const x of B)x.v?S.d[x.k]=x.v:delete S.d[x.k];S.at=Date.now();ls.set('sent',S)}
    if(drop.length)ls.set('drop',[]);fails=0;show()}catch(e){fails++;show(2);plan(60*Math.min(45,2**fails),90*Math.min(45,2**fails))}finally{on=false}};
const show=st=>{const n=$('sync');if(!n||!TO||!me)return;const at=sent().at;n.textContent=zw(st===1?'先生に|送信中…':st===2||!navigator.onLine?'先生への|送信待ち|（あとで|自動で|送ります）':at?`先生に|送信ずみ|（${key(at)===key(Date.now())?'':new Date(at).getMonth()+1+'/'+new Date(at).getDate()+' '}${hm(at)}）`:'先生への|送信待ち')};

window.SDSCHOOL={get me(){return me||undefined},check,label:m=>label(m),start:ask,flush,todo:()=>me?todo():[],
  /* 引き継ぎファイルを読み込んだとき。まだ登録がなければファイルの登録を使い、あれば今の登録のまま、送信用の番号（uid）だけを前の端末にそろえる */
  join(m){prev=null;if(!m)return;prev={me,drop:ls.get('drop',[])};if(!me){if(TO&&$('reg'))ls.set('told',1);keep(m);$('reg')?.end();ask()}else if(me.uid!==m.uid){if(ls.get('sent',null)?.uid===me.uid)ls.set('drop',[...prev.drop,me.uid].slice(-5));keep({...me,uid:m.uid,past:m.y<me.y?[...m.past,{y:m.y,g:m.g,c:m.c,n:m.n}]:m.past})}},
  undo(){if(!prev)return;ls.set('drop',prev.drop);me=prev.me;ls.set('me',me);prev=null;chip();ask()}};
/* 使い方の説明 */
const guide=()=>{const at=[...document.querySelectorAll('#guide h3')].find(n=>/引き継ぎ/.test(n.textContent));if(!at)return;const row=(t,x)=>`<div class="gr"><div class="gv"><b style="word-break:keep-all">${br(t)}</b></div><p>${br(x)}</p></div>`;
  at.insertAdjacentHTML('beforebegin',`<h3>登録${TO?'と、先生に届くもの':''}</h3><div class="grs">${row('中1松組&nbsp;12番　|山田&nbsp;花子　|変更','学年・組・番号・名前の|登録です。|「変更」を|押すと|直せます。|4月に|なると、|新しい|学年の|登録が|出ます。')}${TO?row('先生に|送信ずみ|（12:55）','学習の|記録が、|先生に|届いた|時刻です。|登録した|内容、|始めた日時と|長さ、|教科、|やったこと、|効率、|Set、|最後に|使った|日時、|植物の|数が|届きます。|「その他（メモ）」と|栽培記録は|届きません。')+row('先生への|送信待ち','まだ|届いて|いない|記録が|あります。|電波が|つながると、|自動で|送ります。|何も|しなくて|大丈夫です。'):''}</div>`)};
document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=css;document.head.append(s);chip();guide();
  /* Safariで開いたときの「ホーム画面に追加」の案内が出ている間は、登録を出さない */
  if(!$('ins'))ask();if(!TO)return;show();plan(3,25);addEventListener('sd:log',()=>plan(15,75));addEventListener('online',()=>plan(2,20));
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(me&&todo().length)flush(true)}else{plan(3,25);if(me&&yearOf(Date.now())>me.y)ask()}})});
})();
