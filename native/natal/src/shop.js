/* Canciones: identidad, compra por pieza, recuperación, invitación a dúo y «Mis canciones». */
const HOME='https://polarissoundlab.com/natal/',SHOP='https://licencias.polarissoundlab.com',PRICE='$129 MXN',SALE=!!/*SALE*/0
const b64=u=>{let s='';for(let k=0;k<u.length;k+=8192)s+=String.fromCharCode(...u.subarray(k,k+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
const un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const LENS=[0,32,64]

/* La carta va en 65 bytes: posiciones redondeadas, ascendente, semilla y órbitas. Nunca fecha, hora, ciudad ni nombres. */
function chartBytes(c){
let o=[],p2=n=>o.push(n>>8&255,n&255),p3=n=>o.push(n>>16&255,n>>8&255,n&255)
c.p.forEach(x=>p2(Math.round(x*100)));p2(c.asc===null?65535:Math.round(c.asc*100));p3(c.seed);c.h.forEach(x=>p2(Math.round(x*100)));c.r.forEach(x=>p3(Math.round(x*1e4)));return o}
function chartFrom(u,k){
let g2=()=>{let v=u[k]<<8|u[k+1];k+=2;return v},g3=()=>{let v=u[k]<<16|u[k+1]<<8|u[k+2];k+=3;return v},deg=v=>{if(v>36000)throw 0;return v/100}
let p=Array.from({length:10},()=>deg(g2())),a=g2(),seed=g3(),h=Array.from({length:8},()=>deg(g2())),r=Array.from({length:8},()=>{let v=g3();if(v<2000||v>350000)throw 0;return v/1e4})
return {p,asc:a===65535?null:deg(a),seed,h,r}}
/* d identifica la canción: cartas, estilo, tempo y duración. x guarda la mezcla, que se puede cambiar sin pagar. */
const songCode=s=>s.code??=b64(Uint8Array.from([1,s.style,s.tempo,LENS.indexOf(s.bars),s.c2?1:0,...chartBytes(s.c),...(s.c2?chartBytes(s.c2):[])]))
const mixCode=s=>b64(Uint8Array.from([...s.mix,Math.min(3,MOTORS.indexOf(bank.motor)%4),bank.mix,bank.set==='jpl'?0:1]))
function readSong(d,x){try{
let u=un64(d),m=un64(x);if(u[0]!==1||u[1]>5||u[2]<60||u[2]>150||u[3]>2||u.length!==(u[4]?135:70)||m.length!==7||m.some((v,i)=>v>(i===4?3:i===6?1:100)))return null
return {q:{c:chartFrom(u,5),c2:u[4]?chartFrom(u,70):null,style:u[1],tempo:u[2],bars:LENS[u[3]],mix:[...m.slice(0,4)],title:''},bank:{motor:MOTORS[m[4]],mix:m[5],set:m[6]?'original':'jpl'}}}catch{return null}}

/* Firma RSA de Polaris: se comprueba sin internet y vale solo para esa canción. */
async function signed(text,hex){
if(hex.length<64||!crypto.subtle)return false
let b=BigInt('0x'+hex),m=LIC_N,r=1n,e=65537n;if(b>=m)return false;while(e>0n){if(e&1n)r=r*b%m;b=b*b%m;e>>=1n}
return r===BigInt('0x'+await sha(text))}
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(x=>x.toString(16).padStart(2,'0')).join('')
const checkSong=async(d,k)=>{try{return await signed('NS_SONG|1|'+(await sha('NS1|'+d)).slice(0,40),[...un64(k)].map(x=>x.toString(16).padStart(2,'0')).join(''))}catch{return false}}
let OWN=new Map
async function loadSongs(){let l=[];try{l=JSON.parse(mem.get('ns_songs'))||[]}catch{}for(let s of l.slice(0,100))if(s?.d&&readSong(s.d,s.x)&&await checkSong(s.d,s.k))OWN.set(s.d,s)}
const keepSongs=()=>mem.set('ns_songs',JSON.stringify([...OWN.values()]))
const owned=s=>FULL||!!s&&OWN.has(songCode(s)),whole=s=>!s.bars||s.gift||owned(s)
/* Parte que se puede oír: la pieza entera, o 30 segundos desde que entra la melodía en una versión larga sin comprar. */
function span(s){if(whole(s))return [0,s.len];let a=Math.max(0,s.hook-4*s.beat);return [a,Math.min(s.len,a+30)]}

function offer(){
if(IOS||!song)return
let mine=owned(song),o=$('offer');o.hidden=mine;$('offerbtn').textContent=L('Comprar esta canción','Buy this song')+' · '+PRICE
$('wav').hidden=false;$('mid').hidden=!FULL
let l=$('mysongs');l.hidden=!OWN.size;$('songlist').replaceChildren(...[...OWN.values()].reverse().map(s=>{let r=readSong(s.d,s.x),li=document.createElement('li'),b=document.createElement('button'),x=document.createElement('button'),q=r.q
b.type=x.type='button';b.innerHTML='<b></b><small></small>';b.firstChild.textContent=s.t||[q.c2?L('Dúo','Duet'):L('Una carta','One chart'),styleName(q.style)].join(' · ');b.lastChild.textContent=[styleName(q.style),q.tempo+' BPM',clock(q.bars*4*60/q.tempo+3.5)].join(' · ')
b.onclick=()=>openSong(s.d,s.x);x.className='x';x.innerHTML='<svg aria-hidden="true"><use href="#i-x"/></svg>';x.setAttribute('aria-label',L('Quitar de este navegador','Remove from this browser'))
x.onclick=()=>{if(x.dataset.sure){OWN.delete(s.d);keepSongs();changed()}else{x.dataset.sure=1;x.textContent=L('¿Quitar?','Remove?')}};li.append(b,x);return li}))}
async function openSong(d,x,key){
let r=readSong(d,x);if(!r)return false
if(key){if(!await checkSong(d,key))return false;OWN.set(d,{d,x,k:key,t:'',at:Date.now()});keepSongs()}
halt();lock(true);working=true;let s;try{s=await compose(r.q,()=>{})}finally{working=false}
example=false;gift=null;song=null;document.querySelector('[name=bars][value="'+r.q.bars+'"]').checked=true;adopt(s,{...newBank(s),...r.bank});applied='';lock(false);changed();return true}

/* ── ventana de compra ── */
async function longOne(bars){
let s=song,clean=$('dirty').hidden,q={c:s.c,c2:s.c2,style:s.style,tempo:s.tempo,bars,mix:s.mix,title:''}
halt();working=true;lock(true);let e=$('slen');e.inert=true;try{let n=await compose(q,p=>$('sprog').textContent=L('Preparando la versión completa… ','Preparing the full version… ')+pct(p));n.who=s.who;n.gift=false;working=false
let b=bank;song=null;adopt(n,b);document.querySelector('[name=bars][value="'+bars+'"]').checked=true;if(clean&&applied)applied=snap()}finally{working=false;e.inert=false;lock(false);$('sprog').textContent='';changed()}}
function buySong(){
let D=$('buy'),B=$('buybody');if(!song||working||busy)return
if(example){begin();$('msg').textContent=L('Primero crea tu canción: lo que suena ahora es un ejemplo.','Create your song first: what’s playing is an example.');return}
halt(false);$('bt').textContent=L('Tu canción completa','Your full song')
B.innerHTML=`<p id="ssum" class="big"></p>
<div class="seg two2" id="slen" role="radiogroup" aria-label="${L('Duración','Length')}"></div><p class="hint">${L('Las dos cuestan lo mismo.','Both cost the same.')}</p>
<button type="button" class="ghost" id="shear"></button><p id="sprog" class="say" role="status"></p>
<ul class="perks">${L([['La canción entera en WAV','La misma melodía que ya oíste, con entrada, desarrollo, pausa y final.'],['Video de 30 segundos','Con el disco girando, los nombres y los colores de cada carta.'],['Regalo que se oye completo','Quien lo reciba no paga nada.'],['Tuya para siempre','Descárgala otra vez cuando quieras, en cualquier teléfono.']],[['The whole song in WAV','The same melody you’ve heard, with an intro, development, a break and an ending.'],['30-second video','With the record spinning, the names and each chart’s colors.'],['A gift that plays in full','Whoever gets it pays nothing.'],['Yours for good','Download it again whenever you want, on any phone.']]).map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>
<p>${L('Compras esta pieza. El nombre, la mezcla, la portada y la dedicatoria los cambias sin volver a pagar. Otra carta, otro estilo, otro tempo u otra duración es otra canción y se compra aparte.','You’re buying this piece. You can change the name, mix, cover and dedication without paying again. Another chart, style, tempo or length is another song, bought separately.')}</p>
<p class="hint">${L('Para uso personal y para regalar. No incluye reventa ni producción para clientes.','For personal use and gifts. Resale and client work aren’t included.')} <a href="condiciones.html" target="_blank" rel="noopener">${L('Condiciones','Terms')}</a></p>
<p class="hint">${L('Al continuar, aceptas que guardemos las posiciones de los astros y los ajustes de esta canción para poder devolvértela. No guardamos nombres, fechas, horas ni ciudades. La pieza se queda 2 horas en esta pestaña por si cancelas.','By continuing, you agree that we store the positions and settings of this song so we can give it back to you. We don’t store names, dates, times or cities. The piece stays in this tab for 2 hours in case you cancel.')} <a href="privacidad.html" target="_blank" rel="noopener">${L('Privacidad','Privacy')}</a></p>
<button type="button" class="primary" id="paygo"></button><p class="say" id="paysay" role="status"></p>
<button type="button" class="ghost" id="other">${L('Probar otra versión','Try another version')}</button>
<div class="links"><a href="${SHOP}/song/recover${EN?'?l=en':''}" target="_blank" rel="noopener">${L('Recuperar mis canciones','Recover my songs')}</a><a href="mailto:hola@polarissoundlab.com">hola@polarissoundlab.com</a></div>
<details class="codebox"><summary><b>${L('Tengo una licencia anterior','I have an earlier licence')}</b></summary><form id="codeform"><label for="lmail">${L('Correo con el que pagaste','E-mail you paid with')}</label><input id="lmail" type="email" autocapitalize="off" spellcheck="false"><label for="lkey">${L('Clave','Key')}</label><textarea id="lkey" rows="3" spellcheck="false" autocapitalize="characters"></textarea><button class="ghost">${L('Activar','Activate')}</button><a class="hint" href="${SHOP}/recover" target="_blank" rel="noopener">${L('Perdí mi clave','I lost my key')}</a></form></details>`
let say=t=>$('paysay').textContent=t,paint=()=>{let s=song
$('ssum').textContent=['«'+titleOf(s)+'»',s.p2?L('Dúo','Duet'):L('Una carta','One chart'),styleName(s.style),keyName(s),s.tempo+' BPM',clock(s.len)].join(' · ')
$('slen').innerHTML=[32,64].map(n=>`<label><input type="radio" name="slen" value="${n}" ${s.bars===n?'checked':''}><span>${clock(n*4*s.beat+3.5)}</span></label>`).join('')
$('shear').textContent=src?L('Detener el adelanto','Stop the preview'):L('Escuchar 30 segundos de esta versión','Hear 30 seconds of this version');$('shear').hidden=!s.bars
let own=owned(s),go=$('paygo');go.disabled=!s.bars||!own&&!SALE;go.textContent=own?L('Ya es tuya: volver a mi canción','It’s already yours: back to my song'):L('Comprar esta canción','Buy this song')+' · '+PRICE
if(!own&&!SALE)say(L('Versión de revisión: el pago todavía no está conectado.','Review version: payment isn’t connected yet.'))}
B.onchange=async e=>{if(e.target.name==='slen'){await longOne(+e.target.value);paint()}}
$('shear').onclick=async()=>{await toggle();paint()};buySong.paint=()=>{if(D.open&&$('ssum'))paint()}
$('other').onclick=()=>{D.close();$('birth').open=true;$('tune').open=true;$('form').scrollIntoView({behavior:'smooth'})}
$('paygo').onclick=()=>{if(owned(song)){D.close();$('gift').scrollIntoView({block:'center'});return}checkout()}
$('codeform').onsubmit=async e=>{e.preventDefault();if(await redeem(v('lmail'),v('lkey')))unlock();else say(L('Esa clave no corresponde a este correo. Cópiala otra vez completa.','That key doesn’t match this e-mail. Copy it again, whole.'))}
paint();if(!D.open)D.showModal();if(!song.bars)longOne(64).then(paint).catch(e=>{console.error(e);say(L('No se pudo preparar. Cierra otras apps e inténtalo de nuevo.','Could not prepare it. Close other apps and try again.'))})}
/* el formulario sale directo a la tienda; el precio lo pone el servidor */
function checkout(){
let d=songCode(song),x=mixCode(song);try{sessionStorage.setItem('ns_pend',JSON.stringify({d,x,at:Date.now()}))}catch{}
let f=document.createElement('form');f.method='post';f.action=SHOP+'/song/buy';f.hidden=true;for(let [k,val] of Object.entries({d,x,l:EN?'en':'es'})){let i=document.createElement('input');i.name=k;i.value=val;f.append(i)}document.body.append(f);f.submit();f.remove()}
/* vuelta de la tienda (#s=), cancelación (?volver=1) o apertura normal */
async function arrive(){
let m=/^#s=([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(location.hash),pend=null;try{pend=JSON.parse(sessionStorage.getItem('ns_pend'))}catch{}
if(m){history.replaceState(null,'',location.pathname);let ok=await openSong(m[1],m[2],m[3]);if(ok){try{sessionStorage.removeItem('ns_pend')}catch{}$('saved').textContent=L('Tu canción está lista. Descárgala o regálala.','Your song is ready. Download it or give it away.');document.body.classList.add('bought');$('look').open=true;return true}
$('saved').textContent=L('Ese enlace no se pudo abrir. Usa «Recuperar mis canciones» o escríbenos; no pagues otra vez.','That link could not be opened. Use “Recover my songs” or write to us; don’t pay again.');return false}
if(pend&&Date.now()-pend.at<72e5&&PARAM.get('volver')==='1'){history.replaceState(null,'',location.pathname);if(await openSong(pend.d,pend.x)){$('saved').textContent=L('No se hizo ningún cargo. Aquí sigue tu canción.','Nothing was charged. Your song is still here.');return true}}
if(pend&&Date.now()-pend.at>72e5)try{sessionStorage.removeItem('ns_pend')}catch{}
return false}

/* ── invitación: una persona manda su carta y la otra completa la suya en su teléfono ── */
let invited=null
const inviteLink=name=>HOME+'#i='+b64(Uint8Array.from([1,EN?1:0,...chartBytes(song.c),...new TextEncoder().encode(name.slice(0,24))]))
function readInvite(t){try{let u=un64(t);if(u[0]!==1||u.length<67||u.length>170)return null;return {en:!!u[1],c:chartFrom(u,2),name:new TextDecoder().decode(u.slice(67)).slice(0,24)}}catch{return null}}
$('invite').onclick=()=>{if(!song||working)return;$('iname').value=song.who?.[0]?.name||'';$('idone').hidden=true;$('isay').textContent='';$('invitebox').showModal()}
$('inviteform').addEventListener('input',()=>{$('idone').hidden=true})
$('inviteform').addEventListener('submit',async e=>{e.preventDefault();let url=inviteLink(v('iname').trim());$('ilink').value=url;$('idone').hidden=false;await pass(L('Ya escuché mi carta. ¿Hacemos un dúo?','I’ve heard my chart. Shall we make a duet?'),url,'ilink','isay')})
$('icopy').onclick=()=>copyFrom('ilink','isay')
async function pass(text,url,box,say){if(IOS)return nat('sharetext',{text,url});if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{await navigator.share({text,url})}catch{}else await copyFrom(box,say)}
async function copyFrom(box,say){try{await navigator.clipboard.writeText(v(box));$(say).textContent=L('Enlace copiado. Pégalo donde quieras.','Link copied. Paste it anywhere.')}catch{$(box).select();$(say).textContent=L('Copia el enlace del recuadro.','Copy the link from the box.')}}
