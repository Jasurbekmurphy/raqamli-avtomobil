# Qo'shimcha transport modellari: moto, moped, velo, traktor, tramvay, tirkama, samosval, pikap, arava.  python3 modellar2.py nom...
import sys; sys.path.insert(0,"/tmp/w/blend")
import cars; from cars import *
from mathutils import Matrix
ex=lambda q: bpy.ops.export_scene.gltf(filepath=q,export_format="GLB",export_yup=True,export_apply=True,export_texcoords=True,export_materials="EXPORT")
def tube(n,pts,r,m,seg=10):
    cu=bpy.data.curves.new(n,"CURVE"); cu.dimensions="3D"; cu.bevel_depth=r; cu.bevel_resolution=3; cu.use_fill_caps=True; s=cu.splines.new("BEZIER"); s.bezier_points.add(len(pts)-1)
    for b,p in zip(s.bezier_points,pts): b.co=p; b.handle_left_type=b.handle_right_type="AUTO"
    o=bpy.data.objects.new(n,cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); me.materials.append(MATS[m]); q=bpy.data.objects.new(n,me); bpy.context.collection.objects.link(q); return q
def ball(n,s,loc,m,rot=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=16,radius=1); [setattr(v,"co",Vector((v.co.x*s[0],v.co.y*s[1],v.co.z*s[2]))) for v in bm.verts]; me=bpy.data.meshes.new(n); bm.to_mesh(me); me.materials.append(MATS[m]); me.polygons.foreach_set("use_smooth",[True]*len(me.polygons)); o=bpy.data.objects.new(n,me); o.location=loc; o.rotation_euler=rot; bpy.context.collection.objects.link(o); return o
def disk(n,r,w,loc,m,seg=30,r0=0): V,F=lathe([(r0+.001,-w/2),(r,-w/2),(r,w/2),(r0+.001,w/2)]+([(r0+.001,-w/2)] if r0 else []),seg); return mesh(n,V,F,[m],None,False,loc)
def torus(n,R,r,loc,m,sx=1):
    V,F=lathe([(R+r*math.cos(t),r*sx*math.sin(t)) for t in [2*math.pi*i/12 for i in range(13)]],36); return mesh(n,V,F,[m],None,True,loc)
def bikewheel(y,R,w,sp=True):
    torus("sh",R-w*.5,w*.5,(0,y,R),"tyre"); torus("rm",R-w*1.05,.014,(0,y,R),"rim",1.6); disk("hub",.05,.12,(0,y,R),"rim")
    for i in range(12 if sp else 6): a=2*math.pi*i/(12 if sp else 6); tube("sp",[(0,y,R),(0,y+(R-w)*math.cos(a),R+(R-w)*math.sin(a))],.004 if sp else .016,"rim")
QOL={}   # qo'l ishorasi: {-1:'L'} chap qo'l yonga, 'B' tirsakdan yuqoriga, 'U' tik yuqoriga
def rider(y,z,hy,hz,fy,fz,col="jacket",hel="helmet",up=.0):
    """haydovchi: o'tirg'ich y,z ; rul hy,hz ; oyoq fy,fz"""
    ball("tos",(.17,.17,.13),(0,y,z+.08),"jeans"); tube("tan",[(0,y,z+.08),(0,y+.06+up,z+.34),(0,y+.17+up,z+.56)],.15,col); ball("yelka",(.23,.13,.13),(0,y+.17+up,z+.55),col); ball("bosh",(.135,.155,.16),(0,y+.26+up,z+.84),hel); ball("viz",(.105,.09,.07),(0,y+.345+up,z+.84),"glassk"); tube("bo",[(0,y+.18+up,z+.6),(0,y+.24+up,z+.74)],.06,"skin")
    for s in(-1,1):
        tube("son",[(s*.11,y,z+.06),(s*.19,y+.26,z+.09),(s*.17,y+.42,z+.02)],.078,"jeans"); tube("bol",[(s*.17,y+.42,z+.03),(s*.17,(y+.42+fy)/2+.02,(z+fz)/2+.02),(s*.15,fy,fz+.06)],.055,"jeans"); rbox("oyoq",(.1,.27,.09),(s*.15,fy+.06,fz+.03),"boot",.035,3)
        if s in QOL:
            yy,zz=y+.17+up,z+.55; pts=dict(L=[(s*.2,yy,zz),(s*.5,yy+.02,zz+.02),(s*.78,yy+.03,zz+.03)],B=[(s*.2,yy,zz),(s*.5,yy,zz-.01),(s*.52,yy+.01,zz+.3)],U=[(s*.2,yy,zz),(s*.27,yy,zz+.3),(s*.27,yy,zz+.6)])[QOL[s]]; tube("qol",pts,.055,col); p=Vector(pts[-1]); d=(p-Vector(pts[1])).normalized(); tube("kaft",[tuple(p),tuple(p+d*.1),tuple(p+d*.2)],.045,"skin"); continue
        tube("qol",[(s*.22,y+.17+up,z+.55),(s*.31,(y+.17+up+hy)/2-.02,(z+.55+hz)/2-.06),(s*.27,hy-.04,hz)],.048,col); ball("qk",(.045,.06,.045),(s*.27,hy-.02,hz),"boot")
def moto(rd=True):
    bikewheel(.72,.31,.12,False); bikewheel(-.68,.31,.16,False)
    for s in(-1,1): tube("vilka",[(s*.09,.72,.31),(s*.09,.5,.82),(s*.08,.42,.98)],.026,"chrome"); tube("ayr",[(s*.11,-.68,.31),(s*.1,-.2,.42)],.03,"steel"); tube("rul",[(s*.02,.42,1.0),(s*.2,.4,1.05),(s*.36,.3,1.02)],.015,"black"); tube("ruch",[(s*.24,.375,1.045),(s*.38,.29,1.02)],.021,"black"); tube("kz",[(s*.2,.4,1.05),(s*.3,.42,1.2)],.007,"black"); ball("kzz",(.075,.015,.05),(s*.33,.42,1.23),"black"); ball("ind",(.03,.04,.025),(s*.17,.5,.86),"amber"); ball("ind2",(.03,.04,.025),(s*.14,-.86,.7),"amber"); tube("tut",[(s*.16,.1,.3),(s*.17,-.3,.27),(s*.19,-.85,.38)],.042,"chrome")
    ball("bak",(.17,.30,.15),(0,.18,.84),"paint",(-.12,0,0)); rbox("orn",(.26,.68,.09),(0,-.36,.79),"black",.045,4,(.05,0,0)); ball("dum",(.12,.28,.08),(0,-.72,.76),"paint",(.25,0,0)); rbox("mot",(.3,.46,.36),(0,.08,.45),"steel",.06,3)
    for i in range(5): rbox("qov",(.34,.24,.014),(0,.1,.55+.035*i),"rim",.004,1)
    tube("rama",[(0,.45,.9),(0,.4,.5),(0,.1,.25),(0,-.3,.32),(0,-.6,.72)],.025,"black"); ball("far",(.1,.07,.1),(0,.55,.93),"black"); disk("faro",.085,.02,(0,0,0),"lamp",24).matrix_world=Matrix.Translation((0,.61,.93))@Matrix.Rotation(math.pi/2,4,"Z"); rbox("orqa",(.14,.03,.06),(0,-.99,.72),"tail",.012,2); rbox("qanot",(.13,.4,.02),(0,.75,.655),"paint",.01); rbox("qanot2",(.15,.35,.02),(0,-.85,.655),"black",.01); plate("plate-back",-1.0,.58,-1)
    if rd: rider(-.3,.80,.33,1.03,.02,.3)
def moped(rd=True):
    bikewheel(.62,.24,.1,False); bikewheel(-.58,.24,.11,False); rbox("pol",(.3,.5,.06),(0,.12,.3),"paint",.03); rbox("old",(.36,.1,.62),(0,.42,.62),"paint",.05,4,(-.28,0,0)); ball("orq",(.17,.42,.2),(0,-.42,.55),"paint"); rbox("orn",(.26,.6,.1),(0,-.38,.76),"black",.045,4); ball("bur",(.16,.13,.1),(0,.36,.98),"paint"); disk("f",.07,.02,(0,0,0),"lamp",24).matrix_world=Matrix.Translation((0,.49,.97))@Matrix.Rotation(math.pi/2,4,"Z"); rbox("orqa",(.18,.03,.07),(0,-.84,.62),"tail",.02); tube("vil",[(0,.62,.24),(0,.46,.7)],.03,"steel"); rbox("qan",(.13,.42,.02),(0,.64,.5),"paint",.01); plate("plate-back",-.86,.5,-1)
    for s in(-1,1): tube("rul",[(0,.36,1.02),(s*.2,.33,1.05),(s*.34,.26,1.03)],.016,"black"); tube("kz",[(s*.2,.33,1.05),(s*.27,.36,1.2)],.007,"black"); ball("kzz",(.065,.015,.045),(s*.29,.36,1.23),"black")
    if rd: rider(-.36,.78,.3,1.03,.14,.33,"jacket2","helmet2",-.08)
def velo(rd=True):
    bikewheel(.55,.34,.04); bikewheel(-.5,.34,.04); q="paint"; A=(0,-.05,.3); B=(0,-.2,.85); C=(0,.38,.88)
    for a,b in((A,B),(B,C),(A,C),(A,(0,-.5,.34)),(B,(0,-.5,.34)),(C,(0,.55,.34)),(B,(0,-.24,.98)),(C,(0,.36,1.02))): tube("r",[a,b],.018,q)
    ball("orn",(.08,.14,.035),(0,-.25,1.0),"black"); disk("yul",.1,.01,(.05,-.05,.3),"steel",24)
    for s in(-1,1): tube("rul",[(0,.36,1.02),(s*.15,.38,1.05),(s*.29,.28,1.04)],.012,"black")
    rbox("orqa",(.05,.02,.05),(0,-.3,.8),"tail",.01)
    if rd: rider(-.24,.96,.32,1.05,0,.26,"jacket2","helmet2")
def traktor():
    for s in(-1,1):
        wheel("wheel-back"+str(s),.82,.46,(s*.86,-.75,.82),s,.55,5,True); wheel("wheel-front"+str(s),.52,.32,(s*.8,1.25,.52),s,.55,5,True)
        for i in range(22): a=2*math.pi*i/22; rbox("tish",(.46,.09,.07),(s*.86,-.75+.82*math.cos(a),.82+.82*math.sin(a)),"tyre",.01,1,(a,0,s*.25))
        rbox("qan",(.5,1.1,.05),(s*.84,-.75,1.72),"paint",.02); rbox("qan3",(.5,.05,.5),(s*.84,-.2,1.5),"paint",.02,2,(.35,0,0)); disk("f",.09,.03,(0,0,0),"lamp",20).matrix_world=Matrix.Translation((s*.27,2.1,1.18))@Matrix.Rotation(math.pi/2,4,"Z"); rbox("tl",(.14,.03,.1),(s*.9,-1.31,1.66),"tail",.01); rbox("am",(.12,.04,.08),(s*.9,-.1,1.78),"amber",.01)
        for y in(-1.15,.28): tube("ust",[(s*.62,y,1.2),(s*.58,y*.95,2.62)],.035,"black")
        mesh("oy",[(s*.61,-1.12,1.45),(s*.61,.26,1.45),(s*.585,.25,2.5),(s*.585,-1.08,2.5)],[(0,1,2,3)],["glass"],None,False)
    rbox("kap",(.78,1.85,.62),(0,1.18,1.18),"paint",.12,5); rbox("panj",(.6,.03,.42),(0,2.11,1.15),"black",.02); rbox("ram",(.6,3.1,.35),(0,.5,.68),"black",.04); rbox("kab",(1.24,1.5,.5),(0,-.42,1.22),"paint",.06); rbox("tom",(1.36,1.65,.12),(0,-.42,2.66),"paint",.05,3); rbox("orin",(.45,.12,.5),(0,-.72,1.68),"seat",.05)
    for y,q in((.28,1),(-1.13,-1)): mesh("oy",[(-.58,y,1.48),(.58,y,1.48),(.55,y*.96,2.5),(-.55,y*.96,2.5)],[(0,1,2,3)],["glass"],None,False)
    tube("quv",[(.3,1.1,1.4),(.3,1.1,2.35)],.045,"chrome"); rbox("oq",(1.5,.16,.16),(0,1.25,.55),"black",.03); rbox("illgak",(.1,.5,.08),(0,-1.5,.55),"black",.01); plate("plate-back",-1.2,1.3,-1)
def tramvay():
    W,H,Ln=2.5,3.15,14.5
    for y0 in(-Ln/4,Ln/4):
        rbox("k",(W,Ln/2-.15,1.05),(0,y0,.93),"paint",.1,4); rbox("k3",(W-.02,Ln/2-.17,.5),(0,y0,2.82),"paint",.16,4); rbox("oy",(W-.06,Ln/2-.5,1.25),(0,y0,2.0),"glassk",.08,3)
        for i in range(6): 
            for s in(-1,1): rbox("st",(.05,.12,1.25),(s*(W/2-.03),y0-3.2+i*1.28,2.0),"paint",.01)
        rbox("tel",(1.9,2.6,.3),(0,y0,.32),"under",.03)
        for s in(-1,1): [disk("gl",.33,.12,(s*.76,y0+q,.33),"steel") for q in(-.9,.9)]
    rbox("garm",(W-.25,.5,2.6),(0,0,1.75),"black",.04); rbox("chiz",(W+.01,Ln-.4,.16),(0,0,.95),"white",0)
    for q in(-1,1):
        y=q*Ln/2; rbox("old",(W-.3,.1,1.2),(0,y-q*.09,2.05),"glassk",.05,3); rbox("tab",(1.3,.06,.26),(0,y-q*.05,2.86),"black",.02); rbox("tabl",(1.1,.07,.16),(0,y-q*.045,2.86),"amber",.01); rbox("bam",(W-.2,.22,.25),(0,y+q*.02,.5),"black",.06)
        for s in(-1,1): o=disk("f",.12,.05,(0,0,0),"lamp" if q>0 else "tail",24); o.matrix_world=Matrix.Translation((s*.85,y-q*.05,.95))@Matrix.Rotation(math.pi/2,4,"Z"); rbox("am",(.12,.08,.1),(s*1.08,y-q*.08,1.2),"amber",.02)
    rbox("kon",(1.5,2.4,.25),(0,3,3.2),"white",.06); [tube("pan",[(s*.5,-2.6,3.1),(s*.45,-1.8,3.75),(s*.5,-2.5,4.4)],.025,"steel") for s in(-1,1)]; tube("pan2",[(-.8,-2.5,4.42),(.8,-2.5,4.42)],.03,"steel")
def tirkama():
    for s in(-1,1): wheel("wheel-b"+str(s),.29,.18,(s*.82,-.1,.29),s,.6,5,True); rbox("qan",(.24,.72,.03),(s*.83,-.1,.63),"black",.02); rbox("bort",(.03,2.2,.42),(s*.68,0,.78),"paint",.01); rbox("tl",(.16,.03,.09),(s*.55,-1.13,.48),"tail",.01); rbox("am",(.08,.035,.09),(s*.66,-1.13,.48),"amber",.01); tube("dy",[(s*.55,1.05,.45),(0,1.95,.42)],.03,"steel")
    rbox("tag",(1.4,2.2,.05),(0,0,.58),"steel",.01); [rbox("b",(1.36,.03,.42),(0,y,.78),"paint",.01) for y in(-1.1,1.1)]; rbox("tent",(1.42,2.25,.12),(0,0,1.03),"black",.05); disk("il",.05,.12,(0,2.0,.44),"black"); plate("plate-back",-1.14,.62,-1)
def _cab():
    truck(); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name.split(".")[0] in("kuzov_q","chet","chet2","eshik")]
def samosval():
    _cab(); r=[(-1.12,1.35),(1.12,1.35)]; V=lambda y,z,w:[(-w,y,z),(w,y,z)]
    rbox("tag",(2.1,4.4,.1),(0,-1.1,.95),"paint",.02)
    for s in(-1,1):
        rbox("bort",(.07,4.5,1.15),(s*1.12,-1.1,1.5),"paint",.02,2,(0,s*.06,0)); [rbox("qob",(.09,.1,1.12),(s*1.17,-3.1+i*.98,1.5),"paint",.02,1,(0,s*.06,0)) for i in range(5)]
    rbox("ort",(2.2,.07,1.05),(0,-3.32,1.45),"paint",.02); [rbox("q",(.1,.1,1.0),(x,-3.37,1.45),"paint",.02) for x in(-.7,0,.7)]; rbox("old",(2.25,.07,1.55),(0,1.15,1.7),"paint",.02); rbox("soy",(2.25,1.1,.07),(0,1.65,2.48),"paint",.03); rbox("yuk",(2.05,4.2,.5),(0,-1.1,1.75),"qum",.2,3)
def bortli():
    _cab(); rbox("tag",(2.2,4.6,.1),(0,-.98,.95),"steel",.02)
    for s in(-1,1): rbox("bort",(.05,4.6,.55),(s*1.1,-.98,1.25),"paint",.015); [rbox("t",(.06,.06,.55),(s*1.12,-3.2+i*1.1,1.25),"steel",.01) for i in range(5)]
    rbox("ort",(2.2,.05,.55),(0,-3.28,1.25),"paint",.015); rbox("old",(2.2,.05,.95),(0,1.32,1.45),"paint",.015)
def tentli():
    bortli(); rbox("tent",(2.24,4.6,1.35),(0,-.98,2.15),"tent",.12,4); [rbox("tx",(2.27,.05,1.3),(0,-3.1+i*1.05,2.15),"tent",.02) for i in range(5)]
def sisterna():
    _cab(); V,F=lathe([(.001,-2.35),(.7,-2.33),(.95,-2.2),(.98,-1),(.98,1),(.95,2.2),(.7,2.33),(.001,2.35)],36); o=mesh("bak",V,F,["chrome"],None,True); o.matrix_world=Matrix.Translation((0,-.98,1.85))@Matrix.Rotation(math.pi/2,4,"Z"); [rbox("t",(1.6,.12,.35),(0,y,.95),"black",.03) for y in(-2.6,-.9,.7)]; rbox("luk",(.5,.5,.18),(0,-.9,2.86),"steel",.05); rbox("chz",(.02,3.6,.18),(.985,-.98,1.85),"tail",0); rbox("chz",(.02,3.6,.18),(-.985,-.98,1.85),"tail",0)
def pikap():
    suv(); q=[o for o in bpy.data.objects if o.name.split(".")[0] in("reyling",)]; [bpy.data.objects.remove(o) for o in q]
def arava():
    for s in(-1,1): torus("g",.52,.035,(s*.72,0,.55),"wood"); [tube("sp",[(s*.72,0,.55),(s*.72,.5*math.cos(a),.55+.5*math.sin(a))],.018,"wood") for a in [i*math.pi/5 for i in range(10)]]; rbox("b",(.04,1.9,.34),(s*.58,0,.95),"wood",.01); tube("sh",[(s*.5,.9,.8),(s*.42,3.1,.95)],.035,"wood"); 
    rbox("t",(1.2,1.9,.05),(0,0,.78),"wood",.01); [rbox("b",(1.16,.04,.34),(0,y,.95),"wood",.01) for y in(-.95,.95)]; rbox("somon",(1.05,1.0,.3),(0,-.4,1.0),"qum",.12,4); rider(.55,.98,1.1,1.2,1.0,.6,"jacket2","hat",0)
    ball("tan",(.24,.62,.3),(0,2.5,1.1),"horse"); tube("bo",[(0,2.95,1.2),(0,3.2,1.55),(0,3.32,1.75)],.13,"horse"); ball("bosh",(.09,.24,.11),(0,3.47,1.74),"horse",(-.6,0,0)); tube("dum",[(0,1.9,1.2),(0,1.75,.95),(0,1.78,.6)],.05,"hair"); tube("yol",[(0,2.8,1.45),(0,3.1,1.72),(0,3.25,1.9)],.05,"hair")
    for x,y in((-.13,2.95),(.13,2.85),(-.13,2.1),(.13,2.0)): tube("oy",[(x,y,1.0),(x,y+.04,.55),(x,y-.02,.05)],.06,"horse")
def vagon():
    Ln=12.5; rbox("ram",(2.6,Ln,.3),(0,0,1.05),"black",.03); V=[(-1.45,-6,3.9),(1.45,-6,3.9),(1.45,6,3.9),(-1.45,6,3.9),(-1.4,-6,1.9),(1.4,-6,1.9),(1.4,6,1.9),(-1.4,6,1.9),(-.9,-4.6,1.2),(.9,-4.6,1.2),(.9,4.6,1.2),(-.9,4.6,1.2)]; mesh("k",V,[(0,1,2,3)]+[(a+i,a+(i+1)%4,a+4+(i+1)%4,a+4+i) for a in(0,4) for i in range(4)]+[(8,9,10,11)],["paint"],None,False)
    for s in(-1,1):
        for i in range(10): rbox("q",(.07,.09,2.0),(s*1.46,-5.8+i*1.29,2.9),"paint",.01)
        for y in(-4.6,-3.1,3.1,4.6): disk("g",.47,.13,(s*.76,y,.5),"steel")
        for y in(-3.85,3.85): rbox("tel",(.2,2.5,.35),(s*.95,y,.6),"black",.04)
    for y in(-6.35,6.35): rbox("ul",(.3,.5,.3),(0,y,1.0),"black",.04)
A2=dict(vagon=vagon,moto=moto,moped=moped,velo=velo,traktor=traktor,tramvay=tramvay,tirkama=tirkama,samosval=samosval,bortli=bortli,tentli=tentli,sisterna=sisterna,arava=arava,motos=lambda:moto(False),mopeds=lambda:moped(False),velos=lambda:velo(False))
def ishora(f,q):
    def g(): QOL.update(q); f(); QOL.clear()
    return g
for n_,f_ in(("moto",moto),("moped",moped),("velo",velo)):
    for k_,q_ in dict(L={-1:"L"},R={1:"L"},B={-1:"B"},BR={1:"B"},U={-1:"U"}).items(): A2[n_+k_]=ishora(f_,q_)
def xmats():
    mat("jacket",(.03,.035,.05),.8); mat("jacket2",(.5,.12,.03),.85); mat("jeans",(.03,.05,.12),.9); mat("boot",(.015,.012,.01),.6); mat("helmet",(.6,.02,.02),.15,0,1); mat("helmet2",(.75,.75,.72),.2,0,1); mat("glassk",(.012,.016,.02),.05); mat("skin",(.5,.27,.17),.6); mat("seat",(.055,.05,.047),.75); mat("cabin",(.022,.022,.024),.6); mat("qum",(.5,.36,.18),1); mat("tent",(.06,.09,.16),.75); mat("wood",(.22,.11,.045),.8); mat("horse",(.13,.05,.02),.6); mat("hair",(.015,.01,.008),.8); mat("hat",(.25,.18,.08),.9)
if __name__=="__main__":
    for n in sys.argv[1:]:
        clear(); xmats(); A2[n](); ob=[o for o in bpy.data.objects if o.type=="MESH"]; ws=[o for o in ob if o.name.startswith(("wheel","plate"))]; rest=[o for o in ob if o not in ws]
        with bpy.context.temp_override(active_object=rest[0],selected_editable_objects=rest,selected_objects=rest,object=rest[0]): bpy.ops.object.join()
        rest[0].name=n; ex(f"/tmp/w/app/stills/q_{n}.glb"); print("OK",n,flush=True)
