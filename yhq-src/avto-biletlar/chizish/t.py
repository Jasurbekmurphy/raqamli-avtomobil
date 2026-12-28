import bpy
for f in ["/tmp/w/lib/b_brick4.glb","/tmp/w/lib/d_tut.glb","/tmp/w/lib/h_yigit.glb","/tmp/w/app/stills/q_sedan.glb"]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f)
    for o in bpy.data.objects:
        if o.type=="MESH": print("##",o.name,o.parent and o.parent.name,[a.name for a in o.data.color_attributes],[u.name for u in o.data.uv_layers],[round(q,2) for v in o.bound_box[::6] for q in v],[m.name for m in o.data.materials][:4])
