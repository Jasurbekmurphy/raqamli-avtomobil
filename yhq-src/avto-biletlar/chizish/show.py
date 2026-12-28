# show.py b1 [b2] : savollar matni + rasm varaqlari
import json,sys; from PIL import Image,ImageDraw
R=json.load(open('/tmp/w/pt/raw.json')); a=int(sys.argv[1]); 
for b in range(a,int(sys.argv[2] if len(sys.argv)>2 else a)+1):
    T=[]
    for q in R:
        if q['b']!=b: continue
        print(f"{b}.{q['n']}{'' if q['img'] else ' (rasmsiz)'} {q['q']} || "+" / ".join(("*" if i==q['a'] else "")+str(x) for i,x in enumerate(q['o'])))
        if q['img']: T.append(q)
    o=Image.new('RGB',(1500,((len(T)+2)//3)*330),'white'); d=ImageDraw.Draw(o)
    for i,q in enumerate(T):
        im=q['img'] if isinstance(q['img'],str) else q['img'][0]; f=im if im.startswith('/') else '/tmp/w/pdf/x/'+im
        m=Image.open(f).convert('RGB'); m.thumbnail((495,310)); x,y=(i%3)*500,(i//3)*330; o.paste(m,(x,y+18)); d.text((x+4,y+2),f"{b}.{q['n']}",fill='red')
    o.save(f'/tmp/w/pt/v{b}.jpg',quality=85)
