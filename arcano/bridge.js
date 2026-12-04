/* Arcano Cero · puente con el teléfono: Plus (RevenueCat), avisos locales, reseña y enlaces directos.
   Solo se activa dentro de la app instalada (Android/iOS). En el navegador no hace nada y la web funciona igual.
   >>> Pendiente antes de publicar: claves públicas de RevenueCat (ver docs/LEEME.md). <<< */
(function () {
  "use strict";
  var C = window.Capacitor;
  window.ArcanoBridge = {
    // Enlaces directos: arcanocero://carta/17 o https://polarissoundlab.com/arcano/app/#/sonido/639-hz
    onDeepLink: function (fn) {
      if (!(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins.App)) return;
      C.Plugins.App.addListener("appUrlOpen", function (e) {
        try {
          var u = new URL(e.url), h = u.hash && u.hash.length > 2 ? u.hash : "#/" + (u.host && u.protocol === "arcanocero:" ? u.host + u.pathname : u.pathname.replace(/^\/arcano\/app\/?/, "")).replace(/^\/+/, "");
          fn(h);
        } catch (x) {}
      });
    }
  };
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins, ios = C.getPlatform() === "ios";
  var CFG = {
    rcAndroid: "goog_PENDIENTE_CLAVE_PUBLICA_REVENUECAT",
    rcIOS: "appl_PENDIENTE_CLAVE_PUBLICA_REVENUECAT",
    entitlement: "plus"
  };
  var M = window.ArcanoMetrics || { track: function () {} };
  function apply(ci) {
    var e = ci && ci.entitlements && ci.entitlements.active && ci.entitlements.active[CFG.entitlement];
    try { if (e) localStorage.setItem("arc_plus", "1"); else localStorage.removeItem("arc_plus"); } catch (x) {}
    try { if (typeof window.paintTop === "function") window.paintTop(); } catch (x) {}
    return e || null;
  }
  var configured = CFG.rcIOS.indexOf("PENDIENTE") < 0 && CFG.rcAndroid.indexOf("PENDIENTE") < 0;
  var ready = (async function () {
    if (!P.Purchases || !configured) return;
    try { await P.Purchases.configure({ apiKey: ios ? CFG.rcIOS : CFG.rcAndroid }); var r = await P.Purchases.getCustomerInfo(); apply(r.customerInfo); } catch (x) {}
  })();
  var cache = {};
  function periodLabel(p) { return p === "P1Y" ? "al año" : p === "P1M" ? "al mes" : p === "P1W" ? "a la semana" : ""; }
  function trialLabel(intro) {
    if (!intro || intro.price !== 0) return "";
    var n = intro.periodNumberOfUnits || 1, u = intro.periodUnit;
    var w = u === "DAY" ? (n === 1 ? "día" : "días") : u === "WEEK" ? (n === 1 ? "semana" : "semanas") : u === "MONTH" ? (n === 1 ? "mes" : "meses") : "";
    return n + " " + w + " gratis";
  }
  window.ArcanoIAP = {
    // Precios localizados y elegibilidad real de la prueba (la tienda decide si la persona puede usarla).
    offerings: async function () {
      await ready; if (!configured) throw new Error("RevenueCat sin configurar");
      var off = await P.Purchases.getOfferings(), cur = off && off.current; if (!cur) return [];
      var pk = [cur.annual, cur.monthly, cur.lifetime].filter(Boolean), elig = {};
      try {
        var ids = pk.filter(function (p) { return p.packageType !== "LIFETIME"; }).map(function (p) { return p.product.identifier; });
        var r = await P.Purchases.checkTrialOrIntroductoryPriceEligibility({ productIdentifiers: ids });
        Object.keys(r || {}).forEach(function (k) { elig[k] = r[k] && r[k].status === 1; }); // 1 = ELIGIBLE
      } catch (x) {}
      var mo = cur.monthly && cur.monthly.product && cur.monthly.product.price;
      return pk.map(function (p) {
        var pr = p.product; cache[p.identifier] = p;
        if (p.packageType === "LIFETIME") return { id: p.identifier, kind: "vida", title: "De por vida", price: pr.priceString, trial: "", note: "Un solo pago. Tuyo para siempre, sin renovaciones." };
        var an = p.packageType === "ANNUAL";
        var tr = (ios ? elig[pr.identifier] : true) ? trialLabel(pr.introPrice || (pr.defaultOption && pr.defaultOption.freePhase && { price: 0, periodUnit: "DAY", periodNumberOfUnits: Math.round((pr.defaultOption.freePhase.billingPeriod.value || 0)) })) : "";
        var save = an && mo && pr.price ? Math.round((1 - pr.price / (mo * 12)) * 100) : 0;
        return { id: p.identifier, kind: an ? "anual" : "mensual", top: an, save: save > 0 ? "Ahorra " + save + "%" : "", title: an ? "Anual" : "Mensual", price: pr.priceString + " " + periodLabel(pr.subscriptionPeriod), trial: tr, note: tr ? "Luego " + pr.priceString + " " + periodLabel(pr.subscriptionPeriod) + ". Cancela antes y no pagas." : "Cancela cuando quieras desde la tienda." };
      });
    },
    buy: async function (pkgId) {
      await ready; var p = cache[pkgId]; if (!p) throw new Error("Paquete no encontrado");
      try {
        var r = await P.Purchases.purchasePackage({ aPackage: p }), e = apply(r.customerInfo);
        if (e) M.track(e.periodType === "TRIAL" ? "prueba_iniciada" : "compra_confirmada", { plan: p.packageType === "ANNUAL" ? "anual" : p.packageType === "LIFETIME" ? "vida" : "mensual", sandbox: !!e.isSandbox });
        return { plus: !!e };
      } catch (x) { if (x && (x.userCancelled || x.code === "1" || x.code === 1)) return { cancelled: true }; throw x; }
    },
    restore: async function () { await ready; var r = await P.Purchases.restorePurchases(); return apply(r.customerInfo) ? "plus" : false; },
    manageURL: async function () { await ready; var r = await P.Purchases.getCustomerInfo(); return r.customerInfo && r.customerInfo.managementURL; }
  };
  // Avisos locales: el texto nunca incluye preguntas, nombres ni notas.
  var N = P.LocalNotifications;
  window.ArcanoNotify = {
    setDaily: async function (h, m) {
      var p = await N.requestPermissions(); if (p.display !== "granted") return false;
      try { await N.cancel({ notifications: [{ id: 1 }] }); } catch (x) {}
      await N.schedule({ notifications: [{ id: 1, title: "Arcano Cero", body: "Tu carta del día te espera.", schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } }] });
      return true;
    },
    disableDaily: async function () { try { await N.cancel({ notifications: [{ id: 1 }] }); } catch (x) {} return true; },
    followUp: async function (recId, days) {
      var p = await N.requestPermissions(); if (p.display !== "granted") return false;
      var at = new Date(Date.now() + Math.max(1, days) * 864e5); at.setHours(19, 0, 0, 0);
      await N.schedule({ notifications: [{ id: 1000 + (recId % 100000), title: "Arcano Cero", body: "Tienes una lectura guardada para revisar.", schedule: { at: at, allowWhileIdle: true } }] });
      return true;
    },
    disableAll: async function () { try { var r = await N.getPending(); if (r && r.notifications && r.notifications.length) await N.cancel({ notifications: r.notifications.map(function (n) { return { id: n.id }; }) }); } catch (x) {} }
  };
  window.ArcanoReview = { request: function () { try { if (P.InAppReview) P.InAppReview.requestReview(); } catch (x) {} } };
})();
