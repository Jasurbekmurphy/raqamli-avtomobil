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
        r, c = divmod(i, cols); x = 30 + c * cw; y = 85 + r * (ch + 16); col = PAL[i % len(PAL)]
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
SCENE_T = {"light_types": "Svetofor turlari", "light_phases": "Transport svetofori ishoralari", "crosswalk_top": "To'xtash chizig'i va piyodalar o'tish joyi",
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
    data = [(40, 8.3, 8.0), (60, 12.5, 18.0), (80, 16.7, 32.0), (100, 20.8, 50.0)]
    mx = 75; b = ""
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
