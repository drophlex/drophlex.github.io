"""The small vocabulary, taken from a words.bin already published: python3 vocab.py words.bin vocab.bin   (new editions get theirs from words.py)"""
import sys, gzip, struct
D36 = "0123456789abcdefghijklmnopqrstuvwxyz"
def main(src, out):
    f = open(src, "rb"); nP, nV = struct.unpack("<2I", f.read(24)[8:16]); O = struct.unpack(f"<{nP+nV+1}d", f.read(8 * (nP + nV + 1))); W = []
    for i in range(nP, nP + nV):
        f.seek(int(O[i])); n = int(O[i + 1] - O[i])
        if n: W += gzip.decompress(f.read(n)).decode().split(" ")
    # sorted the way the server compares: by UTF-16 units, the word without its last letter (how common it is)
    L = sorted((x for x in W if D36.index(x[-1]) >= 5), key=lambda x: x[:-1].encode("utf-16-be")); open(out, "wb").write(gzip.compress(" ".join(L).encode(), 9, mtime=0)); print("words", len(L))
if __name__ == "__main__": main(sys.argv[1], sys.argv[2])
