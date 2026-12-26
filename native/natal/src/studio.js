/* Estudio planetario: motores, capas, ocho canales, secuenciador, modulación, órbitas y exportaciones. */
const PN=()=>L('Mercurio Venus Tierra Marte Júpiter Saturno Urano Neptuno','Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune').split(' ')
const noteOf=m=>(EN?'C C♯ D E♭ E F F♯ G A♭ A B♭ B':'Do Do♯ Re Mi♭ Mi Fa Fa♯ Sol La♭ La Si♭ Si').split(' ')[mod(m,12)]+(Math.floor(m/12)-1)
const acc=t=>t.replace('♯','<svg class="ac" viewBox="0 0 10 16" role="img" aria-label="'+L('sostenido','sharp')+'"><path d="M2.300 3.500h1.300v11H2.300zM6.400 2h1.300v11H6.400zM.8 6.600l8.400-2.200v2L.8 8.600zM.8 11.200l8.400-2.200v2L.8 13.200z"/></svg>').replace('♭','<svg class="ac" viewBox="0 0 10 16" role="img" aria-label="'+L('bemol','flat')+'"><path fill-rule="evenodd" d="M2 1h1.300v7.200C5.500 6.600 8.300 7.400 8.300 9.600 8.300 12 5 13.800 2 15.500zM3.300 9.600v3.500c1.700-1 3.400-2.100 3.400-3.500 0-1.300-2-1.300-3.400 0z"/></svg>')
const num=(x,d=2)=>x.toFixed(d),cent=x=>(x<0?'−':'+')+Math.abs(x).toFixed(2)
let angleSay='',secs=new Set(['tune']),bank=null,backing=false,layers={},dirtyBank=0,bankBusy=null,classic=null,keep=null,helioT=0,helioOn=false,helioRaf=0,pair=[3,5]

/* ── capas y mezcla: la reproducción, la onda, el WAV y el video usan los mismos pesos ── */
const gainNow=()=>{let w=weights(bank,backing),sum=0;for(let k in w)sum+=w[k]*(layers[k]?.peak||0);let m=Math.min(1,.97/Math.max(.001,sum));for(let k in w)w[k]*=m;return w}
function mixed(){let w=gainNow(),K=Object.keys(w).filter(k=>w[k]>0&&layers[k]);if(K.length===1&&w[K[0]]===1)return layers[K[0]]
let n=song.L.length,Lx=new Float32Array(n),Rx=new Float32Array(n);for(let k of K){let {L:a,R:b}=layers[k],g=w[k];for(let j=0;j<n;j++){Lx[j]+=a[j]*g;Rx[j]+=b[j]*g}}return {L:Lx,R:Rx}}
const need=()=>Object.keys(weights(bank,backing)).filter(k=>!layers[k])
async function ensure(){
while(bankBusy)await bankBusy
let miss=need();if(!miss.length)return
let s=song,done;bankBusy=new Promise(r=>done=r);$('mstate').textContent=L('Afinando…','Tuning…')
try{for(let k of miss){let r
if(k==='C'){let q={...s,p:s.c.raw.p};let o=Classic.score({p:s.c.raw.p,sky:s.c.raw.sky,lat:s.c.raw.lat,style:s.style,tempo:s.tempo,bars:s.bars,mix:s.mix});classic=o;await renderAudio(o,()=>{},Classic.synthSteps);let n=s.L.length;r={L:new Float32Array(n),R:new Float32Array(n)};let m=Math.min(n,o.L.length);r.L.set(o.L.subarray(0,m));r.R.set(o.R.subarray(0,m))}
else r=await renderBank(bankJob(s,bank,k==='H'))
if(s!==song)break
layers[k]={L:r.L,R:r.R,peak:peakOf(r.L,r.R)}}}finally{bankBusy=null;done();$('mstate').textContent=''}
if(need().length)return ensure()}
function peaksNow(){let {L:a,R:b}=mixed(),n=480,p=new Array(n).fill(0),N=a.length;for(let j=0;j<N;j+=2){let v=Math.max(Math.abs(a[j]),Math.abs(b[j])),k=j*n/N|0;if(v>p[k])p[k]=v}song.peaks=p}
let turn=0
/* cambia de motor o de banco sin perder la posición; los pesos se cruzan en 40 ms */
async function apply(change){
if(!song)return;let my=++turn;if(change){delete layers.O;delete layers.H}
paintStudio();await new Promise(r=>setTimeout(r,change?160:0));if(my!==turn)return
await ensure();if(my!==turn)return
peaksNow();if(src)wire();frame();beatView()}
/* ── nodos: una fuente por capa, todas en el mismo reloj ── */
let nodes={}
function wire(fresh){
let w=gainNow(),t=ctx.currentTime
if(fresh)unwire()
for(let k in w)if(layers[k]&&(!nodes[k]||nodes[k].data!==layers[k])){
let old=nodes[k];if(old){old.g.gain.cancelScheduledValues(t);old.g.gain.setValueAtTime(old.g.gain.value,t);old.g.gain.linearRampToValueAtTime(0,t+.04);old.s.stop(t+.06)}
let l=layers[k];l.buf??=(()=>{let b=ctx.createBuffer(2,l.L.length,rate);b.copyToChannel(l.L,0);b.copyToChannel(l.R,1);return b})()
let s=ctx.createBufferSource(),g=ctx.createGain(),at=t+.02;s.buffer=l.buf;g.gain.value=0;s.connect(g).connect(ctx.destination);s.start(at,Math.max(0,at-start));nodes[k]={s,g,data:l}}
for(let k in nodes){let g=nodes[k].g.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(w[k]||0,t+(fresh?.03:.05))}}
function unwire(){for(let k in nodes){let {s,g}=nodes[k];try{let t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+.012);s.stop(t+.02)}catch{}}nodes={}}

/* ── nueva pieza: el banco conserva los ajustes de la persona y toma los ángulos nuevos ── */
function adoptBank(s,given){layers={N:{L:s.L,R:s.R,peak:peakOf(s.L,s.R)}};classic=null
if(given)bank=given;else{let n=newBank(s);if(bank&&!keep)bank={...n,motor:bank.motor,set:bank.set,mix:bank.mix,quant:bank.quant,play:bank.play,filter:bank.filter,rate:bank.rate,gate:bank.gate,routes:bank.routes,ch:n.ch.map((c,i)=>({...bank.ch[i],pan:bank.ch[i].moved?bank.ch[i].pan:c.pan}))};else bank=n}
if(bank.motor==='classic'&&(!s.c.raw||s.style>2||s.p2))bank.motor='natal'
keep=null;helioT=0}

/* ── presets de escucha ── */
function preset(id){
keep??=JSON.stringify([bank,backing]);let b=JSON.parse(keep)[0],n=newBank(song);backing=false
if(id==='beat'){Object.assign(b,n,{motor:'orbital',set:b.set,play:'cont',same:true});b.ch.forEach((c,i)=>Object.assign(c,{pan:0,gain:80,mute:!pair.includes(i)}))}
if(id==='four'){Object.assign(b,n,{motor:'orbital',set:b.set,play:'cont'});b.ch.forEach((c,i)=>c.mute=![2,3,5,4].includes(i))}
if(id==='deep'||id==='calm'){Object.assign(b,n,{motor:'hybrid',mix:25,filter:true,rate:id==='deep'?.5:1,gate:95});b.ch.forEach((c,i)=>{c.gain=[60,60,70,70,70,70,55,55][i]})
bank=b;let st=id==='deep'?1:2;if(song.style!==st){document.querySelector('[name=style][value="'+st+'"]').checked=true;$('speed').value=STYLES[st].bpm;let k=keep;changed();generate(false,true).then(()=>{bank=b;keep=k;apply(true)});return}}
bank=b;apply(true)}
function restore(){if(!keep)return;[bank,backing]=JSON.parse(keep);keep=null;apply(true)}

/* ── interfaz ── */
const motorText=()=>({natal:L('La pieza de tu carta, afinada como un piano.','The piece from your chart, tuned like a piano.'),orbital:L('Solo los ocho planetas, en su frecuencia orbital exacta. No está afinado como un piano, y esa es la idea.','Only the eight planets, at their exact orbital frequency. It isn’t tuned like a piano, and that’s the point.'),harmonic:L('Los mismos ocho tonos, movidos a la nota de piano más cercana.','The same eight tones, moved to the nearest piano note.'),hybrid:L('Tu pieza y las órbitas exactas a la vez. Mueve la mezcla para dosificarlas.','Your piece and the exact orbits together. Move the blend to taste.'),classic:L('La primera versión de Natal Synth, idéntica.','The first version of Natal Synth, unchanged.')})
function buildStudio(){
$('motor').innerHTML=['natal','orbital','harmonic','hybrid'].map((m,i)=>`<label><input type="radio" name="motor" value="${m}"><span>${['Natal','Orbital','Harmonic','Hybrid'][i]}</span></label>`).join('')
$('motor').onchange=e=>{bank.motor=e.target.value;apply()}
$('blend').oninput=()=>{bank.mix=+v('blend');paintStudio();if(!need().length&&src)wire();clearTimeout(dirtyBank);dirtyBank=setTimeout(()=>apply(),120)}
$('stu').addEventListener('click',e=>{let b=e.target.closest('[data-a]');if(!b||!bank)return;let [a,i,k]=b.dataset.a.split(':');i=+i
if(a==='preset'&&i!==i&&/beat/.test(b.dataset.a))secs.add('beat')
if(a==='mute')bank.ch[i].mute=!bank.ch[i].mute
else if(a==='solo')bank.ch[i].solo=!bank.ch[i].solo
else if(a==='step'){let x=bank.pat[i][k];bank.pat[i][k]=x===0?70:x<=70?100:0}
else if(a==='ab'){bank.motor=bank.motor==='orbital'?'harmonic':'orbital';return apply()}
else if(a==='preset')return preset(b.dataset.a.split(':')[1])
else if(a==='restore')return restore()
else if(a==='case'){let c=b.dataset.a.split(':')[1];if(!keep||bank.play!=='cont'||!bank.same)preset('beat');bank.motor=c==='tempered'?'harmonic':'orbital';bank.quant='chromatic';if(c!=='tempered')bank.set=c;return apply(true)}
else if(a==='reset'){bank={...newBank(song),motor:bank.motor,set:bank.set,mix:bank.mix};keep=null}
else if(a==='addroute'){if(bank.routes.length<6)bank.routes.push({on:true,src:3,to:5,dst:'amp',amt:50})}
else if(a==='angles'){let g=angleRoutes(song.c.h);bank.routes=g.map(x=>x.r);angleSay=g.length?g.map(x=>PN()[x.r.src]+' '+x.x+'° '+PN()[x.r.to]).join(' · '):L('Tu fecha no tiene ángulos exactos entre planetas.','Your date has no exact angles between planets.')}
else if(a==='delroute')bank.routes.splice(i,1)
else if(a==='classic'){bank.motor=bank.motor==='classic'?'natal':'classic';return apply()}
else if(a==='accel'){helioOn=!helioOn;helioFrame()}
else if(a==='birth'){helioT=0;helioOn=false;helioFrame()}
else if(a==='pack')return packTuning()
else if(a==='savep')return exportPreset()
else if(a==='loadp')return $('pfile').click()
else return
apply(true)})
$('stu').addEventListener('change',e=>{let d=e.target.dataset.c;if(!d||!bank)return;let [a,i]=d.split(':'),x=e.target.type==='checkbox'?e.target.checked:e.target.value;i=+i
if(a==='oct')bank.ch[i].oct=+x;else if(a==='wave')bank.ch[i].wave=x
else if(['set','quant','play'].includes(a))bank[a]=x;else if(a==='rate')bank.rate=+x
else if(a==='filter')bank.filter=x;else if(a==='backing'){backing=x;return apply()}
else if(a==='rsrc')bank.routes[i].src=+x;else if(a==='rto')bank.routes[i].to=+x;else if(a==='rdst')bank.routes[i].dst=x;else if(a==='ron')bank.routes[i].on=x
else if(a==='pa'||a==='pb'){pair[a==='pa'?0:1]=+x;if(pair[0]===pair[1])pair[a==='pa'?1:0]=(pair[0]+1)%8;if(keep&&bank.same)bank.ch.forEach((c,k)=>c.mute=!pair.includes(k))}
apply(true)})
$('stu').addEventListener('input',e=>{let d=e.target.dataset.r;if(!d||!bank)return;let [a,i]=d.split(':'),x=+e.target.value;i=+i;e.target.style.setProperty('--v',(x-e.target.min)/(e.target.max-e.target.min)*100+'%')
if(a==='gain')bank.ch[i].gain=x;else if(a==='pan'){bank.ch[i].pan=x;bank.ch[i].moved=true}else if(a==='amt')bank.routes[i].amt=x;else if(a==='gate')bank.gate=x;else if(a==='speed'){$('hspeed').textContent=speedText();return}
clearTimeout(dirtyBank);dirtyBank=setTimeout(()=>apply(true),220)})
$('pfile').onchange=async()=>{let f=$('pfile').files[0];$('pfile').value='';if(!f||working||busy)return;let o=$('ssay');try{if(f.size>200000)throw 0;let r=readPreset(await f.text());if(!FULL)r.q.bars=0
o.textContent=L('Abriendo el preset…','Opening the preset…');halt();working=true;lock(true);let s=await compose(r.q,()=>{});working=false;example=false;adopt(s,r.bank);lock(false);o.textContent=L('Preset abierto.','Preset opened.')}catch{working=false;lock(false);o.textContent=L('Ese archivo no es un preset válido de Natal Synth.','That file isn’t a valid Natal Synth preset.')}}
$('studio').addEventListener('toggle',()=>{if($('studio').open){paintStudio();beatView();helioFrame()}else{helioOn=false}})}
const opt=(l,x)=>l.map(([k,t])=>`<option value="${k}" ${String(k)===String(x)?'selected':''}>${t}</option>`).join(''),sel2=(d,l,x,a)=>`<select data-c="${d}" aria-label="${a}">${opt(l,x)}</select>`
const rng=(d,x,a,b,t)=>`<input type="range" data-r="${d}" min="${a}" max="${b}" value="${x}" aria-label="${t}" style="--v:${(x-a)/(b-a)*100}%">`
function paintStudio(){
if(!bank||!song)return;let P=PN(),m=bank.motor
document.querySelectorAll('[name=motor]').forEach(e=>e.checked=e.value===m)
$('mtext').textContent=motorText()[m];let bl=m==='hybrid'||m==='harmonic'&&backing;$('blendbox').hidden=!bl;$('blend').value=bank.mix;$('blend').style.setProperty('--v',bank.mix+'%');$('blendv').textContent=bank.mix+' %'
if(!$('studio').open)return
let act=document.activeElement?.dataset,foc=act&&(act.a||act.c||act.r)&&document.activeElement
let on=audible(bank),T1=TUNE[bank.set],pl=P.map((x,i)=>[i,x]),tempered=m==='harmonic',isPure=pure(bank)
let chans=P.map((n,i)=>{let c=bank.ch[i],t=T1[i],q=quantize(t.hz,song,bank.quant),k=2**c.oct,out=(tempered?q.hz:t.hz)*k
return `<div class="chn ${on[i]?'':'off'}"><b>${n}</b><span class="hz">${num(out)} Hz</span><span class="nt">${acc(noteOf(tempered?q.midi+12*c.oct:t.midi+12*c.oct))} ${tempered?(bank.quant==='scale'?L('ajuste ','shift ')+cent(-q.cents):L('ajuste ','shift ')+cent(-t.cents)):cent(t.cents)} cents</span>
<span class="bt"><button type="button" data-a="solo:${i}" aria-pressed="${c.solo}" aria-label="Solo ${n}">S</button><button type="button" data-a="mute:${i}" aria-pressed="${c.mute}" aria-label="Mute ${n}">M</button>${sel2('oct:'+i,[-1,0,1,2,3].map(x=>[x,(x>0?'+':x<0?'−':'')+Math.abs(x)+' '+L('oct','oct')]),c.oct,L('Octava de ','Octave of ')+n)}${sel2('wave:'+i,[['sine',L('Seno','Sine')],['triangle',L('Triángulo','Triangle')]],c.wave,L('Onda de ','Wave of ')+n)}</span>
<label class="r"><span>${L('Nivel','Level')}</span>${rng('gain:'+i,c.gain,0,100,L('Nivel de ','Level of ')+n)}</label><label class="r"><span>${L('Izq · Der','L · R')}</span>${rng('pan:'+i,c.pan,-100,100,L('Panorama de ','Pan of ')+n)}</label></div>`}).join('')
let seq=P.map((n,i)=>`<div class="row"><b>${n}</b><div class="steps">${bank.pat[i].map((x,k)=>`<button type="button" data-a="step:${i}:${k}" class="${x>70?'hi':x?'on':''}" aria-label="${n}, ${L('paso','step')} ${k+1}: ${x>70?L('acento','accent'):x?L('suena','on'):L('silencio','off')}"></button>`).join('')}</div></div>`).join('')
let R=[['amp',L('Volumen','Volume')],['pan',L('Panorama','Pan')],['cut',L('Filtro','Filter')],['pitch',L('Afinación, ±50 cents','Pitch, ±50 cents')],['fm','FM']]
let routes=bank.routes.map((r,i)=>`<div class="route"><label class="check"><input type="checkbox" data-c="ron:${i}" ${r.on?'checked':''}><span>${L('Activa','On')}</span></label>${sel2('rsrc:'+i,pl,r.src,L('Origen','Source'))}<span class="arr">→</span>${sel2('rto:'+i,pl,r.to,L('Destino','Target'))}${sel2('rdst:'+i,R,r.dst,L('Qué mueve','What it moves'))}<button type="button" class="x" data-a="delroute:${i}" aria-label="${L('Quitar conexión','Remove connection')}"><svg><use href="#i-x"/></svg></button>${rng('amt:'+i,r.amt,-100,100,L('Cantidad','Amount'))}<small>${r.dst==='fm'?(r.src===r.to?L('Un planeta no puede modularse a sí mismo.','A planet can’t modulate itself.'):L('Índice máx. ','Max. index ')+num(fmIndex(r.src))+L(', por su excentricidad',', from its eccentricity')):num(lfoHz(r.src))+' Hz'+L(', por su rotación',', from its rotation')+(lfoSign(r.src)<0?L('; retrógrada, fase inversa','; retrograde, inverted phase'):'')+' · '+L('profundidad ','depth ')+num(depthOf(r.src))}</small></div>`).join('')
let clOk=song.c.raw&&song.style<3&&!song.p2,d=Math.abs(T1[pair[0]].hz-T1[pair[1]].hz)
$('stu').innerHTML=`
<div class="quick"><button type="button" data-a="preset:beat">${L('Batimiento ','Beating ')}${P[pair[0]]} × ${P[pair[1]]}</button><button type="button" data-a="preset:four">${L('Cuatro órbitas','Four orbits')}</button><button type="button" data-a="preset:deep">Polaris Deep</button><button type="button" data-a="preset:calm">${L('Polaris Ambient','Polaris Ambient')}</button>${keep?`<button type="button" class="back" data-a="restore">${L('Volver a mi ajuste','Back to my settings')}</button>`:''}</div>
<details class="sec" data-s="tune" ${secs.has('tune')?'open':''}><summary>${L('Afinación','Tuning')}</summary><div><div class="opts"><label>${L('Datos','Data')}${sel2('set',[['jpl','JPL'],['original','Polaris original']],bank.set,L('Datos','Data'))}</label><label>${L('Al temperar','When tempered')}${sel2('quant',[['chromatic',L('Nota más cercana','Nearest note')],['scale',L('Dentro de mi escala natal','Within my natal scale')]],bank.quant,L('Cuantización','Quantization'))}</label><label>${L('Forma de tocar','How it plays')}${sel2('play',[['seq',L('Secuencia de 16 pasos','16-step sequence')],['cont',L('Sonido continuo','Continuous')]],bank.play,L('Forma de tocar','How it plays'))}</label></div>
<div class="opts"><label class="check"><input type="checkbox" data-c="filter" ${bank.filter?'checked':''}><span>${L('Filtro según la distancia al Sol','Filter by distance to the Sun')}</span></label><label class="check"><input type="checkbox" data-c="backing" ${backing?'checked':''}><span>${L('Harmonic con acompañamiento de mi pieza','Harmonic with my piece behind it')}</span></label></div>
<div class="opts"><button type="button" class="ghost" data-a="ab">${L('Comparar: ','Compare: ')}${m==='orbital'?L('oír la temperada','hear tempered'):L('oír la orbital','hear orbital')}</button><button type="button" class="ghost" data-a="classic" ${clOk?'':'disabled'} aria-pressed="${m==='classic'}">Natal 1.0${clOk?'':L(' (solo Órbita clásica, Deep Techno o Ambient)',' (Classic orbit, Deep Techno or Ambient only)')}</button></div>
<p class="readout">${m==='orbital'||m==='hybrid'?(isPure?L('Tono puro: ocho senos sin efectos.','Pure tone: eight sines, no effects.'):L('Ya no es tono puro: hay filtro, otra onda o modulación.','No longer pure: a filter, another wave or modulation is on.')):''}</p></div></details>
<details class="sec" data-s="beat" ${secs.has('beat')?'open':''}><summary>${L('Batimiento','Beating')}</summary><div><div class="opts">${sel2('pa',pl,pair[0],L('Primer planeta','First planet'))}${sel2('pb',pl,pair[1],L('Segundo planeta','Second planet'))}</div>
<p>${num(T1[pair[0]].hz)} Hz ${L('y','and')} ${num(T1[pair[1]].hz)} Hz: ${L('la diferencia es','the difference is')} <b>${num(d,6)} Hz</b>, ${L('unos','about')} ${num(d)} ${L('pulsos por segundo','pulses per second')}${d>20?L('. Es demasiado rápido para oírse como pulso.','. That’s too fast to hear as a pulse.'):'.'}</p>
<canvas id="beat" height="96" role="img" aria-label="${L('Envolvente del batimiento','Beating envelope')}"></canvas>
<div class="seg" role="group">${[['jpl','JPL'],['original','Polaris original'],['tempered',L('Temperada','Tempered')]].map(([k,t])=>{let sl=keep&&bank.same&&(k==='tempered'?m==='harmonic':m==='orbital'&&bank.set===k);return `<button type="button" data-a="case:${k}" aria-pressed="${!!sl}">${t}</button>`}).join('')}</div></div></details>
<details class="sec" data-s="chan" ${secs.has('chan')?'open':''}><summary>${L('Ocho canales','Eight channels')}</summary><div><div class="chans">${chans}</div></div></details>
<details class="sec" data-s="seq" ${secs.has('seq')?'open':''}><summary>${L('Secuencia','Sequence')}</summary><div><p class="hint">${L('Sale de los ángulos de los planetas alrededor del Sol. Toca un paso: suena, acento, silencio.','It comes from the angles of the planets around the Sun. Tap a step: on, accent, off.')}</p>
<div class="opts"><label>${L('Cada paso dura','Each step lasts')}${sel2('rate',[[.25,L('un cuarto de tiempo','a quarter of a beat')],[.5,L('medio tiempo','half a beat')],[1,L('un tiempo','one beat')]],bank.rate,L('Duración del paso','Step length'))}</label><label class="r"><span>${L('Largo de nota','Note length')}</span>${rng('gate',bank.gate,10,100,L('Largo de nota','Note length'))}</label></div>
<div class="seqr ${bank.play==='cont'?'dim':''}">${seq}</div></div></details>
<details class="sec" data-s="mod" ${secs.has('mod')?'open':''}><summary>${L('Modulación','Modulation')}</summary><div><p class="hint">${L('Un planeta mueve a otro. La velocidad sale de su rotación y la profundidad, de su inclinación. A la izquierda del centro, el movimiento se invierte.','One planet moves another. The speed comes from its rotation and the depth from its axial tilt. Left of center, the movement is inverted.')}</p>
${routes}<button type="button" class="ghost" data-a="angles">${L('Conectar según mis ángulos','Connect by my angles')}</button><p class="hint" role="status">${angleSay}</p><button type="button" class="ghost" data-a="addroute" ${bank.routes.length>5?'disabled':''}>${L('Agregar conexión','Add connection')}</button></div></details>
<details class="sec" data-s="orb" ${secs.has('orb')?'open':''}><summary>${L('Órbitas','Orbits')}</summary><div><p class="hint">${L('Vista desde arriba del Sol. No está a escala.','Seen from above the Sun. Not to scale.')}</p>
<canvas id="orbits" role="img" aria-label="${L('Posiciones heliocéntricas','Heliocentric positions')}"></canvas><p id="hdate" class="readout"></p>
<div class="opts"><button type="button" class="ghost" data-a="accel">${helioOn?L('Detener el tiempo','Stop time'):L('Acelerar el tiempo','Speed up time')}</button><button type="button" class="ghost" data-a="birth">${L('Volver al nacimiento','Back to birth')}</button></div><label class="r"><span id="hspeed">${speedText()}</span>${rng('speed',$('hs')?.value||40,0,100,L('Velocidad del tiempo','Time speed')).replace('<input','<input id="hs"')}</label></div></details>
<details class="sec" data-s="live" ${secs.has('live')?'open':''}><summary>${L('Llevarlo a Ableton Live','Take it to Ableton Live')}</summary><div><div class="opts"><button type="button" class="ghost" data-a="pack">${L('Afinación y MIDI expresivo (ZIP)','Tuning and expressive MIDI (ZIP)')}${FULL?'':padlock}</button><button type="button" class="ghost" data-a="savep">${L('Guardar preset','Save preset')}</button><button type="button" class="ghost" data-a="loadp">${L('Abrir preset','Open preset')}</button></div>
<label class="check"><input type="checkbox" id="ppers"><span>${L('Incluir en el preset el nombre, la fecha y la ciudad','Include name, date and city in the preset')}</span></label>
<div class="opts"><button type="button" class="ghost" data-a="reset">${L('Restablecer el estudio','Reset the studio')}</button></div></div></details>
`
$('stu').querySelectorAll('.sec').forEach(d=>d.ontoggle=()=>{d.open?secs.add(d.dataset.s):secs.delete(d.dataset.s);beatView();helioFrame()})
if(foc){let q=act.a?'[data-a="'+act.a+'"]':act.c?'[data-c="'+act.c+'"]':'[data-r="'+act.r+'"]';$('stu').querySelector(q)?.focus({preventScroll:true})}
beatView();helioFrame()}

/* ── vistas ── */
function sharp(c){let d=Math.min(3,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}let r=c.getContext('2d');r.setTransform(d,0,0,d,0,0);r.clearRect(0,0,w,h);return [r,w,h]}
function beatView(){let c=$('beat');if(!c||!c.clientWidth||!bank)return;let [r,w,h]=sharp(c),f=pair.map(i=>{let t=TUNE[bank.set][i];return bank.motor==='harmonic'?quantize(t.hz,song,bank.quant).hz:t.hz}),d=Math.abs(f[0]-f[1]),t0=src?now()%1e6:0,span=3
r.strokeStyle=C.violet;r.lineWidth=1.5;r.beginPath();for(let x=0;x<=w;x+=1){let t=t0+x/w*span,a=Math.abs(Math.cos(pi*d*t))*(h/2-6);r.moveTo(x,h/2-a);r.lineTo(x,h/2+a)}r.stroke();r.font=font(500,13);let msg=d<1e-6?L('Sin batimiento: las dos caen en la misma nota','No beating: both land on the same note'):num(d)+' '+L('por segundo','per second')+' · 3 s';r.fillStyle=C.ink;r.fillRect(0,0,r.measureText(msg).width+16,24);r.fillStyle=C.white;r.fillText(msg,8,17)}
const speedDays=()=>10**((+($('hs')?.value||40))/100*3.6),speedText=()=>L('1 segundo = ','1 second = ')+(speedDays()<400?Math.round(speedDays())+L(' días',' days'):(speedDays()/365.25).toFixed(1)+L(' años',' years'))
let hLast=0
function helioFrame(){cancelAnimationFrame(helioRaf);let c=$('orbits');if(!c||!c.clientWidth||!song)return
let [r,w,h]=sharp(c),cx=w/2,cy=h/2,mx=Math.min(w,h)/2-14,date=song.c.when,P=PN(),pos=song.c.h
if(date&&helioT){let d=new Date(date+helioT*864e5);if(d.getUTCFullYear()<2400&&d.getUTCFullYear()>1600)pos=helio(d).h;else helioT=0}
r.strokeStyle='#4b4c56';r.lineWidth=1;pos.forEach((lon,i)=>{let R=mx*(i+1.6)/9.2;r.beginPath();r.arc(cx,cy,R,0,T);r.stroke()})
r.fillStyle=C.white;r.beginPath();r.arc(cx,cy,5,0,T);r.fill();let on=audible(bank)
pos.forEach((lon,i)=>{let R=mx*(i+1.6)/9.2,a=lon*rad,x=cx+Math.cos(a)*R,y=cy-Math.sin(a)*R;r.fillStyle=on[i]?C.acid:'#85868f';r.beginPath();r.arc(x,y,6,0,T);r.fill();r.fillStyle=C.white;r.font=font(500,12);let side=x>cx?1:-1;r.textAlign=side>0?'left':'right';r.textBaseline='middle';let tx=x+side*10,tw=r.measureText(P[i]).width;if(tx+side*tw>w-2||tx+side*tw<2){side=-side;r.textAlign=side>0?'left':'right';tx=x+side*10}r.fillText(P[i],tx,y)})
r.textAlign='left';r.textBaseline='alphabetic'
$('hdate').textContent=!date?L('Posiciones guardadas en el preset o el regalo.','Positions stored in the preset or gift.'):new Date(date+helioT*864e5).toLocaleDateString(L('es-MX','en-US'),{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'})+(helioT?L(' · tu carta sigue fija',' · your chart stays fixed'):L(' · nacimiento',' · birth'))
if(helioOn&&date)helioRaf=requestAnimationFrame(t=>{let dt=Math.min(.1,(t-hLast)/1000||0);hLast=t;helioT+=dt*speedDays();helioFrame()})}

/* ── exportar ── */
async function give(blob,ext){if(IOS){let name=fileName(song,ext);await send(blob,name);await nat('share',{name});return ''}return save(blob,ext)}
async function packTuning(){if(!FULL)return buy();let o=$('ssay');try{let s=scala(bank),t=TUNE[bank.set],lines=['key\tplanet\tHz\tcents from lowest',...s.rows.map(r=>[r.key,r.name,r.hz.toFixed(6),r.cents.toFixed(6)].join('\t'))].join('\n')
let read=L(`Afinación orbital de Polaris\n\n1. polaris-orbital.ascl: arrástralo a la sección Afinaciones del navegador de Ableton Live 12. Las ocho teclas de cada octava son los ocho planetas, del más grave al más agudo.\n2. orbital-mpe.mid: arrástralo a una pista MIDI con un instrumento compatible con MPE y pitch bend de ±48 semitonos. No lo uses junto con el archivo .ascl, porque la afinación se aplicaría dos veces.\n3. polaris-orbital.scl y .kbm: para otros instrumentos que lean Scala. La referencia es la tecla MIDI 48.\n4. planetas.txt: planeta, tecla y Hz.\n\nEl MIDI lleva notas y afinación. No lleva timbres, FM, filtros ni modulaciones: para eso usa el WAV.\n`,`Polaris orbital tuning\n\n1. polaris-orbital.ascl: drag it into the Tunings section of the Ableton Live 12 browser. The eight keys of each octave are the eight planets, from lowest to highest.\n2. orbital-mpe.mid: drag it to a MIDI track with an MPE instrument set to ±48 semitones of pitch bend. Don’t use it together with the .ascl file, or the tuning is applied twice.\n3. polaris-orbital.scl and .kbm: for other instruments that read Scala. The reference is MIDI key 48.\n4. planetas.txt: planet, key and Hz.\n\nThe MIDI carries notes and tuning. It doesn’t carry timbres, FM, filters or modulation: use the WAV for that.\n`)
o.textContent=await give(zip([[L('LEEME.txt','README.txt'),read],['polaris-orbital.ascl',s.ascl],['polaris-orbital.scl',s.scl],['polaris-orbital.kbm',s.kbm],['planetas.txt',lines],['orbital-mpe.mid',mpeBlob(song,bank)]]),'zip')}catch(e){console.error(e);o.textContent=L('No se pudo guardar.','Could not save.')}}
async function exportPreset(){let o=$('ssay');try{let c={...song.c},c2=song.c2&&{...song.c2};for(let x of [c,c2])if(x){delete x.raw;delete x.when}
let b=JSON.parse(JSON.stringify(bank));if(b.motor==='classic')b.motor='natal';b.ch.forEach(x=>delete x.moved);o.textContent=await give(new Blob([savePreset({...song,c,c2},b,$('ppers').checked?{title:song.title,date:v('date'),time:v('time'),city:v('city')}:null)],{type:'application/json'}),'json')}catch(e){console.error(e);o.textContent=L('No se pudo guardar.','Could not save.')}}
