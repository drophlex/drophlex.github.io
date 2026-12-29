/* Polaris Selector · reader
   Turns what the camera read (lines of text with their size, barcodes) into what a record shop would ask:
   the barcode, the catalogue number, and the big words (artist, title). Then it weighs every candidate
   the archives give back against that evidence, and says how sure it is. Pure logic: no camera, no network. */
(() => {
  "use strict";
  const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øßæœłđ]/g, (c) => ({ ø: "o", ß: "ss", æ: "ae", œ: "oe", ł: "l", đ: "d" })[c]).normalize("NFC");
  // letters of any alphabet count: 坂本龍一 is a name, not an empty string
  const squash = (s) => fold(s).replace(/[^\p{L}\p{N}]/gu, "");
  const words = (s) => fold(s).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);

  // words printed on almost every sleeve or label: never the name of the record
  const STOP = new Set(("the a an of and or y el la los las de del en un una le les et du des der die das und il lo e o " +
    "lp lps ep cd vinyl vinilo disco record records stereo mono side lado rpm speed track tracks vol volume " +
    "made in printed germany usa uk eu holland mexico japan france italy england canada inc ltd corp co " +
    "all rights reserved unauthorized copying lending public performance broadcasting prohibited " +
    "manufactured distributed marketed by under license licence www com net org http https " +
    "produced producer arranged recorded mixed mastered remastered edition limited deluxe super " +
    "featuring feat ft includes including original new sealed bonus").split(" "));
  // record labels printed big on a centre label: useful, but not the artist or the title
  const LABELS = new Set(("columbia epic rca victor capitol atlantic warner bros mca polydor philips emi parlophone decca mercury a&m elektra " +
    "asylum island virgin chrysalis arista motown tamla sire geffen cbs apple harvest vertigo reprise atco casablanca salsoul prelude " +
    "rhino legacy sony bmg universal peerless orfeon musart riverside impulse verve blue note prestige stax ze factory mute warp rephlex " +
    "tommy boy def jam jive profile zyx ariola telefunken metronome odeon pathe barclay vogue cbs/sony rca/victor").split(" "));
  // not catalogue numbers, even if they look like one
  const NOT_CAT = /^(LP|LPS|EP|CD|DJ|RPM|SIDE|LADO|TRACK|VOL|NO|NR|MONO|STEREO|PART|DISC|DISCO|TIME|TEL|FAX|PO|BOX|ISBN|ISRC|LC|GEMA|BIEM|SACEM|SGAE|JASRAC|STIM|MCPS|SADAIC|SACM|ZAIKS|AMCOS|APRA|MADE|IN|PH|AA|BB)$/;

  /** one canonical form of a catalogue number: what Discogs users type, without spaces or dashes */
  const catKey = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  /** catalogue-number candidates in a block of text, best first */
  function catalogue(lines) {
    const out = new Map();
    const add = (raw, w) => {
      const c = raw.replace(/\s+/g, " ").trim(), k = catKey(c);
      if (k.length < 4 || k.length > 16) return;
      const digits = k.replace(/\D/g, "").length; if (digits < 2 || digits === k.length && (digits < 5 || digits > 12)) return;
      if (/^(19|20)\d\d$/.test(k)) return; // a year
      if (/^\d{1,3}(G|GR|GRAM|CM|IN|RPM|LP|LPS|CD|CDS|MIN|KHZ|HZ|DB|BIT|TH|ST|ND|RD)$/.test(k)) return; // 180G, 33RPM, 2LP…
      const lead = c.match(/^[A-Z]+/); if (lead && NOT_CAT.test(lead[0]) && !/\d[A-Z]/.test(k)) return;
      if (/^[ABCP][\s.-]?(\d{1,2}|(19|20)\d\d)$/.test(c)) return; // side A1, (C) 1981
      const o = out.get(k); if (!o || o.w < w) out.set(k, { text: c, key: k, w });
    };
    for (const l of lines) {
      const raw = String(l.text || "").toUpperCase().replace(/[|•·,;()[\]{}"“”]/g, " ");
      // letters the camera reads inside numbers: 1O34 → 1034, 6360 O11 → 6360 011, 12I4 → 1214
      const s = raw.replace(/(?<=\d)[OQD](?=\d)|(?<=\d[\s.-])[OQ](?=\d)|(?<=\d)[OQ](?=[\s.-]?\d)/g, "0").replace(/(?<=\d)[IL](?=\d)/g, "1");
      const base = 1 + Math.min(1, (l.h || 0) * 12); // a little more trust for bigger print
      // letters + digits, with or without a gap: NFC 37163, ST-2108, SMLP 1234, BMGCAT462BOX, R1 643817, 6.23456
      for (const m of s.matchAll(/\b([A-Z]{1,7}[\s.-]?\d[\d\s.-]{1,9}\d(?:[\s.-]?[A-Z]{1,4})?|[A-Z]{2,7}\d{2,7}[A-Z]{1,4}|[A-Z]\d[\s.-]?\d{4,7}|\d{1,3}[.-]\d{3,7}(?:[.-]\d{1,3})?)\b/g))
        add(m[1], base + (/[\s-]/.test(m[1]) ? 0.3 : 0));
      // long numbers on their own (Sony, BMG, Warner reissues): 88725470451, 0602445678
      for (const m of s.matchAll(/\b(\d{8,12})\b/g)) add(m[1], base * 0.6);
    }
    // numbers with an unusual shape: a short line of its own ("1C 064-400 002", "ATM 31", "7220", "SP45-024"). Searched too, but never enough on their own
    const weak = new Map();
    for (const l of lines) {
      const s = String(l.text || "").toUpperCase().normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/[\u2010-\u2015\u2212]/g, "-").trim();
      for (let part of s.split(/\s{3,}|[|•·;,()[\]]|\s[-–]\s/)) {
        part = part.replace(/^(?:CAT(?:ALOG(?:UE)?)?|ORDER|REF|N[O0UÚ]M?|NR|Nº|N°|LC)[.:#\s]*(?:N[O0]|NR)?[.:#\s]+(?=[A-Z]*[\s.-]?\d)/, "").replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, "");
        if (!/^[A-Z0-9][A-Z0-9 ./-]{1,19}$/.test(part)) continue;
        const k = catKey(part), dg = (k.match(/\d/g) || []).length, w = part.split(/[ ./-]+/); if (k.length < 3 || k.length > 16 || !dg || out.has(k) || w.length > 5) continue;
        if (/^(19|20)\d\d$|^(33|45|78)(13|RPM|TOURS|UPM|GIRI)?$|^\d{1,2}[:.]\d\d$/.test(k) || /^\d{1,2}[:.]\d\d$/.test(part)) continue; // a year, a speed, a length
        if (/^\d{1,3}(G|GR|GRAM|CM|IN|RPM|LP|LPS|CD|CDS|MIN|KHZ|HZ|DB|BIT|TH|ST|ND|RD)$/.test(k) || /^(SIDE|LADO|CARA|FACE|SEITE|PART|VOL|TRACK|DISC|DISCO|DISK|RECORD|LP|TIME|BPM|MADE|IN|PART[EI]?)[ .]?[A-D\d]{1,3}$/.test(part)) continue;
        if (dg === k.length ? k.length < 3 || w.some((x) => x.length === 4 && /^(19|20)/.test(x)) && k.length < 6 : false) continue;
        if (w.some((x) => /^[A-Z]{6,}$/.test(x) && x.length > k.length * 0.6)) continue; // a word with a number after it: a title, not a code
        if (/^[A-D]\d$/.test(k)) continue;
        if (/^\s*[A-D]?\d{1,2}\s*[.)]\s*\D/.test(part) && dg <= 2) continue; // "5. ROCK": a track
        if (dg < 2 && (w.length > 2 || w.some((x) => /^[A-Z]{5,}$/.test(x)))) continue; // words with a loose digit: "MADE 4 YOU"
        const v = 0.5 + (dg === k.length ? 0 : 0.3) + (/[ .-]/.test(part) ? 0.1 : 0) + Math.min(0.2, dg * 0.04) - (w.length > 3 ? 0.1 : 0);
        const o = weak.get(k); if (!o || o.w < v) weak.set(k, { text: part, key: k, w: v, weak: true });
      }
    }
    const sure = [...out.values()].sort((a, b) => b.w - a.w).slice(0, 4);
    return [...sure, ...[...weak.values()].filter((x) => !sure.some((y) => y.key.includes(x.key))).sort((a, b) => b.w - a.w).slice(0, 4)];
  }

  /** the big words: lines sorted by print size, without legal text, track lists or numbers */
  function headline(lines, cats = []) {
    const rows = [], ck = new Set(cats.filter((c) => !c.weak).map((c) => c.key));
    for (const l of lines) {
      const t = String(l.text || "").replace(/\s+/g, " ").trim(); if (!t) continue;
      const ws = words(t), real = ws.filter((w) => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
      if (!real.length && !((l.h || 0) >= 0.05 && /\p{L}{2,}/u.test(t) && t.length <= 24)) continue; // "Vol 4", "II" in big print is a title
      if (real.length && !real.some((w) => w.length >= 3) && !((l.h || 0) >= 0.08)) continue; // "i Su": misread artwork, not words
      if (t.length > 48 && (l.h || 0) < 0.05) continue; // fine print
      if (/©|℗|\(c\)|\(p\)|www\.|\.com|rights reserved|manufactured|distributed|made in /i.test(t)) continue;
      if (/^\s*[a-d]?\d{1,2}[.)]\s/i.test(t)) continue; // "1. Wheels Of Confusion" – a track list
      if ((l.conf ?? 1) < 0.3) continue;
      if (ck.has(catKey(t))) continue; // the catalogue number has its own search
      rows.push({ text: t, h: l.h || 0, y: l.y || 0, n: real.length, label: LABELS.has(fold(t).trim()) || ws.length <= 3 && ws.every((w) => LABELS.has(w) || w === "records") });
    }
    rows.sort((a, b) => (a.label - b.label) || b.h - a.h || a.y - b.y);
    // print size groups: the artist and the title are usually the two biggest, often far bigger than the rest
    const top = rows.slice(0, 4), out = [];
    for (const r of top) { if (r.label) continue; if (out.length && r.h < top[0].h * 0.35) break; if (!out.some((o) => squash(o.text) === squash(r.text))) out.push(r); }
    const res = out.slice(0, 3), lab = rows.find((r) => r.label); if (lab) res.label = lab.text;
    return res;
  }

  /** everything worth searching, from one reading */
  function evidence(lines, codes = []) {
    const all = (lines || []).filter((l) => l && l.text);
    const cats = catalogue(all);
    // a label's name printed in front of the number (VERTIGO 6360 011): the number alone is what the archive files
    for (const c of [...cats]) { const lw = c.text.match(/^([A-Z&]+)[\s.-]+(?=\d)/); if (lw && LABELS.has(fold(lw[1]))) { const t = c.text.slice(lw[0].length), k = catKey(t); if (k.length >= 4 && !cats.some((x) => x.key === k)) cats.push({ text: t, key: k, w: c.w + 0.1, weak: c.weak }); } }
    cats.sort((a, b) => b.w - a.w);
    const big = headline(all, cats);
    const text = fold(all.map((l) => l.text).join(" ")), toks = new Set(words(text).filter((w) => w.length > 1 && !STOP.has(w)));
    const sig = [...codes].sort().join(",") + "|" + cats.map((c) => c.key).join(",") + "|" + big.map((b) => squash(b.text)).join(",");
    return { codes: [...new Set(codes)], cats, big, label: big.label || "", text, toks, sig, empty: !codes.length && !cats.length && !big.length };
  }

  /** the searches to run, most precise first (Discogs query strings) */
  function plan(ev) {
    // many records share a number: the big words of the sleeve tell the archive whose drawer to open first (they only order, they never discard)
    const q = [], near1 = ev.big.slice(0, 3).map((x) => x.text.replace(/[|&?#]/g, " ").trim().slice(0, 40)).filter(Boolean).join("|"), hint = near1 ? `&hint=${encodeURIComponent(near1)}` : "";
    for (const c of [...ev.cats.filter((x) => !x.weak).slice(0, 2), ...ev.cats.filter((x) => x.weak).slice(0, 3)]) {
      q.push({ kind: "cat", qs: `catno=${encodeURIComponent(c.text)}` + hint }); if (c.text !== c.key) q.push({ kind: "cat", qs: `catno=${encodeURIComponent(c.key)}` + hint });
      // the camera's usual slips inside the number part: O→0, I/L→1, S→5, B→8 (letters before the first digit stay letters)
      const m = c.text.match(/^([A-Z]*[\s.-]?)(.*)$/), fixd = m ? m[1] + m[2].replace(/[OQD]/g, "0").replace(/[IL|]/g, "1").replace(/S/g, "5").replace(/B/g, "8") : c.text;
      if (fixd !== c.text) q.push({ kind: "cat", qs: `catno=${encodeURIComponent(fixd)}` + hint });
      // a label's name printed in front of the number: VERTIGO 6360 011 → 6360 011
      const lw = c.text.match(/^([A-Z&]+)[\s.-]+(?=\d)/); if (lw && LABELS.has(fold(lw[1]))) q.push({ kind: "cat", qs: `catno=${encodeURIComponent(c.text.slice(lw[0].length))}` + hint });
    }
    const b = ev.big.map((x) => x.text.replace(/[^\p{L}\p{N}'&.\s-]/gu, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
    if (b.length >= 2) {
      q.push({ kind: "text", qs: `artist=${encodeURIComponent(b[0])}&release_title=${encodeURIComponent(b[1])}` });
      q.push({ kind: "text", qs: `artist=${encodeURIComponent(b[1])}&release_title=${encodeURIComponent(b[0])}` });
      q.push({ kind: "text", qs: `q=${encodeURIComponent(b.slice(0, 2).join(" "))}` });
    } else if (b.length) q.push({ kind: "text", qs: `q=${encodeURIComponent(b[0])}` + (ev.label ? `&label=${encodeURIComponent(ev.label)}` : "") });
    const seen = new Set(); return q.filter((x) => !seen.has(x.qs) && seen.add(x.qs)).slice(0, 10);
  }

  /** a word misread by a letter or two (Drukqs → Drukos, Discovery → Dlscovery) */
  function near(w, list) {
    if (w.length < 5) return false; const max = w.length < 8 ? 1 : 2;
    for (const x of list) { if (x.length < 4 || Math.abs(x.length - w.length) > max) continue;
      let p = Array.from({ length: x.length + 1 }, (_, i) => i); for (let i = 1; i <= w.length; i++) { const c = [i]; for (let j = 1; j <= x.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (w[i - 1] !== x[j - 1])); p = c; }
      if (p[x.length] <= max) return true; }
    return false;
  }

  /** how well a candidate fits the evidence: 0…100 and why */
  function weigh(c, ev, coverSim) {
    const why = []; let s = 0;
    const codes = (c.codes || []).map(String);
    if (ev.codes.length && codes.some((x) => ev.codes.includes(x))) { s += 100; why.push("code"); }
    // a pressing can carry several catalogue numbers ("R1 643817, BMGCAT462BOX")
    const cks = String(c.catno || "").split(/[,;/]|\s+&\s+/).map(catKey).filter((k) => k.length >= 3);
    if (cks.some((ck) => ev.cats.some((x) => !x.weak && x.key === ck))) { s += 60; why.push("cat"); }
    else if (cks.some((ck) => ev.cats.some((x) => x.weak && x.key === ck))) { s += 34; why.push("catw"); } // a plain number is shared by many records: it needs the words too
    else if (cks.some((ck) => ck.length >= 5 && ev.cats.some((x) => !x.weak && x.key.length >= 5 && (x.key.includes(ck) || ck.includes(x.key))))) { s += 25; why.push("cat~"); }
    const ct = [...new Set(words(`${c.artist} ${c.title}`).filter((w) => w.length > 1 && !STOP.has(w)))];
    if (ct.length && ev.toks.size) {
      const hit = ct.reduce((n, w) => n + (ev.toks.has(w) || ev.text.includes(w) ? 1 : near(w, ev.toks) ? 0.85 : 0), 0), f1 = hit / ct.length;
      const bt = [...new Set(ev.big.flatMap((b) => words(b.text)).filter((w) => w.length > 1 && !STOP.has(w)))];
      const f2 = bt.length ? bt.reduce((n, w) => n + (ct.includes(w) ? 1 : near(w, ct) ? 0.85 : 0), 0) / bt.length : 0;
      s += 34 * f1 + 18 * f2; if (f1 >= 0.6) why.push("text");
      c._f1 = f1;
    } else c._f1 = 0;
    if (coverSim != null) { s += Math.max(0, Math.min(1, (coverSim - 0.42) / 0.38)) * 34; if (coverSim >= 0.66) why.push("cover"); }
    if (/vinyl|\blp\b|12"|10"|7"/i.test(c.fmt || "")) s += 5;
    if (c.src === "dg") s += 2;
    return { score: Math.round(Math.min(100, s)), why };
  }

  /** albums, not pressings: one row per master, best-fitting pressing first */
  function group(list) {
    const m = new Map();
    for (const c of list) {
      const k = c.master ? "m" + c.master : "t" + squash(c.artist) + "|" + squash(c.title);
      const g = m.get(k); if (!g) { m.set(k, { best: c, n: 1 }); continue; } g.n++;
      // a clearly better fit wins; on a tie, the original pressing (earliest year) is what people mean
      const d = c._s - g.best._s, y = +c.year || 9999, yb = +g.best.year || 9999;
      if (d > 2 || (Math.abs(d) <= 2 && y < yb)) g.best = c;
    }
    return [...m.values()].sort((a, b) => b.best._s - a.best._s).map((g) => Object.assign(g.best, { editions: g.n }));
  }

  /** sure enough to say it without asking? */
  function verdict(ranked, ev) {
    const [a, b] = ranked; if (!a) return { sure: false };
    const gap = a._s - (b ? b._s : 0), why = a._why || [];
    if (why.includes("code") && (!b || !(b._why || []).includes("code") || b.master === a.master)) return { sure: true, how: "code" };
    if (why.includes("cat") && (a._f1 >= 0.5 || why.includes("cover")) && gap >= 12) return { sure: true, how: "cat" };
    if (why.includes("catw") && a._f1 >= 0.75 && gap >= 12) return { sure: true, how: "cat" };
    if (why.includes("cover") && why.includes("text") && a._s >= 70 && gap >= 18) return { sure: true, how: "cover" };
    return { sure: false };
  }

  window.Reader = { fold, squash, words, catKey, catalogue, headline, evidence, plan, weigh, group, verdict, STOP };
})();
