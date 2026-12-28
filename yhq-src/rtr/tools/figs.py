#!/usr/bin/env python3
"""SVG infografika va yo'l sxemalari generatori (KM.17 RTR).
Topic @figs qatori:  chain NAME.svg :: Sarlavha :: a | izoh ;; b | izoh
                     grid  NAME.svg :: Sarlavha :: belgi | sarlavha | izoh ;; ...
                     bars  NAME.svg :: Sarlavha :: nom | qiymat | birlik ;; ...
                     compare NAME.svg :: Sarlavha :: Chap | Ong :: a1 ;; a2 :: b1 ;; b2
                     scene NAME.svg :: Sarlavha :: sceneId
"""
import base64, html, os, re
FIG = os.environ.get("FIG", "/tmp/w/app/public/rtr/fig")
FONT = "Arial, 'Liberation Sans', 'DejaVu Sans', sans-serif"
C = dict(ink="#1b2230", mut="#5b6475", acc="#f5a700", red="#d7262e", grn="#1f9d55", blu="#1f6fd1", road="#4a4f58", line="#ffffff", grass="#9fcf7a", walk="#d9d4c7", bg="#ffffff", soft="#f3f5f8")
PAL = ["#1f6fd1", "#f5a700", "#1f9d55", "#d7262e", "#7c3aed", "#0891b2", "#db2777", "#475569"]

def esc(s): return html.escape(str(s), quote=True)

def wrap(text, width):
    words, lines, cur = str(text).split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > width and cur: lines.append(cur); cur = w
        else: cur = (cur + " " + w).strip()
    if cur: lines.append(cur)
    return lines

def _uz(s):
    s = re.sub(r"([oOgG])'", lambda m: m.group(1) + "\u2018", str(s))
    return s.replace("'", "\u2019")

def T(x, y, s, size=18, w="normal", fill=None, anchor="start", width=None, lh=1.25):
    fill = fill or C["ink"]
    s = _uz(s); lines = wrap(s, width) if width else [str(s)]
    out = f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">'
    for i, l in enumerate(lines):
        out += f'<tspan x="{x}" dy="{0 if i == 0 else size * lh}">{esc(l)}</tspan>'
    return out + "</text>", len(lines)

def svg(w, h, body, title=None):
    head = ""
    if title:
        t, _ = T(w / 2, 40, title, 26, "bold", anchor="middle")
        head = t + f'<rect x="{w/2-40}" y="52" width="80" height="5" rx="2.5" fill="{C["acc"]}"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><rect width="{w}" height="{h}" fill="{C["bg"]}"/>{head}{body}</svg>'

def save(name, s):
    os.makedirs(FIG, exist_ok=True)
    open(f"{FIG}/{name}", "w").write(s)

def badge(cx, cy, r, txt, col):
    t, _ = T(cx, cy + r * 0.38, txt, r * 1.05, "bold", "#fff", "middle")
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{col}"/>' + t

# ---------- generic ----------
def chain(name, title, items):
    n = len(items); W = 1000; colw = (W - 80) / n
    hl = max(len(wrap((it.split("|"))[0].strip(), max(8, int(colw / 11)))) for it in items)
    sl = max(len(wrap((it.split("|") + [""])[1].strip(), max(10, int(colw / 9)))) for it in items)
    bh = 80 + hl * 25 + sl * 20 + 20; H = 130 + bh + 20
    b = ""
    for i, it in enumerate(items):
        head, *sub = [x.strip() for x in it.split("|")] + [""]
        x = 40 + i * colw; col = PAL[i % len(PAL)]
        b += f'<rect x="{x+8}" y="120" width="{colw-16}" height="{bh}" rx="18" fill="{C["soft"]}" stroke="{col}" stroke-width="3"/>'
        b += badge(x + colw / 2, 120, 28, i + 1, col)
        t, k = T(x + colw / 2, 185, head, 20, "bold", anchor="middle", width=max(8, int(colw / 11)))
        b += t
        if sub[0]:
            t2, _ = T(x + colw / 2, 185 + k * 25 + 18, sub[0], 16, fill=C["mut"], anchor="middle", width=max(10, int(colw / 9)))
            b += t2
        if i < n - 1:
            ax = x + colw - 6
            b += f'<path d="M{ax-4} {120+bh/2} l14 0 m-6 -8 l8 8 l-8 8" stroke="{C["ink"]}" stroke-width="3" fill="none"/>'
    save(name, svg(W, H, b, title))

def colour(head, i):
    """Rang nomi bilan boshlangan kartochka o'z rangida chiqadi."""
    for w, c in (("qizil", "#d7262e"), ("sariq", "#f5a700"), ("yashil", "#1f9d55"),
                 ("yuqori", "#d7262e"), ("o‘rta", "#f5a700"), ("o'rta", "#f5a700"), ("past", "#1f9d55")):
        if head.lower().startswith(w):
            return c
    return PAL[i % len(PAL)]

def grid(name, title, items):
    n = len(items); cols = 2 if n in (2, 4) else (1 if n == 1 else 3)
    rows = (n + cols - 1) // cols; W = 1000; cw = (W - 60) / cols
    ml = max(len(wrap((it.split("|") + ["", "", ""])[2].strip(), max(12, int((cw - 40) / 8.6)))) for it in items)
    hl = max(len(wrap((it.split("|") + ["", ""])[1].strip(), max(10, int((cw - 100) / 11)))) for it in items)
    ch = 62 + max(hl, 1) * 24 + ml * 21 + 10; H = 90 + rows * (ch + 16) + 10
    b = ""
    for i, it in enumerate(items):
        p = [x.strip() for x in it.split("|")] + ["", ""]
        mark, head, sub = p[0], p[1], p[2]
        r, c = divmod(i, cols); x = 30 + c * cw; y = 85 + r * (ch + 16); col = colour(head, i)
        b += f'<rect x="{x+6}" y="{y}" width="{cw-12}" height="{ch}" rx="16" fill="{C["soft"]}"/><rect x="{x+6}" y="{y}" width="8" height="{ch}" rx="4" fill="{col}"/>'
        b += badge(x + 50, y + 42, 24, mark or i + 1, col)
        t, k = T(x + 86, y + 38, head, 20, "bold", width=max(10, int((cw - 100) / 11)))
        b += t
        if sub:
            t2, _ = T(x + 26, y + 40 + max(k, 1) * 24 + 16, sub, 16, fill=C["mut"], width=max(12, int((cw - 40) / 8.6)))
            b += t2
    save(name, svg(W, H, b, title))

def bars(name, title, items):
    data = []
    for it in items:
        p = [x.strip() for x in it.split("|")] + ["", ""]
        data.append((p[0], float(p[1].replace(",", ".")), p[2]))
    W = 1000; H = 110 + len(data) * 62; mx = max(v for _, v, _ in data) or 1
    b = ""
    for i, (lab, v, u) in enumerate(data):
        y = 90 + i * 62; w = (W - 430) * v / mx; col = PAL[i % len(PAL)]
        t, _ = T(250, y + 30, lab, 18, "bold", anchor="end", width=26); b += t
        b += f'<rect x="270" y="{y+6}" width="{max(w,4)}" height="38" rx="8" fill="{col}"/>'
        t, _ = T(280 + w, y + 32, f"{v:g} {u}".strip(), 18, "bold", fill=C["ink"]); b += t
    save(name, svg(W, H, b, title))

def compare(name, title, left, right, la, ra):
    W = 1000; n = max(len(la), len(ra)); H = 160 + n * 62
    b = ""
    for k, (hd, items, col, x) in enumerate([(left, la, C["grn"], 30), (right, ra, C["red"], 515)]):
        b += f'<rect x="{x}" y="80" width="455" height="{H-100}" rx="18" fill="{C["soft"]}"/><rect x="{x}" y="80" width="455" height="54" rx="18" fill="{col}"/><rect x="{x}" y="112" width="455" height="22" fill="{col}"/>'
        t, _ = T(x + 227, 116, hd, 22, "bold", "#fff", "middle"); b += t
        for i, it in enumerate(items):
            y = 165 + i * 62
            b += f'<circle cx="{x+30}" cy="{y}" r="7" fill="{col}"/>'
            t, _ = T(x + 50, y + 6, it, 17, width=44); b += t
    save(name, svg(W, H, b, title))

# ---------- road scenes ----------
def sign_img(nm, x, y, s=54):
    p = f"{FIG}/sign-{nm}.png"
    if not os.path.exists(p): return ""
    d = base64.b64encode(open(p, "rb").read()).decode()
    return f'<image href="data:image/png;base64,{d}" x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}"/>'

def car(x, y, ang=0, col="#1f6fd1", lab="", L=56, Wd=28):
    t = f'<g transform="translate({x} {y}) rotate({ang})"><rect x="{-L/2}" y="{-Wd/2}" width="{L}" height="{Wd}" rx="7" fill="{col}" stroke="#0b1220" stroke-width="1.5"/>'
    t += f'<rect x="{L/2-20}" y="{-Wd/2+4}" width="10" height="{Wd-8}" rx="2" fill="#cfe6ff"/><rect x="{-L/2+6}" y="{-Wd/2+4}" width="8" height="{Wd-8}" rx="2" fill="#cfe6ff" opacity=".8"/></g>'
    if lab: t += badge(x, y, 13, lab, "#0b1220")
    return t

def person(x, y, col="#d7262e", lab=""):
    t = f'<circle cx="{x}" cy="{y-10}" r="7" fill="{col}"/><rect x="{x-6}" y="{y-3}" width="12" height="18" rx="5" fill="{col}"/>'
    if lab: t += T(x + 14, y + 4, lab, 15, "bold")[0]
    return t

def arrow(d, col="#f5a700", w=6, dash=False):
    mid = f"m{col.strip('#')}"
    return (f'<defs><marker id="{mid}" markerWidth="26" markerHeight="26" refX="8" refY="13" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,2 L24,13 L0,24 z" fill="{col}"/></marker></defs>'
            f'<path d="{d}" stroke="{col}" stroke-width="{w}" fill="none" stroke-linecap="round" marker-end="url(#{mid})"{" stroke-dasharray=\"14 10\"" if dash else ""}/>')

def cross_road(W=900, H=620, cx=None, cy=None, rw=150):
    cx = cx or W / 2; cy = cy or H / 2 + 20
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="{C["grass"]}"/>'
    b += f'<rect x="0" y="{cy-rw/2-18}" width="{W}" height="{rw+36}" fill="{C["walk"]}"/><rect x="{cx-rw/2-18}" y="70" width="{rw+36}" height="{H-70}" fill="{C["walk"]}"/>'
    b += f'<rect x="0" y="{cy-rw/2}" width="{W}" height="{rw}" fill="{C["road"]}"/><rect x="{cx-rw/2}" y="70" width="{rw}" height="{H-70}" fill="{C["road"]}"/>'
    for x0, x1 in [(0, cx - rw / 2 - 10), (cx + rw / 2 + 10, W)]:
        b += f'<line x1="{x0}" y1="{cy}" x2="{x1}" y2="{cy}" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/>'
    for y0, y1 in [(70, cy - rw / 2 - 10), (cy + rw / 2 + 10, H)]:
        b += f'<line x1="{cx}" y1="{y0}" x2="{cx}" y2="{y1}" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/>'
    return b, cx, cy, rw

def straight_road(W=900, H=420, y=None, rw=150, center="dash"):
    y = y or (H + 70) / 2
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="{C["grass"]}"/><rect x="0" y="{y-rw/2-16}" width="{W}" height="{rw+32}" fill="{C["walk"]}"/><rect x="0" y="{y-rw/2}" width="{W}" height="{rw}" fill="{C["road"]}"/>'
    if center == "dash": b += f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/>'
    elif center == "solid": b += f'<line x1="0" y1="{y}" x2="{W}" y2="{y}" stroke="#fff" stroke-width="4"/>'
    elif center == "double": b += f'<line x1="0" y1="{y-4}" x2="{W}" y2="{y-4}" stroke="#fff" stroke-width="3"/><line x1="0" y1="{y+4}" x2="{W}" y2="{y+4}" stroke="#fff" stroke-width="3"/>'
    return b, y, rw

def zebra(x, y, w, h, vertical=True):
    b = ""
    if vertical:
        for i in range(int(h // 20)): b += f'<rect x="{x}" y="{y+i*20+3}" width="{w}" height="12" fill="#fff"/>'
    else:
        for i in range(int(w // 20)): b += f'<rect x="{x+i*20+3}" y="{y}" width="12" height="{h}" fill="#fff"/>'
    return b

def legend(items, x=20, y=None, H=620):
    y = y or H - 40; b = ""
    for i, (col, txt) in enumerate(items):
        b += f'<rect x="{x+i*290}" y="{y-14}" width="18" height="18" rx="4" fill="{col}"/>' + T(x + i * 290 + 26, y, txt, 16)[0]
    return b

def caption(W, H, txt):
    return f'<rect x="0" y="{H-46}" width="{W}" height="46" fill="#ffffff" opacity=".93"/>' + T(W / 2, H - 16, txt, 18, "bold", anchor="middle")[0]

SCENES = {}
SCENE_T = {"main_bend": "Asosiy yo'l buriladigan chorraha", "follow_2s": "Ikki soniya qoidasi", "blind_spot": "Ko'r zona", "lane_change": "Qatorni o'zgartirish",
    "overtake_bad": "Xavfli quvib o'tish", "closing": "Yaqinlashish tezligi", "stop_cross": "Piyodalar o'tish joyi yonida to'xtash", "stop_inter": "Chorraha yonida to'xtash",
    "stop_bus": "Bekat yonida to'xtash", "stop_3m": "3 metr qoidasi", "rail_stop": "Temir yo'l kesishmasi oldida to'xtash", "night_beam": "Yaqin va uzoq chiroq masofasi",
    "dazzle": "Ko'z qamashishi", "curve_line": "Burilishda harakatlanish", "skid": "Sirpanishdan chiqish", "tyre": "Shina protektori chuqurligi",
    "triangle_place": "Avariya belgisini qo'yish", "bus_child": "Avtobus ortidagi xavf", "roundabout": "Aylanma harakatli chorraha", "slope": "Nishablikda yo'l berish",
    "recovery": "Xavfsiz yon holat",
    "surfaces": "60 km/soatdan tormoz yo'li (reaksiyasiz)", "cpr": "Yurak-o'pka reanimatsiyasi: 30 : 2",
    "light_types": "Svetofor turlari", "light_phases": "Transport svetofori ishoralari", "crosswalk_top": "To'xtash chizig'i va piyodalar o'tish joyi",
    "line_solid": "Uzluksiz chiziq", "line_dash": "Uzlukli chiziq", "line_mixed": "Qo'sh aralash chiziq", "line_double": "Qo'sh uzluksiz chiziq",
    "regulator": "Tartibga soluvchi ishoralari", "intersection_equal": "Teng ahamiyatli yo'llar chorrahasi", "intersection_main": "Asosiy va ikkinchi darajali yo'l",
    "left_turn": "Chapga burilish", "overtake_ok": "Quvib o'tish", "rail_top": "Temir yo'l kesishmasi", "stopping_dist": "To'xtash masofasi"}
def scene(fn): SCENES[fn.__name__] = fn; return fn

@scene
def roles(title):
    items = [("H", "Haydovchi", "Transport vositasini boshqaradi"), ("P", "Piyoda", "Yo'lda transportdan tashqarida harakatlanadi"),
             ("Y", "Yo'lovchi", "Transport vositasida (haydovchidan tashqari) bo'ladi"), ("V", "Velosipedchi", "Velosiped boshqaradi — haydovchi hisoblanadi")]
    return None, ("grid", items)

def render_scene(name, title, sid):
    fn = SCENES.get(sid)
    if not fn: return False
    r = fn(title)
    if isinstance(r, tuple) and r[0] is None:
        kind, items = r[1]
        if kind == "grid": grid(name, title, [" | ".join(i) for i in items])
        return True
    W, H, body = r
    save(name, svg(W, H, body, title))
    return True

def from_line(line):
    """'chain x.svg :: title :: data' -> generate; returns (src, title)"""
    m = re.match(r"^(chain|grid|bars|compare|scene)\s+(\S+)\s*::\s*(.*)$", line.strip())
    if not m: return None
    kind, name, rest = m.groups()
    parts = [p.strip() for p in rest.split("::")]
    title = parts[0]
    if kind == "chain": chain(name, title, [x for x in parts[1].split(";;") if x.strip()])
    elif kind == "grid": grid(name, title, [x for x in parts[1].split(";;") if x.strip()])
    elif kind == "bars": bars(name, title, [x for x in parts[1].split(";;") if x.strip()])
    elif kind == "compare":
        l, r = parts[1].split("|")
        compare(name, title, l.strip(), r.strip(), [x.strip() for x in parts[2].split(";;") if x.strip()], [x.strip() for x in parts[3].split(";;") if x.strip()])
    elif kind == "scene":
        if not render_scene(name, SCENE_T.get(parts[1].strip(), title), parts[1].strip()): print("!! scene yo'q:", parts[1])
    return {"src": name, "title": title}

# ---------- road-marking scenes ----------
def _road_with(center, note, cars=(), overtake=None, W=900, H=420):
    b, y, rw = straight_road(W, H, center=center)
    if center == "mixed":
        b += f'<line x1="0" y1="{y-4}" x2="{W}" y2="{y-4}" stroke="#fff" stroke-width="3"/><line x1="0" y1="{y+4}" x2="{W}" y2="{y+4}" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/>'
    for c in cars: b += car(*c)
    if overtake: b += arrow(overtake[0], overtake[1], 6, True)
    b += caption(W, H, note)
    return W, H, b

@scene
def line_solid(t): return _road_with("solid", "Uzluksiz chiziq (1.1): kesib o'tish taqiqlangan", [(220, 283, 0, "#1f6fd1"), (640, 207, 180, "#d7262e")], ("M260 283 C 340 283, 360 212, 450 212", "#d7262e"))
@scene
def line_dash(t): return _road_with("dash", "Uzlukli chiziq (1.5): xavfsiz bo'lsa kesib o'tish mumkin", [(220, 283, 0, "#1f6fd1"), (430, 283, 0, "#475569")], ("M258 283 C 320 283, 310 207, 390 207 L 500 207 C 580 207, 570 283, 650 283", "#1f9d55"))
@scene
def line_double(t): return _road_with("double", "Qo'sh uzluksiz chiziq (1.3): kesib o'tish qat'iyan taqiqlangan", [(220, 283, 0, "#1f6fd1"), (640, 207, 180, "#d7262e")], ("M260 283 C 340 283, 360 212, 450 212", "#d7262e"))
@scene
def line_mixed(t): return _road_with("mixed", "Qo'sh chiziq (1.11): uzlukli tomondan kesib o'tish mumkin", [(220, 283, 0, "#1f6fd1"), (430, 283, 0, "#475569"), (760, 207, 180, "#d7262e")], ("M258 283 C 320 283, 310 207, 390 207 L 480 207 C 560 207, 550 283, 630 283", "#1f9d55"))

@scene
def crosswalk_top(t):
    W, H = 900, 560
    b, y, rw = straight_road(W, H, center="dash")
    b += zebra(420, y - rw / 2, 60, rw, vertical=True)
    b += f'<line x1="380" y1="{y}" x2="380" y2="{y+rw/2}" stroke="#fff" stroke-width="6"/>'
    b += car(320, y + rw / 4 + 2, 0, "#1f6fd1", "1") + person(450, y + 10, "#d7262e", "Piyoda")
    b += sign_img("crosswalk", 400, y - rw / 2 - 45, 50)
    b += caption(W, H, "To'xtash chizig'i oldida to'xtab, piyodani o'tkazing")
    return W, H, b

@scene
def intersection_equal(t):
    W, H = 900, 640
    b, cx, cy, rw = cross_road(W, H)
    b += car(cx + rw / 4, cy + rw / 2 + 60, -90, "#1f6fd1", "A") + car(cx + rw / 2 + 60, cy - rw / 4, 180, "#d7262e", "B")
    b += arrow(f"M{cx+rw/4} {cy+rw/2+30} L{cx+rw/4} {cy-rw/2-40}", "#1f6fd1") + arrow(f"M{cx+rw/2+30} {cy-rw/4} L{cx-rw/2-40} {cy-rw/4}", "#d7262e")
    b += caption(W, H, "Teng ahamiyatli yo'llar: A o'ngdagi B ga yo'l beradi")
    return W, H, b

@scene
def intersection_main(t):
    W, H = 900, 640
    b, cx, cy, rw = cross_road(W, H)
    b += car(cx + rw / 4, cy + rw / 2 + 60, -90, "#1f6fd1", "A") + car(cx - rw / 2 - 60, cy + rw / 4, 0, "#d7262e", "B")
    b += sign_img("yield", cx + rw / 2 + 40, cy + rw / 2 + 50, 56) + sign_img("main", cx - rw / 2 - 40, cy + rw / 2 + 50, 56)
    b += arrow(f"M{cx+rw/4} {cy+rw/2+30} L{cx+rw/4} {cy-rw/2-40}", "#1f6fd1", 6, True) + arrow(f"M{cx-rw/2-30} {cy+rw/4} L{cx+rw/2+40} {cy+rw/4}", "#d7262e")
    b += caption(W, H, "«Yo'l bering» (A) — asosiy yo'ldagi B ni o'tkazib yuboradi")
    return W, H, b

@scene
def left_turn(t):
    W, H = 900, 640
    b, cx, cy, rw = cross_road(W, H)
    b += car(cx + rw / 4, cy + rw / 2 + 60, -90, "#1f6fd1", "A") + car(cx - rw / 4, cy - rw / 2 - 60, 90, "#d7262e", "B")
    b += arrow(f"M{cx+rw/4} {cy+rw/2+30} C {cx+rw/4} {cy}, {cx} {cy-rw/4}, {cx-rw/2-40} {cy-rw/4}", "#1f6fd1", 6, True)
    b += arrow(f"M{cx-rw/4} {cy-rw/2-30} L{cx-rw/4} {cy+rw/2+40}", "#d7262e")
    b += caption(W, H, "Chapga burilayotgan A qarama-qarshi to'g'riga yuruvchi B ga yo'l beradi")
    return W, H, b

@scene
def rail_top(t):
    W, H = 900, 520
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="{C["grass"]}"/><rect x="380" y="70" width="140" height="{H-70}" fill="{C["road"]}"/>'
    b += f'<rect x="0" y="250" width="{W}" height="60" fill="#8d7b68"/>'
    for i in range(0, W, 26): b += f'<rect x="{i}" y="252" width="12" height="56" fill="#5b4636"/>'
    b += f'<rect x="0" y="262" width="{W}" height="5" fill="#9aa3b2"/><rect x="0" y="293" width="{W}" height="5" fill="#9aa3b2"/>'
    b += f'<rect x="380" y="250" width="140" height="60" fill="#5d636e"/>'
    b += f'<line x1="450" y1="352" x2="520" y2="352" stroke="#fff" stroke-width="6"/>'
    b += f'<rect x="445" y="332" width="130" height="10" rx="3" fill="#d7262e"/><rect x="460" y="332" width="18" height="10" fill="#fff"/><rect x="495" y="332" width="18" height="10" fill="#fff"/><rect x="530" y="332" width="18" height="10" fill="#fff"/><circle cx="578" cy="337" r="8" fill="#334155"/>'
    b += car(485, 400, -90, "#1f6fd1", "A")
    b += f'<rect x="40" y="256" width="250" height="48" rx="10" fill="#1f2937"/>' + T(165, 287, "POYEZD", 20, "bold", "#fff", "middle")[0]
    b += arrow("M300 280 L360 280", "#d7262e") + sign_img("railBarrier", 620, 420, 60)
    b += f'<rect x="596" y="354" width="54" height="26" rx="13" fill="#111"/><circle cx="610" cy="367" r="8" fill="#ff3b3b"/><circle cx="636" cy="367" r="8" fill="#5a1d1d"/>'
    b += caption(W, H, "Shlagbaum yopiq, qizil chiroq — to'xtash chizig'ida kuting")
    return W, H, b

@scene
def overtake_ok(t):
    W, H = 900, 420
    b, y, rw = straight_road(W, H, center="dash")
    b += car(180, y + rw / 4, 0, "#1f6fd1", "A") + car(380, y + rw / 4, 0, "#475569", "B", 70, 30)
    b += arrow(f"M210 {y+rw/4} C 260 {y+rw/4}, 260 {y-rw/4}, 330 {y-rw/4} L 460 {y-rw/4} C 520 {y-rw/4}, 510 {y+rw/4}, 570 {y+rw/4}", "#1f9d55", 6, True)
    b += caption(W, H, "Uzlukli chiziq, qarama-qarshi bo'lak bo'sh — quvib o'tish mumkin")
    return W, H, b

@scene
def stopping_dist(t):
    W, H = 1000, 420
    data = [(40, 11.1, 9.0), (60, 16.7, 20.2), (80, 22.2, 36.0), (100, 27.8, 56.2)]
    mx = 90; b = ""
    for i, (v, r, br) in enumerate(data):
        yy = 110 + i * 70; sc = (W - 300) / mx
        b += T(150, yy + 28, f"{v} km/soat", 20, "bold", anchor="end")[0]
        b += f'<rect x="170" y="{yy+6}" width="{r*sc}" height="34" fill="{C["acc"]}"/><rect x="{170+r*sc}" y="{yy+6}" width="{br*sc}" height="34" fill="{C["red"]}"/>'
        b += T(180 + (r + br) * sc, yy + 30, f"≈{r+br:.0f} m", 18, "bold")[0]
    b += legend([(C["acc"], "Reaksiya yo'li (1 soniya)"), (C["red"], "Tormoz yo'li (quruq asfalt)")], 170, 395, H)
    return W, H, b

def tlight(x, y, on=None, n=3, cols=("#d7262e", "#f5a700", "#1f9d55"), r=22, extra=None, label=""):
    h = n * (2 * r + 10) + 10
    b = f'<rect x="{x-r-10}" y="{y}" width="{2*r+20}" height="{h}" rx="14" fill="#1f2937"/>'
    for i in range(n):
        c = cols[i]; lit = on is not None and (i == on or (isinstance(on, (list, tuple)) and i in on))
        b += f'<circle cx="{x}" cy="{y+10+r+i*(2*r+10)}" r="{r}" fill="{c}" opacity="{1 if lit else .18}"/>'
    if extra:  # additional green arrow section to the right of bottom lamp
        ey = y + 10 + r + (n - 1) * (2 * r + 10)
        b += f'<rect x="{x+r+10}" y="{ey-r-6}" width="{2*r+16}" height="{2*r+12}" rx="10" fill="#1f2937"/><circle cx="{x+2*r+18}" cy="{ey}" r="{r}" fill="#1f9d55" opacity="{1 if extra=="on" else .18}"/>'
        b += f'<path d="M{x+2*r+6} {ey} h20 m-8 -9 l9 9 l-9 9" stroke="#fff" stroke-width="4" fill="none"/>'
    b += f'<rect x="{x-4}" y="{y+h}" width="8" height="70" fill="#475569"/>'
    if label: b += T(x, y + h + 100, label, 17, "bold", anchor="middle", width=18)[0]
    return b

@scene
def light_types(t):
    W, H = 1000, 520; b = ""
    b += tlight(130, 90, 0, label="Transport svetofori")
    b += tlight(330, 90, 2, extra="on", label="Qo'shimcha seksiyali")
    b += tlight(560, 90, 1, n=2, cols=("#d7262e", "#1f9d55"), label="Piyodalar svetofori")
    b += f'<rect x="700" y="110" width="140" height="70" rx="14" fill="#1f2937"/><circle cx="740" cy="145" r="22" fill="#d7262e"/><circle cx="800" cy="145" r="22" fill="#d7262e" opacity=".2"/><rect x="766" y="180" width="8" height="160" fill="#475569"/>' + T(770, 390, "Temir yo'l svetofori", 17, "bold", anchor="middle", width=18)[0]
    b += tlight(920, 90, None, n=1, cols=("#f5a700",), label="Miltillovchi sariq")
    b += f'<circle cx="920" cy="122" r="22" fill="#f5a700"/>'
    return W, H, b

@scene
def light_phases(t):
    W, H = 1000, 470; b = ""
    items = [(2, "Yashil", "Harakat ruxsat"), (None, "Yashil miltillash", "Vaqt tugayapti"), (1, "Sariq", "To'xtashga tayyorlan"), (0, "Qizil", "To'xta"), ((0, 1), "Qizil + sariq", "Tez orada yashil")]
    for i, (on, nm, d) in enumerate(items):
        x = 110 + i * 195
        b += tlight(x, 80, on if nm != "Yashil miltillash" else 2, r=20)
        if nm == "Yashil miltillash": b += f'<circle cx="{x}" cy="{80+10+20+2*50}" r="30" fill="none" stroke="#1f9d55" stroke-width="3" stroke-dasharray="6 6"/>'
        b += T(x, 345, nm, 18, "bold", anchor="middle")[0] + T(x, 372, d, 16, fill=C["mut"], anchor="middle", width=16)[0]
    return W, H, b

def officer(x, y, pose):
    """pose: side (qo'llar yon), up (o'ng qo'l yuqorida), front (o'ng qo'l oldinga)"""
    b = f'<circle cx="{x}" cy="{y}" r="22" fill="#f1c27d"/><rect x="{x-26}" y="{y-30}" width="52" height="14" rx="5" fill="#1e3a8a"/>'
    b += f'<rect x="{x-26}" y="{y+26}" width="52" height="90" rx="12" fill="#c6f432"/><rect x="{x-26}" y="{y+60}" width="52" height="8" fill="#e5e7eb"/>'
    b += f'<rect x="{x-22}" y="{y+116}" width="18" height="80" fill="#1e3a8a"/><rect x="{x+4}" y="{y+116}" width="18" height="80" fill="#1e3a8a"/>'
    if pose == "side":
        b += f'<rect x="{x-120}" y="{y+34}" width="94" height="16" rx="8" fill="#1e3a8a"/><rect x="{x+26}" y="{y+34}" width="94" height="16" rx="8" fill="#1e3a8a"/>'
    elif pose == "up":
        b += f'<rect x="{x+18}" y="{y-80}" width="16" height="110" rx="8" fill="#1e3a8a"/><rect x="{x-34}" y="{y+30}" width="16" height="80" rx="8" fill="#1e3a8a"/>'
        b += f'<rect x="{x+20}" y="{y-120}" width="12" height="44" rx="4" fill="#fff" stroke="#111" stroke-width="2"/>'
    else:
        b += f'<rect x="{x+26}" y="{y+34}" width="80" height="16" rx="8" fill="#1e3a8a" transform="rotate(-10 {x+26} {y+42})"/><rect x="{x-34}" y="{y+30}" width="16" height="80" rx="8" fill="#1e3a8a"/>'
    return b

@scene
def regulator(t):
    W, H = 1000, 500; b = ""
    data = [("side", "Qo'llar yonga uzatilgan", "Yon tomonlardan: to'g'riga va o'ngga; old-orqadan: to'xta"), ("up", "O'ng qo'l yuqoriga", "Barcha yo'nalishlar: to'xta (sariq ishora kabi)"), ("front", "O'ng qo'l oldinga", "Chap tomondan: barcha yo'nalishga; orqadan: to'xta")]
    for i, (p, nm, d) in enumerate(data):
        x = 170 + i * 330
        b += officer(x, 190, p) + T(x, 420, nm, 19, "bold", anchor="middle")[0] + T(x, 448, d, 16, fill=C["mut"], anchor="middle", width=30)[0]
    return W, H, b


# ---------- qo'shimcha sahnalar (26–105 mavzular) ----------
GRY, BLU, RED, GRN, AMB = "#475569", "#1f6fd1", "#d7262e", "#1f9d55", "#f5a700"
def _road(note, body, center="dash", W=900, H=420):
    b, y, rw = straight_road(W, H, center=center)
    return W, H, b + body + caption(W, H, note)
def dim(x1, x2, y, txt, col="#1b2230"):
    return f'<path d="M{x1} {y-10} v20 M{x2} {y-10} v20 M{x1} {y} H{x2}" stroke="{col}" stroke-width="3" fill="none"/>' + T((x1 + x2) / 2, y - 12, txt, 17, "bold", col, "middle")[0]
def tri(x, y, s=24): return f'<path d="M{x} {y-s} L{x+s} {y+s*.8} L{x-s} {y+s*.8} Z" fill="#fff" stroke="{RED}" stroke-width="7" stroke-linejoin="round"/>'
def zone(x, y, w, h, col, op=.35): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{col}" opacity="{op}"/>'
UP, LO = 207, 283

@scene
def follow_2s(t): return _road("Oldingi avtomobil belgi yonidan o'tgach «bir ming bir, bir ming ikki» deb sanang", car(220, LO, 0, BLU, "A") + car(640, LO, 0, GRY, "B") + dim(255, 605, 366, "quruq yo'lda 2 s, ho'lda 4 s, muzda 8–10 s"))
@scene
def blind_spot(t): return _road("Oynada ko'rinmaydigan zona: manevrdan oldin boshni burib tekshiring", f'<path d="M470 {LO-14} L300 {UP-34} L250 {UP+30} L440 {LO-14} Z" fill="{RED}" opacity=".45"/>' + car(470, LO, 0, BLU, "A") + car(330, UP, 0, GRY, "B") + f'<path d="M455 {LO+16} L150 {LO+38} L150 {LO-20} Z" fill="{GRN}" opacity=".3"/>' + T(160, 130, "Yashil — oynada ko'rinadi, qizil — ko'r zona", 17, "bold")[0])
@scene
def lane_change(t): return _road("Ko'zgu — ishora — yelka osha qarash — silliq o'tish", car(180, LO, 0, BLU, "A") + car(420, LO, 0, GRY, "B") + arrow(f"M215 {LO} C 290 {LO}, 300 {UP}, 400 {UP} L 620 {UP}", GRN, 6, True) + car(740, UP, 0, GRY, "C"))
@scene
def overtake_bad(t): return _road("Qarshi avtomobil yaqin — quvib o'tish peshonama-peshona to'qnashuvga olib keladi", car(180, LO, 0, BLU, "A") + car(340, LO, 0, GRY, "B", 80, 32) + car(690, UP, 180, RED, "C") + arrow(f"M215 {LO} C 260 {LO}, 260 {UP}, 330 {UP} L 500 {UP}", RED, 6, True) + arrow(f"M655 {UP} L560 {UP}", RED) + T(530, UP - 50, "Xavfli zona", 19, "bold", RED, "middle")[0])
@scene
def closing(t): return _road("90 + 90 km/soat: yaqinlashish tezligi 180 km/soat = 50 m/s", car(150, UP, 0, BLU, "A") + car(750, UP, 180, RED, "B") + arrow(f"M190 {UP} L300 {UP}", BLU) + arrow(f"M710 {UP} L600 {UP}", RED) + dim(180, 720, 140, "300 m masofa 6 soniyada yo'qoladi"))
@scene
def stop_cross(t):
    b = zebra(560, 170, 60, 150) + zone(430, LO - 37, 130, 74, RED) + car(330, LO + 18, 0, GRN, "P") + dim(430, 560, 366, "5 m") + sign_img("crosswalk", 640, 130, 50)
    return _road("Piyodalar o'tish joyida va unga 5 m qolganda to'xtash taqiqlanadi", b)
@scene
def stop_inter(t):
    b, y, rw, *_ = (cross_road() + (0,))[:4] if isinstance(cross_road(), tuple) else (cross_road(), 0, 0)
    b += zone(230, 332, 145, 73, RED) + dim(230, 375, 470, "5 m") + car(150, 384, 0, GRN, "P")
    return 900, 620, b + caption(900, 620, "Kesishuvchi qatnov qismi chetidan 5 m ichida to'xtash taqiqlanadi")
@scene
def stop_bus(t):
    b = f'<rect x="420" y="325" width="150" height="22" rx="4" fill="#1f6fd1"/>' + T(495, 342, "BEKAT", 15, "bold", "#fff", "middle")[0]
    b += zone(255, LO - 37, 165, 74, RED) + zone(570, LO - 37, 165, 74, RED) + car(495, LO + 14, 0, AMB, "", 110, 34) + dim(255, 420, 140, "15 m") + dim(570, 735, 140, "15 m")
    return _road("Bekatdan 15 m masofada to'xtash taqiqlanadi (faqat yo'lovchi chiqarish-tushirish mumkin)", b)
@scene
def stop_3m(t): return _road("To'xtagan avtomobil va uzluksiz chiziq orasida 3 m dan kam joy qolsa — to'xtash taqiqlanadi", car(450, LO + 18, 0, RED, "P") + car(200, LO, 0, BLU, "A") + arrow(f"M235 {LO} C 330 {LO}, 330 222, 450 222 L 580 222", RED, 5, True) + T(450, 130, "O'tib ketish uchun uzluksiz chiziqni bosishga majbur", 18, "bold", RED, "middle")[0], "solid")
@scene
def rail_stop(t):
    b = f'<rect x="640" y="70" width="60" height="304" fill="#8d7b68"/><rect x="652" y="70" width="6" height="304" fill="#d1d5db"/><rect x="684" y="70" width="6" height="304" fill="#d1d5db"/><rect x="520" y="235" width="9" height="95" fill="{RED}"/>'
    b += car(330, LO, 0, BLU, "A") + dim(365, 520, 366, "shlagbaumga 5 m") + dim(365, 640, 130, "shlagbaum bo'lmasa: relsga 10 m")
    return _road("Kesishma oldida to'xtash masofalari", b)
@scene
def night_beam(t):
    def beam(x, w, col, op): return f'<path d="M{x} {LO-10} L{x+w} {LO-45} L{x+w} {LO+45} L{x} {LO+10} Z" fill="{col}" opacity="{op}"/>'
    b = '<rect x="0" y="70" width="900" height="350" fill="#0b1220" opacity=".62"/>' + beam(150, 640, "#fde68a", .35) + beam(150, 260, "#fff7cc", .6) + car(120, LO, 0, BLU, "A") + person(560, LO + 24, "#cbd5e1") + person(330, LO + 24, "#f8fafc")
    b += T(280, 130, "Yaqin chiroq: 40–60 m", 18, "bold", "#fff", "middle")[0] + T(640, 130, "Uzoq chiroq: 100–150 m", 18, "bold", "#fde68a", "middle")[0]
    return _road("To'xtash masofasi yoritilgan masofadan oshmasligi kerak", b)
@scene
def dazzle(t):
    b = '<rect x="0" y="70" width="900" height="350" fill="#0b1220" opacity=".55"/>' + car(140, LO, 0, BLU, "A") + car(760, UP, 180, RED, "B") + f'<path d="M725 {UP-8} L250 {UP-20} L250 {LO+20} L725 {UP+10} Z" fill="#fde68a" opacity=".35"/>' + dim(175, 725, 140, "kamida 150 m qolganda yaqin chiroqqa o'ting", "#ffffff")
    return _road("Ko'z qamashsa: avariya chirog'ini yoqing, bo'lakni almashtirmay sekinlab to'xtang", b)
@scene
def curve_line(t):
    W, H = 900, 520
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="{C["grass"]}"/><path d="M200 520 L200 420 Q200 200 420 200 L900 200" stroke="{C["road"]}" stroke-width="150" fill="none"/><path d="M200 520 L200 420 Q200 200 420 200 L900 200" stroke="#fff" stroke-width="3" stroke-dasharray="22 16" fill="none"/>'
    b += arrow("M240 470 L240 410 Q250 244 420 240 L700 240", GRN, 6, True) + car(240, 440, -90, BLU, "A")
    b += T(330, 452, "1. Kirishdan oldin tormoz", 18, "bold")[0] + T(380, 395, "2. Burilishda bir tekis tezlik", 18, "bold")[0] + T(690, 350, "3. Chiqishda silliq gaz", 18, "bold")[0]
    return W, H, b + caption(W, H, "Burilishga sekin kiriladi, tormoz burilish ichida emas, undan oldin bosiladi")
@scene
def skid(t):
    b = f'<path d="M120 {LO} C 260 {LO}, 330 {LO-10}, 430 {LO-30}" stroke="#94a3b8" stroke-width="5" stroke-dasharray="10 8" fill="none"/>' + car(470, LO - 34, 25, RED, "A") + arrow(f"M510 {LO-22} C 580 {LO}, 640 {LO}, 740 {LO}", GRN, 6, True) + zone(300, LO - 37, 260, 74, "#bae6fd", .35) + T(430, 130, "Orqa qism sirpansa — rulni sirpanish tomonga buring", 18, "bold", None, "middle")[0]
    return _road("Gazni qo'yib yuboring, keskin tormoz bosmang, rulni silliq to'g'rilang", b)
@scene
def tyre(t):
    W, H = 1000, 420; b = ""
    for i, (h, col, nm, d) in enumerate([(60, GRN, "Yangi: 7–8 mm", "Suvni yaxshi chiqaradi"), (30, AMB, "3 mm", "Ho'l yo'lda tormoz yo'li uzayadi"), (12, RED, "1,6 mm", "Yengil avtomobil uchun eng past chegara")]):
        x = 60 + i * 320
        b += f'<rect x="{x}" y="200" width="240" height="60" fill="#1f2937"/>'
        for k in range(5): b += f'<rect x="{x+k*52}" y="{200-h}" width="32" height="{h}" fill="#1f2937"/>'
        b += f'<path d="M{x+42} {200-h} V200" stroke="{col}" stroke-width="6"/>' + T(x + 120, 300, nm, 20, "bold", col, "middle")[0] + T(x + 120, 328, d, 16, fill=C["mut"], anchor="middle", width=26)[0]
    return W, H, b
@scene
def triangle_place(t): return _road("Avariya belgisi: aholi punktida 15 m, undan tashqarida 30 m dan kam bo'lmagan masofada", car(640, LO + 14, 0, RED, "!") + tri(300, LO + 14, 20) + dim(300, 605, 366, "≥15 m (aholi punkti) / ≥30 m (tashqarida)") + car(110, LO, 0, BLU, "A"))
@scene
def bus_child(t): return _road("To'xtagan avtobus ortidan bola chiqishi mumkin — sekinlang, tormozga tayyor turing", car(470, LO + 16, 0, AMB, "", 130, 36) + person(560, LO - 14, RED) + arrow(f"M560 {LO-30} L560 {UP}", RED, 4, True) + car(180, LO - 8, 0, BLU, "A") + f'<path d="M215 {LO-8} L560 {LO-60} L760 {LO-60} L760 {LO-20} Z" fill="#fff" opacity=".18"/>')
@scene
def roundabout(t):
    import math
    W, H = 900, 620; cx, cy = 450, 325
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="{C["grass"]}"/><rect x="0" y="{cy-60}" width="{W}" height="120" fill="{C["road"]}"/><rect x="{cx-60}" y="70" width="120" height="{H-70}" fill="{C["road"]}"/><circle cx="{cx}" cy="{cy}" r="190" fill="{C["road"]}"/><circle cx="{cx}" cy="{cy}" r="85" fill="{C["grass"]}" stroke="#fff" stroke-width="4"/>'
    b += arrow("M555 415 A 138 138 0 0 0 555 235", GRN) + arrow("M345 235 A 138 138 0 0 0 345 415", GRN) + car(480, 545, -90, BLU, "A") + car(585, 300, -80, RED, "B")
    return W, H, b + caption(W, H, "Aylanma harakat soat miliga teskari; ustuvorlikni belgi ko'rsatadi")
@scene
def slope(t):
    W, H = 900, 460
    b = f'<rect x="0" y="70" width="{W}" height="{H-70}" fill="#dbeafe"/><path d="M0 400 L900 170 L900 460 L0 460 Z" fill="{C["grass"]}"/><path d="M0 400 L900 170" stroke="{C["road"]}" stroke-width="22"/>'
    b += '<g transform="rotate(-14.3)">' + "" + '</g>'
    def side(x, y, col, flip, lab): return f'<g transform="translate({x} {y}) rotate(-14.3) scale({flip} 1)"><path d="M-46 0 v-18 h16 l12 -18 h34 l14 18 h16 v18 Z" fill="{col}" stroke="#111"/><circle cx="-26" cy="2" r="9" fill="#111"/><circle cx="28" cy="2" r="9" fill="#111"/></g>' + T(x, y - 50, lab, 18, "bold", col, "middle")[0]
    b += side(250, 325, BLU, 1, "A yuqoriga") + side(620, 230, RED, -1, "B pastga")
    return W, H, b + caption(W, H, "Tor nishablikda to'siq bo'lsa, pastga tushayotgan B yo'l beradi")
@scene
def recovery(t):
    W, H = 900, 420
    b = f'<ellipse cx="180" cy="230" rx="26" ry="28" fill="#f1c27d"/><path d="M206 215 Q300 190 420 215 L640 235 Q700 240 760 262 L760 285 L620 285 Q500 290 420 285 L206 265 Z" fill="{BLU}"/><path d="M470 250 Q520 160 590 200 L640 285" stroke="#1e3a8a" stroke-width="30" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M280 240 Q230 290 190 268" stroke="#1e40af" stroke-width="18" fill="none" stroke-linecap="round"/><rect x="60" y="300" width="780" height="8" fill="{GRY}"/>'
    b += T(180, 160, "Bosh orqaga engashgan, og'iz pastga", 17, "bold", None, "middle")[0] + T(620, 130, "Yuqoridagi tizza bukilgan — tayanch", 17, "bold", None, "middle")[0]
    return W, H, b + caption(W, H, "Hushsiz, lekin nafas olayotgan jabrlanuvchi yon tomonga yotqiziladi")
@scene
def cpr(t):
    W, H = 1000, 420; b = ""
    for i, (a, nm, d, col) in enumerate([("30", "Bosish", "Ko'krak markaziga, 5–6 sm chuqurlikda", RED), ("2", "Sun'iy nafas", "Har biri 1 soniya, ko'krak ko'tarilsin", BLU), ("100–120", "Daqiqasiga", "Bosish sur'ati, to'xtovsiz", GRN)]):
        x = 180 + i * 320
        b += f'<circle cx="{x}" cy="185" r="78" fill="{col}"/>' + T(x, 200, a, 44 if len(a) < 4 else 32, "bold", "#fff", "middle")[0] + T(x, 310, nm, 22, "bold", None, "middle")[0] + T(x, 340, d, 17, fill=C["mut"], anchor="middle", width=28)[0]
    return W, H, b
@scene
def surfaces(t):
    W, H = 1000, 440; b = ""
    for i, (nm, d, col) in enumerate([("Quruq asfalt", 20, GRN), ("Ho'l asfalt", 35, AMB), ("Qor", 57, "#0891b2"), ("Muz", 95, RED)]):
        y = 100 + i * 78
        b += T(190, y + 30, nm, 20, "bold", anchor="end")[0] + f'<rect x="210" y="{y+4}" width="{d*6.4}" height="42" rx="8" fill="{col}"/>' + T(222 + d * 6.4, y + 33, f"≈{d} m", 20, "bold")[0]
    return W, H, b

@scene
def main_bend(t):
    b, cx, cy, rw = cross_road()
    b += f'<path d="M{cx+38} 600 L{cx+38} {cy+60} Q{cx+38} {cy+38} {cx-20} {cy+38} L20 {cy+38}" stroke="#f5b301" stroke-width="10" opacity=".55" fill="none"/>'
    b += car(cx + 38, 520, -90, BLU, "A") + arrow(f"M{cx+38} 485 L{cx+38} {cy+20} Q{cx+38} {cy-38} {cx-20} {cy-38} L{cx-180} {cy-38}", BLU)
    b += car(170, cy + 38, 0, RED, "B") + arrow(f"M205 {cy+38} L{cx+230} {cy+38}", RED, 6, True) + car(cx - 38, 130, 90, GRY, "C")
    b += sign_img("main", cx + 105, 470, 50) + sign_img("yield", cx - 160, 100, 50)
    return 900, 620, b + caption(900, 620, "Asosiy yo'l pastdan chapga buriladi: A va B asosiy yo'lda, C eng oxirida")
