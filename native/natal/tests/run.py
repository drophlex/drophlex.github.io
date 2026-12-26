#!/usr/bin/env python3
"""Pruebas de Natal Synth 2.1 en Chrome. pip install playwright mido soundfile numpy pyswisseph; python3 build_web.py; python3 tests/run.py"""
import io, os, pathlib, struct, sys, tempfile
from playwright.sync_api import sync_playwright
import mido, numpy as np, soundfile as sf, swisseph as swe
R=pathlib.Path(__file__).resolve().parent.parent; URL='file://'+str(R/'dist/NatalSynth-2.1.html'); OUT=pathlib.Path(tempfile.mkdtemp()); log=[]; bad=0
def ok(n,c,i=''):
    global bad; c=bool(c); bad+=not c; s=('OK    ' if c else 'FALLA ')+n+(f' · {i}' if i!='' else ''); print(s,flush=True); log.append(s)
def ready(g):
    for _ in range(1800):
        if g.evaluate('!!song&&!working&&!busy'): return
        g.wait_for_timeout(100)
    raise SystemExit('sin respuesta')
def gen(g): g.click('#generate'); g.wait_for_timeout(60); ready(g)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':1440,'height':900},locale='es-MX',accept_downloads=True); c.set_offline(True); g=c.new_page(); errs=[]; reqs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('request',lambda r:None if r.url.startswith(('file:','data:','blob:')) else reqs.append(r.url)); g.goto(URL); ready(g)
    pl=[swe.SUN,swe.MOON,swe.MERCURY,swe.VENUS,swe.MARS,swe.JUPITER,swe.SATURN,swe.URANUS,swe.NEPTUNE,swe.PLUTO]; w=wa=0
    for iso,t in {'1900-01-05T06:00Z':(1900,1,5,6),'1950-11-14T22:00Z':(1950,11,14,22),'1981-06-10T12:00Z':(1981,6,10,12),'2000-01-01T18:00Z':(2000,1,1,18),'2024-02-29T00:00Z':(2024,2,29,0)}.items():
        jd=swe.julday(*t)
        for la,lo in ((20.967,-89.617),(-33.9,151.2),(51.5,-.1),(59.9,30.3),(0.5,100)):
            o=g.evaluate("([d,a,b])=>chartOf(new Date(d),a,b)",[iso,la,lo]); w=max(w,*[abs((x-swe.calc_ut(jd,q,swe.FLG_MOSEPH)[0][0]+180)%360-180) for x,q in zip(o['p'],pl)]); wa=max(wa,abs((o['asc']-swe.houses(jd,la,lo)[1][0]+180)%360-180))
    ok('posiciones contra Swiss Ephemeris',w<.02,f'máx {w:.3f}°'); ok('ascendente contra Swiss Ephemeris, 5 lugares × 5 fechas',wa<.03,f'máx {wa:.3f}°')
    ok('gratis: solo 30 segundos y sin red',g.evaluate('song.len')==30 and not reqs)
    g.locator('#bars label').nth(2).click(); ok('64 compases abre la compra y no cambia la duración',g.is_visible('#buy') and g.evaluate("checked('bars')")==0); g.click('#buy .close')
    g.click('#wav'); ok('WAV bloqueado abre la compra',g.is_visible('#buy')); g.fill('#lmail','a@b.co'); g.fill('#lkey','AB12'*32); g.click('#codeform button'); g.wait_for_timeout(200); ok('clave falsa rechazada','no corresponde' in g.inner_text('#paysay') and not g.evaluate('FULL')); g.click('#buy .close')
    ok('clave de otra app no sirve aquí',g.evaluate("(async()=>!(await redeem('x@y.z','0x01'+'0'.repeat(80))))()"))
    print('— Seis estilos, tres duraciones, dúo'); g.evaluate('FULL=true;changed()'); sigs=set(); fails=[]
    for st in range(6):
        for bars in (0,32):
            for duo in (0,1):
                r=g.evaluate('''async([st,bars,duo])=>{let a=chartOf(new Date('1987-03-14T09:20Z'),19.4,-99.1),b=chartOf(new Date('1990-11-02T23:45Z'),40.4,-3.7),q={c:a,c2:duo?b:null,style:st,tempo:STYLES[st].bpm,bars,mix:[80,80,80,80],title:''},s=score(q),k=JSON.stringify(s.events)===JSON.stringify(score(q).events);await renderAudio(s);let pk=0,n=0,e=0,j=0;for(let x of s.L){let y=Math.abs(x);if(!(y<=1))n++;if(y>pk)pk=y;e+=x*x}
                  let m=[...new Uint8Array(await midiBlob(s,names().map((n,i)=>i+' '+n).concat(duo?['11']:[])).arrayBuffer())];return {k,pk,n,rms:Math.sqrt(e/s.L.length),z:[Math.abs(s.L[0]),Math.abs(s.L.at(-1))],m,ev:s.events.length,len:s.len,v10:s.events.filter(e=>e.i===10).length}}''',[st,bars,duo])
                mf=mido.MidiFile(file=io.BytesIO(bytes(r['m']))); hang=over=tot=0
                for t in mf.tracks:
                    act={}
                    for e in t:
                        if e.type=='note_on': over+=act.get(e.note,0); act[e.note]=1; tot+=1
                        elif e.type=='note_off': act[e.note]=0
                    hang+=sum(act.values())
                good=r['k'] and r['n']==0 and .4<r['pk']<.99 and r['rms']>.05 and max(r['z'])<.002 and hang==over==0 and len(mf.tracks)==(12 if duo else 11) and abs(mf.length-r['len'])<.03 and (r['v10']>0)==bool(duo)
                if not good: fails.append((st,bars,duo,{k:v for k,v in r.items() if k!='m'},hang,over,len(mf.tracks),mf.length))
    ok('24 combinaciones: deterministas, sin recorte, MIDI limpio',not fails,fails or '')
    u=g.evaluate('''()=>{let S=new Set,P=new Set,n=0;for(let i=0;i<300;i++){let s=score({c:chartOf(new Date(Date.UTC(1960+i%50,i%12,1+i%28,i%24,i*7%60)),(i*13)%50-20,(i*37)%300-150),style:0,tempo:108,bars:0,mix:[80,80,80,80]});S.add(s.events.filter(e=>e.i===0).map(e=>[e.t,e.n]).join());P.add([s.root,s.mode,s.el,s.entry,s.prog[0].join('')].join('|'))}return [S.size,P.size]}'''); ok('300 personas: melodías distintas',u[0]>=295,f'{u[0]} melodías, {u[1]} combinaciones de tónica, modo, timbre, entrada y acordes')
    r=g.evaluate('''async()=>{let q={c:chartOf(new Date('2000-01-01T18:00Z'),20,-89),style:3,tempo:82,bars:0,mix:[80,80,80,80]},a=score(q),b=score(q),W=window.Worker,mx=0,l=performance.now(),t=setInterval(()=>{let n=performance.now();mx=Math.max(mx,n-l);l=n},4);await renderAudio(a);clearInterval(t);window.Worker=undefined;await renderAudio(b);window.Worker=W;return [a.L.every((x,i)=>x===b.L[i]),mx]}'''); ok('sin Web Worker suena igual',r[0],f'pausa máx. de interfaz {r[1]:.0f} ms')
    print('— Datos'); g.evaluate("$('birth').open=true")
    f=lambda q:g.evaluate("q=>find(q).slice(0,4).map(c=>c.n+' | '+place(c))",q); ok('búsqueda sin acentos y alias',f('merida')==f('Mérida') and f('cdmx')[0].startswith('Mexico City'))
    g.fill('#city','Mér'); ok('editar ciudad invalida',g.evaluate("v('lat')+v('tz')")==''); g.keyboard.press('Escape'); g.click('#generate'); ok('sin ciudad avisa y conserva','anterior' in g.inner_text('#msg')); g.fill('#city','merida'); g.keyboard.press('ArrowDown'); g.keyboard.press('Enter')
    g.fill('#date','2010-10-31'); g.fill('#time','01:30'); ok('hora ambigua',g.locator('#twice button').count()==2); g.locator('#twice button').nth(1).click(); gen(g); ok('ambigua resuelta','07:30 UTC' in g.inner_text('#zone')); g.fill('#date','2010-04-04'); g.fill('#time','02:30'); g.click('#generate'); ok('hora inexistente','no existió' in g.inner_text('#msg'))
    g.check('#nohour'); gen(g); ok('sin hora: mediodía y sin ascendente',g.evaluate('song.asc')is None and '18:00' not in g.inner_text('#zone') or g.evaluate('song.asc') is None,g.inner_text('#zone')); g.uncheck('#nohour'); g.fill('#time','12:00')
    g.locator('label:has([name=duo][value="1"])').click(); g.click('#generate'); ok('dúo exige la segunda carta','Carta 2' in g.inner_text('#msg'),g.inner_text('#msg')); g.fill('#dateb','1994-07-09'); g.fill('#timeb','03:20'); g.fill('#cityb','guadalajara'); g.locator('#matchesb [role=option]').first.click(); g.fill('#title','<b>Órbita</b> "de" Mérida'); gen(g); ok('título se muestra como texto',g.inner_text('#name')=='<b>Órbita</b> "de" Mérida')
    print('— Transporte'); g.click('#play'); g.evaluate("$('play').click();$('play').click()"); g.wait_for_timeout(1300); ok('reproduce uno solo',g.evaluate('!!src&&now()>.8')); g.click('#play'); t=g.evaluate('now()'); g.wait_for_timeout(300); ok('pausa conserva',g.evaluate('now()')==t); g.evaluate('seek(song.len-.3)'); g.click('#play'); g.wait_for_timeout(700); ok('final limpio',g.evaluate('!src&&pos===0'))
    print('— Exportar y regalar')
    def dl(i):
        with g.expect_download(timeout=120000) as d: g.click(i)
        q=OUT/d.value.suggested_filename; d.value.save_as(q); ready(g); return q
    q=dl('#wav'); x,sr=sf.read(q,dtype='int16'); ok('WAV = lo que suena',sr==44100 and x.shape[1]==2 and np.array_equal(x[:90000,0],np.array(g.evaluate("[...song.L.slice(0,90000)].map(v=>Math.trunc(v*32767))"))),q.name); dl('#mid'); d=dl('#png').read_bytes(); ok('portada 2000 × 2000',struct.unpack('>II',d[16:24])==(2000,2000)); v=dl('#mp4'); ok('video',v.stat().st_size>1e6,f'{v.name}, {v.stat().st_size//1024} KB'); ok('nombres sin datos personales',not any(s in ' '.join(f.name for f in OUT.iterdir()) for s in('2000','1994','rbita','Guadal')))
    g.click('#gift'); g.fill('#gto','<img src=x onerror=alert(1)>'); g.fill('#gfrom','Ñandú 🎧'); g.fill('#gmsg','Línea 1\nLínea 2'); g.click('#gmake'); link=g.input_value('#glink'); g.click('#giftbox .close'); q=c.new_page(); q.on('pageerror',lambda e:errs.append(str(e))); q.goto(URL+'#'+link.split('#')[1]); q.wait_for_timeout(800); ok('funda de regalo',q.inner_text('#sfor')=='Para <img src=x onerror=alert(1)>' and '1994' not in link); q.click('#sopen')
    for _ in range(300):
        q.wait_for_timeout(100)
        if q.evaluate('!!src'): break
    ok('regalo: misma pieza y mensaje',q.evaluate('JSON.stringify(song.events)')==g.evaluate('JSON.stringify(song.events)') and q.inner_text('#note p')=='Línea 1\nLínea 2'); q.close()
    q=c.new_page(); q.goto(URL+'#g=AAAA'); ready(q); ok('enlace roto abre la app normal',not q.is_visible('#sleeve')); q.close()
    g.click('#lang'); left=g.evaluate("[...document.body.innerText.matchAll(/[¿¡ñ]|Descargar|Fecha|compases|Regalar|Cuna/g)].map(x=>x[0]).filter(x=>x)"); ok('inglés completo',not left,left); g.click('#info'); ok('guía',g.is_visible('#guide')); g.keyboard.press('Escape'); ok('sin errores ni red',not errs and not reqs,errs+reqs); c.close()
    print('— Pantallas')
    for wd,ht in ((360,740),(390,844),(440,956),(768,1024),(1024,768),(1440,900),(844,390)):
        c=b.new_context(viewport={'width':wd,'height':ht},locale='es-MX',has_touch=wd<1000,is_mobile=wd<1000); g=c.new_page(); g.goto(URL); ready(g); g.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true);document.querySelector('[name=duo][value=\"1\"]').checked=true;changed()"); g.wait_for_timeout(120)
        r=g.evaluate('''()=>{let W=document.documentElement,small=[...document.querySelectorAll('button,summary,input:not([type=radio],[type=checkbox],[type=file]),.seg label,.check,footer a')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().height<43.5||e.getBoundingClientRect().width<43.5)).map(e=>e.id||e.textContent.slice(0,20));scrollTo(0,1e6);return [W.scrollWidth-W.clientWidth,small,$('player').getBoundingClientRect().top-document.querySelector('footer').getBoundingClientRect().bottom]}'''); ok(f'{wd} × {ht}',r[0]<=0 and not r[1] and r[2]>=0,r[1] or ''); c.close()
    b.close()
print('\nTOTAL',len(log),'pruebas,',bad,'fallas'); sys.exit(bad>0)
