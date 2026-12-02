/* Polaris Selector · app */
(() => {
  "use strict";
  const S = window.Selector, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const LS = "polaris-selector-v3", TRIAL_DAYS = 30;
  const FREE = { records: 40, sets: 3, slots: 6, listens: 5 };
  const BUY = "https://licencias.polarissoundlab.com/buy/SELECTOR";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10);
  /** MusicBrainz asks for one request a second and answers 503 when busy: wait and try again */
  async function mb(url, tries = 4) {
    for (let i = 0; i < tries; i++) {
      const r = await fetch(url, { headers: { Accept: "application/json" } }).catch(() => null);
      if (r && r.ok) return r.json();
      if (r && r.status !== 503 && r.status !== 429) throw new Error("mb " + r.status);
      await new Promise((ok) => setTimeout(ok, 1200 * (i + 1)));
    }
    throw new Error("busy");
  }

  // ------------------------------------------------------------ words
  const W = {
    en: {
      "nav.crate": "Crate", "nav.oracle": "Oracle", "nav.booth": "Booth", "nav.journal": "Journal", "nav.tools": "Tools",
      "crate.eye": "Your crate", "crate.h": "Every record you own, <em>read like a star chart.</em>",
      "crate.lede": "Search by artist, album or barcode. Then let the needle play and Polaris reads the tempo and the key by ear.",
      "crate.ph": "Artist, album, or barcode…", "crate.find": "Find", "crate.manual": "Add by hand", "crate.filter": "Filter: artist, title, genre, 8A, 120…",
      "crate.export": "Back up", "crate.import": "Restore", "crate.empty": "Your crate is empty. Find your first record above – or try the demo crate.", "crate.demo": "Load the demo crate",
      "sort.added": "Newest", "sort.artist": "Artist", "sort.bpm": "Tempo",
      "oracle.eye": "The oracle", "oracle.h": "Tell it the room. <em>It reads the set.</em>", "oracle.where": "Where are you playing?", "oracle.mood": "What should it feel like?",
      "oracle.count": "Records", "oracle.range": "Pitch range", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consult the oracle",
      "journal.eye": "Journal", "journal.h": "Every night teaches <em>the next one.</em>", "journal.lede": "Rate your sets and mark the records that lit the room. The oracle learns from them.",
      "tools.eye": "Tools", "tools.h": "The selector's <em>instruments.</em>", "tools.listen": "Listen", "tools.listenL": "Hold the phone near the speaker for 20 seconds. Polaris reads the tempo, the key and the energy.",
      "tools.listenGo": "Listen", "tools.tap": "Tap tempo", "tools.tapL": "tap with the kick", "tools.reset": "Reset", "tools.pitch": "Pitch", "tools.from": "Record BPM", "tools.to": "Target BPM",
      "tools.wheel": "Camelot wheel", "tools.wheelL": "Tap a key: the bright ones mix with it.",
      "foot.more": "More from the lab", "foot.pro": "Polaris Selector Pro",
      venues: { restaurant: "Restaurant", cafe: "Café", gym: "Gym", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Warm", dark: "Dark", euphoric: "Euphoric", deep: "Deep", groovy: "Groovy", dreamy: "Dreamy" },
      trial: (d) => `Trial · ${d} days`, free: "Free · Go Pro", pro: "Pro ✦",
      listening: "Listening…", heard: "Heard", conf: "confidence", micNo: "The microphone is off. Allow it in the browser to listen.",
      listenLimit: (n) => `Free plan: ${n} listens a month. Pro listens without limit.`,
      added: "Added to your crate", busy: "The music archive is busy right now. Try again in a minute, or add it by hand.", saved: "Saved", deleted: "Deleted", noRes: "Nothing found. Try fewer words, or add it by hand.", searching: "Searching the archives…",
      edit: "Edit record", artist: "Artist", title: "Title", label: "Label", year: "Year", genre: "Genre", notes: "Notes", tracks: "Tracks", addTrack: "+ Track",
      save: "Save", del: "Delete", cancel: "Cancel", side: "Side", track: "Track", bpm: "BPM", key: "Key", energy: "Energy", listenT: "Listen to this track", fireT: "Fires the room",
      discogs: "Find on Discogs", needData: "Give some tracks a tempo, a key or an energy first – or use Listen.",
      score: "MIX SCORE", flow: "flow", fit: "fits the room", swap: "Swap", pitchTo: "pitch", mixQ: "mix", openBooth: "Play it in the Booth", saveSet: "Save to the Journal", again: "Read again",
      boothEmpty: "Nothing in the booth yet. Ask the oracle for a set first.", nowPlaying: "NOW PLAYING", upNext: "Up next", prev: "◂ Back", nextB: "Next ▸", end: "End of the set",
      jEmpty: "No sets yet. Save one from the oracle and rate it after the gig.", tracksN: (n) => `${n} records`, open: "Open", rate: "How did it go?",
      limitRec: (n) => `Free plan: up to ${n} records. Pro keeps your whole collection.`, limitSet: (n) => `Free plan: ${n} saved sets. Pro keeps every night.`,
      limitSlots: (n) => `Free plan: sets of up to ${n} records. Pro reads whole nights.`, limitBooth: "The Booth is part of Pro.",
      proH: "Polaris Selector <em>Pro</em>", proL: "One payment, yours for good. No subscription, no account.",
      planFree: "Free", planPro: "Pro", forever: "forever", once: "once",
      freeL: [`Up to ${FREE.records} records`, `Sets of up to ${FREE.slots} records`, `${FREE.sets} saved sets`, `${FREE.listens} listens a month`, "Tools and the Camelot wheel"],
      proL2: ["Your whole collection", "Sets of up to 40 records", "Every night in the Journal – the oracle learns", "Listen without limit", "The Booth: play the set live", "Every update"],
      buy: "Get Pro · US$29", haveKey: "I have a key", email: "E-mail you paid with", keyL: "Licence key", activate: "Activate", badKey: "That key doesn't match this e-mail. Copy it again, whole.",
      thanks: "Pro is yours. Thank you for backing Polaris Sound Lab.", trialLeft: (d) => `${d} days left of the full trial.`, trialOver: "Your trial ended – your crate stays yours.", already: "Pro is active on this device.",
      backup: "Backup saved", restored: "Crate restored", badFile: "That file is not a Polaris Selector backup.",
      manualRec: "New record", tap: "tap", pcOut: (p, ok) => ok ? `Set the pitch to <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b> – past the fader, try half or double time`,
    },
    es: {
      "nav.crate": "Discos", "nav.oracle": "Oráculo", "nav.booth": "Cabina", "nav.journal": "Bitácora", "nav.tools": "Herramientas",
      "crate.eye": "Tu colección", "crate.h": "Cada disco que tienes, <em>leído como un mapa de estrellas.</em>",
      "crate.lede": "Busca por artista, disco o código de barras. Luego deja sonar la aguja y Polaris lee el tempo y la tonalidad de oído.",
      "crate.ph": "Artista, disco o código de barras…", "crate.find": "Buscar", "crate.manual": "Agregar a mano", "crate.filter": "Filtra: artista, título, género, 8A, 120…",
      "crate.export": "Respaldar", "crate.import": "Restaurar", "crate.empty": "Tu colección está vacía. Busca tu primer disco arriba, o prueba la colección demo.", "crate.demo": "Cargar la colección demo",
      "sort.added": "Recientes", "sort.artist": "Artista", "sort.bpm": "Tempo",
      "oracle.eye": "El oráculo", "oracle.h": "Dile el lugar. <em>Él lee el set.</em>", "oracle.where": "¿Dónde vas a tocar?", "oracle.mood": "¿Cómo debe sentirse?",
      "oracle.count": "Discos", "oracle.range": "Rango del pitch", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consultar al oráculo",
      "journal.eye": "Bitácora", "journal.h": "Cada noche le enseña <em>a la siguiente.</em>", "journal.lede": "Califica tus sets y marca los discos que encendieron la pista. El oráculo aprende de ellos.",
      "tools.eye": "Herramientas", "tools.h": "Los instrumentos <em>del selector.</em>", "tools.listen": "Escuchar", "tools.listenL": "Acerca el teléfono a la bocina 20 segundos. Polaris lee el tempo, la tonalidad y la energía.",
      "tools.listenGo": "Escuchar", "tools.tap": "Tap tempo", "tools.tapL": "toca con el bombo", "tools.reset": "Reiniciar", "tools.pitch": "Pitch", "tools.from": "BPM del disco", "tools.to": "BPM objetivo",
      "tools.wheel": "Rueda Camelot", "tools.wheelL": "Toca una tonalidad: las que brillan mezclan con ella.",
      "foot.more": "Más del laboratorio", "foot.pro": "Polaris Selector Pro",
      venues: { restaurant: "Restaurante", cafe: "Cafetería", gym: "Gimnasio", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Cálido", dark: "Oscuro", euphoric: "Eufórico", deep: "Profundo", groovy: "Groovy", dreamy: "Onírico" },
      trial: (d) => `Prueba · ${d} días`, free: "Gratis · Hazte Pro", pro: "Pro ✦",
      listening: "Escuchando…", heard: "Escuché", conf: "certeza", micNo: "El micrófono está apagado. Permítelo en el navegador para escuchar.",
      listenLimit: (n) => `Plan gratis: ${n} escuchas al mes. Pro escucha sin límite.`,
      added: "Agregado a tu colección", busy: "El archivo de música está ocupado. Intenta en un minuto o agrégalo a mano.", saved: "Guardado", deleted: "Borrado", noRes: "No encontré nada. Prueba con menos palabras o agrégalo a mano.", searching: "Buscando en los archivos…",
      edit: "Editar disco", artist: "Artista", title: "Título", label: "Sello", year: "Año", genre: "Género", notes: "Notas", tracks: "Tracks", addTrack: "+ Track",
      save: "Guardar", del: "Borrar", cancel: "Cancelar", side: "Lado", track: "Track", bpm: "BPM", key: "Tono", energy: "Energía", listenT: "Escuchar este track", fireT: "Enciende la pista",
      discogs: "Buscar en Discogs", needData: "Primero dale a algunos tracks tempo, tonalidad o energía, o usa Escuchar.",
      score: "PUNTAJE", flow: "fluidez", fit: "va con el lugar", swap: "Cambiar", pitchTo: "pitch", mixQ: "mezcla", openBooth: "Tocarlo en la Cabina", saveSet: "Guardar en la Bitácora", again: "Leer otra vez",
      boothEmpty: "Aún no hay nada en la cabina. Pídele un set al oráculo.", nowPlaying: "SONANDO", upNext: "Sigue", prev: "◂ Atrás", nextB: "Siguiente ▸", end: "Fin del set",
      jEmpty: "Aún no hay sets. Guarda uno desde el oráculo y califícalo después de tocar.", tracksN: (n) => `${n} discos`, open: "Abrir", rate: "¿Cómo te fue?",
      limitRec: (n) => `Plan gratis: hasta ${n} discos. Pro guarda toda tu colección.`, limitSet: (n) => `Plan gratis: ${n} sets guardados. Pro guarda cada noche.`,
      limitSlots: (n) => `Plan gratis: sets de hasta ${n} discos. Pro lee noches completas.`, limitBooth: "La Cabina es parte de Pro.",
      proH: "Polaris Selector <em>Pro</em>", proL: "Un solo pago, tuyo para siempre. Sin suscripción, sin cuenta.",
      planFree: "Gratis", planPro: "Pro", forever: "siempre", once: "un pago",
      freeL: [`Hasta ${FREE.records} discos`, `Sets de hasta ${FREE.slots} discos`, `${FREE.sets} sets guardados`, `${FREE.listens} escuchas al mes`, "Herramientas y rueda Camelot"],
      proL2: ["Toda tu colección", "Sets de hasta 40 discos", "Cada noche en la Bitácora: el oráculo aprende", "Escuchar sin límite", "La Cabina: toca el set en vivo", "Todas las actualizaciones"],
      buy: "Obtener Pro · US$29", haveKey: "Ya tengo una clave", email: "Correo con el que pagaste", keyL: "Clave de licencia", activate: "Activar", badKey: "Esa clave no corresponde a este correo. Cópiala otra vez completa.",
      thanks: "Pro es tuyo. Gracias por apoyar a Polaris Sound Lab.", trialLeft: (d) => `Te quedan ${d} días de prueba completa.`, trialOver: "Terminó tu prueba: tu colección sigue siendo tuya.", already: "Pro está activo en este equipo.",
      backup: "Respaldo guardado", restored: "Colección restaurada", badFile: "Ese archivo no es un respaldo de Polaris Selector.",
      manualRec: "Disco nuevo", tap: "toca", pcOut: (p, ok) => ok ? `Pon el pitch en <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b>: se pasa del fader, prueba medio o doble tempo`,
    },
  };

  // ------------------------------------------------------------ state
  const st = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
  st.records ||= []; st.log ||= []; st.first ||= Date.now(); st.lang ||= (navigator.language || "").toLowerCase().startsWith("es") ? "es" : "en";
  st.oracle ||= { venue: "club", mood: "groovy", count: 10, range: 8, keylock: false }; st.listens ||= { m: "", n: 0 };
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch {} };
  const t = (k, ...a) => { const v = W[st.lang][k] ?? W.en[k] ?? k; return typeof v === "function" ? v(...a) : v; };
  let isPro = false;
  const trialDays = () => Math.max(0, TRIAL_DAYS - Math.floor((Date.now() - st.first) / 864e5));
  const full = () => isPro || trialDays() > 0;
  const toast = (m) => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove("on"), 2800); };

  // ------------------------------------------------------------ sky
  (() => {
    const c = $("#sky"), g = c.getContext("2d"); let stars = [], w, h;
    const size = () => { w = c.width = innerWidth * devicePixelRatio; h = c.height = innerHeight * devicePixelRatio; stars = Array.from({ length: Math.round(w * h / 9000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.3 + .2, p: Math.random() * 6.28, s: .3 + Math.random() })); };
    size(); addEventListener("resize", size);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (ts) => {
      g.clearRect(0, 0, w, h);
      for (const s of stars) { const a = .25 + .55 * (0.5 + 0.5 * Math.sin(s.p + ts / 1000 * s.s)); g.fillStyle = `rgba(240,225,190,${a})`; g.beginPath(); g.arc(s.x, s.y, s.r * devicePixelRatio, 0, 6.28); g.fill(); }
      if (!still) requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  })();

  // ------------------------------------------------------------ chrome
  function paintWords() {
    document.documentElement.lang = st.lang;
    $$("[data-i]").forEach((e) => { const v = t(e.dataset.i); if (typeof v === "string") e.innerHTML = v; });
    $$("[data-ip]").forEach((e) => e.placeholder = t(e.dataset.ip));
    $("#lang").textContent = st.lang === "es" ? "EN" : "ES";
    paintPlan();
  }
  function paintPlan() {
    const p = $("#plan"); p.classList.toggle("pro", isPro);
    p.textContent = isPro ? t("pro") : trialDays() > 0 ? t("trial", trialDays()) : t("free");
  }
  $("#lang").onclick = () => { st.lang = st.lang === "es" ? "en" : "es"; save(); paintWords(); route(); };
  $("#plan").onclick = $("#footPro").onclick = (e) => { e.preventDefault(); proModal(); };

  function route() {
    const v = (location.hash || "#crate").slice(1).split("/")[0];
    const id = ["crate", "oracle", "booth", "journal", "tools"].includes(v) ? v : "crate";
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
    $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === id));
    ({ crate: renderCrate, oracle: renderOracle, booth: renderBooth, journal: renderJournal, tools: renderTools })[id]();
  }
  $$("#nav button").forEach((b) => b.onclick = () => { location.hash = b.dataset.v; });
  addEventListener("hashchange", route);

  function modal(html, onOpen) { $("#mbody").innerHTML = html; $("#modal").hidden = false; onOpen && onOpen($("#mbody")); }
  const closeModal = () => { $("#modal").hidden = true; stopListen(); };
  $("#mclose").onclick = closeModal; $("#modal").onclick = (e) => { if (e.target.id === "modal") closeModal(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  // ------------------------------------------------------------ crate
  const coverHtml = (r, cls = "cover") => `<div class="${cls}">${r.cover ? `<img src="${esc(r.cover)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${r.cover ? "" : `<div class="lbl">${esc(r.title || "")}</div>`}</div>`;
  const recTags = (r) => {
    const tr = (r.tracks || []).filter((x) => x.bpm || x.key);
    const bpms = tr.map((x) => x.bpm).filter(Boolean), keys = [...new Set(tr.map((x) => x.key).filter(Boolean))].slice(0, 3);
    return `${bpms.length ? `<span class="tag b">${Math.round(Math.min(...bpms))}${Math.max(...bpms) - Math.min(...bpms) > 1 ? "–" + Math.round(Math.max(...bpms)) : ""}</span>` : ""}${keys.map((k) => `<span class="tag k">${k}</span>`).join("")}${(r.tracks || []).some((x) => x.fire) ? `<span class="tag f">✦</span>` : ""}`;
  };
  function renderCrate() {
    const f = ($("#filter").value || "").toLowerCase(), sort = $("#sort").value;
    let list = st.records.filter((r) => !f || [r.artist, r.title, r.label, r.genre, ...(r.tracks || []).flatMap((x) => [x.title, x.key, x.bpm && Math.round(x.bpm)])].join(" ").toLowerCase().includes(f));
    list = list.sort(sort === "artist" ? (a, b) => (a.artist || "").localeCompare(b.artist || "") : sort === "bpm" ? (a, b) => avgBpm(a) - avgBpm(b) : (a, b) => (b.added || 0) - (a.added || 0));
    $("#crateGrid").innerHTML = list.map((r, i) => `<div class="card" data-id="${r.id}" style="animation-delay:${Math.min(i, 20) * 25}ms">${coverHtml(r)}<div class="meta"><b>${esc(r.title)}</b><small>${esc(r.artist)}</small><div class="tags">${recTags(r)}</div></div></div>`).join("");
    $$("#crateGrid .card").forEach((c) => c.onclick = () => editRecord(st.records.find((r) => r.id === c.dataset.id)));
    $("#crateEmpty").style.display = st.records.length ? "none" : "";
    $("#crateMeter").innerHTML = full() ? `<b>${st.records.length}</b> ${st.lang === "es" ? "discos" : "records"}` : `<b>${st.records.length}</b> / ${FREE.records}`;
  }
  const avgBpm = (r) => { const b = (r.tracks || []).map((x) => x.bpm).filter(Boolean); return b.length ? b.reduce((a, c) => a + c, 0) / b.length : 999; };
  $("#filter").oninput = renderCrate; $("#sort").onchange = renderCrate;

  const canAddRecord = () => { if (full() || st.records.length < FREE.records) return true; upsell(t("limitRec", FREE.records)); return false; };

  $("#search").onsubmit = async (e) => {
    e.preventDefault(); const q = $("#q").value.trim(); if (!q) return;
    const out = $("#results"); out.innerHTML = `<p class="lede">${t("searching")}</p>`;
    const query = /^\d{8,14}$/.test(q.replace(/\s/g, "")) ? `barcode:${q.replace(/\s/g, "")}` : q;
    try {
      const j = await mb(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(query)}&fmt=json&limit=8`); const rel = (j.releases || []);
      if (!rel.length) { out.innerHTML = `<p class="lede">${t("noRes")}</p>`; return; }
      out.innerHTML = rel.map((x) => `<div class="res" data-id="${x.id}"><img src="https://coverartarchive.org/release/${x.id}/front-250" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">
        <div><b>${esc(x.title)}</b><small>${esc((x["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join(""))} · ${esc(x.date || "")} · ${esc(((x["label-info"] || [])[0] || {}).label?.name || "")} · ${esc((x.media || []).map((m) => m.format).filter(Boolean).join("+"))}</small></div></div>`).join("");
      $$(".res", out).forEach((el) => el.onclick = () => addFromMB(el.dataset.id));
    } catch (e) { out.innerHTML = `<p class="lede">${e.message === "busy" ? t("busy") : t("noRes")}</p>`; }
  };
  async function addFromMB(id) {
    if (!canAddRecord()) return;
    try {
      const j = await mb(`https://musicbrainz.org/ws/2/release/${id}?inc=recordings+labels+artist-credits+release-groups+genres+tags&fmt=json`);
      const genre = ((j["release-group"] || {}).genres || j.genres || []).sort((a, b) => b.count - a.count).map((g) => g.name).slice(0, 2).join(", ");
      const tracks = [];
      (j.media || []).forEach((m, mi) => (m.tracks || []).forEach((tr) => tracks.push({ pos: tr.number || `${mi + 1}.${tr.position}`, title: tr.title, bpm: 0, key: "", energy: 0 })));
      const rec = { id: uid(), mbid: id, artist: (j["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join(""), title: j.title, label: ((j["label-info"] || [])[0] || {}).label?.name || "",
        year: (j.date || "").slice(0, 4), genre, cover: `https://coverartarchive.org/release/${id}/front-250`, tracks, added: Date.now() };
      st.records.push(rec); save(); $("#results").innerHTML = ""; $("#q").value = ""; toast(t("added")); renderCrate(); editRecord(rec);
    } catch { toast(t("noRes")); }
  }
  $("#manual").onclick = () => { if (!canAddRecord()) return; const rec = { id: uid(), artist: "", title: "", tracks: [{ pos: "A1", title: "", bpm: 0, key: "", energy: 0 }], added: Date.now(), _new: true }; editRecord(rec); };

  function editRecord(r) {
    const isNew = !st.records.includes(r);
    const row = (x, i) => `<div class="trk" data-row="${i}">
      <input value="${esc(x.pos || "")}" data-f="pos" aria-label="${t("side")}">
      <input class="wide" value="${esc(x.title || "")}" data-f="title" placeholder="${t("track")}">
      <input value="${x.bpm || ""}" data-f="bpm" inputmode="decimal" placeholder="${t("bpm")}">
      <input value="${esc(x.key || "")}" data-f="key" placeholder="8A / Am">
      <select data-f="energy" aria-label="${t("energy")}"><option value="0">–</option>${[...Array(10)].map((_, k) => `<option ${x.energy == k + 1 ? "selected" : ""}>${k + 1}</option>`).join("")}</select>
      <button class="icon" data-act="listen" title="${t("listenT")}">◉</button>
      <button class="icon fire ${x.fire ? "on" : ""}" data-act="fire" title="${t("fireT")}">✦</button></div>`;
    modal(`<div class="eyebrow">${isNew ? t("manualRec") : t("edit")}</div>
      <div class="ed">${coverHtml(r)}<div class="fields">
        <label>${t("artist")}<input id="eArtist" value="${esc(r.artist)}"></label><label>${t("title")}<input id="eTitle" value="${esc(r.title)}"></label>
        <label>${t("label")}<input id="eLabel" value="${esc(r.label || "")}"></label><label>${t("year")}<input id="eYear" value="${esc(r.year || "")}"></label>
        <label>${t("genre")}<input id="eGenre" value="${esc(r.genre || "")}" placeholder="house, disco…"></label>
        <label>&nbsp;<a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.discogs.com/search/?q=${encodeURIComponent((r.artist || "") + " " + (r.title || ""))}&type=release">${t("discogs")} ↗</a></label>
      </div></div>
      <div class="trk trh"><span>${t("side")}</span><span>${t("track")}</span><span>${t("bpm")}</span><span>${t("key")}</span><span>${t("energy")}</span><span></span><span></span></div>
      <div id="eTracks">${(r.tracks || []).map(row).join("")}</div>
      <button class="btn ghost sm" id="eAdd">${t("addTrack")}</button>
      <div id="eListen" class="readout"></div>
      <label style="display:block;margin-top:14px;font-size:12px;color:var(--mute)">${t("notes")}<textarea id="eNotes" rows="2">${esc(r.notes || "")}</textarea></label>
      <div class="actions"><button class="btn gold" id="eSave">${t("save")}</button>${isNew ? "" : `<button class="btn ghost" id="eDel">${t("del")}</button>`}</div>`, (m) => {
      const tracks = (r.tracks || []).map((x) => ({ ...x }));
      const bind = () => {
        $$(".trk[data-row]", m).forEach((rowEl) => {
          const i = +rowEl.dataset.row;
          $$("[data-f]", rowEl).forEach((inp) => inp.onchange = () => {
            const f = inp.dataset.f; let v = inp.value;
            if (f === "bpm") v = parseFloat(v.replace(",", ".")) || 0; if (f === "energy") v = +v; if (f === "key") { v = S.parseKey(v); inp.value = v; }
            tracks[i][f] = v;
          });
          $("[data-act=fire]", rowEl).onclick = (e) => { tracks[i].fire = !tracks[i].fire; e.currentTarget.classList.toggle("on", tracks[i].fire); };
          $("[data-act=listen]", rowEl).onclick = () => listen($("#eListen", m), (res) => {
            Object.assign(tracks[i], { bpm: res.bpm || tracks[i].bpm, key: res.key || tracks[i].key, energy: res.energy || tracks[i].energy });
            $("[data-f=bpm]", rowEl).value = tracks[i].bpm || ""; $("[data-f=key]", rowEl).value = tracks[i].key || ""; $("[data-f=energy]", rowEl).value = tracks[i].energy || 0;
          });
        });
      };
      bind();
      $("#eAdd", m).onclick = () => { tracks.push({ pos: "", title: "", bpm: 0, key: "", energy: 0 }); $("#eTracks", m).insertAdjacentHTML("beforeend", row(tracks[tracks.length - 1], tracks.length - 1)); bind(); };
      $("#eSave", m).onclick = () => {
        Object.assign(r, { artist: $("#eArtist", m).value.trim(), title: $("#eTitle", m).value.trim(), label: $("#eLabel", m).value.trim(), year: $("#eYear", m).value.trim(),
          genre: $("#eGenre", m).value.trim().toLowerCase(), notes: $("#eNotes", m).value, tracks: tracks.filter((x) => x.title || x.bpm || x.key) });
        delete r._new; if (isNew) st.records.push(r); save(); closeModal(); toast(t("saved")); renderCrate();
      };
      const del = $("#eDel", m); if (del) del.onclick = () => { st.records = st.records.filter((x) => x !== r); save(); closeModal(); toast(t("deleted")); renderCrate(); };
    });
  }

  $("#exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "polaris-selector", v: 3, records: st.records, log: st.log }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `polaris-selector-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast(t("backup"));
  };
  $("#importFile").onchange = async (e) => {
    try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== "polaris-selector" || !Array.isArray(j.records)) throw 0;
      const ids = new Set(st.records.map((r) => r.id)); st.records.push(...j.records.filter((r) => !ids.has(r.id)));
      const lids = new Set(st.log.map((s) => s.id)); st.log.push(...(j.log || []).filter((s) => !lids.has(s.id))); save(); toast(t("restored")); renderCrate();
    } catch { toast(t("badFile")); } e.target.value = "";
  };
  $("#demoBtn").onclick = () => {
    const G = ["house", "disco", "funk", "soul", "techno", "downtempo", "jazz", "electro"], K = ["8A", "9A", "10A", "8B", "5A", "11A", "4A", "7A", "12A", "9B", "6A", "3A"];
    const names = [["Night Swim", "Selene Ortega"], ["Copper Sun", "Los Satélites"], ["Velvet Hour", "Mara Quill"], ["Dust & Neon", "Kinetic Bureau"], ["Low Tide", "Halcyon Trio"], ["Polar Drive", "Unit 7"],
      ["Golden Static", "Orquesta Lunar"], ["Slow Comet", "Ines Bravo"], ["Red Room", "The Night Shift"], ["Fathom", "Deep Assembly"], ["Sunday Salt", "Kiko & The Waves"], ["Iron Bloom", "Vektor"],
      ["Mezcal Moon", "Ritmo Austral"], ["Paper Planets", "Juno Field"], ["Cenote", "Polaris Allstars"], ["Afterglow", "Lumen Club"]];
    st.records.push(...names.map(([title, artist], i) => ({ id: uid(), artist, title, genre: G[i % G.length], demo: true, added: Date.now() - i * 1000,
      tracks: [{ pos: "A1", title: title + " (Vocal)", bpm: 92 + (i * 7) % 40, key: K[i % 12], energy: 2 + (i * 3) % 8 }, { pos: "B1", title: title + " (Dub)", bpm: 116 + (i * 3) % 14, key: K[(i + 5) % 12], energy: 4 + (i * 5) % 6 }] })));
    save(); renderCrate();
  };

  // ------------------------------------------------------------ listen
  let micStream = null, micCtx = null;
  function stopListen() { if (micStream) micStream.getTracks().forEach((x) => x.stop()); if (micCtx) micCtx.close().catch(() => {}); micStream = micCtx = null; $$(".orb").forEach((o) => o.classList.remove("on")); }
  async function listen(out, done, secs = 20) {
    const m = new Date().toISOString().slice(0, 7); if (st.listens.m !== m) st.listens = { m, n: 0 };
    if (!full() && st.listens.n >= FREE.listens) { upsell(t("listenLimit", FREE.listens)); return; }
    stopListen();
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch { out.innerHTML = t("micNo"); return; }
    micCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = micCtx.createMediaStreamSource(micStream), proc = micCtx.createScriptProcessor(4096, 1, 1), chunks = []; let got = 0;
    const total = Math.round(micCtx.sampleRate * secs);
    $$(".orb").forEach((o) => o.classList.add("on"));
    src.connect(proc); proc.connect(micCtx.destination);
    const t0 = Date.now(), tick = setInterval(() => { out.innerHTML = `${t("listening")} ${Math.max(0, secs - Math.round((Date.now() - t0) / 1000))}s`; }, 250);
    proc.onaudioprocess = (e) => {
      if (got >= total) return; const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); got += d.length;
      if (got >= total) {
        clearInterval(tick); const sr0 = micCtx.sampleRate; stopListen();
        const pcm = new Float32Array(got); let o = 0; for (const c of chunks) { pcm.set(c, o); o += c.length; }
        const step = sr0 >= 88000 ? 4 : 2, sr = sr0 / step, ds = new Float32Array(Math.floor(pcm.length / step));
        for (let i = 0; i < ds.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += pcm[i * step + k]; ds[i] = s / step; }
        setTimeout(() => {
          const bpm = S.detectBPM(ds, sr), key = S.detectKey(ds, sr), energy = S.detectEnergy(ds, sr, bpm);
          st.listens.n++; save();
          out.innerHTML = `${t("heard")} <b>${bpm || "–"}</b> BPM · <b>${key.key}</b> (${key.name}) · ${t("energy")} <b>${energy}</b> <small>· ${t("conf")} ${Math.round(key.confidence * 100)}%</small>`;
          done && done({ bpm, key: key.key, energy });
        }, 30);
      }
    };
  }

  // ------------------------------------------------------------ oracle
  const ICON = {
    restaurant: '<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 2-2 6 0 8v10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    cafe: '<path d="M4 8h12v5a5 5 0 01-10 0zM16 9h2a2.5 2.5 0 010 5h-2M8 2c-1 1.5 1 2 0 3.5M12 2c-1 1.5 1 2 0 3.5M3 21h15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    gym: '<path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    club: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/><path d="M12 3v4M21 12h-4M12 21v-4M3 12h4" stroke="currentColor" stroke-width="1.2"/>',
    bar: '<path d="M5 4h14l-7 8zM12 12v7M8 20h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    ambient: '<path d="M3 15c3-4 6-4 9 0s6 4 9 0M3 10c3-4 6-4 9 0s6 4 9 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  };
  let lastResult = null, openAlt = -1;
  function renderOracle() {
    const o = st.oracle;
    $("#venues").innerHTML = Object.keys(S.VENUES).map((v) => `<button class="venue ${o.venue === v ? "on" : ""}" data-v="${v}"><svg viewBox="0 0 24 24">${ICON[v]}</svg><b>${t("venues")[v]}</b><small>${S.VENUES[v].bpm.join("–")} BPM</small></button>`).join("");
    $$("#venues .venue").forEach((b) => b.onclick = () => { o.venue = b.dataset.v; save(); renderOracle(); });
    $("#moods").innerHTML = Object.keys(S.MOODS).map((m) => `<button class="chip ${o.mood === m ? "on" : ""}" data-m="${m}">${t("moods")[m]}</button>`).join("");
    $$("#moods .chip").forEach((b) => b.onclick = () => { o.mood = o.mood === b.dataset.m ? "" : b.dataset.m; save(); renderOracle(); });
    $("#count").value = o.count; $("#countV").textContent = o.count + (!full() && o.count > FREE.slots ? " 🔒" : ""); $("#range").value = o.range; $("#keylock").checked = o.keylock;
    if (lastResult) paintSet(); else $("#setOut").innerHTML = "";
  }
  $("#count").oninput = (e) => { st.oracle.count = +e.target.value; $("#countV").textContent = st.oracle.count + (!full() && st.oracle.count > FREE.slots ? " 🔒" : ""); save(); };
  $("#range").onchange = (e) => { st.oracle.range = +e.target.value; save(); };
  $("#keylock").onchange = (e) => { st.oracle.keylock = e.target.checked; save(); };
  const learned = () => S.learn(st.log);
  $("#consult").onclick = () => {
    const o = st.oracle;
    if (!S.flatten(st.records).some((x) => x.bpm || x.key || x.energy)) { toast(t("needData")); return; }
    let count = o.count; if (!full() && count > FREE.slots) { upsell(t("limitSlots", FREE.slots)); count = FREE.slots; }
    const L = learned();
    lastResult = { ...S.buildSet(st.records, { venue: o.venue, mood: o.mood, count, range: o.range, keylock: o.keylock, golden: L.golden, plays: L.plays }), venue: o.venue, mood: o.mood };
    openAlt = -1; paintSet(true);
  };
  function rescore() { const o = st.oracle, L = learned(); const r = S.scoreSet(lastResult.tracks, { venue: lastResult.venue, mood: lastResult.mood, range: o.range, keylock: o.keylock, golden: L.golden, plays: L.plays }); Object.assign(lastResult, r); }
  function paintSet(scroll) {
    const r = lastResult, n = r.tracks.length; if (!n) { $("#setOut").innerHTML = `<p class="lede">${t("needData")}</p>`; return; }
    const V = S.VENUES[r.venue], M = S.MOODS[r.mood];
    const W2 = 600, H = 110, px = (i) => n === 1 ? W2 / 2 : 10 + i * (W2 - 20) / (n - 1), py = (e) => H - 8 - (e - 1) / 9 * (H - 20);
    const target = [...Array(40)].map((_, i) => { const x = i / 39; return `${10 + x * (W2 - 20)},${py(Math.max(1, Math.min(10, V.curve(x) + (M ? M.energy : 0))))}`; }).join(" ");
    const real = r.tracks.map((x, i) => `${px(i)},${py(x.energy || 5)}`).join(" ");
    const C = 2 * Math.PI * 64, q = (s) => s >= 80 ? "" : s >= 60 ? "mid" : "low";
    $("#setOut").innerHTML = `<div class="setHead">
      <div class="score"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="8"/><circle cx="75" cy="75" r="64" fill="none" stroke="url(#sg)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - r.score / 100)}" style="transition:stroke-dashoffset 1s"/><defs><linearGradient id="sg"><stop offset="0" stop-color="#8d6ee0"/><stop offset="1" stop-color="#f0dcab"/></linearGradient></defs></svg><b>${r.score}<small>${t("score")}</small></b></div>
      <div><svg class="curve" viewBox="0 0 ${W2} ${H}" preserveAspectRatio="none"><polyline points="${target}" fill="none" stroke="rgba(214,182,118,.35)" stroke-width="2" stroke-dasharray="4 5"/><polyline points="${real}" fill="none" stroke="#f0dcab" stroke-width="2.5"/>${r.tracks.map((x, i) => `<circle cx="${px(i)}" cy="${py(x.energy || 5)}" r="4" fill="#f0dcab"/>`).join("")}</svg>
        <div class="subs"><span>${t("flow")} <b>${r.flow}</b></span><span>${t("fit")} <b>${r.fit}</b></span><span>${t("venues")[r.venue]}${r.mood ? " · " + t("moods")[r.mood] : ""}</span><span>${n} ${st.lang === "es" ? "discos" : "records"}</span></div></div></div>
      <div class="set">${r.tracks.map((x, i) => `${i ? `<div class="mix"><span class="q ${q(x.trans)}">${t("mixQ")} ${x.trans}</span><span>${t("pitchTo")} ${x.pitch > 0 ? "+" : ""}${x.pitch}%</span></div>` : ""}
        <div class="slot" data-slot="${i}"><span class="n">${i + 1}</span>${x.cover ? `<img src="${esc(x.cover)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">` : `<div class="ph"></div>`}
          <div><b>${esc(x.title || x.record)}</b><small>${esc(x.artist)} · ${esc(x.record)} ${x.pos ? "· " + esc(x.pos) : ""}</small></div>
          <div class="r">${x.bpm ? `<span class="tag b">${Math.round(x.bpm * 10) / 10}</span>` : ""}${x.key ? `<span class="tag k">${x.key}</span>` : ""}${x.energy ? `<span class="tag">E${x.energy}</span>` : ""}<button class="btn ghost sm" data-swap="${i}">${t("swap")}</button></div>
          ${openAlt === i ? `<div class="alts">${S.suggest(st.records, r.tracks[i - 1], r.tracks[i + 1], st.oracle, new Set(r.tracks.map((z) => z.rid)), 3).map((s) => `<div class="alt" data-pick="${s.t.rid}:${s.t.ti}"><span class="tag">${Math.round(s.s)}</span><b>${esc(s.t.title || s.t.record)}</b><small>${esc(s.t.artist)} · ${s.t.bpm ? Math.round(s.t.bpm) : "–"} · ${s.t.key || "–"}</small></div>`).join("")}</div>` : ""}</div>`).join("")}</div>
      <div class="actions"><button class="btn gold" id="toBooth">${t("openBooth")}${full() ? "" : `<span class="lock">PRO</span>`}</button><button class="btn" id="toJournal">${t("saveSet")}</button><button class="btn ghost" id="again">${t("again")}</button></div>`;
    $$("[data-swap]").forEach((b) => b.onclick = () => { openAlt = openAlt === +b.dataset.swap ? -1 : +b.dataset.swap; paintSet(); });
    $$("[data-pick]").forEach((a) => a.onclick = () => {
      const [rid, ti] = a.dataset.pick.split(":"), rec = st.records.find((x) => x.id === rid), tr = rec.tracks[+ti];
      lastResult.tracks[openAlt] = { ...tr, rid, ti: +ti, artist: rec.artist, record: rec.title, cover: rec.cover || "", genre: (tr.genre || rec.genre || "").toLowerCase() };
      openAlt = -1; rescore(); paintSet();
    });
    $("#again").onclick = () => $("#consult").click();
    $("#toJournal").onclick = () => {
      if (!full() && st.log.length >= FREE.sets) { upsell(t("limitSet", FREE.sets)); return; }
      st.log.unshift({ id: uid(), at: Date.now(), venue: r.venue, mood: r.mood, score: r.score, rating: 0, notes: "", tracks: r.tracks.map((x) => ({ rid: x.rid, ti: x.ti, title: x.title, artist: x.artist, record: x.record, bpm: x.bpm, key: x.key, energy: x.energy, pitch: x.pitch, trans: x.trans, cover: x.cover })) });
      save(); toast(t("saved"));
    };
    $("#toBooth").onclick = () => { st.booth = { tracks: r.tracks, i: 0, start: Date.now() }; save(); location.hash = "booth"; };
    if (scroll) $("#setOut").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ------------------------------------------------------------ booth
  function renderBooth() {
    const el = $("#booth");
    if (!full()) { el.innerHTML = `<div class="empty"><div class="disc"></div><p>${t("limitBooth")}</p><button class="btn gold" id="bPro">${t("buy")}</button></div>`; $("#bPro").onclick = proModal; return; }
    const b = st.booth; if (!b || !b.tracks || !b.tracks.length) { el.innerHTML = `<div class="empty"><div class="disc"></div><p>${t("boothEmpty")}</p></div>`; return; }
    const x = b.tracks[b.i], nx = b.tracks[b.i + 1];
    el.innerHTML = `<div class="booth"><div class="platter" id="platter">${x.cover ? `<img src="${esc(x.cover)}" alt="">` : `<div class="lab"></div>`}</div>
      <div class="now"><small>${t("nowPlaying")} · ${b.i + 1}/${b.tracks.length}</small><h2>${esc(x.title || x.record)}</h2><div class="by">${esc(x.artist)} · ${esc(x.record)} ${x.pos ? "· " + esc(x.pos) : ""}</div>
        <div class="big3"><div><b>${x.bpm ? Math.round(x.bpm * (1 + (x.pitch || 0) / 100) * 10) / 10 : "–"}</b>BPM</div><div><b>${x.pitch > 0 ? "+" : ""}${x.pitch || 0}%</b>PITCH</div><div><b>${x.key || "–"}</b>KEY</div><div><b>${x.energy || "–"}</b>${st.lang === "es" ? "ENERGÍA" : "ENERGY"}</div></div>
        ${nx ? `<small>${t("upNext")}</small><div class="next">${nx.cover ? `<img src="${esc(nx.cover)}" alt="">` : `<div class="ph"></div>`}<div><b>${esc(nx.title || nx.record)}</b><br><small>${esc(nx.artist)} · ${t("pitchTo")} ${nx.pitch > 0 ? "+" : ""}${nx.pitch}% · ${nx.key || "–"} · ${t("mixQ")} ${nx.trans}</small></div></div>` : `<small>${t("end")}</small>`}
        <div class="bctl"><button class="btn ghost" id="bPrev" ${b.i ? "" : "disabled"}>${t("prev")}</button><button class="btn gold big" id="bNext" ${nx ? "" : "disabled"}>${t("nextB")}</button><button class="btn ghost fire ${x.fire ? "on" : ""}" id="bFire">✦ ${t("fireT")}</button><span class="timer" id="bTime"></span></div></div></div>`;
    $("#bPrev").onclick = () => { b.i--; save(); renderBooth(); };
    $("#bNext").onclick = () => { b.i++; save(); renderBooth(); };
    $("#bFire").onclick = () => { x.fire = !x.fire; const rec = st.records.find((r) => r.id === x.rid); if (rec && rec.tracks[x.ti]) rec.tracks[x.ti].fire = x.fire; save(); renderBooth(); };
    clearInterval(renderBooth.h); renderBooth.h = setInterval(() => { const e = $("#bTime"); if (!e) return clearInterval(renderBooth.h); const s = Math.floor((Date.now() - b.start) / 1000); e.textContent = `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ":" : ""}${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 1000);
  }

  // ------------------------------------------------------------ journal
  function renderJournal() {
    const el = $("#journalList");
    if (!st.log.length) { el.innerHTML = `<div class="empty"><div class="disc"></div><p>${t("jEmpty")}</p></div>`; return; }
    el.innerHTML = st.log.map((s) => { const d = new Date(s.at); return `<div class="entry" data-id="${s.id}"><div class="when">${d.getDate()}<small>${d.toLocaleString(st.lang, { month: "short" }).toUpperCase()}</small></div>
      <div><b>${t("venues")[s.venue] || ""}${s.mood ? " · " + t("moods")[s.mood] : ""}</b> <span class="tag b">${s.score}</span><br><small class="lede">${t("tracksN", s.tracks.length)} · ${esc(s.tracks.slice(0, 3).map((x) => x.title || x.record).join(" · "))}…</small>
      <div class="stars" aria-label="${t("rate")}">${[1, 2, 3, 4, 5].map((k) => `<button data-r="${k}" class="${s.rating >= k ? "on" : ""}">★</button>`).join("")}</div>
      <textarea rows="1" data-n placeholder="${t("notes")}">${esc(s.notes || "")}</textarea></div>
      <div class="r"><button class="btn sm" data-open>${t("open")}</button><button class="icon" data-del title="${t("del")}">×</button></div></div>`; }).join("");
    $$(".entry", el).forEach((e) => {
      const s = st.log.find((x) => x.id === e.dataset.id);
      $$("[data-r]", e).forEach((b) => b.onclick = () => { s.rating = +b.dataset.r; save(); renderJournal(); });
      $("[data-n]", e).onchange = (ev) => { s.notes = ev.target.value; save(); };
      $("[data-open]", e).onclick = () => {
        const tracks = s.tracks.map((x) => { const rec = st.records.find((r) => r.id === x.rid); const tr = rec && rec.tracks[x.ti]; return tr ? { ...x, ...tr, rid: x.rid, ti: x.ti, artist: rec.artist, record: rec.title, cover: rec.cover || "" } : x; });
        lastResult = { tracks, venue: s.venue, mood: s.mood }; rescore(); location.hash = "oracle";
      };
      $("[data-del]", e).onclick = () => { st.log = st.log.filter((x) => x !== s); save(); renderJournal(); };
    });
  }

  // ------------------------------------------------------------ tools
  let taps = [];
  function renderTools() { drawWheel(); pitchCalc(); }
  $("#listenBtn").onclick = () => listen($("#listenOut"), (r) => { if (r.bpm) { $("#pcA").value = r.bpm; pitchCalc(); } });
  $("#tapBtn").onpointerdown = () => {
    const now = performance.now(); if (taps.length && now - taps[taps.length - 1] > 2500) taps = []; taps.push(now); if (taps.length > 16) taps.shift();
    if (taps.length > 2) { const d = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); $("#tapBpm").textContent = (60000 / d).toFixed(1); }
    $("#tapBtn").animate([{ transform: "scale(.98)" }, { transform: "scale(1)" }], 120);
  };
  $("#tapReset").onclick = () => { taps = []; $("#tapBpm").textContent = "—"; };
  function pitchCalc() { const a = +$("#pcA").value, b = +$("#pcB").value; if (!a || !b) return; const p = Math.round((b / a - 1) * 1000) / 10; $("#pcOut").innerHTML = t("pcOut", p, Math.abs(p) <= 8); }
  $("#pcA").oninput = $("#pcB").oninput = pitchCalc;
  let wheelSel = "8A";
  function drawWheel() {
    const cx = 260, cy = 260, seg = (n, r0, r1, letter) => {
      const a0 = ((n - 1) * 30 - 105) * Math.PI / 180, a1 = a0 + 30 * Math.PI / 180, p = (r, a) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
      const k = n + letter, sc = S.keyScore(wheelSel, k), am = (a0 + a1) / 2, tr = (r0 + r1) / 2;
      const col = k === wheelSel ? "#f0dcab" : `hsla(${(n * 30 + 200) % 360},55%,${letter === "A" ? 48 : 60}%,${sc >= 90 ? .95 : sc >= 70 ? .55 : .14})`;
      return `<path data-k="${k}" d="M${p(r0, a0)} A${r0},${r0} 0 0 1 ${p(r0, a1)} L${p(r1, a1)} A${r1},${r1} 0 0 0 ${p(r1, a0)} Z" fill="${col}" stroke="#07060c" stroke-width="2"/>
        <text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) - 4}" text-anchor="middle"${k === wheelSel ? ' style="fill:#1a1206"' : ""}>${k}</text><text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) + 11}" text-anchor="middle" style="font-size:10px;opacity:.75${k === wheelSel ? ";fill:#1a1206" : ""}">${S.keyName(k)}</text>`;
    };
    let s = `<svg viewBox="0 0 520 520">`; for (let n = 1; n <= 12; n++) s += seg(n, 170, 250, "B") + seg(n, 90, 168, "A");
    s += `<circle cx="${cx}" cy="${cy}" r="86" fill="#0d0b14" stroke="rgba(214,182,118,.3)"/><text x="${cx}" y="${cy - 4}" text-anchor="middle" style="font:500 40px 'Cormorant Garamond';fill:#f0dcab">${wheelSel}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" style="font-size:13px;fill:#a19ab4">${S.keyName(wheelSel)}</text></svg>`;
    $("#wheel").innerHTML = s; $$("#wheel path").forEach((p) => p.onclick = () => { wheelSel = p.dataset.k; drawWheel(); });
  }

  // ------------------------------------------------------------ pro
  function upsell(msg) { proModal(msg); }
  function proModal(msg) {
    const d = trialDays();
    modal(`<div class="pro"><div class="eyebrow" style="text-align:center">✦</div><h2>${t("proH")}</h2>
      <p class="lede">${msg ? `<b style="color:var(--gold2)">${esc(msg)}</b><br>` : ""}${isPro ? t("already") : d > 0 ? t("trialLeft", d) : t("trialOver")} ${isPro ? "" : t("proL")}</p>
      <div class="plans"><div class="pl"><h3>${t("planFree")}</h3><div class="price">US$0 <small>${t("forever")}</small></div><ul>${t("freeL").map((x) => `<li>${x}</li>`).join("")}</ul></div>
        <div class="pl best" data-badge="${st.lang === "es" ? "RECOMENDADO" : "RECOMMENDED"}"><h3>${t("planPro")}</h3><div class="price">US$29 <small>${t("once")}</small></div><ul>${t("proL2").map((x) => `<li>${x}</li>`).join("")}</ul>
          ${isPro ? "" : `<a class="btn gold" style="margin-top:14px;width:100%" href="${BUY}" target="_blank" rel="noopener">${t("buy")}</a>`}</div></div>
      ${isPro ? "" : `<form class="keyform" id="kf"><b>${t("haveKey")}</b><input id="kEmail" type="email" placeholder="${t("email")}" required><input id="kKey" placeholder="${t("keyL")}" required><button class="btn">${t("activate")}</button><p id="kMsg" class="lede"></p></form>`}</div>`, (m) => {
      const f = $("#kf", m); if (!f) return;
      f.onsubmit = async (e) => {
        e.preventDefault(); const em = $("#kEmail", m).value.trim().toLowerCase(), k = $("#kKey", m).value.trim();
        if (await S.verifyLicence(em, k)) { st.licence = { email: em, key: k }; save(); isPro = true; paintPlan(); closeModal(); toast(t("thanks")); route(); }
        else $("#kMsg", m).textContent = t("badKey");
      };
    });
  }

  // ------------------------------------------------------------ start
  (async () => { if (st.licence) isPro = await S.verifyLicence(st.licence.email, st.licence.key).catch(() => false); paintWords(); route(); })();
  paintWords(); route();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
