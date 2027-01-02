# 配布版（GitHub Pages に置く一式）を app/ から作る： python3 build.py [版の名前]
import re,os,shutil,hashlib,json,glob,sys,datetime,tarfile
W='/home/claude/work/'; A=W+'app/'; S=W+'web/'; D=S+'dist/'
SEND=os.environ.get('SEND','') or (json.load(open(S+'site.json')).get('send','') if os.path.exists(S+'site.json') else '')   # 記録の受け取り口（Apps Script）
SITE=json.load(open(S+'site.json')).get('site','') if os.path.exists(S+'site.json') else ''
V=sys.argv[1] if len(sys.argv)>1 else datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y.%m.%d-%H%M')
def rep(s,a,b,n=1):
    assert s.count(a)==n,(s.count(a),a[:120]); return s.replace(a,b)
rd=lambda p:open(p,encoding='utf-8').read()
shutil.rmtree(D,ignore_errors=True); shutil.copytree(A,D); shutil.copytree(S+'icons',D+'icons'); [os.rename(f,f[:-4]+'-pink.png') for f in glob.glob(D+'icons/*.png')]   # 絵を変えたら名前も変える（iPadが前の絵を使い回さないように）
for f in glob.glob(S+'fonts/*'): shutil.copy(f,D+'fonts/')
os.makedirs(D+'lib',exist_ok=True)
with tarfile.open(W+'jspdf-4.2.1.tgz') as t:
    open(D+'lib/jspdf.umd.min.js','wb').write(t.extractfile('package/dist/jspdf.umd.min.js').read()); JL=t.extractfile('package/LICENSE').read().decode()
s=rd(A+'index.html')
s,n=re.subn(r'<meta name="claude:search" content="[^"]*">\n','<meta name="description" content="学習タイマー、学習記録、植物を育てる温室。">\n',s); assert n==1
s=rep(s,'<meta name="viewport" content="width=device-width,initial-scale=1">','<meta name="viewport" content="width=device-width,initial-scale=1">\n<meta name="robots" content="noindex">\n<meta name="theme-color" content="#ecdfe3">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Florigen">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icons/icon-180-pink.png">\n<link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32-pink.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192-pink.png">')
s=rep(s,'<link rel="preconnect" href="https://fonts.googleapis.com">\n',''); s,n=re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^"]*">','<link rel="stylesheet" href="fonts/ui.css">\n<script src="config.js"></script>\n<script src="web.js"></script>\n<script src="school.js"></script>',s); assert n==1
s=rep(s,'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js','lib/jspdf.umd.min.js')
s=rep(s,'保存できません。\\u200bclaude.aiに\\u200bサインインして、\\u200bこの\\u200bページを','保存できません。\\u200bこの\\u200bページを')
assert 'googleapis' not in s and 'jsdelivr' not in s
open(D+'index.html','w',encoding='utf-8').write(s)
open(D+'web.js','w',encoding='utf-8').write(rep(rd(S+'web.js'),'__V__',V)); shutil.copy(S+'school.js',D); open(D+'config.js','w',encoding='utf-8').write(rep(rd(S+'config.js'),"send:''","send:"+json.dumps(SEND)))
os.makedirs(D+'admin',exist_ok=True); [shutil.copy(S+'admin/'+f,D+'admin/') for f in ('admin.js','admin.css')]
json.dump({'name':'Florigen','short_name':'Florigen','description':'学習タイマー、学習記録、植物を育てる温室','lang':'ja','id':'./','start_url':'./','scope':'./','display':'standalone','background_color':'#ecdfe3','theme_color':'#ecdfe3','icons':[{'src':'icons/icon-192-pink.png','sizes':'192x192','type':'image/png'},{'src':'icons/icon-512-pink.png','sizes':'512x512','type':'image/png'},{'src':'icons/maskable-512-pink.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(D+'manifest.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
three=re.match(r'/\*\*.*?\*/',rd(A+'garden/lib/three.module.min.js'),re.S).group(0)
MIT=JL[JL.index('Permission is hereby granted'):]
open(D+'licenses.txt','w',encoding='utf-8').write('Florigen で使っている文字と部品のライセンス\n（曲、音、写真の出典は、アプリの「曲・音・写真の出典」にあります）\n\n'+'\n\n'.join('='*70+'\n'+t+'\n'+'='*70+'\n'+x.strip() for t,x in (('Zen Maru Gothic（画面の文字。使う字ごとに分けてあります）',rd(S+'src/OFL-ZenMaruGothic.txt')),('Outfit（画面の文字）',rd(S+'src/OFL-Outfit.txt')),('BIZ UDGothic（PDFの文字）',rd(S+'src/OFL-BIZUDGothic.txt')),('three.js（温室の3D）',three+'\n\n'+MIT),('jsPDF（PDF作り）',JL)))+'\n')
open(D+'.nojekyll','w').close()
open(D+'README.md','w',encoding='utf-8').write('# Florigen\n\n学習タイマー、学習記録、植物を育てる温室を1つにしたWebアプリです。iPadのホーム画面に追加して使います。\n\n**アプリを開く：** '+SITE+'\n\n'+('- 学習の記録は、使っている端末の中に保存され、登録した学年・組・番号・名前といっしょに、学校の先生のスプレッドシートに送られます。「その他（メモ）」は送りません。' if SEND else '- 学習の記録は、使っている端末の中に保存されます。')+'\n- 記録を別の端末に移すときは、アプリのStudy Noteの下にある「Backup（引き継ぎ）」を使います。\n- 曲、音、写真の出典は、アプリの中の「曲・音・写真の出典」にあります。文字と部品のライセンスは [licenses.txt](licenses.txt) にあります。\n')
# sw.js：全部のファイルと、その中身のしるし（sha256のはじめの12字）
F={}
for r,_,fs in os.walk(D):
    for f in fs:
        p=os.path.relpath(os.path.join(r,f),D)
        if p in('sw.js','README.md','.nojekyll') or p.startswith('admin/'): continue
        F[p]=hashlib.sha256(open(D+p,'rb').read()).hexdigest()[:12]
F=dict(sorted(F.items())); core=[p for p in F if p in('index.html','web.js','school.js','config.js','manifest.webmanifest','fonts/ui.css','fonts/outfit.woff2','lib/jspdf.umd.min.js','garden/garden.css','garden/img/item-tonic.webp','garden/img/item-food.webp','garden/img/gift-bell.webp','garden/img/gift-bell-up.webp','garden/img/gift-mochi.webp','audio/hush.mp3') or re.match(r'(icons/icon-1|img/|garden/[^/]*\.js$|garden/lib/|fonts/zen\d+a\.woff2)',p)]
open(D+'sw.js','w',encoding='utf-8').write(rep(rep(rep(rd(S+'sw.tpl.js'),'__V__',V),'__FILES__',json.dumps(F,separators=(',',':'))),'__CORE__',json.dumps(core,separators=(',',':'))))
sz=lambda L:sum(os.path.getsize(D+p) for p in L)/1e6
print('版',V,'| ファイル',len(F)+3,'| 全部 %.1f MB'%sz(F),'| はじめにためる %d個 %.1f MB'%(len(core),sz(core)),'| 音 %.1f MB'%sz([p for p in F if p.startswith('audio/')]),'| 温室の絵 %.1f MB'%sz([p for p in F if p.startswith('garden/') and p.endswith('.webp')]))
