/* Arcano Cero · medición de uso sin datos personales.
   Nunca se envían preguntas, nombres, fechas de nacimiento ni notas. Solo nombres de eventos y unas pocas
   propiedades de una lista cerrada (tirada, ambiente, plan, plataforma, origen).
   Sin servidor configurado, los eventos solo se cuentan en este dispositivo (Ajustes > Privacidad muestra el resumen). */
(function (root) {
  "use strict";
  var CFG = { endpoint: "" }; // p. ej. "https://analitica.polarissoundlab.com/e" (pendiente)
  var EVENTOS = ["primera_carta_volteada", "consulta_completada", "primera_lectura_guardada", "ambiente_activado", "regreso_otro_dia", "clic_descarga", "prueba_iniciada", "compra_confirmada"];
  var PERMITIDAS = { tirada: 1, ambiente: 1, plan: 1, plataforma: 1, origen: 1, prueba: 1, sandbox: 1, dias: 1 };
  var K = "arc_met";
  function get() { try { return JSON.parse(localStorage.getItem(K)) || { c: {}, f: {}, q: [] }; } catch (e) { return { c: {}, f: {}, q: [] }; } }
  function put(o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} }
  function platform() { var C = root.Capacitor; return C && C.getPlatform ? C.getPlatform() : "web"; }
  function track(name, props) {
    if (EVENTOS.indexOf(name) < 0) return;
    var p = { plataforma: platform() };
    if (props) for (var k in props) if (PERMITIDAS[k] && (typeof props[k] === "string" || typeof props[k] === "number" || typeof props[k] === "boolean")) p[k] = String(props[k]).slice(0, 24);
    var o = get(); o.c[name] = (o.c[name] || 0) + 1; if (!o.f[name]) o.f[name] = new Date().toISOString().slice(0, 10);
    var ev = { e: name, p: p, d: new Date().toISOString().slice(0, 10) };
    if (CFG.endpoint && root.fetch) {
      try { root.fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ev), keepalive: true }).catch(function () {}); } catch (e) {}
    }
    put(o);
  }
  function once(name, props) { var o = get(); if (!o.c[name]) track(name, props); }
  // regreso en otro día: se cuenta una vez por día distinto al de la primera visita
  (function () {
    var t = new Date().toISOString().slice(0, 10), o = get();
    if (!o.v0) { o.v0 = t; o.vl = t; put(o); return; }
    if (o.vl !== t) { o.vl = t; put(o); track("regreso_otro_dia", { dias: Math.round((Date.parse(t) - Date.parse(o.v0)) / 864e5) }); }
  })();
  root.ArcanoMetrics = { track: track, once: once, resumen: function () { return get().c; }, EVENTOS: EVENTOS };
})(typeof window !== "undefined" ? window : globalThis);
