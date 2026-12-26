const $=id=>document.getElementById(id),v=id=>$(id).value
const IOS=window.webkit?.messageHandlers?.natal,nat=(op,o={})=>IOS.postMessage({op,...o})
let EN=!/^es/i.test(navigator.language||'es')
const L=(es,en)=>EN?en:es,mem={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,x)=>{try{localStorage.setItem(k,x)}catch{}},del:k=>{try{localStorage.removeItem(k)}catch{}}}
const names=()=>L('Sol Luna Mercurio Venus Marte Júpiter Saturno Urano Neptuno Plutón','Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto').split(' ')
const signNames=()=>L('Aries Tauro Géminis Cáncer Leo Virgo Libra Escorpio Sagitario Capricornio Acuario Piscis','Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces').split(' ')
const notes=()=>L('Do,Do sostenido,Re,Mi bemol,Mi,Fa,Fa sostenido,Sol,La bemol,La,Si bemol,Si','C,C sharp,D,E flat,E,F,F sharp,G,A flat,A,B flat,B').split(',')
const modes=()=>L('lidio,dórico,mixolidio,menor','Lydian,Dorian,Mixolydian,minor').split(',')
const elements=()=>L('fuego,tierra,aire,agua','fire,earth,air,water').split(',')
const roles=()=>L('melodía,pad,arpegio,acorde,bombo,eco,hi-hat,caja,textura,bajo,segunda melodía','melody,pad,arpeggio,chord,kick,echo,hi-hat,snare,texture,bass,second melody').split(',')
const timbres=()=>L('un pulso brillante,un piano eléctrico,una flauta sintética,una campana','a bright pulse,an electric piano,a synth flute,a bell').split(',')
const styleName=i=>EN&&STYLES[i].e||STYLES[i].n
const keyName=s=>notes()[s.root]+' '+modes()[s.mode]
const degree=x=>signNames()[Math.floor(x/30)]+' '+(Math.floor(x%30*100)/100).toFixed(2)+'°'
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const cap=s=>s[0].toUpperCase()+s.slice(1),pct=x=>Math.round(x*100)+(EN?'%':' %')
const clock=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let song,example=true,gift=null,applied='',ctx,src=null,start=0,pos=0,working=false,busy=false,sel=-1,FULL=false,price='',storeOK=true

/* ── voces: qué hace de verdad cada cuerpo en el código ── */
function voices(s){return s.on??=Array.from({length:11},(_,i)=>s.events.some(e=>e.i===i))}
function rows(s){return [...s.p.map((x,i)=>i),...(s.p2?[10]:[]),11]}
const rowDeg=(s,i)=>i<10?degree(s.p[i]):i===10?degree(s.p2[0]):s.asc===null?L('sin hora','no time'):degree(s.asc)
const rowName=(s,i)=>i<10?names()[i]+' · '+cap(roles()[i]):i===10?L('Sol de la carta 2 · Segunda melodía','Sun of chart 2 · Second melody'):L('Ascendente · Entrada','Ascendant · Opening')
function explain(s,i){
let sg=x=>Math.floor(x/30),pk=(x,n)=>Math.floor((x%30)/30*n)%n,p=s.p[i],E=elements(),rom=d=>['I','II','III','IV','V','VI','VII'][d]
if(i===11){let k=[L('de golpe, con ritmo, bajo y armonía','straight in, with rhythm, bass and harmony'),L('por capas: primero la atmósfera y el arpegio','in layers: atmosphere and arpeggio first'),L('con la melodía sola sobre el pad','with the melody alone over the pad')][s.entry]
return s.asc===null?L('Sin hora de nacimiento no hay ascendente. La pieza entra '+k+'.','Without a birth time there is no ascendant. The piece starts '+k+'.'):L(`Decide cómo empieza la pieza: con ${signNames()[sg(s.asc)]} entra ${k}.`,`Decides how the piece begins: with ${signNames()[sg(s.asc)]} it starts ${k}.`)}
if(i===10)return L(`Canta la segunda voz, a la derecha. Contesta a la primera y al final tocan juntas.`,`Sings the second voice, on the right. It answers the first one and they end up playing together.`)
let voz=s.style===5?L('una caja de música','a music box'):timbres()[s.el],silent=!voices(s)[i],mute=s.mix[mixOf[i]]===0,md=s.p2?s.p2[1]:s.p[1]
let hit=[0,4,8,12].map(j=>Math.cos(p*rad+j)),beat=hit.indexOf(Math.max(...hit))+1
let t=[
()=>L(`Fija la tónica: ${signNames()[s.root]} es ${notes()[s.root]}. Canta la melodía${s.p2?' de la izquierda':''} con ${voz}${s.style===5?'':', por ser signo de '+E[s.el]}.`,`Sets the root note: ${signNames()[s.root]} is ${notes()[s.root]}. It sings the ${s.p2?'left-hand ':''}melody with ${voz}${s.style===5?'':', because it is a '+E[s.el]+' sign'}.`),
()=>L(`Toca el pad. ${s.p2?'En dúo, el modo lo decide la Luna de la carta 2':'También decide el modo'}: signo de ${E[s.mode]}, ${modes()[s.mode]}.`,`Plays the pad. ${s.p2?'In a duet, the mode comes from the Moon of chart 2':'It also chooses the mode'}: ${E[s.mode]} sign, ${modes()[s.mode]}.`),
()=>L(`Elige el dibujo del arpegio, el ${(sg(p)+pk(p,8))%8+1} de 8, y el ritmo de la melodía.`,`Picks the shape of the arpeggio, number ${(sg(p)+pk(p,8))%8+1} of 8, and the rhythm of the melody.`),
()=>L(`Elige los acordes: ${s.prog[0].map(rom).join(', ')}.${s.p2?' En la segunda parte mandan los de Venus de la carta 2: '+s.prog[1].map(rom).join(', ')+'.':''}`,`Chooses the chords: ${s.prog[0].map(rom).join(', ')}.${s.p2?' In the second part, Venus of chart 2 takes over: '+s.prog[1].map(rom).join(', ')+'.':''}`),
()=>L(`Elige el patrón del bombo y afina el golpe. El acento más fuerte cae cerca del tiempo ${beat}.`,`Picks the kick pattern and tunes the drum. The strongest accent falls around beat ${beat}.`),
()=>L(`Repite las notas largas de la melodía${p>180?', una octava arriba':''}, al ${pct((.16+p/3000)/.6)} de su volumen.`,`Repeats the long notes of the melody${p>180?', one octave up':''}, at ${pct((.16+p/3000)/.6)} of its volume.`),
()=>L(`Regula los hi-hats extra: ${pct(s.style===1?.08+p/900:(.08+p/900)*.7)} de probabilidad en cada hueco.`,`Sets the extra hi-hats: a ${pct(s.style===1?.08+p/900:(.08+p/900)*.7)} chance in each gap.`),
()=>L('Mueve la fuerza del golpe en los tiempos 2 y 4, compás a compás.','Shifts the strength of the hit on beats 2 and 4, bar by bar.'),
()=>L(`Elige la nota larga que flota arriba: la ${['fundamental','tercera','quinta'][Math.floor(p/10)%3]} de cada acorde.`,`Picks the long note floating on top: the ${['root','third','fifth'][Math.floor(p/10)%3]} of each chord.`),
()=>s.style===2||s.style===5?L('Toca notas largas sobre la base de cada acorde.','Plays long notes on the root of each chord.'):L(`Con Marte, elige el patrón del bajo. Cada nota de paso tiene ${pct(Math.min(1,.6+p/1000))} de probabilidad.`,`Together with Mars, picks the bass pattern. Each passing note has a ${pct(Math.min(1,.6+p/1000))} chance.`)
][i]()
if(silent)t+=' '+(mute?L('En silencio: su volumen está en cero en la mezcla.','Silent: its mix level is at zero.'):i===5&&s.p2?L('En dúo descansa: su lugar lo toma la segunda melodía.','In a duet it rests: the second melody takes its place.'):L('En silencio en este estilo.','Silent in this style.'))
return t}
function select(i){
sel=sel===i?-1:i
document.querySelectorAll('#tracks button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.i===sel))
document.querySelectorAll('#pins button').forEach((b,k)=>b.setAttribute('aria-pressed',k===sel))
let c=$('callout');c.hidden=sel<0
if(sel>=0){$('legend').open=true;c.innerHTML='<b></b><span></span>';c.firstChild.textContent=(sel<10?String(sel+1).padStart(2,'0')+' ':'')+rowName(song,sel)+' · '+rowDeg(song,sel);c.lastChild.textContent=explain(song,sel)}
paintChart();frame()}

/* ── ciudades ── */
const alias={'ciudad de mexico':'Mexico City',cdmx:'Mexico City',df:'Mexico City','nueva york':'New York',londres:'London',moscu:'Moscow',tokio:'Tokyo',pekin:'Beijing',roma:'Rome',milan:'Milan',florencia:'Florence',venecia:'Venice',napoles:'Naples',turin:'Turin',lisboa:'Lisbon',bruselas:'Brussels',viena:'Vienna',colonia:'Cologne',ginebra:'Geneva',estocolmo:'Stockholm',copenhague:'Copenhagen',varsovia:'Warsaw',praga:'Prague',atenas:'Athens','el cairo':'Cairo',estambul:'Istanbul',jerusalen:'Jerusalem','la habana':'Havana','nueva orleans':'New Orleans',filadelfia:'Philadelphia','sao paulo':'Sao Paulo',sevilla:'Seville',seul:'Seoul',bucarest:'Bucharest',belgrado:'Belgrade','los angeles':'Los Angeles','ciudad de guatemala':'Guatemala','ciudad de panama':'Panama City',marsella:'Marseille',burdeos:'Bordeaux',hamburgo:'Hamburg',argel:'Algiers',tunez:'Tunis','nueva delhi':'New Delhi',singapur:'Singapore',sidney:'Sydney'}
const cities=PLACES.c.map(([n,cc,rg,tz,lat,lon])=>({n,cc,rg:PLACES.rg[rg],tz:PLACES.tz[tz],lat,lon,k:norm(n)}))
let regions;const country=cc=>{try{regions??={};let l=EN?'en':'es-MX';return (regions[l]??=new Intl.DisplayNames(l,{type:'region'})).of(cc)}catch{return cc}}
const place=c=>[c.rg,country(c.cc)].filter(Boolean).join(', ')
function find(q){
q=norm(q);if(!q)return []
let q2=norm(alias[q]||Object.entries(alias).find(([k])=>q.length>3&&k.startsWith(q))?.[1]||q),a=[],b=[],d=[],parts=q.split(',').map(x=>x.trim())
for(let c of cities){
if(c.k===q||c.k===q2)a.push(c)
else if(c.k.startsWith(q)||c.k.startsWith(q2))b.push(c)
else if(q.length>2&&c.k.includes(' '+q)||parts[1]&&c.k.startsWith(parts[0])&&norm(place(c)).includes(parts[1]))d.push(c)}
return [...a,...b,...d].slice(0,20)}
class Fail extends Error{constructor(id,msg){super(msg);this.id=id}}
const sign=h=>{let m=Math.round(Math.abs(h)*60);return 'UTC'+(h<0?'−':'+')+Math.floor(m/60)+(m%60?':'+String(m%60).padStart(2,'0'):'')}

/* ── una persona: fecha, hora, ciudad y ajustes finos ── */
function Person(box,k){
let id=x=>x+k,q=x=>$(id(x)),hits=[],hot=-1,auto=false
box.innerHTML=`<h3 ${k?'':'hidden'}><i></i><span data-en="${k?'Chart 2':'Chart 1'}">${k?'Carta 2':'Carta 1'}</span></h3>
<div class="two"><div><label for="${id('date')}" data-en="Date of birth">Fecha de nacimiento</label><input type="date" id="${id('date')}" min="1900-01-01" max="2100-12-31"></div>
<div><label for="${id('time')}" data-en="Local time">Hora local</label><input type="time" id="${id('time')}" value="12:00"></div></div>
<label class="check"><input type="checkbox" id="${id('nohour')}"><span data-en="I don’t know the time">No sé la hora</span></label>
<label for="${id('city')}" data-en="City of birth">Ciudad de nacimiento</label>
<div class="combo"><input id="${id('city')}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id('matches')}" spellcheck="false" placeholder="Escribe tu ciudad" data-en-placeholder="Type your city"><div id="${id('matches')}" class="matches" role="listbox" aria-label="Ciudades" data-en-aria-label="Cities" hidden></div></div>
<p id="${id('zone')}" class="readout" aria-live="polite"></p><div id="${id('twice')}" class="twice" hidden></div>
<details class="geo" id="${id('geo')}"><summary data-en="Set coordinates and time zone by hand">Ajustar coordenadas y zona a mano</summary>
<div class="two"><div><label for="${id('lat')}" data-en="Latitude">Latitud</label><input id="${id('lat')}" type="number" step="any" min="-90" max="90" inputmode="text"></div><div><label for="${id('lon')}" data-en="Longitude">Longitud</label><input id="${id('lon')}" type="number" step="any" min="-180" max="180" inputmode="text"></div></div>
<div class="two"><div><label for="${id('tz')}" data-en="IANA time zone">Zona horaria IANA</label><input id="${id('tz')}" spellcheck="false" autocapitalize="off" placeholder="America/Merida"></div><div><label for="${id('offset')}" data-en="UTC offset (hours)">Desfase UTC (horas)</label><input id="${id('offset')}" type="number" step="any" min="-14" max="14" inputmode="text" placeholder="Automático" data-en-placeholder="Automatic"></div></div>
<p class="hint" data-en="South and west are negative. The offset accepts fractions: 5.75 is UTC+5:45.">Sur y oeste van con signo negativo. El desfase admite fracciones: 5.75 es UTC+5:45.</p></details>`
let m=q('matches'),c=q('city')
let close=()=>{hits=[];hot=-1;m.hidden=true;m.replaceChildren();c.setAttribute('aria-expanded',false);c.removeAttribute('aria-activedescendant')}
let choose=x=>{c.value=x.n+(x.rg?', '+x.rg:'')+', '+country(x.cc);q('tz').value=x.tz;q('lat').value=x.lat;q('lon').value=x.lon;q('offset').value='';auto=false;c.removeAttribute('aria-invalid');close();changed()}
let mark=i=>{hot=i;[...m.children].forEach((e,j)=>{e.setAttribute('aria-selected',j===i);if(j===i){e.scrollIntoView({block:'nearest'});c.setAttribute('aria-activedescendant',e.id)}})}
c.addEventListener('input',()=>{
for(let x of ['lat','lon','tz','offset'])q(x).value='';auto=false
let t=c.value;hits=find(t);hot=-1;m.replaceChildren();if(!t.trim()){close();return}
let row=(a,b,fn)=>{let d=document.createElement('div'),s=document.createElement('small');d.textContent=a;s.textContent=b;d.append(s);d.onpointerdown=e=>e.preventDefault();d.onclick=fn;m.append(d);return d}
hits.forEach((x,i)=>{let d=row(x.n,place(x)+' · '+x.lat.toFixed(2)+'°, '+x.lon.toFixed(2)+'°',()=>choose(x));d.id=id('o')+i;d.setAttribute('role','option')})
if(!hits.length)row(L('No está en la lista.','Not on the list.'),L('Prueba con una ciudad cercana o ajusta coordenadas y zona a mano.','Try a nearby city, or set coordinates and time zone by hand.'),()=>{close();q('geo').open=true;q('lat').focus()})
m.hidden=false;c.setAttribute('aria-expanded',true)})
c.addEventListener('focus',()=>c.select());c.addEventListener('blur',()=>setTimeout(close,150))
c.addEventListener('keydown',e=>{
if(e.key==='Escape'){close();return}if(!hits.length)return
if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();mark(mod(hot+(e.key==='ArrowDown'?1:hot<0?0:-1),hits.length))}
else if(e.key==='Enter'){e.preventDefault();choose(hits[Math.max(0,hot)])}})
box.addEventListener('input',e=>{let x=e.target.id;if([id('date'),id('time'),id('tz'),id('lat'),id('lon')].includes(x)&&auto){q('offset').value='';auto=false}
if(x===id('offset'))auto=false;if(x===id('nohour'))q('time').disabled=q('nohour').checked})
let when=()=>{
let date=q('date').value,no=q('nohour').checked,time=no?'12:00':q('time').value.slice(0,5),F=(x,t)=>new Fail(id(x),(k?L('Carta 2: ','Chart 2: '):'')+t)
if(!date||date<'1900'||date>'2101')throw F('date',L('Escribe una fecha válida entre 1900 y 2100.','Enter a valid date between 1900 and 2100.'))
if(!time)throw F('time',L('Escribe la hora local o marca «No sé la hora».','Enter the local time or tick “I don’t know the time”.'))
let d=+date.split('-')[2],wall=Date.parse(date+'T'+time+':00Z');if(new Date(wall).getUTCDate()!==d)throw F('date',L('Esa fecha no existe en el calendario.','That date does not exist.'))
if(q('lat').value===''||q('lon').value==='')throw F(c.value&&!q('geo').open?'city':q('geo').open?'lat':'city',c.value.trim()?L('Elige la ciudad en la lista para confirmarla, o ajusta coordenadas y zona a mano.','Pick the city from the list to confirm it, or set coordinates and time zone by hand.'):L('Escribe la ciudad de nacimiento y elígela en la lista.','Type the city of birth and pick it from the list.'))
let lat=+q('lat').value,lon=+q('lon').value
if(!(Math.abs(lat)<=90))throw F('lat',L('La latitud va de −90 a 90.','Latitude goes from −90 to 90.'))
if(!(Math.abs(lon)<=180))throw F('lon',L('La longitud va de −180 a 180.','Longitude goes from −180 to 180.'))
let tz=q('tz').value.trim(),off=q('offset').value,list=null
if(q('offset').validity.badInput||off!==''&&!(Math.abs(+off)<=14))throw F('offset',L('El desfase UTC va de −14 a 14 horas. Ejemplo: −6 o 5.75.','The UTC offset goes from −14 to 14 hours. Example: −6 or 5.75.'))
if(tz)try{list=instants(date,time,tz)}catch{if(off==='')throw F('tz',L('No reconozco esa zona horaria. Usa un nombre IANA, como America/Merida.','Unknown time zone. Use an IANA name, such as America/Merida.'))}
let ok=x=>({d:new Date(x),list,wall,lat,lon,timed:!no})
if(off!=='')return ok(wall-off*3600000)
if(!tz)throw F('tz',L('Falta la zona horaria o el desfase UTC.','The time zone or the UTC offset is missing.'))
if(!list.length)throw F('time',L('Esa hora no existió ahí: el reloj se adelantó por cambio de horario. Revisa la hora o escribe el desfase UTC.','That time never happened there: the clock jumped forward. Check the time or enter the UTC offset.'))
if(list.length>1)throw Object.assign(F('time',L('Esa hora ocurrió dos veces: el reloj se atrasó por cambio de horario. Elige cuál fue.','That time happened twice: the clock went back. Choose which one it was.')),{list,wall})
return ok(list[0])}
let preview=()=>{
let z=q('zone'),t=q('twice'),list,wall
try{let w=when();({list,wall}=w);z.textContent=w.d.toISOString().slice(0,16).replace('T',' ')+' UTC · '+sign((w.wall-w.d)/3600000)+(w.timed?'':L(' · mediodía, sin ascendente',' · noon, no ascendant'))}
catch(e){({list,wall}=e);z.textContent=[id('city'),id('time')].includes(e.id)&&(c.value||e.list)?e.message:''}
t.hidden=!(list?.length>1);t.replaceChildren()
if(!t.hidden)list.forEach((x,i)=>{let h=(wall-x)/3600000,b=document.createElement('button');b.type='button';b.textContent=L(i?'La segunda vez':'La primera vez',i?'The second time':'The first time')+' ('+sign(h)+')';b.setAttribute('aria-pressed',q('offset').value!==''&&+q('offset').value===h);b.onclick=()=>{q('offset').value=h;auto=true;changed();$('msg').textContent='';t.children[i]?.focus()};t.append(b)})
let d=q('date').value?new Date(q('date').value+'T12:00Z').toLocaleDateString(L('es-MX','en-US'),{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'—'
return [c.value.trim().split(',')[0]||'—',d,q('nohour').checked?'':q('time').value].filter(Boolean).join(' · ')}
return {when,preview,choose,open:()=>q('geo').open=true,empty:()=>!q('date').value&&!c.value.trim(),clear:()=>{for(let x of ['date','city','lat','lon','tz','offset'])q(x).value='';q('time').value='12:00';q('zone').textContent='';q('nohour').checked=false;q('time').disabled=false;box.querySelectorAll('details').forEach(d=>d.open=false)},day:()=>{let x=q('date').value;return x?new Date(x+'T12:00Z').toLocaleDateString(L('es-MX','en-US'),{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).replace(/\./g,'').replace(/ de /g,' '):''},snap:()=>['date','time','lat','lon','tz','offset','city'].map(x=>q(x).value).concat(q('nohour').checked)}}
let who0=()=>[{name:'',date:''},{name:'',date:''}]
const PA=Person($('pa'),''),PB=Person($('pb'),'b')

/* ── formulario ── */
const checked=n=>+document.querySelector('[name='+n+']:checked').value,isDuo=()=>checked('duo')===1
const snap=()=>JSON.stringify([PA.snap(),isDuo()?PB.snap():0,...['speed','m0','m1','m2','m3'].map(v),checked('style'),checked('bars')])
const padlock='<svg class="lock" aria-hidden="true"><use href="#i-lock"/></svg>'
let touched=false
$('style').innerHTML=STYLES.map((s,i)=>`<label><input type="radio" name="style" value="${i}" ${i?'':'checked'}><span></span></label>`).join('')
$('mix').innerHTML=[0,1,2,3].map(i=>`<div class="sl"><label for="m${i}"></label><input id="m${i}" type="range" min="0" max="100" value="80"><output for="m${i}"></output></div>`).join('')
function changed(){
$('speed').style.setProperty('--v',(v('speed')-60)/.9+'%');$('bpm').textContent=v('speed')+' BPM'
for(let i=0;i<4;i++){$('m'+i).style.setProperty('--v',v('m'+i)+'%');$('m'+i).nextSibling.textContent=pct(v('m'+i)/100)}
document.querySelectorAll('#bars span').forEach((e,i)=>{if(i){let n=[0,32,64][i];e.innerHTML='<span></span>';e.firstChild.outerHTML=n+' '+L('compases','bars');let s=document.createElement('small');s.textContent=clock(Math.round(n*240/v('speed')+3.5));e.append(s);if(!FULL)IOS?e.insertAdjacentHTML('beforeend',padlock):s.textContent+=L(' · adelanto',' · preview')}})
let duo=isDuo();$('form').classList.toggle('duo',duo&&!invited);$('pb').hidden=$('duohint').hidden=!duo;$('pa').querySelector('h3').hidden=!duo;$('pa').hidden=!!invited
let d=applied&&snap()!==applied;$('dirty').hidden=!d||working;touched=touched||d
if(!working)$('generate').lastChild.textContent=d&&!example?L('Actualizar mi pieza','Update my piece'):L('Generar mi pieza','Generate my piece')
let a=PA.preview(),b=PB.preview();$('birthsum').textContent=!invited&&PA.empty()||duo&&PB.empty()?L('Fecha, hora y ciudad','Date, time and city'):invited?L('Carta de ','Chart from ')+(invited.name||L('quien te invitó','who invited you'))+' + '+b:(duo?a.split(' · ').slice(0,2).join(' · ')+' + '+b.split(' · ').slice(0,2).join(' · '):a)
let ex=$('mp4s');ex.textContent=FULL||song?.bars&&owned(song)?L('30 segundos para historias y reels.','30 seconds for stories and reels.'):L('15 segundos para historias y reels.','15 seconds for stories and reels.')
for(let x of ['wav','mid']){$(x).querySelector('.lock')?.remove();if(!(FULL||x==='wav'&&song?.bars&&owned(song)))$(x).insertAdjacentHTML('beforeend',padlock)}
$('offer').hidden=FULL;$('offerbtn').textContent=L('Desbloquear','Unlock')+(price?' · '+price:'');offer()}
$('form').addEventListener('input',e=>{
if(e.target.name==='duo')setStep(1)
if(e.target.name==='bars'&&IOS&&!FULL&&+e.target.value){document.querySelector('[name=bars][value="0"]').checked=true;changed();buy('bars');return}
if(e.target.name==='style')$('speed').value=STYLES[checked('style')].bpm
e.target.removeAttribute('aria-invalid');$('msg').textContent='';changed()})
addEventListener('focusin',e=>document.body.classList.toggle('typing',matchMedia('(pointer:coarse)').matches&&e.target.matches('textarea,input:not([type=range],[type=radio],[type=checkbox])')))
addEventListener('focusout',()=>document.body.classList.remove('typing'))

/* ── generar ── */
async function compose(q,show){let s=score(q);await renderAudio(s,show);return s}
function adopt(s,given){halt();song=s;pos=0;sel=-1;adoptBank(s,given);describe();paintStudio();if(need().length||bank.motor!=='natal')apply()}
let step=1;const setStep=n=>{step=n;$('form').classList.toggle('st2',n===2)}
$('next').onclick=()=>{$('msg').textContent='';try{PA.when()}catch(e){return failed(e)}setStep(2);$('dateb').focus();$('birth').scrollIntoView({block:'start'})};$('back').onclick=()=>{setStep(1);$('date').focus()}
async function generate(first,sample){
if(working||busy)return
let q;$('msg').textContent='';document.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'))
try{let ch=P=>{let w=P.when();return chartOf(w.d,w.lat,w.lon,w.timed)},eg=sample&&PA.empty();q={c:eg?song.c:invited?invited.c:ch(PA),c2:eg?song.c2:isDuo()?ch(PB):null,style:checked('style'),tempo:+v('speed'),bars:FULL||!IOS?checked('bars'):0,mix:[0,1,2,3].map(i=>+v('m'+i)),title:''}}
catch(e){return failed(e)}
halt();working=true;let shot=snap();$('form').inert=true;$('dirty').hidden=true;lock(true);if(!first)wake().catch(()=>{})
let btn=$('generate'),show=p=>{btn.style.setProperty('--p',p);btn.lastChild.textContent=L('Componiendo ','Composing ')+pct(p)}
show(0)
try{await new Promise(r=>setTimeout(r,20));let s=await compose(q,show),was=example;applied=shot;example=!!first||!!sample&&was;touched=!example;s.who=example?who0():[{name:invited?invited.name:song?.who?.[0]?.name||'',date:invited?'':PA.day()},{name:song?.who?.[1]?.name||'',date:isDuo()?PB.day():''}];adopt(s);if(!example)fillLook()
if(!first){$('saved').textContent='';if(innerWidth<1000){$('birth').open=false;document.querySelector('.stage').scrollIntoView({block:'start',behavior:'smooth'})}if(IOS)nat('tap')}
}catch(e){console.error(e);failed(e)}
working=false;$('form').inert=false;btn.style.setProperty('--p',0);lock(false);changed()}
const lock=x=>{for(let i of ['play','stop','gift','mp4','png','wav','mid','generate'])$(i).disabled=x||i!=='generate'&&!song}
function failed(e){
let el=e.id&&$(e.id);if(el){$('birth').open=true;if($('form').classList.contains('duo'))setStep(/b$/.test(e.id)?2:1);if(/^(lat|lon|tz|offset)/.test(e.id))el.closest('details').open=true;el.setAttribute('aria-invalid',true);el.focus()}
$('msg').textContent=(e.id?e.message:L('No se pudo componer la pieza. Prueba con menos compases o cierra otras apps.','The piece could not be composed. Try fewer bars or close other apps.'))+(song?' '+L('Sigue disponible la anterior: ','Still available: ')+'«'+titleOf(song)+'».':'')}
const nameOf=k=>v(k?'nb':'na').trim(),titleOf=s=>s!==song||example?s.title||(s.p2?L('Nuestra órbita','Our orbit'):L('Mi órbita','My orbit')):v('title').trim()||s.title||(s.p2&&nameOf(0)&&nameOf(1)?nameOf(0)+' & '+nameOf(1):!s.p2&&nameOf(0))||(s.p2?L('Nuestra órbita','Our orbit'):L('Mi órbita','My orbit')),look=()=>example?{}:{names:[nameOf(0),nameOf(1)],dates:$('sdates').checked?[v('da').trim(),v('db').trim()]:[],ours:v('ours').trim()},view=()=>({...song,title:titleOf(song),look:look()})
/* panel de nombres y video: cambia la tarjeta, nunca la música */
function fillLook(){let w=song.who;for(let [a,b] of [['da',w[0].date],['db',w[1].date]])$(a).value=b;if(w[0].name)$('na').value=w[0].name;if(!v('nb')&&w[1].name)$('nb').value=w[1].name;mini()}
let kit=null,miniT=0
function mini(){if(!song||!$('look').open)return;clearTimeout(miniT);miniT=setTimeout(()=>{let s=view(),c=$('mini'),q=mini.c??=document.createElement('canvas'),r=q.getContext('2d');q.width=1080;q.height=1920;if(kit?.s!==song||kit.en!==EN)kit={s:song,en:EN,k:storyKit(s)}
let at=song.plan[0][1]*4*song.beat+(song.p2?9:4);storyFrame(r,s,...kit.k,at,at-5,15);c.getContext('2d').drawImage(q,0,0,540,960)},120)}
$('look').ontoggle=mini
$('look').addEventListener('input',()=>{let d=$('sdates').checked;$('ddw').hidden=$('dwarn').hidden=!d;if(song?.who){song.who[0].name=nameOf(0);song.who[1].name=nameOf(1)}let own=!example&&OWN.get(songCode(song));if(own){own.t=titleOf(song);keepSongs()}head();mini();changed()})
$('mp4b').onclick=()=>$('mp4').click()
function head(){let n=$('name'),a=nameOf(0),b=nameOf(1);n.replaceChildren();if(song.p2&&!example&&!v('title').trim()&&!song.title&&a&&b)[[a,'ca'],['& ',''],[b,'cb']].forEach(([t,k],i)=>{let e=document.createElement('span');e.className=k;e.textContent=t+(i===0?' ':'');n.append(e)});else n.textContent=titleOf(song);$('nbw').hidden=$('dbw').hidden=!song.p2}
$('form').addEventListener('submit',e=>{e.preventDefault();generate()})
function describe(){
if(!song)return
head();$('badge').hidden=!example;$('badge').textContent=song.p2?L('Ejemplo de dúo','Duet example'):L('Ejemplo: Mérida, 1 ene 2000, 12:00','Example: Mérida, Jan 1, 2000, 12:00')
$('facts').textContent=[keyName(song),song.tempo+' BPM',styleName(song.style),...(song.p2?[L('Dúo','Duet')]:[]),clock(song.len)].join(' · ')
$('keyline').textContent=keyName(song)+' · '+song.tempo
$('art').setAttribute('aria-label',L('Carta natal: ','Birth chart: ')+song.p.map((x,i)=>names()[i]+' '+degree(x)).join(', '))
let on=voices(song);$('tracks').replaceChildren(...rows(song).map(i=>{
let li=document.createElement('li'),b=document.createElement('button');b.type='button';b.dataset.i=i;b.className=i===11||on[i]?'':'off';b.setAttribute('aria-pressed',i===sel)
b.innerHTML='<span class="num"></span><b></b><span class="deg"></span><p></p>';let [n,t,d,p]=b.children
n.textContent=i<10?String(i+1).padStart(2,'0'):i===10?'II':'AS';t.textContent=rowName(song,i);d.textContent=rowDeg(song,i);p.textContent=explain(song,i)
b.onclick=()=>select(i);li.append(b);return li}))
$('callout').hidden=true;$('wave').setAttribute('aria-valuemax',Math.round(song.len));resize()}

/* ── dibujo en pantalla ── */
let lay,scale=1,platterC=document.createElement('canvas'),chartC=document.createElement('canvas'),still=matchMedia('(prefers-reduced-motion:reduce)')
function space(c){let r=c.getContext('2d');r.setTransform(1,0,0,1,0,0);r.clearRect(0,0,c.width,c.height);r.translate(c.width/2,c.height/2);r.scale(c.width/2/HALF,c.width/2/HALF);return r}
function paintChart(){if(song)chart(space(chartC),song,lay,sel)}
function resize(){
if(!song)return
let w=$('platter').clientWidth;if(!w)return
let px=Math.min(1500,Math.round(w*Math.min(3,devicePixelRatio||1)));for(let c of [$('art'),platterC,chartC])if(c.width!==px)c.width=c.height=px
scale=w/2/HALF;lay=layout(song,scale);platter(space(platterC),song);paintChart()
let box=$('pins');if(!box.children.length)for(let i=0;i<10;i++){let b=document.createElement('button');b.type='button';b.onclick=()=>select(i);box.append(b)}
;[...box.children].forEach((b,i)=>{let [x,y]=polar(lay.spots[i]*rad,lay.R);b.style.left=50+x/HALF*50+'%';b.style.top=50+y/HALF*50+'%';b.setAttribute('aria-pressed',i===sel);b.setAttribute('aria-label',names()[i]+', '+degree(song.p[i])+', '+roles()[i])})
let wv=$('wave'),d=Math.min(3,devicePixelRatio||1);wv.width=Math.round(wv.clientWidth*d);wv.height=Math.round(wv.clientHeight*d);frame()}
new ResizeObserver(()=>resize()).observe($('platter'));addEventListener('resize',()=>resize())
const now=()=>src?Math.max(0,Math.min(song.len,ctx.currentTime-start)):pos
let raf=0,last=0
function frame(){
cancelAnimationFrame(raf);if(!song||!lay)return
let [lo,hi]=span(song);if(src&&ctx.currentTime-start>=hi){let cut=hi<song.len-.1;halt();if(cut){$('saved').textContent=L('Hasta aquí llega el adelanto. La canción completa dura ','That’s the end of the preview. The full song is ')+clock(song.len)+'.';buySong.paint?.()}return}
let x=now(),live=src||x>0,r=space($('art'))
r.save();if(!still.matches)r.rotate(x*T/18);r.drawImage(platterC,-HALF,-HALF,2*HALF,2*HALF);r.restore()
groove(r,song,live?x/song.len:null);r.drawImage(chartC,-HALF,-HALF,2*HALF,2*HALF);if(src&&(bank.motor==='natal'||bank.motor==='hybrid'))pulses(r,song,lay,x,still.matches)
if(src&&$('studio').open)beatView()
let c=$('wave'),w=c.getContext('2d'),d=c.width/c.clientWidth||1,n=Math.max(24,Math.floor(c.clientWidth/4)),bw=c.width/n;w.clearRect(0,0,c.width,c.height)
for(let k=0;k<n;k++){let a=Math.floor(k*song.peaks.length/n),b=Math.max(a+1,Math.floor((k+1)*song.peaks.length/n)),y=Math.max(...song.peaks.slice(a,b))**1.6;w.fillStyle=(k+.5)/n*song.len<lo-.2||(k+.5)/n*song.len>hi+.2?'#3a3b45':song.p2?duoTone(song,(k+.5)/n*song.len)[k%2]||duoTone(song,(k+.5)/n*song.len)[0]:live&&k/n<x/song.len?C.acid:C.violet;w.globalAlpha=song.p2&&live&&k/n>=x/song.len?.45:1;let h=Math.max(d*2,y*c.height);w.fillRect(k*bw,(c.height-h)/2,bw*.55,h)}w.globalAlpha=1
$('clock').textContent=clock(x)+' / '+clock(song.len);c.setAttribute('aria-valuenow',Math.round(x));c.setAttribute('aria-valuetext',clock(x)+' / '+clock(song.len))
if(src)raf=requestAnimationFrame(function next(t){if(t-last<30){raf=requestAnimationFrame(next);return}last=t;frame()})}

/* ── transporte ── */
function button(){let on=!!src;$('play').querySelector('use').setAttribute('href',on?'#i-pause':'#i-play');$('play').setAttribute('aria-label',on?L('Pausar','Pause'):L('Reproducir','Play'));$('hear').hidden=on||!song||example||!!gift;$('hear').lastChild.textContent=song?.p2?L('Escuchar nuestro dúo','Hear our duet'):L('Escuchar mi pieza','Hear my piece')}
function halt(reset=true){if(src){pos=now();src=null;unwire()}if(reset)pos=0;button();frame()}
function run(){let [lo,hi]=span(song);if(pos<lo||pos>=hi-.05)pos=lo;start=ctx.currentTime+.02-pos;src=true;wire(true);button();frame()}
let starting=false
/* «playback» hace que en iPhone suene aunque el interruptor esté en silencio */
async function wake(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}ctx??=new AudioContext();if(ctx.state!=='running')await ctx.resume()}
async function toggle(){
if(!song||working||starting)return;if(src)return halt(false)
starting=true;try{await wake();await ensure();if(!src&&!working)run()}
catch{$('saved').textContent=L('No se pudo iniciar el audio. Toca reproducir otra vez.','Audio could not start. Tap play again.')}finally{starting=false}}
function seek(t){if(!song||working)return;let on=!!src;halt(false);let [lo,hi]=span(song);pos=Math.max(lo,Math.min(hi-.1,t));if(on)run();else frame()}
$('play').onclick=toggle;$('hear').onclick=toggle;$('stop').onclick=()=>halt()
let drag=false;const at=e=>{let b=$('wave').getBoundingClientRect();seek(song.len*(e.clientX-b.left)/b.width)}
$('wave').addEventListener('pointerdown',e=>{if(!song)return;drag=true;$('wave').setPointerCapture(e.pointerId);at(e)})
$('wave').addEventListener('pointermove',e=>drag&&at(e));for(let x of ['pointerup','pointercancel'])$('wave').addEventListener(x,()=>drag=false)
$('wave').addEventListener('keydown',e=>{if(!song)return;let d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5,PageUp:15,PageDown:-15}[e.key];if(d)seek(now()+d);else if(e.key==='Home')seek(0);else if(e.key==='End')seek(song.len-1);else return;e.preventDefault()})
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,button,summary,a')){e.preventDefault();toggle()}})
window.NatalPause=()=>{if(src)halt(false)}

/* ── exportar: el nombre lleva tonalidad y tempo, nunca datos personales ── */
const fileName=(s,ext)=>'Polaris-Natal-Synth-'+norm(keyName(s)).replace(/ /g,'-')+'-'+s.tempo+'BPM.'+ext
async function send(blob,name){let n=0;await nat('begin',{name});for(let j=0;j<blob.size;j+=524288){let ar=new Uint8Array(await blob.slice(j,j+524288).arrayBuffer()),str='';for(let k=0;k<ar.length;k+=8192)str+=String.fromCharCode(...ar.subarray(k,k+8192));await nat('chunk',{name,data:btoa(str)})}}
async function save(blob,ext,wav){
let name=fileName(song,ext)
if(IOS){await send(blob,name);if(wav){await send(wav,'audio.wav');await nat('mux',{name,audio:'audio.wav'})}
let r=await nat('share',{name});return r.done?L('Listo.','Done.'):''}
let f=new File([blob],name,{type:blob.type});if(ext!=='wav'&&ext!=='mid'&&matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f],title:titleOf(song)});return ''}catch(e){if(e.name==='AbortError')return ''}
let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
return L('Descarga iniciada: ','Download started: ')+name+'. '+(INAPP?L('Si no aparece, abre esta página en tu navegador: menú ··· y «Abrir en el navegador».','If it doesn’t show up, open this page in your browser: menu ··· and “Open in browser”.'):L('Búscala en tu carpeta de descargas.','Look in your downloads folder.'))}
function exporter(id,ext,paid,make){$(id).onclick=async()=>{
if(!song||working||busy)return;if(paid&&!FULL&&(IOS||id==='mid'||!song.bars||!owned(song)))return IOS?buy():buySong()
busy=true;lock(true);let out=$('saved'),was=!$('dirty').hidden,say=p=>out.textContent=L('Preparando… ','Preparing… ')+pct(p);out.textContent=L('Preparando…','Preparing…')
try{await new Promise(r=>setTimeout(r,20));await ensure();let [b,w]=[].concat(await make(say)),m=await save(b,ext,w);out.textContent=m+(was&&m?' '+L('Corresponde a la pieza que escuchas, sin los cambios pendientes.','It matches the piece you hear, without the pending changes.'):'')}
catch(e){console.error(e);out.textContent=e.message==='nocodec'?L('Este navegador no puede crear video. Ábrelo en Chrome, Safari o la app de iPhone.','This browser cannot make video. Open it in Chrome, Safari or the iPhone app.'):L('No se pudo guardar. Revisa el espacio libre e inténtalo de nuevo.','Could not save. Check your free space and try again.')}
busy=false;lock(false)}}
const trackNames=()=>names().map((n,i)=>String(i+1).padStart(2,'0')+' '+n+' - '+cap(roles()[i])).concat(song.p2?['11 '+L('Sol 2 - Segunda melodia','Sun 2 - Second melody')]:[])
exporter('wav','wav',true,()=>wavBlob(mixed()))
exporter('mid','mid',true,()=>bank.motor==='classic'&&classic?midiBlob(classic,trackNames()):midiBlob(song,trackNames()))
exporter('png','png',false,()=>coverBlob(view()))
exporter('mp4','mp4',false,async say=>{halt();let from=song.plan[0][1]*4*song.beat,long=IOS?FULL:FULL||song.bars&&owned(song),secs=Math.min(long?30:15,song.len-from-.1);if(long&&song.len-from<30){from=0;secs=Math.min(30,song.len)}if(song.p2){let k=0;for(let [n,l] of song.plan){if(n==='b'){from=Math.max(0,Math.min(song.len-secs-.1,(k+l/2)*4*song.beat-secs*.68));break}k+=l}}let s={...view(),...mixed()},b=await makeVideo(s,from,secs,say);return IOS?[b,wavBlob(s,from,secs)]:b})

/* ── regalo: el enlace lleva posiciones y mensaje después de #, que los navegadores no mandan al servidor ── */
function pack(g){let c=x=>x?[...x.p.map(n=>Math.round(n*100)),x.asc===null?-1:Math.round(x.asc*100),x.seed,...x.h.map(n=>Math.round(n*100)),...x.r.map(n=>Math.round(n*1e4))]:0,s=song
let j=JSON.stringify([3,c(s.c),c(s.c2),s.style,s.tempo,whole(s)?s.bars:0,s.mix,titleOf(s),g.to,g.from,g.msg,EN?1:0,Math.min(3,MOTORS.indexOf(bank.motor)%4),bank.mix,bank.set==='jpl'?0:1]);return btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function unpack(t){try{
let [ver,a,b,style,tempo,bars,mix,title,to,from,msg,en,mo,mx,ds]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))
let I=(x,lo,hi)=>{if(!Number.isInteger(x)||x<lo||x>hi)throw 0;return x},S=(x,n)=>String(x??'').slice(0,n),C=x=>{if(!x)return null;if(x.length!==28)throw 0;return {p:x.slice(0,10).map(n=>I(n,0,35999)/100),asc:x[10]<0?null:I(x[10],0,35999)/100,seed:I(x[11],0,16777215),h:x.slice(12,20).map(n=>I(n,0,36000)/100),r:x.slice(20).map(n=>I(n,2000,350000)/1e4)}}
if(ver!==3||!a)throw 0
return {bank:{motor:MOTORS[I(mo,0,3)],mix:I(mx,0,100),set:I(ds,0,1)?'original':'jpl'},q:{c:C(a),c2:C(b),style:I(style,0,5),tempo:I(tempo,60,150),bars:[0,32,64].includes(bars)?bars:0,mix:mix.slice(0,4).map(n=>I(n,0,100)),title:S(title,42)},to:S(to,40),from:S(from,40),msg:S(msg,180),en:!!en}}catch{return null}}
$('gift').onclick=()=>{if(!song||working)return;$('giftwhat').textContent='«'+titleOf(song)+'» · '+$('facts').textContent;$('gdone').hidden=true;$('gsay').textContent='';$('giftbox').showModal()}
$('giftform').addEventListener('input',()=>{$('gdone').hidden=true;$('gsay').textContent=''})
$('giftform').addEventListener('submit',async e=>{e.preventDefault()
let url=HOME+'#g='+pack({to:v('gto').trim(),from:v('gfrom').trim(),msg:v('gmsg').trim()}),text=v('gto').trim()?L('Hice esto para ti, ','I made this for you, ')+v('gto').trim():L('Hice esto para ti','I made this for you');$('glink').value=url;$('gdone').hidden=false
if(IOS){await nat('sharetext',{text,url});return}
if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{await navigator.share({text,url})}catch{}else copy()})
async function copy(){try{await navigator.clipboard.writeText(v('glink'));$('gsay').textContent=L('Enlace copiado. Pégalo donde quieras.','Link copied. Paste it anywhere.')}catch{$('glink').select();$('gsay').textContent=L('Copia el enlace del recuadro.','Copy the link from the box.')}}
$('gcopy').onclick=copy
function sleeve(g){
gift=g;document.body.classList.add('isgift');let en=g.en;if(en!==EN)language(en)
$('sfor').textContent=g.to?L('Para ','For ')+g.to:L('Para ti','For you');$('sfrom').textContent=[g.from&&L('De ','From ')+g.from,'«'+g.q.title+'»'].filter(Boolean).join(' · ');$('sopen').lastChild.textContent=L('Escuchar','Listen');$('sleeve').hidden=false
$('sopen').onclick=async()=>{let b=$('sopen');b.disabled=true
let show=p=>{b.style.setProperty('--p',p);b.lastChild.textContent=L('Preparando ','Getting ready ')+pct(p)};show(0)
try{let w=wake();let s=await compose(g.q,show);s.gift=true;await w.catch(()=>{});example=false;adopt(s,{...newBank(s),...g.bank});await ensure();let n=$('note');n.hidden=!g.msg;n.firstChild.textContent=g.msg;n.lastChild.textContent=g.from;if(innerWidth>=1000)document.querySelector('.intro').append(n,$('mine'));$('mine').hidden=false;lock(false)
$('sleeve').classList.add('go');setTimeout(()=>$('sleeve').hidden=true,750);if(ctx?.state==='running')run()}catch(e){console.error(e);b.disabled=false;b.style.setProperty('--p',0);b.lastChild.textContent=L('Intentar otra vez','Try again')}}}
$('mine').onclick=()=>{halt();gift=null;song=null;history.replaceState(null,'',location.pathname);document.body.classList.remove('isgift');bank=null;$('note').hidden=$('mine').hidden=true;$('birth').open=true;$('form').scrollIntoView({behavior:'smooth'});first()}

/* ── versión completa ── */
function buy(){
halt(false);let D=$('buy'),B=$('buybody'),perks=L([['Piezas completas','32 y 64 compases, con entrada, desarrollo, pausa y final.'],['WAV y MIDI','El audio de estudio y una pista por voz para Ableton Live.'],['Video de 30 segundos','El doble de largo, para historias y reels.'],['Regalos con la pieza entera','Quien reciba tu enlace escucha todo.'],['Todas las cartas que quieras','Un solo pago. Sin suscripción.']],[['Full pieces','32 and 64 bars, with an intro, development, break and ending.'],['WAV and MIDI','Studio audio and one track per voice for Ableton Live.'],['30-second video','Twice as long, for stories and reels.'],['Gifts with the whole piece','Whoever gets your link hears all of it.'],['As many charts as you want','One payment. No subscription.']])
$('bt').textContent=FULL?L('Ya tienes la versión completa','You have the full version'):L('Natal Synth Completo','Natal Synth Full')
B.innerHTML='<ul class="perks">'+perks.map(([a,b])=>`<li><b>${a}</b><span>${b}</span></li>`).join('')+'</ul>'+(FULL?'':`<button type="button" class="primary" id="paygo"></button><p class="say" id="paysay" role="status"></p>`)
+(IOS?`<div class="links"><button type="button" id="payback">${L('Restaurar compra','Restore purchase')}</button><button type="button" data-u="https://polarissoundlab.com/natal/privacidad.html">${L('Privacidad','Privacy')}</button><button type="button" data-u="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/">${L('Términos','Terms')}</button></div>`
:FULL?'':`<p class="hint">${L('Al pagar verás tu clave. Vuelve aquí y pégala con el correo de tu cuenta de PayPal.','After paying you will see your key. Come back here and paste it with the e-mail of your PayPal account.')}</p><form class="codebox" id="codeform"><h3>${L('Ya tengo mi clave','I have my key')}</h3><label for="lmail">${L('Correo con el que pagaste','E-mail you paid with')}</label><input id="lmail" type="email" autocapitalize="off" spellcheck="false"><label for="lkey">${L('Clave','Key')}</label><textarea id="lkey" rows="3" spellcheck="false" autocapitalize="characters"></textarea><button class="ghost">${L('Activar','Activate')}</button></form><div class="links"><a href="${SHOP}/recover" target="_blank" rel="noopener">${L('Perdí mi clave','I lost my key')}</a><a href="mailto:hola@polarissoundlab.com">hola@polarissoundlab.com</a><a href="privacidad.html" target="_blank" rel="noopener">${L('Privacidad','Privacy')}</a></div>`)
let go=$('paygo'),say=t=>{let e=$('paysay');if(e)e.textContent=t}
B.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>nat('open',{url:b.dataset.u}))
if(go){go.textContent=(IOS?L('Comprar','Buy'):L('Pagar con PayPal','Pay with PayPal'))+(price?' · '+price:'')
go.onclick=IOS?async()=>{go.disabled=true;say(L('Abriendo la compra…','Opening the purchase…'));let r=await nat('buy').catch(()=>({error:1}));go.disabled=false;if(r.owned)unlock();else say(r.pending?L('Tu compra está pendiente de aprobación.','Your purchase is waiting for approval.'):r.cancelled?'':L('La App Store no respondió. Revisa tu conexión e inténtalo de nuevo.','The App Store did not answer. Check your connection and try again.'))}
:()=>{location.href=SHOP+'/buy/'+(EN?'NATAL':'NATAL_MX')}}
if($('payback'))$('payback').onclick=async()=>{say(L('Buscando tu compra…','Looking for your purchase…'));let r=await nat('restore').catch(()=>({}));if(r.owned)unlock();else say(L('No encontramos una compra con esta cuenta de Apple.','We found no purchase with this Apple account.'))}
if($('codeform'))$('codeform').onsubmit=async e=>{e.preventDefault();if(await redeem(v('lmail'),v('lkey')))unlock();else say(L('Esa clave no corresponde a este correo. Cópiala otra vez completa.','That key doesn’t match this e-mail. Copy it again, whole.'))}
if(!D.open)D.showModal()}
const LIC_N=BigInt("0x98cca4b5ec01c00f781969e1d5d158a851604ba98d5c8634987704851b77e029e2dce0716ffaf2b60c49faba153ee562e0d90e794826dbe87c45793a9cd84d7d00f632722e3dea3b926a2163ff7c3c4d659d973d7064c3b651413812d15253b30ee04bc36257b6aef79c8305a1ca124070507c9418cdd357c34bdaf41404d883")
async function redeem(mail,key){
mail=String(mail||'').trim().toLowerCase();let hex=String(key||'').replace(/[^0-9a-fA-F]/g,'');if(!mail.includes('@')||hex.length<64||!crypto.subtle)return false
let b=BigInt('0x'+hex),m=LIC_N,r=1n,e=65537n;if(b>=m)return false;while(e>0n){if(e&1n)r=r*b%m;b=b*b%m;e>>=1n}
let d=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('NATAL|1|'+mail)))].map(x=>x.toString(16).padStart(2,'0')).join('')
if(r!==BigInt('0x'+d))return false;mem.set('ns_lic',JSON.stringify([mail,key]));return true}
function unlock(){FULL=true;changed();if($('buy').open){$('buy').close()}$('saved').textContent=L('Versión completa activada. Ya puedes elegir 32 o 64 compases.','Full version active. You can now choose 32 or 64 bars.');$('saved').scrollIntoView({block:'center',behavior:'smooth'})}
$('offerbtn').onclick=()=>IOS?buy():buySong()
window.NatalOwned=()=>{if(!FULL)unlock()}
async function store(){
if(IOS){let r=await nat('store').catch(()=>({}));price=r.price||'';if(r.owned)FULL=true}
else{price='';await loadSongs();try{let l=JSON.parse(mem.get('ns_lic'));if(l&&await redeem(...l))FULL=true}catch{}}
changed()}

/* ── guía y diálogos ── */
$('info').onclick=()=>{$('guidebody').innerHTML=guideHTML();$('guide').showModal();$('guide').scrollTop=0;$('info').setAttribute('aria-expanded',true)}
$('guide').addEventListener('close',()=>$('info').setAttribute('aria-expanded',false))
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close()})})

/* ── idioma ── */
function language(en){
EN=en;document.documentElement.lang=EN?'en':'es'
document.querySelectorAll('[data-en]').forEach(e=>{e.dataset.es??=e.innerHTML;e.innerHTML=EN?e.dataset.en:e.dataset.es})
for(let a of ['placeholder','aria-label'])document.querySelectorAll('[data-en-'+a+']').forEach(e=>{let k='es'+a;e[k]??=e.getAttribute(a);e.setAttribute(a,EN?e.getAttribute('data-en-'+a):e[k])})
$('lang').textContent=EN?'ES':'EN';$('lang').lang=EN?'es':'en';$('lang').setAttribute('aria-label',EN?'Cambiar a español':'Switch to English')
L('Melodías,Atmósfera,Percusión,Bajo','Melodies,Atmosphere,Percussion,Bass').split(',').forEach((t,i)=>document.querySelector('[for=m'+i+']').textContent=t)
document.querySelectorAll('#style span').forEach((e,i)=>e.textContent=styleName(i))
$('colophon').textContent=L('Tipografía: ','Typeface: ')+FONT+' · V2.3'
$('site').innerHTML=IOS?'<button type="button" class="linkb">polarissoundlab.com</button>':'<a href="https://polarissoundlab.com/" target="_blank" rel="noopener">polarissoundlab.com</a>';if(IOS)$('site').firstChild.onclick=()=>nat('open',{url:'https://polarissoundlab.com/'})
hero();faq()
sel=-1;button();describe();changed();paintStudio()}
$('lang').onclick=()=>language(!EN)

$('birth').open=matchMedia('(min-width:1000px)').matches;buildStudio()
if(IOS)document.body.classList.add('ios')
/*SHOP*/
/* ── entrada: tres rutas, una lista cerrada de valores ── */
const PARAM=new URLSearchParams(location.search),INAPP=/Instagram|FBAN|FBAV|FB_IAB/i.test(navigator.userAgent)
let MODE=['duo','solo','regalo'].includes(PARAM.get('modo'))?PARAM.get('modo'):'solo'
function hero(){
let t=invited?[L('¿Cómo sonamos tú y yo?','How do we sound together?'),L((invited.name||'Alguien')+' ya puso su carta. Falta la tuya.',(invited.name||'Someone')+' has added their chart. Yours is missing.'),L('Poner mis datos','Add my details'),'']
:{duo:[L('¿Cómo sonamos tú y yo?','How do we sound together?'),L('Dos cartas natales. Dos melodías que se encuentran en una sola pieza.','Two birth charts. Two melodies that meet in a single piece.'),L('Crear nuestro dúo gratis','Create our duet for free'),L('Hacer solo la mía','Just mine')],
solo:[L('¿A qué suenas?','What do you sound like?'),L('Convierte el cielo del día que naciste en música.','Turn the sky of the day you were born into music.'),L('Escuchar mi música gratis','Hear my music for free'),L('Crear un dúo','Create a duet')],
regalo:[L('¿A quién le regalarías una canción?','Who would you give a song to?'),L('Convierte su carta natal en música y envíasela con tus palabras.','Turn their birth chart into music and send it with your own words.'),L('Crear un regalo','Create a gift'),L('Regalar un dúo','Give a duet')]}[MODE]
$('ask').textContent=t[0];$('lead').textContent=t[1];$('start').textContent=t[2];$('swap').textContent=t[3];$('swap').hidden=!t[3];$('sample').textContent=L('Escuchar un ejemplo','Hear an example')
$('oh').textContent=MODE==='duo'?L('Regala la pieza completa','Give the whole piece'):L('Llévate la canción completa','Take the whole song')
$('op').textContent=L('Ya oíste 30 segundos gratis. La canción completa dura de 1 a 3 minutos y cuesta '+PRICE+', una sola vez. Incluye WAV, video de 30 segundos con nombres y un regalo que se oye entero.','You’ve heard 30 seconds for free. The full song runs 1 to 3 minutes and costs '+PRICE+', once. It includes WAV, a 30-second video with names and a gift that plays in full.')}
const pickDuo=on=>{document.querySelector('[name=duo][value="'+(on?1:0)+'"]').checked=true;setStep(1)}
function begin(){$('birth').open=true;changed();let f=$(invited?'dateb':'date');$('form').scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});f.focus({preventScroll:true})}
$('start').onclick=begin;$('sample').onclick=()=>{if(example&&!src)document.querySelector('.stage').scrollIntoView({block:'nearest',behavior:'smooth'});toggle()}
$('swap').onclick=async()=>{if(working||busy)return;MODE=MODE==='duo'?'solo':'duo';pickDuo(MODE==='duo');hero();if(example)await first();changed()}
/* ejemplo de cada ruta: el formulario queda vacío para la persona */
async function first(){
let two=MODE==='duo'&&!invited,a=chartOf(new Date('2000-01-01T18:00:00Z'),20.967,-89.617),b=two?chartOf(new Date('1994-07-09T09:20:00Z'),20.6668,-103.392):null
$('speed').value=STYLES[checked('style')].bpm;working=true;lock(true);try{let s=await compose({c:a,c2:b,style:checked('style'),tempo:+v('speed'),bars:0,mix:[0,1,2,3].map(i=>+v('m'+i)),title:''},()=>{});s.who=who0();example=true;touched=false;applied=snap();adopt(s)}catch(e){console.error(e);failed(e)}
working=false;lock(false);changed()}
function faq(){
$('faqs').innerHTML=L([['¿Y si no sé la hora?','Marca «No sé la hora». Usamos el mediodía y dejamos fuera el ascendente. La Luna puede variar unos 7 grados.'],['¿Tengo que pagar para escuchar?','No. Los 30 segundos, la portada, el video de 15 segundos y el regalo corto son gratis. La canción completa cuesta '+PRICE+'.'],['¿Es una suscripción?','No. Pagas una vez por esa canción. Otra carta, otro estilo, otro tempo u otra duración es otra canción.'],['¿Quien recibe el regalo paga?','No. Abre el enlace y la escucha.'],['Pagué y no veo mi canción','No pagues otra vez. Abre «Recuperar mis canciones» con tu correo de PayPal y el ID de transacción de su recibo.'],['Estoy en Instagram y no descarga','Toca el menú ··· y elige «Abrir en el navegador».'],['¿Qué guardan de mí?','La carta se calcula en tu teléfono. Si compras, guardamos las posiciones de esa canción para poder devolvértela, sin nombres, fechas ni ciudades. No usamos rastreadores.'],['¿Dice si somos compatibles?','No. Es música hecha con dos cartas; no predice nada.']],
[['What if I don’t know the time?','Tick “I don’t know the time”. We use noon and leave out the ascendant. The Moon may be off by about 7 degrees.'],['Do I have to pay to listen?','No. The 30 seconds, the cover, the 15-second video and the short gift are free. The full song costs '+PRICE+'.'],['Is it a subscription?','No. You pay once for that song. Another chart, style, tempo or length is another song.'],['Does the person who gets the gift pay?','No. They open the link and listen.'],['I paid and can’t see my song','Don’t pay again. Open “Recover my songs” with your PayPal e-mail and the transaction ID on its receipt.'],['I’m on Instagram and it won’t download','Tap the ··· menu and choose “Open in browser”.'],['What do you keep about me?','The chart is calculated on your phone. If you buy, we store that song’s positions so we can give it back to you, without names, dates or cities. We use no trackers.'],['Does it say if we’re compatible?','No. It’s music made from two charts; it doesn’t predict anything.']]).map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join('')+`<div class="links"><a href="${SHOP}/song/recover${EN?'?l=en':''}" target="_blank" rel="noopener">${L('Recuperar mis canciones','Recover my songs')}</a><a href="mailto:hola@polarissoundlab.com">hola@polarissoundlab.com</a></div>`}
let hash=location.hash,gk=/^#g=([\w-]+)$/.exec(hash),gi=/^#i=([\w-]+)$/.exec(hash);gk=gk&&unpack(gk[1]);invited=gi?readInvite(gi[1]):null
if(invited){MODE='duo';if(invited.en!==EN)EN=invited.en}if(MODE==='duo')pickDuo(true)
language(EN);lock(true)
;(async()=>{await Promise.all([fontsReady().catch(()=>{}),store()]);if(gk)sleeve(gk);else if(!await arrive())await first()
addEventListener('hashchange',()=>location.reload())})()
