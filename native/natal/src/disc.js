/* Vinilo, carta y portada. Unidades: centro en 0, borde del lienzo en HALF. */
const C={ink:'#090a0c',graph:'#16171c',white:'#f4f3f8',line:'#303137',acid:'#ceff59',violet:'#b49aff'}
const font=(w,size)=>w+' '+size+'px "'+FONT+'",sans-serif',rad=pi/180,polar=(a,d)=>[Math.sin(a)*d,-Math.cos(a)*d]
const EDGE=560,HALF=645,logo=new Path2D(LOGO)
const fontsReady=()=>Promise.all([300,400,500,700,900].map(w=>document.fonts.load(font(w,20),'NÑáéíóúü¿¡°'))).then(()=>document.fonts.ready)

function curved(r,text,angle,radius,size,weight,color,track=.1){
r.font=font(weight,size);r.fillStyle=color;r.textAlign='center';r.textBaseline='middle'
let low=Math.cos(angle)<-.02,ws=[...text].map(c=>r.measureText(c).width+size*track),sum=ws.reduce((a,b)=>a+b)-size*track,at=-sum/2
;[...text].forEach((c,i)=>{let w=ws[i]-size*track,mid=(at+w/2)/radius,a=angle+(low?-mid:mid);at+=ws[i]
r.save();r.translate(...polar(a,radius));r.rotate(a+(low?pi:0));r.fillText(c,0,0);r.restore()})
return sum}

const cross=(p,q)=>{let out=[];p.forEach((a,i)=>q.forEach((b,j)=>{let d=Math.abs(mod(a-b+180,360)-180),t=[0,60,90,120,180].find(x=>Math.abs(d-x)<3);if(t!==undefined)out.push([i,j,t])}));return out}
/* Separa marcadores cercanos sobre el anillo y conserva su orden zodiacal. */
function spread(p,gap){
let o=p.map((x,i)=>({i,x})).sort((a,b)=>a.x-b.x),y=o.map(e=>e.x),n=o.length
for(let k=0;k<600;k++){let moved=false
for(let j=0;j<n;j++){let q=(j+1)%n,d=y[q]+(q?0:360)-y[j];if(d<gap-.01){let m=(gap-d)/2;y[j]-=m;y[q]+=m;moved=true}}
if(!moved)break}
let out=[];o.forEach((e,j)=>out[e.i]=y[j]);return out}

const aspects=p=>{let out=[];p.forEach((a,i)=>p.forEach((b,j)=>{if(j<=i)return
let d=Math.abs(mod(a-b+180,360)-180),t=[0,60,90,120,180].find(x=>Math.abs(d-x)<5);if(t!==undefined)out.push([i,j,t])}));return out}

/* scale = píxeles CSS por unidad; así los textos no bajan de tamaño legible en teléfonos. */
function layout(s,scale,touch=44){
let mr=Math.max(23,13/scale),R=EDGE-mr-12,gap=Math.max(2*mr+8,touch/scale)/R/rad,o={mr,R,inner:R-mr-16,ts:Math.max(21,11.5/scale),spots:spread(s.p,Math.min(gap,34))}
if(s.p2){o.m2=mr*.86;o.R2=o.inner-o.m2-2;o.spots2=spread(s.p2,Math.min((2*o.m2+10)/o.R2/rad,34));o.core=o.R2-o.m2-12}else o.core=o.inner
return o}

function platter(r,s){
let g=r.createConicGradient(.6,0,0)
;[[0,'#101015'],[.07,'#34333d'],[.13,'#141419'],[.3,'#0c0c10'],[.42,'#1b1a21'],[.5,'#101015'],[.57,'#3a3844'],[.64,'#141419'],[.82,'#0b0b0f'],[.93,'#1d1c24'],[1,'#101015']].forEach(x=>g.addColorStop(...x))
r.fillStyle=g;r.beginPath();r.arc(0,0,EDGE,0,T);r.fill()
for(let d=188;d<EDGE-4;d+=3.4){r.beginPath();r.arc(1.6*Math.sin(d/40),1.6*Math.cos(d/40),d,0,T);r.strokeStyle=(d/3.4|0)%2?'#0000008c':'#ffffff0b';r.lineWidth=1.5;r.stroke()}
for(let d of [197,EDGE-6]){r.beginPath();r.arc(0,0,d,0,T);r.strokeStyle='#08080a';r.lineWidth=7;r.stroke()}
/* etiqueta */
r.fillStyle=C.acid;r.beginPath();r.arc(0,0,176,0,T);r.fill();if(s.p2){r.fillStyle=C.violet;r.beginPath();r.arc(0,0,176,-pi/2,pi/2);r.fill()}
r.strokeStyle=C.ink;r.lineWidth=1.5;r.beginPath();r.arc(0,0,167,0,T);r.stroke()
curved(r,'POLARIS SOUND LAB',0,148,16,700,C.ink,.14)
r.save();r.translate(-56,-126+14);r.scale(112/900,112/900);r.translate(-110,-70);r.fillStyle=C.ink;r.fill(logo);r.restore()
r.fillStyle=C.ink;r.textAlign='center';r.textBaseline='alphabetic'
r.font=font(900,33);if('letterSpacing' in r)r.letterSpacing='-1.1px';r.fillText('NATAL SYNTH',0,56);if('letterSpacing' in r)r.letterSpacing='0px'
r.fillRect(-112,68,224,1.5)
r.font=font(700,16);let key=keyName(s).toUpperCase(),w=r.measureText(key).width;if(w>205)r.font=font(700,16*205/w)
r.fillText(key,0,90);r.font=font(500,16);r.fillText(s.tempo+' BPM',0,112)
r.font=font(700,15);r.fillText('A',-140,6);r.fillText('01',140,6)
r.fillStyle=C.ink;r.beginPath();r.arc(0,0,11,0,T);r.fill()}

/* La onda del disco es el volumen real de la pieza, de las 12 en sentido horario. */
function groove(r,s,prog){
let n=240,m=s.peaks.length/n;r.lineWidth=3.1;r.lineCap='butt'
for(let k=0;k<n;k++){let a=(k+.5)*T/n,v=0;for(let j=0;j<m;j++)v=Math.max(v,s.peaks[k*m+j|0])
let h=v**1.7*135,on=prog===null||k/n<prog;if(!s.p2){r.strokeStyle=prog===null?'#b49affc0':on?C.violet:'#b49aff4d';r.beginPath();r.moveTo(...polar(a,205));r.lineTo(...polar(a,208+h));r.stroke();continue}
r.globalAlpha=prog===null?.85:on?1:.3;duoTone(s,(k+.5)/n*s.len).forEach((c,j,l)=>{r.strokeStyle=c;r.beginPath();r.moveTo(...polar(a,205+j*(3+h)/l.length));r.lineTo(...polar(a,205+(j+1)*(3+h)/l.length));r.stroke()});r.globalAlpha=1}
if(prog!==null){let a=prog*T;r.strokeStyle=C.acid;r.lineWidth=3;r.beginPath();r.moveTo(...polar(a,182));r.lineTo(...polar(a,350));r.stroke()}}

/* Dúo: cada carta tiene su color. La onda toma el de quien canta y los reúne cuando cantan juntas. */
function singing(s,i,t){let q=(s.sing??=[0,10].reduce((o,v)=>(o[v]=s.events.filter(e=>e.i===v).map(e=>[e.t*s.beat,(e.t+e.l)*s.beat]),o),{}))[i],lo=0,hi=q.length;while(lo<hi){let m=lo+hi>>1;q[m][0]<=t?lo=m+1:hi=m}return lo?Math.max(0,Math.min(1,1-(t-q[lo-1][1])/.7)):0}
const duoTone=(s,t)=>{let a=singing(s,0,t)>.1,b=singing(s,10,t)>.1;return a&&b?[C.acid,C.violet]:a?[C.acid]:b?[C.violet]:['#8b8c97']}
function chart(r,s,lay,sel=-1){
let {mr,R,inner,ts,spots,core}=lay,on=voices(s)
for(let i=0;i<360;i++){let a=i*rad,big=i%30===0;r.strokeStyle=big?C.white:i%5?'#4b4c56':'#85868f';r.lineWidth=big?2:1.4;r.beginPath();r.moveTo(...polar(a,EDGE+5));r.lineTo(...polar(a,EDGE+(big?ts*1.1+44:i%5?12:19)));r.stroke()}
let names=signNames(),band=EDGE+30+ts*.55,arc=band*30*rad-ts*1.1
r.font=font(500,ts);let full=names.every(t=>r.measureText(t.toUpperCase()).width+t.length*ts*.08<arc)
names.forEach((t,i)=>curved(r,(full?t:t.slice(0,3)).toUpperCase(),(i*30+15)*rad,band,ts,500,C.white,.08))
/* en dúo las líneas unen una carta con la otra; ninguna cruza la etiqueta */
r.save();r.beginPath();r.arc(0,0,900,0,T);r.arc(0,0,180,0,T,true);r.clip()
for(let [i,j,t] of s.p2?cross(s.p,s.p2):aspects(s.p)){let hot=sel===i||!s.p2&&sel===j,q=s.p2||s.p
r.globalAlpha=sel<0||sel>9?.75:hot?1:.16;r.strokeStyle=C.violet;if(s.p2){let g=r.createLinearGradient(...polar(s.p[i]*rad,core),...polar(q[j]*rad,core));g.addColorStop(.1,C.acid);g.addColorStop(.9,C.violet);r.strokeStyle=g}r.lineWidth=(hot?3.4:2)*Math.max(1,ts/24);r.setLineDash(t===60?[9,8]:[])
r.beginPath();r.moveTo(...polar(s.p[i]*rad,core));r.lineTo(...polar(q[j]*rad,core));r.stroke()}
r.restore()
spots.forEach((y,i)=>{let a=s.p[i]*rad,b=y*rad
r.strokeStyle=C.acid;r.lineWidth=2;r.beginPath();r.moveTo(...polar(a,EDGE+22));r.lineTo(...polar(a,EDGE-1));r.lineTo(...polar(b,R));if(!s.p2)r.lineTo(...polar(a,inner));r.stroke()
r.fillStyle=C.acid;r.beginPath();r.arc(...polar(a,core),4.5,0,T);r.fill()})
if(s.p2)lay.spots2.forEach((y,i)=>{let a=s.p2[i]*rad,b=y*rad,[x,z]=polar(b,lay.R2),m=lay.m2
r.strokeStyle=C.violet;r.lineWidth=1.6;r.beginPath();r.moveTo(...polar(b,lay.R2));r.lineTo(...polar(a,core));r.stroke()
r.fillStyle=C.violet;r.beginPath();r.arc(...polar(a,core),4.5,0,T);r.fill()
r.save();r.translate(x,z);r.rotate(pi/4);r.fillStyle=C.ink;r.fillRect(-m*.86,-m*.86,m*1.72,m*1.72);r.fillStyle=C.violet;r.fillRect(-m*.78,-m*.78,m*1.56,m*1.56);r.restore()
r.font=font(700,m*.82);r.fillStyle=C.ink;r.textAlign='center';r.textBaseline='middle';r.fillText(String(i+1).padStart(2,'0'),x,z+m*.05)})
if(s.asc!==null){let a=s.asc*rad;r.fillStyle=C.white;r.save();r.rotate(a);r.beginPath();r.moveTo(0,-EDGE-2);r.lineTo(13,-EDGE-27);r.lineTo(-13,-EDGE-27);r.fill();r.restore()}
spots.forEach((y,i)=>{let [x,z]=polar(y*rad,R)
r.beginPath();r.arc(x,z,mr+4,0,T);r.fillStyle=i===sel?C.white:C.ink;r.fill()
r.beginPath();r.arc(x,z,mr,0,T);r.fillStyle=on[i]?C.acid:C.ink;r.fill()
if(!on[i]){r.strokeStyle=C.acid;r.lineWidth=2.4;r.stroke()}
r.font=font(700,mr*.98);r.fillStyle=on[i]?C.ink:C.acid;r.textAlign='center';r.textBaseline='middle';r.fillText(String(i+1).padStart(2,'0'),x,z+mr*.05)})}

/* destello de cada marcador cuando suena su voz */
function pulses(r,s,lay,x,calm){
let h=s.hits??=Array.from({length:11},(_,i)=>s.events.filter(e=>e.i===i).map(e=>e.t*s.beat))
h.forEach((q,i)=>{let lo=0,hi=q.length;while(lo<hi){let m=lo+hi>>1;q[m]<=x?lo=m+1:hi=m}
if(!lo||i===10&&!s.p2)return;let age=x-q[lo-1],long=[1,3,8].includes(i)?1.6:.38;if(age>long)return
let k=1-age/long,two=i===10,at=two?polar(lay.spots2[0]*rad,lay.R2):polar(lay.spots[i]*rad,lay.R)
r.globalAlpha=k;r.strokeStyle=two?C.violet:C.acid;r.lineWidth=4+3*k;r.beginPath();r.arc(...at,(two?lay.m2+4:lay.mr)+(calm?8:5+12*(1-k)),0,T);r.stroke();r.globalAlpha=1})}

function wrap(r,text,max){let out=[],line='';for(let w of text.split(/\s+/)){let t=line?line+' '+w:w;if(line&&r.measureText(t).width>max){out.push(line);line=w}else line=t}out.push(line);return out}

/* Portada cuadrada: faja verde, título, tonalidad, BPM y disco. Sin fecha, hora ni ciudad. */
async function coverBlob(s){
await fontsReady()
let c=document.createElement('canvas'),r=c.getContext('2d');c.width=c.height=2000
r.fillStyle=C.ink;r.fillRect(0,0,2000,2000)
r.fillStyle=C.acid;r.fillRect(0,0,270,2000);if(s.p2){r.fillStyle=C.violet;r.fillRect(0,1000,270,1000)}
r.fillStyle=C.ink;r.save();r.translate(35,64);r.scale(200/900,200/900);r.translate(-110,-70);r.fill(logo);r.restore()
r.save();r.translate(212,1936);r.rotate(-pi/2);r.textAlign='left';r.textBaseline='alphabetic';r.font=font(900,207);if('letterSpacing' in r)r.letterSpacing='-7.2px';r.fillText('NATAL SYNTH',0,0);r.restore()
if('letterSpacing' in r)r.letterSpacing='0px'
let x=350,W=1586,size=150,lines,pair=pairOf(s);do{r.font=font(300,size);lines=pair||wrap(r,s.title,W);size-=4}while((lines.length>2||lines.some(l=>r.measureText(l).width>W))&&size>56)
size+=4;r.textAlign='left';r.textBaseline='alphabetic';r.fillStyle=C.white
let base=(lines.length>1?118:172)+size*.3;lines.forEach((l,i)=>{if(pair)r.fillStyle=i?C.violet:C.acid;r.fillText(l,x-size*.05,base+i*size*1.08)})
let y=base+(lines.length-1)*size*1.08+94
r.font=font(700,42);r.fillStyle=C.acid;r.fillText(keyName(s),x,y);let w=r.measureText(keyName(s)).width
r.fillStyle=C.white;r.font=font(500,42);r.fillText(s.tempo+' BPM',x+w+44,y)
r.font=font(700,30);if('letterSpacing' in r)r.letterSpacing='4.2px';r.textAlign='right';r.fillText('POLARIS SOUND LAB',1940,1938);if('letterSpacing' in r)r.letterSpacing='0px'
r.save();r.translate(1143,1190);r.scale(1.13,1.13)
platter(r,s);groove(r,s,null);chart(r,s,layout(s,1,0));r.restore()
return new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('png')),'image/png'))}

/* Dos nombres, dos renglones: cada uno con el color de su carta */
const pairOf=s=>{let n=s.look?.names;return s.p2&&n?.[0]&&n[1]?[n[0],'& '+n[1]]:null}
/* Cuadro del video vertical 1080 × 1920 */
function storyFrame(r,s,lay,plat,ch,x,from,secs){
r.setTransform(1,0,0,1,0,0);r.globalAlpha=1;r.fillStyle=C.ink;r.fillRect(0,0,1080,1920)
let K=s.look||{},pair=pairOf(s),dates=K.dates||[],W=936,wide=dates.some(Boolean)?W-270:W,size=132,lines;do{r.font=font(300,size);lines=pair||wrap(r,s.title,dates[0]&&!s.p2?wide:W);size-=4}while((lines.length>2||lines.some(l=>r.measureText(l).width>(pair||!s.p2?wide:W)))&&size>44);size+=4
r.textBaseline='alphabetic';let y=lines.length>1?158:236
lines.forEach((l,i)=>{let row=y+i*size*1.08;r.textAlign='left';r.font=font(300,size);r.fillStyle=pair?i?C.violet:C.acid:C.white;if(pair)r.globalAlpha=.55+.45*singing(s,i?10:0,x);r.fillText(l,72-size*.05,row);r.globalAlpha=1
let d=pair?dates[i]:!s.p2&&!i?dates[0]:'';if(d){r.textAlign='right';r.font=font(500,38);r.fillStyle=pair?i?C.violet:C.acid:C.white;r.fillText(d,1008,row)}})
r.textAlign='left';y+=(lines.length-1)*size*1.08+60;r.font=font(700,34);r.fillStyle=C.white;let k=keyName(s);r.fillText(k,72,y);let w=r.measureText(k).width;r.font=font(500,34);r.fillText(s.tempo+' BPM',72+w+32,y)
if(K.ours){r.textAlign='right';let z=34;do r.font=font(700,z--);while(r.measureText(K.ours).width>1008-72-w-32-190&&z>20);r.fillText(K.ours,1008,y)}
r.save();r.translate(540,972);r.scale(.83,.83)
r.save();r.rotate(x*T/18);r.drawImage(plat,-HALF,-HALF,2*HALF,2*HALF);r.restore()
groove(r,s,x/s.len);r.drawImage(ch,-HALF,-HALF,2*HALF,2*HALF);pulses(r,s,lay,x);r.restore()
r.fillStyle=C.acid;r.fillRect(0,1548,1080,372);if(s.p2){r.fillStyle=C.violet;r.fillRect(540,1548,540,372)}r.fillStyle=C.ink;r.textAlign='left'
r.font=font(900,136);if('letterSpacing' in r)r.letterSpacing='-4.8px';r.fillText('NATAL SYNTH',58,1700,964);if('letterSpacing' in r)r.letterSpacing='0px'
r.font=font(500,38);r.fillText(s.p2?L('Así sonamos juntos','This is how we sound together'):L('Así suena mi carta natal','This is how my birth chart sounds'),66,1762)
r.font=font(700,30);r.fillText('polarissoundlab.com/natal',66,1846);r.textAlign='right';if('letterSpacing' in r)r.letterSpacing='4.2px';r.font=font(700,24);r.fillText('POLARIS SOUND LAB',1018,1846);if('letterSpacing' in r)r.letterSpacing='0px'
r.fillRect(0,1540,1080,8);r.fillStyle=C.white;r.fillRect(0,1540,1080*Math.min(1,(x-from)/secs),8)}
/* piezas fijas del video: disco y carta se dibujan una vez */
function storyKit(s){let lay=layout(s,.83,0),px=1071,mk=f=>{let c=document.createElement('canvas');c.width=c.height=px;let q=c.getContext('2d');q.translate(px/2,px/2);q.scale(px/2/HALF,px/2/HALF);f(q);return c};return [lay,mk(q=>platter(q,s)),mk(q=>chart(q,s,lay))]}

async function makeVideo(s,from,secs,step){
await fontsReady()
const F=30,W=1080,H=1920,n=Math.round(secs*F),mk=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
let c=mk(W,H),r=c.getContext('2d',{alpha:false}),[lay,pl,ch]=storyKit(s)
let draw=t=>storyFrame(r,s,lay,pl,ch,from+t,from,secs),tick=()=>new Promise(q=>setTimeout(q))
let codec=null;if(typeof VideoEncoder!=='undefined')for(let k of ['avc1.640028','avc1.4D0028','avc1.42E028'])if(!codec&&(await VideoEncoder.isConfigSupported({codec:k,width:W,height:H,bitrate:7e6,framerate:F}).catch(()=>({}))).supported)codec=k
let aac=typeof AudioEncoder!=='undefined'&&(await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:2,bitrate:192000}).catch(()=>({}))).supported
let live=!IOS&&!aac&&typeof MediaRecorder!=='undefined'&&['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4;codecs=avc1.640028,mp4a.40.2'].find(t=>MediaRecorder.isTypeSupported(t))
if(codec&&(IOS||aac||!live)){
let mux=new MP4M.Muxer({target:new MP4M.ArrayBufferTarget(),fastStart:'in-memory',firstTimestampBehavior:'offset',video:{codec:'avc',width:W,height:H,frameRate:F},...(IOS?{}:{audio:{codec:aac?'aac':'opus',numberOfChannels:2,sampleRate:aac?rate:48000}})}),err=null
let ve=new VideoEncoder({output:(a,m)=>mux.addVideoChunk(a,m),error:e=>err=e});ve.configure({codec,width:W,height:H,bitrate:7e6,framerate:F,latencyMode:'quality'})
for(let i=0;i<n;i++){if(err)throw err;draw(i/F);let f=new VideoFrame(c,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});ve.encode(f,{keyFrame:i%60===0});f.close();while(ve.encodeQueueSize>6)await tick();if(i%3===0){step(i/n);await tick()}}
await ve.flush();ve.close();if(err)throw err
if(!IOS){let sr=aac?rate:48000,ae=new AudioEncoder({output:(a,m)=>mux.addAudioChunk(a,m),error:e=>err=e});ae.configure({codec:aac?'mp4a.40.2':'opus',sampleRate:sr,numberOfChannels:2,bitrate:192000})
let o=new OfflineAudioContext(2,Math.round(secs*sr),sr),b=o.createBuffer(2,s.L.length,rate),q=o.createBufferSource(),g=o.createGain();b.copyToChannel(s.L,0);b.copyToChannel(s.R,1);q.buffer=b;q.connect(g).connect(o.destination);g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(1,.04);g.gain.setValueAtTime(1,secs-.9);g.gain.linearRampToValueAtTime(0,secs);q.start(0,from,secs)
let a=await o.startRendering(),N=a.length;for(let j=0;j<N;j+=4800){let m=Math.min(4800,N-j),d=new Float32Array(m*2);d.set(a.getChannelData(0).subarray(j,j+m));d.set(a.getChannelData(1).subarray(j,j+m),m);let x=new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:m,numberOfChannels:2,timestamp:Math.round(j*1e6/sr),data:d});ae.encode(x);x.close()}
await ae.flush();ae.close();if(err)throw err}
mux.finalize();return new Blob([mux.target.buffer],{type:'video/mp4'})}
if(!live)throw Error('nocodec')
/* navegadores sin codificador directo: se graba en tiempo real */
let ax=new AudioContext(),dst=ax.createMediaStreamDestination(),b=ax.createBuffer(2,s.L.length,rate),q=ax.createBufferSource();b.copyToChannel(s.L,0);b.copyToChannel(s.R,1);q.buffer=b;q.connect(dst);await ax.resume()
draw(0);let st=c.captureStream(F);dst.stream.getAudioTracks().forEach(t=>st.addTrack(t));let rec=new MediaRecorder(st,{mimeType:live,videoBitsPerSecond:8e6}),parts=[];rec.ondataavailable=e=>e.data.size&&parts.push(e.data)
let end=new Promise(k=>rec.onstop=k);rec.start(500);let t0=ax.currentTime+.05;q.start(t0,from,secs);await new Promise(k=>{let f=()=>{let t=ax.currentTime-t0;if(t>=secs)return k();draw(Math.max(0,t));step(Math.max(0,t)/secs);requestAnimationFrame(f)};f()})
rec.stop();await end;ax.close();return new Blob(parts,{type:'video/mp4'})}
