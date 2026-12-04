/* Arcano Cero · fichas de los siete ambientes del instrumento de DFD.
   Lo usan la app, la web y el generador de las páginas /frecuencias/. */
(function (root) {
  "use strict";
  var REVISION = "2026-12-03";
  var A = [
    {
      id: "396-hz", hz: 396, a4: 440, nombre: "Soltar", plus: true,
      escuchar: "Un paisaje cálido de notas espaciadas sobre acordes suaves. El tono de 396 Hz queda sostenido al fondo, sin cambios bruscos.",
      asociacion: "En el Solfeggio moderno se asocia con dejar atrás el miedo y la culpa. DFD lo lleva a un paisaje cálido de notas espaciadas.",
      pregunta: "Para una pregunta que llevas tiempo evitando. ¿Qué estoy cargando que ya no necesito llevar a esta decisión?",
      busqueda: "396 Hz Solfeggio fear guilt",
      voz: "calido"
    },
    {
      id: "417-hz", hz: 417, a4: 440, nombre: "Abrir un cambio", plus: true,
      escuchar: "Capas que aparecen y se relevan lentamente: cuando una se apaga, otra ya está entrando. El tono de 417 Hz sostiene el centro.",
      asociacion: "Se asocia con las transiciones y con hacer espacio para un comienzo. El ambiente tiene capas que aparecen y se relevan lentamente.",
      pregunta: "Para cuando algo termina o empieza a moverse. ¿Qué podría hacer distinto esta vez?",
      busqueda: "417 Hz Solfeggio facilitating change",
      voz: "capas"
    },
    {
      id: "528-hz", hz: 528, a4: 440, nombre: "Mirarte con cariño", plus: false,
      escuchar: "Acordes suaves que cambian despacio, con el tono de 528 Hz integrado al fondo.",
      asociacion: "En el esoterismo sonoro contemporáneo se conoce como la «frecuencia del amor» y se vincula simbólicamente con la transformación. El tono queda integrado al fondo de acordes suaves.",
      pregunta: "Antes de escribir una pregunta que sueles hacerte con dureza, prueba decirla como se la dirías a alguien que quieres. ¿Cómo cambia la pregunta?",
      busqueda: "528 Hz Solfeggio love frequency transformation",
      voz: "acordes"
    },
    {
      id: "639-hz", hz: 639, a4: 440, nombre: "Escuchar un vínculo", plus: true,
      escuchar: "Dos voces lentas que se alternan y se responden, sobre el tono de 639 Hz.",
      asociacion: "Se asocia con comunicación, vínculos y relaciones. El ambiente tiene dos voces lentas que se alternan y se responden.",
      pregunta: "Para preparar una conversación. ¿Qué necesito decir con claridad y qué me falta escuchar?",
      busqueda: "639 Hz Solfeggio relationships communication",
      voz: "dialogo"
    },
    {
      id: "741-hz", hz: 741, a4: 440, nombre: "Encontrar tu voz", plus: true,
      escuchar: "Pocos elementos y mucho espacio entre notas. El tono de 741 Hz se escucha claro y bajo.",
      asociacion: "Se vincula con expresión y claridad en guías de Solfeggio moderno. DFD lo presenta con pocos elementos y mucho espacio entre notas.",
      pregunta: "Si pudiera decir solo una cosa sobre esto, ¿cuál sería?",
      busqueda: "741 Hz Solfeggio self expression clarity",
      voz: "espacio"
    },
    {
      id: "852-hz", hz: 852, a4: 440, nombre: "Escuchar tu intuición", plus: true,
      escuchar: "Notas altas y lejanas con mucho aire entre ellas. El tono de 852 Hz va mezclado con suavidad.",
      asociacion: "Se asocia con la intuición y la percepción interior. Mezcla el tono con suavidad y deja espacio entre las notas.",
      pregunta: "Para cuando varias opciones parecen posibles. ¿Qué he observado y qué estoy dando por hecho?",
      busqueda: "852 Hz Solfeggio intuition",
      voz: "brillo"
    },
    {
      id: "noche-432", hz: null, a4: 432, nombre: "Noche", plus: false,
      etiqueta: "Afinación A4 = 432 Hz",
      escuchar: "Un paisaje nocturno de DFD con notas espaciadas, sin percusión y con un fundido lento. Puedes escucharlo al cerrar el día o programar el temporizador antes de acostarte.",
      asociacion: "Aquí 432 Hz es la referencia para afinar el instrumento completo: el La central suena a 432 Hz en lugar de los 440 Hz habituales. En las seis opciones anteriores, en cambio, la cifra designa un tono concreto integrado en el ambiente.",
      pregunta: "Para cerrar el día. ¿Qué me llevo de hoy y qué puedo dejar para mañana?",
      busqueda: "music tuned to 432 Hz versus 440 Hz pilot study",
      voz: "noche"
    }
  ];
  A.forEach(function (a) {
    a.titulo = a.hz ? a.hz + " Hz · " + a.nombre : a.nombre + " · " + a.etiqueta;
    a.tituloSEO = a.hz
      ? a.hz + " Hz: significado en el Solfeggio moderno y cómo escucharlo"
      : "Música afinada a 432 Hz: qué significa y cómo escucharla";
  });
  root.AMBIENTES = A;
  root.AMBIENTES_REVISION = REVISION;
  if (typeof module !== "undefined") module.exports = { AMBIENTES: A, REVISION: REVISION };
})(typeof window !== "undefined" ? window : globalThis);
