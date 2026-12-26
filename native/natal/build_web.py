#!/usr/bin/env python3
"""Arma el HTML autónomo. Uso: python3 build_web.py  (sin dependencias)."""
import base64, json, os, pathlib, re, shutil
R = pathlib.Path(__file__).resolve().parent
rd = lambda p: (R / p).read_text(encoding='utf-8')
cfg = json.loads(rd('fonts/fonts.json'))
MIME = {'.woff2': ('font/woff2', 'woff2'), '.woff': ('font/woff', 'woff'), '.otf': ('font/otf', 'opentype'), '.ttf': ('font/ttf', 'truetype')}
faces = ''
for f in cfg['faces']:
    p = R / 'fonts' / f['file']; mime, fmt = MIME[p.suffix.lower()]
    faces += "@font-face{font-family:'%s';font-weight:%d;font-style:normal;font-display:block;src:url(data:%s;base64,%s) format('%s')%s}\n" % (
        cfg['family'], f['weight'], mime, base64.b64encode(p.read_bytes()).decode(), fmt, ';unicode-range:' + f['range'] if f.get('range') else '')
faces += ":root{--font:'%s',system-ui,sans-serif}" % cfg['family']
lp = json.loads(rd('data/logo_paths.json')); logo = lp['grooves'] + lp['psl']
css = rd('src/style.css')
part = {'/*FONTS*/': faces, '/*CSS*/': css, '/*ASTRONOMY*/': rd('vendor/astronomy.js'), '/*MP4*/': rd('vendor/mp4-muxer.js').replace('</script','<\\/script'), '/*CITIES*/': rd('data/cities.json'),
        '/*FONTNAME*/': json.dumps(cfg['family']), '/*LOGO*/': json.dumps(logo), '{{grooves}}': lp['grooves'], '{{psl}}': lp['psl'],
        '/*ENGINE*/': rd('src/engine.js'), '/*DISC*/': rd('src/disc.js'), '/*ORBITAL*/': rd('src/orbital.js'), '/*STUDIO*/': rd('src/studio.js'), '/*GUIDE*/': rd('src/guide.js'), '/*APP*/': rd('src/app.js').replace('/*SHOP*/', rd('src/shop.js').replace('/*SALE*/', '1+' if os.environ.get('VENTA') == '1' else ''))}
html = re.sub('|'.join(map(re.escape, part)), lambda m: part[m[0]], rd('src/index.html'))
app = html.replace('<!--HEAD-->', '')
(R / 'dist').mkdir(exist_ok=True); (R / 'ios/NatalSynth/www').mkdir(parents=True, exist_ok=True)
(R / 'dist/NatalSynth-2.3.html').write_text(app, encoding='utf-8')
(R / 'ios/NatalSynth/www/index.html').write_text(app, encoding='utf-8')
if (R / 'site/head.html').exists():
    (R / 'site/index.html').write_text(html.replace('<!--HEAD-->', rd('site/head.html')), encoding='utf-8')
print('listo', len(app) // 1024, 'KB · tipografía', cfg['family'])
