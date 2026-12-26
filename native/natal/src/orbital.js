/* Polaris · Planetary Synthesis Engine
   Periodos sidéreos y rotación: JPL, ssd.jpl.nasa.gov/planets/phys_par.html (años julianos de 365.25 d; rotación en días, negativa = retrógrada).
   Inclinación axial (grados) y excentricidad: NASA NSSDCA, Planetary Fact Sheet. Distancia al Sol: Astronomy Engine, en la fecha de la carta (UA). */
const ORB={
years:[.2408467,.61519726,1.0000174,1.8808476,11.862615,29.447498,84.016846,164.79132],
days:[87.969,224.701,365.256,686.98,4332.59,10759.22,30685,60189],
spin:[58.6462,-243.018,.99726968,1.02595676,.41354,.44401,-.71833,.67125],
tilt:[.034,177.4,23.4,25.2,3.1,26.7,97.8,28.3],ecc:[.206,.007,.017,.094,.049,.052,.047,.010],
body:'Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune'.split(' ')}
const WAVES=['sine','triangle'],ROUTES=['amp','pan','cut','pitch','fm'],MOTORS=['natal','orbital','harmonic','hybrid','classic']

function tuning(days){
if(!Number.isFinite(days)||days<=0)throw new RangeError('Periodo inválido')
let T0=days*86400,octaves=Math.ceil(Math.log2(130*T0)),hz=2**octaves/T0,m=69+12*Math.log2(hz/440),midi=Math.round(m)
return {days,octaves,hz,midi,cents:(m-midi)*100,tempered:440*2**((midi-69)/12)}}
const TUNE={jpl:ORB.years.map(y=>tuning(y*365.25)),original:ORB.days.map(tuning)}

/* Longitud y distancia heliocéntricas, todas en la eclíptica de la fecha */
function helio(d){let h=[],r=[];for(let b of ORB.body){let v=A.HelioVector(b,d);h.push(Math.round(A.Ecliptic(v).elon*100)/100%360);r.push(Math.round(v.Length()*10000)/10000)}return {h,r}}

/* Nota permitida más cercana, en cents: cromática o dentro de la escala natal */
function quantize(hz,s,mode){
let m=69+12*Math.log2(hz/440),k=Math.round(m)
if(mode==='scale'){let set=SCALES[s.mode].map(x=>(x+s.root)%12),best=null;for(let n=k-4;n<=k+4;n++)if(set.includes(mod(n,12))&&(best===null||Math.abs(n-m)<Math.abs(best-m)))best=n;k=best}
return {midi:k,cents:(m-k)*100,hz:440*2**((k-69)/12)}}

const logmap=(x,a,b,y,z)=>y*(z/y)**(Math.log(Math.max(a,Math.min(b,x))/a)/Math.log(b/a))
/* asignaciones creativas, con sus límites */
const lfoHz=i=>logmap(Math.abs(ORB.spin[i]),.41,243.1,6,.08),lfoSign=i=>ORB.spin[i]<0?-1:1
const depthOf=i=>.15+.85*Math.sin(ORB.tilt[i]*pi/180),fmIndex=i=>Math.min(2,ORB.ecc[i]/.206*2),cutoff=au=>logmap(au,.3,31,6000,420)

/* Patrón inicial: el ángulo heliocéntrico decide el primer paso; los planetas rápidos golpean más seguido */
function natalPattern(h){
let hits=[6,5,4,3,2,2,1,1];return h.map((lon,i)=>{let row=Array(16).fill(0),n=hits[i],first=Math.floor(lon/22.5)
let near=Math.min(...h.filter((_,j)=>j!==i).map(x=>Math.abs(mod(x-lon+180,360)-180)))
for(let k=0;k<n;k++)row[(first+Math.round(k*16/n))%16]=k?70:near<15?100:85;return row})}
/* Separación angular → relación: los ángulos heliocéntricos de tu fecha conectan pares de planetas. El rápido mueve al lento */
function angleRoutes(h){
let rel=[[0,'amp',60],[60,'cut',45],[90,'fm',30],[120,'pan',55],[180,'pan',-80]],out=[]
h.forEach((a,i)=>h.forEach((b,j)=>{if(j<=i)return;let d=Math.abs(mod(a-b+180,360)-180);for(let [x,dst,amt] of rel){let o=Math.abs(d-x);if(o<=8)out.push({o,x,r:{on:true,src:i,to:j,dst,amt}})}}))
return out.sort((a,b)=>a.o-b.o).slice(0,4)}
function newBank(s){return {motor:'natal',set:'jpl',mix:25,quant:'chromatic',play:'seq',filter:false,same:false,rate:.5,gate:80,
ch:ORB.years.map((_,i)=>({mute:false,solo:false,gain:80,pan:Math.round(60*Math.sin(s.c.h[i]*pi/180)),oct:0,wave:'sine'})),pat:natalPattern(s.c.h),routes:[]}}

const audible=b=>{let solo=b.ch.some(c=>c.solo);return b.ch.map(c=>!c.mute&&(!solo||c.solo)&&c.gain>0)}
/* qué suena y cuándo, en segundos: lo usan el audio y el MIDI con expresión */
function bankEvents(s,b){
let on=audible(b),out=[],end=s.len-.05
if(b.play==='cont'){let order=s.c.h.map((x,i)=>[x,i]).filter(([,i])=>on[i]).sort((a,c)=>a[0]-c[0]).map(x=>x[1]);order.forEach((i,k)=>out.push({i,t:b.same?0:k*Math.min(1.5,s.len*.04),e:end,v:1}))}
else{let step=b.rate*s.beat;for(let i=0;i<8;i++)if(on[i])for(let k=0;k*step<end-.1;k++){let v=b.pat[i][k%16];if(!v)continue;let gap=1;while(gap<16&&!b.pat[i][(k+gap)%16])gap++;out.push({i,t:k*step,e:Math.min(end,(k+gap*b.gate/100)*step),v:v/100})}}
return out.sort((a,c)=>a.t-c.t||a.i-c.i)}
const pure=b=>!b.filter&&!b.routes.some(r=>r.on&&r.amt)&&b.ch.every((c,i)=>!audible(b)[i]||c.wave==='sine')

/* q={len,events,ch:[{hz,phase,gain,pan,wave,cut,routes}]}. Sin rutas ni filtro cada canal es sin(2πft+φ) con envolvente. */
function* bankSteps(q){
const N=Math.round(q.len*rate),L=new Float32Array(N),R=new Float32Array(N),W=2*pi/rate,ang=p=>(p+1)*pi/4
let live=[...new Set(q.events.map(e=>e.i))],sl=0,sr=0;for(let i of live){let c=q.ch[i];sl+=c.gain*Math.cos(ang(c.pan));sr+=c.gain*Math.sin(ang(c.pan))}
let k=.85/Math.max(.35,sl,sr),done=0
for(let i of live){
let c=q.ch[i],w=c.hz*W,ev=q.events.filter(e=>e.i===i),mods=c.routes,plain=!mods.length&&!c.cut&&c.wave==='sine',A0=c.gain*k,gl=Math.cos(ang(c.pan)),gr=Math.sin(ang(c.pan))
for(let e of ev){
let a=Math.round(e.t*rate),z=Math.min(N,Math.round(e.e*rate)),n=z-a,at=Math.min(n/3,rate*(e.e-e.t>3?.6:.03)),re=Math.min(n/3,rate*(e.e-e.t>3?1.2:.14)),lo=0,l2=0,dev=0
for(let j=0;j<n;j++){
let t=a+j,g=(j<at?.5-.5*Math.cos(pi*j/at):1)*(n-j<re?.5-.5*Math.cos(pi*(n-j)/re):1)*e.v*A0,x
if(plain){x=Math.sin(c.phase+w*t)*g;L[t]+=x*gl;R[t]+=x*gr;continue}
let ph=c.phase+w*t,amp=1,pan=c.pan,cut=c.cut
for(let m of mods){
if(m.dst==='fm'){ph+=m.amt*m.index*Math.sin(m.w*t+m.phase);continue}
let v=m.sign*Math.sin(m.lfo*W*t)*m.depth*m.amt
if(m.dst==='amp')amp*=1-.5*Math.abs(m.depth*m.amt)+.5*v
else if(m.dst==='pan')pan=Math.max(-1,Math.min(1,pan+v))
else if(m.dst==='cut')cut=Math.min(9000,Math.max(80,(cut||1800)*2**(2*v)))
else if(m.dst==='pitch')dev+=w*(2**(v*50/1200)-1)}
ph+=dev
x=c.wave==='triangle'?(Math.sin(ph)-Math.sin(3*ph)/9+Math.sin(5*ph)/25-Math.sin(7*ph)/49+Math.sin(9*ph)/81)*.82:Math.sin(ph)
if(cut){let f=1-Math.exp(-W*cut);lo+=(x-lo)*f;l2+=(lo-l2)*f;x=l2}
x*=g*amp;L[t]+=x*Math.cos(ang(pan));R[t]+=x*Math.sin(ang(pan))}
if(!(++done&7))yield done/q.events.length}}
Object.assign(q,{L,R})}

function bankJob(s,b,tempered){
let on=audible(b),ch=b.ch.map((c,i)=>{let t=TUNE[b.set][i],hz=(tempered?quantize(t.hz,s,b.quant).hz:t.hz)*2**c.oct,phase=b.same?0:s.c.h[i]*pi/180
return {hz,phase,gain:c.gain/100,pan:c.pan/100,wave:c.wave,cut:b.filter?cutoff(s.c.r[i]):0,routes:b.routes.filter(r=>r.on&&r.amt&&r.to===i&&(r.dst!=='fm'||r.src!==i)).map(r=>({dst:r.dst,amt:r.amt/100,index:fmIndex(r.src),lfo:lfoHz(r.src),sign:lfoSign(r.src),depth:depthOf(r.src),w:TUNE[b.set][r.src].hz*2**b.ch[r.src].oct*2*pi/rate,phase:b.same?0:s.c.h[r.src]*pi/180}))}})
return {len:s.len,events:bankEvents(s,b).filter(e=>on[e.i]),ch}}
async function renderBank(q){
let worker,url;try{
if(typeof Worker==='undefined')throw 0
url=URL.createObjectURL(new Blob(['const rate=44100,pi=Math.PI;'+bankSteps+';onmessage=e=>{let q=e.data;for(const _ of bankSteps(q));postMessage({L:q.L,R:q.R},[q.L.buffer,q.R.buffer])}'],{type:'text/javascript'}));worker=new Worker(url)
Object.assign(q,await new Promise((ok,no)=>{worker.onmessage=e=>ok(e.data);worker.onerror=no;worker.postMessage(q)}))
}catch{let m=performance.now();for(const _ of bankSteps(q))if(performance.now()-m>24){await new Promise(r=>setTimeout(r));m=performance.now()}}finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}
return q}

/* pesos de cada capa: potencia constante y extremos en cero exacto */
function weights(b,backing){
let x=b.mix/100,w=x<=0?[1,0]:x>=1?[0,1]:[Math.cos(x*pi/2),Math.sin(x*pi/2)]
return b.motor==='natal'?{N:1}:b.motor==='classic'?{C:1}:b.motor==='orbital'?{O:1}:b.motor==='harmonic'?(backing?{N:w[0],H:w[1]}:{H:1}):{N:w[0],O:w[1]}}
const peakOf=(L,R)=>{let p=0;for(let j=0;j<L.length;j++){let a=Math.abs(L[j]),b=Math.abs(R[j]);if(a>p)p=a;if(b>p)p=b}return p}

/* ── exportaciones ── */
/* MPE: zona baja, canal 1 maestro, un canal por planeta (2 a 9), pitch bend de ±48 semitonos como pide Ableton Live */
function mpeBlob(s,b){
let by=(v,n)=>Array.from({length:n},(_,i)=>v>>8*(n-i-1)&255),vl=x=>{let r=[x&127];while(x>>>=7)r.unshift(128|x&127);return r},tk=t=>Math.round(t/s.beat*480),end=tk(s.len),ev=[],asc=t=>[...t].map(c=>c.charCodeAt(0))
let setup=[[0,0xB0,101,0],[0,0xB0,100,6],[0,0xB0,6,8]];for(let c=1;c<=8;c++)setup.push([0,0xB0+c,101,0],[0,0xB0+c,100,0],[0,0xB0+c,6,48],[0,0xB0+c,38,0],[0,0xB0+c,101,127],[0,0xB0+c,100,127])
for(let e of bankEvents(s,b)){let t=TUNE[b.set][e.i],c=e.i+1,n=t.midi+12*b.ch[e.i].oct,bend=Math.max(0,Math.min(16383,8192+Math.round(t.cents/4800*8192))),on=tk(e.t)+12,off=Math.max(on+1,tk(e.e))
ev.push([on-6,2,0xE0+c,bend&127,bend>>7],[on,3,0x90+c,n,Math.max(1,Math.min(127,Math.round(e.v*b.ch[e.i].gain*1.2)))],[off,0,0x80+c,n,64],[off+2,1,0xE0+c,0,64])}
ev.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);let last=0,arr=[0,255,3,7,...asc('Orbital')];for(let [t,...d] of setup)arr.push(...vl(t),...d);for(let [t,,...d] of ev){t=Math.min(t,end);arr.push(...vl(t-last),...d);last=t}arr.push(...vl(end-last),255,47,0)
let tempo=[0,255,81,3,...by(Math.round(s.beat*1e6),3),0,255,88,4,4,2,24,8,...vl(end),255,47,0]
return Uint8Array.from([77,84,104,100,0,0,0,6,0,1,0,2,1,224,77,84,114,107,...by(tempo.length,4),...tempo,77,84,114,107,...by(arr.length,4),...arr])}
function scala(b){
let P=TUNE[b.set].map((t,i)=>({i,hz:t.hz})).sort((x,y)=>x.hz-y.hz),ref=P[0].hz,ct=P.map(x=>1200*Math.log2(x.hz/ref)),nm=P.map(x=>ORB.body[x.i]),src=b.set==='jpl'?'JPL sidereal periods':'Polaris original periods'
let pitches=ct.slice(1).map(x=>' '+x.toFixed(6)).join('\n')+'\n 2/1\n',head=`Polaris orbital octaves (${src})\n 8\n!\n`
return {scl:'! polaris-orbital.scl\n!\n'+head+pitches,
ascl:'! polaris-orbital.ascl\n!\n'+head+pitches+`!\n! @ABL REFERENCE_PITCH 3 0 ${ref.toFixed(6)}\n! @ABL NOTE_NAMES ${nm.join(' ')}\n! @ABL SOURCE Polaris Sound Lab, computed from ${src}\n! @ABL LINK https://ssd.jpl.nasa.gov/planets/phys_par.html\n`,
kbm:`! polaris-orbital.kbm\n! map size\n8\n! first and last MIDI note\n0\n127\n! middle note: scale degree 0\n48\n! reference note and its frequency in Hz\n48\n${ref.toFixed(6)}\n! scale degree of the octave\n8\n! mapping\n0\n1\n2\n3\n4\n5\n6\n7\n`,
rows:P.map((x,k)=>({key:48+k,name:nm[k],hz:x.hz,cents:ct[k]}))}}
function zip(files){
let tab=zip.t??=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),crc=u=>{let c=~0;for(let x of u)c=tab[(c^x)&255]^c>>>8;return ~c>>>0}
let le=(v,n)=>Array.from({length:n},(_,i)=>v>>>8*i&255),parts=[],dir=[],at=0
for(let [name,data] of files){let u=typeof data==='string'?new TextEncoder().encode(data):data,n=[...new TextEncoder().encode(name)],h=[...le(20,2),...le(2048,2),0,0,0,0,...le(0x5D99,2),...le(crc(u),4),...le(u.length,4),...le(u.length,4),...le(n.length,2),0,0];let loc=Uint8Array.from([80,75,3,4,...h,...n]);parts.push(loc,u);dir.push(...[80,75,1,2,20,0,...h,0,0,0,0,0,0,0,0,0,0,...le(at,4),...n]);at+=loc.length+u.length}
return new Blob([...parts,Uint8Array.from(dir),Uint8Array.from([80,75,5,6,0,0,0,0,...le(files.length,2),...le(files.length,2),...le(dir.length,4),...le(at,4),0,0])],{type:'application/zip'})}

/* ── preset: se valida campo por campo; nada importado se ejecuta ── */
function savePreset(s,b,personal){return JSON.stringify({app:'Polaris Natal Synth',schema:1,tuning:{set:b.set,reference:440},bank:b,piece:{style:s.style,tempo:s.tempo,bars:s.bars,mix:s.mix,chart:s.c,chart2:s.c2},...(personal?{personal}:{})},null,1)}
function readPreset(t){
if(t.length>200000)throw Error('size');let j=JSON.parse(t),n=(x,a,b)=>{if(typeof x!=='number'||!(x>=a&&x<=b))throw Error('range');return x},one=(x,l)=>{if(!l.includes(x))throw Error('value');return x},arr=(x,k)=>{if(!Array.isArray(x)||x.length!==k)throw Error('list');return x},B=x=>x===true
if(j?.app!=='Polaris Natal Synth'||j.schema!==1)throw Error('schema')
let b=j.bank,p=j.piece,C=c=>c?{p:arr(c.p,10).map(x=>n(x,0,360)),asc:c.asc===null?null:n(c.asc,0,360),seed:Math.round(n(c.seed,0,16777215)),h:arr(c.h,8).map(x=>n(x,0,360)),r:arr(c.r,8).map(x=>n(x,.2,35))}:null
return {bank:{motor:one(b.motor,MOTORS.slice(0,4)),set:one(b.set,['jpl','original']),mix:n(b.mix,0,100),quant:one(b.quant,['chromatic','scale']),play:one(b.play,['seq','cont']),filter:B(b.filter),same:B(b.same),rate:one(b.rate,[.25,.5,1]),gate:n(b.gate,10,100),
ch:arr(b.ch,8).map(c=>({mute:B(c.mute),solo:B(c.solo),gain:n(c.gain,0,100),pan:n(c.pan,-100,100),oct:Math.round(n(c.oct,-1,3)),wave:one(c.wave,WAVES)})),pat:arr(b.pat,8).map(r=>arr(r,16).map(x=>n(x,0,100))),
routes:(Array.isArray(b.routes)?b.routes:[]).slice(0,6).map(r=>({on:B(r.on),src:Math.round(n(r.src,0,7)),to:Math.round(n(r.to,0,7)),dst:one(r.dst,ROUTES),amt:n(r.amt,-100,100)}))},
q:{c:C(p.chart)||(()=>{throw Error('chart')})(),c2:C(p.chart2),style:Math.round(n(p.style,0,5)),tempo:n(p.tempo,60,150),bars:one(p.bars,[0,32,64]),mix:arr(p.mix,4).map(x=>n(x,0,100)),title:String(j.personal?.title||'').slice(0,42)}}}

/* ── motor Natal 1.0, sin cambios: misma mezcla, misma semilla, misma síntesis que la primera versión ── */
const Classic=(()=>{
const mixOf=[0,1,0,1,2,1,2,2,1,3]
function score(q){
let p=q.p,root=Math.floor(p[0]/30),mode=Math.floor(p[1]/30)%3,scale=[[0,2,3,5,7,9,10],[0,2,3,5,7,8,10],[0,2,4,6,7,9,11]][mode],style=q.style,tempo=q.tempo,beat=60/tempo,len=q.bars?q.bars*4*beat:30
let sky=q.sky,seed=Math.floor(sky*100+q.lat*421+p[1]*1200),rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
let events=[],degree=n=>scale[mod(n,7)]+12*Math.floor(n/7),tones=p.map(x=>Math.floor(x*7/30)%7),g=mixOf.map(i=>q.mix[i]/100)
let add=(i,t,n,l,u)=>{if(t*beat>=len||!g[i])return;events.push({i,t,n,l:Math.min(l,len/beat-t),u:u*g[i]})}
let phrase=Array.from({length:16},(_,i)=>Math.floor(rand()*5)+tones[0]-2)
for(let bar=0;bar<len/beat/4;bar++){
let t=bar*4,ch=[0,-2,tones[3]%3+1,-3][Math.floor(bar/2)%4],base=48+root,k=n=>base+degree(ch+n),full=len===30||bar>=4&&bar<len/beat/4-4,breakdown=len>30&&bar%32>=24&&bar%32<28
for(let j of [0,2,4])add(j===0?1:3,t,k(j),4,.31)
add(8,t,k(7+tones[8]%3),3.95,.17)
for(let j=0;j<16;j++){
let at=t+j/4,step=j%4
if(style!==2&&full&&!breakdown){
if(step===0&&(style===1||j!==12||bar%2))add(4,at,36,.75,.84+.15*Math.cos(p[4]*pi/180+j))
if(step===2||step===3&&rand()<.12+p[6]/1800)add(6,at,42,.22,step===2?.5:.23)
if(j%8===4&&style===1)add(7,at,38,.31,.42+.14*Math.sin(p[7]*pi/180+bar))}
if(j===0||style!==2&&(step===2&&rand()<.55+p[9]/1000))add(9,at+(style===1?.05:0),k(j===14?4:0)-12,style===2?3.8:.44,.72)
if(full&&j%2===0&&rand()<(style===2?.2:.75))add(2,at,k([0,4,7,2][(j/2+tones[2])%4]+7),.34,.36)
if(j%4===0&&(j===0||rand()<.48)){
let n=k(phrase[(bar%4)*4+j/4]+7);add(0,at,n,1.1,.59);add(5,at+.75,n,.78,.19+p[5]/3000)}
}}
return {events,beat,len,p,tempo,style,sky,lat:q.lat}}
function* synthSteps(s){
let N=Math.round(s.len*rate),L=new Float32Array(N),R=new Float32Array(N),noise=17,done=0
for(let {i,t,n,l,u} of s.events){
let a=Math.round(t*s.beat*rate),dur=l*s.beat,pan=.48*Math.sin((s.p[i]+s.sky+s.lat)*pi/180)*(i===9||i===4?0:1),f=T*440*2**((n-69)/12),pad=[1,3,8].includes(i),end=Math.min(N-a,Math.floor((dur+(pad?.62:.08))*rate))
for(let j=0;j<end;j++){
let x=j/rate,h=f*x,z
if(i===4)z=Math.sin(298*x+12*(1-Math.exp(-42*x)))*Math.exp(-11*x)
else if(i===6||i===7){noise=Math.imul(16807,noise)|0;z=(noise/2147483648)*Math.exp(-(i===6?44:24)*x)*.51}
else if(pad)z=(Math.sin(h)+.52*Math.sin(h*1.004)+.18*Math.sin(2*h))*.49*Math.min(1,x*4)
else z=Math.sin(h+(i===9?.75:1.7+s.style*.4)*Math.exp(-9*x)*Math.sin(h*2))*Math.exp(-(i===9?3:i===2?11:4)*x)*Math.min(1,x*240)
z*=u*Math.min(1,(end-j)/(rate*(pad?.62:.077)));L[a+j]+=z*(1-pan);R[a+j]+=z*(1+pan)
}
yield .92*++done/s.events.length}
let lag=Math.round(s.beat*.75*rate),bins=480,peaks=new Array(bins).fill(0)
for(let j=0;j<N;j++){
let fade=Math.min(1,(N-j)/rate/1.4,j/400)
L[j]=Math.tanh(.79*L[j]+(j>=lag?.24*R[j-lag]:0))*fade
R[j]=Math.tanh(.79*R[j]+(j>=lag?.24*L[j-lag]:0))*fade
let b=Math.floor(j*bins/N);peaks[b]=Math.max(peaks[b],Math.abs(L[j]),Math.abs(R[j]))
if(!(j&262143))yield .92+.08*j/N}
Object.assign(s,{L,R,peaks})}
return {score,synthSteps}})()
