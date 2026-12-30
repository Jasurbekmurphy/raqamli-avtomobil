import json,sys,os,numpy as np
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from matplotlib.path import Path;from matplotlib.patches import PathPatch
O='/tmp/w/app/public/andijon/';x0,x1,z0,z1=map(float,sys.argv[1:5]);T=256
fig,ax=plt.subplots(figsize=(13,13*(z1-z0)/(x1-x0)))
def dr(rs,o,**k):
    v=[];c=[]
    for r in rs:
        a=np.array(r).reshape(-1,2)/20+o;v+=[*a,a[0]];c+=[1]+[2]*(len(a)-1)+[79]
    ax.add_patch(PathPatch(Path(v,c),lw=k.pop('lw',0),**k))
for i in range(int(x0//T),int(x1//T)+1):
    for j in range(int(z0//T),int(z1//T)+1):
        p=f'{O}{i}_{j}.json'
        if not os.path.exists(p): continue
        t=json.load(open(p));o=[i*T,j*T]
        for k,c in(('e','#d8cdb4'),('a','#444'),('w','#b9b4ad'),('g','#7cae5c'),('s','#6ab')):
            for r in t[k]: dr(r,o,fc=c)
        for b in t['b']: dr([b[4:]],o,fc=['#c98','#e55','#66c','#5bc','#fa0','#999','#0c8'][b[0]],ec='k',lw=.3)
        for d in t['d']: a=np.array(d[1:]).reshape(-1,2)/20+o;ax.plot(*a.T,'m',lw=.8)
        for q in t['t']: ax.plot(q[0]/20+o[0],q[1]/20+o[1],'.',color='darkgreen',ms=2)
        for q in t['l']: ax.plot(q[0]/20+o[0],q[1]/20+o[1],'y.',ms=3)
m=json.load(open(O+'yol.json'))
for e in m['e']:
    c=np.array(e[12]).reshape(-1,2)/10
    if x0<c[0][0]<x1 and z0<c[0][1]<z1:
        ax.plot(*c.T,'w',lw=.3)
        L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
        for tr,ct,s in((e[8],e[10],0),(e[9],e[11],1)):
            if ct: d=tr/10 if s==0 else L[-1]-tr/10; ax.plot(np.interp(d,L,c[:,0]),np.interp(d,L,c[:,1]),'r.' if ct==2 else 'c.',ms=6)
ax.set_xlim(x0,x1);ax.set_ylim(z1,z0);ax.set_aspect('equal');plt.subplots_adjust(0,0,1,1);ax.axis('off');plt.savefig('ko.png',dpi=95)
