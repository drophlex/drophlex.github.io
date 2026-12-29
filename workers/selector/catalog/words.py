"""Polaris Selector · the forgiving index: finds a record from any two of its words, in any order, and knows how words are spelled.
   python3 words.py catalog.bin words.bin            (reads the catalogue build.py made; the catalogue itself stays as it is)
   Layout: "PSLWRD01" · u32 nP · u32 nV · f64 size of the catalogue it belongs to · (nP+nV+1) f64 offsets · gzip blocks
   P blocks: {"fingerprint of two words": "shard.release …"}, most pressed first · V blocks: every word that starts with the same letter, most used first"""
import sys, os, re, gzip, json, struct, hashlib, tempfile, shutil
from collections import Counter
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build import words
NP, NV, NF, D36 = 65536, 37, 64, "0123456789abcdefghijklmnopqrstuvwxyz"
STOP = set("the a an of and in to for on at by y e el la los las de del un una le les et du des der die das und il lo i o vs feat ft".split())
def b36(n):
    s = ""
    while True:
        n, r = divmod(n, 36); s = D36[r] + s
        if not n: return s
def pair(a, b):
    d = hashlib.sha1(("|".join(sorted((a, b)))).encode()).digest(); return int.from_bytes(d[:4], "big") % NP, b36(int.from_bytes(d[4:8], "big"))
def slot(w): i = D36.find(w[0]); return 36 if i < 0 else i
def tokens(s, n):
    w = words(s); g = [x for x in w if x not in STOP] or w; return list(dict.fromkeys(g))[:n]
def pairs(artist, title):
    A, T = tokens(artist, 5), tokens(title, 8); s = set()
    for a in A:
        for t in T:
            if a != t: s.add((a, t) if a < t else (t, a))
    for L in (A, T):
        for i in range(len(L)):
            for j in range(i + 1, min(len(L), i + 4)): s.add((L[i], L[j]) if L[i] < L[j] else (L[j], L[i]))
    return A, T, s
def scan(a):
    cat, tmp, k, n = a; f = open(cat, "rb"); nS, nI = struct.unpack("<8s2I", f.read(16))[1:]; f.seek(24); so = struct.unpack(f"<{nS+1}d", f.read(8 * (nS + 1)))
    out = [open(f"{tmp}/p{i:02d}.{k}", "w") for i in range(NF)]; vc = Counter(); al_n = 0
    for s in range(k, nS, n):
        if so[s + 1] <= so[s]: continue
        f.seek(int(so[s])); j = json.loads(gzip.decompress(f.read(int(so[s + 1] - so[s])))); sh = b36(s)
        for L in j.values():
            for al in L:
                A, T, P = pairs(al[1], al[0]); al_n += 1; pop = len(al[5]); more = Counter((p[6] or al[1], p[5] or al[0]) for p in al[5] if len(p) > 5)
                for (x, y), _ in more.most_common(12): a2, t2, p2 = pairs(x, y); A, T, P = A + a2, T + t2, P | p2
                ref = f"{sh}.{b36(al[5][0][0])}"
                for w in set(A + T):
                    if 3 <= len(w) <= 24: vc[w] += min(3, pop)   # a word seen once still counts when that record was pressed three times
                for x, y in P:
                    b, fp = pair(x, y); out[b % NF].write(f"{b}\t{fp}\t{pop}\t{ref}\n")
    for o in out: o.close()
    return al_n, vc
def join(a):
    tmp, g, n = a; m = {}
    for k in range(n):
        for l in open(f"{tmp}/p{g:02d}.{k}"):
            b, fp, pop, ref = l[:-1].split("\t"); m.setdefault(int(b), {}).setdefault(fp, []).append((int(pop), ref))
    r = {}
    for b, d in m.items(): r[b] = gzip.compress(json.dumps({fp: " ".join(x[1] for x in sorted(v, key=lambda x: -x[0])[:40]) for fp, v in d.items()}, separators=(",", ":")).encode(), 9, mtime=0)
    return r
def main(cat, out):
    tmp = tempfile.mkdtemp(dir=os.path.dirname(os.path.abspath(out))); n = max(2, os.cpu_count()); V = Counter(); total = 0; B = {}
    with Pool(n) as P:
        for c, vc in P.imap_unordered(scan, [(cat, tmp, k, n) for k in range(n)]): total += c; V.update(vc)
        for r in P.imap_unordered(join, [(tmp, g, n) for g in range(NF)]): B.update(r)
    shutil.rmtree(tmp); sl = {}
    for w, c in V.items():
        if c >= 3: sl.setdefault(slot(w), []).append((c, w))
    for s, l in sl.items(): l.sort(reverse=True); B[NP + s] = gzip.compress(" ".join(w + D36[min(35, c.bit_length())] for c, w in l[:60000]).encode(), 9, mtime=0)
    # the words people really use, all in one small file, sorted: what the server cleans a misread cover with
    open(os.path.join(os.path.dirname(os.path.abspath(out)), os.path.basename(out).replace("words", "vocab")), "wb").write(gzip.compress(" ".join(w + D36[min(35, c.bit_length())] for w, c in sorted(V.items(), key=lambda x: x[0].encode("utf-16-be")) if c >= 16 and 3 <= len(w) <= 24).encode(), 9, mtime=0))
    N = NP + NV; cur = 24 + 8 * (N + 1); off = []
    with open(out, "wb") as f:
        f.write(b"PSLWRD01" + struct.pack("<2Id", NP, NV, os.path.getsize(cat)) + bytes(8 * (N + 1)))
        for i in range(N): off.append(cur); b = B.get(i, b""); f.write(b); cur += len(b)
        off.append(cur); f.seek(24); f.write(struct.pack(f"<{N+1}d", *off))
    print("albums", total, "words", len(V), "bytes", cur)
if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
