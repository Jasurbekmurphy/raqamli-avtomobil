# Piyodalar: MakeHuman asosiy tanasi va shakllari (CC0) + kiyim, soch, skelet va harakatlar shu yerda yasaladi.
import bpy, json, math, sys, bmesh, numpy as np
from mathutils import Matrix, Vector, Quaternion
D = "/tmp/w/mh/x/makehuman/data/"; OUT = "/tmp/w/app/public/models/"
V0 = []; G = {}; g = None
for l in open(D + "3dobjs/base.obj"):
    if l[:2] == "v ": V0.append([float(t) for t in l.split()[1:4]])
    elif l[:2] == "g ": g = l.split()[1]
    elif l[:2] == "f ": G.setdefault(g, []).append([int(t.split("/")[0]) - 1 for t in l.split()[1:]])
V0 = np.array(V0); SK = json.load(open(D + "rigs/default.mhskel")); WT = json.load(open(D + "rigs/default_weights.mhw"))["weights"]
KEEP = {"root": "root", "spine04": "bel", "spine02": "kokrak", "neck01": "boyin", "head": "bosh"}
for s, q in (("L", "left"), ("R", "right")): KEEP.update({f"clavicle.{s}": f"kurak-{q}", f"upperarm01.{s}": f"arm-{q}", f"lowerarm01.{s}": f"bilak-{q}", f"wrist.{s}": f"kaft-{q}", f"upperleg01.{s}": f"son-{q}", f"lowerleg01.{s}": f"boldir-{q}", f"foot.{s}": f"tovon-{q}"})
def anc(b):
    while b not in KEEP: b = SK["bones"][b]["parent"]
    return KEEP[b]
W = np.zeros((len(V0), len(KEEP))); BN = list(KEEP.values())
for b, L in WT.items():
    k = BN.index(anc(b)) if b in SK["bones"] else 0
    for i, w in L: W[i, k] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-6); V0_ = V0; W_ = W
def target(p):
    d = np.zeros_like(V0)
    for l in open(D + "targets/" + p + ".target"):
        if l[0] != "#" and l.strip(): t = l.split(); d[int(t[0])] = [float(x) for x in t[1:4]]
    return d
hx = lambda h: np.array([(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)])
def build(name, sex, age, h, skin, top, bottom, shoe, hair, style="short", sleeve="long", weight="averageweight", dress=None, tie=None, cap=None, vest=None, loose=.09, coat=None, beard=0, bag=0):
    V0 = V0_; W = W_; V = V0 + target(f"macrodetails/universal-{sex}-{age}-averagemuscle-{weight}") + .55 * target(f"macrodetails/caucasian-{sex}-{age}") + .45 * target(f"macrodetails/asian-{sex}-{age}")
    # yetishmaydigan yoshlar uchun bola + yosh aralashmasi kerak emas: child ~ 10 yosh
    def cut(F, s, mask=None):
        """yuzalarni s(x,y,z)=0 chizig'i bo'ylab toza bo'lish"""
        nonlocal V0, V, W
        N0 = len(V0); sv = {}; out = []; new = {}; A = []
        def val(i):
            if i not in sv: sv[i] = s(*V0[i])
            return sv[i]
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in new: t = val(k[0]) / (val(k[0]) - val(k[1])); new[k] = N0 + len(A); A.append((k[0], k[1], t))
            return new[k]
        for f in F:
            q = [val(i) for i in f]
            if min(q) >= -1e-4 or max(q) <= 1e-4 or (mask and not mask(V0[f].mean(0))): out.append(f); continue
            p, n = [], []
            for i, a in enumerate(f):
                b = f[(i + 1) % len(f)]; va, vb = q[i], q[(i + 1) % len(f)]
                if va >= 0: p.append(a)
                if va <= 0: n.append(a)
                if va * vb < 0: m = mid(a, b); p.append(m); n.append(m)
            for g_ in (p, n):
                if len(g_) >= 3: out.append(g_)
        if A:
            a = np.array([t[0] for t in A]); b = np.array([t[1] for t in A]); t = np.array([t[2] for t in A])[:, None]
            V0, V, W = (np.vstack([M, M[a] * (1 - t) + M[b] * t]) for M in (V0, V, W))
        return out
    parts = []  # (verts idx->pos, faces, colors)
    def nrm(P, F):
        N = np.zeros_like(P)
        for f in F:
            a = P[f]
            for q in range(1, len(f) - 1): N[f] += np.cross(a[q] - a[0], a[q + 1] - a[0])
        return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    def smooth(P, F, it, idx):
        nb = {}
        for f in F:
            for a, b in zip(f, f[1:] + f[:1]): nb.setdefault(a, set()).add(b); nb.setdefault(b, set()).add(a)
        ed = {}; [ed.__setitem__((min(a, b), max(a, b)), ed.get((min(a, b), max(a, b)), 0) + 1) for f in F for a, b in zip(f, f[1:] + f[:1])]; bd = {v for e, c in ed.items() if c == 1 for v in e}
        for _ in range(it):
            Q = P.copy()
            for v in idx:
                if v in nb and v not in bd: Q[v] = P[v] * .45 + P[list(nb[v])].mean(0) * .55
            P = Q
        return P
    def add(P, F, col, dec=1., wmap=None):
        """col(face_center0, vertex ids) -> rang; markaz V0 koordinatasida"""
        parts.append((P, F, col, dec, wmap))
    arm = lambda c: abs(c[0]) > 1.75 and c[1] > 1.4 or abs(c[0]) > 2.1 and c[1] > -.6
    sl = dict(long=4.75, short=2.75, mid=3.5)[sleeve]; hem = -.62 if not coat and dress is None else .15; ymn = dict(long=-7.6, mid=-4.6, short=-3.6).get(dress, -9)
    T = G["helper-tights"]; Bd = G["body"]; notarm = lambda c: not arm(c)
    for q in (hem, -7.35, -7.0, ymn + .9): T = cut(T, lambda x, y, z, q=q: y - q, notarm)
    T = cut(T, lambda x, y, z: abs(x) - sl, arm)
    front = lambda c: c[2] > .2 and c[1] > 1.2 and abs(c[0]) < 1.6
    if tie: T = cut(T, lambda x, y, z: abs(x) - .17, front); T = cut(T, lambda x, y, z: abs(x) - (y - 1.6) * .2, front)
    if vest:
        for q in (-.3, 1.05, 1.5): T = cut(T, lambda x, y, z, q=q: y - q, notarm)
        for q in (.62, 1.02, 1.75): T = cut(T, lambda x, y, z, q=q: abs(x) - q, lambda c: c[1] > -.3)
    e0 = V0[G["helper-l-eye"][0]].mean(0); m0 = V0[G["helper-upper-teeth"][0]].mean(0); face = lambda c: c[2] > .8 and 6 < c[1] < 8.2 and abs(c[0]) < .9; bw = .065 if sex == "male" else .042
    br0 = lambda x, y: y - e0[1] - (.205 + .045 * math.sin(min(1, max(0, (abs(x) - .08) / .55)) * 2.5)); brow = lambda x, y: min(br0(x, y), bw - br0(x, y)); lipf = lambda x, y: 1 - (x / .27) ** 2 - ((y - m0[1] + .07) / .085) ** 2
    Bd = cut(Bd, lambda x, y, z: br0(x, y), face); Bd = cut(Bd, lambda x, y, z: bw - br0(x, y), face)
    for q in (.09, .58): Bd = cut(Bd, lambda x, y, z, q=q: abs(x) - q, lambda c: face(c) and e0[1] < c[1] < e0[1] + .5)
    Bd = cut(Bd, lambda x, y, z: lipf(x, y), lambda c: face(c) and abs(c[0]) < .45 and abs(c[1] - m0[1]) < .4)
    hl = lambda x, y, z: max(y - 7.83 - .1 * math.cos(x * 3), min(.60 - z, y - 6.8 - max(0, z + .1) * .9, 9 if abs(x) < .6 else y - 7.3 if z > 0 else 9)); Bd = cut(Bd, hl, lambda c: 6.2 < c[1] and abs(c[0]) < 1)
    cen = lambda F: [V0[f].mean(0) for f in F]; NT = nrm(V, T); ti = sorted({i for f in T for i in f}); x0 = V0[:, 0]; y0 = V0[:, 1]
    # shim / yubka
    if dress is None:
        Fb = [f for f, c in zip(T, cen(T)) if -7.35 < c[1] < .75 and not arm(c)]; P = V.copy(); lo = np.clip((-y0 - 2) / 6, 0, 1); P[ti] += NT[ti] * (.07 + .13 * lo[ti] + (loose - .09))[:, None]; P = smooth(P, Fb, 3, ti); add(P, Fb, lambda c, f: hx(bottom), .8)
    else:
        S = cut(G["helper-skirt"], lambda x, y, z: y - ymn); si = sorted({i for f in S for i in f}); Fs = [f for f, c in zip(S, cen(S)) if c[1] > ymn]; P = V.copy(); P[si] += nrm(V, S)[si] * .2; add(P, Fs, lambda c, f: hx(bottom) * (1 - .1 * math.cos(c[0] * 9)), .8)
        Fb = [f for f, c in zip(T, cen(T)) if -7.0 < c[1] < ymn + .9 and not arm(c)]; P = V.copy(); P[ti] += NT[ti] * .03; add(P, Fb, lambda c, f: hx("2b2622"), .5)
    # ko'ylak / kostyum
    Ft = [f for f, c in zip(T, cen(T)) if c[1] > hem and (abs(c[0]) < sl or not arm(c)) ]; P = V.copy(); wst = np.exp(-((y0 - .4) / 1.6) ** 2); P[ti] += NT[ti] * ((.12 if tie is None else .16) + .1 * wst[ti] + (loose - .09))[:, None]; P = smooth(P, Ft, 4 if tie is None else 6, ti)
    def ct(c, f):
        k = hx(top)
        if tie and c[2] > .3 and c[1] > 1.8 and abs(c[0]) < (c[1] - 1.6) * .2: return hx(tie) if abs(c[0]) < .17 else hx("f1f1ee")
        if vest and -.3 < c[1] and abs(c[0]) < 1.75: return hx("e8e9ea") if 1.05 < c[1] < 1.5 or (.62 < abs(c[0]) < 1.02 and c[1] > 1.5) else hx(vest)
        return k
    add(P, Ft, ct, 1 if tie or vest else .7)
    if coat:
        S = cut(G["helper-skirt"], lambda x, y, z: y + 5.2); si = sorted({i for f in S for i in f}); Fs = [f for f, c in zip(S, cen(S)) if c[1] > -5.2]; P = V.copy(); P[si] += nrm(V, S)[si] * .24; add(P, Fs, lambda c, f: hx(coat), .8)
    # tana (faqat ochiq joylar)
    cb = cen(Bd); eyeL = V0[G["helper-l-eye"][0]].mean(0); lipk = [SK["bones"][b] for b in SK["bones"]]
    lw = np.zeros(len(V0)); 
    for b, L in WT.items():
        if b.startswith("oris"): 
            for i, w in L: lw[i] += w
    mouth = V0[G["helper-upper-teeth"][0]].mean(0)
    def vis(c):
        if c[1] > 5.35: return True
        if arm(c): return abs(c[0]) > sl - .3
        return False
    sk = hx(skin)
    def cbd(c, f):
        if c[1] < -7.0: return hx(shoe)
        if c[1] > 6: 
            if face(c) and .09 < abs(c[0]) < .58 and brow(c[0], c[1]) > 0: return hx(hair if hair != "b9b4ac" else "8d8880") * .8
            my = c[1] - mouth[1]
            if face(c) and lipf(c[0], c[1]) > 0: return sk * (.86, .5, .48) if sex == "female" else sk * (.85, .62, .58)
            if beard and c[2] > .3 and c[1] < mouth[1] + .25 - .0 and c[1] > 5.9: return sk * (1 - beard) + hx(hair) * beard
        return sk
    P = V.copy(); NB = nrm(V, Bd); Fsh = [f for f, c in zip(T, cen(T)) if c[1] < -7.0]; Q = V.copy(); Q[ti] += NT[ti] * .11; Q = smooth(Q, Fsh, 5, ti); add(Q, Fsh, lambda c, f: hx(shoe) * (.55 if c[1] < -8.02 else 1), .8); scf = lambda c: style == "scarf" and c[1] > 5.2 and not (c[2] > .5 and 5.95 < c[1] < 8.05 and abs(c[0]) < .88)
    add(P, [f for f, c in zip(Bd, cb) if vis(c) and c[1] > 5.35 and not scf(c)], cbd, 1); add(P, [f for f, c in zip(Bd, cb) if vis(c) and c[1] <= 5.35], cbd, .28)
    for e in ("l", "r"):
        F = G[f"helper-{e}-eye"]; ii = sorted({i for f in F for i in f}); ec = V0[ii].mean(0); add(V, F, lambda c, f, ec=ec: hx("1d120b") if math.hypot(c[0] - ec[0], c[1] - ec[1]) < .075 else hx("e9e6e0"), 1)
    # soch
    head = lambda c: c[1] > 6.2 and abs(c[0]) < 1.0
    def hairline(c):
        y, z = c[1], c[2]; 
        
        return hl(*c) > 0
    Hf = [f for f, c in zip(Bd, cb) if head(c) and hairline(c)]
    if style in ("short", "cap", "doppi"): P = V.copy(); hi = sorted({i for f in Hf for i in f}); P[hi] += NB[hi] * (.10 if style == "short" else .05); add(P, Hf, lambda c, f: hx(hair) * (1 + .25 * math.sin(c[0] * 31 + c[2] * 17)), .8)
    if style == "long": S = G["helper-hair"]; add(V, [f for f, c in zip(S, cen(S)) if c[1] > 4.2 and (c[2] < .5 or c[1] > 8.0)], lambda c, f: hx(hair) * (1 + .25 * math.sin(c[0] * 40)), 1); P = V.copy(); hi = sorted({i for f in Hf for i in f}); P[hi] += NB[hi] * .05; add(P, Hf, lambda c, f: hx(hair), .8)
    if style == "scarf":
        hv = np.array(sorted({i for f, c in zip(Bd, cb) if c[1] > 4.7 and abs(c[0]) < 1.2 for i in f})); O = V[[i for f in Hf for i in f]].mean(0); O = np.array([0, O[1] - .55, O[2] + .12]); RV = V[hv] - O; ln = np.linalg.norm(RV, axis=1); RN = RV / ln[:, None]; na, ne = 40, 20; Pn = []
        for e in range(ne + 1):
            el = math.radians(-58 + 148 * e / ne)
            for a in range(na): t = 2 * math.pi * a / na; dv = np.array([math.sin(t) * math.cos(el), math.sin(el), math.cos(t) * math.cos(el)]); m = RN @ dv > .95; Pn.append((dv, (ln[m].max() if m.any() else 1) + .12))
        rr = np.array([p[1] for p in Pn]).reshape(ne + 1, na)
        for _ in range(3): rr = (rr * 2 + np.roll(rr, 1, 1) + np.roll(rr, -1, 1) + np.vstack([rr[:1], rr[:-1]]) + np.vstack([rr[1:], rr[-1:]])) / 6
        SP = []; SF = []; SC = []; hole = []
        for e in range(ne + 1):
            for a in range(na):
                t = 360 * a / na; t = t - 360 if t > 180 else t; el = -58 + 148 * e / ne; v = (t / 47) ** 2 + ((el - 4) / 45) ** 2; hole.append(v)
                if .55 < v < 1.0: z = v ** -.5; t, el = t * z, 4 + (el - 4) * z  # yuz atrofidagi chetni ellipsga tekislash
                tt, ee = math.radians(t), math.radians(el); dv = np.array([math.sin(tt) * math.cos(ee), math.sin(ee), math.cos(tt) * math.cos(ee)]); SP.append(O + dv * rr[e, a])
        for e in range(ne):
            for a in range(na):
                q = [e * na + a, e * na + (a + 1) % na, (e + 1) * na + (a + 1) % na, (e + 1) * na + a]
                if min(hole[i] for i in q) < .55: continue
                SF.append(q); SC.append(hx(cap) * (.8 if (a // 2 + e // 2) % 4 == 0 else 1))
        SP = np.array(SP); low = np.clip((-24 - np.degrees(np.arcsin([p[0][1] for p in Pn]))) / 25, 0, 1)
    # Blender obyekti
    bpy.ops.wm.read_factory_settings(use_empty=True); hidx = [i for f in Bd for i in f]; ymax = V[hidx, 1].max(); ymin = V[hidx, 1].min(); k = h / (ymax - ymin); tr = lambda p: ((p[0]) * k, -p[2] * k, (p[1] - ymin) * k)
    mt = bpy.data.materials.new("kiyim"); mt.use_nodes = True; mt.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .82; objs = []
    def mk(co, F, C, WW, dec):
        me = bpy.data.meshes.new("p"); me.from_pydata(co, [], F); me.materials.append(mt); a = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER"); j = 0
        for q, f in enumerate(me.polygons):
            for _ in range(f.loop_total): a.data[j].color = (*C[q], 1); j += 1
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o); vg = [o.vertex_groups.new(name=b) for b in BN]
        for i in range(len(co)):
            for b in np.argsort(-WW[i])[:4]:
                if WW[i][b] > .02: vg[b].add([i], float(WW[i][b]), "REPLACE")
        if dec < 1:
            m = o.modifiers.new("d", "DECIMATE"); m.ratio = dec; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); nm = bpy.data.meshes.new_from_object(e); o.modifiers.clear(); o.data = nm
        objs.append(o)
    for P, F, col, dec, _ in parts:
        ii = sorted({i for f in F for i in f}); mp = {i: n for n, i in enumerate(ii)}; mk([tr(P[i]) for i in ii], [[mp[i] for i in f] for f in F], [col(V0[f].mean(0), f) for f in F], W[ii], dec)
    hb = BN.index("bosh"); top_y = V[hidx, 1].max(); hc = V[[i for f in Hf for i in f]]; cx, cz = 0, (hc[:, 2].max() + hc[:, 2].min()) / 2
    def lathe(prof, C, off=(0, 0, 0), n=20, sx=1., sz=1.12):
        co = []; F = []; CC = []
        for r, y in prof: co += [tr((cx + off[0] + sx * r * math.cos(6.2832 * q / n), y + off[1], cz + off[2] + sz * r * math.sin(6.2832 * q / n))) for q in range(n)]
        for a in range(len(prof) - 1):
            for q in range(n): F.append([a * n + q, a * n + (q + 1) % n, (a + 1) * n + (q + 1) % n, (a + 1) * n + q][::-1]); CC.append(C(a, q))
        WW = np.zeros((len(co), len(BN))); WW[:, hb] = 1; mk(co, F, CC, WW, 1)
    if style == "scarf": WW = np.zeros((len(SP), len(BN))); WW[:, hb] = 1 - low; WW[:, BN.index("boyin")] = low; mk([tr(p) for p in SP], SF, SC, WW, 1)
    if style == "doppi": t = top_y; lathe([(.80, t - .72), (.83, t - .70), (.78, t - .15), (.70, t + .06), (.02, t + .12)], lambda a, q: hx("f0efe8") if (a == 1 and q % 5 in (1, 2)) or (a == 3 and q % 5 == 1) else hx("14171c"))
    if style == "cap": t = top_y; lathe([(.80, t - .75), (.84, t - .72), (.86, t - .42), (1.06, t - .2), (1.02, t - .08), (.02, t + .10)], lambda a, q: hx("c9a227") if a == 1 and q % 20 in (4, 5) else hx(cap)); lathe([(.02, t - .7), (.62, t - .78), (.66, t - .74), (.02, t - .62)], lambda a, q: hx("0c0e12"), (0, 0, .62))
    for o in objs[1:]: pass
    with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs, object=objs[0]): bpy.ops.object.join()
    ob = objs[0]; ob.name = name
    # skelet
    J = lambda n: np.mean([V[i] for i in SK["joints"][n]], 0); arm_ = bpy.data.armatures.new("sk"); ao = bpy.data.objects.new("sk", arm_); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode="EDIT")
    par = {"bel": "root", "kokrak": "bel", "boyin": "kokrak", "bosh": "boyin"}
    for q in ("left", "right"): par.update({f"kurak-{q}": "kokrak", f"arm-{q}": f"kurak-{q}", f"bilak-{q}": f"arm-{q}", f"kaft-{q}": f"bilak-{q}", f"son-{q}": "root", f"boldir-{q}": f"son-{q}", f"tovon-{q}": f"boldir-{q}"})
    for o, n in KEEP.items(): e = arm_.edit_bones.new(n); e.head = tr(J(SK["bones"][o]["head"])); e.tail = Vector(tr(J(SK["bones"][o]["head"]))) + Vector((0, 0, .1))  # hamma suyak bir xil yo'nalgan: burilishlar dunyo o'qlarida
    for n, p in par.items(): arm_.edit_bones[n].parent = arm_.edit_bones[p]
    bpy.ops.object.mode_set(mode="OBJECT"); ob.parent = ao; m = ob.modifiers.new("a", "ARMATURE"); m.object = ao; ao.animation_data_create(); sc = bpy.context.scene; sc.render.fps = 24
    B3 = {b.name: b.matrix_local.to_3x3() for b in arm_.bones}; 
    down = 0
    for q, s in (("left", 1), ("right", -1)): pass
    a0, a1 = Vector(tr(J(SK["bones"]["upperarm01.L"]["head"]))), Vector(tr(J(SK["bones"]["lowerarm01.L"]["head"]))); w1 = Vector(tr(J(SK["bones"]["wrist.L"]["head"]))); rest = math.atan2((a1 - a0).x, -(a1 - a0).z); rest2 = math.atan2((w1 - a1).x, -(w1 - a1).z); fwd1 = math.atan2(-(a1 - a0).y, -(a1 - a0).z); fwd2 = math.atan2(-(w1 - a1).y, -(w1 - a1).z)
    def R(x=0, y=0, z=0): return Matrix.Rotation(z, 3, "Z") @ Matrix.Rotation(x, 3, "X") @ Matrix.Rotation(y, 3, "Y")
    def clip(nm, n, fn, loop=True):
        ac = bpy.data.actions.new(nm); ao.animation_data.action = ac
        for f in range(0, n + 1, 2 if n > 12 else 1):
            ps = fn(f / n)
            for pb in ao.pose.bones:
                pb.rotation_mode = "QUATERNION"; r = ps.get(pb.name, {}); M = R(**r) if isinstance(r, dict) else r; B = B3[pb.name]; pb.rotation_quaternion = (B.inverted() @ M @ B).to_quaternion(); pb.keyframe_insert("rotation_quaternion", frame=f)
            rb = ao.pose.bones["root"]; rb.location = B3["root"].inverted() @ Vector(ps.get("loc", (0, 0, 0))); rb.keyframe_insert("location", frame=f)
        t = ao.animation_data.nla_tracks.new(); t.name = nm; t.strips.new(nm, 0, ac); ao.animation_data.action = None
    leg = (Vector(tr(J(SK["bones"]["upperleg01.L"]["head"]))).z)
    def arms(l=0, r=0, el=.18, er=.18, out=.10):  # l,r: oldinga (+) silkish
        o = {}
        for q, s, a, e in (("left", 1, l, el), ("right", -1, r, er)): o[f"arm-{q}"] = Matrix.Rotation(-(a - fwd1 * .8), 3, "X") @ Matrix.Rotation((rest - out) * s, 3, "Y"); o[f"bilak-{q}"] = Matrix.Rotation((rest - out) * -s, 3, "Y") @ Matrix.Rotation(-(e - (fwd2 - fwd1) * .9), 3, "X") @ Matrix.Rotation((rest2 - .03) * s, 3, "Y")
        return o
    S = math.sin; C = math.cos; pi2 = 2 * math.pi
    def gait(t, A, K, sw, el, bob, lean):
        p = t * pi2; o = arms(-sw * C(p) , sw * C(p), el, el); up = 0
        for q, ph in (("left", 0), ("right", math.pi)):
            a = p + ph; th = A * C(a) + .06 * A; kn = K * max(0, S(-a + .0) * 1) ** 1.3 + .08 + (.10 if S(a) > 0 else 0) * S(a); o[f"son-{q}"] = dict(x=-th); o[f"boldir-{q}"] = dict(x=kn); o[f"tovon-{q}"] = dict(x=th * .55 - kn * .45 - (.35 * A * max(0, S(-a + 1.0))))
        o["root"] = dict(z=.10 * A / .45 * C(p), x=lean * .4); o["kokrak"] = dict(z=-.16 * A / .45 * C(p), x=lean * .6); o["bosh"] = dict(x=-lean * .7); o["loc"] = (0, 0, bob * (C(2 * p) * -.5 - .7)); return o
    clip("walk", 26, lambda t: gait(t, .30 if dress else .46, .6 if dress else .95, .42, .32, .03 * h / 1.75, .04)); clip("sprint", 16, lambda t: gait(t, .5 if dress else .85, 1.0 if dress else 1.7, .95, 1.35, .05 * h / 1.75, .22))
    clip("idle", 72, lambda t: {**arms(.03 * S(t * pi2), .02 * S(t * pi2 + 1), .22, .16), "kokrak": dict(x=.012 * S(2 * t * pi2)), "bosh": dict(z=.22 * S(t * pi2), x=.02), "son-left": dict(y=-.035), "son-right": dict(y=.05), "loc": (0, 0, -.004)})
    e_ = lambda t: t * t * (3 - 2 * t)
    clip("die", 20, lambda t: {**arms(.9 * e_(t), 1.5 * e_(t), .5, .3, .10 - 1.1 * e_(t)), "root": dict(x=-1.5 * e_(t)), "loc": (0, 0, -(leg - .13) * e_(t) ** 1.5), "son-left": dict(x=-.55 * e_(t), y=-.2 * t), "boldir-left": dict(x=.9 * e_(t)), "son-right": dict(x=-.12 * t, y=.25 * t), "bosh": dict(z=.7 * e_(t))}, False)
    def pick(t): b = S(min(1, t * 1.35) * math.pi) ; b = max(0, b); return {**arms(1.1 * b, 1.1 * b, .2, .2), "root": dict(x=.75 * b), "kokrak": dict(x=.3 * b), "son-left": dict(x=-1.75 * b), "son-right": dict(x=-1.75 * b), "boldir-left": dict(x=1.7 * b), "boldir-right": dict(x=1.7 * b), "tovon-left": dict(x=-.7 * b), "tovon-right": dict(x=-.7 * b), "loc": (0, .12 * b, -leg * .42 * b)}
    clip("pick-up", 40, pick, False)
    def sig(t): o = arms(0, 1.62 + .12 * S(t * pi2 * 2), .15, .10); o["bosh"] = dict(x=0); return o
    clip("signal", 36, sig)
    if vest: o1 = {}; 
    if vest:
        # tayoqcha
        L = J(SK["bones"]["wrist.R"]["tail"]); co = []; F = []; n = 8
        d = (J(SK["bones"]["wrist.R"]["tail"]) - J(SK["bones"]["lowerarm02.R"]["head"])); d /= np.linalg.norm(d); u = np.cross(d, [0, 0, 1]); u /= np.linalg.norm(u); v = np.cross(d, u); L = L + d * .35
        for z in range(9): co += [tr(L + d * (z * .5 - .8) + .12 * (u * C(pi2 * q / n) + v * S(pi2 * q / n))) for q in range(n)]
        for z in range(8): F += [[z * n + q, z * n + (q + 1) % n, (z + 1) * n + (q + 1) % n, (z + 1) * n + q] for q in range(n)]
        me = bpy.data.meshes.new("tayoq"); me.from_pydata(co, [], F); me.materials.append(mt); a = me.color_attributes.new("Color", "FLOAT_COLOR", "CORNER"); j = 0
        for q, f in enumerate(me.polygons):
            for _ in range(4): a.data[j].color = (*hx("16181c" if (q // n) % 2 else "f2f2f2"), 1); j += 1
        t = bpy.data.objects.new("tayoq", me); bpy.context.collection.objects.link(t); vg = t.vertex_groups.new(name="kaft-right"); vg.add(list(range(len(co))), 1, "REPLACE"); t.parent = ao; mm = t.modifiers.new("a", "ARMATURE"); mm.object = ao
    print(name, "uchburchak", sum(len(p.vertices) - 2 for p in ob.data.polygons)); 
    if "r" in sys.argv[2:]: return ao
    bpy.ops.export_scene.gltf(filepath=OUT + "h_" + name + ".glb", export_format="GLB", export_yup=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_vertex_color="ACTIVE", export_texcoords=False, export_def_bones=True, export_optimize_animation_size=True)
P = dict(
 erkak1=lambda n: build(n, "male", "young", 1.77, "c99a78", "dfe7ee", "2c3440", "1a1512", "15100d", loose=.12),
 erkak2=lambda n: build(n, "male", "young", 1.80, "c08e6c", "242b38", "242b38", "120f0e", "15100d", tie="7c1f2a", loose=.13),
 yigit=lambda n: build(n, "male", "young", 1.74, "c4936f", "b4473a", "33496b", "e6e6e6", "120e0c", sleeve="short", weight="minweight"),
 chol=lambda n: build(n, "male", "old", 1.70, "b98663", "3a4a5e", "2b2f36", "15110f", "b9b4ac", style="doppi", coat="3a4a5e", beard=.55),
 ishchi=lambda n: build(n, "male", "young", 1.73, "b57f5c", "5d6d4f", "47423a", "2a1d14", "15100d", sleeve="mid", weight="maxweight"),
 ayol1=lambda n: build(n, "female", "young", 1.64, "d3a586", "c93f5a", "c93f5a", "3a1518", "1a100c", style="long", sleeve="mid", dress="mid"),
 ayol2=lambda n: build(n, "female", "young", 1.67, "cf9f7e", "e9e2d4", "27303f", "2a2320", "24150e", style="long", sleeve="long", loose=.08),
 kampir=lambda n: build(n, "female", "old", 1.58, "c2906e", "2f6d63", "2f6d63", "1d1714", "8d8880", style="scarf", dress="long", cap="e7dcc8", weight="maxweight"),
 ayol3=lambda n: build(n, "female", "young", 1.62, "cd9c7b", "3c4f94", "3c4f94", "1d1714", "1a100c", style="scarf", dress="long", cap="cfd6e6"),
 bola=lambda n: build(n, "male", "child", 1.28, "cf9f7e", "e0a92e", "2f4a78", "f0f0f0", "17110d", sleeve="short"),
 qiz=lambda n: build(n, "female", "child", 1.26, "d6aa8b", "f3f3f1", "26304a", "1b1b1f", "1a100c", style="long", dress="short"),
 ypx=lambda n: build(n, "male", "young", 1.80, "c08e6c", "1c2a4a", "18233d", "0e0d0d", "15100d", style="cap", cap="18233d", vest="c9e01f", loose=.12))
if __name__ == "__main__":
    n = sys.argv[1]; ao = P[n](n)
    if "r" in sys.argv[2:]:
        from carlib import render, setup, MATS
        import carlib; setup(); m = bpy.data.materials["kiyim"]; nt = m.node_tree; vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "Color"; nt.links.new(vc.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"])
        an = sys.argv[3]; t = next(t for t in ao.animation_data.nla_tracks if t.name == an); [setattr(q, "mute", q.name != an) for q in ao.animation_data.nla_tracks]; bpy.context.scene.frame_set(int(sys.argv[4])); hh = {"bola": 1.28, "qiz": 1.26, "kampir": 1.58, "ayol1": 1.64}.get(n, 1.75) - .12
        if "f" in sys.argv: render(f"/tmp/w/blend/p_{n}.png", (.45, -1.3, hh + .05), (0, 0, hh), (330, 560), 14, None, 90)
        else: render(f"/tmp/w/blend/p_{n}.png", (1.3, -3.6, 1.35), (0, 0, .88), (330, 560), 12, None, 58)
