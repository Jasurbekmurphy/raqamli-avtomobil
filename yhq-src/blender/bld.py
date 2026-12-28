# Binolar: devor, deraza o'yig'i, balkon, panjara — haqiqiy geometriya. Oldi -Y (glTF +Z). Metrda.
import bpy, math, random, sys
OUT = "/tmp/w/app/public/models/"
TILE = dict(plaster=4., brick=2., concrete=4., roof=2.4, girih=1.8, paver=2.)
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))
class B:
    def __init__(s, name, seed=1): s.n = name; s.V = []; s.F = []; s.M = []; s.U = []; s.C = []; s.mats = []; s.rg = random.Random(seed); s.signs = []
    def m(s, n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def poly(s, P, mat, ao=1., uv=None):
        k = len(s.V); s.V += P; s.F.append(tuple(range(k, k + len(P)))); s.M.append(s.m(mat)); t = TILE.get(mat.split("_")[0].split("#")[0], 1.); ax, ay, az = [sum((P[i][(q + 1) % 3] - P[i - 1][(q + 1) % 3]) * (P[i][(q + 2) % 3] + P[i - 1][(q + 2) % 3]) for i in range(len(P))) for q in range(3)]
        for i, p in enumerate(P):
            if uv: s.U.append(uv[i])
            elif abs(az) >= max(abs(ax), abs(ay)) * .98: s.U.append((p[0] / t, p[1] / t))
            elif abs(ax) > abs(ay): s.U.append((p[1] / t, p[2] / t))
            else: s.U.append((p[0] / t, p[2] / t))
            a = ao[i % 4] if isinstance(ao, list) else ao
            s.C.append((a, a, a, 1) if not isinstance(a, tuple) else (*a, 1))
    def box(s, x0, x1, y0, y1, z0, z1, mat, ao=1., top=None, bottom=True):
        a, b, c, d, e, f, g, h = (x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0), (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)
        for q in ((a, b, f, e), (b, c, g, f), (c, d, h, g), (d, a, e, h)): s.poly(list(q), mat, ao)
        s.poly([e, f, g, h], top or mat, ao); bottom and s.poly([d, c, b, a], mat, ao * .55 if not isinstance(ao, (list, tuple)) else .5)
    # fasad: o'ng (u) yo'nalish va tashqi normal bo'yicha nuqta
    def P(s, fr, u, z, d=0): o, ux, uy = fr; nx, ny = uy, -ux; return (o[0] + ux * u + nx * d, o[1] + uy * u + ny * d, z)
    def q(s, fr, u0, u1, z0, z1, d, mat, ao=1.): s.poly([s.P(fr, u0, z0, d), s.P(fr, u1, z0, d), s.P(fr, u1, z1, d), s.P(fr, u0, z1, d)], mat, ao)
    def fbox(s, fr, u0, u1, z0, z1, d0, d1, mat, ao=1.):
        p = lambda u, z, d: s.P(fr, u, z, d)
        s.q(fr, u0, u1, z0, z1, d1, mat, ao); s.poly([p(u0, z0, d0), p(u0, z0, d1), p(u0, z1, d1), p(u0, z1, d0)], mat, ao); s.poly([p(u1, z0, d1), p(u1, z0, d0), p(u1, z1, d0), p(u1, z1, d1)], mat, ao)
        s.poly([p(u0, z1, d1), p(u1, z1, d1), p(u1, z1, d0), p(u0, z1, d0)], mat, ao); s.poly([p(u0, z0, d0), p(u1, z0, d0), p(u1, z0, d1), p(u0, z0, d1)], mat, .5)
    def glass(s, fr, u0, u1, z0, z1, d, lit=.12, base=.05):
        r = s.rg.random(); c = (base * .8, base, base * 1.15)
        if r < .28: k = s.rg.uniform(.25, .5); c = (k, k * .95, k * .86)
        elif r < .28 + lit: c = (.8, .62, .36)
        s.q(fr, u0, u1, z0, z1, d, "glass", c)
        if .14 < r < .28 and u1 - u0 > .8: k = s.rg.uniform(.35, .65); s.q(fr, u0, lerp(u0, u1, k), z0, z1, d + .004, "glass", (.05, .06, .07))
    def window(s, fr, u0, u1, z0, z1, wall, rec=.18, frame="frame", mul=1, sill=True, tr=0, lit=.12):
        p = lambda u, z, d=0: s.P(fr, u, z, d)
        s.poly([p(u0, z1, 0), p(u1, z1, 0), p(u1, z1, -rec), p(u0, z1, -rec)][::-1], wall, .5); s.poly([p(u0, z0, 0), p(u1, z0, 0), p(u1, z0, -rec), p(u0, z0, -rec)], wall, .85)
        s.poly([p(u0, z0, 0), p(u0, z0, -rec), p(u0, z1, -rec), p(u0, z1, 0)], wall, .68); s.poly([p(u1, z0, -rec), p(u1, z0, 0), p(u1, z1, 0), p(u1, z1, -rec)], wall, .68)
        w = (u1 - u0) / mul; f = .055
        for k in range(mul): s.glass(fr, u0 + k * w + f / 2, u0 + (k + 1) * w - f / 2, z0 + f, z1 - f, -rec, lit)
        s.q(fr, u0, u1, z0, z0 + f, -rec + .02, frame, .9); s.q(fr, u0, u1, z1 - f, z1, -rec + .02, frame, .6)
        for k in range(mul + 1): c = u0 + k * w; s.q(fr, max(u0, c - f / 2 - (0 if 0 < k < mul else f / 2)), min(u1, c + f / 2 + (0 if 0 < k < mul else f / 2)), z0, z1, -rec + .021, frame, .85)
        if tr: s.q(fr, u0, u1, z1 - tr - f / 2, z1 - tr + f / 2, -rec + .022, frame, .85)
        if sill: s.fbox(fr, u0 - .06, u1 + .06, z0 - .06, z0, 0, .09, "metal", .9)
    def wall(s, fr, L, z0, z1, holes, mat, ao=1.):
        """bitta qavat devori; holes: [(u0,u1,a,b)] chapdan o'ngga"""
        c = 0
        for u0, u1, a, b in sorted(holes):
            if u0 > c: s.q(fr, c, u0, z0, z1, 0, mat, ao)
            if a > z0: s.q(fr, u0, u1, z0, a, 0, mat, ao)
            if b < z1: s.q(fr, u0, u1, b, z1, 0, mat, ao)
            c = u1
        if c < L: s.q(fr, c, L, z0, z1, 0, mat, ao)
    def ac(s, fr, u, z): s.fbox(fr, u, u + .78, z, z + .55, .06, .36, "metal", .95); s.q(fr, u + .08, u + .5, z + .06, z + .49, .362, "dark", .7)
    def sign(s, fr, u0, u1, z0, z1, d): s.fbox(fr, u0, u1, z0, z1, d - .12, d - .01, "dark"); s.signs.append([s.P(fr, u0, z0, d), s.P(fr, u1, z0, d), s.P(fr, u1, z1, d), s.P(fr, u0, z1, d)])
    def shop(s, fr, L, z1, wall, bay=4.2):
        n = max(1, round(L / bay)); w = L / n; H = []
        for k in range(n):
            a, b = k * w + .3, (k + 1) * w - .3; H.append((a, b, .25, z1 - .95)); dr = a + (b - a) * .36 if k % 2 == 0 else None
            s.window(fr, a, b, .25, z1 - .95, wall, .22, "dark", 3, False, .55, .6)
            if dr: s.q(fr, dr, dr + .95, .02, z1 - 1.5, -.12, "dark", .8); s.q(fr, dr + .08, dr + .87, .15, z1 - 1.6, -.11, "glass", (.2, .17, .12)); s.fbox(fr, dr - .2, dr + 1.15, 0, .14, 0, .5, "concrete", .9)
            s.sign(fr, a, b, z1 - .85, z1 - .15, .16)
            if s.rg.random() < .5: d = 1.15; p = lambda u, z, q: s.P(fr, u, z, q); m = s.rg.choice(["awn_r", "awn_g", "awn_b"]); s.poly([p(a, z1 - 1.35, d), p(b, z1 - 1.35, d), p(b, z1 - .92, .1), p(a, z1 - .92, .1)], m); s.poly([p(a, z1 - .92, .1), p(b, z1 - .92, .1), p(b, z1 - 1.35, d), p(a, z1 - 1.35, d)], m, .5); s.q(fr, a, b, z1 - 1.52, z1 - 1.35, d, m, .9)
        s.wall(fr, L, 0, z1, H, wall, .92)
    def frames(s, w, d): return [((-w / 2, -d / 2), 1, 0), ((w / 2, -d / 2), 0, 1), ((w / 2, d / 2), -1, 0), ((-w / 2, d / 2), 0, -1)], [w, d, w, d]
    def flat(s, w, d, H, wall, par=.7, stuff=True):
        s.poly([(-w / 2, -d / 2, H), (w / 2, -d / 2, H), (w / 2, d / 2, H), (-w / 2, d / 2, H)], "concrete", .7)
        for x0, x1, y0, y1 in ((-w / 2 - .1, w / 2 + .1, -d / 2 - .1, -d / 2 + .2), (-w / 2 - .1, w / 2 + .1, d / 2 - .2, d / 2 + .1), (-w / 2 - .1, -w / 2 + .2, -d / 2 + .2, d / 2 - .2), (w / 2 - .2, w / 2 + .1, -d / 2 + .2, d / 2 - .2)): s.box(x0, x1, y0, y1, H - .02, H + par, wall)
        if stuff: s.box(-2, 2, -1, 2.4, H, H + 2.6, wall); s.box(w / 4, w / 4 + 1.4, 0, 1, H, H + 1.1, "metal")
    def done(s):
        bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new(s.n); me.from_pydata(s.V, [], s.F)
        C = dict(glass=(1, 1, 1), frame=srgb("e6e6e2"), dark=srgb("23272b"), metal=srgb("b9bcbd"), awn_r=srgb("a8322c"), awn_g=srgb("2f6b46"), awn_b=srgb("2a5688"), lamp=(1, .9, .7))
        for m in s.mats:
            k = bpy.data.materials.new(m); k.use_nodes = True; b = k.node_tree.nodes["Principled BSDF"]; c = srgb(m.split("#")[1]) if "#" in m else C.get(m, (1, 1, 1)); b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = .06 if m == "glass" else .85; me.materials.append(k)
        me.polygons.foreach_set("material_index", s.M); u = me.uv_layers.new(); u.data.foreach_set("uv", [v for q in s.U for v in q]); a = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER"); a.data.foreach_set("color", [v for q in s.C for v in q]); me.color_attributes.active_color = a; me.update(); o = bpy.data.objects.new(s.n, me); bpy.context.collection.objects.link(o)
        for i, q in enumerate(s.signs):
            g = bpy.data.meshes.new("sign"); g.from_pydata(q, [], [(0, 1, 2, 3)]); uu = g.uv_layers.new(); [setattr(uu.data[j], "uv", t) for j, t in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]; k = bpy.data.materials.get("signm") or bpy.data.materials.new("signm"); g.materials.append(k); so = bpy.data.objects.new(f"sign-{i}", g); bpy.context.collection.objects.link(so)
        bpy.ops.export_scene.gltf(filepath=OUT + "b_" + s.n + ".glb", export_format="GLB", export_yup=True, export_vertex_color="ACTIVE", export_normals=True, export_image_format="NONE"); print(s.n, "yuz", sum(len(f) - 2 for f in s.F))
def lerp(a, b, t): return a + (b - a) * t

def panel(name, floors, bays, wall, acc, seed, shop=True, lat=False):
    """Toshkent panel uyi: lodjiyalar, bezakli panel, konditsionerlar"""
    b = B(name, seed); bw = 3.3; w = bays * bw; d = 12; fh = 2.95; z = 3.9 if shop else .9; fr, Ls = b.frames(w, d); A = f"plaster#{wall}"; O = f"plaster_a#{acc}"
    if shop: b.shop(fr[0], w, 3.9, A); [b.wall(fr[k], Ls[k], 0, 3.9, [], A, [.6, .6, 1, 1]) for k in (1, 2, 3)]
    else:
        for k in range(4): b.wall(fr[k], Ls[k], 0, .9, [], "concrete", [.6, .6, .9, .9])
    for f in range(floors):
        a = z + f * fh; t = a + fh
        for k in (0, 2):
            H = []
            for i in range(bays):
                u = i * bw; log = (i % 5 in (1, 3)) if bays > 4 else i % 2 == 1
                if log:  # lodjiya
                    H.append((u + .12, u + bw - .12, a + .02, t - .18)); q0, q1 = u + .12, u + bw - .12; D = 1.15; p = lambda uu, zz, dd: b.P(fr[k], uu, zz, dd)
                    gl = b.rg.random() < .6
                    b.fbox(fr[k], q0, q1, a + .02, a + 1.05, -.1, .42, O if b.rg.random() < .8 else A, .97); 
                    if lat and f % 2 == 0: [b.fbox(fr[k], q0 + .1 + j * .3, q0 + .2 + j * .3, a + .15, a + .92, .42, .48, "plaster#f2efe6", .95) for j in range(int((q1 - q0 - .2) / .3) + 1)]
                    if gl:
                        n = 4; ww = (q1 - q0) / n; [b.glass(fr[k], q0 + j * ww + .03, q0 + (j + 1) * ww - .03, a + 1.1, t - .22, .36) for j in range(n)]; [b.fbox(fr[k], q0 + j * ww - .03, q0 + j * ww + .03, a + 1.05, t - .18, .32, .40, "frame", .95) for j in range(n + 1)]; b.fbox(fr[k], q0, q1, t - .24, t - .1, -.1, .44, A, .9); b.poly([p(q0, a + 1.05, .42), p(q0, a + 1.05, -.1), p(q0, t - .18, -.1), p(q0, t - .18, .42)][::-1], "glass", .1); b.poly([p(q1, a + 1.05, -.1), p(q1, a + 1.05, .42), p(q1, t - .18, .42), p(q1, t - .18, -.1)][::-1], "glass", .1)
                    else:
                        b.q(fr[k], q0, q1, a, t, -D, A, [.45, .45, .3, .3]); b.poly([p(q0, a, 0), p(q0, a, -D), p(q0, t, -D), p(q0, t, 0)], A, .45); b.poly([p(q1, a, -D), p(q1, a, 0), p(q1, t, 0), p(q1, t, -D)], A, .45); b.poly([p(q0, t - .18, -D), p(q1, t - .18, -D), p(q1, t - .18, 0), p(q0, t - .18, 0)], A, .35); b.glass(fr[k], q0 + .5, q0 + 1.3, a + .1, a + 2.2, -D + .02); b.glass(fr[k], q0 + 1.45, q1 - .3, a + .9, a + 2.2, -D + .02); b.fbox(fr[k], q0, q1, a - .1, a + .04, -.1, .44, A, .9)
                else:
                    c0, c1 = u + .85, u + bw - .85; H.append((c0, c1, a + .85, a + 2.35)); b.window(fr[k], c0, c1, a + .85, a + 2.35, A, .16, "frame", 2)
                    if b.rg.random() < .35: b.ac(fr[k], u + .06, a + .3)
                    if k == 0 and f % 3 == 2: b.fbox(fr[k], c0, c1, a + .15, a + .62, 0, .05, O)
            b.wall(fr[k], w, a, t, H, A)
            if f: b.q(fr[k], 0, w, a - .025, a + .025, .004, "dark", .7)
        for k in (1, 3):
            b.wall(fr[k], d, a, t, [(d / 2 - .7, d / 2 + .7, a + .85, a + 2.35)], A, .97); b.window(fr[k], d / 2 - .7, d / 2 + .7, a + .85, a + 2.35, A, .16, "frame", 2)
            b.q(fr[k], 0, d, a - .02, a + .02, .004, "dark", .7)
    H = z + floors * fh
    if lat: # yon devordagi koshinli bezak
        for k in (1, 3): b.fbox(fr[k], 1.2, 4.2, z + .4, H - .6, 0, .06, "girih"); b.fbox(fr[k], d - 4.2, d - 1.2, z + .4, H - .6, 0, .06, "girih")
    b.flat(w, d, H, A); b.done()
def novo(name, floors, bays, c1, c2, seed):
    """zamonaviy ko'p qavatli uy"""
    b = B(name, seed); bw = 3.8; w = bays * bw; d = 14; fh = 3.1; z = 4.6; fr, Ls = b.frames(w, d); A = f"plaster#{c1}"; O = f"plaster_a#{c2}"; b.shop(fr[0], w, 4.6, O, 5); [b.wall(fr[k], Ls[k], 0, 4.6, [], O, [.6, .6, 1, 1]) for k in (1, 2, 3)]
    for f in range(floors):
        a = z + f * fh; t = a + fh
        for k in range(4):
            n = max(1, round(Ls[k] / bw)); q = Ls[k] / n; H = []
            for i in range(n):
                u = i * q; bal = k in (0, 2) and i % 3 == 1; dk = i % 3 == 0
                if bal:
                    H.append((u + .25, u + q - .25, a + .1, t - .3)); b.window(fr[k], u + .25, u + q - .25, a + .1, t - .3, A, .2, "dark", 3, False); b.fbox(fr[k], u, u + q, a - .08, a + .08, 0, 1.35, A, .95); b.fbox(fr[k], u + .04, u + q - .04, a + .15, a + 1.1, 1.27, 1.31, "glass", (.12, .15, .16)); b.fbox(fr[k], u, u + q, a + 1.1, a + 1.16, 1.25, 1.33, "metal"); b.fbox(fr[k], u, u + .12, a + .08, t - .08, 0, 1.35, O, .9)
                else: H.append((u + .7, u + q - .7, a + .55, a + 2.6)); b.window(fr[k], u + .7, u + q - .7, a + .55, a + 2.6, O if dk else A, .24, "dark", 2, True); f % 2 == i % 2 and k != 2 and b.ac(fr[k], u + .02, a + .1)
            c = 0
            for i in range(n):
                hh = [(x0 - i * q, x1 - i * q, y0, y1) for x0, x1, y0, y1 in H if i * q <= x0 < (i + 1) * q]; o, ux, uy = fr[k]; b.wall(((o[0] + ux * i * q, o[1] + uy * i * q), ux, uy), q, a, t, hh, O if i % 3 == 0 else A)
    H = z + floors * fh; b.flat(w, d, H, A, 1.1); b.box(-w / 2 - .5, w / 2 + .5, -d / 2 - .5, d / 2 + .5, H + 1.1, H + 1.32, O); b.done()
def brick4(name, floors, bays, seed):
    b = B(name, seed); bw = 3.2; w = bays * bw; d = 11; fh = 3.1; z = 4; fr, Ls = b.frames(w, d); b.shop(fr[0], w, 4, "plaster#d9cfba"); [b.wall(fr[k], Ls[k], 0, 4, [], "brick", [.6, .6, 1, 1]) for k in (1, 2, 3)]
    for f in range(floors):
        a = z + f * fh; t = a + fh
        for k in range(4):
            n = max(1, round(Ls[k] / bw)); q = Ls[k] / n; H = []
            for i in range(n):
                u = i * q + q / 2; H.append((u - .75, u + .75, a + .8, a + 2.45)); b.window(fr[k], u - .75, u + .75, a + .8, a + 2.45, "plaster#efe9da", .2, "frame", 2, True, .45); b.fbox(fr[k], u - .95, u + .95, a + 2.45, a + 2.65, 0, .08, "plaster#efe9da")
                if k == 0 and i % 3 == 1: b.fbox(fr[k], u - 1.3, u + 1.3, a - .05, a + .1, 0, 1.1, "concrete", .9); [b.fbox(fr[k], u - 1.28 + j * .2, u - 1.24 + j * .2, a + .1, a + 1.05, 1.02, 1.06, "dark") for j in range(13)]; b.fbox(fr[k], u - 1.3, u + 1.3, a + 1.05, a + 1.1, 1, 1.08, "dark")
                elif b.rg.random() < .25: b.ac(fr[k], u + .8, a + .1)
            b.wall(fr[k], Ls[k], a, t, H, "brick")
        for k in range(4): b.fbox(fr[k], -.06, Ls[k] + .06, a - .12, a + .02, 0, .1, "plaster#efe9da")
    H = z + floors * fh; o = .55; W, D = w / 2 + o, d / 2 + o; h = 2.6; [b.fbox(fr[k], -.3, Ls[k] + .3, H - .05, H + .25, 0, .45, "plaster#efe9da") for k in range(4)]; e = H + .22; r = W - D
    b.poly([(-W, -D, e), (W, -D, e), (r, 0, e + h), (-r, 0, e + h)], "roof"); b.poly([(W, D, e), (-W, D, e), (-r, 0, e + h), (r, 0, e + h)], "roof"); b.poly([(W, -D, e), (W, D, e), (r, 0, e + h)], "roof"); b.poly([(-W, D, e), (-W, -D, e), (-r, 0, e + h)], "roof"); b.box(-1, -.3, .4, 1.1, e + 1, e + 3, "brick"); b.done()
def office(name, floors, bays, seed, tint):
    b = B(name, seed); bw = 1.5; w = bays * bw; d = 16; fh = 3.6; fr, Ls = b.frames(w, d); H = 4.8 + floors * fh; S = "plaster#cfc6b4"
    for k in range(4):
        n = round(Ls[k] / bw); q = Ls[k] / n
        for f in range(floors):
            a = 4.8 + f * fh
            for i in range(n): b.glass(fr[k], i * q + .03, (i + 1) * q - .03, a + .75, a + fh, 0, .1); b.q(fr[k], i * q, (i + 1) * q, a, a + .75, 0, "glass", tint)
            b.fbox(fr[k], 0, Ls[k], a + .7, a + .78, 0, .1, "metal")
        for i in range(n + 1): b.fbox(fr[k], i * q - .035, i * q + .035, 4.8, H, 0, .14, "metal")
        if k: b.wall(fr[k], Ls[k], 0, 4.8, [], S, [.65, .65, 1, 1])
    b.shop(fr[0], w, 4.8, S, 6); [b.fbox(fr[k], u, u + 1.1, 0, H + 1, 0, .45, S) for k in range(4) for u in ((-.45, Ls[k] - .65) if k % 2 == 0 else (0, Ls[k] - 1.1))]; b.flat(w, d, H, S, 1.4); b.fbox(fr[0], w / 2 - 3.6, w / 2 + 3.6, 3.9, 4.2, 0, 2.6, "metal"); b.sign(fr[0], w / 2 - 3.2, w / 2 + 3.2, H + .1, H + 1.3, .3); b.done()
def hotel():
    """panjarali katta mehmonxona (Toshkent modernizmi uslubi)"""
    b = B("hotel", 5); w, d, fl, fh = 54, 13, 15, 3.0; N = 12; z = 5.2; S = "plaster#e4ddcc"; c = .0022
    pts = [(-w / 2 + w * i / N, -d / 2 + c * ((-w / 2 + w * i / N) ** 2) * -1 + c * (w / 2) ** 2 * 1) for i in range(N + 1)]; pts = [(x, -d / 2 + c * x * x * 1.6) for x, _ in pts]
    for i in range(N):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); fr = ((x0, y0), (x1 - x0) / L, (y1 - y0) / L)
        b.wall(fr, L, 0, .4, [], "concrete", .7); [b.glass(fr, j * L / 3 + .05, (j + 1) * L / 3 - .05, .4, z - .8, 0, .5) for j in range(3)]; [b.fbox(fr, j * L / 3 - .05, j * L / 3 + .05, 0, z, 0, .1, "dark") for j in range(4)]; b.fbox(fr, 0, L, z - .8, z, 0, .7, S)
        if i % 2 == 0: b.fbox(fr, -.3, .3, 0, z - .8, .2, .7, S)
        for f in range(fl):
            a = z + f * fh; b.glass(fr, .05, L / 2 - .05, a + .3, a + fh - .1, 0); b.glass(fr, L / 2 + .05, L - .05, a + .3, a + fh - .1, 0); b.q(fr, 0, L, a - .1, a + .3, .01, S, .7)
            # panjara
            for j in range(2):
                u = j * L / 2; m = u + L / 4; e = .11; P = lambda uu, zz, dd=.62: b.P(fr, uu, zz, dd)
                for A0, B0 in (((u, a), (m, a + fh / 2)), ((m, a + fh / 2), (u, a + fh)), ((u + L / 2, a), (m, a + fh / 2)), ((m, a + fh / 2), (u + L / 2, a + fh))):
                    dx, dz = B0[0] - A0[0], B0[1] - A0[1]; l = math.hypot(dx, dz); nx, nz = -dz / l * e, dx / l * e; A1 = [(A0[0] + nx, A0[1] + nz), (A0[0] - nx, A0[1] - nz), (B0[0] - nx, B0[1] - nz), (B0[0] + nx, B0[1] + nz)]; Q = [P(*t) for t in A1]; sg = 1 if dx * 1 > 0 else -1; b.poly(Q if sg > 0 else Q[::-1], S)
                    G0 = [P(*A1[1]), P(*A1[1], .3), P(*A1[2], .3), P(*A1[2])]; G1 = [P(*A1[0]), P(*A1[3]), P(*A1[3], .3), P(*A1[0], .3)]; b.poly(G0 if sg > 0 else G0[::-1], S, .6); b.poly(G1 if sg > 0 else G1[::-1], S, .85)
    H = z + fl * fh; back = [(x, y + d) for x, y in pts]
    for i in range(N): (x0, y0), (x1, y1) = back[i + 1], back[i]; L = math.hypot(x1 - x0, y1 - y0); fr = ((x0, y0), (x1 - x0) / L, (y1 - y0) / L); b.wall(fr, L, 0, H, [], S, [.7, .7, 1, 1]); b.poly([(*pts[i], H), (*pts[i + 1], H), (*back[i + 1], H), (*back[i], H)], "concrete", .8)
    for i, s in ((0, 0), (N, 1)): x, y = pts[i]; X, Y = back[i]; e = -.6 if i == 0 else .6; b.box(min(x, x + e), max(x, x + e), y - .8, Y, 0, H + 1.5, S)
    for i in range(N): (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); b.fbox(((x0, y0), (x1 - x0) / L, (y1 - y0) / L), 0, L, H - .1, H + 1.5, -.3, .75, S)
    b.sign(((-9, -d / 2 - .8), 1, 0), 0, 18, H + 1.6, H + 4.2, 0); b.done()
def row(name, n, seed):
    """bir qavatli do'konlar va choyxona qatori"""
    b = B(name, seed); w = n * 5; d = 9; fr, Ls = b.frames(w, d); wl = "plaster#e3d3b2"; b.shop(fr[0], w, 4.1, wl, 5); [b.wall(fr[k], Ls[k], 0, 4.1, [], wl, [.6, .6, 1, 1]) for k in (1, 2, 3)]; [b.fbox(fr[k], -.3, Ls[k] + .3, 4.05, 4.4, 0, .4, "plaster_a#8f6b46") for k in range(4)]; W, D, e = w / 2 + .6, d / 2 + .6, 4.4; h = 1.9
    b.poly([(-W, -D, e), (W, -D, e), (W, 0, e + h), (-W, 0, e + h)], "roof"); b.poly([(W, D, e), (-W, D, e), (-W, 0, e + h), (W, 0, e + h)], "roof"); b.poly([(W, -D, e), (W, D, e), (W, 0, e + h)], wl); b.poly([(-W, D, e), (-W, -D, e), (-W, 0, e + h)], wl)
    for i in range(n + 1): x = -w / 2 + i * 5; b.box(x - .09, x + .09, -d / 2 - 2.2, -d / 2 - 2.02, 0, 3.4, "plaster_a#6e4a2c")
    b.box(-w / 2 - .2, w / 2 + .2, -d / 2 - 2.3, -d / 2, 3.4, 3.55, "plaster_a#7c5836", 1); b.done()
def house(name, seed, roof2=False):
    """mahalla hovlisi: devor, darvoza, tom"""
    b = B(name, seed); w = 15; wl = "plaster#" + b.rg.choice(["e8dcc0", "dfe3df", "ead9c9"]); y = -4.5; fr = ((-w / 2, y), 1, 0); g0, g1 = 9.4, 12.8
    H = [(g0, g1, 0, 2.55)] + [(u, u + 1.4, 1.35, 2.75) for u in (1.2, 4.0, 6.6)]; b.wall(fr, w, 0, 3.4, H, wl, .95); b.q(fr, 0, g0, 0, .7, .03, "concrete", .8); b.q(fr, g1, w, 0, .7, .03, "concrete", .8)
    for u in (1.2, 4.0, 6.6): b.window(fr, u, u + 1.4, 1.35, 2.75, wl, .2, "plaster_a#5d3b22", 2); [b.fbox(fr, u + .1 + j * .24, u + .13 + j * .24, 1.35, 2.75, .02, .05, "dark") for j in range(6)]
    gc = "plaster_a#" + b.rg.choice(["2d5f4c", "5b3a24", "27506e"]); b.q(fr, g0, g1, .05, 2.5, -.1, gc, [.8, .8, 1, 1]); [b.fbox(fr, g0 + k * (g1 - g0) / 4 + .12, g0 + (k + 1) * (g1 - g0) / 4 - .12, z0, z1, -.1, -.05, gc, 1.1) for k in range(4) for z0, z1 in ((.3, 1.1), (1.3, 2.3))]; b.fbox(fr, g0 - .3, g0, 0, 3.0, 0, .22, "brick"); b.fbox(fr, g1, g1 + .3, 0, 3.0, 0, .22, "brick"); b.fbox(fr, g0 - .5, g1 + .5, 2.6, 3.0, 0, .5, "plaster_a#6a4526"); p = lambda u, z, q: b.P(fr, u, z, q); b.poly([p(g0 - .7, 2.95, .8), p(g1 + .7, 2.95, .8), p(g1 + .7, 3.6, -.2), p(g0 - .7, 3.6, -.2)], "roof")
    [b.wall(f, L, 0, 3.4, [], wl, [.6, .6, 1, 1]) for f, L in ((((w / 2, y), 0, 1), 9), (((w / 2, 4.5), -1, 0), w), (((-w / 2, 4.5), 0, -1), 9))]; W, D, e, h = w / 2 + .5, 5.05, 3.4, 2.1; b.fbox(fr, -.4, w + .4, 3.3, 3.45, 0, .5, "plaster_a#6a4526"); b.poly([(-W, -D, e), (W, -D, e), (W - 3, 0, e + h), (-W + 3, 0, e + h)], "roof"); b.poly([(W, D, e), (-W, D, e), (-W + 3, 0, e + h), (W - 3, 0, e + h)], "roof"); b.poly([(W, -D, e), (W, D, e), (W - 3, 0, e + h)], "roof"); b.poly([(-W, D, e), (-W, -D, e), (-W + 3, 0, e + h)], "roof"); b.done()
def dome(b, cx, cy, z, r, h, mat, n=28, m=12, rib=0, base=None):
    pr = [(r * (math.cos(t * math.pi / 2) ** .8) * (1 + .06 * math.sin(t * math.pi)), z + h * math.sin(t * math.pi / 2) ** .95) for t in [i / m for i in range(m)]] + [(.02, z + h * 1.03)]
    for i in range(m):
        for k in range(n):
            a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; (r0, z0), (r1, z1) = pr[i], pr[i + 1]; q = .93 if rib and k % 2 else 1; Q = [(cx + r0 * math.cos(a0), cy + r0 * math.sin(a0), z0), (cx + r0 * math.cos(a1), cy + r0 * math.sin(a1), z0), (cx + r1 * math.cos(a1), cy + r1 * math.sin(a1), z1), (cx + r1 * math.cos(a0), cy + r1 * math.sin(a0), z1)]; u = 2 * math.pi * r / 1.8; b.poly(Q, mat, q, [(k / n * round(u), i / m * h * 1.3 / 1.8), ((k + 1) / n * round(u), i / m * h * 1.3 / 1.8), ((k + 1) / n * round(u), (i + 1) / m * h * 1.3 / 1.8), (k / n * round(u), (i + 1) / m * h * 1.3 / 1.8)])
def cyl(b, cx, cy, r0, r1, z0, z1, mat, n=24, ao=1.):
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; u = max(1, round(2 * math.pi * r0 / 1.8)); t = TILE.get(mat.split("#")[0], 1.8); b.poly([(cx + r0 * math.cos(a0), cy + r0 * math.sin(a0), z0), (cx + r0 * math.cos(a1), cy + r0 * math.sin(a1), z0), (cx + r1 * math.cos(a1), cy + r1 * math.sin(a1), z1), (cx + r1 * math.cos(a0), cy + r1 * math.sin(a0), z1)], mat, ao, [(k / n * u, z0 / t), ((k + 1) / n * u, z0 / t), ((k + 1) / n * u, z1 / t), (k / n * u, z1 / t)])
def arch(b, fr, uc, w, z0, h, dep, wall, inner, N=14):
    """o'tkir uchli ravoq; devordagi teshik chetlarini qaytaradi"""
    hs = h * .58; pts = [(-w / 2, z0), (-w / 2, z0 + hs)] + [(-w / 2 * math.cos(t) ** .75, z0 + hs + (h - hs) * math.sin(t) ** .9) for t in [i / N * math.pi / 2 for i in range(1, N)]] + [(0, z0 + h)]; pts = [(uc + x, z) for x, z in pts] + [(uc - x, z) for x, z in pts[-2::-1]]
    P = lambda u, z, d=0: b.P(fr, u, z, d)
    for (u0, a), (u1, c) in zip(pts, pts[1:]): b.poly([P(u0, a, 0), P(u1, c, 0), P(u1, c, -dep), P(u0, a, -dep)][::-1], inner, [.55, .55, .8, .8])
    for (u0, a), (u1, c) in zip(pts, pts[1:]):
        if abs(u1 - u0) > 1e-4: b.poly([P(u0, z0, -dep), P(u1, z0, -dep), P(u1, c, -dep), P(u0, a, -dep)], inner, [.6, .6, .45, .45])
    return pts
def archwall(b, fr, u0, u1, z1, pts, mat, ao=1.):
    P = lambda u, z: b.P(fr, u, z, 0); a, c = pts[0][0], pts[-1][0]; b.q(fr, u0, a, 0, z1, 0, mat, ao); b.q(fr, c, u1, 0, z1, 0, mat, ao)
    for (x0, q0), (x1, q1) in zip(pts, pts[1:]):
        if abs(x1 - x0) > 1e-4: b.poly([P(x0, q0), P(x1, q1), P(x1, z1), P(x0, z1)], mat, ao)
def madrasa():
    b = B("madrasa", 9); w, d = 44, 20; H = 9; K = "brick"; fr = ((-w / 2, -d / 2), 1, 0); PW = 13; PH = 16.5
    for s in (0, 1):
        o = -w / 2 if s == 0 else PW / 2; L = w / 2 - PW / 2; f = ((o, -d / 2), 1, 0); n = 3; q = L / n
        for fl in range(2):
            for i in range(n):
                g = ((o + i * q, -d / 2), 1, 0); z0 = .8 + fl * 4.1; P = lambda u, z, dd=0: b.P(g, u, z, dd); pts = arch(b, g, q / 2, q * .62, z0, 3.0, 1.3, K, "plaster#efe6d2"); a, c = pts[0][0], pts[-1][0]; t = z0 + 3.6; bt = 0 if fl == 0 else z0 - .5; b.q(g, 0, a, bt, t, 0, K); b.q(g, c, q, bt, t, 0, K); b.q(g, a, c, bt, z0, 0, K)
                for (x0, q0), (x1, q1) in zip(pts, pts[1:]):
                    if abs(x1 - x0) > 1e-4: b.poly([P(x0, q0), P(x1, q1), P(x1, t), P(x0, t)], "girih")
                b.fbox(g, q / 2 - .55, q / 2 + .55, z0, z0 + 2.1, -1.32, -1.22, "plaster_a#5b3a20")
        b.fbox(f, 0, L, 8.5, H + .3, 0, .12, "girih")
    gf = ((-PW / 2, -d / 2 - 1.6), 1, 0); pts = arch(b, gf, PW / 2, 7.4, .4, 11.6, 4, K, "girih"); archwall(b, gf, 1.1, PW - 1.1, PH, pts, "girih"); [b.fbox(gf, a, c, 0, PH + .5, 0, .25, K) for a, c in ((0, 1.1), (PW - 1.1, PW))]; b.fbox(gf, 1.1, PW - 1.1, 13.4, 14.9, 0, .1, "plaster_a#123f86"); b.fbox(gf, 0, PW, PH, PH + .7, 0, .35, K); b.box(-PW / 2, PW / 2, -d / 2 - 1.58, -d / 2 + 4, 14, PH, K, .8); [b.poly(q, K, .85) for q in ([(PW / 2, -d / 2 - 1.6, 0), (PW / 2, -d / 2 + 4, 0), (PW / 2, -d / 2 + 4, PH), (PW / 2, -d / 2 - 1.6, PH)], [(-PW / 2, -d / 2 + 4, 0), (-PW / 2, -d / 2 - 1.6, 0), (-PW / 2, -d / 2 - 1.6, PH), (-PW / 2, -d / 2 + 4, PH)])]; b.fbox(gf, PW / 2 - 1.2, PW / 2 + 1.2, .4, 4, -4.02, -3.9, "plaster_a#5b3a20")
    [b.wall(f, L, 0, H, [], K, [.7, .7, 1, 1]) for f, L in ((((w / 2, -d / 2), 0, 1), d), (((w / 2, d / 2), -1, 0), w), (((-w / 2, d / 2), 0, -1), d))]; b.poly([(-w / 2, -d / 2, H), (w / 2, -d / 2, H), (w / 2, d / 2, H), (-w / 2, d / 2, H)], "concrete", .9)
    for sx in (-1, 1): x = sx * (w / 2 + .6); cyl(b, x, -d / 2 + .3, 1.7, 1.15, 0, 18, "brick", 22); cyl(b, x, -d / 2 + .3, 1.45, 1.42, 7, 8.4, "girih", 22); cyl(b, x, -d / 2 + .3, 1.55, 1.55, 18, 18.7, "girih", 22); dome(b, x, -d / 2 + .3, 18.7, 1.35, 1.9, "girih", 20, 8)
    for sx in (-1, 1): cyl(b, sx * 13, 1, 3.9, 3.9, H, H + 3.4, "girih", 28); dome(b, sx * 13, 1, H + 3.4, 4.2, 5, "plaster_t#1f8fa8", 32, 12, 1)
    b.done()
def chorsu():
    b = B("chorsu", 3); cyl(b, 0, 0, 21, 21, 0, 5.2, "plaster#e6dcc6", 40, .95)
    for k in range(40):
        a = 2 * math.pi * (k + .5) / 40; L = 2 * 21 * math.sin(math.pi / 40); o = (21.02 * math.cos(a) + math.sin(a) * L / 2 * -1, 21.02 * math.sin(a) + math.cos(a) * L / 2); a0 = 2 * math.pi * k / 40; o = (21.03 * math.cos(a0), 21.03 * math.sin(a0)); a1 = 2 * math.pi * (k + 1) / 40; e = (21.03 * math.cos(a1), 21.03 * math.sin(a1)); fr = (o, (e[0] - o[0]) / L, (e[1] - o[1]) / L); b.glass(fr, .4, L - .4, .3, 3.6, .02, .4); b.fbox(fr, -.18, .18, 0, 5.2, 0, .5, "plaster#f3eddd"); b.q(fr, .2, L - .2, 3.9, 5, .04, "girih")
    cyl(b, 0, 0, 22.3, 22.3, 5.2, 6.1, "plaster#f3eddd", 40); b.poly([(22.3 * math.cos(2 * math.pi * k / 40), 22.3 * math.sin(2 * math.pi * k / 40), 6.1) for k in range(40)], "concrete"); dome(b, 0, 0, 6.1, 20.6, 13, "girih", 48, 14, 1); cyl(b, 0, 0, 2.4, 2.2, 18.9, 20.6, "plaster#f3eddd", 16); dome(b, 0, 0, 20.6, 2.3, 2.6, "plaster_t#1f8fa8", 16, 7); b.done()
def tower():
    b = B("tower", 2); W = "plaster#d9dcdf"
    for k in range(3): a = 2 * math.pi * k / 3 + .5; c, s = math.cos(a), math.sin(a); r = 1.6; Q = lambda R, z: [(R * c - r * s, R * s + r * c, z), (R * c + r * s, R * s - r * c, z)]; b.poly([Q(34, 0)[1], Q(34, 0)[0], Q(4, 95)[0], Q(4, 95)[1]], W); b.poly([Q(28, 0)[0], Q(28, 0)[1], Q(3, 88)[1], Q(3, 88)[0]], W, .7); b.poly([Q(34, 0)[0], Q(28, 0)[0], Q(3, 88)[0], Q(4, 95)[0]], W, .85); b.poly([Q(28, 0)[1], Q(34, 0)[1], Q(4, 95)[1], Q(3, 88)[1]], W, .85)
    cyl(b, 0, 0, 6, 4.4, 0, 97, W, 18); cyl(b, 0, 0, 5, 9.5, 97, 101, W, 24); cyl(b, 0, 0, 9.5, 9.5, 101, 106, "glass", 24, (.08, .1, .12)); cyl(b, 0, 0, 9.5, 5, 106, 110, W, 24); cyl(b, 0, 0, 4, 3, 110, 170, W, 14); cyl(b, 0, 0, 5.5, 5.5, 128, 131, "awn_b", 18); cyl(b, 0, 0, 4.4, 4.4, 150, 152.5, "awn_b", 18); cyl(b, 0, 0, 2.4, 1.6, 170, 240, "awn_r", 10); cyl(b, 0, 0, 1.2, .3, 240, 330, W, 8); b.done()
def school():
    b = B("maktab", 6); w, d = 42, 12; fr, Ls = b.frames(w, d); A = "plaster#f0dfb4"; O = "plaster_a#f7f3e8"
    for f in range(3):
        a = .6 + f * 3.5; t = a + 3.5
        for k in range(4):
            n = round(Ls[k] / 3.5); q = Ls[k] / n; H = []
            for i in range(n):
                if k == 0 and f == 0 and i in (5, 6): continue
                u = i * q; H.append((u + .5, u + q - .5, a + .85, a + 2.9)); b.window(fr[k], u + .5, u + q - .5, a + .85, a + 2.9, O, .2, "frame", 3, True, .6)
            b.wall(fr[k], Ls[k], a, t, H, A); b.fbox(fr[k], -.05, Ls[k] + .05, a - .12, a + .1, 0, .08, O)
            for i in range(n + 1): b.fbox(fr[k], max(0, i * q - .2), min(Ls[k], i * q + .2), a, t, 0, .1, O)
    [b.wall(fr[k], Ls[k], 0, .6, [], "concrete", .7) for k in range(4)]; b.fbox(fr[0], 16.5, 25.5, 3.5, 3.9, 0, 3.4, O); [b.fbox(fr[0], u, u + .45, 0, 3.5, 2.8, 3.25, O) for u in (16.8, 20, 21.6, 24.8)]; b.q(fr[0], 18.6, 23.4, .5, 3.2, .03, "glass", (.2, .17, .12)); [b.fbox(fr[0], 17, 25, 0, .17 * (3 - i), 0, 1.2 + .5 * i, "concrete") for i in range(3)]; b.sign(fr[0], 16.8, 25.2, 3.95, 5.0, 3.3); b.flat(w, d, 11.1, O, .8, False); b.done()
JOBS = dict(panel9=lambda: panel("panel9", 9, 7, "ded3c0", "7fa6b8", 1, True, True), panel9b=lambda: panel("panel9b", 9, 6, "cfd4d3", "c98d5e", 11, True), panel5=lambda: panel("panel5", 5, 8, "e5d8b8", "a9b98c", 4, False), novo1=lambda: novo("novo1", 11, 6, "eee9df", "8a6248", 2), novo2=lambda: novo("novo2", 7, 5, "e2dccf", "4c5358", 8), brick4=lambda: brick4("brick4", 3, 7, 3), office1=lambda: office("office1", 8, 14, 2, (.05, .10, .13)), office2=lambda: office("office2", 5, 18, 7, (.10, .10, .09)), hotel=hotel, row1=lambda: row("row1", 5, 4), row2=lambda: row("row2", 4, 9), house1=lambda: house("house1", 1), house2=lambda: house("house2", 5), house3=lambda: house("house3", 12), madrasa=madrasa, chorsu=chorsu, tower=tower, maktab=school)
if __name__ == "__main__":
    for j in (sys.argv[1:] or JOBS): JOBS[j]()
