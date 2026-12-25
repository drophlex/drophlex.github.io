/* Polaris Natal Synth 2 · de carta a partitura, de partitura a sonido. Sin azar: misma carta y ajustes, misma pieza. */
const A=Astronomy,pi=Math.PI,T=2*pi,rate=44100,mod=(x,m)=>(x%m+m)%m
const bodies='Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto'.split(' ')
/* deslizador de cada voz: 0 melodías, 1 atmósfera, 2 percusión, 3 bajo. La voz 10 es el Sol de la segunda carta del dúo. */
const mixOf=[0,1,0,1,2,0,2,2,1,3,0]
const STYLES=[{n:'Órbita clásica',e:'Classic orbit',bpm:108},{n:'Deep Techno',bpm:126},{n:'Ambient',bpm:76},{n:'Lo-fi',bpm:82},{n:'Electro',bpm:132},{n:'Cuna',e:'Lullaby',bpm:72}]

function instants(date,time,tz){
let wall=Date.parse(date+'T'+time+':00Z')
let f=new Intl.DateTimeFormat('sv-SE',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
let local=t=>Date.parse(f.format(t).replace(' ','T')+':00Z')
return [...new Set([-1,0,1].map(d=>wall+d*86400000).map(t=>wall+t-local(t)).filter(t=>local(t)===wall))].sort((a,b)=>a-b)}

/* Carta: longitudes eclípticas geocéntricas tropicales, ascendente (si hay hora) y semilla. */
function chartOf(d,lat,lon,timed=true){
let p=bodies.map(x=>A.Ecliptic(A.GeoVector(x,d,true)).elon),sky=mod(A.SiderealTime(d)*15+lon,360),r=pi/180
let e=(23.43929-.0130042*(d-Date.UTC(2000,0,1,12))/3155760e6)*r,asc=null
if(timed&&Math.abs(lat)<66)asc=mod(Math.atan2(Math.cos(sky*r),-(Math.sin(sky*r)*Math.cos(e)+Math.tan(lat*r)*Math.sin(e)))/r,360)
return {when:+d,raw:{p,sky,lat},...helio(d),p:p.map(x=>Math.round(mod(x,360)*100)/100%360),asc:asc===null?null:Math.round(asc*100)/100%360,seed:Math.abs(Math.floor(sky*100+lat*421+p[1]*1200))%16777216}}

const SCALES=[[0,2,4,6,7,9,11],[0,2,3,5,7,9,10],[0,2,4,5,7,9,10],[0,2,3,5,7,8,10]] /* fuego lidio, tierra dórico, aire mixolidio, agua menor */
const PROG=[
[[0,1,0,1],[0,4,1,0],[0,1,5,4],[0,5,1,4],[0,1,2,5],[5,1,0,0],[0,2,1,4],[0,4,5,1]],
[[0,3,0,6],[0,3,6,3],[0,2,3,0],[0,6,3,3],[0,1,3,0],[0,4,3,6],[0,3,2,6],[0,0,3,3]],
[[0,6,3,0],[0,3,6,3],[0,4,3,0],[0,6,0,3],[0,1,3,0],[0,3,4,6],[3,0,6,0],[0,5,3,6]],
[[0,5,2,6],[0,3,5,4],[0,6,5,6],[5,6,0,0],[0,2,5,3],[0,5,3,6],[0,3,6,2],[0,0,5,6]]]
/* ritmos de melodía sobre dos compases, en dieciseisavos: [inicio, duración] */
const RHY=[
[[0,3],[3,3],[6,6],[14,2],[16,3],[19,3],[22,8]],[[0,6],[6,2],[8,6],[16,4],[20,4],[24,6]],[[2,2],[4,4],[10,2],[12,4],[18,2],[20,8]],
[[0,4],[6,2],[8,3],[11,5],[16,8]],[[0,2],[2,2],[4,6],[12,4],[16,2],[18,2],[20,10]],[[0,8],[10,2],[12,4],[16,6],[22,2],[24,6]],
[[4,2],[6,2],[8,6],[16,3],[19,3],[22,2],[24,6]],[[0,3],[4,3],[8,3],[12,3],[16,12]],[[0,12],[12,4],[16,6],[24,6]],[[3,3],[6,4],[12,3],[16,4],[22,3],[26,5]]]
const ARP=[[0,1,2,3],[3,2,1,0],[0,2,1,3],[0,2,4,2],[0,3,1,4,2,3],[4,3,2,1,0,2],[0,0,2,3,1,1,4,2],[0,4,1,3,2,4,1,3]]
const KICK=[[[0,6,10],[0,7,10],[0,3,8,11],[0,6,8,14]],[[0,4,8,12]],[],[[0,7,10],[0,5,10],[0,3,10],[0,8,11]],[[0,6,10],[0,3,10],[0,10,11],[0,6,9,14]],[]]
const BASS=[[[0,6,10],[0,3,8,14],[0,8,11],[0,6,12]],[[2,6,10,14],[2,3,6,10,11,14],[3,6,11,14],[2,7,10,15]],[[0]],[[0,7,10],[0,10],[0,6,8],[0,3,10]],[[0,3,6,8,10,14],[0,2,6,8,11,14],[0,3,4,8,10,13],[0,6,7,10,12,15]],[[0,8]]]

/* q = {c,c2,style,tempo,bars,mix:[4],title} */
function score(q){
let c=q.c,b=q.c2||null,p=c.p,style=q.style,tempo=q.tempo,beat=60/tempo,duo=!!b
let s=(q.c.seed^(b?Math.imul(b.seed+1,2654435):0)^Math.imul(style+1,40503))>>>0,rand=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
let sg=x=>Math.floor(x/30),pick=(x,n)=>Math.floor(mod(x,30)/30*n)%n
let root=sg(p[0]),mode=sg((b||c).p[1])%4,scale=SCALES[mode],deg=n=>scale[mod(n,7)]+12*Math.floor(n/7),base=48+(root>7?root-12:root)
let progA=PROG[mode][Math.floor(p[3]/45)],progB=PROG[mode][b?Math.floor(b.p[3]/45):(Math.floor(p[3]/45)+3+sg(p[5]))%8]
if(progA===progB)progB=PROG[mode][(PROG[mode].indexOf(progA)+3)%8]
let bars=q.bars||Math.max(6,Math.floor((30-2.6)/(4*beat)/2)*2),len=q.bars?bars*4*beat+3.5:30
/* el ascendente decide la entrada: cardinal directa, fijo por capas, mutable con la melodía sola */
let entry=c.asc===null?1:sg(c.asc)%3
let plan=q.bars?(bars===32?[['in',4],['a',8],['break',4],['b',8],['a2',4],['out',4]]:[['in',8],['a',8],['a2',8],['break',8],['b',16],['a2',8],['out',8]]):[['in',2],['a',Math.floor((bars-4)/4)*2],['b',bars-4-Math.floor((bars-4)/4)*2],['out',2]]
let at=[],k0=0;for(let [n,l] of plan){for(let i=0;i<l;i++)at.push({n,i,l});k0+=l}
let hook=q.bars?(plan[0][1])*4*beat:0
let on={in:[[1,4,6,9,8],[1,8,2],[0,1,8]][entry],a:[0,1,3,4,6,7,8,9,10],a2:[0,1,2,3,4,5,6,7,8,9,10],b:[0,1,2,3,4,5,6,7,8,9,10],break:[0,1,2,5,8,10],out:[1,2,8,3]}
if(!q.bars)on.a=on.a2
let g=mixOf.map(i=>q.mix[i]/100),ev=[],ends=bars*4
let add=(i,t,n,l,u,x)=>{if(!g[i]||t>=ends-.01)return;ev.push({i,t:Math.round(t*960)/960,n:Math.round(n),l:Math.max(.06,l),u:Math.min(1,u*g[i]),...(x?{x}:{})})}
let swing=[.02,.03,0,.11,.02,0][style],st=k=>k/4+(k%2?swing:0)
/* acorde con enlace de voces: cada nota busca la octava más cercana al centro */
let chord=(d,n,mid)=>Array.from({length:n},(_,k)=>{let x=base+deg(d+2*k);while(x<mid-7)x+=12;while(x>=mid+7)x-=12;return x}).sort((a,b)=>a-b)
let near=(n,set)=>set.reduce((a,x)=>Math.abs(x-n)<Math.abs(a-n)?x:a)
/* melodía de 8 compases: idea, respuesta, desarrollo, cierre */
function tune(ch,shift){
let hi=pick(ch.p[0],3)+shift,r1=RHY[(sg(ch.p[2])+pick(ch.p[2],3))%RHY.length],r2=RHY[(sg(ch.p[4])+5)%RHY.length],lead=[4,2,0,6,1,5][sg(ch.p[0])%6]
let walk=r=>{let d=lead,o=[];for(let [a,l] of r){o.push([a,l,d]);let j=[-1,1,-2,2,-1,1,3,-3][Math.floor(rand()*8)];if(d>7)j=-Math.abs(j);if(d<0)j=Math.abs(j);d+=j}return o}
let a=walk(r1),d=walk(r2),out=[],put=(m,bar,up,close)=>m.forEach(([x,l,n],i)=>out.push({bar:bar+(x>>4),k:x&15,l,n:close&&i===m.length-1?0:close&&i===m.length-2?1:n+up}))
put(a,0,0);put(a.map((e,i)=>i>=a.length-2?[e[0],e[1],e[2]+(rand()<.5?2:-1)]:e),2,0);put(d,4,pick(ch.p[5],2)+1);put(a,6,0,true)
return out.map(e=>({...e,hi}))}
let mA=tune(c,0),mB=duo?tune(b,0):tune({...c,p:p.map((x,i)=>i===2?p[3]:i===4?p[1]:x)},0)
let sparse=[1,.62,.5,.8,.7,.85][style],lead=60+(style===5?12:style===3?5:7)
let sing=(i,m,bar,t,ct,u)=>{for(let e of m)if(e.bar===bar%8&&(e.k%8===0||rand()<sparse)){
let n=base+deg(e.n)+12;while(n<lead)n+=12;while(n>lead+14)n-=12;if(e.k%4===0||e.l>4){let set=[-12,0,12,24].flatMap(o=>ct.map(x=>x+o));let y=near(n,set);if(Math.abs(y-n)<3)n=y}
let l=e.l/4*(style===2?1.8:.95);add(i,t+st(e.k),n,l,u*(e.k%4?.82:1));if(i===0&&!duo&&e.l>=3&&at[barNow].n!=='in')add(5,t+st(e.k)+.75,n+(p[5]>180?12:0),l*.8,.16+p[5]/3000)}}
let barNow=0,kits=KICK[style],bs=BASS[style],arpA=ARP[(sg(p[2])+pick(p[2],8))%8],arpB=b?ARP[(sg(b.p[2])+pick(b.p[2],8))%8]:arpA
for(let bar=0;bar<bars;bar++){
barNow=bar
let S=at[bar],has=i=>on[S.n].includes(i),t=bar*4,B=S.n==='b',prog=B?progB:progA,last=bar===bars-1,rate2=style===1||style===4||style===2?2:1,d=last?0:prog[Math.floor(bar/rate2)%4]
let who=B&&b?b:c,rich=[4,4,5,4,3,3][style],pad=chord(d,rich,58),ct=chord(d,3,60),fill=S.i===S.l-1&&!last&&['a','a2','b'].includes(S.n)
if(last){pad.forEach(n=>add(1,t,n,5,.3));ct.forEach(n=>add(3,t,n,3,.34));add(0,t,near(lead+5,[0,12,24].map(o=>base+o)),3.5,.6);if(duo)add(10,t,near(lead+9,[0,12,24].map(o=>base+deg(2)+o)),3.5,.55);add(9,t,base-12,3.5,.7);continue}
if(has(1)&&(rate2===1||bar%2===0||S.i===0))pad.forEach((n,k)=>add(1,t,n,4*(rate2===2&&bar%2===0&&S.i<S.l-1?2:1),.27+.03*Math.cos(k+p[1])))
if(has(8)&&bar%2===0)add(8,t,base+24+deg(d+[0,2,4][Math.floor(p[8]/10)%3]),7.6,.16)
if(has(3)){
if(style===1){let q3=[[3,10],[2,7,14],[6,11],[3,6,12]][pick(p[3],4)];q3.forEach((k,j)=>ct.forEach(n=>add(3,t+st(k),n,.3,j?.3:.38)))}
else if(style===3){let q3=[[0,10],[0,7],[0,6,14],[2,8]][pick(p[3],4)];q3.forEach((k,j)=>chord(d,4,62).forEach((n,m)=>add(3,t+st(k)+m*.012,n,j?1.2:1.7,.34-.05*j)))}
else if(style===5)ct.forEach((n,m)=>add(3,t+m*.5+(bar%2?2:0),n,1.6,.26))
else if(style!==2)ct.forEach(n=>add(3,t+st([0,6,8,10][pick(p[3],4)]),n,1.5,.3))}
if(has(0)||has(10)){
let m=B&&!duo?mB:mA
if(!duo)sing(0,m,bar-(bar-S.i),t,ct,.6)
else{let turn=Math.floor(S.i/2)%2,both=S.n==='a2'||S.n==='b'&&S.i>=S.l/2
if(!turn||both)sing(0,mA,S.i,t,ct,both?.52:.6)
if(turn||both)sing(10,mB,S.i+(both?0:6),t,ct,both?.46:.58)}}
if(has(2)){let set=[...chord(d,3,64),...chord(d,3,76)],a=B?arpB:arpA,step=[1,1,4,2,1,2][style],dens=[.8,.42,.7,.45,.72,.75][style]*(S.n==='in'||S.n==='out'?.7:1)
for(let k=0;k<16;k+=step)if(rand()<dens||k%8===0)add(2,t+st(k),set[a[(k/step+(bar%2)*2)%a.length]%set.length],step*.22,(k%4?.24:.34))}
if(has(9)){let pt=bs[Math.floor(who.p[9]/7+pick(who.p[4],4))%bs.length],lo=d>3?-7:0;pt.forEach((k,j)=>{if(style===5||style===2||k%8===0||rand()<.6+p[9]/1000)add(9,t+st(k),base-12+deg(d+lo+(j&&j===pt.length-1&&rand()<.4?4:0)),style===2?7.5:style===5?1.8:style===1?.2:style===4?.22:(((pt[j+1]??16)-k)/4*.85),.7,style===4&&rand()<.25?1:0)
})}
if(kits.length&&has(4)&&!(fill&&style===1&&S.i%8===7)){let kt=kits[Math.floor(who.p[4]/90)%kits.length];kt.forEach(k=>add(4,t+st(k),36,.5,.84+.15*Math.cos(who.p[4]*pi/180+k)))}
if(kits.length&&has(7)){(style===0?[4,12]:style===1?[4,12]:[4,12]).forEach(k=>add(7,t+st(k),38,.4,.5+.12*Math.sin(p[7]*pi/180+bar)))
if(style>=3&&rand()<.55)add(7,t+st([7,9,14,15][Math.floor(rand()*4)]),38,.2,.16)
if(fill)[12,13,14,15].forEach((k,j)=>rand()<.75&&add(7,t+st(k),38,.2,.2+.09*j))}
if(kits.length&&has(6)){let extra=.08+p[6]/900;for(let k=0;k<16;k++){let off=k%4===2,open=style===1&&off||k===14&&bar%4===3
if(style===1?off||rand()<extra:k%2===0||rand()<extra*.7)add(6,t+st(k),open?46:42,open?.45:.15,off?.42:k%4===0?.26:.17+.08*rand())}}
}
ev.sort((a,b)=>a.t-b.t||a.i-b.i||a.n-b.n)
return {events:ev,beat,len,p,p2:b?b.p:null,asc:c.asc,asc2:b?b.asc:null,entry,el:sg(p[0])%4,el2:b?sg(b.p[0])%4:0,moonEl:sg(p[1])%4,tempo,style,root,mode,bars:q.bars,nbars:bars,mix:q.mix,title:q.title,hook,plan,prog:[progA,progB],c,c2:b}}

/* Síntesis por pasos: el mismo código corre en el Web Worker y en la alternativa local. */
function* synthSteps(s){
const N=Math.round(s.len*rate),buf=()=>new Float32Array(N),L=buf(),R=buf(),V=buf(),D=buf(),PL=buf(),PR=buf(),st=s.style
let nz=12345;const rnd=()=>(nz=Math.imul(nz,1664525)+1013904223|0)/2147483648
const W=2048,sinT=new Float32Array(W+1);for(let i=0;i<=W;i++)sinT[i]=Math.sin(i*T/W)
const osc=(t,ph)=>{let x=(ph-Math.floor(ph))*W,i=x|0;return t[i]+(t[i+1]-t[i])*(x-i)}
const tabs={};const table=(kind,f)=>{let o=Math.max(0,Math.ceil(Math.log2(f/40))),key=kind+o;if(tabs[key])return tabs[key];let t=new Float32Array(W+1),m=Math.min(220,Math.floor(17500/(40*2**o))),pk=0
for(let h=1;h<=m;h++){let a=kind==='saw'?1/h:kind==='sqr'?(h&1?1/h:0):(h&1?((h>>1)&1?-1:1)/(h*h):0);if(a)for(let i=0;i<W;i++)t[i]+=a*sinT[(i*h)%W]}
for(let i=0;i<W;i++)pk=Math.max(pk,Math.abs(t[i]));for(let i=0;i<W;i++)t[i]/=pk;t[W]=t[0];return tabs[key]=t}
const hz=n=>440*2**((n-69)/12),pan=s.p.map((x,i)=>i===4||i===9||i===7?0:.42*Math.sin((x+(s.asc??0))*pi/180));pan[1]=0;pan[8]=0
if(s.c2){pan[0]=-.34;pan[10]=.34}
/* envío a reverberación y eco por voz */
const rv=[[.22,.3,.2,.24,.02,.4,.05,.16,.5,0,.24],[.3,.35,.24,.34,.02,.45,.06,.2,.5,0,.3],[.6,.6,.55,.5,0,.7,0,0,.7,.1,.6],[.2,.25,.2,.16,.03,.35,.04,.12,.3,0,.22],[.24,.3,.2,.2,.02,.4,.04,.14,.4,0,.26],[.5,.5,.45,.4,0,.6,0,0,.6,.05,.5]][st]
const dl=[[.22,0,.2,.12,0,.3,.04,.05,0,0,.22],[.3,0,.26,.42,0,.35,.05,.06,0,0,.3],[.4,0,.35,.2,0,.4,0,0,0,0,.4],[.14,0,.16,.05,0,.2,0,0,0,0,.14],[.22,0,.24,.18,0,.3,.03,.06,0,.03,.22],[.2,0,.2,.1,0,.25,0,0,0,0,.2]][st]
const lvl=[[.5,.5,.42,.36,.95,.6,.34,.6,.4,.62,.5],[.36,.42,.36,.62,1.05,.5,.36,.55,.4,.66,.36],[.5,.62,.4,.4,0,.6,0,0,.5,.5,.5],[.46,.4,.34,.5,.9,.5,.28,.62,.3,.66,.46],[.42,.4,.4,.36,1,.5,.34,.68,.36,.5,.42],[.6,.42,.36,.42,0,.5,0,0,.36,.42,.56]][st]
/* balance entre voces, medido contra el espectro de referencia de cada estilo */
{let k=[1.45,.8,1.4,1.2,.86,1.4,1.7,1.25,1.1,.7,1.45];for(let i=0;i<11;i++)lvl[i]*=k[i]}
const put=(i,k,l,r,bus)=>{if(bus){PL[k]+=l;PR[k]+=r}else{L[k]+=l;R[k]+=r}let m=(l+r)*.5;V[k]+=m*rv[i];D[k]+=m*dl[i]}
/* filtro de estado variable */
const lead=(i,a,n,dur,u,el)=>{let f=hz(n),P=pan[i],end,x=0
if(st===5||el===3){ /* campana / caja de música */
let box=st===5,dec=box?1.5:1.1+dur*.4;end=Math.min(N-a,(dec*3.2)*rate|0);let r2=box?3:2.0,r3=box?6.24:5.4,t2=el*.12
for(let j=0;j<end;j++){let t=j/rate,e=Math.exp(-t/dec*2.2)*Math.min(1,t*700),z=(osc(sinT,f*t)+(.42+t2)*Math.exp(-t*5)*osc(sinT,f*r2*t)+.2*Math.exp(-t*13)*osc(sinT,f*r3*t))*e*.62*u*Math.min(1,(end-j)/800);put(i,a+j,z*(1-P),z*(1+P),1)}return}
if(el===1){ /* piano eléctrico */
end=Math.min(N-a,((dur+.5)*rate)|0);for(let j=0;j<end;j++){let t=j/rate,e=Math.exp(-t*1.7)*Math.min(1,t*400)*Math.min(1,Math.max(0,(dur+.5-t)/.45)),m=1.25*Math.exp(-t*4)*osc(sinT,f*t)+.22*Math.exp(-t*16)*osc(sinT,f*14*t),z=osc(sinT,f*t+m/T)*e*.72*u*(1+.12*osc(sinT,4.6*t));put(i,a+j,z*(1-P),z*(1+P),1)}return}
if(el===2){ /* flauta sintética */
let t2=table('sqr',f),lp=0,rel=.22;end=Math.min(N-a,((dur+rel)*rate)|0);for(let j=0;j<end;j++){let t=j/rate,e=Math.min(1,t/.045)*(t>dur?Math.max(0,1-(t-dur)/rel):1)*(.78+.22*Math.exp(-t*3)),vb=.0045*Math.min(1,Math.max(0,t-.2)*3)*sinT[(5.1*t%1*W)|0];x+=f*(1+vb)/rate;let raw=.45*osc(t2,x)+.62*osc(sinT,x)+.05*rnd();lp+=(raw-lp)*Math.min(.9,f*5/rate*T*.5);let z=lp*e*.62*u;put(i,a+j,z*(1-P),z*(1+P),1)}return}
let tb=table('saw',f),lo=0,bd=0,rel=.18;end=Math.min(N-a,((dur+rel)*rate)|0);let y=0 /* pulso brillante */
for(let j=0;j<end;j++){let t=j/rate,cf=Math.min(9000,f*2+4200*Math.exp(-t*7)+900),F=2*Math.sin(pi*cf/rate/2);x+=f/rate;y+=f*1.0045/rate;for(let k=0;k<2;k++){let h=(osc(tb,x)+osc(tb,y))*.5-lo-.7*bd;bd+=F*h;lo+=F*bd}
let e=Math.min(1,t*350)*(.35+.65*Math.exp(-t*3.2))*(t>dur?Math.max(0,1-(t-dur)/rel):1),z=lo*e*.62*u;put(i,a+j,z*(1-P),z*(1+P),1)}}
const pad=(i,a,n,dur,u,el)=>{let f=hz(n),at=[.5,.6,1.6,.35,.35,.9][st],rel=[1,1.2,2.4,.7,.8,1.6][st],end=Math.min(N-a,((dur+rel)*rate)|0),kind=['saw','tri','tri','sqr'][el],tb=table(kind,f),l=0,r=0,l2=0,r2=0,d=[1.004,1.0025,1.003,1.0055][el]
let bright=([1500,1300,1500,900,2100,1000][st])*[1.25,.8,1.4,.72][el],p1=rnd()+1,p2=rnd()+1,p3=rnd()+1
for(let j=0;j<end;j++){let t=j/rate,e=Math.min(1,t/at)*(t>dur?Math.max(0,1-(t-dur)/rel):1);e*=e*(3-2*e)>0?(3-2*e)*.5+.5:1
let cf=bright*(.75+.35*osc(sinT,t*.11+n*.13)),c=1-Math.exp(-T*cf/rate),m=osc(tb,p1+f*t),x1=osc(tb,p2+f*d*t)+.6*m+(el===2?.05*rnd():0),x2=osc(tb,p3+f/d*t)+.6*m+(el===2?.05*rnd():0)
l+=(x1-l)*c;l2+=(l-l2)*c;r+=(x2-r)*c;r2+=(r-r2)*c;let g=.5*u*e;put(i,a+j,l2*g,r2*g,1)}}
const total=s.events.length;let done=0,kicks=[]
for(let e of s.events){
let {i,n,l,u}=e,a=Math.round(e.t*s.beat*rate),dur=l*s.beat,v=u*lvl[i];if(a>=N)continue
if(i===0)lead(0,a,n,dur,v,s.el)
else if(i===10)lead(10,a,n,dur,v,s.el2===s.el?(s.el2+2)%4:s.el2)
else if(i===5)lead(5,a,n,dur,v*.9,s.el===3?2:3)
else if(i===1)pad(1,a,n,dur,v,s.moonEl)
else if(i===8){let f=hz(n),end=Math.min(N-a,((dur+1.5)*rate)|0),lp=0;for(let j=0;j<end;j++){let t=j/rate,q=Math.min(1,t/1.4)*(t>dur?Math.max(0,1-(t-dur)/1.5):1);lp+=(rnd()-lp)*.09;let z=(osc(sinT,f*t)*.7+osc(sinT,f*2.003*t)*.22+lp*.5)*q*v,w=.5*osc(sinT,t*.17);put(8,a+j,z*(1-w),z*(1+w),1)}}
else if(i===2){let f=hz(n),tb=table(s.moonEl&1?'sqr':'saw',f),lo=0,bd=0,rel=.14,end=Math.min(N-a,((dur+rel)*rate)|0),P=pan[2];if(st===5||st===2){let z0=v*1.1;end=Math.min(N-a,(1.3*rate)|0);for(let j=0;j<end;j++){let t=j/rate,z=(osc(sinT,f*t)+.25*Math.exp(-t*9)*osc(sinT,f*4*t))*Math.exp(-t*3.4)*Math.min(1,t*300)*z0*Math.min(1,(end-j)/600);put(2,a+j,z*(1-P),z*(1+P),1)}}
else for(let j=0;j<end;j++){let t=j/rate,F=2*Math.sin(pi*Math.min(8000,(700+f*1.2)+(st===4?5200:3000)*Math.exp(-t*18))/rate/2);for(let k=0;k<2;k++){let h=osc(tb,f*t)-lo-.45*bd;bd+=F*h;lo+=F*bd}let z=lo*Math.min(1,t*500)*Math.exp(-t*5)*(t>dur?Math.max(0,1-(t-dur)/rel):1)*v;put(2,a+j,z*(1-P),z*(1+P),1)}}
else if(i===3){let f=hz(n),P=((n%12)/11-.5)*.5;if(st===1||st===4||st===0){let tb=table('saw',f),lo=0,bd=0,dc=st===1?7:2.6,end=Math.min(N-a,(Math.max(dur,.3)+.5)*rate|0);for(let j=0;j<end;j++){let t=j/rate,F=2*Math.sin(pi*(420+2300*Math.exp(-t*(st===1?9:3.4)))/rate/2);for(let k=0;k<2;k++){let h=(osc(tb,f*t)+osc(tb,f*1.006*t+.3))*.5-lo-.8*bd;bd+=F*h;lo+=F*bd}let z=lo*Math.exp(-t*dc)*Math.min(1,t*300)*Math.min(1,(end-j)/900)*v;put(3,a+j,z*(1-P),z*(1+P),1)}}
else{let end=Math.min(N-a,((dur+.7)*rate)|0);for(let j=0;j<end;j++){let t=j/rate,m=1.1*Math.exp(-t*3.2)*osc(sinT,f*t)+.12*Math.exp(-t*18)*osc(sinT,f*11*t),w=.18*osc(sinT,t*3.1),z=osc(sinT,f*t+m/T)*Math.exp(-t*1.25)*Math.min(1,t*300)*Math.min(1,(end-j)/(rate*.6))*v*.85;put(3,a+j,z*(1-P-w),z*(1+P+w),1)}}}
else if(i===4){kicks.push([a,u]);let f0=44+(s.p[4]%30)*.35,end=Math.min(N-a,((st===3?.3:.42)*rate)|0),ph=0;for(let j=0;j<end;j++){let t=j/rate,f=f0+(st===3?90:st===1?150:180)*Math.exp(-t*(st===3?34:42));ph+=f/rate;let z=osc(sinT,ph)*Math.exp(-t*(st===1?6.5:st===3?10:8))*Math.min(1,t*1500)+.28*rnd()*Math.exp(-t*420);z=Math.tanh(z*1.5)*.8*v*Math.min(1,(end-j)/900);put(4,a+j,z,z,0)}}
else if(i===6){let open=n===46,dc=open?11:st===3?52:62,end=Math.min(N-a,((open?.32:.09)*rate)|0),h1=0,h2=0,P=.16*(s.p[6]>180?1:-1);for(let j=0;j<end;j++){let t=j/rate,x=rnd(),y=x-h1;h1=x;let z=y-h2*(st===3?.55:.25);h2=y;z*=.42*Math.exp(-t*dc)*v*Math.min(1,(end-j)/200);put(6,a+j,z*(1-P),z*(1+P),0)}}
else if(i===7){let clap=st===1||st===0,end=Math.min(N-a,(.26*rate)|0),lo=0,bd=0,cf=clap?1500:st===3?1700:2300,F=2*Math.sin(pi*cf/rate),q=clap?.75:1.15;for(let j=0;j<end;j++){let t=j/rate,x=rnd(),h=x-lo-q*bd;bd+=F*h;lo+=F*bd;let e=clap?(t<.024?Math.exp(-(t%.0095)*320):Math.exp(-(t-.024)*19)):Math.exp(-t*(st===3?20:17)),z=(clap?bd*1.15:bd*.62+h*.2+.72*osc(sinT,(st===3?172:192)*t+.5*(1-Math.exp(-t*45)))*Math.exp(-t*24))*e*v*Math.min(1,(end-j)/500),w=clap?.12*rnd():0;put(7,a+j,z*(1-w),z*(1+w),0)}}
else if(i===9){let f=hz(n);while(f<38)f*=2;let acid=st===4,rel=.07,end=Math.min(N-a,((dur+rel)*rate)|0),tb=acid?table('saw',f):table('tri',f),lo=0,bd=0,ph=0,ac=e.x?1:0,ff=ac?f/1.5:f;for(let j=0;j<end;j++){let t=j/rate;ff+=(f-ff)*.0008;ph+=ff/rate;let z,en=Math.min(1,t*260)*(t>dur?Math.max(0,1-(t-dur)/rel):1);if(acid){let F=2*Math.sin(pi*(180+(900+1300*(.5+.5*Math.sin(a/rate*.21+s.p[9])))*Math.exp(-t*(9-4*ac)))/rate/2);for(let k=0;k<2;k++){let h=osc(tb,ph)-lo-.24*bd;bd+=F*h;lo+=F*bd}z=Math.tanh(lo*1.5)*.6+osc(sinT,ph)*.42}else z=osc(sinT,ph)*.82+osc(tb,ph)*(st===1?.34:.24)*Math.exp(-t*3);z*=en*v*(st===2||st===5?Math.min(1,t*6):1);put(9,a+j,z,z,1)}}
if(!(++done&7))yield .72*done/total}
/* compresión lateral: el bombo abre espacio al resto */
if(kicks.length){let depth=[.42,.6,0,.34,.5,0][st],rel=Math.min(.28,s.beat*.62)*rate,k=0,last=-1e9;for(let j=0;j<N;j++){while(k<kicks.length&&kicks[k][0]<=j){last=kicks[k++][0]}let t=(j-last)/rel,g=t<1?1-depth*(1-t)*(1-t):1;PL[j]*=g;PR[j]*=g;V[j]*=.4+.6*g}}
for(let j=0;j<N;j++){L[j]+=PL[j];R[j]+=PR[j]}
yield .76
/* eco estéreo a corchea con puntillo */
{let d=Math.round(s.beat*.75*rate),a=new Float32Array(d),b=new Float32Array(d),k=0,la=0,lb=0,fb=[.42,.55,.6,.34,.44,.45][st];for(let j=0;j<N;j++){let x=a[k],y=b[k];la+=(x-la)*.28;lb+=(y-lb)*.28;a[k]=D[j]+lb*fb;b[k]=la;L[j]+=x*.85;R[j]+=y*.85;V[j]+=(x+y)*.18;if(++k===d)k=0;if(!(j&262143))yield .76+.06*j/N}}
/* reverberación: ocho peines con amortiguación y cuatro pasatodo por lado */
{let size=[.8,.84,.94,.72,.78,.9][st],damp=[.32,.36,.3,.5,.34,.36][st],mk=(o)=>({c:[1116,1188,1277,1356,1422,1491,1557,1617].map(x=>({b:new Float32Array(Math.round((x+o)*1.25)),k:0,f:0})),a:[556,441,341,225].map(x=>({b:new Float32Array(x+o),k:0}))}),run=(q,x)=>{let o=0;for(let c of q.c){let y=c.b[c.k];c.f=y*(1-damp)+c.f*damp;c.b[c.k]=x+c.f*size;if(++c.k===c.b.length)c.k=0;o+=y}for(let c of q.a){let y=c.b[c.k];c.b[c.k]=o+y*.5;o=y-o;if(++c.k===c.b.length)c.k=0}return o},A1=mk(0),B1=mk(23),wet=[.05,.055,.075,.042,.045,.06][st],hp=0,px=0
for(let j=0;j<N;j++){let x=V[j];hp=.985*(hp+x-px);px=x;L[j]+=run(A1,hp)*wet;R[j]+=run(B1,hp)*wet;if(!(j&131071))yield .82+.12*j/N}}
/* textura de vinilo en Lo-fi, solo si la atmósfera está abierta */
if(st===3&&s.mix[1]>0){let lp=0,g=s.mix[1]/100;for(let j=0;j<N;j++){let x=rnd();lp+=(x-lp)*.06;let c=rnd()>.99975?rnd()*.09:0;L[j]+=(lp*.012+c)*g;R[j]+=(lp*.012+c*.6)*g}
let a=0,b=0;for(let j=0;j<N;j++){a+=(L[j]-a)*.62;b+=(R[j]-b)*.62;L[j]=a;R[j]=b}}
/* brillo: dos repisas suaves de agudos */
{let g1=[.75,.7,.35,.55,.6,.3][st],g2=[.7,.55,.3,.35,.45,.25][st],c1=1-Math.exp(-T*1400/rate),c2=1-Math.exp(-T*5200/rate),a=0,b=0,c=0,d=0;for(let j=0;j<N;j++){let x=L[j],y=R[j];a+=(x-a)*c1;c+=(x-c)*c2;b+=(y-b)*c1;d+=(y-d)*c2;L[j]=x+(x-a)*g1+(x-c)*g2;R[j]=y+(y-b)*g1+(y-d)*g2}}
/* máster: quita graves inútiles, iguala el volumen, satura suave y limita a −1 dB */
let hl=0,hr=0,pl=0,pr=0,sum=0,cnt=0;for(let j=0;j<N;j++){let x=L[j],y=R[j];hl=.9965*(hl+x-pl);pl=x;hr=.9965*(hr+y-pr);pr=y;L[j]=hl;R[j]=hr;let e=hl*hl+hr*hr;if(e>1e-5){sum+=e;cnt++}}
let rms=Math.sqrt(sum/Math.max(1,cnt)/2),gain=[.17,.18,.12,.15,.18,.11][st]/Math.max(1e-4,rms),bins=480,peaks=new Array(bins).fill(0),hold=1,look=220,fadeN=(s.bars?2.8:2.2)*rate;gain=Math.min(gain,12)
yield .96
let sat=x=>{let a=Math.abs(x);return a<.6?x:Math.sign(x)*(.6+.3*Math.tanh((a-.6)/.3))}
for(let j=0;j<N;j++){let f=Math.min(1,j/220,(N-1-j)/fadeN);f=f*f*(3-2*f);L[j]=sat(L[j]*gain)*f*.98;R[j]=sat(R[j]*gain)*f*.98;let b=Math.floor(j*bins/N);peaks[b]=Math.max(peaks[b],Math.abs(L[j]),Math.abs(R[j]));if(!(j&524287))yield .96+.04*j/N}
Object.assign(s,{L,R,peaks})}
function synth(s){for(const _ of synthSteps(s));}

async function renderAudio(s,progress=()=>{},steps=synthSteps){
let worker,url
try{
if(typeof Worker==='undefined')throw 0
url=URL.createObjectURL(new Blob(['const rate=44100,pi=Math.PI,T=pi*2;'+steps.toString().replace(/^function\* \w+/,'function* synthSteps')+';onmessage=e=>{let s=e.data,q=0;for(const p of synthSteps(s))if(p-q>.02)postMessage({p:q=p});postMessage({L:s.L,R:s.R,peaks:s.peaks},[s.L.buffer,s.R.buffer])}'],{type:'text/javascript'}))
worker=new Worker(url)
Object.assign(s,await new Promise((ok,fail)=>{worker.onmessage=e=>e.data.L?ok(e.data):progress(e.data.p);worker.onerror=fail;worker.postMessage(s)}))
}catch(e){
let mark=performance.now()
for(const p of steps(s))if(performance.now()-mark>24){progress(p);await new Promise(r=>setTimeout(r));mark=performance.now()}
}finally{worker?.terminate();if(url)URL.revokeObjectURL(url)}}

/* from y secs recortan un fragmento (video); sin ellos sale la pieza completa */
function wavBlob(s,from=0,secs=0){
let {L,R}=s,o=Math.round(from*rate),n=secs?Math.min(Math.round(secs*rate),L.length-o):L.length,B=new ArrayBuffer(44+4*n),w=new DataView(B),str=(a,t)=>[...t].forEach((c,i)=>w.setUint8(a+i,c.charCodeAt(0)))
str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
for(let [a,x] of [[4,B.byteLength-8],[16,16],[24,rate],[28,4*rate],[40,B.byteLength-44]])w.setUint32(a,x,true)
for(let [a,x] of [[20,1],[22,2],[32,4],[34,16]])w.setUint16(a,x,true)
let I=new Int16Array(B,44)
for(let j=0;j<n;j++){let f=secs?Math.min(1,j/2000,(n-1-j)/30000):1;I[2*j]=L[o+j]*f*32767;I[2*j+1]=R[o+j]*f*32767}
return new Blob([B],{type:'audio/wav'})}

/* MIDI formato 1, 480 ppq: pista de tempo + una por voz. Toda nota termina antes de la siguiente igual y antes del final. */
function midiBlob(s,trackNames){
let nt=trackNames.length,bytes=(v,n)=>Array.from({length:n},(_,i)=>v>>8*(n-i-1)&255),vl=x=>{let r=[x&127];while(x>>>=7)r.unshift(128|x&127);return r},out=[[77,84,104,100,0,0,0,6,0,1,0,nt+1,1,224]],end=Math.round(s.len/s.beat*480)
let ascii=t=>[...t.normalize('NFD').replace(/[^\x20-\x7e]/g,'')].map(c=>c.charCodeAt(0)),name=t=>{t=ascii(t);return [0,255,3,t.length,...t]}
function track(arr,t=0){arr.push(...vl(end-t),255,47,0);out.push([77,84,114,107,...bytes(arr.length,4)],arr)}
track([...name('Polaris Natal Synth'),0,255,88,4,4,2,24,8,0,255,81,3,...bytes(Math.round(s.beat*1e6),3)])
trackNames.forEach((label,i)=>{
let ch=[0,1,2,3,9,4,9,9,5,6,7][i],arr=name(label),last=0,next={},ev=[]
if(ch!==9)arr.push(0,192+ch,[81,89,10,4,0,11,0,0,91,38,11][i])
for(let e of s.events.filter(e=>e.i===i).sort((a,b)=>b.t-a.t)){
let on=Math.round(e.t*480),off=Math.min(Math.round((e.t+e.l)*480),next[e.n]??end,end)
if(on>=off)continue
next[e.n]=on;ev.push([on,144+ch,e.n,Math.min(127,Math.max(1,Math.round(e.u*127)))],[off,128+ch,e.n,0])}
for(let [t,...data] of ev.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){arr.push(...vl(t-last),...data);last=t}
track(arr,last)})
return new Blob(out.map(x=>Uint8Array.from(x)),{type:'audio/midi'})}
