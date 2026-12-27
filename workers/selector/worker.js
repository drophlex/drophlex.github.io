/* Polaris Selector · server (Cloudflare Worker "selector")
   GET  /s?barcode=|catno=|artist=&release_title=|q=…   search the Polaris vinyl catalogue
   GET  /r/123                   one record (tracklist)
   POST /ai {image}              name the record in a photo (Workers AI, free daily quota)
   GET  /                        what is switched on
   The catalogue is one file built from the Discogs monthly data dump (CC0), read by ranges. See catalog/build.py.
   Binding: AI. */
const FILE = "https://github.com/drophlex/drophlex.github.io/releases/download/selector-catalog/catalog.bin";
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
let direct = null, table = null;
/** GitHub answers with a signed address that lasts a while: keep it */
async function range(from, to) {
  for (let i = 0; i < 3; i++) {
    if (!direct || Date.now() > direct.until) {
      const r = await fetch(FILE, { redirect: "manual" }), l = r.headers.get("Location"); if (!l) throw new Error("catalog " + r.status);
      direct = { url: l, until: Date.now() + 240e3 };
    }
    const r = await fetch(direct.url, { headers: { Range: `bytes=${from}-${to - 1}` } });
    if (r.status === 206) return new Uint8Array(await r.arrayBuffer());
    direct = null; try { await r.body?.cancel(); } catch {}
  }
  throw new Error("catalog");
}
/** the same bytes asked twice come from Cloudflare's cache */
async function cached(name, make, ctx) {
  const k = new Request("https://selector.cache/v2/" + name), c = await caches.default.match(k); if (c) return new Uint8Array(await c.arrayBuffer());
  const b = await make(); ctx.waitUntil(caches.default.put(k, new Response(b, { headers: { "Cache-Control": "public, max-age=604800" } }))); return b;
}
async function open(ctx) {
  if (table && Date.now() - table.at < 36e5) return table;
  const h = await cached("head" + Math.floor(Date.now() / 864e5), async () => { const a = await range(0, 24), d = new DataView(a.buffer); if (String.fromCharCode(...a.slice(0, 8)) !== "PSLCAT02") throw new Error("catalog"); return range(0, 24 + 8 * (d.getUint32(8, true) + 1) + 8 * (d.getUint32(12, true) + 1)); }, ctx);
  const d = new DataView(h.buffer), nS = d.getUint32(8, true), nI = d.getUint32(12, true), mx = d.getUint32(16, true);
  return (table = { at: Date.now(), nS, nI, mx, S: new Float64Array(h.buffer, 24, nS + 1), I: new Float64Array(h.buffer, 24 + 8 * (nS + 1), nI + 1), ids: 24 + 8 * (nS + 1) + 8 * (nI + 1) });
}
const gunzip = async (b) => JSON.parse(await new Response(new Response(b).body.pipeThrough(new DecompressionStream("gzip"))).text());
/** one request's view of the catalogue: every block is read once */
function reader(t, ctx) {
  const mem = new Map(), get = (k, off, n) => { const id = k + n; if (!mem.has(id)) { const a = off[n], b = off[n + 1]; mem.set(id, b > a ? cached(`${t.S[0]}.${t.I[t.nI]}/${id}`, () => range(a, b), ctx).then(gunzip) : Promise.resolve({})); } return mem.get(id); };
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
  return { id: p[0], title: al[1] + " - " + al[0], year: p[1] ? String(p[1]) : "", country: p[2], label: p[3] ? [p[3]] : [], catno: p[4], format: ["Vinyl"], master_id: al[4], style: al[2] ? al[2].split(", ") : [], genre: [], thumb: "", cover_image: "", barcode: bar ? [bar] : [], n: al[5].length };
}
/** the pressing people mean: the oldest one with a year and a catalogue number */
const main = (al) => al[5].find((p) => p[1] && p[4]) || al[5][0];
async function byIds(rd, list, bar) {
  const out = await Promise.all(list.slice(0, 16).map(async (x) => { const [sh, id] = x.split(".").map(Number), j = await rd.shard(sh); for (const k in j) for (const al of j[k]) { const p = al[5].find((q) => q[0] === id); if (p) return row(al, p, bar); } return null; }));
  return out.filter(Boolean);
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
  for (const k in j) for (const al of j[k]) { const p = al[5].find((q) => q[0] === id); if (p) return { id, title: al[0], artists: [{ name: al[1] }], year: p[1], country: p[2], labels: [{ name: p[3], catno: p[4] }], styles: al[2] ? al[2].split(", ") : [], tracklist: al[3] ? al[3].split(/\u001f/).map((x) => { const [position, title] = x.split(/\u001e/); return { position, title, type_: "track" }; }) : [], identifiers: [], images: [] }; }
  return null;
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
    if (tooMany(ip, "d", 120, 60e3)) return json({ error: "busy" }, 429, { "Retry-After": "20" });
    try {
      const old = { "Cache-Control": "public, max-age=3600" };
      if (u.pathname === "/s") {
        const p = {}; for (const k of ["q", "barcode", "catno", "artist", "release_title"]) { const v = s(u.searchParams.get(k) || ""); if (v) p[k] = v; }
        if (!Object.keys(p).length) return json({ error: "query" }, 400);
        return json({ results: await search(p, await open(ctx), ctx) }, 200, old);
      }
      if (/^\/r\/\d{1,9}$/.test(u.pathname)) { const r = await release(+u.pathname.slice(3), await open(ctx), ctx); return r ? json(r, 200, old) : json({ error: "none" }, 404); }
    } catch (e) { console.log(String((e && e.stack) || e)); return json({ error: "net" }, 502); }
    return json({ error: "path" }, 404);
  },
};
