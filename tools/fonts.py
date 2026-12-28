# 画面の文字を、使う分ごとに分けて小さくする（a=画面で使う字と小学校で習う字くらいまで、b=ふつうの漢字、c=そのほか）
import re,glob,os,sys,hashlib
from fontTools import subset
from fontTools.ttLib import TTFont
S='/home/claude/work/web/src/'; O='/home/claude/work/web/fonts/'; os.makedirs(O,exist_ok=True); [os.remove(f) for f in glob.glob(O+'*')]
ui=set()
# 画面に決まって出る文は、全部aに入れる（1つの文が、2つのファイルに分かれないように）。登録、管理画面、Apps Scriptのページも
for f in ['/home/claude/work/app/index.html']+['/home/claude/work/web/'+x for x in('web.js','school.js','build.py','admin/admin.js','admin/admin.css','gas/Code.gs')]+glob.glob('/home/claude/work/app/garden/*.js'):
    if 'pots-shape' not in f: ui|=set(open(f,encoding='utf-8').read())
sj=lambda a,b:{ch for hi in range(a>>8,(b>>8)+1) for lo in range(0x40,0xfd) for ch in [bytes([hi,lo]).decode('shift_jis','ignore')] if len(ch)==1 and a<=hi*256+lo<=b}
kana=sj(0x8140,0x8396)|{chr(c) for c in range(0x20,0x7f)}|{chr(c) for c in range(0x3000,0x3100)}|{chr(c) for c in range(0xff00,0xffe7)}|set('×÷±°′″…‥—–‘’“”•·©®™€£¥←→↑↓⇒●○◎◐■□▲△▼▽★☆♪①②③④⑤⑥⑦⑧⑨⑩℃㎝㎏㎡')
l1=sj(0x889f,0x9872); l2=sj(0x989f,0xeaa4)
rng=lambda cs:','.join(('U+%X'%a if a==b else 'U+%X-%X'%(a,b)) for a,b in _runs(sorted(cs)))
def _runs(c):
    r=[]
    for x in c:
        if r and x==r[-1][1]+1: r[-1][1]=x
        else: r.append([x,x])
    return r
css=['/* 画面の文字。Outfit と Zen Maru Gothic（どちらも SIL Open Font License 1.1、licenses.txt を参照） */']
def cut(src,cs,out,**k):
    o=subset.Options(); o.flavor='woff2'; o.layout_features=['*']; o.notdef_outline=True; o.name_IDs=['*']; o.hinting=False
    f=subset.load_font(src,o); s=subset.Subsetter(o); s.populate(unicodes=cs); s.subset(f); subset.save_font(f,O+out,o); return os.path.getsize(O+out)
# ファイルの中身が変わったら、呼び名も変える（前のファイルと新しいui.cssが組み合わさらないように）
url=lambda n:n+'?v='+hashlib.sha256(open(O+n,'rb').read()).hexdigest()[:8]
have=set(TTFont(S+'Outfit.ttf').getBestCmap()); lat={c for c in have if c<0x250 or 0x2000<=c<0x2200}
print('outfit',cut(S+'Outfit.ttf',lat,'outfit.woff2')//1024,'kB'); css.append('@font-face{font-family:"Outfit";font-weight:100 900;font-display:swap;src:url(%s) format("woff2");unicode-range:%s}'%(url('outfit.woff2'),rng(lat)))
for w,n in ((500,'Medium'),(700,'Bold'),(900,'Black')):
    src=S+f'ZenMaruGothic-{n}.ttf'; have=set(TTFont(src).getBestCmap()); A={ord(c) for c in ui|kana}&have; edu={ord(c) for c in l1}&have
    B=edu-A; C=have-A-B
    # cは漢字の全部の範囲で先に書き、aとbにない字のときだけ読みこませる（後に書いたものが優先される）。どの太さにも全部の字をそろえる：ない字があると、その字だけ別の書体になる
    for t,cs in (('c',C),('b',B),('a',A)):
        kb=cut(src,cs,f'zen{w}{t}.woff2')//1024; print(w,t,len(cs),'字',kb,'kB'); css.append('@font-face{font-family:"Zen Maru Gothic";font-weight:%d;font-display:swap;src:url(%s) format("woff2");unicode-range:%s}'%(w,url(f'zen{w}{t}.woff2'),'U+3400-9FFF,U+F900-FAFF,'+rng({c for c in cs if not(0x3400<=c<=0x9fff or 0xf900<=c<=0xfaff)}) if t=='c' else rng(cs)))
open(O+'ui.css','w',encoding='utf-8').write('\n'.join(css)+'\n'); print('css',os.path.getsize(O+'ui.css')//1024,'kB'); miss={c for c in ui if ord(c)>0x7f and ord(c) not in set(TTFont(S+'ZenMaruGothic-Bold.ttf').getBestCmap())}; print('文字がない:',''.join(sorted(miss))[:80])
