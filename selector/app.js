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

  const stopCamSafe = () => { try { stopCam(); } catch {} };
  // ------------------------------------------------------------ words
  const W = {
    en: {
      "nav.crate": "Crate", "nav.oracle": "Oracle", "nav.booth": "Booth", "nav.journal": "Journal", "nav.tools": "Tools",
      "crate.eye": "Your crate", recsL: "RECORDS", "crate.h": "Every record you own, <em>read like a star chart.</em>",
      "crate.lede": "Scan the barcode or the cover and the tracks load by themselves. Then let the needle play: Polaris reads the tempo and the key by ear.",
      "crate.ph": "Artist, album, or barcode…", "crate.find": "Find", "crate.manual": "Add by hand", "crate.filter": "Filter: artist, title, genre, 8A, 120…",
      "crate.stickers": "BPM stickers", "crate.export": "Back up", "crate.import": "Restore", "crate.empty": "Your crate is empty. Find your first record above – or try the demo crate.", "crate.demo": "Load the demo crate",
      "sort.added": "Newest", "sort.artist": "Artist", "sort.bpm": "Tempo",
      "oracle.eye": "The oracle", "oracle.h": "Tell it the room. <em>It reads the set.</em>", "oracle.where": "Where are you playing?", "oracle.mood": "What should it feel like?",
      "oracle.count": "Records", "oracle.range": "Pitch range", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consult the oracle",
      "journal.eye": "Journal", "journal.h": "Every night teaches <em>the next one.</em>", "journal.lede": "Rate your sets and mark the records that lit the room. The oracle learns from them.",
      "tools.eye": "Tools", "tools.h": "The selector's <em>instruments.</em>", "tools.listen": "Listen", "tools.listenL": "Hold the phone near the speaker for 20 seconds. Polaris reads the tempo, the key and the energy.",
      "tools.listenGo": "Listen", "tools.tap": "Tap tempo", "tools.tapL": "tap with the kick", "tools.reset": "Reset", "tools.pitch": "Pitch", "tools.from": "Record BPM", "tools.to": "Target BPM",
      "tools.wheel": "Camelot wheel", "tools.wheelL": "Tap a key: the bright ones mix with it.",
      "foot.more": "More from the lab", "foot.pro": "Polaris Selector Pro",
      "crate.scan": "Scan a record", "crate.scanL": "Barcode, sleeve or catalogue number", "crate.or": "or type it",
      scanH: "Point at the <em>record.</em>", scanHint: "Centre the barcode horizontally. No barcode? Frame the sleeve and tap Search online.",
      live: "LIVE", learning: (n, k) => `Learning your covers ${n}/${k}`, knows: (n) => `Knows ${n} cover${n === 1 ? "" : "s"}`, torch: "Light", inCrate: "In your crate", byCode: "barcode", byCover: "cover",
      codeHave: "That barcode is already in your crate.", openRec: "Open it", scanNext: "Scan another", notThis: "Not this one", songsN: "tracks", mine: "yours", online: "Online",
      fix: "Words read on the sleeve – fix them if needed", search: "Search", dgTip: "Tip: link Discogs with your personal token (Import from Discogs) and searches use Discogs too – it knows far more vinyl.",
      shot: "Search online", nativeCode: "Barcode", nativeHint: "Point at the barcode on the back of the sleeve", typeIt: "Type it", byHand: "Add by hand", camNo: "No camera here, or it's blocked. Allow the camera in the browser – or type it.",
      camLoad: "Waking the camera…", gotCode: (c) => `Barcode <b>${c}</b> – looking it up…`, noCode: (c) => `Barcode <b>${c}</b> isn't in the open archive yet.`,
      reading: "Reading the cover…", readPct: (p) => `Reading the cover… ${p}%`, readNo: "I couldn't read that cover. Try the barcode on the back, or type it.",
      isThis: "Is it one of these? Tap it.", match: "match", notIt: "None of these", onDiscogs: "Look it up on Discogs ↗", retry: "Try again", read: (w) => `Read on the cover: <b>${w}</b>`,
      scanHintN: "Barcode, catalogue number and the words on the sleeve or the label are read by themselves, on your phone. Hold the record still for a second.",
      shotN: "Read it now", scanHintL: "Apple's Live Text camera reads the barcode, the catalogue number and the words on the sleeve or the label, on your phone. Hold the record still for a second.", camOpen: "Open the camera", liveGuess: "Is it this one? Tap the card · or press the shutter to check the cover", liveKeep: "Still looking · tilt it out of the glare, or show the barcode", liveOn: "The camera is open. Point at the record.", gotCodeP: "Barcode read · looking it up", liveErr: "The camera stopped. Open it again.", chipCode: "Barcode", chipCat: "Cat. no.", chipWords: "Words", chipLook: "Looking it up in the archives…",
      sure: "Found it.", sureH: "Identified", matchOn: "Matches", proofCode: "barcode", proofCat: "catalogue no.", proofText: "cover words", proofCover: "artwork",
      addIt: "Add to my crate", addKeep: "Add & scan next", addedN: (n) => `Added · ${n} this session. Next record.`, haveIt: "Already in your crate.", picked: "Check it and add it.", pickedH: "Your pick", others: "Other matches", editions: (n) => `${n} pressings of this album in the archive`, seeAll: "See",
      aiBtn: "Identify with AI", aiWork: "Looking at the cover with AI…", aiNo: "The AI couldn't name it either. Try the barcode or the centre label.", aiPro: "AI identification is part of Pro.",
      night: "Night mode", day: "Day mode", manual: "Manual", buyStore: (p) => `Get Pro${p ? " · " + p : ""}`, restore: "Restore purchases", storeErr: "The store didn't answer. Check your connection and try again.", nothingRestored: "No earlier purchase found on this account.",
      trialH: "30 days of Pro, free", trialGo: "Start the free 30-day trial", trialOn: "Your 30 days of Pro start now.", tryFree: "Try Pro free",
      trialNone: "You're on the free plan.", trialTerms: (r, sl, se, li) => `Everything unlocked for 30 days, no charge. When the trial ends you keep the free plan: up to ${r} records, sets of up to ${sl}, ${se} saved sets and ${li} listens a month. Pro is a single purchase; nothing is charged automatically.`,
      "dg.btn": "Import from Discogs", dgH: "Bring your <em>Discogs</em> collection.", dgL: "Type your Discogs username: your records come in with covers, label and year, then the tracklists load in the background.",
      dgUser: "Discogs username", dgToken: "Personal token for search or private collections", dgTokenHow: "discogs.com › Settings › Developers › Generate new token. Used only for this session and sent only to Discogs.",
      dgGo: "Import my collection", dgCsv: "Or upload the CSV you exported from Discogs (Collection › Export)", dgReading: (n, t) => `Reading your collection… ${n}${t ? " / " + t : ""}`,
      dgDone: (n, k) => `${n} records added${k ? `, ${k} were already here` : ""}. Tracklists are loading in the background.`, dgNone: "Nothing new: every record is already in your crate.",
      dgNoUser: "That username doesn't exist on Discogs.", dgPrivate: "That collection is private. Add your personal token below and try again.", dgBusy: "Discogs asked us to slow down. Wait a minute and try again.",
      dgErr: "Couldn't reach Discogs. Check your connection, or upload the CSV.", dgLimit: (n) => `Free plan: only the first ${n} fit. Pro brings the whole collection.`, dgTracks: (n) => `Loading tracklists… ${n} to go`, dgSync: "Sync again", dgPickL: (n) => `${n} records from your Discogs aren’t in Selector yet. Tick the ones you still own: only those go into your Selector crate. Discogs is never changed.`, dgAddN: (n) => `Add ${n} to my crate`, dgAll: "All", dgNoneSel: "None", dgFilter: "Filter: artist, title, label…", dgGone: "you removed it before", dgOwn: "Your Selector crate is yours: importing copies the records you choose, once. Deleting a record here never touches Discogs, and Sync again won’t bring it back.", dgData: "Data provided by", dgNot: "This app uses Discogs’ API but is not affiliated with, sponsored or endorsed by Discogs.", dgFree: "Discogs search and import are free and work without a subscription. Pro pays for Selector’s own DJ tools, never for Discogs data.",
      venues: { restaurant: "Restaurant", cafe: "Café", gym: "Gym", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Warm", dark: "Dark", euphoric: "Euphoric", deep: "Deep", groovy: "Groovy", dreamy: "Dreamy" },
      trial: (d) => `Trial · ${d} days`, free: "Free · Go Pro", pro: "Pro ✦",
      listening: "Listening…", heard: "Heard", conf: "confidence", micNo: "The microphone is off. Allow it in the browser to listen.",
      listenLimit: (n) => `Free plan: ${n} listens a month. Pro listens without limit.`,
      added: "Added to your crate", busy: "The music archive is busy right now. Try again in a minute, or add it by hand.", saved: "Saved", deleted: "Deleted", noRes: "Nothing found. Try fewer words, or add it by hand.", searching: "Searching the archives…",
      edit: "Edit record", artist: "Artist", title: "Title", label: "Label", year: "Year", genre: "Genre", notes: "Notes", tracks: "Tracks", addTrack: "+ Track",
      stkEye: "Stickers", stkH: "BPM on the <em>sleeve.</em>", stkL: "Tempo, key and energy printed on a sticker: find the record in the crate without pulling it out. Sheets for any printer, or a label printer roll.", stkFilter: "Filter: artist, title, label…", stkNew: "Not printed yet", stkPaper: "Paper", stkSheet: "Sheet", stkBw: "Black & white (thermal)", stkTracks: "Tracks on the sticker", stkMark: "Polaris mark", stkCal: "Line it up with your sheet", stkCalL: "Print a test on plain paper and hold it against the sheet to the light. Moved? Nudge it here. Half-used sheet? Skip the stickers already gone.", stkSkip: "Skip", stkPrev: "Preview", stkTip: "Tip: on iPhone the same sheet saves a PDF – pinch the preview out, then Share.", stkN: (n) => `${n} sticker${n === 1 ? "" : "s"}`, stkMiss: (n) => `${n} without BPM yet – tap ◉ or ♩ on the record`, stkGo: (n) => `Print ${n} sticker${n === 1 ? "" : "s"}`, stkNone: "Pick a record.", stkNoBpm: "no BPM", stkErr: "Couldn't open printing on this device.", stkPro: "Pro prints stickers without the Polaris mark.", stkEmpty: "Add a record first.", stkOne: "Print its sticker", tapT: "Tap tempo for this track", tapFor: "Tap tempo ·", tapUse: "Put it on the track", tapSet: (b) => `${b} BPM on the track. Save to keep it.`, save: "Save", del: "Delete", cancel: "Cancel", side: "Side", track: "Track", bpm: "BPM", key: "Key", energy: "Energy", listenT: "Listen to this track", fireT: "Fires the room",
      discogs: "Find on Discogs", needData: "Add some records to your crate first – scan, search or import from Discogs.", estNote: (n) => `${n} of these records have no tempo yet, so the oracle used the usual tempo of their style (marked ~). Use Listen on the ones you'll play to make it exact.`,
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
      backup: "Backup download started", restored: "Crate restored", badFile: "That file is not a Polaris Selector backup.",
      manualRec: "New record", tap: "tap", pcOut: (p, ok) => ok ? `Set the pitch to <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b> – past the fader, try half or double time`,
    },
    es: {
      "nav.crate": "Discos", "nav.oracle": "Oráculo", "nav.booth": "Cabina", "nav.journal": "Bitácora", "nav.tools": "Herramientas",
      "crate.eye": "Tu colección", recsL: "DISCOS", "crate.h": "Cada disco que tienes, <em>leído como un mapa de estrellas.</em>",
      "crate.lede": "Escanea el código de barras o la portada y las canciones se cargan solas. Luego deja correr la aguja: Polaris lee el tempo y el tono de oído.",
      "crate.ph": "Artista, disco o código de barras…", "crate.find": "Buscar", "crate.manual": "Agregar a mano", "crate.filter": "Filtra: artista, título, género, 8A, 120…",
      "crate.stickers": "Stickers de BPM", "crate.export": "Respaldar", "crate.import": "Restaurar", "crate.empty": "Tu colección está vacía. Busca tu primer disco arriba, o prueba la colección demo.", "crate.demo": "Cargar la colección demo",
      "sort.added": "Recientes", "sort.artist": "Artista", "sort.bpm": "Tempo",
      "oracle.eye": "El oráculo", "oracle.h": "Dile el lugar. <em>Él lee el set.</em>", "oracle.where": "¿Dónde vas a tocar?", "oracle.mood": "¿Cómo debe sentirse?",
      "oracle.count": "Discos", "oracle.range": "Rango del pitch", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consultar al oráculo",
      "journal.eye": "Bitácora", "journal.h": "Cada noche le enseña <em>a la siguiente.</em>", "journal.lede": "Califica tus sets y marca los discos que encendieron la pista. El oráculo aprende de ellos.",
      "tools.eye": "Herramientas", "tools.h": "Los instrumentos <em>del selector.</em>", "tools.listen": "Escuchar", "tools.listenL": "Acerca el teléfono a la bocina 20 segundos. Polaris lee el tempo, la tonalidad y la energía.",
      "tools.listenGo": "Escuchar", "tools.tap": "Tap tempo", "tools.tapL": "toca con el bombo", "tools.reset": "Reiniciar", "tools.pitch": "Pitch", "tools.from": "BPM del disco", "tools.to": "BPM objetivo",
      "tools.wheel": "Rueda Camelot", "tools.wheelL": "Toca una tonalidad: las que brillan mezclan con ella.",
      "foot.more": "Más del laboratorio", "foot.pro": "Polaris Selector Pro",
      "crate.scan": "Escanear un disco", "crate.scanL": "Código de barras, portada o catálogo", "crate.or": "o escríbelo",
      scanH: "Apunta al <em>disco.</em>", scanHint: "Centra el código de barras en horizontal. Si no tiene código, encuadra la portada y pulsa Buscar en línea.",
      live: "EN VIVO", learning: (n, k) => `Aprendiendo tus portadas ${n}/${k}`, knows: (n) => `Conoce ${n} portada${n === 1 ? "" : "s"}`, torch: "Luz", inCrate: "En tu colección", byCode: "código", byCover: "portada",
      codeHave: "Ese código ya está en tu colección.", openRec: "Abrirlo", scanNext: "Escanear otro", notThis: "No es este", songsN: "canciones", mine: "tuyo", online: "En línea",
      fix: "Palabras leídas en la portada: corrígelas si hace falta", search: "Buscar", dgTip: "Consejo: vincula Discogs con tu token personal (Importar de Discogs) y las búsquedas usarán también Discogs, que conoce muchos más viniles.",
      shot: "Buscar en línea", nativeCode: "Código de barras", nativeHint: "Apunta al código de barras de la contraportada", typeIt: "Escribirlo", byHand: "Agregar a mano", camNo: "No hay cámara o está bloqueada. Permite la cámara en el navegador, o escríbelo.",
      camLoad: "Encendiendo la cámara…", gotCode: (c) => `Código <b>${c}</b>: buscando…`, noCode: (c) => `El código <b>${c}</b> aún no está en el archivo abierto.`,
      reading: "Leyendo la portada…", readPct: (p) => `Leyendo la portada… ${p}%`, readNo: "No pude leer esa portada. Prueba el código de barras de atrás, o escríbelo.",
      isThis: "¿Es alguno de estos? Tócalo.", match: "parecido", notIt: "Ninguno", onDiscogs: "Buscarlo en Discogs ↗", retry: "Otra vez", read: (w) => `Leí en la portada: <b>${w}</b>`,
      scanHintN: "El código de barras, el número de catálogo y las palabras de la portada o de la galleta se leen solos, en tu teléfono. Deja el disco quieto un segundo.",
      shotN: "Leerlo ya", scanHintL: "La cámara Live Text de Apple lee el código de barras, el número de catálogo y las palabras de la portada o la galleta, en tu teléfono. Deja el disco quieto un segundo.", camOpen: "Abrir la cámara", liveGuess: "¿Es este? Toca la tarjeta · o el disparador para comparar la portada", liveKeep: "Sigo buscando · quítale el reflejo o enseña el código de barras", liveOn: "La cámara está abierta. Apunta al disco.", gotCodeP: "Código leído · buscando", liveErr: "La cámara se detuvo. Ábrela otra vez.", chipCode: "Código", chipCat: "Catálogo", chipWords: "Palabras", chipLook: "Buscándolo en los archivos…",
      sure: "Lo encontré.", sureH: "Identificado", matchOn: "Coincide", proofCode: "código de barras", proofCat: "catálogo", proofText: "texto de la portada", proofCover: "portada",
      addIt: "Agregar a mi colección", addKeep: "Agregar y seguir", addedN: (n) => `Agregado · ${n} en esta sesión. Siguiente disco.`, haveIt: "Ya está en tu colección.", picked: "Revísalo y agrégalo.", pickedH: "Tu elección", others: "Otras coincidencias", editions: (n) => `${n} ediciones de este álbum en el archivo`, seeAll: "Ver",
      aiBtn: "Identificar con IA", aiWork: "Mirando la portada con IA…", aiNo: "La IA tampoco pudo nombrarlo. Prueba el código de barras o la galleta.", aiPro: "La identificación con IA es parte de Pro.",
      night: "Modo noche", day: "Modo día", manual: "Manual", buyStore: (p) => `Obtener Pro${p ? " · " + p : ""}`, restore: "Restaurar compras", storeErr: "La tienda no respondió. Revisa tu conexión e intenta otra vez.", nothingRestored: "No hay compras anteriores en esta cuenta.",
      trialH: "30 días de Pro, gratis", trialGo: "Empezar la prueba gratis de 30 días", trialOn: "Tus 30 días de Pro empiezan ahora.", tryFree: "Prueba Pro gratis",
      trialNone: "Estás en el plan gratis.", trialTerms: (r, sl, se, li) => `Todo desbloqueado durante 30 días, sin costo. Al terminar la prueba conservas el plan gratis: hasta ${r} discos, sets de hasta ${sl}, ${se} sets guardados y ${li} escuchas al mes. Pro es una sola compra; no se cobra nada automáticamente.`,
      "dg.btn": "Importar de Discogs", dgH: "Trae tu colección de <em>Discogs</em>.", dgL: "Escribe tu usuario de Discogs: tus discos llegan con portada, sello y año, y luego las canciones se cargan en segundo plano.",
      dgUser: "Usuario de Discogs", dgToken: "Token personal para búsquedas o colecciones privadas", dgTokenHow: "discogs.com › Settings › Developers › Generate new token. Solo se usa en esta sesión y se envía únicamente a Discogs.",
      dgGo: "Importar mi colección", dgCsv: "O sube el CSV que exportaste de Discogs (Collection › Export)", dgReading: (n, t) => `Leyendo tu colección… ${n}${t ? " / " + t : ""}`,
      dgDone: (n, k) => `${n} discos agregados${k ? `; ${k} ya estaban` : ""}. Las canciones se cargan en segundo plano.`, dgNone: "Nada nuevo: todos los discos ya están en tu colección.",
      dgNoUser: "Ese usuario no existe en Discogs.", dgPrivate: "Esa colección es privada. Agrega tu token personal abajo e inténtalo otra vez.", dgBusy: "Discogs pidió ir más despacio. Espera un minuto e inténtalo otra vez.",
      dgErr: "No pude conectar con Discogs. Revisa tu conexión o sube el CSV.", dgLimit: (n) => `Plan gratis: solo caben los primeros ${n}. Pro trae toda la colección.`, dgTracks: (n) => `Cargando canciones… faltan ${n}`, dgSync: "Sincronizar otra vez", dgPickL: (n) => `${n} discos de tu Discogs todavía no están en Selector. Marca los que todavía tienes: solo esos entran a tu colección de Selector. Discogs nunca se modifica.`, dgAddN: (n) => `Agregar ${n} a mi colección`, dgAll: "Todos", dgNoneSel: "Ninguno", dgFilter: "Filtra: artista, título, sello…", dgGone: "lo quitaste antes", dgOwn: "Tu colección de Selector es tuya: importar copia una sola vez los discos que elijas. Borrar un disco aquí nunca toca tu Discogs, y Sincronizar otra vez no lo regresa.", dgData: "Datos proporcionados por", dgNot: "Esta app usa la API de Discogs, pero no está afiliada, patrocinada ni avalada por Discogs.", dgFree: "Buscar e importar desde Discogs es gratis y funciona sin suscripción. Pro paga las herramientas de DJ de Selector, nunca los datos de Discogs.",
      venues: { restaurant: "Restaurante", cafe: "Cafetería", gym: "Gimnasio", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Cálido", dark: "Oscuro", euphoric: "Eufórico", deep: "Profundo", groovy: "Groovy", dreamy: "Onírico" },
      trial: (d) => `Prueba · ${d} días`, free: "Gratis · Hazte Pro", pro: "Pro ✦",
      listening: "Escuchando…", heard: "Escuché", conf: "certeza", micNo: "El micrófono está apagado. Permítelo en el navegador para escuchar.",
      listenLimit: (n) => `Plan gratis: ${n} escuchas al mes. Pro escucha sin límite.`,
      added: "Agregado a tu colección", busy: "El archivo de música está ocupado. Intenta en un minuto o agrégalo a mano.", saved: "Guardado", deleted: "Borrado", noRes: "No encontré nada. Prueba con menos palabras o agrégalo a mano.", searching: "Buscando en los archivos…",
      edit: "Editar disco", artist: "Artista", title: "Título", label: "Sello", year: "Año", genre: "Género", notes: "Notas", tracks: "Tracks", addTrack: "+ Track",
      stkEye: "Stickers", stkH: "El BPM en la <em>funda.</em>", stkL: "Tempo, tono y energía en un sticker: encuentras el disco en la caja sin sacarlo. Hojas para cualquier impresora, o rollo de impresora de etiquetas.", stkFilter: "Filtrar: artista, título, sello…", stkNew: "Sin imprimir", stkPaper: "Papel", stkSheet: "Hoja", stkBw: "Blanco y negro (térmica)", stkTracks: "Tracks en el sticker", stkMark: "Marca Polaris", stkCal: "Alinéalo con tu hoja", stkCalL: "Imprime una prueba en papel normal y ponla contra la hoja a contraluz. ¿Se movió? Ajústalo aquí. ¿Hoja a medio usar? Sáltate los stickers que ya no están.", stkSkip: "Saltar", stkPrev: "Vista previa", stkTip: "Tip: en iPhone la misma ventana guarda un PDF: abre la vista previa con dos dedos y luego Compartir.", stkN: (n) => `${n} sticker${n === 1 ? "" : "s"}`, stkMiss: (n) => `${n} aún sin BPM: toca ◉ o ♩ en el disco`, stkGo: (n) => `Imprimir ${n} sticker${n === 1 ? "" : "s"}`, stkNone: "Elige un disco.", stkNoBpm: "sin BPM", stkErr: "No se pudo abrir la impresión en este dispositivo.", stkPro: "Pro imprime stickers sin la marca Polaris.", stkEmpty: "Primero agrega un disco.", stkOne: "Imprimir su sticker", tapT: "Tap tempo de este track", tapFor: "Tap tempo ·", tapUse: "Ponerlo en el track", tapSet: (b) => `${b} BPM en el track. Guarda para conservarlo.`, save: "Guardar", del: "Borrar", cancel: "Cancelar", side: "Lado", track: "Track", bpm: "BPM", key: "Tono", energy: "Energía", listenT: "Escuchar este track", fireT: "Enciende la pista",
      discogs: "Buscar en Discogs", needData: "Primero agrega discos a tu colección: escanéalos, búscalos o impórtalos de Discogs.", estNote: (n) => `${n} de estos discos aún no tienen tempo, así que el oráculo usó el tempo típico de su estilo (marcado con ~). Usa Escuchar en los que vayas a tocar para hacerlo exacto.`,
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
      backup: "Descarga de respaldo iniciada", restored: "Colección restaurada", badFile: "Ese archivo no es un respaldo de Polaris Selector.",
      manualRec: "Disco nuevo", tap: "toca", pcOut: (p, ok) => ok ? `Pon el pitch en <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b>: se pasa del fader, prueba medio o doble tempo`,
    },
  };

  // ------------------------------------------------------------ state
  const st = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
  st.records ||= []; st.log ||= []; st.first ||= Date.now(); st.lang ||= (navigator.language || "").toLowerCase().startsWith("es") ? "es" : "en";
  st.oracle ||= { venue: "club", mood: "groovy", count: 10, range: 8, keylock: false }; st.listens ||= { m: "", n: 0 };
  const warning = document.createElement("aside");
  warning.id = "saveWarning";
  warning.setAttribute("role", "alert");
  warning.hidden = true;
  warning.style.cssText = "position:sticky;top:0;z-index:50;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:#ffce61;color:#111;font:600 14px/1.4 system-ui;text-align:center";
  document.body.prepend(warning);
  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify(st));
      warning.hidden = true;
      return true;
    } catch {
      const es = st.lang === "es";
      warning.textContent = es ? "Cambios sin guardar. Respalda tu colección y bitácora antes de salir. " :
        "Unsaved changes. Back up your crate and journal before leaving. ";
      for (const [label, action] of [[es ? "Respaldar" : "Back up", () => $("#exportBtn").click()],
        [es ? "Reintentar" : "Retry", save]]) {
        const button = document.createElement("button");
        button.className = "btn sm";
        button.textContent = label;
        button.onclick = action;
        warning.append(button);
      }
      warning.hidden = false;
      return false;
    }
  }
  // Remove the legacy persisted token, leaving the collection and preferences intact.
  if (st.discogs && Object.prototype.hasOwnProperty.call(st.discogs, "token")) {
    delete st.discogs.token;
    save();
  }
  const t = (k, ...a) => { const v = W[st.lang][k] ?? W.en[k] ?? k; return typeof v === "function" ? v(...a) : v; };
  let isPro = false;
  /* the App Store / Google Play edition sells Pro through the store itself */
  const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), PID = "mx.polarissoundlab.selector.pro", TID = "mx.polarissoundlab.selector.trial30";
  let storeProduct = null;
  function initStore() {
    const C = window.CdvPurchase; if (!NATIVE || !C) return;
    const { store, ProductType, Platform } = C, plat = window.Capacitor.getPlatform() === "ios" ? Platform.APPLE_APPSTORE : Platform.GOOGLE_PLAY;
    store.register([{ id: PID, type: ProductType.NON_CONSUMABLE, platform: plat }].concat(IOS_TRIAL ? [{ id: TID, type: ProductType.NON_CONSUMABLE, platform: plat }] : []));
    const startTrial = () => { if (!st.trialStart) { st.trialStart = Date.now(); save(); paintPlan(); route(); return true; } return false; };
    store.when().productUpdated((p) => { if (p.id === PID) storeProduct = p; })
      .approved((tr) => tr.verify()).verified((r) => r.finish())
      .finished((tr) => {
        const ids = (tr.products || []).map((x) => x.id);
        if (ids.includes(TID)) { if (startTrial()) { closeModal(); toast(t("trialOn")); } return; }
        if (!isPro) { isPro = true; st.storePro = true; save(); paintPlan(); closeModal(); toast(t("thanks")); route(); }
      })
      .receiptUpdated(() => {
        const p = store.get(PID, plat); if (p && p.owned && !isPro) { isPro = true; st.storePro = true; save(); paintPlan(); route(); }
        const tp = IOS_TRIAL && store.get(TID, plat); if (tp && tp.owned) startTrial();
      });
    store.initialize([plat]).catch(() => {});
  }
  document.addEventListener("deviceready", initStore, false);
  /* after a good night, ask once in a while for a store review (the store decides whether to show it) */
  function askReview() { if (!NATIVE || (st.reviewAt && Date.now() - st.reviewAt < 120 * 864e5)) return; st.reviewAt = Date.now(); save(); try { window.Capacitor.nativePromise("InAppReview", "requestReview", {}).catch(() => {}); } catch {} }
  const IOS_TRIAL = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() && window.Capacitor.getPlatform() === "ios");
  const trialDays = () => { const from = IOS_TRIAL ? st.trialStart : st.first; return from ? Math.max(0, TRIAL_DAYS - Math.floor((Date.now() - from) / 864e5)) : 0; };
  const full = () => isPro || trialDays() > 0;
  const toast = (m) => { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.remove("on"), 2800); };

  // ------------------------------------------------------------ print grid (registration marks)
  (() => {
    const c = $("#sky"), g = c.getContext("2d");
    const size = () => { const d = devicePixelRatio, w = c.width = innerWidth * d, h = c.height = innerHeight * d, s = 48 * d;
      g.clearRect(0, 0, w, h); g.strokeStyle = document.documentElement.dataset.theme === "night" ? "rgba(242,239,230,.12)" : "rgba(11,11,13,.13)"; g.lineWidth = d;
      for (let x = s / 2; x < w; x += s) for (let y = s / 2; y < h; y += s) { g.beginPath(); g.moveTo(x - 3 * d, y); g.lineTo(x + 3 * d, y); g.moveTo(x, y - 3 * d); g.lineTo(x, y + 3 * d); g.stroke(); } };
    size(); addEventListener("resize", size); addEventListener("themechange", size);
  })();

  // ------------------------------------------------------------ chrome
  function paintWords() {
    document.documentElement.lang = st.lang;
    $$("[data-i]").forEach((e) => { const v = t(e.dataset.i); if (typeof v === "string") e.innerHTML = v; });
    $$("[data-ip]").forEach((e) => e.placeholder = t(e.dataset.ip));
    $("#lang").textContent = st.lang === "es" ? "EN" : "ES";
    if (window.Capacitor && $("#storeLink")) $("#storeLink").remove(); $("#theme").title = $("#theme").ariaLabel = t(night() ? "day" : "night"); $("#manualLink").href = st.lang === "es" ? "https://polarissoundlab.com/selector/manual/Polaris-Selector-Manual-ES.pdf" : "https://polarissoundlab.com/selector/manual/Polaris-Selector-Manual-EN.pdf";
    paintPlan();
  }
  function paintPlan() {
    const p = $("#plan"); p.classList.toggle("pro", isPro);
    p.textContent = isPro ? t("pro") : trialDays() > 0 ? t("trial", trialDays()) : IOS_TRIAL && !st.trialStart ? t("tryFree") : t("free");
  }
  const night = () => document.documentElement.dataset.theme === "night";
  function setTheme(n) { document.documentElement.dataset.theme = n ? "night" : "day"; $('meta[name="theme-color"]').content = n ? "#0e0e10" : "#f2efe6"; sysBars(n); window.dispatchEvent(new Event("themechange")); }
  /* phone app: clock and battery always readable – dark on the day paper, light at night */
  function sysBars(n) {
    if (!NATIVE) return; const P = window.Capacitor.Plugins || {}, style = n ? "DARK" : "LIGHT";
    try { P.StatusBar && P.StatusBar.setStyle({ style }).catch(() => {}); } catch {}
    try { P.SystemBars && P.SystemBars.setStyle({ style }).catch(() => {}); } catch {}
  }
  setTheme(st.theme !== "day"); // keep an explicit choice
  $("#theme").onclick = () => { st.theme = night() ? "day" : "night"; save(); setTheme(st.theme === "night"); paintWords(); if (location.hash === "#tools") drawWheel(); };
  $("#lang").onclick = () => { st.lang = st.lang === "es" ? "en" : "es"; save(); paintWords(); route(); };
  $("#plan").onclick = $("#footPro").onclick = (e) => { e.preventDefault(); proModal(); };

  function route() {
    cancelEar();
    const v = (location.hash || "#crate").slice(1).split("/")[0];
    const id = ["crate", "oracle", "booth", "journal", "tools"].includes(v) ? v : "crate";
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
    $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.v === id));
    ({ crate: renderCrate, oracle: renderOracle, booth: renderBooth, journal: renderJournal, tools: renderTools })[id]();
  }
  $$("#nav button").forEach((b) => b.onclick = () => { location.hash = b.dataset.v; });
  addEventListener("hashchange", route);

  function modal(html, onOpen) { cancelEar(); stopCamSafe(); $("#mbody").innerHTML = html; $("#modal").hidden = false; onOpen && onOpen($("#mbody")); }
  const closeModal = () => { $("#modal").hidden = true; const secretField = $("#dgT"); if (secretField) secretField.value = ""; stopListen(); stopCamSafe(); };
  $("#mclose").onclick = closeModal; $("#modal").onclick = (e) => { if (e.target.id === "modal") closeModal(); };
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });


  // ------------------------------------------------------------ identity: the icon, alive (P + record + north star, codes, katakana)
  const IC = { o: "#ff4d1a", k: "#0b0b0d", c: "#f2efe6", y: "#1ae0ff" };
  const bars = (x0, x1, y, h, fill) => { let x = x0, n = 3, out = ""; const w = [4, 4, 6, 8, 10, 14], gp = [4, 6, 8]; while (x < x1) { n = (n * 1103515245 + 12345) & 0x7fffffff; const bw = w[n % 6]; if (n % 100 < 62) out += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${fill}"/>`; x += bw + gp[(n >> 8) % 3]; } return out; };
  /** the P with the record for a bowl; spin = the star turns */
  const markSvg = (spin) => `<rect x="200" y="180" width="168" height="664" fill="${IC.k}"/><circle cx="560" cy="412" r="232" fill="${IC.k}"/>${[118, 130, 142, 154, 166, 178, 190, 202, 214, 226].map((r) => `<circle cx="560" cy="412" r="${r}" fill="none" stroke="${IC.o}" stroke-opacity=".42" stroke-width="3"/>`).join("")}<circle cx="560" cy="412" r="98" fill="${IC.c}"/><g class="${spin ? "star spin" : "star"}"><path d="M560 292 L580 392 L680 412 L580 432 L560 532 L540 432 L440 412 L540 392 Z" fill="${IC.y}"/></g><circle cx="560" cy="412" r="16" fill="${IC.o}"/><circle cx="560" cy="412" r="7" fill="${IC.k}"/>`;
  const stripe = (w) => `<rect width="${w}" height="34" fill="${IC.c}"/><rect x="${w * 0.29}" width="18" height="34" fill="${IC.k}"/><rect x="${w * 0.29 + 18}" width="150" height="34" fill="${IC.y}"/><rect x="${w * 0.29 + 168}" width="18" height="34" fill="${IC.k}"/>`;
  function paintIdent() {
    const n = String(st.records.length).padStart(3, "0"), lab = t("recsL"), T = `font-family:'Archivo';font-weight:900;font-stretch:62%`, M = `font-family:'Space Mono';font-weight:700`, J = `font-family:'Noto Sans JP';font-weight:700`;
    const sq = `<svg class="sq" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${IC.o}"/>${stripe(1024)}${markSvg(false)}${bars(470, 812, 716, 92, IC.k)}
      <text x="470" y="842" style="${M}" font-size="22" letter-spacing="4" fill="${IC.k}">PSL·SEL—01</text><text x="884" y="200" style="${J}" font-size="64" fill="${IC.c}" writing-mode="tb" letter-spacing="6">セレクター</text>
      <text x="200" y="905" style="${M}" font-size="26" letter-spacing="9" fill="${IC.k}">POLARIS / SELECTOR</text><text x="934" y="912" text-anchor="end" style="${T}" font-size="${n.length > 3 ? 64 : 80}" fill="${IC.c}">${n}</text><text x="934" y="950" text-anchor="end" style="${M}" font-size="20" letter-spacing="5" fill="${IC.k}">${lab}</text></svg>`;
    const wide = `<svg class="wide" viewBox="0 0 1024 300"><rect width="1024" height="300" fill="${IC.o}"/>${stripe(1024)}<g transform="translate(-30 -14) scale(.37)">${markSvg(false)}</g>
      ${bars(310, 610, 150, 70, IC.k)}<text x="310" y="250" style="${M}" font-size="20" letter-spacing="4" fill="${IC.k}">PSL·SEL—01 / POLARIS</text><text x="668" y="66" style="${J}" font-size="38" fill="${IC.c}" writing-mode="tb" letter-spacing="2">セレクター</text>
      <text x="990" y="225" text-anchor="end" style="${T}" font-size="140" fill="${IC.c}">${n}</text><text x="990" y="262" text-anchor="end" style="${M}" font-size="20" letter-spacing="5" fill="${IC.k}">${lab}</text></svg>`;
    const id = $("#ident"); if (id) id.innerHTML = sq + wide;
    const em = $("#emark"); if (em && !em.firstChild) em.innerHTML = `<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${IC.o}"/>${stripe(1024)}<g transform="translate(512 512) scale(1.08) translate(-472 -512)">${markSvg(true)}</g></svg>`;
    const fm = $("#fmark"); if (fm && !fm.firstChild) fm.innerHTML = `<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${IC.o}"/>${stripe(1024)}<g transform="translate(512 512) scale(1.08) translate(-472 -512)">${markSvg(false)}</g></svg>`;
  }
  // section heads carry their catalogue code, like the sleeve
  $$(".sh").forEach((h) => { const n = $(".n", h); if (n && !$(".code", h)) $(".jp", h)?.insertAdjacentHTML("afterend", `<span class="code">PSL·SEL—${n.textContent.trim()}</span>`); });
  // ------------------------------------------------------------ crate
  const coverHtml = (r, cls = "cover") => `<div class="${cls}">${r.cover ? `<img src="${esc(r.cover)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${r.cover ? "" : `<div class="lbl">${esc(r.title || "")}</div>`}</div>`;
  const recTags = (r) => {
    const tr = (r.tracks || []).filter((x) => x.bpm || x.key);
    const bpms = tr.map((x) => x.bpm).filter(Boolean), keys = [...new Set(tr.map((x) => x.key).filter(Boolean))].slice(0, 3);
    return `${bpms.length ? `<span class="tag b">${Math.round(Math.min(...bpms))}${Math.max(...bpms) - Math.min(...bpms) > 1 ? "–" + Math.round(Math.max(...bpms)) : ""}</span>` : ""}${keys.map((k) => `<span class="tag k">${k}</span>`).join("")}${(r.tracks || []).some((x) => x.fire) ? `<span class="tag f">✦</span>` : ""}`;
  };
  function renderCrate() {
    paintIdent();
    labelDeck();
    const f = ($("#filter").value || "").toLowerCase(), sort = $("#sort").value;
    let list = st.records.filter((r) => !f || [r.artist, r.title, r.label, r.genre, ...(r.tracks || []).flatMap((x) => [x.title, x.key, x.bpm && Math.round(x.bpm)])].join(" ").toLowerCase().includes(f));
    list = list.sort(sort === "artist" ? (a, b) => (a.artist || "").localeCompare(b.artist || "") : sort === "bpm" ? (a, b) => avgBpm(a) - avgBpm(b) : (a, b) => (b.added || 0) - (a.added || 0));
    $("#crateGrid").innerHTML = list.map((r, i) => `<div class="card" data-id="${r.id}" style="animation-delay:${Math.min(i, 20) * 25}ms">${coverHtml(r)}<div class="meta"><b>${esc(r.title)}</b><small>${esc(r.artist)}</small><div class="tags">${recTags(r)}</div></div></div>`).join("");
    $$("#crateGrid .card").forEach((c) => c.onclick = () => editRecord(st.records.find((r) => r.id === c.dataset.id)));
    $("#crateEmpty").style.display = st.records.length ? "none" : "";
    $("#crateMeter").innerHTML = full() ? `<b>${st.records.length}</b> ${st.lang === "es" ? "discos" : "records"}` : `<b>${st.records.length}</b>${ownCount() < st.records.length ? "" : " / " + FREE.records}`;
  }
  const avgBpm = (r) => { const b = (r.tracks || []).map((x) => x.bpm).filter(Boolean); return b.length ? b.reduce((a, c) => a + c, 0) / b.length : 999; };
  $("#filter").oninput = renderCrate; $("#sort").onchange = renderCrate;

  const ownCount = () => st.records.filter((r) => !r.dgColl).length;
  const canAddRecord = () => { if (full() || ownCount() < FREE.records) return true; upsell(t("limitRec", FREE.records)); return false; };

  // ------------------------------------------------------------ finding records: your crate first (instant), then Discogs + MusicBrainz
  const V = window.Vision, CDN = "https://cdn.jsdelivr.net/npm/";
  const loadScript = (src) => new Promise((ok, no) => { if ($(`script[src="${src}"]`)) return ok(); const e = document.createElement("script"); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const recCode = (r) => (r.barcode ? V.canon(r.barcode) : "");
  /** records of your own crate that match every word typed (or the barcode) */
  function localFind(q) {
    const d = q.replace(/\D/g, ""), code = /^\d{8,14}$/.test(q.replace(/[\s-]/g, "")) ? V.canon(d) : "";
    if (code) return st.records.filter((r) => recCode(r) === code);
    const words = fold(q).split(/\s+/).filter(Boolean); if (!words.length) return [];
    return st.records.filter((r) => { const h = fold([r.artist, r.title, r.label, r.year, (r.tracks || []).map((x) => x.title).join(" ")].join(" ")); return words.every((w) => h.includes(w)); }).slice(0, 6);
  }
  const mbArtist = (x) => (x["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join("");
  const fromMB = (x) => ({ src: "mb", id: x.id, title: x.title || "", artist: mbArtist(x), year: (x.date || "").slice(0, 4), label: ((x["label-info"] || [])[0] || {}).label?.name || "",
    fmt: (x.media || []).map((m) => m.format).filter(Boolean).join("+"), mbScore: x.score, official: x.status === "Official", album: ((x["release-group"] || {})["primary-type"] || "") === "Album" && !((x["release-group"] || {})["secondary-types"] || []).length, rg: (x["release-group"] || {}).id, thumb: `https://coverartarchive.org/release/${x.id}/front-250`, codes: x.barcode ? [V.canon(x.barcode)] : [] });
  const fromDG = (x) => { const parts = String(x.title || "").split(" - "), artist = parts.length > 1 ? dgName(parts.shift()) : "";
    return { src: "dg", id: x.id, title: parts.join(" - "), artist, year: x.year ? String(x.year) : "", label: dgName((x.label || [])[0] || ""), fmt: [...new Set(x.format || [])].slice(0, 3).join(" · "),
      thumb: x.thumb || x.cover_image || "", cover: x.cover_image || x.thumb || "", codes: (x.barcode || []).map((b) => V.canon(b)).filter((b) => b.length >= 8 && b.length <= 13), styles: x.style || [], genres: x.genre || [],
      catno: x.catno && x.catno !== "none" ? x.catno : "", master: x.master_id || 0, country: x.country || "" }; };
  const isVinyl = (c) => /vinyl|\blp\b|12"|10"|7"/i.test(c.fmt);
  const hasToken = () => !!dgAuth();
  function searchError(e) {
    const es = st.lang === "es";
    if (navigator.onLine === false) return es ? "Sin conexión. Puedes consultar tu colección." : "Offline. Your crate is still available.";
    if (e.message === "private") return es ? "Discogs rechazó el acceso. Revisa la conexión con Discogs." : "Discogs denied access. Check your Discogs connection.";
    if (e.message === "busy") return es ? "Límite de Discogs. Intenta de nuevo en un minuto." : "Discogs rate limit. Try again in a minute.";
    return es ? "No se pudo consultar Discogs. Comprueba tu conexión." : "Could not reach Discogs. Check your connection.";
  }
  const dgSearch = (qs) => hasToken() ? dgFast(qs) : Promise.resolve([]);
  const tidy = (list) => { const seen = new Set(); return list.filter((c) => { const k = c.src + c.id; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => isVinyl(b) - isVinyl(a)); };
  /** a barcode online: Discogs (knows most vinyl) and MusicBrainz at the same time, only exact matches */
  const within = (p, ms, dflt) => Promise.race([p, new Promise((ok) => setTimeout(() => ok(dflt), ms))]);
  async function codeOnline(code) {
    const vs = V.variants(code);
    const dgP = dgSearch(`barcode=${encodeURIComponent(vs[0])}`).then((l) => l.length || !vs[1] ? l : dgSearch(`barcode=${encodeURIComponent(vs[1])}`));
    const mbP = mb(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(vs.map((v) => "barcode:" + v).join(" OR "))}&fmt=json&limit=10`, 2).then((j) => (j.releases || []).map(fromMB)).catch(() => []);
    // Discogs answers for almost every vinyl: when it does, MusicBrainz gets a moment, never the whole wait
    let failure;
    const dg = await dgP.catch(e => { failure = e; return []; });
    const mbr = await within(mbP, failure ? 900 : dg.some(c => c.codes.includes(code)) ? 80 : dg.length ? 900 : 5000, []);
    if (failure && !mbr.some(c => c.codes.includes(code))) throw failure;
    return tidy([...dg.filter((c) => !c.codes.length || c.codes.includes(code)), ...mbr.filter((c) => c.codes.includes(code))]);
  }
  /** words online (typed, or read off a sleeve). MusicBrainz is asked for albums (release groups): one row per album, and how many
      pressings each album has tells the original apart from the tributes, medleys and one-off uploads that share its words */
  const JUNK = /tribute|karaoke|medley|lullaby|soundfont|8[- ]?bit|in the style|made famous|instrumental versions?|cover versions?|piano versions?|string quartet|re-?imagined|but it'?s|but with|\bas played by|homenaje|for kids|bossa nova versions?|proof of concept/i;
  const fromRG = (g) => { const rel = (g.releases || []).find((r) => r.status === "Official") || (g.releases || [])[0] || {};
    return { src: "mb", id: rel.id, rg: g.id, title: g.title || "", artist: mbArtist(g), year: (g["first-release-date"] || "").slice(0, 4), label: "",
      fmt: [g["primary-type"], ...(g["secondary-types"] || [])].filter(Boolean).join(" · "), mbScore: g.score, pressings: (g.releases || []).length,
      album: g["primary-type"] === "Album" && !(g["secondary-types"] || []).length, official: rel.status === "Official",
      thumb: `https://coverartarchive.org/release-group/${g.id}/front-250`, codes: [] }; };
  function rankCands(list, q) {
    const qw = fold(q).split(/\s+/).filter((w) => w.length > 1);
    const score = (c) => {
      const a = fold(c.artist), ti = fold(c.title), hit = qw.filter((w) => a.includes(w) || ti.includes(w)).length;
      const rest = qw.filter((w) => !a.includes(w)), tw = ti.split(/[^a-z0-9]+/).filter(Boolean);
      let s = (c.mbScore || 60) / 10 + hit * 6 + (qw.length && hit === qw.length ? 10 : 0) + Math.log2(1 + (c.pressings || 1)) * 5;
      if (rest.length && rest.length < qw.length) { const inT = rest.filter((w) => ti.includes(w)).length; s += inT === rest.length ? 24 : inT ? 6 : -14; }
      if (tw.length && tw.every((w) => qw.includes(w) || w.length < 3)) s += 8;
      if (isVinyl(c)) s += 8; if (c.official) s += 4; if (c.album) s += 6;
      if (JUNK.test(c.title + " " + c.artist)) s -= 30; if (c.src === "dg") s += 6;
      return s; };
    const seen = new Map();
    list.filter((c) => c.id).forEach((c) => { c._s = score(c); const k = c.rg || c.src + c.id; const o = seen.get(k); if (!o || c._s > o._s) seen.set(k, c); });
    return [...seen.values()].sort((x, y) => y._s - x._s).slice(0, 12);
  }
  async function textOnline(q, fromCover) {
    const clean = q.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").replace(/\s+/g, " ").trim();
    const query = fromCover ? `releasegroup:(${clean}) OR artist:(${clean})` : `(artist:(${clean}) AND releasegroup:(${clean})) OR (${clean})`;
    let failure;
    const [dg, mbr] = await Promise.all([dgSearch(`q=${encodeURIComponent(clean)}`).catch(e => { failure = e; return []; }),
      mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(query)}&fmt=json&limit=50`).then((j) => (j["release-groups"] || []).map(fromRG)).catch((e) => { if (e.message === "busy" && !hasToken()) throw e; return []; })]);
    if (failure && !mbr.length) throw failure;
    return rankCands([...dg, ...mbr], clean);
  }
  /** catalogue-number candidates read off a centre label or a spine */
  function catNos(text) {
    const found = new Set();
    String(text || "").toUpperCase().replace(/[|•·]/g, " ").split(/\n/).forEach((line) => {
      for (const m of line.matchAll(/\b([A-Z]{1,6})[\s.-]?(\d{2,6}(?:[\s.-]?[A-Z0-9]{1,3})?)\b/g)) {
        const c = (m[1] + " " + m[2]).replace(/\s+/g, " ").trim(); if (/^(SIDE|LADO|RPM|STEREO|MONO|TIME|A|B) /.test(c)) continue; found.add(c); }
    });
    return [...found].slice(0, 3);
  }
  /** Discogs knows the catalogue number of almost every pressing: an exact catno hit beats any guess from words */
  async function catOnline(cats) {
    if (!cats.length || !hasToken()) return [];
    const lists = await Promise.all(cats.map((c) => dgSearch(`catno=${encodeURIComponent(c)}`).then((l) => l.length ? l : dgSearch(`catno=${encodeURIComponent(c.replace(/\s/g, ""))}`))));
    return lists.flat().slice(0, 8).map((c) => ({ ...c, _cat: true }));
  }
  function showCands(list, out, onPick, scores = {}) {
    out.innerHTML = list.map((c, i) => `<div class="res" data-i="${i}"><img src="${esc(c.thumb)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">
      <div><b>${esc(c.title)}</b><small>${esc([c.artist, c.year, c.label, c.fmt].filter(Boolean).join(" · "))}</small></div>${scores[c.src + c.id] != null ? `<span class="pct"><b>${scores[c.src + c.id]}%</b>${t("match")}</span>` : ""}</div>`).join("") + (list.some((c) => c.src === "dg") ? dgCredit() : "");
    $$(".res", out).forEach((el) => el.onclick = () => onPick(list[+el.dataset.i]));
  }
  function showLocal(list, out) {
    if (!list.length) return;
    out.insertAdjacentHTML("afterbegin", `<p class="mono found-h">${t("inCrate")}</p>` + list.map((r) => `<div class="res mine" data-id="${r.id}">${coverHtml(r, "ph cov")}<div><b>${esc(r.title)}</b><small>${esc([r.artist, r.year, r.label].filter(Boolean).join(" · "))}</small></div><span class="pct"><b>✓</b>${t("mine")}</span></div>`).join("") + `<p class="mono found-h">${t("online")}</p>`);
    $$(".res.mine", out).forEach((el) => el.onclick = () => { const r = st.records.find((x) => x.id === el.dataset.id); if (r) { closeModal(); editRecord(r); } });
  }
  /** add a found record to the crate (or open it if it's already there) */
  async function addCand(c, extra = {}, quiet = false) {
    const have = st.records.find((r) => (c.src === "mb" ? r.mbid === c.id : r.discogsId === c.id)); if (have) { if (quiet) toast(t("haveIt")); else editRecord(have); return have; }
    if (!canAddRecord()) return null;
    if (c.src === "mb") return addFromMB(c.id, extra, quiet);
    const rec = dgRecord({ id: c.id, title: c.title, artists: [{ name: c.artist }], year: c.year, labels: [{ name: c.label }], cover_image: c.cover, styles: c.styles, genres: c.genres }, extra);
    st.records.push(rec); save(); $("#results").innerHTML = ""; $("#q").value = ""; toast(t("added")); renderCrate(); dgFill(); learnCovers(); return rec;
  }

  $("#search").onsubmit = async (e) => {
    e.preventDefault(); const q = $("#q").value.trim(); if (!q) return;
    const out = $("#results"), mine = localFind(q), digits = q.replace(/[\s-]/g, "");
    out.innerHTML = `<p class="lede">${t("searching")}</p>`;
    try {
      const list = /^\d{8,14}$/.test(digits) ? await codeOnline(V.canon(digits)) : await textOnline(q, false);
      if (!list.length && !mine.length) { out.innerHTML = `<p class="lede">${t("noRes")}</p>`; return; }
      showCands(list, out, (c) => addCand(c, /^\d{8,14}$/.test(digits) ? { barcode: digits } : {})); showLocal(mine, out);
      if (!hasToken()) out.insertAdjacentHTML("beforeend", `<p class="lede tip">${t("dgTip")}</p>`);
    } catch (e) { out.innerHTML = `<p class="lede">${searchError(e)}</p>`; showLocal(mine, out); }
  };
  async function addFromMB(id, extra = {}, quiet = false) {
    if (!canAddRecord()) return null;
    try {
      const j = await mb(`https://musicbrainz.org/ws/2/release/${id}?inc=recordings+labels+artist-credits+release-groups+genres+tags&fmt=json`);
      const genre = ((j["release-group"] || {}).genres || j.genres || []).sort((a, b) => b.count - a.count).map((g) => g.name).slice(0, 2).join(", ");
      const tracks = [];
      (j.media || []).forEach((m, mi) => (m.tracks || []).forEach((tr) => tracks.push({ pos: tr.number || `${mi + 1}.${tr.position}`, title: tr.title, bpm: 0, key: "", energy: 0 })));
      const rec = { id: uid(), mbid: id, artist: (j["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join(""), title: j.title, label: ((j["label-info"] || [])[0] || {}).label?.name || "",
        year: (j.date || "").slice(0, 4), genre, cover: `https://coverartarchive.org/release/${id}/front-250`, tracks, added: Date.now(), ...(j.barcode ? { barcode: j.barcode } : {}), ...extra };
      st.records.push(rec); save(); $("#results").innerHTML = ""; $("#q").value = ""; toast(t("added")); renderCrate(); if (!quiet) editRecord(rec); learnCovers(); return rec;
    } catch { toast(t("noRes")); return null; }
  }

  // ------------------------------------------------------------ cover memory: a fingerprint of every sleeve in the crate, learned in the background
  const FPK = "polaris-selector-fp";
  const fpStore = (() => { try { return JSON.parse(localStorage.getItem(FPK)) || {}; } catch { return {}; } })();
  const fpSave = () => { try { localStorage.setItem(FPK, JSON.stringify(fpStore)); } catch {} };
  let fpLib = null;
  function library() {
    if (fpLib) return fpLib; const ids = new Set(st.records.map((r) => r.id));
    return (fpLib = Object.entries(fpStore).filter(([id]) => ids.has(id)).map(([id, e]) => ({ id, f: [e.b, ...(e.l || [])].filter(Boolean).map(V.dec).filter(Boolean) })).filter((e) => e.f.length));
  }
  const imgLoad = (src) => new Promise((ok, no) => { const im = new Image(), tm = setTimeout(() => no(new Error("slow")), 12000); im.crossOrigin = "anonymous";
    im.onload = () => { clearTimeout(tm); ok(im); }; im.onerror = () => { clearTimeout(tm); no(new Error("img")); }; im.src = src; });
  /** covers from other sites can't always be read pixel by pixel; then a free image relay fetches a small copy */
  const relay = (u) => `https://wsrv.nl/?url=${encodeURIComponent(u.replace(/^https?:\/\//, ""))}&w=300&h=300&fit=inside&output=jpg&q=82`;
  async function printOf(url) { if (!url) return null; for (const src of [url, relay(url)]) { try { return V.enc(V.ofImage(await imgLoad(src))); } catch {} } return null; }
  const needPrint = (r) => { const e = fpStore[r.id]; return r.cover && (!e || e.u !== r.cover || (!e.b && (!e.x || Date.now() - e.x > 3 * 864e5))); };
  const coverStats = () => { const c = st.records.filter((r) => r.cover); return { n: c.filter((r) => fpStore[r.id] && fpStore[r.id].b && fpStore[r.id].u === r.cover).length, t: c.length }; };
  let learning = false;
  async function learnCovers() {
    if (learning || !navigator.onLine) return; learning = true;
    try {
      for (;;) {
        const todo = st.records.filter(needPrint).slice(0, 4); if (!todo.length) break;
        await Promise.all(todo.map(async (r) => { const b = await printOf(r.cover), e = fpStore[r.id] || {}; fpStore[r.id] = { ...e, u: r.cover, b: b || "", x: b ? 0 : Date.now() }; }));
        fpSave(); fpLib = null; dispatchEvent(new Event("covers")); await new Promise((ok) => setTimeout(ok, 80));
      }
    } finally { learning = false; }
  }
  /** a confirmed real photo of the sleeve teaches the crate how it looks under your lights */
  function teach(id, f) { if (!f) return; const e = fpStore[id] || { u: "", b: "" }; e.l = [V.enc(f), ...(e.l || [])].slice(0, 3); fpStore[id] = e; fpSave(); fpLib = null; }
  setTimeout(learnCovers, 4000); addEventListener("online", learnCovers);

  // ------------------------------------------------------------ scan · one reader for everything: barcode, catalogue number, cover words, your own covers
  const RETAIL = ["ean_13", "ean_8", "upc_a", "upc_e"], RD = window.Reader;
  /** the phone's own eyes (Apple Vision / Google ML Kit, in the app): reads words and barcodes off a frame in a fraction of a second, offline */
  let pvOk = null, pvLive = false; // asked once at start: is the native reader in this build? and Apple's Live Text camera?
  const pvPlugin = (() => { try { return NATIVE && window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin("PolarisVision") : null; } catch { return null; } })();
  if (pvPlugin) Promise.race([pvPlugin.available(), new Promise((_, no) => setTimeout(no, 3000))]).then((r) => { pvOk = !!(r && r.text); pvLive = !!(r && r.live); }, () => { pvOk = false; }); else pvOk = false;
  const PV = () => (pvOk ? pvPlugin : null);
  /** iPhone: Apple's Live Text camera, full screen, reading all the time (falls back to the page camera if it can't start) */
  delete st.webCam; // old releases persisted a temporary Live Text failure
  const LIVE = () => !!(PV() && pvLive);
  /** a picture (data URL) on a canvas */
  const imgCanvas = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); ok(c); }; im.onerror = no; im.src = src; });
  /** the older full-screen barcode reader, only where the native reader isn't in the build */
  const NATIVE_BC = () => !PV() && !!(NATIVE && window.Capacitor.Plugins && window.Capacitor.Plugins.CapacitorBarcodeScanner);
  async function nativeCode() {
    const r = await window.Capacitor.Plugins.CapacitorBarcodeScanner.scanBarcode({ hint: 17, scanInstructions: t("nativeHint"), scanButton: false, cameraDirection: 1, scanOrientation: 3 });
    const raw = String((r && r.ScanResult) || "").replace(/\D/g, ""); if (!raw) return null;
    for (const f of raw.length === 8 ? ["ean_8", "upc_e"] : [undefined]) { const c = V.canon(raw, f); if ((c.length === 13 || c.length === 8) && V.gs1(c)) return c; }
    return null;
  }
  async function detector() {
    if (detector.d) return detector.d;
    try { if ("BarcodeDetector" in window) { const f = await window.BarcodeDetector.getSupportedFormats(); if (f.includes("ean_13")) return (detector.d = new window.BarcodeDetector({ formats: RETAIL.filter((x) => f.includes(x)) })); } } catch {}
    await loadScript(CDN + "barcode-detector@3.2.5/dist/iife/ponyfill.js");
    return (detector.d = new window.BarcodeDetectionAPI.BarcodeDetector({ formats: RETAIL }));
  }
  /** only retail barcodes with a correct check digit: no phantom codes read off the artwork */
  const goodCode = (x) => { if (!RETAIL.includes(x.format)) return null; const c = V.canon(x.rawValue ?? x.value, x.format); return (c.length === 13 || c.length === 8) && V.gs1(c) ? c : null; };
  let ocrW = null, ocrLog = null;
  const ocrWorker = () => (ocrW ||= loadScript(CDN + "tesseract.js@7.0.0/dist/tesseract.min.js").then(() => Tesseract.createWorker("eng", 1, { logger: (l) => ocrLog && ocrLog(l) })).catch((e) => { ocrW = null; throw e; }));
  /** browser fallback: Tesseract lines in the same shape the phone gives (0…1, top-left) */
  /** grey, stretched contrast: printed words stand out from the artwork, which is what Tesseract needs */
  function forOcr(pic) {
    const c = document.createElement("canvas"); c.width = pic.width; c.height = pic.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(pic, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 4) { const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = y; hist[y]++; }
    const n = d.length / 4; let lo = 0, hi = 255, a = 0; while (lo < 255 && (a += hist[lo]) < n * 0.02) lo++; a = 0; while (hi > 0 && (a += hist[hi]) < n * 0.02) hi--;
    const k = 255 / Math.max(24, hi - lo); for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(255, (d[i] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
    g.putImageData(im, 0, 0); return c;
  }
  async function webRead(pic) {
    const w = await ocrWorker(), { data } = await w.recognize(forOcr(pic), {}, { blocks: true }), W = pic.width, H = pic.height, lines = [];
    (data.blocks || []).forEach((bl) => (bl.paragraphs || []).forEach((p) => (p.lines || []).forEach((l) => {
      const b = l.bbox || {}, txt = (l.text || "").trim(); if (!txt || (l.confidence ?? 100) < 45) return;
      lines.push({ text: txt, conf: (l.confidence ?? 80) / 100, x: b.x0 / W, y: b.y0 / H, w: (b.x1 - b.x0) / W, h: (b.y1 - b.y0) / H });
    })));
    return lines;
  }
  /** a square picture of what's in the guide (a little wider, for the edges), at most `max` pixels */
  function grab(v, box, max = 1100) {
    const W = v.videoWidth, H = v.videoHeight, e = Math.min(W, H, box.s * 1.16), x = Math.max(0, Math.min(W - e, box.x - (e - box.s) / 2)), y = Math.max(0, Math.min(H - e, box.y - (e - box.s) / 2));
    const n = Math.round(Math.min(max, e)), c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v, x, y, e, e, 0, 0, n, n); return c;
  }
  const b64 = (c, q = 0.82) => c.toDataURL("image/jpeg", q).split(",")[1];

  /* --- the AI layer: a vision model looks at the photo when the phone's own reading isn't enough (Pro). It only names the record;
     the archives still confirm it, so it never invents a pressing. Off until the Polaris endpoint is live. */
  const AI_URL = "";
  const aiOn = () => !!AI_URL && navigator.onLine;
  async function aiName(pic) {
    const r = await fetch(AI_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: b64(pic, 0.8), lang: st.lang, app: "selector", device: (st.dev ||= uid()) }) });
    if (!r.ok) throw new Error(r.status === 429 ? "busy" : "ai"); save();
    const j = await r.json(); if (!j || (!j.artist && !j.title && !j.catno && !j.barcode)) return null; return j;
  }

  /** a real tap in the hand on iPhone and Android (the browser's vibration where there's no app) */
  const HAP = (() => { try { return NATIVE && window.Capacitor.registerPlugin ? window.Capacitor.registerPlugin("Haptics") : null; } catch { return null; } })();
  const buzz = (k) => { try { if (HAP) { (k === "ok" ? HAP.notification({ type: "SUCCESS" }) : k === "warn" ? HAP.notification({ type: "WARNING" }) : HAP.impact({ style: k === "soft" ? "LIGHT" : "MEDIUM" })).catch(() => {}); return; } } catch {} navigator.vibrate?.(k === "ok" ? [30, 50, 30] : 30); };
  /** Discogs allows 60 searches a minute per app key: the live reader keeps a reserve and never waits in line */
  const dgLog = [], budget = () => { const now = Date.now(); while (dgLog.length && now - dgLog[0] > 60000) dgLog.shift(); return 54 - dgLog.length; };
  async function dgFast(qs) {
    dgLog.push(Date.now());
    const r = await discogsFetch(`${DG}/database/search?${qs}&type=release&per_page=12`).catch(() => null);
    if (!r) throw new Error("net"); if (r.status === 429) { for (let i = 0; i < 20; i++) dgLog.push(Date.now()); throw new Error("busy"); }
    if (!r.ok) throw new Error([401,403].includes(r.status) ? "private" : "net");
    const j = await r.json(); return (j.results || []).map(fromDG);
  }
  /** every archive search goes through here once: same question, same answer */
  const lookCache = new Map();
  const dgCached = (qs) => { if (!lookCache.has(qs)) lookCache.set(qs, dgFast(qs).then((l) => { if (!l.length) setTimeout(() => lookCache.delete(qs), 60000); return l; }, (e) => { lookCache.delete(qs); throw e; })); return lookCache.get(qs); };

  /** search the archives with everything read, weigh each answer, and say how sure we are */
  async function identify(ev, f, live) {
    const plan = hasToken() ? RD.plan(ev) : [];
    if (live && budget() < plan.filter((x) => !lookCache.has(x.qs)).length + 8) return { ranked: [], verdict: { sure: false }, skipped: true, err: new Error("busy") };
    const jobs = plan.map((x) => dgCached(x.qs));
    if (ev.codes.length) jobs.push(...ev.codes.map((c) => codeOnline(c)));
    const responses = await Promise.allSettled(jobs);
    let list = tidy(responses.filter(r => r.status === "fulfilled").flatMap(r => r.value));
    const failure = responses.find(r => r.status === "rejected");
    if (!list.length && failure) throw failure.reason;
    if (!hasToken() && !list.length && ev.cats.length) {
      const cat = ev.cats[0].text.replace(/[^A-Za-z0-9 .-]/g, " ").trim();
      const query = encodeURIComponent('catno:"' + cat + '"');
      if (cat) list = await within(mb("https://musicbrainz.org/ws/2/release/?query=" + query + "&fmt=json&limit=10", 1)
        .then(j => (j.releases || []).map(x => ({ ...fromMB(x), catno: (x["label-info"] || []).find(l => l["catalog-number"])?.["catalog-number"] || "" }))).catch(() => []), 3000, []);
    }
    if (!list.length && ev.big.length) list = await within(textOnline(ev.big.map((b) => b.text).join(" "), true).catch(() => []), 5000, []);
    const wanted = list.map((c) => ({ c, w: RD.weigh(c, ev, null) })).sort((a, b) => b.w.score - a.w.score).slice(0, 10);
    // the artwork has the last word: compare the photo with each candidate's cover
    if (f && f.length) await Promise.all(wanted.slice(0, 8).map(async (o) => { const p = V.dec(await printOf(o.c.thumb)); if (p) o.sim = Math.max(...f.map((x) => V.sim(x, p))); }));
    for (const o of wanted) { const w = RD.weigh(o.c, ev, o.sim); o.c._s = w.score; o.c._why = w.why; o.c._sim = o.sim; }
    const ranked = RD.group(wanted.map((o) => o.c));
    return { ranked, verdict: RD.verdict(ranked, ev) };
  }

  let camStream = null, camLoop = 0, liveOff = null;
  function stopCam() { clearTimeout(camLoop); if (camStream) camStream.getTracks().forEach((x) => x.stop()); camStream = null; if (liveOff) { const f = liveOff; liveOff = null; f(); } }
  function scanModal() {
    if (!st.records.length && !canAddRecord()) return;
    const native = !!PV(); let nat = LIVE();
    modal(`<div class="scan${nat ? " nat" : ""}"><h2>${t("scanH")}</h2><p class="lede">${t(nat ? "scanHintL" : native ? "scanHintN" : "scanHint")}</p>
      <div class="cam"><video playsinline muted autoplay></video><svg class="quad" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points=""/></svg>
        <div class="frame"><i></i><i></i><i></i><i></i><span class="laser"></span></div>
        <div class="hud mono"><span class="live">● ${t("live")}</span><span id="hudR"></span></div>
        <button class="torch" id="torch" hidden aria-label="${t("torch")}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 2h10v4l-3 4v12h-4V10L7 6z" fill="currentColor"/></svg></button>
        <button class="guess" id="guess" hidden></button>
        <div class="chips mono" id="chips"><span data-c="code"><i></i>${t("chipCode")}<b></b></span><span data-c="cat"><i></i>${t("chipCat")}<b></b></span><span data-c="words"><i></i>${t("chipWords")}<b></b></span></div>
        <div class="camMsg" id="camMsg">${t("camLoad")}</div></div>
      <div class="scanbar"><button class="btn gold big" id="shot"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 7h3l2-3h6l2 3h3v13H4z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/></svg><span id="shotL">${t(nat ? "camOpen" : native ? "shotN" : "shot")}</span></button>
      ${NATIVE_BC() ? `<button class="btn" id="natCode"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M16 8v8" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>${t("nativeCode")}</button>` : ""}<button class="btn ghost" id="typeIt">${t("typeIt")}</button><button class="btn ghost" id="handIt">${t("byHand")}</button></div>
      <div id="scanOut" class="scanOut"></div></div>`, async (m) => {
      const v = $("video", m), msg = $("#camMsg", m), out = $("#scanOut", m), cam = $(".cam", m), frameEl = $(".frame", m), poly = $(".quad polygon", m), guessEl = $("#guess", m), hudR = $("#hudR", m), chips = $("#chips", m);
      $("#typeIt", m).onclick = () => { stopCam(); closeModal(); $("#q").focus(); $("#q").scrollIntoView({ block: "center" }); };
      $("#handIt", m).onclick = () => { stopCam(); closeModal(); $("#manual").click(); };
      let detecting = false, readId = 0, lastText = performance.now(), paused = false, det = null, lastCode = "", lastCodeAt = 0, frame = null, votes = [], reading = false, lastRead = 0, lastSig = "", seen = 0, looking = "", shown = null, shownEv = null;
      const reject = new Set(), tried = [];
      const toks = (ev) => new Set([...ev.codes, ...ev.cats.map((c) => c.key), ...ev.big.flatMap((b) => RD.words(b.text)).filter((w) => w.length > 1)]);
      const alike = (a, b) => { if (!a || !b || !a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n); };
      let lastToks = null;
      const hud = () => { if (!hudR.isConnected) return removeEventListener("covers", hud); const s = coverStats(); hudR.textContent = !s.t ? "" : s.n < s.t ? t("learning", s.n, s.t) : t("knows", s.n); };
      hud(); addEventListener("covers", hud); learnCovers();
      const chip = (k, val) => { const el = $(`[data-c="${k}"]`, chips); if (!el) return; el.classList.toggle("on", !!val); $("b", el).textContent = val || ""; };
      const chipsFrom = (ev) => { chip("code", ev.codes[0] || ""); chip("cat", ev.cats[0] ? ev.cats[0].text : ""); chip("words", ev.big.slice(0, 2).map((b) => b.text).join(" / ")); };
      const clearChips = () => { chip("code"); chip("cat"); chip("words"); };
      /** the guide square, in camera pixels */
      const geo = () => { const vr = v.getBoundingClientRect(), fr = frameEl.getBoundingClientRect(), W = v.videoWidth, H = v.videoHeight, k = Math.max(vr.width / W, vr.height / H);
        const ox = (vr.width - W * k) / 2, oy = (vr.height - H * k) / 2; return { box: { x: (fr.left - vr.left - ox) / k, y: (fr.top - vr.top - oy) / k, s: Math.min(fr.width, fr.height) / k }, k, ox, oy, vr }; };
      const drawQuad = (q, g) => { if (!q) { poly.setAttribute("points", ""); cam.classList.remove("lock"); return; } cam.classList.add("lock");
        poly.setAttribute("points", q.corners.map(([x, y]) => `${((x * g.k + g.ox) / g.vr.width) * 100},${((y * g.k + g.oy) / g.vr.height) * 100}`).join(" ")); };
      const resume = () => { if (nat) { out.innerHTML = ""; liveGo(); return; } if (!camStream) { startCam().then((ok) => ok && resume()); return; } paused = false; frame = null; lastCode = ""; scanEl.classList.remove("done"); votes = []; lastSig = ""; seen = 0; shown = null; lastToks = null; out.innerHTML = ""; v.play().catch(() => {}); cam.classList.remove("got", "hold", "busy", "pic"); cam.style.backgroundImage = ""; msg.textContent = ""; guessEl.hidden = true; clearChips(); clearTimeout(camLoop); camLoop = setTimeout(tick, 60); };
      const scanEl = $(".scan", m);
      const active = () => scanEl.isConnected && !$("#modal").hidden;
      const freeze = (pic) => { if (nat) liveHalt(); paused = true; scanEl.classList.add("done"); clearTimeout(camLoop); guessEl.hidden = true; cam.classList.toggle("pic", !!pic); if (pic) { cam.classList.add("got"); cam.style.backgroundImage = `url(${pic.toDataURL("image/jpeg", 0.75)})`; } drawQuad(null); };
      const fallback = (q, pic) => {
        out.insertAdjacentHTML("beforeend", `<div class="fall">${aiOn() && pic ? `<button class="btn gold" data-a="ai"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" fill="currentColor"/></svg>${t("aiBtn")}</button>` : ""}<button class="btn ${aiOn() && pic ? "" : "gold"}" data-a="again">${t("retry")}</button><a class="btn ghost" target="_blank" rel="noopener" href="https://www.discogs.com/search/?q=${encodeURIComponent(q)}&type=release">${t("onDiscogs")}</a><button class="btn ghost" data-a="type">${t("typeIt")}</button><button class="btn ghost" data-a="hand">${t("byHand")}</button></div>`);
        $('[data-a="again"]', out).onclick = resume; $('[data-a="type"]', out).onclick = () => $("#typeIt", m).click(); $('[data-a="hand"]', out).onclick = () => $("#handIt", m).click();
        const ai = $('[data-a="ai"]', out); if (ai) ai.onclick = () => askAI(pic);
      };
      // it's in the crate
      const found = (r, how, f) => {
        freeze(); buzz("ok"); v.pause(); cam.classList.add("hold", "hit"); setTimeout(() => cam.classList.remove("hit"), 600);
        const bpm = (r.tracks || []).map((x) => x.bpm).filter(Boolean), keys = [...new Set((r.tracks || []).map((x) => x.key).filter(Boolean))];
        msg.innerHTML = how === "code" ? t("codeHave") : t("inCrate");
        out.innerHTML = `<div class="found">${coverHtml(r)}<div class="fmeta"><span class="eyebrow">${t("inCrate")} · ${how === "code" ? t("byCode") : t("byCover")}</span><b>${esc(r.title)}</b><small>${esc([r.artist, r.year, r.label].filter(Boolean).join(" · "))}</small>
          <small class="mono">${(r.tracks || []).length} ${t("songsN")}${bpm.length ? ` · ${Math.min(...bpm)}–${Math.max(...bpm)} BPM` : ""}${keys.length ? " · " + esc(keys.slice(0, 4).join(" ")) : ""}</small></div></div>
          <div class="fall"><button class="btn gold" data-a="open">${t("openRec")}</button><button class="btn" data-a="next">${t("scanNext")}</button>${how === "code" ? "" : `<button class="btn ghost" data-a="no">${t("notThis")}</button>`}</div>`;
        $('[data-a="open"]', out).onclick = () => { if (f) teach(r.id, f); stopCam(); closeModal(); editRecord(r); };
        $('[data-a="next"]', out).onclick = () => { if (f) teach(r.id, f); resume(); };
        const no = $('[data-a="no"]', out); if (no) no.onclick = () => { reject.add(r.id); resume(); };
        out.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      /** what made us sure, in plain words: the proof a DJ can check at a glance */
      const proof = (c, ev) => { const w = c._why || [], p = [];
        if (w.includes("code")) p.push(`${t("proofCode")} <b>${esc(ev.codes[0] || "")}</b>`);
        if (w.includes("cat")) p.push(`${t("proofCat")} <b>${esc(c.catno || "")}</b>`);
        if (w.includes("text")) p.push(t("proofText"));
        if (c._sim != null && c._sim >= 0.6) p.push(`${t("proofCover")} <b>${Math.round(c._sim * 100)}%</b>`);
        return p; };
      const meta = (c) => [c.year, c.label, c.catno, c.country, c.fmt].filter(Boolean).join(" · ");
      let addedHere = 0, rest = { id: "", until: 0 }; // the record just added stays quiet while you swap it for the next one
      const resting = (id) => id === rest.id && Date.now() < rest.until;
      const add = async (c, ev, f, keep) => {
        if (!keep) { stopCam(); closeModal(); }
        const rec = await addCand(c, ev && ev.codes[0] ? { barcode: ev.codes[0] } : {}, keep);
        if (rec && f && f[0]) teach(rec.id, f[0]);
        if (keep && $(".cam", document)) { if (rec) { addedHere++; buzz("ok"); rest = { id: rec.id, until: Date.now() + 6000 }; } if (ev) tried.push(toks(ev)); resume(); if (rec) msg.innerHTML = t("addedN", addedHere); }
      };
      /** one record, named with its proof: add it in one tap */
      const sureCard = (c, ev, f, rest, picked) => {
        freeze(); v.pause(); buzz(picked ? "soft" : "ok"); if (!picked) { cam.classList.add("hold", "hit"); setTimeout(() => cam.classList.remove("hit"), 600); }
        msg.innerHTML = t(picked ? "picked" : "sure"); const p = proof(c, ev);
        out.innerHTML = `<div class="match"><div class="mcov">${c.thumb || c.cover ? `<img src="${esc(c.cover || c.thumb)}" alt="" onerror="this.remove()">` : ""}</div><div class="mmeta"><span class="eyebrow${picked ? " pick" : ""}">${t(picked ? "pickedH" : "sureH")}</span><span class="mart">${esc(c.artist)}</span><b>${esc(c.title)}</b><small>${esc(meta(c))}</small>
          ${p.length ? `<div class="proof mono"><span>${t("matchOn")}</span>${p.map((x) => `<em>✓ ${x}</em>`).join("")}</div>` : ""}${c.editions > 1 ? `<small class="ed mono">${t("editions", c.editions)}</small>` : ""}</div></div>
          <div class="fall"><button class="btn gold big" data-a="add">${t("addIt")}</button><button class="btn" data-a="keep">${t("addKeep")}</button><button class="btn ghost" data-a="no">${t("notThis")}</button></div><div id="alts"></div>${c.src === "dg" ? dgCredit() : ""}`;
        $('[data-a="add"]', out).onclick = () => add(c, ev, f);
        $('[data-a="keep"]', out).onclick = () => add(c, ev, f, true);
        $('[data-a="no"]', out).onclick = () => { $(".match", out).classList.add("off"); $('[data-a="no"]', out).remove(); options(rest, ev, f, $("#alts", out), true); };
        out.scrollIntoView({ behavior: "smooth", block: "nearest" });
      };
      /** a short list to choose from, best first, each with its match score */
      const options = (list, ev, f, box = out, alts = false, pic) => {
        const sc = {}; list.forEach((c) => { sc[c.src + c.id] = c._s; });
        box.innerHTML = list.length ? `${alts ? `<p class="mono found-h">${t("others")}</p>` : ""}<div class="results" id="sr"></div>` : "";
        if (list.length) showCands(list.slice(0, 6), $("#sr", box), (c) => sureCard(c, ev, f, list.filter((x) => x !== c), true), sc);
        const mine = ev.big.length ? localFind(ev.big.map((b) => b.text).join(" ")) : []; if (mine.length && $("#sr", box)) showLocal(mine, $("#sr", box));
        if (!alts) { fix(ev, f, pic); fallback(ev.big.map((b) => b.text).join(" ") || (ev.cats[0] || {}).text || "", pic); }
      };
      /** the words we read, editable: one tap to correct a misread letter and search again */
      const fix = (ev, f, pic) => {
        const q = [ev.big.map((b) => b.text).join(" "), ev.cats[0] ? ev.cats[0].text : ""].filter(Boolean).join(" ");
        out.insertAdjacentHTML("afterbegin", `<form class="fix"><label class="mono">${t("fix")}</label><div><input value="${esc(q)}" autocapitalize="none" spellcheck="false"><button class="btn gold">${t("search")}</button></div></form>`);
        $(".fix", out).onsubmit = (e) => { e.preventDefault(); const nq = $(".fix input", out).value.trim(); if (!nq) return;
          const ev2 = RD.evidence([{ text: nq, h: 0.2, conf: 1 }], ev.codes); ev2.cats = RD.catalogue([{ text: nq }]).concat(ev2.cats); look(ev2, f, pic, true); };
      };
      /** search with what was read; `force` = the shutter: always show an answer */
      const look = async (ev, f, pic, force) => {
        if (looking === ev.sig && !force) return; looking = ev.sig; cam.classList.add("busy"); if (force) { freeze(pic); msg.innerHTML = t("chipLook"); out.innerHTML = `<div class="lookw mono"><span></span>${t("chipLook")}</div>`; }
        let res; try { res = await identify(ev, f, !force); } catch (e) { res = { ranked: [], verdict: { sure: false }, err: e }; }
        cam.classList.remove("busy"); if (nat) lu({ busy: false }); if (looking === ev.sig) looking = ""; if (!res.skipped) tried.push(toks(ev));
        if (!active() || (paused && !force)) return;
        if (res.err && !force) {
          const status = searchError(res.err);
          if (nat) lu({ status }); else msg.textContent = status;
          return;
        }
        const { ranked, verdict } = res;
        if (verdict.sure) { const mine = st.records.find((r) => (ranked[0].src === "dg" ? r.discogsId === ranked[0].id : r.mbid === ranked[0].id)); if (mine && resting(mine.id) && !force) return;
          return mine ? found(mine, verdict.how === "code" ? "code" : "cover", f && f[0]) : sureCard(ranked[0], ev, f, ranked.slice(1)); }
        if (!force) { // live: a quiet suggestion, the camera keeps reading
          if (ranked[0] && ranked[0]._s >= 45 && !reject.has(ranked[0].src + ranked[0].id)) { shown = ranked; shownEv = ev;
            if (nat) { lu({ guess: { title: ranked[0].title || "", sub: [ranked[0].artist, ranked[0].year, ranked[0].catno].filter(Boolean).join(" · "), thumb: ranked[0].thumb || "", score: ranked[0]._s + "%" }, status: t("liveGuess") }); buzz("soft"); return; }
            guessEl.hidden = false; guessEl.classList.add("net");
            guessEl.innerHTML = `<div class="gcov">${ranked[0].thumb ? `<img src="${esc(ranked[0].thumb)}" alt="">` : ""}</div><span><b>${esc(ranked[0].title)}</b><small>${esc(ranked[0].artist)}</small></span><em>${t("seeAll")}</em>`;
            guessEl.onclick = () => { freeze(pic); msg.innerHTML = t("isThis"); out.innerHTML = ""; options(ranked, ev, f, out, false, pic); }; }
          if (nat) lu({ status: t("liveKeep") });
          return;
        }
        if (!ranked.length) { msg.innerHTML = res.err ? searchError(res.err) : t(ev.empty ? "readNo" : "noRes"); out.innerHTML = ""; if (!ev.empty) fix(ev, f, pic); fallback(ev.big.map((b) => b.text).join(" "), pic); return; }
        msg.innerHTML = t("isThis"); out.innerHTML = ""; options(ranked, ev, f, out, false, pic);
      };
      const askAI = async (pic) => {
        if (!full()) return upsell(t("aiPro"));
        out.innerHTML = `<div class="lookw mono"><span></span>${t("aiWork")}</div>`; msg.innerHTML = t("aiWork");
        let j = null; try { j = await aiName(pic); } catch (e) { msg.innerHTML = e.message === "busy" ? t("busy") : t("aiNo"); out.innerHTML = ""; fallback("", null); return; }
        if (!j) { msg.innerHTML = t("aiNo"); out.innerHTML = ""; fallback("", null); return; }
        const lines = [{ text: j.artist || "", h: 0.2, conf: 1 }, { text: j.title || "", h: 0.19, conf: 1 }, { text: j.catno || "", h: 0.04, conf: 1 }, { text: j.label || "", h: 0.03, conf: 1 }].filter((l) => l.text);
        const codes = j.barcode && V.gs1(V.canon(j.barcode)) ? [V.canon(j.barcode)] : [];
        look(RD.evidence(lines, codes), V.ofFrame(pic, { x: 0, y: 0, s: pic.width }, { quad: false }), pic, true);
      };
      // a barcode
      const onCode = async (code) => {
        const mine = st.records.find((r) => recCode(r) === code); if (mine && resting(mine.id) && !paused) { if (!nat) { clearTimeout(camLoop); camLoop = setTimeout(tick, 300); } return; } freeze(); if (mine) return found(mine, "code");
        cam.classList.add("got"); buzz("tick"); msg.innerHTML = t("gotCode", code); chip("code", code);
        if (!canAddRecord()) return;
        try {
          const ev = RD.evidence([], [code]), res = await identify(ev, null), list = res.ranked;
          if (!active()) return;
          if (list.length && (res.verdict.sure || list.length === 1)) return sureCard(list[0], ev, frame, list.slice(1));
          if (list.length) { msg.innerHTML = t("isThis"); out.innerHTML = ""; options(list, ev, frame); return; }
          msg.innerHTML = t("noCode", code); fallback(code, null);
        } catch (e) { msg.innerHTML = searchError(e); fallback(code, null); }
      };
      /** the phone reads the frame: barcodes go straight through, words and catalogue numbers are searched once they hold still */
      const nativeRead = async (force) => {
        if (reading || !camStream || !v.videoWidth) return;
        const request = ++readId;
        const textDue = force || performance.now() - lastText > 700;
        if (textDue) lastText = performance.now();
        reading = true; lastRead = performance.now();
        const g = geo(), q = frame && frame.quad, pic = force && q ? V.flatten(v, q.corners, 1100) : grab(v, g.box, force ? 1400 : textDue ? 1000 : 800);
        let r = null; try { r = await within(PV().analyze({ image: b64(pic, force ? 0.9 : 0.8), text: textDue, codes: true }), force ? 6000 : 2300, null); } catch {}
        if (request !== readId || !active()) return;
        reading = false;
        if (!camStream || (paused && !force)) return;
        if (!r) {
          if (force) { freeze(pic); msg.textContent = t("liveKeep"); fallback("", pic); }
          return;
        }
        const codes = [...new Set((r.codes || []).map(goodCode).filter(Boolean))];
        if (codes.length) return onCode(codes[0]);
        if (!textDue) return;
        const ev = RD.evidence(r.lines || [], codes); chipsFrom(ev);
        const f = frame && frame.length ? frame : V.ofFrame(v, g.box);
        if (force) return look(ev, f, pic, true);
        const tk = toks(ev);
        if (ev.empty || looking || tried.some((x) => alike(x, tk) >= 0.8)) return;
        if (alike(tk, lastToks) >= 0.6) seen++; else { lastToks = tk; seen = 0; }
        const strong = ev.cats.length || ev.big.some((b) => RD.words(b.text).length >= 2) || ev.big.length >= 2;
        if (strong && seen >= 1) look(ev, f, pic, false);
      };
      // the live loop: your own covers every frame, the phone's reading a few times a second
      const tick = async () => {
        if (!active() || !camStream || paused) return; const t0 = performance.now();
        if (v.readyState >= 2 && v.videoWidth) {
          const g = geo();
          let quick = null;
          try { quick = V.centreBarcode(v, g.box); } catch {}
          if (quick) return onCode(quick);
          if (PV() && t0 - lastRead > 180) nativeRead(false);
          if (det && !detecting) {
            detecting = true;
            det.detect(v).then(items => {
              if (!active() || paused || !camStream) return;
              const code = items.map(goodCode).find(Boolean);
              if (code) { clearTimeout(camLoop); onCode(code); }
            }).catch(() => {}).finally(() => { detecting = false; });
          }
          if (paused || !camStream) return;

          const lib = library().filter((e) => !reject.has(e.id) && !resting(e.id));
          if (lib.length) {
            frame = V.ofFrame(v, g.box); drawQuad(frame.quad, g);
            const [a, b] = V.rank(frame, lib, 2), s1 = a ? a.score : 0, gap = s1 - (b ? b.score : 0.3), r = a && st.records.find((x) => x.id === a.id);
            votes.push(r && s1 >= 0.5 ? a.id : null); if (votes.length > 4) votes.shift(); const same = votes.filter((x) => x && x === (a && a.id)).length;
            if (r && s1 >= 0.5) { guessEl.hidden = false; guessEl.classList.remove("net"); guessEl.innerHTML = `${coverHtml(r, "gcov")}<span><b>${esc(r.title)}</b><small>${esc(r.artist)}</small></span><em>${Math.round(s1 * 100)}%</em>`; guessEl.onclick = () => found(r, "cover", frame[0]); }
            else if (!shown) guessEl.hidden = true;
            const sure = frame.quad ? (s1 >= 0.72 && gap >= 0.1) || (s1 >= 0.6 && gap >= 0.06 && same >= 2) || (s1 >= 0.55 && gap >= 0.05 && same >= 3) : s1 >= 0.7 && gap >= 0.1 && same >= 2;
            if (r && sure) return found(r, "cover", frame[0]);
          }

        }
        camLoop = setTimeout(tick, Math.max(30, 120 - (performance.now() - t0)));
      };
      const startCam = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
          if (!active()) { stream.getTracks().forEach(track => track.stop()); return false; }
          camStream = stream; v.srcObject = stream; await v.play();
          if (!active() || stream !== camStream) return false; msg.textContent = "";
        } catch { msg.innerHTML = t("camNo"); $("#shot", m).disabled = true; return false; }
        const track = camStream.getVideoTracks()[0], caps = (track.getCapabilities && track.getCapabilities()) || {};
        if ((caps.focusMode || []).includes("continuous")) track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
        if (caps.torch) { const tb = $("#torch", m); tb.hidden = false; let on = false; tb.onclick = () => { on = !on; tb.classList.toggle("on", on); track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); }; }
        return true;
      };
      const natB = $("#natCode", m);
      if (natB) natB.onclick = async () => {
        freeze(); stopCam(); out.innerHTML = "";
        let code = null; try { code = await nativeCode(); } catch {}
        if (!active()) return; // the scan window was closed meanwhile
        if (!(await startCam())) return;
        if (code) return onCode(code);
        resume();
      };
      // --- iPhone: Apple's Live Text camera. The phone reads all the time; this page weighs it against the archives and shows the answer
      let liveSubs = [], liveUp = false;
      function lu(d) { if (liveUp && PV()) PV().liveUpdate(d).catch(() => {}); }
      function liveHalt() { if (!liveUp) return; liveUp = false; PV().liveStop({ animated: true }).catch(() => {}); }
      async function liveGo() {
        paused = false; frame = null; lastCode = ""; scanEl.classList.remove("done"); votes = []; lastSig = ""; seen = 0; shown = null; shownEv = null; lastToks = null; looking = ""; lastCode = "";
        cam.classList.remove("got", "hold", "busy", "pic"); cam.style.backgroundImage = ""; guessEl.hidden = true; clearChips(); msg.innerHTML = addedHere ? t("addedN", addedHere) : t("liveOn");
        if (!liveSubs.length) {
          liveSubs = await Promise.all([PV().addListener("liveRead", onLive), PV().addListener("liveAction", onLiveAct)]);
          liveOff = () => { liveUp = false; liveSubs.forEach((h) => h.remove()); liveSubs = []; PV().liveStop({ animated: true }).catch(() => {}); };
        }
        try {
          await PV().liveStart({ lang: st.lang, hint: addedHere ? t("addedN", addedHere) : "", known: library().length });
          liveUp = true; if (addedHere) lu({ count: addedHere }); return true;
        } catch (e) {
          // no Live Text on this phone (or the camera was refused): the page camera, as before
          liveSubs.forEach((h) => h.remove()); liveSubs = []; liveOff = null; liveUp = false;
          if (/denied/.test(String(e && e.message))) { msg.innerHTML = t("camNo"); return false; }
          nat = false; scanEl.classList.remove("nat"); $("#shotL", m).textContent = t("shotN"); $(".lede", m).textContent = t("scanHintN");
          if (await startCam()) tick(); return false;
        }
      }
      const onLive = (r) => {
        if (paused || !liveUp || !active()) return;
        const codes = [...new Set((r.codes || []).map(goodCode).filter(Boolean))], now = performance.now();
        if (codes.length) { const c = codes[0]; if (c === lastCode && now - lastCodeAt < 3000) return; lastCode = c; lastCodeAt = now; lu({ code: c, status: t("gotCodeP"), good: true }); return onCode(c); }
        const ev = RD.evidence(r.lines || [], []);
        lu({ cat: ev.cats[0] ? ev.cats[0].text : "", words: ev.big.slice(0, 2).map((b) => b.text).join(" / ") });
        const tk = toks(ev);
        if (ev.empty || looking || tried.some((x) => alike(x, tk) >= 0.8)) return;
        if (alike(tk, lastToks) >= 0.6) seen++; else { lastToks = tk; seen = 0; }
        const strong = ev.cats.length || ev.big.some((b) => RD.words(b.text).length >= 2) || ev.big.length >= 2;
        // the same words for ~0.6 s: worth a search (a catalogue number is enough sooner)
        if (strong && seen >= (ev.cats.length ? 1 : 2)) { lu({ busy: true, status: t("chipLook") }); look(ev, null, null, false); }
      };
      const liveShoot = async () => {
        if (!canAddRecord()) return;
        lu({ busy: true, status: t("reading") });
        let r = null; try { r = await PV().liveShoot({}); } catch {}
        if (!active() || !liveUp || paused) return;
        const recover = () => lu({ busy: false, pause: false, status: t("liveKeep") });
        if (!r || !r.image) return recover();
        const pic = await imgCanvas("data:image/jpeg;base64," + r.image).catch(() => null);
        if (!active() || !liveUp || paused) return;
        if (!pic) return recover();
        const sq = Math.min(pic.width, pic.height), f = V.ofFrame(pic, { x: (pic.width - sq) / 2, y: (pic.height - sq) / 2, s: sq }, { dense: true });
        // your own covers first: a record you already have, recognised by its artwork
        const lib = library().filter((e) => !reject.has(e.id));
        if (lib.length) { const [a, b] = V.rank(f, lib, 2), rr = a && st.records.find((x) => x.id === a.id); if (rr && a.score >= 0.66 && a.score - (b ? b.score : 0.3) >= 0.08) { freeze(pic); return found(rr, "cover", f[0]); } }
        const codes = [...new Set((r.codes || []).map(goodCode).filter(Boolean))];
        if (codes.length) return onCode(codes[0]);
        const ev = RD.evidence(r.lines || [], []); chipsFrom(ev);
        look(ev, f, pic, true);
      };
      const onLiveAct = (a) => {
        const k = a && a.a;
        if (k === "close") { stopCam(); closeModal(); }
        else if (k === "type") $("#typeIt", m).click();
        else if (k === "hand") $("#handIt", m).click();
        else if (k === "shoot") liveShoot();
        else if (k === "guess" && shown) { const ev = shownEv || RD.evidence([], []), list = shown; freeze(); msg.innerHTML = t("isThis"); out.innerHTML = ""; options(list, ev, null, out, false, null); }
        else if (k === "error") { liveHalt(); paused = true; msg.innerHTML = t("liveErr"); fallback("", null); }
      };
      if (nat) await liveGo();
      else { if (!(await startCam())) return; tick(); }
      if (!PV()) detector().then((d) => { det = d; }).catch(() => {}).finally(() => { if (navigator.onLine) setTimeout(() => camStream && ocrWorker().catch(() => {}), 2500); });
      // the shutter: read this exact frame as carefully as possible, and always come back with an answer
      $("#shot", m).onclick = async () => {
        if (nat) return liveGo();
        if (!camStream || !v.videoWidth) return;
        if (!canAddRecord()) return;
        const g = geo();
        let barcode = null;
        try { barcode = V.centreBarcode(v, g.box); } catch {}
        if (barcode) return onCode(barcode);
        const f = V.ofFrame(v, g.box), q = f.quad;
        frame = f;
        if (PV()) { paused = true; clearTimeout(camLoop); guessEl.hidden = true; msg.innerHTML = t("reading"); reading = false; return nativeRead(true); }
        const pic = q ? V.flatten(v, q.corners, 1000) : grab(v, g.box, 1000);
        freeze(pic); msg.innerHTML = t("reading"); out.innerHTML = `<div class="lookw mono"><span></span>${t("reading")}</div>`;
        if (det) {
          try {
            const foundCodes = await within(det.detect(pic), 700, []);
            if (!active()) return;
            const code = foundCodes.map(goodCode).find(Boolean);
            if (code) return onCode(code);
          } catch {}
        }
        ocrLog = (l) => l.status === "recognizing text" && (msg.innerHTML = t("readPct", Math.round(l.progress * 100)));
        let lines = []; try { lines = await webRead(pic); } catch {}
        if (!active()) return;
        const ev = RD.evidence(lines, []); chipsFrom(ev); look(ev, f, pic, true);
      };
    });
  }
  $("#scanBtn").onclick = scanModal;
  // ------------------------------------------------------------ Discogs: link a collection, import it, fill tracklists in the background
  const DG = "https://api.discogs.com", dgName = (a) => String(a || "").replace(/\s\(\d+\)$/, "").replace(/\*$/, "");
  // Personal access is session-only. No shared credentials in web or native bundles.
  let sessionToken = "";
  const dgAuth = () => sessionToken;
  function discogsFetch(url) {
    const target = new URL(url);
    if (target.origin !== DG || target.username || target.password) throw new Error("net");
    const headers = { Accept: "application/vnd.discogs.v2.discogs+json" };
    if (sessionToken) headers.Authorization = "Discogs token=" + sessionToken;
    return fetch(target.href, { headers, credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer" });
  }
  async function dgGet(url) {
    for (let i = 0; i < 4; i++) {
      const r = await discogsFetch(url).catch(() => null);
      if (!r) throw new Error("net");
      if (r.ok) return r.json();
      if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 15000 * (i + 1))); continue; }
      throw new Error(r.status === 404 ? "nouser" : r.status === 401 || r.status === 403 ? "private" : "net");
    }
    throw new Error("busy");
  }
  const dgCredit = () => `<p class="dgcredit">${t("dgData")} <a href="https://www.discogs.com" target="_blank" rel="noopener">Discogs</a>. ${t("dgNot")} ${t("dgFree")}</p>`;
  function dgRecord(b, extra = {}) {
    const artist = (b.artists || []).map((a, i, A) => dgName(a.anv || a.name) + (i < A.length - 1 ? ` ${a.join && a.join !== "," ? a.join + " " : ", "}`.replace(/\s+,/, ",") : "")).join("").replace(/\s+/g, " ").trim();
    return { id: uid(), discogsId: b.id, artist, title: b.title || "", label: ((b.labels || [])[0] || {}).name ? dgName(b.labels[0].name) : "", year: b.year ? String(b.year) : "",
      genre: [...(b.styles || []), ...(b.genres || [])].slice(0, 2).join(", "), cover: b.cover_image || b.thumb || "", tracks: [], dgPending: true, added: Date.now(), ...extra };
  }
  function dgAdd(list) {
    const have = new Set(st.records.map((r) => r.discogsId).filter(Boolean)); let fresh = list.filter((r) => !have.has(r.discogsId)); const known = list.length - fresh.length;
    if (fresh.length) { const back = new Set(fresh.map((r) => r.discogsId)); st.dgSkip = (st.dgSkip || []).filter((id) => !back.has(id)); }
    const capped = false; fresh.forEach((r) => { r.dgColl = true; });
    st.records.push(...fresh); save(); renderCrate(); dgFill(); learnCovers(); return { added: fresh.length, known, capped };
  }
  let dgRunning = false;
  async function dgFill() {
    if (dgRunning) return; dgRunning = true;
    try {
      for (;;) {
        const r = st.records.find((x) => x.dgPending && x.discogsId); if (!r) break;
        const left = st.records.filter((x) => x.dgPending).length; const m = $("#crateMeter"); if (m && location.hash.replace("#", "") !== "oracle") m.innerHTML = `<b>${st.records.length}</b> · ${t("dgTracks", left)}`;
        try {
          const j = await dgGet(`${DG}/releases/${r.discogsId}`), tracks = [];
          (j.tracklist || []).forEach((tr) => { if (tr.type_ === "index" && tr.sub_tracks) tr.sub_tracks.forEach((s) => tracks.push({ pos: s.position || "", title: s.title, bpm: 0, key: "", energy: 0 })); else if (tr.type_ !== "heading") tracks.push({ pos: tr.position || "", title: tr.title, bpm: 0, key: "", energy: 0 }); });
          if (!r.tracks.length) r.tracks = tracks; if (!r.genre && j.styles) r.genre = (j.styles || []).slice(0, 2).join(", ");
          if (!r.cover && j.images && j.images[0]) r.cover = j.images[0].uri150 || j.images[0].uri || ""; const bc = (j.identifiers || []).find((x) => x.type === "Barcode"); if (bc) r.barcode = bc.value.replace(/\D/g, "");
        } catch (e) { if (e.message === "net" || e.message === "busy") { setTimeout(() => { dgRunning = false; dgFill(); }, 60000); return; } }
        delete r.dgPending; save();
        await new Promise((ok) => setTimeout(ok, hasToken() ? 1100 : 2600));
      }
      renderCrate(); learnCovers();
    } finally { dgRunning = false; }
  }
  function csvRows(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter((r) => r.some((x) => x.trim()));
  }
  function discogsModal() {
    const d = st.discogs || {};
    modal(`<div class="pro"><h2>${t("dgH")}</h2><p class="lede">${t("dgL")}</p><p class="lede" style="font-size:13px">${t("dgOwn")}</p>
      <form id="dgF" class="keyform" style="border:0;padding-top:0"><label class="mono" style="font-size:10.5px;letter-spacing:.12em">${t("dgUser")}<input id="dgU" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(d.user || "")}" required></label>
      <details${sessionToken ? " open" : ""}><summary class="mono" style="font-size:10.5px;letter-spacing:.12em;cursor:pointer">${t("dgToken")}</summary><input id="dgT" type="password" autocomplete="off" spellcheck="false" style="margin-top:6px"><p class="lede" style="font-size:12.5px;margin:6px 0 0">${t("dgTokenHow")}</p></details>
      <button class="btn gold big">${d.user ? t("dgSync") : t("dgGo")}</button><p id="dgM" class="lede" role="status"></p></form>${dgCredit()}
      <label class="btn ghost sm" style="margin-top:6px;white-space:normal;text-align:left;line-height:1.3">${t("dgCsv")}<input type="file" id="dgCsv" accept=".csv,text/csv" hidden></label></div>`, (m) => {
      $("#dgT", m).value = sessionToken;
      const msg = $("#dgM", m), done = (res) => { msg.innerHTML = res.added ? t("dgDone", res.added, res.known) + (res.capped ? " " + t("dgLimit", FREE.records) : "") : t("dgNone"); if (res.added) toast(t("added")); };
      $("#dgF", m).onsubmit = async (e) => {
        e.preventDefault(); const user = $("#dgU", m).value.trim().replace(/^.*discogs\.com\/(user\/)?/i, "").replace(/\/.*$/, ""), token = $("#dgT", m).value.trim(); if (!user) return;
        sessionToken = token; lookCache.clear(); st.discogs = { user }; save(); const btn = $("button.gold", m); btn.disabled = true; const list = [];
        try {
          for (let page = 1, pages = 1; page <= pages; page++) {
            const j = await dgGet(`${DG}/users/${encodeURIComponent(user)}/collection/folders/0/releases?per_page=100&page=${page}&sort=added&sort_order=desc`);
            pages = (j.pagination || {}).pages || 1; (j.releases || []).forEach((x) => x.basic_information && list.push(dgRecord(x.basic_information)));
            msg.textContent = t("dgReading", list.length, (j.pagination || {}).items);
          }
          pick(list);
        } catch (err) { msg.textContent = t({ nouser: "dgNoUser", private: "dgPrivate", busy: "dgBusy" }[err.message] || "dgErr"); }
        btn.disabled = false;
      };
      $("#dgCsv", m).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return; const rows = csvRows(await f.text()), head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
        const col = (n) => head.indexOf(n), iA = col("artist"), iT = col("title"), iL = col("label"), iY = col("released"), iR = col("release_id");
        if (iT < 0 || iR < 0) { msg.textContent = t("badFile"); return; }
        const list = rows.map((r) => dgRecord({ id: +r[iR], title: r[iT], year: r[iY], artists: [{ name: r[iA] }], labels: [{ name: (r[iL] || "").split(",")[0] }] })).filter((r) => r.discogsId);
        pick(list);
      };
      /** the Discogs collection is a list to choose from: your Selector crate only gets the ones you tick */
      function pick(all) {
        const have = new Set(st.records.map((r) => r.discogsId)), skip = new Set(st.dgSkip || []);
        const list = all.filter((r) => !have.has(r.discogsId)), known = all.length - list.length;
        if (!list.length) { msg.textContent = t("dgNone"); return; }
        const on = new Set(list.filter((r) => !skip.has(r.discogsId)).map((r) => r.discogsId));
        let box = $("#dgPick", m); if (!box) { msg.insertAdjacentHTML("afterend", `<div id="dgPick"></div>`); box = $("#dgPick", m); }
        msg.textContent = t("dgPickL", list.length);
        const paint = (q = "") => {
          const f = q.trim().toLowerCase(), show = list.filter((r) => !f || `${r.artist} ${r.title} ${r.label} ${r.year}`.toLowerCase().includes(f));
          $(".pkList", box).innerHTML = show.map((r) => `<label class="pk${skip.has(r.discogsId) ? " gone" : ""}"><input type="checkbox" data-id="${r.discogsId}"${on.has(r.discogsId) ? " checked" : ""}>
            ${r.cover ? `<img src="${esc(r.cover)}" alt="" loading="lazy">` : `<span class="ph"></span>`}<span><b>${esc(r.title)}</b><small>${esc([r.artist, r.year, r.label].filter(Boolean).join(" · "))}${skip.has(r.discogsId) ? " · " + t("dgGone") : ""}</small></span></label>`).join("");
          $$("input[type=checkbox]", box).forEach((c) => c.onchange = () => { c.checked ? on.add(+c.dataset.id) : on.delete(+c.dataset.id); count(); });
          count();
        };
        const count = () => { $("#pkGo", box).textContent = t("dgAddN", on.size); $("#pkGo", box).disabled = !on.size; };
        box.innerHTML = `<div class="pkBar"><input class="pkQ" placeholder="${t("dgFilter")}"><button type="button" class="btn ghost sm" data-all>${t("dgAll")}</button><button type="button" class="btn ghost sm" data-none>${t("dgNoneSel")}</button></div>
          <div class="pkList"></div><button type="button" class="btn gold big" id="pkGo"></button>`;
        $(".pkQ", box).oninput = (e) => paint(e.target.value);
        $("[data-all]", box).onclick = () => { $$("input[type=checkbox]", box).forEach((c) => { c.checked = true; on.add(+c.dataset.id); }); count(); };
        $("[data-none]", box).onclick = () => { $$("input[type=checkbox]", box).forEach((c) => { c.checked = false; on.delete(+c.dataset.id); }); count(); };
        $("#pkGo", box).onclick = () => { const chosen = list.filter((r) => on.has(r.discogsId)); st.dgSkip = [...new Set([...(st.dgSkip || []), ...list.filter((r) => !on.has(r.discogsId)).map((r) => r.discogsId)])];
          const res = dgAdd(chosen); res.known += known; box.remove(); done(res); };
        paint();
      }
    });
  }
  $("#discogsBtn").onclick = $("#discogsBtn2").onclick = discogsModal;
  setTimeout(dgFill, 3000);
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
      <button class="icon" data-act="tap" title="${t("tapT")}">♩</button>
      <button class="icon fire ${x.fire ? "on" : ""}" data-act="fire" title="${t("fireT")}">✦</button></div>`;
    modal(`<div class="eyebrow">${isNew ? t("manualRec") : t("edit")}</div>
      <div class="ed">${coverHtml(r)}<div class="fields">
        <label>${t("artist")}<input id="eArtist" value="${esc(r.artist)}"></label><label>${t("title")}<input id="eTitle" value="${esc(r.title)}"></label>
        <label>${t("label")}<input id="eLabel" value="${esc(r.label || "")}"></label><label>${t("year")}<input id="eYear" value="${esc(r.year || "")}"></label>
        <label>${t("genre")}<input id="eGenre" value="${esc(r.genre || "")}" placeholder="house, disco…"></label>
        <label>&nbsp;<a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.discogs.com/search/?q=${encodeURIComponent((r.artist || "") + " " + (r.title || ""))}&type=release">${t("discogs")} ↗</a></label>
      </div></div>
      <div class="trk trh"><span>${t("side")}</span><span>${t("track")}</span><span>${t("bpm")}</span><span>${t("key")}</span><span>${t("energy")}</span><span></span><span></span><span></span></div>
      <div id="eTracks">${(r.tracks || []).map(row).join("")}</div>
      <button class="btn ghost sm" id="eAdd">${t("addTrack")}</button>
      <div id="eListen" class="readout"></div>
      <label style="display:block;margin-top:14px;font-size:12px;color:var(--mute)">${t("notes")}<textarea id="eNotes" rows="2">${esc(r.notes || "")}</textarea></label>
      <div class="actions"><button class="btn gold" id="eSave">${t("save")}</button>${isNew ? "" : `<button class="btn" id="eStk">${t("stkOne")}</button><button class="btn ghost" id="eDel">${t("del")}</button>`}</div>`, (m) => {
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
          $("[data-act=tap]", rowEl).onclick = () => tapPad($("#eListen", m), tracks[i].title || tracks[i].pos || "", (bpm) => { tracks[i].bpm = bpm; $("[data-f=bpm]", rowEl).value = bpm; });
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
        delete r._new; if (isNew) st.records.push(r); const stored = save(); closeModal(); if (stored) toast(t("saved")); renderCrate();
      };
      const stk = $("#eStk", m); if (stk) stk.onclick = () => { $("#eSave", m).click(); stickerModal(r); };
      const del = $("#eDel", m); if (del) del.onclick = () => { if (r.discogsId) { st.dgSkip = [...new Set([...(st.dgSkip || []), r.discogsId])]; } st.records = st.records.filter((x) => x !== r); save(); closeModal(); toast(t("deleted")); renderCrate(); };
    });
  }

  $("#exportBtn").onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "polaris-selector", v: 3, records: st.records, log: st.log }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `polaris-selector-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(t("backup"));
  };
  $("#importFile").onchange = async (e) => {
    try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== "polaris-selector" || !Array.isArray(j.records)) throw 0;
      const ids = new Set(st.records.map((r) => r.id)); st.records.push(...j.records.filter((r) => !ids.has(r.id)));
      const lids = new Set(st.log.map((s) => s.id)); st.log.push(...(j.log || []).filter((s) => !lids.has(s.id))); if (save()) toast(t("restored")); renderCrate();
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

  // ------------------------------------------------------------ stickers · BPM, key and energy on the sleeve, printed from the crate
  /* Every format is measured in millimetres. Sheets: the stickers are laid out on the page; rolls: one sticker per page
     (label printers: Brother QL, Dymo, Niimbot, thermal). A calibration nudge (mm) lines a sheet up with any brand. */
  const STK = {
    r51: { shape: "round", w: 51, h: 51, gap: 7, paper: "sheet", n: { en: "Round 2″ · sheet", es: "Redondo 2″ · hoja" } },
    r38: { shape: "round", w: 38, h: 38, gap: 5, paper: "sheet", n: { en: "Round 1½″ · sheet", es: "Redondo 1½″ · hoja" } },
    a5160: { shape: "rect", w: 66.675, h: 25.4, paper: "letter", fixed: { top: 12.7, left: 4.7625, px: 69.85, py: 25.4, cols: 3, rows: 10 }, n: { en: "2⅝×1″ · 30 a sheet (Avery 5160)", es: "2⅝×1″ · 30 por hoja (Avery 5160)" } },
    l7160: { shape: "rect", w: 63.5, h: 38.1, paper: "a4", fixed: { top: 15.15, left: 7.25, px: 66.04, py: 38.1, cols: 3, rows: 7 }, n: { en: "63.5×38.1 · 21 a sheet (Avery L7160)", es: "63.5×38.1 · 21 por hoja (Avery L7160)" } },
    q62: { shape: "rect", w: 62, h: 29, paper: "roll", n: { en: "Label printer 62×29 mm", es: "Impresora de etiquetas 62×29 mm" } },
    t50: { shape: "rect", w: 50, h: 30, paper: "roll", n: { en: "Thermal roll 50×30 mm", es: "Rollo térmico 50×30 mm" } },
  };
  const PAPER = { letter: [215.9, 279.4], a4: [210, 297] };
  const fit = (s, max) => String(s || "").length > max ? String(s).slice(0, max - 1).trimEnd() + "…" : String(s || "");
  /** what goes on a sticker: the tempo (or range), the keys, the energy, side by side */
  function stickerData(r) {
    const tr = (r.tracks || []).filter((x) => x.bpm || x.key), bpms = tr.map((x) => +x.bpm).filter(Boolean);
    const lo = bpms.length ? Math.round(Math.min(...bpms)) : 0, hi = bpms.length ? Math.round(Math.max(...bpms)) : 0;
    const keys = [...new Set(tr.map((x) => x.key).filter(Boolean))].slice(0, 3), energy = Math.max(0, ...(r.tracks || []).map((x) => +x.energy || 0));
    return { bpm: !lo ? "—" : hi - lo > 1 ? `${lo}–${hi}` : String(lo), single: !!lo && hi - lo <= 1, none: !lo, keys, energy, fire: (r.tracks || []).some((x) => x.fire),
      artist: r.artist || "", title: r.title || "", year: r.year || "", label: r.label || "", tracks: tr.slice(0, 4).map((x) => `${x.pos || "·"} ${x.bpm ? Math.round(x.bpm) : "–"}${x.key ? "/" + x.key : ""}`) };
  }
  /** one sticker as SVG (units: mm). ink/paper/hot in colour; black and white for thermal printers */
  function stickerSvg(r, fmtId, o = {}) {
    const F = STK[fmtId], d = stickerData(r), bw = o.bw, mark = o.mark !== false, showT = o.tracks !== false;
    const INK = "#0b0b0d", PAP = "#ffffff", HOT = bw ? "#0b0b0d" : "#ff4d1a", CY = bw ? "#0b0b0d" : "#1ae0ff";
    const W = F.w, H = F.h, head = "font-family:Archivo,'Arial Narrow',sans-serif;font-weight:900;font-stretch:62%", mono = "font-family:'Space Mono',ui-monospace,monospace;font-weight:700";
    const jp = "font-family:'Noto Sans JP',sans-serif;font-weight:700";
    // a line of text that never spills: squeezed to its box when it would
    const tx = (x, y, s, size, style, fill, max, anchor = "start", em = 0.44) => { const w = String(s).length * size * em; return `<text x="${x}" y="${y}" font-size="${size}" style="${style}" fill="${fill}" text-anchor="${anchor}"${w > max ? ` textLength="${max}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc(s)}</text>`; };
    const energyBars = (x, y, w, h) => { let s = ""; const n = 10, g = w * 0.04, bwid = (w - g * (n - 1)) / n; for (let i = 0; i < n; i++) s += `<rect x="${(x + i * (bwid + g)).toFixed(2)}" y="${(y + h * (1 - (i + 1) / n)).toFixed(2)}" width="${bwid.toFixed(2)}" height="${(h * (i + 1) / n).toFixed(2)}" fill="${i < d.energy ? (i >= 7 ? HOT : INK) : "none"}" stroke="${INK}" stroke-width="0.25"/>`; return s; };
    const keyChips = (x, y, size, max) => { let s = "", cx = x; for (const k of d.keys) { const w = k.length * size * 0.62 + size * 0.9; if (cx + w > x + max) break; s += `<rect x="${cx}" y="${y - size * 1.05}" width="${w}" height="${size * 1.45}" fill="none" stroke="${INK}" stroke-width="${size * 0.09}"/>${tx(cx + w / 2, y, k, size, mono, INK, w, "middle", 0.62)}`; cx += w + size * 0.45; } return s; };
    if (F.shape === "round") {
      const c = W / 2, R = W / 2 - 0.6, u = W / 51; // u: 1 at 2 inches
      const arcTop = `M ${c - R * 0.78} ${c} A ${R * 0.78} ${R * 0.78} 0 0 1 ${c + R * 0.78} ${c}`, arcBot = `M ${c - R * 0.84} ${c} A ${R * 0.84} ${R * 0.84} 0 0 0 ${c + R * 0.84} ${c}`;
      const id = "a" + Math.random().toString(36).slice(2, 7), big = d.single ? 17 * u : 11 * u;
      const name = fit(`${d.artist} — ${d.title}`.replace(/^ — | — $/g, ""), 34);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}"><defs><path id="${id}t" d="${arcTop}"/><path id="${id}b" d="${arcBot}"/></defs>
        <circle cx="${c}" cy="${c}" r="${R}" fill="${PAP}" stroke="${INK}" stroke-width="${1.6 * u}"/>
        ${(() => { const q = R - 2.6 * u, pt = (a) => `${(c + q * Math.cos(a)).toFixed(2)} ${(c + q * Math.sin(a)).toFixed(2)}`, A = (a0, a1, col) => `<path d="M ${pt(a0)} A ${q} ${q} 0 0 1 ${pt(a1)}" fill="none" stroke="${col}" stroke-width="${3.4 * u}"/>`;
          return A(Math.PI * 0.84, Math.PI * 1.1, HOT) + A(Math.PI * 1.9, Math.PI * 2.16, CY); })()}
        ${[0.6, 0.66].map((k) => `<circle cx="${c}" cy="${c}" r="${R * k}" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="${0.25 * u}"/>`).join("")}
        <text font-size="${2.5 * u}" style="${mono}" fill="${INK}" letter-spacing="${0.15 * u}"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${esc(name.toUpperCase())}</textPath></text>
        ${mark ? `<text font-size="${1.9 * u}" style="${mono}" fill="${INK}" letter-spacing="${0.35 * u}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">POLARIS SELECTOR ✦ セレクター</textPath></text>` : ""}
        ${tx(c, c + big * 0.28, d.bpm, big, head, d.none ? "#9a978d" : INK, R * 1.3, "middle", 0.42)}
        ${tx(c, c + big * 0.28 + 3.3 * u, "BPM", 2.2 * u, mono, HOT, 20, "middle", 0.62)}
        ${keyChips(c - Math.min(d.keys.length, 3) * 4.6 * u, c - big * 0.62, 2.6 * u, R * 1.2)}
        ${d.energy ? energyBars(c - 7 * u, c + big * 0.28 + 5 * u, 14 * u, 3.4 * u) : ""}
        ${d.fire ? `<path d="M ${c + 11.8 * u} ${c + big * 0.28 + 2.9 * u} l ${1.2 * u} ${2.6 * u} l ${2.6 * u} ${1.2 * u} l ${-2.6 * u} ${1.2 * u} l ${-1.2 * u} ${2.6 * u} l ${-1.2 * u} ${-2.6 * u} l ${-2.6 * u} ${-1.2 * u} l ${2.6 * u} ${-1.2 * u} z" fill="${HOT}"/>` : ""}
      </svg>`;
    }
    // rectangle: a black tempo block on the left, the record on the right
    const u = H / 25.4, bw2 = Math.min(W * 0.36, H * 0.95), pad = 1.6 * u, big = d.single ? H * 0.5 : H * 0.3, rx = bw2 + pad * 1.4, rw = W - rx - pad;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" fill="${PAP}"/>
      <rect width="${bw2}" height="${H}" fill="${INK}"/>
      <rect width="${bw2 * 0.6}" height="${1.6 * u}" fill="${HOT}"/><rect x="${bw2 * 0.64}" width="${bw2 * 0.24}" height="${1.6 * u}" fill="${CY}"/>
      ${tx(bw2 / 2, H * 0.5 + big * 0.34, d.bpm, big, head, d.none ? "#77746b" : PAP, bw2 - pad * 2, "middle", 0.42)}
      ${tx(bw2 / 2, H - pad * 1.2, "BPM", 2.3 * u, mono, bw ? PAP : HOT, bw2, "middle", 0.62)}
      ${tx(rx, pad + 2.6 * u, fit(d.artist.toUpperCase(), 40), 2.3 * u, mono, INK, rw, "start", 0.62)}
      ${tx(rx, pad + 7 * u, fit(d.title, 34), 4.6 * u, head, INK, rw, "start", 0.42)}
      ${keyChips(rx, pad + 12 * u, 2.5 * u, rw * 0.62)}
      ${d.energy ? energyBars(rx + rw - 12 * u, pad + 9.6 * u, 12 * u, 3.2 * u) : ""}
      ${showT && d.tracks.length && H >= 25 ? tx(rx, pad + 16.6 * u, d.tracks.join(" · "), 1.9 * u, mono, INK, rw, "start", 0.62) : ""}
      ${mark ? `${tx(rx, H - pad * 0.9, "POLARIS SELECTOR ✦", 1.55 * u, mono, INK, rw * 0.7, "start", 0.62)}${tx(W - pad, H - pad * 0.9, "セレクター", 1.7 * u, jp, HOT, 14 * u, "end", 1)}` : ""}
      ${d.fire ? tx(W - pad, pad + 2.6 * u, "✦", 3 * u, mono, HOT, 6, "end", 1) : ""}
      <rect x=".15" y=".15" width="${W - 0.3}" height="${H - 0.3}" fill="none" stroke="${INK}" stroke-width=".3"/>
    </svg>`;
  }
  /** the app's fonts inside the page, so a printer (or a PDF) gets exactly what's on screen */
  let fontCss = null;
  async function stickerFonts() {
    if (fontCss) return fontCss;
    const base = NATIVE ? "assets/" : "../assets/", b64 = (buf) => { let s = "", a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
    const one = async (file, fam, type, extra) => { try { const r = await fetch(base + file); if (!r.ok) return ""; return `@font-face{font-family:'${fam}';src:url(data:font/${type};base64,${b64(await r.arrayBuffer())}) format('${type === "woff2" ? "woff2" : "truetype"}');${extra}}`; } catch { return ""; } };
    fontCss = (await Promise.all([one("archivo-var.woff2", "Archivo", "woff2", "font-weight:100 900;font-stretch:62% 125%"), one("SpaceMono-Bold.ttf", "Space Mono", "ttf", "font-weight:700"), one("NotoJP-Bold-sub.ttf", "Noto Sans JP", "ttf", "font-weight:700")])).join("");
    return fontCss;
  }
  /** the printable page: sheets laid out on Letter/A4, or one sticker per page for label printers */
  async function stickerPage(recs, fmtId, o) {
    const F = STK[fmtId], css = await stickerFonts(), dx = +o.dx || 0, dy = +o.dy || 0;
    let pages = [], size;
    if (F.paper === "roll") {
      size = [F.w, F.h];
      pages = recs.map((r) => `<div class="pg"><div class="s" style="left:0;top:0">${stickerSvg(r, fmtId, o)}</div></div>`);
    } else {
      const P = F.paper === "sheet" ? (o.paper === "a4" ? "a4" : "letter") : F.paper; size = PAPER[P];
      let L = F.fixed;
      if (!L) { const m = 10, cols = Math.floor((size[0] - 2 * m + F.gap) / (F.w + F.gap)), rows = Math.floor((size[1] - 2 * m + F.gap) / (F.h + F.gap));
        L = { cols, rows, px: F.w + F.gap, py: F.h + F.gap, left: (size[0] - (cols * F.w + (cols - 1) * F.gap)) / 2, top: (size[1] - (rows * F.h + (rows - 1) * F.gap)) / 2 }; }
      const per = L.cols * L.rows, skip = Math.max(0, Math.min(per - 1, +o.skip || 0)), slots = [...Array(skip).fill(null), ...recs];
      for (let p = 0; p < slots.length; p += per) {
        pages.push(`<div class="pg">${slots.slice(p, p + per).map((r, i) => r ? `<div class="s" style="left:${(L.left + (i % L.cols) * L.px + dx).toFixed(2)}mm;top:${(L.top + Math.floor(i / L.cols) * L.py + dy).toFixed(2)}mm">${stickerSvg(r, fmtId, o)}</div>` : "").join("")}</div>`);
      }
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Polaris Selector · stickers</title><style>${css}
      @page{size:${size[0]}mm ${size[1]}mm;margin:0}*{margin:0;padding:0;box-sizing:border-box}html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .pg{position:relative;width:${size[0]}mm;height:${size[1]}mm;overflow:hidden;page-break-after:always;break-after:page}.pg:last-child{page-break-after:auto;break-after:auto}
      .s{position:absolute;line-height:0}.s svg{display:block}</style></head><body>${pages.join("")}</body></html>`;
    return { html, size: F.paper === "roll" ? `${F.w},${F.h}` : (F.paper === "sheet" ? (o.paper === "a4" ? "a4" : "letter") : F.paper) };
  }
  async function printStickers(recs, fmtId, o) {
    const { html, size } = await stickerPage(recs, fmtId, o);
    if (NATIVE && pvPlugin && pvPlugin.printPage) { try { await pvPlugin.printPage({ html, size, name: "Polaris Selector · stickers" }); return true; } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast(t("stkErr")); return false; } }
    const f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0"; document.body.appendChild(f);
    f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
    await new Promise((ok) => setTimeout(ok, 700)); try { f.contentWindow.focus(); f.contentWindow.print(); } catch { toast(t("stkErr")); }
    setTimeout(() => f.remove(), 60000); return true;
  }
  /** the sticker shop: pick records, pick the paper, see them, print */
  function stickerModal(only) {
    const so = (st.stk ||= { fmt: "a5160", paper: "letter", bw: false, tracks: true, mark: true, dx: 0, dy: 0, skip: 0 });
    if (!full()) so.mark = true; // the free version always carries the Polaris mark
    let picked = new Set(only ? [only.id] : st.records.filter((r) => !r.printed).map((r) => r.id)), filter = "";
    modal(`<div class="stk"><div class="eyebrow">${t("stkEye")} <span class="jp">ステッカー</span></div><h2>${t("stkH")}</h2><p class="lede">${t("stkL")}</p>
      <div class="stkgrid"><div class="stkL">
        ${only ? "" : `<div class="stkpick"><input id="sF" placeholder="${t("stkFilter")}"><div class="stkbtns"><button class="btn ghost sm" data-s="all">${t("dgAll")}</button><button class="btn ghost sm" data-s="none">${t("dgNoneSel")}</button><button class="btn ghost sm" data-s="new">${t("stkNew")}</button></div><div class="stklist" id="sList"></div></div>`}
        <h4 class="mono">${t("stkPaper")}</h4><div class="stkfmt" id="sFmt">${Object.entries(STK).map(([k, f]) => `<button data-f="${k}" class="${so.fmt === k ? "on" : ""}"><i class="${f.shape}" style="aspect-ratio:${f.w}/${f.h}"></i><span>${esc(f.n[st.lang] || f.n.en)}</span></button>`).join("")}</div>
        <div class="stkopt"><label id="sPaperL"><span>${t("stkSheet")}</span><select id="sPaper"><option value="letter">Letter</option><option value="a4">A4</option></select></label>
          <label class="chk"><input type="checkbox" id="sBw"> ${t("stkBw")}</label><label class="chk"><input type="checkbox" id="sTr"> ${t("stkTracks")}</label>
          <label class="chk"><input type="checkbox" id="sMk"> ${t("stkMark")}${full() ? "" : ` <em class="pro">PRO</em>`}</label></div>
        <details class="stkcal"><summary class="mono">${t("stkCal")}</summary><p class="lede">${t("stkCalL")}</p><div class="stkopt">
          <label><span>X mm</span><input type="number" step="0.5" id="sDx"></label><label><span>Y mm</span><input type="number" step="0.5" id="sDy"></label><label><span>${t("stkSkip")}</span><input type="number" min="0" step="1" id="sSk"></label></div></details>
      </div><div class="stkR"><h4 class="mono">${t("stkPrev")}</h4><div class="stkprev" id="sPrev"></div><p class="mono stkcount" id="sCount"></p>
        <button class="btn gold big" id="sGo"></button><p class="stktip">${t("stkTip")}</p></div></div></div>`, (m) => {
      const fmtBtns = $$("#sFmt button", m), paper = $("#sPaper", m), bw = $("#sBw", m), trk = $("#sTr", m), mk = $("#sMk", m), dx = $("#sDx", m), dy = $("#sDy", m), sk = $("#sSk", m);
      paper.value = so.paper; bw.checked = so.bw; trk.checked = so.tracks; mk.checked = so.mark; dx.value = so.dx; dy.value = so.dy; sk.value = so.skip;
      const chosen = () => only ? [only] : st.records.filter((r) => picked.has(r.id));
      const list = () => { const L = $("#sList", m); if (!L) return; const f = filter.toLowerCase();
        L.innerHTML = st.records.filter((r) => !f || `${r.artist} ${r.title} ${r.label}`.toLowerCase().includes(f)).slice(0, 300).map((r) => { const d = stickerData(r);
          return `<label class="stkrow${d.none ? " nobpm" : ""}"><input type="checkbox" data-id="${r.id}" ${picked.has(r.id) ? "checked" : ""}>${coverHtml(r)}<span><b>${esc(r.title || "—")}</b><small>${esc(r.artist || "")}</small></span><em class="mono">${d.none ? t("stkNoBpm") : d.bpm}${r.printed ? " ✓" : ""}</em></label>`; }).join("");
        $$("input[data-id]", L).forEach((c) => c.onchange = () => { c.checked ? picked.add(c.dataset.id) : picked.delete(c.dataset.id); draw(); }); };
      const draw = () => {
        Object.assign(so, { paper: paper.value, bw: bw.checked, tracks: trk.checked, mark: full() ? mk.checked : true, dx: +dx.value || 0, dy: +dy.value || 0, skip: +sk.value || 0 }); if (!full()) mk.checked = true; save();
        fmtBtns.forEach((b) => b.classList.toggle("on", b.dataset.f === so.fmt)); $("#sPaperL", m).hidden = STK[so.fmt].paper !== "sheet";
        const recs = chosen(), demo = recs.length ? recs.slice(0, 3) : st.records.slice(0, 1), F = STK[so.fmt], k = Math.min(3.2, 150 / F.w);
        $("#sPrev", m).innerHTML = demo.map((r) => `<div class="stkone" style="width:${F.w * k}px;height:${F.h * k}px">${stickerSvg(r, so.fmt, so).replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="100%" height="100%"')}</div>`).join("") || `<p class="lede">${t("stkNone")}</p>`;
        const miss = recs.filter((r) => stickerData(r).none).length;
        $("#sCount", m).innerHTML = `${t("stkN", recs.length)}${miss ? ` · <b>${t("stkMiss", miss)}</b>` : ""}`;
        const go = $("#sGo", m); go.disabled = !recs.length; go.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9V3h12v6M6 18H3v-8h18v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>${t("stkGo", recs.length)}`;
      };
      fmtBtns.forEach((b) => b.onclick = () => { so.fmt = b.dataset.f; if (STK[so.fmt].paper === "a4") paper.value = "a4"; if (STK[so.fmt].paper === "letter") paper.value = "letter"; draw(); });
      [paper, bw, trk, dx, dy, sk].forEach((x) => x.onchange = draw);
      mk.onchange = () => { if (!full()) { mk.checked = true; return upsell(t("stkPro")); } draw(); };
      const sF = $("#sF", m); if (sF) sF.oninput = () => { filter = sF.value; list(); };
      $$("[data-s]", m).forEach((b) => b.onclick = () => { const k = b.dataset.s; picked = new Set(k === "all" ? st.records.map((r) => r.id) : k === "new" ? st.records.filter((r) => !r.printed).map((r) => r.id) : []); list(); draw(); });
      $("#sGo", m).onclick = async () => { const recs = chosen(); if (!recs.length) return; const b = $("#sGo", m); b.disabled = true;
        const ok = await printStickers(recs, so.fmt, so); b.disabled = false;
        if (ok) { const now = Date.now(); recs.forEach((r) => { r.printed = now; }); save(); list(); draw(); } };
      list(); draw();
    });
  }
  $("#stickerBtn").onclick = () => { if (!st.records.length) return toast(t("stkEmpty")); stickerModal(); };

  // ------------------------------------------------------------ listen
  let micStream = null, micCtx = null;
  let micToken = 0, micClock;
  function stopListen() { ++micToken; clearInterval(micClock); if (micStream) micStream.getTracks().forEach((x) => x.stop()); if (micCtx) micCtx.close().catch(() => {}); micStream = micCtx = null; $$(".orb").forEach((o) => o.classList.remove("on")); }
  async function listen(out, done, secs = 20) {
    const m = new Date().toISOString().slice(0, 7); if (st.listens.m !== m) st.listens = { m, n: 0 };
    if (!full() && st.listens.n >= FREE.listens) { upsell(t("listenLimit", FREE.listens)); return; }
    stopListen();
    const id = micToken;
    try { const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); if (id !== micToken) { stream.getTracks().forEach(track=>track.stop()); return; } micStream = stream; }
    catch { if (id === micToken) out.innerHTML = t("micNo"); return; }
    micCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = micCtx.createMediaStreamSource(micStream), proc = micCtx.createScriptProcessor(4096, 1, 1), chunks = []; let got = 0;
    const total = Math.round(micCtx.sampleRate * secs);
    $$(".orb").forEach((o) => o.classList.add("on"));
    src.connect(proc); proc.connect(micCtx.destination);
    const t0 = Date.now(), tick = setInterval(() => { out.innerHTML = `${t("listening")} ${Math.max(0, secs - Math.round((Date.now() - t0) / 1000))}s`; }, 250);
    micClock = tick;
    proc.onaudioprocess = (e) => {
      if (id !== micToken) return;
      if (got >= total) return; const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); got += d.length;
      if (got >= total) {
        clearInterval(tick); const sr0 = micCtx.sampleRate; stopListen();
        const pcm = new Float32Array(got); let o = 0; for (const c of chunks) { pcm.set(c, o); o += c.length; }
        const step = sr0 >= 88000 ? 4 : 2, sr = sr0 / step, ds = new Float32Array(Math.floor(pcm.length / step));
        for (let i = 0; i < ds.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += pcm[i * step + k]; ds[i] = s / step; }
        setTimeout(() => {
          if (micToken !== id + 1) return;
          const bpm = S.detectBPM(ds, sr), key = S.detectKey(ds, sr), energy = S.detectEnergy(ds, sr, bpm);
          st.listens.n++; save();
          out.innerHTML = `<div class="stat3"><div><b>${bpm || "–"}</b>BPM</div><div><b>${key.key}</b>${key.name}</div><div><b>${energy}</b>${t("energy")}</div></div><small>${t("heard")} · ${t("conf")} ${Math.round(key.confidence * 100)}%</small>`;
          done && done({ bpm, key: key.key, energy });
        }, 30);
      }
    };
  }

  /** tap tempo for one track: tap with the kick, the median of the gaps (one late tap doesn't spoil it), then put it on the track */
  function tapPad(out, name, use) {
    stopListen(); let taps = [];
    out.innerHTML = `<div class="tappad"><span class="eyebrow">${t("tapFor")} ${esc(name)}</span><button class="tap" type="button"><b>—</b><small>${t("tools.tapL")}</small></button>
      <div class="fall"><button class="btn gold" data-a="use" disabled>${t("tapUse")}</button><button class="btn ghost" data-a="half">½</button><button class="btn ghost" data-a="dbl">×2</button><button class="btn ghost" data-a="reset">${t("tools.reset")}</button></div></div>`;
    const pad = $(".tap", out), shown = $("b", pad), useB = $('[data-a="use"]', out); let bpm = 0;
    const show = () => { shown.textContent = bpm ? bpm.toFixed(1) : "—"; useB.disabled = !bpm; };
    pad.onpointerdown = (e) => { e.preventDefault(); const now = performance.now(); if (taps.length && now - taps[taps.length - 1] > 2200) taps = []; taps.push(now); taps = taps.slice(-16); buzz("soft");
      if (taps.length >= 4) { const g = taps.slice(1).map((x, k) => x - taps[k]).sort((a, b) => a - b), med = g[g.length >> 1]; bpm = Math.round(600000 / med) / 10; }
      show(); pad.animate([{ transform: "scale(.97)" }, { transform: "scale(1)" }], 110); };
    $('[data-a="half"]', out).onclick = () => { if (bpm) { bpm = Math.round(bpm * 5) / 10; show(); } };
    $('[data-a="dbl"]', out).onclick = () => { if (bpm) { bpm = Math.round(bpm * 20) / 10; show(); } };
    $('[data-a="reset"]', out).onclick = () => { taps = []; bpm = 0; show(); };
    useB.onclick = () => { if (bpm) { use(bpm); out.innerHTML = `<small class="mono">${t("tapSet", bpm.toFixed(1))}</small>`; } };
    out.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
    if (!S.flatten(st.records).length) { toast(t("needData")); return; }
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
      <div class="score"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" style="stroke:var(--soft)" stroke-width="14"/><circle cx="75" cy="75" r="64" fill="none" stroke="#ff4d1a" stroke-width="14" stroke-linecap="butt" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - r.score / 100)}" style="transition:stroke-dashoffset 1s"/></svg><b>${r.score}<small>${t("score")}</small></b></div>
      <div><svg class="curve" viewBox="0 0 ${W2} ${H}" preserveAspectRatio="none"><polyline points="${target}" fill="none" style="stroke:var(--dim)" stroke-width="2" stroke-dasharray="3 5"/><polyline points="${real}" fill="none" stroke="#ff4d1a" stroke-width="3"/>${r.tracks.map((x, i) => `<circle cx="${px(i)}" cy="${py(x.energy || 5)}" r="5" style="fill:var(--ink)"/>`).join("")}</svg>
        <div class="subs"><span>${t("flow")} <b>${r.flow}</b></span><span>${t("fit")} <b>${r.fit}</b></span><span>${t("venues")[r.venue]}${r.mood ? " · " + t("moods")[r.mood] : ""}</span><span>${n} ${st.lang === "es" ? "discos" : "records"}</span></div></div></div>
      ${r.tracks.some((x) => x.est) ? `<p class="lede tip">${t("estNote", r.tracks.filter((x) => x.est).length)}</p>` : ""}<div class="set">${r.tracks.map((x, i) => `${i ? `<div class="mix"><span class="q ${q(x.trans)}">${t("mixQ")} ${x.trans}</span><span>${t("pitchTo")} ${x.est || r.tracks[i - 1].est ? "~" : ""}${x.pitch > 0 ? "+" : ""}${x.pitch}%</span></div>` : ""}
        <div class="slot" data-slot="${i}"><span class="n">${i + 1}</span>${x.cover ? `<img src="${esc(x.cover)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">` : `<div class="ph"></div>`}
          <div><b>${esc(x.title || x.record)}</b><small>${esc(x.artist)} · ${esc(x.record)} ${x.pos ? "· " + esc(x.pos) : ""}</small></div>
          <div class="r">${x.bpm ? `<span class="tag b">${x.est ? "~" : ""}${Math.round(x.bpm * 10) / 10}</span>` : ""}${x.key ? `<span class="tag k">${x.key}</span>` : ""}${x.energy ? `<span class="tag">${x.est ? "~" : ""}E${x.energy}</span>` : ""}<button class="btn ghost sm" data-swap="${i}">${t("swap")}</button></div>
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
      if (save()) toast(t("saved"));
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
        <div class="big3"><div><b>${x.bpm ? Math.round(x.bpm * (1 + (x.pitch || 0) / 100) * 10) / 10 : "–"}</b>BPM</div><div><b>${x.pitch > 0 ? "+" : ""}${x.pitch || 0}%</b>PITCH</div><div><b>${x.key || "–"}</b>${st.lang === "es" ? "TONO" : "KEY"}</div><div><b>${x.energy || "–"}</b>${st.lang === "es" ? "ENERGÍA" : "ENERGY"}</div></div>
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
      $$("[data-r]", e).forEach((b) => b.onclick = () => { s.rating = +b.dataset.r; save(); renderJournal(); if (s.rating >= 4) askReview(); });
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
      const col = k === wheelSel ? "var(--hot)" : sc >= 90 ? (letter === "A" ? "var(--ink)" : "var(--cy)") : sc >= 70 ? (letter === "A" ? "var(--dim)" : "rgba(26,224,255,.45)") : "var(--wheel0)";
      return `<path data-k="${k}" d="M${p(r0, a0)} A${r0},${r0} 0 0 1 ${p(r0, a1)} L${p(r1, a1)} A${r1},${r1} 0 0 0 ${p(r1, a0)} Z" style="fill:${col};stroke:var(--paper)" stroke-width="3"/>
        <text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) - 4}" text-anchor="middle"${k === wheelSel || (sc >= 90 && letter === "A") ? ' style="fill:var(--paper)"' : ""}>${k}</text><text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) + 11}" text-anchor="middle" style="font-size:9px;opacity:.75${k === wheelSel || (sc >= 90 && letter === "A") ? ";fill:var(--paper)" : ""}">${S.keyName(k)}</text>`;
    };
    let s = `<svg viewBox="0 0 520 520">`; for (let n = 1; n <= 12; n++) s += seg(n, 170, 250, "B") + seg(n, 90, 168, "A");
    s += `<circle cx="${cx}" cy="${cy}" r="86" style="fill:var(--ink)"/><text x="${cx}" y="${cy - 4}" text-anchor="middle" style="font:900 46px 'Archivo';font-stretch:62%;fill:var(--paper)">${wheelSel}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" style="font-size:11px;fill:#1ae0ff;letter-spacing:.1em">${S.keyName(wheelSel)}</text></svg>`;
    $("#wheel").innerHTML = s; $$("#wheel path").forEach((p) => p.onclick = () => { wheelSel = p.dataset.k; drawWheel(); });
  }

  // ------------------------------------------------------------ pro
  function upsell(msg) { proModal(msg); }
  function proModal(msg) {
    const d = trialDays();
    modal(`<div class="pro"><div class="eyebrow" style="text-align:center">✦</div><h2>${t("proH")}</h2>
      <p class="lede">${msg ? `<b style="color:var(--hot)">${esc(msg)}</b><br>` : ""}${isPro ? t("already") : d > 0 ? t("trialLeft", d) : IOS_TRIAL && !st.trialStart ? t("trialNone") : t("trialOver")} ${isPro ? "" : t("proL")}</p>
      ${IOS_TRIAL && !isPro && !st.trialStart ? `<div class="trialBox"><b>${t("trialH")}</b><p>${t("trialTerms", FREE.records, FREE.slots, FREE.sets, FREE.listens)}</p><button class="btn gold big" id="trialGo">${t("trialGo")}</button></div>` : ""}
      <div class="plans"><div class="pl"><h3>${t("planFree")}</h3><div class="price">US$0 <small>${t("forever")}</small></div><ul>${t("freeL").map((x) => `<li>${x}</li>`).join("")}</ul></div>
        <div class="pl best" data-badge="${st.lang === "es" ? "RECOMENDADO" : "RECOMMENDED"}"><h3>${t("planPro")}</h3><div class="price">${NATIVE && storeProduct?.pricing?.price ? esc(storeProduct.pricing.price) : "US$29"} <small>${t("once")}</small></div><ul>${t("proL2").map((x) => `<li>${x}</li>`).join("")}</ul>
          ${isPro ? "" : NATIVE ? `<button class="btn gold" id="storeBuy" style="margin-top:14px;width:100%">${t("buyStore", storeProduct?.pricing?.price || "")}</button><button class="btn ghost sm" id="storeRestore" style="margin-top:8px;width:100%">${t("restore")}</button>` : `<a class="btn gold" style="margin-top:14px;width:100%" href="${BUY}" target="_blank" rel="noopener">${t("buy")}</a>`}</div></div>
      ${isPro || NATIVE ? "" : `<form class="keyform" id="kf"><b>${t("haveKey")}</b><input id="kEmail" type="email" placeholder="${t("email")}" required><input id="kKey" placeholder="${t("keyL")}" required><button class="btn">${t("activate")}</button><p id="kMsg" class="lede"></p></form>`}</div>`, (m) => {
      const sb = $("#storeBuy", m), sr = $("#storeRestore", m), tg = $("#trialGo", m), C = window.CdvPurchase;
      if (tg) tg.onclick = () => { const o = C && C.store.get(TID)?.getOffer(); if (o) o.order().then((err) => err && err.code !== C.ErrorCode.PAYMENT_CANCELLED && toast(t("storeErr"))); else toast(t("storeErr")); };
      if (sb) sb.onclick = () => { const o = C && C.store.get(PID)?.getOffer(); if (o) o.order().then((err) => err && err.code !== C.ErrorCode.PAYMENT_CANCELLED && toast(t("storeErr"))); else toast(t("storeErr")); };
      if (sr) sr.onclick = () => { if (C) C.store.restorePurchases().then(() => toast(t(isPro ? "thanks" : "nothingRestored"))); };
      const f = $("#kf", m); if (!f) return;
      f.onsubmit = async (e) => {
        e.preventDefault(); const em = $("#kEmail", m).value.trim().toLowerCase(), k = $("#kKey", m).value.trim();
        if (await S.verifyLicence(em, k)) { st.licence = { email: em, key: k }; save(); isPro = true; paintPlan(); closeModal(); toast(t("thanks")); route(); }
        else $("#kMsg", m).textContent = t("badKey");
      };
    });
  }

  // The label spins only while the microphone is in use.
  const platform = NATIVE ? window.Capacitor.getPlatform() : "web";
  const esText = (es,en) => st.lang === "es" ? es : en;
  let operation = 0, mode = "", limitTimer;
  const earStatus = $("#earStatus"), earData = $("#earData"), findSong = $("#findSong");
  function labelDeck() {
    $("#deckCount").textContent = esText("Biblioteca", "Library") + " · " + st.records.length;
    $("#deckHint").textContent = esText("Escanea un disco o deja correr la aguja.", "Scan a record or drop the needle.");
    $("#vinyl").ariaLabel = $("#hearTempo").textContent = mode === "tempo" ? esText("Detener","Stop") : esText("Escuchar · BPM y tono","Listen · BPM & key");
    $("#googleSong").hidden = platform !== "android" || !pvPlugin;
    $("#googleSong").textContent = esText("Buscador de canciones · Google","Google Song Search");
    $("#hearSong").hidden = !pvPlugin || !["ios","android"].includes(platform);
    $("#hearSong").textContent = mode === "song" ? esText("Detener","Stop") : platform === "android" ? esText("Abrir Shazam","Open Shazam") : "Shazam";
    findSong.textContent = esText("Buscar ediciones →","Find releases →");
    if (!mode && !earData.textContent) {
      earStatus.textContent = esText("Escucha local · 20 s","Local analysis · 20 s");
      earData.textContent = esText("Toca el vinilo para medir BPM y tonalidad.", "Tap the record to measure BPM and key.");
    }
  }
  function endEar() {
    ++operation;
    clearTimeout(limitTimer);
    if (mode === "song" && platform === "ios") pvPlugin.stopRecognition().catch(()=>{});
    if (mode === "tempo") stopListen();
    mode = "";
    $("#vinyl").classList.remove("playing");
    labelDeck();
  }
  function cancelEar() {
    if (!mode) return;
    earData.textContent = "";
    endEar();
  }
  function beginEar(next) {
    cancelEar();
    findSong.hidden = true;
    earData.textContent = "";
    mode = next;
    earStatus.textContent = next === "song" ? "SHAZAM" : esText("Escuchando","Listening");
    labelDeck();
    $("#vinyl").classList.add("playing");
    const token = ++operation;
    limitTimer = setTimeout(() => {
      if (token !== operation) return;
      earData.textContent = esText("Sin resultado. Vuelve a intentar.","No result. Try again.");
      earStatus.textContent = "POLARIS";
      endEar();
    }, 35000);
    return token;
  }
  $("#hearTempo").onclick = $("#vinyl").onclick = async () => {
    if (mode === "tempo") return cancelEar();
    const token = beginEar("tempo");
    try {
      await listen(earData, () => {
        if (operation !== token) return;
        earStatus.textContent = esText("Detectado de oído · estimación","Detected by ear · estimate");
        endEar();
      });
      if (operation === token && !micStream) {
        earStatus.textContent = "POLARIS";
        endEar();
      }
    } catch {
      if (operation !== token) return;
      earData.textContent = t("micNo"); earStatus.textContent = "POLARIS"; endEar();
    }
  };
  async function externalSong(google) {
    cancelEar();
    findSong.hidden = true;
    earStatus.textContent = google ? "GOOGLE" : "SHAZAM";
    const guidance = document.createElement("div");
    guidance.textContent = esText("Pega aquí el artista y el título al volver.","Paste artist and title here when you return.");
    const input = document.createElement("input"), button = document.createElement("button");
    input.placeholder = esText("Artista y título","Artist and title");
    input.setAttribute("aria-label", input.placeholder);
    button.className = "btn gold sm";
    button.textContent = findSong.textContent;
    button.onclick = () => {
      if (!input.value.trim()) return input.focus();
      $("#q").value = input.value.trim();
      $("#search").requestSubmit();
      $("#search").scrollIntoView({block:"start"});
    };
    input.onkeydown = e => { if (e.key === "Enter") button.click(); };
    earData.replaceChildren(guidance,input,button);
    try {
      if (google) await pvPlugin.openGoogleSong();
      else await pvPlugin.openShazam();
    } catch {
      guidance.textContent = google
        ? esText("En Google, toca el micrófono y Buscar una canción. Pega el resultado aquí.","In Google, tap the microphone and Search a song. Paste the result here.")
        : esText("Shazam no está disponible. Prueba el buscador de Google.","Shazam unavailable. Try Google Song Search.");
    }
  }
  $("#googleSong").onclick = () => externalSong(true);
  $("#hearSong").onclick = async () => {
    if (mode === "song") return cancelEar();
    if (platform === "android") return externalSong(false);
    if (platform !== "ios") return;
    const token = beginEar("song");
    earData.textContent = esText("Identificando la canción…","Identifying the song…");
    try {
      const result = await pvPlugin.recognizeSong();
      if (token !== operation || !result.title) return;
      earStatus.textContent = esText("Detectado de oído · Shazam","Detected by ear · Shazam");
      earData.textContent = [result.artist,result.title].filter(Boolean).join(" — ");
      findSong.hidden = false;
      findSong.onclick = () => {
        $("#q").value = [result.artist,result.title].filter(Boolean).join(" ");
        $("#search").requestSubmit();
        $("#search").scrollIntoView({block:"start"});
      };
    } catch (e) {
      if (token !== operation) return;
      earData.textContent = e.message === "noMatch" ? esText("Sin coincidencia. Prueba el estribillo.","No match. Try the chorus.") :
        esText("Shazam no disponible. Revisa conexión y permiso de micrófono. Requiere iOS 17 o posterior.","Shazam unavailable. Check connection and microphone access. Requires iOS 17 or later.");
    } finally {
      if (token === operation) endEar();
    }
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelEar(); });
  addEventListener("pagehide", cancelEar);

  // ------------------------------------------------------------ start
  if (st.storePro && NATIVE) isPro = true;
  (async () => { if (st.licence) isPro = isPro || await S.verifyLicence(st.licence.email, st.licence.key).catch(() => false); paintWords(); route(); })();
  paintWords(); route();
  if (IOS_TRIAL && !st.trialStart && !st.trialOffered && !isPro) setTimeout(() => { st.trialOffered = true; save(); proModal(); }, 1600);
  if (!NATIVE && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
  }
})();
