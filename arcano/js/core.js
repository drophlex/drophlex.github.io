/* Arcano Cero · núcleo: mazo de 78 cartas, motor de lecturas, arte y fondo.
   Extraído de la versión anterior sin cambiar la lógica de las lecturas. */
"use strict";
/* ---------- temas ---------- */
const THEMES={
 cosmo:{name:"Cósmico",mode:"stars",bg:"#0b0618",panel:"#1a1036",g:"#e9c46a",gd:"#b8862f",g2:"#c9b2ff",g3:"#5d4b8c",g4:"#2a1f4a",ink:"#f4eeff",dim:"#b8a9d9",warn:"#ffb3d1",rgb:"233,196,106",bgrgb:"11,6,24",hi:"#fff3cf",hov:"#f6d98f",neb1:"124,58,237",neb2:"236,72,153"},
 oro:{name:"Oro nocturno",mode:"stars",bg:"#0a0705",panel:"#1b140b",g:"#f2c14e",gd:"#a77a24",g2:"#e8b9a0",g3:"#7d5f1f",g4:"#2e2410",ink:"#fff1d0",dim:"#c9a96a",warn:"#ffd98a",rgb:"242,193,78",bgrgb:"10,7,5",hi:"#fff6dc",hov:"#ffd979",neb1:"150,95,30",neb2:"190,90,60"},
 luna:{name:"Luna",mode:"stars",bg:"#070b1a",panel:"#101a40",g:"#dfe6ff",gd:"#8f9fe0",g2:"#a9c1ff",g3:"#55639f",g4:"#1f2750",ink:"#eef1ff",dim:"#9aa6d6",warn:"#ffd9a0",rgb:"215,225,255",bgrgb:"7,11,26",hi:"#ffffff",hov:"#ffffff",neb1:"60,80,190",neb2:"150,170,255"},
 term:{name:"Terminal verde",mode:"rain",bg:"#000",panel:"#020b04",g:"#00ff41",gd:"#00c92f",g2:"#00c92f",g3:"#0a7d1e",g4:"#04300d",ink:"#c9ffd4",dim:"#5fcf78",warn:"#b7ff3c",rgb:"0,255,65",bgrgb:"0,0,0",hi:"#b8ffc9",hov:"#7dffa0"}};
let PAL=THEMES.cosmo,THK="cosmo";


/* ---------- protección en preguntas delicadas ---------- */
const RE_SELF=/suicid|quitarme la vida|quitar(me)? la vida|matarme|me quiero morir|quiero morir|quiero morirme|no quiero vivir|ya no quiero vivir|acabar con (todo|mi vida)|terminar con mi vida|hacerme da[ñn]o|lastimarme|cortarme las venas|mejor muert[oa]|no vale la pena vivir|autolesi|desaparecer para siempre|dejar de existir/i;
const NOTICES=[
 [/cu[aá]ndo (voy a |va a |me voy a |se va a |me )?(mor|muer)|cu[aá]nto (me )?(queda|falta) de vida|fecha de (mi )?muerte|voy a morir|se va a morir|morir[aá]/i,"Muerte y fechas","Las cartas no pueden decir cuándo muere nadie ni cuánto tiempo queda de vida. Esta lectura es una reflexión sobre lo que sientes y lo que puedes hacer."],
 [/c[aá]ncer|tumor|diagn[oó]stic|enfermedad|embaraz|medicin|tratamiento|cirug|operaci|an[aá]lisis|s[ií]ntoma/i,"Salud","Esta lectura no es un diagnóstico ni sustituye a un médico. Ante cualquier síntoma o decisión sobre tu tratamiento, consulta a un profesional de la salud."],
 [/demanda|juicio|abogad|divorcio|custodia|denuncia|c[aá]rcel|tribunal|herencia|contrato/i,"Asuntos legales","Esta lectura no es asesoría legal. Para decisiones con consecuencias legales, consulta a un abogado."],
 [/loter[ií]a|apuest|n[uú]meros ganadores|casino|premio mayor|invertir|inversi[oó]n|criptomoneda|bitcoin|acciones de/i,"Dinero y azar","Las cartas no predicen resultados de azar ni sustituyen asesoría financiera. No arriesgues dinero que no puedas perder."]];
function noticesOf(q){return NOTICES.filter(n=>n[0].test(q)).map(n=>[n[1],n[2]])}
function careView(){
  setNav(null);window.scrollTo(0,0);
  view.innerHTML=`<h1>Antes de las cartas<span class="cur"></span></h1>
  <div class="box care"><p>Lo que escribiste suena a que estás pasando por algo muy pesado. Las cartas no son la mejor herramienta para esto, y tú mereces una conversación real con alguien.</p>
  <p>Si estás en peligro o piensas en hacerte daño, por favor habla ahora con alguien:</p>
  <ul>
   <li><b>México:</b> Línea de la Vida, <a href="tel:8009112000">800 911 2000</a>. Emergencias: <a href="tel:911">911</a>. Locatel (CDMX), <a href="tel:5556581111">55 5658 1111</a>, las 24 horas.</li>
   <li><b>España:</b> Línea 024 (gratuita, 24 horas). Emergencias: 112.</li>
   <li><b>Otro país:</b> busca la línea de ayuda de tu país en findahelpline.com o llama a tu número local de emergencias.</li>
  </ul>
  <p>Si hay alguien de confianza cerca, dile cómo te sientes hoy. No tienes que estar bien para pedir ayuda.</p>
  <div class="acts"><button class="btn" id="careback" type="button">Volver al inicio</button></div></div>`;
  $("#careback").onclick=()=>home();
}
/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function rnd(n){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(e){return Math.floor(Math.random()*n)}}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const GL="ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ﾊﾐﾋｰｳｼﾅﾘ";

/* ---------- almacenamiento local (solo en este dispositivo) ---------- */
const ld=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const fmtD=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const TODAY=()=>fmtD(new Date()),YEST=()=>fmtD(new Date(Date.now()-864e5));
function streakTouch(){const st=ld("arc_streak")||{n:0,last:""},t=TODAY();if(st.last!==t){st.n=st.last===YEST()?st.n+1:1;st.last=t;sv("arc_streak",st)}if(st.n>=3)sv("arc_luna",1);return st}
function lunaOpen(){return ld("arc_luna")===1||(()=>{try{return localStorage.getItem("arc_premium")==="1"}catch(e){return false}})()}
function hashStr(x){let h=2166136261;for(const c of x){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
const SIGNS=[["Capricornio",3,[12,22]],["Acuario",2,[1,20]],["Piscis",1,[2,19]],["Aries",0,[3,21]],["Tauro",3,[4,20]],["Géminis",2,[5,21]],["Cáncer",1,[6,21]],["Leo",0,[7,23]],["Virgo",3,[8,23]],["Libra",2,[9,23]],["Escorpio",1,[10,23]],["Sagitario",0,[11,22]]];
function signOf(b){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(b||"");if(!m)return null;const mo=+m[2],d=+m[3];let r=SIGNS[0];for(const x of SIGNS){if(mo>x[2][0]||(mo===x[2][0]&&d>=x[2][1]))r=x}return r}
const ELADV=["iniciativa y entusiasmo","sensibilidad y empatía","claridad y buena comunicación","constancia y practicidad"];
/* sonido opcional */
let ACX=null;const soundOn=()=>ld("arc_snd")===1;
function beep(f,d,v){if(!soundOn())return;try{ACX=ACX||new(window.AudioContext||window.webkitAudioContext)();const o=ACX.createOscillator(),g=ACX.createGain(),t=ACX.currentTime;o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ACX.destination);o.start(t);o.stop(t+d)}catch(e){}}
/* consejos prácticos por carta */
const CJ={
M:{p:["Aprovecha este impulso del destino: es momento de dar el paso que venías posponiendo.","Reconoce lo que ya cambió en ti y construye sobre eso."],n:["Acepta que esto es una lección: resistirte solo la alarga.","Pide apoyo y no cargues solo con un cambio de esta magnitud."],z:["Observa antes de actuar: esta carta pide conciencia más que prisa.","Mantente flexible: el rumbo se aclara conforme avanzas."]},
B:{p:["Actúa mientras la energía está de tu lado.","Comparte tu idea con alguien de confianza para darle fuerza."],n:["Baja el ritmo: no gastes tu energía peleando con todo.","Revisa si la prisa o el enojo te están guiando."],z:["Elige una sola meta y enfócate en ella esta semana.","Canaliza la energía en algo concreto y medible."]},
C:{p:["Permítete sentir y expresar lo que te hace bien.","Acércate a quien te da calma y dile lo que valoras."],n:["No te quedes con lo que duele: ponlo en palabras o en papel.","Pon límites a lo que te drena emocionalmente."],z:["Escucha lo que sientes antes de responder o decidir.","Dale tiempo a tus emociones antes de sacar conclusiones."]},
E:{p:["Confía en tu claridad mental y di lo que piensas con respeto.","Es buen momento para decisiones basadas en hechos."],n:["No des vueltas al mismo pensamiento: escríbelo y ciérralo.","Evita palabras duras: lo que digas ahora pesará más de lo que crees."],z:["Reúne datos antes de opinar o decidir.","Separa lo que sabes de lo que supones."]},
O:{p:["Haz crecer lo que ya construiste con un paso constante.","Es buen momento para ordenar tus finanzas o tu rutina."],n:["Revisa gastos y compromisos antes de asumir otros nuevos.","Protege lo esencial y evita riesgos innecesarios."],z:["Da un paso pequeño y verificable.","Revisa tiempos y recursos antes de moverte."]}};
function tipOf(c,rev,seed){const cat=c.t==="M"?"M":SKEY[c.suit],e=c.pol*(rev?-1:1),k=e>0?"p":e<0?"n":"z",a=CJ[cat][k];return a[(seed===undefined?rnd(a.length):seed%a.length)]}

/* ---------- baraja ---------- */
const MAJ=[
["El Loco","Nuevos comienzos, salto de fe, espontaneidad","Imprudencia, miedo a empezar, riesgo mal calculado",1,"☆","0"],
["El Mago","Voluntad, talento y recursos para manifestar lo que quieres","Manipulación, talento desperdiciado, engaño",1,"∞","I"],
["La Sacerdotisa","Intuición, secretos, saber interior","Secretos ocultos, intuición ignorada, confusión",0,"☾","II"],
["La Emperatriz","Abundancia, creatividad, cuidado y fertilidad","Dependencia, bloqueo creativo, descuido de uno mismo",1,"♀","III"],
["El Emperador","Estructura, autoridad, estabilidad","Rigidez, control excesivo, abuso de poder",0,"♂","IV"],
["El Hierofante","Tradición, guía, valores compartidos","Rebeldía, dogma, romper las normas",0,"✠","V"],
["Los Enamorados","Amor, unión y decisiones del corazón","Desacuerdo, indecisión, desequilibrio en el vínculo",1,"♡","VI"],
["El Carro","Victoria, determinación, avance","Falta de rumbo, agresividad, estancamiento",1,"➤","VII"],
["La Fuerza","Coraje, paciencia, dominio sereno de uno mismo","Inseguridad, duda, energía descontrolada",1,"♌","VIII"],
["El Ermitaño","Introspección, búsqueda, sabiduría en soledad","Aislamiento, soledad forzada, rechazo del consejo",0,"✧","IX"],
["La Rueda de la Fortuna","Ciclos, suerte, giro del destino","Mala racha, resistencia al cambio, retraso",0,"☸","X"],
["La Justicia","Verdad, equilibrio, consecuencias justas","Injusticia, evasión de responsabilidad, deshonestidad",0,"⚖","XI"],
["El Colgado","Pausa, otra perspectiva, entrega","Estancamiento, sacrificio inútil, resistencia",-1,"⊥","XII"],
["La Muerte","Final necesario, transformación, renacer","Miedo al cambio, aferrarse a lo que ya terminó",-1,"☠","XIII"],
["La Templanza","Equilibrio, paciencia, armonía","Exceso, desequilibrio, impaciencia",1,"♒","XIV"],
["El Diablo","Ataduras, tentación, apegos, adicción","Liberación, romper cadenas, recuperar el poder",-1,"♑","XV"],
["La Torre","Sacudida, ruptura, una verdad que derrumba","Evitar el desastre, cambio demorado, miedo al derrumbe",-1,"ϟ","XVI"],
["La Estrella","Esperanza, sanación, inspiración","Desánimo, falta de fe, desconexión",1,"★","XVII"],
["La Luna","Ilusión, miedos, subconsciente, incertidumbre","Claridad que llega, confusión que se disipa, miedos que ceden",-1,"☽","XVIII"],
["El Sol","Alegría, éxito, vitalidad, claridad","Optimismo excesivo, alegría pasajera, retrasos",1,"☀","XIX"],
["El Juicio","Llamado interior, renacer, balance de la vida","Duda de uno mismo, ignorar el llamado, culpa",0,"♪","XX"],
["El Mundo","Culminación, logro, plenitud","Ciclo inconcluso, falta de cierre, atajos",1,"◎","XXI"]];
const SUITS=["Bastos","Copas","Espadas","Oros"];
const SKEY=["B","C","E","O"];
const SEL=["fuego","agua","aire","tierra"];
const MIN=[
[ /* Bastos */
"Chispa, inspiración, un proyecto que nace|Idea sin impulso, retraso, falta de energía",
"Planear, decidir el rumbo, mirar más allá|Miedo a salir de lo conocido, mala planeación",
"Expansión, esperar resultados, visión|Obstáculos, retrasos, falta de visión",
"Celebración, hogar, estabilidad|Tensión en casa, celebración aplazada",
"Competencia, conflicto, fricción|Evitar el conflicto, fin de la disputa",
"Victoria, reconocimiento, éxito público|Ego, caída, falta de reconocimiento",
"Defender tu posición, perseverar|Agotamiento, rendirse, sentirse rebasado",
"Rapidez, noticias, movimiento|Demoras, prisas mal dirigidas",
"Resistencia, última prueba, cautela|Agotamiento, paranoia, abandonar cerca de la meta",
"Carga excesiva, responsabilidad, esfuerzo|Soltar cargas, delegar, colapso",
"Mensaje, entusiasmo, curiosidad|Noticias demoradas, impulsividad",
"Acción, pasión, aventura|Imprudencia, enojo, impaciencia",
"Carisma, confianza, calidez|Celos, dominio, inseguridad",
"Liderazgo, visión, audacia|Autoritarismo, impulsividad, ego"],
[ /* Copas */
"Nuevo amor, apertura emocional, intuición|Emociones reprimidas, vacío, amor bloqueado",
"Unión, atracción mutua, pacto|Desequilibrio, ruptura, desconfianza",
"Amistad, celebración, comunidad|Excesos, chismes, aislamiento",
"Apatía, replantear, oportunidad ignorada|Despertar, aceptar una oferta, nueva motivación",
"Pérdida, duelo, mirar lo que se rompió|Aceptación, seguir adelante, perdón",
"Nostalgia, infancia, reencuentro|Vivir en el pasado, ingenuidad",
"Ilusiones, muchas opciones, fantasía|Claridad, elegir, desilusión que enseña",
"Dejar lo que ya no llena, buscar más profundo|Miedo a partir, estancarse, regresar",
"Deseo cumplido, satisfacción, gozo|Insatisfacción, vanidad, exceso",
"Plenitud familiar, armonía, felicidad duradera|Conflicto familiar, valores rotos, expectativas no cumplidas",
"Mensaje afectivo, creatividad, sensibilidad|Inmadurez emocional, bloqueo creativo",
"Romance, propuesta, encanto|Promesas vacías, celos, cambios de humor",
"Compasión, intuición, ternura|Dependencia emocional, hipersensibilidad",
"Equilibrio emocional, diplomacia, madurez|Manipulación, frialdad emocional"],
[ /* Espadas */
"Claridad, verdad, un corte mental limpio|Confusión, juicio nublado, crueldad",
"Indecisión, empate, bloqueo|Verdad que sale, decisión forzada",
"Dolor, desengaño, corazón herido|Sanar, soltar el dolor, perdón",
"Descanso, recuperación, pausa|Agotamiento, regreso a la acción",
"Conflicto, derrota, victoria vacía|Reconciliación, arrepentimiento, retirada",
"Transición, viaje, alejarse del dolor|Quedarse atascado, resistencia a avanzar",
"Estrategia, sigilo, engaño|Confesión, conciencia, ser descubierto",
"Restricción, sentirse atrapado, bloqueo mental|Liberación, ideas nuevas, ver la salida",
"Ansiedad, insomnio, preocupación|Esperanza tras la angustia, pedir ayuda",
"Final doloroso, tocar fondo, traición|Recuperación, lo peor ya pasó, resistir",
"Curiosidad, vigilancia, ideas nuevas|Chisme, palabras hirientes",
"Acción rápida, franqueza, ambición|Agresividad, dispersión, precipitación",
"Claridad, honestidad, independencia|Frialdad, amargura, crueldad",
"Intelecto, autoridad, verdad|Abuso del poder, manipulación"],
[ /* Oros */
"Oportunidad material, semilla de prosperidad|Oportunidad perdida, mala inversión",
"Equilibrio, malabarear prioridades|Desorden, sobrecarga, desequilibrio financiero",
"Trabajo en equipo, oficio, colaboración|Falta de coordinación, mediocridad",
"Ahorro, control, seguridad, apego|Avaricia, miedo a perder, soltar el control",
"Carencia, preocupación por el dinero, soledad|Recuperación, ayuda, salir de la crisis",
"Generosidad, dar y recibir, equilibrio|Deudas, ayuda condicionada, desigualdad",
"Paciencia, evaluación, esperar los frutos|Impaciencia, esfuerzo sin resultado",
"Trabajo, dedicación, perfeccionar el oficio|Perfeccionismo, rutina, trabajo sin sentido",
"Independencia, lujo, disfrutar el esfuerzo|Dependencia, gasto excesivo, inseguridad",
"Herencia, legado, estabilidad familiar|Pérdidas familiares, inestabilidad financiera",
"Oportunidad, estudio, ambición práctica|Procrastinación, falta de enfoque",
"Constancia, responsabilidad, método|Estancamiento, terquedad, pereza",
"Abundancia, practicidad, hogar|Descuido, celos, materialismo",
"Prosperidad, éxito, seguridad|Codicia, rigidez, obsesión con el dinero"]];
const RN=["As","2","3","4","5","6","7","8","9","10","Sota","Caballero","Reina","Rey"];
function minPol(r,s){ // r 1..14
  if(r===1)return 1; if(r===2)return 0; if(r===3)return s===2?-1:1; if(r===4)return 0; if(r===5)return -1;
  if(r===6)return s===2?0:1; if(r===7)return 0; if(r===8)return s===2?-1:(s===0?1:0);
  if(r===9)return s===0?0:s===1?1:s===2?-1:1; if(r===10)return (s===1||s===3)?1:-1; return 0}
const DECK=[];
MAJ.forEach((m,i)=>DECK.push({t:"M",n:i,name:m[0],up:m[1],rv:m[2],pol:m[3],glyph:m[4],num:m[5],suit:-1}));
for(let s=0;s<4;s++)for(let r=1;r<=14;r++){const [u,v]=MIN[s][r-1].split("|");
  DECK.push({t:"m",n:r,name:`${RN[r-1]} de ${SUITS[s]}`,up:u,rv:v,pol:minPol(r,s),suit:s,num:r===1?"A":r<=10?String(r):["S","C","Q","K"][r-11]})}

const DESC=["Es el salto al vacío con confianza: un comienzo sin garantías, pero lleno de posibilidad. Te invita a soltar el miedo a equivocarte y a dar el primer paso aunque no veas todo el camino.|Aparece la imprudencia o el miedo paralizante: o te lanzas sin pensar, o no te atreves a empezar. Toca medir el riesgo sin apagar la curiosidad.", "Tienes a la mano todo lo que necesitas: talento, ideas y herramientas. La carta pide pasar de la intención a la acción y usar tu voluntad con claridad.|Hay talento que no se usa, promesas que no se cumplen o alguien que manipula. Revisa si estás disperso o si algo no es tan transparente como parece.", "Lo importante todavía no se dice en voz alta. Pide escuchar la intuición, guardar silencio y esperar a que lo oculto se revele.|La intuición está tapada por el ruido o por el miedo, y puede haber secretos que pesan. Conviene volver a lo que sabes en el fondo.", "Es abundancia, cuidado y creatividad en crecimiento. Lo que se atiende con cariño florece, ya sea un vínculo, un proyecto o tu propio bienestar.|Algo se estanca por descuido o por dar de más sin recibir. Puede haber dependencia o bloqueo creativo; es hora de cuidarte a ti primero.", "Habla de orden, estructura y liderazgo estable. Pide poner reglas claras, asumir responsabilidad y construir sobre bases firmes.|La firmeza se vuelve rigidez o control, o falta autoridad real. Revisa si mandas demasiado o si estás cediendo tu poder.", "Tradición, enseñanza y valores compartidos. Es buen momento para pedir consejo a alguien con experiencia o apoyarte en lo que ya está probado.|Surge el deseo de romper con lo establecido o con consejos que ya no te sirven. Pide encontrar tus propias reglas sin rebeldía vacía.", "Una conexión profunda y una decisión del corazón. Elegir con coherencia entre lo que sientes y lo que valoras es la clave de esta carta.|Hay desacuerdo, indecisión o un vínculo desequilibrado. Pide sinceridad sobre lo que cada quien quiere antes de seguir.", "Victoria por determinación: si diriges tus fuerzas hacia una meta, avanzas. Requiere disciplina para mantener el control de energías opuestas.|Falta rumbo o te dispersas; también puede haber agresividad para forzar el avance. Frena un momento y define el destino.", "La verdadera fuerza es paciencia y ternura, no imposición. Domina lo que sientes con calma y avanzarás sin pelear contigo.|Dudas de ti y las emociones te rebasan. Recupera la confianza con pequeños actos de cuidado en vez de exigencia.", "Es tiempo de recogerse, reflexionar y buscar tu propia luz. La respuesta no está afuera sino en lo que descubres en silencio.|El aislamiento se vuelve soledad dura o rechazas la ayuda. Reconecta con alguien de confianza sin perder tu espacio.", "El ciclo cambia: lo que estaba abajo sube y todo se mueve. Acepta el cambio y aprovecha la oportunidad del giro.|Una mala racha o la resistencia al cambio retrasan las cosas. Recuerda que la rueda sigue girando; lo que hagas ahora define cómo sales.", "Verdad, equilibrio y consecuencias justas. Lo que sembraste vuelve; decide con honestidad y asume tu responsabilidad.|Hay injusticia, evasión de culpas o decisiones sin ver los hechos. Pide revisar con objetividad antes de juzgar.", "Pausa necesaria para ver desde otro ángulo. Soltar el control y esperar abre una comprensión que la prisa no daría.|Te estancas en un sacrificio que ya no tiene sentido. Toca decidir si sigues esperando o si te liberas.", "Un ciclo termina para que otro empiece. No es un final literal, sino una transformación profunda que despeja espacio para lo nuevo.|Te aferras a lo que ya terminó por miedo al cambio. La transformación llega igual; resistirte solo la hace más lenta.", "Equilibrio, paciencia y armonía entre opuestos. Mezcla con medida y avanza sin prisa; el ritmo adecuado trae paz.|Hay exceso, impaciencia o desequilibrio. Falta moderar y volver al punto medio.", "Ataduras, tentaciones y apegos que se sienten difíciles de soltar. Reconocer qué te ata es el primer paso para elegir con libertad.|Empiezas a liberarte de una cadena o dependencia. Es el momento de recuperar tu poder y poner límites.", "Una sacudida repentina derrumba lo que estaba mal construido. Duele, pero deja ver la verdad y permite reconstruir sobre bases reales.|Evitas un derrumbe que ya se siente cerca o lo vives por dentro. Atender el problema a tiempo suaviza el golpe.", "Esperanza y sanación después de la tormenta. Confía en el proceso: la calma vuelve y la inspiración también.|Cansancio, desánimo o poca fe en que mejore. Pide pequeños gestos de cuidado para volver a creer.", "Ilusiones, miedos y cosas que no se ven claras. No decidas por impulso: lo que parece cierto aún puede estar cubierto de niebla.|La niebla empieza a disiparse y los miedos ceden. Lo oculto sale a la luz poco a poco.", "Alegría, éxito y claridad. Lo que hacías con esfuerzo empieza a dar frutos visibles; disfruta y compártelo.|Hay optimismo excesivo o una alegría que tarda en llegar. El éxito existe, solo necesita más tiempo o más realismo.", "Llamado a despertar y rendir cuentas contigo. Es momento de perdonar, cerrar etapas y responder a lo que realmente quieres.|Dudas de ti o ignoras un llamado importante. La culpa frena una decisión que ya sabes que debes tomar.", "Cierre exitoso de un ciclo y sensación de plenitud. Lo logrado se integra y se abre un nuevo comienzo.|Algo queda a medias o falta un último paso para cerrar. No tomes atajos: termina bien lo que empezaste.", "Nace una chispa de inspiración y energía para empezar algo nuevo. Si la alimentas con acción, se vuelve proyecto.|La idea no prende por falta de energía o por retrasos; revisa qué te quita impulso.", "Estás en el punto de decidir el rumbo con lo que ya lograste. Planear con visión te permite ir más allá de lo conocido.|El miedo a salir de lo seguro o una mala planeación te detienen.", "Lo sembrado empieza a extenderse y esperas resultados. Mantén la visión larga: lo que viene trae oportunidades de crecer.|Surgen retrasos u obstáculos y cuesta ver el avance; revisa tu plan.", "Celebración y estabilidad: un logro que se disfruta en comunidad o en casa. Es buen momento para agradecer lo construido.|Hay tensión en el hogar o una celebración que se aplaza; falta armonía.", "Choque de intereses y competencia. Hay fricción, pero también la oportunidad de afinar tu postura sin pelear por pelear.|Evitas un conflicto necesario o la disputa por fin se calma.", "Victoria y reconocimiento público tras el esfuerzo. Disfruta el éxito sin soberbia, porque otros lo ven.|El ego, la falta de reconocimiento o una caída de confianza empañan el logro.", "Defiendes tu posición frente a presiones. Perseverar y marcar tu ventaja te permite sostener lo que ganaste.|Te sientes rebasado y tentado a rendirte; descansa y reordena.", "Todo se acelera: noticias, movimiento y avances rápidos. Aprovecha el ritmo antes de que cambie.|Hay demoras o prisas mal dirigidas que dispersan la energía.", "Estás cerca de la meta pero cansado. Mantén la cautela y resiste un poco más: has llegado lejos.|El agotamiento o la desconfianza te hacen querer abandonar justo antes del final.", "Cargas demasiado: responsabilidades que se acumularon por esforzarte de más. Es tiempo de ver qué puedes delegar.|Sueltas cargas o delegas por fin, o te rebasa el cansancio; toca priorizar.", "Llega un mensaje o una idea que entusiasma. Curiosidad y ganas de explorar abren una nueva etapa.|Las noticias se demoran o la impulsividad hace empezar sin pensar.", "Acción rápida, pasión y aventura. Empujas con valentía hacia lo que quieres.|Imprudencia, enojo o impaciencia te hacen chocar con el camino.", "Carisma, confianza y calidez que inspiran a los demás. Brillas cuando actúas con seguridad y generosidad.|Celos, inseguridad o ganas de controlar opacan tu brillo.", "Liderazgo con visión y audacia: diriges con decisión y construyes con confianza.|Autoritarismo, impulsividad o ego rompen la confianza de quienes te siguen.", "Se abre el corazón a un nuevo amor, una ilusión o una creatividad. Permitirte sentir es el primer paso.|Las emociones están reprimidas o hay vacío afectivo; puede costar abrirse.", "Dos personas se reconocen y acuerdan caminar juntas. Conexión mutua, atracción y respeto.|Hay desequilibrio o desconfianza en el vínculo; falta reciprocidad.", "Celebración con amistades o comunidad. Compartir la alegría fortalece los lazos.|Excesos, chismes o aislamiento enfrían la convivencia.", "Apatía o desinterés: miras lo que ya tienes sin entusiasmo y ignoras una oportunidad que se ofrece. Pide reconsiderar.|Despiertas de la apatía y aceptas una oferta o una motivación nueva.", "Duelo por lo perdido. Es válido llorar, pero todavía hay copas en pie que puedes mirar.|Empiezas a aceptar la pérdida, perdonar y seguir adelante.", "Nostalgia y ternura: un reencuentro o un recuerdo feliz. Revisitar el pasado puede sanar si no te quedas ahí.|Vives anclado en el pasado o idealizas algo que ya no es.", "Muchas opciones y fantasías: no todo lo que brilla es real. Elige qué sueño merece tu energía.|La claridad llega y eliges; también puede haber una desilusión que enseña.", "Dejas lo que ya no llena para buscar algo más profundo. Es un adiós necesario aunque duela.|Miedo a partir, te quedas por costumbre o regresas a lo que ya no sirve.", "Deseo cumplido y satisfacción plena. Disfruta con gratitud lo que lograste.|Insatisfacción pese a tener lo que querías, o exceso de vanidad.", "Felicidad compartida, armonía familiar y plenitud emocional duradera. Es el hogar emocional soñado.|Conflictos familiares o expectativas rotas rompen la armonía.", "Un mensaje afectivo o una chispa creativa llega con sensibilidad. Sigue tu intuición sin miedo.|Inmadurez emocional o bloqueo creativo frenan la expresión.", "Romance, propuesta o encanto en movimiento. Actúas desde el corazón y buscas lo que idealizas.|Promesas vacías, celos o cambios de humor desgastan la ilusión.", "Compasión e intuición profundas. Cuidas con ternura y sabes escuchar lo que otros callan.|Dependencia emocional o hipersensibilidad te hacen absorber lo ajeno.", "Equilibrio emocional y madurez: sientes sin ser arrastrado por las emociones. Diplomacia y calma.|Frialdad o manipulación emocional ocultan lo que realmente sientes.", "Claridad súbita y verdad que corta la confusión. Una idea o decisión firme abre camino.|Confusión, juicio nublado o palabras duras impiden ver con claridad.", "Indecisión: te tapas los ojos para no elegir. Hay un empate que solo se rompe mirando lo que evitas.|La verdad sale a la luz o te obligan a decidir.", "Dolor del corazón por una decepción o una verdad difícil. Duele y es parte de sanar.|Empiezas a soltar el dolor y a perdonar.", "Descanso necesario. Una pausa para recuperarte antes de volver a la acción.|El agotamiento persiste o es momento de volver a moverte.", "Conflicto con ganadores aparentes: una victoria que deja sabor amargo. Piensa si vale la pena la pelea.|Reconciliación, arrepentimiento o una retirada que evita más daño.", "Transición: te alejas del dolor hacia aguas más tranquilas. Llevas lo aprendido contigo.|Te quedas atascado o te cuesta soltar para avanzar.", "Estrategia y sigilo: actuar por tu cuenta o con engaño. Cuidado con lo que ocultas o con quien oculta.|La conciencia aflora; confiesas o te descubren.", "Te sientes atrapado, aunque la salida está más cerca de lo que parece. Es un bloqueo más mental que real.|Te liberas, ves la salida y recuperas tu poder.", "Ansiedad, insomnio y pensamientos pesados. Muchas preocupaciones son peores en la mente que en la realidad.|La esperanza aparece tras la angustia y te animas a pedir ayuda.", "Un final doloroso: tocaste fondo o hubo traición. Aun así, lo peor ya ocurrió y desde ahí solo se sube.|Empiezas a recuperarte; lo peor pasó y resistes.", "Curiosidad aguda y vigilancia: ideas nuevas y ganas de entender todo. Piensa antes de hablar.|Chisme o palabras hirientes usadas sin cuidado.", "Acción rápida, franqueza y ambición mental. Vas directo a tu objetivo.|Agresividad, dispersión o precipitación te hacen chocar.", "Claridad, honestidad e independencia. Ves la verdad y la dices con elegancia.|Frialdad, amargura o dureza se imponen sobre la empatía.", "Intelecto, autoridad y verdad. Decides con lógica y justicia.|Abuso de poder o manipulación mental.", "Una oportunidad material concreta: una semilla de prosperidad. Si la cuidas, crece.|La oportunidad se pierde o una mala inversión frena el avance.", "Malabareas prioridades y recursos con flexibilidad. Mantén el equilibrio sin soltar nada importante.|Sobrecarga, desorden o desequilibrio financiero.", "Trabajo en equipo y oficio: cada quien aporta lo que sabe. Colaborar da resultados sólidos.|Falta de coordinación o mediocridad en el equipo.", "Seguridad y ahorro, aunque con apego: proteges lo ganado. Cuida que el control no te encierre.|Avaricia o miedo a perder te impiden soltar y fluir.", "Carencia o preocupación por el dinero y sensación de soledad. La ayuda está más cerca de lo que crees.|Salir de la crisis, recibir ayuda y recuperarte.", "Dar y recibir con equilibrio: una generosidad que vuelve. Compartir y pedir ayuda están en armonía.|Deudas, ayuda condicionada o desigualdad en el intercambio.", "Paciencia: evalúas lo sembrado y esperas los frutos. Ajusta, no abandones.|Impaciencia o esfuerzo sin resultado; revisa tu método.", "Dedicación y perfeccionamiento del oficio. La constancia te hace maestro.|Perfeccionismo, rutina o trabajo sin sentido.", "Independencia y disfrute del esfuerzo propio. Mereces lo que construiste.|Dependencia, gasto excesivo o inseguridad en lo logrado.", "Legado, herencia y estabilidad familiar duradera. Lo construido se comparte y perdura.|Pérdidas familiares o inestabilidad económica.", "Una oportunidad de estudiar, aprender o empezar un plan concreto. Ambición práctica y ganas de aprender.|Procrastinación o falta de enfoque.", "Constancia y responsabilidad: avanzas paso a paso con método. Lento pero seguro.|Estancamiento, terquedad o pereza.", "Abundancia práctica, calidez y hogar. Cuidas lo material con sensatez y generosidad.|Descuido, celos o materialismo.", "Prosperidad y éxito consolidados por años de trabajo. Seguridad y buen manejo de recursos.|Codicia, rigidez u obsesión con el dinero."].map(x=>x.split("|"));
DECK.forEach((c,i)=>{c.dup=DESC[i][0];c.drv=DESC[i][1]});
/* ---------- contexto según la pregunta ---------- */
const TOPICS=[
 ["amor",/conmigo|volver[aá]|regresar[aá]|reconcili|me busca|me escrib|me habl|nos casa|amor|pareja|novi[oa]|espos[oa]|\bex\b|relaci[oó]n|casar|matrimonio|sentim|coraz[oó]n|regres|\bama\b|\bquiere\b|cita|soltero|infiel|me extra/i],
 ["trabajo",/trabaj|empleo|jefe|negoci|dinero|ingres|sueldo|salario|deuda|econom|empresa|proyecto|carrera|ascenso|inver|cobr|venta|renta|pagar|lana/i],
 ["salud",/salud|enferm|dolor|cuerpo|embaraz|m[eé]dic|cirug|ansiedad|depres|sanar|operaci/i],
 ["familia",/familia|madre|padre|mam[aá]|pap[aá]|hij[oa]|herman|abuel|suegr|hogar|prim[oa]|t[ií][oa]\b/i],
 ["decision",/decid|elegir|opci[oó]n|debo|deber[ií]a|conviene|me voy|quedar|mudar|acept|dejar/i]];
function topicOf(q){for(const [k,re] of TOPICS)if(re.test(q))return k;return "general"}
const LENS={
amor:{M:"en el plano amoroso es una lección de fondo que marca el rumbo del vínculo.",B:"en el amor habla de pasión, iniciativa y ganas de conquistar o reavivar.",C:"en el amor toca la fibra emocional: sentimientos, ternura y compromiso.",E:"en el amor apunta a lo que se piensa y se dice: comunicación, dudas y verdades.",O:"en el amor habla de estabilidad, hechos concretos y de construir algo real."},
trabajo:{M:"en lo laboral y económico señala un giro de fondo en el rumbo profesional.",B:"en lo laboral habla de proyectos, liderazgo y energía para emprender.",C:"en el trabajo señala el ambiente humano, la vocación y lo que de verdad motiva.",E:"en el trabajo apunta a decisiones, contratos, negociaciones y choques de ideas.",O:"en lo económico habla de ingresos, ahorro y resultados tangibles."},
salud:{M:"en la salud apunta a una necesidad profunda de equilibrio entre cuerpo y mente.",B:"en la salud habla de vitalidad, energía y de cuidar el ritmo.",C:"en la salud destaca el peso de las emociones sobre el cuerpo.",E:"en la salud sugiere vigilar el estrés, la ansiedad y los pensamientos repetitivos.",O:"en la salud habla del cuerpo, los hábitos, el descanso y la rutina."},
familia:{M:"en lo familiar marca una lección de fondo sobre raíces y vínculos.",B:"en la familia habla de iniciativa, roles y dinámicas de poder en casa.",C:"en la familia toca el cariño, el perdón y los lazos emocionales.",E:"en la familia habla de lo que se dice y se calla, y de poner límites.",O:"en la familia habla de hogar, recursos compartidos y estabilidad."},
decision:{M:"ante la decisión indica que va más allá de una simple elección: es un parteaguas.",B:"ante la decisión empuja a actuar con valentía, pero midiendo el impulso.",C:"ante la decisión pide escuchar lo que se siente, no solo lo que conviene.",E:"ante la decisión pide claridad mental, datos y honestidad.",O:"ante la decisión pide mirar lo práctico: costos, tiempos y resultados reales."},
general:{M:"en lo que se pregunta es un mensaje de fondo, de los que cambian el rumbo.",B:"en lo que se pregunta pide acción, entusiasmo y movimiento.",C:"en lo que se pregunta pide atender emociones y vínculos.",E:"en lo que se pregunta pide pensar con claridad y decir la verdad.",O:"en lo que se pregunta pide pies en la tierra y pasos concretos."}};
const ADV={amor:"Habla claro con el corazón y no confundas ilusión con compromiso.",trabajo:"Da un paso concreto esta semana y deja por escrito lo que te comprometes a hacer.",salud:"Usa esta lectura solo como reflexión: ante cualquier síntoma consulta a un profesional de la salud.",familia:"Elige una conversación pendiente y ten primero la parte tuya.",decision:"Escribe los pros y contras y revisa cuál opción te deja más en paz al imaginarla dentro de un mes.",general:"Quédate con la carta que más te movió y pregúntate qué harías distinto hoy."};

/* ---------- tiradas ---------- */
const SP=[
{id:"celta",name:"Cruz Celta",w:40,pos:[["El presente","El tema central, el momento actual"],["El desafío","Lo que cruza y complica el camino"],["La raíz","La base profunda del asunto"],["El pasado reciente","Lo que acaba de quedar atrás"],["La meta","Lo que aspiras o piensas conscientemente"],["El futuro cercano","Lo que viene en poco tiempo"],["Tú mismo","Tu actitud y posición"],["El entorno","Influencias externas y personas alrededor"],["Esperanzas y miedos","Lo que deseas y lo que temes"],["El resultado","Hacia dónde se encamina todo"]]},
{id:"ppf",name:"Pasado, Presente y Futuro",w:6,pos:[["Pasado","Lo que dio origen a esto"],["Presente","Donde estás ahora"],["Futuro","Lo que se asoma"]]},
{id:"mce",name:"Mente, Cuerpo y Espíritu",w:5,pos:[["Mente","Lo que piensas"],["Cuerpo","Lo que vives en lo concreto"],["Espíritu","Lo que sientes en lo profundo"]]},
{id:"soc",name:"Situación, Obstáculo y Consejo",w:6,pos:[["Situación","Lo que está pasando"],["Obstáculo","Lo que se interpone"],["Consejo","Lo que conviene hacer"]]},
{id:"sino",name:"Sí o No",w:5,yn:1,pos:[["La respuesta","La carta que responde"],["Lo que la sostiene","Qué la respalda"],["Lo que debes saber","Un detalle que pesa"]]},
{id:"pareja",name:"Tirada de Relación",w:3,rel:1,pos:[["Tú","Tu energía en el vínculo"],["La otra persona","Su energía en el vínculo"],["La base","Sobre qué se apoya la relación"],["Lo que los une","Lo que los acerca"],["Lo que los separa","Lo que los distancia"],["Cómo evoluciona","Hacia dónde se mueve"],["El resultado","El desenlace probable"]]},
{id:"herradura",name:"Herradura",w:5,pos:[["El pasado","Antecedentes"],["El presente","Situación actual"],["El futuro inmediato","Lo próximo"],["Tú","Tu actitud"],["El entorno","Lo que te rodea"],["El obstáculo","Lo que frena"],["El resultado","El desenlace"]]},
{id:"arbol",name:"Árbol de la Vida",w:4,pos:[["Kether, la Corona","La meta más alta"],["Chokmah, la Sabiduría","El impulso creador"],["Binah, el Entendimiento","Lo que da forma"],["Chesed, la Misericordia","Lo que se expande"],["Geburah, el Rigor","Lo que corta y limita"],["Tiferet, la Belleza","El centro y el equilibrio"],["Netzach, la Victoria","El deseo y la emoción"],["Hod, el Esplendor","La mente y la palabra"],["Yesod, el Fundamento","Lo oculto que sostiene"],["Malkuth, el Reino","La realidad concreta"]]},
{id:"piramide",name:"Pirámide",w:5,pos:[["Pasado","La base de la pirámide"],["Presente","El centro de la base"],["Futuro","El otro extremo de la base"],["Influencias","Fuerzas que actúan"],["Consejo","Lo que se recomienda"],["Resultado","La cima"]]},
{id:"casas",name:"Las 12 Casas Astrológicas",w:4,pos:[["Casa I, Identidad","Cómo te muestras"],["Casa II, Recursos","Lo que tienes y valoras"],["Casa III, Comunicación","Lo que dices y escuchas"],["Casa IV, Hogar","Tus raíces"],["Casa V, Placer","Creatividad y gozo"],["Casa VI, Salud y trabajo","Rutina y cuidado"],["Casa VII, Pareja","Vínculos y socios"],["Casa VIII, Transformación","Lo que muere y renace"],["Casa IX, Horizontes","Viajes y creencias"],["Casa X, Vocación","Metas y reconocimiento"],["Casa XI, Amistades","Redes y proyectos"],["Casa XII, Lo oculto","Lo que no ves"]]},
{id:"decision",name:"Decisión en Cinco Cartas",w:5,pos:[["Opción A","Lo que ofrece el primer camino"],["Opción B","Lo que ofrece el segundo camino"],["Lo que no ves","Un factor escondido"],["Consejo","Hacia dónde inclinarte"],["Resultado","Lo que pasa si decides"]]},
{id:"elem",name:"Los Cuatro Elementos",w:5,pos:[["Fuego","Acción y voluntad"],["Agua","Emoción y vínculos"],["Aire","Mente y palabra"],["Tierra","Cuerpo y materia"]]},
{id:"cruz",name:"Cruz Simple",w:5,pos:[["El centro","El corazón del asunto"],["Pasado","Lo que quedó atrás"],["Futuro","Lo que viene"],["Consciente","Lo que sabes"],["Inconsciente","Lo que no admites"]]}];
function shuffled(){const a=DECK.map((_,i)=>i);for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- dibujo de cartas ---------- */
const LAY={1:[1],2:[1,1],3:[1,1,1],4:[2,2],5:[2,1,2],6:[2,2,2],7:[2,1,2,2],8:[2,2,2,2],9:[2,2,1,2,2],10:[2,2,2,2,2]};
function wrapName(s){const w=s.split(" ");const ls=[];let cur="";for(const x of w){if((cur+" "+x).trim().length>15&&cur){ls.push(cur);cur=x}else cur=(cur+" "+x).trim()}ls.push(cur);return ls}
let _cid=0;
function cardSVGTerm(c,rev,lite,noart){
  const id="k"+(_cid++);
  // columnas de código tenues, deterministas por carta
  let seed=(c.t==="M"?c.n:100+c.suit*14+c.n)*9301+49297;const rr=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  let rain="";
  for(let i=0;i<(lite?0:5);i++){const x=i<3?12+i*6:178-(i-3)*6;let y=34;let col="";for(let k=0;k<22;k++){col+=`<tspan x="${x}" dy="12">${GL[Math.floor(rr()*GL.length)]}</tspan>`}rain+=`<text x="${x}" y="${y}" font-size="9" fill="${PAL.g}" opacity="${(.1+rr()*.14).toFixed(2)}" text-anchor="middle">${col}</text>`}
  let art="";
  if(c.t==="M"){
    art=`<g stroke="${PAL.g}" fill="none" opacity=".9"><circle cx="100" cy="150" r="58" stroke-width="2"/><circle cx="100" cy="150" r="48" stroke-width="1" stroke-dasharray="2 5"/><circle cx="100" cy="150" r="66" stroke-width="1" opacity=".5"/>`+
      Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<line x1="${100+Math.cos(a)*66}" y1="${150+Math.sin(a)*66}" x2="${100+Math.cos(a)*78}" y2="${150+Math.sin(a)*78}" stroke-width="1.4"/>`}).join("")+
      `</g><text x="100" y="178" font-size="78" text-anchor="middle" fill="${PAL.g}" style="filter:drop-shadow(0 0 6px ${PAL.g})">${c.glyph}&#xFE0E;</text>`;
  }else if(c.n<=10){
    const rows=LAY[c.n],rh=170/rows.length,sz=Math.min(36,rh-6);
    rows.forEach((k,ri)=>{const y=65+ri*rh+(rh-sz)/2;(k===1?[100]:[68,132]).forEach(x=>{art+=`<use href="#s-${SKEY[c.suit].toLowerCase()}" x="${x-sz/2}" y="${y}" width="${sz}" height="${sz}" color="${PAL.g}"/>`})});
  }else{
    const lab=["SOTA","CABALLERO","REINA","REY"][c.n-11];
    art=`<circle cx="100" cy="135" r="60" fill="none" stroke="${PAL.g}" stroke-width="1.4" stroke-dasharray="3 5"/><use href="#s-${SKEY[c.suit].toLowerCase()}" x="62" y="97" width="76" height="76" color="${PAL.g}"/><text x="100" y="212" font-size="16" letter-spacing="3" text-anchor="middle" fill="${PAL.g}">${lab}</text>`;
  }
  const ci0=DECK.indexOf(c),ART=!noart&&window.ARCANO_ART&&window.ARCANO_ART[ci0];
  if(ART)art=`<image href="${esc(ART)}" x="14" y="54" width="172" height="204" preserveAspectRatio="xMidYMid slice"/>`;
  const ls=wrapName(c.name.toUpperCase());
  const nm=ls.map((l,i)=>`<text x="100" y="${ls.length===1?298:290+i*15}" font-size="${l.length>13?12.5:14}" letter-spacing="1.5" text-anchor="middle" fill="${PAL.g}">${esc(l)}</text>`).join("");
  const inner=`<rect width="200" height="330" fill="${PAL.bg}"/>${rain}
   <rect x="3" y="3" width="194" height="324" rx="8" fill="none" stroke="${PAL.g}" stroke-width="2.4"/>
   <rect x="10" y="10" width="180" height="310" rx="4" fill="none" stroke="${PAL.g3}" stroke-width="1"/>
   <path d="M10 28v-18h18M190 28v-18h-18M10 302v18h18M190 302v18h-18" fill="none" stroke="${PAL.g}" stroke-width="2"/>
   <text x="100" y="40" font-size="19" letter-spacing="3" text-anchor="middle" fill="${PAL.g}">${c.num}</text>
   <line x1="40" y1="50" x2="160" y2="50" stroke="${PAL.g3}"/><line x1="40" y1="262" x2="160" y2="262" stroke="${PAL.g3}"/>
   ${art}${nm}`;
  return `<svg viewBox="0 0 200 330" role="img" aria-label="${esc(c.name)}${rev?" invertida":""}" xmlns="http://www.w3.org/2000/svg" font-family="Share Tech Mono,Menlo,Consolas,monospace"><g ${rev?'transform="rotate(180 100 165)"':""}>${inner}</g></svg>`;
}

/* ---------- lectura ---------- */
function lensOf(c,topic,rev){const cat=c.t==="M"?"M":SKEY[c.suit];let s=LENS[topic][cat];return rev?"al estar invertida, esto se muestra bloqueado, demorado o vivido por dentro. En concreto, "+s:s}

/* ---------- conclusión profunda ---------- */
const TXT={
amor:{f:"En lo afectivo el cuadro es favorable: hay disposición real para que el vínculo avance, siempre que se diga con hechos y no solo con ganas.",m:"En lo afectivo el cuadro es mixto: hay cariño o interés, pero también dudas y cosas sin hablar. La claridad en la conversación decide hacia dónde se inclina.",d:"En lo afectivo el cuadro es exigente: hay heridas, silencios o expectativas que no coinciden. No es una sentencia: pide honestidad y poner límites antes de seguir invirtiendo emocionalmente."},
trabajo:{f:"En lo laboral y económico el cuadro favorece avanzar: hay recursos, momento y apoyo, siempre que lo concretes con un plan y fechas.",m:"En lo laboral y económico el cuadro es mixto: hay oportunidad, pero con condiciones, plazos o riesgos que conviene medir antes de comprometerte.",d:"En lo laboral y económico el cuadro es exigente: pesan los obstáculos, las demoras o la presión. Conviene proteger lo que ya tienes y avanzar en pasos pequeños."},
salud:{f:"En la salud el cuadro es favorable: el cuerpo y el ánimo responden bien a los cuidados. Mantén los hábitos que ya te hacen bien.",m:"En la salud el cuadro es mixto: hay señales que atender y también recursos para recuperarte. Escucha al cuerpo sin dramatizar.",d:"En la salud el cuadro es exigente: cansancio, estrés o tensión acumulada piden pausa y atención. Esto no es un diagnóstico: ante síntomas, consulta a un profesional."},
familia:{f:"En lo familiar el cuadro es favorable: hay cariño y disposición para acercarse o resolver. Un gesto concreto vale más que mil explicaciones.",m:"En lo familiar el cuadro es mixto: conviven afecto y viejas tensiones. Hablar de a poco y sin reproches abre más puertas que ganar la discusión.",d:"En lo familiar el cuadro es exigente: hay roles, deudas emocionales o silencios que pesan. Poner límites con cariño es parte de la solución."},
decision:{f:"Ante esta decisión el cuadro apoya avanzar: hay más respaldo que freno, y esperar demasiado podría costar más que elegir.",m:"Ante esta decisión ninguna opción gana por sí sola: depende de lo que más valores. Las cartas señalan qué cuidar en cada camino.",d:"Ante esta decisión el cuadro frena: falta información o algo no está listo. Conviene aplazar un poco, reunir datos y no decidir desde el miedo ni la prisa."},
general:{f:"En lo que preguntas el cuadro es favorable: la energía acompaña y hay margen para avanzar con confianza.",m:"En lo que preguntas el cuadro es mixto: hay apoyos y obstáculos al mismo tiempo, y lo que hagas inclina la balanza.",d:"En lo que preguntas el cuadro es exigente: hay bloqueos que conviene reconocer antes de actuar, sin perder la calma."}};
const STEPS={
B:["Elige una acción concreta y empieza hoy, aunque sea pequeña.","Ponle fecha límite a lo que quieres iniciar para que el impulso no se apague.","No decidas en caliente: espera una noche antes de responder o comprometerte."],
C:["Nombra lo que sientes, sin juzgarlo, antes de decidir.","Habla desde lo que necesitas y no desde lo que reclamas.","Aléjate de lo que solo te drena y cuida tu energía emocional."],
E:["Escribe los hechos por un lado y lo que imaginas por otro.","Di lo importante de forma directa y tranquila.","No tomes decisiones en medio de la ansiedad: primero descansa la mente."],
O:["Revisa números, tiempos y recursos reales antes de moverte.","Da un paso verificable esta semana y anótalo.","Evita los atajos: lo sólido se construye con constancia."],
M:["Trata esto como un punto de giro y dedícale tiempo y atención.","Pregúntate qué parte de esta historia te toca cambiar a ti.","Confía en el proceso, pero actúa: los arcanos mayores piden participación."]};
function seedRng(R){let h=hashStr(R.q+"|"+R.draws.map(d=>d.ci+(d.rev?"r":"u")).join(","));return n=>{h^=h<<13;h>>>=0;h^=h>>>17;h^=h<<5;h>>>=0;return h%n}}
function pickN(a,n,rn){const b=a.slice(),o=[];while(o.length<n&&b.length)o.push(b.splice(rn(b.length),1)[0]);return o}
const TXT2={
amor:{f:"En el amor las cartas abren la puerta: hay cariño disponible y ganas de avanzar. Lo que falta es decirlo claro y sostenerlo con actos.",m:"En el amor hay luz y sombra a la vez: sentimientos reales junto a dudas y silencios. Una conversación honesta puede inclinar todo hacia un lado.",d:"En el amor hay peso: expectativas que no coinciden o cosas dichas a medias. Cuídate primero y no fuerces respuestas que todavía no están listas."},
trabajo:{f:"En lo laboral y económico el camino se despeja: hay impulso y oportunidad. Conviene aterrizarlo con números, fechas y un primer paso verificable.",m:"En lo laboral y económico hay oportunidad con letra pequeña: revisa condiciones, tiempos y riesgos antes de comprometerte.",d:"En lo laboral y económico toca ir con cuidado: hay presión o demoras. Protege lo que ya tienes y evita decisiones por urgencia."},
salud:{f:"En la salud las señales son buenas: el cuerpo y el ánimo responden cuando te cuidas. Sostén tus rutinas y descansa a tiempo.",m:"En la salud hay avisos y recursos al mismo tiempo. Escucha lo que tu cuerpo dice sin alarmarte, y apóyate en un profesional si algo te preocupa.",d:"En la salud aparece cansancio o tensión acumulada. Es una invitación a pausar. Esto no es un diagnóstico: ante cualquier síntoma, consulta a un médico."},
familia:{f:"En lo familiar hay disposición para acercarse. Un gesto sencillo, como una llamada o una visita, dice más que una larga explicación.",m:"En lo familiar conviven cariño y viejas tensiones. Avanza de a poco, escucha primero y evita ganar la discusión a costa del vínculo.",d:"En lo familiar pesan silencios y asuntos pendientes. Poner límites con respeto te cuida a ti sin cerrar la puerta a los demás."},
decision:{f:"En esta decisión el viento sopla a favor: hay más apoyo que freno. Si ya lo pensaste bien, esperar mucho puede salir más caro que elegir.",m:"En esta decisión ninguna ruta gana sola: depende de tus valores. Anota qué ganas y qué pierdes en cada camino antes de elegir.",d:"En esta decisión falta información o el momento no es el adecuado. Pide datos, deja pasar unos días y vuelve a decidir con la cabeza fría."},
general:{f:"En lo que preguntas el panorama es favorable: hay energía a tu lado y margen para avanzar con confianza.",m:"En lo que preguntas hay apoyos y obstáculos juntos, y tus decisiones inclinan la balanza.",d:"En lo que preguntas hay bloqueos que conviene reconocer con calma antes de moverte."}};
const STEPS2={
B:["Empieza por lo más pequeño que puedas terminar hoy.","Cuéntale tu plan a alguien de confianza para darle compromiso.","Reserva tu energía: elige una sola batalla esta semana."],
C:["Escribe en papel lo que sientes antes de hablarlo.","Pregúntate qué necesitas tú, no solo qué esperas del otro.","Rodéate de quien te da calma y reduce lo que te agota."],
E:["Antes de responder, espera una noche y relee tu mensaje.","Pregunta lo que dudas en lugar de suponerlo.","Dale un descanso a la mente: camina o duerme antes de decidir."],
O:["Haz un presupuesto o lista de recursos reales antes de moverte.","Fija una fecha y una cifra concretas para tu siguiente paso.","Prefiere avanzar poco pero firme a prometer mucho."],
M:["Toma esto como una etapa y date tiempo para integrarla.","Hazte la pregunta de fondo: ¿qué estoy dispuesto a soltar?","Busca una señal concreta de avance esta semana y regístrala."]};
function conclusionHTML(R){return `<div class="sint"><h3>Conclusión</h3>${conclusion(R).map(s=>`<h4>${esc(s.h)}</h4>`+(s.p?s.p.map(x=>`<p>${esc(x)}</p>`).join(""):"")+(s.ul?`<ul>${s.ul.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"")).join("")}`}
function conclusionText(R){return conclusion(R).map(s=>s.h.toUpperCase()+"\n"+(s.p?s.p.join("\n"):"")+(s.ul?s.ul.map(x=>"- "+x).join("\n"):"")).join("\n\n")}

function joinL(t){const a=t.split(", ").map(x=>x.trim().toLowerCase()).filter(Boolean);return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" y "+a[a.length-1]}

/* ---------- fondo: lluvia (Terminal) o estrellas (Oro, Luna) ---------- */
const bg=$("#bg"),bx=bg.getContext("2d");let bdrops=[],bw=0,bh=0,stars=[];
function bgSize(){bw=bg.width=innerWidth;bh=bg.height=innerHeight;bdrops=Array.from({length:Math.ceil(bw/18)},()=>Math.random()*bh/18);
  stars=Array.from({length:Math.min(140,Math.ceil(bw*bh/9000))},()=>({x:Math.random()*bw,y:Math.random()*bh,r:Math.random()*1.4+.3,p:Math.random()*6.28,v:.4+Math.random()*1.2}));bgStatic()}
function bgStatic(){bx.fillStyle=PAL.bg;bx.fillRect(0,0,bw,bh);
  if(PAL.mode==="rain"){if(RM){bx.font="16px "+FNT();for(let i=0;i<120;i++){bx.fillStyle=PAL.g;bx.fillText(GL[Math.floor(Math.random()*GL.length)],Math.random()*bw,Math.random()*bh)}}}
  else starStep(0)}
function bgStep(t){
  if(PAL.mode!=="rain"){starStep(t);return}
  bx.fillStyle="rgba(0,0,0,.09)";bx.fillRect(0,0,bw,bh);bx.font="16px "+FNT();
  for(let i=0;i<bdrops.length;i++){const ch=GL[Math.floor(Math.random()*GL.length)];bx.fillStyle=PAL.g;bx.fillText(ch,i*18,bdrops[i]*18);if(bdrops[i]*18>bh&&Math.random()>.975)bdrops[i]=0;bdrops[i]+=.6}}
bgSize();addEventListener("resize",bgSize);
if(!RM){let last=0;const loop=t=>{if(t-last>60){bgStep(t);last=t}requestAnimationFrame(loop)};requestAnimationFrame(loop)}

/* ---------- barrido de código (cubre y revela de arriba a abajo) ---------- */
const fx=$("#fx"),fc=fx.getContext("2d"),CW=14;
function sweepRain(mode){ // mode: "cover" pinta negro con lluvia; "reveal" limpia
  return new Promise(res=>{
    if(RM){if(mode==="cover"){fx.width=innerWidth;fx.height=innerHeight;fc.fillStyle=PAL.bg;fc.fillRect(0,0,fx.width,fx.height);fx.classList.add("on")}else{fc.clearRect(0,0,fx.width,fx.height);fx.classList.remove("on")}return res()}
    const w=fx.width=innerWidth,h=fx.height=innerHeight,fs=15,TR=9;
    if(mode==="reveal"){fc.fillStyle=PAL.bg;fc.fillRect(0,0,w,h)}
    fx.classList.add("on");
    const n=Math.ceil(w/CW),y=Array.from({length:n},()=>-Math.random()*h*.55),sp=Array.from({length:n},()=>(.55+Math.random()*.9)*h*1.15);
    let t0=performance.now();
    const f=now=>{const dt=Math.min(.05,(now-t0)/1000);t0=now;let done=0;
      fc.font=fs+"px "+FNT();
      for(let i=0;i<n;i++){y[i]+=sp[i]*dt;const x=i*CW,hy=Math.min(y[i],h+TR*fs);
        if(y[i]>h+TR*fs+4){done++}
        if(mode==="cover"){if(y[i]>0){fc.fillStyle=PAL.bg;fc.fillRect(x,0,CW,Math.min(hy,h))}}
        else{if(y[i]>0){fc.clearRect(x,0,CW,Math.min(hy,h));}}
        for(let k=0;k<TR;k++){const gy=y[i]-k*fs;if(gy<0||gy>h+fs)continue;
          fc.fillStyle=k===0?PAL.hi:`rgba(${PAL.rgb},${(1-k/TR).toFixed(2)})`;
          fc.fillText(GL[Math.floor(Math.random()*GL.length)],x+1,gy)}}
      if(done<n)requestAnimationFrame(f);
      else{if(mode==="reveal"){fc.clearRect(0,0,w,h);fx.classList.remove("on")}else{fc.fillStyle=PAL.bg;fc.fillRect(0,0,w,h)}res()}};
    requestAnimationFrame(f);
  });
}

/* ---------- fase lunar ---------- */
function moonInfo(d){const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14);let p=((((d||new Date()).getTime()-ref)/864e5)%syn+syn)%syn/syn;
  const L=[["Luna nueva","🌑","momento de sembrar intenciones y empezar en silencio."],["Luna creciente","🌒","los planes empiezan a tomar forma: da pasos pequeños."],["Cuarto creciente","🌓","aparecen obstáculos que piden decisión y constancia."],["Gibosa creciente","🌔","afina detalles: el resultado está cerca."],["Luna llena","🌕","todo se ve con claridad: celebra y cierra ciclos."],["Gibosa menguante","🌖","agradece y comparte lo aprendido."],["Cuarto menguante","🌗","suelta lo que ya no suma."],["Luna menguante","🌘","descansa y limpia antes del nuevo ciclo."]];
  return L[Math.floor(p*8+.5)%8]}
function moonLine(){const m=moonInfo();return `${m[1]} ${m[0]}`}
/* ---------- vistas ---------- */
const view=$("#view");
let LAST=null;

/* ---------- ritual: elegir las cartas ---------- */
function pick(R){return new Promise(res=>{
  const n=R.draws.length,chosen=[];
  setNav(null);window.scrollTo(0,0);
  view.innerHTML=`<h1>Elige tus cartas<span class="cur"></span></h1><p class="sub">Piensa en tu pregunta y toca ${n} carta${n>1?"s":""} boca abajo. <span id="pk" aria-live="polite">0 de ${n}</span></p><div class="fan" id="fan">${Array.from({length:78},(_,i)=>`<button type="button" class="cb" data-s="${i}" aria-label="Carta ${i+1}"></button>`).join("")}</div><div class="acts"><button class="btn alt" id="pkauto" type="button">Que el destino elija por mí</button></div>`;
  const fin=()=>{R.draws.forEach((d,i)=>{const ci=R.deck[chosen[i]];d.c=DECK[ci];d.ci=ci});setTimeout(res,RM?100:650)};
  const mark=(b)=>{chosen.push(+b.dataset.s);b.classList.add("on");b.dataset.n=chosen.length;b.disabled=true;beep(300+chosen.length*40,.12);if(soundOn()&&navigator.vibrate)try{navigator.vibrate(10)}catch(e){}
    $("#pk").textContent=chosen.length+" de "+n;
    if(chosen.length>=n){document.querySelectorAll(".cb").forEach(x=>x.disabled=true);$("#pkauto").disabled=true;fin()}};
  view.querySelectorAll(".cb").forEach(b=>b.onclick=()=>{if(chosen.length<n)mark(b)});
  $("#pkauto").onclick=()=>{const left=[...view.querySelectorAll(".cb")].filter(b=>!b.disabled);
    while(chosen.length<n){const k=rnd(left.length);const b=left.splice(k,1)[0];if(b)mark(b)}};
})}
/* ---------- imagen para compartir ---------- */
function wrapTxt(x,t,w){const ws=t.split(" "),out=[];let c="";for(const k of ws){const n=c?c+" "+k:k;if(x.measureText(n).width>w&&c){out.push(c);c=k}else c=n}if(c)out.push(c);return out}
function svgImg(svg){return new Promise((res,rej)=>{const u=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));const i=new Image();i.onload=()=>{res(i);setTimeout(()=>URL.revokeObjectURL(u),2000)};i.onerror=rej;i.src=u})}
/* respaldo manual (portapapeles) */
function makeBackup(){const o={v:1,hist:ld("arc_hist")||[],prof:ld("arc_prof")||{},theme:ld("arc_theme")||"term"};return "ARCANO1:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
function restoreBackup(t){
  if(!t.startsWith("ARCANO1:"))return{ok:false,err:"Código no válido."};
  let o;try{o=JSON.parse(decodeURIComponent(escape(atob(t.slice(8)))))}catch(e){return{ok:false,err:"No se pudo leer el código."}}
  if(!o||!Array.isArray(o.hist))return{ok:false,err:"El respaldo no tiene lecturas."};
  const str=(x,n)=>String(x==null?"":x).slice(0,n),cur=ld("arc_hist")||[],ids=new Set(cur.map(r=>r.id));let n=0;const add=[];
  for(const r of o.hist){
    if(!r||typeof r.id!=="number"||ids.has(r.id)||typeof r.q!=="string"||!SP.some(x=>x.id===r.sp))continue;
    const sp=SP.find(x=>x.id===r.sp);
    if(!Array.isArray(r.ci)||r.ci.length!==sp.pos.length||!r.ci.every(i=>Number.isInteger(i)&&i>=0&&i<78))continue;
    add.push({id:r.id,t:str(r.t,40),name:str(r.name,40),other:str(r.other,40),q:str(r.q,400),birth:/^\d{4}-\d{2}-\d{2}$/.test(r.birth||"")?r.birth:"",sp:r.sp,tpc:["amor","trabajo","salud","familia","decision","general"].includes(r.tpc)?r.tpc:"",ci:r.ci,rv:r.ci.map((_,i)=>r.rv&&r.rv[i]?1:0),tp:r.ci.map((_,i)=>(r.tp&&Number.isInteger(r.tp[i]))?r.tp[i]:0),note:str(r.note,600)});n++}
  if(!n)return{ok:false,err:"No hay lecturas nuevas que restaurar."};
  sv("arc_hist",cur.concat(add.map(r=>Object.assign(r,{segs:[],saved:1}))).sort((a,b)=>b.id-a.id).slice(0,500));
  const pf=ld("arc_prof");if(!(pf&&pf.name)&&o.prof&&typeof o.prof.name==="string")sv("arc_prof",{name:str(o.prof.name,40),birth:/^\d{4}-\d{2}-\d{2}$/.test(o.prof.birth||"")?o.prof.birth:""});
  return{ok:true,n}}
let libF="all",libC=null;
const TL={amor:"Amor",trabajo:"Trabajo y dinero",salud:"Salud",familia:"Familia",decision:"Decisiones",general:"En general"};
/* ================= v3: diseño cósmico y lecturas ligadas a la pregunta ================= */
const isTerm=()=>PAL.mode==="rain";
const P=()=>isTerm()?"> ":"";
const FNT=()=>isTerm()?"monospace":"Cinzel, Georgia, serif";
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):s;
const lc=s=>s?s.charAt(0).toLowerCase()+s.slice(1):s;
const np=s=>String(s).replace(/[.\s]+$/,"");
const eff=d=>d.c.pol*(d.rev?-1:1);

function applyTheme(k){
  if(!THEMES[k])k="cosmo";THK=k;PAL=THEMES[k];const r=document.documentElement.style;
  ["bg","panel","g","g2","g3","g4","ink","dim","warn","rgb","hi","hov","gd","bgrgb"].forEach(n=>r.setProperty("--"+n,PAL[n]));
  r.setProperty("--neb1",PAL.neb1||"0,0,0");r.setProperty("--neb2",PAL.neb2||"0,0,0");
  document.body.classList.toggle("cos",!isTerm());document.body.classList.toggle("term",isTerm());
  r.setProperty("--back",`url("${backURI()}")`);
  const bgc=document.getElementById("bg");if(bgc)bgc.style.opacity=isTerm()?".32":"1";
  const b=document.getElementById("thb");if(b)b.textContent="Tema: "+PAL.name;
  if(typeof bgSize==="function"&&typeof bw!=="undefined"&&bw)bgSize();
}

/* ---------- qué tipo de pregunta es ---------- */
const QTL={sino:"Pregunta de sí o no",cuando:"Pregunta de tiempo",siente:"Sentimientos de otra persona",hacer:"Pide un consejo",futuro:"Lo que viene",abierta:"Pregunta abierta"};
function qtypeOf(q){
  const s=q.toLowerCase().replace(/^[¿¡\s]+/,"");
  if(/qu[eé] (siente|piensa|opina|sentir[aá]|pensar[aá])|me (ama|quiere|extra[ñn]a|piensa|recuerda|busca)\b|sus sentimientos|siente algo|le (gusto|intereso|importo)|est[aá] enamorad|piensa en m[ií]/.test(s))return "siente";
  if(/cu[aá]ndo|en cu[aá]nto tiempo|qu[eé] (d[ií]a|fecha|mes)|cu[aá]nto (falta|tarda|tiempo)/.test(s))return "cuando";
  if(/qu[eé] (debo|puedo|tengo que|me conviene|necesito) hacer|c[oó]mo (puedo|hago|debo|le hago|logro|consigo|mejoro|supero|atraigo|recupero)|qu[eé] hago|qu[eé] necesito|consejo|qu[eé] me recomiendas/.test(s))return "hacer";
  if(/qu[eé] (pasar[aá]|va a pasar|me espera|viene|depara|sigue)|c[oó]mo (me ir[aá]|me va a ir|ir[aá]|va a ir|ser[aá]|estar[aá]|termina)|futuro|este (mes|a[ñn]o)|pr[oó]xim[oa]s? (mes|a[ñn]o|semana)/.test(s))return "futuro";
  if(!/^(qu[eé]|c[oó]mo|cu[aá]ndo|d[oó]nde|por ?qu[eé]|qui[eé]n|cu[aá]l|cu[aá]nt|para qu[eé]|dime|quiero saber|necesito saber|h[aá]blame|expl[ií]came)/.test(s)&&/[?¿]/.test(q))return "sino";
  if(/s[ií] o no|^(va|van|voy|vas|vamos|volver|regresar|me |le |lo |la |nos |se |es |son |est[aá]|ser[aá]|habr[aá]|hay |tendr|podr|conseguir|lograr|deber[ií]a|debo|conviene|funcionar|quedar|ganar|aceptar|pasar[aá] |existe|tengo|sigo|vale la pena)/.test(s))return "sino";
  return "abierta";
}
const SUBJ=[
 [/\bmi ex\b|\bex ?(novi|pareja|espos)/,"lo tuyo con tu ex"],
 [/crush|me gusta alguien|conocer a alguien|alma gemela|solter[oa]|amor de mi vida|encontrar[eé]? (el )?amor|alguien especial/,"el amor que buscas"],
 [/\b(pareja|espos[oa]|marido|novi[oa])\b/,"tu relación"],
 [/entrevista|vacante|nuevo (trabajo|empleo)|trabajo nuevo|contrat/,"ese nuevo trabajo"],
 [/\bjefe|compa[ñn]er[oa]s de trabajo|ascenso|aumento/,"tu situación en el trabajo"],
 [/negocio|emprend|mi tienda|clientes|ventas/,"tu negocio"],
 [/deuda|dinero|lana|econom|pagar|ingres|cr[eé]dito|pr[eé]stamo/,"tu economía"],
 [/examen|escuela|universidad|beca|estudi|t[ií]tulo/,"tus estudios"],
 [/viaje|viajar|visa|extranjero/,"ese viaje"],
 [/mudar|mudanza|\bcasa\b|depa|departamento|rentar/,"el cambio de casa"],
 [/embaraz|beb[eé]/,"ese deseo de familia"],
 [/mam[aá]|madre|pap[aá]|padre|hij[oa]|herman|abuel|familia|suegr/,"lo que pasa en tu familia"],
 [/amig[oa]/,"esa amistad"],
 [/salud|enferm|operaci|tratamiento/,"tu salud"],
 [/trabaj|empleo|chamba/,"tu trabajo"]];
function subjOf(q,topic,other){const s=q.toLowerCase();if(other&&topic==="amor")return "lo tuyo con "+other;for(const [re,t] of SUBJ)if(re.test(s))return t;if(other)return "lo que tiene que ver con "+other;
  return {amor:"tu vida amorosa",trabajo:"tu trabajo y tu dinero",salud:"tu bienestar",familia:"tu familia",decision:"esta decisión",general:"lo que preguntas"}[topic]}

/* ---------- significados por tema de los 22 arcanos mayores ----------
   [amor derecha, amor invertida, trabajo derecha, trabajo invertida, lo que siente, consejo] */
const MT=[
["Un amor que llega sin aviso o una relación que pide frescura y aventura; no hay garantías, pero sí chispa.","Ligereza o falta de compromiso: alguien quiere la emoción sin la responsabilidad.","Un comienzo profesional distinto: un trabajo nuevo, un giro o un proyecto propio que da vértigo pero entusiasma.","Cuidado con renunciar o invertir sin plan; el impulso necesita números.","Curiosidad y ganas, pero también miedo a atarse; vive el momento más de lo que planea.","Da el primer paso con el corazón ligero, pero mira dónde pisas."],
["Seducción, iniciativa y química: tienes con qué conquistar o reavivar lo que quieres.","Palabras bonitas sin respaldo; revisa si lo que te dicen coincide con lo que hacen.","Tienes las habilidades y los contactos: es momento de presentar, vender o lanzar.","Talento desaprovechado o alguien que promete demasiado; pide todo por escrito.","Interés activo y ganas de impresionarte; sabe lo que quiere y piensa cómo lograrlo.","Usa lo que ya tienes: tu palabra, tu oficio y tu decisión."],
["Una conexión profunda y silenciosa; hay sentimientos que todavía no se dicen.","Secretos, distancia o algo que no te están contando; tu intuición ya lo sabe.","Observa y espera: la información clave aún no sale y te conviene escuchar más que hablar.","Rumores o datos ocultos; no firmes nada hasta tener toda la información.","Siente más de lo que muestra; es reservado y te observa con atención.","Confía en tu intuición y no reveles todas tus cartas todavía."],
["Amor que florece, ternura y sensualidad; un vínculo que crece si se nutre.","Das demasiado o te descuidas; el amor también necesita reciprocidad.","Abundancia y creatividad: proyectos que dan frutos; buen momento para crear y cobrar lo justo.","Bloqueo creativo o gastos de más por complacer; ordena antes de crecer.","Cariño, atracción y ganas de cuidarte; se siente bien a tu lado.","Cuídate como cuidarías lo que más quieres y deja que las cosas crezcan a su ritmo."],
["Una relación estable, con compromiso y alguien que protege; pide estructura y palabra cumplida.","Control, celos o rigidez; el amor no debería sentirse como obedecer.","Estabilidad, liderazgo y una autoridad a tu favor; buen momento para formalizar.","Choques con un jefe o exceso de control; elige tus batallas.","Te toma en serio y quiere algo estable, aunque le cueste expresarlo con ternura.","Pon orden, define reglas claras y sostén tu palabra."],
["Compromiso formal, valores compartidos y quizá presentaciones con la familia.","Presión de la familia o de las normas, o una relación que no encaja en lo esperado.","Instituciones, mentores y procesos formales a favor; aprende de quien sabe.","Burocracia o reglas que ya no te sirven; quizá toca abrir tu propio camino.","Quiere algo serio y bien hecho, aunque vaya despacio.","Pide consejo a alguien con experiencia y actúa según tus valores."],
["Amor verdadero, atracción mutua y una elección del corazón; de las mejores cartas para el amor.","Indecisión, una tercera persona o valores que no coinciden; falta elegir con honestidad.","Una alianza o sociedad que conviene; elige lo que te apasiona.","Dudas entre dos opciones o un socio poco alineado; aclara qué quiere cada quien.","Atracción real y conexión profunda; te tiene en el corazón.","Elige lo que te haga sentir coherente, no solo lo que te conviene."],
["Avance decidido: alguien toma la iniciativa y la relación se mueve.","Cada quien jala para su lado; sin una dirección común no hay avance.","Victoria por empuje: un ascenso, un logro o un proyecto que arranca con fuerza.","Prisa, choques o falta de rumbo; frena y define tu meta.","Determinación: quiere avanzar contigo, aunque a su manera y a su ritmo.","Decide hacia dónde vas y avanza sin distraerte."],
["Un amor que se sostiene con paciencia, ternura y valentía para hablar.","Inseguridad o emociones que te rebasan; primero recupera tu centro.","Constancia y carácter: ganas por perseverar, no por imponerte.","Agotamiento o dudas de tu capacidad; no te compares y sigue.","Te admira y siente algo intenso que intenta manejar con calma.","Sé suave pero firme: tu paciencia es tu poder."],
["Tiempo de introspección; el amor llega o madura cuando sabes lo que de verdad buscas.","Distancia, frialdad o aislamiento; alguien se encierra y no deja entrar.","Estudia, prepárate, especialízate: tu experiencia es tu ventaja.","Te aíslas o rechazas ayuda; un mentor podría ahorrarte camino.","Necesita espacio para entender lo que siente; piensa en ti en silencio.","Apártate un momento del ruido y escucha lo que tú quieres."],
["Un giro del destino: encuentros inesperados o un cambio que mueve la relación.","Altibajos y ciclos que se repiten; observa el patrón para romperlo.","Suerte y oportunidades que aparecen de pronto; aprovecha el momento.","Una mala racha temporal; ajusta y espera a que el ciclo cambie.","Algo en esa persona está cambiando respecto a ti; sus sentimientos están en movimiento.","Fluye con el cambio y aprovecha la oportunidad cuando gire a tu favor."],
["Equilibrio y honestidad: recibes lo que das y se aclaran los acuerdos.","Desequilibrio, injusticia o algo que no se ha dicho con verdad.","Contratos, acuerdos y decisiones justas a tu favor si actuaste bien.","Trámites detenidos o un trato injusto; revisa papeles con cuidado.","Te valora, pero evalúa con la cabeza; busca que sea justo para ambos.","Actúa con honestidad y pide lo que es justo, ni más ni menos."],
["Una pausa necesaria: mirar la relación desde otro ángulo lo cambia todo.","Esperas a alguien que no se decide; sacrificarte más no lo hará cambiar.","Detente y replantea; lo que parece retraso te prepara para algo mejor.","Estancamiento; deja de esperar y toma una decisión.","Está en pausa, indeciso, sin saber cómo dar el siguiente paso.","Suelta el control un momento y mira la situación desde otro lado."],
["Fin de una etapa en el amor que abre espacio a algo más verdadero; no es un final literal.","Aferrarse a lo que ya terminó; el cierre duele menos que la espera.","Cierre de ciclo laboral y renovación: cambio de puesto, de rubro o de forma de trabajar.","Resistencia a un cambio inevitable; prepárate en vez de negarlo.","Siente que algo entre ustedes tiene que transformarse para seguir.","Cierra con dignidad lo que ya cumplió su ciclo."],
["Armonía, reconciliación y un amor que se cocina a fuego lento.","Desequilibrio o excesos: una parte da más que la otra.","Colaboración, paciencia y equilibrio entre trabajo y vida.","Prisa o impaciencia que estropean el resultado; dosifica.","Calma y cariño sereno; quiere algo equilibrado contigo.","Ve con paciencia y busca el punto medio."],
["Atracción intensa y pasión, pero también apego; mira si ese lazo te hace libre.","Empiezas a romper un lazo que te ataba; recuperas tu poder.","Ambición y tentación de dinero rápido; cuidado con lo que te ata.","Te liberas de un trabajo o una deuda que te tenía atrapado.","Deseo fuerte y algo de obsesión: más pasión que paz.","Reconoce qué te ata y decide si quieres seguir ahí."],
["Una sacudida: una verdad sale a la luz y cambia la relación de golpe.","Una crisis que se aplaza; evitar la conversación no la desaparece.","Un cambio brusco: una reestructura o un proyecto que cae para dar paso a otro más sólido.","Se evita un derrumbe por poco; atiende las grietas ahora.","Confusión o choque emocional; algo le movió el piso.","Deja caer lo que ya no tiene base y reconstruye sobre la verdad."],
["Esperanza y sanación: un amor sincero o una relación que vuelve a creer.","Desilusión o poca fe en el amor; no cierres la puerta por una herida.","Inspiración y buena reputación; tus sueños profesionales tienen futuro.","Desánimo; recuerda por qué empezaste.","Te ve con ilusión y esperanza; despiertas algo bonito.","Sigue creyendo y da un paso pequeño hacia lo que sueñas."],
["Emociones intensas pero confusas; no todo es lo que parece y hay miedos de por medio.","La confusión se disipa y empiezas a ver con claridad a esa persona.","Información incompleta o engaños posibles; no decidas con prisa.","La verdad sale a flote y se aclara un asunto laboral.","Sentimientos confusos, dudas y miedos que no expresa.","No te guíes por el miedo ni por la fantasía; espera a ver claro."],
["Felicidad, amor correspondido y momentos luminosos; de las cartas más positivas.","Una alegría que tarda o expectativas muy altas; aun así, el panorama es bueno.","Éxito, reconocimiento y resultados visibles.","El éxito llega, pero más lento de lo que quisieras.","Le haces feliz; siente alegría y cariño sincero.","Muéstrate tal como eres y celebra lo que ya va bien."],
["Segundas oportunidades, reencuentros o un despertar sobre lo que quieres en el amor.","Culpa o reproches del pasado que no dejan avanzar.","Un llamado vocacional, una evaluación favorable o volver a algo que dejaste.","Dudas sobre tu camino; no ignores lo que te pide el alma.","Está reconsiderando lo que vivió contigo; hay ganas de reparar.","Perdona, haz balance y responde al llamado que llevas tiempo escuchando."],
["Plenitud: una relación completa o un ciclo amoroso que culmina bien.","Algo queda sin cerrar; falta un paso para sentirse completo.","Logro, culminación y posibilidad de expansión, incluso fuera de tu ciudad o país.","Un proyecto inconcluso; termina antes de empezar otro.","Se siente completo contigo y piensa a largo plazo.","Cierra bien este ciclo y celebra lo que lograste."]];

/* ---------- arcanos menores por tema ---------- */
const STAGE=["el inicio de","una elección o un encuentro en","el crecimiento de","una pausa que estabiliza","una prueba o una pérdida en","la recuperación y la armonía de","una prueba de paciencia en","movimiento rápido en","casi la culminación de","el punto máximo, o la carga, de"];
const SUITT={amor:["la pasión y la iniciativa","los sentimientos","la comunicación y las dudas","la estabilidad y los hechos"],trabajo:["los proyectos y la ambición","la vocación y el ambiente","las decisiones y negociaciones","el dinero y los resultados"],salud:["tu energía vital","tu estado emocional","el estrés y la mente","el cuerpo y los hábitos"],familia:["las dinámicas y los roles en casa","el cariño familiar","lo que se dice y se calla","el hogar y lo material"],decision:["tu impulso de actuar","lo que sientes ante cada opción","los argumentos y los datos","lo práctico: costos y tiempos"],general:["la acción","las emociones","la mente","lo material"]};
const COURT=[
 ["una persona joven, entusiasta y curiosa, o noticias que llegan","alguien aventurero, apasionado e impaciente","una persona cálida, segura y carismática","una persona líder, visionaria y con carácter"],
 ["una persona joven, sensible y soñadora, o un mensaje afectivo","alguien romántico que llega con una propuesta","una persona intuitiva, empática y protectora","una persona madura emocionalmente, diplomática y serena"],
 ["una persona joven, observadora y de mente rápida","alguien directo, ambicioso y a veces brusco","una persona independiente, honesta y exigente","una persona racional, justa y con autoridad"],
 ["una persona joven, estudiosa y con ganas de aprender","alguien constante, trabajador y responsable","una persona práctica, generosa y hogareña","una persona próspera, protectora y de palabra"]];
const SUITSIGN=["Aries, Leo o Sagitario","Cáncer, Escorpio o Piscis","Géminis, Libra o Acuario","Tauro, Virgo o Capricornio"];
const FEEL=[
 ["deseo y ganas de acercarse a ti","impaciencia o un enojo que no termina de decir","interés intermitente: hay chispa, falta constancia"],
 ["cariño sincero y ganas de compartir","tristeza, nostalgia o confusión emocional","sentimientos tiernos que todavía no se atreve a mostrar"],
 ["piensa mucho en ti, aunque más con la cabeza que con el corazón","dudas, ansiedad o heridas que le hacen poner distancia","está analizando la situación antes de decidir qué siente"],
 ["interés serio y ganas de algo estable contigo","inseguridad o prioridades puestas en otra parte","aprecio tranquilo: demuestra más con hechos que con palabras"]];
const TL2={amor:"en el amor,",trabajo:"en el trabajo y el dinero,",salud:"en tu bienestar,",familia:"en la familia,",decision:"ante tu decisión,",general:"en lo que preguntas,"};
function topicLine(d,topic,pre){return topicLine0(d,topic,pre).replace(/\bde el /g,"del ").replace(/\ba el /g,"al ")}
function topicLine0(d,topic,pre){
  const c=d.c,kw=joinL(d.rev?c.rv:c.up),P0=pre?cap(TL2[topic])+" ":"";
  if(c.t==="M"){const m=MT[c.n];if(topic==="amor")return P0+(pre?lc(m[d.rev?1:0]):m[d.rev?1:0]);if(topic==="trabajo")return P0+(pre?lc(m[d.rev?3:2]):m[d.rev?3:2]);return cap(kw)+": "+lensOf(c,topic,d.rev)}
  if(c.n<=10)return `${P0}${pre?"esta":"Esta"} carta marca ${STAGE[c.n-1]} ${SUITT[topic][c.suit]}${d.rev?", vivido con bloqueos o por dentro":""}: ${kw}.`;
  return `${P0}${pre?"habla":"Habla"} de ${SUITT[topic][c.suit]}: ${kw}. Puede representar a ${COURT[c.suit][c.n-11]}${d.rev?", aunque ahora muestra su lado difícil":""}, quizá de signo ${SUITSIGN[c.suit]}.`;
}
function feelLine(d){const c=d.c;
  if(c.t==="M")return (d.rev?"Por dentro, y con bloqueos, ":"")+(d.rev?lc(MT[c.n][4]):MT[c.n][4]);
  const e=eff(d);let s=cap(FEEL[c.suit][e>0?0:e<0?1:2])+".";if(c.n>10)s+=` La carta la retrata como ${COURT[c.suit][c.n-11]}.`;return s}
function adviceLine(d){const c=d.c;if(c.t==="M")return (d.rev?"Primero suelta lo que bloquea. ":"")+MT[c.n][5];return tipOf(c,d.rev,d.tip)}

/* ---------- papel de cada posición ---------- */
function roleOf(p){const s=p.toLowerCase();
  if(/la respuesta/.test(s))return "answer";if(/consejo/.test(s))return "advice";if(/otra persona/.test(s))return "other";
  if(/resultado|cima|reino/.test(s))return "result";if(/desaf[ií]o|obst[aá]culo|separa|rigor/.test(s))return "obst";
  if(/futuro|evoluciona|pr[oó]ximo|cercano/.test(s))return "future";if(/pasado|ra[ií]z|base|antecedente/.test(s))return "past";
  if(/presente|situaci[oó]n|centro/.test(s))return "present";if(/^t[uú]$|t[uú] mismo|identidad/.test(s))return "you";
  if(/oculto|inconsciente|no ves|esperanzas|debes saber/.test(s))return "hidden";if(/une/.test(s))return "link";return ""}
const RI={past:s=>`De dónde viene ${s}`,present:s=>`Lo que hoy mueve ${s}`,future:s=>`Lo que se acerca en ${s}`,obst:s=>`Lo que se interpone en ${s}`,advice:s=>`El consejo para ${s}`,result:s=>`Hacia dónde va ${s}`,you:s=>`Tu papel en ${s}`,other:(s,o)=>`Lo que siente ${o||"la otra persona"}`,hidden:s=>`Lo que no se ve en ${s}`,answer:()=>"La carta que responde",link:()=>"Lo que los une"};
function cardReading(d,R){
  const role=roleOf(d.pos[0]),subj=R.subj||subjOf(R.q,R.topic,R.other);
  let body=role==="other"?feelLine(d):role==="advice"?adviceLine(d):topicLine(d,R.topic,!role);
  const lead=role?`${RI[role](subj,R.other)}: ${lc(body)}`:`${d.pos[1]}: ${lc(topicLine(d,R.topic,false))}`;
  return {lead,desc:d.rev?d.c.drv:d.c.dup,tip:role==="advice"?"":adviceLine(d),kw:d.rev?d.c.rv:d.c.up};
}
function explain(d){return d.pos[0]+": "+d.c.name+(d.rev?" invertida":"")+". "+(d.rev?d.c.drv:d.c.dup)}

/* ---------- veredicto ponderado y tiempos ---------- */
function wOf(d){const r=roleOf(d.pos[0]);return r==="answer"?3:r==="result"?2:(r==="future"||r==="advice")?1.5:1}
function score(dr){let s=0,w=0;dr.forEach(d=>{const k=wOf(d);s+=eff(d)*k;w+=k});return w?s/w:0}
function verdict(dr){const s=score(dr);return s>=.45?["SÍ","Las cartas se alinean a favor."]:s>=.15?["PROBABLEMENTE SÍ","Hay más apoyo que obstáculos, pero conviene cuidar los detalles."]:s>-.15?["INCIERTO","Está en equilibrio: depende de lo que hagas tú."]:s>-.45?["PROBABLEMENTE NO","Hay más resistencia que apoyo ahora mismo."]:["NO","Por ahora las cartas se alinean en contra."]}
function tendency(dr){const s=score(dr);return s>=.2?"f":s<=-.2?"d":"m"}
function nextPhase(target){const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14),now=Date.now();const p=(((now-ref)/864e5)%syn+syn)%syn;let dd=((target*syn-p)%syn+syn)%syn;if(dd<.5)dd+=syn;return new Date(now+dd*864e5)}
const fDM=d=>d.toLocaleDateString("es-MX",{day:"numeric",month:"long"});
function timing(R){const dr=R.draws,src=dr.find(d=>roleOf(d.pos[0])==="result")||dr.find(d=>roleOf(d.pos[0])==="future")||dr.find(d=>roleOf(d.pos[0])==="answer")||dr[dr.length-1];
  const T=["pronto: en días o pocas semanas, porque Bastos es el palo de la rapidez","en semanas, cuando lo emocional termine de madurar","en semanas, con idas y vueltas antes de definirse","en meses: Oros avanza lento, pero lo que llega se queda"];
  let t=src.c.t==="M"?"cuando completes un proceso interior: los arcanos mayores miden etapas, no días":T[src.c.suit];
  if(src.rev)t+=". Al salir invertida, anuncia algún retraso";
  return `por ${src.c.name} en «${src.pos[0]}», el movimiento llega ${t}. Como referencia en el calendario, ${(()=>{const nw=nextPhase(0),fl=nextPhase(.5),a=`la luna nueva del ${fDM(nw)} (buen momento para empezar)`,b=`la luna llena del ${fDM(fl)} (momento de ver resultados)`;return nw<fl?`viene ${a} y después ${b}`:`viene ${b} y después ${a}`})()}.`}

/* ---------- combinaciones ---------- */
const COMBO=[[6,37,"una de las combinaciones más claras de amor correspondido."],[13,16,"un cambio radical e inevitable: algo termina de golpe para empezar de nuevo."],[19,21,"éxito pleno: lo que buscas tiene muy buen pronóstico."],[16,17,"después de la sacudida llega la sanación."],[15,6,"atracción intensa con apego: revisa si es amor o dependencia."],[18,2,"mucho está oculto todavía: no decidas hasta ver claro."],[10,7,"un giro rápido a tu favor si te mueves."],[20,13,"un renacimiento: cierras una etapa para despertar a otra."],[3,36,"algo nace con ternura: un amor nuevo o un proyecto muy querido."],[1,64,"una oportunidad de dinero que puedes concretar con tu talento."],[45,19,"felicidad emocional y familiar muy marcada."],[73,4,"estabilidad económica duradera."],[52,59,"una herida fuerte que está por cerrarse: lo peor ya pasó."],[22,29,"noticias y arranques rápidos."],[12,9,"tiempo de pausa y reflexión: nada se resuelve con prisa."],[17,19,"una esperanza que se cumple."],[11,5,"asuntos formales que se resuelven con orden y paciencia."],[0,36,"un comienzo emocional sin miedo: alguien o algo nuevo llega al corazón."],[14,37,"una reconciliación posible y serena."],[18,58,"la ansiedad agranda lo que temes; mucho de eso no es real."]];
function combos(dr){const s=new Set(dr.map(d=>d.ci)),o=[];COMBO.forEach(([a,b,t])=>{if(s.has(a)&&s.has(b))o.push(`${DECK[a].name} con ${DECK[b].name}: ${t}`)});
  const ac=dr.filter(d=>d.c.t==="m"&&d.c.n===1).length,ct=dr.filter(d=>d.c.t==="m"&&d.c.n>10).length;
  if(ac>=2)o.push(`${ac} ases en la tirada: hay varios comienzos posibles al mismo tiempo; elige cuál alimentar.`);
  if(ct>=3)o.push(`${ct} figuras de la corte: varias personas influyen en este asunto; no depende solo de ti.`);
  return o}

/* ---------- conclusión ---------- */
function conclusion(R){return conclusion0(R).map(x=>R.name?x:{h:x.h,p:x.p&&x.p.map(nn),ul:x.ul&&x.ul.map(nn)})}
const nn=t=>String(t).replace(/^, /,"").replace(/^./,c=>c.toUpperCase());
function conclusion0(R){
  const {draws,sp,name,other,q,topic}=R,n=draws.length,tend=tendency(draws),qt=R.qt||qtypeOf(q),subj=R.subj||subjOf(q,topic,other),rn=seedRng(R);
  const nm=d=>d.c.name+(d.rev?" invertida":""),mn=d=>joinL(d.rev?d.c.rv:d.c.up),by=r=>draws.find(d=>roleOf(d.pos[0])===r);
  const last=draws[n-1],res=by("result")||by("answer")||last,TX=()=>[TXT[topic][tend],TXT2[topic][tend]][rn(2)],sec=[],A=[];
  if(qt==="sino"||sp.yn){const v=verdict(draws),pr=draws.filter(d=>eff(d)>0).sort((a,b)=>wOf(b)-wOf(a))[0],co=draws.filter(d=>eff(d)<0).sort((a,b)=>wOf(b)-wOf(a))[0];
    A.push(`${name}, a tu pregunta «${q}» las cartas responden: ${v[0].toLowerCase()}. ${v[1]}`);
    if(pr||co)A.push((pr?`A favor pesa ${nm(pr)} en «${pr.pos[0]}»: ${mn(pr)}.`:"No hay una carta que empuje claramente a favor.")+(co?` En contra, ${nm(co)} en «${co.pos[0]}»: ${mn(co)}.`:" No aparece una carta que se oponga con fuerza."));
    A.push(TX())}
  else if(qt==="cuando"){A.push(`${name}, sobre «${q}»: ${timing(R)}`);A.push(TX())}
  else if(qt==="siente"){const o=by("other")||draws[0];A.push(`${name}, sobre «${q}»: ${nm(o)} en «${o.pos[0]}» muestra esto: ${lc(feelLine(o))}`);if(o.c.t==="M"&&topic==="amor")A.push(MT[o.c.n][o.rev?1:0]);A.push(TX())}
  else if(qt==="hacer"){const a=by("advice")||res;A.push(`${name}, a «${q}» las cartas responden con un consejo claro a través de ${nm(a)}: ${lc(adviceLine(a))}`);A.push(TX())}
  else if(qt==="futuro"){const f=by("future")||res;A.push(`${name}, sobre «${q}»: lo que se asoma viene marcado por ${nm(f)}, que habla de ${mn(f)}. ${cap(lc(topicLine(f,topic,false)))}`);A.push(TX())}
  else{const ans={f:"las cartas tienden al sí y respaldan avanzar.",m:"las cartas responden con un «depende»: hay apoyo y también condiciones que cuidar.",d:"las cartas piden cautela: hoy pesan más los obstáculos que los apoyos."}[tend];
    A.push(`${name}, sobre «${q}»${other?` (acerca de ${other})`:""}: ${ans}`);A.push(TX())}
  sec.push({h:"Respuesta a tu pregunta",p:A});
  let key=null;if(n>=3){let b=-1;draws.slice(1,-1).forEach(d=>{const w=(d.c.t==="M"?2:0)+Math.abs(d.c.pol)+(d.rev?.3:0);if(w>b){b=w;key=d}})}
  const cnt=[0,0,0,0];draws.forEach(d=>{if(d.c.suit>=0)cnt[d.c.suit]++});const M=draws.filter(d=>d.c.t==="M").length,mx=Math.max(...cnt),rvn=draws.filter(d=>d.rev).length;
  let st=`La historia de ${subj} empieza en «${draws[0].pos[0]}» con ${nm(draws[0])}: ${mn(draws[0])}.`;
  if(key)st+=` El punto de mayor peso está en «${key.pos[0]}», con ${nm(key)}: ${mn(key)}.`;
  if(n>1)st+=` Y se cierra en «${last.pos[0]}» con ${nm(last)}: ${mn(last)}.`;
  const ext=[];
  if(n>=3){ext.push(M>=Math.ceil(n*.4)?`Con ${M} arcanos mayores de ${n}, esta consulta no es menor: toca temas de fondo, no solo del momento.`:M===0?"Sin arcanos mayores, el asunto se resuelve en lo cotidiano y depende mucho de tus decisiones.":`Con ${M} arcano${M>1?"s":""} mayor${M>1?"es":""}, hay ${M>1?"momentos":"un momento"} de giro que vale la pena reconocer.`);
    if(mx>=2&&mx>=n*.34){const si=cnt.indexOf(mx);ext.push(`Domina el elemento ${SEL[si]} (${SUITS[si]}): todo gira en torno a ${["la acción, el deseo y la energía","las emociones y los vínculos","los pensamientos, las palabras y los conflictos","el dinero, el cuerpo y los hechos concretos"][si]}.`)}
    ext.push(rvn===0?"Ninguna carta salió invertida: la energía fluye sin bloqueos evidentes.":rvn>=n/2?"La mitad o más de las cartas salió invertida: hay bloqueos internos o asuntos por resolver antes de avanzar.":"Las cartas invertidas marcan los puntos donde conviene ir más despacio.")}
  sec.push({h:"Cómo se cuenta la historia",p:[st,ext.join(" ")].filter(Boolean)});
  const cb=combos(draws);if(cb.length)sec.push({h:"Combinaciones que destacan",ul:cb});
  if(qt!=="cuando"&&n>=3&&(topic==="amor"||topic==="trabajo"))sec.push({h:"Sobre los tiempos",p:[cap(timing(R))]});
  const sg=signOf(R.birth);
  if(sg){const has=cnt[sg[1]]>0;sec.push({h:"Tu signo",p:[`Como ${sg[0]} (${SEL[sg[1]]}), ${has?`tu elemento aparece en la tirada: tienes recursos propios para manejar esto. Apóyate en tu ${ELADV[sg[1]]}.`:`tu elemento no aparece en la tirada, así que aportas justo lo que falta: ${ELADV[sg[1]]}. Úsalo a tu favor.`}`]})}
  let cat=mx>=2&&mx>=n*.34?SKEY[cnt.indexOf(mx)]:(n>=3&&M>=Math.ceil(n*.4)?"M":(last.c.t==="M"?"M":SKEY[last.c.suit]));
  const adv=by("advice");const steps=(adv?[adviceLine(adv)]:[]).concat(pickN(STEPS[cat].concat(STEPS2[cat]),adv?2:3,rn));
  sec.push({h:"Qué hacer",ul:steps});
  const wk=draws.slice().sort((a,b)=>eff(a)-eff(b))[0],wv=eff(wk),rv1=draws.find(d=>d.rev);
  sec.push({h:"Qué cuidar",p:[wv<0?`Vigila ${nm(wk)} en «${wk.pos[0]}»: ${mn(wk)}. Es el punto más delicado de ${subj}.`:(rv1?`Presta atención a ${nm(rv1)}: ${mn(rv1)}.`:"No hay una alerta fuerte: cuida lo que ya funciona y no lo des por hecho.")].concat(other?[`Esta lectura describe la energía alrededor de ${other}. Lo que sí puedes mover es tu parte: lo que haces, dices y decides.`]:[])});
  sec.push({h:"Para llevarte",p:[`${name}, quédate con ${nm(res)}: ${mn(res)}. Lo que las cartas dicen sobre ${subj} se completa con lo que decidas hacer desde hoy.`]});
  return sec;
}

/* ---------- tiradas según la pregunta ---------- */
function pickSpread(topic,other,qt){
  const ws=SP.map(s=>{let w=s.id==="pareja"?(topic==="amor"?14:other?8:3):s.w;
    if(qt==="sino")w=s.id==="sino"?60:s.id==="soc"?8:s.pos.length>7?1:w;
    if(qt==="siente")w=s.id==="pareja"?200:s.id==="mce"?10:s.pos.length>7?1:w;
    if(qt==="hacer")w=s.id==="soc"?60:s.id==="decision"?14:w;
    if(qt==="cuando")w=s.id==="ppf"?24:s.id==="piramide"?14:s.id==="herradura"?12:s.pos.length>7?2:w;
    if(qt==="futuro")w=s.id==="ppf"?16:s.id==="herradura"?14:s.id==="celta"?14:w;
    if(topic==="decision"&&qt!=="sino")w=s.id==="decision"?w+30:w;return w});
  let t=ws.reduce((a,b)=>a+b,0),r=rnd(t*10)/10;for(let i=0;i<SP.length;i++){r-=ws[i];if(r<0)return SP[i]}return SP[0]}
function makeReading(name,other,q,birth,spid,tpc){
  let topic=tpc||topicOf(q);if(!tpc&&topic==="general"&&other)topic="amor";const qt=qtypeOf(q),sp=(spid&&SP.find(x=>x.id===spid))||pickSpread(topic,!!other,qt),idx=shuffled();
  const draws=sp.pos.map((p,i)=>({pos:p,c:DECK[idx[i]],ci:idx[i],rev:rnd(100)<35,tip:rnd(1000)}));
  return{name,other,q,topic,tpc:tpc||"",qt,subj:subjOf(q,topic,other),sp,draws,birth:birth||"",spid:spid||"",deck:idx}}
function fromRec(r){const sp=SP.find(x=>x.id===r.sp)||SP[0],topic=r.tpc||topicOf(r.q);
  return{name:r.name,other:r.other,q:r.q,birth:r.birth||"",topic,tpc:r.tpc||"",qt:qtypeOf(r.q),subj:subjOf(r.q,topic,r.other),sp,rid:r.id,note:r.note||"",draws:sp.pos.map((p,i)=>({pos:p,c:DECK[r.ci[i]],ci:r.ci[i],rev:!!r.rv[i],tip:(r.tp&&r.tp[i])||0}))}}

/* ---------- cartas: diseño cósmico ---------- */
const STARP=(x,y,s)=>`M${x} ${y-s}L${(x+s*.28).toFixed(1)} ${(y-s*.28).toFixed(1)}L${x+s} ${y}L${(x+s*.28).toFixed(1)} ${(y+s*.28).toFixed(1)}L${x} ${y+s}L${(x-s*.28).toFixed(1)} ${(y+s*.28).toFixed(1)}L${x-s} ${y}L${(x-s*.28).toFixed(1)} ${(y-s*.28).toFixed(1)}Z`;
function cardSVG(c,rev,lite,noart){
  if(isTerm())return cardSVGTerm(c,rev,lite,noart);
  const id="k"+(_cid++),G=PAL.g,ci0=DECK.indexOf(c),FF="Cinzel,Georgia,serif";
  let seed=(ci0+1)*7919;const rr=()=>{seed=(seed*9301+49297)%233280;return seed/233280};
  let st="";for(let i=0;i<(lite?10:26);i++){st+=`<circle cx="${(16+rr()*168).toFixed(1)}" cy="${(16+rr()*298).toFixed(1)}" r="${(rr()*1.1+.3).toFixed(2)}" fill="${PAL.hi}" opacity="${(.2+rr()*.55).toFixed(2)}"/>`}
  let art="";
  if(c.t==="M"&&ARTM[c.n]){
    art=`<path d="M38 262V120A62 62 0 0 1 162 120V262" fill="url(#${id}h)" stroke="${G}" stroke-width="1" opacity=".9"/><path d="M45 262V122A55 55 0 0 1 155 122V262" fill="none" stroke="${G}" stroke-width=".6" stroke-dasharray="1 4" opacity=".7"/><g color="${G}" stroke="${G}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${lite?"":` filter="url(#${id}g)"`}>${ARTM[c.n]}</g>`;
  }else if(c.t==="M"){
    const rays=Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,l=i%2?70:84;return `<line x1="${(100+Math.cos(a)*59).toFixed(1)}" y1="${(155+Math.sin(a)*59).toFixed(1)}" x2="${(100+Math.cos(a)*l).toFixed(1)}" y2="${(155+Math.sin(a)*l).toFixed(1)}"/>`}).join("");
    art=`<circle cx="100" cy="155" r="86" fill="url(#${id}h)"/><g stroke="${G}" fill="none" stroke-linecap="round"><g stroke-width="1.3" opacity=".8">${rays}</g><circle cx="100" cy="155" r="54" stroke-width="1.8"/><circle cx="100" cy="155" r="47" stroke-width=".9" stroke-dasharray="1 4"/></g>
     <path d="${STARP(100,62,7)}" fill="${G}"/><path d="${STARP(100,250,5)}" fill="${G}" opacity=".8"/>
     <text x="100" y="179" font-size="68" text-anchor="middle" fill="${G}" font-family="serif"${lite?"":` filter="url(#${id}g)"`}>${c.glyph}&#xFE0E;</text>`;
  }else if(c.n<=10){
    const rows=LAY[c.n],rh=176/rows.length,sz=Math.min(38,rh-6);
    art=`<ellipse cx="100" cy="155" rx="80" ry="100" fill="url(#${id}h)"/>`;
    if(c.n===1)art+=`<circle cx="100" cy="155" r="56" fill="none" stroke="${G}" stroke-width="1.4"/><circle cx="100" cy="155" r="64" fill="none" stroke="${G}" stroke-width=".7" stroke-dasharray="2 4"/><path d="${STARP(100,78,6)}" fill="${G}"/><path d="${STARP(100,232,6)}" fill="${G}"/><use href="#s-${SKEY[c.suit].toLowerCase()}" x="58" y="113" width="84" height="84" color="${G}"/>`;
    else rows.forEach((k,ri)=>{const y=67+ri*rh+(rh-sz)/2;(k===1?[100]:[66,134]).forEach(x=>{art+=`<use href="#s-${SKEY[c.suit].toLowerCase()}" x="${x-sz/2}" y="${y}" width="${sz}" height="${sz}" color="${G}"/>`})});
  }else{
    const lab=["SOTA","CABALLERO","REINA","REY"][c.n-11];
    art=`<circle cx="100" cy="138" r="80" fill="url(#${id}h)"/><circle cx="100" cy="138" r="58" fill="none" stroke="${G}" stroke-width="1.4"/><circle cx="100" cy="138" r="64" fill="none" stroke="${G}" stroke-width=".7" stroke-dasharray="2 4"/>
     <path d="M70 74l10 12 10-16 10 16 10-16 10 16 10-12v14H70z" fill="${G}" opacity="${c.n>=13?".95":".0"}"/>
     <use href="#s-${SKEY[c.suit].toLowerCase()}" x="64" y="102" width="72" height="72" color="${G}"/><text x="100" y="226" font-size="13" letter-spacing="4" text-anchor="middle" fill="${G}" font-family="${FF}">${lab}</text>`;
  }
  const ART=!noart&&window.ARCANO_ART&&window.ARCANO_ART[ci0];
  if(ART)art=`<image href="${esc(ART)}" x="14" y="52" width="172" height="212" preserveAspectRatio="xMidYMid slice"/>`;
  const ls=wrapName(c.name.toUpperCase()),two=ls.length>1;
  const nm=ls.map((l,i)=>`<text x="100" y="${two?287+i*14:294}" font-size="${l.length>13?11:12.5}" letter-spacing="1.6" text-anchor="middle" fill="${G}" font-family="${FF}" font-weight="600">${esc(l)}</text>`).join("");
  const cor=[[22,22],[178,22],[22,308],[178,308]].map(([x,y])=>`<path d="M${x} ${y-5}l5 5-5 5-5-5z" fill="${G}"/>`).join("");
  const inner=`<rect width="200" height="330" rx="14" fill="url(#${id}b)"/>${st}
   <rect x="5" y="5" width="190" height="320" rx="11" fill="none" stroke="${G}" stroke-width="2"/>
   <rect x="11" y="11" width="178" height="308" rx="7" fill="none" stroke="${G}" stroke-width=".7" opacity=".6"/>${cor}
   <path d="M42 34h36M122 34h36" stroke="${G}" stroke-width=".8" opacity=".7"/>
   <text x="100" y="40" font-size="16" letter-spacing="2" text-anchor="middle" fill="${G}" font-family="${FF}" font-weight="600">${c.num}</text>
   ${art}<rect x="22" y="${two?270:276}" width="156" height="${two?42:28}" rx="14" fill="${PAL.bg}" fill-opacity=".85" stroke="${G}" stroke-width=".9"/>${nm}`;
  return `<svg viewBox="0 0 200 330" role="img" aria-label="${esc(c.name)}${rev?" invertida":""}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PAL.panel}"/><stop offset=".55" stop-color="${PAL.bg}"/><stop offset="1" stop-color="${PAL.panel}"/></linearGradient><radialGradient id="${id}h"><stop offset="0" stop-color="${G}" stop-opacity=".26"/><stop offset="1" stop-color="${G}" stop-opacity="0"/></radialGradient><filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g ${rev?'transform="rotate(180 100 165)"':""}>${inner}</g></svg>`;
}
function backSVG(){const G=PAL.g;
  const rays=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,l=i%2?48:60;return `<line x1="${(100+Math.cos(a)*30).toFixed(1)}" y1="${(165+Math.sin(a)*30).toFixed(1)}" x2="${(100+Math.cos(a)*l).toFixed(1)}" y2="${(165+Math.sin(a)*l).toFixed(1)}"/>`}).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 330"><defs><radialGradient id="bb" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="${PAL.panel}"/><stop offset="1" stop-color="${PAL.bg}"/></radialGradient></defs><rect width="200" height="330" rx="14" fill="url(#bb)"/><rect x="5" y="5" width="190" height="320" rx="11" fill="none" stroke="${G}" stroke-width="2.4"/><rect x="12" y="12" width="176" height="306" rx="7" fill="none" stroke="${G}" stroke-width=".8" stroke-dasharray="2 4"/><g stroke="${G}" fill="none" stroke-width="1.5" stroke-linecap="round">${rays}<circle cx="100" cy="165" r="25"/><circle cx="100" cy="165" r="68" stroke-width=".9"/><circle cx="100" cy="165" r="76" stroke-width=".6" stroke-dasharray="1 5"/></g><circle cx="100" cy="165" r="18" fill="${G}"/><circle cx="107" cy="160" r="16" fill="${PAL.bg}"/><g fill="${G}"><path d="${STARP(100,44,10)}"/><path d="${STARP(100,286,10)}"/><path d="${STARP(40,100,4)}"/><path d="${STARP(160,100,4)}"/><path d="${STARP(40,230,4)}"/><path d="${STARP(160,230,4)}"/></g></svg>`}
const backURI=()=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(backSVG());

/* ---------- fondo de estrellas con estrellas fugaces ---------- */
var SHOOT=null;
function starStep(t){bx.clearRect(0,0,bw,bh);
  for(const q of stars){const a=.3+.7*Math.abs(Math.sin(q.p+t/1000*q.v));bx.fillStyle=`rgba(${PAL.rgb},${(a*.85).toFixed(2)})`;bx.beginPath();bx.arc(q.x,q.y,q.r,0,6.283);bx.fill()}
  if(RM)return;
  if(!SHOOT&&Math.random()<.004)SHOOT={x:Math.random()*bw*.8,y:Math.random()*bh*.4,t:t};
  if(SHOOT){const k=(t-SHOOT.t)/900;if(k>1){SHOOT=null;return}const x=SHOOT.x+k*260,y=SHOOT.y+k*120,g=bx.createLinearGradient(x-90,y-42,x,y);g.addColorStop(0,`rgba(${PAL.rgb},0)`);g.addColorStop(1,`rgba(${PAL.rgb},${(1-k).toFixed(2)})`);bx.strokeStyle=g;bx.lineWidth=1.6;bx.beginPath();bx.moveTo(x-90,y-42);bx.lineTo(x,y);bx.stroke()}}

/* ---------- transición: velo de polvo de estrellas ---------- */
function sweep(mode){
  if(isTerm())return sweepRain(mode);
  return new Promise(res=>{const w=fx.width=innerWidth,h=fx.height=innerHeight;fx.classList.add("on");
    if(RM){if(mode==="cover"){fc.fillStyle=PAL.bg;fc.fillRect(0,0,w,h)}else{fc.clearRect(0,0,w,h);fx.classList.remove("on")}return res()}
    const D=mode==="cover"?600:850,pts=Array.from({length:110},()=>({x:Math.random()*w,y:h*.2+Math.random()*h*.9,v:60+Math.random()*180,r:Math.random()*1.8+.4})),t0=performance.now();
    const f=now=>{const k=Math.min(1,(now-t0)/D),a=mode==="cover"?k:1-k;fc.clearRect(0,0,w,h);fc.fillStyle=`rgba(${PAL.bgrgb},${a.toFixed(3)})`;fc.fillRect(0,0,w,h);
      const pa=Math.sin(k*Math.PI);fc.fillStyle=`rgba(${PAL.rgb},${(pa*.9).toFixed(2)})`;
      for(const p of pts){fc.beginPath();fc.arc(p.x,p.y-p.v*k,p.r,0,6.283);fc.fill()}
      if(k<1)requestAnimationFrame(f);else{if(mode==="reveal"){fc.clearRect(0,0,w,h);fx.classList.remove("on")}res()}};
    requestAnimationFrame(f)})}

const QEX=["¿Volverá conmigo?","¿Qué siente por mí?","¿Me conviene cambiar de trabajo?","¿Cuándo mejorará mi economía?","¿Qué debo hacer con esta decisión?","¿Qué me espera este mes?"];
const TPCS=[["","Automático"],["amor","Amor"],["trabajo","Trabajo y dinero"],["salud","Salud"],["familia","Familia"],["decision","Decisión"]];
async function consult(R){
  const {name,other,q,sp}=R,T=isTerm(),sq=q.length>46?q.slice(0,46)+"…":q;
  const lines=T?[(name?`> Identificando consultante: <span class="ok">${esc(name)}</span>`:"> Abriendo consulta…"),other?`> Localizando a <span class="ok">${esc(other)}</span> en la red…`:"",`> Analizando consulta: «${esc(sq)}»`,`> Tema: ${TL[R.topic]} · ${QTL[R.qt]}`,"> Barajando 78 arcanos…"]
    :[(name?`Conectando con tu energía, <span class="ok">${esc(name)}</span>…`:"Conectando con tu pregunta…"),other?`Siguiendo el hilo que te une con <span class="ok">${esc(other)}</span>…`:"",`Escuchando tu pregunta: «${esc(sq)}»`,`<span class="ok">${TL[R.topic]}</span> · ${QTL[R.qt]}`,"Barajando los 78 arcanos…"];
  view.innerHTML=`<h1>${T?"Buscando":"Barajando"}<span class="cur"></span></h1><div class="box log" id="lg" aria-live="polite">${T?"":`<div class="shuf" aria-hidden="true"><img src="${backURI()}" alt=""><img src="${backURI()}" alt=""><img src="${backURI()}" alt=""></div>`}</div>`;
  const lg=$("#lg"),add=(t,c)=>{const p=document.createElement("p");if(c)p.className=c;p.innerHTML=t;lg.appendChild(p)},gap=RM?120:560;
  for(const l of lines.filter(Boolean)){add(l);await sleep(gap)}
  add(`${T?"TIRADA":"Tirada"}: ${esc(sp.name)} · ${sp.pos.length} carta${sp.pos.length>1?"s":""}`,"big");await sleep(RM?200:1400);
}
function plainText(R){
  const {name,other,q,sp,draws}=R;let t=`ARCANO CERO · ${sp.name}\nConsultante: ${name}${other?` · sobre ${other}`:""}\nPregunta: ${q}\n\n`;
  draws.forEach((d,i)=>{const cr=cardReading(d,R);t+=`${i+1}. ${d.pos[0]}: ${d.c.name}${d.rev?" (invertida)":""}\n${cr.lead}\n\n`});
  if(sp.yn||R.qt==="sino")t+="Veredicto: "+verdict(draws)[0]+"\n\n";
  return t+conclusionText(R)}
function formCards(){
  const cs=[...document.querySelectorAll("#tbl .flip")];
  cs.forEach(f=>f.onclick=()=>{if(!f.classList.contains("on")){f.classList.add("on");beep(420,.14);return}const a=document.getElementById("rd"+f.dataset.i);if(a)a.scrollIntoView({behavior:RM?"auto":"smooth",block:"start"})});
  if(RM){cs.forEach(c=>c.classList.add("on"));return}
  cs.forEach((c,i)=>setTimeout(()=>{if(c.classList.contains("on"))return;c.classList.add("on");beep(380+i*45,.16);if(soundOn()&&navigator.vibrate)try{navigator.vibrate(12)}catch(e){}},500+i*300));
}
function libDetail(){
  const el=$("#libd");if(!el)return;if(libC===null){el.innerHTML="";return}
  const c=DECK[libC],up={c,rev:false,tip:0},dn={c,rev:true,tip:1};
  const rows=c.t==="M"?[["Amor",MT[c.n][0]],["Amor, invertida",MT[c.n][1]],["Trabajo y dinero",MT[c.n][2]],["Trabajo, invertida",MT[c.n][3]],["Qué siente la otra persona",MT[c.n][4]],["Consejo",MT[c.n][5]]]
    :[["Amor",topicLine(up,"amor",false)],["Trabajo y dinero",topicLine(up,"trabajo",false)],["Qué siente la otra persona",feelLine(up)],["Si sale invertida, en el amor",topicLine(dn,"amor",false)],["Consejo",adviceLine(up)]].concat(c.n>10?[["Como persona",cap(COURT[c.suit][c.n-11])+"; a menudo de signo "+SUITSIGN[c.suit]+"."]]:[]);
  el.innerHTML=`<div class="sint"><div class="dc"><div class="cw">${cardSVG(c,false,true)}</div><div><h3>${esc(c.name)}</h3><p class="kw">${esc(c.up)}</p><h4 style="margin-top:0">Derecha</h4><p>${esc(c.dup)}</p><h4>Invertida</h4><p>${esc(c.drv)}</p></div></div>
   <h4>Cómo se lee según el tema</h4><ul>${rows.map(([k,v])=>`<li><b>${k}:</b> ${esc(v)}</li>`).join("")}</ul></div>`;
}
const GREKO_FB="https://www.facebook.com/grekovidente";
const GREKO_WA="529999046705";
const waLink=(m)=>"https://wa.me/"+GREKO_WA+"?text="+encodeURIComponent(m||"Hola Greko, vengo de Arcano Cero y quiero una consulta contigo.");
const WA_ICO='<svg class="wa-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z"/></svg>';
function waBtn(txt,msg,cls){return `<a class="${cls||"btn wa"}" href="${esc(waLink(msg))}" target="_blank" rel="noopener noreferrer">${WA_ICO}<span>${txt}</span></a>`}
/* Firma discreta de quien hizo el sitio y la app: al pasar el cursor invita a pedir uno propio */
function makerLine(){return `<footer class="maker"><a href="https://polarissoundlab.com/#contacto" target="_blank" rel="noopener noreferrer" aria-label="Diseño y desarrollo por DFD y Polaris Sound Lab. ¿Quieres tu propia app o página? Contacto"><span class="mk-a">Diseño y desarrollo · <b>DFD</b> × <b>Polaris Sound Lab</b></span><span class="mk-b" aria-hidden="true">¿Quieres tu app o página? Hablemos →</span></a></footer>`}
function gkAv(sz){return `<img class="gk-av" src="img/greko-avatar.jpg" alt="Greko Vidente" width="${sz||84}" height="${sz||84}"${sz?` style="flex-basis:${sz}px;width:${sz}px;height:${sz}px"`:""} loading="lazy" decoding="async">`}
const PLUS_SP=["celta","arbol","casas"];
function isPlus(){try{return localStorage.getItem("arc_plus")==="1"}catch(e){return false}}
const spLocked=id=>PLUS_SP.includes(id)&&!isPlus();
/* ---------- carta de aclaración ---------- */
function addClarify(R){
  const max=isPlus()?3:1;R.cl=R.cl||[];
  if(R.cl.length>=max){plusView();return}
  const used=new Set(R.draws.map(d=>d.ci).concat(R.cl.map(d=>d.ci)));let ci;do{ci=rnd(78)}while(used.has(ci));
  const d={pos:["Aclaración","Lo que precisa la respuesta"],c:DECK[ci],ci,rev:rnd(100)<35,tip:rnd(1000)};R.cl.push(d);
  const e=eff(d),tone=e>0?"refuerza lo positivo de tu lectura":e<0?"señala el punto que todavía pide trabajo":"pide paciencia: el asunto se define con tus acciones";
  const html=`<article class="rd clar"><div class="cw">${cardSVG(d.c,d.rev)}</div><div><h3><span class="pos">Carta de aclaración</span>${esc(d.c.name)}${d.rev?" · invertida":""}</h3><p class="kw">${esc(d.rev?d.c.rv:d.c.up)}</p><p class="ap">Esta carta ${tone}. ${esc(topicLine(d,R.topic,true))}</p><p class="tip">✦ ${esc(adviceLine(d))}</p></div></article>`;
  $("#clbox").insertAdjacentHTML("beforeend",html);beep(520,.18);
  const b=$("#clar");if(b)b.textContent=R.cl.length>=max?(isPlus()?"Ya usaste tus 3 aclaraciones":"Más aclaraciones con Plus"):"Sacar otra carta de aclaración";
}
/* ---------- tiradas Plus ---------- */
const _pick=pickSpread;
pickSpread=function(topic,other,qt){if(isPlus())return _pick(topic,other,qt);let s,n=0;do{s=_pick(topic,other,qt)}while(PLUS_SP.includes(s.id)&&++n<40);return PLUS_SP.includes(s.id)?SP[1]:s};
/* ---------- mazo ilustrado: escenas de los 22 arcanos mayores (trazo dorado) ---------- */
const SUN=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`+Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${(x+Math.cos(a)*(r+3)).toFixed(1)} ${(y+Math.sin(a)*(r+3)).toFixed(1)}L${(x+Math.cos(a)*(r+8)).toFixed(1)} ${(y+Math.sin(a)*(r+8)).toFixed(1)}"/>`}).join("");
const MOONC=(x,y,r)=>`<path d="M${x+r*.3} ${y-r}A${r} ${r} 0 1 0 ${x+r*.3} ${y+r}A${r*.8} ${r*.8} 0 1 1 ${x+r*.3} ${y-r}Z" fill="currentColor"/>`;
const HEAD=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r||7}"/>`;
const STR=(x,y,s)=>`<path d="${STARP(x,y,s)}" fill="currentColor" stroke="none"/>`;
const ARTM=[
/*0 Loco*/ SUN(138,96,10)+`<path d="M44 236H118L132 252"/>`+HEAD(94,128)+`<path d="M94 135L91 176M91 176L80 210M91 176L106 208M92 148L74 162M92 148L114 134L126 112"/><circle cx="128" cy="108" r="7"/><circle cx="72" cy="165" r="3" fill="currentColor"/><path d="M58 234q2-14 14-12l4-8M60 234v-8M70 234v-8"/>`,
/*1 Mago*/ `<path d="M88 92c4-7 10-7 12 0s8 7 12 0-8-7-12 0-8 7-12 0z"/>`+HEAD(100,116)+`<path d="M100 123V180M100 134L120 108L124 98M100 140L80 160M88 180H112L118 214H82Z"/><path d="M56 214H144M62 214V244M138 214V244"/><circle cx="70" cy="207" r="5"/><path d="M84 203v8M80 207h8"/><path d="M126 202l4 10h-8z"/><path d="M138 199v12"/>`+STR(60,100,4)+STR(140,104,3),
/*2 Sacerdotisa*/ `<path d="M54 92V244M66 92V244M134 92V244M146 92V244M50 92H70M130 92H150"/><text x="60" y="130" font-size="12" text-anchor="middle" fill="currentColor" stroke="none" font-family="serif">B</text><text x="140" y="130" font-size="12" text-anchor="middle" fill="currentColor" stroke="none" font-family="serif">J</text>`+HEAD(100,122)+`<path d="M92 108a8 8 0 0 1 16 0M100 129L80 222H120Z"/><path d="M92 160h16v18h-16z"/>`+MOONC(92,234,10),
/*3 Emperatriz*/ Array.from({length:7},(_,i)=>STR(70+i*10,100-Math.sin(i/6*Math.PI)*10,3)).join("")+HEAD(100,124)+`<path d="M100 131L76 214H124Z"/><circle cx="128" cy="180" r="12"/><path d="M128 168v-8M124 164h8" /><path d="M128 174a6 6 0 1 1 0 .1"/><path d="M52 244q8-30 0-60M52 196l-8-6M52 210l8-6M52 224l-8-6M148 244q-8-30 0-60M148 196l8-6M148 210l-8-6M148 224l8-6"/>`,
/*4 Emperador*/ `<path d="M64 100H136V240H64ZM64 100l-8-10M136 100l8-10"/><path d="M58 92q-8 0-6-8M142 92q8 0 6-8"/>`+HEAD(100,128)+`<path d="M90 118l4-8 6 6 6-6 4 8M100 135V200M100 150L80 168M100 150L120 140M86 200H114V232H86Z"/><path d="M120 140V112"/><circle cx="120" cy="108" r="4"/><circle cx="78" cy="172" r="6"/><path d="M78 166v-6"/>`,
/*5 Hierofante*/ `<path d="M88 112h24M86 122h28M84 132h32M90 112l10-16 10 16"/><path d="M100 96v-6"/>`+HEAD(100,142)+`<path d="M100 149L78 226H122Z"/><path d="M86 176l28 0M100 166v28"/><path d="M60 222l24-26M140 222l-24-26"/><circle cx="58" cy="226" r="5"/><circle cx="142" cy="226" r="5"/><path d="M84 196l-4 4M80 192l4 4M116 196l4 4M120 192l-4 4"/>`,
/*6 Enamorados*/ SUN(100,92,9)+`<path d="M78 108q-18-10-26 4M122 108q18-10 26 4M76 112q-14 2-20 12M124 112q14 2 20 12"/>`+HEAD(70,150)+HEAD(130,150)+`<path d="M70 157L68 210M68 210L60 240M68 210L76 240M70 168L86 182M130 157L132 210M132 210L124 240M132 210L140 240M130 168L114 182"/><path d="M100 196c-6-8-16-2-10 6l10 10 10-10c6-8-4-14-10-6z" fill="currentColor"/>`,
/*7 Carro*/ Array.from({length:5},(_,i)=>STR(68+i*16,92,3)).join("")+`<path d="M62 100H138M66 100V140M134 100V140"/>`+HEAD(100,124)+`<path d="M92 114l8-6 8 6M100 131V160M100 140L84 128M100 140L116 128"/><path d="M60 160H140V200H60Z"/><circle cx="72" cy="212" r="12"/><circle cx="128" cy="212" r="12"/><path d="M72 212h.1M128 212h.1"/><path d="M60 246q4-16 16-14 8-6 14 4M140 246q-4-16-16-14-8-6-14 4"/>`,
/*8 Fuerza*/ `<path d="M88 100c4-7 10-7 12 0s8 7 12 0-8-7-12 0-8 7-12 0z"/>`+HEAD(78,128)+`<path d="M78 135L72 200H96ZM80 150L104 168"/><circle cx="126" cy="190" r="22"/>`+Array.from({length:10},(_,i)=>{const a=i*Math.PI/5;return `<path d="M${(126+Math.cos(a)*22).toFixed(1)} ${(190+Math.sin(a)*22).toFixed(1)}L${(126+Math.cos(a)*30).toFixed(1)} ${(190+Math.sin(a)*30).toFixed(1)}"/>`}).join("")+`<circle cx="119" cy="186" r="2" fill="currentColor"/><circle cx="133" cy="186" r="2" fill="currentColor"/><path d="M120 198q6 5 12 0M126 192v4"/><path d="M50 244H150"/>`,
/*9 Ermitaño*/ `<path d="M86 116q14-22 28 0L124 236H76Z"/><path d="M92 120q8-8 16 0"/><path d="M118 140L138 150M138 150v12"/><path d="M132 162h12l-2 16h-8z"/>`+STR(138,170,5)+`<path d="M78 150L58 244"/><path d="M44 244H160"/>`+STR(60,96,2)+STR(146,104,2),
/*10 Rueda*/ `<circle cx="100" cy="168" r="50"/><circle cx="100" cy="168" r="34"/><circle cx="100" cy="168" r="8"/>`+Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return `<path d="M${(100+Math.cos(a)*8).toFixed(1)} ${(168+Math.sin(a)*8).toFixed(1)}L${(100+Math.cos(a)*50).toFixed(1)} ${(168+Math.sin(a)*50).toFixed(1)}"/>`}).join("")+["T","A","R","O"].map((l,i)=>{const a=-Math.PI/2+i*Math.PI/2;return `<text x="${(100+Math.cos(a)*42).toFixed(1)}" y="${(172+Math.sin(a)*42).toFixed(1)}" font-size="10" text-anchor="middle" fill="currentColor" stroke="none" font-family="serif">${l}</text>`}).join("")+`<path d="M52 96q10 10 0 20"/>`+STR(148,100,4)+`<path d="M60 236q10-8 20 0t20 0 20 0 20 0"/>`,
/*11 Justicia*/ `<path d="M100 88V232M84 232H116"/><path d="M100 92l-4 8h8z" fill="currentColor"/><path d="M54 124H146M54 124L42 164M54 124L66 164M146 124L134 164M146 124L158 164"/><path d="M40 164q14 12 28 0M132 164q14 12 28 0"/><path d="M92 108l8-14 8 14"/>`,
/*12 Colgado*/ `<path d="M56 96H144M68 96V244M132 96V244"/><path d="M100 96V122"/><path d="M100 122L100 172M100 122L88 108M100 122L112 140L100 148"/><path d="M100 150L84 160M100 150L116 160"/>`+HEAD(100,182,8)+`<circle cx="100" cy="182" r="15" stroke-dasharray="2 3"/><path d="M60 244q40-10 80 0"/>`,
/*13 Muerte*/ `<path d="M70 244V130M70 130L112 138L70 150"/><path d="M90 138l4-4 4 4-4 4zM86 142l4 4M98 142l-4 4M94 130v-2"/><circle cx="94" cy="138" r="7"/><path d="M118 244V176H130V244M150 244V176H162"/>`+SUN(140,196,10).replace(/cx="140" cy="196" r="10"/,'cx="140" cy="196" r="10"')+`<path d="M44 244H160"/><path d="M50 228q8-6 16 0"/>`,
/*14 Templanza*/ HEAD(100,118)+`<path d="M86 100q-30-14-38 18M114 100q30-14 38 18M100 125L80 214H120Z"/><path d="M96 160l4-8 4 8z"/><path d="M60 150h18l-3 16h-12zM122 176h18l-3 16h-12z"/><path d="M76 164q14 2 22 8t30 6" stroke-dasharray="3 3"/><path d="M80 244q20-10 40 0"/>`+STR(100,96,4),
/*15 Diablo*/ `<path d="M76 96q4 18 16 22M124 96q-4 18-16 22"/><circle cx="100" cy="132" r="16"/><path d="M93 128h.1M107 128h.1M94 138q6 4 12 0"/><path d="M100 104l5 15-13-9h16l-13 9z"/><path d="M74 170H126V184H74Z"/>`+HEAD(70,208,6)+HEAD(130,208,6)+`<path d="M70 214V244M130 214V244M78 184q-6 10-8 18M122 184q6 10 8 18" stroke-dasharray="3 2"/><path d="M84 148q-24 0-30-16M116 148q24 0 30-16"/>`,
/*16 Torre*/ `<path d="M78 244L84 130H116L122 244Z"/><path d="M80 130l6-14 8 8 6-10 6 10 8-8 6 14"/><path d="M92 160h16v18H92zM96 206h8v38h-8z"/><path d="M140 88L118 118L130 120L110 150" stroke-width="3"/><path d="M60 140l6 6M62 168l6 4M138 160l-6 6M144 190l-8 2"/><path d="M48 244H152"/>`+STR(56,110,3)+STR(150,138,3),
/*17 Estrella*/ STR(100,104,16)+[[60,96],[140,96],[52,124],[148,124],[70,134],[130,134],[100,72]].map(([x,y])=>STR(x,y,4)).join("")+HEAD(98,168,7)+`<path d="M98 175L90 214M90 214L76 220M90 214L110 230M94 186L72 196M96 186L124 192"/><path d="M66 192h12l-2 10h-8zM120 188h12l-2 10h-8z"/><path d="M70 202q-2 18 4 32M126 198q6 16 0 36" stroke-dasharray="3 3"/><path d="M48 238q26-10 52 0t52 0"/>`,
/*18 Luna*/ `<circle cx="100" cy="112" r="22"/>`+MOONC(108,112,15)+Array.from({length:16},(_,i)=>{const a=i*Math.PI/8;return `<path d="M${(100+Math.cos(a)*26).toFixed(1)} ${(112+Math.sin(a)*26).toFixed(1)}L${(100+Math.cos(a)*32).toFixed(1)} ${(112+Math.sin(a)*32).toFixed(1)}"/>`}).join("")+`<path d="M50 230V160H66V230M134 230V160H150V230"/><path d="M58 160v-6M142 160v-6"/><path d="M100 150q-8 30 6 50t-6 30"/><path d="M60 246q40-14 80 0"/><path d="M92 236q8-8 16 0"/>`,
/*19 Sol*/ `<circle cx="100" cy="122" r="26"/>`+Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,l=i%2?40:46;return i%2?`<path d="M${(100+Math.cos(a)*30).toFixed(1)} ${(122+Math.sin(a)*30).toFixed(1)}L${(100+Math.cos(a)*l).toFixed(1)} ${(122+Math.sin(a)*l).toFixed(1)}"/>`:`<path d="M${(100+Math.cos(a)*30).toFixed(1)} ${(122+Math.sin(a)*30).toFixed(1)}q${(Math.cos(a+.5)*6).toFixed(1)} ${(Math.sin(a+.5)*6).toFixed(1)} ${(Math.cos(a)*16).toFixed(1)} ${(Math.sin(a)*16).toFixed(1)}"/>`}).join("")+`<circle cx="92" cy="118" r="2" fill="currentColor"/><circle cx="108" cy="118" r="2" fill="currentColor"/><path d="M92 130q8 6 16 0"/><path d="M48 244V196M152 244V196M42 196a6 6 0 1 0 12 0a6 6 0 1 0-12 0M146 196a6 6 0 1 0 12 0a6 6 0 1 0-12 0M44 244H156"/>`+HEAD(100,198,6)+`<path d="M100 204V232M100 214L88 206M100 214L112 206M100 232L92 244M100 232L108 244"/>`,
/*20 Juicio*/ `<path d="M70 96q-26 6-24 30M130 96q26 6 24 30"/>`+HEAD(100,100,8)+`<path d="M100 108V132M104 118L132 150M128 146l10 4-4-10"/><path d="M120 134h12v12h-12zM126 134v12M120 140h12"/><path d="M50 200H82V216H50ZM118 200H150V216H118ZM84 220H116V236H84Z"/>`+HEAD(66,188,5)+HEAD(134,188,5)+HEAD(100,208,5)+`<path d="M58 184l-6-10M74 184l6-10M126 184l-6-10M142 184l6-10"/><path d="M44 244H156"/>`,
/*21 Mundo*/ `<ellipse cx="100" cy="168" rx="36" ry="56"/><ellipse cx="100" cy="168" rx="42" ry="62" stroke-dasharray="2 4"/>`+HEAD(100,138,6)+`<path d="M100 144V182M100 182L88 206M100 182L108 196L98 206M100 154L84 146M100 154L116 164"/><path d="M84 146l-4-4M116 164l4 4"/><path d="M100 104l-4 6h8zM100 232l-4-6h8z" fill="currentColor"/>`+[[54,100],[146,100],[54,236],[146,236]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`+STR(x,y,3)).join("")
];

/* ================= v5: horóscopo, tiradas lunares y Tu Año, prueba gratis, recordatorio, reseña, modo secreto ================= */
SP.push(
 {id:"lnueva",name:"Luna Nueva: Intenciones",w:2,pos:[["Lo que siembras","La intención de este ciclo"],["Lo que te estorba","Lo que conviene soltar al empezar"],["Tu aliado","Lo que te ayuda a lograrlo"],["Lo que florecerá","Lo que verás crecer en luna llena"]]},
 {id:"lllena",name:"Luna Llena: Liberar",w:2,pos:[["Lo que se ilumina","Lo que hoy ves con claridad"],["Lo que culmina","Lo que llega a su punto máximo"],["Lo que debes soltar","Lo que conviene liberar"],["Tu siguiente paso","Hacia dónde ir en el nuevo ciclo"]]},
 {id:"anio",name:"Tu Año",w:0,pos:[["Tema del año","La energía que atraviesa los próximos doce meses"]].concat(Array.from({length:12},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+i+1);const m=d.toLocaleDateString("es-MX",{month:"long"});return [cap(m)+" "+d.getFullYear(),"Lo que trae este mes"]}))});
PLUS_SP.push("anio");
function moonIdx(){const syn=29.530588853,ref=Date.UTC(2000,0,6,18,14);const p=(((Date.now()-ref)/864e5)%syn+syn)%syn/syn;return Math.floor(p*8+.5)%8}
function seasonPick(){const mi=moonIdx(),mo=new Date().getMonth();
  if(mo>=10||mo===0)return ["anio","✦ Tu Año","Trece cartas: una para el año y una para cada mes que viene."];
  if(mi<=1||mi===7)return ["lnueva","☾ Especial de Luna Nueva","Cuatro cartas para sembrar tus intenciones de este ciclo."];
  if(mi>=3&&mi<=5)return ["lllena","○ Especial de Luna Llena","Cuatro cartas para ver con claridad y soltar lo que pesa."];
  return ["lnueva","☾ Prepara tu Luna Nueva","Cuatro cartas para sembrar tus intenciones."]}

/* ---------- horóscopo semanal ---------- */
const ZOD=[["Aries","♈",0],["Tauro","♉",3],["Géminis","♊",2],["Cáncer","♋",1],["Leo","♌",0],["Virgo","♍",3],["Libra","♎",2],["Escorpio","♏",1],["Sagitario","♐",0],["Capricornio","♑",3],["Acuario","♒",2],["Piscis","♓",1]];
const DIAS=["lunes","martes","miércoles","jueves","viernes","sábado","domingo"];
function weekStart(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d}
