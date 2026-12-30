# Otliq haykal: skin modifikatori bilan yasalgan shakl. old tomoni -y (glTF da +z)
import bpy, math, bmesh, sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def skin(name, chains, sub=2):
    me=bpy.data.meshes.new(name); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); V=[];E=[];R=[];K={}
    for ch in chains:
        pv=None
        for x,y,z,*r in ch:
            k=(round(x,3),round(y,3),round(z,3))
            if k not in K: K[k]=len(V);V.append((x,y,z));R.append(r if len(r)==2 else (r[0],r[0]))
            if pv is not None and pv!=K[k]: E.append((pv,K[k]))
            pv=K[k]
    me.from_pydata(V,E,[]); m=o.modifiers.new('s','SKIN'); m.branch_smoothing=.6; sk=me.skin_vertices[0].data
    for i,r in enumerate(R): sk[i].radius=[max(q,.075)*1.08 for q in r]; sk[i].use_root=(i==0)
    s=o.modifiers.new('u','SUBSURF'); s.levels=s.render_levels=sub; return o
# OT: tana y oʻqi boʻylab, bosh -y tomonda; oldingi chap oyogʻi koʻtarilgan
body=[(0,1.25,2.05,.42,.46),(0,.8,2.1,.5,.52),(0,.1,2.02,.5,.56),(0,-.6,2.12,.44,.56),(0,-.95,2.4,.3,.42),(0,-1.3,2.95,.2,.32),(0,-1.52,3.4,.17,.25),(0,-1.75,3.52,.17,.2),(0,-2.05,3.2,.12,.15),(0,-2.22,2.98,.1,.11)]
def leg(x,p): return [(x*.6,p[0][0],p[0][1],.24,.3)]+[(x,)+q for q in p[1:]]
ot=[body,
 [(0,1.25,2.05,.42,.46)]+[(.3,1.35,1.6,.2,.28),(.32,1.2,1.12,.14,.17),(.32,1.5,.72,.09,.11),(.32,1.42,.2,.07,.08),(.32,1.32,.06,.12,.12)],
 [(0,1.25,2.05,.42,.46)]+[(-.3,1.15,1.55,.2,.28),(-.32,.85,1.12,.14,.17),(-.32,1.08,.72,.09,.11),(-.32,.95,.2,.07,.08),(-.32,.84,.06,.12,.12)],
 [(0,-.6,2.12,.44,.56)]+[(.28,-.78,1.5,.18,.22),(.28,-.8,1.05,.12,.13),(.28,-.78,.6,.08,.09),(.28,-.8,.2,.07,.07),(.28,-.9,.06,.12,.12)],
 [(0,-.6,2.12,.44,.56)]+[(-.28,-.95,1.7,.18,.22),(-.28,-1.5,1.62,.12,.13),(-.28,-1.62,1.2,.08,.09),(-.28,-1.35,.95,.07,.07),(-.28,-1.28,.82,.11,.11)]]
O=[skin('ot',ot)]
O.append(skin('dum',[[(0,1.62,2.3,.1),(0,1.95,2.25,.16),(0,2.2,1.8,.2),(0,2.3,1.3,.16),(0,2.38,.85,.05)]]))
O.append(skin('yol',[[(0,-.95,2.95,.07,.16),(0,-1.2,3.3,.08,.2),(0,-1.45,3.68,.07,.16),(0,-1.7,3.8,.05,.07)]]))
O+= [skin('q%d'%s,[[(s*.1,-1.62,3.66,.05),(s*.12,-1.6,3.9,.02)]],1) for s in(1,-1)]
# SUVORIY
O.append(skin('odam',[[(0,.12,2.62,0.449,0.370),(0,.1,3.0,0.383,0.290),(0,.04,3.42,0.462,0.330),(0,.02,3.68,0.211,0.198),(0,-.02,3.8,0.145,0.145),(0,-.05,4.0,0.224,0.251),(0,-.05,4.16,0.198,0.224)],
 [(0,.12,2.62,0.449,0.370),(.42,-.12,2.55,0.251,0.264),(.56,-.5,2.2,0.185,0.211),(.56,-.28,1.6,0.145,0.172),(.56,-.32,1.32,0.132,0.145),(.56,-.58,1.26,0.106,0.092)],
 [(0,.12,2.62,0.449,0.370),(-.42,-.12,2.55,0.251,0.264),(-.56,-.5,2.2,0.185,0.211),(-.56,-.28,1.6,0.145,0.172),(-.56,-.32,1.32,0.132,0.145),(-.56,-.58,1.26,0.106,0.092)],
 [(0,.04,3.42,0.462,0.330),(.42,.02,3.45,0.185,0.185),(.58,-.1,3.05,0.145,0.145),(.3,-.62,2.92,0.106,0.106),(.18,-.75,2.95,0.106,0.106)],
 [(0,.04,3.42,0.462,0.330),(-.42,.02,3.45,0.185,0.185),(-.66,.02,3.06,0.145,0.145),(-.5,-.4,2.85,0.106,0.106),(-.42,-.52,2.85,0.106,0.106)]]))
O.append(skin('salla',[[(0,-.05,4.18,0.330,0.356),(0,-.04,4.34,0.304,0.330),(0,-.02,4.5,0.119,0.132),(0,0,4.66,0.040,0.040)]]))
O.append(skin('qilich',[[(-.62,-.5,2.75,.04),(-.66,.3,2.45,.05,.03),(-.68,1.0,2.35,.03,.02)]],1))
# hilpiragan chopon
bm=bmesh.new(); nu,nv=16,14; g=[]
for i in range(nu+1):
    r=[]
    for j in range(nv+1):
        u=i/nu*2-1; v=j/nv; w=.42+.75*v**.8; x=u*w; y=.25+v*2.1+.12*math.sin(u*9+v*3)*v; z=3.62-.55*v+.5*math.sin(v*3.0)*.6+.16*math.sin(u*7+v*5)*(.3+v)-.35*abs(u)*(1-v*.5)
        r.append(bm.verts.new((x,y,z)))
    g.append(r)
for i in range(nu):
    for j in range(nv): bm.faces.new((g[i][j],g[i+1][j],g[i+1][j+1],g[i][j+1]))
me=bpy.data.meshes.new('c'); bm.to_mesh(me); c=bpy.data.objects.new('c',me); bpy.context.collection.objects.link(c); s=c.modifiers.new('t','SOLIDIFY'); s.thickness=.09; s=c.modifiers.new('u','SUBSURF'); s.levels=1; O.append(c)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.2,-.02)); p=bpy.context.object; p.scale=(1.2,3.4,.16); O.append(p)
bpy.ops.object.select_all(action='DESELECT')
for o in O: o.select_set(True); bpy.context.view_layer.objects.active=o
bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o=bpy.context.object
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,14000/len(o.data.polygons)); bpy.ops.object.convert(target='MESH')
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50)); m=bpy.data.materials.new('bronza'); o.data.materials.clear(); o.data.materials.append(m)
o.scale=(1.05,)*3; bpy.ops.object.transform_apply(scale=True); print('uchbur',len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath='/tmp/w/app/public/models/haykal.glb',export_format='GLB',export_yup=True,export_texcoords=False)
