"""Mavzu slaydlaridan ovozli videodars yasaydi: python3 video.py N [N ...]
Natija: public/rtr/video/KM17_NNN_video.mp4 va .vtt (subtitr)."""
import asyncio, base64, html, json, mimetypes, os, re, subprocess, sys, tempfile
import certifi
certifi.where = lambda: "/root/.ccr/ca-bundle.crt"
import edge_tts

PUB = os.environ.get("RTR_PUB", "/tmp/w/app/public/rtr")
OUT = f"{PUB}/video"
VOICE = "uz-UZ-SardorNeural"
PROXY = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
FPS = 5

def spoken(t):
    """Yozma matnni o'qiladigan ko'rinishga keltiradi."""
    t = re.sub(r"\*\*|__|[«»\"]", "", t)
    t = re.sub(r"(\d)\s*[–—-]\s*(\d)", r"\1 \2", t)
    suf = {"da": " tezlikda", "dan": " tezlikdan", "dagi": " tezlikdagi", "ni": " tezlikni", "ga": " tezlikka",
           "ning": " tezlikning", "gacha": " tezlikkacha", "lik": "lik", "": ""}
    t = re.sub(r"(\d+(?: \d+)?)\s*km/soat(\w*)", lambda m: f"soatiga {m[1]} kilometr" + suf.get(m[2], ""), t)
    t = t.replace("km/soat", "kilometr soatiga")
    for a, b in ((r"\bYTH", "yo‘l-transport hodisasi"), (r"\bYHQ", "yo‘l harakati qoidalari"),
                 (r"\bBHM\b", "bazaviy hisoblash miqdori"), (r"\bYHXX", "yo‘l harakati xavfsizligi xizmati"),
                 (r"\bYPX", "yo‘l-patrul xizmati"), (r"\bABS\b", "A B S"), (r"\bESC\b", "E S C"), (r"\bAEB\b", "A E B"),
                 (r"\bSTOP\b", "stop")):
        t = re.sub(a, b, t)
    for a, b in ((r"(\d) mm\b", r"\1 millimetr"), (r"(\d) sm\b", r"\1 santimetr"), (r"(\d) km\b", r"\1 kilometr"),
                 (r"(\d) m\b", r"\1 metr"), (r"(\d) s\b", r"\1 soniya"), (r"\s*%", " foiz"), (r"°C|°", " daraja"),
                 (r"≥\s*(\d+)", r"kamida \1"), (r"≤\s*(\d+)", r"ko‘pi bilan \1"), (r"\s*[×x]\s*(?=\d)", " karra "),
                 (r"(\d)×", r"\1 barobar"), (r"\s*÷\s*", " bo‘lingan "), (r"\s*=\s*", " teng "), (r"\s*→\s*", ", "), (r"\s+—\s+", ", "),
                 (r"(\d+):(\d+)", r"\1 ga \2")):
        t = re.sub(a, b, t)
    t = re.sub(r"(\d+) metr/s\b", r"sekundiga \1 metr", re.sub(r"√\([^)]*\)", "maxsus formula bilan", t))
    for a, b in (("+ olgan", "plyus olgan"), (" + ", " va "), (" ↔ ", ", "), (" / ", ", "), ("−", "minus "), ("< ", "kam: "), ("μ", "myu")):
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).strip()

def narration(s):
    say = s.get("say", "").strip()
    if len(say) < 25:
        say = s["t"].rstrip(".:?!") + ". " + ". ".join(b.rstrip(".") for b in s["b"]) + "."
    return say

async def tts(text, path):
    for k in range(5):
        try:
            await edge_tts.Communicate(spoken(text), VOICE, rate="+4%", proxy=PROXY).save(path)
            if os.path.getsize(path) > 500:
                return
        except Exception as e:
            err = e
        await asyncio.sleep(2 + 3 * k)
    raise RuntimeError(f"ovoz olinmadi: {err}")

def dur(p):
    return float(subprocess.check_output(["ffprobe", "-v", "0", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def fig_html(f):
    p = f"{PUB}/../{f}" if f.startswith("img/") else f"{PUB}/fig/{f}"
    if f.endswith(".svg"):
        svg = open(p, encoding="utf8").read()
        return '<div class="fig">' + svg[svg.index("<svg"):] + "</div>"
    mt = mimetypes.guess_type(p)[0] or "image/webp"
    return f'<div class="fig photo"><img src="data:{mt};base64,{base64.b64encode(open(p, "rb").read()).decode()}"></div>'

CSS = """*{box-sizing:border-box;margin:0;padding:0}body{width:1280px;height:720px;background:#111827;color:#fff;font-family:Inter,sans-serif;overflow:hidden}
.top{position:absolute;left:56px;right:56px;top:28px;display:flex;justify-content:space-between;color:#94a3b8;font-size:20px;font-weight:600}
.bar{position:absolute;left:0;right:0;bottom:0;height:10px;background:#1f2937}.bar i{display:block;height:10px;background:#f5b301}
.b{position:absolute;inset:76px 48px 34px;display:grid;align-items:center;gap:44px}.two{grid-template-columns:1fr 1.75fr;gap:36px}.two h2{font-size:36px;margin-bottom:22px}.two li{font-size:24px;margin-bottom:14px}
h2{color:#f5b301;font-size:48px;line-height:1.15;font-weight:800;margin-bottom:28px}
li{list-style:none;font-size:33px;line-height:1.3;margin:0 0 17px;padding-left:34px;position:relative}li:before{content:"";position:absolute;left:0;top:10px;width:14px;height:14px;background:#f5b301;border-radius:3px}
.off{visibility:hidden}.fig{background:#fff;border-radius:20px;padding:14px;display:grid;place-items:center;max-height:590px;overflow:hidden}.fig svg,.fig img{width:100%;height:auto;max-height:560px;object-fit:contain}
.photo{padding:0}.photo img{max-height:590px;object-fit:cover}
.wide{position:absolute;inset:0 0 10px;background-size:cover;background-position:center}.wide:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(17,24,39,.94) 0 28%,rgba(17,24,39,.72) 44%,rgba(17,24,39,0) 66%)}.on .top{text-shadow:0 1px 5px #000;color:#e2e8f0}.cv:after{background:linear-gradient(0deg,rgba(17,24,39,.95),rgba(17,24,39,.55) 60%,rgba(17,24,39,.35))}.txt{grid-template-columns:480px;justify-content:start}.txt h2{font-size:40px;margin-bottom:22px}.txt li{font-size:28px;margin-bottom:14px}
.cover{text-align:center;place-content:center}.cover h1{font-size:56px;line-height:1.15;font-weight:800;max-width:1060px}.cover p{color:#f5b301;font-size:26px;font-weight:700;margin-bottom:26px}.cover small{color:#94a3b8;font-size:22px;margin-top:30px;display:block}"""

def page_html(d, i, n):
    s = d["slides"][i]; e = html.escape
    top = f'<div class="top"><span>KM.17 · Yo‘l harakati qoidalari va harakat xavfsizligi</span><span>{d["n"]}-mavzu</span></div>'
    on = (s.get("fig") or "").startswith("s") and s["fig"].endswith(".webp") and re.match(r"s\d{3}_", s["fig"])
    if on:
        bg = f'<div class="wide {"cv" if i == 0 else ""}" style="background-image:url(data:image/webp;base64,{base64.b64encode(open(f"{PUB}/fig/" + s["fig"], "rb").read()).decode()})"></div>'
        top = bg + top
    if i == 0:
        body = f'<div class="b cover"><p>{d["n"]}-MAVZU · VIDEODARS</p><h1>{e(d["title"])}</h1><small>{e(d.get("tur") or "")}</small></div>'
    else:
        fig = fig_html(s["fig"]) if s.get("fig") and not on else ""
        li = "".join(f'<li class="off">{e(b)}</li>' for b in s["b"])
        body = f'<div class="b {"two" if fig else "txt" if on else ""}"><div><h2>{e(s["t"])}</h2><ul>{li}</ul></div>{fig}</div>'
    return f'<!doctype html><meta charset=utf8><style>{CSS}</style><body class="{"on" if on else ""}">{top}{body}<div class="bar"><i style="width:{(i + 1) / n * 100:.1f}%"></i></div>'

def ts(x):
    return f"{int(x // 3600):02}:{int(x % 3600 // 60):02}:{x % 60:06.3f}"

async def make(n):
    d = json.load(open(f"{PUB}/t{n:03}.json", encoding="utf8")); S = d["slides"]; N = len(S)
    with tempfile.TemporaryDirectory() as w:
        await asyncio.gather(*(tts(narration(s), f"{w}/{i}.mp3") for i, s in enumerate(S)))
        frames, cues, t0, plan = [], [], 0.0, []
        for i, s in enumerate(S):
            L = round((dur(f"{w}/{i}.mp3") + 0.7) * FPS) / FPS
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{w}/{i}.mp3", "-af", "adelay=250,apad", "-t", str(L), "-ar", "24000", "-ac", "1", f"{w}/{i}.wav"], check=True)
            k = 0 if i == 0 else len(s["b"])
            step = min(1.6, max(0.4, (L - 1.2) / max(k, 1))) if k else L
            step = round(step * FPS) / FPS
            shots = [f"{w}/{i}_{j}.png" for j in range(k + 1)]
            plan.append({"html": page_html(d, i, N), "shots": shots})
            frames += [(f, step if j < k else round(L - step * k, 3)) for j, f in enumerate(shots)]
            say = narration(s); parts = [p for p in re.split(r"(?<=[.!?])\s+", say) if p]; a = t0 + .25; tot = sum(map(len, parts)); sp = L - .7
            for p in parts:
                e = a + sp * len(p) / tot; cues.append((a, e, p)); a = e
            t0 += L
        with open(f"{w}/plan.json", "w", encoding="utf8") as f:
            json.dump(plan, f)
        subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames.cjs"), f"{w}/plan.json"], check=True)
        with open(f"{w}/v.txt", "w") as f:
            for p, t in frames:
                f.write(f"file '{p}'\nduration {t}\n")
            f.write(f"file '{frames[-1][0]}'\n")
        with open(f"{w}/a.txt", "w") as f:
            f.writelines(f"file '{w}/{i}.wav'\n" for i in range(N))
        os.makedirs(OUT, exist_ok=True); o = f"{OUT}/KM17_{n:03}_video"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{w}/v.txt", "-f", "concat", "-safe", "0", "-i", f"{w}/a.txt",
                        "-r", str(FPS), "-t", f"{t0:.3f}", "-c:v", "libx264", "-preset", "slow", "-tune", "stillimage", "-crf", "27", "-g", "150", "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "28k", "-movflags", "+faststart", "-metadata", f"title={d['n']}-mavzu. {d['title']}", o + ".mp4"], check=True)
        with open(o + ".vtt", "w", encoding="utf8") as f:
            f.write("WEBVTT\n\n" + "\n".join(f"{ts(a)} --> {ts(b)}\n{p}\n" for a, b, p in cues))
    print(n, f"{t0:.0f}s", os.path.getsize(o + ".mp4") // 1024, "KB", flush=True)

if __name__ == "__main__":
    for n in map(int, sys.argv[1:]):
        asyncio.run(make(n))
