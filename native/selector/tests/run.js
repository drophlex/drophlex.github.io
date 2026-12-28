(async () => {
  const P = Capacitor.registerPlugin("PolarisVision"), R = window.Reader, log = [], say = (x) => { log.push(x); window.__out = log.join("\n"); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const n = { photo: [0, 0], video: [0, 0] }; let ms = 0;
    for (const r of T) { const row = [r.mm + " mm", r.catno];
      for (const k of ["photo", "video"]) { const t0 = performance.now(), a = await P.analyze({ image: r[k], text: true, codes: true }); if (k === "photo") ms += performance.now() - t0;
        const ev = R.evidence(a.lines, []), key = R.catKey(r.catno), hit = ev.cats.some((c) => c.key === key), w = R.words(r.artist + " " + r.title).filter((x) => x.length > 2), txt = w.length ? w.filter((x) => ev.text.includes(x)).length / w.length : 1; n[k][0] += hit; n[k][1] += txt; row.push(k + (hit ? " si" : " NO")); }
      say(row.join(" | ")); }
    say(`NUMERO LEIDO: foto ${n.photo[0]}/${T.length}, video ${n.video[0]}/${T.length} · palabras: foto ${(n.photo[1] / T.length * 100).toFixed(0)}%, video ${(n.video[1] / T.length * 100).toFixed(0)}% · ${(ms / T.length).toFixed(0)} ms por foto`);
    // the whole way: open the camera, press the button, get the record
    const av = await P.available(); say("available " + JSON.stringify(av));
    document.querySelector("#modal").hidden = true; document.querySelector("#scanBtn").click(); await wait(2500);
    say("abierta " + document.documentElement.classList.contains("camOn") + " · " + document.querySelector("#camMsg").textContent); window.__out = log.join("\n") + "\nSHOT"; await wait(6000);
    const t0 = performance.now(); document.querySelector("#shot").click();
    for (let i = 0; i < 450 && !document.querySelector(".sheet .sone, .sheet .fix"); i++) await wait(200);
    say(`respuesta en ${((performance.now() - t0) / 1000).toFixed(1)} s: ` + document.querySelector("#scanOut").innerText.replace(/\n+/g, " · ").slice(0, 400)); say("esperado: " + [T[0].title, T[0].artist, T[0].catno].join(" · "));
  } catch (e) { say("ERROR " + ((e && e.message) || e)); }
  log.push("FIN"); window.__out = log.join("\n");
})(); 0
