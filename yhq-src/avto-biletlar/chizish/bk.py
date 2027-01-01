import json,sys
d=json.load(open('/home/user/raqamli-avtomobil/yhq/avto/rasmiy.json'))
q=d if isinstance(d,list) else d.get('savollar') or d
t=int(sys.argv[1])
L=[x for x in q if any(x.get(k)==t for k in('b','bilet','t'))] if isinstance(q,list) else q
print(type(q),len(q)); 
if not L: print(json.dumps(q[:1] if isinstance(q,list) else list(q.items())[:1],ensure_ascii=False)[:600])
for x in L[:12]: print(json.dumps(x,ensure_ascii=False)[:600])
