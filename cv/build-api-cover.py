#!/usr/bin/env python3
"""Portada del proyecto API Weather para el portafolio, generada con VectorCraft.

Salida: cv/api-cover.webp (1600×900); se copia a public/Img/Proyectos/API_1.webp.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vc import VectorCraft  # noqa: E402

ACCENT = "#ff3914"
BG = "#0e0e0e"
CARD = "#181818"
EDGE = "#2c2c2c"
TEXT = "#f2f0ec"
MUTED = "#8d8983"
W, H = 800, 450

v = VectorCraft()


def bounds(oid):
    return v.cmd("document.inspect", {"ids": [oid]})["nodes"][0]["bounds"]


def rect(x, y, w, h, fill, radius=0, stroke=None, sw=1, opacity=None):
    p = {"x": x, "y": y, "width": w, "height": h}
    if radius:
        p["radius"] = radius
    oid = v.cmd("shape.rectangle", p)["id"]
    v.cmd("paint.setFill", {"ids": [oid], "color": fill} if fill else {"ids": [oid], "none": True})
    if stroke:
        v.cmd("paint.setStroke", {"ids": [oid], "color": stroke})
        v.cmd("stroke.set", {"ids": [oid], "weight": sw})
    else:
        v.cmd("paint.setStroke", {"ids": [oid], "none": True})
    if opacity is not None:
        v.cmd("object.setProps", {"ids": [oid], "opacity": opacity})
    return oid


def text(x, y, s, size, color, font="Inter", style="Regular", tracking=None, justify=None):
    p = {"x": x, "y": y, "text": s, "font": font, "style": style, "size": size, "color": color}
    if justify:
        p["justify"] = justify
    r = v.cmd("text.create", p)
    if "warning" in r:
        raise RuntimeError(r["warning"])
    if tracking:
        v.cmd("text.setStyle", {"id": r["id"], "tracking": tracking})
    return r["id"], bounds(r["id"])


def arrow(x1, y1, x2, y2, color=ACCENT, w=1.6):
    path = v.cmd("path.create", {"anchors": [{"x": x1, "y": y1}, {"x": x2, "y": y2}]})["id"]
    v.cmd("paint.setFill", {"ids": [path], "none": True})
    v.cmd("paint.setStroke", {"ids": [path], "color": color})
    v.cmd("stroke.set", {"ids": [path], "weight": w, "cap": "round"})
    # punta de flecha
    import math
    a = math.atan2(y2 - y1, x2 - x1)
    L, s = 8, 4.2
    p1 = (x2 - L * math.cos(a) + s * math.sin(a), y2 - L * math.sin(a) - s * math.cos(a))
    p2 = (x2 - L * math.cos(a) - s * math.sin(a), y2 - L * math.sin(a) + s * math.cos(a))
    head = v.cmd("path.create", {"anchors": [{"x": x2, "y": y2}, {"x": p1[0], "y": p1[1]},
                                             {"x": p2[0], "y": p2[1]}], "closed": True})["id"]
    v.cmd("paint.setFill", {"ids": [head], "color": color})
    v.cmd("paint.setStroke", {"ids": [head], "none": True})


def node(x, y, w, h, title, sub, highlight=False):
    rect(x, y, w, h, CARD, radius=10, stroke=ACCENT if highlight else EDGE, sw=1.4 if highlight else 1)
    _, tb = text(x + w / 2, y + h / 2 - 1, title, 12.5, TEXT, style="SemiBold", justify="center")
    text(x + w / 2, y + h / 2 + 14, sub, 8.2, ACCENT if highlight else MUTED, style="Medium",
         justify="center")


v.cmd("file.new", {"width": W, "height": H, "units": "Points", "colorMode": "rgb",
                   "name": "API Weather – portada"})
rect(0, 0, W, H, BG)

# retícula de puntos sutil
for gx in range(24, W, 24):
    for gy in range(24, H, 24):
        oid = v.cmd("shape.ellipse", {"x": gx - 0.6, "y": gy - 0.6, "width": 1.2, "height": 1.2})["id"]
        v.cmd("paint.setFill", {"ids": [oid], "color": "#262626"})
        v.cmd("paint.setStroke", {"ids": [oid], "none": True})

# Título
_, tb = text(48, 92, "API WEATHER", 60, TEXT, font="Bebas Neue", tracking=20)
text(50, 120, "//  BACKEND SERVERLESS EN AWS", 11, ACCENT, style="SemiBold", tracking=160)
# endpoint
rect(W - 48 - 250, 62, 250, 34, CARD, radius=8, stroke=EDGE)
_, gb = text(W - 48 - 250 + 16, 84, "GET", 11, ACCENT, font="JetBrains Mono")
text(gb["x"] + gb["width"] + 10, 84, "/weather?city=Bogota", 11, TEXT, font="JetBrains Mono")

# Diagrama
cy = 218
node(48, cy - 30, 124, 60, "Cliente", "HTTP GET")
node(212, cy - 30, 140, 60, "API Gateway", "REST · contrato propio")
node(392, cy - 30, 150, 60, "AWS Lambda", "Node.js 22 · TypeScript", highlight=True)
node(600, cy - 72, 152, 54, "Open-Meteo", "Geocoding · ciudad → coords")
node(600, cy + 18, 152, 54, "Open-Meteo", "Forecast · clima actual")
arrow(172, cy, 210, cy)
arrow(352, cy, 390, cy)
arrow(542, cy - 8, 598, cy - 45)
arrow(542, cy + 8, 598, cy + 45)

# Tarjeta de respuesta JSON
cx, cyy, cw, ch = 48, 300, 400, 112
rect(cx, cyy, cw, ch, CARD, radius=10, stroke=EDGE)
for i, c in enumerate(("#ff5f57", "#febc2e", "#28c840")):
    oid = v.cmd("shape.ellipse", {"x": cx + 14 + i * 12, "y": cyy + 11, "width": 7, "height": 7})["id"]
    v.cmd("paint.setFill", {"ids": [oid], "color": c})
    v.cmd("paint.setStroke", {"ids": [oid], "none": True})
text(cx + cw - 14, cyy + 18, "200 OK · application/json", 8, MUTED, font="JetBrains Mono",
     justify="right")
code = [
    ("{", TEXT),
    ('  "city": "Bogotá",  "country": "Colombia",', None),
    ('  "current": {', None),
    ('    "temperature": { "value": 23.4, "unit": "°C" },', None),
    ('    "condition": "Mayormente despejado"', None),
    ("  }", TEXT),
    ("}", TEXT),
]
for i, (ln, col) in enumerate(code):
    oid, _ = text(cx + 16, cyy + 36 + i * 11.2, ln, 8.6, col or "#d9d6d0", font="JetBrains Mono")
    # claves en acento
    import re
    raw = ln
    for m in re.finditer(r'"[^"]+"(?=:)', raw):
        st = len(raw[:m.start()].encode("utf-8"))
        en = st + len(m.group(0).encode("utf-8"))
        v.cmd("text.setRangeStyle", {"id": oid, "start": st, "end": en, "fill": ACCENT})

# Métricas
stats = [("57", "PRUEBAS UNITARIAS"), ("~97 %", "COBERTURA"), ("CI", "GITHUB ACTIONS")]
sx = 488
for i, (big, small) in enumerate(stats):
    x = sx + i * 92
    text(x, 352, big, 40, ACCENT, font="Bebas Neue")
    text(x + 1, 370, small, 7, MUTED, style="SemiBold", tracking=80)
# chips
chips = ["TypeScript", "Serverless Framework", "Vitest", "Biome"]
x = sx
for c in chips:
    tid, b = text(0, 0, c, 8, TEXT, style="Medium")
    w = b["width"] + 16
    pill = rect(x, 390, w, 20, CARD, radius=10, stroke=EDGE)
    v.cmd("object.arrange.sendBackward", {"ids": [pill]})
    v.cmd("object.move", {"ids": [tid], "dx": x + 8 - b["x"], "dy": 390 + 6 - b["y"]})
    x += w + 6
rect(0, H - 4, W, 4, ACCENT)

v.cmd("select.none")
r = v.cmd("document.export", {"path": os.path.join(HERE, "api-cover.webp"), "scale": 2})
print("export:", r)
v.preview_png(os.path.join(HERE, "api-cover-preview.png"), 1200)
v.close()

# El sandbox de VectorCraft solo escribe en cv/; copiar al sitio desde aquí.
import shutil  # noqa: E402
shutil.copyfile(os.path.join(HERE, "api-cover.webp"), os.path.join(HERE, "..", "public/Img/Proyectos/API_1.webp"))
print("copiado a public/Img/Proyectos/API_1.webp")
