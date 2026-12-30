"""Polaris Selector · the track list and the format of every single vinyl release, from the Discogs monthly data dump (CC0).
   catalog.bin keeps one list per album; a 7" with two songs and its 12" with four are the same album there. This file tells them apart.
   zcat releases.xml.gz | python3 tracks.py DIR tracks.bin
   Layout: "PSLTRK01" · u32 shift · u32 nB · (nB+1) f64 offsets · gzip blocks {release id: "format\\x1dposition\\x1etitle\\x1eseconds\\x1f…"}; the block of a release is id >> shift"""
import sys, re, os, gzip, json, struct
from multiprocessing import Process, Queue, Pool
from build import clean, attr
SH, NP = 6, 64
_TL = re.compile(r"<tracklist>(.*)</tracklist>", re.S); _FM = re.compile(r"<format\b([^>]*?)(/>|>(.*?)</format>)", re.S); _DS = re.compile(r"<description>(.*?)</description>", re.S)
_TR = re.compile(r"<track>\s*(?:<position>([^<]*)</position>|<position\s*/>)?\s*<title>([^<]*)</title>\s*(?:<duration>([^<]*)</duration>)?")
def secs(x):
    p = x.strip().split(":")
    return sum(int(v) * 60 ** i for i, v in enumerate(reversed(p))) if 1 < len(p) < 4 and all(v.isdigit() for v in p) else 0
def one(x):
    m = re.match(r'\s*id="(\d+)"', x)
    if not m or '<format name="Vinyl"' not in x: return None
    fm = []
    for a, _, body in _FM.findall(x.split("<formats>", 1)[-1].split("</formats>", 1)[0]):
        q = attr(a, "qty"); n = [clean(attr(a, "name"))] + [clean(d) for d in _DS.findall(body or "")]
        fm.append((q + "× " if q.isdigit() and int(q) > 1 else "") + ", ".join(z for z in n if z))
    tl = _TL.search(x); tr = [(clean(p or "")[:12], clean(t)[:120], secs(d or "")) for p, t, d in _TR.findall(tl[1])[:80]] if tl else []
    if any(p for p, _, _ in tr): tr = [z for z in tr if z[0]]  # a heading has no position
    return int(m[1]), " + ".join(fm)[:120] + "\x1d" + "\x1f".join(f"{p}\x1e{t}\x1e{s or ''}" for p, t, s in tr if t)
def worker(q, d, w):
    out = [open(f"{d}/t{i:02d}.{w}", "w", encoding="utf8", buffering=1 << 18) for i in range(NP)]; v = bad = 0
    while (b := q.get()) is not None:
        for x in b.decode("utf8", "replace").split("<release ")[1:]:
            try: r = one(x)
            except Exception as e:
                bad += 1
                if bad < 4: print("bad", repr(e), x[:200], file=sys.stderr)
                continue
            if r: v += 1; out[(r[0] >> SH) % NP].write(f"{r[0]}\t" + r[1].replace("\t", " ").replace("\n", " ").replace("\r", " ") + "\n")
    for o in out: o.close()
    print(f"worker {w}: {v} vinyl, {bad} bad", file=sys.stderr, flush=True)
def parse(d):
    os.makedirs(d, exist_ok=True); W = max(2, os.cpu_count()); q = Queue(W * 2); ps = [Process(target=worker, args=(q, d, i)) for i in range(W)]; [p.start() for p in ps]; rest = b""; rd = sys.stdin.buffer
    while c := rd.read(16 << 20):
        b = rest + c; i = b.rfind(b"<release ")
        if i <= 0: rest = b; continue
        q.put(b[:i]); rest = b[i:]
    q.put(rest); [q.put(None) for _ in ps]; [p.join() for p in ps]
    if any(p.exitcode for p in ps): sys.exit("a worker failed")
def pack1(a):
    d, i = a; B = {}
    for f in sorted(x for x in os.listdir(d) if x.startswith(f"t{i:02d}.")):
        for l in open(f"{d}/{f}", encoding="utf8", newline="\n"):
            k, v = l.rstrip("\n").split("\t", 1); B.setdefault(int(k) >> SH, {})[k] = v
    pos = {}
    with open(f"{d}/b{i:02d}", "wb") as f:
        for k, v in B.items(): z = gzip.compress(json.dumps(v, ensure_ascii=False, separators=(",", ":")).encode(), 9, mtime=0); pos[k] = (f.tell(), len(z)); f.write(z)
    return i, pos, sum(map(len, B.values()))
def pack(d, out):
    with Pool() as P: res = {i: (pos, n) for i, pos, n in P.imap_unordered(pack1, [(d, i) for i in range(NP)])}
    nB = max((max(p) for p, _ in res.values() if p), default=0) + 1; base = 16 + 8 * (nB + 1); O = [0.0] * (nB + 1); cur = base; F = [open(f"{d}/b{i:02d}", "rb") for i in range(NP)]
    with open(out, "wb") as f:
        f.seek(base)
        for k in range(nB):
            O[k] = cur; at = res[k % NP][0].get(k)
            if at: F[k % NP].seek(at[0]); f.write(F[k % NP].read(at[1])); cur += at[1]
        O[nB] = cur; f.seek(0); f.write(b"PSLTRK01" + struct.pack("<2I", SH, nB) + struct.pack(f"<{nB+1}d", *O))
    print("tracks", cur, "releases", sum(n for _, n in res.values()), "blocks", nB)
if __name__ == "__main__": parse(sys.argv[1]); pack(sys.argv[1], sys.argv[2])
