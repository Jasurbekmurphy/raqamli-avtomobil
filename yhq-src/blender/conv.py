# Sketchfab avtomobili -> oʻyin formati: bir necha umumiy material, choʻqqi rangi, alohida gʻildiraklar. python3 conv.py nom
# natija: o/<nom>.raw.glb (node simp.mjs soddalashtiradi). Tugun va materiallar: body/wheel-*/plate-*, primitive materiali = sinf nomi; "ich" = faqat oyna ortida koʻrinadigan qism
import sys,json,struct,io,math,re
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
CFG={ # fayl, oldi (+1: +Z ga qaragan), haqiqiy uzunlik, shina materiali
 'malibu':dict(f='2021_chevrolet_malibu_2lz_premier.glb',flip=False,L=4.935,tyre=r'tyres'),
 'malibu_ls':dict(f='2019_chevrolet_malibu_ls_sedan.glb',flip=True,L=4.935,tyre=r'^Tire'),
 'tracker':dict(f='2022_chevrolet_tracker_rs_335t.glb',flip=True,L=4.27,tyre=r'^Tire'),
 'traverse':dict(f='2025_chevrolet_traverse_lt.glb',flip=True,L=5.195,tyre=None)}
nm=sys.argv[1];C=CFG[nm];b=open('/tmp/w/gm/'+C['f'],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);BIN=b[28+n:]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4,MAT4=16)
def acc(i):
    a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or t.itemsize*c
    if st==t.itemsize*c: r=np.frombuffer(BIN,t,a['count']*c,o).reshape(-1,c)
    else: r=np.lib.stride_tricks.as_strided(np.frombuffer(BIN,np.uint8,(a['count']-1)*st+t.itemsize*c,o),(a['count'],t.itemsize*c),(st,1)).copy().view(t).reshape(-1,c)
    r=r.astype(np.float32 if c>1 or t==np.float32 else np.int64)
    if a.get('normalized') and t!=np.float32: r=r/np.iinfo(t).max
    return r
def mat(x):
    if 'matrix' in x: return np.array(x['matrix'],float).reshape(4,4).T
    t,r,s=x.get('translation',[0,0,0]),x.get('rotation',[0,0,0,1]),x.get('scale',[1,1,1]);a,b_,c,d=r
    R=np.array([[1-2*(b_*b_+c*c),2*(a*b_-c*d),2*(a*c+b_*d)],[2*(a*b_+c*d),1-2*(a*a+c*c),2*(b_*c-a*d)],[2*(a*c-b_*d),2*(b_*c+a*d),1-2*(a*a+b_*b_)]]);M=np.eye(4);M[:3,:3]=R*np.array(s);M[:3,3]=t;return M
IM={}
def tex(i,srgb=True):
    if i not in IM:
        s=J['images'][J['textures'][i]['source']];v=J['bufferViews'][s['bufferView']];m=Image.open(io.BytesIO(BIN[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB');m.thumbnail((256,256));IM[i]=np.asarray(m,np.float32)/255
    m=IM[i];return np.where(m<.04045,m/12.92,((m+.055)/1.055)**2.4) if srgb else m
def samp(T,uv): h,w=T.shape[:2];u=np.floor((uv[:,0]%1)*w).astype(int)%w;v=np.floor((uv[:,1]%1)*h).astype(int)%h;return T[v,u]
Ps,Ns,Cs,Mr,Mi,Oi=[],[],[],[],[],[];oid=0
def walk(i,W):
    global oid;x=J['nodes'][i];W=W@mat(x)
    if 'mesh' in x:
        for p in J['meshes'][x['mesh']]['primitives']:
            A=p['attributes'];P=acc(A['POSITION']);I=acc(p['indices'])[:,0] if 'indices' in p else np.arange(len(P));m=J['materials'][p['material']];q=m.get('pbrMetallicRoughness',{})
            P=P@W[:3,:3].T+W[:3,3];N=acc(A['NORMAL'])@np.linalg.inv(W[:3,:3]);N/=np.maximum(np.linalg.norm(N,axis=1),1e-20)[:,None]
            if np.linalg.det(W[:3,:3])<0: I=I.reshape(-1,3)[:,::-1].reshape(-1)
            c=np.tile(np.array(q.get('baseColorFactor',[1,1,1,1])[:3],float),(len(P),1));me=np.full(len(P),q.get('metallicFactor',1.));ro=np.full(len(P),q.get('roughnessFactor',1.))
            def uv(t):
                u=acc(A[f"TEXCOORD_{t.get('texCoord',0)}"]);k=t.get('extensions',{}).get('KHR_texture_transform')
                return u if not k else u*np.array(k.get('scale',[1,1]))+np.array(k.get('offset',[0,0]))
            if 'baseColorTexture' in q: t=q['baseColorTexture'];c=c*samp(tex(t['index']),uv(t))
            if 'metallicRoughnessTexture' in q: t=q['metallicRoughnessTexture'];s=samp(tex(t['index'],False),uv(t));me=me*s[:,2];ro=ro*s[:,1]
            if 'COLOR_0' in A and 0: pass
            Ps.append(P[I]);Ns.append(N[I]);Cs.append(c[I]);Mr.append(np.stack([me,ro],1)[I]);Mi.append(np.full(len(I)//3,p['material']));Oi.append(np.full(len(I)//3,oid));oid+=1
    for k in x.get('children',[]): walk(k,W)
for r in J['scenes'][J.get('scene',0)]['nodes']: walk(r,np.eye(4))
P=np.concatenate(Ps);N=np.concatenate(Ns);K=np.concatenate(Cs);MR=np.concatenate(Mr);M=np.concatenate(Mi);O=np.concatenate(Oi);T=len(M)
if C['flip']: P=P*[-1,1,-1];N=N*[-1,1,-1]
k=C['L']/(P[:,2].max()-P[:,2].min());P*=k
mn=[m['name'] for m in J['materials']]
# orollar (bir-biriga ulangan boʻlaklar)
q=np.round(P/2e-4).astype(np.int64);_,wi=np.unique((q*np.array([73856093,19349663,83492791*65537])).sum(1),return_inverse=True);wi=wi.reshape(-1);f=wi.reshape(-1,3);e=np.concatenate([f[:,[0,1]],f[:,[1,2]]]);_,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(wi.max()+1,)*2),directed=False);isl=lab[f[:,0]]
_,isl=np.unique(isl,return_inverse=True);isl=isl.reshape(-1);nI=isl.max()+1
V=P.reshape(-1,3,3);lo=np.full((nI,3),1e9);hi=-lo;[np.minimum.at(lo,isl,V[:,j]) for j in range(3)];[np.maximum.at(hi,isl,V[:,j]) for j in range(3)]
# gʻildirak markazlari
if C['tyre']: tm=np.array([bool(re.search(C['tyre'],x)) for x in mn])[M];tp=V[tm].reshape(-1,3)
else:
    d=hi-lo;ok=(abs(d[:,1]-d[:,2])<.03)&(d[:,1]>.66)&(d[:,1]<.9)&(d[:,0]<.45)&(lo[:,1]<.06);tp=V[ok[isl]].reshape(-1,3);print('shina orollari',ok.sum())
WH={}
for a,sz in(('front',-1),('back',1)):
    for s,sx in(('left',-1),('right',1)):
        t=tp[(np.sign(tp[:,0])==sx)&(np.sign(tp[:,2])==sz)];l,h=t.min(0),t.max(0);c=(l+h)/2;WH[f'wheel-{a}-{s}']=(c,max(h[1]-l[1],h[2]-l[2])/2,l[0],h[0])
y0=min(c[1]-r for c,r,_,_ in WH.values());x0=np.mean([c[0] for c,*_ in WH.values()]);z0=(P[:,2].max()+P[:,2].min())/2;sh=np.array([x0,y0,z0]);P-=sh;V=P.reshape(-1,3,3);lo-=sh;hi-=sh;WH={a:(c-sh,r,l-x0,h-x0) for a,(c,r,l,h) in WH.items()}
print(nm,'tri',T,'orol',nI,'box',P.min(0).round(2),P.max(0).round(2),{a:(c.round(2).tolist(),round(r,3),round(h-l,2)) for a,(c,r,l,h) in WH.items()})
part=np.zeros(nI,int);cen=(lo+hi)/2;names=['body']+list(WH)
for i,(a,(c,r,l,h)) in enumerate(WH.items()):
    far=np.maximum(abs(lo[:,1:]-c[1:]),abs(hi[:,1:]-c[1:]));d=np.linalg.norm(cen[:,1:]-c[1:],axis=1)
    sx=np.sign(c[0]);inn=(np.minimum(lo[:,0]*sx,hi[:,0]*sx)>min(abs(l),abs(h))-.02)&(np.maximum(lo[:,0]*sx,hi[:,0]*sx)<max(abs(l),abs(h))+.06)
    part[(far.max(1)<r*1.03)&inn]=i+1
# sinflar
cls=np.empty(T,object);zc=cen[isl]
def sinf(x):
    for r,c in [(r'(?i)plate(1|s)?$','plate'),(r'(?i)carpaint(?!.*(door_fr_x))|CP_Sensor|Car_P_Normal|COLORBODY','paint'),(r'(?i)taillight_gl|stoplamp|red_reflector|chromered|chrome_rd|red_glass|light_red|lightred|glassclear\.003','tail'),
      (r'(?i)orange|squarepattern$|SIDE_REFLECTOR','amber'),(r'HEADLIGHT_GLASS','tvglass'),(r'(?i)windows|glasstinted|roof_glass|ORVM|^Glass_N|mirrors','glass'),(r'(?i)glassclear|glass_l|glass_line|light_glass|ext_l_glass|light_m1|lightwarm|Light_glaass|lightcold','lampg')]:
        if re.search(r,x): return c
SN={i:sinf(x) for i,x in enumerate(mn)}
col=K.reshape(-1,3,3).mean(1);mr=MR.reshape(-1,3,2).mean(1);lum=col@[.3,.59,.11]
for i,x in enumerate(mn):
    s=M==i;c=SN[i]
    if c=='amber' and 'squarepattern' in x and not re.search('chrome__squarepattern$|SQP',x): c=None
    if c=='tvglass': cls[s]=np.where(zc[s][:,1]>1.0,'glass','lampg');continue
    if c: cls[s]=c;continue
    ch=bool(re.search(r'(?i)chrom|CHR_|mirror|metn|gold',x)) or x in('RimChrome',)
    met=(mr[:,0]>.55)&(lum>.1)|(ch&(lum>.1));cls[s]=np.where(met[s],np.where((mr[s][:,1]<.3)|ch,'chrome','metal'),np.where((mr[s][:,1]<.3)|bool(re.search('(?i)blackpaint|Black_Metal|Glass_surr|Light_Blas|screen|display',x)),'gloss','matte'))
if C['tyre']: cls[tm]='tyre'
else: cls[ok[isl]]='tyre'
cls[(cls=='glass')&np.isin(M,[i for i,x in enumerate(mn) if re.search('ORVM|mirrors',x)])]='chrome'
# koʻrinuvchanlik: tashqaridan nurlar; oyna shaffof deb (hi) va shaffof emas deb (tashqi)
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
G=np.random.default_rng(1);tr_=np.isin(cls,['glass','lampg']);SEEN={}
for key,ms in(('tash',cls!='lampg'),('ich',~tr_)):
    ix=np.where(ms)[0];Q=V[ix].reshape(-1,3);B=BVHTree.FromPolygons(Q.tolist(),np.arange(len(Q)).reshape(-1,3).tolist(),all_triangles=True);S=np.zeros(nI,int)
    n_=170000;a=G.random(n_)*6.283;el=np.radians(-4+G.random(n_)**1.6*84);d=np.stack([np.cos(el)*np.cos(a),np.sin(el),np.cos(el)*np.sin(a)],1);tg=P.min(0)+G.random((n_,3))*(P.max(0)-P.min(0));og=tg+d*9
    for o,v in zip(og.tolist(),(-d).tolist()):
        h=B.ray_cast(Vector(o),Vector(v))
        if h[2] is not None: S[isl[ix[h[2]]]]+=1
    SEEN[key]=S;print(key,'koʻrinadi',(S>0).sum())
vis=SEEN['ich']>0;vis[np.unique(isl[tr_])]=True;ext=SEEN['tash']>0;ext[np.unique(isl[cls=='lampg'])]=True
# raqam oʻrni
PL=[]
pl=np.unique(isl[cls=='plate'])
for a,s in(('plate-front',-1),('plate-back',1)):
    w=[i for i in pl if np.sign(cen[i][2])==s and hi[i][0]-lo[i][0]>.3]
    if w: i=w[0];PL.append((a,[0,float(cen[i][1]),float((hi[i][2] if s>0 else lo[i][2])+s*.012)]))
if nm=='traverse': PL=[('plate-front',[0,.50,float(P[:,2].min()+.03)]),('plate-back',[0,1.06,float(P[:,2].max()-.035)])]
print('raqam',PL)
# yozish
out=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],buffers=[]);BB=bytearray();MT={}
def put(a,t,target):
    while len(BB)%4: BB.append(0)
    o=len(BB);BB.extend(a.tobytes());out['bufferViews'].append(dict(buffer=0,byteOffset=o,byteLength=a.nbytes,target=target));x=dict(bufferView=len(out['bufferViews'])-1,componentType={'f4':5126,'u4':5125,'u1':5121}[a.dtype.str[1:]],count=len(a),type=t)
    if t=='VEC3' : x.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    if a.dtype==np.uint8: x['normalized']=True
    out['accessors'].append(x);return len(out['accessors'])-1
st={}
for pi,pn in enumerate(names):
    c0=WH[pn][0] if pi else np.zeros(3);pr=[]
    for c in sorted(set(cls)):
        if c=='plate': continue
        for ic in(0,1):
            s=(part[isl]==pi)&(cls==c)&vis[isl]&(ext[isl]!=bool(ic))
            if not s.any(): continue
            vi=np.repeat(s,3);p=(P[vi]-c0).astype('f4');nn=N[vi];bad=np.linalg.norm(nn,axis=1)<.5;nn[bad]=[0,1,0];cc=np.clip(K[vi],0,1)
            if c in('matte','gloss'): cc=np.clip(cc,.004,.75)
            cc=np.round(np.c_[cc,np.ones(len(cc))]*255).astype('u1')
            key=np.c_[np.round(p/1e-5).astype(np.int64),np.round(nn*60).astype(np.int64),(cc[:,:3]//6).astype(np.int64)];hh=(key*np.array([73856093,19349663,83492791,1299721,15485863,32452843,49979687,67867967,86028121])).sum(1);_,fi,inv=np.unique(hh,return_index=True,return_inverse=True)
            m=c+('_ich' if ic else '')
            if m not in MT: MT[m]=len(MT);out['materials'].append(dict(name=m))
            at=dict(POSITION=put(p[fi],'VEC3',34962),NORMAL=put(nn[fi].astype('f4'),'VEC3',34962))
            if c in('matte','gloss','metal','chrome'): at['COLOR_0']=put(cc[fi],'VEC4',34962)
            pr.append(dict(attributes=at,indices=put(inv.reshape(-1).astype('u4'),'SCALAR',34963),material=MT[m]));st[m]=st.get(m,0)+int(s.sum())
    out['meshes'].append(dict(name=pn,primitives=pr));out['nodes'].append(dict(name=pn,mesh=len(out['meshes'])-1,translation=[float(v) for v in c0]))
print(st,sum(st.values()))
for a,pos in PL:
    w,h=.26,.056;s=1 if 'back' in a else -1;p=np.array([[-w*s,h,0],[w*s,h,0],[w*s,-h,0],[-w*s,-h,0]],'f4');nr=np.tile(np.array([0,0,s],'f4'),(4,1));uv=np.array([[0,0],[1,0],[1,1],[0,1]],'f4')
    if 'plate' not in MT: MT['plate']=len(MT);out['materials'].append(dict(name='plate'))
    out['meshes'].append(dict(name=a,primitives=[dict(attributes=dict(POSITION=put(p,'VEC3',34962),NORMAL=put(nr,'VEC3',34962),TEXCOORD_0=put(uv,'VEC2',34962)),indices=put(np.array([0,2,1,0,3,2],'u4'),'SCALAR',34963),material=MT['plate'])]));out['nodes'].append(dict(name=a,mesh=len(out['meshes'])-1,translation=pos))
out['scenes'][0]['nodes']=list(range(len(out['nodes'])));out['buffers']=[dict(byteLength=len(BB))];j=json.dumps(out).encode();j+=b' '*(-len(j)%4);BB+=b'\0'*(-len(BB)%4)
open(f'/tmp/w/gm/o/{nm}.raw.glb','wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(BB))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(BB),b'BIN\0')+BB)
