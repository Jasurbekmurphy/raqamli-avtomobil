# Rasm (Cycles) uchun mukammalroq avtomobillar: ichki salon, shaffof oyna ostidagi o'rindiqlar, mayda detallar. python3 cars_still.py sedan ...
import sys; sys.path.insert(0,"/tmp/w/blend")
import cars; from cars import *
ex=lambda q: bpy.ops.export_scene.gltf(filepath=q,export_format="GLB",export_yup=True,export_apply=True,export_texcoords=True,export_materials="EXPORT")
def seat(x,y,z,w=.46):
    rbox("orindiq",(w,.12,.30),(x,y-.10,z+.05),"seat",.05,3,(-.16,0,0)); rbox("bosh",(w*.5,.08,.13),(x,y-.15,z+.255),"seat",.035,3,(-.12,0,0))
def salon(z,ys,w,y0,y1,dash):
    """z: belbog' balandligi; ys: o'rindiq qatorlari; dash: panel y"""
    rbox("pol",(w*2-.10,y0-y1,.012),(0,(y0+y1)/2,z),"cabin",0)
    for i,y in enumerate(ys):
        for x in (-w*.47,w*.47): seat(x,y,z)
        if i: rbox("orindiq3",(.4,.12,.28),(0,y-.1,z+.04),"seat",.05,3,(-.16,0,0))
    rbox("panel",(w*2-.16,.34,.13),(0,dash,z+.04),"cabin",.05,3)
    bm=bmesh.new(); import math as M; V,F=[],[]; n,m=28,8; R,r=.175,.016
    for a in range(n):
        for b in range(m): t,u=2*M.pi*a/n,2*M.pi*b/m; V.append(((R+r*M.cos(u))*M.cos(t),r*M.sin(u),(R+r*M.cos(u))*M.sin(t))); F.append((a*m+b,((a+1)%n)*m+b,((a+1)%n)*m+(b+1)%m,a*m+(b+1)%m))
    o=mesh("rul",V,F,["cabin"],None,True,(-w*.47,dash-.26,z+.12)); o.rotation_euler=(-.42,0,0)
    rbox("rul2",(.3,.02,.05),(-w*.47,dash-.26,z+.12),"cabin",.01)
    rbox("oyna_ich",(.24,.03,.065),(0,dash-.36,z+.33),"cabin",.02)
def odam(x,y,z,col="jacket"):   # haydovchi (belidan yuqorisi)
    rbox("tana",(.40,.22,.40),(x,y+.02,z+.02),col,.09,4,(-.14,0,0)); rbox("boyin",(.10,.10,.12),(x,y+.0,z+.25),"skin",.04,3); rbox("bosh_h",(.165,.20,.235),(x,y+.015,z+.375),"skin",.078,5); rbox("soch",(.18,.205,.15),(x,y-.012,z+.435),"hair",.07,5)
    for s in(-1,1): rbox("qol",(.085,.40,.085),(x+s*.17,y+.24,z+.07),col,.04,3,(.12,0,-s*.16))
def extra(n):
    mat("seat",(.055,.05,.047),.75); mat("cabin",(.022,.022,.024),.6); mat("jacket",(.05,.07,.12),.9); mat("skin",(.55,.32,.21),.6); mat("hair",(.02,.015,.012),.8)
    if n in("sedan","hatch","suv"): w,y,z={"sedan":(.72,-.28,1.005),"hatch":(.66,-.22,1.03),"suv":(.75,-.28,1.115)}[n]; odam(-w*.47,y+.07,z)

    if n=="sedan": salon(1.005,(-.28,-1.18),.72,.92,-1.62,.62); rbox("antenna",(.035,.15,.05),(0,-.88,1.525),"paint",.015,3,(.1,0,0))
    if n=="hatch": salon(1.03,(-.22,-1.0),.66,.92,-1.45,.66)
    if n=="suv": salon(1.115,(-.28,-1.18),.75,.90,-1.75,.60); rbox("antenna",(.035,.15,.05),(0,-1.25,1.655),"paint",.015,3,(.1,0,0)); [rbox("reyling",(.03,1.5,.03),(sx*.585,-.62,1.66),"chrome",.012) for sx in(-1,1)]
    if n=="minivan": salon(1.06,(.55,-.35,-1.2),.62,1.4,-1.6,1.2)
    if n=="van": salon(1.16,(.75,-.4),.88,1.75,-2.5,1.5)
    if n in("sedan","hatch","suv","van"):
        y,z={"sedan":(1.02,1.02),"hatch":(1.04,1.02),"suv":(1.0,1.12),"van":(1.86,1.18)}[n]
        for x in(-.38,.12): rbox("artgich",(.58,.014,.014),(x+.12,y+.02,z+.012),"black",.004,1,(0,-.03,-.06))
if __name__=="__main__":
    for n in sys.argv[1:]:
        clear(); ALL[n](); extra(n); ob=[o for o in bpy.data.objects if o.type=="MESH"]; ws=[o for o in ob if o.name.startswith(("wheel","plate"))]; rest=[o for o in ob if o not in ws]
        with bpy.context.temp_override(active_object=rest[0],selected_editable_objects=rest,selected_objects=rest,object=rest[0]): bpy.ops.object.join()
        rest[0].name=n; ex((sys.argv[0].endswith("cars_still.py") and __import__("os").environ.get("OUT") or "/tmp/w/app/stills/q_")+n+".glb"); print("OK",n,flush=True)
