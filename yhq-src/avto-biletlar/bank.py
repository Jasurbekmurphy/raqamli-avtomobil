# PDF savollari + izohlar -> public/avto/rasmiy.json va rasmlar. Savol va javob matni oʻzgartirilmaydi, faqat belgi (tutuq, ligatura) meʼyorlanadi.
import json,re,os,collections,hashlib,sys
from PIL import Image
P='/tmp/w/pt/';OUT='/tmp/w/app/public/avto/';IMG=OUT+'img/';os.makedirs(IMG,exist_ok=True)
MAXB=int(sys.argv[1]) if len(sys.argv)>1 else 79
def n(s):
    s=s.replace('ﬁ','fi').replace('ﬂ','fl').replace('ﬀ','ff').replace('ﬃ','ffi').replace('ﬄ','ffl')
    s=re.sub(r"([oOgG])['`‘’ʻʼ´]",r"\1ʻ",s);s=re.sub(r"(?<=\w)['`‘’ʼ´](?=\w)","ʼ",s)
    return re.sub(r'\s+',' ',s).strip()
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
NOIMG={'59.4'};MOVE={'14.4':'a-35','59.5':None}
by={f"{x['b']}.{x['n']}":x for x in raw}
src={'14.4':by['14.3']['img'][0],'59.5':by['59.4']['img'][0]}
done={};Q=[];T=[]
def pic(path,own):
    h=hashlib.md5(open(path,'rb').read()).hexdigest()[:10]
    if h not in done:
        m=Image.open(path).convert('RGB');m.save(IMG+h+'.webp',quality=74 if own else 72,method=6);done[h]=m.size
    return h
for x in raw:
    i=f"{x['b']}.{x['n']}";t,b,e,w=M[i]
    q={'id':'r'+i,'t':t,'q':n(x['q']),'o':[n(o) for o in x['o']],'a':x['a'],'e':n(e)}
    if b:q['b']=b
    if w:q['w']=1
    own=f'/tmp/w/flow/out/{i}.png'
    f=own if os.path.exists(own) else None if i in NOIMG else '/tmp/w/pdf/x/'+(src.get(i) or (x['img'][0] if x['img'] else '')) if (i in src or x['img']) else None
    if f: q['p']=pic(f,f==own);q['r']=list(done[q['p']])
    Q.append(q)
    if len(T)<x['b']: T.append([])
    T[x['b']-1].append(q['id'])
for f in os.listdir(IMG):
    if f[:-5] not in done: os.remove(IMG+f)
json.dump({'v':1,'q':Q,'tickets':T},open(OUT+'rasmiy.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(Q),len(T),collections.Counter(map(len,T)),len(done),sum(os.path.getsize(IMG+f) for f in os.listdir(IMG))//1024,'KB',collections.Counter(q['t'] for q in Q), [q['id'] for q in Q if q['a'] is None])
s=''.join(q['q']+''.join(q['o']) for q in Q);print({c for c in s if ord(c)>126})
