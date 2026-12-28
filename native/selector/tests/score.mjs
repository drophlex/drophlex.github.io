// how many catalogue numbers and words survive, with Apple's reader and the app's own logic
import fs from "fs"; const [, , reader, dir] = process.argv; globalThis.window = globalThis; (0, eval)(fs.readFileSync(reader, "utf8")); const R = window.Reader, T = JSON.parse(fs.readFileSync(dir + "/list.json"));
const n = { photo: [0, 0], video: [0, 0] };
for (const [i, r] of T.entries()) { const row = [r.mm + " mm", r.catno];
  for (const k of ["photo", "video"]) { const a = JSON.parse(fs.readFileSync(`${dir}/${k}${i}.json`)), ev = R.evidence(a.lines, []), hit = ev.cats.some((c) => c.key === R.catKey(r.catno)), w = R.words(r.artist + " " + r.title).filter((x) => x.length > 2);
    n[k][0] += hit; n[k][1] += w.filter((x) => ev.text.includes(x)).length / Math.max(1, w.length); row.push(`${k} ${hit ? "si" : "NO [" + ev.cats.map((c) => c.text) + "]"} ${a.ms}ms`); }
  console.log(row.join(" | ")); }
for (const k in n) console.log(`TOTAL ${k}: numero ${n[k][0]}/${T.length}, palabras ${(100 * n[k][1] / T.length).toFixed(0)}%`);
