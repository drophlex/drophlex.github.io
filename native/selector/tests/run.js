(async () => {
  const log = [], say = (x) => { log.push(x); window.__out = log.join("\n"); }, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    for (let i = 0; i < 90 && !(window.Capacitor && window.Reader && document.querySelector("#scanBtn")); i++) await wait(500);
    await wait(4000);
    const P = Capacitor.Plugins.PolarisVision; say("plugins " + Object.keys(Capacitor.Plugins).join(",")); say("available " + JSON.stringify(await Promise.race([P.available(), wait(8000)])));
    document.querySelector("#modal").hidden = true; document.querySelector("#scanBtn").click(); await wait(3500);
    say("abierta " + document.documentElement.classList.contains("camOn") + " nativa " + !!document.querySelector(".cam.nat") + " · " + document.querySelector("#camMsg").textContent); say("SHOT"); await wait(9000);
    const t0 = performance.now(); document.querySelector("#shot").click();
    for (let i = 0; i < 600 && !document.querySelector(".sheet .sone, .sheet .fix"); i++) await wait(200);
    say(`respuesta en ${((performance.now() - t0) / 1000).toFixed(1)} s: ` + document.querySelector("#scanOut").innerText.replace(/\n+/g, " · ").slice(0, 400)); say("esperado: " + T.join(" · ")); await wait(1500);
    // Discogs dentro de la app: abre la página de un disco real y se toma la foto de la pantalla
    P.discogs({ q: "Rick Derringer Spring Fever", words: { add: "Add to my crate", idle: "Open your record and the button lights up", pick: "This is the album", ready: "Is this your record?", fail: "Discogs did not open", close: "Close", back: "Back", reload: "Reload" } }).then((r) => say("discogs " + JSON.stringify(r)), (e) => say("discogs ERROR " + e.message)); say("WEB"); await wait(26000);
  } catch (e) { say("ERROR " + ((e && e.message) || e)); }
  say("FIN");
})(); 0
