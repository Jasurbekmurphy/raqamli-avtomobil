"""Pandoc JSON (O'MT docx) -> per-topic lesson JSON."""
import json, re, sys, os

src, outdir = sys.argv[1], sys.argv[2]
d = json.load(open(src))
blocks = d['blocks']


def inl(xs, imgs):
    out = []
    for x in xs:
        t = x['t']
        if t == 'Str': out.append(x['c'])
        elif t in ('Space', 'SoftBreak'): out.append(' ')
        elif t == 'LineBreak': out.append('\n')
        elif t in ('Emph', 'Strong', 'Underline', 'SmallCaps', 'Strikeout', 'Superscript', 'Subscript'):
            inner = inl(x['c'], imgs)
            out.append(('**' + inner + '**') if t == 'Strong' and inner.strip() else inner)
        elif t == 'Span': out.append(inl(x['c'][1], imgs))
        elif t == 'Link':
            txt = inl(x['c'][1], imgs)
            url = x['c'][2][0]
            # drop scraped image-source captions
            if 'images.openai.com' in url or len(txt) > 0 and re.search(r'\.(com|ru|uz|bg|pl|it|de|lt|cy)\b', url) and len(txt) > 30:
                continue
            out.append(txt)
        elif t == 'Image':
            imgs.append(x['c'][2][0])
        elif t == 'Quoted': out.append('“' + inl(x['c'][1], imgs) + '”')
        elif t == 'Code': out.append(x['c'][1])
        elif t == 'Note': pass
    return ''.join(out)


def blocks_text(bs, imgs):
    parts = []
    for b in bs:
        if b['t'] in ('Para', 'Plain'): parts.append(inl(b['c'], imgs))
        elif b['t'] in ('BulletList', 'OrderedList'):
            items = b['c'] if b['t'] == 'BulletList' else b['c'][1]
            for it in items: parts.append(blocks_text(it, imgs))
        elif b['t'] == 'Table':
            pass
    return '\n'.join(p for p in parts if p.strip())


def table_rows(tb, imgs):
    rows = []
    _, _, _, head, bodies, foot = tb['c']
    def rowcells(r):
        return [blocks_text(c[4], imgs).strip() for c in r[1]]
    for r in head[1]: rows.append(rowcells(r))
    for body in bodies:
        for r in body[2]: rows.append(rowcells(r))
        for r in body[3]: rows.append(rowcells(r))
    for r in foot[1]: rows.append(rowcells(r))
    # dedupe merged cells
    clean = []
    for r in rows:
        if any(c for c in r): clean.append(r)
    return clean


# flatten into a list of simple items
items = []
for b in blocks:
    imgs = []
    t = b['t']
    if t in ('Para', 'Plain'):
        txt = inl(b['c'], imgs).strip()
        for i in imgs: items.append({'k': 'img', 'src': i})
        if txt: items.append({'k': 'p', 't': txt})
    elif t in ('BulletList', 'OrderedList'):
        lst = b['c'] if t == 'BulletList' else b['c'][1]
        its = []
        for it in lst:
            s = blocks_text(it, imgs).strip()
            if s: its.append(s)
        for i in imgs: items.append({'k': 'img', 'src': i})
        if its: items.append({'k': 'ol' if t == 'OrderedList' else 'ul', 'items': its})
    elif t == 'Table':
        rows = table_rows(b, imgs)
        for i in imgs: items.append({'k': 'img', 'src': i})
        if rows: items.append({'k': 'table', 'rows': rows})

# split by topic
topics = []
cur = None
TOP = re.compile(r'^(\d+)-MAVZU\.?\s*\(?(NAZARIY|AMALIY)\)?\.?\s*(.*)$', re.I)
for it in items:
    if it['k'] == 'p':
        m = TOP.match(it['t'].replace('**', '').strip())
        if m:
            cur = {'n': int(m.group(1)), 'tur': m.group(2).capitalize(), 'title': m.group(3).strip(' .'), 'items': []}
            topics.append(cur)
            continue
    if cur: cur['items'].append(it)

HEAD = re.compile(r'^(\d{1,2})\.\s+([A-ZА-ЯʻO‘’\'`][^\n]{2,90})$')
SUB = re.compile(r'^(\d{1,2}\.\d{1,2})\.?\s+(.{3,120})$')
META = re.compile(r'^(Ta’lim yo‘nalishi|Kasb|Kvalifikatsiya|Modul kodi|Mashg‘ulot turi|Mashg‘ulot davomiyligi|Fan|Guruh|Vaqt)', re.I)
Q = re.compile(r'^(\d{1,2})[.)]\s+(.+)$')
OPT = re.compile(r'^([A-DА-Г])\)\s*(.+)$')
KEY = re.compile(r'(\d{1,2})\s*[—–-]\s*([A-D])\b')


def is_test_head(t):
    return re.search(r'(nazorat test|test savollari)', t, re.I) and len(t) < 60


def parse_tests(seq):
    """seq: list of items after a test heading until next section head."""
    lines = []
    for it in seq:
        if it['k'] == 'p': lines += [l.strip() for l in it['t'].replace('**', '').split('\n') if l.strip()]
        elif it['k'] in ('ol', 'ul'):
            for s in it['items']: lines += [l.strip() for l in s.replace('**', '').split('\n') if l.strip()]
    qs, key = [], {}
    q = None
    for l in lines:
        if re.search(r'kalit|To‘g‘ri javoblar|javoblar:', l, re.I) or (KEY.findall(l) and len(KEY.findall(l)) >= 3):
            for a, b in KEY.findall(l): key[int(a)] = 'ABCD'.index(b)
            continue
        mo = OPT.match(l)
        if mo and q is not None:
            q['o'].append(mo.group(2).strip()); q.setdefault('L',[]).append('ABCDАБВГ'.index(mo.group(1))%4); continue
        mq = Q.match(l)
        if mq:
            q = {'n': int(mq.group(1)), 'q': mq.group(2).strip(), 'o': []}; qs.append(q); continue
        if q is not None and not q['o']:
            q['q'] += ' ' + l
    # numbering may restart; renumber sequentially
    out = []
    for i, q in enumerate(qs):
        if len(q['o']) < 2: continue
        a = key.get(q['n'])
        if a is not None: a = q['L'].index(a) if a in q['L'] else None
        out.append({'q': q['q'], 'o': q['o'], 'a': a})
    return out


MANUAL = {13: [1,0,2,1,0,1,0,2,2,0]}
result = []
for tp in topics:
    meta, secs = {}, []
    sec = {'h': 'Kirish', 'blocks': []}
    tests = []
    mode_test = None
    for it in tp['items']:
        if it['k'] == 'p':
            t = it['t'].replace('**', '').strip()
            if META.match(t) and ':' in t:
                k, v = t.split(':', 1); meta[k.strip()] = v.strip(); continue
            mh = HEAD.match(t)
            if mh and len(t) < 95 and not t.endswith('?') and (t.split('.', 1)[1].strip()[:1].isupper()):
                if mode_test is not None:
                    tests += parse_tests(mode_test); mode_test = None
                if sec['blocks'] or sec['h'] != 'Kirish': secs.append(sec)
                h = mh.group(2).strip()
                sec = {'h': h[:1] + h[1:].lower() if h.isupper() else h, 'blocks': []}
                if is_test_head(h):
                    mode_test = []
                continue
            ms = SUB.match(t)
            if ms and mode_test is None and len(t) < 120 and not t.endswith('.'):
                sec['blocks'].append({'k': 'h3', 't': ms.group(2).strip()}); continue
        if mode_test is not None:
            mode_test.append(it); continue
        sec['blocks'].append(it)
    if mode_test is not None: tests += parse_tests(mode_test)
    secs.append(sec)
    if tp['n'] in MANUAL:
        for q, a in zip(tests, MANUAL[tp['n']]): q['a'] = a
    seen = set()
    DOM = re.compile(r'^[\w.\-]+\.(com|ru|uz|bg|pl|it|de|lt|cy|net|org|kr|nl|in|ua|kz|by|info|io|co|me|tv|news)(\s.*)?$', re.I)
    for s_ in secs:
        nb = []
        for b in s_['blocks']:
            if b['k'] == 'img':
                if b['src'] in seen: continue
                seen.add(b['src'])
            if b['k'] == 'p' and (DOM.match(b['t']) and len(b['t']) < 80): continue
            nb.append(b)
        s_['blocks'] = nb
    m2 = {}
    for k, v in meta.items():
        for line in (k + ': ' + v).split('\n'):
            if ':' in line:
                a, b_ = line.split(':', 1); m2[a.strip()] = b_.strip()
    meta = m2
    secs = [s for s in secs if s['blocks']]
    result.append({'n': tp['n'], 'tur': tp['tur'], 'title': tp['title'], 'meta': meta, 'sections': secs, 'tests': tests})

os.makedirs(outdir, exist_ok=True)
for r in result:
    json.dump(r, open(os.path.join(outdir, f"m{r['n']:02d}.json"), 'w'), ensure_ascii=False, indent=0)
    nk = sum(1 for q in r['tests'] if q['a'] is not None)
    imgs = sum(1 for s in r['sections'] for b in s['blocks'] if b['k'] == 'img')
    print(r['n'], r['tur'], r['title'][:50], '| sec', len(r['sections']), '| tests', len(r['tests']), 'key', nk, '| img', imgs, '|', [s['h'][:22] for s in r['sections']])
