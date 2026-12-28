#!/usr/bin/env python3
"""KM.17 RTR: tNNN.json -> 8 ta .docx + taqdimot .pptx  (rtr/docx/NNN/)"""
import json, os, re, sys, subprocess, hashlib
from docx import Document
from docx.shared import Pt, Cm, RGBColor, Emu
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from pptx import Presentation
from pptx.util import Inches, Pt as PPt, Emu as PEmu
from pptx.dml.color import RGBColor as PRGB
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from PIL import Image

PUB = "/tmp/w/app/public"
OUT = f"{PUB}/rtr/docx"
PNG = "/tmp/w/rtr/png"
SITE = "https://texnikumrtr.uz/yhq/"
PROF = "30711605 – Avtomobillar servisi"
MOD = "KM.17. Yo‘l harakati qoidalari va harakat xavfsizligi"
os.makedirs(PNG, exist_ok=True)
ACC = RGBColor(0xC8, 0x7F, 0x00)

def png_of(src):
    """fig src -> PNG path for docx/pptx"""
    p = f"{PUB}/{src}" if "/" in src else f"{PUB}/rtr/fig/{src}"
    if not os.path.exists(p): return None
    key = f"{PNG}/{hashlib.md5(p.encode()).hexdigest()[:10]}"
    svg = p.endswith(".svg")
    out = key + ("-q.png" if svg else ".jpg")
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(p): return out
    if svg:
        full = key + ".png"
        if not (os.path.exists(full) and os.path.getmtime(full) >= os.path.getmtime(p)):
            subprocess.run(["node", "/tmp/w/tools/svg2png.cjs", p, full], check=True)
        im = Image.open(full).convert("RGB"); im.thumbnail((1400, 1400)); im.quantize(64).save(out)  # hajmni kichraytirish
    else:
        im = Image.open(p)
        if im.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", im.size, "white"); im = im.convert("RGBA"); bg.paste(im, mask=im.split()[3]); im = bg
        im = im.convert("RGB"); im.thumbnail((1100, 1100)); im.save(out, quality=60, optimize=True, progressive=True)
    return out

def svg_batch(srcs):
    """convert many svgs in one browser run"""
    args = []
    for s in srcs:
        p = f"{PUB}/rtr/fig/{s}" if "/" not in s else f"{PUB}/{s}"
        if not p.endswith(".svg") or not os.path.exists(p): continue
        out = f"{PNG}/{hashlib.md5(p.encode()).hexdigest()[:10]}.png"
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(p): continue
        args += [p, out]
    if args: subprocess.run(["node", "/tmp/w/tools/svg2png.cjs", *args], check=True)

# ---------------- docx helpers ----------------
def new_doc():
    d = Document()
    st = d.styles["Normal"]; st.font.name = "Times New Roman"; st.font.size = Pt(13)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    pf = st.paragraph_format; pf.space_after = Pt(4); pf.line_spacing = 1.15
    for s in ("Heading 1", "Heading 2", "Heading 3", "Heading 4"):
        h = d.styles[s]; h.font.name = "Times New Roman"; h.font.color.rgb = RGBColor(0x1B, 0x22, 0x30)
        h.element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman") if h.element.rPr is not None else None
    d.styles["Heading 1"].font.size = Pt(16); d.styles["Heading 2"].font.size = Pt(14); d.styles["Heading 3"].font.size = Pt(13); d.styles["Heading 4"].font.size = Pt(13)
    for sec in d.sections:
        sec.top_margin = sec.bottom_margin = Cm(2); sec.left_margin = Cm(3); sec.right_margin = Cm(1.5)
    return d

def runs(par, text, bold=False, italic=False, size=None, color=None):
    for i, part in enumerate(re.split(r"(\*\*[^*]+\*\*)", str(text))):
        if not part: continue
        b = part.startswith("**") and part.endswith("**")
        r = par.add_run(part[2:-2] if b else part)
        r.bold = bold or b; r.italic = italic
        if size: r.font.size = Pt(size)
        if color: r.font.color.rgb = color
    return par

def P(d, text, align=None, **k):
    p = d.add_paragraph(); runs(p, text, **k)
    if align == "c": p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == "j": p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    return p

def shade(cell, hexcol):
    tcPr = cell._tc.get_or_add_tcPr(); sh = OxmlElement("w:shd")
    sh.set(qn("w:val"), "clear"); sh.set(qn("w:color"), "auto"); sh.set(qn("w:fill"), hexcol); tcPr.append(sh)

def table(d, rows, head=True, widths=None, size=11):
    ncol = max(len(r) for r in rows)
    t = d.add_table(rows=0, cols=ncol); t.style = "Table Grid"; t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, r in enumerate(rows):
        cells = t.add_row().cells
        for j in range(ncol):
            c = cells[j]; c.text = ""
            txt = r[j] if j < len(r) else ""
            lines = str(txt).split("\n")
            for k, ln in enumerate(lines):
                par = c.paragraphs[0] if k == 0 else c.add_paragraph()
                runs(par, ln.replace("**", "") if (head and i == 0) else ln, bold=(head and i == 0), size=size)
            if head and i == 0: shade(c, "F3D27A")
    if widths:
        for row in t.rows:
            for j, w in enumerate(widths):
                if j < len(row.cells): row.cells[j].width = Cm(w)
    d.add_paragraph()
    return t

def img(d, src, cap=None, width=15):
    p = png_of(src)
    if not p: return
    d.add_picture(p, width=Cm(width)); d.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    if cap: P(d, cap, "c", italic=True, size=11)

def header(d, T, sec):
    for s in (PROF, MOD):
        P(d, s, "c", bold=True)
    P(d, sec, "c", bold=True, size=16, color=ACC)
    P(d, f"{T['n']}-mavzu. {T['title']}", "c", bold=True, size=14)
    P(d, f"Mashg‘ulot turi: {T['tur'].lower()} mashg‘ulot (2 akademik soat).")
    P(d, f"Raqamli ta’lim resursida: {SITE}#/mavzu/{T['n']}", size=11, color=RGBColor(0x1F, 0x6F, 0xD1))

def blocks(d, bl):
    for b in bl:
        k = b["k"]
        if k == "p": P(d, b["t"], "j")
        elif k == "h3": d.add_heading(b["t"], 3)
        elif k == "h4": d.add_heading(b["t"], 4)
        elif k == "note":
            t = d.add_table(rows=1, cols=1); t.style = "Table Grid"; c = t.rows[0].cells[0]; shade(c, "FFF4D6"); c.text = ""; runs(c.paragraphs[0], b["t"]); d.add_paragraph()
        elif k in ("ul", "ol"):
            for i, it in enumerate(b["items"]):
                p = d.add_paragraph(style="List Bullet" if k == "ul" else "List Number"); runs(p, it)
        elif k == "table": table(d, b["rows"], head=True, size=10)
        elif k == "img": img(d, b["src"])
        elif k == "fig" and b.get("src"): img(d, b["src"], b.get("cap"))

def fn(T, k, name, ext="docx"):
    n = f"{T['n']:03d}"; os.makedirs(f"{OUT}/{n}", exist_ok=True)
    return f"{OUT}/{n}/KM17_{n}_{k}_{name}.{ext}"

# ---------------- 8 hujjat ----------------
def d_maruza(T):
    d = new_doc(); header(d, T, "Ma’ruza matni")
    for s in T["maruza"]:
        d.add_heading(s["h"], 2); blocks(d, s["blocks"])
    d.save(fn(T, 1, "maruza"))

def d_tex(T):
    x = T["tex"]; d = new_doc(); header(d, T, "Ta’lim texnologiyasi")
    d.add_heading("Mashg‘ulot pasporti", 2)
    rows = [["Ko‘rsatkich", "Mazmuni"], ["Mashg‘ulot turi", f"{T['tur']} mashg‘ulot, 2 akademik soat (80 daqiqa)"], ["Mashg‘ulot shakli", x["form"]], ["Maqsad", x["goal"] or T["goal"]], ["Usullar", x["methods"]], ["Vositalar", x["tools"]], ["Kutilayotgan natija", x["result"]]]
    if T.get("natija"): rows.insert(4, ["O‘quv natijalari", "\n".join(f"{i+1}. {a}" for i, a in enumerate(T["natija"]))])
    table(d, [r for r in rows if r[1]], widths=[5, 11.5])
    d.add_heading("Mashg‘ulotning texnologik xaritasi", 2)
    table(d, [["Bosqich, vaqt", "O‘qituvchi faoliyati", "O‘quvchi faoliyati", "Metod va vositalar"]] + [[f"{r[0]}\n{r[1]}", r[2], r[3], r[4] if len(r) > 4 else ""] for r in x["rows"]], widths=[3.6, 6, 4, 3], size=10)
    for m in x.get("meth", []):
        d.add_heading(f"Interfaol metod: {m['name']}", 3)
        P(d, f"**Maqsad:** {m['goal']}"); P(d, f"**Vaqt:** {m['time']}")
        for i, s in enumerate(m["steps"]): P(d, f"{i+1}) {s}")
        if m.get("res"): P(d, f"**Natija:** {m['res']}")
    if x.get("tasks"):
        d.add_heading("Mustaqil ish topshiriqlari", 3)
        for i, t in enumerate(x["tasks"]): P(d, f"{i+1}. {t}")
    d.save(fn(T, 2, "talim_texnologiyasi"))

def d_taqdimot(T):
    d = new_doc(); header(d, T, "Taqdimot (slaydlar matni)")
    P(d, f"Taqdimot raqamli ta’lim resursida interaktiv ko‘rinishda ham mavjud: {SITE}#/mavzu/{T['n']}/taqdimot", size=11)
    for i, s in enumerate(T["slides"]):
        d.add_heading(f"{i+1}-slayd. {s['t']}", 3)
        for b in s["b"]: P(d, f"– {b}")
        if s.get("fig"): img(d, s["fig"], width=12)
    d.save(fn(T, 3, "taqdimot"))
    pptx(T)

def d_vizual(T):
    d = new_doc(); header(d, T, "Vizual-didaktik materiallar")
    for i, f in enumerate(T["figs"]):
        img(d, f["src"], f"{i+1}-rasm. {f['title']}")
    d.save(fn(T, 4, "vizual_didaktik"))

def d_video(T):
    v = T["video"]; n = f"{T['n']:03d}"
    d = new_doc(); header(d, T, "Video materiallar")
    file = v.get("file") or f"rtr/video/KM17_{n}_video.mp4"
    table(d, [["Video nomi", f"{T['n']}-mavzu videodarsi: {T['title']}"], ["Fayl", file], ["Onlayn ko‘rish", f"{SITE}#/mavzu/{T['n']}/video"], ["To‘g‘ridan-to‘g‘ri havola", SITE + file]], head=False, widths=[5, 11.5])
    if v.get("pre"):
        d.add_heading("Videoni ko‘rishdan oldin", 3); P(d, "Mavzu rejasi bilan tanishing va quyidagi savollarga javob izlab ko‘ring.")
        for i, x in enumerate(v["pre"]): P(d, f"{i+1}. {x}")
    if v.get("post"):
        d.add_heading("Videodan keyingi savollar", 3)
        for i, x in enumerate(v["post"]): P(d, f"{i+1}. {x}")
    d.add_heading("Darsda foydalanish bo‘yicha tavsiya", 3)
    P(d, "Videoni mashg‘ulotning yangi mavzu bayoni bosqichida 3–5 daqiqalik qismlarga bo‘lib ko‘rsating. Har bir qismdan keyin bitta savol berib, o‘quvchilar javobini muhokama qiling. Video o‘quvchilar uchun mustaqil takrorlash manbai sifatida ham tavsiya etiladi.", "j")
    d.save(fn(T, 5, "video"))

def d_xarita(T):
    x = T["xarita"]; d = new_doc(); header(d, T, "Yo‘riqli texnologik xarita")
    table(d, [["Modul nomi:", MOD], ["Mashg‘ulot mavzusi:", f"{T['n']}-mavzu. {T['title']}"], ["Ish nomi:", x["title"]], ["Maqsad:", x["goal"]], ["Vaqt:", x["time"]]], head=False, widths=[5, 11.5])
    rows = [["Bajariladigan ishlar", "Moslamalar, vositalar", "Bajarish tartibi", "Natija"]]
    for i, s in enumerate(x["steps"]):
        rows.append([f"{i+1}. {s[0]}", s[1] if len(s) > 1 else "", s[2] if len(s) > 2 else "", s[3] if len(s) > 3 else ""])
    table(d, rows, widths=[3.8, 3.8, 6.4, 3.2], size=10)
    if x.get("safety"): d.add_heading("Xavfsizlik talablari", 3); P(d, x["safety"], "j")
    if x.get("check"):
        d.add_heading("O‘z-o‘zini nazorat qilish", 3)
        for c in x["check"]: P(d, f"☐ {c}")
    d.save(fn(T, 6, "yoriqli_texnologik_xarita"))

def d_baholash(T):
    d = new_doc(); header(d, T, "Baholash vositalari")
    P(d, f"Taqvim reja bo‘yicha baholash shakli: {T.get('baho') or ''}")
    d.add_heading("Baholash mezonlari", 3)
    table(d, [["Baho", "Mezon"]] + T["criteria"], widths=[3.5, 13])
    P(d, "Test natijasi: 86% va yuqori — 5 (a’lo), 71–85% — 4 (yaxshi), 56–70% — 3 (qoniqarli), 55% dan past — 2 (qoniqarsiz).", size=11)
    if T["quiz"]:
        d.add_heading("Test topshiriqlari", 3)
        for i, q in enumerate(T["quiz"]):
            P(d, f"{i+1}. {q['q']}", bold=True)
            for j, o in enumerate(q["o"]): P(d, f"   {'ABCD'[j]}) {o}")
        d.add_heading("Javoblar kaliti", 3)
        P(d, ", ".join(f"{i+1}-{'ABCD'[q['a']]}" for i, q in enumerate(T["quiz"]) if q.get("a") is not None))
    d.save(fn(T, 7, "baholash_vositalari"))

def d_gloss(T):
    d = new_doc(); header(d, T, "Glossariy")
    g = sorted(T["gloss"], key=lambda x: x["t"].lower())
    if g: table(d, [["Atama", "Inglizcha", "Izohi"]] + [[x["t"], x["en"], x["d"]] for x in g], widths=[4.3, 4, 8.2], size=11)
    d.save(fn(T, 8, "glossariy"))

# ---------------- pptx ----------------
BG = PRGB(0x11, 0x14, 0x1A); FG = PRGB(0xF2, 0xF4, 0xF7); AC = PRGB(0xF5, 0xB3, 0x01); MU = PRGB(0x9A, 0xA3, 0xB2)
def pptx(T):
    pr = Presentation(); pr.slide_width = Inches(13.333); pr.slide_height = Inches(7.5)
    blank = pr.slide_layouts[6]
    for i, s in enumerate(T["slides"]):
        sl = pr.slides.add_slide(blank)
        sl.background.fill.solid(); sl.background.fill.fore_color.rgb = BG
        wide = re.match(r"s\d{3}_", s.get("fig") or "") and png_of(s["fig"])
        if wide:  # 3D rasm butun slaydga, matn ostida qorong'i soya
            sl.shapes.add_picture(wide, 0, 0, pr.slide_width, pr.slide_height)
            sh = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, pr.slide_width if i == 0 else Inches(7.4), pr.slide_height); sh.line.fill.background(); sh.shadow.inherit = False
            sh.fill.gradient(); sh.fill.gradient_angle = 90 if i == 0 else 0
            for st, (al, c) in zip(sh.fill.gradient_stops, ((94, "11141A"), (45, "11141A")) if i == 0 else ((95, "11141A"), (0, "11141A"))):
                st.color.rgb = BG; e = st._gs.find(qn("a:srgbClr")); x = e.makeelement(qn("a:alpha"), {"val": str(al * 1000)}); e.append(x)
        for k in range(14):  # lane stripes
            r = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.2 + k * 0.95), Inches(7.28), Inches(0.55), Inches(0.12)); r.fill.solid(); r.fill.fore_color.rgb = AC; r.line.fill.background()
        if i == 0:
            tb = sl.shapes.add_textbox(Inches(0.8), Inches(1.4), Inches(11.7), Inches(0.6)).text_frame
            tb.text = f"KM.17 · {T['n']}-MAVZU · {T['tur'].upper()}"; p = tb.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.runs[0].font.size = PPt(22); p.runs[0].font.color.rgb = AC; p.runs[0].font.bold = True
            tb = sl.shapes.add_textbox(Inches(0.8), Inches(2.3), Inches(11.7), Inches(3)).text_frame; tb.word_wrap = True
            tb.text = s["t"].upper(); p = tb.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.runs[0].font.size = PPt(44); p.runs[0].font.bold = True; p.runs[0].font.color.rgb = FG
            tb = sl.shapes.add_textbox(Inches(0.8), Inches(5.6), Inches(11.7), Inches(0.6)).text_frame
            tb.text = "Maxsus fan o‘qituvchisi Anvardinov Jasurbek"; p = tb.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; p.runs[0].font.size = PPt(18); p.runs[0].font.color.rgb = MU
            continue
        fig = png_of(s["fig"]) if s.get("fig") and not wide else None
        tw = 5.6 if wide else 6.2 if fig else 11.8
        tb = sl.shapes.add_textbox(Inches(0.7), Inches(0.6), Inches(tw), Inches(1.2)).text_frame; tb.word_wrap = True
        tb.text = s["t"].upper(); r = tb.paragraphs[0].runs[0]; r.font.size = PPt(36 if len(s["t"]) < 40 else 28); r.font.bold = True; r.font.color.rgb = AC
        tb = sl.shapes.add_textbox(Inches(0.7), Inches(2.0), Inches(tw), Inches(5)).text_frame; tb.word_wrap = True
        for j, b in enumerate(s["b"]):
            p = tb.paragraphs[0] if j == 0 else tb.add_paragraph()
            p.text = f"▸  {b}"; p.space_after = PPt(12)
            for r in p.runs: r.font.size = PPt(26 if len(s["b"]) <= 4 else 22); r.font.color.rgb = FG
        if fig:
            im = Image.open(fig); w, h = im.size; mw, mh = 5.6, 5.2
            sc = min(mw / w, mh / h); W, H = w * sc, h * sc
            sl.shapes.add_picture(fig, Inches(7.2 + (mw - W) / 2), Inches(1.2 + (mh - H) / 2), Inches(W), Inches(H))
    pr.save(fn(T, 3, "taqdimot", "pptx"))

def build(n):
    T = json.load(open(f"{PUB}/rtr/t{n:03d}.json"))
    svg_batch([f["src"] for f in T["figs"]] + [s["fig"] for s in T["slides"] if s.get("fig")] + [b["src"] for s in T["maruza"] for b in s["blocks"] if b["k"] == "fig" and b.get("src")])
    for f in (d_maruza, d_tex, d_taqdimot, d_vizual, d_video, d_xarita, d_baholash, d_gloss): f(T)

if __name__ == "__main__":
    ns = [int(a) for a in sys.argv[1:]] or range(1, 106)
    for n in ns: build(n)
    print("docs", len(list(ns)))
