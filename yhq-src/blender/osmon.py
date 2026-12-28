# Kechki va tungi osmon panoramasi (Blender Sky + o'zimizning bulutlar). python3 osmon.py
import bpy,math,numpy as np; from PIL import Image; from scipy.ndimage import gaussian_filter
W,H=2048,1024
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes["Background"]; sk=nt.nodes.new("ShaderNodeTexSky")
print([e.identifier for e in sk.bl_rna.properties["sky_type"].enum_items])
sk.sky_type="MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in [e.identifier for e in sk.bl_rna.properties["sky_type"].enum_items] else "NISHITA"
sk.sun_disc=False; sk.sun_elevation=math.radians(4.5); sk.sun_rotation=0; sk.altitude=450
for a,v in(("dust_density",3.2),("aerosol_density",3.2),("air_density",1.2),("ozone_density",1.6)):
    if hasattr(sk,a): setattr(sk,a,v)
nt.links.new(sk.outputs[0],bg.inputs[0])
cd=bpy.data.cameras.new("c"); c=bpy.data.objects.new("c",cd); sc.collection.objects.link(c); sc.camera=c; cd.type="PANO"; cd.panorama_type="EQUIRECTANGULAR"; c.rotation_euler=(math.pi/2,0,0)
sc.render.engine="CYCLES"; sc.cycles.samples=4; sc.cycles.use_denoising=False; sc.render.resolution_x,sc.render.resolution_y=W//2,H//2; sc.render.image_settings.file_format="OPEN_EXR"; sc.render.filepath="/tmp/w/yol/sky.exr"; bpy.ops.render.render(write_still=True)
im=bpy.data.images.load("/tmp/w/yol/sky.exr"); a=np.array(im.pixels[:]).reshape(H//2,W//2,4)[::-1,:,:3]; print(a.max(),a.mean(),np.unravel_index(a.sum(2).argmax(),a.shape[:2])); np.save("sky.npy",a.astype("f4"))
