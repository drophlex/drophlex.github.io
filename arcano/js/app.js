/* Arcano Cero v6 · interfaz: Hoy, Consultar, Diario y Explorar.
   Usa el núcleo (core.js), el instrumento de DFD (audio.js), el prototipo del mazo (proto.js) y la medición (metrics.js). */
"use strict";
const VERSION="6.3.0";
const NATIVE=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
const CFG={
  web:"https://polarissoundlab.com/arcano/",         // dirección pública de la web (guía de frecuencias)
  stores:{ios:"",android:""},                         // enlaces oficiales: se muestran solo cuando existan
  demo:/[?&]demo=1/.test(location.search)             // vista de revisión: permite simular Plus en la web
};
const MET=window.ArcanoMetrics||{track(){},once(){}};
const AMBS=window.AMBIENTES||[];
const FREE_AMB=AMBS.filter(a=>!a.plus).map(a=>a.id);
let busy=false,CURV="hoy",GREKO=null;
fetch("content/greko.json").then(r=>r.json()).then(j=>{GREKO=j;if(CURV==="hoy"&&!busy)paintGreko()}).catch(()=>{});

/* ---------- iconos ---------- */
const I={
 hoy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/></svg>',
 consultar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="4" y="5" width="9" height="14" rx="1.6" transform="rotate(-10 8.5 12)"/><rect x="11" y="5" width="9" height="14" rx="1.6" transform="rotate(8 15.5 12)"/></svg>',
 diario:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>',
 explorar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
 play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
 pause:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
 gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/></svg>'};

/* ---------- datos: migración que conserva los diarios existentes ---------- */
(function migrate(){
  const v=ld("arc_ver")||0;
  if(v<6){
    const h=ld("arc_hist");
    if(Array.isArray(h)){sv("arc_hist",h.filter(r=>r&&typeof r.id==="number").map(r=>Object.assign({segs:[],saved:1},r)))}
    if(!ld("arc_theme"))sv("arc_theme","oro");
    sv("arc_ver",6);
  }
})();
const hist=()=>ld("arc_hist")||[];
const dias=()=>ld("arc_dias")||[];
const prof=()=>ld("arc_prof")||{};

/* ---------- Plus ---------- */
function plusActive(){try{return localStorage.getItem("arc_plus")==="1"}catch(e){return false}}
isPlus=plusActive;
const firstFree=()=>(ld("arc_cnt")||0)===0;
const ambLocked=id=>!plusActive()&&!FREE_AMB.includes(id);

/* ---------- arte: prototipo del mazo para La Torre, La Estrella, La Luna y el reverso ---------- */
const _cardSVG=cardSVG;
cardSVG=function(c,rev,lite,noart){const ci=DECK.indexOf(c);if(protoOn()&&!isTerm()&&PROTO_IDS.includes(ci))return protoSVG(ci,rev);return _cardSVG(c,rev,lite,noart)};
const _backSVG=backSVG;
backSVG=function(){return protoOn()&&!isTerm()?protoBackSVG():_backSVG()};

/* ---------- estructura ---------- */
document.body.insertAdjacentHTML("afterbegin",`<div id="neb" aria-hidden="true"></div>`);
const tabs=$("#tabs");
tabs.innerHTML=[["hoy","Hoy"],["consultar","Consultar"],["diario","Diario"],["explorar","Explorar"]].map(([k,l])=>`<button type="button" data-t="${k}" aria-label="${l}">${I[k]}<span>${l}</span></button>`).join("");
tabs.querySelectorAll("button").forEach(b=>b.onclick=()=>{if(busy)return;go(b.dataset.t)});
function setNav(v){CURV=v||CURV;const t=v&&v.split("/")[0];tabs.querySelectorAll("button").forEach(b=>{const on=b.dataset.t===t;b.classList.toggle("act",on);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})}
function paintTop(){const t=$("#topr");
  t.innerHTML=(plusActive()?`<span class="plusb">✦ PLUS</span>`:`<button class="pb" id="plustop" type="button">✦ Plus</button>`)+`<button class="ib" id="cfg" type="button" aria-label="Ajustes">${I.gear}</button>`;
  const b=$("#plustop");if(b)b.onclick=()=>{if(!busy)go("plus")};$("#cfg").onclick=()=>{if(!busy)go("ajustes")}}
window.paintTop=paintTop;
function go(r){if(location.hash==="#/"+r)route();else location.hash="#/"+r}
addEventListener("hashchange",()=>{if(!busy)route()});
function route(){
  const h=location.hash.replace(/^#\/?/,""),[path,qs]=h.split("?"),p=path.split("/"),Q=new URLSearchParams(qs||"");
  window.scrollTo(0,0);
  switch(p[0]){
    case "consultar":return consultView(Q);
    case "diario":return p[1]?entryView(p[1]):diarioView();
    case "explorar":return explorarView();
    case "ambientes":return ambView();
    case "sonido":return fichaView(p[1]);
    case "biblioteca":return bibView();
    case "carta":{const n=parseInt(p[1],10);if(n>=0&&n<78){libC=n;libF="all"}return bibView(true)}
    case "horoscopo":return horoView();
    case "greko":return grekoView();
    case "consulta-greko":return consultaGrekoView();
    case "ajustes":return settingsView();
    case "plus":return plusScreen();
    case "mazo":return mazoView();
    default:return hoyView();
  }
}

/* ---------- reproductor DFD siempre a mano ---------- */
const pl=$("#player");
pl.innerHTML=`<button class="pp" id="plpp" type="button" aria-label="Pausar">${I.pause}</button><button class="pi" id="plpi" type="button"><b id="plt">Ambiente</b><small id="pls">Sonando</small></button><input id="plv" type="range" min="0" max="1" step="0.01" aria-label="Volumen"><button class="px" id="plx" type="button" aria-label="Detener el sonido">×</button>`;
$("#plpp").onclick=()=>{const s=DFD.state();if(s.status==="playing")DFD.pause();else startAmb(s.amb)};
$("#plx").onclick=()=>DFD.stop();
$("#plpi").onclick=()=>{if(!busy&&DFD.state().amb)go("sonido/"+DFD.state().amb)};
$("#plv").oninput=e=>DFD.setVolume(e.target.value);
let plTick=0;
function paintPlayer(S){
  const on=S.status==="playing"||S.status==="paused"||S.status==="interrupted";
  document.body.classList.toggle("pl-on",on);
  const a=DFD.byId(S.amb);$("#plt").textContent=a?a.titulo:"Ambiente";
  const tl=S.timerEnd?Math.max(0,Math.ceil((S.timerEnd-Date.now())/60000)):0;
  $("#pls").textContent=S.status==="playing"?(S.reason==="vista-previa"?"Vista previa":"Sonando")+(tl?` · se apaga en ${tl} min`:""):S.reason==="segundo-plano"?"En pausa al salir · toca ▶ para seguir":S.status==="interrupted"?"Interrumpido · toca ▶ para seguir":S.reason==="vista-previa"?"Fin de la vista previa":"En pausa";
  const pp=$("#plpp");pp.innerHTML=S.status==="playing"?I.pause:I.play;pp.setAttribute("aria-label",S.status==="playing"?"Pausar":"Reanudar");
  $("#plv").value=S.volume;
  clearInterval(plTick);if(S.timerEnd&&S.status==="playing")plTick=setInterval(()=>paintPlayer(DFD.state()),20000);
  document.querySelectorAll("[data-ampp]").forEach(b=>{const id=b.dataset.ampp,pl=S.amb===id&&S.status==="playing";b.textContent=pl?"Pausar":"Escuchar";b.setAttribute("aria-pressed",pl)});
}
DFD.on(paintPlayer);paintPlayer(DFD.state());
let previewTm=0;
function startAmb(id){
  if(!DFD.supported()){toast("Este navegador no puede generar el sonido.");return}
  clearTimeout(previewTm);
  const a=DFD.byId(id||DFD.state().fav||"528-hz");if(!a)return;
  DFD.start(a.id);MET.track("ambiente_activado",{ambiente:a.id});
  if(ambLocked(a.id)){previewTm=setTimeout(()=>{if(DFD.state().amb===a.id&&DFD.state().status==="playing"){DFD.pause("vista-previa");toast("La escucha completa de este ambiente es parte de Plus. Noche y 528 Hz son gratis.")}},60000)}
}
function toast(t){let el=$("#toast");if(!el){el=document.createElement("div");el.id="toast";el.setAttribute("role","status");el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--tabh) + var(--plh) + 24px + env(safe-area-inset-bottom,0px));z-index:95;max-width:min(92vw,520px);padding:12px 16px;border-radius:14px;background:var(--panel);border:1px solid rgba(var(--rgb),.5);color:var(--ink);box-shadow:0 10px 30px rgba(0,0,0,.5);font-size:15px;text-align:center";document.body.appendChild(el)}el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,4200)}

/* ---------- utilidades de pantalla ---------- */
const LONGD=()=>new Date().toLocaleDateString("es-MX",{weekday:"long",day:"numeric",month:"long"});
function fmtDT(iso){try{return new Date(iso).toLocaleDateString("es-MX",{day:"numeric",month:"short",year:"numeric"})}catch(e){return ""}}
const greet=()=>{const h=new Date().getHours();return h<12?"Buenos días":h<19?"Buenas tardes":"Buenas noches"};
const dayCard=()=>{const pf=prof(),h=hashStr(TODAY()+"|"+(pf.name||"")),ci=h%78,rev=((h>>>8)%100)<35;return{c:DECK[ci],ci,rev,pos:["Hoy",""],tip:h>>>4}};
function seenAdd(ci){const s=new Set(ld("arc_seen")||[]);s.add(ci);sv("arc_seen",[...s]);return s.size}
const seenN=()=>(ld("arc_seen")||[]).length;
// racha con descanso: un día sin abrir por semana no la rompe
function racha(){const r=ld("arc_racha")||{n:0,last:"",rest:""},t=TODAY();if(r.last===t)return r;
  const d=r.last?Math.round((Date.parse(t)-Date.parse(r.last))/864e5):99,wk=fmtD(weekStart());
  if(d===1)r.n++;else if(d===2&&r.rest!==wk){r.n++;r.rest=wk;r.used=1}else r.n=1;
  r.last=t;sv("arc_racha",r);streakTouch();return r}
function shareURL(path){return CFG.web+"app/#/"+path}
function extLink(url,txt,cls){return `<a class="${cls||"btn alt"}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${txt}</a>`}

/* ================= HOY ================= */
function hoyView(){
  setNav("hoy");const pf=prof(),m=moonInfo(),d=dayCard(),st=ld("arc_day")||{},done=st.d===TODAY()&&st.f,r=racha();
  view.innerHTML=`${webPrep()}
  <p class="hello">${greet()}${pf.name?`, ${esc(pf.name)}`:""} · ${esc(LONGD())}</p>
  <h1 class="center">Tu carta de hoy</h1>
  <p class="moonl center">${m[1]} ${m[0]} · ${m[2]}</p>
  <div class="today"><button type="button" class="flip${done?" on":""}" id="dflip" aria-label="${done?esc(d.c.name):"Carta boca abajo. Voltear mi carta"}"><span class="fi"><span class="ff">${cardSVG(d.c,d.rev)}</span><span class="fb"><img src="${backURI()}" alt=""></span></span></button>
   <div class="cta">${done?"":`<button class="btn" id="dgo" type="button">Voltear mi carta</button>`}<button class="btn alt" id="dq" type="button">Tengo una pregunta</button></div></div>
  <div id="dread">${done?dayReading(d):""}</div>
  <div id="bienv"></div>
  <div class="stats"><span>Racha: ${r.n} día${r.n>1?"s":""}</span><span>Tu mazo: ${seenN()}/78</span></div>
  <div id="gkweek"></div>
  <div class="card"><span class="kick">Instrumento de DFD</span><h3>Una pausa antes de preguntar</h3><p>Siete ambientes generados en el momento, con temporizador. El sonido es opcional y no cambia tus cartas.</p><div class="row"><button class="btn alt" type="button" id="toamb">Elegir un ambiente</button></div></div>`;
  $("#dq").onclick=()=>go("consultar");
  $("#toamb").onclick=()=>go("ambientes");
  const flip=()=>{const f=$("#dflip");if(f.classList.contains("on"))return;f.classList.add("on");f.setAttribute("aria-label",d.c.name);beep(420,.16);
    sv("arc_day",{d:TODAY(),f:1});const n=seenAdd(d.ci);MET.once("primera_carta_volteada");
    const g=$("#dgo");if(g)g.remove();setTimeout(()=>{$("#dread").innerHTML=dayReading(d);bindDay(d);$(".stats").innerHTML=`<span>Racha: ${r.n} día${r.n>1?"s":""}</span><span>Tu mazo: ${n}/78</span>`},RM?0:650)};
  $("#dflip").onclick=flip;const g=$("#dgo");if(g)g.onclick=flip;
  if(done)bindDay(d);
  paintGreko();
}
function dayReading(d){const c=d.c,rev=d.rev,saved=dias().some(x=>x.d===TODAY());
  return `<div class="card today-read"><span class="kick">${esc(c.name)}${rev?" · invertida":""}</span><p class="lead">${esc(rev?c.rv:c.up)}</p><p>${esc(rev?c.drv:c.dup)}</p>
  <h4 class="sec-t" style="margin-top:14px">Amor hoy</h4><p>${esc(topicLine(d,"amor",false))}</p><h4 class="sec-t" style="margin-top:6px">Trabajo y dinero hoy</h4><p>${esc(topicLine(d,"trabajo",false))}</p>
  <p class="tip">✦ ${esc(adviceLine(d))}</p>
  <div class="row"><button class="btn" id="dsave" type="button" ${saved?"disabled":""}>${saved?"Guardada en tu diario":"Guardar en mi diario"}</button><button class="btn alt" id="dshare" type="button">Compartir</button></div></div>`}
function bindDay(d){
  const s=$("#dsave");if(s)s.onclick=()=>{const a=dias();if(!a.some(x=>x.d===TODAY())){a.unshift({id:Date.now(),d:TODAY(),ci:d.ci,rv:d.rev?1:0,note:"",segs:[]});sv("arc_dias",a.slice(0,400))}MET.once("primera_lectura_guardada",{tirada:"dia"});s.textContent="Guardada en tu diario";s.disabled=true;toast("Guardada. Puedes anotar algo en Diario.")};
  $("#dshare").onclick=()=>shareSheet({title:"Carta del día",draws:[{c:d.c,rev:d.rev,pos:["Hoy",""]}],q:"",name:prof().name||"",note:"",line:d.rev?d.c.rv:d.c.up})}
function webPrep(){if(NATIVE)return "";const has=CFG.stores.ios||CFG.stores.android;
  return `<details class="prep"><summary><b>App para iPhone y Android en preparación.</b> Aquí puedes probarla.</summary><p style="margin:8px 0 0">Prueba la carta del día, una tirada y los ambientes. Lo que guardes se queda en este navegador: instalar la app no transfiere tus lecturas.</p>${has?`<div class="stores" style="margin-top:8px">${CFG.stores.ios?`<a href="${esc(CFG.stores.ios)}" data-dl="ios" target="_blank" rel="noopener"><img alt="Descargar en el App Store" src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"></a>`:""}${CFG.stores.android?`<a href="${esc(CFG.stores.android)}" data-dl="android" target="_blank" rel="noopener"><img alt="Disponible en Google Play" src="https://play.google.com/intl/en_us/badges/static/images/badges/es-419_badge_web_generic.png"></a>`:""}</div>`:""}</details>`}
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("[data-dl]");if(a)MET.track("clic_descarga",{origen:a.dataset.dl})});
/* Greko Vidente en Hoy: bienvenida opcional y la carta de la semana (solo con contenido aprobado) */
function paintGreko(){
  const b=$("#bienv"),w=$("#gkweek");if(!b||!w)return;
  const G=GREKO||{},bv=G.bienvenida||{},cs=G.cartaSemana||{};
  if(!ld("arc_bienv"))b.innerHTML=`<div class="card"><div class="gk-hero">${gkAv()}<div><span class="kick">Te da la bienvenida</span><h2>Greko Vidente</h2><p>Arcano Cero es un ritual de tarot en español presentado por Greko Vidente. Voltea tu carta del día o haz tu pregunta: tú decides el ritmo.</p></div></div>
   ${bv.aprobado&&bv.audio?`<audio controls preload="none" src="${esc(bv.audio)}" style="width:100%;margin-top:12px">${bv.subtitulos?`<track kind="captions" srclang="es" label="Español" src="${esc(bv.subtitulos)}" default>`:""}</audio>${bv.transcripcion?`<details style="margin-top:8px"><summary>Leer la transcripción</summary><div class="transcript">${esc(bv.transcripcion)}</div></details>`:""}`:""}
   <div class="row" style="margin-top:12px"><button class="btn alt sm" id="bvok" type="button">Entendido</button><button class="btn alt sm" id="bvgk" type="button">Conocer a Greko</button></div></div>`;
  const ok=$("#bvok");if(ok)ok.onclick=()=>{sv("arc_bienv",1);b.innerHTML=""};const gk=$("#bvgk");if(gk)gk.onclick=()=>{sv("arc_bienv",1);go("greko")};
  w.innerHTML=grekoWeekHTML(cs);bindGrekoWeek(cs);
}
function grekoWeekHTML(cs){
  if(cs&&cs.aprobado&&(cs.texto||cs.audio)){const c=Number.isInteger(cs.carta)?DECK[cs.carta]:null;
    return `<div class="card"><span class="kick">La carta de la semana con Greko Vidente</span>${c?`<div class="dc"><div class="cw">${cardSVG(c,false,true)}</div><div><h3>${esc(cs.titulo||c.name)}</h3>${cs.texto?`<p>${esc(cs.texto)}</p>`:""}</div></div>`:`<h3>${esc(cs.titulo||"")}</h3>${cs.texto?`<p>${esc(cs.texto)}</p>`:""}`}
    ${cs.audio?`<audio controls preload="none" src="${esc(cs.audio)}" style="width:100%"></audio>${cs.transcripcion?`<details><summary>Leer la transcripción</summary><div class="transcript">${esc(cs.transcripcion)}</div></details>`:""}`:""}</div>`}
  return `<div class="card"><span class="kick">La carta de la semana con Greko Vidente</span><p>Cada semana, Greko Vidente elegirá una carta para todos. <span class="soon">Muy pronto</span></p><div class="row"><button class="btn alt sm" type="button" id="gkm">Conocer a Greko Vidente</button></div></div>`}
function bindGrekoWeek(){const b=$("#gkm");if(b)b.onclick=()=>go("greko")}

/* ================= CONSULTAR ================= */
const PAUSA_T=["Las cartas siguen boca abajo. Antes de voltear la primera, piensa en lo que te trajo hasta aquí. No hace falta que tengas la pregunta perfecta. Puedes empezar con una palabra.",
 "La música es opcional. Puedes ir directo a las cartas o escuchar unos segundos para hacer una pausa, ordenar tu pregunta y acercarte a la lectura con más perspectiva, distinguiendo lo que sabes de lo que temes o esperas."];
let pausaMin=false;
function consultView(Q){
  setNav("consultar");Q=Q||new URLSearchParams();const pf=prof(),tq=Q.get("t")||"",amb=Q.get("amb")||"",sp0=Q.get("sp")||"";
  view.innerHTML=`<h1 class="center">¿Qué quieres preguntar?</h1>
  <div class="card pausa${pausaMin?" min":""}" id="pausa"><span class="kick">Antes de las cartas</span><p class="lead">${PAUSA_T[0]}</p><p>${PAUSA_T[1]}</p>
   <p class="row"><button class="btn alt sm" type="button" id="pamb">Elegir un ambiente</button><button class="btn alt sm" type="button" id="psil">Continuar en silencio</button></p>
   <div id="pambs"></div><p class="why">La pausa sirve para llegar con una pregunta más clara y mirar tu situación con más calma. El sonido no cambia el resultado de la tirada.</p></div>
  <form class="card qbox" id="frm" autocomplete="off" novalidate>
   <label class="fld"><span>Tu pregunta</span><textarea id="qq" maxlength="400" placeholder="Escribe tu pregunta o una sola palabra…" required>${esc(Q.get("q")||"")}</textarea></label>
   <div class="chips2" id="qex" aria-label="Ejemplos">${QEX.slice(0,4).map(x=>`<button type="button">${esc(x)}</button>`).join("")}</div>
   <small id="tdet" class="fine" aria-live="polite"></small>
   <div class="fld" style="margin-top:12px"><span>Tema</span><div class="chips2" id="tch">${TPCS.map(([v,l])=>`<button type="button" data-v="${v}" class="${v===tq?"act":""}" aria-pressed="${v===tq}">${l}</button>`).join("")}</div></div>
   <details class="more"><summary>Más opciones (todas opcionales)</summary>
    <div class="row2"><label class="fld"><span>Tu nombre</span><input id="nm" maxlength="40" value="${esc(pf.name||"")}" placeholder="Opcional"></label>
    <label class="fld"><span>¿Preguntas por alguien?</span><input id="ot" maxlength="40" placeholder="Su nombre (opcional)"></label></div>
    <label class="fld"><span>Fecha de nacimiento</span><input id="bd" type="date" value="${esc(pf.birth||"")}"><small>Opcional. Suma tu signo a algunas lecturas.</small></label>
    <label class="fld"><span>Tipo de tirada</span><select id="spr"><option value="">Según tu pregunta (recomendado)</option>${SP.map(x=>`<option value="${x.id}"${x.id===sp0?" selected":""}>${x.name} · ${x.pos.length} cartas${PLUS_SP.includes(x.id)&&!plusActive()?(firstFree()?" · gratis en tu primera consulta":" · Plus"):""}</option>`).join("")}</select></label>
   </details>
   <p class="err" id="err" role="alert"></p>
   <button class="btn" id="go" type="submit">Consultar las cartas</button>
   <p class="fine">Tarot para entretenimiento y reflexión. No sustituye consejo médico, legal ni financiero. Tu pregunta se queda en este dispositivo.</p>
  </form>`;
  const pa=$("#pausa");
  $("#psil").onclick=()=>{pausaMin=true;pa.classList.add("min");$("#pambs").innerHTML="";$("#qq").focus()};
  $("#pamb").onclick=()=>{pausaMin=false;pa.classList.remove("min");$("#pambs").innerHTML=ambPickerHTML(true);bindAmbPicker($("#pambs"))};
  if(amb){$("#pambs").innerHTML=ambPickerHTML(true,amb);bindAmbPicker($("#pambs"))}
  const qq=$("#qq"),det=()=>{const q=qq.value.trim(),tp=($("#tch .act")||{}).dataset;const tpc=tp&&tp.v;if(q.length<4){$("#tdet").textContent="";return}$("#tdet").textContent=`✦ ${TL[tpc||topicOf(q)]} · ${QTL[qtypeOf(q)]}`};
  qq.addEventListener("input",det);det();
  view.querySelectorAll("#qex button").forEach(b=>b.onclick=()=>{qq.value=b.textContent;det();qq.focus()});
  view.querySelectorAll("#tch button").forEach(b=>b.onclick=()=>{view.querySelectorAll("#tch button").forEach(x=>{const on=x===b&&!x.classList.contains("act");x.classList.toggle("act",on);x.setAttribute("aria-pressed",on)});det()});
  const sp=$("#spr");sp.addEventListener("change",()=>{if(spLocked(sp.value)&&!firstFree()){sp.value="";go("plus")}});
  $("#frm").addEventListener("submit",e=>{e.preventDefault();ask()});
  qq.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.ctrlKey||e.metaKey)){e.preventDefault();ask()}});
}
function ambPickerHTML(compact,sel){const S=DFD.state(),cur=sel||S.amb;
  return `<div class="ambs" role="list">${AMBS.map(a=>`<button type="button" role="listitem" class="amb${a.id===cur&&S.status==="playing"?" act":""}${S.fav===a.id?" fav":""}" data-amb="${a.id}" aria-label="${esc(a.titulo)}${ambLocked(a.id)?", vista previa":""}"><b>${a.hz?a.hz+" Hz":"Noche"}</b><span>${esc(a.hz?a.nombre:"A4 = 432 Hz")}</span>${ambLocked(a.id)?"<small>Plus</small>":""}</button>`).join("")}</div>
  ${compact?`<p class="fine">Toca un ambiente para escucharlo. La pausa queda abajo, en el reproductor, durante toda la lectura.</p>`:""}`}
function bindAmbPicker(root){root.querySelectorAll("[data-amb]").forEach(b=>b.onclick=()=>{startAmb(b.dataset.amb);root.querySelectorAll(".amb").forEach(x=>x.classList.toggle("act",x===b));const a=DFD.byId(b.dataset.amb);
  let q=root.querySelector(".ambq");if(!q){q=document.createElement("blockquote");q.className="ambq";q.style.cssText="margin:0 0 10px;padding:10px 14px;border-left:2px solid var(--g);font-style:italic";root.appendChild(q)}q.textContent=a.pregunta})}

async function ask(){
  if(busy)return;
  const name=$("#nm").value.trim(),other=$("#ot").value.trim(),birth=$("#bd").value||"",q=$("#qq").value.trim().replace(/\s+/g," ");
  if(q.length<2){$("#err").textContent=P()+"Escribe tu pregunta o al menos una palabra.";$("#qq").focus();return}
  if(RE_SELF.test(q)||RE_SELF.test(other)){careView();return}
  busy=true;document.body.classList.add("busy");
  if(name||birth)sv("arc_prof",{name,birth});
  const tpc=(($("#tch .act")||{}).dataset||{}).v||"",spv=$("#spr").value;
  const first=firstFree()&&!plusActive();
  let R;
  if(first&&!spv){const T=tpc||topicOf(q);R=makeReading(name,other,q,birth,"",tpc);const s=_pick(T,!!other,qtypeOf(q));if(s.id!==R.sp.id)R=makeReading(name,other,q,birth,s.id,tpc)}
  else R=makeReading(name,other,q,birth,spLocked(spv)&&!first?"":spv,tpc);
  LAST=R;
  try{await consult(R);await pick(R);await sweep("cover");showReading(R,true);await sweep("reveal");formCards()}
  finally{busy=false;document.body.classList.remove("busy")}
  sv("arc_cnt",(ld("arc_cnt")||0)+1);
  R.draws.forEach(d=>seenAdd(d.ci));
  MET.track("consulta_completada",{tirada:R.sp.id});
  afterReading();
}
function afterReading(){const n=ld("arc_cnt")||0;if(n===3&&window.ArcanoReview&&!ld("arc_rev")){sv("arc_rev",1);setTimeout(()=>{try{window.ArcanoReview.request()}catch(e){}},4000)}}

/* ---------- lectura ---------- */
function readingHTML2(R){
  const {name,other,q,topic,sp,draws}=R,qt=R.qt||qtypeOf(q),BK=backURI();
  let h=`<div class="head"><p class="orn" aria-hidden="true">✦</p><h2>${esc(sp.name)}</h2><p>${draws.length} carta${draws.length>1?"s":""}${name?` · para ${esc(name)}`:""}${other?` · sobre ${esc(other)}`:""}</p><p class="q">«${esc(q)}»</p><p class="tags"><span>${TL[topic]}</span><span>${QTL[qt]}</span><span>${moonLine()}</span></p></div>`;
  h+=`<p class="fine hint">Toca cada carta para voltearla.</p><div class="table" id="tbl">${draws.map((d,i)=>`<div class="tc"><button type="button" class="flip" data-i="${i}" aria-label="Carta ${i+1}: ${esc(d.pos[0])}"><span class="fi"><span class="ff">${cardSVG(d.c,d.rev)}</span><span class="fb"><img src="${BK}" alt=""></span></span></button><small>${i+1} · ${esc(d.pos[0])}</small></div>`).join("")}</div>`;
  h+=noticesOf(q).map(n=>`<div class="nb"><b>${esc(n[0])}</b>${esc(n[1])}</div>`).join("");
  if(sp.yn||qt==="sino"){const v=verdict(draws);h+=`<div class="sint verdbox"><h3>Veredicto de las cartas</h3><div class="verd">${v[0]}</div><p>${v[1]}</p></div>`}
  h+=draws.map((d,i)=>{const cr=cardReading(d,R);return `<article class="rd" id="rd${i}"><div class="cw">${cardSVG(d.c,d.rev)}</div><div><h3><span class="pos">${i+1} · ${esc(d.pos[0])}</span>${esc(d.c.name)}${d.rev?" · invertida":""}</h3><p class="kw">${esc(cr.kw)}</p><p class="ap">${esc(cr.lead)}</p><p>${esc(cr.desc)}</p>${cr.tip?`<p class="tip">✦ ${esc(cr.tip)}</p>`:""}</div></article>`}).join("");
  h+=`${conclusionHTML(R)}<p class="fine">Tarot para entretenimiento y reflexión. No sustituye consejo médico, legal ni financiero.</p>`;
  h+=`<div id="clbox"></div><div class="card center"><h3>¿Te quedó una duda?</h3><p>Saca una carta extra que aclare la respuesta.</p><button class="btn alt" id="clar" type="button">Sacar carta de aclaración</button></div>`;
  h+=`<div id="savebox"></div>`;
  h+=`<div class="acts"><button class="btn" id="again" type="button">Otra tirada, misma pregunta</button><button class="btn alt" id="pic" type="button">Compartir</button><button class="btn alt" id="copy" type="button">Copiar lectura</button><button class="btn alt" id="newq" type="button">Nueva consulta</button></div><p class="fine" id="cpmsg" role="status"></p>`;
  h+=`<div class="card"><div class="gk-hero">${gkAv(56)}<div><h3 style="margin:0">¿Quieres una lectura personal?</h3><p>Greko Vidente puede mirar tu caso contigo, por videollamada o mensajes.</p></div></div><div class="row" style="margin-top:10px"><a class="btn wa" href="#/consulta-greko">${WA_ICO}<span>Consulta con Greko</span></a></div></div>`;
  if(!plusActive()&&(ld("arc_cnt")||0)>=1)h+=`<button type="button" class="plusban" id="plusban"><b>✦ Arcano Cero Plus</b><span>Tiradas profundas, seguimiento guiado, cierre semanal y los siete ambientes completos.</span></button>`;
  return h}
function showReading(R,fresh){
  _cid=0;view.innerHTML=readingHTML2(R);window.scrollTo(0,0);setNav(null);CURV="lectura";LAST=R;
  paintSave(R);
  $("#clar").onclick=()=>addClarify(R);
  $("#again").onclick=()=>again();
  $("#pic").onclick=()=>shareSheet({title:R.sp.name,draws:R.draws,q:R.q,name:R.name,note:R.note||"",line:shareLine(R)});
  $("#newq").onclick=()=>go("consultar");
  $("#copy").onclick=async()=>{const t=plainText(R)+"\n\nArcano Cero · Greko Vidente · DFD",m=$("#cpmsg");try{await navigator.clipboard.writeText(t);m.textContent=P()+"Lectura copiada."}catch(e){m.textContent=P()+"No se pudo copiar automáticamente."}};
  const pb=$("#plusban");if(pb)pb.onclick=()=>go("plus");
}
function shareLine(R){const t=tendency(R.draws);return (R.sp.yn||R.qt==="sino")?"Veredicto: "+verdict(R.draws)[0]:{f:"Las cartas tienden al sí: respaldan avanzar.",m:"Las cartas responden con un «depende».",d:"Las cartas piden cautela."}[t]}
function paintSave(R){
  const box=$("#savebox");if(!box)return;const rec=R.rid&&hist().find(x=>x.id===R.rid);
  if(!rec){box.innerHTML=`<div class="card center"><h3>¿Quieres volver a esta lectura?</h3><p>Guárdala en tu diario para retomarla después y anotar qué cambió.</p><button class="btn" id="svr" type="button">Guardar en mi diario</button></div>`;
    $("#svr").onclick=()=>{saveRec2(R);MET.once("primera_lectura_guardada",{tirada:R.sp.id});paintSave(R);toast("Guardada en tu diario.")};return}
  box.innerHTML=`<div class="card"><span class="kick">Tu diario · guardada el ${esc(fmtDT(rec.t))}</span><label class="fld"><span>Tu nota</span><textarea class="note" id="note" maxlength="1200" placeholder="¿Qué te dejó esta lectura?">${esc(rec.note||"")}</textarea></label>
   <h4 class="sec-t" style="margin-top:6px">Qué cambió</h4>${(rec.segs||[]).length?`<ul class="tl">${rec.segs.map(s=>`<li><small>${esc(fmtDT(s.t))}${s.g?" · "+esc(s.g):""}</small>${esc(s.txt)}</li>`).join("")}</ul>`:`<p class="fine">Cuando pase algo, vuelve y anótalo aquí. Verás cómo se movió tu pregunta.</p>`}
   ${guidedHTML(rec)}
   <label class="fld"><span>Anotar un cambio</span><textarea id="seg" maxlength="600" placeholder="Hoy noté que…"></textarea></label><button class="btn alt" id="segb" type="button">Guardar el cambio</button></div>`;
  let tm=0;$("#note").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{updRec(R.rid,r=>{r.note=e.target.value});R.note=e.target.value},400)};
  $("#segb").onclick=()=>{const t=$("#seg").value.trim();if(!t)return;updRec(R.rid,r=>{r.segs=(r.segs||[]).concat({t:new Date().toISOString(),txt:t})});paintSave(R)};
  bindGuided(R,rec);
}
function saveRec2(R){const h=hist();const rec={id:Date.now(),t:new Date().toISOString(),name:R.name,other:R.other,q:R.q,birth:R.birth,sp:R.sp.id,tpc:R.tpc||"",ci:R.draws.map(d=>d.ci),rv:R.draws.map(d=>d.rev?1:0),tp:R.draws.map(d=>d.tip),note:"",segs:[],saved:1};h.unshift(rec);sv("arc_hist",h.slice(0,plusActive()?500:60));R.rid=rec.id;return rec}
function updRec(id,fn){const h=hist(),r=h.find(x=>x.id==id);if(r){fn(r);sv("arc_hist",h)}}
async function again(){if(busy||!LAST)return;busy=true;const R=makeReading(LAST.name,LAST.other,LAST.q,LAST.birth,LAST.sp&&LAST.spid?LAST.spid:"",LAST.tpc);LAST=R;
  try{await consult(R);await pick(R);await sweep("cover");showReading(R,true);await sweep("reveal");formCards()}finally{busy=false}
  sv("arc_cnt",(ld("arc_cnt")||0)+1);R.draws.forEach(d=>seenAdd(d.ci));MET.track("consulta_completada",{tirada:R.sp.id})}
/* seguimiento guiado (Plus): preguntas a los 3, 7 y 30 días */
const GUIDE=[[3,"¿Qué pasó desde que hiciste esta pregunta?"],[7,"¿Qué hiciste distinto después de la lectura?"],[30,"Mirando atrás, ¿qué carta describió mejor lo que vivías?"]];
function guidedHTML(rec){
  const age=(Date.now()-Date.parse(rec.t))/864e5,due=GUIDE.find(g=>age>=g[0]&&!(rec.segs||[]).some(s=>s.g===g[1]));
  if(!plusActive())return `<div class="lockbox"><b>Seguimiento guiado · Plus</b><p class="fine" style="margin:4px 0 8px">Te propone una pregunta a los 3, 7 y 30 días para ver cómo se movió tu situación.</p><button class="btn alt sm" type="button" id="gplus">Ver Plus</button></div>`;
  const next=GUIDE.find(g=>age<g[0]);
  return `<div class="card" style="background:rgba(var(--rgb),.06)"><span class="kick">Seguimiento guiado</span>${due?`<p class="lead">${esc(due[1])}</p><textarea id="gtx" maxlength="600" placeholder="Tu respuesta…"></textarea><button class="btn alt sm" id="gsv" type="button" data-g="${esc(due[1])}" style="margin-top:8px">Guardar respuesta</button>`:`<p>${next?`La siguiente pregunta llega en ${Math.ceil(next[0]-age)} día${Math.ceil(next[0]-age)>1?"s":""}.`:"Completaste el seguimiento de esta lectura."}</p>`}
   ${window.ArcanoNotify&&window.ArcanoNotify.followUp&&next?`<button class="btn alt sm" id="gnt" type="button" style="margin-top:8px">Recordármelo ese día</button>`:""}</div>`}
function bindGuided(R,rec){const gp=$("#gplus");if(gp)gp.onclick=()=>go("plus");
  const gs=$("#gsv");if(gs)gs.onclick=()=>{const t=$("#gtx").value.trim();if(!t)return;updRec(R.rid,r=>{r.segs=(r.segs||[]).concat({t:new Date().toISOString(),txt:t,g:gs.dataset.g})});paintSave(R)};
  const gn=$("#gnt");if(gn)gn.onclick=async()=>{const age=(Date.now()-Date.parse(rec.t))/864e5,next=GUIDE.find(g=>age<g[0]);try{const ok=await window.ArcanoNotify.followUp(rec.id,next[0]-age);toast(ok?"Listo: te avisaremos sin mostrar tu pregunta.":"No se pudo programar el aviso.")}catch(e){toast("No se pudo programar el aviso.")}}}

/* ---------- compartir: por defecto sin nombre, pregunta ni notas ---------- */
function shareSheet(o){
  const sh=$("#sheet");let inc={name:false,q:false,note:false};
  sh.innerHTML=`<div class="sb" role="dialog" aria-modal="true" aria-labelledby="shT"><button class="x" type="button" id="shx" aria-label="Cerrar">×</button><h3 id="shT">Compartir</h3>
   <p class="fine">Por defecto la imagen no incluye tu nombre, tu pregunta ni tus notas. Revisa la vista previa antes de compartir.</p>
   ${o.name?`<label class="chk"><input type="checkbox" id="shn"> Incluir mi nombre</label>`:""}${o.q?`<label class="chk"><input type="checkbox" id="shq"> Incluir mi pregunta</label>`:""}${o.note?`<label class="chk"><input type="checkbox" id="sho"> Incluir mi nota</label>`:""}
   <div class="prev"><img id="shimg" alt="Vista previa de la imagen para compartir"></div>
   <div class="row" style="margin-top:12px"><button class="btn" id="shgo" type="button">Compartir imagen</button><a class="btn alt" id="shdl" download="arcano-cero.png">Guardar imagen</a></div></div>`;
  sh.classList.add("on");
  const close=()=>{sh.classList.remove("on");sh.innerHTML=""};$("#shx").onclick=close;sh.onclick=e=>{if(e.target===sh)close()};
  let blob=null;
  const draw=async()=>{const r=await renderShare(o,inc);blob=r.blob;$("#shimg").src=r.url;$("#shdl").href=r.url};
  [["#shn","name"],["#shq","q"],["#sho","note"]].forEach(([s,k])=>{const el=$(s);if(el)el.onchange=()=>{inc[k]=el.checked;draw()}});
  $("#shgo").onclick=async()=>{try{const f=new File([blob],"arcano-cero.png",{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:"Arcano Cero"})}else{$("#shdl").click()}}catch(e){}};
  draw();
}
async function renderShare(o,inc){
  const W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  x.fillStyle=PAL.bg;x.fillRect(0,0,W,H);
  const gr=x.createRadialGradient(W*.5,H*.38,10,W*.5,H*.38,W*.9);gr.addColorStop(0,`rgba(${PAL.rgb},.22)`);gr.addColorStop(1,`rgba(${PAL.rgb},0)`);x.fillStyle=gr;x.fillRect(0,0,W,H);
  for(let i=0;i<180;i++){x.fillStyle=`rgba(${PAL.rgb},${(.15+Math.random()*.5).toFixed(2)})`;x.beginPath();x.arc(Math.random()*W,Math.random()*H,Math.random()*1.8+.3,0,6.283);x.fill()}
  x.strokeStyle=PAL.g;x.lineWidth=3;x.beginPath();if(x.roundRect)x.roundRect(30,30,W-60,H-60,30);else x.rect(30,30,W-60,H-60);x.stroke();
  x.textAlign="center";x.fillStyle=PAL.g;x.font="600 50px "+FNT();x.fillText("ARCANO CERO",W/2,122);
  x.font="28px "+FNT();x.fillStyle=PAL.dim;x.fillText(o.title.toUpperCase(),W/2,172);
  let y=228;
  if(inc.name&&o.name){x.fillStyle=PAL.ink;x.font="30px "+FNT();x.fillText(o.name,W/2,y);y+=46}
  if(inc.q&&o.q){x.fillStyle=PAL.ink;x.font="italic 32px Lora, Georgia, serif";for(const l of wrapTxt(x,"«"+o.q+"»",W-200).slice(0,3)){x.fillText(l,W/2,y);y+=44}}
  const n=o.draws.length,per=n<=3?n:n<=6?3:n<=8?4:5,rows=Math.ceil(n/per),top=y+20,areaH=H-top-(inc.note&&o.note?380:300);
  let cw=Math.min(n===1?330:200,(W-140-(per-1)*18)/per),ch=cw*1.65;if(ch*rows+(rows-1)*18>areaH){ch=(areaH-(rows-1)*18)/rows;cw=ch/1.65}
  const imgs=await Promise.all(o.draws.map(d=>svgImg(cardSVG(d.c,d.rev,true,true).replace("<svg ",'<svg width="200" height="330" ').replace(/(<svg[^>]*>)/,"$1<defs>"+document.querySelector("svg defs").innerHTML+"</defs>"))));
  for(let r=0;r<rows;r++){const k=Math.min(per,n-r*per),rw=k*cw+(k-1)*18;let px=(W-rw)/2;for(let j=0;j<k;j++){x.drawImage(imgs[r*per+j],px,top+r*(ch+18),cw,ch);px+=cw+18}}
  let yy=top+rows*(ch+18)+40;x.fillStyle=PAL.g;x.font="32px "+FNT();for(const l of wrapTxt(x,o.line||"",W-200).slice(0,2)){x.fillText(l,W/2,yy);yy+=44}
  if(inc.note&&o.note){x.fillStyle=PAL.ink;x.font="italic 26px Lora, Georgia, serif";for(const l of wrapTxt(x,o.note,W-220).slice(0,3)){x.fillText(l,W/2,yy+10);yy+=38}}
  x.fillStyle=PAL.dim;x.font="24px "+FNT();x.fillText("Presentado por Greko Vidente · Sonido de DFD",W/2,H-96);
  x.fillStyle=PAL.g3;x.font="20px "+FNT();x.fillText("Entretenimiento y reflexión",W/2,H-62);
  const blob=await new Promise(r=>c.toBlob(r,"image/png"));return{blob,url:URL.createObjectURL(blob)}}

/* ================= DIARIO ================= */
let dFilt="todo";
function diarioView(){
  setNav("diario");const H=hist().map(r=>({k:"l",id:r.id,t:r.t,r})),D=dias().map(r=>({k:"d",id:r.id,t:r.d+"T12:00:00",r}));
  const all=H.concat(D).filter(e=>dFilt==="todo"||(dFilt==="l"?e.k==="l":e.k==="d")).sort((a,b)=>Date.parse(b.t)-Date.parse(a.t));
  view.innerHTML=`<h1 class="center">Tu diario</h1><p class="sub center">Tus lecturas y cartas guardadas, tus notas y lo que fue cambiando. Todo se queda en este dispositivo.</p>
  <div class="chips2" style="justify-content:center;margin-bottom:16px">${[["todo","Todo"],["l","Lecturas"],["d","Cartas del día"]].map(([k,l])=>`<button type="button" data-f="${k}" class="${dFilt===k?"act":""}">${l}</button>`).join("")}</div>
  ${all.length?`<div class="dl">${all.map(e=>{const r=e.r;if(e.k==="d"){const c=DECK[r.ci];return `<button type="button" class="de" data-d="${r.id}"><span class="mini">${cardSVG(c,!!r.rv,true)}</span><span><b>Carta del día · ${esc(c.name)}</b><small>${esc(fmtDT(e.t))}${r.note?" · con nota":""}</small></span></button>`}
     const sp=SP.find(x=>x.id===r.sp)||SP[0],c=DECK[r.ci[0]];return `<button type="button" class="de" data-l="${r.id}"><span class="mini">${cardSVG(c,!!(r.rv&&r.rv[0]),true)}</span><span><b>${esc(r.q.length>64?r.q.slice(0,64)+"…":r.q)}</b><small>${esc(sp.name)} · ${esc(fmtDT(r.t))}${r.note?" · con nota":""}${(r.segs||[]).length?` · ${r.segs.length} cambio${r.segs.length>1?"s":""}`:""}</small></span></button>`}).join("")}</div>`
   :`<div class="card center"><p>Todavía no guardas nada. Voltea tu carta de hoy o haz una consulta y toca «Guardar en mi diario».</p><button class="btn" id="tohoy" type="button">Ir a Hoy</button></div>`}
  <h4 class="sec-t">Cierre semanal</h4><div id="cierre"></div>
  <details class="card bk" style="margin-top:18px"><summary class="kick" style="cursor:pointer">Respaldo de tu diario</summary><p class="fine">Copia el código para pasar tus lecturas a otro teléfono o navegador.</p><textarea id="bkt" placeholder="Aquí aparece tu respaldo o pega uno para restaurar" aria-label="Código de respaldo"></textarea><p class="fine" id="bkm" role="status"></p><div class="row"><button class="btn alt sm" id="bkc" type="button">Copiar respaldo</button><button class="btn alt sm" id="bkr" type="button">Restaurar</button></div></details>`;
  view.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{dFilt=b.dataset.f;diarioView()});
  view.querySelectorAll("[data-l]").forEach(b=>b.onclick=()=>go("diario/"+b.dataset.l));
  view.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>go("diario/d"+b.dataset.d));
  const th=$("#tohoy");if(th)th.onclick=()=>go("hoy");
  cierreSemanal($("#cierre"));
  $("#bkc").onclick=async()=>{const code=makeBackup2(),t=$("#bkt");t.value=code;try{await navigator.clipboard.writeText(code);$("#bkm").textContent="Respaldo copiado."}catch(e){t.select();$("#bkm").textContent="Selecciona el texto y cópialo."}};
  $("#bkr").onclick=()=>{const v=$("#bkt").value.trim(),r=restoreBackup2(v);$("#bkm").textContent=r.ok?`Restauradas ${r.n} entradas.`:r.err;if(r.ok)setTimeout(diarioView,900)};
}
function makeBackup2(){const o={v:2,hist:hist(),dias:dias(),prof:prof(),theme:ld("arc_theme")||"oro"};return "ARCANO2:"+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
function restoreBackup2(t){
  if(t.startsWith("ARCANO1:"))return restoreBackup(t);
  if(!t.startsWith("ARCANO2:"))return{ok:false,err:"Código no válido."};
  let o;try{o=JSON.parse(decodeURIComponent(escape(atob(t.slice(8)))))}catch(e){return{ok:false,err:"No se pudo leer el código."}}
  const r1=restoreBackup("ARCANO1:"+btoa(unescape(encodeURIComponent(JSON.stringify({v:1,hist:o.hist||[],prof:o.prof||{}})))));
  const cur=dias(),ids=new Set(cur.map(x=>x.id));let n=r1.ok?r1.n:0;
  for(const d of (o.dias||[]))if(d&&typeof d.id==="number"&&!ids.has(d.id)&&/^\d{4}-\d{2}-\d{2}$/.test(d.d)&&Number.isInteger(d.ci)&&d.ci>=0&&d.ci<78){cur.push({id:d.id,d:d.d,ci:d.ci,rv:d.rv?1:0,note:String(d.note||"").slice(0,1200),segs:[]});n++}
  sv("arc_dias",cur.sort((a,b)=>b.id-a.id));
  // conservar notas y cambios de las lecturas restauradas
  const h=hist();for(const r of (o.hist||[])){const x=h.find(y=>y.id===r.id);if(x&&Array.isArray(r.segs)&&!(x.segs||[]).length)x.segs=r.segs.slice(0,50).map(s=>({t:String(s.t||""),txt:String(s.txt||"").slice(0,600),g:s.g?String(s.g).slice(0,120):undefined}))}sv("arc_hist",h);
  return n?{ok:true,n}:{ok:false,err:"No hay entradas nuevas que restaurar."}}
function entryView(id){
  setNav("diario");
  if(id[0]==="d"){const r=dias().find(x=>x.id==id.slice(1));if(!r)return diarioView();const c=DECK[r.ci],d={c,rev:!!r.rv,ci:r.ci,pos:["Hoy",""],tip:0};
    view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Diario</button></p><h1 class="center">Carta del día</h1><p class="sub center">${esc(fmtDT(r.d+"T12:00:00"))}</p>
     <div class="dc"><div class="cw">${cardSVG(c,d.rev)}</div><div><h3>${esc(c.name)}${d.rev?" · invertida":""}</h3><p class="kw">${esc(d.rev?c.rv:c.up)}</p><p>${esc(d.rev?c.drv:c.dup)}</p><p class="tip">✦ ${esc(adviceLine(d))}</p></div></div>
     <div class="card"><label class="fld"><span>Tu nota</span><textarea class="note" id="dn" maxlength="1200" placeholder="¿Cómo se sintió este día?">${esc(r.note||"")}</textarea></label><button class="btn alt sm" id="dshare" type="button">Compartir</button> <button class="btn alt sm" id="ddel" type="button">Borrar</button></div>`;
    $("#bk").onclick=()=>go("diario");let tm=0;$("#dn").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{const a=dias(),x=a.find(y=>y.id===r.id);if(x){x.note=e.target.value;sv("arc_dias",a)}},400)};
    $("#dshare").onclick=()=>shareSheet({title:"Carta del día",draws:[d],q:"",name:prof().name||"",note:r.note||"",line:d.rev?c.rv:c.up});
    armDel($("#ddel"),()=>{sv("arc_dias",dias().filter(x=>x.id!==r.id));go("diario")});return}
  const r=hist().find(x=>x.id==id);if(!r)return diarioView();
  const R=fromRec(r);LAST=R;showReading(R,false);setNav("diario");
  view.insertAdjacentHTML("afterbegin",`<p><button class="lnk" id="bk" type="button">← Diario</button></p>`);$("#bk").onclick=()=>go("diario");
  formCards();
  view.insertAdjacentHTML("beforeend",`<p class="center"><button class="btn alt sm" id="rdel" type="button">Borrar esta lectura</button></p>`);armDel($("#rdel"),()=>{sv("arc_hist",hist().filter(x=>x.id!==r.id));go("diario")});
}
function armDel(b,fn){let arm=false;b.onclick=()=>{if(!arm){arm=true;b.textContent="Toca otra vez para borrar";return}fn()}}
/* cierre semanal (Plus): un repaso de lunes a domingo */
function cierreSemanal(el){
  if(!plusActive()){el.innerHTML=`<div class="lockbox"><b>Cierre semanal · Plus</b><p class="fine" style="margin:4px 0 8px">Cada domingo, un repaso de tus cartas de la semana: el elemento que más apareció, la carta que se repitió y una pregunta para cerrar.</p><button class="btn alt sm" id="cplus" type="button">Ver Plus</button></div>`;$("#cplus").onclick=()=>go("plus");return}
  const ws=weekStart(),we=new Date(ws.getTime()+7*864e5),inW=t=>{const x=Date.parse(t);return x>=ws.getTime()&&x<we.getTime()};
  const cards=[];hist().filter(r=>inW(r.t)).forEach(r=>r.ci.forEach(c=>cards.push(c)));dias().filter(r=>inW(r.d+"T12:00:00")).forEach(r=>cards.push(r.ci));
  const wk=fmtD(ws),cz=(ld("arc_cierres")||{})[wk]||"";
  if(!cards.length){el.innerHTML=`<div class="card"><p>Esta semana todavía no hay cartas guardadas. Guarda tu carta del día o una lectura y aquí aparecerá tu repaso.</p></div>`;return}
  const cnt={},su=[0,0,0,0,0];cards.forEach(c=>{cnt[c]=(cnt[c]||0)+1;const k=DECK[c];su[k.t==="M"?4:k.suit]++});
  const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0],mx=su.indexOf(Math.max(...su)),EL=["el fuego (Bastos): acción e impulso","el agua (Copas): emociones y vínculos","el aire (Espadas): ideas y decisiones","la tierra (Oros): trabajo, dinero y cuerpo","los Arcanos Mayores: temas de fondo"];
  el.innerHTML=`<div class="card"><span class="kick">Semana del ${esc(fDM(ws))} al ${esc(fDM(new Date(we.getTime()-864e5)))}</span>
   <p>Guardaste <b>${cards.length}</b> carta${cards.length>1?"s":""}. Predominó ${EL[mx]}.</p>${top[1]>1?`<p>La carta que más se repitió fue <b>${esc(DECK[top[0]].name)}</b> (${top[1]} veces): ${esc(DECK[top[0]].up.toLowerCase())}.</p>`:""}
   <label class="fld"><span>¿Qué cierras esta semana?</span><textarea id="cz" maxlength="800" placeholder="Lo que me llevo…">${esc(cz)}</textarea></label></div>`;
  let tm=0;$("#cz").oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{const o=ld("arc_cierres")||{};o[wk]=e.target.value;sv("arc_cierres",o)},400)};
}

/* ================= EXPLORAR ================= */
function explorarView(){
  setNav("explorar");
  const T=[["ambientes","Ambientes de DFD","Siete paisajes sonoros con temporizador"],["greko","Greko Vidente","La voz detrás de Arcano Cero"],["consulta-greko","Consulta con Greko","Videollamada o mensajes, directo con él"],["biblioteca","Las 78 cartas","Significados derechos e invertidos"],["horoscopo","Horóscopo semanal","Una carta para tu signo cada lunes"],["mazo","Mazo en desarrollo","La Luna, La Estrella, La Torre y el reverso"],["plus","Arcano Cero Plus","Tiradas profundas y seguimiento"],["ajustes","Ajustes","Tema, avisos, privacidad y créditos"]];
  view.innerHTML=`<h1 class="center">Explorar</h1>${webPrep()}<div class="grid2">${T.map(([k,t,d])=>`<button type="button" class="de" data-x="${k}" style="padding:16px"><span><b>${t}</b><small>${d}</small></span></button>`).join("")}</div>
  ${NATIVE?"":`<p class="center" style="margin-top:20px"><a class="btn alt" href="../frecuencias/">Guía de frecuencias con fuentes</a></p>`}`;
  view.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>go(b.dataset.x));
}
function ambView(){
  setNav("explorar");const S=DFD.state();
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p><h1 class="center">Ambientes de DFD</h1>
  <p class="sub center">Un instrumento generativo: las notas se crean en el momento, sin grabaciones, con transiciones lentas y sin sonidos repentinos. Empieza solo cuando tú lo activas.</p>
  ${ambPickerHTML(false)}
  <div class="card"><div class="ctrl">
   <label for="avol">Volumen</label><input id="avol" type="range" min="0" max="1" step="0.01" value="${S.volume}">
   <label for="aint">Intensidad</label><input id="aint" type="range" min="0" max="1" step="0.01" value="${S.intensity}">
   <label for="atm">Temporizador</label><select id="atm"><option value="0">Sin temporizador</option>${[5,10,15,20,30,45,60].map(m=>`<option value="${m}">${m} minutos, con fundido</option>`).join("")}</select></div>
   <div class="row"><button class="btn" id="aplay" type="button">${S.status==="playing"?"Pausar":"Escuchar"}</button><button class="btn alt" id="astop" type="button">Detener</button></div>
   <p class="fine" style="margin-top:10px">Disponible: con la pantalla encendida, en la web y en la app, aunque cambies de pantalla. Al bloquear el teléfono o salir de la app, el sonido se desvanece y queda en pausa; al volver, toca ▶ para seguir. Una llamada o una alarma también lo pausan.</p></div>
  <p class="fine center">Gratis: 528 Hz y Noche completos. Los demás ambientes suenan 60 segundos de vista previa; con Plus, completos.</p>`;
  $("#bk").onclick=()=>go("explorar");
  view.querySelectorAll("[data-amb]").forEach(b=>b.onclick=()=>go("sonido/"+b.dataset.amb));
  $("#avol").oninput=e=>DFD.setVolume(e.target.value);$("#aint").oninput=e=>DFD.setIntensity(e.target.value);
  $("#atm").onchange=e=>{if(DFD.state().status!=="playing")startAmb();DFD.setTimer(+e.target.value)};
  $("#aplay").onclick=()=>{const s=DFD.state();if(s.status==="playing"){DFD.pause()}else startAmb(s.amb||s.fav);$("#aplay").textContent=DFD.state().status==="playing"?"Pausar":"Escuchar"};
  $("#astop").onclick=()=>{DFD.stop();$("#aplay").textContent="Escuchar"};
}
function fichaView(id){
  const a=DFD.byId(id);if(!a)return ambView();setNav("explorar");const S=DFD.state(),fav=S.fav===a.id;
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Ambientes</button></p><div class="ficha"><p class="kick center">Instrumento de DFD</p><h1 class="center">${esc(a.titulo)}</h1>
  <div class="card"><div class="row"><button class="btn" type="button" data-ampp="${a.id}">${S.amb===a.id&&S.status==="playing"?"Pausar":"Escuchar"}</button><button class="btn alt" type="button" id="ftone">${a.hz?`Escuchar el tono de ${a.hz} Hz aislado`:"Escuchar el La de 432 Hz aislado"}</button></div>
   <p class="fine" style="margin-top:8px">${a.hz?`El tono aislado suena 6 segundos a volumen bajo para que reconozcas la frecuencia que va dentro del ambiente.`:`Seis segundos del La4 = 432 Hz, la nota de referencia con la que se afina todo el instrumento.`}${ambLocked(a.id)?" Este ambiente suena 60 segundos de vista previa sin Plus.":""}</p>
   <button class="btn alt sm" id="ffav" type="button" aria-pressed="${fav}">${fav?"★ Tu favorito":"☆ Guardar como favorito"}</button></div>
  <h4>Qué vas a escuchar</h4><p>${esc(a.escuchar)}</p>
  <h4>De dónde viene su asociación</h4><p>${esc(a.asociacion)}</p>
  <h4>La pregunta de Arcano Cero antes de la tirada</h4><blockquote>${esc(a.pregunta)}</blockquote>
  <div class="row" style="margin-top:12px"><button class="btn" id="fq" type="button">Llevar esta pregunta a una consulta</button></div>
  <h4>Para saber más</h4><p>Búsqueda sugerida: <a href="https://www.google.com/search?q=${encodeURIComponent(a.busqueda)}" target="_blank" rel="noopener noreferrer">${esc(a.busqueda)}</a></p>
  <p><a href="${NATIVE?esc(CFG.web+"frecuencias/"+a.id+"/"):"../frecuencias/"+a.id+"/"}" ${NATIVE?'target="_blank" rel="noopener noreferrer"':""}>Guía completa con fuentes y evidencia</a></p>
  <p class="fine">La cifra en Hz es medible y está verificada en la salida del instrumento. Su significado pertenece al esoterismo sonoro contemporáneo y lo que sientas al escucharlo es personal. No promete efectos sobre la salud ni cambia tus cartas.</p></div>`;
  $("#bk").onclick=()=>go("ambientes");
  view.querySelector("[data-ampp]").onclick=()=>{const s=DFD.state();if(s.amb===a.id&&s.status==="playing")DFD.pause();else startAmb(a.id)};
  $("#ftone").onclick=()=>DFD.previewTone(a.hz||432,6);
  $("#ffav").onclick=()=>{DFD.setFav(fav?"":a.id);fichaView(id)};
  $("#fq").onclick=()=>go("consultar?amb="+a.id);
  paintPlayer(DFD.state());
}
function bibView(scroll){
  setNav("explorar");const F=[["all","Todas"],["M","Mayores"],[0,"Bastos"],[1,"Copas"],[2,"Espadas"],[3,"Oros"]];
  const list=DECK.map((c,i)=>[c,i]).filter(([c])=>libF==="all"||(libF==="M"?c.t==="M":c.suit===libF));
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p><h1 class="center">Las 78 cartas</h1><p class="sub center">Significado derecho e invertido, y cómo se lee en cada tema.</p>
  <div class="chips2" style="justify-content:center;margin-bottom:14px">${F.map(([k,l])=>`<button type="button" data-f="${k}" class="${String(libF)===String(k)?"act":""}">${l}</button>`).join("")}</div><div id="libd"></div>
  <div class="lib">${list.map(([c,i])=>`<button type="button" data-c="${i}" aria-label="${esc(c.name)}"><div class="cw">${cardSVG(c,false,true)}</div></button>`).join("")}</div>`;
  $("#bk").onclick=()=>go("explorar");
  view.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{libF=b.dataset.f==="all"||b.dataset.f==="M"?b.dataset.f:+b.dataset.f;libC=null;bibView()});
  view.querySelectorAll("[data-c]").forEach(b=>b.onclick=()=>{libC=+b.dataset.c;libDetail();$("#libd").scrollIntoView({behavior:RM?"auto":"smooth"})});
  libDetail();if(scroll&&libC!=null){const c=DECK[libC];if(c)$("#libd").insertAdjacentHTML("beforeend",`<p class="center"><button class="btn alt sm" id="lq" type="button">Hacer una pregunta</button></p>`);const lq=$("#lq");if(lq)lq.onclick=()=>go("consultar")}
}
function horoView(){
  setNav("explorar");const pf=prof(),sg0=signOf(pf.birth);let sg=ld("arc_sign")||(sg0&&sg0[0])||"";
  const ws=weekStart(),we=new Date(ws.getTime()+6*864e5),wk=fmtD(ws);let body="";
  if(sg){const z=ZOD.find(x=>x[0]===sg)||ZOD[0],h=hashStr(z[0]+"|"+wk),ci=h%78,c=DECK[ci],rev=((h>>>9)%100)<30,d={c,ci,rev,pos:["Semana",""],tip:h>>>3};
    const h2=hashStr(wk+z[0]+"b"),c2={c:DECK[(h2%78+(h2%78===ci?1:0))%78],rev:false,tip:h2>>>2,pos:["",""]},days=[DIAS[h%7],DIAS[(h>>>5)%7===h%7?((h%7)+3)%7:(h>>>5)%7]],el=SEL[z[2]],own=c.suit===z[2],lk=!plusActive();
    body=`<div class="card"><div class="dc"><div class="cw">${cardSVG(c,rev)}</div><div><p class="tags" style="margin-top:0"><span>${z[1]}&#xFE0E; ${z[0]}</span><span>${el}</span></p><h3>${esc(c.name)}${rev?" · invertida":""}</h3><p class="kw">${esc(rev?c.rv:c.up)}</p></div></div>
     <h4 class="sec-t">La energía de tu semana</h4><p>${esc(rev?c.drv:c.dup)} ${own?`Es una carta de tu propio elemento (${el}).`:`Tu ${ELADV[z[2]]} te ayuda a equilibrar esta energía.`}</p>
     <h4 class="sec-t">Amor</h4><p>${esc(topicLine(d,"amor",false))}</p>
     <div class="${lk?"lockd":""}"><h4 class="sec-t">Trabajo y dinero</h4><p>${esc(topicLine(d,"trabajo",false))}</p><h4 class="sec-t">Bienestar</h4><p>${esc(topicLine(c2,"salud",false))}</p><h4 class="sec-t">Días clave</h4><p>El ${days[0]} y el ${days[1]} favorecen conversaciones y decisiones.</p><p class="tip">✦ ${esc(adviceLine(d))}</p></div>
     ${lk?`<div class="lockc"><p>Trabajo, bienestar y días clave están en Plus.</p><button class="btn" id="hplus" type="button">Ver Plus</button></div>`:""}</div>`}
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p><h1 class="center">Horóscopo semanal</h1><p class="sub center">Semana del ${fDM(ws)} al ${fDM(we)}. Una carta del tarot para tu signo, nueva cada lunes.</p>
   <div class="zg" role="group" aria-label="Elige tu signo">${ZOD.map(z=>`<button type="button" class="zb${z[0]===sg?" act":""}" data-z="${z[0]}" aria-pressed="${z[0]===sg}"><span>${z[1]}&#xFE0E;</span>${z[0]}</button>`).join("")}</div>${body||`<div class="card center"><p>Elige tu signo para ver tu semana.</p></div>`}`;
  $("#bk").onclick=()=>go("explorar");
  view.querySelectorAll(".zb").forEach(b=>b.onclick=()=>{sv("arc_sign",b.dataset.z);horoView()});const hp=$("#hplus");if(hp)hp.onclick=()=>go("plus");
}
function grekoView(){
  setNav("explorar");const G=GREKO||{},bv=G.bienvenida||{};
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p>
  <figure class="gk-portrait"><img src="img/greko-retrato.jpg" alt="Greko Vidente" width="640" height="800" decoding="async"><figcaption><span class="kick">La figura de Arcano Cero</span><h2>Greko Vidente</h2><p>Arcano Cero es un ritual de tarot en español presentado por Greko Vidente.</p><div class="row"><a class="btn wa" href="#/consulta-greko">${WA_ICO}<span>Agendar con Greko</span></a>${extLink(GREKO_FB,"Facebook")}</div></figcaption></figure>
  ${bv.aprobado&&bv.audio?`<div class="card"><h3>Bienvenida de Greko Vidente</h3><audio controls preload="none" src="${esc(bv.audio)}" style="width:100%">${bv.subtitulos?`<track kind="captions" srclang="es" label="Español" src="${esc(bv.subtitulos)}" default>`:""}</audio>${bv.transcripcion?`<details><summary>Leer la transcripción</summary><div class="transcript">${esc(bv.transcripcion)}</div></details>`:""}</div>`:""}
  ${grekoWeekHTML(G.cartaSemana).replace(/<div class="row"><button class="btn alt sm" type="button" id="gkm">[^<]*<\/button><\/div>/,"")}
  <div class="card gk-lp"><img class="gk-photo" src="img/greko-cartas.jpg" alt="Greko Vidente con su tarot" width="540" height="675" loading="lazy" decoding="async"><div><h3>Consulta personal</h3><p>Por videollamada o por mensajes, directo con Greko Vidente. Escríbele por WhatsApp y acuerden día, hora y precio.</p><div class="row"><button class="btn wa" id="gkbuy" type="button">${WA_ICO}<span>Agendar mi consulta</span></button>${LAST?`<button class="btn alt" id="gkcopy" type="button">Copiar mi última lectura</button>`:""}</div><p class="fine" id="gkmsg" role="status"></p></div></div>${makerLine()}`;
  $("#bk").onclick=()=>go("explorar");
  const gb=$("#gkbuy");if(gb)gb.onclick=()=>go("consulta-greko");
  const c=$("#gkcopy");if(c)c.onclick=async()=>{try{await navigator.clipboard.writeText(plainText(LAST));$("#gkmsg").textContent="Lectura copiada: pégala en tu WhatsApp a Greko."}catch(e){$("#gkmsg").textContent="No se pudo copiar automáticamente."}};
}
/* ---------- PENDIENTE: apartar la consulta con pago anticipado (PayPal, solo web). Desactivado: hoy Greko fija el precio por WhatsApp. ---------- */
const GK_RESERVA=false;
const GK_PAY="https://paypal.me/ramongomezramirez/";      // se agrega el monto: 199MXN
const GK_MAIL="hola@polarissoundlab.com";
const GK_PLANS=[
  {id:"escrita",t:"Una pregunta",p:199,d:"Greko Vidente lee tu tirada y te responde por escrito.",e:"Respuesta escrita · hasta 48 h"},
  {id:"voz",t:"Lectura en voz",p:299,d:"Tu pregunta con una nota de voz de Greko Vidente explicando cada carta.",e:"Nota de voz + resumen escrito · hasta 48 h",top:true},
  {id:"profunda",t:"Lectura profunda",p:499,d:"Hasta tres preguntas sobre un mismo tema, con tirada completa y seguimiento a los 7 días.",e:"Voz + escrito + seguimiento · hasta 72 h"}
];
function gkCode(){const a="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let s="";for(let i=0;i<5;i++)s+=a[Math.floor(Math.random()*a.length)];return "AC-"+s}
function consultaPagoView(){
  setNav("explorar");
  if(NATIVE||!GK_RESERVA){location.hash="#/consulta-greko";return}
  const pf=ld("arc_gkform")||{},sel=pf.plan||"voz";
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Greko Vidente</button></p>
  <div class="card gk-sale"><div class="gk-hero">${gkAv()}<div><span class="kick">Consulta personal</span><h2>Greko Vidente mira tu caso</h2><p>Una lectura hecha por él, no por la app: tu pregunta, tus cartas y su voz.</p></div></div></div>
  <div class="gk-plans" role="radiogroup" aria-label="Elige tu consulta">${GK_PLANS.map(p=>`<button type="button" role="radio" class="gk-plan${p.id===sel?" act":""}" data-p="${p.id}" aria-checked="${p.id===sel}">${p.top?'<i class="gk-badge">La más pedida</i>':""}<b>${p.t}</b><span class="gk-price">$${p.p}<small> MXN</small></span><span class="gk-d">${p.d}</span><small class="gk-e">${p.e}</small></button>`).join("")}</div>
  <form class="card" id="gkf" novalidate>
   <label class="fld"><span>Tu pregunta para Greko</span><textarea id="gq" maxlength="600" required placeholder="Ej. ¿Qué necesito saber de mi relación este mes?">${esc(pf.q||"")}</textarea><small>Una pregunta clara da una lectura más precisa.</small></label>
   <label class="fld"><span>Contexto (opcional)</span><textarea id="gc" maxlength="800" placeholder="Lo que Greko debería saber">${esc(pf.c||"")}</textarea></label>
   <div class="row2"><label class="fld"><span>Tu nombre</span><input id="gn" maxlength="40" value="${esc(pf.n||"")}" placeholder="Como quieres que te llame"></label>
   <label class="fld"><span>Correo para tu respuesta</span><input id="ge" type="email" maxlength="80" value="${esc(pf.e||"")}" placeholder="tu@correo.com" required></label></div>
   ${LAST?`<label class="chk"><input type="checkbox" id="gl" checked> Incluir mi última lectura de Arcano Cero</label>`:""}
   <label class="chk"><input type="checkbox" id="ga" required> Soy mayor de 18 años y entiendo que el tarot es orientación y entretenimiento, no sustituye ayuda médica, legal ni financiera.</label>
   <p class="fine" id="gerr" role="alert"></p>
   <button class="btn" id="gpay" type="submit">Pagar y reservar mi lectura</button>
   <p class="fine center">Pago seguro con PayPal (tarjeta o saldo). Si Greko no puede responder tu caso, te devolvemos el 100%.</p>
  </form>
  <div class="card" id="gstep" hidden></div>`;
  $("#bk").onclick=()=>go("greko");
  let plan=sel;
  view.querySelectorAll(".gk-plan").forEach(b=>b.onclick=()=>{plan=b.dataset.p;view.querySelectorAll(".gk-plan").forEach(x=>{const on=x===b;x.classList.toggle("act",on);x.setAttribute("aria-checked",on)})});
  $("#gkf").onsubmit=e=>{
    e.preventDefault();
    const q=$("#gq").value.trim(),c=$("#gc").value.trim(),n=$("#gn").value.trim(),em=$("#ge").value.trim(),er=$("#gerr");
    if(q.length<8){er.textContent="Escribe tu pregunta para Greko.";$("#gq").focus();return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)){er.textContent="Revisa tu correo: ahí llegará tu respuesta.";$("#ge").focus();return}
    if(!$("#ga").checked){er.textContent="Confirma la casilla para continuar.";return}
    er.textContent="";sv("arc_gkform",{plan,q,c,n,e:em});
    const P=GK_PLANS.find(x=>x.id===plan),code=gkCode(),inc=$("#gl")&&$("#gl").checked&&LAST;
    const body=`Folio: ${code}\nConsulta: ${P.t} ($${P.p} MXN)\nNombre: ${n||"—"}\nCorreo: ${em}\n\nPregunta:\n${q}\n\nContexto:\n${c||"—"}${inc?"\n\nÚltima lectura en Arcano Cero:\n"+plainText(LAST):""}\n\nYa pagué por PayPal con la nota ${code}.`;
    const mail=`mailto:${GK_MAIL}?subject=${encodeURIComponent("Consulta con Greko Vidente · "+code)}&body=${encodeURIComponent(body)}`;
    MET.track("consulta_greko_pago",{plan});
    window.open(GK_PAY+P.p+"MXN","_blank","noopener");
    $("#gkf").hidden=true;const s=$("#gstep");s.hidden=false;
    s.innerHTML=`<span class="kick">Paso 2 de 2 · Folio ${code}</span><h3>Envía tu consulta a Greko</h3>
     <ol class="gk-steps"><li>Se abrió PayPal en otra pestaña: paga <b>$${P.p} MXN</b> y escribe <b>${code}</b> en la nota.</li><li>Vuelve aquí y toca <b>Enviar por WhatsApp</b> (o por correo). Tu mensaje ya va escrito con todo.</li><li>Greko Vidente te responde por WhatsApp o a <b>${esc(em)}</b>. Respuesta en ${esc((P.e.split("·").pop()||"").trim())}.</li></ol>
     <div class="row">${waBtn("Enviar por WhatsApp",body,"btn wa")}<a class="btn alt" id="gsend" href="${esc(mail)}">Enviar por correo</a><a class="btn alt" href="${esc(GK_PAY+P.p+"MXN")}" target="_blank" rel="noopener noreferrer">Abrir PayPal otra vez</a></div>
     <p class="fine">¿No se abrió tu correo? Copia el texto y mándalo a ${GK_MAIL}.</p><button class="lnk" id="gcp" type="button">Copiar mi consulta</button> <span class="fine" id="gcpm" role="status"></span>`;
    $("#gsend").onclick=()=>MET.track("consulta_greko_enviada",{plan});
    $("#gcp").onclick=async()=>{try{await navigator.clipboard.writeText(body);$("#gcpm").textContent="Copiada."}catch(x){$("#gcpm").textContent="No se pudo copiar."}};
    s.scrollIntoView({behavior:"smooth"});
  };
}

/* ---------- Consulta con Greko Vidente: contacto directo por WhatsApp para acordar videollamada o mensajes ---------- */
function consultaGrekoView(){
  setNav("explorar");
  const pf=ld("arc_gkform")||{};let modo=pf.m||"video";
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Greko Vidente</button></p>
  <figure class="gk-portrait gk-portrait-s"><img src="img/greko-cartas.jpg" alt="Greko Vidente con su tarot" width="540" height="675" decoding="async"><figcaption><span class="kick">Consulta personal</span><h2>Tu momento con Greko</h2><p>Una consulta directa con él, a tu ritmo. Escríbele por WhatsApp y acuerden juntos el día, la hora y la forma.</p></figcaption></figure>
  <div class="gk-ways">
   <div class="card gk-way"><b>Videollamada</b><p>Frente a frente: Greko abre las cartas contigo y responde en el momento.</p></div>
   <div class="card gk-way"><b>Mensajes</b><p>Por escrito, a tu tiempo, sin salir de WhatsApp.</p></div>
   <div class="card gk-way"><b>Precio y horario</b><p>Greko te los da directamente al conversar, según tu caso.</p></div>
  </div>
  <form class="card" id="gkf" novalidate>
   <h3 style="margin-top:0">Prepara tu mensaje</h3>
   <div class="seg" role="radiogroup" aria-label="Cómo prefieres tu consulta">${[["video","Videollamada"],["texto","Mensajes"]].map(([k,t])=>`<button type="button" role="radio" class="seg-b${k===modo?" act":""}" data-m="${k}" aria-checked="${k===modo}">${t}</button>`).join("")}</div>
   <label class="fld"><span>Tu nombre</span><input id="gn" maxlength="40" value="${esc(pf.n||"")}" placeholder="Como quieres que te llame"></label>
   <label class="fld"><span>¿Sobre qué quieres consultar? (opcional)</span><textarea id="gq" maxlength="400" placeholder="Ej. Mi relación, un cambio de trabajo…">${esc(pf.q||"")}</textarea><small>Basta con una idea; los detalles se los cuentas a él.</small></label>
   ${LAST?`<label class="chk"><input type="checkbox" id="gl"> Compartir mi última lectura de Arcano Cero</label>`:""}
   <label class="chk"><input type="checkbox" id="ga"> Soy mayor de 18 años y entiendo que el tarot es orientación, no sustituye ayuda médica, legal ni financiera.</label>
   <p class="fine" id="gerr" role="alert"></p>
   <a class="btn wa gk-go" id="gwa" href="#" target="_blank" rel="noopener noreferrer">${WA_ICO}<span>Escribir a Greko por WhatsApp</span></a>
   <p class="fine center">Se abre WhatsApp con tu mensaje listo. Nada se envía hasta que tú lo mandes.</p>
  </form>`;
  $("#bk").onclick=()=>go("greko");
  view.querySelectorAll(".seg-b").forEach(b=>b.onclick=()=>{modo=b.dataset.m;view.querySelectorAll(".seg-b").forEach(x=>{const on=x===b;x.classList.toggle("act",on);x.setAttribute("aria-checked",on)})});
  $("#gwa").onclick=e=>{
    const n=$("#gn").value.trim(),q=$("#gq").value.trim(),er=$("#gerr");
    if(!$("#ga").checked){e.preventDefault();er.textContent="Confirma la casilla para continuar.";return}
    er.textContent="";sv("arc_gkform",{m:modo,n,q});
    const inc=$("#gl")&&$("#gl").checked&&LAST;
    const msg=`Hola Greko, ${n?"soy "+n+" y ":""}vengo de Arcano Cero. Me gustaría una consulta contigo por ${modo==="video"?"videollamada":"mensajes"}.${q?"\n\nQuiero consultar sobre: "+q:""}${inc?"\n\nMi última lectura en Arcano Cero:\n"+plainText(LAST):""}\n\n¿Qué días tienes disponibles y cuál sería el precio?`;
    e.currentTarget.href=waLink(msg);MET.track("consulta_greko_whatsapp",{modo});
  };
}
function mazoView(){
  setNav("explorar");const on=protoOn();
  const fig=(ci)=>`<figure><div class="cw">${protoSVG(ci,false)}</div><figcaption>${esc(DECK[ci].name)} · prototipo</figcaption></figure><figure><div class="cw">${_cardSVG(DECK[ci],false,true)}</div><figcaption>${esc(DECK[ci].name)} · actual</figcaption></figure>`;
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p><h1 class="center">Mazo en desarrollo</h1><p class="sub center">Primeras cartas del nuevo estilo: más contraste, trazo dorado y escenas completas. Se prueban aquí antes de llevarlo a las 78 cartas.</p>
  <div class="card"><label class="chk"><input type="checkbox" id="pon" ${on?"checked":""}> Usar el prototipo en mis lecturas</label></div>
  <div class="protog">${fig(18)}${fig(17)}${fig(16)}<figure><div class="cw"><img alt="Reverso prototipo" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(protoBackSVG())}" style="width:100%"></div><figcaption>Reverso · prototipo</figcaption></figure><figure><div class="cw"><img alt="Reverso actual" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(_backSVG())}" style="width:100%"></div><figcaption>Reverso · actual</figcaption></figure></div>`;
  $("#bk").onclick=()=>go("explorar");$("#pon").onchange=e=>{sv("arc_proto",e.target.checked?1:0);applyTheme(THK)};
}

/* ================= AJUSTES ================= */
function settingsView(){
  setNav("explorar");const ks=Object.keys(THEMES).filter(k=>k!=="term"||ld("arc_secret")||THK==="term"),N=ld("arc_ntf")||{on:false,h:"08:30"},MS=window.ArcanoMetrics?ArcanoMetrics.resumen():{};
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Explorar</button></p><h1 class="center">Ajustes</h1>
  <div class="card"><h3>Tema</h3><div class="thg">${ks.map(k=>{const T=THEMES[k],lk=k==="luna"&&!lunaOpen();return `<button type="button" class="thc${k===THK?" act":""}" data-k="${k}" ${lk?"disabled":""} style="--a:${T.g};--b:${T.bg};--c:${T.panel}"><span class="sw"></span>${T.name}${lk?"<small>3 días seguidos o Plus</small>":""}</button>`}).join("")}</div>
   <label class="chk" style="margin-top:12px"><input type="checkbox" id="snd" ${soundOn()?"checked":""}> Sonidos al voltear y vibración</label></div>
  <div class="card"><h3>Aviso diario</h3>${window.ArcanoNotify?`<label class="chk"><input type="checkbox" id="ntf" ${N.on?"checked":""}> Recibir un aviso para tu carta del día</label><div class="ctrl"><label for="nth">Hora</label><input id="nth" type="time" value="${esc(N.h)}" style="max-width:160px"></div><p class="fine">El aviso dice solo «Tu carta del día te espera». Nunca muestra tus preguntas ni tus notas en la pantalla bloqueada.</p><p class="fine" id="ntm" role="status"></p>`:`<p class="fine">Los avisos se activan en la app para iPhone y Android.</p>`}</div>
  <div class="card"><h3>Tu suscripción</h3><p>${plusActive()?"Tienes Arcano Cero Plus.":"Plan gratis."}</p><div class="row"><button class="btn alt" id="toplus" type="button">${plusActive()?"Gestionar Plus":"Ver Arcano Cero Plus"}</button></div></div>
  <div class="card"><h3>Privacidad</h3><p>Tus preguntas, tu nombre, tu fecha de nacimiento y tus notas se guardan solo en este dispositivo y no se envían a ningún servidor ni a la medición de uso.</p>
   <details><summary>Qué se mide (sin datos personales)</summary><p class="fine">Solo se cuentan estos momentos: primera carta volteada, consulta completada, primera lectura guardada, ambiente activado, regreso en otro día, clic de descarga, prueba iniciada y compra confirmada.</p><ul class="fine">${Object.keys(MS).length?Object.entries(MS).map(([k,v])=>`<li>${esc(k.replace(/_/g," "))}: ${v}</li>`).join(""):"<li>Aún no hay eventos.</li>"}</ul></details>
   <div class="row" style="margin-top:10px"><button class="btn alt sm" id="wipe" type="button">Borrar todos mis datos</button></div></div>
  <div class="card"><h3>Créditos</h3><p>Presentado por <b>Greko Vidente</b>. Identidad sonora e instrumento ambiental generativo de <b>DFD</b>. Un proyecto de Polaris Sound Lab, Mérida.</p><div class="row">${waBtn("Greko por WhatsApp",null,"btn alt wa")}${extLink(GREKO_FB,"Greko Vidente en Facebook")}</div><p class="fine">Versión ${VERSION}</p></div>${makerLine()}`;
  $("#bk").onclick=()=>go("explorar");
  view.querySelectorAll(".thc").forEach(b=>b.onclick=()=>{applyTheme(b.dataset.k);sv("arc_theme",b.dataset.k);settingsView()});
  $("#snd").onchange=e=>{sv("arc_snd",e.target.checked?1:0);if(e.target.checked)beep(660,.2)};
  $("#toplus").onclick=()=>go("plus");
  armDel($("#wipe"),()=>{DFD.stop();try{Object.keys(localStorage).filter(k=>k.startsWith("arc_")).forEach(k=>localStorage.removeItem(k))}catch(e){}if(window.ArcanoNotify&&ArcanoNotify.disableAll)ArcanoNotify.disableAll();location.hash="#/hoy";location.reload()});
  const nt=$("#ntf");if(nt){const apply=async()=>{const on=nt.checked,h=$("#nth").value||"08:30",[hh,mm]=h.split(":").map(Number);sv("arc_ntf",{on,h});let ok=true;try{ok=on?await ArcanoNotify.setDaily(hh,mm):await ArcanoNotify.disableDaily()}catch(e){ok=false}$("#ntm").textContent=on?(ok?`Listo: aviso diario a las ${h}.`:"No se pudo activar. Revisa el permiso de notificaciones."):"Aviso desactivado.";if(on&&!ok){nt.checked=false;sv("arc_ntf",{on:false,h})}};nt.onchange=apply;$("#nth").onchange=()=>{if(nt.checked)apply()}}
}

/* ================= PLUS ================= */
async function plusScreen(){
  setNav("explorar");const has=!!(window.ArcanoIAP&&window.ArcanoIAP.offerings);
  view.innerHTML=`<p><button class="lnk" id="bk" type="button">← Volver</button></p><p class="orn center" aria-hidden="true">✦ ✦ ✦</p><h1 class="center">Arcano Cero Plus</h1><p class="sub center">Para quien vuelve a sus cartas.</p>
  <div class="card"><table class="cmp"><thead><tr><th></th><th>Gratis</th><th>Plus</th></tr></thead><tbody>${[["Carta del día y tiradas de 3 a 7 cartas","✓","✓"],["Primera consulta completa, con cualquier tirada","✓","✓"],["Cruz Celta, Árbol de la Vida, 12 Casas y Tu Año","—","✓"],["Diario y notas propias","✓","✓"],["Seguimiento guiado a los 3, 7 y 30 días","—","✓"],["Cierre semanal","—","✓"],["Ambientes de DFD completos","2","7"],["Horóscopo semanal completo","Amor","✓"],["Anuncios","Ninguno durante la beta","Nunca"]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="y">${r[2]}</td></tr>`).join("")}</tbody></table></div>
  <div id="pbuy">${plusActive()?`<div class="card center"><h3>Ya eres Plus</h3><p>Gracias por apoyar Arcano Cero.</p></div>`:""}</div>
  <p class="fine center" id="pmsg" role="status"></p>
  <p class="fine center">La suscripción se renueva sola hasta que la canceles en la tienda. <button class="lnk" id="prest" type="button">Restaurar compras</button>${has?` · <button class="lnk" id="pman" type="button">Gestionar suscripción</button>`:""}</p>`;
  $("#bk").onclick=()=>history.length>1?history.back():go("hoy");
  const m=$("#pmsg"),box=$("#pbuy");
  if(!plusActive()){
    if(has){box.innerHTML=`<div class="card center"><p class="fine">Cargando precios de la tienda…</p></div>`;
      try{const o=await ArcanoIAP.offerings();
        box.innerHTML=o&&o.length?`<div class="plans" role="radiogroup" aria-label="Plan">${o.map((p,i)=>`<button type="button" role="radio" class="plan${i?"":" act"}" data-p="${esc(p.id)}" aria-checked="${!i}">${p.trial?`<em>${esc(p.trial)}</em>`:""}<b>${esc(p.title)}</b><span>${esc(p.price)}</span><small>${esc(p.note||"")}</small></button>`).join("")}</div><button class="btn" id="pgo" type="button">${o[0].trial?"Empezar la prueba gratis":"Hacerme Plus"}</button>`:`<div class="card center"><p>Los planes todavía no están disponibles en la tienda.</p></div>`;
        let sel=o&&o[0]&&o[0].id;box.querySelectorAll(".plan").forEach(b=>b.onclick=()=>{sel=b.dataset.p;box.querySelectorAll(".plan").forEach(x=>{x.classList.toggle("act",x===b);x.setAttribute("aria-checked",x===b)});const p=o.find(x=>x.id===sel);$("#pgo").textContent=p&&p.trial?"Empezar la prueba gratis":"Hacerme Plus"});
        const g=$("#pgo");if(g)g.onclick=async()=>{g.disabled=true;m.textContent="Abriendo la tienda…";try{const r=await ArcanoIAP.buy(sel);if(r&&r.plus){paintTop();plusScreen()}else m.textContent=r&&r.cancelled?"Compra cancelada. No se cobró nada.":"La compra no se completó."}catch(e){m.textContent="No se pudo completar la compra."}g.disabled=false};
      }catch(e){box.innerHTML=`<div class="card center"><p>No se pudieron cargar los precios. Revisa tu conexión e inténtalo de nuevo.</p></div>`}}
    else{box.innerHTML=`<div class="card center"><p>Plus se activa dentro de la app para iPhone y Android, con el precio de tu país y la prueba gratis cuando aplique.</p>${CFG.demo?`<button class="btn alt" id="pdemo" type="button">Simular Plus (solo revisión)</button>`:""}</div>`;const d=$("#pdemo");if(d)d.onclick=()=>{try{localStorage.setItem("arc_plus","1")}catch(e){}paintTop();plusScreen()}}
  }
  $("#prest").onclick=async()=>{if(!(window.ArcanoIAP&&ArcanoIAP.restore)){m.textContent="Restaurar compras funciona en la app instalada.";return}try{const r=await ArcanoIAP.restore();if(r==="plus"){paintTop();plusScreen()}else m.textContent="No se encontró una suscripción activa."}catch(e){m.textContent="No se pudo restaurar."}};
  const pm=$("#pman");if(pm)pm.onclick=async()=>{try{const u=await ArcanoIAP.manageURL();if(u)window.open(u,"_blank");else m.textContent="Gestiona tu suscripción desde la tienda de tu teléfono."}catch(e){m.textContent="Gestiona tu suscripción desde la tienda de tu teléfono."}};
}

/* ---------- funciones que llama el núcleo ---------- */
function plusView(){go("plus")}            // aclaraciones agotadas
function home(){go("hoy")}                 // botón de la pantalla de cuidado

/* ---------- tema Terminal: modo secreto (7 toques al logo) ---------- */
let TAPS=0,TAPT=0;
$(".top .brand").addEventListener("click",()=>{const now=Date.now();TAPS=now-TAPT<800?TAPS+1:1;TAPT=now;if(TAPS>=7){TAPS=0;sv("arc_secret",1);const k=THK==="term"?"oro":"term";applyTheme(k);sv("arc_theme",k);route()}});

/* ---------- arranque ---------- */
{const t=ld("arc_theme");applyTheme(t==="luna"&&!lunaOpen()?"oro":(t||"oro"))}
paintTop();
if(window.ArcanoBridge&&ArcanoBridge.onDeepLink)ArcanoBridge.onDeepLink(h=>{location.hash=h});
route();
