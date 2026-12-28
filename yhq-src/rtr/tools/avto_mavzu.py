#!/usr/bin/env python3
"""105 mavzuning nazorat savollarini Avtotest uchun bitta faylga yig'adi: public/avto/mavzu.json
Izoh sifatida shu mavzu ma'ruzasidan savol va to'g'ri javobga eng yaqin jumla olinadi."""
import json, re, glob, math, os, collections
P = "/tmp/w/app/public"
STOP = set("va bilan uchun bu shu u har bir ham emas yoki deb esa nima qaysi qanday qancha kim kerak mumkin bo‘ladi bo‘lsa siz sizga eng agar".split())
tok = lambda s: [w[:6] for w in re.findall(r"[\w‘’]+", s.lower()) if w not in STOP and (len(w) > 2 or w.isdigit())]
out, seen, no = [], {}, 0
for f in sorted(glob.glob(P + "/rtr/t[0-9]*.json")):
    d = json.load(open(f)); S = []
    def walk(b):
        if isinstance(b, str):
            for s in re.split(r"(?<=[.!?])\s+(?=[A-ZO‘G«\d])", re.sub(r"\*\*|\[[^\]]*\]\([^)]*\)", "", b)):
                if 25 < len(s) < 330 and s.count(",") < 7: S.append(s.strip())
        elif isinstance(b, dict):
            if b.get("k") in ("table",) or "rows" in b:
                for r in b.get("rows", []):
                    if not re.search("daqiqa|^\\d+\\. ", " ".join(map(str, r))): S.append(" — ".join(map(str, r)))
            else: [walk(v) for k, v in b.items() if k not in ("k", "src", "h")]
        elif isinstance(b, list): [walk(x) for x in b]
    for sec in d["maruza"]:
        if re.search("maqsad|natija|savol|adabiyot", sec["h"], re.I): continue
        walk(sec["blocks"])
    T = [set(tok(s)) for s in S]; df = collections.Counter(w for t in T for w in t); idf = lambda w: math.log(1 + len(T) / (1 + df[w]))
    qs = []
    for i, q in enumerate(d["quiz"]):
        ans = set(tok(q["o"][q["a"]])); qq = set(tok(q["q"])); best = (0, "")
        for s, t in zip(S, T):
            a = sum(idf(w) for w in ans & t); b = sum(idf(w) for w in qq & t); sc = 1.5 * a + b
            if a and (b or len(ans & t) > 1) and sc > best[0]: best = (sc, s)
        full = 1.5 * sum(map(idf, ans)) + sum(map(idf, qq)) or 1
        e = best[1] if best[0] / full > .33 else ""
        no += not e
        qs.append({"id": f"m{d['n']}-{i}", "q": q["q"], "o": q["o"], "a": q["a"], **({"e": e} if e else {})})
    out.append({"n": d["n"], "t": d["title"], "q": qs})
json.dump(out, open(P + "/avto/mavzu.json", "w"), ensure_ascii=False, separators=(",", ":"))
n = sum(len(x["q"]) for x in out); print("mavzu savollari:", n, "izohsiz:", no, os.path.getsize(P + "/avto/mavzu.json") // 1024, "KB")
import random; random.seed(4)
for _ in range(14):
    t = random.choice(out); q = random.choice(t["q"]); print("-", q["q"], "=>", q["o"][q["a"]], "\n    ", q.get("e"))
