# PDF savollari + izohlar -> public/avto/rasmiy.json va rasmlar. Matnda faqat belgi va aniq imlo xatolari meʼyorlanadi; javob xatolari tuzatish.json da.
import json,re,os,collections,hashlib,sys
from PIL import Image
P='/tmp/w/pt/';OUT='/tmp/w/app/public/avto/';IMG=OUT+'img/';os.makedirs(IMG,exist_ok=True)
MAXB=int(sys.argv[1]) if len(sys.argv)>1 else 139
LOTIN=str.maketrans('аеорсухАВЕКМНОРСТХ','aeopcyxABEKMHOPCTX')
def n(s):
    s=s.replace('ﬁ','fi').replace('ﬂ','fl').replace('ﬀ','ff').replace('ﬃ','ffi').replace('ﬄ','ffl')
    s=re.sub(r"[\w'`‘’ʻʼ´]*[a-zA-Z][\w'`‘’ʻʼ´]*",lambda m:m[0].translate(LOTIN),s)   # lotin soʻz ichiga tushib qolgan kirill harfi
    s=re.sub(r"([oOgG])['`‘’ʻʼ´]",r"\1ʻ",s);s=re.sub(r"(?<=\w)['`‘’ʼ´](?=\w)","ʼ",s)
    return re.sub(r'\s+',' ',s).strip()
IMLO={k:v for k,v in (w.split('>') for w in """yenbgil>yengil engil>yengil chzigʻiga>chizigʻiga chizigi>chizigʻi toʻgriga>toʻgʻriga togʻri>toʻgʻri vositasing>vositasining vostalariga>vositalariga vositlariga>vositalariga vosntalari>vositalari ularniing>ularning yoʻlnig>yoʻlning qismiming>qismining kismining>qismining
sharotida>sharoitida boʻlaklli>boʻlakli chorrahalada>chorrahalarda chorrahan>chorrahani buruilish>burilish tepksini>tepkisini chapva>chapga mukin>mumkin tuxsat>ruxsat yetiladi>etiladi avtomobi>avtomobil avtmobilga>avtomobilga avtmobillar>avtomobillar avtomoyillarga>avtomobillarga avtotranspor>avtotransport mototsilk>mototsikl
yoʻlalishli>yoʻnalishli holarda>hollarda xollarda>hollarda xolda>holda xodisa>hodisa xaqida>haqida xammasi>hammasi xoʻjaligi>xoʻjaligi jixozlangan>jihozlangan vaqgda>vaqtda borshqa>boshqa svetafor>svetofor miltilovchi>miltillovchi harakatlanyotgan>harakatlanayotgan qorongi>qorongʻi qorongʻu>qorongʻi bajarishsa>bajarsa moʻljallagan>moʻljallangan olinga>olingan kerakki>kerakki
xarakatlanish>harakatlanish xarakati>harakati havfsizlik>xavfsizlik tonnellarda>tunnellarda tonnelda>tunnelda taʼqiqlandi>taqiqlanadi""".split())}
def imlo(s):   # faqat aniq imlo xatolari: soʻz almashtiriladi, maʼno oʻzgarmaydi
    def f(m):
        w=m[0];r=IMLO.get(w.lower().replace('к','k'),w.replace('к','k') if re.search('[a-z]',w) else w);r=r.replace('taʼqiq','taqiq').replace('Taʼqiq','Taqiq')
        return r[0].upper()+r[1:] if w[0].isupper() else r
    return re.sub(r'(\d)(tonna)',r'\1 \2',re.sub(r"[\wʻʼ]+",f,s))
TUZ=json.load(open(P+'tuzatish.json'))   # ticket xatolari: 200 savol amaldagi qoida (lex.uz) bilan solishtirilgan
raw=[x for x in json.load(open(P+'raw.json')) if x['b']<=MAXB]
R={};M={};part=0
for l in open(P+'izoh1.txt'):
    l=l.strip()
    if l=='#': part=1;continue
    if not part: k,t,b,e=l[1:].split('|');R[k]=(t,b,e,0)
    else:
        k,v=l.split(':')
        for i in v.split(): M[i]=R[k]
for f in ('izoh2.txt','izoh3.txt','izoh4.txt'):
    for l in open(P+f):
        i,t,b,e=l.strip().split('|');M[i]=(t,'' if b=='!' else b,e,int(b=='!'))
for l in open(P+'izoh5.txt'):
    l=l.strip()
    if not l: continue
    if '|' not in l: i,k=l.split('='); M[i]=R[k]; continue
    i,t,b,e=l.split('|',3); M[i]=(t,'' if b=='!' else b,e,int(b=='!'))
TH=dict(aylanma='navbat',imo='ishora',yordam='yth',chiroq='yoritish',texnik='nosozlik',maxsus='navbat',yolovchi='shatak',xavfsizlik='haydovchi',hudud='magistral',velo='velosiped',yuk='shatak')
M={k:(TH.get(v[0],v[0]),*v[1:]) for k,v in M.items()}
NOIMG={'59.4'};MOVE={'14.4':'a-35','59.5':None}
by={f"{x['b']}.{x['n']}":x for x in raw}
src={'14.4':by['14.3']['img'][0],'59.5':by['59.4']['img'][0]}
JAV={'95.4':2}   # manbada javob belgilanmagan: burilishda piyodaga doim yoʻl beriladi
done={};YOQ=[];Q=[];T=[]
def pic(path,own):
    h=hashlib.md5(open(path,'rb').read()).hexdigest()[:10]
    if h not in done:
        m=Image.open(path).convert('RGB');m.save(IMG+h+'.webp',quality=78 if own else 72,method=6);done[h]=m.size
    return h
for x in raw:
    i=f"{x['b']}.{x['n']}";t,b,e,w=M[i]
    q={'id':'r'+i,'t':t,'q':imlo(n(x['q'])),'o':[imlo(n(o)) for o in x['o']],'a':JAV.get(i,x['a']) if x['a'] is None else x['a'],'e':imlo(n(e))}
    if b:q['b']=b
    if w:q['w']=1
    for k,v in TUZ.get(i,{}).items():
        if k[0]=='o': q['o'][int(k[1])]=v
        elif v=='': q.pop(k,None)
        else: q[k]=v
    if 'a' in TUZ.get(i,{}): q.pop('w',None)
    own=next((o for o in (f'/tmp/w/s3/o/{i}.png',f'/tmp/w/flow/out/{i}.png') if os.path.exists(o)),'')
    f=own if own else None if i in NOIMG else '/tmp/w/pdf/x/'+(src.get(i) or (x['img'][0] if x['img'] else '')) if (i in src or x['img']) else None
    if f: q['p']=pic(f,f==own);q['r']=list(done[q['p']])
    Q.append(q)
    if x['b']>=80 and not own and x['img']: YOQ.append(i)
    if len(T)<x['b']: T.append([])
    T[x['b']-1].append(q['id'])
for f in os.listdir(IMG):
    if f[:-5] not in done: os.remove(IMG+f)
json.dump({'v':1,'q':Q,'tickets':T},open(OUT+'rasmiy.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(Q),len(T),collections.Counter(map(len,T)),len(done),sum(os.path.getsize(IMG+f) for f in os.listdir(IMG))//1024,'KB',collections.Counter(q['t'] for q in Q), [q['id'] for q in Q if q['a'] is None])
s=''.join(q['q']+''.join(q['o']) for q in Q);print({c for c in s if ord(c)>126})

print('rasmi yoq:',len(YOQ),YOQ)
