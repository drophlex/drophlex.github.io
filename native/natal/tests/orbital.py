#!/usr/bin/env python3
"""Pruebas del motor planetario: afinación medida en el audio, batimientos, mezcla, MPE, Scala, presets y Natal 1.0."""
import base64, hashlib, io, json, os, pathlib, sys, tempfile, zipfile
from playwright.sync_api import sync_playwright
import mido, numpy as np
R=pathlib.Path(__file__).resolve().parent.parent; URL='file://'+str(R/'dist/NatalSynth-2.3.html'); bad=0; n=0
def ok(t,c,i=''):
    global bad,n; n+=1; bad+=not c; print(('OK    ' if c else 'FALLA ')+t+(f' · {i}' if i!='' else ''),flush=True)
def ready(g):
    for _ in range(900):
        if g.evaluate('!!song&&!working&&!busy&&!bankBusy&&!need().length'): g.evaluate("$('tune').open=$('look').open=true"); return
        g.wait_for_timeout(100)
    raise SystemExit('sin respuesta')
F32="async a=>{let r=new FileReader;r.readAsDataURL(new Blob([a]));await new Promise(k=>r.onload=k);return r.result.split(',')[1]}"
arr=lambda s:np.frombuffer(base64.b64decode(s),np.float32).astype(float)
def freq(x,guess):   # pendiente de fase alrededor de la frecuencia esperada
    t=np.arange(len(x))/44100; z=x*np.exp(-2j*np.pi*guess*t); k=4410; z=z[:len(z)//k*k].reshape(-1,k).mean(1); ph=np.unwrap(np.angle(z)); return guess+np.polyfit(np.arange(len(ph))*.1,ph,1)[0]/2/np.pi
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--autoplay-policy=no-user-gesture-required']); c=b.new_context(viewport={'width':1440,'height':900},locale='es-MX',accept_downloads=True); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e))); g.goto(URL); ready(g)
    ref=json.loads((R/'tests/planetas.json').read_text()); T=g.evaluate('TUNE')
    ok('16 afinaciones iguales al módulo de referencia',all(abs(T[k][i]['hz']-ref[i][k]['hz'])<1e-9 and abs(T[k][i]['cents']-ref[i][k]['cents'])<1e-7 and T[k][i]['midi']==ref[i][k]['midi'] and 130<=T[k][i]['hz']<260 for k in('jpl','original') for i in range(8)))
    ren='''async([i,set,temp,same,oct])=>{let f=%s,k={...newBank(song),motor:temp?'harmonic':'orbital',set,play:'cont',same};k.ch.forEach((c,j)=>{c.mute=!i.includes(j);c.pan=0;c.oct=oct});let q=await renderBank(bankJob(song,k,temp));return [await f(q.L),await f(q.R)]}'''%F32
    err=0
    for s in ('jpl','original'):
        for i in range(8):
            for o in (0,1):
                x=arr(g.evaluate(ren,[[i],s,False,False,o])[0]); err=max(err,abs(freq(x[44100*3:44100*25],T[s][i]['hz']*2**o)-T[s][i]['hz']*2**o))
    ok('afinación medida en el audio, 32 senos',err<.05,f'error máx. {err*1e6:.2f} µHz')
    x=arr(g.evaluate(ren,[[0],'jpl',False,False,0])[0])[44100*3:44100*25]; S=np.abs(np.fft.rfft(x*np.hanning(len(x))))**2; fr=np.fft.rfftfreq(len(x),1/44100); inn=abs(fr-T['jpl'][0]['hz'])<3; ok('tono puro: un solo seno',10*np.log10(S[~inn].sum()/S[inn].sum())<-60,f"residuo {10*np.log10(S[~inn].sum()/S[inn].sum()):.0f} dB")
    for s,want in (('jpl',3.175113),('original',3.126795)):
        x=arr(g.evaluate(ren,[[3,5],s,False,True,0])[0])[44100*2:44100*27]; e=x**2; k=441; e=e[:len(e)//k*k].reshape(-1,k).mean(1); e-=e.mean(); z=np.abs(np.fft.rfft(e*np.hanning(len(e)),1<<18)); f=np.fft.rfftfreq(1<<18,.01)[z.argmax()]; ok(f'batimiento Marte × Saturno ({s})',abs(f-want)<.01,f'medido {f:.4f}, esperado {want}')
    x=arr(g.evaluate(ren,[[3,5],'jpl',True,True,0])[0])[44100*2:44100*27]; e=np.sqrt((x[:len(x)//4410*4410]**2).reshape(-1,4410).mean(1)); ok('temperado: sin batimiento',e.std()/e.mean()<.02,f'variación {e.std()/e.mean()*100:.2f} %')
    r=g.evaluate('''()=>{let a=chartOf(new Date('1981-01-05T10:00Z'),20,-89),b=chartOf(new Date('1999-08-20T10:00Z'),40,3),s=c=>({c,len:30,beat:.5,mode:0,root:0}),j=c=>bankJob(s(c),newBank(s(c)),false);let x=j(a),y=j(b);return [x.ch.every((c,i)=>c.hz===y.ch[i].hz),x.ch.some((c,i)=>c.phase!==y.ch[i].phase),JSON.stringify(x.events)!==JSON.stringify(y.events)]}'''); ok('otro nacimiento: mismas frecuencias, otra fase y otra secuencia',all(r))
    r=g.evaluate('''()=>{let s={...song},o=[];for(let i=0;i<8;i++){let q=quantize(TUNE.jpl[i].hz,s,'scale');o.push(SCALES[s.mode].map(x=>(x+s.root)%12).includes(q.midi%12)&&Math.abs(q.cents)<=150)}return o.every(x=>x)}'''); ok('ajuste a escala natal: siempre dentro de la escala',r)
    print('— Mezcla')
    r=g.evaluate('''async()=>{bank.mix=0;bank.motor='hybrid';await ensure();let N=layers.N,O=layers.O,sc=g=>g,out=[];for(let m of [0,25,50,100]){bank.mix=m;let w=gainNow(),x=mixed(),p=peakOf(x.L,x.R),nan=0;for(let v of x.L)if(!(Math.abs(v)<=1))nan++;out.push([m,w,p,nan,w.N?0:x.L.every((v,i)=>Math.abs(v-O.L[i]*w.O)<1e-6),w.O?0:x.L.every((v,i)=>Math.abs(v-N.L[i]*w.N)<1e-6)])}bank.mix=25;return out}''')
    ok('0 % solo la pieza, 100 % solo órbitas',r[0][1]['O']==0 and r[0][5] is True and r[3][1]['N']==0 and r[3][4] is True); ok('sin recorte ni muestras inválidas en toda la mezcla',all(x[2]<=.98 and x[3]==0 for x in r),[round(x[2],3) for x in r]); w=r[2][1]; ok('potencia constante al 50 %',abs(w['N']-w['O'])<1e-9)
    g.click('#play'); g.wait_for_timeout(700); t0=g.evaluate('now()'); 
    for m in ('orbital','harmonic','natal','hybrid'): g.locator(f'#motor label:has([value={m}])').click(); g.wait_for_timeout(500)
    ready(g); d=g.evaluate('now()')-t0; ok('cambiar de motor no pierde la posición',1.8<d<6 and g.evaluate('!!src'),f'{d:.1f} s'); g.click('#stop'); g.wait_for_timeout(120); ok('detener corta todas las capas',g.evaluate('!src&&Object.keys(nodes).length===0'))
    r=g.evaluate('''async()=>{let f=%s,s=song,k={...newBank(s),play:'cont'};k.ch.forEach((c,i)=>c.mute=i!==5);let a=async R=>{k.routes=R;let q=await renderBank(bankJob(s,k,false));let p=peakOf(q.L,q.R);return [p,await f(q.L)]};let o=[];for(let d of ROUTES)o.push([d,...await a([{on:true,src:d==='fm'?0:4,to:5,dst:d,amt:100}])]);o.push(['off',...await a([{on:false,src:4,to:5,dst:'pitch',amt:100}])]);o.push(['pure',...await a([])]);return o}'''%F32); D={x[0]:(x[1],arr(x[2])) for x in r}; ok('cada ruta de modulación cambia el sonido y no satura',all(D[k][0]<=.98 and np.abs(D[k][1]-D['pure'][1]).max()>.02 for k in('amp','pan','cut','pitch','fm')),{k:round(D[k][0],2) for k in D}); ok('ruta en bypass = tono puro',np.array_equal(D['off'][1],D['pure'][1]))
    r=g.evaluate('''async()=>{let h=[0,3,60,91,200,121,180,300],q=angleRoutes(h),ok=q.length===4&&q.every(x=>{let d=Math.abs(mod(h[x.r.src]-h[x.r.to]+180,360)-180);return Math.abs(d-x.x)<=8&&x.r.src<x.r.to})&&q.every((x,i)=>!i||x.o>=q[i-1].o),k={...newBank(song),motor:'orbital',play:'cont'};k.routes=q.map(x=>x.r);let z=await renderBank(bankJob(song,k,false));return [ok,peakOf(z.L,z.R)]}'''); ok('conexiones por ángulos: correctas y sin saturar',r[0] and r[1]<=.98,r)
    print('— Natal 1.0')
    r=g.evaluate('''async()=>{let h=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join(''),o=[];for(let [d,la,lo,st,t,bars,mix] of [['2000-01-01T18:00:00Z',20.967,-89.617,0,108,0,[80,80,80,80]],['2000-01-01T18:00:00Z',20.967,-89.617,1,126,32,[80,80,80,80]],['1996-02-29T14:59:00Z',35.685,139.7514,2,78,64,[80,80,80,80]]]){let c=chartOf(new Date(d),la,lo),s=Classic.score({p:c.raw.p,sky:c.raw.sky,lat:c.raw.lat,style:st,tempo:t,bars,mix});await renderAudio(s,()=>{},Classic.synthSteps);o.push([await h(new TextEncoder().encode(JSON.stringify(s.events))),await h(await wavBlob(s).arrayBuffer())])}return o}''')
    want=json.loads((R/'tests/baseline-1.0.json').read_text())[:3]; ok('eventos y audio idénticos bit a bit a la 1.0, 3 casos',all(a==[w['events'],w['wav']] for a,w in zip(r,want)))
    print('— Exportar'); g.evaluate("FULL=true;changed();$('studio').open=true;bank=newBank(song);bank.motor='orbital';apply(true)"); ready(g); g.wait_for_timeout(300); g.evaluate("secs.add('live');paintStudio()")
    with g.expect_download() as d: g.click('[data-a=pack]')
    z=zipfile.ZipFile(d.value.path()); ok('ZIP íntegro',z.testzip() is None and len(z.namelist())==6,z.namelist())
    m=mido.MidiFile(file=io.BytesIO(z.read('orbital-mpe.mid'))); bend={}; cur={}; act={}; e2=0; seen=set(); rpn={}; rng={}
    for e in m.tracks[1]:
        if e.type=='control_change':
            rpn.setdefault(e.channel,{})[e.control]=e.value
            if e.control==6: rng[e.channel]=(rpn[e.channel].get(100),e.value)
        elif e.type=='pitchwheel': bend[e.channel]=e.pitch
        elif e.type=='note_on': i=e.channel-1; hz=440*2**((e.note+bend[e.channel]/8192*48-69)/12); e2=max(e2,abs(hz-T['jpl'][i]['hz'])); seen.add(i); act[e.channel]=act.get(e.channel,0)+1; assert act[e.channel]==1
        elif e.type=='note_off': act[e.channel]-=1
    ok('MPE: frecuencias reconstruidas desde nota y bend',e2<.05 and seen==set(range(8)),f'error máx. {e2:.4f} Hz'); ok('MPE: zona de 8 canales, ±48 semitonos, bend centrado al final',rng[0]==(6,8) and all(rng[c]==(0,48) for c in range(1,9)) and not any(act.values()) and not any(bend.values()))
    L=[x for x in z.read('polaris-orbital.scl').decode().splitlines() if not x.startswith('!')]; cents=[0]+[1200*np.log2(eval(x)) if '/' in x else float(x) for x in L[2:]]; K=[x for x in z.read('polaris-orbital.kbm').decode().splitlines() if not x.startswith('!')]; base=float(K[5]); got=sorted(base*2**(c/1200) for c in cents[:-1]); ok('Scala: 8 tonos, octava exacta y Hz reconstruidos',int(L[1])==8 and cents[-1]==1200 and max(abs(a-b['hz']) for a,b in zip(got,sorted(T['jpl'],key=lambda t:t['hz'])))<1e-5 and [int(x) for x in K[7:]]==list(range(8)))
    A=z.read('polaris-orbital.ascl').decode(); ok('ASCL para Live 12','! @ABL REFERENCE_PITCH 3 0 136.096933' in A and 'NOTE_NAMES Earth Mercury Mars Saturn Jupiter Uranus Neptune Venus' in A)
    g.evaluate("bank.mix=40;bank.motor='hybrid';bank.ch[2].oct=1;bank.pat[0][3]=100;bank.routes=[{on:true,src:1,to:5,dst:'pan',amt:-60}];$('title').value='Secreto';apply(true)"); ready(g); before=g.evaluate('JSON.stringify([bank,song.events])')
    with g.expect_download() as d: g.click('[data-a=savep]')
    f=pathlib.Path(d.value.path()); t=f.read_text(); q=pathlib.Path(tempfile.mkdtemp())/'p.json'; q.write_text(t); ok('preset sin datos personales',not any(x in t for x in('Secreto','rida','"when"','"raw"','personal')))
    g.evaluate("bank=newBank(song);apply(true)"); ready(g); g.set_input_files('#pfile',str(q)); g.wait_for_timeout(400); ready(g); g.wait_for_timeout(300); ready(g); ok('preset recuperado igual',g.evaluate('(()=>{let b=JSON.parse(JSON.stringify(bank));return JSON.stringify([b,song.events])})()')==before,g.inner_text('#ssay'))
    j=json.loads(t); fails=0
    for ch in (lambda j:j.update(schema=9),lambda j:j['bank'].update(mix=900),lambda j:j['bank']['ch'].pop(),lambda j:j['bank'].update(motor='<img>'),lambda j:j['piece']['chart'].update(p=[1]),lambda j:j['bank']['ch'][0].update(gain='alert(1)')):
        k=json.loads(t); ch(k); q.write_text(json.dumps(k)); s=g.evaluate('song.seed+JSON.stringify(bank)'); g.set_input_files('#pfile',str(q)); g.wait_for_timeout(150); fails+='válido' in g.inner_text('#ssay') and g.evaluate('song.seed+JSON.stringify(bank)')==s
    ok('6 presets dañados rechazados sin tocar nada',fails==6,fails)
    for i in ('beat','four','deep','calm'): g.click(f'[data-a="preset:{i}"]'); g.wait_for_timeout(300); ready(g); g.wait_for_timeout(500); ready(g)
    ok('presets de escucha',g.evaluate("song.style===2&&bank.motor==='hybrid'&&bank.filter")); g.click('[data-a=restore]'); ready(g)
    g.evaluate("$('gift').click()"); g.click('#gmake'); link=g.input_value('#glink'); g.click('#giftbox .close'); q2=c.new_page(); q2.goto(URL+'#'+link.split('#')[1]); q2.wait_for_timeout(700); q2.click('#sopen'); 
    for _ in range(200):
        q2.wait_for_timeout(100)
        if q2.evaluate('!!src'): break
    ok('regalo conserva motor y mezcla',q2.evaluate('bank.motor+bank.mix')==g.evaluate('bank.motor+bank.mix') and q2.evaluate('!!src'),len(link)); ok('sin errores',not errs,errs); b.close()
print(f'\nTOTAL {n} pruebas, {bad} fallas'); sys.exit(bad>0)
