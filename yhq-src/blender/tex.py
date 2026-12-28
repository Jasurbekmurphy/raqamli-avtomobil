# Takrorlanuvchi (tileable) sirt teksturalari: rang, normal, g'adir-budurlik
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as G, zoom
R = np.random.default_rng(5); O = "/tmp/w/app/public/models/tex/"
def fbm(n, octs, p=.5, base=4):
    o = np.zeros((n, n)); a = 1
    for k in range(octs):
        f = base * 2 ** k
        if f > n: break
        g = R.random((f, f)); g = np.pad(g, 3, mode="wrap"); z = zoom(g, n / f, order=3); m = int(round(3 * n / f)); o += a * z[m:m + n, m:m + n]; a *= p
    o -= o.min(); return o / o.max()
def nrm(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s; z = np.ones_like(h); l = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / l, dy / l, z / l], -1) * .5 + .5
def save(n, a, q=82): Image.fromarray((np.clip(a, 0, 1) * 255).astype("uint8")).save(O + n + ".webp", quality=q)
def pack(n, col, h, s, rough): save(n, col); save(n + "_n", nrm(h, s), 88); save(n + "_r", np.repeat(rough[..., None], 3, -1), 80) if rough is not None else None
def rgb(a, c0, c1): return a[..., None] * np.array(c1) + (1 - a[..., None]) * np.array(c0)
W = lambda a, s: G(a, s, mode="wrap")
def cracks(n, k, w=1.2):
    im = Image.new("L", (n * 3, n * 3), 0); d = ImageDraw.Draw(im)
    for _ in range(k):
        x, y = R.random(2) * n; a = R.random() * 6.28; P = [(x, y)]
        for _ in range(int(R.integers(20, 60))): a += R.normal(0, .35); x += np.cos(a) * 9; y += np.sin(a) * 9; P.append((x, y))
        for ox in (0, 1, 2):
            for oy in (0, 1, 2): d.line([(p[0] + ox * n, p[1] + oy * n) for p in P], fill=255, width=int(R.integers(1, 3)))
    return W(np.asarray(im)[n:2 * n, n:2 * n] / 255., w * .5)
def asphalt():
    n = 1024; g = R.random((n, n)); st = W(g, .8); st = (st - st.min()) / np.ptp(st); st2 = W(R.random((n, n)), 1.8); st2 = (st2 - st2.min()) / np.ptp(st2); big = fbm(n, 5); c = cracks(n, 5); patch = np.zeros((n, n)); patch[180:420, 560:860] = 1; patch = W(patch, 2); h = .6 * st + .5 * st2 - c * 1.2
    v = .165 + .085 * (st - .5) + .06 * (st2 - .5) + .05 * (big - .5) - .07 * c - .018 * patch; sp = (st2 > .74) * .05; col = np.stack([v + sp, (v + sp) * 1.0, (v + sp) * 1.015], -1); pack("asphalt", col, W(h, .6), 2.6, np.clip(.86 + .1 * (st - .5) - .06 * patch, 0, 1))
def paver():
    n = 1024; bw, bh = 128, 64; h = np.zeros((n, n)); tone = np.zeros((n, n)); 
    for r in range(n // bh):
        for k in range(n // bw + 1):
            x0 = k * bw - (bw // 2 if r % 2 else 0); t = R.random()
            for ox in (0, n): 
                a, b = max(0, x0 + ox + 3), min(n, x0 + ox + bw - 3)
                if b > a: h[r * bh + 3:(r + 1) * bh - 3, a:b] = 1; tone[r * bh:(r + 1) * bh, max(0, a - 3):b + 3] = (R.random() if ox == 0 and False else t)
    h = W(h, 1.6); f = fbm(n, 7); fine = W(R.random((n, n)), .9); fine = (fine - fine.min()) / np.ptp(fine); red = (tone > .72)
    col = rgb(np.clip(.25 + .4 * tone + .35 * (f - .5) + .3 * (fine - .5), 0, 1), (.40, .385, .36), (.62, .60, .56)); col[red] = col[red] * np.array([1.0, .82, .74]); col *= (.45 + .55 * h)[..., None]; pack("paver", col, h + .12 * fine, 3, .85 + .1 * (1 - h))
def plaster():
    n = 512; f = fbm(n, 7); s = W(R.random((n, n)), 1.1); s = (s - s.min()) / np.ptp(s); drip = np.repeat(W(R.random((1, n)), 9), n, 0); drip = (drip - drip.min()) / np.ptp(drip); v = .84 + .10 * (f - .5) + .09 * (s - .5) + .06 * (drip - .5); pack("plaster", np.repeat(v[..., None], 3, -1), s * .5 + f * 2, 1.6, None)
def brick():
    n = 1024; rows, cols = 16, 8; bh, bw = n // rows, n // cols; h = np.zeros((n, n)); t = np.zeros((n, n))
    for r in range(rows):
        for k in range(cols + 1):
            x0 = k * bw - (bw // 2 if r % 2 else 0); q = R.random() if k < cols else None
            if k == 0: q0 = q
            q = q0 if k == cols else q
            a, b = max(0, x0 + 4), min(n, x0 + bw - 4)
            if b > a: h[r * bh + 4:(r + 1) * bh - 4, a:b] = 1; t[r * bh:(r + 1) * bh, a:b] = q
    h = W(h, 1.3); f = fbm(n, 7); s = W(R.random((n, n)), 1); s = (s - s.min()) / np.ptp(s); c = rgb(np.clip(.7 * t + .4 * (f - .2) + .25 * (s - .5), 0, 1), (.56, .40, .28), (.80, .64, .47)); m = rgb(f, (.55, .53, .49), (.68, .66, .62)); col = c * h[..., None] + m * (1 - h[..., None]); pack("brick", col, h + .3 * s * h, 3, None)
def grass():
    n = 1024; im = Image.new("RGB", (n, n), (62, 74, 36)); d = ImageDraw.Draw(im); f = fbm(n, 5)
    for i in range(52000):
        x, y = R.random(2) * n; a = R.normal(-1.57, .8); l = R.uniform(7, 20); q = f[int(y), int(x)]; b = R.uniform(.55, 1.15); c = (int((78 + 62 * q) * b), int((108 + 26 * q) * b), int((42 + 22 * q) * b))
        for ox in (-n, 0, n) if x < 24 or x > n - 24 else (0,):
            for oy in (-n, 0, n) if y < 24 or y > n - 24 else (0,): d.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=c, width=int(R.integers(1, 3)))
    a = np.asarray(im) / 255.; h = W(a.sum(-1), .8); pack("grass", a, h, 2.2, None)
def rooft():
    n = 512; y, x = np.mgrid[0:n, 0:n]; w = np.abs(np.sin(np.pi * x / 64)); st = (y % 64) / 64; f = fbm(n, 6); h = w * .8 + st * .5; col = rgb(np.clip(f * .8 + .2 * w, 0, 1), (.42, .16, .10), (.66, .29, .19)) * (.62 + .38 * w * (.6 + .4 * st))[..., None]; pack("roof", col, W(h, 1), 6, None)
def girih():
    n = 768; s = 4; im = Image.new("RGB", (n * s // 2, n * s // 2), (22, 92, 158)); N = n * s // 2; d = ImageDraw.Draw(im); T = N // 3
    def star(cx, cy, r0, r1, k, a0, fill, ol=None, w=0): d.polygon([(cx + (r0 if i % 2 == 0 else r1) * np.cos(a0 + np.pi * i / k), cy + (r0 if i % 2 == 0 else r1) * np.sin(a0 + np.pi * i / k)) for i in range(2 * k)], fill=fill, outline=ol, width=w)
    for i in range(-1, 4):
        for j in range(-1, 4):
            cx, cy = (i + .5) * T, (j + .5) * T; d.rectangle([cx - T / 2, cy - T / 2, cx + T / 2, cy + T / 2], outline=(238, 234, 220), width=10); star(cx, cy, T * .47, T * .30, 8, np.pi / 8, (18, 142, 160), (240, 236, 222), 9); star(cx, cy, T * .30, T * .17, 8, 0, (20, 66, 138), (240, 236, 222), 7); star(cx, cy, T * .13, T * .07, 8, np.pi / 8, (226, 178, 60))
            star(cx + T / 2, cy + T / 2, T * .19, T * .10, 4, 0, (232, 226, 208), (18, 66, 138), 6); star(cx + T / 2, cy + T / 2, T * .08, T * .05, 8, 0, (22, 128, 150))
    a = np.asarray(im.resize((n, n), Image.LANCZOS)) / 255.; f = fbm(n, 6); a = a * (.86 + .24 * f)[..., None]; g = np.ones((n, n)); g[::32] = 0; g[:, ::32] = 0; g = W(g, .7); a *= (.8 + .2 * g)[..., None]; pack("girih", a, g + .15 * f, 1.6, None)
def concrete():
    n = 512; f = fbm(n, 7); s = W(R.random((n, n)), 1); s = (s - s.min()) / np.ptp(s); p = (R.random((n, n)) > .9985) * 1.; p = W(p, 1.4); p /= p.max(); v = .60 + .2 * (f - .5) + .08 * (s - .5) - .2 * p; pack("concrete", np.stack([v, v * .985, v * .955], -1), f * 1.5 + .3 * s - p, 2, None)
globals()[sys.argv[1]]()
