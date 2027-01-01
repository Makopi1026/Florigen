/* 温室のしくみ：ポイント・種・鉢・育ち方の決まりと、その保存。画面や3Dの処理はここには置かない。 */
const DAY=864e5;
/* 育つ速さは、これまでに変えたことがある。育った分が縮まないように、学習は、そのときの速さで数える（日本時間）。
   2026年12月25日0時まで=今の3倍  12月27日4時まで=今の0.3倍  そのあと=今の速さ
   SINCE は、水をあげないと枯れる決まりが始まった時刻でもある */
const SINCE=1798124400000,NEXT=1798311600000,pace=t=>t<=SINCE?3:t<=NEXT?.3:1;
export const WEAK=3,DEAD=7;                     // 水をあげない日が、WEAK日続くと弱り、DEAD日続くと枯れる
export const WELCOME=100;                       // はじめの一回だけもらえるポイント
const OLDFEED=120;                              // 前にあった肥料（学習2時間ぶん育つ）。残っている記録を数えるためだけに使う
/* アイテム。Shopで買っておくか、植物の画面でその場で買って使う。 say=どういうものか how=使えるとき days=効く日数 x=育つ速さ */
export const ITEM={
  tonic:{ja:'活力剤',en:'Plant Tonic',pt:50,say:'弱った\u200b植物を、\u200bすぐ\u200b元気に\u200bもどす\u200b液です。\u200b水やりも\u200bかねています。',how:'水を\u200b3日間\u200bあげずに\u200b弱った\u200b植物は、\u200b水だけでは\u200b元気に\u200bもどりません。'},
  food:{ja:'成長肥料',en:'Growth Fertilizer',pt:60,days:3,x:2,say:'成長を\u200b早める\u200b肥料です。\u200bあげてから\u200b3日間、\u200b学習で\u200b育つ速さが\u200b2倍に\u200bなります。',how:'成株と、\u200b弱っている\u200b植物には\u200b使えません。'}
};
export const TH=[0,.03,.15,.45,1];              // 段階が変わる成長の割合
export const STAGE=[['種','Seed'],['芽','Sprout'],['苗','Seedling'],['若株','Young'],['成株','Mature']];
/* pt=値段（実際の価格 約10円 = 1 pt） h=成株までの学習時間 w=前の決まりでの水やりの間隔（日。SINCEより前の記録だけに使う） ps=鉢の大きさ dry=水やりの決まりがちがう植物（thirst を見る）
   s=小さなカードに出す短い名前（長い名前だけ） place：f=床や棚 h=つるす b=板付け d=流木 */
export const SP={
  pothos:{ja:'ポトス',en:'Pothos',pt:80,h:24,w:5,ps:1,place:'fh',soil:'soil',say:'つるが\u200b長くのびて、\u200b鉢から\u200bたれ下がります。\u200bはじめての1鉢に。'},
  airplant:{ja:'エアプランツ',en:'Air Plant',pt:95,h:30,w:3,ps:.72,place:'fhbd',soil:'gravel',say:'土が\u200bいらない\u200b植物。\u200b流木や\u200b板にも\u200bつけられます。\u200b育つと\u200b紫の\u200b花が\u200b咲きます。'},
  sansevieria:{ja:'サンスベリア',en:'Sansevieria',pt:170,h:36,w:14,ps:.92,place:'f',soil:'soil',dry:1,say:'ふちの\u200b黄色い、\u200bしま模様の\u200b葉。\u200bまっすぐ\u200b上に\u200bのびます。'},
  kinshachi:{ja:'サボテン（金鯱）',en:'Golden Barrel Cactus',pt:200,h:60,w:14,ps:1,place:'f',soil:'gravel',dry:1,say:'金色のとげに\u200bおおわれた\u200b丸い\u200bサボテン。\u200bゆっくり\u200b大きくなります。'},
  gajumaru:{ja:'ガジュマル',en:'Ginseng Ficus',pt:250,h:42,w:5,ps:.95,place:'f',soil:'soil',say:'ふくらんだ\u200b根が\u200b足のように\u200b立ち上がります。'},
  monstera:{ja:'モンステラ',en:'Monstera',pt:300,h:36,w:5,ps:1.08,place:'f',soil:'soil',say:'育つにつれて、\u200b葉に\u200b深い\u200b切れこみが\u200b入ります。'},
  agave:{ja:'アガベ',en:'Agave',pt:340,h:54,w:10,ps:.95,place:'f',soil:'gravel',dry:1,say:'青みのある\u200b肉厚の葉と、\u200b赤茶色のとげ。\u200b葉が少しずつ重なっていきます。'},
  strelitzia:{ja:'ストレリチア・オーガスタ',en:'Strelitzia Augusta',pt:360,h:48,w:6,ps:1.12,place:'f',soil:'soil',say:'バナナのような\u200b大きな\u200b葉を\u200b広げます。\u200b場所を\u200b広めに\u200bとってください。'},
  umbellata:{ja:'フィカス・ウンベラータ',en:'Ficus Umbellata',pt:380,h:42,w:5,ps:1.1,place:'f',soil:'soil',say:'うすい\u200bハート形の\u200b大きな\u200b葉。\u200b幹が\u200bゆるく\u200b曲がります。'},
  staghorn:{ja:'ビカクシダ',en:'Staghorn Fern',pt:390,h:54,w:5,ps:.95,place:'fhbd',soil:'soil',say:'シカの\u200b角のような\u200b葉。\u200b板に\u200bつけて\u200b壁に\u200b掛けられます。'},
  burgundy:{ja:'フィカス・バーガンディ',en:'Ficus Burgundy',pt:390,h:42,w:6,ps:1.08,place:'f',soil:'soil',say:'黒に近い\u200b赤茶色の\u200b葉。\u200b部屋が\u200b引きしまります。'},
  olive:{ja:'オリーブ',en:'Olive',pt:400,h:54,w:4,ps:1.1,place:'f',soil:'soil',say:'銀色がかった\u200b細い葉。\u200b成株に\u200bなると\u200b実が\u200bつきます。'},
  yucca:{ja:'ユッカ',en:'Yucca',pt:470,h:54,w:9,ps:1.08,place:'f',soil:'soil',dry:1,say:'太い\u200b幹の\u200b先から、\u200bとがった\u200b葉が\u200b四方に\u200b広がります。'},
  benghalensis:{ja:'フィカス・ベンガレンシス',en:'Ficus Benghalensis',pt:600,h:48,w:6,ps:1.1,place:'f',soil:'soil',say:'白い\u200b幹と、\u200b葉脈のはっきりした\u200b丸い葉。'},
  albo:{ja:'斑入りモンステラ',en:'Variegated Monstera',pt:660,h:45,w:5,ps:1.08,place:'f',soil:'soil',say:'白と緑の\u200b斑が、\u200b葉ごとに\u200bちがう\u200b模様に\u200bなります。\u200b白い所が\u200b多いぶん、\u200bゆっくり\u200b育ちます。'},
  gracilius:{ja:'パキポディウム・グラキリス',s:'グラキリス',en:'Pachypodium Gracilius',pt:3500,h:90,w:12,ps:.95,place:'f',soil:'gravel',dry:1,say:'丸く\u200bふくらんだ\u200b銀色の\u200b幹と、\u200b細い枝。\u200b成株に\u200bなると\u200b黄色い\u200b花が\u200b咲きます。'},
  eborispina:{ja:'アガベ・エボリスピナ（陽炎）',s:'エボリスピナ（陽炎）',en:'Agave Eborispina “Kagero”',pt:7500,h:120,w:14,ps:.9,place:'f',soil:'gravel',dry:1,say:'象牙色の\u200b長いとげが\u200bゆらめく\u200b希少種。\u200b実際も\u200b数万円で\u200b取り引き\u200bされています。'},
  pachypus:{ja:'オペルクリカリア・パキプス',s:'パキプス',en:'Operculicarya Pachypus',pt:13000,h:150,w:12,ps:.98,place:'f',soil:'gravel',dry:1,say:'塊根植物の\u200b王様。\u200bごつごつした\u200b幹から、\u200bジグザグの\u200b枝と\u200b小さな\u200b葉が\u200bのびます。\u200bいちばん\u200bゆっくり\u200b育ちます。'}
};
/* 形も模様もこの温室のために作ったもの。 say=Shopの説明 */
export const POT={
  nursery:{ja:'育苗ポット',en:'Nursery Pot',pt:0,k:'f'},
  terracotta:{ja:'素焼き鉢',en:'Terracotta',pt:60,k:'f'},
  driftwood:{ja:'流木',en:'Driftwood',pt:120,k:'d'},
  board:{ja:'板付け',en:'Wood Board',pt:150,k:'b'},
  white:{ja:'白い陶器鉢',en:'White Ceramic',pt:180,k:'f'},
  basket:{ja:'ラタンバスケット',en:'Rattan Basket',pt:200,k:'f'},
  cube:{ja:'コンクリートキューブ',en:'Concrete Cube',pt:220,k:'f'},
  bowl:{ja:'黒い浅鉢',en:'Black Bowl',pt:240,k:'f'},
  hanging:{ja:'ハンギング',en:'Hanging Planter',pt:260,k:'h'},
  terrazzo:{ja:'テラゾー鉢',en:'Terrazzo',pt:600,k:'f'},
  glaze:{ja:'青い釉薬の鉢',en:'Blue Glaze',pt:350,k:'f'},
  stand:{ja:'木脚スタンド',en:'Wood Stand',pt:380,k:'f'},
  brass:{ja:'真鍮の鉢',en:'Brass Pot',pt:1000,k:'f'},
  shinogi:{ja:'しのぎの黒鉢',en:'Shinogi Black',pt:1000,k:'f',say:'縦に\u200b深く\u200b削った筋\u200b（しのぎ）。\u200b角だけ\u200b釉薬が\u200bうすくなり、\u200b赤茶色に\u200b光ります。'},
  kairagi:{ja:'かいらぎの丸鉢',en:'Kairagi Glaze',pt:1000,k:'f',say:'白い釉薬が、\u200b焼く間に\u200bちぢれて\u200b粒になった肌。\u200bすき間に\u200b黒い土が\u200b見えます。'},
  bronze:{ja:'いぶし金の段鉢',en:'Bronze Tiers',pt:2000,k:'f',say:'古い金属のような、\u200bつやを\u200bおさえた\u200b金色。\u200bろくろで\u200b段を\u200b重ねた\u200b形です。'},
  lava:{ja:'溶岩釉のくびれ鉢',en:'Lava Glaze',pt:2000,k:'f',say:'釉薬が\u200b泡立ち、\u200bはじけた\u200b穴のまま\u200b固まった、\u200b溶岩のような\u200b肌です。'},
  kake:{ja:'青緑の掛け分け鉢',en:'Teal Two-Tone',pt:1000,k:'f',say:'粗い土に、\u200b青緑の\u200b釉薬を\u200bななめに\u200b掛けた鉢。\u200bさかいめは\u200b薄くなって、\u200b金色に\u200b見えます。'},
  yohen:{ja:'青窯変の面取り鉢',en:'Blue Facet',pt:2000,k:'f',say:'宝石のように\u200b面を\u200b切った形。\u200b青い釉薬が、\u200b角では\u200b薄くなって\u200b琥珀色に\u200bかわります。'},
  eguri:{ja:'えぐりの銀黒鉢',en:'Gouged Silver',pt:4000,k:'f',say:'ぶ厚い\u200b鉢を、\u200b丸い刃で\u200b深く\u200bえぐった形。\u200b古い\u200b金属の\u200bように\u200b光ります。'},
  tetsu:{ja:'鉄板継ぎの六角鉢',en:'Riveted Iron',pt:3000,k:'f',say:'鉄の板を\u200b重ねて、\u200bリベットで\u200bとめた\u200bような形。\u200b鉄では\u200bなく、\u200b黒い釉薬の\u200b焼きものです。'},
  hida:{ja:'らせんひだの銀鉢',en:'Silver Spiral',pt:3000,k:'f',say:'ひだの\u200bついた帯が、\u200b下から\u200b上へ\u200bひとつづきに\u200b巻いて\u200bいきます。\u200b彫りに\u200bいちばん\u200b手間の\u200bかかる鉢。'},
  nagamizo:{ja:'白い縦みぞの長鉢',en:'Tall White Flute',pt:1000,k:'f',say:'高さ 約40 cm。\u200bまっすぐな\u200b胴に、\u200b縦の\u200bみぞを\u200b彫った\u200b陶器の鉢。\u200bつやを\u200bおさえた\u200b白です。'},
  ruri:{ja:'瑠璃釉の長鉢',en:'Tall Lapis Jar',pt:1000,k:'f',say:'高さ 約43 cm。\u200b肩の\u200bはった、\u200bつぼの形。\u200b深い\u200b青の\u200b釉薬が、\u200b口もとでは\u200b飴色に\u200bかわります。'},
  hakeme:{ja:'刷毛目の長鉢',en:'Tall Hakeme',pt:1000,k:'f',say:'高さ 約40 cm。\u200b黒っぽい\u200b土に、\u200b白い\u200b化粧土を\u200bあらい\u200b刷毛で\u200bぬった\u200b陶器の鉢です。'},
  egg:{ja:'石目の大鉢 砂色',en:'Big Stone Egg, Sand',pt:3000,k:'f',say:'直径 約58 cm、\u200b高さ 約56 cm。\u200b床に置く\u200b大きな\u200b鉢です。\u200b多くの\u200b植物が、\u200bひとまわり\u200b大きく\u200b育ちます。'},
  eggink:{ja:'石目の大鉢 墨色',en:'Big Stone Egg, Ink',pt:3000,k:'f',say:'直径 約58 cm、\u200b高さ 約56 cm。\u200b床に置く\u200b大きな\u200b鉢です。\u200b多くの\u200b植物が、\u200bひとまわり\u200b大きく\u200b育ちます。'}
};
/* 長い名前は、ここで折り返す */
export const brk=t=>t.replace(/・|コンクリート|斑入り/g,'$&<wbr>').replace(/（/g,'<wbr>（');
/* 自分でつけた名前は、ひらがなの後の、漢字・カタカナ・英数字の前で折り返す */
export const own=t=>t.replace(/(.(?![おご])[ぁ-ん])(?=[ァ-ヶ一-鿿々A-Za-z0-9])/g,'$1\u200b');
export const fits=(sp,pot)=>SP[sp].place.includes(POT[pot].k);

/* ---- 状態 ---- 買ったものと植物を、消さずに足していく。2台の端末で使っても、あとで合わせられる */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* 今はない鉢に植わっていた植物は、育苗ポットで残す（買った記録は消えるので、鉢のポイントはもどる） */
const okPot=k=>POT[k]?k:'nursery';
const clean=s=>{const o=s&&typeof s==='object'?s:{},A=x=>Array.isArray(x)?x:[];return{v:1,buys:A(o.buys).filter(b=>b&&b.id&&Number.isFinite(b.c)&&(b.k==='feed'||({seed:SP,item:ITEM}[b.k]||POT)[b.i])),plants:A(o.plants).filter(p=>p&&p.id&&SP[p.sp]&&Number.isFinite(p.t)).map(p=>({...p,pot:okPot(p.pot),w:A(p.w).filter(Number.isFinite),ev:A(p.ev).filter(e=>e&&e.i&&Number.isFinite(e.t)).map(e=>e.k==='pot'||e.k==='pot0'?{...e,v:okPot(e.v)}:e)}))}};
export const merge=(a,b)=>{const B=new Map(a.buys.map(x=>[x.id,x]));b.buys.forEach(x=>B.has(x.id)||B.set(x.id,x));const P=new Map(a.plants.map(p=>[p.id,p]));
  b.plants.forEach(q=>{const p=P.get(q.id);if(!p)return P.set(q.id,q);const ev=new Map(p.ev.map(e=>[e.i,e]));q.ev.forEach(e=>{const o=ev.get(e.i);if(!o||(e.u||0)>(o.u||0))ev.set(e.i,e)});P.set(q.id,{...((q.u||0)>(p.u||0)?q:p),w:[...new Set([...p.w,...q.w])].sort((x,y)=>x-y),ev:[...ev.values()].sort((x,y)=>x.t-y.t)})});
  return{v:1,buys:[...B.values()].sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1)),plants:[...P.values()].sort((x,y)=>x.t-y.t||(x.id<y.id?-1:1))}};

/* ---- 贈り物 ---- 決まった日にTimerを使った人に届く、温室の飾り。min=その日の合計が何分以上か（なければ、使っただけで届く）
   使ったかどうかは、学習の記録（日時）を見て決める。受け取ったこと(t)、知らせたか(seen)、置き場所(at)だけを sd1.gift に保存する。学習の記録と、植物や買い物の記録（sd1.garden）には、何も書かない */
export const GIFT={bell26:{ja:'除夜の鐘',en:'New Year’s Eve Bell',img:'bell',from:Date.UTC(2026,11,30,15),to:Date.UTC(2026,11,31,15),/* 日本時間の12月31日 */
  title:'大晦日にも\u200b勉強を\u200b頑張った\u200bあなたへ！',say:'「除夜の鐘」を\u200b贈ります。\u200b温室に\u200b飾れます。\u200b鐘に\u200bさわると、\u200b「ゴーン」と\u200b鳴ります。',why:'2026年12月31日に\u200bTimerを\u200b使った人への\u200b贈り物です。'},
  mochi27:{ja:'鏡餅',en:'Kagami Mochi',img:'mochi',one:1/* 題名を1行で出す */,min:15,from:Date.UTC(2026,11,31,15),to:Date.UTC(2027,0,1,15),/* 日本時間の1月1日 */
  title:'あけまして\u200bおめでとうございます！',say:'お正月から勉強...<br>なんて偉すぎるんだ！！！<br>そんなあなたに\u200b立派なお餅を\u200bプレゼント！',why:'2027年1月1日に\u200b15分以上\u200b勉強した人への\u200b贈り物です。'}};
/* 絵。鐘は、いまの飾り方（つるす・台に置く）と同じものにする */
export const giftPic=g=>'garden/img/gift-'+g.img+(g.img==='bell'&&(!g.at||g.at.k==='h')?'-up':'')+'.webp';
/* 置き場所。h=梁につるす（i=何番目の梁か） f=床 l=棚。v=つるせるようになってから決めた場所（それより前に床へ置いたものは、温室を開いたときに上へうつす） */
const spotOf=a=>{if(!a||typeof a!=='object'||!Number.isFinite(a.x))return null;if(a.k==='h')return[0,1,2].includes(a.i)?{k:'h',i:a.i,x:a.x,r:0,v:1}:null;return(a.k==='f'||a.k==='l')&&Number.isFinite(a.z)?{k:a.k,x:a.x,z:a.z,r:Number.isFinite(a.r)?a.r:0,...(a.v?{v:1}:{})}:null};
/* この版が知らない名前の贈り物（あとの版で増えたもの）も、消さずに残す */
export const cleanGift=o=>{const R={};if(o&&typeof o==='object')for(const k in o){const g=o[k];if(g&&typeof g==='object'&&Number.isFinite(g.t))R[k]={t:g.t,u:Number.isFinite(g.u)?g.u:g.t,seen:g.seen?1:0,at:GIFT[k]?spotOf(g.at):g.at||null}}return R};
export const mergeGift=(a,b)=>{const R={...a};for(const k in b)R[k]=a[k]?{...(b[k].u>a[k].u?b[k]:a[k]),t:Math.min(a[k].t,b[k].t),seen:a[k].seen||b[k].seen?1:0}:b[k];return R};
/* その日に学習した秒数。日をまたいだ記録は、その日の分だけ数える */
const secIn=(log,from,to)=>log.reduce((a,e)=>{if(!e||!(e.sec>0))return a;const z=e.end||e.start+e.sec*1000,l=Math.max(1,z-e.start),q=Math.min(z,to)-Math.max(e.start,from);return q>0?a+e.sec*Math.min(1,q/l):a},0);
export const worked=(log,k)=>{const{from,to,min}=GIFT[k];return min?secIn(log,from,to)>=min*60-1:log.some(e=>e&&e.sec>0&&e.start<to&&(e.end||e.start+e.sec*1000)>=from)};

/* ---- ポイント ---- */
/* ok=ポイントに数える記録か（Study Memoの3つを全部記入したものだけ。決まりは index.html の full）。植物は、記入がなくても学習した分だけ育つ */
export const earned=(log,ok=()=>true)=>Math.floor(log.reduce((a,e)=>a+(e.sec>0&&ok(e)?e.sec:0),0)/60);
export const spent=S=>S.buys.reduce((a,b)=>a+b.c,0);
export const live=S=>S.plants.filter(p=>!p.gone);
export const seedStock=(S,sp)=>S.buys.filter(b=>b.k==='seed'&&b.i===sp).length-S.plants.filter(p=>p.sp===sp).length;
export const potStock=(S,pot)=>pot==='nursery'?Infinity:S.buys.filter(b=>b.k==='pot'&&b.i===pot).length-live(S).filter(p=>p.pot===pot).length;

/* アイテムの残り。使った分は、植物の記録（ev）に残る */
export const itemStock=(S,k)=>S.buys.filter(b=>b.k==='item'&&b.i===k).length-S.plants.reduce((a,p)=>a+used(p,k).length,0);
const used=(p,k)=>p.ev.filter(e=>e.k===k&&!e.del).map(e=>e.t);

/* ---- 水やり ---- 日付で数える。水をあげた日の次の日から、あげていない日を1日、2日…と数え、2日目に土が乾き、3日目が終わると弱り、7日目が終わると枯れる。
   弱ったあとは、水では元気にならない。活力剤をあげると、その日に水をあげたのと同じになる。dry の植物は、日数を数えない */
const day=t=>new Date(t).setHours(0,0,0,0),plus=(t,n)=>{const d=new Date(day(t));d.setDate(d.getDate()+n);return d.getTime()},gap=(a,b)=>Math.round((day(b)-day(a))/DAY);
/* p.w は水をあげた時刻だけの並び。毎日あげても記録が大きくならないようにする */
export const waters=p=>[p.t,...p.w,...used(p,'tonic')].sort((a,b)=>a-b);
/* n=水をあげていない日数、weak=弱りはじめた時刻、dead=枯れた時刻（どちらも、なければ0）、by=枯れる時刻、W=弱っていた間 [はじめ, おわり] */
export const thirst=(p,at=Date.now())=>{const W=[];if(SP[p.sp].dry)return{n:0,weak:0,dead:0,by:0,W};let last=Math.max(p.t,SINCE-1);
  for(const[t,tonic]of[...p.w.map(t=>[t,0]),...used(p,'tonic').map(t=>[t,1])].filter(e=>e[0]>last&&e[0]<=at).sort((a,b)=>a[0]-b[0])){if(t>=plus(last,DEAD+1))break;const w=plus(last,WEAK+1);if(t>=w){if(!tonic)continue;W.push([w,t])}last=t}
  const w=plus(last,WEAK+1),by=plus(last,DEAD+1),dead=at>=by?by:0;if(at>=w)W.push([w,dead||Infinity]);return{n:gap(last,at),weak:at>=w&&!dead?w:0,dead,by,W}};
/* 見た目の具合。0=元気 1=土が乾いた 2=弱った 3=枯れた */
export const mood=(p,at)=>{const t=thirst(p,at);return t.dead?3:t.weak?2:t.n>1?1:0};

/* ---- 成長 ---- 植えたあとの学習時間だけ育つ。土が乾いていた日は半分だけ進む。成長肥料が効いている間は2倍進む。弱っている間と、枯れたあとは育たない */
/* 成長肥料が効く間 [[はじめ, おわり]]。2台の端末で重ねてあげた分は、後ろにのばす */
const feeds=p=>{const L=[];for(const t of used(p,'food').sort((a,b)=>a-b)){const a=Math.max(t,L.length?L[L.length-1][1]:0);L.push([a,a+ITEM.food.days*DAY])}return L};
/* 今あげてある成長肥料が切れる時刻。効いていなければ0 */
export const fedTill=(p,at=Date.now())=>{const L=feeds(p),e=L.length?L[L.length-1][1]:0;return e>at?e:0};
/* 時間の重なりと、時間から別の時間をのぞいた残り */
const lap=(a,b,L)=>L.reduce((s,[x,y])=>s+Math.max(0,Math.min(b,y)-Math.max(a,x)),0),minus=(A,B)=>B.reduce((L,[x,y])=>L.flatMap(([a,b])=>[[a,Math.min(b,x)],[Math.max(a,y),b]].filter(s=>s[1]>s[0])),A);
/* 成長のうつり変わり [{t,g}]。g=0〜1 */
/* 成株になるまでに、あと何分の学習がいるか */
export const togo=(sp,g)=>Math.max(0,1-g)*SP[sp].h*60;
export const track=(S,p,log)=>{const need=SP[p.sp].h*60,w=waters(p),old=SP[p.sp].w*DAY,T=thirst(p),stop=T.dead||Infinity,F=minus(feeds(p),T.W),L=[];
  for(const e of log){const end=e.end||e.start+e.sec*1000;if(!(end>p.t)||!(e.sec>0)||end>=stop)continue;const len=Math.max(1,end-e.start),part=Math.min(1,(end-p.t)/len),d=len*part,a=end-d,was=end<=SINCE;let last=p.t;for(const t of w){if(t<=end)last=t;else break}
    const wet=was?end-last<=old:SP[p.sp].dry||gap(Math.max(last,SINCE-1),end)<2,on=1-lap(a,end,T.W)/d+(ITEM.food.x-1)*lap(a,end,F)/d;L.push({t:end,m:e.sec/60*part*(wet?1:.5)*pace(end)*on})}
  for(const b of S.buys)if(b.k==='feed'&&b.p===p.id&&b.t<stop)L.push({t:b.t,m:OLDFEED*pace(b.t)});
  L.sort((a,b)=>a.t-b.t);let g=0;const out=[{t:p.t,g:0}];for(const x of L){g=Math.min(1,g+x.m/need);out.push({t:x.t,g})}return out};
export const growthAt=(tr,t=Infinity)=>{let g=0;for(const x of tr){if(x.t>t)break;g=x.g}return g};
export const stageOf=g=>{let s=0;TH.forEach((v,i)=>{if(g>=v-1e-9)s=i});return s};
/* 栽培記録：自動の記録と、段階が変わった日と、自分のメモをまとめて新しい順に */
export const records=(S,p,log)=>{const tr=track(S,p,log),R=[{t:p.t,k:'plant',g:0,pot:p.ev.find(e=>e.k==='pot0')?.v||p.pot}];let s=0;for(const x of tr){const n=stageOf(x.g);while(s<n){s++;R.push({t:x.t,k:'stage',s,g:Math.max(x.g,TH[s])})}}
  for(const e of p.ev)if(!e.del&&e.k!=='pot0')R.push({t:e.t,k:e.k,v:e.v,i:e.i,g:growthAt(tr,e.t)});for(const t of p.w)R.push({t,k:'water'});for(const b of S.buys)if(b.k==='feed'&&b.p===p.id)R.push({t:b.t,k:'feed',g:growthAt(tr,b.t)});const x=thirst(p);for(const[a]of x.W)R.push({t:a,k:'weak',g:growthAt(tr,a)});if(x.dead)R.push({t:x.dead,k:'dead',g:growthAt(tr)});
  const o={plant:0,pot:1,water:2,tonic:2,feed:3,food:3,stage:4,weak:5,dead:6,note:7};return R.sort((a,b)=>b.t-a.t||o[b.k]-o[a.k])};
/* その時点で植わっていた鉢 */
export const potAt=(p,t)=>{let v=p.ev.find(e=>e.k==='pot0')?.v||p.pot;for(const e of p.ev)if(e.k==='pot'&&e.t<=t)v=e.v;return v};

/* ---- 保存と操作 ---- */
export const garden=SD=>{let S=clean(SD.ls.get('garden',null)),doc=null,ready=false,tm=0;const subs=new Set,J=s=>JSON.stringify(s),emit=()=>subs.forEach(f=>f());
  const local=()=>SD.ls.set('garden',S),push=()=>{if(!ready||!doc)return;clearTimeout(tm);tm=setTimeout(()=>doc.set(JSON.parse(J(S))).catch(e=>{if(e&&e.code==='quota_exceeded')SD.toast('保存領域がいっぱいで、温室の記録を保存できませんでした。')}),900)};
  const commit=()=>{local();push();emit()},plant=id=>S.plants.find(p=>p.id===id),touch=p=>{p.u=Date.now()};
  const buy=(k,i,c,x={})=>{if(G.points()<c)return false;S.buys.push({id:uid(),t:Date.now(),k,i,c,...x});return true};
  const G={get S(){return S},on(f){subs.add(f);return()=>subs.delete(f)},emit,plant,
    points:()=>Math.max(0,WELCOME+earned(SD.log,SD.full)-spent(S)),earned:()=>earned(SD.log,SD.full),spent:()=>spent(S),plants:()=>live(S),
    mood:p=>mood(p),thirst:p=>thirst(p),wet:p=>{const d=day(Date.now());return waters(p).some(x=>x>=d)},/* 最後に水をあげてから（植えてから）の日数 */since:p=>{const t=Date.now();return gap(Math.max(p.t,...waters(p).filter(x=>x<=t)),t)},track:p=>track(S,p,SD.log),growth:p=>growthAt(track(S,p,SD.log)),records:p=>records(S,p,SD.log),seeds:sp=>Math.max(0,seedStock(S,sp)),pots:pt=>Math.max(0,potStock(S,pt)),items:k=>Math.max(0,itemStock(S,k)),fedTill:p=>fedTill(p),
    /* 引き継ぎ。data=まるごと渡す join=受け取って今の温室に加え、増えた鉢の数を返す reset=前の状態に戻す */
    data:()=>JSON.parse(J(S)),join(raw){const n=live(S).length;S=merge(S,clean(raw));commit();return live(S).length-n},reset(raw){S=clean(raw);commit()},
    buySeed(sp){if(!buy('seed',sp,SP[sp].pt))return false;commit();return true},
    buyPot(pt){if(!buy('pot',pt,POT[pt].pt))return false;commit();return true},
    sow(sp,pot,at){if(G.seeds(sp)<1||G.pots(pot)<1||!fits(sp,pot))return null;const t=Date.now(),p={id:uid(),sp,pot,t,at:at||null,name:'',u:t,w:[],ev:[{i:uid(),t,k:'pot0',v:pot}]};S.plants.push(p);commit();return p},
    buyItem(k){if(!buy('item',k,ITEM[k].pt))return false;commit();return true},
    /* アイテムを使う。持っていなければ、その場で買う。活力剤は弱った植物に、成長肥料は元気でまだ育つ植物に、1つずつ */
    can:(k,p)=>{const m=mood(p);return k==='tonic'?m===2:m<2&&G.growth(p)<1&&!fedTill(p)},
    use(k,id){const p=plant(id);if(!p||p.gone||!G.can(k,p)||G.items(k)<1&&!buy('item',k,ITEM[k].pt))return false;p.ev.push({i:uid(),t:Date.now(),k});commit();return true},
    /* 水やり。記録するのは1鉢につき1日1回。弱った植物には、活力剤がいる */
    water(ids){const t=Date.now(),d=day(t);let n=0;ids.forEach(id=>{const p=plant(id);if(!p||p.gone||mood(p)>1||p.w.some(x=>x>=d))return;p.w.push(t);n++});if(n)commit();return n},
    repot(id,pot,at){const p=plant(id);if(!p||thirst(p).dead||p.pot===pot||G.pots(pot)<1||!fits(p.sp,pot))return false;p.pot=pot;if(at!==undefined)p.at=at;p.ev.push({i:uid(),t:Date.now(),k:'pot',v:pot});touch(p);commit();return true},
    place(id,at){const p=plant(id);if(!p)return;p.at=at;touch(p);commit()},
    rename(id,name){const p=plant(id);if(!p||p.name===name)return;p.name=name;touch(p);commit()},
    note(id,text){const p=plant(id);if(!p||!text)return;p.ev.push({i:uid(),t:Date.now(),k:'note',v:text});commit()},
    unnote(id,i){const e=plant(id)?.ev.find(x=>x.i===i);if(!e)return null;e.del=1;e.u=Date.now();commit();return()=>{delete e.del;e.u=Date.now();commit()}},
    drop(id){const p=plant(id);if(!p)return null;p.gone=Date.now();touch(p);commit();return()=>{delete p.gone;touch(p);commit()}},
    /* 前に見たときから、段階が変わったり、弱ったり、枯れたりした植物。お知らせに使う。半日より前の変化は、別の端末で見たはずなので知らせない */
    news(){const seen=SD.ls.get('gseen',{}),low=SD.ls.get('gweak',{}),out=[];let ch=false;for(const p of live(S)){const T=thirst(p);if(T.weak?low[p.id]!==T.weak:low[p.id]){if(T.weak){low[p.id]=T.weak;out.push({p,weak:1})}else delete low[p.id];ch=true}if(T.dead){if(seen[p.id]!==-1){if(p.id in seen)out.push({p,dead:1});seen[p.id]=-1;ch=true}continue}const s=stageOf(G.growth(p));if(!(p.id in seen)){seen[p.id]=s;ch=true}else if(s>seen[p.id]){const t=G.track(p).find(x=>stageOf(x.g)>=s);if(t&&Date.now()-t.t<DAY/2)out.push({p,s});seen[p.id]=s;ch=true}else if(s<seen[p.id]){seen[p.id]=s;ch=true}}if(ch){SD.ls.set('gseen',seen);SD.ls.set('gweak',low)}return out}};
  /* 贈り物。check=届いているか調べる fresh=まだ知らせていないもの */
  let D=cleanGift(SD.ls.get('gift',null));const keepD=()=>SD.ls.set('gift',D),award=()=>{let n=0;for(const k in GIFT)if(!D[k]&&worked(SD.log,k)){const t=Date.now();D[k]={t,u:t,seen:0,at:null};n++}if(n)keepD();return n};award();
  G.gifts={get:k=>D[k]&&GIFT[k]?{...GIFT[k],...D[k],k,id:'gift:'+k}:null,list:()=>Object.keys(D).map(G.gifts.get).filter(Boolean),fresh:()=>G.gifts.list().find(g=>!g.seen)||null,check(){if(award())emit()},
    seen(k){if(D[k]&&!D[k].seen){D[k].seen=1;keepD();emit()}},place(k,at){if(!D[k])return;D[k].at=spotOf(at&&{...at,v:1});D[k].u=Date.now();keepD();emit()},
    data:()=>JSON.parse(J(D)),join(raw){D=mergeGift(D,cleanGift(raw));award();keepD();emit()},reset(raw){D=cleanGift(raw);award();keepD();emit()}};
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key==='sd1.gift'&&e.newValue)try{D=mergeGift(D,cleanGift(JSON.parse(e.newValue)));emit()}catch(x){}});
  /* 同じブラウザの別のタブで変わったとき */
  if(typeof addEventListener==='function')addEventListener('storage',e=>{if(e.key==='sd1.garden'&&e.newValue)try{S=merge(S,clean(JSON.parse(e.newValue)));emit()}catch(x){}});
  SD.cloud.then(c=>{if(!c)return;doc=c.db.doc('data/users/'+c.id+'/garden');const take=s=>{if(s.metadata&&s.metadata.fromCache)return;ready=true;const raw=s.exists?s.data():null;if(!raw){if(S.buys.length||S.plants.length)push();return}const r=clean(JSON.parse(J(raw))),m=merge(S,r);if(J(m)!==J(merge(S,{buys:[],plants:[]}))){S=m;local();emit()}else S=m;if(J(m)!==J(merge(r,{buys:[],plants:[]})))push()};
    if(doc.onSnapshot)doc.onSnapshot(take,()=>{ready=false});else doc.get().then(take).catch(()=>{})}).catch(()=>{});
  return G};
