# Andijon xaritasi: ochiq maʼlumot (Overture Maps / OpenStreetMap) -> oʻyin boʻlaklari. x — sharq, z — janub (metr)
# python3 xarita.py [x0 x1 z0 z1] (boʻlak raqamlari; berilmasa butun 25 km) | T = 256 m, fayl = 4×4 boʻlak
import sys,os,json,math,collections,hashlib
import numpy as np, shapely, pyarrow.parquet as pq
from shapely import STRtree, Point, LineString, Polygon, box
from shapely.ops import unary_union, substring
from multiprocessing import Pool
CX,CY=72.344,40.783; KX=111320*math.cos(math.radians(CY)); KY=111050; T=256; OUT='/tmp/w/geo/chiq/'
A4=[int(v) for v in sys.argv[1:5]] if len(sys.argv)>4 else [-100,100,-100,100]; TX0,TX1,TZ0,TZ1=A4; M=80; RD=25000; BK=4; DAVOM=os.environ.get('DAVOM') # uzilgan joydan davom etish
# mashhur joylar: bu nuqtalardagi binolar oʻrniga alohida modellar qoʻyiladi (joylar.js)
JOY=[(558,2245),(172.4,-568),(109,-634),(17,-600),(17,-545),(0,-513),(-285,-580)]
G=(TX0*T-600,TZ0*T-600,TX1*T+600,TZ1*T+600)
def xy(g):
    a=shapely.get_coordinates(g); return shapely.set_coordinates(g.copy() if hasattr(g,'copy') else g,(a-[CX,CY])*[KX,-KY])
def rd(f,cols=None):
    t=pq.read_table(f,columns=cols); r=t.to_pylist(); o=[]
    for q in r:
        b=q['bbox']; x=(b['xmin']-CX)*KX; X=(b['xmax']-CX)*KX; z=-(b['ymax']-CY)*KY; Z=-(b['ymin']-CY)*KY
        if X<G[0] or x>G[2] or Z<G[1] or z>G[3]: continue
        q['g']=xy(shapely.from_wkb(q['geometry'])); o.append(q)
    return o
#        yarim kenglik (bir tomonlama, ikki tomonlama), boʻlaklar, trotuar, daraja, cheklov
CL={'motorway':(5.4,7.3,(3,2),4,6,70),'trunk':(5.4,7.3,(3,2),4,6,70),'primary':(5.4,7.3,(3,2),4,6,60),'secondary':(3.7,4.9,(2,1),3.4,5,60),'tertiary':(3.4,4.0,(1,1),2.6,4,60),'unclassified':(2.8,3.2,(1,1),1.6,3,60),
 'residential':(2.6,2.9,(1,1),1.3,2,30),'living_street':(2.5,2.7,(1,1),1.1,2,20),'service':(2.0,2.2,(1,1),0,1,20)}
CI=list(CL)
def h(*a): return int(hashlib.md5(repr(a).encode()).hexdigest()[:8],16)/2**32

def graph():
    seg=[s for s in rd('segment_t.parquet') if s['subtype']=='road' and s['class'] in CL]
    nid={}; N=[]; E=[]
    for s in seg:
        L=s['g']; ln=L.length
        if ln<1: continue
        ow=0; lim=None
        for a in s['access_restrictions'] or []:
            w=a['when']
            if a['access_type']=='denied' and w and w['heading']=='backward' and not a['between']: ow=1
            if a['access_type']=='denied' and w and w['heading']=='forward' and not a['between']: ow=-1
        for q in s['speed_limits'] or []:
            if q['max_speed']: lim=q['max_speed']['value']
        cs=[(c['at'],c['connector_id']) for c in s['connectors']]; cs.sort()
        nm=(s['names'] or {}).get('primary'); link='link' in str(s['subclass'])
        for (a,i),(b,j) in zip(cs,cs[1:]):
            if b-a<1e-7: continue
            p=substring(L,a,b,normalized=True)
            if p.length<.5: continue
            if max(np.hypot(*q) for q in (p.coords[0],p.coords[-1]))>RD+250: continue
            c=np.round(shapely.get_coordinates(p),2)
            if ow<0: c=c[::-1]; i,j=j,i
            for k,q in((i,c[0]),(j,c[-1])):
                if k not in nid: nid[k]=len(N); N.append([float(q[0]),float(q[1])])
            k=s['class']; hw=CL[k][0 if ow else 1]
            if link: hw=2.6
            E.append(dict(a=nid[i],b=nid[j],p=c,k=k,ow=bool(ow),hw=hw,n=nm,l=lim or CL[k][5],lanes=1 if link else CL[k][2][0 if ow else 1],link=link))
            if ow<0: i,j=j,i
    return N,E

def R1(a): return [round(float(v)*20) for v in a]      # 5 sm aniqlik
def ring(c,ox,oz):
    a=np.round((np.asarray(c)[:-1]-[ox,oz])*20).astype(int); a=a[np.any(a!=np.roll(a,1,0),1)]
    return a.ravel().tolist()
def polys(g,ox,oz,mn=.4):
    o=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type=='Polygon' and p.area>mn:
            r=[ring(p.exterior.coords,ox,oz)]+[ring(i.coords,ox,oz) for i in p.interiors if Polygon(i).area>.3]
            if len(r[0])>=6: o.append([x for x in r if len(x)>=6])
    return o
def inset(c,d):
    n=len(c); o=np.zeros_like(c)
    for i in range(n):
        a,b,e=c[i-1],c[i],c[(i+1)%n]; u=(b-a)/max(1e-6,np.hypot(*(b-a))); v=(e-b)/max(1e-6,np.hypot(*(e-b)))
        n1=np.array([-u[1],u[0]]); n2=np.array([-v[1],v[0]]); k=1+n1@n2
        if k<.25: return None
        o[i]=b+(n1+n2)/k*d
    return o

def tile(t,gr=0):
    SP=(lambda g:shapely.make_valid(shapely.set_precision(g,gr))) if gr else (lambda g:g)
    ti,tj=t; ox,oz=ti*T,tj*T; bx=box(ox,oz,ox+T,oz+T); bm=bx.buffer(M,join_style=2)
    ed=[E[i] for i in eT.query(bm)]; ed=[e for e in ed if e['L'].intersects(bm)]
    if not ed and not len(bT.query(bx)): return None
    rk=lambda e:CL[e['k']][4]
    buf=[e['L'].buffer(e['hw'],cap_style=1) for e in ed]
    A=unary_union(buf); A=A.buffer(2,join_style=1,quad_segs=3).buffer(-2,join_style=1,quad_segs=3)
    main=[b for e,b in zip(ed,buf) if rk(e)>=5]
    med=unary_union(main).buffer(9,quad_segs=2).buffer(-9.05,quad_segs=2).difference(A.buffer(.02)) if main else Polygon()
    med=med.buffer(-.35).buffer(.35)
    W=unary_union([e['L'].buffer(e['hw']+CL[e['k']][3],cap_style=2) for e in ed if CL[e['k']][3]] or [Polygon()]); W=W.difference(A,grid_size=gr or None).difference(med,grid_size=gr or None)
    W=W.buffer(-.2).buffer(.2,join_style=2).difference(A,grid_size=gr or None)
    simp=lambda g,s=.06:shapely.make_valid(g.simplify(s))
    A=SP(simp(A)); W=SP(W); med=SP(med)
    # binolar
    B=[];BG=[];Ac=A.buffer(.6)
    mainL=unary_union([e['L'] for e in ed if rk(e)>=4]) if any(rk(e)>=4 for e in ed) else None
    for i in bT.query(bm):
        q=BL[i]; g=q['g']
        if g.geom_type!='Polygon' or not g.is_valid: g=g.buffer(0)
        if g.geom_type=='MultiPolygon': g=max(g.geoms,key=lambda p:p.area)
        a0=g.area
        if a0<14: continue
        if g.intersects(Ac):
            g=g.difference(Ac)
            if g.geom_type!='Polygon': 
                gs=[p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
                if not gs: continue
                g=max(gs,key=lambda p:p.area)
            if g.area<max(14,.4*a0): continue
        g=Polygon(g.exterior).simplify(.35)
        if g.is_empty or not g.is_valid or g.area<12: continue
        BG.append(g); c=g.centroid
        if any(g.contains(Point(q)) for q in JOY): continue
        if not (ox<=c.x<ox+T and oz<=c.y<oz+T): continue
        rc=shapely.get_coordinates(g.minimum_rotated_rectangle)
        if len(rc)<5: continue
        s1,s2=np.hypot(*(rc[1]-rc[0])),np.hypot(*(rc[2]-rc[1])); w,l=min(s1,s2),max(s1,s2); ar=g.area
        dm=mainL.distance(g) if mainL is not None else 999
        lu=None
        for k in luT.query(c):
            if LU[k]['g'].contains(c) and LU[k]['subtype'] in('education','developed','medical'): lu=LU[k]['subtype']
        r=h(round(c.x),round(c.y)); fl=q['num_floors']; cls=q['class']
        # tur: 0 hovli uy, 1 doʻkon, 2 koʻp qavatli uy, 3 idora, 4 maktab, 5 ombor/sex, 6 masjid
        if cls=='mosque': ty,f=6,1
        elif fl: ty,f=(2 if fl>3 and l/w>1.8 else 3 if fl>1 else 1 if dm<40 else 0),int(fl)
        elif lu=='education' and ar>250: ty,f=4,2+(ar>700)
        elif lu=='medical' and ar>250: ty,f=3,3
        elif lu=='developed' and ar>250: ty,f=5,1
        elif 8.5<w<19 and l/w>2.4 and ar>380 and ar/(w*l)>.72: ty,f=2,(4 if r<.45 else 5) if l<110 else 5
        elif 11<w<26 and l/w<1.6 and 200<ar<620 and dm<140 and r<.18: ty,f=2,9
        elif ar>420: ty,f=(3,2+int(r*3)) if dm<70 and w<45 else (5,1)
        elif dm<16: ty,f=1,1+(r<.45)
        else: ty,f=0,1+(r<.10)
        co=shapely.get_coordinates(shapely.orient_polygons(Polygon(g.exterior)))[:-1]
        ins=0
        if ty in(0,1) and len(co)<=14:
            for d in (w*.46,w*.36,w*.25,w*.16):
                d=min(d,4.5); q2=inset(co,d)
                if q2 is None: break
                P2=Polygon(q2)
                if P2.is_valid and P2.area>.05 and shapely.is_ccw(P2.exterior) and g.contains(P2) : ins=d;break
        B.append([ty,f,round(ins*20),int(dm<16)]+ring(np.vstack([co,co[:1]]),ox,oz))
    BU=unary_union(BG) if BG else Polygon(); bt=STRtree(BG) if BG else None
    # devorlar (mahalla koʻchalari boʻylab)
    wl=[]
    blk=unary_union([A.buffer(.9),BU.buffer(.25)])
    for e in ed:
        if e['k'] not in('residential','living_street','unclassified','tertiary'): continue
        for s in(1,-1):
            o=e['L'].offset_curve(s*(e['hw']+CL[e['k']][3]+.25))
            if o.is_empty: continue
            o=o.intersection(bx).difference(blk).simplify(.15)
            for p in getattr(o,'geoms',[o]):
                if p.geom_type!='LineString' or p.length<2.5: continue
                m=p.interpolate(.5,normalized=True)
                if bt is not None and len(bt.query(m,predicate='dwithin',distance=11)): wl.append([int(e['k']=='tertiary')]+R1(((np.array(p.coords))-[ox,oz]).ravel()))
    # daraxt va chiroqlar: [x, z, tur] tur 0 chinor 1 terak 2 tut 3 archa ; chiroq [x,z,burchak]
    tr=[];lp=[]; noT=unary_union([A.buffer(.55),BU.buffer(1.3)]); shapely.prepare(noT); shapely.prepare(A)
    for e in ed:
        k=rk(e)
        if k<2 or e['link']: continue
        L=e['L'];n=L.length;st={6:9,5:9,4:10,3:14,2:21}[k]
        for s in(1,-1):
            d=st*.5+h(e['a'],e['b'],s)*st
            while d<n-3:
                q=L.interpolate(d);v=L.interpolate(min(n,d+.5));u=np.array([v.x-q.x,v.y-q.y]);u/=max(1e-6,np.hypot(*u))
                off=s*(e["hw"]+(2.5 if k>3 else .75));x,z=q.x-u[1]*off,q.y+u[0]*off
                if ox<=x<ox+T and oz<=z<oz+T:
                    r=h(round(x,1),round(z,1)); pt=Point(x,z)
                    if r<(.86 if k>3 else .55) and not noT.intersects(pt): tr.append(R1([x-ox,z-oz])+[(0 if k>4 else 1) if r<.6 else (3 if k>4 and r<.66 else 2)])
                d+=st*(.85+.3*h(d,e['a']))
            if k>=5 and (s==1 or not e['ow']) or k==4 and s==1:
                d=16
                while d<n-6:
                    q=L.interpolate(d);v=L.interpolate(min(n,d+.5));u=np.array([v.x-q.x,v.y-q.y]);u/=max(1e-6,np.hypot(*u))
                    off=s*(e['hw']+.6);x,z=q.x-u[1]*off,q.y+u[0]*off
                    if ox<=x<ox+T and oz<=z<oz+T and not A.intersects(Point(x,z).buffer(.3)): lp.append(R1([x-ox,z-oz])+[round(math.degrees(math.atan2(u[1]*s,-u[0]*s)))])
                    d+=32
    parks=[LU[k] for k in luT.query(bx) if LU[k]['subtype'] in('park','managed','cemetery','recreation') and LU[k]['g'].area>300]
    pk=unary_union([p['g'].buffer(0) for p in parks]).intersection(bx).difference(A).difference(W) if parks else Polygon()
    wt=unary_union([w['g'].buffer(4) if 'Line' in w['g'].geom_type else w['g'] for w in WA if w['g'].intersects(bx) and w['g'].geom_type!='Point'] or [Polygon()]).intersection(bx).difference(A).difference(W)
    pk=SP(pk); wt=SP(wt)
    rng=np.random.default_rng(abs(ti*7919+tj*104729))
    med=med.intersection(bx);W=W.intersection(bx)
    for g,dn,kn in((pk,90,(0,0,2,3)),(med,60,(3,3,1))):
        if g.is_empty: continue
        for x,z in rng.uniform([ox,oz],[ox+T,oz+T],(int(T*T/dn),2)):
            p=Point(x,z)
            if g.contains(p) and g.boundary.distance(p)>1.1 and not noT.intersects(p): tr.append(R1([x-ox,z-oz])+[int(rng.choice(kn))])
    # hovlidagi daraxtlar
    for x,z in rng.uniform([ox,oz],[ox+T,oz+T],(int(T*T/330),2)):
        p=Point(x,z)
        if not noT.intersects(p) and not W.intersects(p) and bt is not None and len(bt.query(p,predicate='dwithin',distance=9)): tr.append(R1([x-ox,z-oz])+[2 if rng.random()<.7 else 1])
    Wb=W.difference(BU); gr=SP(unary_union([pk,med])).difference(wt)
    yr=bx.difference(unary_union([A.intersection(bx),W,gr,wt])); 
    P=lambda g,mn=.4:polys(simp(g),ox,oz,mn)
    return dict(a=P(A.intersection(bx)),w=P(W),g=P(gr),e=P(yr,1),s=P(wt),b=B,d=wl,t=tr,l=lp)

def init():
    global N,E,eT,BL,bT,LU,luT,WA
    N,E=graph()
    for e in E: e['L']=LineString(e['p'])
    qosh()
    eT=STRtree([e['L'] for e in E]); globals()['ET']=eT
    BL=rd('building.parquet'); toldir(); bT=STRtree([b['g'] for b in BL])
    LU=[l for l in rd('land_use_t.parquet') if 'Polygon' in l['g'].geom_type]; luT=STRtree([l['g'] for l in LU]); WA=[w for w in rd('water_t.parquet') if w['subtype'] in('river','canal','lake','reservoir','stream','pond','human_made','water')]

def toldir():
    """Ochiq xaritada binolari yoʻq shaharcha va qishloqlar (gʻarbiy tomon): koʻchalar haqiqiy, uylar koʻcha boʻylab taxminiy qoʻyiladi"""
    C=512; cn=collections.Counter(); rl=collections.Counter(); ck=lambda x,y:(math.floor(x/C),math.floor(y/C))
    for b in BL: q=b['bbox']; cn[ck((q['xmin']-CX)*KX,-(q['ymin']-CY)*KY)]+=1
    RS=('residential','living_street')
    for e in E:
        if e['k'] in RS: m=e['L'].interpolate(.5,normalized=True); rl[ck(m.x,m.y)]+=e['L'].length
    ar=lambda D,c:sum(D.get((c[0]+a,c[1]+b),0) for a in(-1,0,1) for b in(-1,0,1))
    empty={}; G2=collections.defaultdict(list); n=0
    for e in E:
        if e['link'] or e['k'] in('motorway','trunk','service'): continue
        L=e['L']; k=e['k']; o0=e['hw']+CL[k][3]+(1.2 if k in RS else 2.4)
        for s in(1,-1):
            d=3+h(e['a'],e['b'],s)*6
            while d<L.length-6:
                w=11+h(d,e['a'],1)*6; dp=9+h(d,e['b'],2)*6; q=L.interpolate(d+w/2); c=ck(q.x,q.y)
                if c not in empty: empty[c]=ar(cn,c)<25 and ar(rl,c)>700 and (rl.get(c,0)>150)
                st=w+1.5+h(d,s,3)*(5 if k in RS else 9)
                if empty[c] and h(d,s,e['a'],4)<.9 and d+w<L.length:
                    v=L.interpolate(d+w/2+.5); u=np.array([v.x-q.x,v.y-q.y]); u/=max(1e-6,np.hypot(*u)); t=np.array([-u[1],u[0]])*s; p0=np.array([q.x,q.y])
                    P=[p0+u*a*w/2+t*b for a,b in((-1,o0),(1,o0),(1,o0+dp),(-1,o0+dp))]
                    if h(d,e['b'],5)<.4: m=.45; P=P[:2]+[P[1]*(1-m)+P[2]*m,(p0+u*w*.05+t*(o0+dp*m)),(p0+u*w*.05+t*(o0+dp)),P[3]] # burchakli uy
                    g=Polygon(P); cc=g.centroid; gk=(int(cc.x//24),int(cc.y//24))
                    if g.is_valid and not any(E[j]['L'].distance(g)<E[j]['hw']+.9 for j in ET.query(g,predicate='dwithin',distance=9)) and not any(g.distance(x)<1.2 for a in(-1,0,1) for b in(-1,0,1) for x in G2[(gk[0]+a,gk[1]+b)]):
                        G2[gk].append(g); BL.append(dict(g=g,num_floors=None,height=None)|{'class':None}); TB.add((math.floor(cc.x/T/BK),math.floor(cc.y/T/BK))); n+=1
                d+=st
    print('taxminiy uylar',n,flush=True)
TB=set()
def qosh():
    """Ikki qatnov qismi yaqin boʻlsa, yarim kenglik oradagi masofaning yarmiga tushiriladi"""
    tr=STRtree([e['L'] for e in E])
    for e in E:
        if not e['ow'] or e['link'] or e['hw']<3.5: continue
        L=e['L'];ds=[]
        for f in(.2,.5,.8):
            p=L.interpolate(f,normalized=True);q=L.interpolate(min(1,f+.02),normalized=True);u=np.array([q.x-p.x,q.y-p.y]);u/=max(1e-6,np.hypot(*u));best=99
            for j in tr.query(p.buffer(16)):
                o=E[j]
                if o is e or not o['ow'] or o['link'] or o['k']!=e['k']: continue
                r=o['L'].interpolate(o['L'].project(p));v=np.array([r.x-p.x,r.y-p.y])
                if abs(v@u)>2: continue
                if v@np.array([-u[1],u[0]])<0: best=min(best,np.hypot(*v))
            ds.append(best)
        m=min(ds)
        if 5<m<2*e['hw']+.4: e['hw']=max(3.4,m/2-.05); e['juft']=1
        e['lanes']=min(e['lanes'],max(1,int(e['hw']*2/3.1)))

def trims(ii):
    rk=lambda e:CL[e['k']][4]; bf={}
    def buf(j):
        if j not in bf: bf[j]=E[j]['L'].buffer(E[j]['hw']+.2,cap_style=2)
        return bf[j]
    def trim(i,node):
        e=E[i]; L=e['L'] if e['a']==node else LineString(e['p'][::-1]); oth=[]; hops=[j for j in AD[node] if j!=i]
        if len(AD[node])<3: return 0
        me=e['p'][1]-e['p'][0] if e['a']==node else e['p'][-2]-e['p'][-1]; me=me/max(1e-6,np.hypot(*me))
        for j in hops:
            q=E[j]; v=q['p'][1]-q['p'][0] if q['a']==node else q['p'][-2]-q['p'][-1]; v=v/max(1e-6,np.hypot(*v))
            if abs(me@v)<.93: oth.append(buf(j))
        if not oth: return 0
        u=unary_union(oth).buffer(1.0); shapely.prepare(u); d=0
        while d<min(L.length,26) and L.interpolate(d).intersects(u): d+=.5
        return min(d+.6,L.length*.48)
    return [(round(trim(i,E[i]['a'])*10),round(trim(i,E[i]['b'])*10)) for i in ii]
def meta(pool):
    """Yoʻl grafi: katta yoʻllar yol.json da, kichiklari boʻlak fayllarida"""
    ad=AD; rk=lambda e:CL[e['k']][4]
    ch=[range(i,min(len(E),i+400)) for i in range(0,len(E),400)]; TR=[t for r in pool.imap(trims,ch) for t in r]
    sg=[r['g'] for r in INF if r['class']=='traffic_signals' and r['g'].geom_type=='Point']; cl=[]
    for p in sg:
        for c in cl:
            if np.hypot(p.x-c[0],p.y-c[1])<48: c[2].append(p); c[0]=np.mean([q.x for q in c[2]]); c[1]=np.mean([q.y for q in c[2]]); break
        else: cl.append([p.x,p.y,[p]])
    sig={}; S=[]; NA=np.array(N)
    for c in cl:
        mem=[int(i) for i in np.nonzero(np.hypot(NA[:,0]-c[0],NA[:,1]-c[1])<34)[0] if len(ad[int(i)])>=3 and max(rk(E[j]) for j in ad[int(i)])>=4]
        if not mem: continue
        ms=set(mem); ap=[]
        for i in mem:
            for j in ad[i]:
                e=E[j]
                if e['b']==i and e['a'] not in ms or (e['a']==i and e['b'] not in ms and not e['ow']):
                    v=e['p'][-1]-e['p'][-2] if e['b']==i else e['p'][0]-e['p'][1]; ap.append((rk(e),math.atan2(v[1],v[0])))
        if len(ap)<2: continue
        a0=max(ap)[1]
        if not any(abs(math.cos(a-a0))<.7 for _,a in ap): continue
        for i in mem: sig[i]=len(S)
        S.append([round(c[0],1),round(c[1],1),round(a0,3)])
    big=dict(e=[],nm=[],ni={}); bl={}
    for i,e in enumerate(E):
        def ctl(node):   # shu tugunga kelayotganda: 0 yoʻq, 1 yoʻl bering, 2 svetofor (ichkarida emas)
            if len(ad[node])<3: return 0
            o=e['a'] if node==e['b'] else e['b']
            if node in sig: return 2 if sig.get(o)!=sig[node] else 0
            r=max((rk(E[j]) for j in ad[node] if j!=i),default=0)
            return 1 if r>rk(e) and r>=4 else 0
        q=e['L'].simplify(.12); c=np.round(shapely.get_coordinates(q)*10).astype(int); c=np.vstack([c[:1],np.diff(c,axis=0)]).ravel().tolist()
        if rk(e)>=4: o=big
        else: m=e['L'].interpolate(.5,normalized=True); o=bl.setdefault((math.floor(m.x/T/BK),math.floor(m.y/T/BK)),dict(e=[],nm=[],ni={}))
        n=e['n'] or ''
        if n not in o['ni']: o['ni'][n]=len(o['nm']); o['nm'].append(n)
        o['e'].append([i,e['a'],e['b'],CI.index(e['k']),int(e['ow']),e['lanes'],round(e['hw']*10),e['l'],o['ni'][n],*TR[i],ctl(e['a']),ctl(e['b']),c,e.get('juft',0)])
    return dict(T=T,K=BK,R=RD,S=S,sg=[x for kv in sig.items() for x in kv],e=big['e'],nm=big['nm']),bl
def blok(a):
    I,J,g=a; t={}; f=OUT+f'{I}_{J}.json'
    if DAVOM and os.path.exists(f) and not(DAVOM=='2' and (I,J) in TB): d=json.load(open(f)); return (I,J,os.path.getsize(f),sum(len(v['b']) for v in d['t'].values()))
    for i in range(I*BK,I*BK+BK):
        for j in range(J*BK,J*BK+BK):
            if not(TX0<=i<TX1 and TZ0<=j<TZ1) or math.hypot((i+.5)*T,(j+.5)*T)>RD+100: continue
            for gr in(0,.01,.05,.2):
                try: r=tile((i,j),gr); break
                except shapely.errors.GEOSException as x: r=None; print('qayta',i,j,gr,str(x)[:60],flush=True)
            if r: t[f'{i}_{j}']=r
    if not t and not g: return None
    s=json.dumps(dict(t=t,e=g['e'] if g else [],nm=g['nm'] if g else []),separators=(',',':'),ensure_ascii=False); open(OUT+f'{I}_{J}.json','w').write(s); return (I,J,len(s),sum(len(v['b']) for v in t.values()))
if __name__=='__main__':
    import time; t0=time.time(); init(); INF=rd('infrastructure_t.parquet'); AD=collections.defaultdict(list)
    for i,e in enumerate(E): AD[e['a']].append(i); AD[e['b']].append(i)
    print('tugun',len(N),'chekka',len(E),'bino',len(BL),round(time.time()-t0),flush=True)
    os.makedirs(OUT,exist_ok=True)
    with Pool(4) as p:
        m,bl=meta(p); print('graf',round(time.time()-t0),'svetofor',len(m['S']),'katta yoʻl',len(m['e']),flush=True)
        L=[(I,J,bl.get((I,J))) for I in range(TX0//BK,-(-TX1//BK)) for J in range(TZ0//BK,-(-TZ1//BK))]; L.sort(key=lambda a:math.hypot(a[0]+.5,a[1]+.5)); ok=[];tot=0;bn=0
        for r in p.imap(blok,L):
            if r:
                ok+=r[:2]; tot+=r[2]; bn+=r[3]
                if len(ok)%200==0: print(len(ok)//2,'fayl',tot>>20,'MB',round(time.time()-t0),flush=True)
        m['bl']=ok; json.dump(m,open(OUT+'yol.json','w'),separators=(',',':'),ensure_ascii=False)
    print(len(ok)//2,'fayl',tot>>20,'MB bino',bn,'yol.json',os.path.getsize(OUT+'yol.json')>>10,'KB',round(time.time()-t0))
