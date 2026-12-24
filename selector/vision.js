/* Polaris Selector · vision
   Recognises a record sleeve from the camera against the covers of your own crate, and reads retail barcodes safely.
   Each cover becomes a small fingerprint (~300 bytes) made of four views that survive a phone photo:
   - layout: 16×16 brightness, contrast-normalised (where the big shapes are)
   - edges: 4×4 cells × 8 directions (the drawing: type, lines, shapes)
   - colour: 4×4 grid of white-balanced colour + a hue histogram
   - a 64-bit perceptual hash (DCT) as a tie-breaker */
(() => {
  "use strict";
  const S = 64; // working size
  const cv = document.createElement("canvas"), g = cv.getContext("2d", { willReadFrequently: true });
  const mid = document.createElement("canvas"), gm = mid.getContext("2d");
  cv.width = cv.height = S; mid.width = mid.height = 256;
  g.imageSmoothingQuality = gm.imageSmoothingQuality = "high";

  // DCT basis for 32 → 8
  const C32 = []; for (let u = 0; u < 8; u++) { C32[u] = new Float32Array(32); for (let x = 0; x < 32; x++) C32[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / 64); }

  /** pixels of a square region of any image/video/canvas, downscaled in two steps (no aliasing) */
  function grab(src, sx, sy, sw, sh) {
    gm.drawImage(src, sx, sy, sw, sh, 0, 0, 256, 256);
    g.drawImage(mid, 0, 0, 256, 256, 0, 0, S, S);
    return g.getImageData(0, 0, S, S).data;
  }

  /** fingerprint of rgba pixels S×S */
  function describe(px) {
    const n = S * S, R = new Float32Array(n), G = new Float32Array(n), B = new Float32Array(n);
    let mr = 0, mg = 0, mb = 0;
    for (let i = 0; i < n; i++) { R[i] = px[i * 4]; G[i] = px[i * 4 + 1]; B[i] = px[i * 4 + 2]; mr += R[i]; mg += G[i]; mb += B[i]; }
    mr /= n; mg /= n; mb /= n; const gray = (mr + mg + mb) / 3;
    // white balance (grey world, gentle) so a warm bulb or a blue screen doesn't change the colours much
    const kr = Math.min(1.6, Math.max(0.6, gray / (mr || 1))), kg = Math.min(1.6, Math.max(0.6, gray / (mg || 1))), kb = Math.min(1.6, Math.max(0.6, gray / (mb || 1)));
    const L = new Float32Array(n);
    for (let i = 0; i < n; i++) { R[i] *= kr; G[i] *= kg; B[i] *= kb; L[i] = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i]; }

    // 1 · layout 16×16, z-scored
    const lay = new Float32Array(256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += L[(y * 4 + j) * S + x * 4 + i]; lay[y * 16 + x] = s / 16; }
    z(lay);

    // 2 · edges: gradient orientation histograms, 4×4 cells × 8 bins, per-cell soft normalisation
    const hog = new Float32Array(128);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const dx = L[y * S + x + 1] - L[y * S + x - 1], dy = L[(y + 1) * S + x] - L[(y - 1) * S + x], m = Math.hypot(dx, dy); if (m < 4) continue;
      let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; const f = (a / Math.PI) * 8, b0 = Math.floor(f) % 8, w = f - Math.floor(f);
      const c = ((y >> 4) * 4 + (x >> 4)) * 8, mm = Math.sqrt(m);
      hog[c + b0] += mm * (1 - w); hog[c + ((b0 + 1) % 8)] += mm * w;
    }
    for (let c = 0; c < 16; c++) { let s = 1e-3; for (let b = 0; b < 8; b++) s += hog[c * 8 + b] ** 2; s = Math.sqrt(s) + 8; for (let b = 0; b < 8; b++) hog[c * 8 + b] /= s; }
    unit(hog);

    // 3 · colour: 4×4 grid of opponent colour (brightness-free) + 12-bin hue histogram weighted by saturation
    const col = new Float32Array(32), hue = new Float32Array(12);
    for (let i = 0; i < n; i++) {
      const x = i % S, y = (i / S) | 0, c = ((y >> 4) * 4 + (x >> 4)) * 2, r = R[i], gg = G[i], b = B[i];
      col[c] += (r - gg) / 256; col[c + 1] += (r + gg - 2 * b) / 512;
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx - mn; if (sat < 18) continue;
      let h = mx === r ? (gg - b) / sat : mx === gg ? 2 + (b - r) / sat : 4 + (r - gg) / sat; h = ((h * 2 + 12) % 12);
      const h0 = Math.floor(h), w = h - h0; hue[h0 % 12] += sat * (1 - w); hue[(h0 + 1) % 12] += sat * w;
    }
    for (let i = 0; i < 32; i++) col[i] /= 256;
    let hs = 1e-3; for (let i = 0; i < 12; i++) hs += hue[i]; const sat = hs / n / 255; for (let i = 0; i < 12; i++) hue[i] /= hs;

    // 4 · perceptual hash: 32×32 → DCT 8×8
    const sm = new Float32Array(1024); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) sm[y * 32 + x] = (L[y * 2 * S + x * 2] + L[y * 2 * S + x * 2 + 1] + L[(y * 2 + 1) * S + x * 2] + L[(y * 2 + 1) * S + x * 2 + 1]) / 4;
    const tmp = new Float32Array(256); for (let u = 0; u < 8; u++) for (let y = 0; y < 32; y++) { let s = 0; for (let x = 0; x < 32; x++) s += sm[y * 32 + x] * C32[u][x]; tmp[u * 32 + y] = s; }
    const d = new Float32Array(64); for (let u = 0; u < 8; u++) for (let v = 0; v < 8; v++) { let s = 0; for (let y = 0; y < 32; y++) s += tmp[u * 32 + y] * C32[v][y]; d[v * 8 + u] = s; }
    const med = [...d.slice(1)].sort((a, b) => a - b)[31], ph = new Uint8Array(8); for (let i = 1; i < 64; i++) if (d[i] > med) ph[i >> 3] |= 1 << (i & 7);
    return { lay, hog, col, hue, sat, ph };
  }
  function z(a) { let m = 0; for (const v of a) m += v; m /= a.length; let s = 0; for (let i = 0; i < a.length; i++) { a[i] -= m; s += a[i] * a[i]; } s = Math.sqrt(s / a.length) + 4; for (let i = 0; i < a.length; i++) a[i] /= s; }
  function unit(a) { let s = 1e-6; for (const v of a) s += v * v; s = Math.sqrt(s); for (let i = 0; i < a.length; i++) a[i] /= s; }
  const POP = new Uint8Array(256).map((_, i) => { let c = 0, v = i; while (v) { c += v & 1; v >>= 1; } return c; });

  /** 0…1, how alike two fingerprints are */
  function sim(a, b) {
    let ncc = 0; for (let i = 0; i < 256; i++) ncc += a.lay[i] * b.lay[i]; ncc /= 256;
    let hc = 0; for (let i = 0; i < 128; i++) hc += a.hog[i] * b.hog[i];
    let cd = 0; for (let i = 0; i < 32; i++) cd += (a.col[i] - b.col[i]) ** 2; cd = Math.sqrt(cd / 16);
    let hu = 0; for (let i = 0; i < 12; i++) hu += Math.sqrt(a.hue[i] * b.hue[i]); // Bhattacharyya
    const colourful = Math.min(1, (a.sat + b.sat) * 2.5); hu = colourful * hu + (1 - colourful) * (1 - Math.abs(a.sat - b.sat) * 3);
    let hd = 0; for (let i = 0; i < 8; i++) hd += POP[a.ph[i] ^ b.ph[i]];
    const s = 0.21 * Math.max(0, ncc) + 0.16 * hc + 0.15 * Math.exp(-cd * 9) + 0.21 * hu + 0.27 * (1 - hd / 32);
    return Math.max(0, Math.min(1, s));
  }

  // compact storage: int8/uint8 quantisation → base64
  function enc(f) {
    const b = new Uint8Array(256 + 128 + 32 + 12 + 1 + 8);
    let o = 0;
    for (const v of f.lay) b[o++] = Math.max(0, Math.min(255, Math.round(v * 40 + 128)));
    for (const v of f.hog) b[o++] = Math.max(0, Math.min(255, Math.round(v * 600)));
    for (const v of f.col) b[o++] = Math.max(0, Math.min(255, Math.round(v * 200 + 128)));
    for (const v of f.hue) b[o++] = Math.round(v * 255);
    b[o++] = Math.round(Math.min(1, f.sat) * 255);
    b.set(f.ph, o);
    let s = ""; for (const x of b) s += String.fromCharCode(x); return "1" + btoa(s);
  }
  function dec(str) {
    if (!str || str[0] !== "1") return null;
    try {
      const s = atob(str.slice(1)), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      let o = 0; const lay = new Float32Array(256), hog = new Float32Array(128), col = new Float32Array(32), hue = new Float32Array(12);
      for (let i = 0; i < 256; i++) lay[i] = (b[o++] - 128) / 40;
      for (let i = 0; i < 128; i++) hog[i] = b[o++] / 600;
      for (let i = 0; i < 32; i++) col[i] = (b[o++] - 128) / 200;
      for (let i = 0; i < 12; i++) hue[i] = b[o++] / 255;
      const sat = b[o++] / 255, ph = b.slice(o, o + 8);
      return { lay, hog, col, hue, sat, ph };
    } catch { return null; }
  }

  /** fingerprint of a whole (square-ish) cover image */
  const ofImage = (im) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.min(w, h); return describe(grab(im, (w - s) / 2, (h - s) / 2, s, s)); };

  // ------------------------------------------------------------ find the sleeve: its four edges, then flatten it
  const N = 200, reg = document.createElement("canvas"), gr = reg.getContext("2d", { willReadFrequently: true }); reg.width = reg.height = N; gr.imageSmoothingQuality = "high";
  const TH = 180, T0 = -45; // θ from -45° to 134°, 1° steps
  const COS = new Float32Array(TH), SIN = new Float32Array(TH); for (let i = 0; i < TH; i++) { const a = ((T0 + i) * Math.PI) / 180; COS[i] = Math.cos(a); SIN[i] = Math.sin(a); }
  const RH = Math.ceil(N * 1.5) * 2 + 1, RO = Math.ceil(N * 1.5);
  /** looks for the sleeve's outline inside region {x,y,s}; returns the four corners (region pixels) and how sure it is */
  function findQuad(src, box) {
    gm.drawImage(src, box.x, box.y, box.s, box.s, 0, 0, 256, 256); gr.drawImage(mid, 0, 0, 256, 256, 0, 0, N, N);
    const px = gr.getImageData(0, 0, N, N).data, L = new Float32Array(N * N);
    for (let i = 0; i < N * N; i++) L[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    const mag = new Float32Array(N * N), ang = new Float32Array(N * N), mags = [];
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x, gx = L[i - N + 1] + 2 * L[i + 1] + L[i + N + 1] - L[i - N - 1] - 2 * L[i - 1] - L[i + N - 1], gy = L[i + N - 1] + 2 * L[i + N] + L[i + N + 1] - L[i - N - 1] - 2 * L[i - N] - L[i - N + 1];
      mag[i] = Math.hypot(gx, gy); ang[i] = Math.atan2(gy, gx); if ((x + y) % 7 === 0) mags.push(mag[i]);
    }
    mags.sort((a, b) => a - b); const thr = Math.max(40, mags[Math.floor(mags.length * 0.85)] || 0);
    const acc = new Float32Array(TH * RH);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
      const i = y * N + x, m = mag[i]; if (m < thr) continue;
      let d = (ang[i] * 180) / Math.PI; while (d < T0) d += 180; while (d >= T0 + 180) d -= 180;
      const c = Math.round(d - T0), w = Math.min(3, m / thr);
      for (let k = -6; k <= 6; k++) { let ti = c + k; if (ti < 0 || ti >= TH) continue; const r = Math.round(x * COS[ti] + y * SIN[ti]) + RO; acc[ti * RH + r] += w; }
    }
    // peaks, split into the four sides by where they cross the middle
    const peaks = { l: [], r: [], t: [], b: [] };
    for (let ti = 0; ti < TH; ti++) {
      const deg = T0 + ti, vert = Math.abs(deg) <= 30, hor = Math.abs(deg - 90) <= 30; if (!vert && !hor) continue;
      for (let r = 2; r < RH - 2; r++) {
        const v = acc[ti * RH + r]; if (v < N * 0.25) continue; let best = true;
        for (let a = -3; a <= 3 && best; a++) for (let b = -4; b <= 4; b++) { const tj = ti + a; if (tj < 0 || tj >= TH || (!a && !b)) continue; if (acc[tj * RH + r + b] > v) { best = false; break; } }
        if (!best) continue;
        const rho = r - RO, line = { c: COS[ti], s: SIN[ti], rho, v };
        if (vert) { const xm = (rho - (N / 2) * SIN[ti]) / COS[ti]; (xm < N / 2 ? peaks.l : peaks.r).push(line); }
        else { const ym = (rho - (N / 2) * COS[ti]) / SIN[ti]; (ym < N / 2 ? peaks.t : peaks.b).push(line); }
      }
    }
    for (const k in peaks) { peaks[k].sort((a, b) => b.v - a.v); peaks[k] = peaks[k].slice(0, 5); if (!peaks[k].length) return null; }
    const meet = (p, q) => { const d = p.c * q.s - p.s * q.c; if (Math.abs(d) < 1e-6) return null; return [(p.rho * q.s - q.rho * p.s) / d, (p.c * q.rho - q.c * p.rho) / d]; };
    const support = (a, b, line) => { // share of points along a→b that sit on a real edge with the right direction
      let hit = 0; const n = 36;
      for (let k = 1; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; let ok = false;
        for (let o = -2; o <= 2 && !ok; o++) { const xx = Math.round(x + line.c * o), yy = Math.round(y + line.s * o); if (xx < 1 || yy < 1 || xx >= N - 1 || yy >= N - 1) continue; const i = yy * N + xx;
          if (mag[i] > thr * 0.6 && Math.abs(Math.cos(ang[i]) * line.c + Math.sin(ang[i]) * line.s) > 0.85) ok = true; }
        hit += ok; }
      return hit / (n - 1);
    };
    let best = null;
    for (const T of peaks.t) for (const B of peaks.b) for (const Lf of peaks.l) for (const R of peaks.r) {
      const q = [meet(T, Lf), meet(T, R), meet(B, R), meet(B, Lf)]; if (q.some((p) => !p || p[0] < -N * 0.08 || p[1] < -N * 0.08 || p[0] > N * 1.08 || p[1] > N * 1.08)) continue;
      const side = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), s = [side(q[0], q[1]), side(q[1], q[2]), side(q[2], q[3]), side(q[3], q[0])];
      if (Math.min(...s) < N * 0.4) continue; const asp = (s[0] + s[2]) / (s[1] + s[3]); if (asp < 0.72 || asp > 1.38) continue;
      let cross = true; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0) cross = false; } if (!cross) continue;
      const f = [support(q[0], q[1], T), support(q[1], q[2], R), support(q[2], q[3], B), support(q[3], q[0], Lf)];
      const mean = (f[0] + f[1] + f[2] + f[3]) / 4, mn = Math.min(...f), area = ((s[0] + s[2]) / 2) * ((s[1] + s[3]) / 2) / (N * N);
      const score = 0.55 * mean + 0.25 * mn + 0.2 * area;
      if (mn >= 0.3 && mean >= 0.5 && (!best || score > best.score)) best = { q, score, mean, mn };
    }
    if (!best) return null;
    // flatten: sample the region image through the homography square → quad
    const Hm = homography(best.q), out = new Uint8ClampedArray(S * S * 4);
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
      const U = (u + 0.5) / S, V = (v + 0.5) / S, w = Hm[6] * U + Hm[7] * V + 1, X = (Hm[0] * U + Hm[1] * V + Hm[2]) / w, Y = (Hm[3] * U + Hm[4] * V + Hm[5]) / w;
      const x0 = Math.max(0, Math.min(N - 2, Math.floor(X))), y0 = Math.max(0, Math.min(N - 2, Math.floor(Y))), fx = Math.max(0, Math.min(1, X - x0)), fy = Math.max(0, Math.min(1, Y - y0));
      for (let ch = 0; ch < 3; ch++) { const i = (y0 * N + x0) * 4 + ch; out[(v * S + u) * 4 + ch] = px[i] * (1 - fx) * (1 - fy) + px[i + 4] * fx * (1 - fy) + px[i + N * 4] * (1 - fx) * fy + px[i + N * 4 + 4] * fx * fy; }
      out[(v * S + u) * 4 + 3] = 255;
    }
    const k = box.s / N; return { px: out, conf: best.score, corners: best.q.map(([x, y]) => [box.x + x * k, box.y + y * k]) };
  }
  /** unit square → quad (p0 top-left, p1 top-right, p2 bottom-right, p3 bottom-left) */
  function homography(q) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
    return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
  }

  /** a flat, square, sharp picture of the sleeve from its four corners (for reading its words) */
  function flatten(src, corners, size = 720) {
    const W = src.videoWidth || src.width, H = src.videoHeight || src.height, a = document.createElement("canvas"); a.width = W; a.height = H;
    const ga = a.getContext("2d", { willReadFrequently: true }); ga.drawImage(src, 0, 0, W, H); const d = ga.getImageData(0, 0, W, H).data;
    const o = document.createElement("canvas"); o.width = o.height = size; const go = o.getContext("2d"), img = go.createImageData(size, size), p = img.data, Hm = homography(corners);
    for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
      const U = (u + 0.5) / size, V = (v + 0.5) / size, w = Hm[6] * U + Hm[7] * V + 1, X = Math.max(0, Math.min(W - 1, Math.round((Hm[0] * U + Hm[1] * V + Hm[2]) / w))), Y = Math.max(0, Math.min(H - 1, Math.round((Hm[3] * U + Hm[4] * V + Hm[5]) / w)));
      const i = (Y * W + X) * 4, k = (v * size + u) * 4; p[k] = d[i]; p[k + 1] = d[i + 1]; p[k + 2] = d[i + 2]; p[k + 3] = 255;
    }
    go.putImageData(img, 0, 0); return o;
  }

  /** fingerprints of what's in the guide square: the flattened sleeve when its edges are found, plus a few crops */
  function ofFrame(src, box, opts = {}) {
    const out = [], { x, y, s } = box, W = src.videoWidth || src.width, H = src.videoHeight || src.height;
    const big = Math.min(W, H), ex = Math.min(big, s * 1.22), ebox = { x: Math.max(0, Math.min(W - ex, x - (ex - s) / 2)), y: Math.max(0, Math.min(H - ex, y - (ex - s) / 2)), s: ex };
    const quad = opts.quad === false ? null : findQuad(src, ebox);
    if (quad) out.push(describe(quad.px));
    const sizes = opts.dense ? [1, 0.92, 0.84, 0.76] : [0.96, 0.84], shifts = opts.dense ? [[0, 0], [-0.05, 0], [0.05, 0], [0, -0.05], [0, 0.05]] : [[0, 0]];
    for (const k of sizes) for (const [dx, dy] of shifts) {
      const ss = s * k, sx = x + (s - ss) / 2 + dx * s, sy = y + (s - ss) / 2 + dy * s;
      if (sx < -s * 0.02 || sy < -s * 0.02 || sx + ss > W + s * 0.02 || sy + ss > H + s * 0.02) continue;
      out.push(describe(grab(src, sx, sy, ss, ss)));
    }
    out.quad = quad; return out;
  }

  /** rank a library [{id, f:[fingerprints]}] against the frame fingerprints; fast pass then a fine pass on the best */
  function rank(frame, lib, top = 5) {
    if (!frame.length || !lib.length) return [];
    const c0 = frame[0], first = [];
    for (const e of lib) { let b = 0; for (const f of e.f) { const v = sim(c0, f); if (v > b) b = v; } first.push([b, e]); }
    first.sort((a, b) => b[0] - a[0]);
    const fine = first.slice(0, 24).map(([, e]) => { let b = 0; for (const fr of frame) for (const f of e.f) { const v = sim(fr, f); if (v > b) b = v; } return { id: e.id, score: b }; });
    return fine.sort((a, b) => b.score - a.score).slice(0, top);
  }

  // ------------------------------------------------------------ barcodes
  const digits = (s) => String(s || "").replace(/\D/g, "");
  /** GS1 check digit (EAN-8, UPC-A, EAN-13) */
  function gs1(code) {
    const d = digits(code); if (![8, 12, 13].includes(d.length)) return false;
    let s = 0; for (let i = d.length - 2, w = 3; i >= 0; i--, w = 4 - w) s += +d[i] * w;
    return (10 - (s % 10)) % 10 === +d[d.length - 1];
  }
  /** UPC-E → UPC-A */
  function upcE(c) {
    const d = digits(c); if (d.length !== 8) return d; const [n, a, b, cc, e, f, m, k] = d;
    const body = m <= "2" ? a + b + m + "0000" + cc + e + f : m === "3" ? a + b + cc + "00000" + e + f : m === "4" ? a + b + cc + e + "00000" + f : a + b + cc + e + f + "0000" + m;
    return n + body + k;
  }
  /** one canonical form so a UPC on the sleeve matches the EAN stored online, and back */
  const canon = (code, format) => { let d = digits(code); if (format === "upc_e") d = upcE(d); if (d.length === 12) d = "0" + d; return d; };
  const variants = (code) => { const c = canon(code); return c.length === 13 && c[0] === "0" ? [c.slice(1), c] : [c]; };

  // FAST_BARCODE
  // Local EAN-13 / UPC-A fast path. Sample independent rows through the
  // centre of the printed bars. Leave ambiguous scans to the full detector.
  const widths = ["3211","2221","2122","1411","1132","1231","1114","1312","1213","3112"];
  const parity = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
  function decodeRuns(runs) {
    for (let start = 1; start + 59 < runs.length; start += 2) {
      const unit = (runs[start] + runs[start+1] + runs[start+2]) / 3;
      if (unit < 1.5 || runs[start-1] < 4*unit || runs[start+59] < 4*unit) continue;
      if ([0,1,2,27,28,29,30,31,56,57,58].some(i => Math.abs(runs[start+i]/unit-1) > 0.55)) continue;
      let pattern = "", value = "";
      for (let d = 0; d < 12; d++) {
        const idx = start + 3 + d*4 + (d >= 6 ? 5 : 0);
        const block = runs.slice(idx,idx+4), scale = block.reduce((a,b)=>a+b,0)/7;
        if (Math.abs(scale/unit - 1) > 0.35) break;
        const key = block.map(n => Math.round(n/scale)).join("");
        let digit = widths.indexOf(key);
        if (d < 6) {
          pattern += digit < 0 ? "G" : "L";
          if (digit < 0) digit = widths.indexOf([...key].reverse().join(""));
        }
        if (digit < 0) break;
        value += digit;
      }
      const first = parity.indexOf(pattern);
      if (first >= 0 && value.length === 12 && gs1(first + value)) return first + value;
    }
    return null;
  }
  function readRows(rows) {
    const hits = new Set();
    for (const row of rows) {
      let lo = 255, hi = 0;
      for (const y of row) { lo = Math.min(lo,y); hi = Math.max(hi,y); }
      if (hi - lo < 42) continue;
      const mid = (lo+hi)/2, runs = [0];
      let dark = false;
      for (const y of row) {
        if ((y < mid) !== dark) { runs.push(0); dark = !dark; }
        runs[runs.length-1]++;
      }
      if (dark) runs.push(0);
      if (runs.length < 61) continue;
      const code = decodeRuns(runs) || decodeRuns(runs.reverse());
      if (!code) continue;
      if (hits.has(code)) return code;
      hits.add(code);
    }
    return null;
  }
  let strip;
  function centreBarcode(source, box) {
    const w = Math.min(1280, Math.floor(box.s));
    if (w < 190) return null;
    strip ||= document.createElement("canvas");
    if (strip.width !== w || strip.height !== 9) { strip.width = w; strip.height = 9; }
    const ctx = strip.getContext("2d", { willReadFrequently: true });
    for (let i=0; i<9; i++) {
      ctx.drawImage(source,box.x,box.y+box.s*(0.38+i*0.03),box.s,2,0,i,w,1);
    }
    const pixels = ctx.getImageData(0,0,w,9).data;
    return readRows(Array.from({length:9},(_,i)=>{
      const row = new Uint8Array(w);
      for (let x=0; x<w; x++) row[x]=pixels[(i*w+x)*4+1];
      return row;
    }));
  }
  window.Vision = { readRows, centreBarcode, describe, ofImage, ofFrame, flatten, rank, sim, enc, dec, gs1, canon, variants, upcE };
})();
