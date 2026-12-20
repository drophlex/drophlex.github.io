/* Polaris Selector · AI cover reader (Cloudflare Worker)
   The app sends one photo of a sleeve or a centre label; a vision model names the record.
   The app then confirms the answer against Discogs, so a wrong guess never becomes a wrong pressing.
   Secrets (wrangler secret put): ANTHROPIC_API_KEY. Optional KV binding LIMITS for per-device daily limits. */

const MODEL = "claude-haiku-5-5";
const DAILY = 40;            // photos per device per day: plenty for a DJ, too few for abuse
const MAX_B64 = 2_000_000;   // ~1.5 MB of JPEG
const ORIGINS = ["https://polarissoundlab.com", "https://www.polarissoundlab.com", "https://drophlex.github.io", "capacitor://localhost", "https://localhost", "http://localhost"];

const PROMPT = `You are looking at a photo of a vinyl record: its front cover, its back cover, or the paper label in the centre of the disc.
Name the release. Read every word you can see (big type, small print, spine, label, stickers) and use what you know about records.
Answer with JSON only, no prose:
{"artist": "", "title": "", "label": "", "catno": "", "barcode": "", "year": "", "confidence": 0.0}
Rules: catno is the catalogue number exactly as printed (e.g. "NFC 37163"); barcode only if you can read every digit;
leave a field empty when you are not sure of it; never guess a catalogue number or a barcode; confidence from 0 to 1.`;

const cors = (origin) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
});
const json = (body, status, origin) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors(origin) } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
    if (req.method !== "POST") return json({ error: "method" }, 405, origin);
    if (origin && !ORIGINS.includes(origin)) return json({ error: "origin" }, 403, origin);

    let body; try { body = await req.json(); } catch { return json({ error: "body" }, 400, origin); }
    const image = String(body.image || ""), device = String(body.device || "").slice(0, 40);
    if (!image || image.length > MAX_B64 || !/^[A-Za-z0-9+/=]+$/.test(image.slice(0, 200))) return json({ error: "image" }, 400, origin);
    if (body.app !== "selector" || !device) return json({ error: "client" }, 400, origin);

    // per-device daily limit (KV when bound)
    if (env.LIMITS) {
      const key = `d:${new Date().toISOString().slice(0, 10)}:${device}`, n = +(await env.LIMITS.get(key)) || 0;
      if (n >= DAILY) return json({ error: "limit" }, 429, origin);
      await env.LIMITS.put(key, String(n + 1), { expirationTtl: 60 * 60 * 26 });
    }

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL, max_tokens: 300,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
          { type: "text", text: PROMPT },
        ] }],
      }),
    });
    if (r.status === 429 || r.status === 529) return json({ error: "busy" }, 429, origin);
    if (!r.ok) return json({ error: "model" }, 502, origin);
    const out = await r.json(), text = (out.content || []).map((c) => c.text || "").join("");
    let j = {}; try { j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { return json({}, 200, origin); }
    const s = (v) => String(v ?? "").trim().slice(0, 120);
    const res = { artist: s(j.artist), title: s(j.title), label: s(j.label), catno: s(j.catno), barcode: s(j.barcode).replace(/\D/g, ""), year: s(j.year), confidence: Math.max(0, Math.min(1, +j.confidence || 0)) };
    if (res.confidence < 0.35) { res.catno = ""; res.barcode = ""; }
    return json(res, 200, origin);
  },
};
