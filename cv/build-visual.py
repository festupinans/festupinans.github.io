#!/usr/bin/env python3
"""Genera el CV visual con VectorCraft (headless, vía MCP).

Salidas (en cv/):
  - cv-visual.vectorcraft            documento editable en VectorCraft
  - Francisco_Estupinan_CV.pdf       PDF con texto real (seleccionable)
  - cv-visual-preview.png            vista previa

Uso:  python3 cv/build-visual.py   (requiere el flatpak ai.storyteller.vectorcraft
      con las fuentes Bebas Neue e Inter Bold/ExtraBold añadidas; ver cv/fonts/)
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from vc import VectorCraft  # noqa: E402

# ── Paleta e identidad (igual que el portafolio) ────────────────────────────
ACCENT = "#ff3914"
ACCENT_TINT = "#ffece7"
INK = "#111111"
BODY = "#33312e"
MUTED = "#6d6a66"
DARK = "#111111"
SIDEBAR = "#f4f3f0"
RULE = "#dedbd5"
WHITE = "#ffffff"

DISPLAY = "Bebas Neue"
SANS = "Inter"

W, H = 612, 936                    # oficio colombiano: 21,6 × 33 cm
HEADER_H = 138
SIDE_W = 198
SIDE_X, SIDE_TW = 26, 148          # columna lateral: x y ancho de texto
MAIN_X, MAIN_R = 224, 578          # columna principal
TL_X = MAIN_X + 4                  # línea de tiempo
JOB_X = MAIN_X + 16
TOP = HEADER_H + 30

v = VectorCraft()


# ── Primitivas ──────────────────────────────────────────────────────────────
def bounds(oid):
    return v.cmd("document.inspect", {"ids": [oid]})["nodes"][0]["bounds"]


def rect(x, y, w, h, fill, radius=0, opacity=None):
    p = {"x": x, "y": y, "width": w, "height": h}
    if radius:
        p["radius"] = radius
    oid = v.cmd("shape.rectangle", p)["id"]
    v.cmd("paint.setFill", {"ids": [oid], "color": fill})
    v.cmd("paint.setStroke", {"ids": [oid], "none": True})
    if opacity is not None:
        v.cmd("object.setProps", {"ids": [oid], "opacity": opacity})
    return oid


def circle(cx, cy, r, fill, opacity=None, stroke=None, stroke_w=0):
    oid = v.cmd("shape.ellipse", {"x": cx - r, "y": cy - r, "width": 2 * r, "height": 2 * r})["id"]
    v.cmd("paint.setFill", {"ids": [oid], "color": fill})
    if stroke:
        v.cmd("paint.setStroke", {"ids": [oid], "color": stroke})
        v.cmd("stroke.set", {"ids": [oid], "weight": stroke_w})
    else:
        v.cmd("paint.setStroke", {"ids": [oid], "none": True})
    if opacity is not None:
        v.cmd("object.setProps", {"ids": [oid], "opacity": opacity})
    return oid


def line(x1, y1, x2, y2, color, weight=0.75):
    oid = v.cmd("shape.line", {"x1": x1, "y1": y1, "x2": x2, "y2": y2})["id"]
    v.cmd("paint.setFill", {"ids": [oid], "none": True})
    v.cmd("paint.setStroke", {"ids": [oid], "color": color})
    v.cmd("stroke.set", {"ids": [oid], "weight": weight})
    return oid


def text(x, y, s, size, color=BODY, style="Regular", font=SANS, width=None,
         leading=None, tracking=None, justify=None, bullets=False, space_after=None):
    """Texto de punto (y = línea base) o de área (y = borde superior) si hay width."""
    p = {"x": x, "y": y, "text": s, "font": font, "style": style, "size": size, "color": color}
    if width:
        p["area"] = {"width": width, "height": 10, "fit": "autoHeight"}
    if justify:
        p["justify"] = justify
    r = v.cmd("text.create", p)
    if "warning" in r:
        raise RuntimeError(f"Fuente no disponible: {r['warning']}")
    oid = r["id"]
    st = {}
    if leading:
        st["leading"] = leading
    if tracking:
        st["tracking"] = tracking
    if st:
        v.cmd("text.setStyle", {"id": oid, **st})
    if bullets or space_after is not None:
        fmt = {"id": oid}
        if bullets:
            fmt.update({"list": "bullet", "bullet": "dot", "leftIndent": 9, "firstLineIndent": -9})
        if space_after is not None:
            fmt["spaceAfter"] = space_after
        v.cmd("text.setFormat", fmt)
    return oid, bounds(oid)


def style_range(oid, full, sub, **attrs):
    i = full.index(sub)
    start = len(full[:i].encode("utf-8"))
    end = start + len(sub.encode("utf-8"))
    v.cmd("text.setRangeStyle", {"id": oid, "start": start, "end": end, **attrs})


def link(oid, url):
    v.cmd("attributes.set", {"ids": [oid], "url": url})


# ── Bloques de diseño ───────────────────────────────────────────────────────
def heading(x, y, label, right):
    # "//" y el título como objetos separados: así el PDF conserva el espacio entre ambos
    _, sb = text(x, y + 14, "//", 16, ACCENT, font=DISPLAY, tracking=20)
    _, b = text(sb["x"] + sb["width"] + 4, y + 14, label, 16, INK, font=DISPLAY, tracking=20)
    line(b["x"] + b["width"] + 8, y + 9, right, y + 9, RULE, 0.75)
    return y + 27


def chips(x, y, items, right):
    cx, cy, h = x, y, 14
    for it in items:
        # medir el texto antes de dibujar la píldora
        tid, tb = text(0, 0, it, 6.9, ACCENT, style="SemiBold")
        w = tb["width"] + 12
        if cx + w > right:
            cx, cy = x, cy + h + 4
        pill = rect(cx, cy, w, h, ACCENT_TINT, radius=7)
        v.cmd("object.arrange.sendBackward", {"ids": [pill]})
        v.cmd("object.move", {"ids": [tid], "dx": cx + 6 - tb["x"], "dy": cy + 4.1 - tb["y"]})
        cx += w + 4
    return cy + h


def sphere_of_particles(cx, cy, radius, n=230):
    """Guiño al fondo de partículas 3D del portafolio: esfera de Fibonacci proyectada."""
    golden = math.pi * (3 - math.sqrt(5))
    tilt = math.radians(22)
    pts = []
    for i in range(n):
        yy = 1 - (i / (n - 1)) * 2
        rr = math.sqrt(1 - yy * yy)
        th = golden * i
        x, z = math.cos(th) * rr, math.sin(th) * rr
        y2 = yy * math.cos(tilt) - z * math.sin(tilt)
        z2 = yy * math.sin(tilt) + z * math.cos(tilt)
        pts.append((x, y2, z2))
    pts.sort(key=lambda p: p[2])  # de atrás hacia adelante
    for x, y, z in pts:
        depth = (z + 1) / 2
        circle(cx + x * radius, cy + y * radius, 0.55 + 1.15 * depth, ACCENT,
               opacity=round(12 + 78 * depth))


# ── Documento ───────────────────────────────────────────────────────────────
v.cmd("file.new", {"width": W, "height": H, "units": "Points", "backgroundContents": "white",
                   "colorMode": "rgb", "name": "Francisco Estupiñán – CV"})
v.cmd("file.info", {
    "title": "Francisco Estupiñán – CV – Desarrollador XR y Backend",
    "author": "Francisco Estupiñán",
    "description": "Hoja de vida: Desarrollador XR, Backend e IA y Agentes",
    "keywords": "Desarrollador XR, Unity, Three.js, WebXR, Node.js, TypeScript, AWS Lambda, IA, RAG, MCP",
})

# Fondos
rect(0, 0, W, HEADER_H, DARK)
rect(0, HEADER_H, W, 3, ACCENT)
rect(0, HEADER_H + 3, SIDE_W, H - HEADER_H - 3, SIDEBAR)
sphere_of_particles(520, 69, 50)

# ── Encabezado ──────────────────────────────────────────────────────────────
_, nb = text(36, 64, "FRANCISCO", 46, WHITE, font=DISPLAY, tracking=15)
text(nb["x"] + nb["width"] + 11, 64, "ESTUPIÑÁN", 46, ACCENT, font=DISPLAY, tracking=15)
tl = "DESARROLLADOR XR  ·  BACKEND  ·  IA & AGENTES"
text(37, 85, tl, 9.5, "#e9e6e1", style="SemiBold", tracking=120)

contact = [
    ("+57 302 336 4308", "tel:+573023364308"),
    ("franciscoestupinan4@gmail.com", "mailto:franciscoestupinan4@gmail.com"),
    ("Pasto, Colombia", None),
]
links = [
    ("pachodev.netlify.app", "https://pachodev.netlify.app"),
    ("linkedin.com/in/festupinans", "https://www.linkedin.com/in/festupinans/"),
    ("github.com/festupinans", "https://github.com/festupinans"),
]
for row, base in ((contact, 107), (links, 121)):
    x = 37
    for i, (label, url) in enumerate(row):
        if i:
            circle(x + 6, base - 2.6, 1.3, ACCENT)
            x += 12
        tid, tb = text(x, base, label, 8, "#bdb9b3")
        if url:
            link(tid, url)
        x = tb["x"] + tb["width"]

# ── Columna principal ───────────────────────────────────────────────────────
y = heading(MAIN_X, TOP, "PERFIL", MAIN_R)
perfil = ("Desarrollador XR y Diseñador Industrial. Creo experiencias multiplataforma de Realidad "
          "Extendida (VR, AR, MR) y metaversos con Unity/C#, Three.js y WebGL/WebGPU, con foco en "
          "rendimiento y gamificación para sectores educativos y empresariales. Diseño soluciones de IA "
          "(agentes, RAG y MCP) en la nube o 100 % en local con modelos open-source, y construyo APIs REST "
          "serverless con Node.js, TypeScript y AWS, respaldadas por pruebas automatizadas y CI/CD.")
_, b = text(MAIN_X, y, perfil, 8.8, BODY, width=MAIN_R - MAIN_X, leading=13.6)
y = b["y"] + b["height"] + 18

y = heading(MAIN_X, y, "EXPERIENCIA", MAIN_R)
jobs = [
    ("Desarrollador de Experiencias Interactivas XR", "Newrona", "Oct. 2023 – Presente", [
        "Simulador VR de entrenamiento en líneas de transmisión para Meta Quest (OpenXR, XR Interaction "
        "Toolkit), con framework propio de tareas y puntaje reportado por API.",
        "Apps educativas de RA: maquetas 3D por roles en tabletas (AR Foundation) y cartillas impresas "
        "con 30 marcadores (Vuforia).",
        "Juegos web: plataforma gamificada WebGL/WebGPU con 5 niveles 3D, juego educativo offline en "
        "Astro/TypeScript y juego para tótem con ranking en PHP/MySQL.",
        "RA web “11 Años Newrona” con shaders personalizados y assets 3D optimizados.",
        "Implemento agentes de IA y chatbots que optimizan procesos y la atención al cliente.",
    ]),
    ("Líder de Desarrollo", "Light Skills Dojo", "Sep. 2022 – Presente", [
        "Lidero la arquitectura técnica de experiencias interactivas, llevando conceptos artísticos "
        "a productos funcionales.",
        "Sistemas de interacción e integración hardware-software con Unreal Engine, Unity y Three.js; "
        "“El Viajero” VR, proyecto premiado en 2024.",
    ]),
    ("Diseñador Industrial", "Museo Nacional de Colombia", "Abr.–May. 2025 · Feb.–Jun. 2023", [
        "Planimetrías técnicas de mobiliario para las salas 16 y 17 (incluida “Casa Común”), cotización "
        "de insumos y coordinación con proveedores según el cronograma de montaje.",
    ]),
]
tl_top = y + 4
dots = []
for title, company, dates, bullets in jobs:
    dots.append(y + 5)
    _, b = text(JOB_X, y, title, 9.6, INK, style="Bold", width=MAIN_R - JOB_X)
    y = b["y"] + b["height"] + 3
    meta = f"{company}   {dates}"
    mid, b = text(JOB_X, y, meta, 7.9, MUTED, style="Medium", width=MAIN_R - JOB_X)
    style_range(mid, meta, company, fill=ACCENT, style="SemiBold")
    y = b["y"] + b["height"] + 7
    _, b = text(JOB_X, y, "\n".join(bullets), 8.6, BODY, width=MAIN_R - JOB_X,
                leading=12.8, bullets=True, space_after=3)
    y = b["y"] + b["height"] + 14
line(TL_X, tl_top, TL_X, dots[-1], RULE, 1)
for dy in dots:
    circle(TL_X, dy, 3.4, ACCENT, stroke=WHITE, stroke_w=1.5)
y += 8

y = heading(MAIN_X, y, "PROYECTOS", MAIN_R)
_, b = text(MAIN_X, y, "API Weather – Backend serverless en AWS", 9.6, INK, style="Bold",
            width=MAIN_R - MAIN_X)
y = b["y"] + b["height"] + 1.5
gh = "github.com/festupinans/API_Weather"
meta = f"Proyecto personal   {gh}"
mid, b = text(MAIN_X, y, meta, 7.9, MUTED, style="Medium", width=MAIN_R - MAIN_X)
style_range(mid, meta, gh, fill=ACCENT, style="SemiBold")
link(mid, "https://github.com/festupinans/API_Weather")
y = b["y"] + b["height"] + 3
proj = [
    "API REST en TypeScript sobre AWS Lambda y API Gateway que integra Open-Meteo con un "
    "contrato propio; infraestructura como código con Serverless Framework.",
    "Arquitectura por capas, manejo centralizado de errores, timeouts y logs JSON con requestId; "
    "57 pruebas con Vitest (~97 % de cobertura) y CI en GitHub Actions.",
]
_, b = text(MAIN_X, y, "\n".join(proj), 8.6, BODY, width=MAIN_R - MAIN_X, leading=12.8,
            bullets=True, space_after=3)
y = b["y"] + b["height"] + 9
y = chips(MAIN_X, y, ["TypeScript", "Node.js", "AWS Lambda", "API Gateway", "Vitest",
                      "GitHub Actions"], MAIN_R)
y += 16
_, b = text(MAIN_X, y, "Portafolio web interactivo 3D", 9.6, INK, style="Bold", width=MAIN_R - MAIN_X)
y = b["y"] + b["height"] + 1.5
site = "pachodev.netlify.app"
meta = f"Proyecto personal   {site}"
mid, b = text(MAIN_X, y, meta, 7.9, MUTED, style="Medium", width=MAIN_R - MAIN_X)
style_range(mid, meta, site, fill=ACCENT, style="SemiBold")
link(mid, "https://pachodev.netlify.app")
y = b["y"] + b["height"] + 3
_, b = text(MAIN_X, y, "Astro con SSR en Netlify; fondo de partículas 3D con Three.js, bloom y GSAP.",
            8.6, BODY, width=MAIN_R - MAIN_X, leading=12.8, bullets=True)
y = b["y"] + b["height"]
main_bottom = y

# ── Columna lateral ─────────────────────────────────────────────────────────
SR = SIDE_X + SIDE_TW
y = heading(SIDE_X, TOP, "HABILIDADES", SR)
skills = [
    ("XR Y 3D", "Unity · Unreal Engine · OpenXR · XR Interaction Toolkit · AR Foundation · Vuforia · Meta Quest · WebXR · Three.js · WebGL · WebGPU · Shaders"),
    ("LENGUAJES", "C# · TypeScript · JavaScript · Python"),
    ("BACKEND Y CLOUD", "Node.js · APIs REST · AWS Lambda · API Gateway · Serverless Framework · "
                        "PHP · MySQL · Firebase · PostgreSQL · MongoDB"),
    ("CALIDAD Y DEVOPS", "Vitest · GitHub Actions (CI/CD) · Biome · Git"),
    ("FRONTEND", "React · Astro · Vite · HTML · CSS"),
    ("IA Y AGENTES", "Agentes · RAG · MCP · LangChain · Ollama · vLLM · llama.cpp · LLaMA · Mistral · Qwen"),
    ("DISEÑO", "Blender · SketchUp · LayOut · Photoshop · Illustrator"),
]
for label, items in skills:
    items = items.replace(" · ", "\u00a0· ")
    _, b = text(SIDE_X, y, label, 6.8, ACCENT, style="Bold", width=SIDE_TW, tracking=110)
    y = b["y"] + b["height"] + 3.5
    _, b = text(SIDE_X, y, items, 8.1, BODY, width=SIDE_TW, leading=12.2)
    y = b["y"] + b["height"] + 9
y += 6

y = heading(SIDE_X, y, "IDIOMAS", SR)
for lang, level, filled in (("Español", "Nativo", 5), ("Inglés", "B2", 4)):
    _, b = text(SIDE_X, y + 8, lang, 8.2, INK, style="SemiBold")
    text(SR, y + 8, level, 7.8, MUTED, style="Medium", justify="right")
    by = y + 12.5
    seg = (SIDE_TW - 4 * 4) / 5
    for i in range(5):
        rect(SIDE_X + i * (seg + 4), by, seg, 3, ACCENT if i < filled else RULE, radius=1.5)
    y = by + 16
y += 8

y = heading(SIDE_X, y, "EDUCACIÓN", SR)
edu = [
    ("Diseñador Industrial", "Universidad Nacional de Colombia", "2017 – 2023"),
    ("Diplomados: Desarrollo de Software, Fundamentos de Programación, Programación Básica",
     "Universidad El Bosque", "2022"),
]
for title, inst, dates in edu:
    _, b = text(SIDE_X, y, title, 8.4, INK, style="SemiBold", width=SIDE_TW, leading=11.6)
    y = b["y"] + b["height"] + 3
    s = f"{inst}\n{dates}"
    mid, b = text(SIDE_X, y, s, 7.8, MUTED, width=SIDE_TW, leading=11.6)
    style_range(mid, s, dates, fill=ACCENT, style="SemiBold")
    y = b["y"] + b["height"] + 11
y += 6

y = heading(SIDE_X, y, "PREMIOS", SR)
awards = [
    ("Festival Narrar el Futuro 2024", "Proyecto ganador · El Viajero"),
    ("Beca Mincultura 2024", "Proyecto ganador · El Viajero"),
    ("Lápiz de Acero 2024", "Nominación · El Viajero"),
]
for title, sub in awards:
    _, b = text(SIDE_X, y, title, 8.2, INK, style="SemiBold", width=SIDE_TW)
    y = b["y"] + b["height"] + 2.5
    _, b = text(SIDE_X, y, sub, 7.8, MUTED, width=SIDE_TW)
    y = b["y"] + b["height"] + 10
side_bottom = y

print(f"main_bottom={main_bottom:.1f} side_bottom={side_bottom:.1f} (límite {H - 24})")
if max(main_bottom, side_bottom) > H - 20:
    print("ADVERTENCIA: el contenido se sale de la página")

# ── Salidas ─────────────────────────────────────────────────────────────────
v.cmd("select.none")
v.cmd("document.save", {"path": os.path.join(HERE, "cv-visual.vectorcraft")})
r = v.cmd("document.exportPdf", {"path": os.path.join(HERE, "Francisco_Estupinan_CV.pdf"),
                                 "preserveEditing": False, "compatibility": "1.7"})
print("pdf:", r.get("bytes"), r.get("warnings"))
v.preview_png(os.path.join(HERE, "cv-visual-preview.png"), 1600)
v.close()

# El sandbox de VectorCraft solo escribe en cv/; copiar al sitio desde aquí.
import shutil  # noqa: E402
shutil.copyfile(os.path.join(HERE, "Francisco_Estupinan_CV.pdf"), os.path.join(HERE, "..", "public/Francisco_Estupinan_CV.pdf"))
print("copiado a public/Francisco_Estupinan_CV.pdf")
