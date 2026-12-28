"""Pictures for the simulator test: record labels and back sleeves drawn from plain catalogue data, photographed at the size a real
12-megapixel photo gives, and at the size of a frame of web video. No pictures of real covers."""
import random, sys, json, io, base64
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
rows = json.load(open(sys.argv[1])); out = sys.argv[2]; random.seed(11)
import glob
FONT = next(f for f in ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"] if glob.glob(f))
f = lambda n: ImageFont.truetype(FONT, max(6, int(n)))
MM = 12  # pixels per millimetre while drawing
def back(r, mm):
    im = Image.new("RGB", (315 * MM, 315 * MM), random.choice([(232, 226, 210), (28, 30, 38), (120, 34, 30), (24, 70, 92)])); d = ImageDraw.Draw(im); c = (20, 20, 20) if im.getpixel((0, 0))[0] > 180 else (240, 238, 230)
    d.text((20 * MM, 18 * MM), r["artist"][:26], font=f(16 * MM), fill=c); d.text((20 * MM, 40 * MM), r["title"][:30], font=f(12 * MM), fill=c)
    for i, t in enumerate(r["tracks"][:9]): d.text((20 * MM, (80 + i * 13) * MM), f"{i + 1}. {t[:40]}", font=f(6 * MM), fill=c)
    d.rectangle((200 * MM, 90 * MM, 295 * MM, 200 * MM), fill=(150, 140, 120)); k = mm / 0.716 * MM
    d.text((20 * MM, 290 * MM), r["label"][:24], font=f(k), fill=c); d.text((250 * MM, 290 * MM), r["catno"], font=f(k), fill=c); return im
def scene(im, w_photo):
    """the sleeve filling the guide (84 % of the screen's width), a little turned, soft and noisy like a hand-held photo"""
    big = Image.new("RGB", (int(im.width * 1.16),) * 2, (96, 78, 60)); o = (big.width - im.width) // 2; big.paste(im, (o, o)); big = big.rotate(random.uniform(-3, 3), Image.BICUBIC, fillcolor=(96, 78, 60))
    n = int(w_photo * 0.84 * 1.16); s = big.resize((n, n), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.9))
    return Image.fromarray((np.asarray(s).astype(np.float32) + np.random.default_rng(3).normal(0, 5, (n, n, 1))).clip(0, 255).astype("uint8"))
def put(im, m, name):
    if im.width > m: im = im.resize((m, m), Image.LANCZOS)
    im.save(out + "/" + name, quality=86)
T = []
for i, r in enumerate(rows):
    mm = [1.4, 1.7, 2.0, 2.5][i % 4]; im = back(r, mm); T.append({**r, "mm": mm}); put(scene(im, 3024), 3000, f"photo{i}.jpg"); put(scene(im, 1080), 1200, f"video{i}.jpg")
    if i == 0:
        p = Image.new("RGB", (3024, 4032), (96, 78, 60)); s = im.resize((2480, 2480), Image.LANCZOS); p.paste(s, (272, 700)); p.filter(ImageFilter.GaussianBlur(0.9)).save(out + "/camera.jpg", quality=90)
json.dump(T, open(out + "/list.json", "w")); import os
open(out + "/test.js", "w").write("const T=" + json.dumps([rows[0]["title"], rows[0]["artist"], rows[0]["catno"]]) + ";\n" + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "run.js")).read())
