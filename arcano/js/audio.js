/* Arcano Cero · instrumento ambiental generativo de DFD.
   Un solo motor para la web y la app (Web Audio API). No usa grabaciones: cada nota se genera en el momento.
   - Arranca solo cuando la persona lo activa (start()).
   - Envolventes largas: ninguna nota entra de golpe (ataque mínimo 0.35 s) y los cambios de ambiente se funden.
   - Seis ambientes llevan un tono senoidal continuo en la frecuencia anunciada (396, 417, 528, 639, 741, 852 Hz).
   - «Noche» no lleva tono propio: todo el instrumento se afina con La4 = 432 Hz.
   - renderOffline() genera la misma música sin reproducirla, para medir las frecuencias (ver tools/medicion). */
(function (root) {
  "use strict";
  var AMB = root.AMBIENTES || [];
  function byId(id) { for (var i = 0; i < AMB.length; i++) if (AMB[i].id === id) return AMB[i]; return null; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function midi(a4, m) { return a4 * Math.pow(2, (m - 69) / 12); }

  /* ---------- material armónico ---------- */
  // Acordes en razones justas sobre la octava baja del tono (hz/2). La razón 2 cae exactamente en el tono anunciado.
  var CH = {
    calido: [[1, 5 / 4, 3 / 2, 2], [4 / 3, 5 / 3, 2], [1, 3 / 2, 15 / 8, 9 / 4], [5 / 6, 1, 5 / 4, 5 / 3]],
    capas: [[1, 3 / 2, 2], [9 / 8, 3 / 2, 15 / 8], [4 / 3, 5 / 3, 2], [1, 4 / 3, 2], [5 / 6, 5 / 4, 5 / 3]],
    acordes: [[1, 5 / 4, 3 / 2, 2], [5 / 6, 1, 5 / 4, 5 / 3], [2 / 3, 1, 4 / 3, 5 / 3], [3 / 4, 9 / 8, 3 / 2, 15 / 8]],
    dialogo: [[1, 3 / 2, 2], [4 / 3, 2, 8 / 3]],
    espacio: [[1, 3 / 2, 2]],
    brillo: [[1, 3 / 2, 2], [4 / 3, 2]]
  };
  var PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
  var NOCHE_PENTA = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72, 74]; // Re menor pentatónica (MIDI)
  var NOCHE_PAD = [[38, 45, 50, 53], [36, 43, 48, 52], [41, 45, 48, 53], [43, 50, 53, 57]];

  /* ---------- perfiles por ambiente ---------- */
  var PROF = {
    calido: { padEvery: 13, padDur: 22, padLvl: 0.085, bellEvery: [4.5, 8], bellLvl: 0.07, bellOct: 1, tone: 0.042, air: 0 },
    capas: { padEvery: 8.5, padDur: 27, padLvl: 0.07, bellEvery: [12, 20], bellLvl: 0.05, bellOct: 1, tone: 0.042, air: 0 },
    acordes: { padEvery: 9.5, padDur: 17, padLvl: 0.09, bellEvery: [15, 24], bellLvl: 0.045, bellOct: 1, tone: 0.05, air: 0 },
    dialogo: { padEvery: 16, padDur: 26, padLvl: 0.05, bellEvery: null, bellLvl: 0.075, bellOct: 1, tone: 0.042, air: 0, dialog: 11 },
    espacio: { padEvery: 22, padDur: 32, padLvl: 0.04, bellEvery: [8, 14], bellLvl: 0.08, bellOct: 1, tone: 0.048, air: 0 },
    brillo: { padEvery: 18, padDur: 30, padLvl: 0.04, bellEvery: [7, 12], bellLvl: 0.05, bellOct: 2, tone: 0.034, air: 0.012 },
    noche: { padEvery: 16, padDur: 26, padLvl: 0.07, bellEvery: [6, 12], bellLvl: 0.06, bellOct: 0, tone: 0, air: 0.008 }
  };

  /* ---------- bloques de sonido ---------- */
  var waveCache = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function softWave(ctx) {
    if (waveCache && waveCache.has(ctx)) return waveCache.get(ctx);
    // Armónicos enteros y suaves: el timbre no agrega picos fuera de la serie armónica de cada nota.
    var real = new Float32Array([0, 1, 0.18, 0.06, 0.02]), imag = new Float32Array(real.length);
    var w = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    if (waveCache) waveCache.set(ctx, w);
    return w;
  }
  function env(g, t, a, hold, r, peak) {
    var p = g.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    p.setValueAtTime(peak, t + a + hold);
    p.linearRampToValueAtTime(0, t + a + hold + r);
  }
  function pad(ctx, dest, t, dur, freqs, lvl, cutoff) {
    var f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff; f.Q.value = 0.3; f.connect(dest);
    var g = ctx.createGain(); g.connect(f);
    var a = dur * 0.38, r = dur * 0.42, hold = Math.max(0, dur - a - r);
    env(g, t, a, hold, r, lvl / Math.sqrt(freqs.length));
    freqs.forEach(function (fr) {
      var o = ctx.createOscillator(); o.setPeriodicWave(softWave(ctx)); o.frequency.value = fr; o.connect(g);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }
  function bell(ctx, dest, t, fr, lvl) {
    var g = ctx.createGain(); g.connect(dest);
    var p = g.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(lvl, t + 0.35); p.setTargetAtTime(0, t + 0.4, 1.9);
    [[1, 1], [2, 0.22], [3, 0.06]].forEach(function (h) {
      if (fr * h[0] > 9000) return;
      var o = ctx.createOscillator(), gg = ctx.createGain(); o.type = "sine"; o.frequency.value = fr * h[0]; gg.gain.value = h[1];
      o.connect(gg); gg.connect(g); o.start(t); o.stop(t + 9);
    });
  }
  function noiseBuf(ctx, seed) {
    var n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = rng(seed), last = 0;
    for (var i = 0; i < n; i++) { last = 0.97 * last + 0.03 * (r() * 2 - 1); d[i] = last * 3; }
    return b;
  }
  function impulse(ctx, seconds, seed) {
    var n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate), r = rng(seed);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    return b;
  }

  /* ---------- grafo de un ambiente (sirve en tiempo real y en render sin conexión) ---------- */
  function Scene(ctx, out, amb, opt) {
    this.ctx = ctx; this.amb = amb; this.p = PROF[amb.voz]; this.rnd = rng(opt.seed || 1);
    this.intensity = opt.intensity == null ? 0.5 : opt.intensity;
    this.stem = opt.stem || "mix"; // "mix" | "tone" (solo el tono, para medir)
    var bus = ctx.createGain(); bus.gain.value = 0; bus.connect(out); this.bus = bus;
    var dry = ctx.createGain(); dry.gain.value = 0.75; dry.connect(bus);
    var rv = ctx.createConvolver(); rv.buffer = impulse(ctx, 5, 7); var wet = ctx.createGain(); wet.gain.value = 0.38; rv.connect(wet); wet.connect(bus);
    var mixIn = ctx.createGain(); mixIn.connect(dry); mixIn.connect(rv); this.mixIn = mixIn;
    this.toneGain = null; this.toneOsc = null; this.air = null;
    this.t = { pad: 0, bell: 0, dlg: 0 }; this.ci = 0;
  }
  Scene.prototype.base = function () { return this.amb.hz ? this.amb.hz / 2 : 0; };
  Scene.prototype.cutoff = function () { return lerp(1300, 4200, this.intensity); };
  Scene.prototype.gap = function (range) { var k = lerp(1.6, 0.7, this.intensity); return (range[0] + this.rnd() * (range[1] - range[0])) * k; };
  Scene.prototype.begin = function (t0, fadeIn) {
    var ctx = this.ctx, p = this.p, amb = this.amb;
    this.bus.gain.setValueAtTime(0, t0); this.bus.gain.linearRampToValueAtTime(1, t0 + fadeIn);
    if (amb.hz && p.tone > 0) {
      var tg = ctx.createGain(); tg.gain.value = 0; tg.connect(this.mixIn);
      tg.gain.setValueAtTime(0, t0); tg.gain.linearRampToValueAtTime(this.stem === "tone" ? 0.5 : p.tone, t0 + 4);
      var o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = amb.hz; o.connect(tg); o.start(t0);
      this.toneGain = tg; this.toneOsc = o;
    }
    if (this.stem === "tone") return;
    if (p.air > 0) {
      var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 11); src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = amb.voz === "noche" ? 700 : 2600; bp.Q.value = 0.7;
      var ag = ctx.createGain(); ag.gain.setValueAtTime(0, t0); ag.gain.linearRampToValueAtTime(p.air, t0 + 8);
      src.connect(bp); bp.connect(ag); ag.connect(this.mixIn); src.start(t0); this.air = src;
    }
    this.t.pad = t0 + 0.05; this.t.bell = t0 + 2.5; this.t.dlg = t0 + 4;
  };
  Scene.prototype.chordFreqs = function () {
    var amb = this.amb;
    if (amb.voz === "noche") { var c = NOCHE_PAD[this.ci++ % NOCHE_PAD.length]; return c.map(function (m) { return midi(432, m); }); }
    var set = CH[amb.voz], ch = set[this.ci++ % set.length], b = this.base() / 2;
    return ch.map(function (r) { return b * r; });
  };
  Scene.prototype.bellFreq = function (hi) {
    var amb = this.amb;
    if (amb.voz === "noche") return midi(432, NOCHE_PENTA[Math.floor(this.rnd() * NOCHE_PENTA.length)]);
    var oct = Math.pow(2, (hi ? 1 : 0) + this.p.bellOct - 1);
    return this.base() * 2 * oct * PENTA[Math.floor(this.rnd() * PENTA.length)] / (this.rnd() < 0.5 ? 1 : 2);
  };
  // Programa todos los eventos que empiezan antes de «until».
  Scene.prototype.plan = function (until) {
    if (this.stem === "tone") return;
    var ctx = this.ctx, p = this.p, lvl = lerp(0.75, 1.15, this.intensity);
    while (this.t.pad < until) {
      var dur = p.padDur, freqs = this.chordFreqs();
      pad(ctx, this.mixIn, this.t.pad, dur, freqs, p.padLvl * lvl, this.cutoff());
      if (this.amb.voz === "calido" || this.amb.voz === "noche") pad(ctx, this.mixIn, this.t.pad, dur, [freqs[0] / 2], p.padLvl * 0.6 * lvl, 600);
      this.t.pad += p.padEvery * lerp(1.25, 0.85, this.intensity);
    }
    if (p.bellEvery) while (this.t.bell < until) {
      bell(ctx, this.mixIn, this.t.bell, this.bellFreq(false), p.bellLvl * lvl);
      this.t.bell += this.gap(p.bellEvery);
    }
    if (p.dialog) while (this.t.dlg < until) {
      // voz A (grave) pregunta con dos o tres notas; voz B (aguda) responde unos segundos después
      var t = this.t.dlg, b = this.base(), nA = 2 + Math.floor(this.rnd() * 2);
      for (var i = 0; i < nA; i++) bell(ctx, this.mixIn, t + i * 1.5, b * PENTA[Math.floor(this.rnd() * 4)], p.bellLvl * lvl);
      var tb = t + nA * 1.5 + 2.2, nB = 2 + Math.floor(this.rnd() * 2);
      for (var k = 0; k < nB; k++) bell(ctx, this.mixIn, tb + k * 1.6, b * 2 * PENTA[1 + Math.floor(this.rnd() * 5)], p.bellLvl * 0.85 * lvl);
      this.t.dlg += p.dialog * lerp(1.3, 0.85, this.intensity);
    }
  };
  Scene.prototype.end = function (t, fade) {
    var g = this.bus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
    var self = this;
    setTimeout(function () { try { self.bus.disconnect(); if (self.toneOsc) self.toneOsc.stop(); if (self.air) self.air.stop(); } catch (e) {} }, (fade + 0.3) * 1000);
  };

  /* ---------- reproductor en tiempo real ---------- */
  var ctx = null, master = null, comp = null, scene = null, timerId = 0, ticker = 0;
  var LS = "arc_amb";
  function loadPrefs() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function savePrefs(o) { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) {} }
  var prefs = loadPrefs();
  var S = { status: "idle", amb: null, volume: prefs.vol == null ? 0.7 : prefs.vol, intensity: prefs.int == null ? 0.5 : prefs.int, timerEnd: 0, reason: "", fav: prefs.fav || "" };
  var subs = [];
  function emit() { subs.forEach(function (f) { try { f(S); } catch (e) {} }); }
  var weSuspend = false;

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    ctx = new AC({ latencyHint: "playback" });
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.05; comp.release.value = 0.4;
    master = ctx.createGain(); master.gain.value = 0;
    comp.connect(master); master.connect(ctx.destination);
    ctx.onstatechange = function () {
      if (ctx.state === "interrupted" || (ctx.state === "suspended" && !weSuspend && S.status === "playing")) { S.status = "interrupted"; S.reason = "interrupcion"; emit(); }
    };
    return ctx;
  }
  function tick() {
    if (!scene || !ctx || ctx.state !== "running") return;
    scene.plan(ctx.currentTime + 2);
    if (S.timerEnd) {
      var left = S.timerEnd - Date.now();
      if (left <= 0) { stop("temporizador"); S.status = "ended"; emit(); }
    }
  }
  function rampMaster(to, sec) {
    var t = ctx.currentTime, g = master.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec);
  }
  function volCurve(v) { return Math.pow(Math.max(0, Math.min(1, v)), 1.6) * 0.9; }

  function start(id) {
    var amb = byId(id || S.amb || S.fav || "528-hz"); if (!amb) return false;
    if (!ensure()) return false;
    weSuspend = false;
    var go = function () {
      var now = ctx.currentTime;
      if (scene && scene.amb.id !== amb.id) scene.end(now, 3);
      if (!scene || scene.amb.id !== amb.id) {
        scene = new Scene(ctx, comp, amb, { seed: (Date.now() & 0xffff) + 1, intensity: S.intensity });
        scene.begin(now + 0.05, 3); scene.plan(now + 2);
      }
      rampMaster(volCurve(S.volume), S.status === "playing" ? 0.6 : 2.5);
      S.status = "playing"; S.amb = amb.id; S.reason = ""; emit();
      if (!ticker) ticker = setInterval(tick, 250);
    };
    if (ctx.state !== "running") ctx.resume().then(go, go); else go();
    return true;
  }
  function pause(reason) {
    if (!ctx || S.status !== "playing") return;
    rampMaster(0, 0.8); S.status = "paused"; S.reason = reason || ""; emit();
    weSuspend = true;
    setTimeout(function () { if (S.status !== "playing" && ctx.state === "running") ctx.suspend(); }, 900);
  }
  function resume() { if (S.amb) start(S.amb); }
  function toggle() { if (S.status === "playing") pause(); else start(); }
  function stop(reason) {
    if (!ctx) { S.status = "idle"; emit(); return; }
    var t = ctx.currentTime; rampMaster(0, 1.2);
    if (scene) { scene.end(t, 1.2); scene = null; }
    S.status = "idle"; S.reason = reason || ""; S.timerEnd = 0; clearTimeout(timerId); emit();
    weSuspend = true; setTimeout(function () { if (S.status === "idle" && ctx.state === "running") ctx.suspend(); }, 1500);
  }
  function setVolume(v) { S.volume = Math.max(0, Math.min(1, +v)); prefs.vol = S.volume; savePrefs(prefs); if (ctx && S.status === "playing") rampMaster(volCurve(S.volume), 0.25); emit(); }
  function setIntensity(v) { S.intensity = Math.max(0, Math.min(1, +v)); prefs.int = S.intensity; savePrefs(prefs); if (scene) scene.intensity = S.intensity; emit(); }
  // Temporizador con fundido: los últimos 30 s (o la mitad si es más corto) bajan a silencio.
  function setTimer(min) {
    clearTimeout(timerId); S.timerEnd = 0;
    if (min > 0 && ctx) {
      S.timerEnd = Date.now() + min * 60000;
      var fade = Math.min(30, min * 30);
      timerId = setTimeout(function () { if (S.status === "playing") rampMaster(0, fade); }, Math.max(0, min * 60000 - fade * 1000));
    }
    emit();
  }
  function setFav(id) { S.fav = id || ""; prefs.fav = S.fav; savePrefs(prefs); emit(); }
  // Escucha breve del tono aislado: senoidal pura a volumen bajo, 6 s, con fundidos de 1 s. Baja el ambiente mientras suena.
  function previewTone(hz, sec) {
    if (!ensure()) return;
    sec = sec || 6; weSuspend = false;
    var play = function () {
      var t = ctx.currentTime, g = ctx.createGain(), o = ctx.createOscillator();
      o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06 * volCurve(Math.max(S.volume, 0.5)) / 0.9, t + 1);
      g.gain.setValueAtTime(g.gain.value, t + sec - 1); g.gain.linearRampToValueAtTime(0, t + sec);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + sec + 0.05);
      if (scene && S.status === "playing") { var bg = scene.bus.gain; bg.cancelScheduledValues(t); bg.setValueAtTime(bg.value, t); bg.linearRampToValueAtTime(0.25, t + 0.8); bg.setValueAtTime(0.25, t + sec - 0.5); bg.linearRampToValueAtTime(1, t + sec + 1.5); }
    };
    if (ctx.state !== "running") ctx.resume().then(play, play); else play();
  }
  // Cambiar de pantalla no detiene el audio. Al bloquear el teléfono o pasar la app a segundo plano, se funde y queda en pausa.
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", function () {
    if (document.hidden && S.status === "playing") pause("segundo-plano");
  });

  /* ---------- render sin conexión (medición reproducible) ---------- */
  function renderOffline(id, seconds, opt) {
    opt = opt || {};
    var amb = byId(id), OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    var sr = opt.sampleRate || 48000, c = new OAC(1, Math.floor(sr * seconds), sr);
    var cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.knee.value = 12; cp.ratio.value = 3; cp.attack.value = 0.05; cp.release.value = 0.4;
    var g = c.createGain(); g.gain.value = 0.9; cp.connect(g); g.connect(c.destination);
    var sc = new Scene(c, cp, amb, { seed: opt.seed || 1234, intensity: opt.intensity == null ? 0.5 : opt.intensity, stem: opt.stem || "mix" });
    sc.begin(0, 2); sc.plan(seconds);
    return c.startRendering().then(function (buf) { return { sampleRate: sr, data: buf.getChannelData(0) }; });
  }

  root.DFD = {
    ambientes: AMB, byId: byId, start: start, pause: pause, resume: resume, toggle: toggle, stop: stop,
    setVolume: setVolume, setIntensity: setIntensity, setTimer: setTimer, setFav: setFav, previewTone: previewTone,
    state: function () { return S; }, on: function (f) { subs.push(f); return function () { subs = subs.filter(function (x) { return x !== f; }); }; },
    renderOffline: renderOffline, supported: function () { return !!(root.AudioContext || root.webkitAudioContext); }
  };
})(typeof window !== "undefined" ? window : globalThis);
