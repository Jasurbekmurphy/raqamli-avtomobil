# Avtomobil kuzovini parametrlar bo'yicha yasash (bpy). Uzunlik +Y (old tomon), eni X, balandlik Z, metrda.
import bpy, bmesh, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

MATS = {}
def mat(name, col, rough=.5, metal=0., coat=0., emit=None, alpha=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .04
    if emit: b.inputs["Emission Color"].default_value = (*emit, 1); b.inputs["Emission Strength"].default_value = 1
    MATS[name] = m; return m
def setup():
    mat("paint", (.75, .76, .78), .38, .35, 1); mat("glass", (.012, .016, .02), .04, .0); mat("black", (.012, .012, .013), .55); mat("gap", (.004, .004, .004), .9)
    mat("chrome", (.82, .83, .85), .12, 1.); mat("lamp", (.55, .6, .66), .06, .75); mat("led", (.95, .97, 1), .2, 0, 0, (.9, .95, 1)); mat("tail", (.32, .006, .008), .1); mat("tailb", (.5, .01, .01), .15, 0, 0, (.25, .0, .0))
    mat("amber", (.8, .28, .02), .15); mat("tyre", (.018, .018, .019), .85); mat("rim", (.55, .56, .58), .25, 1.); mat("disc", (.3, .3, .31), .4, 1.); mat("under", (.01, .01, .01), .95); mat("white", (.8, .8, .8), .5); mat("steel", (.33, .34, .36), .45, .8)

def se(a, n): c = math.cos(a); return math.copysign(abs(c) ** (2 / n), c)
def lerp(a, b, t): return a + (b - a) * t
def ss(t): t = max(0, min(1, t)); return t * t * (3 - 2 * t)
def curve(pts):
    """nuqtalar orqali silliq (monoton kubik) funksiya"""
    P = sorted(pts); X = [p[0] for p in P]; Y = [p[1] for p in P]; n = len(X); d = [(Y[i + 1] - Y[i]) / (X[i + 1] - X[i]) for i in range(n - 1)]
    m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [d[-1]]
    def f(x):
        if x <= X[0]: return Y[0]
        if x >= X[-1]: return Y[-1]
        i = max(j for j in range(n) if X[j] <= x); i = min(i, n - 2); h = X[i + 1] - X[i]; t = (x - X[i]) / h
        return (2 * t ** 3 - 3 * t * t + 1) * Y[i] + (t ** 3 - 2 * t * t + t) * h * m[i] + (-2 * t ** 3 + 3 * t * t) * Y[i + 1] + (t ** 3 - t * t) * h * m[i + 1]
    return f

def loft(rings, cap=6, crown=0., close_bottom=False):
    """rings: [[(x,y,z)...K]] ; tepasi x bo'yicha qisqarib yopiladi, crown — markaz ko'tarilishi"""
    bm = bmesh.new(); K = len(rings[0]); rows = [[bm.verts.new(p) for p in r] for r in rings]
    top = rings[-1]; w = max(abs(p[0]) for p in top)
    for c in range(1, cap + 1):
        s = 1 - c / cap; row = []
        for p in top:
            x = p[0] * s; z = p[2] + crown * (1 - (x / w) ** 2) - crown * (1 - (p[0] / w) ** 2); row.append(bm.verts.new((x, p[1], z)))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(K):
            q = (a[k], a[(k + 1) % K], b[(k + 1) % K], b[k])
            try: bm.faces.new(q)
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if sum(f.normal.z * f.calc_area() for f in bm.faces if f.normal.z > .7) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return bm

class Skin:
    """Asl silliq sirt: kesilgandan keyin ham normallar undan olinadi"""
    def __init__(s, bm, sharp=None):
        s.bm = bm; bm.normal_update(); bm.verts.ensure_lookup_table(); s.sm = bm.copy(); bmesh.ops.triangulate(s.sm, faces=s.sm.faces); s.sm.normal_update(); s.sm.faces.ensure_lookup_table(); s.tree = BVHTree.FromBMesh(s.sm); s.slots = []
        for f in bm.faces: f.material_index = 0
        s.slots.append("paint")
    def slot(s, n):
        if n not in s.slots: s.slots.append(n)
        return s.slots.index(n)
    def cut(s, poly, ax, m, flt=None, delete=False):
        """poly: 2D ko'pburchak; ax: 'x' (yondan: y,z), 'y' (old/orqadan: x,z), 'z' (tepadan: x,y)"""
        i, j = {"x": (1, 2), "y": (0, 2), "z": (0, 1)}[ax]; bm = s.bm; P = [Vector(p) for p in poly]; n = len(P); bb = (min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P)); ok = flt or (lambda c, nn: True); E = 1e-5
        def near(f, x0, x1, y0, y1):
            a = [v.co[i] for v in f.verts]; b = [v.co[j] for v in f.verts]; return max(a) > x0 - E and min(a) < x1 + E and max(b) > y0 - E and min(b) < y1 + E and ok(f.calc_center_median(), f.normal)
        for k in range(n):
            a, b = P[k], P[(k + 1) % n]; d = b - a
            if d.length < 1e-6: continue
            F = [f for f in bm.faces if near(f, min(a.x, b.x), max(a.x, b.x), min(a.y, b.y), max(a.y, b.y))]
            if not F: continue
            co = Vector((0, 0, 0)); co[i], co[j] = a; no = Vector((0, 0, 0)); no[i], no[j] = -d.y, d.x
            g = set(F); [g.update(f.verts) or g.update(f.edges) for f in F]
            bmesh.ops.bisect_plane(bm, geom=list(g), dist=1e-5, plane_co=co, plane_no=no)
        def inside(x, y):
            r = False
            for k in range(n):
                a, b = P[k], P[(k + 1) % n]
                if (a.y > y) != (b.y > y) and x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x: r = not r
            return r
        bm.normal_update(); hit = [f for f in bm.faces if near(f, *bb) and inside(*(lambda c: (c[i], c[j]))(f.calc_center_median()))]
        if delete: bmesh.ops.delete(bm, geom=hit, context="FACES")
        elif m is not None:
            si = s.slot(m)
            for f in hit: f.material_index = si
        return hit
    def obj(s, name):
        bm = s.bm; bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges); me = bpy.data.meshes.new(name); bm.to_mesh(me)
        for m in s.slots: me.materials.append(MATS[m])
        N = []
        for v in me.vertices:
            loc, nn, fi, _ = s.tree.find_nearest(v.co); f = s.sm.faces[fi]; a, b, c = f.verts
            n = barycentric_transform(loc, a.co, b.co, c.co, a.normal, b.normal, c.normal); N.append(n.normalized() if n.length > .1 else nn)
        me.normals_split_custom_set_from_vertices(N); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def mir(p): return [(-x, y) for x, y in p]
def rnd(poly, r=.03, seg=3):
    """burchaklarni yumaloqlash"""
    out = []; n = len(poly)
    for k in range(n):
        a, b, c = Vector(poly[k - 1]), Vector(poly[k]), Vector(poly[(k + 1) % n]); u, v = a - b, c - b; q = min(r, u.length * .45, v.length * .45); p0, p1 = b + u.normalized() * q, b + v.normalized() * q
        for t in range(seg + 1): t /= seg; out.append(tuple((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1))
    return out
def grow(poly, d):
    P = [Vector(p) for p in poly]; n = len(P); A = sum(P[k - 1].x * P[k].y - P[k].x * P[k - 1].y for k in range(n)); sg = 1 if A > 0 else -1; o = []
    for k in range(n):
        u = (P[k] - P[k - 1]); v = (P[(k + 1) % n] - P[k])
        u = u.normalized() if u.length > 1e-7 else v.normalized(); v = v.normalized() if v.length > 1e-7 else u
        t = (u + v); t = t.normalized() if t.length > 1e-6 else u; nn = Vector((t.y, -t.x)) * sg; q = max(.5, nn.dot(Vector((u.y, -u.x)) * sg)); o.append(tuple(P[k] + nn * d / q))
    return o
def strip(pts, w):
    L, R = [], []; P = [Vector(p) for p in pts]
    for k, p in enumerate(P):
        d = (P[min(k + 1, len(P) - 1)] - P[max(k - 1, 0)]).normalized(); n = Vector((-d.y, d.x)) * w / 2; L.append(tuple(p + n)); R.append(tuple(p - n))
    return L + R[::-1]
def circ(cx, cy, r, n=28, a0=0, a1=2 * math.pi): return [(cx + r * math.cos(a0 + (a1 - a0) * k / n), cy + r * math.sin(a0 + (a1 - a0) * k / n)) for k in range(n if a1 - a0 > 6.2 else n + 1)]

def mesh(name, V, F, mats, fm=None, smooth=True, loc=(0, 0, 0)):
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); [me.materials.append(MATS[m]) for m in mats]
    if fm: me.polygons.foreach_set("material_index", fm)
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons)); me.validate(); me.update(); o = bpy.data.objects.new(name, me); o.location = loc; bpy.context.collection.objects.link(o); return o
def rbox(name, size, loc, m, r=.02, seg=2, rot=(0, 0, 0)):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, "co", Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))) for v in bm.verts]
    if r: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, min(size) * .45), segments=seg, affect="EDGES", profile=.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); me.materials.append(MATS[m]); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.7); o = bpy.data.objects.new(name, me); o.location = loc; o.rotation_euler = rot; bpy.context.collection.objects.link(o); return o

def lathe(prof, n, y0=0):
    """prof: [(r, x)] — X o'qi atrofida aylantirish"""
    V = [(x, r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for r, x in prof for k in range(n)]
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]; return V, F
def wheel(name, r, w, loc, side, rimr=.66, spokes=5, steel=False, n=26):
    """side: +1 o'ng (tashqi tomoni +X)"""
    h = w / 2; R = r * rimr; tyre = [(R, -h * .85), (R + .02, -h), (r - .03, -h), (r - .006, -h * .8), (r, -h * .5), (r, h * .5), (r - .006, h * .8), (r - .03, h), (R + .02, h), (R + .004, h * .9)]
    V, F = lathe(tyre, n); fm = [0] * len(F); V0 = len(V)
    A, B = lathe([(R + .004, h * .9), (R - .012, h * .86), (R - .022, h * .55), (R - .03, -h * .7)], n); F += [tuple(i + V0 for i in f) for f in B]; V += A; fm += [1] * len(B)
    V0 = len(V); A, B = lathe([(R - .03, -h * .1), (.02, -h * .1)], 14); F += [tuple(i + V0 for i in f) for f in B]; V += A; fm += [2] * len(B)
    V0 = len(V); hub = .062; A, B = lathe([(hub, h * .1), (hub, h * .66), (hub * .75, h * .78), (.001, h * .8)], 20); F += [tuple(i + V0 for i in f) for f in B]; V += A; fm += [1] * len(B)
    def spoke(a, w0, w1, x0, x1, th):
        nonlocal V, F, fm; V0 = len(V); c, s = math.cos(a), math.sin(a)
        for rr, ww, xx in ((hub * .8, w0, x0), ((hub + R) / 2, (w0 + w1) * .46, (x0 + x1) / 2 + .004), (R - .014, w1, x1)):
            for q, dx in ((-1, -th), (-.8, 0), (.8, 0), (1, -th)): V.append((xx + dx, rr * c - q * ww / 2 * s, rr * s + q * ww / 2 * c))
        for i in range(2):
            for k in range(3): F.append((V0 + i * 4 + k, V0 + i * 4 + k + 1, V0 + i * 4 + k + 5, V0 + i * 4 + k + 4)); fm.append(1)
    if steel: 
        V0 = len(V); A, B = lathe([(R - .02, h * .5), (R * .8, h * .66), (R * .5, h * .5), (hub, h * .62)], 28); F += [tuple(i + V0 for i in f) for f in B]; V += A; fm += [1] * len(B)
    else:
        for k in range(spokes):
            a = 2 * math.pi * k / spokes
            for da in ((-.16, .16) if spokes <= 6 else (0,)): spoke(a + da, .035, .05, h * .62, h * .72, .035)
    V = [(x * side, y, z) for x, y, z in V]; F = [f[::-1] if side < 0 else f for f in F]
    o = mesh(name, V, F, ["tyre", "rim", "disc"], fm, True, loc); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=[f for f in bm.faces if f.material_index != 1 or True]); bm.to_mesh(o.data); o.data.set_sharp_from_angle(angle=.6); return o

def body(p):
    """p: L,W, zb, top[(y,z)] kapot-belbog'-yukxona chizig'i, fr[(z,dy)] old profil, rr orqa, side[(z,k)] yon profil, nf,nr"""
    h = p["L"] / 2; zt = curve(p["top"]); fr, rr, sd = curve(p["fr"]), curve(p["rr"]), curve(p["side"]); K = int(p.get("K", 132) * .68) // 4 * 4; J = int(p.get("J", 22) * .8); r = p.get("r", .045); W = p["W"] / 2; zb = p["zb"]; rings = []
    line = p.get("line")
    def ring(t, inset=0, dz=0):
        R = []
        for k in range(K):
            a = 2 * math.pi * (k + .5) / K; fwd = math.cos(a) > 0; n = p["nf"] if fwd else p["nr"]; c = se(a, n); s = se(a - math.pi / 2, n)
            y = c * h; z = zb + t * (zt(y) - r - zb); ye = h - (fr(z) if fwd else rr(z)) - inset; y = c * ye; z = zb + t * (zt(y) - r - zb) + dz
            x = s * (W * sd(z) - inset) * (1 - p.get("tap", .05) * max(0, (abs(c) - .45) / .55) ** 2)
            if line and abs(s) > .75:
                for (y0, z0, y1, z1, amp, sig) in line:
                    zl = lerp(z0, z1, (y - y0) / (y1 - y0)); x += math.copysign(amp * math.exp(-((z - zl) / sig) ** 2) * ss((y - y0) / .3) * ss((y1 - y) / .3) if z <= zl else amp * math.exp(-((z - zl) / (sig * .35)) ** 2) * ss((y - y0) / .3) * ss((y1 - y) / .3), x)
            for wy, wr in p.get("flare", []):
                d = math.hypot(y - wy, z - p["wr"]); 
                if abs(s) > .7: x += math.copysign(p.get("fl", .016) * math.exp(-((d - wr) / .055) ** 2), x)
            R.append((x, y, z))
        return R
    for j in range(J + 1): rings.append(ring(j / J))
    for q in (.35, .7, 1): a = q * math.pi / 2; rings.append(ring(1, r * (1 - math.cos(a)), r * math.sin(a)))
    return Skin(loft(rings, 7, p.get("crown", .035)))
def cabin(p):
    """p: z0, H, f0,f1 (oyna osti / tom boshi), r0,r1, w0,w1, nf,nr"""
    K = 72; J = 9; rings = []; r = p.get("r", .06); H = p["H"] - p.get("crown", .03); bow = p.get("bow", .04); hw = p.get("bulge", .02)
    ym = (p["f1"] + p["r1"]) / 2; hl = (p["f1"] - p["r1"]) / 2; drop = p.get("drop", (.05, .06))
    def ring(t, inset=0, dz=0):
        R = []; f = lerp(p["f0"], p["f1"], t) + bow * 4 * t * (1 - t) - inset; b = lerp(p["r0"], p["r1"], t) - p.get("bowr", .04) * 4 * t * (1 - t) + inset; w = lerp(p["w0"], p["w1"], t) + hw * 4 * t * (1 - t) - inset
        for k in range(K):
            a = 2 * math.pi * (k + .5) / K; fwd = math.cos(a) > 0; n = p["nf"] if fwd else p["nr"]; c = se(a, n); s = se(a - math.pi / 2, n); y = (f + b) / 2 + c * (f - b) / 2; u = (y - ym) / hl; ztop = H - (drop[0] if u > 0 else drop[1]) * min(1.3, abs(u)) ** 2.4
            z = p["z0"] + t * (ztop - r - p["z0"]) + dz; R.append((s * w, y, z))
        return R
    for j in range(J + 1): rings.append(ring(j / J))
    for q in (.3, .6, .85, 1): a = q * math.pi / 2; rings.append(ring(1, r * (1 - math.cos(a)), r * math.sin(a)))
    return Skin(loft(rings, 6, p.get("crown", .03)))
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); setup()
def export(path, name):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]; ws = [o for o in objs if o.name.startswith(("wheel", "plate"))]; rest = [o for o in objs if o not in ws]
    with bpy.context.temp_override(active_object=rest[0], selected_editable_objects=rest, selected_objects=rest, object=rest[0]): bpy.ops.object.join()
    rest[0].name = name
    ex = lambda q: bpy.ops.export_scene.gltf(filepath=q, export_format="GLB", export_yup=True, export_apply=True, export_texcoords=True, export_materials="EXPORT")
    cnt = lambda: sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
    ex(path); a = cnt()
    for o in [rest[0]] + [w for w in ws if w.name.startswith("wheel")]:
        d = o.modifiers.new("d", "DECIMATE"); d.ratio = .2 if o is rest[0] else .22; bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    ex(path.replace(".glb", "_l.glb")); print(name, "uchburchak", a, "->", cnt())
def render(out, cam=(4.2, 5.2, 1.9), tgt=(0, .1, .62), res=(800, 450), spp=10, col=None, lens=50):
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; sky = nt.nodes.new("ShaderNodeTexSky"); sky.sun_elevation = .6; sky.sun_rotation = 2.4; sky.sun_disc = True; nt.links.new(sky.outputs[0], nt.nodes["Background"].inputs[0]); nt.nodes["Background"].inputs[1].default_value = .12
    if col: MATS["paint"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*col, 1)
    g = mesh("yer", [(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [(0, 1, 2, 3)], ["steel"]); gm = bpy.data.materials.new("yer"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.12, .12, .125, 1); gm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .8; g.data.materials[0] = gm
    c = bpy.data.cameras.new("c"); c.lens = lens; co = bpy.data.objects.new("c", c); co.location = cam; co.rotation_euler = (Vector(tgt) - Vector(cam)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(co); sc.camera = co; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
