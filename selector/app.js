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
      "nav.crate": "Collection", "nav.oracle": "Sets", "nav.scan": "Scan", "nav.booth": "Live", "nav.tools": "More", "seg.build": "Build a set", "seg.log": "History",
      "crate.eye": "Your crate", recsL: "RECORDS", "crate.h": "Your records, <em>ready to play.</em>",
      "crate.lede": "Point the camera at a sleeve, a centre label or a barcode. Cover, year and tracks come in by themselves.",
      "crate.ph": "Artist, album, or barcode…", "crate.find": "Find", "crate.manual": "Add by hand", "crate.filter": "Filter: artist, title, genre, 8A, 120…",
      "crate.stickers": "BPM stickers", "crate.export": "Back up", "crate.import": "Restore", "crate.empty": "Your crate is empty. Add your first record above, or bring your Discogs collection.", "crate.demo": "Load the demo crate",
      "sort.added": "Newest", "sort.artist": "Artist", "sort.bpm": "Tempo",
      "oracle.eye": "The oracle", "oracle.h": "Tell it the room. <em>It reads the set.</em>", "oracle.where": "Where are you playing?", "oracle.mood": "What should it feel like?",
      "oracle.count": "Records", "oracle.range": "Pitch range", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consult the oracle",
      "journal.eye": "Journal", "journal.h": "Every night teaches <em>the next one.</em>", "journal.lede": "Rate your sets and mark the records that lit the room. The oracle learns from them.",
      "tools.eye": "More", "tools.h": "The selector's <em>instruments.</em>", "tools.listen": "Listen", "tools.listenL": "Hold the phone near the speaker for 20 seconds. Polaris reads the tempo, the key and the energy.",
      "tools.listenGo": "Listen", "tools.tap": "Tap tempo", "tools.tapL": "tap with the kick", "tools.reset": "Reset", "tools.pitch": "Pitch", "tools.from": "Record BPM", "tools.to": "Target BPM",
      "tools.wheel": "Camelot wheel", "tools.wheelL": "Tap a key: the bright ones mix with it.",
      "foot.more": "More from the lab", "foot.pro": "Polaris Selector Pro",
      "crate.scan": "Scan a record", "crate.scanL": "Cover, centre label or barcode", "crate.or": "or type it",
      close: "Close", photo: "Photo", shoot: "Take the photo", scanTip: "Cover, centre label or barcode", adding: "Adding…", undo: "Undo", notFoundH: "Not found", readingSlow: "Reading the words…", offline: "No connection. You can add it by hand and complete it later.", scanH: "Point at the <em>record.</em>", scanHint: "Both read by themselves. A record from your crate shows up in a second; for one you don't have yet, press the shutter.",
      live: "LIVE", learning: (n, k) => `Learning your covers ${n}/${k}`, knows: (n) => `Knows ${n} cover${n === 1 ? "" : "s"}`, torch: "Light", inCrate: "In your crate", byCode: "barcode", byCover: "cover",
      codeHave: "That barcode is already in your crate.", openRec: "Open it", scanNext: "Scan another", notThis: "Not this one", songsN: "tracks", mine: "yours", online: "Online",
      fix: "Words read on the sleeve – fix them if needed", search: "Search", dgTip: "Tip: link Discogs with your personal token (Import from Discogs) and searches use Discogs too – it knows far more vinyl.",
      helpH: "Help me find it", helpTap: "Touch the words of the artist and the title, or circle them with your finger.", helpType: "Write the artist or the title. A few words are enough.", helpPh: "Artist, title or Discogs link", helpAi: "Looking at the cover…", helpNone: "Nothing yet. Try another word, or fewer.", helpSlow: "The search didn't answer. Check your connection and try again.", yesAdd: "Add to my crate", another: "Another photo",
      lensGo: "Search by the photo", lensCut: "Search what I circled", lensSay: "Circle the cover or the label with your finger, or send the whole photo. It goes to Google and the results open right here, with Add to my crate always below.", lensIdle: "Touch the result from Discogs. The button lights up on your record", webGo: "Find it on Discogs and add it", webSay: "Discogs opens right here. Open your record and touch Add to my crate. Nothing to copy.", webHave: "Already have the link? Paste it", webIdle: "Open your record and the button lights up", webPick: "This is the album. Open your pressing", webReady: "Is this your record?", webFail: "Discogs didn't open. Check your connection and touch ↻", webSaving: "Saving it…", webNoSave: "It couldn't be saved. Your photo and the link are still here.", webNoPic: "The record is saved, but its photo couldn't be kept. It's still here: try again.", again1: "Try again", back1: "Back", reload1: "Reload",
      missB: "Scanner misses", missH: "Records it couldn't tell", missL: "They stay on this phone. If you want, send them to the lab: your photo, what it read and what the record was.", missSend: "Send to the lab", missDel: "Delete them", missNone: "No misses noted.", missRead: "It read", missWas: "It was", missNot: "Not solved", missShare: "Save or send the file to PolarisSoundLab@gmail.com", lnkShort: "That short link doesn't say which record it is. Open the record on Discogs and copy its page address.",
      addH: "Add a record", collH: "Your collection", viewL: "List", viewC: "Covers", kMin: (n) => `${n} minor`, kMaj: (n) => `${n} major`, kWhat: (k, n) => `${k} is ${n}. The number is its place on the wheel; A means minor and B means major.`, kMix: "These usually sound good together. Your ears have the last word.", kSame: "Same key", kDown: "One step down", kUp: "One step up", kRel: (m) => (m ? "Its major sister" : "Its minor sister"), kSee: "See the records that go with it", kWheel: "See the wheel", kNote: "If you move the pitch without key lock, the key moves too.", kBar: (k, n) => `${n} record${n === 1 ? "" : "s"} that go with ${k}`, kOff: "Show all", kNone: "No records measured in these keys yet.", keyBtn: (k) => `Key ${k}: what goes with it`, backRec: "Back to the record",
      dgxH: "Find it on Discogs", dgx1: "Open Discogs", dgx2: "Open your pressing, tap Share and copy its link", dgx3: "Paste link", dgxKeep: "Your photo and your search stay here while you're away.", dgxBack: "Back from Discogs? Paste the link here.", backH: "Your record is still here", backL: "Paste the link you copied and it goes straight into your crate.", dropIt: "Forget this search", pasteLnk: "Paste Discogs link", findDg: "Find it on Discogs",
      addCrate: "Add to my crate", useEd: "Use this pressing", saveLnk: "Save with this link", lnkSaved: "Saved with its link. The rest can be completed any time.", lnkOff: "No connection right now. Save it with its link and the details come in later.", lnkNew: "That pressing isn't in our catalogue yet. Save it with its link and fill in what you know.", otherCopy: "I have another copy", copyAdded: "Another copy added", haveAlb: "You already have this album, with the pressing not confirmed.", fixIt: "It's that one: use this pressing", otherAlb: "This link is another album. Change it anyway?", trkFix: "Songs put right with the catalogue: the ones it had were another record's.", trkBack: "Bring back the old ones", fixedN: (n) => n === 1 ? "1 record put right with the new catalogue" : `${n} records put right with the new catalogue`, edSet: "Pressing updated", albLnk: "The link is of the album, not of one pressing. You can choose yours later.",
      myPhoto: "Your photo", myLabel: "Your photo · label", artAlb: "Album cover, for reference", artEd: "Cover of this pressing", artDg: "Cover from Discogs", noArt: "No cover yet", useMine: "Show my photo", useArt: "Show the album cover", takePic: "Add a photo", newPic: "Change photo", isLabel: "It's the label", isSleeve: "It's the sleeve", picBad: "That photo couldn't be kept.",
      stWait: "Completing the details…", stLater: "Details pending. It tries again by itself.", retry: "Try now", stGone: "Link saved. Our catalogue doesn't have this pressing yet: complete it by hand.", stAny: "Album identified. Your pressing isn't confirmed.", stLink: "Pressing confirmed with your Discogs link.", stPick: "Pressing chosen by you.", stOnly: "The only pressing in the catalogue.", stCat: "Pressing from the catalogue.", stHand: "Added by hand.", stMb: "Details from MusicBrainz.", pickMine: "Choose my pressing", chgEd: "Change pressing", editB: "Edit", sideH: (x) => `Side ${x}`, noTrk: "No track list yet.", trkAlb: "Track list of the album: your pressing may differ.", missing: (x) => `Not in our catalogue: ${x}.`, seeDg: "See on Discogs", fmtL: "Format", discsL: "Discs", codeL: "Barcode", durL: "times", noKey: "Not measured", measure: "Listen", edList: "Pressings in the catalogue", numMore: (n) => `${n} more record${n === 1 ? "" : "s"} share that number. Add the artist's name to find yours.`, rowOpen: "Open",
      edition: "Pressing", change: "Change", pickEd: "Which one is yours?", edAny: "Pressing not confirmed: choose yours", edFilter: "Filter: year, label, number, country…", dgOpen: "Discogs ↗", dgPaste: "On Discogs, copy the record's link and paste it above.", catnoL: "Catalogue no.", edPend: "Pressing not confirmed: check the number on your record.", countryL: "Country", paste: "Paste", pasteNo: "Nothing copied yet. On Discogs open the record, copy its link and come back.", lnkItem: "That link is a seller's listing. Open the record itself on Discogs and copy that link.", lnkOther: "That Discogs link isn't a record. Open the record and copy its link.", lnkNone: "That one isn't in our vinyl catalogue yet. Write its name and we'll look for it.", lnkNear: "That exact pressing isn't in our vinyl catalogue yet. The closest ones:", asIs: "Add it as written", clear: "Clear",
      shot: "Search online", nativeCode: "Barcode", nativeHint: "Point at the barcode on the back of the sleeve", typeIt: "Type it", byHand: "Add by hand", camNo: "The camera is off. Allow it in Settings, or pick a photo below.",
      stDark: "Too dark: turn on the light", stMove: "Hold still…", stFocus: "Focusing…", camLoad: "Waking the camera…", gotCode: (c) => `Barcode <b>${c}</b> – looking it up…`, noCode: "That barcode isn't in the catalogue.",
      reading: "Looking for your record…", readPct: (p) => `Reading the cover… ${p}%`, readNo: "I couldn't tell which record it is. Try the centre label, with no glare, or type the artist.",
      isThis: "Is it this one?", match: "match", notIt: "None of these", onDiscogs: "Look it up on Discogs ↗", retry: "Try again", read: (w) => `Read on the cover: <b>${w}</b>`,
      scanHintN: "Barcode, catalogue number and the words on the sleeve or the label are read by themselves, on your phone. Hold the record still for a second.",
      shotN: "Read it now", scanHintL: "Apple's Live Text camera reads the barcode, the catalogue number and the words on the sleeve or the label, on your phone. Hold the record still for a second.", camOpen: "Open the camera", liveGuess: "Is it this one? Tap the card · or press the shutter to check the cover", liveKeep: "Still looking · tilt it out of the glare, or show the barcode", liveOn: "The camera is open. Point at the record.", gotCodeP: "Barcode read · looking it up", liveErr: "The camera stopped. Open it again.", chipCode: "Barcode", chipCat: "Cat. no.", chipWords: "Words", chipLook: "Searching…",
      sure: "Found it.", sureH: "Found it", matchOn: "Matches", proofCode: "barcode", proofCat: "catalogue no.", proofText: "cover words", proofCover: "artwork",
      addIt: "Add", addKeep: "Add & scan next", addedN: (n) => `${n} added`, haveIt: "Already in your crate.", picked: "Check it and add it.", pickedH: "Your pick", others: "Or one of these", editions: (n) => `${n} pressings of this album in the archive`, seeAll: "See",
      aiBtn: "Identify with AI", aiWork: "Looking at the cover with AI…", aiNo: "The AI couldn't name it either. Try the barcode or the centre label.", aiPro: "AI identification is part of Pro.",
      night: "Night mode", day: "Day mode", manual: "Manual", buyStore: (p) => `Get Pro${p ? " · " + p : ""}`, restore: "Restore purchases", storeErr: "The store didn't answer. Check your connection and try again.", nothingRestored: "No earlier purchase found on this account.",
      trialH: "30 days of Pro, free", trialGo: "Start the free 30-day trial", trialOn: "Your 30 days of Pro start now.", tryFree: "Try Pro free",
      trialNone: "You're on the free plan.", trialTerms: (r, sl, se, li) => `Everything unlocked for 30 days, no charge. When the trial ends you keep the free plan: up to ${r} records, sets of up to ${sl}, ${se} saved sets and ${li} listens a month. Pro is a single purchase; nothing is charged automatically.`,
      "dg.btn": "Import from Discogs", dgH: "Bring your <em>Discogs</em> collection.", dgL: "Your records come in with cover, label, year and tracks. You need your username and a token you create on Discogs, or the CSV file below.",
      dgUser: "Discogs username", dgToken: "Your Discogs token", dgTokenHow: "On discogs.com: Settings › Developers › Generate new token. It is used only now, sent only to Discogs and never saved.",
      dgGo: "Import my collection", dgCsv: "Or upload the CSV you exported from Discogs (Collection › Export)", dgReading: (n, t) => `Reading your collection… ${n}${t ? " / " + t : ""}`,
      dgDone: (n, k) => `${n} records added${k ? `, ${k} were already here` : ""}. Tracklists are loading in the background.`, dgNone: "Nothing new: every record is already in your crate.",
      dgNoUser: "That username doesn't exist on Discogs.", dgPrivate: "Discogs now asks for your own token to read a collection. Create it with the steps below and try again.", dgBusy: "Discogs asked us to slow down. Wait a minute and try again.",
      dgErr: "Couldn't reach Discogs. Check your connection, or upload the CSV.", dgLimit: (n) => `Free plan: only the first ${n} fit. Pro brings the whole collection.`, dgTracks: (n) => `Loading tracklists… ${n} to go`, dgSync: "Sync again", dgPickL: (n) => `${n} records from your Discogs aren’t in Selector yet. Tick the ones you still own: only those go into your Selector crate. Discogs is never changed.`, dgAddN: (n) => `Add ${n} to my crate`, dgAll: "All", dgNoneSel: "None", dgFilter: "Filter: artist, title, label…", dgGone: "you removed it before", dgOwn: "Your Selector crate is yours: importing copies the records you choose, once. Deleting a record here never touches Discogs, and Sync again won’t bring it back.", dgData: "Vinyl catalogue built from the open data (CC0) of", dgNot: "Selector is not affiliated with, sponsored or endorsed by Discogs.", dgFree: "Search is free.",
      venues: { restaurant: "Restaurant", cafe: "Café", gym: "Gym", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Warm", dark: "Dark", euphoric: "Euphoric", deep: "Deep", groovy: "Groovy", dreamy: "Dreamy" },
      trial: (d) => `Trial · ${d} d`, free: "Free · Go Pro", pro: "Pro ✦",
      listening: "Listening…", heardNo: "I couldn't make out any music. Put the phone closer to the speaker and try again.", offTune: (c) => `the turntable is ${c > 0 ? "+" : ""}${c} cents off`, heard: "Heard", conf: "confidence", micNo: "The microphone is off. Allow it in the browser to listen.",
      listenLimit: (n) => `Free plan: ${n} listens a month. Pro listens without limit.`,
      added: "Added to your crate", busy: "The music archive is busy right now. Try again in a minute, or add it by hand.", saved: "Saved", deleted: "Deleted", noRes: "Nothing found. Try fewer words, or add it by hand.", searching: "Searching the archives…",
      edit: "Edit record", artist: "Artist", title: "Title", label: "Label", year: "Year", genre: "Genre", notes: "Notes", tracks: "Tracks", addTrack: "+ Track",
      stkEye: "Stickers", stkH: "BPM on the <em>sleeve.</em>", stkL: "Tempo, key and energy printed on a sticker: find the record in the crate without pulling it out. Sheets for any printer, or a label printer roll.", stkFilter: "Filter: artist, title, label…", stkNew: "Not printed yet", stkPaper: "Paper", stkSheet: "Sheet", stkBw: "Black & white (thermal)", stkTracks: "Tracks on the sticker", stkMark: "Polaris mark", stkCal: "Line it up with your sheet", stkCalL: "Print a test on plain paper and hold it against the sheet to the light. Moved? Nudge it here. Half-used sheet? Skip the stickers already gone.", stkSkip: "Skip", stkPrev: "Preview", stkTip: "Tip: on iPhone the same sheet saves a PDF – pinch the preview out, then Share.", stkN: (n) => `${n} sticker${n === 1 ? "" : "s"}`, stkMiss: (n) => `${n} without BPM yet – tap ◉ or ♩ on the record`, stkGo: (n) => `Print ${n} sticker${n === 1 ? "" : "s"}`, stkNone: "Pick a record.", stkNoBpm: "no BPM", stkErr: "Couldn't open printing on this device.", stkPro: "Pro prints stickers without the Polaris mark.", stkEmpty: "Add a record first.", stkOne: "Print its sticker", tapT: "Tap tempo for this track", tapFor: "Tap tempo ·", tapUse: "Put it on the track", tapSet: (b) => `${b} BPM on the track. Save to keep it.`, save: "Save", del: "Delete", cancel: "Cancel", side: "Side", track: "Track", bpm: "BPM", key: "Key", energy: "Energy", listenT: "Listen to this track", fireT: "Fires the room",
      discogs: "Find on Discogs", needData: "Add some records to your crate first – scan, search or import from Discogs.", estNote: (n) => `${n} of these records have no tempo yet, so the oracle used the usual tempo of their style (marked ~). Use Listen on the ones you'll play to make it exact.`,
      score: "MIX SCORE", flow: "flow", fit: "fits the room", swap: "Swap", pitchTo: "pitch", mixQ: "mix", openBooth: "Play it in the Booth", saveSet: "Save to the Journal", again: "Read again",
      boothEmpty: "Nothing in the booth yet. Ask the oracle for a set first.", nowPlaying: "NOW PLAYING", upNext: "Up next", prev: "◂ Back", nextB: "Mark as played ▸", setDone: "Set finished", freeMix: (g) => `tempos don't meet (${g}% apart): cut or let it breathe`, end: "End of the set",
      jEmpty: "No sets yet. Save one from the oracle and rate it after the gig.", tracksN: (n) => `${n} records`, open: "Open", rate: "How did it go?",
      limitRec: (n) => `Free plan: up to ${n} records. Pro keeps your whole collection.`, limitSet: (n) => `Free plan: ${n} saved sets. Pro keeps every night.`,
      limitSlots: (n) => `Free plan: sets of up to ${n} records. Pro reads whole nights.`, limitBooth: "The Booth is part of Pro.",
      proH: "Polaris Selector <em>Pro</em>", proL: "One payment, yours for good. No subscription, no account.",
      planFree: "Free", planPro: "Pro", forever: "forever", once: "once",
      freeL: [`Up to ${FREE.records} records`, `Sets of up to ${FREE.slots} records`, `${FREE.sets} saved sets`, `${FREE.listens} listens a month`, "Tools and the Camelot wheel"],
      proL2: ["Your whole collection", "Sets of up to 40 records", "Every night in the Journal – the oracle learns", "Listen without limit", "The Booth: play the set live", "Every update"],
      buy: "Get Pro · US$29", haveKey: "I have a key", email: "E-mail you paid with", keyL: "Licence key", activate: "Activate", badKey: "That key doesn't match this e-mail. Copy it again, whole.",
      thanks: "Pro is yours. Thank you for backing Polaris Sound Lab.", trialLeft: (d) => `${d} days left of the full trial.`, trialOver: "Your trial ended – your crate stays yours.", already: "Pro is active on this device.",
      noRoom: "There's no room: your last changes were NOT saved.", noRoomB: "Back up now", noNet: "No connection: I couldn't look online. Your collection still works.", tryAgain: "Try again", already2: "This set is already in the Journal.", delSure: "Delete?", noMatch: "Nothing in your crate with those words.", fromPhone: (n) => `Your ${n} records are back, from the copy on this phone.`, restoredNoCov: "Collection restored. The cover memory didn't fit: it learns again by itself.", backup: "Backup saved", restored: "Crate restored", badFile: "That file is not a Polaris Selector backup.",
      manualRec: "New record", tap: "tap", pcOut: (p, ok) => ok ? `Set the pitch to <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b> – past the fader, try half or double time`,
    },
    es: {
      "nav.crate": "Colección", "nav.oracle": "Sets", "nav.scan": "Escanear", "nav.booth": "En vivo", "nav.tools": "Más", "seg.build": "Armar un set", "seg.log": "Historial",
      "crate.eye": "Tu colección", recsL: "DISCOS", "crate.h": "Tus discos, <em>listos para tocar.</em>",
      "crate.lede": "Apunta la cámara a la portada, a la galleta o al código de barras. La portada, el año y las canciones llegan solos.",
      "crate.ph": "Artista, disco o código de barras…", "crate.find": "Buscar", "crate.manual": "Agregar a mano", "crate.filter": "Filtra: artista, título, género, 8A, 120…",
      "crate.stickers": "Stickers de BPM", "crate.export": "Respaldar", "crate.import": "Restaurar", "crate.empty": "Tu colección está vacía. Agrega tu primer disco arriba o trae tu colección de Discogs.", "crate.demo": "Cargar la colección demo",
      "sort.added": "Recientes", "sort.artist": "Artista", "sort.bpm": "Tempo",
      "oracle.eye": "El oráculo", "oracle.h": "Dile el lugar. <em>Él lee el set.</em>", "oracle.where": "¿Dónde vas a tocar?", "oracle.mood": "¿Cómo debe sentirse?",
      "oracle.count": "Discos", "oracle.range": "Rango del pitch", "oracle.keylock": "Key lock / master tempo", "oracle.go": "Consultar al oráculo",
      "journal.eye": "Bitácora", "journal.h": "Cada noche le enseña <em>a la siguiente.</em>", "journal.lede": "Califica tus sets y marca los discos que encendieron la pista. El oráculo aprende de ellos.",
      "tools.eye": "Más", "tools.h": "Los instrumentos <em>del selector.</em>", "tools.listen": "Escuchar", "tools.listenL": "Acerca el teléfono a la bocina 20 segundos. Polaris lee el tempo, la tonalidad y la energía.",
      "tools.listenGo": "Escuchar", "tools.tap": "Tap tempo", "tools.tapL": "toca con el bombo", "tools.reset": "Reiniciar", "tools.pitch": "Pitch", "tools.from": "BPM del disco", "tools.to": "BPM objetivo",
      "tools.wheel": "Rueda Camelot", "tools.wheelL": "Toca una tonalidad: las que brillan mezclan con ella.",
      "foot.more": "Más del laboratorio", "foot.pro": "Polaris Selector Pro",
      "crate.scan": "Escanear un disco", "crate.scanL": "Portada, galleta o código de barras", "crate.or": "o escríbelo",
      close: "Cerrar", photo: "Foto", shoot: "Tomar la foto", scanTip: "Portada, galleta o código de barras", adding: "Agregando…", undo: "Deshacer", notFoundH: "No lo encontré", readingSlow: "Leyendo el texto…", offline: "Sin conexión. Puedes agregarlo a mano y completarlo después.", scanH: "Apunta al <em>disco.</em>", scanHint: "Las dos se leen solas. Un disco de tu colección aparece en un segundo; para uno que aún no tienes, pulsa el disparador.",
      live: "EN VIVO", learning: (n, k) => `Aprendiendo tus portadas ${n}/${k}`, knows: (n) => `Conoce ${n} portada${n === 1 ? "" : "s"}`, torch: "Luz", inCrate: "En tu colección", byCode: "código", byCover: "portada",
      codeHave: "Ese código ya está en tu colección.", openRec: "Abrirlo", scanNext: "Escanear otro", notThis: "No es este", songsN: "canciones", mine: "tuyo", online: "En línea",
      fix: "Palabras leídas en la portada: corrígelas si hace falta", search: "Buscar", dgTip: "Consejo: vincula Discogs con tu token personal (Importar de Discogs) y las búsquedas usarán también Discogs, que conoce muchos más viniles.",
      helpH: "Ayúdame a encontrarlo", helpTap: "Toca las palabras del artista y del título, o enciérralas con el dedo.", helpType: "Escribe el artista o el título. Con unas palabras basta.", helpPh: "Artista, título o enlace Discogs", helpAi: "Mirando la portada…", helpNone: "Nada todavía. Prueba con otra palabra, o con menos.", helpSlow: "La búsqueda no contestó. Revisa tu conexión e intenta otra vez.", yesAdd: "Agregar a mi colección", another: "Otra foto",
      lensGo: "Buscar por la foto", lensCut: "Buscar lo que encerré", lensSay: "Encierra con el dedo la portada o la etiqueta, o manda la foto completa. Se envía a Google y los resultados se abren aquí mismo, con Agregar a mi colección siempre abajo.", lensIdle: "Toca el resultado que sea de Discogs. El botón se enciende en tu disco", webGo: "Buscarlo en Discogs y agregarlo", webSay: "Discogs se abre aquí mismo. Abre tu disco y toca Agregar a mi colección. No hay que copiar nada.", webHave: "¿Ya tienes el enlace? Pégalo", webIdle: "Abre tu disco y el botón se enciende", webPick: "Este es el álbum. Abre tu edición", webReady: "¿Es este tu disco?", webFail: "Discogs no abrió. Revisa tu conexión y toca ↻", webSaving: "Guardándolo…", webNoSave: "No se pudo guardar. Tu foto y el enlace siguen aquí.", webNoPic: "El disco quedó guardado, pero su foto no. Sigue aquí: inténtalo otra vez.", again1: "Intentar otra vez", back1: "Atrás", reload1: "Recargar",
      missB: "Fallas del escáner", missH: "Discos que no reconoció", missL: "Se quedan en este teléfono. Si quieres, mándalas al laboratorio: tu foto, lo que leyó y qué disco era.", missSend: "Mandar al laboratorio", missDel: "Borrarlas", missNone: "No hay fallas anotadas.", missRead: "Leyó", missWas: "Era", missNot: "Sin resolver", missShare: "Guarda el archivo o mándalo a PolarisSoundLab@gmail.com", lnkShort: "Ese enlace corto no dice qué disco es. Abre el disco en Discogs y copia la dirección de su página.",
      addH: "Agregar un disco", collH: "Tu colección", viewL: "Lista", viewC: "Portadas", kMin: (n) => `${n} menor`, kMaj: (n) => `${n} mayor`, kWhat: (k, n) => `${k} es ${n}. El número es su lugar en la rueda; A quiere decir menor y B, mayor.`, kMix: "Estos suelen sonar bien juntos. Tu oído decide.", kSame: "Mismo tono", kDown: "Un paso abajo", kUp: "Un paso arriba", kRel: (m) => (m ? "Su pareja mayor" : "Su pareja menor"), kSee: "Ver los discos que combinan", kWheel: "Ver la rueda", kNote: "Si mueves el pitch sin key lock, el tono también se mueve.", kBar: (k, n) => `${n} disco${n === 1 ? "" : "s"} que combina${n === 1 ? "" : "n"} con ${k}`, kOff: "Ver todos", kNone: "Todavía no tienes discos medidos en estos tonos.", keyBtn: (k) => `Tono ${k}: qué combina con él`, backRec: "Volver al disco",
      dgxH: "Buscarlo en Discogs", dgx1: "Abrir Discogs", dgx2: "Abre tu edición, toca Compartir y copia su enlace", dgx3: "Pegar enlace", dgxKeep: "Tu foto y tu búsqueda se quedan aquí mientras vas.", dgxBack: "¿Ya volviste de Discogs? Pega aquí el enlace.", backH: "Tu disco sigue aquí", backL: "Pega el enlace que copiaste y entra directo a tu colección.", dropIt: "Olvidar esta búsqueda", pasteLnk: "Pegar enlace de Discogs", findDg: "Buscar en Discogs",
      addCrate: "Agregar a mi colección", useEd: "Usar esta edición", saveLnk: "Guardar con este enlace", lnkSaved: "Guardado con su enlace. Lo demás se completa cuando quieras.", lnkOff: "Ahora no hay conexión. Guárdalo con su enlace y los datos llegan después.", lnkNew: "Esa edición todavía no está en nuestro catálogo. Guárdala con su enlace y completa lo que sepas.", otherCopy: "Tengo otra copia", copyAdded: "Otra copia agregada", haveAlb: "Ya tienes este álbum, con la edición sin confirmar.", fixIt: "Es ese: usar esta edición", otherAlb: "Este enlace es de otro álbum. ¿Cambiarlo de todos modos?", trkFix: "Corregimos las canciones con el catálogo: las que tenía eran de otro disco.", trkBack: "Regresar las de antes", fixedN: (n) => n === 1 ? "Corregí 1 disco con el catálogo nuevo" : `Corregí ${n} discos con el catálogo nuevo`, edSet: "Edición actualizada", albLnk: "El enlace es del álbum, no de una edición. Puedes elegir la tuya después.",
      myPhoto: "Tu foto", myLabel: "Tu foto · etiqueta", artAlb: "Portada del álbum, de referencia", artEd: "Portada de esta edición", artDg: "Portada de Discogs", noArt: "Todavía sin portada", useMine: "Ver mi foto", useArt: "Ver la portada del álbum", takePic: "Agregar foto", newPic: "Cambiar foto", isLabel: "Es la etiqueta", isSleeve: "Es la portada", picBad: "No se pudo guardar esa foto.",
      stWait: "Completando los datos…", stLater: "Datos pendientes. Se vuelve a intentar solo.", retry: "Intentar ahora", stGone: "Enlace guardado. Nuestro catálogo todavía no tiene esta edición: complétala a mano.", stAny: "Álbum identificado. Falta confirmar tu edición.", stLink: "Edición confirmada con tu enlace de Discogs.", stPick: "Edición elegida por ti.", stOnly: "La única edición en el catálogo.", stCat: "Edición del catálogo.", stHand: "Agregado a mano.", stMb: "Datos de MusicBrainz.", pickMine: "Elegir mi edición", chgEd: "Cambiar edición", editB: "Editar", sideH: (x) => `Lado ${x}`, noTrk: "Todavía sin lista de canciones.", trkAlb: "Lista de canciones del álbum: tu edición puede variar.", missing: (x) => `Sin dato en nuestro catálogo: ${x}.`, seeDg: "Ver en Discogs", fmtL: "Formato", discsL: "Discos", codeL: "Código de barras", durL: "duración", noKey: "Sin medir", measure: "Escuchar", edList: "Ediciones en el catálogo", numMore: (n) => `Hay ${n} disco${n === 1 ? "" : "s"} más con ese número. Agrega el nombre del artista para dar con el tuyo.`, rowOpen: "Abrir",
      edition: "Edición", change: "Cambiar", pickEd: "¿Cuál es la tuya?", edAny: "Edición sin confirmar: elige la tuya", edFilter: "Filtra: año, sello, número, país…", dgOpen: "Discogs ↗", dgPaste: "En Discogs copia el enlace del disco y pégalo aquí arriba.", catnoL: "Núm. de catálogo", edPend: "Edición sin confirmar: revisa el número en tu disco.", countryL: "País", paste: "Pegar", pasteNo: "Aún no hay nada copiado. En Discogs abre el disco, copia su enlace y regresa.", lnkItem: "Ese enlace es el anuncio de un vendedor. Abre el disco en Discogs y copia ese enlace.", lnkOther: "Ese enlace de Discogs no es de un disco. Abre el disco y copia su enlace.", lnkNone: "Ese todavía no está en nuestro catálogo de vinil. Escribe su nombre y lo buscamos.", lnkNear: "Esa edición exacta todavía no está en nuestro catálogo de vinil. Lo más parecido:", asIs: "Agregarlo como lo escribí", clear: "Borrar",
      shot: "Buscar en línea", nativeCode: "Código de barras", nativeHint: "Apunta al código de barras de la contraportada", typeIt: "Escribirlo", byHand: "Agregar a mano", camNo: "La cámara está apagada. Permítela en Ajustes o elige una foto aquí abajo.",
      stDark: "Está oscuro: prende la luz", stMove: "No lo muevas…", stFocus: "Enfocando…", camLoad: "Encendiendo la cámara…", gotCode: (c) => `Código <b>${c}</b>: buscando…`, noCode: "Ese código no está en el catálogo.",
      reading: "Buscando tu disco…", readPct: (p) => `Leyendo la portada… ${p}%`, readNo: "No pude reconocerlo. Prueba con la galleta del centro, sin reflejo, o escribe el artista.",
      isThis: "¿Es este?", match: "parecido", notIt: "Ninguno", onDiscogs: "Buscarlo en Discogs ↗", retry: "Otra vez", read: (w) => `Leí en la portada: <b>${w}</b>`,
      scanHintN: "El código de barras, el número de catálogo y las palabras de la portada o de la galleta se leen solos, en tu teléfono. Deja el disco quieto un segundo.",
      shotN: "Leerlo ya", scanHintL: "La cámara Live Text de Apple lee el código de barras, el número de catálogo y las palabras de la portada o la galleta, en tu teléfono. Deja el disco quieto un segundo.", camOpen: "Abrir la cámara", liveGuess: "¿Es este? Toca la tarjeta · o el disparador para comparar la portada", liveKeep: "Sigo buscando · quítale el reflejo o enseña el código de barras", liveOn: "La cámara está abierta. Apunta al disco.", gotCodeP: "Código leído · buscando", liveErr: "La cámara se detuvo. Ábrela otra vez.", chipCode: "Código", chipCat: "Catálogo", chipWords: "Palabras", chipLook: "Buscando…",
      sure: "Lo encontré.", sureH: "Lo encontré", matchOn: "Coincide", proofCode: "código de barras", proofCat: "catálogo", proofText: "texto de la portada", proofCover: "portada",
      addIt: "Agregar", addKeep: "Agregar y seguir", addedN: (n) => `${n} agregado${n === 1 ? "" : "s"}`, haveIt: "Ya está en tu colección.", picked: "Revísalo y agrégalo.", pickedH: "Tu elección", others: "O alguno de estos", editions: (n) => `${n} ediciones de este álbum en el archivo`, seeAll: "Ver",
      aiBtn: "Identificar con IA", aiWork: "Mirando la portada con IA…", aiNo: "La IA tampoco pudo nombrarlo. Prueba el código de barras o la galleta.", aiPro: "La identificación con IA es parte de Pro.",
      night: "Modo noche", day: "Modo día", manual: "Manual", buyStore: (p) => `Obtener Pro${p ? " · " + p : ""}`, restore: "Restaurar compras", storeErr: "La tienda no respondió. Revisa tu conexión e intenta otra vez.", nothingRestored: "No hay compras anteriores en esta cuenta.",
      trialH: "30 días de Pro, gratis", trialGo: "Empezar la prueba gratis de 30 días", trialOn: "Tus 30 días de Pro empiezan ahora.", tryFree: "Prueba Pro gratis",
      trialNone: "Estás en el plan gratis.", trialTerms: (r, sl, se, li) => `Todo desbloqueado durante 30 días, sin costo. Al terminar la prueba conservas el plan gratis: hasta ${r} discos, sets de hasta ${sl}, ${se} sets guardados y ${li} escuchas al mes. Pro es una sola compra; no se cobra nada automáticamente.`,
      "dg.btn": "Importar de Discogs", dgH: "Trae tu colección de <em>Discogs</em>.", dgL: "Tus discos llegan con portada, sello, año y canciones. Necesitas tu usuario y un token que creas en Discogs, o el archivo CSV de abajo.",
      dgUser: "Usuario de Discogs", dgToken: "Tu token de Discogs", dgTokenHow: "En discogs.com: Settings › Developers › Generate new token. Solo se usa ahora, se envía únicamente a Discogs y no se guarda.",
      dgGo: "Importar mi colección", dgCsv: "O sube el CSV que exportaste de Discogs (Collection › Export)", dgReading: (n, t) => `Leyendo tu colección… ${n}${t ? " / " + t : ""}`,
      dgDone: (n, k) => `${n} discos agregados${k ? `; ${k} ya estaban` : ""}. Las canciones se cargan en segundo plano.`, dgNone: "Nada nuevo: todos los discos ya están en tu colección.",
      dgNoUser: "Ese usuario no existe en Discogs.", dgPrivate: "Discogs ahora pide tu propio token para leer una colección. Créalo con los pasos de abajo e inténtalo otra vez.", dgBusy: "Discogs pidió ir más despacio. Espera un minuto e inténtalo otra vez.",
      dgErr: "No pude conectar con Discogs. Revisa tu conexión o sube el CSV.", dgLimit: (n) => `Plan gratis: solo caben los primeros ${n}. Pro trae toda la colección.`, dgTracks: (n) => `Cargando canciones… faltan ${n}`, dgSync: "Sincronizar otra vez", dgPickL: (n) => `${n} discos de tu Discogs todavía no están en Selector. Marca los que todavía tienes: solo esos entran a tu colección de Selector. Discogs nunca se modifica.`, dgAddN: (n) => `Agregar ${n} a mi colección`, dgAll: "Todos", dgNoneSel: "Ninguno", dgFilter: "Filtra: artista, título, sello…", dgGone: "lo quitaste antes", dgOwn: "Tu colección de Selector es tuya: importar copia una sola vez los discos que elijas. Borrar un disco aquí nunca toca tu Discogs, y Sincronizar otra vez no lo regresa.", dgData: "Catálogo de vinilos hecho con los datos abiertos (CC0) de", dgNot: "Selector no está afiliada, patrocinada ni avalada por Discogs.", dgFree: "Buscar es gratis.",
      venues: { restaurant: "Restaurante", cafe: "Cafetería", gym: "Gimnasio", club: "Club", bar: "Bar", ambient: "Ambient" },
      moods: { warm: "Cálido", dark: "Oscuro", euphoric: "Eufórico", deep: "Profundo", groovy: "Groovy", dreamy: "Onírico" },
      trial: (d) => `Prueba · ${d} d`, free: "Gratis · Hazte Pro", pro: "Pro ✦",
      listening: "Escuchando…", heardNo: "No alcancé a oír música. Acerca el teléfono a la bocina e inténtalo otra vez.", offTune: (c) => `el plato está a ${c > 0 ? "+" : ""}${c} cents`, heard: "Escuché", conf: "certeza", micNo: "El micrófono está apagado. Permítelo en el navegador para escuchar.",
      listenLimit: (n) => `Plan gratis: ${n} escuchas al mes. Pro escucha sin límite.`,
      added: "Agregado a tu colección", busy: "El archivo de música está ocupado. Intenta en un minuto o agrégalo a mano.", saved: "Guardado", deleted: "Borrado", noRes: "No encontré nada. Prueba con menos palabras o agrégalo a mano.", searching: "Buscando en los archivos…",
      edit: "Editar disco", artist: "Artista", title: "Título", label: "Sello", year: "Año", genre: "Género", notes: "Notas", tracks: "Tracks", addTrack: "+ Canción",
      stkEye: "Stickers", stkH: "El BPM en la <em>funda.</em>", stkL: "Tempo, tono y energía en un sticker: encuentras el disco en la caja sin sacarlo. Hojas para cualquier impresora, o rollo de impresora de etiquetas.", stkFilter: "Filtrar: artista, título, sello…", stkNew: "Sin imprimir", stkPaper: "Papel", stkSheet: "Hoja", stkBw: "Blanco y negro (térmica)", stkTracks: "Tracks en el sticker", stkMark: "Marca Polaris", stkCal: "Alinéalo con tu hoja", stkCalL: "Imprime una prueba en papel normal y ponla contra la hoja a contraluz. ¿Se movió? Ajústalo aquí. ¿Hoja a medio usar? Sáltate los stickers que ya no están.", stkSkip: "Saltar", stkPrev: "Vista previa", stkTip: "Tip: en iPhone la misma ventana guarda un PDF: abre la vista previa con dos dedos y luego Compartir.", stkN: (n) => `${n} sticker${n === 1 ? "" : "s"}`, stkMiss: (n) => `${n} aún sin BPM: toca ◉ o ♩ en el disco`, stkGo: (n) => `Imprimir ${n} sticker${n === 1 ? "" : "s"}`, stkNone: "Elige un disco.", stkNoBpm: "sin BPM", stkErr: "No se pudo abrir la impresión en este dispositivo.", stkPro: "Pro imprime stickers sin la marca Polaris.", stkEmpty: "Primero agrega un disco.", stkOne: "Imprimir su sticker", tapT: "Tap tempo de este track", tapFor: "Tap tempo ·", tapUse: "Ponerlo en el track", tapSet: (b) => `${b} BPM en el track. Guarda para conservarlo.`, save: "Guardar", del: "Borrar", cancel: "Cancelar", side: "Lado", track: "Track", bpm: "BPM", key: "Tono", energy: "Energía", listenT: "Escuchar este track", fireT: "Enciende la pista",
      discogs: "Buscar en Discogs", needData: "Primero agrega discos a tu colección: escanéalos, búscalos o impórtalos de Discogs.", estNote: (n) => `${n} de estos discos aún no tienen tempo, así que el oráculo usó el tempo típico de su estilo (marcado con ~). Usa Escuchar en los que vayas a tocar para hacerlo exacto.`,
      score: "PUNTAJE", flow: "fluidez", fit: "va con el lugar", swap: "Cambiar", pitchTo: "pitch", mixQ: "mezcla", openBooth: "Tocarlo en la Cabina", saveSet: "Guardar en la Bitácora", again: "Leer otra vez",
      boothEmpty: "Aún no hay nada en la cabina. Pídele un set al oráculo.", nowPlaying: "SONANDO", upNext: "Sigue", prev: "◂ Atrás", nextB: "Marcar como reproducido ▸", setDone: "Set terminado", freeMix: (g) => `los tempos no empatan (${g}% de diferencia): corte o deja respirar`, end: "Fin del set",
      jEmpty: "Aún no hay sets. Guarda uno desde el oráculo y califícalo después de tocar.", tracksN: (n) => `${n} discos`, open: "Abrir", rate: "¿Cómo te fue?",
      limitRec: (n) => `Plan gratis: hasta ${n} discos. Pro guarda toda tu colección.`, limitSet: (n) => `Plan gratis: ${n} sets guardados. Pro guarda cada noche.`,
      limitSlots: (n) => `Plan gratis: sets de hasta ${n} discos. Pro lee noches completas.`, limitBooth: "La Cabina es parte de Pro.",
      proH: "Polaris Selector <em>Pro</em>", proL: "Un solo pago, tuyo para siempre. Sin suscripción, sin cuenta.",
      planFree: "Gratis", planPro: "Pro", forever: "siempre", once: "un pago",
      freeL: [`Hasta ${FREE.records} discos`, `Sets de hasta ${FREE.slots} discos`, `${FREE.sets} sets guardados`, `${FREE.listens} escuchas al mes`, "Herramientas y rueda Camelot"],
      proL2: ["Toda tu colección", "Sets de hasta 40 discos", "Cada noche en la Bitácora: el oráculo aprende", "Escuchar sin límite", "La Cabina: toca el set en vivo", "Todas las actualizaciones"],
      buy: "Obtener Pro · US$29", haveKey: "Ya tengo una clave", email: "Correo con el que pagaste", keyL: "Clave de licencia", activate: "Activar", badKey: "Esa clave no corresponde a este correo. Cópiala otra vez completa.",
      thanks: "Pro es tuyo. Gracias por apoyar a Polaris Sound Lab.", trialLeft: (d) => `Te quedan ${d} días de prueba completa.`, trialOver: "Terminó tu prueba: tu colección sigue siendo tuya.", already: "Pro está activo en este equipo.",
      noRoom: "No hay espacio: tus últimos cambios NO se guardaron.", noRoomB: "Respaldar ahora", noNet: "Sin conexión: no pude buscar en línea. Tu colección sigue funcionando.", tryAgain: "Intentar otra vez", already2: "Este set ya está en la Bitácora.", delSure: "¿Borrar?", noMatch: "Nada en tu cajón con esas palabras.", fromPhone: (n) => `Tus ${n} discos están de vuelta, desde la copia de este teléfono.`, restoredNoCov: "Colección restaurada. No cupo la memoria de portadas: se vuelve a aprender sola.", backup: "Respaldo guardado", restored: "Colección restaurada", badFile: "Ese archivo no es un respaldo de Polaris Selector.",
      manualRec: "Disco nuevo", tap: "toca", pcOut: (p, ok) => ok ? `Pon el pitch en <b>${p > 0 ? "+" : ""}${p}%</b>` : `<b>${p > 0 ? "+" : ""}${p}%</b>: se pasa del fader, prueba medio o doble tempo`,
    },
  };

  // ------------------------------------------------------------ state
  const st = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } })();
  st.records ||= []; st.log ||= []; st.first ||= Date.now(); st.lang ||= (navigator.language || "").toLowerCase().startsWith("es") ? "es" : "en";
  st.oracle ||= { venue: "club", mood: "groovy", count: 10, range: 8, keylock: false }; st.listens ||= { m: "", n: 0 };
  /** what this copy said when the app opened: the start compares against it, not against what was touched since */
  const PHONE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), mark = (x) => { const j = JSON.stringify(x); let h = 2166136261; for (let i = 0; i < j.length; i++) h = Math.imul(h ^ j.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + "." + j.length; };
  const marks = (l) => new Map(l.filter((x) => x && x.id).map((x) => [x.id, mark(x)]));
  // if the app was closed before comparing both copies, the starting point is the one written down then, not today's
  const born = (() => { if (!PHONE) return null; try { const b = JSON.parse(localStorage.getItem(LS + "-start")); if (b && b.rec) return { rev: b.rev, rec: new Map(b.rec), log: new Map(b.log), kept: true }; } catch {} return { rev: st.rev || 0, rec: marks(st.records), log: marks(st.log), kept: false }; })();
  /** the crate goes to the phone's storage. If there's no room, the cover memory (it can be learned again) makes way; if that isn't enough, we say so: never pretend */
  /** the phone's own copy, in a file outside the web view (whose storage the phone may empty). `rev` tells which of the two is newer */
  const box = { ok: false, ready: false, met: !PHONE, h: 0, wait: null, plug: () => { try { const p = nativePlugin("PolarisVision"); return p && p.crateSave ? p : null; } catch { return null; } },
    write(first) { clearTimeout(box.h); box.h = 0; if (!box.ready) return Promise.resolve(false); return box.plug().crateSave({ text: JSON.stringify(st), first: !!first }).then(() => { if (!box.met) { box.met = true; try { localStorage.removeItem(LS + "-start"); } catch {} } return (box.ok = true); }, () => (box.ok = false)); } };
  const save = () => {
    // before the two copies have met, a change can't pass for the newest: the starting point is written down first
    if (!box.met && !born.kept) { try { localStorage.setItem(LS + "-start", JSON.stringify({ rev: born.rev, rec: [...born.rec], log: [...born.log] })); born.kept = true; } catch { try { localStorage.removeItem(LS + "-start"); } catch {} return notSaved(false); } } // no room to write it down: then the change isn't saved, and we say so
    st.rev = (st.rev || 0) + 1; const put = () => { try { const j = JSON.stringify(st); localStorage.setItem(LS, j); return localStorage.getItem(LS) === j; } catch { return false; } };
    let ok = put(); if (!ok) { try { localStorage.removeItem("polaris-selector-fp"); } catch {} ok = put(); }
    if (ok) { if (box.ready && !box.h) box.h = setTimeout(box.write, 500); }
    else if (box.ready && box.ok) { const w = box.wait = box.write().then((y) => { if (box.wait === w) box.wait = null; notSaved(y); return y; }); return true; } // the web view is full, the phone isn't: nobody says "saved" until the phone confirms it
    return notSaved(ok);
  };
  /** good news about something saved waits for the confirmation */
  const told = (m) => (box.wait ? box.wait.then((y) => { if (y) toast(m); }) : toast(m));
  const notSaved = (ok) => {
    const b = document.getElementById("unsaved");
    if (ok) { if (b) b.remove(); } else if (!b && document.body) { document.body.insertAdjacentHTML("beforeend", `<div id="unsaved" role="alert"><span></span><button type="button"></button></div>`); const e = document.getElementById("unsaved"); const say = (k) => (W[st.lang] || W.en)[k]; e.firstChild.textContent = say("noRoom"); e.lastChild.textContent = say("noRoomB"); e.lastChild.onclick = () => $("#exportBtn").click(); }
    return ok;
  };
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
  function setTheme(n) { document.documentElement.dataset.theme = n ? "night" : "day"; $('meta[name="theme-color"]').content = n ? "#161617" : "#f1eada"; sysBars(n); window.dispatchEvent(new Event("themechange")); }
  /* phone app: clock and battery always readable – dark on the day paper, light at night */
  function sysBars(n) {
    if (!NATIVE) return; const P = window.Capacitor.Plugins || {}, style = n ? "DARK" : "LIGHT";
    try { P.StatusBar && P.StatusBar.setStyle({ style }).catch(() => {}); } catch {}
    try { P.SystemBars && P.SystemBars.setStyle({ style }).catch(() => {}); } catch {}
  }
  setTheme(st.theme === "night"); // light by default; the moon button switches
  $("#theme").onclick = () => { st.theme = night() ? "day" : "night"; save(); setTheme(st.theme === "night"); paintWords(); if (location.hash === "#tools") drawWheel(); };
  $("#lang").onclick = () => { st.lang = st.lang === "es" ? "en" : "es"; save(); paintWords(); route(); };
  $("#plan").onclick = $("#footPro").onclick = (e) => { e.preventDefault(); proModal(); };

  function route() {
    const v = (location.hash || "#crate").slice(1).split("/")[0];
    const id = ["crate", "oracle", "booth", "journal", "tools"].includes(v) ? v : "crate";
    $$(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + id));
    $$("#nav button").forEach((b) => { const on = b.dataset.v === (id === "journal" ? "oracle" : id); b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); }); document.documentElement.dataset.view = id;
    if (route.was !== id) { if (route.was) stopListen(); route.was = id; scrollTo(0, 0); }
    ({ crate: renderCrate, oracle: renderOracle, booth: renderBooth, journal: renderJournal, tools: renderTools })[id]();
  }
  $$("#nav button[data-v]").forEach((b) => b.onclick = () => { if (location.hash === "#" + b.dataset.v) scrollTo({ top: 0, behavior: "smooth" }); location.hash = b.dataset.v; });
  $$(".seg [data-to]").forEach((b) => b.onclick = () => { location.hash = b.dataset.to; });
  $$(".mlist [data-do]").forEach((b) => b.onclick = () => $("#" + b.dataset.do).click());
  addEventListener("hashchange", route);

  function modal(html, onOpen) { stopCamSafe(); $("#modal").classList.remove("full"); $("#mbody").innerHTML = html; $("#modal").hidden = false; onOpen && onOpen($("#mbody")); }
  const closeModal = () => { $("#modal").hidden = true; const secretField = $("#dgT"); if (secretField) secretField.value = ""; stopListen(); stopCamSafe(); };
  if (window.visualViewport) { const vv = window.visualViewport, kb = () => { const h = Math.max(0, Math.round(innerHeight - vv.height * vv.scale - vv.offsetTop)); document.documentElement.style.setProperty("--kb", (h > 80 ? h : 0) + "px"); document.documentElement.classList.toggle("kbOn", h > 80); }; vv.addEventListener("resize", kb); vv.addEventListener("scroll", kb); }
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
    
    const em = $("#emark"); if (em && !em.firstChild) em.innerHTML = `<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${IC.o}"/>${stripe(1024)}<g transform="translate(512 512) scale(1.08) translate(-472 -512)">${markSvg(true)}</g></svg>`;
    const fm = $("#fmark"); if (fm && !fm.firstChild) fm.innerHTML = `<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="${IC.o}"/>${stripe(1024)}<g transform="translate(512 512) scale(1.08) translate(-472 -512)">${markSvg(false)}</g></svg>`;
  }
  // section heads carry their catalogue code, like the sleeve
  $$(".sh").forEach((h) => { const n = $(".n", h); if (n && !$(".code", h)) $(".jp", h)?.insertAdjacentHTML("afterend", `<span class="code">PSL·SEL—${n.textContent.trim()}</span>`); });
  // ------------------------------------------------------------ crate
  /** your own photos live apart from the crate, in the phone's database: they never take the room your records need, and no cover from outside ever replaces them */
  const pics = { mem: new Map(), db: null,
    open() { return (this.db ||= new Promise((ok, no) => { const q = indexedDB.open("polaris-selector", 1); q.onupgradeneeded = () => q.result.createObjectStore("pics", { keyPath: "id" }); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error || new Error("db")); })); },
    async run(mode, fn) { const d = await this.open(); return new Promise((ok, no) => { const x = d.transaction("pics", mode, { durability: "strict" }), q = fn(x.objectStore("pics")); x.oncomplete = () => ok(q && q.result); x.onerror = x.onabort = () => no(x.error || new Error("db")); }); },
    /** two places: this database and, in the app, a file of the phone's (the web view's storage can be emptied, that one can't). `nat` says the file has THIS photo: until it confirms, the change stays pending and is tried again, and the last good file is left alone */
    async put(id, data) {
      const at = Date.now() + Math.random(), p = box.plug(), nat = !!(p && p.picSave), ok = await this.run("readwrite", (o) => o.put({ id, data, at, nat: !nat })).then(() => true, () => false); if (ok) this.mem.set(id, data); if (!nat) return ok;
      const filed = await p.picSave({ id, data }).then(() => true, () => false); if (filed) { this.mem.set(id, data); this.only(id, !ok); if (ok) await this.filed(id, at); } else { clearTimeout(this.tm); this.tm = setTimeout(() => this.back().catch(() => 0), 30000); } return ok || filed; },
    /** the other way round: only the file has the new one, and what the database kept is an older photo */
    only(id, yes) { try { const k = "polaris-selector-picfile", l = new Set(JSON.parse(localStorage.getItem(k) || "[]")); if (id) { yes ? l.add(id) : l.delete(id); localStorage.setItem(k, JSON.stringify([...l])); } return l; } catch { return new Set(); } },
    /** the file has it: written down only if the photo is still that one */
    filed(id, at) { return this.run("readwrite", (o) => { const q = o.get(id); q.onsuccess = () => { if (q.result && q.result.at === at) o.put({ ...q.result, nat: true }); }; }).catch(() => 0); },
    async back() { const p = box.plug(); if (!p || !p.picList) return; const l = (await p.picList().catch(() => null) || {}).ids || [], want = new Set(st.records.map((r) => r.id)), here = await this.run("readonly", (o) => o.getAll()).catch(() => []), newer = this.only(), own = new Set(here.map((x) => x.id).filter((id) => !newer.has(id)));
      for (const x of here) if (want.has(x.id) && own.has(x.id) && (!x.nat || !l.includes(x.id)) && await p.picSave({ id: x.id, data: x.data }).then(() => true, () => false)) await this.filed(x.id, x.at); // what this database has is the newest: the file catches up
      for (const id of l) if (want.has(id) && !own.has(id) && !this.mem.has(id)) { const d = (await p.picLoad({ id }).catch(() => null) || {}).data; if (/^data:image\//.test(d || "") && !this.mem.has(id)) { this.mem.set(id, d); this.run("readwrite", (o) => o.put({ id, data: d, at: Date.now(), nat: true })).then(() => this.only(id, false), () => 0); recolour((r) => r.id === id); } } },
    async load() { try { const l = await this.run("readonly", (o) => o.getAll()), newer = this.only(); for (const x of l) if (!this.mem.has(x.id) && !newer.has(x.id)) this.mem.set(x.id, x.data); return l; } catch { return []; } } };
  const isWeb = (u) => /^https?:/.test(u || ""), photoOf = (r) => r._pic || pics.mem.get(r.id) || r.ph || (/^data:/.test(r.cover || "") ? r.cover : "");
  /** a cover that didn't load is asked again later, each time a little later; meanwhile your photo or the drawn sleeve is there */
  const badImg = new Map(), resting1 = (u) => { const b = badImg.get(u); return !!b && b.until > Date.now(); };
  const coverSrc = (r) => { const own = photoOf(r); return own && (r.mine || !isWeb(r.cover) || resting1(r.cover)) ? own : isWeb(r.cover) && !resting1(r.cover) ? r.cover : ""; };
  const sleeve = (r) => `<div class="lbl"><b>${esc(r.title || "")}</b><span>${esc(r.artist || "")}</span></div>`;
  const tint = (r) => { let h = 0; for (const c of (r.artist || "") + (r.title || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 6; };
  const coverHtml = (r, cls = "cover") => { const u = coverSrc(r); return `<div class="${cls} t${tint(r)}" data-cv="${esc(r.id || "")}">${sleeve(r)}${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : ""}</div>`; };
  const recolour = (test) => $$("[data-cv]").forEach((el) => { const r = st.records.find((x) => x.id === el.dataset.cv); if (!r || !test(r)) return; const u = coverSrc(r), im = $("img", el); if (im && im.getAttribute("src") === u) return; if (im) im.remove(); if (u) el.insertAdjacentHTML("beforeend", `<img src="${esc(u)}" alt="">`); });
  document.addEventListener("error", (e) => { const im = e.target; if (!im || im.tagName !== "IMG") return; const box1 = im.closest("[data-cv]"), u = im.getAttribute("src"); if (!box1) return; if (!isWeb(u)) return im.remove();
    if (!resting1(u)) { const n = (badImg.get(u)?.n || 0) + 1, ms = [8e3, 6e4, 6e5, 36e5][Math.min(n, 4) - 1]; badImg.set(u, { n, until: Date.now() + ms }); if (n < 5) setTimeout(() => recolour((r) => r.cover === u), ms + 50); } // another try, by itself
    const r = st.records.find((x) => x.id === box1.dataset.cv); im.remove(); if (r) recolour((x) => x === r); }, true);
  addEventListener("online", () => { badImg.clear(); recolour(() => true); });
  /** your photo goes with the record. If the database can't keep it, it goes inside the record itself */
  const shrink = (pic, n = 300) => { const c = document.createElement("canvas"); c.width = c.height = n; const m = Math.min(pic.width, pic.height), g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(pic, (pic.width - m) / 2, (pic.height - m) / 2, m, m, 0, 0, n, n); return c.toDataURL("image/jpeg", 0.7); };
  async function keepPhoto(rec, data) { if (!data) return true; if (await pics.put(rec.id, data)) return true; rec.ph = data; if (!st.records.includes(rec) || save()) return true; delete rec.ph; save(); toast(t("picBad")); return false; } // "it's here" is only said when it was written
  pics.load().then((l) => { if (l.length) recolour((r) => pics.mem.has(r.id));
    // photos of records deleted more than a month ago make room, only once both copies of the crate have met
    const meet1 = () => (box.met ? pics.back().catch(() => 0) : setTimeout(meet1, 1500)); setTimeout(meet1, 1200);
    setTimeout(() => { if (!box.met) return; const ids = new Set(st.records.map((r) => r.id)); for (const x of l) if (!ids.has(x.id) && Date.now() - x.at > 30 * 864e5) { pics.mem.delete(x.id); { const p = box.plug(); if (p && p.picDrop) p.picDrop({ id: x.id }).catch(() => 0); } pics.run("readwrite", (o) => o.delete(x.id)).catch(() => 0); } }, 60000); });
  const cvOf = (x) => { const r = st.records.find((z) => z.id === x.rid); return r ? coverSrc(r) : x.cover || ""; };
  const keyChip = (k) => `<button class="tag k" data-key="${esc(k)}" aria-label="${esc(t("keyBtn", k))}">${esc(k)}</button>`;
  const recTags = (r) => {
    const tr = (r.tracks || []).filter((x) => x.bpm || x.key);
    const bpms = tr.map((x) => x.bpm).filter(Boolean), keys = [...new Set(tr.map((x) => x.key).filter(Boolean))].slice(0, 3);
    return `${bpms.length ? `<span class="tag b">${Math.round(Math.min(...bpms))}${Math.max(...bpms) - Math.min(...bpms) > 1 ? "–" + Math.round(Math.max(...bpms)) : ""}</span>` : ""}${keys.map((k) => keyChip(k)).join("")}${(r.tracks || []).some((x) => x.fire) ? `<span class="tag f">✦</span>` : ""}`;
  };
  let crateEye = null, typed = 0, goesWith = "";
  const ALLK = [...Array(12)].flatMap((_, i) => [i + 1 + "A", i + 1 + "B"]), goes = (k) => ALLK.filter((x) => S.keyScore(k, x) >= 90);
  /** what an 8A is, in one sentence, and what goes with it. Opens where you touch the key */
  const NOTE = { C: "Do", "C#": "Do♯", Db: "Re♭", D: "Re", "D#": "Re♯", Eb: "Mi♭", E: "Mi", F: "Fa", "F#": "Fa♯", Gb: "Sol♭", G: "Sol", "G#": "Sol♯", Ab: "La♭", A: "La", "A#": "La♯", Bb: "Si♭", B: "Si" };
  const sung = (k) => { const n = S.keyName(k), min = /m$/.test(n), root = n.replace(/m$/, ""); return t(min ? "kMin" : "kMaj", st.lang === "es" ? NOTE[root] || root : root.replace("#", "♯").replace(/b$/, "♭")); };
  function keySheet(k, rec) {
    if (!/^([1-9]|1[0-2])[AB]$/.test(k)) return; const n = parseInt(k), L = k.slice(-1), wrap = (x) => ((x + 11) % 12) + 1, four = [[k, t("kSame")], [wrap(n - 1) + L, t("kDown")], [wrap(n + 1) + L, t("kUp")], [n + (L === "A" ? "B" : "A"), t("kRel", L === "A")]], has = (x) => st.records.filter((r) => (r.tracks || []).some((z) => z.key === x)).length;
    const ours = goes(k), all = st.records.filter((r) => (r.tracks || []).some((z) => ours.includes(z.key))).length;
    modal(`<div class="ks"><div class="kbig" aria-hidden="true">${k}</div><h2>${sung(k)}</h2><p class="lede">${t("kWhat", k, sung(k))}</p><div class="k4">${four.map(([x, l]) => `<button data-key="${x}"${x === k ? ' class="on" aria-current="true"' : ""}><b>${x}</b><span>${sung(x)}</span><small>${l} · ${has(x)}</small></button>`).join("")}</div><p class="lede">${t("kMix")} ${t("kNote")}</p>
      ${all ? `<button class="btn gold big wide" data-a="see">${t("kSee")} · ${all}</button>` : `<p class="rdn">${t("kNone")}</p>`}<div class="rdf"><button data-a="wheel">${t("kWheel")}</button>${rec ? `<button data-a="back">${t("backRec")}</button>` : ""}</div></div>`, (m) => {
      $$("[data-key]", m).forEach((b) => b.onclick = (e) => { e.stopPropagation(); keySheet(b.dataset.key, rec); }); const on = (a, fn) => { const b = $(`[data-a="${a}"]`, m); if (b) b.onclick = fn; };
      on("see", () => { closeModal(); goesWith = k; $("#filter").value = ""; location.hash = "crate"; renderCrate(); $(".toolbar").scrollIntoView(); }); on("back", () => openRecord(rec)); on("wheel", () => { closeModal(); wheelSel = k; location.hash = "tools"; if (route.was === "tools") drawWheel(); setTimeout(() => $("#wheel").scrollIntoView({ block: "center" }), 80); });
    });
  }
  document.addEventListener("click", (e) => { const b = e.target.closest("button[data-key]"); if (!b || b.closest(".ks")) return; e.stopPropagation(); e.preventDefault(); const rd = b.closest(".rd"); keySheet(b.dataset.key, rd && st.records.find((x) => x.id === rd.dataset.id)); }, true);
  $("#view").onclick = () => { st.view = st.view === "list" ? "covers" : "list"; save(); renderCrate(); };
  function renderCrate() {
    paintIdent();
    // every word has to be there, in any order, with or without accents
    const f = fold($("#filter").value || "").split(/\s+/).filter(Boolean), sort = $("#sort").value;
    let list = st.records.filter((r) => { if (!f.length) return true; const h = fold([r.artist, r.title, r.label, r.catno, r.genre, r.year, ...(r.tracks || []).flatMap((x) => [x.title, x.key, x.bpm && Math.round(x.bpm)])].join(" ")); return f.every((w) => h.includes(w)); });
    if (goesWith) list = list.filter((r) => (r.tracks || []).some((x) => goes(goesWith).includes(x.key)));
    list = list.sort(sort === "artist" ? (a, b) => (a.artist || "").localeCompare(b.artist || "") : sort === "bpm" ? (a, b) => avgBpm(a) - avgBpm(b) : (a, b) => (b.added || 0) - (a.added || 0));
    // a big collection goes on screen in pages, as you scroll: thousands of sleeves at once freeze a phone
    const bar = $("#keyBar"); bar.hidden = !goesWith; if (goesWith) { bar.innerHTML = `<span role="status">${t("kBar", goesWith, list.length)}</span><button>${t("kOff")}</button>`; $("button", bar).onclick = () => { goesWith = ""; renderCrate(); }; }
    const asList = st.view === "list"; $("#crateGrid").classList.toggle("aslist", asList); $("#view").textContent = t(asList ? "viewC" : "viewL");
    const grid = $("#crateGrid"), page = (from, n) => list.slice(from, from + n).map((r, i) => `<div class="card" data-id="${r.id}" style="animation-delay:${Math.min(i, 20) * 25}ms"><button class="cardb">${coverHtml(r)}<span class="meta"><b>${esc(r.title)}</b><small>${esc(r.artist)}</small></span></button><div class="tags">${recTags(r)}</div></div>`).join("");
    let shown = Math.max(60, renderCrate.f === f.join(" ") + sort ? Math.min(renderCrate.shown || 0, 600) : 0); renderCrate.f = f.join(" ") + sort; renderCrate.shown = shown; clearTimeout(typed);
    grid.innerHTML = page(0, shown) || ((f.length || goesWith) && st.records.length ? `<p class="nothing">${t("noMatch")}</p>` : "");
    grid.onclick = (e) => { if (e.target.closest(".tags")) return; const c = e.target.closest(".card"), r = c && st.records.find((x) => x.id === c.dataset.id); if (r) openRecord(r); };
    crateEye?.disconnect(); if (list.length > shown) {
      const end = document.createElement("i"); end.className = "more"; grid.after(end); $$("i.more").forEach((x) => x !== end && x.remove());
      crateEye = new IntersectionObserver((l) => { if (!l.some((x) => x.isIntersecting)) return; grid.insertAdjacentHTML("beforeend", page(shown, 60)); shown += 60; renderCrate.shown = shown; crateEye.unobserve(end); if (shown < list.length) crateEye.observe(end); else end.remove(); }, { rootMargin: "1200px" }); crateEye.observe(end);
    } else $$("i.more").forEach((x) => x.remove());
    $("#crateEmpty").style.display = st.records.length ? "none" : ""; $("#v-crate").classList.toggle("has", !!st.records.length);
    $("#crateMeter").innerHTML = full() ? `<b>${st.records.length}</b> ${st.lang === "es" ? "discos" : "records"}` : `<b>${st.records.length}</b>${ownCount() < st.records.length ? "" : " / " + FREE.records}`;
  }
  const avgBpm = (r) => { const b = (r.tracks || []).map((x) => x.bpm).filter(Boolean); return b.length ? b.reduce((a, c) => a + c, 0) / b.length : 999; };
  $("#filter").oninput = () => { clearTimeout(typed); typed = setTimeout(renderCrate, st.records.length > 300 ? 160 : 0); }; $("#sort").onchange = renderCrate;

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
    return st.records.filter((r) => { const h = fold([r.artist, r.title, r.label, r.catno, r.catno && RD.catKey(r.catno), r.year, (r.tracks || []).map((x) => x.title).join(" ")].join(" ")); return words.every((w) => h.includes(w)); }).slice(0, 6);
  }
  const mbArtist = (x) => (x["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join("");
  const fromMB = (x) => ({ src: "mb", id: x.id, title: x.title || "", artist: mbArtist(x), year: (x.date || "").slice(0, 4), label: ((x["label-info"] || [])[0] || {}).label?.name || "",
    fmt: (x.media || []).map((m) => m.format).filter(Boolean).join("+"), mbScore: x.score, official: x.status === "Official", album: ((x["release-group"] || {})["primary-type"] || "") === "Album" && !((x["release-group"] || {})["secondary-types"] || []).length, rg: (x["release-group"] || {}).id, thumb: `https://coverartarchive.org/release/${x.id}/front-250`, codes: x.barcode ? [V.canon(x.barcode)] : [] });
  /** "Computer World = コンピューター・ワールド": the same name twice; the first one is enough */
  const oneName = (z) => { const p = z.split(" = "); return p.length > 1 && /[A-Za-z]/.test(p[0]) ? p[0].trim() : z; };
  const fromDG = (x) => { const full = String(x.title || ""), by = x.artist && full.startsWith(x.artist + " - ") ? x.artist : "", parts = (by ? full.slice(by.length + 3) : full).split(" - ").map(oneName), artist = by ? dgName(oneName(by)) : parts.length > 1 ? dgName(parts.shift()) : ""; // the catalogue says who signs it: a name can have a dash of its own
    return { src: "dg", id: x.id, title: parts.join(" - "), artist, year: x.year ? String(x.year) : "", label: dgName((x.label || [])[0] || ""), fmt: [...new Set(x.format || [])].slice(0, 3).join(" · "),
      thumb: x.thumb || x.cover_image || "", cover: x.cover_image || x.thumb || "", codes: (x.some ? [] : x.barcode || []).map((b) => V.canon(b)).filter((b) => b.length >= 8 && b.length <= 13), styles: x.style || [], genres: x.genre || [],
      catno: x.catno && x.catno !== "none" ? x.catno : "", master: x.master_id || 0, country: x.country || "", ...(!x.master_id && x.n > 1 ? { mixed: true } : {}), n: !x.master_id && x.n > 1 ? 1 : x.n || 0, /* no album number: it is its own record, whatever the group says */ /* 0: nobody said how many pressings there are */ fit: x.fit, some: !!x.some }; };
  const isVinyl = (c) => /vinyl|\blp\b|12"|10"|7"/i.test(c.fmt);
  const hasToken = () => !!dgAuth() || srv.discogs;
  const dgSearch = (qs) => hasToken() ? dgGet(`${DG}/database/search?${qs}&type=release&per_page=12`).then((j) => (j.results || []).map(fromDG)).catch(() => []) : Promise.resolve([]);
  const tidy = (list) => { const seen = new Set(); return list.filter((c) => { const k = c.src + c.id; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => isVinyl(b) - isVinyl(a)); };
  /** a barcode online: Discogs (knows most vinyl) and MusicBrainz at the same time, only exact matches */
  const within = (p, ms, dflt) => Promise.race([p, new Promise((ok) => setTimeout(() => ok(dflt), ms))]);
  async function codeOnline(code) {
    // each archive has three ways to end: it answered, it failed, or it took too long. Only an answer can say "it isn't there"
    const vs = V.variants(code), said = (p, ms) => within(p.then((l) => ({ l, ok: true }), (e) => ({ l: [], ok: false, e })), ms, { l: [], ok: false });
    const one = (v) => (hasToken() ? dgGet(`${DG}/database/search?barcode=${encodeURIComponent(v)}&type=release&per_page=12`).then((j) => (j.results || []).map(fromDG)) : Promise.reject(new Error("net")));
    const dgP = said(one(vs[0]).then((l) => (l.length || !vs[1] ? l : one(vs[1]))), 8000);
    const mbP = said(mb(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(vs.map((v) => "barcode:" + v).join(" OR "))}&fmt=json&limit=10`, 2).then((j) => (j.releases || []).map(fromMB)), 5000);
    // Discogs answers for almost every vinyl: when it does, MusicBrainz gets a moment, never the whole wait
    const dg = await dgP, mbr = await within(mbP, dg.l.length ? 900 : 5000, { l: [], ok: false });
    const l = tidy([...dg.l.filter((c) => !c.codes.length || c.codes.includes(code)), ...mbr.l.filter((c) => c.codes.includes(code))]);
    if (!l.length && !dg.ok) throw new Error(dg.e && dg.e.message === "busy" ? "busy" : "net"); // the vinyl catalogue didn't answer: nobody can say the record doesn't exist
    return l;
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
  const sameRec = (a, b) => { const x = RD.squash(a.title), y = RD.squash(b.title), m = RD.squash(a.artist), n = RD.squash(b.artist); return (x === y || x.length > 5 && y.length > 5 && (x.startsWith(y) || y.startsWith(x))) && (m.includes(n) || n.includes(m)); };
  const lendCovers = (list, from) => { for (const c of list) if (!c.thumb) { const o = from.find((z) => z.thumb && sameRec(c, z)); if (o) c.thumb = c.cover = o.thumb; } return list; };
  /** records without a cover look for one in the open cover archive, slowly. What isn't there today is asked again another day: never "no cover, for ever" */
  let coverBusy = false; const DAY = 864e5;
  const mbUrl = (kind, id, inc) => mb(`https://musicbrainz.org/ws/2/url?resource=${encodeURIComponent(`https://www.discogs.com/${kind}/${id}`)}&inc=${inc}&fmt=json`, 2).catch((e) => { if (/404/.test(e.message)) return {}; throw e; });
  async function findCovers() {
    if (coverBusy || !navigator.onLine) return; coverBusy = true;
    try {
      for (;;) {
        const now = Date.now(), r = st.records.find((x) => !x.demo && !isWeb(x.cover) && (x.cvAt || 0) < now && x.title && x.artist); if (!r) break;
        // a photo that lived in the cover's place moves to its own, and only then may a cover come in
        if (/^data:/.test(r.cover || "") && !pics.mem.has(r.id) && !(await pics.put(r.id, r.cover))) { r.cvAt = now + 30 * DAY; save(); continue; }
        const q = (z) => z.replace(/["\\]/g, " "), id0 = r.discogsId; let ok = "", kind = "album", rel = "";
        const nap = () => new Promise((n) => setTimeout(n, 1300)), tryIt = async (u, k) => { if (!ok && await imgLoad(u).then(() => true, () => false)) { ok = u; kind = k; } };
        try {
          if (r.discogsId && !r.dgAny) { rel = (((await mbUrl("release", r.discogsId, "release-rels")).relations || []).map((x) => (x.release || {}).id).filter(Boolean))[0] || ""; await nap(); if (rel) await tryIt(`https://coverartarchive.org/release/${rel}/front-500`, "press"); }
          if (!ok && r.master) { const g = (((await mbUrl("master", r.master, "release-group-rels")).relations || []).map((x) => (x.release_group || x["release-group"] || {}).id).filter(Boolean))[0]; await nap(); if (g) await tryIt(`https://coverartarchive.org/release-group/${g}/front-500`, "album"); }
          if (!ok) { const j = await mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(`artist:"${q(r.artist)}" AND releasegroup:"${q(r.title)}"`)}&fmt=json&limit=6`, 2); for (const g of (j["release-groups"] || []).map(fromRG).filter((g) => sameRec(r, g)).slice(0, 2)) await tryIt(g.thumb, "album"); await nap(); }
          if (rel) { await detailMB(r, rel); await nap(); }
        } catch { return void setTimeout(findCovers, 90000); }
        if (!st.records.includes(r) || r.discogsId !== id0) continue; // deleted, or another pressing was chosen meanwhile
        delete r.noCover; if (ok) { r.cover = ok; r.cvk = kind; delete r.cvAt; delete r.cvN; } else { r.cvN = (r.cvN || 0) + 1; r.cvAt = Date.now() + [1, 3, 10, 30][Math.min(r.cvN, 4) - 1] * DAY; }
        save(); recolour((x) => x === r); freshen(r);
      }
    } finally { coverBusy = false; learnCovers(); }
  }
  /** what the open encyclopaedia says of that exact pressing (someone linked both pages): format, discs and times. Only what is empty is filled */
  async function detailMB(r, rel) {
    if (r.mbRel === rel) return; const id0 = r.discogsId, j = await mb(`https://musicbrainz.org/ws/2/release/${rel}?inc=recordings+labels&fmt=json`, 2); if (r.discogsId !== id0) return; r.mbRel = rel;
    const md = j.media || [], f = [...new Set(md.map((x) => x.format).filter(Boolean))]; if (!f.length || !f.every((x) => /vinyl/i.test(x))) return; r.fmt ||= f.join(" + "); r.discs ||= md.length; if (!r.barcode && j.barcode) r.barcode = j.barcode;
    const l = md.flatMap((x) => x.tracks || []); for (const x of r.tracks || []) if (!x.len) { const m = l.filter((y) => fold(y.title) === fold(x.title)); if (m.length === 1 && m[0].length) x.len = Math.round(m[0].length / 1000); }
  }
  /** the forgiving search of the Polaris catalogue: any words, any order, misspelt or misread */
  const findCache = new Map();
  function findOnline(q) {
    const k = fold(q).replace(/\s+/g, " ").trim(); if (!k) return Promise.resolve([]);
    if (!findCache.has(k)) { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000);
      findCache.set(k, fetch(`${API}/f?q=${encodeURIComponent(q.slice(0, 90))}`, { signal: ctl.signal }).then((r) => { if (!r.ok) throw new Error(r.status === 429 ? "busy" : "net"); return r.json(); }).then((j) => Object.assign((j.results || []).map(fromDG), { more: j.more || 0 })).finally(() => clearTimeout(tm)).catch((e) => { findCache.delete(k); throw e; })); if (findCache.size > 200) findCache.delete(findCache.keys().next().value); }
    return findCache.get(k).then((l) => Object.assign(l.map((c) => ({ ...c })), { more: l.more }));
  }
  const pressings = (id) => fetch(`${API}/e/${id}`).then((r) => (r.ok ? r.json() : { results: [] })).then((j) => (j.results || []).filter((x, i, l) => x.master_id || l.length < 2 || x.id === +id).map(fromDG)); // without an album number they aren't pressings of the same record
  /** a Discogs link (or r123, m123, [r=123]) pasted in any search box, however it was copied: what it points to, its number and the words it carries */
  function dgLink(q) {
    const x = String(q).trim(), tag = x.match(/^\[?([rm])=?(\d{2,9})\]?$/i); if (tag) return { kind: /r/i.test(tag[1]) ? "release" : "master", id: +tag[2], words: "" };
    const at = x.search(/(?:[a-z]+\.)*discogs\.(?:com|app\.link)\//i); if (at < 0) return null;
    const url = x.slice(at).split(/[\s<>"]/)[0], path = url.split(/[?#]/)[0].split("/").slice(1).filter(Boolean), said = x.slice(0, at).replace(/https?:\/\/$/i, "").trim();
    const plain = (z) => { z = String(z || "").replace(/(?:%[0-9a-f]?)$/i, ""); for (let i = 0; i < 4; i++) { try { return decodeURIComponent(z).replace(/[-+_]+/g, " ").trim(); } catch { z = z.replace(/%[0-9a-f]{2}$/i, ""); } } return ""; };
    if (path[0] && /^[a-z]{2}(?:[_-][a-z]{2})?$/i.test(path[0])) path.shift(); // the site's language
    const words = (z) => (z && !/^(sell|buy|stats|marketplace|shop)$/i.test(z) ? plain(z) : "") || (said.length < 120 ? said.replace(/^(check out|mira|look at)\s+/i, "").replace(/\s+(on|en)\s+discogs[:.]?$/i, "") : "");
    const k = path.findIndex((z) => /^(release|master)$/i.test(z)), id = k < 0 ? null : (path[k + 1] === "stats" ? path[k + 2] : path[k + 1] || "").match(/^(\d{1,9})(?:-(.*))?$/), par = url.match(/[?&](release|master)_id=(\d{1,9})/i);
    if (id) return { kind: path[k].toLowerCase(), id: +id[1], words: words(id[2] || (k ? path[k - 1] : "")) };
    if (par) return { kind: par[1].toLowerCase(), id: +par[2], words: "" };
    return { kind: /app\.link\//i.test(url) ? "short" : /^(sell|buy|shop)$/i.test(path[0] || "") ? "item" : "other", id: 0, words: "" };
  }
  const dgUrl = (l) => `https://www.discogs.com/${l.kind}/${l.id}`, asLink = (l, later) => ({ src: "ph", id: uid(), title: l.words || `Discogs ${l.kind[0]}${l.id}`, artist: "", year: "", label: "", catno: "", fmt: "", thumb: "", codes: [], asIs: true, link: l, later: !!later });
  /** a record we only know by its link: nothing is made up, the link stays with it and the rest is filled in later, by the catalogue or by hand */
  function addByLink(c, extra = {}) {
    const l = c.link, have = l.kind === "release" && st.records.find((r) => r.discogsId === l.id); if (have) { toast(t("haveIt")); return have; } if (!canAddRecord()) return null;
    const rec = { id: uid(), artist: "", title: c.title, ttlTmp: 1, label: "", year: "", genre: "", cover: "", tracks: [], dgUrl: dgUrl(l), how: "link", added: Date.now(), ...(l.kind === "release" ? { discogsId: l.id, ...(c.later ? { dgPending: true } : { dgGone: 1 }) } : { master: l.id }), ...extra };
    if (!keep(rec)) return null; renderCrate(); if (c.later) dgFill(); return rec;
  }
  /** that exact pressing, or that album. When our catalogue doesn't have it, the words of the link still look for it, and the answer says so */
  async function linkOnline(l) {
    if (!l.id) throw new Error(l.kind === "item" ? "lnkItem" : l.kind === "short" ? "lnkShort" : "lnkOther");
    const get = (u) => fetch(API + u).then((r) => { if (r.ok) return r.json(); if (r.status === 404) return null; throw new Error(r.status === 429 ? "busy" : "net"); });
    const near = l.words ? findOnline(l.words).catch(() => []) : Promise.resolve([]);
    if (l.kind === "release") {
      let j = await get(`/r/${l.id}`); if (!j || loose(j)) { const d = await within(dgOne(l.id).catch(() => null), 7000, null), kind = d && (d.formats || []).some((f) => /vinyl|shellac|acetate|lathe/i.test(f.name)); if (d && (j || kind)) j = { ...d, n: 1, master_id: d.master_id || 0 }; else if (j) { const by = (j.artists[0] || {}).name || "", w = l.words && RD.squash(l.words).startsWith(RD.squash(by)) ? l.words.slice(by.length).replace(/^[\s-]+/, "") : l.words; j = { ...j, title: w || j.title, n: 1 }; } }
      const lab = (j && j.labels && j.labels[0]) || {};
      if (j) return [{ link: l, ...fromDG({ id: j.id, master_id: j.master_id, n: j.n, artist: (j.artists[0] || {}).name || "", title: `${(j.artists[0] || {}).name || ""} - ${j.title}`, year: j.year, country: j.country, label: [lab.name || ""], catno: lab.catno, format: ["Vinyl"], style: j.styles }), exact: true }];
    } else {
      const m = await get(`/m/${l.id}`).catch(() => null), hit = m && (m.results || []).map(fromDG)[0] || (await near).find((c) => c.master === l.id);
      if (hit) return [{ ...hit, link: l, some: true, catno: "", label: "", country: "", exact: true }]; // an album link doesn't say which pressing, even if we only know one
    }
    const list = (await near).filter((c) => (c.fit || 0) >= 60).slice(0, 5);
    return Object.assign([...list, asLink(l)], { note: list.length ? "lnkNear" : "lnkNew" });
  }
  const linkCover = (c) => mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(`artist:(${c.artist.replace(/[^\p{L}\p{N}]+/gu, " ")}) AND releasegroup:(${c.title.replace(/[^\p{L}\p{N}]+/gu, " ")})`)}&fmt=json&limit=6`, 1).then((j) => lendCovers([c], (j["release-groups"] || []).map(fromRG)));
  async function textOnline(q, fromCover) {
    const link = dgLink(q); if (link) { const l = await linkOnline(link); if (l[0].exact && !l[0].thumb) await within(linkCover(l[0]).catch(() => 0), 1300, 0); return l; }
    const clean = q.replace(/[+\-&|!(){}[\]^"~*?:\\/]/g, " ").replace(/\s+/g, " ").trim();
    const query = fromCover ? `releasegroup:(${clean}) OR artist:(${clean})` : `(artist:(${clean}) AND releasegroup:(${clean})) OR (${clean})`;
    const mbP = mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(query)}&fmt=json&limit=50`, 2).then((j) => (j["release-groups"] || []).map(fromRG)).catch(() => []);
    let err = null; const dg = await findOnline(q).catch((e) => { err = e; return dgSearch(`q=${encodeURIComponent(clean)}`); });
    if (!dg.length) { const l = rankCands(await mbP, clean); if (!l.length && err) throw err; return l; }
    const more = await within(mbP, 1300, []); lendCovers(dg, more);
    // an album our catalogue files under another title ("Die Mensch-Maschine"): when MusicBrainz knows it by exactly these words, it goes in too
    const w = RD.words(clean).filter((x) => x.length > 1 && !RD.STOP.has(x)), all = (c) => { const h = new Set(RD.words(c.artist + " " + c.title)); return w.length > 1 && w.every((x) => h.has(x)); };
    if (dg.more && dg.length < 14) return dg; const extra = rankCands(more.filter((c) => all(c) && (c.pressings || 0) >= 5 && !dg.some((d) => sameRec(d, c))), clean).slice(0, 3); if (!extra.length) return dg;
    const at = dg.findIndex((d) => (d.fit || 0) < 100 || d.n < 10); dg.splice(at < 0 ? dg.length : at, 0, ...extra); return dg.slice(0, 14);
  }
  function showLocal(list, out) {
    if (!list.length) return;
    out.insertAdjacentHTML("afterbegin", `<p class="mono found-h">${t("inCrate")}</p>` + list.map((r) => `<div class="res mine" data-id="${r.id}">${coverHtml(r, "ph cov")}<div><b>${esc(r.title)}</b><small>${esc([r.artist, r.year, r.label].filter(Boolean).join(" · "))}</small></div><span class="pct"><b>✓</b>${t("mine")}</span></div>`).join("") + `<p class="mono found-h">${t("online")}</p>`);
    $$(".res.mine", out).forEach((el) => el.onclick = () => { const r = st.records.find((x) => x.id === el.dataset.id); if (r) { closeModal(); openRecord(r); } });
  }
  /** in the crate only if it was really saved */
  const keep = (rec) => { st.records.push(rec); if (save()) return true; st.records = st.records.filter((x) => x !== rec); return false; };
  /** is it in the crate already? The open archive knows albums by a group number, whichever pressing went in */
  const ownOf = (c) => st.records.find((r) => c.link && c.asIs ? c.link.kind === "release" && r.discogsId === c.link.id : c.src === "dg" ? r.discogsId === c.id : c.src === "mb" ? r.mbid === c.id || !!(c.rg && r.rg === c.rg) : false);
  /** which pressing? Certain only when it was chosen, came in an exact link, or there is no other. A barcode can be shared. What isn't certain is neither shown as a fact nor written down */
  const howOf = (c) => (c.link && c.exact && !c.some ? "link" : c.picked ? "pick" : c.n === 1 ? "only" : "");
  const edSure = (c) => !c.some && (c.src !== "dg" || c.n === 1 || !!c.exact || !!c.picked), edNo = (c) => (edSure(c) || c.numRead ? c.catno : "");
  /** add a found record to the crate (or open it if it's already there) */
  async function addCand(c, extra = {}, quiet = false) {
    const have = ownOf(c); if (have) { if (have.dgAny && c.src === "dg" && edSure(c) && !c.some) { if (!setEdition(have, c)) return null; return have; } toast(t("haveIt")); return have; } // it was there without its pressing: now it's known
    if (!canAddRecord()) return null;
    if (c.src === "mb") { const v = c.rg && !c.fmt.match(/vinyl/i) ? await within(mb(`https://musicbrainz.org/ws/2/release/?query=${encodeURIComponent(`rgid:${c.rg} AND format:(vinyl OR "12\\" vinyl" OR "7\\" vinyl" OR "10\\" vinyl")`)}&fmt=json&limit=25`, 1).then((j) => (j.releases || []).sort((a, b) => (b.status === "Official") - (a.status === "Official") || String(a.date || "9").localeCompare(String(b.date || "9")))[0]).catch(() => null), 4000, null) : null; const e2 = c.rg ? { ...extra, rg: c.rg, dgAny: true } : extra; return addFromMB(v ? v.id : c.id, e2, quiet); }
    if (c.src === "ph" && !c.link) { const rec = { id: uid(), artist: c.artist || "", title: c.title, label: c.label || "", year: c.year || "", genre: "", cover: c.cover || "", tracks: [], added: Date.now(), ...extra }; if (!keep(rec)) return null; renderCrate(); setTimeout(findCovers, 800); return rec; }
    if (c.asIs && c.link) return addByLink(c, extra);
    const sure = edSure(c); extra = { ...(c.master ? { master: c.master } : {}), ...(sure && howOf(c) ? { how: howOf(c) } : {}), ...(c.link && !c.some ? { dgUrl: dgUrl(c.link) } : {}), ...extra };
    const rec = dgRecord({ id: c.id, title: c.title, artists: [{ name: c.artist }], year: c.year, country: sure ? c.country : "", labels: [{ name: c.label, catno: edNo(c) }], cover_image: c.cover, styles: c.styles, genres: c.genres }, sure ? extra : { ...extra, dgAny: true }); // dgAny: the album is certain, the pressing isn't
    if (!keep(rec)) return null; if (!quiet) told(t("added")); renderCrate(); dgFill(); learnCovers(); setTimeout(findCovers, 800); return rec;
  }

  /** what was copied: the phone's own clipboard in the app, the browser's elsewhere */
  const clip = async () => { const p = PV(); if (p && p.clipRead) { const r = await p.clipRead().catch(() => null); if (r) return r.text || ""; } return navigator.clipboard?.readText ? navigator.clipboard.readText().catch(() => "") : ""; };

  // ------------------------------------------------------------ the trip to Discogs and back: what you were looking for stays written down, even if the phone closes the app
  const TRIP = "polaris-selector-trip", trip = { get() { try { const x = JSON.parse(localStorage.getItem(TRIP)); return x && Date.now() - x.at < DAY ? x : null; } catch { return null; } },
    set(x) { try { localStorage.setItem(TRIP, JSON.stringify({ ...x, at: Date.now() })); } catch { try { localStorage.setItem(TRIP, JSON.stringify({ ...x, pic: "", at: Date.now() })); } catch {} } }, end() { try { localStorage.removeItem(TRIP); } catch {} } };
  /** in the app Discogs opens inside, with our button under it: one touch and the record is in. Elsewhere, the three steps */
  const webIn = () => !!(pvWeb && pvPlugin && pvPlugin.discogs);
  const dgSteps = (go) => webIn() ? `<section class="dgx one"><button type="button" class="btn act big wide" data-a="web">${t("webGo")}</button><p class="dgm" role="status">${t("webSay")}</p><button type="button" class="lk" data-a="paste">${t("webHave")}</button></section>` : dgThree(go);
  /** Discogs inside the app. What comes back is only the address of the record the person chose */
  async function webAdd(o, image = "") {
    const x = o.keep ? o.keep() : {}, W = { add: t(o.rec ? "useEd" : "addCrate"), idle: t(image ? "lensIdle" : "webIdle"), pick: t("webPick"), ready: t("webReady"), fail: t("webFail"), close: t("close"), back: t("back1"), reload: t("reload1") };
    trip.set({ q: o.q(), ...x }); let z = null; try { z = await pvPlugin.discogs({ q: String(o.q() || "").slice(0, 160), words: W, ...(image ? { image } : {}) }); } catch { z = null; } if (!z || !z.link) return void trip.end();
    const l = dgLink(z.link); if (!l || l.kind !== "release" || !l.id) return void (trip.end(), toast(t("lnkOther")));
    webSave(o.rec, l, x, z.link);
  }
  /** saves what was chosen. The draft (your photo, the words, the link) is only let go when everything is written; if something fails it stays, with a button to try again */
  async function webSave(rec, l, x, link) {
    const had = st.records.find((r) => r !== rec && r.discogsId === l.id && !r.dgAny); if (had && !rec) { trip.end(); missGot(had); closeModal(); toast(t("haveIt")); return openRecord(had); }
    modal(`<div class="lnk"><div class="lookw"><span></span>${t("webSaving")}</div></div>`); const el = $("#mbody .lnk"); let list = null; try { const ask = linkOnline(l); ask.catch(() => 0); list = await within(ask, 9000, null); } catch { list = null; }
    const c = (list && (list.find((y) => y.exact) || list.find((y) => y.asIs))) || asLink(l, true); if (!el.isConnected) return; // closed meanwhile
    const stuck = (msg, go) => { trip.set({ ...x, q: x.q || l.words, link, seen: 1 }); el.innerHTML = `${x.pic ? `<div class="sone"><div class="scov"><img src="${esc(x.pic)}" alt=""></div><div><b>${esc(l.words || c.title)}</b><small>${t(msg)}</small></div></div>` : `<p class="skick">${t(msg)}</p>`}<button class="btn act big wide" data-a="again">${t("again1")}</button>`; $('[data-a="again"]', el).onclick = go; };
    const redo = () => webSave(rec, l, x, link);
    if (rec) { if (!sameRec(rec, c) && !c.asIs && !rec.ttlTmp && !(c.master && c.master === rec.master)) return linkCard(el, link, {}, rec); if (!setEdition(rec, c)) return stuck("webNoSave", redo); trip.end(); closeModal(); told(t("edSet")); return openRecord(rec); }
    if (c.master && st.records.some((r) => r.dgAny && (r.master === c.master || sameRec(r, c)))) return linkCard(el, link, x); // the album is in, its pressing wasn't confirmed: one question
    let r = null; try { const extra = { id: uid(), ...(x.code ? { barcode: x.code, codeSeen: 1 } : {}) }; if (x.pic) await pics.put(extra.id, x.pic); r = c.asIs ? addByLink(c, extra) : await addCand(c, extra, true); } catch { r = null; }
    if (!r) { if (el.isConnected) stuck("webNoSave", redo); return; } // at the free limit the plans are on screen instead
    const photo = async () => { if (x.pic && !photoOf(r) && !(await keepPhoto(r, x.pic))) return stuck("webNoPic", photo); trip.end(); missGot(r); closeModal(); told(t("added")); renderCrate(); openRecord(r); }; await photo();
  }
  const dgThree = (go) => `<section class="dgx${go ? " rdy" : ""}"><b class="dgh">${t(go ? "dgxBack" : "dgxH")}</b><div class="dgs"><i>1</i><button type="button" data-a="dg">${t("dgx1")} ↗</button></div><div class="dgs"><i>2</i><span>${t("dgx2")}</span></div><div class="dgs"><i>3</i><button type="button" class="btn" data-a="paste">${t("dgx3")}</button></div><p class="dgm" role="status">${go ? "" : t("dgxKeep")}</p></section>`;
  /** o.q(): the words · o.keep(): what has to be waiting on return · o.onText(text): what was pasted. The clipboard is only read when Paste is touched */
  function dgBind(root, o) {
    const x = $(".dgx", root); if (!x) return; x._take = o.onText; let went = 0; const wb = $('[data-a="web"]', x); if (wb) wb.onclick = async () => { if (wb.disabled) return; wb.disabled = true; await webAdd(o); wb.disabled = false; };
    const ready = () => { x.classList.add("rdy"); $(".dgh", x).textContent = t("dgxBack"); $(".dgm", x).textContent = ""; };
    if (!wb) $('[data-a="dg"]', x).onclick = () => { went = Date.now(); trip.set({ q: o.q(), ...(o.keep ? o.keep() : {}) }); window.open(`https://www.discogs.com/search/?q=${encodeURIComponent(o.q())}&type=release&format_exact=Vinyl`, "_blank", "noopener"); };
    $('[data-a="paste"]', x).onclick = async (e) => { const b = e.currentTarget; if (b.disabled) return; b.disabled = true; const z = (await clip()).trim(); b.disabled = false; if (!x.isConnected) return; if (z) o.onText(z.slice(0, 3000)); else { $(".dgm", x).textContent = t("pasteNo"); if (o.empty) o.empty(); } };
    const back = () => { if (!x.isConnected) return document.removeEventListener("visibilitychange", back); if (document.hidden || !went || Date.now() - went < 1500) return; went = 0; ready(); buzz("soft"); x.scrollIntoView({ block: "center" }); };
    document.addEventListener("visibilitychange", back);
  }
  /** back in the app with nothing on screen (or opened again): the record is still here, waiting for its link */
  function tripBack(again) {
    const x = trip.get(); if (!x || (x.seen && !again) || !$("#modal").hidden) return false; try { localStorage.setItem(TRIP, JSON.stringify({ ...x, seen: 1 })); } catch {} const r = x.rid && st.records.find((z) => z.id === x.rid); if (r) { openRecord(r, { ed: true, back: true }); return true; }
    modal(`<div class="eyebrow">${t("backH")}</div><div class="sone">${`<div class="scov">${x.pic ? `<img src="${esc(x.pic)}" alt="">` : ""}</div>`}<div><b>${esc(x.q || "")}</b><small>${t("backL")}</small></div></div>${dgSteps(true)}<div class="lnk"></div><div class="sfoot"><button data-a="drop">${t("dropIt")}</button></div>`, (m) => {
      dgBind(m, { q: () => x.q || "", keep: () => x, onText: (z) => linkCard($(".lnk", m), z, x) }); $('[data-a="drop"]', m).onclick = () => { trip.end(); closeModal(); };
    }); return true;
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(tripBack, 350, false); }); setTimeout(tripBack, 1800);
  const linkModal = (z) => { modal(`<div class="eyebrow">${t("pasteLnk")}</div><div class="lnk"></div>`, (m) => linkCard($(".lnk", m), z)); };
  /** a link shared from another app (Discogs, the browser, the picture search): it lands on the record you were looking for, with its photo, or on its own */
  async function takeShared() {
    if (!pvPlugin || !pvPlugin.shared) return; let z = ""; try { z = ((await pvPlugin.shared()) || {}).text || ""; } catch {} if (!(z = z.trim())) return;
    const at = $("#modal").hidden ? null : $("#modal .dgx"); if (at && at._take) { at._take(z); return; }
    const x = trip.get() || {}, r = x.rid && st.records.find((y) => y.id === x.rid); if (!$("#modal").hidden) closeModal();
    modal(`<div class="eyebrow">${t("pasteLnk")}</div><div class="lnk"></div>`, (m) => linkCard($(".lnk", m), z, x, r || undefined));
  }
  $("#pasteLnk").onclick = async () => { if (tripBack(true)) return; const z = (await clip()).trim(); if (z) linkModal(z); else toast(t("pasteNo")); };
  /** what a pasted link is, shown before anything is saved. `x`: your photo and code from before the trip; `rec`: the record it corrects */
  async function linkCard(el, text, x = {}, rec) {
    const my = (el._n = (el._n || 0) + 1), here = () => el.isConnected && el._n === my, l = dgLink(text), say = (m, more = "") => { el.innerHTML = `<p class="hnone" role="status">${m}</p>${more}`; };
    el.innerHTML = `<div class="lookw"><span></span>${t("searching")}</div>`; el.scrollIntoView({ block: "nearest" });
    if (!l) return say(t("pasteNo")); let list = [], off = false;
    try { const ask = linkOnline(l); ask.catch(() => 0); list = await within(ask, 15000, null); if (!list) throw new Error("net"); } catch (e) { if (!here()) return; if (/^lnk/.test(e.message)) return say(t(e.message)); off = true; list = [asLink(l, true)]; }
    if (!here()) return; const show = (c) => {
      const have = c.src === "dg" && !c.some || c.asIs && l.kind === "release" ? st.records.find((r) => r.discogsId === (c.asIs ? l.id : c.id) && !r.dgAny && r !== rec) : null;
      const half = !rec && !have && c.src === "dg" && !c.some && c.master ? st.records.find((r) => (r.dgAny || r.dgGuessRelease) && (r.master === c.master || r.discogsId === c.id || sameRec(r, c))) : null, pic = c.cover || c.thumb || x.pic || "";
      const line = c.asIs ? t(off ? "lnkOff" : "lnkNew") : c.some ? t("albLnk") : [c.year, c.label, c.catno, c.country].filter(Boolean).join(" · ");
      el.innerHTML = `<div class="sone"><div class="scov">${pic ? `<img src="${esc(pic)}" alt="" onerror="this.remove()">` : ""}</div><div><b>${esc(c.title)}</b><span>${esc(c.artist)}</span><small>${esc(line)}</small></div></div>
        ${have ? `<p class="skick ok">${t("inCrate")}</p><button class="btn gold big wide" data-a="open">${t("rowOpen")}</button><button class="btn ghost wide" data-a="copy">${t("otherCopy")}</button>`
        : half ? `<p class="skick">${t("haveAlb")}</p><button class="btn gold big wide" data-a="fix">${t("fixIt")}</button><button class="btn ghost wide" data-a="add">${t("otherCopy")}</button>`
        : `<button class="btn gold big wide" data-a="${rec ? "use" : "add"}">${t(rec ? "useEd" : c.asIs ? "saveLnk" : "addCrate")}</button>`}
        ${c.asIs && list.length > 1 ? `<p class="skick">${t("lnkNear")}</p><div class="slist">${list.filter((z) => !z.asIs).map((z, i) => `<button class="erow" data-n="${i}"><b>${esc(z.year || "–")}</b><span>${esc([z.artist, z.title].filter(Boolean).join(" · "))}</span><small>›</small></button>`).join("")}</div>` : ""}${c.src === "dg" ? dgCredit() : ""}`;
      const on = (a, fn) => { const b = $(`[data-a="${a}"]`, el); if (b) b.onclick = async () => { if (b.disabled) return; b.disabled = true; await fn(b); if (b.isConnected) b.disabled = false; }; };
      const done = (z, msg) => { trip.end(); closeModal(); told(t(msg)); renderCrate(); openRecord(z); };
      on("open", () => { trip.end(); closeModal(); openRecord(have); }); on("copy", () => { const z = copyOf(have); if (z) done(z, "copyAdded"); });
      on("add", async () => { const extra = { id: uid(), ...(x.code ? { barcode: x.code, codeSeen: 1 } : {}) }; if (x.pic) await pics.put(extra.id, x.pic); const z = half ? copyOf(half, c, extra) : c.asIs ? addByLink(c, extra) : await addCand(c, extra, true); if (!z) return; if (x.pic && !photoOf(z) && !(await keepPhoto(z, x.pic))) return; done(z, c.asIs ? "lnkSaved" : "added"); });
      const fix = (r0) => async (b) => { if (!setEdition(r0, c, b)) return; if (x.pic && !photoOf(r0)) await keepPhoto(r0, x.pic); done(r0, "edSet"); }; on("fix", fix(half)); on("use", fix(rec));
      $$(".erow", el).forEach((b, i) => b.onclick = () => { list = [list.filter((z) => !z.asIs)[i]]; show({ ...list[0], some: list[0].n !== 1 }); });
    };
    // the album's cover comes after: nobody waits for it to press the button
    const first = list.find((c) => c.exact); if (first && !first.thumb && !x.pic) linkCover(first).then(() => { const h = here() && $(".lnk .scov, .scov", el); if (h && first.thumb && !$("img", h)) h.innerHTML = `<img src="${esc(first.thumb)}" alt="" onerror="this.remove()">`; }).catch(() => 0);
    show(list.find((c) => c.exact) || list.find((c) => c.asIs) || list[0]);
  }
  /** the same record again, on purpose: what was measured by ear comes along, the rest is its own */
  function copyOf(r, c, extra = {}) {
    if (!canAddRecord()) return null; const z = { ...JSON.parse(JSON.stringify(r)), id: uid(), added: Date.now(), notes: "", ...extra }; delete z.dgColl; delete z.mine; if (!keep(z)) return null; if (c && !setEdition(z, c)) return null; if (!pics.mem.has(z.id) && photoOf(r)) keepPhoto(z, photoOf(r)); renderCrate(); return z;
  }
  /** another pressing for a record that is already yours: its place, photo, tempos, keys, notes and history stay */
  function setEdition(r, c, b) {
    const other = !r.ttlTmp && !c.asIs && c.title && !sameRec(r, c) && !(c.master && c.master === r.master); if (other && b && b.dataset.sure !== "1") { b.dataset.sure = "1"; b.insertAdjacentHTML("beforebegin", `<p class="skick">${t("otherAlb")}</p>`); return false; }
    const was = JSON.stringify(r), id = c.asIs ? (c.link.kind === "release" ? c.link.id : 0) : c.id; if (c.some) { r.master = c.master || r.master; r.dgUrl = c.link ? dgUrl(c.link) : r.dgUrl; if (!r.discogsId) { r.discogsId = c.id; r.dgAny = true; } }
    else {
      for (const k of ["dgAny", "dgGone", "dgGuessRelease", "hand", "handT", "chk", "trkWas", "mbRel", "fmt", "discs", "dgAt", "dgN", "cvAt", "cvN"]) delete r[k]; if (!r.codeSeen) delete r.barcode; if (r.cvk === "press") { r.cover = ""; delete r.cvk; }
      if (id) r.discogsId = id; r.how = c.link ? "link" : "pick"; r.dgUrl = c.link ? dgUrl(c.link) : `https://www.discogs.com/release/${id}`; if (c.asIs) { for (const k of ["year", "label", "catno", "country"]) r[k] = ""; if (c.later) r.dgPending = true; else r.dgGone = 1; } /* what described the other pressing doesn't describe this one */ else { Object.assign(r, { year: c.year || "", label: c.label || "", catno: c.catno || "", country: c.country || "" }); r.dgPending = true; }
      if (c.master) r.master = c.master; if (r.ttlTmp && !c.asIs) { r.title = c.title; r.artist = c.artist; delete r.ttlTmp; }
      if (other) { r.title = c.title; r.artist = c.artist; if (!(r.tracks || []).some((x) => x.bpm || x.key || x.energy || x.fire)) r.tracks = []; if (isWeb(r.cover)) r.cover = ""; } if ((r.tracks || []).length) r.trkAlb = r.trkOld = 1; // these are the other pressing's songs until this one's arrive
    }
    if (!save()) { const o = JSON.parse(was); for (const k of Object.keys(r)) delete r[k]; Object.assign(r, o); return false; } dgFill(); setTimeout(findCovers, 1500); renderCrate(); return true;
  }

  // ------------------------------------------------------------ the records the camera couldn't tell: noted on the phone, sent only if the person wants
  const MISS = "polaris-selector-misses", misses = { get() { try { const l = JSON.parse(localStorage.getItem(MISS)); return Array.isArray(l) ? l : []; } catch { return []; } }, put(l) { for (let n = Math.min(l.length, 15); n >= 0; n--) try { return void localStorage.setItem(MISS, JSON.stringify(l.slice(-n || l.length))); } catch {} } };
  let missNow = "";
  function missAdd(m) { missNow = uid(); misses.put([...misses.get(), { id: missNow, at: new Date().toISOString(), app: `${VER} ${buildNo}`.trim(), ...m }]); showMiss(); }
  function missGot(r) { if (!missNow) return; const l = misses.get(), m = l.find((x) => x.id === missNow); missNow = ""; if (m) { m.was = [r.artist, r.title, r.catno, r.discogsId ? "discogs " + r.discogsId : ""].filter(Boolean).join(" · "); misses.put(l); } }
  function showMiss() { const b = $("#missBtn"), n = misses.get().length; if (b) { b.hidden = !n; b.textContent = `${t("missB")} · ${n}`; } }
  setTimeout(showMiss, 0); addEventListener("hashchange", showMiss);
  $("#missBtn").onclick = () => { const l = misses.get(); modal(`<h2>${t("missH")}</h2><p class="lede">${t(l.length ? "missL" : "missNone")}</p>${l.slice().reverse().map((m) => `<div class="mrow">${m.pic ? `<img src="${esc(m.pic)}" alt="">` : "<i></i>"}<div><b>${esc(m.was || t("missNot"))}</b><small>${t("missRead")}: ${esc((m.read || []).join(" / ") || m.code || "–")}</small></div></div>`).join("")}${l.length ? `<button class="btn act big wide" data-a="send">${t("missSend")}</button><button class="btn ghost wide" data-a="del">${t("missDel")}</button>` : ""}`, (m) => {
    if (!l.length) return; $('[data-a="del"]', m).onclick = () => { misses.put([]); try { localStorage.removeItem(MISS); } catch {} showMiss(); closeModal(); };
    $('[data-a="send"]', m).onclick = () => { const name = `selector-misses-${new Date().toISOString().slice(0, 10)}.json`, f = new File([JSON.stringify({ app: "polaris-selector-misses", misses: l }, null, 1)], name, { type: "application/json" }); if (navigator.canShare && navigator.canShare({ files: [f] })) return void navigator.share({ files: [f], title: name, text: t("missShare") }).catch(() => {}); const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; a.click(); toast(t("missShare")); };
  }); };

  /** search while you type; every row adds with one tap and the list stays, ready for the next record */
  let qRun = 0, qTimer = 0, qLast = "";
  async function findNow(force) {
    clearTimeout(qTimer); const q = $("#q").value.trim(), out = $("#results"); if (!force && q === qLast) { out.style.pointerEvents = ""; return; } qLast = q; const n = ++qRun;
    if (q.length < 2) { out.innerHTML = ""; return; }
    if (dgLink(q)) { out.style.pointerEvents = ""; return linkCard(out, q); }
    const digits = q.replace(/[\s-]/g, ""), code = /^\d{8,14}$/.test(digits), mine = localFind(q);
    out.innerHTML = `<p class="lookw"><span></span>${t("searching")}</p>`; showLocal(mine, out);
    let list = [], err = "";
    try { if (!navigator.onLine) throw new Error("net"); const ask = (async () => { await within(server(), 2500); return code ? codeOnline(V.canon(digits)) : textOnline(q, false); })(); ask.catch(() => 0);
      list = await within(ask, 15000, null); if (!list) { list = []; err = "net"; } } catch (e) { err = e.message || "net"; const l = dgLink(q); if (l && l.id && !/^lnk/.test(err)) { list = [asLink(l, true)]; list.note = "lnkOff"; } } // "I couldn't ask" is not "there isn't any"
    if (!list.length && !err && !navigator.onLine) err = "net";
    if (n !== qRun) return;
    out.style.pointerEvents = ""; const have = (c) => !!ownOf(c);
    out.innerHTML = list.length ? list.map((c, i) => `<div class="res" data-i="${i}"><img src="${esc(c.thumb)}" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))"><div><b>${esc(c.title)}</b><small>${esc([c.artist, c.year, c.label, edNo(c)].filter(Boolean).join(" · "))}</small></div><button class="plus${have(c) ? " on" : ""}" aria-label="${t("addIt")}">${have(c) ? "✓" : "+"}</button></div>`).join("") + (list.some((c) => c.src === "dg") ? dgCredit() : "")
      : mine.length && !err ? "" : `<p class="lede">${t(/^lnk/.test(err) || err === "busy" ? err : err ? "noNet" : "noRes")}</p>${err && !/^lnk/.test(err) ? `<button class="btn sm" id="qAgain">${t("tryAgain")}</button>` : ""}`; if ($("#qAgain")) $("#qAgain").onclick = () => findNow(true);
    if (list.note) out.insertAdjacentHTML("afterbegin", `<p class="lede">${t(list.note)}</p>`); if (list.more) out.insertAdjacentHTML("beforeend", `<p class="lede">${t("numMore", list.more)}</p>`);
    if (!dgLink(q)) { out.insertAdjacentHTML("beforeend", dgSteps()); dgBind(out, { q: () => $("#q").value, onText: linkModal }); }
    showLocal(mine, out);
    $$(".res[data-i]", out).forEach((el) => el.onclick = async () => { const b = $(".plus", el); if (b.classList.contains("on") || b.disabled) return; b.disabled = true; b.textContent = "…";
      const rec = await addCand(list[+el.dataset.i], code ? { barcode: digits, codeSeen: 1 } : {}); b.disabled = false; b.textContent = rec ? "✓" : "+"; b.classList.toggle("on", !!rec); });
  }
  $("#search").onsubmit = (e) => { e.preventDefault(); findNow(true); $("#q").blur(); };
  $("#q").oninput = () => { clearTimeout(qTimer); const q = $("#q").value.trim(); if (q.length < 3) { if (!q) findNow(true); else { ++qRun; qLast = ""; $("#results").innerHTML = ""; } return; } if (q !== qLast) { ++qRun; qLast = ""; $("#results").style.pointerEvents = "none"; } qTimer = setTimeout(findNow, 550); };
  async function addFromMB(id, extra = {}, quiet = false) {
    if (!canAddRecord()) return null;
    try {
      const j = await mb(`https://musicbrainz.org/ws/2/release/${id}?inc=recordings+labels+artist-credits+release-groups+genres+tags&fmt=json`);
      const genre = ((j["release-group"] || {}).genres || j.genres || []).sort((a, b) => b.count - a.count).map((g) => g.name).slice(0, 2).join(", ");
      const tracks = [];
      (j.media || []).forEach((m, mi) => (m.tracks || []).forEach((tr) => tracks.push({ pos: tr.number || `${mi + 1}.${tr.position}`, title: tr.title, bpm: 0, key: "", energy: 0 })));
      const rec = { id: uid(), mbid: id, artist: (j["artist-credit"] || []).map((a) => a.name + (a.joinphrase || "")).join(""), title: j.title, label: ((j["label-info"] || [])[0] || {}).label?.name || "",
        year: (j.date || "").slice(0, 4), genre, cover: `https://coverartarchive.org/release/${id}/front-250`, tracks, added: Date.now(), ...(j.barcode ? { barcode: j.barcode } : {}), ...extra };
      if (!keep(rec)) return null; if (!quiet) told(t("added")); renderCrate(); learnCovers(); return rec;
    } catch { toast(t("noRes")); return null; }
  }

  // ------------------------------------------------------------ cover memory: a fingerprint of every sleeve in the crate, learned in the background
  const FPK = "polaris-selector-fp";
  const fpStore = (() => { try { return JSON.parse(localStorage.getItem(FPK)) || {}; } catch { return {}; } })();
  const fpSave = () => { try { localStorage.setItem(FPK, JSON.stringify(fpStore)); return true; } catch { return false; } };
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
  setTimeout(learnCovers, 4000); setTimeout(findCovers, 6000); addEventListener("online", learnCovers);

  // ------------------------------------------------------------ scan · one reader for everything: barcode, catalogue number, cover words, your own covers
  const RETAIL = ["ean_13", "ean_8", "upc_a", "upc_e"], RD = window.Reader;
  /** the phone's own eyes (Apple Vision / Google ML Kit, in the app): reads words and barcodes off a frame in a fraction of a second, offline */
  let pvOk = null, pvCam = false; // asked once at start: is the native reader in this build? and the phone's own camera?
  /** a native plugin of the app. The page has no @capacitor/core: iOS and Android put their plugins in Capacitor.Plugins */
  function nativePlugin(name) { try { const C = NATIVE && window.Capacitor; return C ? (C.Plugins && C.Plugins[name]) || (C.registerPlugin ? C.registerPlugin(name) : null) : null; } catch { return null; } }
  let pvWeb = false, pvLens = false, buildNo = ""; const VER = ((document.querySelector('script[src*="app.js"]') || {}).src || "").match(/v=([\d.]+)/)?.[1] || "";
  const showVer = () => $$(".ver").forEach((e) => { e.textContent = `Selector ${VER}${buildNo ? " · build " + buildNo : ""}`; }); showVer();
  const pvPlugin = nativePlugin("PolarisVision");
  if (pvPlugin) { takeShared(); try { pvPlugin.addListener && pvPlugin.addListener("shared", takeShared); } catch {} }
  if (pvPlugin) Promise.race([pvPlugin.available(), new Promise((_, no) => setTimeout(no, 3000))]).then((r) => { pvOk = !!(r && r.text); pvCam = !!(r && r.cam); pvWeb = !!(r && r.web); pvLens = !!(r && r.lens); if (r && r.build) buildNo = String(r.build); showVer(); }, () => { pvOk = false; }); else pvOk = false;
  const PV = () => (pvOk ? pvPlugin : null);
  /** a picture (data URL) on a canvas */
  const imgCanvas = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); ok(c); }; im.onerror = no; im.src = src; });
  async function detector() {
    if (detector.d) return detector.d;
    try { if ("BarcodeDetector" in window) { const f = await window.BarcodeDetector.getSupportedFormats(); if (f.includes("ean_13")) return (detector.d = new window.BarcodeDetector({ formats: RETAIL.filter((x) => f.includes(x)) })); } } catch {}
    await loadScript(CDN + "barcode-detector@3.2.5/dist/iife/ponyfill.js");
    return (detector.d = new window.BarcodeDetectionAPI.BarcodeDetector({ formats: RETAIL }));
  }
  /** only retail barcodes with a correct check digit: no phantom codes read off the artwork */
  const goodCode = (x) => { if (!RETAIL.includes(x.format)) return null; const c = V.canon(x.rawValue ?? x.value, x.format); return (c.length === 13 || c.length === 8) && V.gs1(c) && !/^(\d)\1+$/.test(c) ? c : null; };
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
  /** the Polaris server: holds the Discogs key (never in the app) and looks at photos. Asked once per visit what is switched on */
  const API = "https://selector.polarissoundlab.workers.dev";
  let srvP = null; const srv = { discogs: true, ai: true };
  const server = () => (srvP ||= fetch(API + "/").then((r) => r.json()).then((j) => Object.assign(srv, { discogs: !!j.discogs, ai: !!j.ai }), () => { srvP = null; return { discogs: true, ai: navigator.onLine }; }));
  async function aiName(pic) {
    const k = Math.min(1, 1024 / Math.max(pic.width, pic.height)), c = document.createElement("canvas"); c.width = Math.round(pic.width * k); c.height = Math.round(pic.height * k);
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(pic, 0, 0, c.width, c.height);
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(API + "/ai", { method: "POST", signal: ctl.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: b64(c, 0.8) }) });
      if (!r.ok) throw new Error(r.status === 429 ? "busy" : "ai"); return await r.json();
    } finally { clearTimeout(tm); }
  }

  /** a real tap in the hand on iPhone and Android (the browser's vibration where there's no app) */
  const HAP = nativePlugin("Haptics");
  const buzz = (k) => { try { if (HAP) { (k === "ok" ? HAP.notification({ type: "SUCCESS" }) : k === "warn" ? HAP.notification({ type: "WARNING" }) : HAP.impact({ style: k === "soft" ? "LIGHT" : "MEDIUM" })).catch(() => {}); return; } } catch {} navigator.vibrate?.(k === "ok" ? [30, 50, 30] : 30); };
  /** Discogs allows 60 searches a minute per app key: the live reader keeps a reserve and never waits in line */
  const dgLog = [], budget = () => { const now = Date.now(); while (dgLog.length && now - dgLog[0] > 60000) dgLog.shift(); return 54 - dgLog.length; };
  async function dgFast(qs) {
    dgLog.push(Date.now());
    const r = await discogsFetch(`${DG}/database/search?${qs}&type=release&per_page=12`).catch(() => null);
    if (!r) throw new Error("net"); if (r.status === 429) { for (let i = 0; i < 20; i++) dgLog.push(Date.now()); throw new Error("busy"); }
    if (!r.ok) throw new Error("net"); const j = await r.json(); return (j.results || []).map(fromDG);
  }
  /** every archive search goes through here once: same question, same answer */
  const lookCache = new Map();
  const dgCached = (qs) => { if (!lookCache.has(qs)) lookCache.set(qs, dgFast(qs).then((l) => { if (!l.length) setTimeout(() => lookCache.delete(qs), 60000); return l; }, (e) => { lookCache.delete(qs); throw e; })); return lookCache.get(qs); };

  /** search the archives with everything read, weigh each answer, and say how sure we are */
  async function identify(ev, f, live) {
    await within(server(), 3000);
    const plan = hasToken() ? RD.plan(ev) : [];
    if (live && budget() < plan.filter((x) => !lookCache.has(x.qs)).length + 8) return { ranked: [], verdict: { sure: false }, skipped: true };
    // nobody makes the camera wait for ever: each question has its time, what did arrive is used, and if nobody answered we say that
    let up = 0; const timed = (p, ms) => within(p.then((l) => { up++; return l; }, (e) => { if (e.message === "busy") throw e; return []; }), ms, []);
    const jobs = plan.map((x) => timed(dgCached(x.qs), 8000));
    if (ev.codes.length) jobs.push(...ev.codes.map((c) => timed(codeOnline(c), 14000)));
    const said = ev.big.slice(0, 3).map((x) => x.text).join(" "); if (said) jobs.push(timed(findOnline(said), 6000));
    let list = tidy((await Promise.all(jobs)).flat());
    if (!up && !list.length) return { ranked: [], verdict: { sure: false }, down: true };
    if (!hasToken() && !list.length && ev.cats.length) {
      const cat = ev.cats[0].text.replace(/[^A-Za-z0-9 .-]/g, " ").trim();
      const query = encodeURIComponent('catno:"' + cat + '"');
      if (cat) list = await within(mb("https://musicbrainz.org/ws/2/release/?query=" + query + "&fmt=json&limit=10", 1)
        .then(j => (j.releases || []).map(x => ({ ...fromMB(x), catno: (x["label-info"] || []).find(l => l["catalog-number"])?.["catalog-number"] || "" }))).catch(() => []), 3000, []);
    }
    if (!list.length && ev.big.length) list = await within(textOnline(ev.big.map((b) => b.text).join(" "), true).catch(() => []), 5000, []);
    if (f && f.length && list.length && list.some((c) => !c.thumb)) {
      const w0 = list.map((c) => ({ c, s: RD.weigh(c, ev, null).score })).sort((a, b) => b.s - a.s)[0].c, q = (z) => String(z).replace(/["\\]/g, " ");
      const rg = await within(mb(`https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(`artist:"${q(w0.artist)}" AND releasegroup:"${q(w0.title)}"`)}&fmt=json&limit=6`, 1).then((j) => (j["release-groups"] || []).map(fromRG)).catch(() => []), 1600, []);
      lendCovers(list, rg);
    }
    const wanted = list.map((c) => ({ c, w: RD.weigh(c, ev, null) })).sort((a, b) => b.w.score - a.w.score).slice(0, 10);
    // the artwork has the last word: compare the photo with each candidate's cover
    if (f && f.length) await Promise.all(wanted.slice(0, 8).map(async (o) => { const p = o.c.thumb && V.dec(await within(printOf(o.c.thumb), 2500, null)); if (p) o.sim = Math.max(...f.map((x) => V.sim(x, p))); }));
    for (const o of wanted) { const w = RD.weigh(o.c, ev, o.sim); o.c._s = w.score; o.c._why = w.why; o.c._sim = o.sim; }
    const ranked = RD.group(wanted.map((o) => o.c));
    return { ranked, verdict: RD.verdict(ranked, ev) };
  }

  let camStream = null, camLoop = 0, liveOff = null;
  function stopCam() { clearTimeout(camLoop); if (camStream) camStream.getTracks().forEach((x) => x.stop()); camStream = null; document.documentElement.classList.remove("camOn"); if (liveOff) { const f = liveOff; liveOff = null; f(); } }
  function scanModal() {
    if (!st.records.length && !canAddRecord()) return;
    modal(`<div class="scan2">
      <div class="cam"><video playsinline muted autoplay></video><img class="still" alt="" hidden>
        <div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="camTop"><button class="cbtn" id="sClose" aria-label="${t("close")}">×</button><span class="count" id="sCount" hidden></span><button class="cbtn" id="torch" hidden aria-label="${t("torch")}"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M7 2h10v4l-3 4v12h-4V10L7 6z" fill="currentColor"/></svg></button></div>
        <p class="hint" id="camMsg" role="status">${t("camLoad")}</p>
        <div class="undo" id="sUndo" hidden></div>
      </div>
      <div class="camBar"><label class="cside"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="15.5" cy="8.5" r="1.5"/></svg><span>${t("photo")}</span><input type="file" id="sFile" accept="image/*" hidden></label>
        <button class="shutter" id="shot" aria-label="${t("shoot")}" disabled><i></i></button>
        <button class="cside" id="typeIt"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><span>${t("typeIt")}</span></button></div>
      <div id="scanOut" class="sheet" hidden></div></div>`, async (m) => {
      const v = $("video", m), still = $(".still", m), msg = $("#camMsg", m), out = $("#scanOut", m), cam = $(".cam", m), frameEl = $(".frame", m), shot = $("#shot", m), undo = $("#sUndo", m), count = $("#sCount", m);
      let nat = null, natFrame = null, shotPic = null, run = 0, paused = false, det = null, votes = [], frame = null, lastCode = "", lastCodeAt = 0, lastRead = 0, reading = false, session = 0, rest = { id: "", until: 0 }, camOk = false, undoT = 0;
      const reject = new Set(), resting = (id) => id === rest.id && Date.now() < rest.until, alive = (n) => m.contains(cam) && n === run;
      $("#sClose", m).onclick = closeModal; let seen = { pic: null, lines: [], q: "" };
      const type = (q) => help(q || "", { keys: true });
      $("#typeIt", m).onclick = () => { seen = { pic: null, lines: [], q: "" }; type(""); };
      const sheet = (html, full) => { out.classList.toggle("help", !!full); out.innerHTML = html; out.hidden = false; out.scrollTop = 0; };
      const freeze = (pic) => { shotPic = pic || null; paused = true; clearTimeout(camLoop); shot.disabled = true; msg.textContent = ""; if (pic) { still.src = pic.toDataURL("image/jpeg", 0.8); still.hidden = false; } };
      const resume = () => { run++; out.hidden = true; out.innerHTML = ""; still.hidden = true; still.removeAttribute("src"); votes = []; frame = null; cam.classList.remove("hit"); out.classList.remove("help"); if (!camOk) { msg.innerHTML = t("camNo"); return; } paused = false; shot.disabled = false; msg.textContent = t("scanTip"); if (!nat) v.play().catch(() => {}); clearTimeout(camLoop); camLoop = setTimeout(tick, 80); };
      /** what is inside the guide, in camera pixels */
      const box = () => { const vr = v.getBoundingClientRect(), fr = frameEl.getBoundingClientRect(), W = v.videoWidth, H = v.videoHeight, k = Math.max(vr.width / W, vr.height / H);
        return { x: (fr.left - vr.left - (vr.width - W * k) / 2) / k, y: (fr.top - vr.top - (vr.height - H * k) / 2) / k, s: Math.min(fr.width, fr.height) / k }; };
      const meta = (c) => [c.year, c.label, edNo(c), edSure(c) ? c.country : "", c.fmt].filter(Boolean).join(" · ");
      const cov = (src) => `<div class="scov">${src ? `<img src="${esc(src)}" alt="" onerror="this.remove()">` : ""}</div>`;
      const byHand = (q) => { closeModal(); if (!canAddRecord()) return; const p = seen.pic; editRecord({ id: uid(), artist: "", title: q || "", tracks: [{ pos: "A1", title: "", bpm: 0, key: "", energy: 0 }], added: Date.now(), _new: true, ...(p ? { _pic: shrink(p) } : {}), ...(seen.code ? { barcode: seen.code, codeSeen: 1 } : {}) }); };

      /** already in the crate */
      const found = (r, f, notIt) => {
        freeze(); buzz("ok");
        sheet(`<p class="skick ok">${t("inCrate")}</p><div class="sone">${cov(r.cover)}<div><b>${esc(r.title)}</b><span>${esc(r.artist)}</span><small>${esc([r.year, r.label].filter(Boolean).join(" · "))}</small></div></div>
          <button class="btn gold big wide" data-a="next">${t("scanNext")}</button><div class="sfoot"><button data-a="open">${t("openRec")}</button><button data-a="no">${t("notThis")}</button></div>`);
        $('[data-a="next"]', out).onclick = () => { if (f) teach(r.id, f); rest = { id: r.id, until: Date.now() + 6000 }; resume(); };
        $('[data-a="open"]', out).onclick = () => { closeModal(); openRecord(r); };
        $('[data-a="no"]', out).onclick = () => { if (notIt) return notIt(); reject.add(r.id); resume(); };
      };
      const mineOf = ownOf;
      const add = async (c, code, f, btn) => {
        code ||= seen.code || ""; if (btn) { btn.disabled = true; btn.textContent = t("adding"); } // a barcode nobody knew: from now on it's this record
        const n = run, had = mineOf(c), snap = shotPic || seen.pic, id = uid(), mine = snap ? shrink(snap) : ""; if (mine) await pics.put(id, mine); // your photo first: whatever happens next, it's kept
        const rec = await addCand(c, { id, ...(code ? { barcode: code, codeSeen: 1 } : {}) }, true); if (rec && mine && !photoOf(rec)) await keepPhoto(rec, mine); if (rec) { trip.end(); missGot(rec); renderCrate(); }
        if (!rec) { if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = t(btn.dataset.a === "add" ? "yesAdd" : "addIt"); } return; }
        if (f && f[0]) teach(rec.id, f[0]); buzz("ok"); if (!alive(n)) return;
        rest = { id: rec.id, until: Date.now() + 6000 }; resume(); if (had) return;
        session++; count.hidden = false; count.textContent = t("addedN", session);
        undo.innerHTML = `<span>✓ <b>${esc(rec.title)}</b></span><button>${t("undo")}</button>`; undo.hidden = false; clearTimeout(undoT); undoT = setTimeout(() => { undo.hidden = true; }, 6000);
        $("button", undo).onclick = () => { st.records = st.records.filter((x) => x !== rec); save(); renderCrate(); session--; count.hidden = !session; count.textContent = t("addedN", session); undo.hidden = true; rest = { id: "", until: 0 }; };
      };
      /** the best answer, big: yes or no. The other candidates are one tap away, and so is the exact pressing */
      let asked = 0;
      const answer = (list, sure, ev, f, q) => {
        const tk = ++asked, c = list[0], mine = mineOf(c), n0 = run;
        if (mine) return found(mine, f && f[0], list.length > 1 ? () => answer(list.slice(1), false, ev, f, q) : () => help(q));
        if (c.mixed && !c.trued && !mine) { c.trued = 1; dgOne(c.id).then((d) => { if (!d) return; const by = (d.artists || []).map((a) => dgName(a.anv || a.name)).join(", "); if (RD.squash(d.title) === RD.squash(c.title)) return; Object.assign(c, { title: d.title, artist: by || c.artist }); if (tk === asked && alive(n0) && $('[data-a="add"]', out)) answer(list, false, ev, f, q); }).catch(() => 0); } // its name may be another record's: Discogs says the right one
        freeze(); const n = run, code = ev.codes[0] || "", others = list.slice(1, 5), many = c.src === "dg" && (c.n !== 1 || c.some);
        // the numbers read on the record: they say which pressing it is
        const want = [...new Set([...ev.cats, ...(seen.cats || [])].filter((x) => !x.weak).map((x) => x.key))], has = (x) => String(x.catno || "").split(/[,;/]/).map(RD.catKey).some((k) => k && want.includes(k));
        c.numRead = !!c.catno && has(c);
        sheet(`<p class="skick${sure ? " ok" : ""}">${t(sure ? "sureH" : "isThis")}</p><div class="sone">${cov(c.cover || c.thumb || (shotPic || seen.pic ? small(shotPic || seen.pic) : ""))}<div><b>${esc(c.title)}</b><span>${esc(c.artist)}</span><small>${esc(meta(c))}</small></div></div>
          ${many ? `<button class="edn" data-a="ed"><span>${edSure(c) || c.numRead ? `${t("edition")} · ${esc([c.year, edNo(c), edSure(c) ? c.country : ""].filter(Boolean).join(" · "))}` : t("edAny")}</span><u>${t("change")}</u></button>` : ""}
          <div class="yn"><button class="btn gold big" data-a="add">${t("yesAdd")}</button><button class="btn ghost big" data-a="no">${t("notThis")}</button></div>
          ${others.length ? `<p class="skick">${t("others")}</p><div class="slist">${others.map((o, i) => rowOf(o, i)).join("")}</div>` : ""}<div class="sfoot"><button data-a="find">${t("findDg")}</button></div>${list.some((x) => x.src === "dg") ? dgCredit() : ""}`);
        $('[data-a="find"]', out).onclick = () => help([c.artist, c.title].filter(Boolean).join(" "), { dg: true, list });
        const swap = (e, chosen = true) => { const k = { ...c, ...e, thumb: c.thumb, cover: c.cover, n: c.n, some: false, picked: chosen, title: e.title || c.title, artist: e.artist || c.artist }; answer([k, ...list.slice(1)], sure, ev, f, q); };
        $('[data-a="add"]', out).onclick = (e) => add(c, code, f, e.currentTarget);
        $('[data-a="no"]', out).onclick = () => help(q);
        if (many) $('[data-a="ed"]', out).onclick = () => { asked++; editionsOf(c, (e) => swap(e), () => answer(list, sure, ev, f, q), has); };
        $$(".srow", out).forEach((el, i) => { el.onclick = () => { const k = others[i]; answer([k, ...list.filter((x) => x !== k)], false, ev, f, q); }; });
        if (many && want.length && (!has(c) || !edSure(c))) within(pressings(c.id).catch(() => []), 5000, []).then((l) => { const e = l.filter(has); if ((has(c) ? e.length === 1 : e.length) && tk === asked && alive(n) && $('[data-a="ed"]', out)) swap(e[0], e.length === 1); }); // only if nobody chose meanwhile
      };
      const rowOf = (o, i, btn) => `<div class="srow${btn ? " add" : ""}" data-n="${i}" role="button">${cov(o.thumb || o.cover)}<div><b>${esc(o.title)}</b><small>${esc([o.artist, o.year, edNo(o)].filter(Boolean).join(" · "))}</small></div>${btn ? `<button class="btn gold sm" data-n="${i}">${mineOf(o) ? "✓" : o.asIs && o.link ? t("save") : t("addIt")}</button>` : `<span class="go">›</span>`}</div>`;
      /** every pressing of the album: year, label, number, country */
      const editionsOf = async (c, pick, back, has) => {
        const n = run; sheet(wait(t("chipLook"))); const l = await within(pressings(c.id).catch(() => []), 8000, []); if (!alive(n)) return; if (!l.length) return back(); if (has) l.sort((a, b) => has(b) - has(a));
        const show = (q) => { const w = fold(q).split(/\s+/).filter(Boolean), r = l.filter((e) => { const x = fold([e.year, e.label, e.catno, e.country, RD.catKey(e.catno)].join(" ")); return w.every((y) => x.includes(y)); }).slice(0, 80);
          $(".slist", out).innerHTML = r.map((e) => `<button class="erow${has && has(e) ? " hit" : ""}" data-id="${e.id}"><b>${esc(e.year || "–")}</b><span>${esc([e.label, e.catno].filter(Boolean).join(" · "))}</span><small>${esc(e.country)}</small></button>`).join("");
          $$(".erow", out).forEach((el) => el.onclick = () => pick(l.find((e) => e.id === +el.dataset.id))); };
        sheet(`<p class="skick">${t("pickEd")} · ${l.length}</p>${l.length > 8 ? `<input class="efil" placeholder="${t("edFilter")}" autocapitalize="none" autocomplete="off" spellcheck="false">` : ""}<div class="slist eds"></div><div class="sfoot"><button data-a="back">‹ ${t("isThis")}</button></div>`);
        show(""); const i = $(".efil", out); if (i) i.oninput = () => show(i.value); $('[data-a="back"]', out).onclick = back;
      };

      /** the phone couldn't tell. The photo stays, every word it read can be touched, a finger can circle the title, you can write,
          and the answers appear below while you do any of the three */
      const help = (q0, o = {}) => {
        const pic = seen.pic, n = ++run; paused = true; clearTimeout(camLoop); shot.disabled = true; msg.textContent = ""; let q = q0 || "", touched = false, sn = 0, tm = 0, list = o.list || []; const picked = [];
        const W = pic ? pic.width : 1, H = pic ? pic.height : 1, boxes = [];
        for (const l of [...seen.lines].filter((l) => (l.conf ?? 1) >= 0.3 && RD.squash(l.text).length > 1).sort((a, b) => b.h * b.w - a.h * a.w)) { const cx = l.x + l.w / 2, cy = l.y + l.h / 2; if (boxes.length < 26 && !boxes.some((b) => cx > b.x && cx < b.x + b.w && cy > b.y && cy < b.y + b.h)) boxes.push(l); }
        const pc = (v) => (100 * Math.max(0, Math.min(1, v))).toFixed(2) + "%";
        sheet(`<div class="hhead"><button class="hx" data-a="again" aria-label="${t("another")}">‹</button><b>${t("helpH")}</b><button class="hx" data-a="close" aria-label="${t("close")}">×</button></div>
          ${pic ? `<div class="hwrap"><div class="hpic" style="aspect-ratio:${W}/${H}"><img alt="" draggable="false">${boxes.map((l, i) => `<button class="hbox" data-n="${i}" aria-label="${esc(l.text)}" style="left:${pc(l.x - 0.006)};top:${pc(l.y - 0.006)};width:${pc(l.w + 0.012)};height:${pc(l.h + 0.012)}"></button>`).join("")}<i class="hsel" hidden></i></div></div>` : ""}
          <div class="hbody"><p class="hsay">${o.why ? t(o.why) + " " : ""}${t(pic ? "helpTap" : "helpType")}</p>
          <form class="hq"><input value="${esc(q)}" placeholder="${t("helpPh")}" enterkeyhint="search" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false"><button type="button" class="hclr" aria-label="${t("clear")}"${q ? "" : " hidden"}>×</button></form>
          <div class="hres"></div>
          ${pic && webIn() && pvLens ? `<section class="lens"><button type="button" class="btn act big wide" data-a="lens">${t("lensGo")}</button><p>${t("lensSay")}</p></section>` : ""}${dgSteps()}<div class="sfoot"><button data-a="hand">${t("byHand")}</button></div></div>`, true);
        const inp = $(".hq input", out), res = $(".hres", out), clr = $(".hclr", out), here = () => alive(n) && inp.isConnected;
        const evOf = () => RD.evidence(q ? [{ text: q, h: 0.1, conf: 1 }] : [], []);
        const addAsIs = (c, b) => (c.link ? add(c, "", null, b.tagName === "BUTTON" ? b : null) : byHand(c.title));
        const paint = (l, note) => { list = l; res.style.pointerEvents = ""; res.innerHTML = l.length ? `<div class="slist">${l.slice(0, 12).map((c, i) => rowOf(c, i, true)).join("")}</div>${l.some((x) => x.src === "dg") ? dgCredit() : ""}` : note ? `<p class="hnone">${note}</p>` : "";
          $$(".srow", res).forEach((el, i) => { el.onclick = () => { inp.blur(); const c = list[i]; seen.q = q; if (c.asIs) return addAsIs(c, el); answer([c, ...list.filter((x) => x !== c && !x.asIs)], false, evOf(), null, q); }; });
          $$(".srow .btn", res).forEach((b, i) => { b.onclick = (e) => { e.stopPropagation(); inp.blur(); const c = list[i], mine = mineOf(c); if (mine) return found(mine); if (c.asIs) return addAsIs(c, b); if (c.src === "dg" && (c.some || c.n !== 1)) { seen.q = q; return answer([c, ...list.filter((x) => x !== c && !x.asIs)], false, evOf(), null, q); } add(c, "", null, b); }; }); }; // more than one pressing: say which one before it goes in
        const look = async (now) => { clearTimeout(tm); const my = ++sn; clr.hidden = !q; res.style.pointerEvents = "none"; // rows of the last search can't be touched until the new ones arrive
           if (q.trim().length < 2) return paint([], ""); if (dgLink(q)) { if (!now) await new Promise((k) => { tm = setTimeout(k, 320); }); if (my !== sn || !here()) return; res.style.pointerEvents = ""; return linkCard(res, q, { pic: pic ? shrink(pic) : "", code: seen.code || "" }); } if (!now) await new Promise((k) => { tm = setTimeout(k, 320); }); if (my !== sn || !here()) return;
          if (!res.querySelector(".srow")) res.innerHTML = wait(t("chipLook")); const digits = q.replace(/[\s-]/g, ""), code = /^\d{8,14}$/.test(digits); let l = [], bad = "";
          try { const ask = code ? codeOnline(V.canon(digits)) : textOnline(q, false); ask.catch(() => 0); l = await within(ask, 15000, null); if (!l) { l = []; bad = "helpSlow"; } } catch (e) { bad = /^lnk|^busy$/.test(e.message) ? e.message : "helpSlow"; } if (bad && !/^lnk/.test(bad)) { const k = dgLink(q); if (k && k.id) { l = Object.assign([asLink(k, true)], { note: "lnkOff" }); bad = ""; } } if (my !== sn || !here()) return;
          if (l.length === 1 && l[0].exact) { inp.blur(); seen.q = q; return answer(l, !l[0].some, evOf(), null, l[0].artist + " " + l[0].title); }
          paint(l, t(bad || "helpNone")); if (l.note) res.insertAdjacentHTML("afterbegin", `<p class="hnone">${t(l.note)}</p>`); if (l.more) res.insertAdjacentHTML("beforeend", `<p class="hnone">${t("numMore", l.more)}</p>`); };
        const say = (txt) => { q = txt.replace(/\s+/g, " ").trim(); inp.value = q; look(true); };
        inp.oninput = () => { touched = true; picked.length = 0; $$(".hbox.on", out).forEach((b) => b.classList.remove("on")); q = inp.value; look(false); };
        $(".hq", out).onsubmit = (e) => { e.preventDefault(); inp.blur(); look(true); };
        clr.onclick = () => { touched = true; picked.length = 0; $$(".hbox.on", out).forEach((b) => b.classList.remove("on")); say(""); inp.focus(); };
        $('[data-a="again"]', out).onclick = resume; $('[data-a="close"]', out).onclick = closeModal; $('[data-a="hand"]', out).onclick = () => byHand(q);
        dgBind(out, { q: () => q, keep: () => ({ pic: pic ? shrink(pic) : "", code: seen.code || "" }), empty: () => inp.focus(), onText: (x) => { if (!here()) return; touched = true; if (dgLink(x)) { inp.value = q = ""; clr.hidden = true; linkCard(res, x, { pic: pic ? shrink(pic) : "", code: seen.code || "" }); } else say(x); res.scrollIntoView({ block: "start" }); } });
        let cut = null; const lens = $('[data-a="lens"]', out); if (lens) lens.onclick = async () => { if (lens.disabled) return; lens.disabled = true; const [x, y, w, h] = cut || [0, 0, 1, 1], k = Math.min(1, 1200 / Math.max(w * W, h * H)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * W * k)); c.height = Math.max(1, Math.round(h * H * k)); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(pic, x * W, y * H, w * W, h * H, 0, 0, c.width, c.height);
          await webAdd({ q: () => q, keep: () => ({ pic: shrink(pic), code: seen.code || "" }) }, b64(c, 0.88)); lens.disabled = false; };
        if (o.dg) setTimeout(() => $(".dgx", out)?.scrollIntoView({ block: "center" }), 60);
        if (pic) {
          const hp = $(".hpic", out), sel = $(".hsel", out); $("img", hp).src = pic.toDataURL("image/jpeg", 0.82); let d = null;
          const at = (e) => { const r = hp.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
          hp.onpointerdown = (e) => { inp.blur(); d = { a: at(e), b: null, x: e.clientX, y: e.clientY, box: e.target.closest(".hbox") }; try { hp.setPointerCapture(e.pointerId); } catch {} };
          hp.onpointermove = (e) => { if (!d || (!d.b && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10)) return; d.b = at(e); const [x, y] = d.a, [u, v] = d.b; sel.hidden = false; sel.style.cssText = `left:${pc(Math.min(x, u))};top:${pc(Math.min(y, v))};width:${pc(Math.abs(u - x))};height:${pc(Math.abs(v - y))}`; };
          hp.onpointercancel = () => { d = null; sel.hidden = true; };
          hp.onpointerup = () => { const g = d; d = null; if (!g) return; touched = true;
            if (!g.b) { if (!g.box) return; const l = boxes[+g.box.dataset.n], k = picked.indexOf(l); buzz("soft"); if (k < 0) picked.push(l); else picked.splice(k, 1); g.box.classList.toggle("on", k < 0); return say(picked.map((x) => x.text).join(" ")); }
            const x = Math.min(g.a[0], g.b[0]), y = Math.min(g.a[1], g.b[1]), w = Math.abs(g.a[0] - g.b[0]), h = Math.abs(g.a[1] - g.b[1]); if (w < 0.03 || h < 0.015) { sel.hidden = true; cut = null; if (lens) lens.textContent = t("lensGo"); return; } cut = [x, y, w, h]; if (lens) lens.textContent = t("lensCut"); circled(x, y, w, h, sel); };
          /** only what the finger circled, read again bigger */
          const circled = async (x, y, w, h, sel) => {
            buzz("soft"); picked.length = 0; $$(".hbox.on", out).forEach((b) => b.classList.remove("on")); const my = ++sn; res.innerHTML = wait(t("readingSlow"));
            const inside = seen.lines.filter((l) => l.x + l.w / 2 > x && l.x + l.w / 2 < x + w && l.y + l.h / 2 > y && l.y + l.h / 2 < y + h), px = Math.max(0, (x - 0.01) * W), py = Math.max(0, (y - 0.01) * H), pw = Math.min(W - px, (w + 0.02) * W), ph = Math.min(H - py, (h + 0.02) * H), k = Math.max(1, Math.min(4, 1200 / Math.max(pw, ph)));
            const c = document.createElement("canvas"); c.width = Math.round(pw * k); c.height = Math.round(ph * k); const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(pic, px, py, pw, ph, 0, 0, c.width, c.height);
            let l = []; try { l = PV() ? (await within(PV().analyze({ image: b64(c, 0.92), text: true, codes: false }), 8000, {})).lines || [] : await within(webRead(c), 20000, []); } catch {} if (my !== sn || !here()) return;
            const txt = [], put = (z) => { for (const r of z.filter((r) => (r.conf ?? 1) >= 0.25).sort((a, b) => (Math.abs(a.y - b.y) > 0.6 * Math.min(a.h, b.h) ? a.y - b.y : a.x - b.x))) { const s1 = RD.squash(r.text); if (s1 && !txt.some((o2) => RD.squash(o2).includes(s1))) txt.push(r.text); } }; put(l); if (!txt.length) put(inside);
            if (!txt.length) { res.innerHTML = `<p class="hnone">${t("helpNone")}</p>`; inp.focus(); return; } say(txt.join(" "));
          };
        }
        if (list.length) paint(list); else if (q) look(true);
        if (o.ai) { const tag = document.createElement("p"); tag.className = "hai"; tag.innerHTML = wait(t("helpAi")); res.before(tag); o.ai.then((j) => { tag.remove(); if (!here() || touched || !j || j.err || !(j.title || j.artist)) return; say([j.artist, j.title].filter(Boolean).join(" ")); }); }
        if (o.keys && !pic) setTimeout(() => here() && inp.focus(), 60);
      };
      const nothing = (why, q, o) => { buzz("warn"); missAdd({ why, code: seen.code || "", read: seen.lines.slice(0, 24).map((x) => x.text), asked: q || "", pic: seen.pic ? shrink(seen.pic, 360) : "" }); help(q, { why, ...o }); };
      const wait = (txt) => `<div class="lookw"><span></span>${txt}</div>`;

      const onCode = async (code, notMine) => {
        const mine = notMine ? null : st.records.find((r) => recCode(r) === code); if (mine && resting(mine.id)) return false;
        freeze(); if (mine) { found(mine, null, () => onCode(code, true)); return true; } // the same barcode on another pressing: "not this one" keeps looking
        if (!canAddRecord()) return true;
        seen = { pic: null, lines: [], q: "", code }; const n = ++run; buzz("tick"); sheet(wait(`${t("byCode")} ${esc(code)}`));
        const ev = RD.evidence([], [code]); let res = null, err = null; try { res = await identify(ev, null); } catch (e) { err = e; }
        if (!alive(n)) return true;
        if (res && notMine) res.ranked = res.ranked.filter((c) => !mineOf(c));
        if (res && res.ranked.length) answer(res.ranked, !res.ranked[0].some && (res.verdict.sure || res.ranked.length === 1), ev, null); else nothing(err && err.message === "busy" ? "busy" : err || !res || res.down ? "offline" : "noCode", "");
        return true;
      };

      /** one photo: your own covers, the phone's reading and the server's look at the picture, whichever names it first */
      const readPhoto = async (pic, f, read, flat) => {
        const n = ++run; freeze(pic); sheet(wait(t("reading"))); seen = { pic, lines: [], q: "" };
        // where each word is, 0…1 of the photo (the live camera measures heights against the width)
        const keep = (l, wide) => { const k = wide ? pic.width / pic.height : 1; seen.lines = (l || []).filter((x) => x && x.text).map((x) => ({ ...x, y: x.y * k, h: x.h * k })); };
        const lib = library().filter((e) => !reject.has(e.id));
        if (lib.length && f && f.length) { const [a, b] = V.rank(f, lib, 2), r = a && st.records.find((x) => x.id === a.id); if (r && a.score >= 0.66 && a.score - (b ? b.score : 0.3) >= 0.08) return found(r, f[0]); }
        if (!canAddRecord()) return;
        const srvR = server(), askAI = async () => (await srvR).ai ? aiName(pic).catch((e) => ({ err: e.message })) : null; let aiP = PV() ? null : askAI(); // with the phone's own reader the AI is only asked when that isn't enough
        let ev = null, res = null, busy = false;
        const look = async (e2) => { try { return await identify(e2, f); } catch (e) { busy = busy || e.message === "busy"; return { ranked: [], verdict: { sure: false } }; } };
        if (PV()) {
          const r = read || await PV().analyze({ image: b64(pic, 0.9), text: true, codes: true }).catch(() => null); if (!alive(n)) return;
          const codes = r ? [...new Set((r.codes || []).map(goodCode).filter(Boolean))] : []; if (codes.length) return void onCode(codes[0]);
          ev = RD.evidence((r && r.lines) || [], []); seen.cats = ev.cats; keep(r && r.lines, !!read);
        } else if (det) { const c = await det.detect(pic).then((l) => l.map(goodCode).find(Boolean), () => null); if (!alive(n)) return; if (c) return void onCode(c); }
        if (ev && !ev.empty) { res = await look(ev); if (!alive(n)) return; if (res.verdict.sure) return answer(res.ranked, true, ev, f); }
        // the phone read something: never keep anyone waiting for the AI. Ask now, and let it whisper if it knows
        if (PV() && ev && !ev.empty) { const q = ev.big.map((b) => b.text).join(" "), l = res ? res.ranked : []; if (l.length && l[0]._s >= 55) return answer(l, false, ev, f, q); return nothing(busy ? "busy" : !navigator.onLine || (res && res.down) ? "offline" : "", q, { list: l.filter((x) => x._s >= 25), ai: aiP ||= askAI() }); }
        const j = await (aiP ||= askAI()); if (!alive(n)) return;
        let ev2 = null, name = "";
        if (j && !j.err && (j.title || j.artist || j.catno)) {
          name = [j.artist, j.title].filter(Boolean).join(" ");
          const own = ev && ev.cats.length ? ev.cats : null; // a number read by the phone beats one the model saw
          ev2 = RD.evidence([{ text: j.artist, h: 0.2, conf: 1 }, { text: j.title, h: 0.19, conf: 1 }, { text: own ? "" : j.catno, h: 0.04, conf: 1 }].filter((l) => l.text), []);
          if (own) ev2.cats = own; else ev2.cats.forEach((c) => { c.weak = true; }); // the model can misread a number: it never makes an answer certain
          sheet(wait(esc(name || j.catno)));
          const r2 = await look(ev2); if (!alive(n)) return;
          const m2 = new Map(); [...r2.ranked, ...(res ? res.ranked : [])].forEach((c) => { const k = c.src + c.id; if (!m2.has(k)) m2.set(k, c); });
          const list = [...m2.values()].sort((a, b) => b._s - a._s); if (list.length) return answer(list, r2.verdict.sure && list[0] === r2.ranked[0], ev2, f, name);
          // named, but in no archive we can reach: it still goes into the crate
          if (j.title && j.confidence >= 0.6) return answer([{ src: "ph", id: uid(), title: j.title, artist: j.artist, year: j.year, label: j.label, catno: j.catno, fmt: "", cover: small(pic) }], false, ev2, f, name);
        } else if (!PV()) {
          sheet(wait(t("readingSlow"))); let lines = []; try { lines = await within(webRead(pic), 25000, []); if (flat && lines.length < 2) lines = await within(webRead(flat), 15000, lines); } catch {} if (!alive(n)) return;
          keep(lines); ev = RD.evidence(lines, []); if (!ev.empty) { res = await look(ev); if (!alive(n)) return; }
        }
        const q = name || (ev ? ev.big.map((b) => b.text).join(" ") : "");
        if (res && res.ranked.length && res.ranked[0]._s >= 45) return answer(res.ranked, res.verdict.sure, ev, f, q);
        nothing(busy || (j && j.err === "busy") ? "busy" : !navigator.onLine || (res && res.down) ? "offline" : "", q);
      };
      const small = (pic) => shrink(pic, 200);

      /** the same cover of yours, seen twice in a row and clearly ahead of the next one */
      const match = (f, lib) => {
        frame = f; const [a, b] = V.rank(f, lib, 2), s1 = a ? a.score : 0, gap = s1 - (b ? b.score : 0.3), r = a && st.records.find((x) => x.id === a.id);
        votes.push(r && s1 >= 0.55 ? a.id : null); if (votes.length > 4) votes.shift(); const same = votes.filter((x) => x && x === (a && a.id)).length;
        return r && same >= 2 && (f.quad ? s1 >= 0.6 && gap >= 0.08 : s1 >= 0.7 && gap >= 0.1) ? r : null;
      };
      // while you aim: barcodes and the covers you already own are recognised by themselves
      const tick = async () => {
        if (!camStream || paused) return; const t0 = performance.now();
        if (nat) { // the phone sends small pictures of the guide; barcodes arrive by themselves
          const src = natFrame; natFrame = null;
          const lib = src ? library().filter((e) => !reject.has(e.id) && !resting(e.id)) : [];
          if (lib.length) { const c = await imgCanvas("data:image/jpeg;base64," + src).catch(() => null); if (paused || !camStream) return;
            if (c) { const s = Math.min(c.width, c.height) / 1.16, h = match(V.ofFrame(c, { x: (c.width - s) / 2, y: (c.height - s) / 2, s }), lib); if (h) return found(h, frame[0]); } }
        } else if (v.readyState >= 2 && v.videoWidth) {
          if (det && !PV()) { try { const c = (await det.detect(v)).map(goodCode).find(Boolean); if (c && !paused) { if (c === lastCode && t0 - lastCodeAt < 1600) { if (await onCode(c)) return; } lastCode = c; lastCodeAt = t0; } } catch {} }
          if (PV() && !reading && t0 - lastRead > 600) { reading = true; lastRead = t0; const n = run;
            PV().analyze({ image: b64(grab(v, box(), 1000), 0.75), text: false, codes: true }).then((r) => { reading = false; if (paused || n !== run) return; const c = (r.codes || []).map(goodCode).find(Boolean); if (c) onCode(c); }, () => { reading = false; }); }
          if (paused || !camStream) return;
          const lib = library().filter((e) => !reject.has(e.id) && !resting(e.id));
          if (lib.length) {
            const r = match(V.ofFrame(v, box()), lib); if (r) return found(r, frame[0]);
          }
        }
        camLoop = setTimeout(tick, Math.max(40, 140 - (performance.now() - t0)));
      };
      /** the phone's own camera, behind the page: macro lens, focus where you touch, full-size photos */
      const startNative = async () => {
        const P = pvPlugin, offs = [], where = () => { const r = frameEl.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, frames: library().length > 0 }; };
        const on = async (n, fn) => offs.push(await P.addListener(n, fn));
        await on("camCode", (r) => { const c = goodCode(r); if (c && !paused) onCode(c); });
        await on("camFrame", (r) => { if (!paused) natFrame = r.image; });
        await on("camState", (r) => { if (!paused) msg.textContent = t({ dark: "stDark", move: "stMove", focus: "stFocus" }[r.s] || "scanTip"); });
        const aim = () => { if (out.hidden) P.camAim(where()).catch(() => {}); };
        const off = () => { removeEventListener("resize", aim); offs.forEach((o) => o.remove()); P.camStop().catch(() => {}); };
        document.documentElement.classList.add("camOn");
        let info; try { info = await P.camStart(where()); } catch (e) { off(); document.documentElement.classList.remove("camOn"); if (/denied/.test((e && e.message) || "")) throw e; return false; }
        if (!m.contains(cam)) { off(); document.documentElement.classList.remove("camOn"); return true; }
        liveOff = off; nat = P; camStream = { getTracks: () => [], getVideoTracks: () => [] }; cam.classList.add("nat"); addEventListener("resize", aim); setTimeout(aim, 400);
        if (info.torch) { const tb = $("#torch", m); tb.hidden = false; let lit = false; tb.onclick = () => { lit = !lit; tb.classList.toggle("on", lit); P.camTorch({ on: lit }); }; }
        // touch to focus, two fingers to zoom
        let k = 1, d0 = 0, k0 = 1, moved = false; const gap = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        cam.addEventListener("touchstart", (e) => { moved = e.touches.length > 1; if (moved) { d0 = gap(e); k0 = k; } }, { passive: true });
        cam.addEventListener("touchmove", (e) => { if (e.touches.length < 2 || !d0) return; e.preventDefault(); k = Math.max(1, Math.min(info.zoom || 4, k0 * gap(e) / d0)); P.camZoom({ k }); }, { passive: false });
        cam.addEventListener("click", (e) => { if (moved || paused || e.target.closest("button,label,.undo")) return; const r = document.createElement("i"); r.className = "fring"; r.style.left = e.clientX - cam.getBoundingClientRect().left + "px"; r.style.top = e.clientY - cam.getBoundingClientRect().top + "px"; cam.append(r); setTimeout(() => r.remove(), 900); P.camFocus({ x: e.clientX, y: e.clientY }); });
        return true;
      };
      /** in a browser: the lens that can focus up close, when the phone offers it (iPhone: "Back Triple / Dual Wide Camera", in any language) */
      const closeLens = async (s) => {
        const tr = s.getVideoTracks()[0]; if (!/iPhone/.test(navigator.userAgent) || !tr) return s;
        const d = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter((x) => x.kind === "videoinput" && !/front|frontal|avant|delantera/i.test(x.label));
        const best = d.find((x) => /tripl/i.test(x.label)) || d.find((x) => /(dual|doble|double|doppel|duplo)/i.test(x.label) && /(wide|angular|angle|weitwinkel)/i.test(x.label)); if (!best || tr.label === best.label) return s;
        tr.stop(); const n = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: best.deviceId }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }).catch(() => null);
        if (!n) return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        const t2 = n.getVideoTracks()[0], z = (t2.getCapabilities && t2.getCapabilities().zoom) || null; if (z && z.max >= 2 && z.min >= 1) t2.applyConstraints({ advanced: [{ zoom: 2 }] }).catch(() => {}); return n;
      };
      const startCam = async () => {
        if (pvCam) { try { if (await startNative()) return true; } catch { if (m.contains(cam)) { cam.classList.add("off"); msg.innerHTML = t("camNo"); } return false; } }
        try {
          const s = await closeLens(await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false }));
          if (!m.contains(cam)) { s.getTracks().forEach((x) => x.stop()); return false; }
          camStream = s; v.srcObject = s; await v.play();
        } catch { if (m.contains(cam)) { cam.classList.add("off"); msg.innerHTML = t("camNo"); } return false; }
        const track = camStream.getVideoTracks()[0], caps = (track.getCapabilities && track.getCapabilities()) || {};
        if ((caps.focusMode || []).includes("continuous")) track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
        if (caps.torch) { const tb = $("#torch", m); tb.hidden = false; let on = false; tb.onclick = () => { on = !on; tb.classList.toggle("on", on); track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {}); }; }
        return true;
      };
      shot.onclick = async () => {
        if (!camStream || paused) return; undo.hidden = true;
        if (nat) return shootNative(); if (!v.videoWidth) return; buzz("soft");
        const b = box(), f = V.ofFrame(v, b), whole = grab(v, b, 1600), big = await fullPhoto(b); // the picture is read as it is; the flattened sleeve is only a second try
        readPhoto(big || whole, f, null, f.quad ? V.flatten(v, f.quad.corners, 1100) : null);
      };
      const shootNative = async () => {
        paused = true; clearTimeout(camLoop); shot.disabled = true; msg.textContent = t("stFocus"); const n = run;
        const r = await within(nat.camShoot({}), 14000, null).catch(() => null); if (!m.contains(cam) || n !== run) return; buzz("soft");
        const pic = r && r.image ? await imgCanvas("data:image/jpeg;base64," + r.image).catch(() => null) : null; if (!m.contains(cam) || n !== run) return; if (!pic) return resume();
        const s = Math.min(pic.width, pic.height) / 1.16; readPhoto(pic, V.ofFrame(pic, { x: (pic.width - s) / 2, y: (pic.height - s) / 2, s }), r);
      };
      /** Android: a real photo instead of a frame of the video, when the browser can take it */
      const fullPhoto = async (b) => {
        if (!("ImageCapture" in window)) return null;
        try {
          const im = await within(new ImageCapture(camStream.getVideoTracks()[0]).takePhoto().then((x) => createImageBitmap(x)), 2500, null); if (!im) return null;
          const W = v.videoWidth, H = v.videoHeight, k = Math.max(im.width, im.height) / Math.max(W, H); if ((im.width > im.height) !== (W > H) || k < 1.2) return null;
          const e = Math.min(im.width, im.height, b.s * 1.2 * k), x = im.width / 2 + (b.x + b.s / 2 - W / 2) * k - e / 2, y = im.height / 2 + (b.y + b.s / 2 - H / 2) * k - e / 2, n = Math.round(Math.min(2000, e)), c = document.createElement("canvas"); c.width = c.height = n;
          const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, Math.max(0, Math.min(im.width - e, x)), Math.max(0, Math.min(im.height - e, y)), e, e, 0, 0, n, n); return c;
        } catch { return null; }
      };
      $("#sFile", m).onchange = async (e) => {
        const file = e.target.files[0]; e.target.value = ""; if (!file) return; const url = URL.createObjectURL(file);
        try { const big = await imgCanvas(url), k = Math.min(1, 1400 / Math.max(big.width, big.height)), c = document.createElement("canvas"); c.width = Math.round(big.width * k); c.height = Math.round(big.height * k); c.getContext("2d").drawImage(big, 0, 0, c.width, c.height);
          const s = Math.min(c.width, c.height); readPhoto(c, V.ofFrame(c, { x: (c.width - s) / 2, y: (c.height - s) / 2, s }, { dense: true })); } catch { nothing("readNo", ""); } finally { URL.revokeObjectURL(url); }
      };
      server(); learnCovers();
      camOk = await startCam(); if (!m.contains(cam)) return; if (camOk && !paused) resume();
      if (!PV()) detector().then((d) => { det = d; }).catch(() => {});
    });
    $("#modal").classList.add("full");
  }
  $("#scanBtn").onclick = $("#navScan").onclick = scanModal;
  // ------------------------------------------------------------ Discogs: link a collection, import it, fill tracklists in the background
  const DG = "https://api.discogs.com", dgName = (a) => String(a || "").replace(/\s\(\d+\)$/, "").replace(/\*$/, "");
  // Personal access is session-only. No shared credentials in web or native bundles.
  let sessionToken = "";
  const dgAuth = () => sessionToken;
  function discogsFetch(url) {
    const target = new URL(url);
    if (target.origin !== DG || target.username || target.password) throw new Error("net");
    const direct = () => { const headers = { Accept: "application/vnd.discogs.v2.discogs+json" }; if (sessionToken) headers.Authorization = "Discogs token=" + sessionToken;
      return fetch(target.href, { headers, credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer" }); };
    if (sessionToken) return direct();
    const p = target.pathname, rel = p.match(/^\/releases\/(\d+)$/);
    const via = p === "/database/search" ? "/s" + target.search : rel ? "/r/" + rel[1] : "";
    if (!via) return direct();
    return fetch(API + via);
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
  /** what tells one pressing from another: number and country */
  const pressOf = (b) => { const c = ((b.labels || [])[0] || {}).catno, o = {}; if (c && c.toLowerCase() !== "none") o.catno = c; if (b.country) o.country = b.country; return o; };
  function dgRecord(b, extra = {}) {
    const artist = (b.artists || []).map((a, i, A) => dgName(a.anv || a.name) + (i < A.length - 1 ? ` ${a.join && a.join !== "," ? a.join + " " : ", "}`.replace(/\s+,/, ",") : "")).join("").replace(/\s+/g, " ").trim();
    return { id: uid(), discogsId: b.id, artist, title: b.title || "", label: ((b.labels || [])[0] || {}).name ? dgName(b.labels[0].name) : "", year: b.year ? String(b.year) : "", ...pressOf(b),
      genre: [...(b.styles || []), ...(b.genres || [])].slice(0, 2).join(", "), cover: b.cover_image || b.thumb || "", tracks: [], dgPending: true, added: Date.now(), ...extra };
  }
  function dgAdd(list) {
    const have = new Set(st.records.map((r) => r.discogsId).filter(Boolean)); let fresh = list.filter((r) => !have.has(r.discogsId)); const known = list.length - fresh.length;
    if (fresh.length) { const back = new Set(fresh.map((r) => r.discogsId)); st.dgSkip = (st.dgSkip || []).filter((id) => !back.has(id)); }
    const capped = false; fresh.forEach((r) => { r.dgColl = true; });
    st.records.push(...fresh); if (!save()) { const no = new Set(fresh); st.records = st.records.filter((x) => !no.has(x)); renderCrate(); return { added: 0, known, capped }; } renderCrate(); dgFill(); learnCovers(); return { added: fresh.length, known, capped };
  }
  /** our catalogue only knows the album's list: the pressing you chose is asked for by its number, one by one, at Discogs itself. No answer: the album's list stays, and says so */
  let dgCool = 0;
  /** one release, straight from Discogs. In the app the phone asks (its own voice, no browser rules); elsewhere the browser does */
  async function dgOne(id) {
    if (Date.now() < dgCool || !navigator.onLine) return null; const url = `${DG}/releases/${id}`, H = nativePlugin("CapacitorHttp"); let j = null, code = 0;
    if (H && H.get) try { const a = await within(H.get({ url, headers: { Accept: "application/json", "User-Agent": `PolarisSelector/${VER} +https://polarissoundlab.com` }, connectTimeout: 8000, readTimeout: 9000 }), 10000, null); if (a) { code = a.status; if (code === 200) j = typeof a.data === "string" ? JSON.parse(a.data) : a.data; } } catch {}
    if (!j && code !== 429 && code !== 404) { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 9000); try { const a = await fetch(url, { headers: { Accept: "application/json" }, credentials: "omit", referrerPolicy: "no-referrer", signal: ctl.signal }); code = a.status; if (a.ok) j = await a.json(); } catch {} finally { clearTimeout(tm); } }
    if (!j) dgCool = Date.now() + (code === 429 ? 65e3 : 8e3); return j && j.id === id && j.title ? j : null;
  }
  const dgFmt = (j) => (j.formats || []).map((f) => [(+f.qty > 1 ? f.qty + "× " : "") + (f.name === "Vinyl" && (f.descriptions || []).length ? "" : f.name), ...(f.descriptions || [])].filter((x) => x.trim()).join(", ").replace("× , ", "× ")).join(" + ").slice(0, 120);
  async function pressDG(id) { const j = await dgOne(id); return j ? { own: true, sure: true, title: j.title, artists: j.artists, year: j.year, country: j.country, labels: j.labels, tracklist: j.tracklist || [], fmt: dgFmt(j), identifiers: j.identifiers || [] } : {}; }
  /** records without an album number were filed together by artist in our catalogue: they are different records, so neither the title nor the songs of the group can be trusted */
  const loose = (j) => !!j && !j.master_id && j.n > 1 && !j.own;
  /** the songs of the right pressing take the place of the other's. What you measured comes along with the song of the same name, and what has no place here is kept aside in case you change back */
  function newSongs(r, list) {
    const old = r.tracks || [], pool = [...old, ...(r.trkPrev || [])], used = new Set(), nm = (x) => RD.squash(x.title || ""), at = new Map();
    r.tracks = list.map((n, k) => { const i = pool.findIndex((x, z) => !used.has(z) && nm(x) && nm(x) === nm(n)); if (i < 0) return n; used.add(i); if (i < old.length) at.set(i, k); const o = { ...pool[i], pos: n.pos, title: n.title }; if (n.len) o.len = n.len; else delete o.len; return o; });
    const left = pool.filter((x, i) => !used.has(i) && (x.bpm || x.key || x.energy || x.fire)).slice(0, 40); if (left.length) r.trkPrev = left; else delete r.trkPrev;
    for (const s of st.log || []) for (const x of s.tracks || []) if (x.rid === r.id && x.ti >= 0 && x.ti < old.length) x.ti = at.has(x.ti) ? at.get(x.ti) : -1; // your logged mixes keep pointing at their song
  }
  let dgRunning = false, dgTm = 0;
  /** the details come in behind. They only fill what is empty; a failure is written down and tried again later, never forgotten */
  async function dgFill() {
    if (dgRunning) return; dgRunning = true; clearTimeout(dgTm);
    try {
      for (;;) {
        const wait1 = st.records.filter((x) => x.dgPending && x.discogsId), r = wait1.find((x) => (x.dgAt || 0) <= Date.now());
        if (!r) { if (wait1.length) dgTm = setTimeout(dgFill, Math.max(3000, Math.min(...wait1.map((x) => x.dgAt)) - Date.now())); break; }
        const m = $("#crateMeter"); if (m && location.hash.replace("#", "") !== "oracle") m.innerHTML = `<b>${st.records.length}</b> · ${t("dgTracks", wait1.length)}`;
        const id0 = r.discogsId;
        try {
          if (!navigator.onLine) throw new Error("net");
          let j = await dgGet(`${DG}/releases/${id0}`); const tracks = []; if (r.how && !r.dgAny && j.n > 1 && !j.own && r.discogsId === id0) j = { ...j, ...(await pressDG(id0)) }; if (loose(j)) j = { ...j, tracklist: [], mixed: 1 }; if (r.discogsId !== id0 || !st.records.includes(r)) continue; // the pressing changed while we asked: this answer is of another record
          (j.tracklist || []).forEach((tr) => { const one = (z) => tracks.push({ pos: z.position || "", title: z.title, bpm: 0, key: "", energy: 0, ...(secsOf(z.duration) ? { len: secsOf(z.duration) } : {}) }); if (tr.type_ === "index" && tr.sub_tracks) tr.sub_tracks.forEach(one); else if (tr.type_ !== "heading") one(tr); });
          const own = !!j.own || !(j.n > 1), theirs = !(r.tracks || []).length; // the songs of this very pressing, or the album's
          if (j.fmt && !r.dgAny) r.fmt = j.fmt; if (j.mixed && r.trkAlb) r.mix = 1; if ((j.sure || r.mix && !j.mixed) && !r.hand && !r.dgAny && j.title && RD.squash(r.title) !== RD.squash(j.title)) { r.title = j.title; const by = (j.artists || []).map((a) => dgName(a.anv || a.name)).join(", "); if (by) r.artist = by; if (r.cvk !== "press") { r.cover = ""; delete r.cvk; delete r.cvAt; } } // it had come in with the name of another record
          if (j.mixed && r.trkAlb && r.how) { const had = r.tracks || []; if (had.some((x) => x.bpm || x.key || x.energy || x.fire)) r.trkPrev = had; r.tracks = []; delete r.trkAlb; r.trkTry = Date.now(); } // better no songs than another record's
          if (tracks.length && (theirs || !r.dgAny && r.trkAlb && own || r.trkOld && !r.dgAny)) { newSongs(r, tracks); if (r.dgAny || !own) r.trkAlb = 1; else delete r.trkAlb; } delete r.trkOld; if (!j.mixed) delete r.mix; if (j.master_id) r.master ||= j.master_id;
          if (r.ttlTmp) { r.title = j.title || r.title; r.artist ||= (j.artists || []).map((a) => dgName(a.anv || a.name)).join(", "); delete r.ttlTmp; }
          if (!r.dgAny) { const o = pressOf(j); r.catno ||= o.catno || ""; r.country ||= o.country || ""; r.year ||= j.year ? String(j.year) : ""; r.label ||= dgName(((j.labels || [])[0] || {}).name); const bc = (j.identifiers || []).find((x) => x.type === "Barcode"); if (bc && !r.barcode) r.barcode = bc.value.replace(/\D/g, ""); }
          if (!r.genre && j.styles) r.genre = j.styles.slice(0, 2).join(", ");
          if (!isWeb(r.cover) && j.images && j.images[0]) { const u = j.images[0].uri150 || j.images[0].uri || ""; if (isWeb(u)) { if (!photoOf(r) || pics.mem.has(r.id) || r.ph || await pics.put(r.id, photoOf(r))) { r.cover = u; r.cvk = "dg"; } } }
          delete r.dgPending; delete r.dgAt; delete r.dgN; delete r.dgGone;
        } catch (e) {
          if (r.discogsId !== id0) continue;
          if (e.message === "nouser") { delete r.dgPending; delete r.dgAt; delete r.dgN; r.dgGone = 1; } // it answered: it doesn't have it
          else { r.dgN = (r.dgN || 0) + 1; r.dgAt = Date.now() + [1, 5, 30, 360][Math.min(r.dgN, 4) - 1] * 6e4; if (!navigator.onLine) for (const x of wait1) x.dgAt = Math.max(x.dgAt || 0, r.dgAt); }
        }
        save(); freshen(r);
        await new Promise((ok) => setTimeout(ok, sessionToken ? 1100 : 250));
      }
      renderCrate(); learnCovers();
    } finally { dgRunning = false; }
  }
  const secsOf = (x) => { const p = String(x || "").split(":").map(Number); return p.length > 1 && p.every((n) => n >= 0) ? p.reduce((a, b) => a * 60 + b, 0) : 0; };
  /** records that once lost their pending mark to a failure get it back */
  const refill = () => { let n = 0; for (const r of st.records) if (r.discogsId && !r.demo && !r.dgPending && !r.dgGone && (!(r.tracks || []).length || r.trkAlb && !r.dgAny && (r.trkTry || 0) < Date.now() - DAY / 4 && (r.trkTry = Date.now()))) { r.dgPending = true; n++; } if (n) save(); dgFill(); };
  addEventListener("online", () => { for (const r of st.records) delete r.dgAt; dgFill(); findCovers(); setTimeout(recheck, 8000); });
  /** the catalogue grows and gets corrected; a record saved before that deserves another look. Once each, quietly, in the background:
      the ones it didn't have are asked for again every few days, and a list of songs that belongs to another record gives way to its own.
      What you wrote by hand is never touched, and what you measured comes along or is kept aside */
  let checking = false;
  /** the songs were another record's, but you measured with yours on the platter: what you measured on A1 is A1's. The list from before is kept, one touch away */
  function placeSongs(r, list) {
    const old = r.tracks || [], ps = (x) => String(x.pos || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^([A-Z])1$/, "$1"), at = new Map(), used = new Set(), good = (x) => x.bpm || x.key || x.energy || x.fire;
    const next = list.map((n, k) => { const i = old.findIndex((x, z) => !used.has(z) && ps(x) && ps(x) === ps(n)); if (i < 0) return n; used.add(i); at.set(i, k); return { ...old[i], pos: n.pos, title: n.title, ...(n.len ? { len: n.len } : {}) }; });
    const left = old.filter((x, i) => !used.has(i) && good(x)).slice(0, 40); if (left.length) r.trkPrev = [...left, ...(r.trkPrev || [])].slice(0, 40);
    r.trkWas = { tracks: old, title: r.title, artist: r.artist }; r.tracks = next;
    for (const s of st.log || []) for (const x of s.tracks || []) if (x.rid === r.id && x.ti >= 0 && x.ti < old.length) x.ti = at.has(x.ti) ? at.get(x.ti) : -1;
  }
  async function recheck() {
    if (checking || !navigator.onLine) return; checking = true; let fixed = 0, dirty = 0;
    try {
      for (const id of st.records.map((r) => r.id)) {
        const due = (r) => r && r.discogsId && !r.demo && !r.dgAny && !r.dgPending && r.chk !== 1 && !(r.chk > Date.now()), r = st.records.find((x) => x.id === id); if (!due(r)) continue;
        while (dgRunning) await new Promise((ok) => setTimeout(ok, 2000)); if (!navigator.onLine) break;
        const id0 = r.discogsId; let j = null, a = null; try { a = await fetch(`${API}/r/${id0}`); if (a.ok) j = await a.json(); } catch {}
        if (!a || a.status === 429 || a.status >= 500) break; // not now: the next start goes on from here
        if (r.discogsId !== id0 || !st.records.includes(r) || !due(r)) continue;
        if (!j || !j.own) r.chk = Date.now() + 3 * DAY;
        else {
          const sq = (z) => RD.squash(z || ""), list = (j.tracklist || []).filter((x) => x.title), now = (r.tracks || []).map((x) => sq(x.title)).filter(Boolean), its = new Set(list.map((x) => sq(x.title)));
          const lost = !!r.dgGone, other = now.length && !now.some((x) => its.has(x)), none = !(r.tracks || []).length, was = JSON.stringify([r.title, r.artist, r.tracks]);
          if (list.length && !r.handT && (other || none)) (none ? newSongs : placeSongs)(r, list.map((x) => ({ pos: x.position || "", title: x.title, bpm: 0, key: "", energy: 0, ...(secsOf(x.duration) ? { len: secsOf(x.duration) } : {}) })));
          if (!r.hand && (r.ttlTmp || r.mix || other && !r.handT) && j.title && sq(r.title) !== sq(oneName(j.title))) { r.title = oneName(j.title); const by = (j.artists || []).map((x) => dgName(x.anv || x.name)).join(", "); if (by) r.artist = by; if (!j.master_id && r.cvk !== "press") { r.cover = ""; delete r.cvk; delete r.cvAt; } }
          if (lost) { delete r.dgGone; r.dgPending = true; } // the rest of its details come in the usual way
          delete r.mix; delete r.trkAlb; if (j.fmt) r.fmt ||= j.fmt; r.chk = 1; if (lost || was !== JSON.stringify([r.title, r.artist, r.tracks])) { fixed++; freshen(r); }
        }
        if (++dirty % 15 === 0) save(); await new Promise((ok) => setTimeout(ok, 900));
      }
    } finally { checking = false; if (dirty) { if (save() && fixed) { renderCrate(); told(t("fixedN", fixed)); findCovers(); } dgFill(); } }
  }
  function csvRows(text) {
    const h1 = text.slice(0, text.search(/[\r\n]|$/)), sep = [",", ";", "\t"].sort((a, b) => h1.split(b).length - h1.split(a).length)[0]; // Excel in Spanish writes ";"
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); } return rows.filter((r) => r.some((x) => x.trim()));
  }
  function discogsModal() {
    const d = st.discogs || {};
    modal(`<div class="pro"><h2>${t("dgH")}</h2><p class="lede">${t("dgL")}</p><p class="lede" style="font-size:13px">${t("dgOwn")}</p>
      <form id="dgF" class="keyform" style="border:0;padding-top:0"><label class="mono" style="font-size:10.5px;letter-spacing:.12em">${t("dgUser")}<input id="dgU" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(d.user || "")}" required></label>
      <details open><summary class="mono" style="font-size:10.5px;letter-spacing:.12em;cursor:pointer">${t("dgToken")}</summary><input id="dgT" type="password" autocomplete="off" spellcheck="false" style="margin-top:6px"><p class="lede" style="font-size:12.5px;margin:6px 0 0">${t("dgTokenHow")}</p></details>
      <button class="btn gold big">${d.user ? t("dgSync") : t("dgGo")}</button><p id="dgM" class="lede" role="status"></p></form>${dgCredit()}
      <label class="btn ghost sm" style="margin-top:6px;white-space:normal;text-align:left;line-height:1.3">${t("dgCsv")}<input type="file" id="dgCsv" accept=".csv,text/csv" hidden></label></div>`, (m) => {
      $("#dgT", m).value = sessionToken;
      const msg = $("#dgM", m), done = (res) => { msg.innerHTML = res.added ? t("dgDone", res.added, res.known) + (res.capped ? " " + t("dgLimit", FREE.records) : "") : t("dgNone"); if (res.added) told(t("added")); };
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
        const f = e.target.files[0]; if (!f) return; let text = await f.text(); if (text.includes("\ufffd")) text = new TextDecoder("windows-1252").decode(await f.arrayBuffer()); // saved again by an old Excel
        const rows = csvRows(text.replace(/^\ufeff/, "")), head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
        const col = (n) => head.indexOf(n), iA = col("artist"), iT = col("title"), iL = col("label"), iY = col("released"), iR = col("release_id"), iC = col("catalog#");
        if (iT < 0 || iR < 0) { msg.textContent = t("badFile"); return; }
        const list = rows.map((r) => dgRecord({ id: +r[iR], title: r[iT], year: r[iY], artists: [{ name: r[iA] }], labels: [{ name: (r[iL] || "").split(",")[0].trim(), catno: (r[iC] || "").split(",")[0].trim() }] })).filter((r) => r.discogsId);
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
  setTimeout(refill, 3000); setTimeout(recheck, 12000);
  $("#manual").onclick = () => { if (!canAddRecord()) return; const rec = { id: uid(), artist: "", title: "", tracks: [{ pos: "A1", title: "", bpm: 0, key: "", energy: 0 }], added: Date.now(), _new: true }; editRecord(rec); };

  // ------------------------------------------------------------ a record, to read. Changing it is another screen
  const clock = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  /** the state of what we know, said plainly: [class, text, can it be retried?] */
  function stateOf(r) {
    if (r.demo) return ["", ""]; if (r.dgPending) return ["wait", t(r.dgAt > Date.now() || !navigator.onLine ? "stLater" : "stWait"), r.dgAt > Date.now()];
    if (r.dgAny || r.dgGuessRelease || r.master && !r.discogsId) return ["pend", t("stAny")]; if (r.dgGone) return ["pend", t("stGone"), true];
    return ["ok", t(r.how === "link" ? "stLink" : r.how === "pick" ? "stPick" : r.how === "only" ? "stOnly" : r.discogsId ? "stCat" : r.mbid ? "stMb" : "stHand")];
  }
  const chipsOf = (x) => `${x.bpm ? `<span class="tag b">${Math.round(x.bpm * 10) / 10}</span>` : ""}${x.key ? keyChip(x.key) : ""}${x.fire ? `<span class="tag f">✦</span>` : ""}`;
  /** a card on screen repaints itself when something new arrives, unless you are in the middle of something */
  function freshen(r) { const el = $("#mbody .rd"); if (!$("#modal").hidden && el && el.dataset.id === r.id && !el.dataset.busy) { const b = $(".mbox"), y = b.scrollTop; openRecord(r); b.scrollTop = y; } }
  function openRecord(r, o = {}) {
    const own = photoOf(r), art = isWeb(r.cover), showsOwn = coverSrc(r) === own && own, [cls, said, again] = stateOf(r), url = r.dgUrl || (r.discogsId && !r.dgAny ? `https://www.discogs.com/release/${r.discogsId}` : r.master ? `https://www.discogs.com/master/${r.master}` : "");
    const facts = [["year", r.year], ["countryL", r.country], ["label", r.label], ["catnoL", r.catno], ["fmtL", r.fmt], ["discsL", r.discs], ["codeL", r.barcode], ["genre", r.genre]], got = facts.filter((x) => x[1]), tr = r.tracks || [];
    const miss = r.discogsId && !r.dgPending && !r.dgGone && !r.dgAny ? facts.filter((x) => !x[1] && x[0] !== "genre").map((x) => t(x[0]).toLowerCase()).concat(tr.length && !tr.some((x) => x.len) ? [t("durL")] : []) : [];
    let side = ""; const row = (x, i) => { const sd = (String(x.pos || "").match(/^([A-Z]{1,2})\d*$/i) || [])[1]; const h = sd && sd.toUpperCase() !== side ? ((side = sd.toUpperCase()), `<h4>${t("sideH", side)}</h4>`) : "";
      return `${h}<div class="rt"><i>${esc(x.pos || "·")}</i><span>${esc(x.title || t("track"))}${x.len ? `<small>${clock(x.len)}</small>` : ""}</span><em>${chipsOf(x)}${x.key ? "" : `<button class="meas" data-m="${i}" aria-label="${t("noKey")}. ${t("measure")}: ${esc(x.title || x.pos || "")}">${t("noKey")} <b>${t("measure")}</b></button>`}</em></div>`; };
    modal(`<article class="rd" data-id="${esc(r.id)}"><div class="rdc">${coverHtml(r, "cover big")}<p class="rdcap"><span>${t(showsOwn ? (r.pk === "label" ? "myLabel" : "myPhoto") : art && coverSrc(r) ? (r.cvk === "press" ? "artEd" : /discogs/.test(r.cover) || r.cvk === "dg" ? "artDg" : "artAlb") : "noArt")}</span>${own && art ? `<button data-a="flip">${t(showsOwn ? "useArt" : "useMine")}</button>` : ""}${showsOwn ? `<button data-a="kind">${t(r.pk === "label" ? "isSleeve" : "isLabel")}</button>` : ""}<label class="lk">${t(own ? "newPic" : "takePic")}<input type="file" accept="image/*" hidden></label></p></div>
      <div class="rdh"><h2>${esc(r.title || "")}</h2><p class="rdby">${esc(r.artist || "")}</p>
      ${said ? `<p class="rdst ${cls}" role="status">${said}${again ? ` <button data-a="again">${t("retry")}</button>` : ""}</p>` : ""}
      <div class="actions">${cls === "pend" && !r.dgGone ? `<button class="btn gold" data-a="ed">${t("pickMine")}</button><button class="btn" data-a="edit">${t("editB")}</button>` : `<button class="btn gold" data-a="edit">${t("editB")}</button>${r.demo ? "" : `<button class="btn" data-a="ed">${t("chgEd")}</button>`}`}</div></div>
      <div class="rdEd" hidden></div>
      ${got.length ? `<dl>${got.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
      <h3>${st.lang === "es" ? "Canciones" : "Tracks"}</h3>${tr.length ? tr.map(row).join("") + (r.trkAlb && !r.demo ? `<p class="rdn">${t("trkAlb")}</p>` : "") : `<p class="rdn">${t("noTrk")}</p>`}<div class="readout" id="rdL"></div>
      ${r.trkWas ? `<p class="rdn">${t("trkFix")} <button class="lk" data-a="was">${t("trkBack")}</button></p>` : ""}${r.notes ? `<h3>${t("notes")}</h3><p class="rdnotes">${esc(r.notes)}</p>` : ""}${miss.length ? `<p class="rdn">${t("missing", miss.join(", "))}</p>` : ""}
      <div class="rdf">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${t("seeDg")} ↗</a>` : ""}<button data-a="stk">${t("stkOne")}</button><button data-a="copy">${t("otherCopy")}</button></div>${r.discogsId ? dgCredit() : ""}</article>`, (m) => {
      const el = $(".rd", m), on = (a, fn) => { const b = $(`[data-a="${a}"]`, m); if (b) b.onclick = () => fn(b); }, put = () => { save(); recolour((x) => x === r); renderCrate(); openRecord(r); };
      on("edit", () => editRecord(r)); on("stk", () => stickerModal(r)); on("copy", () => { const z = copyOf(r); if (z) { told(t("copyAdded")); openRecord(z); } });
      on("flip", () => { if (showsOwn) delete r.mine; else r.mine = 1; if (showsOwn) badImg.delete(r.cover); put(); }); on("kind", () => { if (r.pk === "label") delete r.pk; else r.pk = "label"; put(); });
      on("was", () => { const w = r.trkWas; r.tracks = w.tracks; r.title = w.title; r.artist = w.artist; delete r.trkWas; r.hand = r.handT = 1; put(); });
      on("again", () => { delete r.dgAt; delete r.dgGone; r.dgPending = true; save(); openRecord(r); dgFill(); });
      $(".lk input", m).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); try { const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), d = shrink(im); if (!(await keepPhoto(r, d))) throw 0; r.mine = 1; put(); } catch { toast(t("picBad")); } finally { URL.revokeObjectURL(u); } };
      $$(".meas", m).forEach((b) => b.onclick = () => { const x = tr[+b.dataset.m], box1 = $("#rdL", m); el.dataset.busy = 1; b.closest(".rt").after(box1); listen(box1, (res) => { Object.assign(x, { bpm: res.bpm || x.bpm, key: res.key || x.key, energy: res.energy || x.energy }); if (save()) told(t("saved")); delete el.dataset.busy; renderCrate(); if (el.isConnected) openRecord(r); }, r.genre); });
      const ed = async () => {
        const p = $(".rdEd", m), x = trip.get(), back = o.back && x && x.rid === r.id; if (!p.hidden) { p.hidden = true; delete el.dataset.busy; return; } el.dataset.busy = 1; p.hidden = false;
        p.innerHTML = back ? `<div class="lnk"></div>${dgSteps(true)}<div class="eds"></div>` : `<div class="eds"></div><div class="lnk"></div>${dgSteps()}`; dgBind(p, { q: () => [r.artist, r.title, r.catno].filter(Boolean).join(" "), rec: r, keep: () => ({ rid: r.id }), onText: (z) => linkCard($(".lnk", p), z, {}, r) }); p.scrollIntoView({ block: "start" });
        const id = r.discogsId || r.dgGuessRelease; if (!id || r.dgGone) return; const box1 = $(".eds", p); box1.innerHTML = `<div class="lookw"><span></span>${t("chipLook")}</div>`; const l = await within(pressings(id).catch(() => []), 9000, []); if (!box1.isConnected) return; if (!l.length) { box1.innerHTML = ""; return; }
        box1.innerHTML = `<p class="skick">${t("edList")} · ${l.length}</p>${l.length > 8 ? `<input class="efil" placeholder="${t("edFilter")}" autocapitalize="none" autocomplete="off" spellcheck="false">` : ""}<div class="slist"></div>`;
        const show = (q) => { const w = fold(q).split(/\s+/).filter(Boolean); $(".slist", box1).innerHTML = l.filter((e) => { const h = fold([e.year, e.label, e.catno, e.country, RD.catKey(e.catno)].join(" ")); return w.every((y) => h.includes(y)); }).slice(0, 80).map((e) => `<button class="erow${!r.dgAny && e.id === r.discogsId ? " hit" : ""}" data-id="${e.id}"><b>${esc(e.year || "–")}</b><span>${esc([e.label, e.catno].filter(Boolean).join(" · "))}</span><small>${esc(e.country)}</small></button>`).join("");
          $$(".erow", box1).forEach((b) => b.onclick = () => { if (setEdition(r, { ...l.find((e) => e.id === +b.dataset.id), some: false, picked: true }, b)) { told(t("edSet")); openRecord(r); } }); };
        show(""); const i = $(".efil", box1); if (i) i.oninput = () => show(i.value);
      };
      on("ed", ed); if (o.ed) ed();
    });
  }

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
        <label>${t("catnoL")}<input id="eCat" value="${esc(r.catno || "")}"></label><label>${t("countryL")}<input id="eCountry" value="${esc(r.country || "")}"></label>
        <label>${t("genre")}<input id="eGenre" value="${esc(r.genre || "")}" placeholder="house, disco…"></label>
      </div></div>
      ${r.dgAny ? `<p class="pend">${t("edPend")}</p>` : ""}<div class="trk trh"><span>${t("side")}</span><span>${t("track")}</span><span>${t("bpm")}</span><span>${t("key")}</span><span>${t("energy")}</span><span></span><span></span><span></span></div>
      <div id="eTracks">${(r.tracks || []).map(row).join("")}</div>
      <button class="btn ghost sm" id="eAdd">${t("addTrack")}</button>
      <div id="eListen" class="readout"></div>
      <label style="display:block;margin-top:14px;font-size:12px;color:var(--mute)">${t("notes")}<textarea id="eNotes" rows="2">${esc(r.notes || "")}</textarea></label>
      <div class="actions"><button class="btn gold" id="eSave">${t("save")}</button>${isNew ? "" : `<button class="btn" id="eStk">${t("stkOne")}</button><button class="btn ghost" id="eDel">${t("del")}</button>`}</div>`, (m) => {
      const tracks = (r.tracks || []).map((x) => ({ ...x })), was0 = { tracks: JSON.stringify(tracks) }; for (const k of ["artist", "title", "label", "year", "genre", "catno", "country", "notes"]) was0[k] = String(r[k] || "").trim(); was0.notes = r.notes || ""; was0.genre = was0.genre.toLowerCase();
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
          }, $("#eGenre", m).value || r.genre);
        });
      };
      bind();
      $("#eAdd", m).onclick = () => { tracks.push({ pos: "", title: "", bpm: 0, key: "", energy: 0 }); $("#eTracks", m).insertAdjacentHTML("beforeend", row(tracks[tracks.length - 1], tracks.length - 1)); bind(); };
      const keepIt = () => {
        if ($("#eCat", m).value.trim() && $("#eCat", m).value.trim() !== (r.catno || "") && r.dgAny) { delete r.dgAny; r.dgGuessRelease = r.discogsId; delete r.discogsId; } // you wrote your record's number: the pressing we had guessed is no longer its name, only its album
        // only what you changed is written: what arrived meanwhile from the catalogue stays
        const now = { artist: $("#eArtist", m).value.trim(), title: $("#eTitle", m).value.trim(), label: $("#eLabel", m).value.trim(), year: $("#eYear", m).value.trim(), genre: $("#eGenre", m).value.trim().toLowerCase(), catno: $("#eCat", m).value.trim(), country: $("#eCountry", m).value.trim(), notes: $("#eNotes", m).value };
        for (const k in now) if (isNew || now[k] !== was0[k]) r[k] = now[k]; if (!isNew && (now.title !== was0.title || now.artist !== was0.artist)) { delete r.ttlTmp; delete r.mix; r.hand = 1; }
        if (isNew || JSON.stringify(tracks) !== was0.tracks) { const said = (l) => l.map((x) => (x.pos || "") + "|" + (x.title || "")).join("\n"); if (!isNew && said(tracks) !== said(JSON.parse(was0.tracks))) { delete r.trkAlb; delete r.trkOld; r.handT = 1; } r.tracks = tracks.filter((x) => x.title || x.bpm || x.key); } // songs you wrote are yours: no list from outside takes their place
        const pic0 = r._pic; delete r._pic; delete r._new; if (isNew) st.records.push(r); if (pic0) keepPhoto(r, pic0).then(() => recolour((x) => x === r));
        if (!save()) { if (isNew) st.records = st.records.filter((x) => x !== r); return false; } // the red notice says it wasn't saved, and what you wrote stays on screen
        closeModal(); told(t("saved")); renderCrate(); if (!isNew) openRecord(r); return true;
      };
      $("#eSave", m).onclick = keepIt;
      const stk = $("#eStk", m); if (stk) stk.onclick = () => { if (keepIt()) stickerModal(r); };
      const del = $("#eDel", m); if (del) del.onclick = () => { const was = [st.records, st.dgSkip]; if (r.discogsId) { st.dgSkip = [...new Set([...(st.dgSkip || []), r.discogsId])]; } st.records = st.records.filter((x) => x !== r); if (!save()) { [st.records, st.dgSkip] = was; return; } closeModal(); told(t("deleted")); renderCrate(); };
    });
  }

  $("#exportBtn").onclick = () => {
    const photos = {}; for (const r of st.records) if (pics.mem.has(r.id)) photos[r.id] = pics.mem.get(r.id);
    const blob = new Blob([JSON.stringify({ app: "polaris-selector", v: 5, records: st.records, log: st.log, covers: fpStore, photos }, null, 1)], { type: "application/json" });
    const name = `polaris-selector-${new Date().toISOString().slice(0, 10)}.json`, file = new File([blob], name, { type: "application/json" });
    // inside the phone app a download goes nowhere: the share sheet saves it to Files, Mail or wherever you choose
    if (NATIVE && navigator.canShare && navigator.canShare({ files: [file] })) return void navigator.share({ files: [file], title: name }).then(() => toast(t("backup")), () => {});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); toast(t("backup"));
  };
  $("#importFile").onchange = async (e) => {
    try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== "polaris-selector" || !Array.isArray(j.records)) throw 0;
      // only what is really a record or a set goes in; if it can't be saved, nothing changes
      const obj = (x) => x && typeof x === "object" && !Array.isArray(x), txt = (x) => (typeof x === "string" ? x : typeof x === "number" ? String(x) : "");
      const good = j.records.filter((r) => obj(r) && txt(r.id) && (txt(r.title) || txt(r.artist))).map((r) => ({ ...r, id: txt(r.id), title: txt(r.title), artist: txt(r.artist), label: txt(r.label), year: txt(r.year), genre: txt(r.genre), cover: txt(r.cover), tracks: (Array.isArray(r.tracks) ? r.tracks : []).filter(obj).map((x) => ({ ...x, pos: txt(x.pos), title: txt(x.title), key: S.parseKey(txt(x.key)), bpm: x.bpm > 0 && x.bpm < 400 ? +x.bpm : 0, energy: x.energy >= 1 && x.energy <= 10 ? Math.round(x.energy) : 0 })) }));
      if (j.records.length && !good.length) throw 0;
      const was = [st.records, st.log], ids = new Set(st.records.map((r) => r.id)), lids = new Set(st.log.map((s) => s.id));
      st.records = [...st.records, ...good.filter((r) => !ids.has(r.id) && ids.add(r.id))]; st.log = [...st.log, ...(Array.isArray(j.log) ? j.log : []).filter((s) => obj(s) && s.id && !lids.has(s.id))];
      if (!save()) { [st.records, st.log] = was; save(); renderCrate(); return void (e.target.value = ""); }
      if (obj(j.photos)) for (const id in j.photos) if (ids.has(id) && !pics.mem.has(id) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(j.photos[id])) await pics.put(id, j.photos[id]);
      if (obj(j.covers)) { for (const id in j.covers) if (!fpStore[id] && obj(j.covers[id])) fpStore[id] = j.covers[id]; fpLib = null; }
      told(t(obj(j.covers) && !fpSave() ? "restoredNoCov" : "restored")); renderCrate();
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
    const INK = "#0b0b0d", PAP = "#ffffff", HOT = bw ? "#0b0b0d" : "#9c4a30", CY = bw ? "#0b0b0d" : "#dde1dd";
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
  let micStream = null, micCtx = null, micTick = 0;
  let ear = 0; // each listen has its number: one that was closed while the phone asked for the microphone never starts
  function stopListen() { ear++; clearInterval(micTick); if (micStream) micStream.getTracks().forEach((x) => x.stop()); if (micCtx) micCtx.close().catch(() => {}); micStream = micCtx = null; $$(".orb").forEach((o) => o.classList.remove("on")); }
  async function listen(out, done, hint = "", secs = 20) {
    const m = new Date().toISOString().slice(0, 7); if (st.listens.m !== m) st.listens = { m, n: 0 };
    if (!full() && st.listens.n >= FREE.listens) { upsell(t("listenLimit", FREE.listens)); return; }
    stopListen(); const my = ear; let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch { if (my === ear) out.innerHTML = t("micNo"); return; }
    if (my !== ear || !out.isConnected) { stream.getTracks().forEach((x) => x.stop()); return; }
    micStream = stream;
    micCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = micCtx.createMediaStreamSource(micStream), proc = micCtx.createScriptProcessor(4096, 1, 1), chunks = []; let got = 0;
    const total = Math.round(micCtx.sampleRate * secs);
    $$(".orb").forEach((o) => o.classList.add("on"));
    src.connect(proc); proc.connect(micCtx.destination);
    const t0 = Date.now(); micTick = setInterval(() => { out.innerHTML = `${t("listening")} ${Math.max(0, secs - Math.round((Date.now() - t0) / 1000))}s`; }, 250);
    proc.onaudioprocess = (e) => {
      if (got >= total) return; const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); got += d.length;
      if (got >= total) {
        const sr0 = micCtx.sampleRate; stopListen(); const end = ear;
        const pcm = new Float32Array(got); let o = 0; for (const c of chunks) { pcm.set(c, o); o += c.length; }
        const step = sr0 >= 88000 ? 4 : 2, sr = sr0 / step, ds = new Float32Array(Math.floor(pcm.length / step));
        for (let i = 0; i < ds.length; i++) { let s = 0; for (let k = 0; k < step; k++) s += pcm[i * step + k]; ds[i] = s / step; }
        setTimeout(() => {
          if (end !== ear || !out.isConnected) return;
          // the genre says how that music is counted: drum & bass at 174, not at 87
          const T = S.detectTempo(ds, sr), key = S.detectKey(ds, sr), g = hint && S.estimate(hint).bpm; let bpm = T.bpm;
          if (g && T.alt && Math.abs(Math.log2(T.alt / g)) + 0.1 < Math.abs(Math.log2(bpm / g))) bpm = T.alt;
          const energy = bpm || key.key ? S.detectEnergy(ds, sr, bpm) : 0;
          st.listens.n += energy ? 1 : 0; save();
          if (!energy) { out.innerHTML = `<p class="lede">${t("heardNo")}</p>`; return; }
          const pct = Math.round(Math.min(T.bpm ? T.confidence : 1, key.key ? key.confidence : 1) * 100), tell = () => done && done({ bpm, key: key.key, energy });
          out.innerHTML = `<div class="stat3"><div><b data-b>${bpm || "–"}</b>BPM</div><div><b>${key.key || "–"}</b>${key.name}</div><div><b>${energy}</b>${t("energy")}</div></div>
            ${bpm ? `<div class="fall half"><button class="btn ghost sm" data-k="0.5">½</button><button class="btn ghost sm" data-k="2">×2</button></div>` : ""}<small>${t("heard")} · ${t("conf")} ${pct}%${Math.abs(key.cents) > 12 && key.key ? " · " + t("offTune", key.cents) : ""}</small>`;
          $$("[data-k]", out).forEach((b) => b.onclick = () => { const v = Math.round(bpm * b.dataset.k * 10) / 10; if (v < 40 || v > 240) return; bpm = v; $("[data-b]", out).textContent = bpm; buzz("soft"); tell(); });
          tell();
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
  // the set on screen is kept too: the phone may close the app between building it and playing it
  let lastResult = st.lastSet && Array.isArray(st.lastSet.tracks) && st.lastSet.tracks.length && S.VENUES[st.lastSet.venue] ? st.lastSet : null, openAlt = -1;
  const keepSet = () => { st.lastSet = lastResult; save(); };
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
    openAlt = -1; keepSet(); paintSet(true);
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
      <div class="score"><svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="64" fill="none" style="stroke:var(--soft)" stroke-width="14"/><circle cx="75" cy="75" r="64" fill="none"  stroke-width="14" stroke-linecap="butt" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - r.score / 100)}" style="stroke:var(--hot);transition:stroke-dashoffset 1s"/></svg><b>${r.score}<small>${t("score")}</small></b></div>
      <div><svg class="curve" viewBox="0 0 ${W2} ${H}" preserveAspectRatio="none"><polyline points="${target}" fill="none" style="stroke:var(--dim)" stroke-width="2" stroke-dasharray="3 5"/><polyline points="${real}" fill="none" style="stroke:var(--hot)" stroke-width="3"/>${r.tracks.map((x, i) => `<circle cx="${px(i)}" cy="${py(x.energy || 5)}" r="5" style="fill:var(--ink)"/>`).join("")}</svg>
        <div class="subs"><span>${t("flow")} <b>${r.flow}</b></span><span>${t("fit")} <b>${r.fit}</b></span><span>${t("venues")[r.venue]}${r.mood ? " · " + t("moods")[r.mood] : ""}</span><span>${n} ${st.lang === "es" ? "discos" : "records"}</span></div></div></div>
      ${r.tracks.some((x) => x.est) ? `<p class="lede tip">${t("estNote", r.tracks.filter((x) => x.est).length)}</p>` : ""}<div class="set">${r.tracks.map((x, i) => `${i ? `<div class="mix"><span class="q ${q(x.trans)}">${t("mixQ")} ${x.trans}</span><span>${x.gap > 1.5 ? t("freeMix", Math.round(x.gap)) : `${t("pitchTo")} ${x.est || r.tracks[i - 1].est ? "~" : ""}${x.pitch > 0 ? "+" : ""}${x.pitch}%`}</span></div>` : ""}
        <div class="slot" data-slot="${i}"><span class="n">${i + 1}</span>${cvOf(x) ? `<img src="${esc(cvOf(x))}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'ph'}))">` : `<div class="ph"></div>`}
          <div><b>${esc(x.title || x.record)}</b><small>${esc(x.artist)} · ${esc(x.record)} ${x.pos ? "· " + esc(x.pos) : ""}</small></div>
          <div class="r">${x.bpm ? `<span class="tag b">${x.est ? "~" : ""}${Math.round(x.bpm * 10) / 10}</span>` : ""}${x.key ? `<span class="tag k">${x.key}</span>` : ""}${x.energy ? `<span class="tag">${x.est ? "~" : ""}E${x.energy}</span>` : ""}<button class="btn ghost sm" data-swap="${i}">${t("swap")}</button></div>
          ${openAlt === i ? `<div class="alts">${S.suggest(st.records, r.tracks[i - 1], r.tracks[i + 1], st.oracle, new Set(r.tracks.map((z) => z.rid)), 3).map((s) => `<div class="alt" data-pick="${s.t.rid}:${s.t.ti}"><span class="tag">${Math.round(s.s)}</span><b>${esc(s.t.title || s.t.record)}</b><small>${esc(s.t.artist)} · ${s.t.bpm ? Math.round(s.t.bpm) : "–"} · ${s.t.key || "–"}</small></div>`).join("")}</div>` : ""}</div>`).join("")}</div>
      <div class="actions"><button class="btn gold" id="toBooth">${t("openBooth")}${full() ? "" : `<span class="lock">PRO</span>`}</button><button class="btn" id="toJournal">${t("saveSet")}</button><button class="btn ghost" id="again">${t("again")}</button></div>`;
    $$("[data-swap]").forEach((b) => b.onclick = () => { openAlt = openAlt === +b.dataset.swap ? -1 : +b.dataset.swap; paintSet(); });
    $$("[data-pick]").forEach((a) => a.onclick = () => {
      const [rid, ti] = a.dataset.pick.split(":"), rec = st.records.find((x) => x.id === rid), tr = rec.tracks[+ti];
      lastResult.tracks[openAlt] = { ...tr, rid, ti: +ti, artist: rec.artist, record: rec.title, cover: rec.cover || "", genre: (tr.genre || rec.genre || "").toLowerCase() };
      openAlt = -1; rescore(); delete lastResult.logged; keepSet(); paintSet();
    });
    $("#again").onclick = () => $("#consult").click();
    $("#toJournal").onclick = () => {
      if (r.logged && st.log.some((x) => x.id === r.logged)) return void toast(t("already2")); // the same set, twice
      if (!full() && st.log.length >= FREE.sets) { upsell(t("limitSet", FREE.sets)); return; }
      const was = st.log, id = uid(); st.log = [{ id, at: Date.now(), venue: r.venue, mood: r.mood, score: r.score, rating: 0, notes: "", tracks: r.tracks.map((x) => ({ rid: x.rid, ti: x.ti, title: x.title, artist: x.artist, record: x.record, bpm: x.bpm, key: x.key, energy: x.energy, pitch: x.pitch, trans: x.trans, gap: x.gap, cover: x.cover })) }, ...st.log];
      r.logged = id; if (save()) told(t("saved")); else { st.log = was; delete r.logged; }
    };
    $("#toBooth").onclick = () => { st.booth = { tracks: r.tracks, i: 0, start: Date.now() }; save(); location.hash = "booth"; };
    if (scroll) $("#setOut").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ------------------------------------------------------------ booth
  function renderBooth() {
    const el = $("#booth");
    if (!full()) { el.innerHTML = `<div class="empty"><div class="disc"></div><p>${t("limitBooth")}</p><button class="btn gold" id="bPro">${t("buy")}</button></div>`; $("#bPro").onclick = proModal; return; }
    const b = st.booth; if (b && b.tracks) b.i = Math.max(0, Math.min(b.i | 0, b.tracks.length - 1)); if (!b || !b.tracks || !b.tracks.length) { el.innerHTML = `<div class="empty"><div class="disc"></div><p>${t("boothEmpty")}</p></div>`; return; }
    const x = b.tracks[b.i], nx = b.tracks[b.i + 1];
    el.innerHTML = `<div class="booth"><div class="platter" id="platter">${cvOf(x) ? `<img src="${esc(cvOf(x))}" alt="" onerror="this.remove()">` : `<div class="lab"></div>`}</div>
      <div class="now"><small>${t("nowPlaying")} · ${b.i + 1}/${b.tracks.length}</small><h2>${esc(x.title || x.record)}</h2><div class="by">${esc(x.artist)} · ${esc(x.record)} ${x.pos ? "· " + esc(x.pos) : ""}</div>
        <div class="big3"><div><b>${x.bpm ? Math.round(x.bpm * (1 + (x.pitch || 0) / 100) * 10) / 10 : "–"}</b>BPM</div><div><b>${x.pitch > 0 ? "+" : ""}${x.pitch || 0}%</b>PITCH</div><div><b>${x.key || "–"}</b>${st.lang === "es" ? "TONO" : "KEY"}</div><div><b>${x.energy || "–"}</b>${st.lang === "es" ? "ENERGÍA" : "ENERGY"}</div></div>
        ${nx ? `<small>${t("upNext")}</small><div class="next">${cvOf(nx) ? `<img src="${esc(cvOf(nx))}" alt="" onerror="this.remove()">` : `<div class="ph"></div>`}<div><b>${esc(nx.title || nx.record)}</b><br><small>${esc(nx.artist)} · ${nx.gap > 1.5 ? t("freeMix", Math.round(nx.gap)) : `${t("pitchTo")} ${nx.pitch > 0 ? "+" : ""}${nx.pitch}%`} · ${nx.key || "–"} · ${t("mixQ")} ${nx.trans}</small></div></div>` : `<small>${t("end")}</small>`}
        <div class="bctl"><button class="btn ghost" id="bPrev" ${b.i ? "" : "disabled"}>${t("prev")}</button><button class="btn gold big" id="bNext" ${nx ? "" : "disabled"}>${t(nx ? "nextB" : "setDone")}</button><button class="btn ghost fire ${x.fire ? "on" : ""}" id="bFire">✦ ${t("fireT")}</button><span class="timer" id="bTime"></span></div></div></div>`;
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
      let nt = 0; $("[data-n]", e).oninput = (ev) => { s.notes = ev.target.value; clearTimeout(nt); nt = setTimeout(save, 400); }; $("[data-n]", e).onchange = () => { clearTimeout(nt); save(); };
      $("[data-open]", e).onclick = () => {
        const tracks = s.tracks.map((x) => { const rec = st.records.find((r) => r.id === x.rid); const tr = rec && rec.tracks[x.ti]; return tr ? { ...x, ...tr, rid: x.rid, ti: x.ti, artist: rec.artist, record: rec.title, cover: rec.cover || "" } : x; });
        lastResult = { tracks, venue: s.venue, mood: s.mood, logged: s.id }; rescore(); keepSet(); location.hash = "oracle";
      };
      // the first touch asks, the second deletes
      const x = $("[data-del]", e); x.onclick = () => { if (!x.classList.contains("sure")) { x.classList.add("sure"); x.textContent = t("delSure"); setTimeout(() => { if (x.isConnected) { x.classList.remove("sure"); x.textContent = "×"; } }, 3000); return; } const was = st.log; st.log = st.log.filter((x) => x !== s); if (!save()) st.log = was; renderJournal(); };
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
      const col = k === wheelSel ? "var(--hot)" : sc >= 90 ? (letter === "A" ? "var(--ink)" : "var(--cy)") : sc >= 70 ? (letter === "A" ? "var(--dim)" : "var(--soft)") : "var(--wheel0)";
      return `<path data-k="${k}" d="M${p(r0, a0)} A${r0},${r0} 0 0 1 ${p(r0, a1)} L${p(r1, a1)} A${r1},${r1} 0 0 0 ${p(r1, a0)} Z" style="fill:${col};stroke:var(--paper)" stroke-width="3"/>
        <text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) - 4}" text-anchor="middle"${k === wheelSel || (sc >= 90 && letter === "A") ? ' style="fill:var(--paper)"' : ""}>${k}</text><text x="${cx + tr * Math.cos(am)}" y="${cy + tr * Math.sin(am) + 11}" text-anchor="middle" style="font-size:9px;opacity:.75${k === wheelSel || (sc >= 90 && letter === "A") ? ";fill:var(--paper)" : ""}">${S.keyName(k)}</text>`;
    };
    let s = `<svg viewBox="0 0 520 520">`; for (let n = 1; n <= 12; n++) s += seg(n, 170, 250, "B") + seg(n, 90, 168, "A");
    s += `<circle cx="${cx}" cy="${cy}" r="86" style="fill:var(--ink)"/><text x="${cx}" y="${cy - 4}" text-anchor="middle" style="font:900 46px 'Archivo';font-stretch:62%;fill:var(--paper)">${wheelSel}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" style="font-size:11px;fill:var(--cy);letter-spacing:.1em">${S.keyName(wheelSel)}</text></svg>`;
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

  // ------------------------------------------------------------ start
  /** The start, on a phone. Two copies of the collection: the web view's and the phone's own file. Nothing can be touched until they have been compared,
      a file that couldn't be read is not a file that doesn't exist, and when both say something, both stay. */
  const isNil = (v) => v == null || v === "" || v === 0 || (Array.isArray(v) && !v.length);
  function blend(a, b) { // the same record, changed on both sides: a's word first, and everything only b knows
    const o = { ...b, ...a }; for (const k in b) if (isNil(a[k])) o[k] = b[k];
    if (a.notes && b.notes && a.notes !== b.notes) o.notes = a.notes.includes(b.notes) ? a.notes : b.notes.includes(a.notes) ? b.notes : a.notes + "\n—\n" + b.notes;
    if (Array.isArray(a.tracks) && Array.isArray(b.tracks)) {
      const left = b.tracks.slice(), same = (x, y) => fold(x.title) === fold(y.title) && (!x.pos || !y.pos || x.pos === y.pos);
      o.tracks = a.tracks.map((x) => { let n = left.findIndex((y) => same(x, y)); if (n < 0) return x; return blend(x, left.splice(n, 1)[0]); }).concat(left);
    }
    return o;
  }
  function meet(own) {
    // same number, and the phone's isn't what we started from: they grew apart, and nobody can say which is newer
    const apart = (was, l) => { const m = marks(l || []); return m.size !== was.size || [...m].some(([id, h]) => was.get(id) !== h); };
    const twins = (own.rev || 0) === born.rev && (apart(born.rec, own.records) || apart(born.log, own.log));
    if (!twins && (own.rev || 0) <= born.rev) return 0; // the web view's is the newest, or both are the same
    // the phone's copy is the base; on top of it goes what was added, changed or deleted here since the starting point. With the same number on both, nothing is dropped
    const over = (was, here, base) => {
      const at = new Map(here.map((x) => [x.id, x])), known = new Set(base.map((x) => x.id)), out = [];
      for (const x of base) { const z = at.get(x.id), w = was.get(x.id);
        if (!z) { if (!w) out.push(x); continue; } // deleted here, or never seen here
        const y = mark(z) === mark(x) || !twins && mark(z) === w ? x : !twins && mark(x) === w ? { ...z } : blend(z, x);
        if (y !== z) { const c = { ...y }; for (const k of Object.keys(z)) delete z[k]; Object.assign(z, c); } out.push(z); } // the same object: it may be on screen
      return { out, fresh: here.filter((x) => !known.has(x.id) && (twins || was.get(x.id) !== mark(x))) };
    };
    const n = st.records.length, R = over(born.rec, st.records, own.records), L = over(born.log, st.log, own.log || []), here = { ...st };
    for (const k of Object.keys(st)) delete st[k];
    Object.assign(st, here, own, { records: [...R.out, ...R.fresh], log: [...L.fresh, ...L.out], rev: Math.max(own.rev || 0, here.rev || 0) + 1 });
    for (const k of ["trialStart", "trialOffered", "storePro", "licence", "reviewAt"]) if (here[k] && !own[k]) st[k] = here[k];
    return Math.max(0, st.records.length - n);
  }
  (async () => {
    const p = NATIVE && box.plug(); if (!p) { box.met = true; return; }
    const free = () => { document.body.inert = false; }; document.body.inert = true; setTimeout(free, 3000);
    let r = null; for (const ms of [0, 250, 700, 1500, 5000, 15000, 60000]) { if (ms) await new Promise((k) => setTimeout(k, ms)); try { r = await p.crateLoad(); break; } catch (e) { if (e && /unimplemented/i.test(e.code || e.message || "")) { box.met = true; return free(); } } }
    if (!r) return free(); // it can't be read now: it isn't overwritten either, and the starting point stays written down for the next time
    const read = (x) => { try { const j = JSON.parse(x); return j && Array.isArray(j.records) ? j : null; } catch { return null; } }, own = read(r.text) || read(r.before);
    const back = own ? meet(own) : 0; if (st.storePro) isPro = true;
    // the first writing of the day keeps what the phone had, whole or damaged, in a file aside. The starting point is only forgotten once the result is safe
    box.ready = true; try { localStorage.setItem(LS, JSON.stringify(st)); } catch {} await box.write(true);
    free(); if ($("#modal").hidden) { paintWords(); route(); } else renderCrate(); if (back) toast(t("fromPhone", st.records.length));
  })();
  addEventListener("visibilitychange", () => { if (document.hidden && box.h) box.write(); });
  if (st.storePro && NATIVE) isPro = true;
  (async () => { if (st.licence) isPro = isPro || await S.verifyLicence(st.licence.email, st.licence.key).catch(() => false); paintWords(); route(); })();
  paintWords(); route();
  if (IOS_TRIAL && !st.trialStart && !st.trialOffered && !isPro) { const offer = () => { if (st.trialStart || st.trialOffered || isPro) return; if (!$("#modal").hidden) return void setTimeout(offer, 1500); st.trialOffered = true; save(); proModal(); }; setTimeout(offer, 1600); } // never on top of the camera
  if (!NATIVE && "serviceWorker" in navigator) {
    const had = !!navigator.serviceWorker.controller; let once = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !once) { once = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
  }
})();
