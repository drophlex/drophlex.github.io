"""Polaris Selector · builds the vinyl catalogue from the Discogs monthly data dump (CC0).
   zcat releases.xml.gz | python3 build.py parse DIR      → DIR/p??.tsv, one line per vinyl release
   python3 build.py pack DIR catalog.bin                  → one file the server reads by ranges
   Layout: "PSLCAT02" · u32 nS · u32 nI · u32 maxId · u32 0 · (nS+1) f64 offsets · (nI+1) f64 offsets · u16 shard per release id · gzip blocks"""
import sys, re, os, gzip, json, struct, unicodedata, html, array, pickle
from multiprocessing import Process, Queue, Pool
NS, NI, NP = 16384, 16384, 64
MA, MP = 1200, 1500 # albums of one artist, and pressings of one album, kept together in the artist's own drawer

_K = re.compile(r"[^0-9a-z]+")
def words(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if not "\u0300" <= c <= "\u036f")
    return [w for w in re.split(r"[^\w]+|_", s.replace("'", "").replace("’", "")) if w]
def key(s):
    w = words(s.replace("&", " and ").replace("+", " and "))
    w = [x for x in w if x != "and"] or w
    if len(w) > 1 and w[0] in ("the", "los", "las", "les", "el", "la"): w = w[1:]
    return "".join(w)[:60]
def h(s):
    x = 2166136261
    for b in s.encode(): x = ((x ^ b) * 16777619) & 0xffffffff
    return x
ck = lambda s: re.sub(r"[^A-Z0-9]", "", s.upper())
def canon(d):
    d = re.sub(r"\D", "", d)
    if len(d) == 12: d = "0" + d
    if len(d) == 14 and d[0] == "0": d = d[1:]
    return d if len(d) in (8, 13) else ""
clean = lambda s: re.sub(r"\s+", " ", html.unescape(s)).strip()
nm = lambda s: re.sub(r"\s\(\d+\)$", "", clean(s))

R = {k: re.compile(v, re.S) for k, v in dict(
    artists=r"<artists>(.*?)</artists>", artist=r"<artist>(.*?)</artist>", name=r"<name>(.*?)</name>", anv=r"<anv>(.*?)</anv>", join=r"<join>(.*?)</join>",
    title=r"<title>(.*?)</title>", label=r"<label\b([^>]*)/?>", country=r"<country>(.*?)</country>", rel=r"<released>(\d{4})", master=r"<master_id([^>]*)>(\d+)</master_id>",
    style=r"<style>(.*?)</style>", genre=r"<genre>(.*?)</genre>", tl=r"<tracklist>(.*?)</tracklist>", track=r"<track>\s*(?:<position>([^<]*)</position>|<position/>)?\s*<title>([^<]*)</title>", ident=r"<identifier\b([^>]*)/?>").items()}
attr = lambda a, n: (re.search(r"\b%s=\"([^\"]*)\"" % n, a) or [0, ""])[1]
def one(x):
    m = re.match(r'\s*id="(\d+)"', x)
    if not m or '<format name="Vinyl"' not in x: return None
    head = x.split("<extraartists>", 1)[0]
    am = R["artists"].search(head); parts = []; full = ""
    if am:
        for a in R["artist"].findall(am[1]):
            n = R["name"].search(a); v = R["anv"].search(a); j = R["join"].search(a); n = nm(n[1]) if n else ""; v = nm(v[1]) if v else ""
            if not n: continue
            parts.append((n, v)); j = clean(j[1]) if j else ""; full += (n if not v else v) + ((", " if j == "," else " " + j + " ") if j else " ")
    full = full.strip(" ,"); after = head[am.end():] if am else head
    t = R["title"].search(after); t = clean(t[1]) if t else ""
    if not t or not full: return None
    labs = R["label"].findall(head.split("<labels>", 1)[-1].split("</labels>", 1)[0]) if "<labels>" in x else re.findall(R["label"], x.split("<labels>", 1)[-1].split("</labels>", 1)[0])
    label = nm(attr(labs[0], "name")) if labs else ""; cats = []
    for l in labs:
        c = clean(attr(l, "catno"))
        if c and c.lower() != "none" and c not in cats: cats.append(c)
    y = R["rel"].search(x); y = y[1] if y and y[1] > "1890" else ""
    c = R["country"].search(x); ms = R["master"].search(x); g = R["style"].findall(x)[:2] or R["genre"].findall(x)[:2]
    tl = R["tl"].search(x); tr = [(clean(p or ""), clean(n)[:90]) for p, n in R["track"].findall(tl[1])[:40]] if tl else []
    bc = {canon(attr(i, "value")) for i in R["ident"].findall(x.split("<identifiers>", 1)[-1]) if 'type="Barcode"' in i} if "<identifiers>" in x else set(); bc.discard("")
    al = []
    for n, v in parts[:6]:
        for z in (n, v):
            k = key(z)
            if k and k not in al: al.append(k)
    k = key(full)
    if not k: return None
    f = [k, m[1], ms[2] if ms and ms[2].strip("0") else "", "1" if ms and "true" in ms[1] else "", y, clean(c[1]) if c else "", full, t, label, "\x1f".join(cats[:4]), " ".join(sorted(bc)[:3]), ", ".join(clean(z) for z in g), "\x1f".join(p + "\x1e" + n for p, n in tr if n), " ".join(al)]
    return "\t".join(z.replace("\t", " ").replace("\n", " ") for z in f)
def worker(q, d, w):
    out = [open(f"{d}/p{i:02d}.{w}.tsv", "w", encoding="utf8", buffering=1 << 18) for i in range(NP)]; n = v = bad = 0
    while (b := q.get()) is not None:
        for x in b.decode("utf8", "replace").split("<release ")[1:]:
            n += 1
            try: l = one(x)
            except Exception as e:
                bad += 1
                if bad < 4: print("bad", repr(e), x[:200], file=sys.stderr)
                continue
            if l: v += 1; out[h(l.split("\t", 1)[0]) % NS % NP].write(l + "\n")
    for o in out: o.close()
    print(f"worker {w}: {n} releases, {v} vinyl, {bad} bad", file=sys.stderr, flush=True)
def parse(d):
    os.makedirs(d, exist_ok=True); W = max(2, os.cpu_count()); q = Queue(W * 2); ps = [Process(target=worker, args=(q, d, i)) for i in range(W)]; [p.start() for p in ps]
    rest = b""; rd = sys.stdin.buffer; tot = 0
    while c := rd.read(16 << 20):
        tot += len(c); b = rest + c; i = b.rfind(b"<release ")
        if i <= 0: rest = b; continue
        q.put(b[:i]); rest = b[i:]
    q.put(rest); [q.put(None) for _ in ps]; [p.join() for p in ps]; print("bytes", tot, file=sys.stderr)
    if any(p.exitcode for p in ps): sys.exit("a worker failed")

def pack1(a):
    d, p = a; sh = {}; idx = {}
    for f in sorted(x for x in os.listdir(d) if x.startswith(f"p{p:02d}.")):
        for l in open(f"{d}/{f}", encoding="utf8"):
            r = l.rstrip("\n").split("\t"); s = h(r[0]) % NS
            sh.setdefault(s, {}).setdefault(r[0], {}).setdefault(r[2] or "r" + r[1], []).append(r)
    raw = {}; over = [[] for _ in range(NP)]; ids = []
    def ix(k, v): idx.setdefault(k, {}); idx[k][v] = idx[k].get(v, 0) + 1
    for s, arts in sh.items():
        o = {}
        for k, albums in arts.items():
            L = []; A = []
            for m, rs in albums.items(): rs.sort(key=lambda r: (r[4] or "9999", int(r[1])))
            for z, (m, rs) in enumerate(sorted(albums.items(), key=lambda x: -len(x[1]))):
                best = next((r for r in rs if r[3] and r[12]), None) or next((r for r in rs if r[12]), rs[0])
                for c in range(0, len(rs), MP): A.append((m, rs[c:c + MP], best, s if z < MA and not c else h(f"{k}\x1f{m}\x1f{c}") % NS, len(rs), not c))
            # one drawer can't hold 360,000 compilations by Various, nor 2,000 pressings of one album: what doesn't fit goes to other drawers, and every number knows which. Nothing is left out
            for m, rs, best, at_s, n, first in A:
                # a pressing that says it another way ("The Man-Machine" of "Die Mensch-Maschine") keeps its own title and artist
                al = [best[7], best[6], best[11], best[12], int(m) if m[0] != "r" else 0, [[int(r[1]), int(r[4] or 0), r[5], r[8], r[9].replace("\x1f", ", ")] + ([r[7] if r[7] != best[7] else 0, r[6] if r[6] != best[6] else 0] if r[7] != best[7] or r[6] != best[6] else []) for r in rs]]
                if at_s == s and first: L.append(al)
                else: over[at_s % NP].append((at_s, k + "\x1f", al))
                at = f"{at_s}.{rs[0][1]}"
                if first:
                    for z in {key(r[7]) for r in rs}: ix("t" + z, f"{at}.{n}")
                    if m[0] != "r": ix("m" + m, at) # the album by its Discogs master number
                for r in rs:
                    ids.append((int(r[1]), at_s)); me = f"{at_s}.{r[1]}"
                    for c in r[9].split("\x1f"):
                        c = ck(c)
                        if 3 <= len(c) <= 20: ix("c" + c, me)
                    for b in r[10].split(): ix("b" + b, me)
                    for z in r[13].split(): ix("a" + z, k)
                    ix("a" + k, k)
            o[k] = L
        raw[s] = o
    pickle.dump(raw, open(f"{d}/raw{p:02d}", "wb"))
    for q in range(NP): pickle.dump(over[q], open(f"{d}/ov{p:02d}.{q:02d}", "wb"))
    with open(f"{d}/ix{p:02d}", "w", encoding="utf8") as f:
        for k, v in idx.items():
            vs = sorted(v.items(), key=lambda x: -(int(x[0].rsplit(".", 1)[1]) if k[0] == "t" else x[1]))[:60]
            f.write(f"{h(k) % NI}\t{k}\t{' '.join(x if k[0] != 'a' else f'{x}:{n}' for x, n in vs)}\n")
    return p, array.array("I", [x for t in ids for x in t]).tobytes()
def pack2(a):
    d, p = a; raw = pickle.load(open(f"{d}/raw{p:02d}", "rb")); pos = {}
    for q in range(NP):
        for s, k, al in pickle.load(open(f"{d}/ov{q:02d}.{p:02d}", "rb")): raw.setdefault(s, {}).setdefault(k, []).append(al)
    with open(f"{d}/bl{p:02d}", "wb") as f:
        for s, o in raw.items(): b = gzip.compress(json.dumps(o, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0); pos[s] = (f.tell(), len(b)); f.write(b)
    return p, pos
def idx1(a):
    d, g = a; out = {}
    for l in open(f"{d}/ig{g:02d}", encoding="utf8"):
        n, k, v = l.rstrip("\n").split("\t"); out.setdefault(int(n), {}).setdefault(k, []).extend(v.split())
    r = {}
    for n, m in out.items():
        for k, v in m.items():
            if k[0] == "t": v.sort(key=lambda x: -int(x.rsplit(".", 1)[1])); v = v[:12]
            elif k[0] == "a": v.sort(key=lambda x: -int(x.rsplit(":", 1)[1])); v = [x.rsplit(":", 1)[0] for x in v[:40]]
            else: v = v[:24]
            m[k] = " ".join(v)
        r[n] = gzip.compress(json.dumps(m, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0)
    return r
def pack(d, out):
    with Pool() as P:
        got = dict(P.imap_unordered(pack1, [(d, i) for i in range(NP)])); res = {p: (pos, got[p]) for p, pos in P.imap_unordered(pack2, [(d, i) for i in range(NP)])}
        G = [open(f"{d}/ig{g:02d}", "w", encoding="utf8") for g in range(64)]
        for p in range(NP):
            for l in open(f"{d}/ix{p:02d}", encoding="utf8"): G[int(l.split("\t", 1)[0]) % 64].write(l)
        [g.close() for g in G]; I = {}
        for r in P.imap_unordered(idx1, [(d, g) for g in range(64)]): I.update(r)
    ids = array.array("I"); [ids.frombytes(b) for _, b in res.values()]; mx = max(ids[0::2]); m = array.array("H", bytes(2 * (mx + 1)))
    for i in range(0, len(ids), 2): m[ids[i]] = ids[i + 1] + 1
    head = 24 + 8 * (NS + 1) + 8 * (NI + 1); base = head + 2 * (mx + 1); so = [0.0] * (NS + 1); io = [0.0] * (NI + 1); cur = base
    with open(out, "wb") as f:
        f.seek(base)
        for s in range(NS):
            so[s] = cur; pos = res[s % NP][0].get(s)
            if pos:
                with open(f"{d}/bl{s % NP:02d}", "rb") as b: b.seek(pos[0]); f.write(b.read(pos[1]))
                cur += pos[1]
        so[NS] = cur
        for n in range(NI): io[n] = cur; b = I.get(n, b""); f.write(b); cur += len(b)
        io[NI] = cur; f.seek(0); f.write(b"PSLCAT02" + struct.pack("<4I", NS, NI, mx, 0) + struct.pack(f"<{NS+1}d", *so) + struct.pack(f"<{NI+1}d", *io)); m.tofile(f)
    print("catalog", cur, "releases", len(ids) // 2, "shards", so[NS] - base, "index", io[NI] - so[NS])
if __name__ == "__main__": parse(sys.argv[2]) if sys.argv[1] == "parse" else pack(sys.argv[2], sys.argv[3])
