#!/usr/bin/env python3
"""KM.17 RTR: src/tNNN.txt -> app/public/rtr/tNNN.json (+ index.json)"""
import json, os, re, sys, glob, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import figs as FG
SRC = os.environ.get("SRC", "/mnt/project-files/km17-yhq/rtr/src")
OUT = os.environ.get("OUT", "/tmp/w/app/public/rtr")
TAQ = json.load(open("/tmp/w/app/src/data/taqvim.json"))
OMT = "/tmp/w/data"

def uz(s):
    s = re.sub(r"([oOgG])'", lambda m: m.group(1) + "\u2018", s)
    s = re.sub(r"(?<=\w)'(?=\w)", "\u2019", s)
    s = s.replace("'", "\u2019")
    return s

BLOCKS = [
    (1, 12, "YHQ asoslari, qonunchilik va hujjatlar"),
    (13, 20, "Yo‘l belgilari va yo‘l chiziqlari"),
    (21, 24, "Svetofor va tartibga soluvchi ishoralari"),
    (25, 33, "Harakat ishtirokchilarining huquq va majburiyatlari"),
    (34, 44, "Chorrahalar, piyodalar o‘tish joylari va temir yo‘l kesishmalari"),
    (45, 55, "Ogohlantiruvchi ishoralar, quvib o‘tish, to‘xtash va to‘xtab turish"),
    (56, 67, "Transport vositasining texnik holati va harakat xavfsizligi"),
    (68, 75, "Yo‘l sharoiti va ob-havo"),
    (76, 83, "Transport oqimi, masofa va xavfsiz tezlik"),
    (84, 91, "Qorong‘i vaqt va murakkab yo‘l sharoitlari"),
    (92, 102, "Yo‘l-transport hodisalari va ularning oldini olish"),
    (103, 105, "YTHda birinchi yordam"),
]
DROP_IMG = {1, 26, 31, 32, 33} | set(range(35, 78))  # O'MT dagi ekran skrinshotlari
def block_of(n):
    for i, (a, b, _) in enumerate(BLOCKS):
        if a <= n <= b: return i
    return 0

def split(s, sep): return [x.strip() for x in s.split(sep)]

def expand(S, M, n, title, tur):
    """Qisqa format: @maruza ichidagi [slide:] va [fig: generator] qatorlaridan slayd va rasmlar ro'yxatini tuzadi."""
    body, slides, figs, heads = [], [], [], []
    head, first, cur = None, [], None
    def close():
        if cur is not None: cur["say"] = first[0] if first else cur["t"] + "."
    allf = " ".join(S.get("maruza", []))
    def addfig():  # slayddagi rasm ma'ruzada alohida berilmagan bo'lsa, bo'lim oxiriga qo'shiladi
        f = cur and cur.get("fig")
        if f and "scene " + f not in allf and " " + f + " ::" not in allf and f not in [g["src"] for g in figs]:
            figs.append({"src": f, "title": head}); body.append(f"[fig:{f}|{head}]")
    for ln in S.get("maruza", []):
        t = ln.strip()
        if t.startswith("### "):
            close(); addfig(); head, first, cur = t[4:].strip(), [], None; heads.append(head); body.append(ln); continue
        m = re.match(r"^\[slide:(.*)\]$", t)
        if m:
            b, _, f = m.group(1).partition("|")
            cur = {"t": head, "b": [x for x in split(b, ";;") if x]}
            if f.strip(): cur["fig"] = f.strip()
            slides.append(cur); continue
        m = re.match(r"^\[fig:\s*(.*)\]$", t)
        if m:
            g = FG.from_line(m.group(1)) if "::" in m.group(1) else None
            if g is None: a = split(m.group(1), "|") + [""]; g = {"src": a[0], "title": a[1]}
            figs.append(g); body.append(f"[fig:{g['src']}|{g['title']}]")
            if cur is not None and "fig" not in cur: cur["fig"] = g["src"]
            continue
        if t and t[0] not in "|>[#-" and not re.match(r"^\d+\. ", t):
            first.append(re.sub(r"\*\*", "", t))
        body.append(ln)
    close(); addfig()
    S["maruza"] = body
    low = lambda x: x[0].lower() + x[1:] if x[:2] != x[:2].upper() else x
    am = tur == "Amaliy"
    ml = [split(m, "||") + ["", "", "", ""] for m in M.get("method", [])]
    names = ", ".join(a[0] for a in ml)
    M.setdefault("form", "Amaliy mashg'ulot: kichik guruhlarda vaziyatli topshiriqlar" if am else "Ma'ruza, vaziyatli tahlil, kichik guruhlarda ishlash")
    M.setdefault("methods", "Namoyish, amaliy mashq, " + names if am else "Aqliy hujum, muammoli bayon, " + names)
    M.setdefault("tools", "RTR, vaziyat kartochkalari, ish varag'i, proyektor" if am else "Taqdimot, RTR (sxemalar, test), proyektor, YHQ matni (lex.uz)")
    nt = split(M.get("natija", ""), ";;")
    M.setdefault("result", "O'quvchi " + "; ".join(low(x) for x in nt[:3]) + ".")
    M.setdefault("main", ("Topshiriqlarni bosqichma-bosqich tushuntiradi va kuzatib boradi: " if am else "Taqdimot va sxemalar yordamida tushuntiradi: ") + "; ".join(low(h) for h in heads) + ".")
    if ml: M.setdefault("fix", f"{ml[0][0]} metodini o'tkazadi. " + " ".join(x if x[-1:] in ".!?»" else x + "." for x in split(ml[0][3], ";;")) + " || Guruhda ishlaydi, javobini asoslaydi.")
    for k in ("form", "methods", "tools", "result", "main", "fix"): M[k] = uz(M.get(k, ""))
    cover = {"t": title, "b": [f"{n}-mavzu"], "say": f"Mavzu: {title}."}
    plan = {"t": "Ish tartibi" if am else "Dars rejasi", "b": heads[:7], "say": M.get("goal", "")}
    x = " ".join(S.get("xulosa", [])).strip()
    end = [{"t": "Xulosa", "b": [y.strip() for y in re.split(r"(?<=[.!?])\s+", x) if y.strip()], "say": x}] if x else []
    return [cover, plan] + slides + end, figs

def parse_body(lines):
    """markdown-ish lines -> blocks"""
    out, para = [], []
    def flush():
        if para: out.append({"k": "p", "t": " ".join(para)}); para.clear()
    for ln in lines:
        s = ln.rstrip()
        if not s.strip(): flush(); continue
        if s.startswith("### "): flush(); out.append({"k": "h3", "t": s[4:].strip()}); continue
        if s.startswith("#### "): flush(); out.append({"k": "h4", "t": s[5:].strip()}); continue
        m = re.match(r"^\[fig:([^\]|]+)\|?([^\]]*)\]$", s.strip())
        if m: flush(); out.append({"k": "fig", "src": m.group(1).strip(), "cap": m.group(2).strip()}); continue
        if s.startswith("> "): flush(); out.append({"k": "note", "t": s[2:].strip()}); continue
        if s.startswith("|"):
            flush(); row = [c.strip() for c in s.strip().strip("|").split("|")]
            if out and out[-1]["k"] == "table": out[-1]["rows"].append(row)
            else: out.append({"k": "table", "rows": [row]})
            continue
        m = re.match(r"^(- |\d+\. )(.*)$", s.strip())
        if m:
            flush(); k = "ul" if m.group(1) == "- " else "ol"
            if out and out[-1]["k"] == k and out[-1].get("_open"): out[-1]["items"].append(m.group(2))
            else: out.append({"k": k, "items": [m.group(2)], "_open": True})
            continue
        if out and out[-1].get("_open"): out[-1].pop("_open")
        para.append(s.strip()); flush()
    flush()
    for b in out: b.pop("_open", None)
    return out

def kv(lines):
    d = {}
    for ln in lines:
        if ":" in ln and not ln.startswith(" "):
            k, v = ln.split(":", 1); k = k.strip()
            if k in ("method", "task"): d.setdefault(k, []).append(v.strip())
            else: d[k] = v.strip()
    return d

def parse_file(path):
    secs, cur = {}, None
    for ln in open(path, encoding="utf-8").read().splitlines():
        if ln.startswith("@") and re.match(r"^@\w+\s*$", ln):
            cur = ln[1:].strip(); secs.setdefault(cur, []); continue
        if cur: secs[cur].append(uz(ln) if cur not in ("gloss",) else ln)
    return secs

def plan_rows(tur, m):
    warm = split(m.get("warm", ""), "||") + [""]
    fix = split(m.get("fix", ""), "||") + [""]
    if tur == "Amaliy":
        return [
            ["1. Tashkiliy qism va xavfsizlik", "5 daqiqa", "Davomatni aniqlaydi, mavzu, maqsad va baholash mezonlarini e’lon qiladi; xavfsizlik qoidalarini eslatadi.", "Ish joyini tayyorlaydi, mavzuni yozadi.", "Suhbat"],
            ["2. Kirish yo‘riqnomasi", "10 daqiqa", warm[0], warm[1] or "Savollarga javob beradi, oldingi mavzuni eslaydi.", "Savol-javob, namoyish"],
            ["3. Joriy yo‘riqnoma: mustaqil bajarish", "45 daqiqa", m.get("main", ""), "Kichik guruhlarda topshiriqlarni bajaradi, ish varag‘ini to‘ldiradi.", "Vaziyatli topshiriqlar, RTR"],
            ["4. Yakuniy yo‘riqnoma va tahlil", "10 daqiqa", fix[0], fix[1] or "Natijani taqdim etadi, xatolarini tahlil qiladi.", "Taqdimot, muhokama"],
            ["5. Baholash", "5 daqiqa", "Mezonlar asosida baholaydi, RTRdagi testni o‘tkazadi.", "Testni yechadi, o‘zini baholaydi.", "Test, mezonlar"],
            ["6. Uyga vazifa", "5 daqiqa", m.get("home", ""), "Vazifani yozib oladi.", "RTR"],
        ]
    return [
        ["1. Tashkiliy qism", "5 daqiqa", "Davomatni aniqlaydi, mavzu, maqsad va kutilayotgan natijani e’lon qiladi.", "Tinglaydi, mavzuni yozadi.", "Suhbat"],
        ["2. Bilimlarni faollashtirish", "10 daqiqa", warm[0], warm[1] or "Fikr bildiradi, oldingi mavzuni eslaydi.", "Aqliy hujum"],
        ["3. Yangi mavzu bayoni", "35 daqiqa", m.get("main", ""), "Tinglaydi, tayanch tushunchalarni yozadi, savol beradi.", "Ma’ruza, taqdimot, RTR"],
        ["4. Mustahkamlash", "20 daqiqa", fix[0], fix[1] or "Juftlikda ishlaydi, javobini asoslaydi.", "Interfaol metod, keys"],
        ["5. Baholash", "5 daqiqa", "RTRdagi testni o‘tkazadi, natijalarni izohlaydi.", "Testni yechadi.", "Test"],
        ["6. Uyga vazifa", "5 daqiqa", m.get("home", ""), "Vazifani yozib oladi.", "RTR"],
    ]

LIT = [
    "O‘zbekiston Respublikasining «Yo‘l harakati to‘g‘risida»gi Qonuni, O‘RQ-900, 2024-yil 19-yanvar.",
    "O‘zbekiston Respublikasi Vazirlar Mahkamasining 2022-yil 12-apreldagi 172-son qarori bilan tasdiqlangan Yo‘l harakati qoidalari — https://lex.uz/docs/-5953883",
    "O‘zbekiston Respublikasining Ma’muriy javobgarlik to‘g‘risidagi kodeksi — https://lex.uz",
    "KM.17 «Yo‘l harakati qoidalari va harakat xavfsizligi» raqamli ta’lim resursi — https://texnikumrtr.uz/yhq/",
]

def criteria(title, tur):
    t = title[0].lower() + title[1:]
    if tur == "Amaliy":
        return [["5 (a’lo)", "Topshiriqni mustaqil va xatosiz bajaradi, har bir qarorini YHQ talablari bilan asoslaydi, xavfli oqibatlarni tushuntiradi."],
                ["4 (yaxshi)", "Topshiriqni to‘g‘ri bajaradi, ayrim asoslashlarda o‘qituvchi yordamiga muhtoj bo‘ladi."],
                ["3 (qoniqarli)", "Topshiriqni qisman bajaradi, qoidani nomlaydi, lekin vaziyatga qo‘llashda xatoga yo‘l qo‘yadi."],
                ["2 (qoniqarsiz)", "Topshiriqni bajara olmaydi, asosiy talablarni bilmaydi."]]
    return [["5 (a’lo)", f"Mavzu ({t}) bo‘yicha tushunchalarni to‘liq izohlaydi, hayotiy vaziyatlarga qo‘llaydi va xulosa chiqaradi."],
            ["4 (yaxshi)", "Asosiy tushuncha va talablarni to‘g‘ri tushuntiradi, misollar keltiradi."],
            ["3 (qoniqarli)", "Asosiy tushunchalarni nomlaydi, lekin to‘liq izohlay olmaydi."],
            ["2 (qoniqarsiz)", "Mavzuning asosiy tushunchalarini bilmaydi."]]

def build(n):
    T = TAQ[n - 1]
    title = T["t"]; tur = T["tur"]
    p = f"{SRC}/t{n:03d}.txt"
    S = parse_file(p) if os.path.exists(p) else {}
    M = kv(S.get("meta", []))
    auto = expand(S, M, n, title, tur) if any(l.strip().startswith("[slide:") for l in S.get("maruza", [])) else None
    gloss = []
    for ln in S.get("gloss", []):
        if "::" in ln:
            a = split(ln, "::");
            gloss.append({"t": uz(a[0]), "en": a[1], "d": uz(a[2]) if len(a) > 2 else ""})
    natija = split(M["natija"], ";;") if M.get("natija") else []
    rows = plan_rows(tur, M)
    savol = [x.strip() for x in S.get("savol", []) if x.strip()]
    sections = []
    omtp = f"{OMT}/m{n:02d}.json"
    omt = json.load(open(omtp)) if n <= 24 and os.path.exists(omtp) else None
    if omt:
        sections = omt["sections"]
        for s in sections:
            s["blocks"] = [b for b in s["blocks"] if not (b["k"] == "img" and int(re.sub(r"\D", "", b["src"]) or 0) in DROP_IMG)]
            s["blocks"] = [b for b in s["blocks"] if not (b["k"] == "p" and re.match(r"^(Tasvir|Rasm)\s*\d+\.", b["t"]))]
            if "texnologik xarita" in s["h"].lower():
                for b in s["blocks"]:
                    if b["k"] == "table" and len(b["rows"]) > 2:
                        rows = [r for r in b["rows"][1:] if r and r[0].strip() and not r[0].upper().startswith("JAMI")]
            if "savol" in s["h"].lower() and not savol:
                for b in s["blocks"]:
                    if b["k"] == "ol": savol = b["items"]; break
            if "maqsad" in s["h"].lower() and not M.get("goal"):
                M["goal"] = " ".join(b["t"] for b in s["blocks"] if b["k"] == "p")
            if "natija" in s["h"].lower() and not natija:
                for b in s["blocks"]:
                    if b["k"] == "ol": natija = b["items"]
    else:
        sections.append({"h": "Mavzuning maqsadi", "blocks": [{"k": "p", "t": M.get("goal", "")}]})
        if natija: sections.append({"h": "O‘quv natijalari", "blocks": [{"k": "p", "t": "Mashg‘ulot yakunida o‘quvchi:"}, {"k": "ol", "items": natija}]})
        if gloss: sections.append({"h": "Tayanch tushunchalar", "blocks": [{"k": "p", "t": f"**{g['t']}** — {g['d']}"} for g in gloss]})
        sections.append({"h": "Asosiy ma’ruza matni" if tur != "Amaliy" else "Amaliy mashg‘ulotning mazmuni", "blocks": parse_body(S.get("maruza", []))})
        vz = []
        for i, ln in enumerate([x for x in S.get("vaziyat", []) if "::" in x]):
            a = split(ln, "::")
            vz += [{"k": "h4", "t": f"{i+1}-vaziyat. {a[0]}"}, {"k": "p", "t": f"**Holat:** {a[1]}"}, {"k": "p", "t": f"**Tahlil:** {a[2]}"}]
            if len(a) > 3: vz.append({"k": "p", "t": f"**Xulosa:** {a[3]}"})
        if vz: sections.append({"h": "Hayotiy vaziyatlar tahlili", "blocks": vz})
        if savol: sections.append({"h": "Mustahkamlash savollari", "blocks": [{"k": "ol", "items": savol}]})
        if M.get("task"): sections.append({"h": "Kasbiy topshiriqlar" if tur != "Amaliy" else "Mustaqil bajarish uchun topshiriqlar", "blocks": [{"k": "p", "t": f"{i+1}-topshiriq. {t}"} for i, t in enumerate(M["task"])]})
        sections.append({"h": "Mavzuning texnologik xaritasi (80 daqiqa)", "blocks": [{"k": "table", "rows": [["**Bosqich**", "**Vaqt**", "**O‘qituvchi faoliyati**", "**O‘quvchi faoliyati**", "**Metod va vositalar**"]] + rows}]})
        xs = parse_body(S.get("xulosa", []))
        if xs: sections.append({"h": "Xulosa", "blocks": xs})
        sections.append({"h": "Foydalanilgan adabiyotlar va elektron manbalar", "blocks": [{"k": "ol", "items": LIT}, {"k": "p", "t": "Eslatma: qonunchilikka oid ma’lumotlardan foydalanishdan oldin rasmiy manbalardagi amaldagi tahririni tekshirish tavsiya etiladi."}]})
    # quiz
    quiz = []
    if omt: quiz = [{"q": t["q"], "o": t["o"], "a": t["a"]} for t in omt.get("tests", [])]
    cur = None
    for ln in S.get("quiz", []):
        s = ln.strip()
        if s.startswith("? ") and s.count("|") >= 2:
            a = split(s[2:], "|"); right = a[1]; o = a[1:]
            random.Random(a[0]).shuffle(o); cur = None
            quiz.append({"q": a[0], "o": o, "a": o.index(right)}); continue
        if s.startswith("? "): cur = {"q": s[2:], "o": [], "a": 0}; quiz.append(cur)
        elif s.startswith("+ ") and cur: cur["a"] = len(cur["o"]); cur["o"].append(s[2:])
        elif s.startswith("- ") and cur: cur["o"].append(s[2:])
    slides = []
    for ln in S.get("slides", []):
        if "::" not in ln: continue
        a = split(ln, "::")
        sl = {"t": a[0], "b": [x for x in split(a[1], ";;") if x]}
        if len(a) > 2 and a[2]: sl["fig"] = a[2]
        if len(a) > 3 and a[3]: sl["say"] = a[3]
        slides.append(sl)
    figs = []
    for ln in S.get("figs", []):
        if "::" not in ln: continue
        g = FG.from_line(ln)
        figs.append(g if g else dict(zip(("src", "title"), split(ln, "::")[:2])))
    if auto: slides, figs = auto[0] + slides, auto[1] + figs
    # 3D rasmlar: fig/sNNN_K.webp fayli bo'lsa, K-slaydga qo'yiladi (takroriy sxema yoki eski o'yin surati o'rniga)
    old = {}
    for i, s in enumerate(slides):
        f = f"s{n:03d}_{i}.webp"
        if not os.path.exists(f"{OUT}/fig/{f}"): continue
        if "shot-" in s.get("fig", ""): old[s["fig"]] = f
        s["fig"] = f; figs.append({"src": f, "title": s["t"]})
    figs = [g for g in figs if "shot-" not in g["src"]]
    for sec in sections:
        for b in sec["blocks"]:
            if b["k"] == "fig": b["src"] = old.get(b["src"], b["src"])
    X = kv([l for l in S.get("xarita", []) if "::" not in l])
    steps = [split(l, "::") for l in S.get("xarita", []) if "::" in l]
    if auto and steps:
        X.setdefault("check", ";;".join(a[3] for a in steps if len(a) > 3))
        X.setdefault("safety", uz("Kompyuter va jihozlar bilan ishlash qoidalariga rioya qiling; yo'ldagi vaziyatlarni faqat trotuardan, o'qituvchi rahbarligida kuzating."))
        X.setdefault("tools", uz("RTR, vaziyat kartochkalari, ish varag'i"))
    methods = []
    for m in M.get("method", []):
        a = split(m, "||") + ["", "", "", "", ""]
        methods.append({"name": a[0], "goal": a[1], "time": a[2], "steps": [x for x in split(a[3], ";;") if x], "res": a[4]})
    return {
        "n": n, "title": title, "tur": tur, "block": block_of(n), "mt": T.get("mt"), "baho": T.get("baho"),
        "goal": M.get("goal", ""), "natija": natija,
        "maruza": sections,
        "tex": {"form": M.get("form", ""), "goal": M.get("goal", ""), "methods": M.get("methods", ""), "tools": M.get("tools", ""),
                "result": M.get("result", ""), "plan": [p for p in (M.get("plan", "") or "").split(";;") if p.strip()] ,
                "rows": rows, "meth": methods, "tasks": M.get("task", [])},
        "slides": slides, "figs": figs,
        "video": {"file": M.get("video", ""), "pre": (slides[1]["b"] if len(slides) > 1 and re.match(r"(Dars rejasi|Ish tartibi|Reja)", slides[1]["t"]) else [s["t"] for s in slides[1:]][:6]), "post": savol[:6]},
        "xarita": {"title": X.get("title", ""), "time": "2 akademik soat (80 daqiqa)", "goal": X.get("goal", ""), "tools": X.get("tools", ""), "safety": X.get("safety", ""),
                   "steps": steps, "check": split(X["check"], ";;") if X.get("check") else []},
        "quiz": quiz, "criteria": criteria(title, tur), "gloss": gloss,
    }

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    ns = [int(a) for a in sys.argv[1:]] or range(1, 106)
    for n in ns:
        d = build(n)
        json.dump(d, open(f"{OUT}/t{n:03d}.json", "w"), ensure_ascii=False)
    idx = []
    for t in TAQ:
        p = f"{SRC}/t{t['n']:03d}.txt"
        idx.append({"n": t["n"], "t": t["t"], "tur": t["tur"], "block": block_of(t["n"]), "ready": os.path.exists(p)})
    json.dump({"blocks": [b[2] for b in BLOCKS], "topics": idx}, open(f"{OUT}/index.json", "w"), ensure_ascii=False)
    print("built", len(list(ns)))

def glossary_all():
    allg = {}
    for n in range(1, 106):
        p = f"{OUT}/t{n:03d}.json"
        if not os.path.exists(p): continue
        for g in json.load(open(p))["gloss"]:
            k = g["t"].lower()
            if k not in allg: allg[k] = {**g, "n": n}
    json.dump(sorted(allg.values(), key=lambda g: g["t"].lower()), open(f"{OUT}/glossary.json", "w"), ensure_ascii=False)
    return len(allg)
if __name__ == "__main__":
    print("gloss", glossary_all())
