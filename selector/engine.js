/* Polaris Selector · engine: harmonic mixing, set building, scoring, listening (BPM + key), licence.
   Pure functions, no DOM: the app and the tests both use them. */
(function (root) {
  "use strict";
  const E = {};

  // ---------------------------------------------------------------- keys (Camelot)
  const PITCH = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  // Camelot number for each major / minor tonic (pitch class 0..11)
  const CAM_MAJ = [8, 3, 10, 5, 12, 7, 2, 9, 4, 11, 6, 1];
  const CAM_MIN = [5, 12, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10];
  E.camelotOf = (pc, minor) => (minor ? CAM_MIN : CAM_MAJ)[((pc % 12) + 12) % 12] + (minor ? "A" : "B");
  E.keyName = (cam) => {
    const m = /^(\d{1,2})([AB])$/.exec(String(cam || "").toUpperCase()); if (!m) return "";
    const n = +m[1], minor = m[2] === "A", table = minor ? CAM_MIN : CAM_MAJ;
    const pc = table.indexOf(n); return pc < 0 ? "" : PITCH[pc] + (minor ? "m" : "");
  };
  E.parseKey = (s) => {               // "8A", "Am", "A minor", "F#", "Gbm" -> Camelot
    s = String(s || "").trim(); if (!s) return "";
    const c = /^(\d{1,2})\s*([ABab])$/.exec(s); if (c && +c[1] >= 1 && +c[1] <= 12) return +c[1] + c[2].toUpperCase();
    const m = /^([A-Ga-g])\s*([#♯b♭]?)\s*(m|min|minor|-)?\b/.exec(s.replace(/maj(or)?/i, "")); if (!m) return "";
    let pc = PITCH.indexOf(m[1].toUpperCase()); if (m[2] === "#" || m[2] === "♯") pc++; if (m[2] === "b" || m[2] === "♭") pc--;
    return E.camelotOf(pc, !!m[3]);
  };
  /** 0..100: how well key b follows key a (shifted by the pitch fader if it moves the key) */
  E.keyScore = (a, b) => {
    const pa = /^(\d+)([AB])$/.exec(a || ""), pb = /^(\d+)([AB])$/.exec(b || "");
    if (!pa || !pb) return 60;
    const na = +pa[1], nb = +pb[1], d = Math.min((na - nb + 12) % 12, (nb - na + 12) % 12);
    if (pa[2] === pb[2]) return d === 0 ? 100 : d === 1 ? 92 : d === 2 ? 70 : d === 7 ? 62 : 30;   // ±1 = perfect, +2 energy boost
    return d === 0 ? 90 : d === 1 ? 55 : 25;                                                     // relative major/minor
  };
  /** a semitone shift moves the Camelot number by 7 */
  E.shiftKey = (cam, semis) => {
    const p = /^(\d+)([AB])$/.exec(cam || ""); if (!p || !semis) return cam || "";
    return ((((+p[1] - 1 + 7 * semis) % 12) + 12) % 12 + 1) + p[2];
  };

  // ---------------------------------------------------------------- tempo
  /** best pitch-fader % (within ±range) to bring bpm b to a, trying half/double time */
  E.pitchFor = (a, b, range = 8) => {
    if (!a || !b) return { pct: 0, gap: 99 };
    let best = { pct: 0, gap: 99 };
    for (const t of [b, b * 2, b / 2]) {
      const pct = Math.max(-range, Math.min(range, (a / t - 1) * 100));
      const gap = Math.abs(t * (1 + pct / 100) - a) / a * 100;
      if (gap < best.gap - 1e-9 || (Math.abs(gap - best.gap) < 1e-9 && Math.abs(pct) < Math.abs(best.pct))) best = { pct: Math.round(pct * 10) / 10, gap };
    }
    return best;
  };
  E.bpmScore = (a, b, range = 8) => {
    if (!a || !b) return 60;
    const { pct, gap } = E.pitchFor(a, b, range);
    let s = gap <= 0.3 ? 100 : 100 - gap * 14;
    s -= Math.max(0, Math.abs(pct) - 4) * 3;            // a big fader move costs a little
    return Math.round(Math.max(5, Math.min(100, s)));
  };

  // ---------------------------------------------------------------- venues
  // energy curve over the set (0..1 position -> 1..10), bpm window, what each place likes
  E.VENUES = {
    restaurant: { bpm: [85, 112], curve: (x) => 3.2 + 1.2 * Math.sin(x * Math.PI),             tags: ["jazz", "soul", "bossa", "downtempo", "lounge"] },
    cafe:       { bpm: [80, 118], curve: (x) => 3.5 + 1.8 * x,                                   tags: ["soul", "funk", "disco", "indie", "jazz"] },
    gym:        { bpm: [118, 140], curve: (x) => 6.5 + 2.5 * Math.min(1, x * 1.6),               tags: ["house", "techno", "electro", "hip hop"] },
    club:       { bpm: [118, 135], curve: (x) => 5 + 4.5 * Math.sin(Math.min(1, x * 1.15) * Math.PI / 2) - (x > .9 ? (x - .9) * 15 : 0), tags: ["house", "techno", "electro", "acid", "disco"] },
    bar:        { bpm: [95, 128], curve: (x) => 4.5 + 3.5 * x,                                   tags: ["funk", "disco", "rock", "hip hop", "boogie"] },
    ambient:    { bpm: [60, 110], curve: (x) => 2.5 + 1.0 * Math.sin(x * Math.PI * 2) ** 2,       tags: ["ambient", "downtempo", "dub", "jazz"] },
  };
  E.MOODS = {
    warm:     { energy: -0.6, tags: ["soul", "jazz", "bossa", "lounge"] },
    dark:     { energy: +0.4, tags: ["techno", "electro", "dub", "acid"] },
    euphoric: { energy: +1.0, tags: ["house", "disco", "funk"] },
    deep:     { energy: -0.2, tags: ["house", "dub", "downtempo"] },
    groovy:   { energy: +0.3, tags: ["funk", "disco", "boogie", "hip hop"] },
    dreamy:   { energy: -1.0, tags: ["ambient", "downtempo", "jazz"] },
  };

  // ---------------------------------------------------------------- transitions and sets
  const trackKey = (t) => t.rid + ":" + t.ti;
  /** a typical tempo and energy for a genre or style, for records that have not been listened to yet
      (a Discogs import brings styles but no tempo). Most specific styles first. */
  const GENRE_EST = [
    [/drum ?(and|&|n) ?bass|jungle/, 174, 8], [/hardcore|hard techno|gabber/, 150, 9], [/dubstep/, 140, 7], [/trance|psy/, 136, 8],
    [/uk garage|speed garage|\bgarage\b/, 132, 6], [/breakbeat|\bbreaks\b/, 130, 7], [/techno/, 130, 7], [/acid/, 128, 7], [/electro\b/, 128, 7],
    [/tech house|progressive house/, 126, 7], [/deep house/, 121, 5], [/house/, 124, 6], [/nu[- ]?disco/, 118, 6], [/italo/, 120, 6],
    [/disco/, 118, 6], [/hi nrg|hi-nrg/, 128, 7], [/synth[- ]?pop|new wave/, 124, 6], [/boogie/, 112, 6], [/afrobeat|afro/, 110, 6],
    [/funk/, 104, 6], [/dancehall/, 95, 6], [/hip[- ]?hop|rap|boom bap/, 92, 5], [/r&b|rnb|neo soul/, 95, 4], [/soul/, 98, 4],
    [/salsa|cumbia|latin|merengue/, 100, 6], [/bossa|samba|mpb/, 120, 3], [/reggae|rocksteady|ska/, 80, 4], [/\bdub\b/, 75, 3],
    [/trip hop|downtempo|chill/, 95, 3], [/lounge|exotica/, 105, 3], [/ambient|drone/, 90, 2], [/jazz/, 110, 3], [/rock/, 120, 6],
    [/pop/, 118, 5], [/electronic|dance/, 122, 5]];
  E.estimate = (genre) => { const g = String(genre || "").toLowerCase(); for (const [re, bpm, energy] of GENRE_EST) if (re.test(g)) return { bpm, energy }; return { bpm: 120, energy: 5 }; };
  E.flatten = (records) => {
    const out = [];
    for (const r of records || []) {
      const base = { rid: r.id, artist: r.artist, record: r.title, cover: r.cover || "" }, rg = (r.genre || "").toLowerCase();
      const tracks = (r.tracks || []).filter((t) => !t.skip);
      // a record whose tracklist has not arrived yet still counts, as one entry with an estimate
      if (!tracks.length) { if (!(r.tracks || []).length) out.push({ ...base, ti: 0, title: "", pos: "", genre: rg, ...E.estimate(rg), est: true }); continue; }
      (r.tracks || []).forEach((t, ti) => {
        if (t.skip) return;
        const g = (t.genre || r.genre || "").toLowerCase(), x = { ...t, ...base, ti, genre: g };
        if (!(t.bpm || t.key || t.energy)) Object.assign(x, E.estimate(g), { est: true });
        out.push(x);
      });
    }
    return out;
  };
  /** how good a → b is, 0..100, with the pitch to use for b */
  E.transition = (a, b, ctx = {}) => {
    const range = ctx.range || 8;
    const aBpm = (a.bpm || 0) * (1 + (a.pitch || 0) / 100);
    const p = E.pitchFor(aBpm, b.bpm, range);
    const semis = Math.round(12 * Math.log2(1 + p.pct / 100) * 2) / 2;          // the key moves ~1 semitone per 6%
    const ka = ctx.keylock ? a.key : E.shiftKey(a.key, Math.round(12 * Math.log2(1 + (a.pitch || 0) / 100)));
    const kb = ctx.keylock ? b.key : E.shiftKey(b.key, Math.round(semis));
    let s = 0.45 * E.bpmScore(aBpm, b.bpm, range) + 0.35 * E.keyScore(ka, kb);
    const de = (b.energy || 5) - (a.energy || 5);
    s += 0.20 * (de >= 0 && de <= 2 ? 100 : de < 0 ? Math.max(20, 100 + de * 18) : Math.max(30, 100 - (de - 2) * 25));
    const gold = ctx.golden && ctx.golden[trackKey(a) + ">" + trackKey(b)];
    if (gold) s = Math.min(100, s + 6 * gold);
    return { score: Math.round(s), pct: p.pct };
  };
  const tagFit = (t, tags) => !tags || !tags.length ? 0.5 : (tags.some((g) => (t.genre || "").includes(g)) || (t.tags || []).some((g) => tags.includes(String(g).toLowerCase())) ? 1 : 0);

  /** fit of one track to the slot: energy curve, bpm window, the place and the mood */
  E.slotFit = (t, x, venue, mood, ctx = {}) => {
    const V = E.VENUES[venue] || E.VENUES.club, M = E.MOODS[mood];
    const target = Math.max(1, Math.min(10, V.curve(x) + (M ? M.energy : 0)));
    let s = 100 - Math.abs((t.energy || 5) - target) * 16;
    const b = t.bpm || 0;
    if (b) { const lo = V.bpm[0], hi = V.bpm[1]; const ok = [b, b * 2, b / 2].some((v) => v >= lo * 0.94 && v <= hi * 1.06); if (!ok) s -= 30; }
    s += 12 * tagFit(t, M ? M.tags : null) + 8 * tagFit(t, V.tags);
    if (t.fire) s += 6;
    if (ctx.plays && ctx.plays[trackKey(t)]) s += Math.min(8, ctx.plays[trackKey(t)] * 2);   // what worked before, from the log
    return Math.max(0, Math.min(100, s));
  };

  /** builds a set: beam search over the crate. Returns {tracks:[...with pitch], score, curve} */
  E.buildSet = (records, opts = {}) => {
    const n = Math.max(2, Math.min(60, opts.count || 10));
    const pool = E.flatten(records).filter((t) => t.bpm || t.key || t.energy);
    if (!pool.length) return { tracks: [], score: 0 };
    const venue = opts.venue || "club", mood = opts.mood || "", ctx = { range: opts.range || 8, keylock: !!opts.keylock, golden: opts.golden || {}, plays: opts.plays || {} };
    const uniqueRecords = opts.oneTrackPerRecord !== false;
    const W = Math.min(24, Math.max(6, Math.floor(400 / n)));
    const xAt = (i) => (n === 1 ? 0 : i / (n - 1));
    let beams = pool.map((t) => ({ seq: [{ ...t, pitch: 0 }], used: new Set([uniqueRecords ? t.rid : trackKey(t)]), s: E.slotFit(t, 0, venue, mood, ctx), tr: [] }))
      .sort((a, b) => b.s - a.s).slice(0, W);
    if (opts.start) { const st = pool.find((t) => trackKey(t) === opts.start); if (st) beams = [{ seq: [{ ...st, pitch: 0 }], used: new Set([uniqueRecords ? st.rid : trackKey(st)]), s: 100, tr: [] }]; }
    for (let i = 1; i < n; i++) {
      const next = [];
      for (const bm of beams) {
        const last = bm.seq[bm.seq.length - 1];
        const cands = [];
        for (const t of pool) {
          const id = uniqueRecords ? t.rid : trackKey(t); if (bm.used.has(id)) continue;
          const tr = E.transition(last, t, ctx), fit = E.slotFit(t, xAt(i), venue, mood, ctx);
          cands.push({ t, tr, v: 0.6 * tr.score + 0.4 * fit });
        }
        cands.sort((a, b) => b.v - a.v);
        for (const c of cands.slice(0, 5)) {
          const used = new Set(bm.used); used.add(uniqueRecords ? c.t.rid : trackKey(c.t));
          next.push({ seq: [...bm.seq, { ...c.t, pitch: c.tr.pct }], used, s: bm.s + c.v, tr: [...bm.tr, c.tr.score] });
        }
      }
      if (!next.length) break;
      next.sort((a, b) => b.s - a.s);
      beams = next.slice(0, W);
    }
    const best = beams[0];
    return E.scoreSet(best.seq, { venue, mood, ...ctx });
  };

  /** scores a finished (or hand-edited) set: 1..100 and the parts behind it */
  E.scoreSet = (seq, opts = {}) => {
    const ctx = { range: opts.range || 8, keylock: !!opts.keylock, golden: opts.golden || {}, plays: opts.plays || {} };
    const n = seq.length; if (!n) return { tracks: [], score: 0 };
    const tracks = [{ ...seq[0], pitch: seq[0].pitch || 0, trans: null }];
    let flow = 0, fit = 0;
    for (let i = 0; i < n; i++) fit += E.slotFit(seq[i], n === 1 ? 0 : i / (n - 1), opts.venue, opts.mood, ctx);
    for (let i = 1; i < n; i++) {
      const tr = E.transition(tracks[i - 1], seq[i], ctx);
      tracks.push({ ...seq[i], pitch: tr.pct, trans: tr.score }); flow += tr.score;
    }
    flow = n > 1 ? flow / (n - 1) : 80; fit /= n;
    const score = Math.round(Math.max(1, Math.min(100, 0.6 * flow + 0.4 * fit)));
    return { tracks, score, flow: Math.round(flow), fit: Math.round(fit), curve: tracks.map((t) => t.energy || 5) };
  };

  /** the best few tracks to put after `prev` (and before `next`, if any) */
  E.suggest = (records, prev, next, opts = {}, exclude = new Set(), k = 3) => {
    const ctx = { range: opts.range || 8, keylock: !!opts.keylock, golden: opts.golden || {} };
    return E.flatten(records).filter((t) => !exclude.has(t.rid) && !exclude.has(trackKey(t)))
      .map((t) => {
        const a = prev ? E.transition(prev, t, ctx).score : 80, b = next ? E.transition({ ...t, pitch: prev ? E.transition(prev, t, ctx).pct : 0 }, next, ctx).score : 80;
        return { t, s: (a + b) / 2 };
      }).sort((x, y) => y.s - x.s).slice(0, k);
  };
  E.trackKey = trackKey;

  /** learns from the log: tracks that drew fire, and pairs marked as golden */
  E.learn = (log) => {
    const plays = {}, golden = {};
    for (const s of log || []) {
      const good = (s.rating || 0) >= 4;
      (s.tracks || []).forEach((t, i) => {
        const k = t.rid + ":" + t.ti;
        if (t.fire || good) plays[k] = (plays[k] || 0) + (t.fire ? 2 : 1);
        if (i && (t.goldenIn || (good && (t.trans || 0) >= 80))) {
          const p = s.tracks[i - 1]; const pk = p.rid + ":" + p.ti + ">" + k; golden[pk] = (golden[pk] || 0) + (t.goldenIn ? 2 : 1);
        }
      });
    }
    return { plays, golden };
  };

  // ---------------------------------------------------------------- listening: tempo and key from audio
  /** tempo from mono PCM: onset envelope + autocorrelation, 70..180 BPM */
  E.detectBPM = (pcm, sr) => {
    const hop = Math.max(1, Math.round(sr * 0.005)), frame = hop * 4, n = Math.floor((pcm.length - frame) / hop);
    if (n < 50) return 0;
    const env = new Float32Array(n);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      let e = 0; const o = i * hop;
      for (let j = 0; j < frame; j++) { const v = pcm[o + j]; e += v * v; }
      e = Math.log(1e-9 + e); env[i] = Math.max(0, e - prev); prev = e;
    }
    let mean = 0; for (const v of env) mean += v; mean /= n; for (let i = 0; i < n; i++) env[i] -= mean;
    // Smooth adjacent onset bins so a pulse between bins still contributes.
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n-1; i > 0; i--) env[i] = (env[i]+env[i-1])*0.5;
    }
    const fps = sr / hop, lo = Math.floor(fps * 60 / 180), hi = Math.ceil(fps * 60 / 70);
    if (n < hi * 2) return 0;
    const ac = new Float64Array(hi + 2);
    function corr(lag) {
      let sum = 0;
      for (let i = lag; i < n; i++) sum += env[i] * env[i-lag];
      return sum / (n-lag);
    }
    for (let l = lo-1; l <= hi+1; l++) ac[l] = corr(l);
    let best = 0, period = 0;
    for (let l = lo; l <= hi; l++) {
      if (ac[l] > best) { best = ac[l]; period = l; }
    }
    if (!period) return 0;
    // Resolve half-time only when the faster pulse is almost as strong.
    const half = Math.round(period / 2);
    if (half >= lo && Math.max(ac[half], ac[half-1]) >= best * 0.8) {
      period = half > lo && ac[half-1] > ac[half] ? half-1 : half;
    }
    const peak = (lag, left, mid, right) => {
      const den = left - 2 * mid + right;
      return lag + (den < 0 ? Math.max(-0.5,Math.min(0.5,0.5*(left-right)/den)) : 0);
    };
    let lag = peak(period, ac[period-1], ac[period], ac[period+1]);
    // A later peak reduces the quantisation error of one beat.
    const beats = Math.min(8, Math.floor(n / (3 * lag)));
    if (beats >= 2) {
      const target = Math.round(lag * beats);
      let k = target, score = 0;
      for (let j = target - 3; j <= target + 3; j++) {
        const c = corr(j);
        if (c > score) { k = j; score = c; }
      }
      if (score > best * 0.55) lag = peak(k,corr(k-1),score,corr(k+1)) / beats;
    }
    return Math.round(600 * fps / lag) / 10;
  };
  // Krumhansl-Kessler key profiles
  const KMAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const KMIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  /** key from mono PCM: chroma from an FFT, matched to the major and minor profiles */
  E.detectKey = (pcm, sr) => {
    const N = 8192, hop = 4096, chroma = new Float64Array(12);
    const re = new Float64Array(N), im = new Float64Array(N), win = new Float64Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    const binPc = new Int8Array(N / 2).fill(-1), binW = new Float64Array(N / 2);
    for (let k = 1; k < N / 2; k++) {
      const f = k * sr / N; if (f < 55 || f > 2000) continue;
      const midi = 69 + 12 * Math.log2(f / 440), near = Math.round(midi);
      if (Math.abs(midi - near) > 0.35) continue;
      binPc[k] = ((near % 12) + 12) % 12; binW[k] = 1 - Math.abs(midi - near);
    }
    let frames = 0;
    for (let o = 0; o + N <= pcm.length; o += hop) {
      for (let i = 0; i < N; i++) { re[i] = pcm[o + i] * win[i]; im[i] = 0; }
      fft(re, im);
      for (let k = 1; k < N / 2; k++) if (binPc[k] >= 0) chroma[binPc[k]] += binW[k] * Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      frames++;
    }
    if (!frames) return { key: "", confidence: 0 };
    const corr = (prof, t) => { let mx = 0, mp = 0; for (let i = 0; i < 12; i++) { mx += chroma[(i + t) % 12]; mp += prof[i]; } mx /= 12; mp /= 12;
      let a = 0, b = 0, c = 0; for (let i = 0; i < 12; i++) { const x = chroma[(i + t) % 12] - mx, y = prof[i] - mp; a += x * y; b += x * x; c += y * y; } return a / Math.sqrt(b * c || 1); };
    let best = { r: -2 }, second = -2;
    for (let t = 0; t < 12; t++) for (const [prof, minor] of [[KMAJ, false], [KMIN, true]]) {
      const r = corr(prof, t); if (r > best.r) { second = best.r; best = { r, t, minor }; } else if (r > second) second = r;
    }
    return { key: E.camelotOf(best.t, best.minor), name: PITCH[best.t] + (best.minor ? "m" : ""), confidence: Math.max(0, Math.min(1, (best.r - second) * 6 + best.r * 0.4)) };
  };
  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
        for (let j = 0; j < len / 2; j++) { const a = i + j, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti; const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr; } }
    }
  }
  /** a rough energy 1..10 from loudness and brightness */
  E.detectEnergy = (pcm, sr, bpm) => {
    let e = 0, z = 0; for (let i = 0; i < pcm.length; i++) { e += pcm[i] * pcm[i]; if (i && (pcm[i] >= 0) !== (pcm[i - 1] >= 0)) z++; }
    const rms = Math.sqrt(e / pcm.length), zcr = z / pcm.length * sr;
    const v = 2 + 10 * Math.min(1, rms * 4) * 0.4 + Math.min(1, zcr / 4000) * 3 + (bpm ? Math.max(0, Math.min(1, (bpm - 80) / 60)) * 3 : 1.5);
    return Math.max(1, Math.min(10, Math.round(v)));
  };

  // ---------------------------------------------------------------- licence (the public half only)
  const LIC_N = BigInt("0x98cca4b5ec01c00f781969e1d5d158a851604ba98d5c8634987704851b77e029e2dce0716ffaf2b60c49faba153ee562e0d90e794826dbe87c45793a9cd84d7d00f632722e3dea3b926a2163ff7c3c4d659d973d7064c3b651413812d15253b30ee04bc36257b6aef79c8305a1ca124070507c9418cdd357c34bdaf41404d883");
  function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
  E.verifyLicence = async (email, key, product = "SELECTOR") => {
    email = String(email || "").trim().toLowerCase();
    const hex = String(key || "").replace(/[^0-9a-fA-F]/g, "");
    if (!email.includes("@") || hex.length < 64) return false;
    const s = BigInt("0x" + hex); if (s >= LIC_N) return false;
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${product}|1|${email}`));
    const m = BigInt("0x" + [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join(""));
    return modpow(s, 65537n, LIC_N) === m;
  };

  root.Selector = E;
  if (typeof module !== "undefined") module.exports = E;
})(typeof window !== "undefined" ? window : globalThis);
