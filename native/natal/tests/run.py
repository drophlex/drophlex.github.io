#!/usr/bin/env python3
"""Pruebas de Natal Synth 1.1 en Chrome. Requiere: pip install playwright mido soundfile numpy pyswisseph"""
import json, pathlib, sys, tempfile, wave, os, io
from playwright.sync_api import sync_playwright
import mido, numpy as np, soundfile as sf, swisseph as swe
R=pathlib.Path(__file__).resolve().parent.parent
URL='file://'+str(R/'dist/NatalSynth-1.1.html'); CH=os.environ.get('CHROME','/usr/bin/google-chrome')
OUT=pathlib.Path(tempfile.mkdtemp()); log=[]; bad=0
def ok(name,cond,info=''):
    global bad; bad+=not cond; s=('OK    ' if cond else 'FALLA ')+name+(f' · {info}' if info!='' else ''); print(s,flush=True); log.append(s)
def ready(g,t=120):
    for _ in range(t*10):
        if g.evaluate('!!song&&!working'): return
        g.wait_for_timeout(100)
    raise SystemExit('sin respuesta')
def gen(g): g.click('#generate'); g.wait_for_timeout(60); ready(g)
def city(g,q,pick):
    g.fill('#city',q); g.locator('#matches [role=option]',has_text=pick).first.click()
HASH="async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('')"
cases=json.loads((R/'tests/cases.json').read_text()); base=json.loads((R/'tests/baseline-1.0.json').read_text())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CH,args=['--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':1440,'height':900},locale='es-MX',accept_downloads=True); c.set_offline(True)
    g=c.new_page(); errs=[]; reqs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('request',lambda r:None if r.url.startswith(('file:','data:','blob:')) else reqs.append(r.url))
    g.goto(URL); ready(g)
    print('— Música contra la 1.0')
    for i,(k,o) in enumerate(zip(cases,base)):
        r=g.evaluate('''async k=>{let h=%s;let old=mixOf[7];mixOf[7]=0;
          let [n,tz,la,lo]=k.city,d=new Date(instants(k.date,k.time,tz)[0]),s=score({d,lat:la,lon:lo,style:k.style,tempo:k.bpm,bars:k.bars,mix:k.mix,title:'',place:''});mixOf[7]=old;
          let ev=await h(new TextEncoder().encode(JSON.stringify(s.events)));await renderAudio(s);
          return {utc:s.utc,p:s.p,ev,wav:await h(await wavBlob(s).arrayBuffer()),n:s.events.length}}'''%HASH,k)
        ok(f'caso {i+1}: eventos y WAV idénticos bit a bit',r['ev']==o['events'] and r['wav']==o['wav'],f"{r['n']} eventos, {r['utc']}")
    r=g.evaluate('''async()=>{let h=%s,k={d:new Date('2000-01-01T18:00Z'),lat:20.967,lon:-89.617,style:0,tempo:108,bars:0,mix:[80,80,80,80]},a=score(k);let W=window.Worker;window.Worker=undefined;
      let max=0,last=performance.now(),t=setInterval(()=>{let n=performance.now();max=Math.max(max,n-last);last=n},4);await renderAudio(a);clearInterval(t);window.Worker=W;return [await h(await wavBlob(a).arrayBuffer()),max]}'''%HASH)
    ok('alternativa sin Web Worker: mismo WAV',r[0]==base[0]['wav'],f'bloqueo máximo {r[1]:.0f} ms')
    print('— Astronomía')
    pl=[swe.SUN,swe.MOON,swe.MERCURY,swe.VENUS,swe.MARS,swe.JUPITER,swe.SATURN,swe.URANUS,swe.NEPTUNE,swe.PLUTO]; worst=0
    for iso,(y,m,d,h) in {'1900-01-05T06:00Z':(1900,1,5,6),'1950-11-14T22:00Z':(1950,11,14,22),'1981-06-10T12:00Z':(1981,6,10,12),'2000-01-01T18:00Z':(2000,1,1,18),'2024-02-29T00:00Z':(2024,2,29,0),'2026-12-25T20:00Z':(2026,12,25,20)}.items():
        ours=g.evaluate("d=>bodies.map(x=>A.Ecliptic(A.GeoVector(x,new Date(d),true)).elon)",iso); jd=swe.julday(y,m,d,h)
        for x,q in zip(ours,pl): worst=max(worst,abs((x-swe.calc_ut(jd,q,swe.FLG_MOSEPH)[0][0]+180)%360-180))
    ok('posiciones contra Swiss Ephemeris, 6 fechas × 10 cuerpos',worst<.02,f'diferencia máxima {worst*3600:.0f} segundos de arco')
    z=g.evaluate("[song.utc,degree(song.p[0]),degree(song.p[1])]"); ok('Mérida 1 ene 2000 12:00',z[0].startswith('2000-01-01T18:00') and z[1].startswith('Capricornio') and z[2].startswith('Escorpio'),' / '.join(z))
    print('— Datos y ciudades')
    f=lambda q:g.evaluate("q=>find(q).slice(0,6).map(c=>c.n+' | '+place(c))",q)
    ok('búsqueda con y sin acento',f('merida')==f('Mérida'),f('merida')); ok('alias en español',f('nueva york')[0].startswith('New York') and f('londres')[0].startswith('London') and f('Ciudad de México')[0].startswith('Mexico City'))
    ok('localidades de Yucatán',all(any(x.lower() in y.lower() and 'Yucatán' in y for y in f(x)) for x in('Tizimín','Motul','Umán','Ticul','Progreso','Caucel','Kanasín')))
    g.fill('#city','Mér'); ok('editar la ciudad invalida los datos',g.evaluate("v('lat')+v('lon')+v('tz')")=='')
    prev=g.evaluate('song.utc'); g.keyboard.press('Escape'); g.fill('#city','Zzyzx inexistente'); ok('ciudad inexistente avisa','No está en la lista' in g.inner_text('#matches')); g.keyboard.press('Escape')
    g.click('#generate'); m=g.inner_text('#msg'); ok('no genera sin ciudad y conserva la anterior','anterior' in m and g.evaluate('song.utc')==prev,m)
    g.fill('#city','merida'); g.keyboard.press('ArrowDown'); g.keyboard.press('Enter'); ok('elección con teclado',g.input_value('#tz')=='America/Merida',g.input_value('#city'))
    g.fill('#date','1996-02-29'); g.fill('#time','08:15'); gen(g); ok('fecha bisiesta',g.evaluate('song.utc')=='1996-02-29T14:15:00.000Z')
    ok('muestra UTC usado','14:15 UTC' in g.inner_text('#zone'),g.inner_text('#zone'))
    g.fill('#date','2010-10-31'); g.fill('#time','01:30'); g.wait_for_timeout(50); ok('hora ambigua ofrece dos opciones',g.locator('#twice button').count()==2,g.inner_text('#twice').replace('\n',' / '))
    g.click('#generate'); ok('ambigua no genera sin elegir','dos veces' in g.inner_text('#msg')); g.locator('#twice button').nth(1).click(); gen(g); ok('ambigua resuelta',g.evaluate('song.utc')=='2010-10-31T07:30:00.000Z')
    g.fill('#date','2010-04-04'); g.fill('#time','02:30'); g.click('#generate'); ok('hora inexistente','no existió' in g.inner_text('#msg'),g.inner_text('#msg'))
    g.fill('#time','12:00'); g.evaluate("$('geo').open=true"); g.fill('#tz',''); g.fill('#offset','5.75'); gen(g); ok('desfase fraccionario sin zona',g.evaluate('song.utc')=='2010-04-04T06:15:00.000Z',g.inner_text('#zone'))
    g.fill('#offset','20'); g.click('#generate'); ok('desfase fuera de rango','−14 a 14' in g.inner_text('#msg')); g.fill('#offset',''); g.fill('#tz','Marte/Olympus'); g.click('#generate'); ok('zona inválida','zona horaria' in g.inner_text('#msg'))
    print('— Generación')
    city(g,'merida','Yucatán'); g.fill('#date','2000-01-01'); g.fill('#title','Órbita de Mérida'); g.locator('#style label').nth(1).click(); ok('estilo propone tempo',g.input_value('#speed')=='126'); ok('avisa cambios sin aplicar',g.is_visible('#dirty'),g.inner_text('#generate'))
    gen(g); a=g.evaluate('JSON.stringify(song.events)'); g.click('#generate'); g.evaluate('generate()'); ready(g); ok('dos generaciones seguidas: misma pieza',a==g.evaluate('JSON.stringify(song.events)')); ok('aviso desaparece',not g.is_visible('#dirty'))
    g.locator('#bars label').nth(2).click(); g.evaluate('''()=>{window.gap=0;let l=performance.now();window.tk=setInterval(()=>{let n=performance.now();gap=Math.max(gap,n-l);l=n},5)}'''); g.click('#generate'); g.wait_for_timeout(500); mid=g.inner_text('#generate'); ready(g); gap=g.evaluate('clearInterval(tk),gap'); ok('64 compases con progreso','Sintetizando' in mid,f"{mid} · {g.evaluate('song.len'):.1f} s de audio · pausa máxima de la interfaz {gap:.0f} ms")
    print('— Transporte')
    g.click('#play'); g.evaluate("$('play').click();$('play').click()"); g.wait_for_timeout(1500); t=g.evaluate('now()'); ok('reproduce',1<t<3 and g.evaluate('!!src'),f'{t:.2f} s')
    g.click('#play'); t=g.evaluate('now()'); g.wait_for_timeout(400); ok('pausa conserva posición',abs(g.evaluate('now()')-t)<.001 and t>1)
    bx=g.locator('#wave').bounding_box(); g.mouse.click(bx['x']+bx['width']/2,bx['y']+20); ok('búsqueda en la onda',abs(g.evaluate('now()/song.len')-.5)<.01); g.focus('#wave'); t=g.evaluate('now()'); g.keyboard.press('ArrowRight'); ok('búsqueda con teclado',abs(g.evaluate('now()')-t-5)<.1)
    g.click('#play'); g.evaluate('NatalPause()'); ok('pausar la app detiene y conserva',g.evaluate('!src&&pos>5')); g.click('#stop'); ok('detener vuelve a cero',g.evaluate('now()')==0)
    g.click('#play'); g.evaluate('seek(song.len-.4)'); g.wait_for_timeout(900); ok('final limpio',g.evaluate('!src&&pos===0'))
    print('— Exportación')
    def dl(id):
        with g.expect_download() as d: g.click(id)
        q=OUT/d.value.suggested_filename; d.value.save_as(q); g.wait_for_timeout(100); return q
    w=dl('#wav'); x,sr=sf.read(w,dtype='int16'); W=wave.open(str(w)); ok('WAV 16 bits estéreo 44.1 kHz (wave y libsndfile)',(W.getnchannels(),W.getsampwidth(),W.getframerate())==(2,2,44100) and sr==44100 and len(x)==round(g.evaluate('song.len')*44100),f'{w.name}, {len(x)/sr:.2f} s')
    y=x/32768; ok('sin recorte ni clics en extremos',abs(x.astype(int)).max()<32767 and abs(y[0]).max()<.001 and abs(y[-1]).max()<.001 and abs(np.diff(y[-200:],axis=0)).max()<.01,f'pico {20*np.log10(abs(y).max()):.2f} dBFS'); ok('WAV = mezcla reproducida',np.array_equal(x[:200000,0],np.array(g.evaluate("[...song.L.slice(0,200000)].map(v=>Math.trunc(v*32767))"))))
    q=dl('#mid'); mf=mido.MidiFile(q); names=[t.name for t in mf.tracks]; notes=set(); hang=0; over=0; tot=0
    for t in mf.tracks:
        act={}
        for e in t:
            if e.type=='note_on' and e.velocity: over+=act.get(e.note,0); act[e.note]=1; tot+=1; notes.add(e.note) if e.channel==9 else 0
            elif e.type in('note_off','note_on'): act[e.note]=0
        hang+=sum(act.values())
    ok('MIDI formato 1, 480 ppq, tempo + 10 pistas',(mf.type,mf.ticks_per_beat,len(mf.tracks))==(1,480,11),names); ok('todas las notas terminan, sin encimarse',hang==0 and over==0 and tot==g.evaluate('song.events.length'),f'{tot} notas'); ok('percusión canal 10 en 36/38/42',notes=={36,38,42}); ok('duración MIDI = audio',abs(mf.length-g.evaluate('song.len'))<.02)
    r=g.evaluate('''async()=>{let bad=0;for(let i=0;i<60;i++){let s=score({d:new Date(1e12-i*7.7e9),lat:i-30,lon:i*5-150,style:i%3,tempo:72+i,bars:0,mix:[80,80,80,80]}),u=new Uint8Array(await midiBlob(s,names()).arrayBuffer());window.mm??=[];mm.push([...u])}return mm}''')
    h=0
    for u in r:
        for t in mido.MidiFile(file=io.BytesIO(bytes(u))).tracks:
            act={}
            for e in t:
                if e.type=='note_on': h+=act.get(e.note,0); act[e.note]=1
                elif e.type=='note_off': act[e.note]=0
            h+=sum(act.values())
    ok('60 cartas cortadas a 30 s: cero notas colgadas',h==0)
    k=dl('#png'); data=k.read_bytes(); import struct; ok('portada 2000 × 2000',struct.unpack('>II',data[16:24])==(2000,2000),f'{k.name}, {len(data)//1024} KB'); ok('nombres sin datos personales',not any(s in ' '.join(f.name for f in OUT.iterdir()) for s in('2000','1996','Mérida','Órbita'))); (R/'dist/portada.png').write_bytes(data)
    print('— Guía, idioma y marcadores')
    g.click('#pins button:nth-child(8)'); ok('marcador resalta su fila y explica',g.get_attribute('#tracks li:nth-child(8) button','aria-pressed')=='true','Urano' in g.inner_text('#callout') and g.inner_text('#callout').replace('\n',' '))
    g.click('#info'); ok('guía abre',g.is_visible('#guide')); g.keyboard.press('Escape'); ok('guía cierra con Esc',not g.is_visible('#guide'))
    g.click('#lang'); left=g.evaluate("[...document.body.innerText.matchAll(/[¿¡ñ]|Descargar|Fecha|compases|grado /g)].map(x=>x[0])"); ok('inglés completo',not left and g.evaluate("document.documentElement.lang")=='en',left); g.click('#lang')
    fams=g.evaluate("[300,400,500,700,900].map(w=>document.fonts.check(w+' 20px \"'+FONT+'\"','ÑáéíóúüÓ¿¡°'))"); ok('cinco pesos reales cargados',all(fams) and g.evaluate("[...document.fonts].filter(f=>f.status==='loaded').length")>=5)
    ok('sin conexión y sin peticiones de red',not reqs,reqs); ok('sin errores de JavaScript',not errs,errs); c.close()
    print('— Puente Android simulado')
    c=b.new_context(viewport={'width':412,'height':915},locale='es-MX',has_touch=True,is_mobile=True); g=c.new_page()
    g.add_init_script("window.N={busy:0,log:[],n:0,fail:0};window.Native={begin(n){if(N.busy)return false;if(!/^Polaris-Natal-Synth-[A-Za-z0-9-]{1,60}[.](mid|wav|png)$/.test(n))return false;N.busy=1;N.n=0;N.name=n;return true},write(s){if(N.fail)return false;N.n+=atob(s).length;return true},finish(){N.busy=0;N.log.push([N.name,N.n]);return true},abort(){N.busy=0;N.log.push('abort')}}")
    g.goto(URL); ready(g)
    for i in ('#wav','#wav','#mid','#png'):
        g.click(i)
        for _ in range(100):
            g.wait_for_timeout(50)
            if not g.evaluate('N.busy') and g.is_enabled('#wav'): break
    L=g.evaluate('N.log'); ok('guardado por partes completo y repetible',len(L)==4 and L[0][1]==L[1][1]==44+4*44100*30,g.inner_text('#saved')); g.evaluate('N.fail=1'); g.click('#wav'); g.wait_for_timeout(600); ok('fallo de guardado se limpia y avisa',g.evaluate("N.log.at(-1)")=='abort' and 'No se pudo guardar' in g.inner_text('#saved'),g.inner_text('#saved'))
    g.evaluate("$('info').click()"); ok('botón Atrás cierra la guía',g.evaluate('NatalBack()') and not g.evaluate("$('guide').open") and not g.evaluate('NatalBack()')); c.close()
    print('— Pantallas')
    for wd,ht in ((360,740),(390,844),(412,915),(768,1024),(1440,900),(844,390)):
        c=b.new_context(viewport={'width':wd,'height':ht},locale='es-MX',has_touch=wd<1000,is_mobile=wd<1000,reduced_motion='reduce' if wd==390 else 'no-preference'); g=c.new_page(); g.goto(URL); ready(g)
        g.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); g.wait_for_timeout(150)
        r=g.evaluate('''()=>{let W=document.documentElement,small=[...document.querySelectorAll('button,summary,input:not([type=radio]),.seg label,footer a')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<43.5||e.getBoundingClientRect().width<43.5)).map(e=>e.id||e.className||e.textContent.slice(0,20));
          let q=[...document.querySelectorAll('#pins button')].map(e=>e.getBoundingClientRect()).map(r=>[r.x+22,r.y+22]),near=1e9;q.forEach((a,i)=>q.forEach((b,j)=>{if(j>i)near=Math.min(near,Math.hypot(a[0]-b[0],a[1]-b[1]))}));
          let h=document.querySelector('h1'),rg=document.createRange();rg.selectNodeContents(h);scrollTo(0,1e6);let foot=document.querySelector('footer').getBoundingClientRect().bottom,bar=$('player').getBoundingClientRect().top;
          return {over:W.scrollWidth-W.clientWidth,small,near,h1:getComputedStyle(h).fontSize,h1over:rg.getBoundingClientRect().right-W.clientWidth,foot:bar-foot}}''')
        ok(f'{wd} × {ht}',r['over']<=0 and not r['small'] and r['near']>=42 and r['h1over']<=0 and r['foot']>=0,f"título {r['h1']}, marcadores a {r['near']:.0f} px mínimo, chicos: {r['small']}")
        if wd<1000 and ht>500: g.focus('#title'); ok('  el transporte se quita al escribir',not g.is_visible('#player'))
        if wd==390: g.evaluate('scrollTo(0,0)'); ok('  prefers-reduced-motion activo',g.evaluate('still.matches'))
        c.close()
    b.close()
print('\nTOTAL',len(log),'pruebas,',bad,'fallas'); (R/'tests/resultados.txt').write_text('\n'.join(log)+f'\n\nTOTAL {len(log)} pruebas, {bad} fallas\n'); sys.exit(bad>0)
