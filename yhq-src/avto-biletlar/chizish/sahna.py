import shapely.affinity
# Imtihon rasmlari uchun sahna chizuvchi (Blender Cycles).  python3 sahna.py royxat.txt chiqish [nom-regex]
# Satr: nom | muhit | kamera | element ; element ...      X — o'ng, Y — oldinga (shimol), metr; yo'nalish — gradus (0 shimol, 90 sharq)
import bpy,bmesh,sys,os,re,math,random,json,subprocess,time
from mathutils import Vector,Matrix,Quaternion
from shapely.geometry import LineString,Polygon,Point,box,MultiPolygon
from shapely.ops import unary_union
import shapely, shapely.affinity as aff
L="/tmp/w/lib/";ST="/tmp/w/app/stills/";TX="/tmp/w/app/public/models/tex/"
if not os.path.isdir(TX): TX="/tmp/w/app/public/tex/"
SPP=int(os.environ.get("SPP",12));RX=int(os.environ.get("RX",960));RAT=9/16
CAR=dict(oq=(.86,.87,.86),qora=(.006,.007,.008),qizil=(.52,.005,.008),kok=(.008,.055,.42),yashil=(.01,.19,.045),sariq=(.86,.47,0),kulrang=(.17,.19,.21),kumush=(.52,.55,.58),toqsariq=(.8,.14,.005),havorang=(.09,.36,.62),jigar=(.10,.035,.015),binafsha=(.1,.025,.25),qaymoq=(.75,.62,.38),toqyashil=(.012,.07,.04))
R_=lambda h:Matrix.Rotation(-math.radians(h),4,"Z")
def d2(h): return Vector((math.sin(math.radians(h)),math.cos(math.radians(h)),0))

# ---------- materiallar ----------
def img(n,srgb=True):
    p=n if n[0]=="/" else TX+n+".webp"; i=bpy.data.images.load(p,check_existing=True); i.colorspace_settings.name="sRGB" if srgb else "Non-Color"; return i
def newmat(n,col=(.5,.5,.5),ro=.6,me=0.,em=0.,coat=0.):
    m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"].inputs
    b["Base Color"].default_value=(*col,1); b["Roughness"].default_value=ro; b["Metallic"].default_value=me; b["Coat Weight"].default_value=coat; b["Coat Roughness"].default_value=.03
    if em: b["Emission Color"].default_value=(*col,1); b["Emission Strength"].default_value=em
    return m
def P(m): return next((n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"),None) if m.node_tree else None
def ground(n,tex,size,gain=(1,1,1),ro=.9,norm=True,var=.12):
    m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n); m.use_nodes=True; T=m.node_tree; N=T.nodes; K=T.links.new; b=P(m); g=N.new("ShaderNodeNewGeometry"); s=N.new("ShaderNodeVectorMath"); s.operation="SCALE"; s.inputs[3].default_value=1/size; K(g.outputs["Position"],s.inputs[0])
    t=N.new("ShaderNodeTexImage"); t.image=img(tex); K(s.outputs[0],t.inputs[0]); v=N.new("ShaderNodeVectorMath"); v.operation="MULTIPLY"; v.inputs[1].default_value=gain; K(t.outputs[0],v.inputs[0]); o=v.outputs[0]
    ns=N.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value=.35; ns.inputs["Detail"].default_value=5; K(g.outputs["Position"],ns.inputs["Vector"]); mr=N.new("ShaderNodeMapRange"); mr.inputs[1].default_value=.3; mr.inputs[2].default_value=.7; mr.inputs[3].default_value=1-var; mr.inputs[4].default_value=1+var; K(ns.outputs[0],mr.inputs[0]); w=N.new("ShaderNodeVectorMath"); w.operation="SCALE"; K(o,w.inputs[0]); K(mr.outputs[0],w.inputs[3]); K(w.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=ro
    if norm:
        q=N.new("ShaderNodeTexImage"); q.image=img(tex+"_n",False); K(s.outputs[0],q.inputs[0]); nm=N.new("ShaderNodeNormalMap"); nm.inputs[0].default_value=.8; nm.space="WORLD" if False else "TANGENT"; bp=N.new("ShaderNodeBump"); bp.inputs[0].default_value=.35; bp.inputs[1].default_value=.02; K(q.outputs[0],bp.inputs["Height"]); K(bp.outputs[0],b.inputs["Normal"])
    return m
SEASON="yoz"
def fixmat(m):
    """import qilingan modellar materialini sozlash"""
    if m.get("ok"): return
    m["ok"]=1; b=P(m); n=m.name.split(".")[0]; k,_,hx=n.partition("#")
    if not b: return
    T=m.node_tree; N=T.nodes; K=T.links.new; I=b.inputs
    for l in list(T.links):
        if l.to_node==b: T.links.remove(l)
    hexc=tuple(((int(hx[i:i+2],16)/255)**2.2) for i in(0,2,4)) if hx else (1,1,1)
    TEX=dict(plaster="plaster",plaster_a="plaster",plaster_t="plaster",brick="brick",concrete="concrete",roof="roof",girih="girih",leaf="leaf",needle="needle")
    va=N.new("ShaderNodeVertexColor"); va.layer_name="Color"
    if k=="kiyim": K(va.outputs[0],I["Base Color"]); I["Roughness"].default_value=.8; return
    if k in TEX:
        t=N.new("ShaderNodeTexImage"); t.image=img(TEX[k]); g=1.35 if k=="leaf" else 1.5 if k=="needle" else 1
        v=N.new("ShaderNodeVectorMath"); v.operation="MULTIPLY"; K(t.outputs[0],v.inputs[0]); K(va.outputs[0],v.inputs[1]); w=N.new("ShaderNodeVectorMath"); w.operation="MULTIPLY"; K(v.outputs[0],w.inputs[0]); w.inputs[1].default_value=tuple(c*g for c in hexc) if g==1 else (g*.95,g,g*.85); K(w.outputs[0],I["Base Color"]); I["Roughness"].default_value=.85
        if g>1:
            K(t.outputs[1],I["Alpha"]); I["Specular IOR Level"].default_value=.2
        return
    C=dict(glass=((.03,.045,.055),.03,.0),frame=((.8,.8,.77),.5,0),dark=((.02,.023,.027),.5,0),metal=((.3,.32,.34),.4,.8),awn_r=((.45,.02,.03),.8,0),awn_b=((.03,.1,.35),.8,0),awn_g=((.02,.2,.09),.8,0),bark=((.12,.08,.055),1,0)).get(k)
    if C: I["Base Color"].default_value=(*C[0],1); I["Roughness"].default_value=C[1]; I["Metallic"].default_value=C[2]
def carmats():
    G=newmat
    M={"black":G("c_black",(.012,.012,.013),.5),"gap":G("c_gap",(.002,.002,.002),1),"chrome":G("c_chrome",(.8,.82,.84),.1,1),"lamp":G("c_lamp",(.7,.75,.8),.05,.6,0,1),"led":G("c_led",(1,1,1),.3,0,1.2),"tail":G("c_tail",(.42,.004,.006),.12,0,.12,1),"tailb":G("c_tailb",(.5,.01,.01),.15,0,.2),"amber":G("c_amber",(.75,.2,.01),.15),"tyre":G("c_tyre",(.016,.016,.017),.85),"rim":G("c_rim",(.5,.52,.54),.25,1),"disc":G("c_disc",(.2,.2,.21),.4,1),"seat":G("c_seat",(.05,.045,.04),.8),"cabin":G("c_cabin",(.018,.018,.02),.6),"under":G("c_under",(.008,.008,.008),1),"white":G("c_white",(.8,.8,.78),.4,0,0,.4),"steel":G("c_steel",(.3,.32,.34),.42,.8),"kok2":G("c_kok2",(.01,.06,.3),.5)}
    m=bpy.data.materials.get("c_glass")
    if not m:
        m=bpy.data.materials.new("c_glass"); m.use_nodes=True; T=m.node_tree; N=T.nodes; o=next(x for x in N if x.type=="OUTPUT_MATERIAL"); N.remove(P(m)); mx=N.new("ShaderNodeMixShader"); tr=N.new("ShaderNodeBsdfTransparent"); gl=N.new("ShaderNodeBsdfGlossy"); fr=N.new("ShaderNodeFresnel"); tr.inputs[0].default_value=(.42,.48,.47,1); gl.inputs["Roughness"].default_value=0; fr.inputs[0].default_value=1.55; K=T.links.new; K(fr.outputs[0],mx.inputs[0]); K(tr.outputs[0],mx.inputs[1]); K(gl.outputs[0],mx.inputs[2]); K(mx.outputs[0],o.inputs[0])
    M["glass"]=m; return M
def paint(c):
    col=CAR.get(c) or (.5,.52,.55); m=newmat("paint_"+c,col,.3,.15 if c in("oq","sariq","qaymoq") else .3,0,1); return m
def texmat(n,path,em=0,ro=.45,alpha=True,back=None):
    m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n); m.use_nodes=True; b=P(m); T=m.node_tree; K=T.links.new; t=T.nodes.new("ShaderNodeTexImage"); t.image=img(path); K(t.outputs[0],b.inputs["Base Color"]); b.inputs["Roughness"].default_value=ro
    if alpha: K(t.outputs[1],b.inputs["Alpha"])
    if em: K(t.outputs[0],b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value=em
    if back:  # orqa tomoni kulrang metall
        g=T.nodes.new("ShaderNodeNewGeometry"); mx=T.nodes.new("ShaderNodeMix"); mx.data_type="RGBA"; K(g.outputs["Backfacing"],mx.inputs[0]); K(t.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(.3,.32,.34,1); K(mx.outputs[2],b.inputs["Base Color"])
        if em: K(mx.outputs[2],b.inputs["Emission Color"])
    return m

# ---------- geometriya ----------
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mk(n,V,F,m,smooth=False,uv=None):
    me=bpy.data.meshes.new(n); me.from_pydata(V,[],F)
    if m: me.materials.append(m)
    if smooth: me.polygons.foreach_set("use_smooth",[True]*len(me.polygons))
    if uv: u=me.uv_layers.new(); u.data.foreach_set("uv",[c for q in uv for c in q])
    me.update(); return link(bpy.data.objects.new(n,me))
def polys(g): return [] if g.is_empty else [q for q in (g.geoms if hasattr(g,"geoms") else [g]) if q.geom_type=="Polygon" and q.area>1e-4]
def flat(n,g,z,m,wall=0,wm=None):
    """shapely ko'pburchakni tekis sirtga; wall — pastga devor"""
    V,F,W=[],[],[]; idx={}
    def v(x,y,q): 
        k=(round(x,4),round(y,4),q)
        if k not in idx: idx[k]=len(V); V.append((x,y,q))
        return idx[k]
    for p in polys(g):
        p=shapely.simplify(p,.01)
        for t in shapely.constrained_delaunay_triangles(p).geoms:
            c=list(t.exterior.coords)[:3]; a=(c[1][0]-c[0][0])*(c[2][1]-c[0][1])-(c[2][0]-c[0][0])*(c[1][1]-c[0][1]); c=c if a>0 else c[::-1]; f=[v(x,y,z) for x,y in c]
            if len(set(f))==3: F.append(f)
        if wall:
            for r in [p.exterior,*p.interiors]:
                c=list(r.coords)
                for a,b in zip(c,c[1:]): W.append([v(*a,z),v(*b,z),v(*b,z-wall),v(*a,z-wall)])
    if not F: return None
    o=mk(n,V,F+W,m); 
    if wall and wm: o.data.materials.append(wm); o.data.polygons.foreach_set("material_index",[0]*len(F)+[1]*len(W))
    return o
def cyl(n,r0,r1,h,loc,m,seg=16,rot=None):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,radius2=r1,depth=h); me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(m); me.polygons.foreach_set("use_smooth",[len(p.vertices)==4 for p in me.polygons]); o=link(bpy.data.objects.new(n,me)); o.location=loc
    if rot: o.rotation_euler=rot
    return o
def cub(n,s,loc,m,r=.01,rot=(0,0,0),seg=2):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); [setattr(v,"co",Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))) for v in bm.verts]
    if r: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(s)*.45),segments=seg,affect="EDGES",profile=.5)
    me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(m); o=link(bpy.data.objects.new(n,me)); o.location=loc; o.rotation_euler=rot; return o
def par(root,obs):
    for o in obs: o.parent=root
def smooth(pts,n=10):
    """Catmull-Rom: egri chiziq (kamida 3 nuqta)"""
    if len(pts)<3: return pts
    P_=[pts[0]]+list(pts)+[pts[-1]]; o=[]
    for i in range(1,len(P_)-2):
        a,b,c,d=P_[i-1:i+3]
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    return o+[pts[-1]]
TRK=[]
def burma(P,D=11.5):
    """Burilgan tramvay izi: ikki to'g'ri bo'lak va ular orasida aylana yoyi. Qo'shni izlar bir markazli bo'ladi, shuning uchun kesishmaydi"""
    if len(P)<4: return None
    (x0,y0),(x1,y1),(x2,y2),(x3,y3)=P[0],P[1],P[-2],P[-1]; v0=abs(x1-x0)<abs(y1-y0); v1=abs(x3-x2)<abs(y3-y2)
    if v0==v1: return None
    cx,cy=(x0,y3) if v0 else (x3,y0); ex,ey=(x3,y0) if v0 else (x0,y3); sx=1 if ex>cx else -1; sy=1 if ey>cy else -1
    R=(abs(sx*D-cx)+abs(sy*D-cy))/2; ox,oy=cx+sx*R,cy+sy*R; a0,a1=((-sx,0),(0,-sy)) if v0 else ((0,-sy),(-sx,0))
    A=math.atan2(a0[1],a0[0]); B=math.atan2(a1[1],a1[0]); d=(B-A+math.pi)%(2*math.pi)-math.pi
    return [P[0]]+[(ox+R*math.cos(A+d*i/28),oy+R*math.sin(A+d*i/28)) for i in range(29)]+[P[-1]]
def along(ls,s):
    p=ls.interpolate(s); q=ls.interpolate(min(ls.length,s+.05)); r=ls.interpolate(max(0,s-.05)); return p.x,p.y,math.degrees(math.atan2(q.x-r.x,q.y-r.y))

# ---------- modellar kutubxonasi ----------
LIB={}
def lib(f):
    if f in LIB: return LIB[f]
    a=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); n=[o for o in bpy.data.objects if o not in a]
    for o in n:
        if o.name.startswith("Icosphere"): continue
        if o.type=="MESH": [fixmat(m) for m in o.data.materials if m and "/lib/" in f]
    bpy.context.view_layer.update(); R=[(o,o.matrix_world.copy()) for o in n if o.type=="MESH" and not o.name.startswith("Icosphere")]; A=[o for o in n if o.type=="ARMATURE"]
    for o in n: 
        for c in list(o.users_collection): c.objects.unlink(o)
    LIB[f]=dict(obs=R,arm=A); 
    if R:
        cs=[w@Vector(c) for o,w in R for c in o.bound_box]; LIB[f]["bb"]=[min(c.x for c in cs),max(c.x for c in cs),min(c.y for c in cs),max(c.y for c in cs),max(c.z for c in cs)]
    return LIB[f]
def shopmat(i):
    m=bpy.data.materials.get("shop%d"%i)
    if m: return m
    from PIL import Image,ImageDraw,ImageFont
    S=[("DORIXONA","#0f7a3d","#fff"),("NON · SOMSA","#8a3b12","#ffe9c4"),("CHOYXONA","#0b5e6b","#fff"),("SUPERMARKET","#c4161c","#fff"),("KITOBLAR","#1c3f7c","#fff"),("OSH MARKAZI","#b3541e","#fff"),("TELEFON SERVIS","#101820","#4fd1ff"),("GULLAR","#e9f3e6","#24702f"),("KIYIMLAR","#20242b","#f3e6c8"),("NOTARIUS","#1f3b63","#ffe08a"),("STOMATOLOGIYA","#f2f7fa","#0d6fa8"),("KOFE","#3b2417","#f1d9b8"),("BANK","#0a7d5a","#fff"),("OPTIKA","#ffffff","#c4161c")]; t,a,b=S[i%len(S)]; f=f"/tmp/w/belgi/shop{i}.png"
    im=Image.new("RGB",(560,100),a); d=ImageDraw.Draw(im); q=62
    while True:
        F=ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",q); w=d.textlength(t,font=F)
        if w<500: break
        q-=3
    d.text((280-w/2,50-q*.6),t,font=F,fill=b); im.save(f); return texmat("shop%d"%i,f,.15,.4,False)
RN=random.Random(1)
def place(f,x,y,h=0,z=0,k=1.,matmap=None):
    root=Matrix.Translation((x,y,z))@R_(h)@Matrix.Scale(k,4); out=[]
    for o,w in lib(f)["obs"]:
        c=o.copy(); c.parent=None; c.animation_data_clear(); c.modifiers.clear(); link(c); c.matrix_world=root@w; out.append(c)
        for i,s in enumerate(c.material_slots):
            n=s.material.name.split(".")[0] if s.material else ""
            if n=="signm": s.link="OBJECT"; s.material=shopmat(RN.randrange(14))
            elif matmap: s.link="OBJECT"; s.material=matmap(o,n)
    return out
GLOW=[]
LOC={}
def lampspots(f):
    """fara va orqa chiroqlarning modeldagi o'rni"""
    if f in LOC: return LOC[f]
    r={}
    for o,w in lib(f)["obs"]:
        me=o.data; ids={i:m.name.split(".")[0] for i,m in enumerate(me.materials) if m}
        for p in me.polygons:
            n=ids.get(p.material_index)
            if n in("lamp","tail"):
                c=w@p.center
                if (c.y>0)==(n=="lamp") and abs(c.x)>.05: r.setdefault((n,1 if c.x>0 else -1),[]).append(c)
    o={}
    for k,v in r.items(): a=[min(c[i] for c in v) for i in range(3)]; b=[max(c[i] for c in v) for i in range(3)]; o[k]=(a,b)
    LOC[f]=o; return o
def plates():
    from PIL import Image,ImageDraw,ImageFont
    i=RN.randrange(12); f=f"/tmp/w/belgi/nomer{i}.png"
    if not os.path.exists(f):
        q=random.Random(i); im=Image.new("RGB",(520,112),"white"); d=ImageDraw.Draw(im); d.rounded_rectangle((3,3,516,108),12,outline="black",width=5); d.line((100,4,100,108),fill="black",width=4); F=ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",74); A="ABDEHKLMNOPRSTUVXYZ"
        d.text((14,12),q.choice(["01","10","20","30","40","50","60","70","80","90"]),font=F,fill="black"); d.text((114,12),f"{q.choice(A)}{q.randrange(100,999)}{q.choice(A)}{q.choice(A)}",font=F,fill="black"); d.rectangle((440,34,500,46),fill="#1aa0c8"); d.rectangle((440,47,500,57),fill="white"); d.rectangle((440,58,500,70),fill="#1d9b43"); im.save(f)
    return texmat(f"nomer{i}",f,.05,.4,False)
MODEL=dict(sedan="sedan",hatch="hatch",suv="suv",minivan="minivan",van="van",bus="bus",truck="truck",police="sedan",tez="van",taxi="sedan")
VEH=[]
def car(n,x,y,h,*fl):
    x,y,h=float(x),float(y),float(h); f=ST+"q_"+MODEL.get(n,n)+".glb"; CM=carmats(); c=next((q for q in fl if q in CAR),{"police":"oq","tez":"oq","taxi":"sariq","bus":"yashil"}.get(n) or RN.choice(["oq","kumush","kulrang","kok"])); pl=plates(); pm=paint(c); br=newmat("c_brake",(1,.02,.02),.2,0,1.2)
    obs=place(f,x,y,h,float(next((q[1:] for q in fl if q[0]=="z"),0)),1,lambda o,m:pl if o.name.startswith("plate") else pm if m=="paint" else br if m=="tail" and "br" in fl else CM.get(m) or bpy.data.materials.get(m) or CM["black"])
    M=Matrix.Translation((x,y,0))@R_(h); S=lampspots(f); D=lib(f)["bb"]; VEH.append((M,D))
    def G(k,sd,col,s,out=0):
        if (k,sd) not in S: return
        a,b=S[(k,sd)]; p=Vector(((a[0]+b[0])/2+sd*out*(b[0]-a[0]),b[1] if k=="lamp" else a[1],(a[2]+b[2])/2)); GLOW.append((M@p,(M.to_3x3()@Vector((sd*.5,1 if k=="lamp" else -1,0))).normalized(),col,s))
    if "hl" in fl or "hh" in fl:
        for sd in(-1,1): G("lamp",sd,(255,244,214),.9 if "hh" in fl else .42)
    if "br" in fl: [G("tail",sd,(255,30,20),.36) for sd in(-1,1)]
    for sd,q in((-1,"L"),(1,"R")):
        if q in fl or "H" in fl: G("lamp",sd,(255,150,20),.5,.3); G("tail",sd,(255,150,20),.5,.25)
    if n in("police","tez"):  # chiroqli balka va yozuv
        zt=D[4]; bl=newmat("c_moviy",(.01,.08,1),.2,0,2.2 if "sir" in fl else .15); y0=.35 if n=="tez" else -.1; b=[cub("balka",(1.1,.24,.12),(0,y0,zt+.03),CM["white"],.03)]+[cub("moviy",(.36,.26,.13),(s*.37,y0,zt+.035),bl,.05) for s in(-1,1)]
        for o in b: o.matrix_world=M@o.matrix_basis
        if "sir" in fl: [GLOW.append((M@Vector((s*.37,y0,zt+.08)),None,(60,130,255),1.5)) for s in(-1,1)]
        W=D[1]-.06 if n=="tez" else .93; cl=newmat("c_yoz"+n,(.6,.01,.01) if n=="tez" else (.01,.05,.35),.4)
        for s in(-1,1): b=cub("chiziq",(.012,2.6 if n=="tez" else 2.2,.16),(s*W,-.4 if n=="tez" else -.15,1.0 if n=="tez" else .62),cl,0); b.matrix_world=M@b.matrix_basis
    if n=="taxi": b=cub("taxi",(.6,.2,.16),(0,0,D[4]+.05),newmat("taxi",(.9,.55,0),.4,0,.2),.03); b.matrix_world=M@b.matrix_basis
    return obs

# ---------- odam ----------
def ped(n,x,y,h=0,anim="idle",t=0.3,*fl):
    f=L+"h_"+n+".glb"; Q=lib(f); x,y,h,t=float(x),float(y),float(h)+180,float(t); arm=Q["arm"][0].copy(); link(arm); arm.animation_data_clear(); act=next((a for a in bpy.data.actions if a.get("f")==f and a.name.split(".")[0]==anim),None)
    if not act:
        for a in bpy.data.actions:
            if "f" not in a: a["f"]=f
        act=next(a for a in bpy.data.actions if a["f"]==f and a.name.split(".")[0]==anim)
    arm.rotation_mode="QUATERNION"; ad=arm.animation_data_create(); ad.action=act
    if act.slots: ad.action_slot=act.slots[0]
    sc=bpy.context.scene; a,b=act.frame_range; sc.frame_set(int(a+(b-a)*(t%1))); arm.matrix_world=Matrix.Translation((x,y,float(next((q[1:] for q in fl if q[0]=="z"),0))))@R_(h); bpy.context.view_layer.update()
    A={q.split("=")[0]:[float(v) for v in q.split("=")[1].split(",")] for q in fl if "=" in q}   # l=chiqish,oldinga (gradus)
    if A:
        pose={pb.name:pb.matrix.copy() for pb in arm.pose.bones}; ad.action=None
        for pb in arm.pose.bones: pb.matrix=pose[pb.name]; bpy.context.view_layer.update()
        for s,k in(("left","l"),("right","r")):
            if k not in A: continue
            o,fw=(A[k]+[0])[:2]; sx=-1 if s=="left" else 1; o,fw=math.radians(o),math.radians(fw); v=Vector((sx*math.sin(o),0,-math.cos(o))); v=Vector((-v.x,v.z*math.sin(fw),v.z*math.cos(fw)))  # model oldi -Y
            for bn in("arm-","bilak-","kaft-"):
                pb=arm.pose.bones[bn+s]; cur=(pb.tail-pb.head).normalized() if bn!="kaft-" else None
                if cur is None: pb.rotation_mode="QUATERNION"; pb.rotation_quaternion=(1,0,0,0)
                else:
                    if bn=="bilak-": w=(arm.pose.bones["kaft-"+s].head-pb.head).normalized()
                    else: w=(arm.pose.bones["bilak-"+s].head-pb.head).normalized()
                    q=w.rotation_difference(v).to_matrix().to_4x4(); H=Matrix.Translation(pb.head); pb.matrix=H@q@H.inverted()@pb.matrix
                bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); out=[]
    for o,w in Q["obs"]:
        if o.name.startswith("tayoq") and "tayoq" not in fl: continue
        c=o.copy(); c.parent=arm; link(c)
        for m in c.modifiers:
            if m.type=="ARMATURE": m.object=arm
        out.append(c)
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    for c in out:
        me=bpy.data.meshes.new_from_object(c.evaluated_get(dg)); k=link(bpy.data.objects.new(n,me)); k.matrix_world=c.matrix_world.copy(); bpy.data.objects.remove(c)
    bpy.data.objects.remove(arm)

# ---------- belgilar, svetofor ----------
def signs(cs):
    q=[c for c in cs if not os.path.exists("/tmp/w/belgi/"+re.sub("[:/ ]","_",c)+".png")]
    if q: subprocess.run(["node","/tmp/w/s3/belgi_png.mjs",*q])
def belgi(codes,x,y,h=0,*a):
    """h — belgini o'qiydigan haydovchi yo'nalishi"""
    x,y,h=float(x),float(y),float(h); k=float(next((q[1:] for q in a if q[0]=="k"),1.25)); H=[]; yy=0
    for c in codes.split("+"):
        i=img("/tmp/w/belgi/"+c.replace(":","_")+".png"); w,q=i.size; W=(1.5 if w>q*1.05 and c[0]!="7" else 1 if w==q else .8)*k*(.78 if c[0] in "p7" else 1); H.append((c,W,W*q/w)); yy+=W*q/w+.04
    top=float(next((q[1:] for q in a if q[0]=="t"),2.0+yy)); z=top; M=Matrix.Translation((x,y,0))@R_(h); ob=[]
    for c,W,Hh in H:
        m=texmat("b_"+c,"/tmp/w/belgi/"+c.replace(":","_")+".png",.22,.4,True,True); o=mk("belgi",[(-W/2,-.06,z-Hh),(W/2,-.06,z-Hh),(W/2,-.06,z),(-W/2,-.06,z)],[(0,1,2,3)],m,uv=[(0,0),(1,0),(1,1),(0,1)]); ob.append(o); z-=Hh+.04
    of=float(next((q[1:] for q in a if q[0]=="o"),0))   # o5: belgi yo'l ustida, tirgak 5 m o'ngda
    if of: [ob.append(x) for x in (cub("ustun",(.2,.2,top+.25),(of,.1,(top+.25)/2),newmat("ustunk",(.62,.64,.66),.4,.6),.02),cub("ustun",(of+.3,.16,.16),(of/2-.05,.1,top+.16),newmat("ustunk",(.62,.64,.66),.4,.6),.02))]
    else: ob.append(cyl("ustun",.036,.036,top-.05,(0,0,(top-.05)/2),newmat("ustun",(.42,.44,.46),.4,.8)))
    for o in ob: o.matrix_world=M@o.matrix_basis
ARW={"L":180,"T":90,"R":0,"U":None}
def arrowmesh(n,d,r,M,m):
    A=[(-.8,-.16),(.12,-.16),(.12,-.5),(.8,0),(.12,.5),(.12,.16),(-.8,.16)]; a=math.radians({"L":180,"T":90,"R":0}[d]); V=[M@Vector(((x*math.cos(a)-y*math.sin(a))*r,-.012,(x*math.sin(a)+y*math.cos(a))*r)) for x,y in A]; return mk(n,V,[list(range(7))],m)
def svet(x,y,h,st,*a):
    """st: r y g ry o ; strelka: rT, gTR ... ; qo'shimcha +R1 +R0 +L1"""
    x,y,h=float(x),float(y),float(h); z0=float(next((q[1:] for q in a if q[0]=="t"),3.55)); k=float(next((q[1:] for q in a if q[0]=="k"),1.25)); M=Matrix.Translation((x,y,z0))@R_(h)@Matrix.Scale(k,4); K=newmat("sv_qora",(.012,.013,.015),.45); O=newmat("sv_oq",(.85,.85,.83),.5); base,*ex=st.split("+"); ob=[]
    col=dict(r=(1,.012,.008),y=(1,.42,0),g=(0,.85,.24)); off=dict(r=(.045,.003,.003),y=(.05,.026,.002),g=(.003,.04,.018)); ar=[c for c in base if c in "LTRU"]; on=[c for c in base if c in "ryg"]
    def sec(cx,cz,c,lit,d=None):
        lm=newmat("sv_%s%d"%(c,lit),col[c] if lit else off[c],.2,0,1.15 if lit else 0)
        if d:
            ob.append(cyl("lin",.15,.15,.02,(cx,-.135,cz),K,24,(math.pi/2,0,0))); [ob.append(arrowmesh("str",q,.135,Matrix.Translation((cx,-.15,cz)),lm)) for q in d]
        else: ob.append(cyl("lin",.15,.13,.03,(cx,-.14,cz),lm,28,(math.pi/2,0,0)))
        if lit: GLOW.append((M@Vector((cx,-.16,cz)),(M.to_3x3()@Vector((0,-1,0))).normalized(),{"r":(255,50,35),"y":(255,185,40),"g":(50,255,130)}[c],.32))
        V,F=[],[]; n=18   # soyabon
        for i in range(n+1): t=math.radians(-25+230*i/n); V+=[(cx+.165*math.cos(t),-.12,cz+.165*math.sin(t)),(cx+.16*math.cos(t),-.12-.17*max(.25,math.sin(t)*.9+.1),cz+.16*math.sin(t))]
        F=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(n)]; ob.append(mk("soya",V,F,K))
    ob.append(cub("orqa",(.62,.02,1.36),(0,.0,0),O,0)); ob.append(cub("orqa2",(.57,.022,1.31),(0,-.004,0),K,0)); ob.append(cub("korpus",(.4,.24,1.16),(0,-.01,0),K,.05))
    for i,c in enumerate("ryg"): sec(0,.38-.38*i,c,int(c in on),ar)
    for e in ex:
        s=1 if e[0]=="R" else -1; ob.append(cub("qosh",(.4,.22,.4),(s*.42,-.01,-.38),K,.05)); sec(s*.42,-.38,"g",int(e[1]=="1"),[e[2] if len(e)>2 else e[0]])
    ob.append(cyl("ustun",.06,.06,z0/k-.55,(0,.05,-(z0/k)/2-.28),newmat("ustun",(.42,.44,.46),.4,.8)))
    for o in ob: o.matrix_world=M@o.matrix_basis
    for i in(-1,): GLOW[i:]=GLOW[i:]

# ---------- chizuvchi ----------
def run(line,out):
    global RN; n,env,cams,acts=[q.strip() for q in (line.split("|")+[""])[:4]]; t0=time.time(); env=env.split(); E=set(env); RN=random.Random(n+next((q[5:] for q in env if q.startswith("seed=")),""))
    for o in list(bpy.data.objects):
        if o.users_collection: bpy.data.objects.remove(o)
    for me in list(bpy.data.meshes):
        if not me.users: bpy.data.meshes.remove(me)
    GLOW.clear(); VEH.clear(); sc=bpy.context.scene; opt={q.split("=")[0]:q.split("=")[1] for q in env if "=" in q}; city="shahar" in E; snow="qor" in E; wet="yomgir" in E; night="tun" in E
    A=[a.split() for a in acts.split(";") if a.strip()]; B=[]
    for a in A:  # makrolar
        if a[0] in("chor","tchor"):   # chor en1 en2 : to'rt tomonlama; tchor en1 en2 L|R|N|S : T-simon
            w1,w2=float(a[1]),float(a[2]); 
            if a[0]=="chor": B+=[["y",a[1],"0,-150","0,150"]+a[3:],["y",a[2],"-150,0","150,0"]+a[3:]]
            else: B+={"L":[["y",a[1],"0,-150","0,150"],["y",a[2],"-150,0","0,0"]],"R":[["y",a[1],"0,-150","0,150"],["y",a[2],"0,0","150,0"]],"N":[["y",a[2],"-150,0","150,0"],["y",a[1],"0,0","0,150"]],"S":[["y",a[2],"-150,0","150,0"],["y",a[1],"0,-150","0,0"]]}[a[3]]
        else: B.append(a)
    A=B; signs([c for a in A if a[0] in("b","bt") for c in a[1].split("+")])
    xy=lambda q:tuple(float(v) for v in q.split(","))
    ROAD=[]; ISL=[]; DIRT=[]
    for a in A:
        if a[0] in("y","yt"): w=float(a[1]); pts=[xy(q) for q in a[2:] if re.match(r"^-?[\d.]+,",q)]; o={q.split("=")[0]:q.split("=")[1] for q in a[2:] if "=" in q}; ls=LineString(smooth(pts)); ROAD.append((ls,w,o)); (DIRT if a[0]=="yt" else ROAD)and None; o["dirt"]=a[0]=="yt"
        if a[0]=="or": ISL.append(Polygon([xy(q) for q in a[1:]]).buffer(.6).buffer(-.6) if len(a)>4 else LineString([xy(q) for q in a[2:]]).buffer(float(a[1])/2))
        if a[0]=="ork": ISL.append(Point(float(a[1]),float(a[2])).buffer(float(a[3]),32))
        if a[0]=="halqa": ls=Point(float(a[1]),float(a[2])).buffer(float(a[3]),48).exterior; ROAD.append((LineString(ls.coords),float(a[4]),dict(m=a[5][2:] if len(a)>5 else "-",dirt=False)))
        if a[0]=="may" and "," not in a[1]: ROAD.append((None,LineString([xy(q) for q in a[2:]]).buffer(float(a[1])/2,cap_style="flat"),dict(m="-",dirt=False)))
        elif a[0]=="may": ROAD.append((None,Polygon([xy(q) for q in a[1:]]),dict(m="-",dirt=False)))
    rp=[(r[0].buffer(r[1]/2,cap_style="flat") if r[0] is not None else r[1]) for r in ROAD]; rad=float(opt.get("r",6)); U=unary_union([p for p,r in zip(rp,ROAD) if not r[2]["dirt"]] or [Polygon()]); UD=unary_union([p for p,r in zip(rp,ROAD) if r[2]["dirt"]] or [Polygon()]); far=box(-140,-140,140,140); ALLR=unary_union([U,UD]).buffer(rad).buffer(-rad); U0=U
    if UD.is_empty: U=ALLR
    else:
        lo=polys(ALLR.difference(U0.buffer(.01)).difference(UD)); near=lambda g:not U0.is_empty and g.distance(U0)<.05
        UD=unary_union([UD]+[g.buffer(.02) for g in lo if not near(g)]); U=unary_union([U0]+[g.buffer(.02) for g in lo if near(g)])
    IS=unary_union(ISL) if ISL else Polygon(); U=U.difference(IS)
    # zamin
    gA=(1.9,1.9,1.84); as_=ground("asfalt"+("h" if wet else ""),"asphalt",5,tuple(q*.62 for q in gA) if wet else gA,.16 if wet else .88)
    if snow: as_=ground("asfalt_q","asphalt",5,(5.2,5.4,5.7),.7,True,.45)
    gr=newmat("qor",(.8,.83,.88),.75) if snow else ground("maysa","grass",4,(1.5,1.35,.8),1,False,.25); cb=ground("bordyur","concrete",3,(1.1,1.1,1.05),.85); pv=ground("yolka","paver",2.2,(1.1,1.08,1.05),.9); sh=ground("shagal","concrete",2.5,(.95,.78,.55),1,True,.3)
    if snow: pv=ground("yolka_q","concrete",3,(1.5,1.55,1.65),.8)
    mk("yer",[(-700,-700,-.06),(700,-700,-.06),(700,700,-.06),(-700,700,-.06)],[(0,1,2,3)],gr); flat("yol",U,0,as_)
    sw=float(opt.get("piy",3 if city else 0))
    if sw:
        cu=U.buffer(.18).difference(U); flat("bordyur",cu,.15,cb,.16,cb); S=U.buffer(sw).difference(U.buffer(.18)).difference(UD); flat("yolka",S,.14,pv,.15,cb); flat("maysa",U.buffer(200).difference(U.buffer(sw)).difference(UD.buffer(.3)).intersection(box(-230,-230,230,230)),.1,gr)
        if not UD.is_empty: flat("tuproq",UD.difference(U),.03,sh)
    else:
        s=float(opt.get("sh",1.6)); flat("shagal",U.buffer(s).difference(U),-.012,sh if not snow else ground("shagal_q","concrete",2.5,(1.5,1.5,1.5),1)); 
        if not UD.is_empty: flat("tuproq",UD.difference(U),-.004,sh)
    if ISL: flat("orol",IS.buffer(-.18),.17,gr if "tosh" not in E else pv,0); flat("orolb",IS.difference(IS.buffer(-.18)),.18,cb,.2,cb)
    # chiziqlar
    wm=ground("oqch","concrete",1.5,(1.75,1.75,1.72),.7,False,.12) if not snow else newmat("oqch_q",(.75,.77,.8),.8); ym=newmat("sarch",(.8,.45,.02),.7); MK=[]
    def mark(ls,t,w=.13,mask=None,m=None):
        G=[]
        if t in"sSkK": G=[ls.buffer(w/2,cap_style="flat")]
        elif t in"dD":
            q=1 if t=="d" else 1; s=0; 
            while s<ls.length: G.append(shapely.ops.substring(ls,s,min(ls.length,s+float(opt.get("sht",3)))).buffer(w/2,cap_style="flat")); s+=float(opt.get("sht",3))+float(opt.get("or",5))
        elif t=="q":
            s=0
            while s<ls.length: G.append(shapely.ops.substring(ls,s,min(ls.length,s+1)).buffer(w*1.2,cap_style="flat")); s+=2
        g=unary_union(G); g=g.difference(mask) if mask is not None else g; MK.append(g)
    if not snow or "ch" in E:
        for i,(ls,w,o) in enumerate(ROAD):
            if ls is None or o["dirt"]: continue
            oth=unary_union([rp[j] for j in range(len(rp)) if j!=i] or [Polygon()]); oth=oth.buffer(rad).buffer(-rad*.55) if not oth.is_empty else oth; m=o.get("m") or ("e/0d" if w<9.5 else "e/0D/3.5d/-3.5d" if w<17 else "e/0D/3.5d/-3.5d/7d/-7d"); I2=IS.buffer(.35)
            if "g" in o: g0,g1=[float(q) for q in o["g"].split(",")]; ls2=shapely.ops.substring(ls,g0,g1)
            else: ls2=ls
            for q in m.split("/"):
                if q=="-": continue
                if q=="e": [mark(ls.offset_curve(s*(w/2-.22)),"s",.12,unary_union([oth,I2])) for s in(-1,1)]; continue
                mm=re.match(r"(-?[\d.]+)([dsDxXqkK]+)",q); of=float(mm[1]); t=mm[2]; f=lambda d:ls.offset_curve(-d) if abs(d)>.01 else ls   # + o'ngda
                if t=="D": [mark(f(of+s*.13),"s",.12,unary_union([oth,I2])) for s in(-1,1)]
                elif t in("x","X"): s=1 if t=="x" else -1; mark(f(of-s*.13),"s",.12,oth); mark(f(of+s*.13),"d",.12,oth)
                else: mark(f(of),t,.13,unary_union([oth,I2]))
    for a in A:
        if a[0]=="z":   # z x y yo'l_eni  yurish_yo'nalishi(yo'l) uzunlik
            x,y,w,h=map(float,a[1:5]); ln=float(a[5]) if len(a)>5 else 4; s=-w/2+.35
            while s<w/2-.3: c=box(s,-ln/2,s+.45,ln/2); MK.append(aff.translate(aff.rotate(c,-h,origin=(0,0)),x,y)); s+=.95
        if a[0]=="st" and len(a)==5: a[1:]=[a[1]+","+a[2],a[3]+","+a[4]]
        if a[0]=="st": p,q=xy(a[1]),xy(a[2]); MK.append(LineString([p,q]).buffer(.2,cap_style="flat"))
        if a[0]=="ch": mark(LineString(smooth([xy(q) for q in a[2:]])) if a[1]!="D" else LineString(smooth([xy(q) for q in a[2:]])).offset_curve(.13),a[1] if a[1]!="D" else "s"); a[1]=="D" and mark(LineString(smooth([xy(q) for q in a[2:]])).offset_curve(-.13),"s")
        if a[0]=="shtr":  # orol shtrixi
            pg=Polygon([xy(q) for q in a[1:]]); b=pg.bounds; MK.append(pg.exterior.buffer(.07)); MK.append(unary_union([LineString([(b[0]-30,y),(b[2]+30,y+(b[2]-b[0]+60))]).buffer(.2) for y in [b[1]-(b[2]-b[0])-60+1.4*i for i in range(int((b[3]-b[1]+(b[2]-b[0])*2+120)/1.4))]]).intersection(pg))
        if a[0]=="ys":  # yo'lga chizilgan strelka: ys T x y h
            x,y,h=map(float,a[2:5]); J=[LineString([(0,-2.4),(0,1.2)]).buffer(.09,cap_style="flat")]
            for d in a[1]:
                if d=="T": J+=[Polygon([(-.35,1),(.35,1),(0,2.4)])]
                else: s=1 if d=="R" else -1; J+=[LineString([(0,-.5),(0,.2),(s*.75,.75)]).buffer(.09,cap_style="flat"),Polygon([(s*.6,1.12),(s*.95,.42),(s*1.55,1.25)])]; 
            if "T" not in a[1]: J[0]=LineString([(0,-2.4),(0,.2)]).buffer(.09,cap_style="flat")
            MK.append(aff.translate(aff.rotate(unary_union(J),-h,origin=(0,0)),x,y))
    MK=[g for g in MK if not g.is_empty]
    if MK: flat("chiziq",unary_union(MK).intersection(far.buffer(60)),.006,wm)
    # atrof
    KEEP=ALLR.buffer(sw+.5 if sw else 2); occ=[]; look=[]
    cm=cams.split(); drv=cm[0]=="salon"
    if drv: cx,cy,ch=map(float,cm[1:4]); kfov=float(cm[4]) if len(cm)>4 and re.match(r"^\d",cm[4]) else 50; eye=Vector((cx,cy,1.32))+d2(ch)*-.35+d2(ch-90)*.36; tgt=eye+d2(ch+float(next((q[2:] for q in cm if q[:2]=="b="),0)))*10+Vector((0,0,-.35))
    else: v=list(map(float,cm[:7])); eye=Vector(v[:3]); tgt=Vector(v[3:6]); kfov=v[6]
    if not drv and eye.y<=-18 and 8<=eye.z<=13 and abs(tgt.y)<.6 and tgt.z<1: eye.y-=1.5; tgt.y-=2.4   # pastki mashina kadrga sig'sin
    CP=Point(eye.x,eye.y); fw=(tgt-eye); fw.z=0; fw=fw.normalized() if fw.length>.5 else Vector((0,1,0)); vt=(tgt-eye); vt.z=0; vl=max(6,vt.length); vw=vl*math.tan(math.radians(kfov*.85)); sv=Vector((fw.y,-fw.x,0)); VB=Polygon([(eye.x-sv.x*2-fw.x*2,eye.y-sv.y*2-fw.y*2),(eye.x+sv.x*2-fw.x*2,eye.y+sv.y*2-fw.y*2),(eye.x+fw.x*vl+sv.x*vw,eye.y+fw.y*vl+sv.y*vw),(eye.x+fw.x*vl-sv.x*vw,eye.y+fw.y*vl-sv.y*vw)]); view=Polygon([(eye.x,eye.y),*[(eye.x+d.x*9,eye.y+d.y*9) for d in [Matrix.Rotation(math.radians(q),3,"Z")@fw for q in(-kfov*.9,0,kfov*.9)]]]).buffer(1.2) if eye.z<9 else Polygon()
    SIGHT=[] if drv else [LineString([(eye.x,eye.y),(X,Y)]).buffer(4.2) for X,Y in ([(float(a[2]),float(a[3])) for a in A if a[0] in("car","b","ped") and len(a)>4]+[xy(a[-1]) for a in A if a[0]=="arr"]) if math.hypot(X-eye.x,Y-eye.y)<45]   # mashina va belgini daraxt to'smasin
    free=[Polygon([xy(q) for q in a[1:]]) for a in A if a[0]=="bosh"]
    if city:
        T=opt.get("uy","mix"); SET={"past":["house1","house2","house3","row1","row2"],"orta":["brick4","row1","row2","panel5","brick4"],"baland":["panel9","novo1","novo2","office1","office2","panel9b"]}.get(T) or ["brick4","row1","panel5","novo2","row2","panel9","office1"]
        for ls,w,o in ROAD:
            if ls is None: continue
            for sd in(1,-1):
                s=RN.random()*6; i=RN.randrange(9)
                while s<ls.length:
                    f=L+"b_"+SET[i%len(SET)]+".glb"; b=lib(f)["bb"]; W=b[1]-b[0]; x,y,h=along(ls,min(ls.length,s+W/2)); i+=1; off=w/2+sw+float(opt.get("oraliq",4))-b[2]; hh=h+90*sd; px,py=x+d2(hh).x*off,y+d2(hh).y*off
                    fp=aff.translate(aff.rotate(box(b[0],b[2],b[1],b[3]),-(hh),origin=(0,0)),px,py)
                    # model oldi -Y (ko'cha tomonga) : hh burilishda -Y yo'lga qaraydi
                    if Point(px,py).distance(CP)<170 and not fp.intersects(KEEP) and not any(fp.intersects(q) for q in occ+free) and not fp.buffer(2).contains(CP) and not fp.intersects(VB): place(f,px,py,hh,.08); occ.append(fp.buffer(1))
                    s+=W+1.5+RN.random()*4 if occ and occ[-1].contains(Point(px,py)) else 5
    TR=[]; kinds=(["archa","tut","terak"] if snow else ["chinor","tut","archa","terak"] ) if not "orm" in E else ["archa","archa","terak","chinor"]
    def tree(x,y,k=1.,kind=None):
        p=Point(x,y); r=2.2
        if KEEP.buffer(-1.2 if city else .8).contains(p) or view.contains(p) or (VB.contains(p) and p.distance(CP)<vl*.75) or p.distance(CP)<4 or any(q.contains(p) for q in occ+free+SIGHT) or (eye.z>9 and p.distance(CP)<7): return
        kd=kind or RN.choice(kinds); place(L+"d_"+kd+".glb",x,y,RN.random()*360,.05,k*(.8+RN.random()*.4))
    if "daraxtsiz" not in E:
        for ls,w,o in ROAD:
            if ls is None: continue
            kd=RN.choice(["chinor","tut"]) if city else None
            for sd in(1,-1):
                s=RN.random()*6
                while s<ls.length:
                    x,y,h=along(ls,s); d=w/2+sw+(1.6 if city else 6+RN.random()*9); q=d2(h+90*sd)*d
                    if math.hypot(x+q.x-eye.x,y+q.y-eye.y)<150: tree(x+q.x,y+q.y,1,kd if RN.random()<.8 else None)
                    if not city and RN.random()<.5: q=d2(h+90*sd)*(d+8+RN.random()*18); tree(x+q.x,y+q.y,1.1)
                    s+=(9 if city else 6 if "orm" in E else 13)+RN.random()*5
        for i in range(90 if not city else 30):   # ufq
            a_=RN.random()*6.28; r=RN.uniform(130,190); tree(math.cos(a_)*r,math.sin(a_)*r,1.6)
        if "orm" in E:
            for i in range(260): a_=RN.uniform(-1.2,1.2); q=Matrix.Rotation(a_,3,"Z")@fw; r=RN.uniform(12,120); tree(eye.x+q.x*r,eye.y+q.y*r,1.2)
    # elementlar
    LBL=[]; BT=[]
    for a in A:
        k,*q=a
        if k=="car": car(*q)
        elif k=="ped": ped(*q)
        elif k=="b": belgi(*q)
        elif k=="sv": svet(*q)
        elif k in("arr","chz"):
            c=q[0]; col=dict(r=(.85,.01,.01),g=(.01,.6,.06),y=(1,.62,0),w=(.95,.95,.95),b=(.02,.2,.95),k=(.01,.01,.01))[c]; ls=LineString(smooth([xy(p) for p in q[1:]],14)); W=.5 if k=="arr" else .25; hl=min(1.9,ls.length*.4) if k=="arr" else 0; bd=shapely.ops.substring(ls,0,ls.length-hl).buffer(W/2,cap_style="flat")
            if hl: x,y,_=along(ls,ls.length-hl); e=ls.coords[-1]; v=Vector((e[0]-x,e[1]-y,0)).normalized(); s=Vector((v.y,-v.x,0))*.75; bd=unary_union([bd,Polygon([(x+s.x,y+s.y),(x-s.x,y-s.y),e])])
            flat("str",bd,.035,newmat("str_"+c,col,.6,0,.45))
        elif k=="tx": LBL.append((q[0].replace("_"," "),float(q[1]),float(q[2]),float(q[3]),float(q[4]) if len(q)>4 else .5,q[5] if len(q)>5 else "w"))
        elif k=="uch":
            x,y=float(q[0]),float(q[1]); h=float(q[2]) if len(q)>2 else 0; M=Matrix.Translation((x,y,.03))@R_(h); rm=newmat("uchr",(.8,.01,.01),.4,0,.3); V=lambda s,c,yy:[(-s,yy,c-s*.577),(s,yy,c-s*.577),(0,yy,c+s*1.155)]; o=mk("uch",V(.42,.26,0)+V(.27,.26,0),[(0,1,4,3),(1,2,5,4),(2,0,3,5)],rm); o2=mk("uch2",V(.27,.26,.002)+V(.17,.26,.002),[(0,1,4,3),(1,2,5,4),(2,0,3,5)],newmat("uchw",(.8,.8,.8),.5)); [setattr(w_,"matrix_world",M) for w_ in(o,o2)]; o3=cub("oyoq",(.7,.25,.03),(x,y,.015),carmats()["black"],.005)
        elif k=="konus": x,y=float(q[0]),float(q[1]); cyl("k",.17,.05,.6,(x,y,.32),newmat("kon",(.9,.13,.01),.5)); cyl("k2",.128,.095,.14,(x,y,.38),newmat("sv_oq",(.85,.85,.83),.5)); cub("k3",(.4,.4,.04),(x,y,.02),newmat("kon",(.9,.13,.01),.5))
        elif k=="yz":   # yo'lga yozuv: yz A x y [h] [size] ; yz velo x y h
            t,x,y=q[0],float(q[1]),float(q[2]); h=float(q[3]) if len(q)>3 else 0; z=float(q[4]) if len(q)>4 else 2.2; wm=newmat("yozuv",(.85,.85,.83),.7)
            if t=="velo":
                g=unary_union([Point(-.62,0).buffer(.42).exterior.buffer(.06),Point(.62,0).buffer(.42).exterior.buffer(.06)]+[LineString(p).buffer(.055) for p in([(-.62,0),(-.25,.62),(.45,.62),(0,0),(-.62,0)],[(0,0),(-.3,.8),(-.5,.8),(-.15,.8)],[(.62,0),(.38,.85),(.62,.9)])]); g=shapely.affinity.scale(g,1,1.7,origin=(0,0)); g=shapely.affinity.translate(shapely.affinity.rotate(g,-h,origin=(0,0)),x,y); flat("yz",g,.021,wm)
            else:
                cu=bpy.data.curves.new("yz","FONT"); cu.body=t; cu.size=z; cu.align_x="CENTER"; cu.align_y="CENTER"; cu.offset=.02; cu.materials.append(wm); o=link(bpy.data.objects.new("yz",cu)); o.location=(x,y,.022); o.scale=(1,2.1,1); o.rotation_euler=(0,0,-math.radians(h))
        elif k=="qol":   # haydovchi qo'li derazadan: qol x y h L|U|D
            x,y,h=map(float,q[:3]); m=q[3]; r=math.radians(-h); W=lambda a,b,c:Vector((x+a*math.cos(r)-b*math.sin(r),y+a*math.sin(r)+b*math.cos(r),c)); e=W(-1.28,.12,1.02); P=[W(-.72,.08,1.0),e,{"L":W(-1.62,.12,1.04),"U":W(-1.3,.12,1.42),"D":W(-1.3,.12,.68)}[m]]
            for (p0,p1,w,mt) in ((P[0],P[1],.055,newmat("yeng",(.9,.9,.92),.8)),(P[1],P[2],.048,newmat("yeng",(.9,.9,.92),.8)),(P[2],P[2]+(P[2]-P[1]).normalized()*.17,.05,newmat("teri",(.62,.38,.25),.6))):
                d=p1-p0; bpy.ops.mesh.primitive_cylinder_add(radius=w,depth=d.length+.05,vertices=14,location=(p0+p1)/2); o=bpy.context.object; o.rotation_mode="QUATERNION"; o.rotation_quaternion=d.to_track_quat("Z","Y"); o.data.materials.append(mt); bpy.ops.object.shade_smooth()
        elif k=="chreling":   # to'siq yon yuzasidagi oq-qora tik chiziqlar
            ls=LineString(smooth([xy(p) for p in q],10) if len(q)>2 else [xy(p) for p in q]); NN=max(2,int(ls.length/1.1)); VV=[[],[]]; FF=[[],[]]
            for i in range(NN):
                h_=i%2; b0=len(VV[h_]); e0,e1=[along(ls,ls.length*(i+u)/NN) for u in(0,1)]
                for (px,py,h) in(e0,e1):
                    nv=d2(h+90)
                    for o1,zz in((-.11,.3),(.11,.3),(.11,.82),(-.11,.82)): VV[h_].append((px+nv.x*o1,py+nv.y*o1,zz))
                FF[h_]+=[(b0,b0+4,b0+7,b0+3),(b0+1,b0+2,b0+6,b0+5),(b0+3,b0+7,b0+6,b0+2)]
            mk("chr0",VV[0],FF[0],newmat("chr_oq",(.85,.85,.84),.6)); mk("chr1",VV[1],FF[1],newmat("chr_qora",(.012,.012,.014),.6)); s=.5
            while s<ls.length: x,y,h=along(ls,s); cyl("chrp",.05,.05,.32,(x,y,.16),newmat("ustun",(.42,.44,.46),.4,.8),8); s+=2.2
        elif k=="reling":   # metall yo'l to'sig'i (qora chiziqli): reling x,y x,y ...
            ls=LineString(smooth([xy(p) for p in q],10) if len(q)>2 else [xy(p) for p in q]); rmt=newmat("relm",(.62,.64,.66),.38,.7); rmk=newmat("relk",(.02,.02,.02),.5)
            for (z0,z1,dd,mm) in ((.42,.56,.05,rmt),(.56,.66,.02,rmk),(.66,.80,.05,rmt)):
                N=max(2,int(ls.length/1.2)); vs=[];fs=[]
                for i in range(N+1):
                    px,py,h=along(ls,ls.length*i/N); nv=d2(h+90)
                    for (o1,zz) in ((-dd,z0),(dd,z0),(dd,z1),(-dd,z1)): vs.append((px+nv.x*o1,py+nv.y*o1,zz))
                    if i: b0=(i-1)*4; fs+=[(b0+j,b0+(j+1)%4,b0+4+(j+1)%4,b0+4+j) for j in range(4)]
                me=bpy.data.meshes.new("rel"); me.from_pydata(vs,[],fs); me.materials.append(mm); link(bpy.data.objects.new("rel",me))
            s0=0
            while s0<ls.length: px,py,h=along(ls,s0); nv=d2(h+90); cub("relu",(.07,.05,.8),(px+nv.x*.1,py+nv.y*.1,.4),rmt); s0+=2.4
        elif k=="taxta":   # tomdagi yuk: taxta x y h eni
            x,y,h,w0=map(float,q[:4]); wd=newmat("yogoch",(.45,.24,.09),.7); r=(0,0,math.radians(-h))
            for i in range(3): cub("tx%d"%i,(w0,.5,.07),(x+d2(h).x*(-.62+i*.55),y+d2(h).y*(-.62+i*.55),1.66),wd,rot=r)
            for i in (-.3,.4): cub("tr",(1.25,.05,.1),(x+d2(h).x*i,y+d2(h).y*i,1.57),newmat("relk",(.02,.02,.02),.5),rot=r)
        elif k=="shat":    # shatak arqoni + bayroqchalar: shat x,y x,y ; "shat q …" qattiq ulagich
            q=list(q); hd=q[0]=="q"; hd and q.pop(0); (x0,y0),(x1,y1)=xy(q[0]),xy(q[1]); LL=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/LL,(y1-y0)/LL; rm=newmat("arq",(.05,.05,.05) if not hd else (.85,.6,.02),.8); rd=newmat("bayq",(.8,.02,.02),.7); wh=newmat("bayo",(.9,.9,.9),.7); N=2 if hd else 10; w=.05 if hd else .025
            P=[(x0+(x1-x0)*i/N,y0+(y1-y0)*i/N,.55-(0 if hd else .16*math.sin(math.pi*i/N))) for i in range(N+1)]; V=[]; F=[]
            for (x,y,z) in P: V+=[(x-uy*w,y+ux*w,z-w),(x+uy*w,y-ux*w,z-w),(x+uy*w,y-ux*w,z+w),(x-uy*w,y+ux*w,z+w)]
            for i in range(N): F+=[(4*i+j,4*i+(j+1)%4,4*i+4+(j+1)%4,4*i+4+j) for j in range(4)]
            mk("arqon",V,F,rm)
            for t in(.35,.68):
                x,y,z=P[round(t*N)] if not hd else (x0+(x1-x0)*t,y0+(y1-y0)*t,.55)
                for e in(0,1): ox=.21*e; Vb=[(x+ux*(ox-.21)+uy*.03,y+uy*(ox-.21)-ux*.03,z+.02),(x+ux*ox+uy*.03,y+uy*ox-ux*.03,z+.02),(x+ux*ox+uy*.03,y+uy*ox-ux*.03,z-.4),(x+ux*(ox-.21)+uy*.03,y+uy*(ox-.21)-ux*.03,z-.4)]; mk("bay",Vb,[(0,1,2,3)],rd if e else wh)
        elif k=="izlar":   # tramvay izi / temir yo'l:  izlar [t] x,y x,y
            sl=q[0]=="t"; PT=[xy(p) for p in q[1 if sl else 0:]]; ls=LineString(burma(PT) or smooth(PT)); stl=newmat("rels",(.45,.43,.42),.3,.9)
            if not sl: flat("izyol",ls.buffer(1.32,cap_style="flat"),.007+.0006*(len(TRK)%6),newmat("izyol",(.17,.17,.165),.9)); TRK.append(1)
            for s in(-.76,.76): flat("rels",ls.offset_curve(s).buffer(.06,cap_style="flat"),.02 if not sl else .16,stl,.0 if not sl else .16,stl)
            if sl:
                flat("sheb",ls.buffer(1.9,cap_style="flat").difference(U),-.0,ground("sheben","concrete",1.2,(.6,.56,.52),1)); s=0
                while s<ls.length:
                    x,y,h=along(ls,s)
                    if not U.contains(Point(x,y)): cub("shpal",(2.5,.24,.12),(x,y,.03),newmat("shpal",(.25,.23,.21),.9),0,(0,0,-math.radians(h)))
                    s+=.65
        elif k=="shlag":  # shlag x y h 0|1 yo'nalish
            x,y,h,on=float(q[0]),float(q[1]),float(q[2]),q[3]=="1"; M=Matrix.Translation((x,y,0))@R_(h); W_=newmat("sv_oq",(.85,.85,.83),.5); K_=newmat("uchr",(.8,.01,.01),.4,0,.3); ob=[cub("tumba",(.4,.4,1.05),(0,0,.52),W_,.03)]; ln=float(q[4]) if len(q)>4 else 4.6; ang=0 if on else -1.35
            for i in range(8): p=Matrix.Rotation(-ang,3,"Y")@Vector((-ln*(i+.5)/8,0,0)); ob.append(cub("xoda",(ln/8,.07,.13),(p.x,0,1.0+abs(p.z)),[W_,K_][i%2],0,(0,-ang,0)))
            for o in ob: o.matrix_world=M@o.matrix_basis
        elif k=="azs":   # yonilg'i shoxobchasi: azs x y h
            x,y,h=map(float,q[:3]); M=Matrix.Translation((x,y,0))@R_(h); oq_=newmat("sv_oq",(.85,.85,.83),.5); kk_=newmat("azs_k",(.01,.07,.4),.4,0,.15); ob=[cub("sy",(11,6.5,.55),(0,0,5),kk_,.03),cub("sy2",(10.8,6.3,.1),(0,0,4.7),oq_,0),cub("bd",(5,4,3),(0,6.5,1.5),oq_,.05),cub("bd2",(5.2,4.2,.5),(0,6.5,3),kk_,.03),cub("dr",(3.6,.05,1.7),(0,4.48,1.5),newmat("azs_o",(.03,.05,.06),.05),0)]
            for sx in(-3.4,3.4):
                ob+=[cub("us",(.35,.35,4.7),(sx,0,2.35),oq_,.02),cub("or",(1.2,3.6,.18),(sx,0,.09),oq_,.03)]
                for sy in(-1.1,1.1): ob+=[cub("kl",(.75,.5,1.7),(sx,sy,1.0),kk_,.05),cub("kl2",(.77,.35,.4),(sx,sy,1.45),newmat("azs_o",(.03,.05,.06),.05),.01)]
            for o in ob: o.matrix_world=M@o.matrix_basis
        elif k=="suv": x,y,a_,b_=map(float,q) if "," not in q[0] else (xy(q[0])[0],xy(q[0])[1],xy(q[1])[0]-xy(q[0])[0],12); flat("suv",box(x,y-b_/2,x+a_,y+b_/2).difference(ALLR),-.0,newmat("daryo",(.05,.16,.22),.08))
        elif k=="devor": cub("devor",(float(q[2]),float(q[3]),float(q[4])),(float(q[0]),float(q[1]),float(q[4])/2),newmat("devor",(.5,.48,.44),.8),.02)
        elif k=="quti":   # rangli quti: quti x y z(tagi) sx sy sz rang [yo'nalish]
            c_=q[6]; cub("quti",(float(q[3]),float(q[4]),float(q[5])),(float(q[0]),float(q[1]),float(q[2])+float(q[5])/2),newmat("quti_"+c_,CAR[c_],.5),.02,rot=(0,0,-math.radians(float(q[7]))) if len(q)>7 else (0,0,0))
        elif k in("kopr","tunel"):   # kopr x y en uzunlik balandlik ; tunel — devorlari bilan
            x,y,w_,l_,h_=map(float,q[:5]); bm_=newmat("beton",(.42,.41,.39),.85); cub("kp",(w_+3,l_,.9),(x,y+(l_/2 if k=="tunel" else 0),h_+.45),bm_,.04)
            if k=="tunel":
                for s in(-1,1): cub("tv",(.8,l_,h_),(x+s*(w_/2+1.6),y+l_/2,h_/2),bm_,.04)
                for i in range(int(l_/7)):
                    for s in(-1,1): cub("tch",(.25,2.4,.06),(x+s*3.5,y+3+i*7,h_-.05),newmat("tch",(1,.93,.8),.5,0,9),0)
            else:
                for s in(-1,1): cub("pn",(w_+3,.18,.9),(x,y+s*l_/2,h_+1.2),bm_,.02)
        elif k=="uy": lib(L+"b_"+q[0]+".glb"); place(L+"b_"+q[0]+".glb",float(q[1]),float(q[2]),float(q[3]),.05)
        elif k=="dr" and re.match(r"^-?[\d.]+$",q[0]): place(L+"d_"+RN.choice(["chinor","tut"])+".glb",float(q[0]),float(q[1]),RN.random()*360,.05,1)
        elif k=="dr": place(L+"d_"+q[0]+".glb",float(q[1]),float(q[2]),RN.random()*360,.05,float(q[3]) if len(q)>3 else 1)
        elif k=="ustun2": cyl("k",.09,.09,1,(float(q[0]),float(q[1]),.5),newmat("sv_oq",(.85,.85,.83),.5)); cyl("k",.092,.092,.2,(float(q[0]),float(q[1]),.75),newmat("c_black",(.012,.012,.013),.5))
        elif k=="panjara":
            ls=LineString([xy(p) for p in q]); s=0; Mt=newmat("panj",(.03,.035,.04),.5,.4)
            while s<ls.length-.1: x,y,h=along(ls,s); cyl("pn",.025,.025,1.05,(x,y,.62),Mt,6); s+=.35 if len(q)<9 else 1
            for z in(.3,1.1): flat("pn2",ls.buffer(.03,cap_style="flat"),z,Mt,.05,Mt)
        elif k=="kolmak": o=mk("kol",[(float(q[2])*math.cos(i*.21)*(1+.12*math.sin(i*1.7))+float(q[0]),float(q[3])*math.sin(i*.21)*(1+.1*math.cos(i*2.3))+float(q[1]),.008) for i in range(30)],[list(range(30))],newmat("suv",(.05,.055,.06),.02,0,0,1))
        elif k=="bt": BT.append(q)
    # kamera
    cd=bpy.data.cameras.new("c"); co=link(bpy.data.objects.new("c",cd)); co.location=eye; co.rotation_euler=(tgt-eye).to_track_quat("-Z","Y").to_euler(); cd.sensor_fit="VERTICAL"; cd.angle=math.radians(kfov); cd.clip_start=.04; cd.clip_end=1500; sc.camera=co; bpy.context.view_layer.update()
    if drv: kabina(co,kfov,cm)
    for q in BT:   # bt kodlar x y z balandlik [burilish] : kameraga qaragan belgi taxtachasi
        q=list(q)+["1.3"]*(len(q)==4); x,y,z,hh=map(float,q[1:5]); z=max(z,hh*.75); cs=q[0].split("+"); qq=co.rotation_euler.to_quaternion()@Quaternion((0,0,1),math.radians(float(q[5])) if len(q)>5 else 0); X0=-(len(cs)-1)/2*hh*1.08
        for i,c_ in enumerate(cs):
            p="/tmp/w/belgi/"+c_.replace(":","_")+".png"; w_,h_=img(p).size; W=hh*w_/h_; o=mk("bt",[(-W/2,-hh/2,0),(W/2,-hh/2,0),(W/2,hh/2,0),(-W/2,hh/2,0)],[(0,1,2,3)],texmat("bt_"+c_,p,.55,.6),uv=[(0,0),(1,0),(1,1),(0,1)]); o.rotation_mode="QUATERNION"; o.rotation_quaternion=qq; o.location=Vector((x,y,z))+qq@Vector((X0+i*hh*1.08,0,0)); o.visible_shadow=False
    for t,x,y,z,s,c in LBL:
        if len(t)==1: s=max(s,(Vector((x,y,z))-eye).length*math.tan(math.radians(kfov)/2)*2*.042)   # harf uzoqda ham o'qiladi
        cu=bpy.data.curves.new("t","FONT"); cu.body=t; cu.size=s*1.4; cu.align_x="CENTER"; cu.align_y="CENTER"; cu.font=bpy.data.fonts.load("/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",check_existing=True); o=link(bpy.data.objects.new("t",cu)); o.location=(x,y,z); o.rotation_euler=co.rotation_euler; col=dict(g=(.02,.75,.12),b=(.05,.25,1),w=(1,1,1),k=(.01,.01,.01),r=(.85,.01,.01),y=(1,.6,0))[c]; cu.materials.append(newmat("tx_"+c,col,.8,0,.9)); 
        ol=cu.copy(); ol.offset=.05*s; ol.materials.clear(); ol.materials.append(newmat("tx_"+("k" if c!="k" else "w"),(.01,.01,.01) if c!="k" else (1,1,1),.8,0,.9)); o2=link(bpy.data.objects.new("t2",ol)); o2.rotation_euler=o.rotation_euler; o2.location=o.location+(o.location-eye).normalized()*.04
    # yorug'lik
    c=sc.cycles; sc.render.engine="CYCLES"; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.1; c.use_denoising=True; c.max_bounces=3; c.diffuse_bounces=1; c.glossy_bounces=2; c.transparent_max_bounces=6; c.caustics_reflective=c.caustics_refractive=False; sc.render.use_persistent_data=False
    sc.render.resolution_x=RX; sc.render.resolution_y=int(RX*RAT); sc.view_settings.view_transform="Khronos PBR Neutral"; sc.view_settings.exposure=.3+float(opt.get("ev",0)); sc.render.image_settings.file_format="PNG"; sc.render.image_settings.compression=15
    az=math.radians(float(opt.get("quyosh",math.degrees(math.atan2(fw.x,fw.y))+(150 if RN.random()<.5 else -140)))); el=math.radians(float(opt.get("el",42 if not snow else 24))); d=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)))
    w=bpy.data.worlds.get("w") or bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); ou=nt.nodes.new("ShaderNodeOutputWorld"); bg=nt.nodes.new("ShaderNodeBackground"); nt.links.new(bg.outputs[0],ou.inputs[0])
    if night: bg.inputs[0].default_value=(.02,.035,.08,1); bg.inputs[1].default_value=.55
    elif wet or "bulut" in E: bg.inputs[0].default_value=(.62,.68,.75,1); bg.inputs[1].default_value=1.15
    else: sky=nt.nodes.new("ShaderNodeTexSky"); sky.sun_disc=False; sky.sun_elevation=el; sky.sun_rotation=az; nt.links.new(sky.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.24
    Lg=bpy.data.lights.new("q","SUN"); Lg.energy=.08 if night else .5 if (wet or "bulut" in E) else 3.2; Lg.angle=.01 if not wet else .5; Lg.color=(1,.94,.85) if not night else (.5,.65,1); lo=link(bpy.data.objects.new("q",Lg)); lo.rotation_euler=d.to_track_quat("Z","Y").to_euler()
    if night:
        for ls,w_,o in ROAD:
            if ls is None: continue
            s=8
            while s<ls.length:
                x,y,h=along(ls,s); q=d2(h+90)*(w_/2+.8)
                if math.hypot(x-eye.x,y-eye.y)<70: pl=bpy.data.lights.new("f","SPOT"); pl.energy=2600; pl.spot_size=2.3; pl.color=(1,.78,.5); lo=link(bpy.data.objects.new("f",pl)); lo.location=(x+q.x*.6,y+q.y*.6,7.6); cyl("fus",.06,.09,8,(x+q.x,y+q.y,4),newmat("ustun",(.42,.44,.46),.4,.8))
                s+=26
        for M,D in VEH:
            for sx in(-.6,.6): pl=bpy.data.lights.new("f","SPOT"); pl.energy=900; pl.spot_size=.8; pl.color=(1,.95,.82); lo=link(bpy.data.objects.new("f",pl)); lo.matrix_world=M@Matrix.Translation((sx,D[3]+.1,.7))@Matrix.Rotation(math.pi/2-.05,4,"X")
    f=f"{out}/{n}.png"; sc.render.filepath=f; bpy.context.view_layer.update(); t1=time.time(); bpy.ops.render.render(write_still=True)
    # chiroq nurlari
    from bpy_extras.object_utils import world_to_camera_view as wv
    dg=bpy.context.evaluated_depsgraph_get(); GL=[]
    for p,nn,col,s in GLOW:
        v=eye-p; R=v.length
        if nn is not None and v.dot(nn)<=0: continue
        u=wv(sc,co,p)
        if u.z<0 or not(0<u.x<1 and 0<u.y<1): continue
        e=v/R; hit,loc,*_=sc.ray_cast(dg,p+e*.4,e,distance=R-(.5 if not drv else 1.6))
        if hit and (loc-p).length>.45: continue
        GL.append((u.x,1-u.y,s/R/math.tan(math.radians(kfov)/2)/2,col))
    post(f,GL,"yomgir" in E)
    yp=next((a for a in A if a[0]=="ped" and a[1]=="ypx"),None)
    if yp and "lupasiz" not in E:   # tartibga soluvchi doira ichida yaqindan ko'rsatiladi
        p=Vector((float(yp[2]),float(yp[3]),1.2)); v=eye-p; v.z=0
        if v.length>7:
            from bpy_extras.object_utils import world_to_camera_view as wv
            sz=.235; hh=sz*1.05/RAT; best=None; band=[]
            for a in A:   # lupa mashina, belgi va yozuvlarni yopmasin
                if a[0] in("car","ped","b","tx","bt") and len(a)>3:
                    try: X_,Y_=float(a[2]),float(a[3])
                    except ValueError: continue
                    z_=1 if a[0] in("car","ped") else 2.4 if a[0]=="b" else float(a[4]) if len(a)>4 else 1; u=wv(sc,co,Vector((X_,Y_,z_))); 
                    if u.z>0: m_=(2.6 if a[0]=="car" else 1)/max(1,u.z)/math.tan(math.radians(kfov)/2)/2; band.append((u.x,1-u.y,m_/RAT,m_,1 if a[0]!="b" else 1.2))
            qx=next((float(q[5:]) for q in E if q.startswith("lupa=")),None)
            for x_ in([qx] if qx else [.012,.09,.17,.25] if drv else [.012,.741,.09,.66,.17,.58,.25,.5,.36]):
                c_=sum(w_*max(0,min(x_+sz*1.05,X_+a_)-max(x_,X_-a_))*max(0,min(.02+hh,Y_+b_)-max(.02,Y_-b_))/max(1e-6,4*a_*b_) for X_,Y_,a_,b_,w_ in band)+.004*abs(x_-.012)
                if best is None or c_<best[0]-1e-6: best=(c_,x_)
            for o in list(sc.objects):
                if o.name.startswith(("panel","kapot","rul","spitsa","shit","bur","ustunA","ustunB","oyna","t","bt","sav")): o.hide_render=o.name.split(".")[0] in("panel","kapot","rul","spitsa","shit","bur","ustunA","ustunB","oyna","oynak","t","t2","bt","sav") or o.hide_render
            co.location=p+v.normalized()*6.5+Vector((0,0,.75)); co.rotation_euler=(p-co.location).to_track_quat("-Z","Y").to_euler(); cd.angle=math.radians(24); sc.render.resolution_x=sc.render.resolution_y=int(RX*sz); sc.render.filepath=f+".l.png"; bpy.ops.render.render(write_still=True); lupa(f,best[1])
    print("OK",n,"tayyor %.0f chizish %.0f s"%(t1-t0,time.time()-t1),flush=True)
def post(f,G,rain):
    from PIL import Image; import numpy as np
    im=Image.open(f).convert("RGB"); W,H=im.size; a=np.asarray(im).astype(np.float32)
    for gx,gy,s,col in sorted(G,key=lambda g:g[3][1]==150):
        am=col[1]==150; r=max(12 if am else 6,s*H*(1.5 if am else 1)); x,y=gx*W,gy*H; R=int(r*3); x0,x1,y0,y1=max(0,int(x)-R),min(W,int(x)+R),max(0,int(y)-R),min(H,int(y)+R)
        if x0>=x1 or y0>=y1: continue
        Y,X=np.mgrid[y0:y1,x0:x1]; d=np.hypot(X-x,Y-y)/r; k=(np.exp(-(d*2.6)**2)+np.exp(-d*2.4)*.45)[...,None]; b=a[y0:y1,x0:x1]; a[y0:y1,x0:x1]=(b*(1-np.clip(k,0,1))+np.clip(k,0,1)*(np.array([255,140,10])+np.exp(-(d*6)**2)[...,None]*np.array([0,90,120]))) if am else 255-(255-b)*(1-np.clip(k,0,1)*np.array(col)/255)
    Image.fromarray(a.clip(0,255).astype("uint8")).save(f,compress_level=3)
def lupa(f,xx):
    from PIL import Image,ImageDraw
    im=Image.open(f).convert("RGB"); l=Image.open(f+".l.png").convert("RGB"); d=l.width; m=Image.new("L",(d*3,d*3),0); ImageDraw.Draw(m).ellipse((6,6,d*3-6,d*3-6),fill=255); m=m.resize((d,d),Image.LANCZOS)
    b=int(d*1.05); r_=Image.new("L",(b*3,b*3),0); ImageDraw.Draw(r_).ellipse((0,0,b*3-1,b*3-1),fill=255); r_=r_.resize((b,b),Image.LANCZOS); x=int(im.width*xx); y=int(im.height*.02)
    im.paste((255,255,255),(x,y),r_); im.paste(l,(x+(b-d)//2,y+(b-d)//2),m); im.save(f,compress_level=3); os.remove(f+".l.png")
def kabina(co,fov,cm):
    """haydovchi ko'zi bilan: panel, rul, ustunlar, kapot"""
    C=carmats(); pc=next((q for q in cm if q in CAR),"toqsariq"); dk=newmat("panel",(.012,.012,.014),1); dk2=newmat("panel2",(.02,.02,.022),.7); [P(m_).inputs["Specular IOR Level"].__setattr__("default_value",.12) for m_ in(dk,dk2)]; k=math.tan(math.radians(fov)/2); hw=k/RAT; R=[]
    def loc(o): R.append(o); return o
    # koordinatalar: kamera fazosi x o'ng, y tepa, -z oldinga;  e = ekran ulushi
    E=lambda ex,ey,d:Vector((ex*hw*d,ey*k*d,-d))
    N_=48; V=[];F=[]
    top=lambda x:-.70-.10*x*x-(.0 if x>-.05 else 0)+.045*math.exp(-((x+.32)/.26)**4)
    for i in range(N_+1):
        x=-1.15+2.3*i/N_; V+=[E(x,top(x),1.0),E(x,top(x)-.05,.86),E(x,-1.3,.7)]
    for i in range(N_): a=3*i; F+=[(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    loc(mk("panel",V,F,dk,True))
    V=[];F=[]   # kapot
    for i in range(N_+1): x=-1.05+2.1*i/N_; V+=[E(x,-.60-.13*abs(x)**2.4,2.2),E(x,-.98,1.4)]
    for i in range(N_): a=2*i; F.append((a,a+1,a+3,a+2))
    kapm=newmat('kap_'+pc,CAR[pc],.6); P(kapm).inputs['Specular IOR Level'].default_value=.12
    loc(mk("kapot",V,F,kapm,True))
    # rul
    cx,cy,d=-.34,-1.02,.62; rr=.40*k*d*1.18; n,m=56,10; V=[];F=[]; tilt=Matrix.Rotation(-.45,3,"X"); c0=E(cx,cy,d)
    for a in range(n):
        for b in range(m): t,u=2*math.pi*a/n,2*math.pi*b/m; q=rr+.0135*math.cos(u); V.append(c0+tilt@Vector((q*math.cos(t),q*math.sin(t),.0135*math.sin(u)))); F.append((a*m+b,((a+1)%n)*m+b,((a+1)%n)*m+(b+1)%m,a*m+(b+1)%m))
    loc(mk("rul",V,F,dk2,True))
    for t in(0,math.pi,-math.pi/2): v=Vector((math.cos(t),math.sin(t),0))*rr*.55; o=loc(cub("spitsa",(rr*.95,.045,.014),c0+tilt@v,dk2,.006)); o.rotation_mode="QUATERNION"; o.rotation_quaternion=(tilt.to_quaternion()@Quaternion((0,0,1),t))
    # asboblar paneli
    for s,nm in((-1,"a"),(1,"b")): o=loc(cyl("shit",.05*k*2,.05*k*2,.004,E(cx+s*.085,-.80,.9),newmat("shkala",(.008,.008,.01),.3),28)); 
    tn=newmat("burilish",(.02,.9,.12),.4,0,2.2); to=newmat("burilish0",(.05,.075,.06),.6); kk=k*.9
    for s,q in((-1,"L"),(1,"R")):
        if q in cm or "H" in cm: c1=E(cx+s*.045,-.70,.8); r=.034*k*1.6; loc(mk("bur",[c1+Vector((s*x*r,y*r,.012)) for x,y in[(-1,-.35),(.1,-.35),(.1,-.9),(1.1,0),(.1,.9),(.1,.35),(-1,.35)]],[list(range(7))] ,tn if q in cm else to))
    if "Q" in cm:   # panelda "?" (burilish chirog'i kerakmi savoli)
        cu=bpy.data.curves.new("sav","FONT"); cu.body="?"; cu.size=.17*k; cu.extrude=.001; cu.align_x="CENTER"; cu.align_y="CENTER"; cu.materials.append(tn); o=link(bpy.data.objects.new("sav",cu)); o.location=E(cx,-.70,.8)+Vector((0,0,.012)); loc(o)
    if "ustunsiz" not in cm:   # old ustun (chap)
        loc(mk("ustunA",[E(-1.1,-.72,1),E(-.93,-.74,1),E(-.74,1.1,1),E(-.92,1.1,1)],[(0,1,2,3)],dk)); loc(mk("ustunB",[E(.99,-.8,1),E(1.12,-.8,1),E(1.1,1.1,1),E(.93,1.1,1)][0:4],[(0,1,2,3)],dk))
    loc(cub("oyna",(.42*hw,.10*k*1.5,.02),E(.33,.93,.8),dk,.02)); loc(mk("oynak",[E(.33+x,.93+y,.785) for x,y in[(-.235,-.062),(.235,-.062),(.235,.062),(-.235,.062)]],[(0,1,2,3)],newmat("koz",(.25,.33,.4),.1,.2)))
    for o in R: o.matrix_world=co.matrix_world@o.matrix_basis; o.visible_shadow=False
if __name__=="__main__":
    src,out,*fl=sys.argv[1:]; os.makedirs(out,exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    for l in open(src):
        if l.strip() and l[0]!="#" and (not fl or re.search(fl[0],l.split("|")[0].strip())):
            try: run(l.strip(),out)
            except Exception as e: import traceback; print("XATO",l[:30],traceback.format_exc()[-700:],flush=True)
