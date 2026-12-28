# Daraxtlar (chinor, terak, tut, archa, buta), barg teksturalari va osmon panoramasi
import bpy, sys, math, random, numpy as np
from mathutils import Vector, Matrix
from PIL import Image, ImageDraw, ImageFilter
OUT = "/tmp/w/app/public/models/"
def leaves(kind):
    S = 1024; random.seed(5); im = Image.new("RGBA", (S, S), (60, 92, 34, 0)); 
    def leaf(cx, cy, L, wd, a, col):
        pts = []; 
        for i in range(13): t = i / 12; w = wd * math.sin(math.pi * t ** .8) ; pts.append((t * L, w))
        P = pts + [(x, -y) for x, y in reversed(pts)]; c, s = math.cos(a), math.sin(a); q = [(cx + x * c - y * s, cy + x * s + y * c) for x, y in P]
        d.polygon(q, fill=col + (255,)); h = [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts + [(L, 0), (0, 0)]]; d.polygon(h, fill=tuple(int(v * 1.13) for v in col) + (255,))
        d.line([(cx, cy), (cx + L * c, cy + L * s)], fill=tuple(int(v * .8) for v in col) + (255,), width=2)
    d = ImageDraw.Draw(im)
    if kind == "leaf":
        for r in range(9):
            a0 = r * 6.283 / 9 + random.random() * .5; R = S * .36 * (.75 + .35 * random.random()); d.line([(S / 2, S / 2), (S / 2 + R * math.cos(a0), S / 2 + R * math.sin(a0))], fill=(74, 62, 40, 255), width=6)
        N = [(random.random() ** .55 * S * .40, random.random() * 6.283) for _ in range(330)]
        for i, (R, a) in enumerate(N):
            k = .5 + .55 * i / len(N); g = random.random(); col = (int((88 + 40 * g) * k), int((128 + 22 * g) * k), int((46 + 12 * g) * k)); L = S * (.075 + .03 * random.random()); aa = a + random.uniform(-.9, .9)
            if R + L < S * .495: leaf(S / 2 + R * math.cos(a), S / 2 + R * math.sin(a), L, L * .27, aa, col)
    else:
        for i in range(1500):
            R = random.random() ** .6 * S * .42; a = random.random() * 6.283; k = .45 + .6 * i / 1500; g = random.random(); col = (int((58 + 22 * g) * k), int((92 + 20 * g) * k), int((58 + 12 * g) * k), 255); x, y = S / 2 + R * math.cos(a), S / 2 + R * math.sin(a); aa = a + random.uniform(-.6, .6); L = S * .07
            if R + L < S * .495: d.line([(x, y), (x + L * math.cos(aa), y + L * math.sin(aa))], fill=col, width=7)
    im = im.resize((512, 512), Image.LANCZOS); im.save(OUT + f"tex/{kind}.webp", quality=82)
def tree(name, H, crown, trunk_r, seed, kind="leaf", trunk_h=.3, card=1.5, n=170):
    """crown(t)->radius (0..1 toj balandligi bo'yicha)"""
    random.seed(seed); bpy.ops.wm.read_factory_settings(use_empty=True); V = []; F = []; M = []; UV = []; N = []; C = []
    def tube(pts, rs, m=7):
        b = len(V)
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); u = d.cross(Vector((.3, 1, .1))).normalized(); v = d.cross(u)
            for q in range(m + 1): a = 6.2832 * q / m; n_ = u * math.cos(a) + v * math.sin(a); V.append(p + n_ * rs[i]); N.append(n_); UV.append((q / m * 2, p.z * .5)); C.append(.75 + .25 * min(1, p.z / 1.2))
        for i in range(len(pts) - 1):
            for q in range(m): a = b + i * (m + 1) + q; F.append((a, a + 1, a + m + 2, a + m + 1)); M.append(0)
    zt = H * trunk_h; ctr = Vector((0, 0, zt + (H - zt) * .5)); w = [Vector((random.uniform(-.12, .12) * i, random.uniform(-.12, .12) * i, H * .8 * i / 5)) for i in range(6)]
    if kind != "buta": tube(w, [trunk_r * (1.25 if i == 0 else 1 - .16 * i) for i in range(6)], 9)
    tips = []
    if kind == "leaf":
        for b in range(9 if H > 5 else 6):
            t = .1 + .75 * b / 9; z = zt * .9 + (H * .72 - zt * .9) * t; a = b * 2.4 + random.random(); r = crown(min(1, t + .1)) * .8; k = min(4, int(z / (H * .8) * 5)); base = w[k].lerp(w[k + 1], z / (H * .8) * 5 - k); e = base + Vector((math.cos(a) * r, math.sin(a) * r, r * .75 + .3)); mid = base.lerp(e, .5) + Vector((0, 0, -.12 * r)); tube([base, mid, e], [trunk_r * .42, trunk_r * .28, trunk_r * .1], 5)
    for i in range(n):
        t = random.random() ** .9; rr = crown(t); a = i * 2.39996; k = (random.random() ** .38); p = Vector((math.cos(a) * rr * k, math.sin(a) * rr * k, zt + (H - zt) * t)); o = (p - Vector((0, 0, zt + (H - zt) * (t * .7 + .1)))); o = (o.normalized() if o.length > .01 else Vector((0, 0, 1))); s = card * random.uniform(.75, 1.2)
        q = (Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() * .75 + o).normalized(); u = q.cross(Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)))).normalized(); v = q.cross(u); b = len(V); ao = (.42 + .58 * k ** 2) * (.72 + .28 * t)
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(p + (u * x + v * y) * s / 2 + q * -.12 * s * (abs(x * y))); N.append((o + Vector((0, 0, .35)) + (u * x + v * y) * .25).normalized()); UV.append(((x + 1) / 2, (y + 1) / 2)); C.append(ao)
        F.append((b, b + 1, b + 2, b + 3)); M.append(1)
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); 
    for m in ("bark", "needle" if kind == "needle" else "leaf"): x = bpy.data.materials.new(m); x.use_nodes = True; me.materials.append(x)
    me.polygons.foreach_set("material_index", M); me.polygons.foreach_set("use_smooth", [True] * len(F)); uv = me.uv_layers.new(name="UVMap"); ca = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
    for l in me.loops: uv.data[l.index].uv = UV[l.vertex_index]; c = C[l.vertex_index]; ca.data[l.index].color = (c, c, c, 1)
    me.normals_split_custom_set_from_vertices(N); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    bpy.ops.export_scene.gltf(filepath=OUT + f"d_{name}.glb", export_format="GLB", export_yup=True, export_vertex_color="ACTIVE", export_animations=False); print(name, sum(len(f) - 2 for f in F))
sph = lambda R, e=.5: (lambda t: R * max(.12, math.sin(math.pi * min(1, .1 + t * .9)) ** e))
def sky(name, clouds, el):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; L = nt.links.new; bg = nt.nodes["Background"]; s = nt.nodes.new("ShaderNodeTexSky")
    s.sky_type = [i.identifier for i in s.bl_rna.properties["sky_type"].enum_items if i.identifier != "PREETHAM"][-1] if "MULTIPLE_SCATTERING" not in [i.identifier for i in s.bl_rna.properties["sky_type"].enum_items] else "MULTIPLE_SCATTERING"; s.sun_elevation = el; s.sun_rotation = math.radians(150); s.sun_disc = False
    g = nt.nodes.new("ShaderNodeTexCoord"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); L(g.outputs["Generated"], sx.inputs[0]); mx = nt.nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; mx.inputs[1].default_value = .035; L(sx.outputs[2], mx.inputs[0]); cb = nt.nodes.new("ShaderNodeCombineXYZ")
    for i in (0, 1): dv = nt.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"; L(sx.outputs[i], dv.inputs[0]); ad = nt.nodes.new("ShaderNodeMath"); ad.operation = "ADD"; ad.inputs[1].default_value = .18; L(mx.outputs[0], ad.inputs[0]); L(ad.outputs[0], dv.inputs[1]); L(dv.outputs[0], cb.inputs[i])
    def noise(sc_, det, rough, off):
        n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc_; n.inputs["Detail"].default_value = det; n.inputs["Roughness"].default_value = rough; mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (off, off * .7, off); L(cb.outputs[0], mp.inputs[0]); L(mp.outputs[0], n.inputs[0]); return n.outputs[0]
    def ramp(o, a, b):
        r = nt.nodes.new("ShaderNodeMapRange"); r.interpolation_type = "SMOOTHSTEP"; r.inputs[1].default_value = a; r.inputs[2].default_value = b; L(o, r.inputs[0]); return r.outputs[0]
    n1 = noise(1.15, 9, .58, 3.3); cov = ramp(n1, *((.52, .70) if clouds < 1 else (.15, .5))); sh = ramp(noise(1.15, 9, .58, 3.34), .5, .85)
    cc = nt.nodes.new("ShaderNodeMix"); cc.data_type = "RGBA"; k = 1 if clouds < 1 else .62; cc.inputs[6].default_value = (.95 * k, .96 * k, 1 * k, 1); cc.inputs[7].default_value = (.60 * k, .65 * k, .74 * k, 1); L(sh, cc.inputs[0])
    sk = nt.nodes.new("ShaderNodeVectorMath"); sk.operation = "SCALE"; sk.inputs[3].default_value = SKY_K; L(s.outputs[0], sk.inputs[0]); mixx = nt.nodes.new("ShaderNodeMix"); mixx.data_type = "RGBA"; L(cov, mixx.inputs[0]); L(sk.outputs[0], mixx.inputs[6]); L(cc.outputs[2], mixx.inputs[7]); hz = ramp(sx.outputs[2], 0.0, .16); m2 = nt.nodes.new("ShaderNodeMix"); m2.data_type = "RGBA"; m2.inputs[6].default_value = (.66, .76, .86, 1) if clouds < 1 else (.42, .46, .5, 1); L(hz, m2.inputs[0]); L(mixx.outputs[2], m2.inputs[7]); L(m2.outputs[2], bg.inputs[0])
    c = bpy.data.cameras.new("c"); c.type = "PANO"; c.panorama_type = "EQUIRECTANGULAR"; o = bpy.data.objects.new("c", c); sc.collection.objects.link(o); sc.camera = o; o.rotation_euler = (math.pi / 2, 0, 0); sc.render.engine = "CYCLES"; sc.cycles.samples = 4; sc.render.resolution_x = 2048; sc.render.resolution_y = 1024; sc.view_settings.view_transform = "Standard"; sc.render.filepath = f"/tmp/w/blend/{name}.png"; bpy.ops.render.render(write_still=True)
    im = Image.open(f"/tmp/w/blend/{name}.png").convert("RGB"); im.save(OUT + f"tex/{name}.webp", quality=86); print(name, im.getpixel((300, 505)), im.getpixel((300, 200)))
SKY_K = .11
k = sys.argv[1]
if k == "tex": leaves("leaf"); leaves("needle")
elif k == "sky": sky("osmon", .5, math.radians(48))
elif k == "sky2": sky("osmon2", 1, math.radians(40))
else:
    tree("chinor", 9.5, sph(3.4), .24, 3, n=230, card=2.1); tree("terak", 13, lambda t: 1.25 * max(.1, math.sin(math.pi * min(1, .12 + t * .86)) ** .6), .17, 4, trunk_h=.16, n=190, card=1.6)
    tree("tut", 5.2, sph(1.9, .4), .15, 8, trunk_h=.42, n=120, card=1.45); tree("archa", 5.5, lambda t: 1.15 * (1 - t) ** .75 + .08, .1, 9, "needle", .05, 1.05, 190); tree("buta", 1.05, sph(.62, .4), .01, 2, "buta", .0, .75, 46)
