# tahrir.py ozg.txt : "id | eski => yangi ;; eski => yangi" yoki "id || butun amal satri" yoki "id |k kamera"
import sys
L=open('hammasi.txt').read().rstrip('\n').split('\n'); I={l.split('|')[0].strip():i for i,l in enumerate(L) if '|' in l}
ids=[]
for r in open(sys.argv[1]):
    r=r.rstrip('\n')
    if not r.strip() or r[0]=='#': continue
    k,b=r.split('|',1); k=k.strip(); ids.append(k)
    if b[0]=='+': L.append(k+' | '+b[1:].strip()); I[k]=len(L)-1; continue
    p=L[I[k]].split('|')
    for t in b.split(';;'):
        a,c=[s.strip() for s in t.split('=>')]
        j='|'.join(p)
        if a not in j: print('YOQ',k,a); continue
        p=j.replace(a,c,1).split('|')
    L[I[k]]='|'.join(p)
open('hammasi.txt','w').write('\n'.join(L)+'\n'); open('oz.txt','w').write('\n'.join(L[I[k]] for k in dict.fromkeys(ids))+'\n'); print(len(ids))
