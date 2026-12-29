/* Polaris Selector · server (Cloudflare Worker "selector")
   GET  /s?barcode=|catno=|artist=&release_title=|q=…   search the Polaris vinyl catalogue
   GET  /f?q=…                   the forgiving search: any words, any order, misspelt or misread by a camera
   GET  /r/123                   one record (tracklist)
   GET  /e/123                   every pressing of that record's album
   GET  /m/123                   the album with that Discogs master number
   POST /ai {image}              name the record in a photo (Workers AI, free daily quota)
   GET  /                        what is switched on
   The catalogue is one file built from the Discogs monthly data dump (CC0), read by ranges. See catalog/build.py.
   Binding: AI. */
const BASE = "https://github.com/drophlex/drophlex.github.io/releases/download/selector-catalog/";
let ed = null; // which edition is current: files carry their date, so a new catalogue never mixes with blocks of the old one
async function edition() {
  if (ed && Date.now() - ed.at < 36e5) return ed;
  try { const r = await fetch(BASE + "current.txt", { cf: { cacheTtl: 1800, cacheEverything: true } }), v = r.ok ? (await r.text()).trim() : ""; if (/^[\w-]{4,20}$/.test(v)) { if (!ed || ed.v !== v) { table = wtable = null; } ed = { v, at: Date.now() }; } } catch {}
  if (!ed) throw new Error("catalog"); return ed;
}
const FILE = () => `${BASE}catalog-${ed.v}.bin`, WORDS = () => `${BASE}words-${ed.v}.bin`;
const ORIGINS = ["https://polarissoundlab.com", "https://www.polarissoundlab.com", "https://drophlex.github.io", "capacitor://localhost", "https://localhost"];
const MODELS = ["@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/google/gemma-3-12b-it"];
const PROMPT = `This photo shows a vinyl record: its front cover, its back cover, its spine, or the paper label in the centre of the disc.
Name the release. Read every word you can see and use what you know about record covers.
Answer with one JSON object and nothing else:
{"artist":"","title":"","label":"","catno":"","barcode":"","year":"","confidence":0.0}
catno is the catalogue number exactly as printed, barcode only if every digit is readable. Leave a field empty when you are not sure. Never invent a catalogue number or a barcode. If this is not a record, leave everything empty. confidence goes from 0 to 1.`;

// a light brake per visitor (each server copy keeps its own count)
const hits = new Map();
function tooMany(ip, kind, max, ms) {
  const k = kind + ip, now = Date.now(), l = (hits.get(k) || []).filter((x) => now - x < ms);
  if (l.length >= max) return true;
  l.push(now); hits.set(k, l); if (hits.size > 5000) hits.clear(); return false;
}
const s = (v, n = 120) => (typeof v === "string" || typeof v === "number" ? String(v) : "").trim().slice(0, n);

// ---- the catalogue file: a table of offsets, then small gzip blocks
const addr = new Map(); let table = null, wtable = null;
/** GitHub answers with a signed address that lasts a while: keep it, and ask for it once even when many blocks are wanted together */
function where(file) {
  const o = addr.get(file); if (o && Date.now() < o.until) return o.url;
  const url = fetch(file, { redirect: "manual" }).then((r) => { const l = r.headers.get("Location"); if (!l) throw new Error("catalog " + r.status); return l; });
  addr.set(file, { url, until: Date.now() + 240e3 }); url.catch(() => addr.delete(file)); return url;
}
async function range(from, to, file = FILE()) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(await where(file), { headers: { Range: `bytes=${from}-${to - 1}` } });
    if (r.status === 206) return new Uint8Array(await r.arrayBuffer());
    addr.delete(file); try { await r.body?.cancel(); } catch {}
  }
  throw new Error("catalog");
}
/** Cloudflare allows 50 trips to the network per request: every trip is counted, and a search that runs out answers with what it has */
const budget = (ctx) => ({ left: 46, waitUntil: (p) => ctx.waitUntil(p) }), spent = (e) => { if (e.message === "spent") return true; throw e; };
/** the same bytes asked twice come from Cloudflare's cache */
async function cached(name, make, ctx) {
  if (ctx.left < 3) throw new Error("spent"); ctx.left -= 2;
  const k = new Request("https://selector.cache/v2/" + name), c = await caches.default.match(k); if (c) { ctx.left++; return new Uint8Array(await c.arrayBuffer()); }
  const b = await make(); if (ctx.left > 12) { ctx.left--; ctx.waitUntil(caches.default.put(k, new Response(b, { headers: { "Cache-Control": "public, max-age=604800" } }))); } return b;
}
async function open(ctx) {
  if (table && Date.now() - table.at < 36e5) return table;
  const h = await cached("head" + ed.v, async () => { const a = await range(0, 24), d = new DataView(a.buffer); if (String.fromCharCode(...a.slice(0, 8)) !== "PSLCAT02") throw new Error("catalog"); return range(0, 24 + 8 * (d.getUint32(8, true) + 1) + 8 * (d.getUint32(12, true) + 1)); }, ctx);
  const d = new DataView(h.buffer), nS = d.getUint32(8, true), nI = d.getUint32(12, true), mx = d.getUint32(16, true);
  return (table = { at: Date.now(), nS, nI, mx, S: new Float64Array(h.buffer, 24, nS + 1), I: new Float64Array(h.buffer, 24 + 8 * (nS + 1), nI + 1), ids: 24 + 8 * (nS + 1) + 8 * (nI + 1) });
}
const gunzip = async (b) => JSON.parse(await new Response(new Response(b).body.pipeThrough(new DecompressionStream("gzip"))).text());
/** one request's view of the catalogue: every block is read once */
function reader(t, ctx) {
  const mem = new Map(), get = (k, off, n) => { const id = k + n; if (!mem.has(id)) { const a = off[n], b = off[n + 1]; mem.set(id, b > a ? cached(`${t.S[0]}.${t.I[t.nI]}/${id}`, () => range(a, b), ctx).then(gunzip).catch((e) => spent(e) && {}) : Promise.resolve({})); } return mem.get(id); };
  return { shard: (n) => get("s", t.S, n), async look(k) { const j = await get("i", t.I, fnv(k) % t.nI); return Object.hasOwn(j, k) ? j[k].split(" ") : []; } };
}
const enc = new TextEncoder();
function fnv(x) { let h = 2166136261; for (const b of enc.encode(x)) h = Math.imul(h ^ b, 16777619) >>> 0; return h; }
const words = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019]/g, "").split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** the same key build.py writes: no accents, no spaces, no leading article */
function keyOf(x) { let w = words(x.replace(/[&+]/g, " and ")); const n = w.filter((y) => y !== "and"); if (n.length) w = n; if (w.length > 1 && ["the", "los", "las", "les", "el", "la"].includes(w[0])) w = w.slice(1); return [...w.join("")].slice(0, 60).join(""); }
const catKey = (x) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
function canon(x) { let d = x.replace(/\D/g, ""); if (d.length === 12) d = "0" + d; if (d.length === 14 && d[0] === "0") d = d.slice(1); return d.length === 8 || d.length === 13 ? d : ""; }

/** album [title, artist, genre, tracks, master, pressings] + one pressing → what the app expects */
function row(al, p, bar) {
  return { id: p[0], title: (p[6] || al[1]) + " - " + (p[5] || al[0]), year: p[1] ? String(p[1]) : "", country: p[2], label: p[3] ? [p[3]] : [], catno: p[4], format: ["Vinyl"], master_id: al[4], style: al[2] ? al[2].split(", ") : [], genre: [], thumb: "", cover_image: "", barcode: bar ? [bar] : [], n: al[5].length };
}
/** the pressing people mean: the oldest one with a year and a catalogue number */
const main = (al) => al[5].find((p) => p[1] && p[4]) || al[5][0];
async function byIds(rd, list, bar) {
  const out = await Promise.all(list.slice(0, 16).map(async (x) => {
    const [a, b] = x.split("."), sh = +a, [id, al0] = b.split("~").map(Number), j = await rd.shard(sh), big = [];
    for (const k in j) for (const al of j[k]) { const p = al[5].find((q) => q[0] === id); if (p) return row(al, p, bar); if (al0 ? al[5].some((q) => q[0] === al0) : al[5].length === 60) big.push(al); }
    // a number is missing from its drawer for two reasons only: its album lists 60 pressings and it had more, or its artist (Various) lists 1200 albums and had more.
    // In a drawer with such an artist nobody can tell, so nobody says
    const cut = !al0 && Object.values(j).some((l) => l.length >= 1200);
    // an album with too many pressings doesn't list them all: the number is theirs, the pressing isn't there. Say the album, never the pressing
    return big.length === 1 && !cut ?
      big.map((al) => ({ ...row(al, main(al), bar), catno: "", country: "", label: [], some: true })) : null;
  }));
  return out.flat().filter(Boolean);
}
/** albums signed by one of these artists that fit the title, best first */
async function byArtist(rd, akey, keys, t, rest, max) {
  const want = rest ? keyOf(rest) : "", rw = rest ? words(rest) : [], hits = [];
  // the artist itself first, then the collaborations that name it
  const order = [...new Set([akey, ...keys])].filter((k) => keys.includes(k)).slice(0, want ? 5 : 2);
  await Promise.all(order.map(async (k) => {
    const j = await rd.shard(fnv(k) % t.nS); if (!Object.hasOwn(j, k)) return;
    for (const al of j[k]) {
      let sc = 0, tk = "";
      if (!want) sc = 50; else {
        tk = keyOf(al[0]); const bare = tk.startsWith(k) && tk.length > k.length ? tk.slice(k.length) : tk;
        if (tk === want || bare === want) sc = 100; else if (want.length > 3 && (tk.startsWith(want) || bare.startsWith(want) || want.startsWith(tk) && tk.length > 3)) sc = 70; else if (want.length > 4 && tk.includes(want)) sc = 55;
        else if (rw.some((w) => tk.includes(w))) { const tw = words(al[0]), h = rw.filter((w) => tw.some((z) => z === w || w.length > 3 && z.startsWith(w))).length; if (h && h >= rw.length * 0.6) sc = 20 + 30 * h / Math.max(rw.length, tw.length); }
      }
      if (sc) hits.push([sc + Math.log2(1 + al[5].length) * 4 + (k === akey ? 6 : 0), al]);
    }
  }));
  return hits.sort((a, b) => b[0] - a[0]).slice(0, max);
}
async function search(p, t, ctx) {
  const rd = reader(t, ctx), max = 12, bar = canon(p.barcode || ""), out = new Map(), add = (sc, r) => { const k = r.master_id || "r" + r.id, o = out.get(k); if (!o || o[0] < sc) out.set(k, [sc, r]); };
  if (p.barcode) return bar ? byIds(rd, await rd.look("b" + bar), bar) : [];
  if (p.catno) { const l = await byIds(rd, (await rd.look("c" + catKey(p.catno))).slice(0, 10)); return p.artist ? l.filter((r) => keyOf(r.title).includes(keyOf(p.artist))) : l; }
  const best = () => Math.max(0, ...[...out.values()].map((x) => x[0]));
  if (p.artist) { const k = keyOf(p.artist); for (const [sc, al] of await byArtist(rd, k, await rd.look("a" + k), t, p.release_title || "", max)) add(sc, row(al, main(al))); }
  const q = p.q || "";
  if (q) {
    // where does the artist end and the title begin? look every split up, open only the ones whose artist exists
    const w = words(q).slice(0, 7), tries = [[w.join(" "), ""]];
    for (let i = w.length - 1; i > 0; i--) tries.push([w.slice(0, i).join(" "), w.slice(i).join(" ")], [w.slice(i).join(" "), w.slice(0, i).join(" ")]);
    const some = await Promise.all(tries.slice(0, 11).map(async ([a, r]) => { const k = keyOf(a); return { k, r, keys: k ? await rd.look("a" + k) : [], n: words(a).length }; }));
    let opened = 0;
    for (const c of some.filter((c) => c.keys.length)) { if (opened++ > 3 || (best() >= 100)) break; for (const [sc, al] of await byArtist(rd, c.k, c.keys, t, c.r, c.r ? 8 : 12)) add(sc + c.n * 3, row(al, main(al))); }
    if (/\d{3}/.test(q) && w.length <= 3 && best() < 100) (await byIds(rd, (await rd.look("c" + catKey(q))).slice(0, 5))).forEach((r) => add(120, r)); // a catalogue number typed in the box
  }
  // by title alone: when the artist is written another way ("Prince" for "Prince And The Revolution")
  const ttl = [p.release_title || q], top = [...out.values()].sort((a, b) => b[0] - a[0])[0];
  if (q && top && top[0] >= 100 && top[1].n < 5) ttl.push(top[1].title.split(" - ").slice(1).join(" - "));
  if (!top || top[0] < 100 || top[1].n < 5) for (const x of new Set(ttl)) {
    const known = words(p.artist || q).filter((w) => w.length > 2);
    (await byIds(rd, (await rd.look("t" + keyOf(x))).slice(0, 6))).forEach((r) => { const by = words(r.title.split(" - ")[0]), hit = known.filter((w) => by.includes(w) && (p.artist || !words(x).includes(w))).length; add((p.artist || x !== q ? 40 : 60) + Math.log2(1 + r.n) * 4 + (hit ? 45 : 0), r); });
  }
  return [...out.values()].sort((a, b) => b[0] - a[0]).slice(0, max).map((x) => x[1]);
}
async function release(id, t, ctx) {
  if (id > t.mx) return null; const b = await range(t.ids + id * 2, t.ids + id * 2 + 2), sh = b[0] + b[1] * 256; if (!sh) return null;
  const j = await reader(t, ctx).shard(sh - 1);
  for (const k in j) for (const al of j[k]) { const p = al[5].find((q) => q[0] === id); if (p) return { id, title: p[5] || al[0], artists: [{ name: p[6] || al[1] }], year: p[1], country: p[2], labels: [{ name: p[3], catno: p[4] }], styles: al[2] ? al[2].split(", ") : [], tracklist: al[3] ? al[3].split(/\u001f/).map((x) => { const [position, title] = x.split(/\u001e/); return { position, title, type_: "track" }; }) : [], identifiers: [], images: [] }; }
  return null;
}

// ---- the forgiving search (words.bin, built by catalog/words.py)
const STOP = new Set("the a an of and in to for on at by y e el la los las de del un una le les et du des der die das und il lo i o vs feat ft".split(" "));
const A36 = "0123456789abcdefghijklmnopqrstuvwxyz";
async function openWords(ctx) {
  if (wtable && Date.now() - wtable.at < 36e5) return wtable;
  const h = await cached("words" + ed.v, async () => { const a = await range(0, 24, WORDS()), d = new DataView(a.buffer); if (String.fromCharCode(...a.slice(0, 8)) !== "PSLWRD01") throw new Error("words"); return range(0, 24 + 8 * (d.getUint32(8, true) + d.getUint32(12, true) + 1), WORDS()); }, ctx);
  const d = new DataView(h.buffer), nP = d.getUint32(8, true), nV = d.getUint32(12, true); return (wtable = { at: Date.now(), nP, nV, O: new Float64Array(h.buffer, 24, nP + nV + 1) });
}
const tokens = (x, n) => { const w = words(x), g = w.filter((y) => !STOP.has(y)); return [...new Set(g.length ? g : w)].slice(0, n); };
/** edits between two words, swapped neighbours count as one; gives up past `max` */
function edits(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c[j] = v; if (v < lo) lo = v; } if (lo > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
/** digits a camera reads inside a word: jacks0n, 0r81tal */
const undigit = (w) => /\d/.test(w) && /\p{L}/u.test(w) ? w.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/5/g, "s").replace(/8/g, "b") : w;
async function forgiving(q, t, wt, ctx) {
  const rd = reader(t, ctx), mem = new Map(); let open = 0;
  // pairs are too many to be worth caching: one trip each. The word lists are few and asked all the time
  const block = (n, text) => { if (!mem.has(n)) { const a = wt.O[n], b = wt.O[n + 1]; mem.set(n, b > a ? (text ? cached(`w${wt.O[0]}.${wt.O[wt.nP + wt.nV]}/${n}`, () => range(a, b, WORDS()), ctx) : ctx.left-- > 14 ? range(a, b, WORDS()) : Promise.reject(new Error("spent"))).then((z) => new Response(new Response(z).body.pipeThrough(new DecompressionStream("gzip")))[text ? "text" : "json"]()).catch((e) => spent(e) && (text ? "" : {})) : Promise.resolve(text ? "" : {})); } return mem.get(n); };
  const pair = async (a, b) => { const d = new DataView(await crypto.subtle.digest("SHA-1", enc.encode([a, b].sort().join("|")))), j = await block(d.getUint32(0) % wt.nP), k = d.getUint32(4).toString(36); return Object.hasOwn(j, k) ? j[k].split(" ") : []; };
  /** the words of the catalogue closest to this one: [word, edits, how common] */
  const spelt = new Map(), spell = (w) => { if (!spelt.has(w)) spelt.set(w, spell1(w)); return spelt.get(w); };
  const spell1 = async (w0) => {
    const seen = new Map(), w1 = undigit(w0), first = { l: "i", i: "l", o: "c", c: "o", q: "o", v: "u", u: "v" }[w1[0]];
    const near = async (w, letter, cost) => {
      const a = A36.indexOf(letter), max = w.length < 4 ? 0 : w.length < 7 ? 1 : 2, [, c1, c2] = w;
      for (const x of (await block(wt.nP + (a < 0 ? 36 : a), true)).split(" ")) {
        const n = x.length - 1, d = n - w.length; if (d < -max || (d > max && !(d < 7 && w.length > 3 && x.startsWith(w)))) continue;
        if (x[1] !== c1 && x[2] !== c2 && x[1] !== c2 && x[2] !== c1) continue;
        const v = x.slice(0, -1), e = (v === w ? 0 : d > max ? 1.5 : edits(w, v, max)) + cost; if (e > max + cost && e !== 1.5) { if (!(w.length > 3 && v.startsWith(w))) continue; }
        const f = A36.indexOf(x[n]), o = seen.get(v); if (!o || o[1] > e) seen.set(v, [v, Math.min(e, 2.5), f]);
      }
    };
    if (w0.length > 2) await near(w0, w0[0], 0); if (w1 !== w0) await near(w1, w1[0], 0.2);
    if (first && w1.length > 3 && ![...seen.values()].some((x) => x[1] <= 1.2)) await near(first + w1.slice(1), first, 0.5);
    return [...seen.values()].sort((a, b) => (a[1] - b[1]) * 5 + (b[2] - a[2])).slice(0, 4);
  };
  /** how common these words are (0…35), all of the same first letter, in one pass over that letter's list */
  const esc = (x) => x.replace(/[^\p{L}\p{N}]/gu, "");
  const common = async (l) => { const by = new Map(), out = new Map(); for (const w of l) if (w) by.set(w[0], (by.get(w[0]) || new Set()).add(w)); await Promise.all([...by].map(async ([c, S]) => { const a = A36.indexOf(c), x = await block(wt.nP + (a < 0 ? 36 : a), true); if (typeof x !== "string") return; for (const m of x.matchAll(new RegExp(`(?<=^| )(${[...S].map(esc).join("|")})([0-9a-z])(?= |$)`, "gu"))) out.set(m[1], A36.indexOf(m[2])); })); return out; };
  /** the most used word one letter away from this one */
  const almost = async (w) => { const a = A36.indexOf(w[0]), x = await block(wt.nP + (a < 0 ? 36 : a), true); if (typeof x !== "string") return null; const v = undigit(w), P = new Set([v]); for (let i = 1; i < w.length; i++) { P.add(v.slice(0, i) + "[^ ]" + v.slice(i + 1)); P.add(v.slice(0, i) + v.slice(i + 1)); P.add(v.slice(0, i) + "[^ ]" + v.slice(i)); if (i + 1 < w.length) P.add(v.slice(0, i) + v[i + 1] + v[i] + v.slice(i + 2)); }
    let best = null; for (const m of x.matchAll(new RegExp(`(?<=^| )(${[...P].join("|")})([0-9a-z])(?= |$)`, "gu"))) { const n = A36.indexOf(m[2]); if (!best || n > best[1]) best = [m[1], n]; } return best; };
  /** two words the camera read as one: "stereosignos", "prince1999", "thebeatles". Both halves have to be words people really use */
  const split = async (w, deep = 0) => {
    const cuts = []; for (let i = 1; i < w.length; i++) cuts.push([w.slice(0, i), w.slice(i)]);
    const F = await common([w, ...cuts.map((x) => x[0])]), num = (x) => /^\d+$/.test(x), val = (x, M) => STOP.has(x) ? 14 : num(x) ? (x.length > 1 ? 14 : 5) : x.length > 2 || x.length === 2 && (M.get(x) ?? 0) > 14 ? M.get(x) ?? -1 : -1;
    const good = cuts.filter(([a]) => val(a, F) >= 0).sort((x, y) => Math.min(val(y[0], F), 14) + y[0].length - Math.min(val(x[0], F), 14) - x[0].length);
    const G = await common(good.map((x) => x[1]).filter((x, _, l) => new Set(l.slice(0, 9).map((y) => y[0])).has(x[0]))); let best = null;
    const put = (a, b, f, g) => { const sc = Math.min(f, g) * 2 + Math.max(f, g) * 0.3 + Math.min(a.length, b.length, 5) * 1.2; if (!best || sc > best[0]) best = [sc, a, b]; };
    for (const [a, b] of good) { const g = val(b, G); if (g >= 0) put(a, b, val(a, F), g); }
    if (!best) for (const [a, b] of good.filter((x) => x[1].length > 4).slice(0, 2)) { const n = await almost(b); if (n && n[1] > 3) put(a, n[0], val(a, F), n[1] - 3); }
    // the mistake is in the first half: the second one, read from the end, tells where to cut
    if (!best && w.length > 8) { const back = cuts.filter((x) => x[0].length > 4 && x[1].length > 3).reverse(), K = await common(back.map((x) => x[1]).filter((x, i, l) => new Set(l.map((y) => y[0]).slice(0, 6)).has(x[0]))); const c = back.filter((x) => (K.get(x[1]) ?? -1) > 3).sort((x, y) => K.get(y[1]) + 2 * y[1].length - K.get(x[1]) - 2 * x[1].length).slice(0, 2);
      for (const [a, b] of c) { const n = await almost(a); if (n && n[1] > 3) put(n[0], b, n[1] - 3, K.get(b)); } }
    // three words or more: "davidbowieheroes"
    if (!best && !deep && w.length > 11) for (const [a, b] of good.filter((x) => x[1].length > 6 && (STOP.has(x[0]) || val(x[0], F) > 8)).slice(0, 3)) { const rest = await split(b, 1); if (rest) return [a, ...rest]; }
    const whole = F.get(w) ?? -1; return best && (whole < 0 || best[0] > whole * 2 + 12) ? [best[1], best[2]] : null;
  };
  let T = tokens(q, 6); const hits = new Map(), ok = new Set(), alt = new Map(T.map((w) => [w, [w]]));
  const look = async (list) => { await Promise.all(list.map(async ([a, b, A, B]) => { const l = await pair(a, b); if (l.length) { ok.add(A); ok.add(B); } l.forEach((r, i) => { const o = hits.get(r) || { n: 0, i: 99 }; o.n++; o.i = Math.min(o.i, i); hits.set(r, o); }); })); };
  const best = () => Math.max(0, ...[...hits.values()].map((h) => h.n));
  /** takes apart the words that were glued together; true if any was */
  const apart = async (l) => { let did = false; for (const w of l.filter((x) => x.length > 5).sort((a, b) => b.length - a.length).slice(0, 2)) { // first the simple explanation: one word with a slip in it
    const s = await spell(w); if (s.some((x) => x[0] !== w && x[1] <= (w.length < 8 ? 1.2 : 2) && x[2] >= 3 && x[2] > (s.find((y) => y[0] === w)?.[2] ?? -1))) continue;
    const two = await split(w); if (!two) continue; did = true; for (const x of [...two]) if (x.length > 7 && !((await common([x])).get(x) > 2)) { const again = await split(x); if (again) two.splice(two.indexOf(x), 1, ...again); }
    T = [...new Set(T.flatMap((x) => (x === w ? two : [x])))].filter((x, _, a) => !STOP.has(x) || a.every((y) => STOP.has(y))); two.forEach((x) => alt.set(x, [x])); } return did; };
  if (T.length === 1 && T[0].length > 6 && !(await rd.look("t" + keyOf(T[0]))).length && !(await rd.look("a" + keyOf(T[0]))).length) await apart([T[0]]);
  if (T.length > 1) {
    const P = []; for (let i = 0; i + 1 < T.length; i++) P.push([T[i], T[i + 1], T[i], T[i + 1]]); if (T.length > 2) P.push([T[0], T.at(-1), T[0], T.at(-1)]);
    await look(P.slice(0, 5));
    if (best() < Math.min(P.length, 5) && T.length <= 5) {
      // something doesn't fit: which words exist, and what could the others be?
      let bad = T.filter((w) => !ok.has(w));
      if (await apart(bad.length ? bad : T)) { const Q = []; for (let i = 0; i + 1 < T.length; i++) Q.push([T[i], T[i + 1], T[i], T[i + 1]]); if (T.length > 2) Q.push([T[0], T.at(-1), T[0], T.at(-1)]); await look(Q.filter((a) => !P.some((b) => b[0] === a[0] && b[1] === a[1])).slice(0, 5)); bad = T.filter((w) => !ok.has(w)); }
      if (bad.length || best() < 2 && T.length > 2) await Promise.all((bad.length ? bad : T).slice(0, 4).map(async (w) => { const s = await spell(w), self = s.find((x) => x[0] === w), more = s.filter((x) => x[0] !== w && (!self || x[2] > self[2] + 3 || !ok.has(w))).map((x) => x[0]); alt.set(w, self || !more.length ? [w, ...more.slice(0, 2)] : more.slice(0, 3)); }));
      const N = []; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) for (const a of alt.get(T[i])) for (const b of alt.get(T[j])) if (a !== b && !(a === T[i] && b === T[j] && P.some((p) => p[0] === a && p[1] === b))) N.push([a, b, T[i], T[j], alt.get(T[i]).indexOf(a) + alt.get(T[j]).indexOf(b) + (j - i > 1 ? 0.5 : 0)]);
      await look(N.sort((a, b) => a[4] - b[4]).slice(0, 6));
    }
  } else if (T.length) alt.set(T[0], [...new Set([T[0], ...(await spell(T[0])).slice(0, 2).map((x) => x[0])])]);
  const out = new Map();
  /** how well an album answers the question, by the best of its titles; that pressing is the one shown */
  const fit = (al) => {
    let top = null; const n = al[5].length, m = main(al), said = new Set();
    for (const p of [m, ...al[5].filter((x) => x.length > 5)]) {
      const ti = p[5] || al[0], ar = p[6] || al[1], id = ti + "|" + ar; if (said.has(id)) continue; said.add(id); if (said.size > 25) break;
      const W = new Set(words(ti + " " + ar)), tw = tokens(ti, 12), used = new Set(); let c = 0;
      for (const w of T) { const l = alt.get(w), i = l.findIndex((x) => W.has(x)); if (i >= 0) { c += l[i] !== w ? 0.9 : 1; used.add(l[i]); } }
      const f = Math.round(100 * c / T.length), sc = f - 14 * tw.filter((x) => !used.has(x)).length / Math.max(1, tw.length) + 3.5 * Math.log2(1 + n); if (!top || sc > top[0]) top = [sc, p, f];
    }
    const r = row(al, top[1]), k = r.master_id || "r" + r.id, o = out.get(k); r.fit = top[2]; if (!o || o[0] < top[0]) out.set(k, [top[0], r]);
  };
  if (words(q).length > 1 && T.length < 5) (await rd.look("t" + keyOf(q))).slice(0, 2).forEach((x) => { const [a, b] = x.split(".").map(Number), k = a.toString(36) + "." + b.toString(36), o = hits.get(k) || { n: 0, i: 0 }; o.n += 2; hits.set(k, o); });
  const top = [...hits].sort((a, b) => b[1].n - a[1].n || a[1].i - b[1].i).slice(0, 14), shards = new Set();
  await Promise.all(top.filter(([r]) => { const s = r.split(".")[0]; if (shards.has(s)) return true; if (shards.size >= 6) return false; shards.add(s); return true; }).map(async ([ref]) => {
    const [s, i] = ref.split(".").map((x) => parseInt(x, 36)), j = await rd.shard(s); for (const k in j) for (const al of j[k]) if (al[5][0][0] === i) return fit(al);
  }));
  const done = () => [...out.values()].sort((a, b) => b[0] - a[0]).slice(0, 12).map((x) => x[1]), l = done();
  if (l.length && l[0].fit >= 90) return l;
  // one word, words glued or split by the camera, catalogue numbers: the exact doors
  const extra = [], say = T.map((w) => alt.get(w)[0]).join(" ");
  if (/\d/.test(q) && T.length <= 4 && catKey(q).length >= 3) extra.push(...await byIds(rd, (await rd.look("c" + catKey(q))).slice(0, 5)).catch(() => []));
  for (const x of new Set(T.length === 1 ? alt.get(T[0]) : [q, say])) { if (extra.length || open++ > 1) break; extra.push(...await search({ q: x }, t, ctx).catch(() => [])); }
  extra.forEach((r) => { r.fit ??= 80; const k = r.master_id || "r" + r.id; if (!out.has(k)) out.set(k, [r.fit + 3.5 * Math.log2(1 + (r.n || 1)) - extra.indexOf(r), r]); });
  return done();
}
/** every pressing of the album this record belongs to */
async function editions(id, t, ctx) {
  if (id > t.mx) return null; const b = await range(t.ids + id * 2, t.ids + id * 2 + 2), sh = b[0] + b[1] * 256; if (!sh) return null; const j = await reader(t, ctx).shard(sh - 1);
  for (const k in j) for (const al of j[k]) if (al[5].some((p) => p[0] === id)) return al[5].map((p) => row(al, p)); return null;
}

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), origin = req.headers.get("Origin") || "", ip = req.headers.get("CF-Connecting-IP") || "";
    const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
    const json = (b, status = 200, extra = {}) => new Response(typeof b === "string" ? b : JSON.stringify(b), { status, headers: { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff", ...cors, ...extra } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin && !ORIGINS.includes(origin)) return json({ error: "origin" }, 403);
    if (u.pathname === "/" && req.method === "GET") return json({ ok: true, discogs: true, ai: !!env.AI });

    if (u.pathname === "/ai" && req.method === "POST") {
      if (!env.AI) return json({ error: "off" }, 503);
      if (!origin) return json({ error: "origin" }, 403);
      if (tooMany(ip, "a", 20, 60e3) || tooMany(ip, "A", 90, 864e5)) return json({ error: "busy" }, 429);
      let b; try { b = await req.json(); } catch { return json({ error: "body" }, 400); }
      const image = typeof b.image === "string" ? b.image : "";
      if (image.length < 500 || image.length > 1.5e6 || !/^[A-Za-z0-9+/]+=*$/.test(image)) return json({ error: "image" }, 400);
      let why = "";
      for (const model of MODELS) {
        try {
          const r = await env.AI.run(model, { max_tokens: 220, temperature: 0, messages: [{ role: "user", content: [{ type: "text", text: PROMPT }, { type: "image_url", image_url: { url: "data:image/jpeg;base64," + image } }] }] });
          let a = r && (r.response ?? r.choices?.[0]?.message?.content); if (a == null) continue;
          if (typeof a === "string") a = JSON.parse(a.slice(a.indexOf("{"), a.lastIndexOf("}") + 1));
          const o = { artist: s(a.artist), title: s(a.title), label: s(a.label), catno: s(a.catno, 40), barcode: s(a.barcode, 40).replace(/\D/g, ""), year: s(a.year, 4), confidence: Math.max(0, Math.min(1, +a.confidence || 0)) };
          return json(o);
        } catch (e) { why = String((e && e.message) || e).slice(0, 160); console.log(model, why); }
      }
      return json({ error: /quota|allocation|neurons|limit/i.test(why) ? "busy" : "model" }, /quota|allocation|neurons|limit/i.test(why) ? 429 : 502);
    }

    if (req.method !== "GET") return json({ error: "method" }, 405);
    ctx = budget(ctx);
    if (tooMany(ip, "d", 120, 60e3)) return json({ error: "busy" }, 429, { "Retry-After": "20" });
    try {
      const old = { "Cache-Control": "public, max-age=3600" }; if (/^\/(s|f|[rem]\/\d+)$/.test(u.pathname)) await edition();
      if (u.pathname === "/s") {
        const p = {}; for (const k of ["q", "barcode", "catno", "artist", "release_title"]) { const v = s(u.searchParams.get(k) || ""); if (v) p[k] = v; }
        if (!Object.keys(p).length) return json({ error: "query" }, 400);
        return json({ results: await search(p, await open(ctx), ctx) }, 200, old);
      }
      if (u.pathname === "/f") { const q = s(u.searchParams.get("q") || "", 90); if (!q) return json({ error: "query" }, 400); const [t, w] = await Promise.all([open(ctx), openWords(ctx)]); return json({ results: await forgiving(q, t, w, ctx) }, 200, old); }
      if (/^\/e\/\d{1,9}$/.test(u.pathname)) { const r = await editions(+u.pathname.slice(3), await open(ctx), ctx); return r ? json({ results: r }, 200, old) : json({ error: "none" }, 404); }
      if (/^\/m\/\d{1,9}$/.test(u.pathname)) { const rd = reader(await open(ctx), ctx), r = await byIds(rd, (await rd.look("m" + +u.pathname.slice(3))).slice(0, 4)); return r.length ? json({ results: r.sort((a, b) => b.n - a.n) }, 200, old) : json({ error: "none" }, 404); }
      if (/^\/r\/\d{1,9}$/.test(u.pathname)) { const r = await release(+u.pathname.slice(3), await open(ctx), ctx); return r ? json(r, 200, old) : json({ error: "none" }, 404); }
    } catch (e) { console.log(String((e && e.stack) || e)); return json({ error: "net" }, 502); }
    return json({ error: "path" }, 404);
  },
};
