/* Polaris Selector · server (Cloudflare Worker "selector")
   GET  /s?barcode=|catno=|q=…   search Discogs with the app's own key, which never leaves this server
   GET  /r/123                   one release (tracklist, images)
   GET  /c/user?page=1           a public collection, 100 at a time
   POST /ai {image}              name the record in a photo (Workers AI, free daily quota)
   GET  /                        what is switched on
   Secret: DISCOGS_AUTH (a personal token, or "key=…, secret=…"). Binding: AI. */
const ORIGINS = ["https://polarissoundlab.com", "https://www.polarissoundlab.com", "https://drophlex.github.io", "capacitor://localhost", "https://localhost"];
const DG = "https://api.discogs.com", UA = "PolarisSelector/3.8 +https://polarissoundlab.com/selector";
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

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), origin = req.headers.get("Origin") || "", ip = req.headers.get("CF-Connecting-IP") || "";
    const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
    const json = (b, status = 200, extra = {}) => new Response(typeof b === "string" ? b : JSON.stringify(b), { status, headers: { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff", ...cors, ...extra } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (origin && !ORIGINS.includes(origin)) return json({ error: "origin" }, 403);
    if (u.pathname === "/" && req.method === "GET") return json({ ok: true, discogs: !!env.DISCOGS_AUTH, ai: !!env.AI });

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
    let path = "", ttl = 21600; // Discogs asks that nothing be kept longer than six hours
    if (u.pathname === "/s") {
      const p = new URLSearchParams();
      for (const k of ["q", "barcode", "catno", "artist", "release_title", "format"]) { const v = s(u.searchParams.get(k)); if (v) p.set(k, v); }
      if (![...p.keys()].some((k) => k !== "format")) return json({ error: "query" }, 400);
      p.set("type", "release"); p.set("per_page", String(Math.min(25, Math.max(1, +u.searchParams.get("per_page") || 12))));
      p.sort(); path = "/database/search?" + p;
    } else if (/^\/r\/\d{1,10}$/.test(u.pathname)) path = "/releases/" + u.pathname.slice(3);
    else if (/^\/c\/[\w.%-]{1,80}$/.test(u.pathname)) {
      let name; try { name = decodeURIComponent(u.pathname.slice(3)); } catch { return json({ error: "query" }, 400); }
      if (!/^[\w.-]+$/.test(name)) return json({ error: "query" }, 400);
      ttl = 0; path = `/users/${encodeURIComponent(name)}/collection/folders/0/releases?per_page=100&sort=added&sort_order=desc&page=${Math.max(1, Math.min(500, parseInt(u.searchParams.get("page")) || 1))}`;
    } else return json({ error: "path" }, 404);

    if (!env.DISCOGS_AUTH) return json({ error: "off" }, 503);
    const key = new Request("https://selector.cache" + path), cache = caches.default;
    if (ttl) { const c = await cache.match(key); if (c) return json(await c.text(), 200, { "X-Cache": "hit" }); }
    if (tooMany(ip, "d", 45, 60e3)) return json({ error: "busy" }, 429, { "Retry-After": "20" });
    const r = await fetch(DG + path, { headers: { "User-Agent": UA, Authorization: "Discogs " + env.DISCOGS_AUTH.trim().replace(/^(?=[^=]+$)/, "token="), Accept: "application/vnd.discogs.v2.discogs+json" } }).catch(() => null);
    if (!r) return json({ error: "net" }, 502);
    if (r.status === 429) return json({ error: "busy" }, 429, { "Retry-After": "20" });
    if (r.status === 404) return json({ error: "none" }, 404);
    if (r.status === 401 || r.status === 403) return json({ error: ttl ? "auth" : "private" }, ttl ? 502 : 403);
    if (!r.ok) return json({ error: "net" }, 502);
    const body = await r.text();
    if (ttl) ctx.waitUntil(cache.put(key, new Response(body, { headers: { "Cache-Control": "public, max-age=" + ttl } })));
    return json(body, 200, { "X-Cache": "miss" });
  },
};
