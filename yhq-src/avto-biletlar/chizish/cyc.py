# python3 cyc.py glb_papka chiqish nom... : GLB sahnani Cycles bilan chizish
import bpy,sys,json,math,time,os
from mathutils import Vector,Quaternion
src,out,*names=sys.argv[1:];SPP=int(os.environ.get("SPP",24));RX=int(os.environ.get("RX",1280));os.makedirs(out,exist_ok=True)
def glow(f,G):
    from PIL import Image; import numpy as np
    if not G: return
    im=Image.open(f).convert("RGB"); W,H=im.size; a=np.asarray(im).astype(np.float32)
    for g in sorted(G,key=lambda g:g["c"][1]==150):
        r=max(6,g["s"]*H); x,y=g["x"]*W,g["y"]*H; R=int(r*3); x0,x1,y0,y1=max(0,int(x)-R),min(W,int(x)+R),max(0,int(y)-R),min(H,int(y)+R)
        if x0>=x1 or y0>=y1: continue
        Y,X=np.mgrid[y0:y1,x0:x1]; d=np.hypot(X-x,Y-y)/r; k=(np.exp(-(d*2.6)**2)*1.0+np.exp(-d*2.4)*.45)[...,None]; b=a[y0:y1,x0:x1]; a[y0:y1,x0:x1]=255-(255-b)*(1-np.clip(k,0,1)*np.array(g["c"])/255)
    Image.fromarray(a.clip(0,255).astype("uint8")).save(f)
def P(m): return next((n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED"),None) if m.node_tree else None
def fix(m):
    b=P(m); n=m.name.split(".")[0]
    if not b: return
    I=b.inputs
    g={"asphalt":2.0,"leaf":1.7,"needle":1.6}.get(n)
    if g:
        k=I["Base Color"].links
        if k:
            v=m.node_tree.nodes.new("ShaderNodeVectorMath"); v.operation="MULTIPLY"; v.inputs[1].default_value=(g*1.06,g,g*.8) if n!="asphalt" else (g*1.03,g,g*.97); m.node_tree.links.new(k[0].from_socket,v.inputs[0]); m.node_tree.links.new(v.outputs[0],I["Base Color"])
    if n in("leaf","needle"): I["Subsurface Weight"].default_value=0; I["Specular IOR Level"].default_value=.25
    if n=="car:paint": I["Roughness"].default_value=.28; I["Metallic"].default_value=.25; I["Coat Weight"].default_value=1; I["Coat Roughness"].default_value=.02
    elif n=="car:glass":
        nt=m.node_tree; N=nt.nodes; mx=N.new("ShaderNodeMixShader"); tr=N.new("ShaderNodeBsdfTransparent"); gl=N.new("ShaderNodeBsdfGlossy"); fr=N.new("ShaderNodeFresnel"); tr.inputs[0].default_value=(.42,.48,.47,1); gl.inputs["Roughness"].default_value=0; fr.inputs[0].default_value=1.55
        out_=next(x for x in N if x.type=="OUTPUT_MATERIAL"); nt.links.new(fr.outputs[0],mx.inputs[0]); nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(gl.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],out_.inputs[0])
    elif n=="car:chrome": I["Metallic"].default_value=1; I["Roughness"].default_value=.08
    elif n=="car:lamp": I["Base Color"].default_value=(.7,.75,.8,1); I["Metallic"].default_value=.6; I["Roughness"].default_value=.05; I["Coat Weight"].default_value=1
for n in names:
    t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); J=json.load(open(f"{src}/{n}.json")); bpy.ops.import_scene.gltf(filepath=f"{src}/{n}.glb"); t1=time.time()
    for m in bpy.data.materials:
        fix(m); b=P(m)
        if b and m.name.startswith("tlamp"): b.inputs["Emission Strength"].default_value=min(1.3,b.inputs["Emission Strength"].default_value)
    for o in list(bpy.data.objects):
        if o.type=="LIGHT": bpy.data.objects.remove(o)
    sc=bpy.context.scene; sc.render.engine="CYCLES"; c=sc.cycles; c.samples=SPP; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.max_bounces=5; c.diffuse_bounces=2; c.glossy_bounces=3; c.transparent_max_bounces=6; c.caustics_reflective=c.caustics_refractive=False; sc.render.use_persistent_data=True
    sc.render.resolution_x=RX; sc.render.resolution_y=RX*9//16; sc.view_settings.view_transform="Khronos PBR Neutral"; sc.view_settings.exposure=float(os.environ.get("EV",.22))
    zup=lambda x,y,z:Vector((x,-z,y)); C=J["cam"]; cd=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cd); sc.collection.objects.link(co); co.location=zup(*C[:3]); q=Quaternion((C[6],C[3],C[4],C[5])); co.rotation_mode="QUATERNION"; co.rotation_quaternion=Quaternion((1,0,0),math.pi/2)@q
    cd.sensor_fit="VERTICAL"; cd.angle=math.radians(C[7]); cd.clip_start=.05; cd.clip_end=900; sc.camera=co
    d=zup(*J["sun"]).normalized(); w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; sky=nt.nodes.new("ShaderNodeTexSky"); sky.sun_disc=False; sky.sun_elevation=math.asin(d.z); sky.sun_rotation=math.atan2(d.x,d.y); nt.links.new(sky.outputs[0],nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value=.24
    L=bpy.data.lights.new("q","SUN"); L.energy=3.2; L.angle=.01; L.color=(1,.94,.85); lo=bpy.data.objects.new("q",L); lo.rotation_mode="QUATERNION"; lo.rotation_quaternion=d.to_track_quat("Z","Y"); sc.collection.objects.link(lo)
    sc.render.filepath=f"{out}/{n}.png"; bpy.ops.render.render(write_still=True); glow(sc.render.filepath,J.get("glows")); print("OK",n,"yuklash %.0f chizish %.0f s"%(t1-t,time.time()-t1),len(bpy.data.objects),flush=True)
