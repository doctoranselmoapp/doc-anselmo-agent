#!/usr/bin/env python3
"""Genera los assets de marca de Dr Anselmo (SVG con texto vectorizado + PNG).
Uso: python3 brand/scripts/build_assets.py   (requiere fonttools, cairosvg, pillow y la fuente Geist variable)
Los SVG de monograma/favicon están escritos a mano; este script solo vectoriza texto (wordmark, OG) y exporta PNG/ICO."""
import os, glob, io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import cairosvg
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOGO, EXP = os.path.join(ROOT, "logo"), os.path.join(ROOT, "export")
os.makedirs(LOGO, exist_ok=True); os.makedirs(EXP, exist_ok=True)

CREMA, PAPEL, TINTA, TINTA2 = "#FAF6EC", "#FFFDF8", "#1B1A17", "#5A5448"
CELESTE, CELESTE_PROF, ORO, ORO_CLARO = "#75AADB", "#2B6396", "#B8862B", "#E3C173"

cands = glob.glob("/usr/share/fonts/**/Geist-VariableFont_wght.ttf", recursive=True) + glob.glob(os.path.expanduser("~/.fonts/Geist*.ttf"))
FONT_PATH = os.environ.get("GEIST_TTF", cands[0])
_cache = {}
def font(w):
    if w not in _cache:
        _cache[w] = instancer.instantiateVariableFont(TTFont(FONT_PATH), {"wght": w})
    return _cache[w]

def text_path(s, size, w=600, x=0, y=0, tracking=0.0):
    """Devuelve (d, ancho) con el texto convertido a contornos (sin depender de fuentes instaladas)."""
    f = font(w); gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
    k = size / upm; cx = 0.0; parts = []
    for ch in s:
        gn = cmap[ord(ch)]
        pen = SVGPathPen(gs)
        tp = TransformPen(pen, (k, 0, 0, -k, x + cx * k, y))
        gs[gn].draw(tp)
        parts.append(pen.getCommands())
        cx += f["hmtx"][gn][0] + tracking * upm
    return " ".join(p for p in parts if p), cx * k

def fmt(d):  # redondea números para SVG liviano
    import re
    return re.sub(r"-?\d+\.\d+", lambda m: ("%.2f" % float(m.group())).rstrip("0").rstrip("."), d)

def letters(stroke, color, bar):
    return (f'<g fill="none" stroke="{color}" stroke-width="{stroke}" stroke-linecap="round" stroke-linejoin="round">'
            '<path d="M8 17H16C23 17 27 23 27 32C27 41 23 47 16 47H8Z"/>'
            '<path d="M32 47L43.5 17L55 47"/></g>'
            f'<path d="M35.5 38H51.5" fill="none" stroke="{bar}" stroke-width="{stroke*0.8}"/>')

def write(path, s):
    open(path, "w", encoding="utf-8").write(s)

# --- Monograma (tile celeste, tinta + detalle oro) ---
mono = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-labelledby="t">'
        '<title id="t">Dr Anselmo, monograma DA</title>'
        f'<rect width="64" height="64" rx="14" fill="{CELESTE}"/>' + letters(5.5, TINTA, ORO) + '</svg>\n')
write(f"{LOGO}/monograma-da.svg", mono)

# --- Favicon (tile tinta, letras crema más gruesas para 16 px) ---
fav = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">'
       '<title>Dr Anselmo</title>'
       f'<rect width="64" height="64" rx="14" fill="{TINTA}"/>' + letters(7, CREMA, ORO_CLARO) + '</svg>\n')
write(f"{LOGO}/favicon.svg", fav)

# --- Avatar (cuadrado a sangre, margen de seguridad para recorte circular) ---
avatar = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">'
          '<title>Dr Anselmo, avatar</title>'
          f'<rect width="64" height="64" fill="{CELESTE}"/>'
          '<g transform="translate(32 32) scale(0.86) translate(-32 -32)">' + letters(5.5, TINTA, ORO) + '</g></svg>\n')
write(f"{LOGO}/avatar.svg", avatar)

# --- Logo horizontal: monograma + wordmark vectorizado ---
def horizontal(text_color, tile, letter_color, bar, bg=None):
    d, wd = text_path("Dr Anselmo", 40, 600, 80, 46, tracking=-0.02)
    w = int(80 + wd + 4)
    inner = (f'<rect width="64" height="64" rx="14" fill="{tile}"/>' + letters(5.5, letter_color, bar))
    bgr = f'<rect width="{w}" height="64" fill="{bg}"/>' if bg else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} 64" width="{w}" height="64" role="img" aria-labelledby="t">'
            f'<title id="t">Dr Anselmo</title>{bgr}{inner}<path fill="{text_color}" d="{fmt(d)}"/></svg>\n')
write(f"{LOGO}/logo-horizontal.svg", horizontal(TINTA, CELESTE, TINTA, ORO))
write(f"{LOGO}/logo-horizontal-negativo.svg", horizontal(CREMA, TINTA, CREMA, ORO_CLARO))

# --- Imagen OG 1200x630 ---
l1, _ = text_path("¿Ya te podés jubilar?", 84, 600, 96, 330, tracking=-0.03)
l2, _ = text_path("Preguntale a Dr Anselmo.", 84, 600, 96, 430, tracking=-0.03)
sub, _ = text_path("Te cuenta si ya podés jubilarte, qué te falta y qué hacer después.", 30, 400, 96, 505, tracking=-0.01)
foot, _ = text_path("Orientación inicial. No es asesoramiento legal ni reemplaza a ANSES.", 22, 400, 96, 568)
og = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">'
      '<title>Dr Anselmo: ¿Ya te podés jubilar? Preguntale a Dr Anselmo.</title>'
      f'<rect width="1200" height="630" fill="{CREMA}"/>'
      f'<g transform="translate(96 72) scale(1.25)"><rect width="64" height="64" rx="14" fill="{CELESTE}"/>' + letters(5.5, TINTA, ORO) + '</g>'
      f'<rect x="96" y="212" width="56" height="4" rx="2" fill="{ORO}"/>'
      f'<path fill="{TINTA}" d="{fmt(l1)}"/><path fill="{CELESTE_PROF}" d="{fmt(l2)}"/>'
      f'<path fill="{TINTA2}" d="{fmt(sub)}"/><path fill="{TINTA2}" d="{fmt(foot)}"/></svg>\n')
write(f"{EXP}/og.svg", og)

# --- Exportar PNG / ICO ---
def png(svg, out, w, h=None):
    cairosvg.svg2png(bytestring=svg.encode(), write_to=out, output_width=w, output_height=h or w)
for n in (16, 32, 48): png(fav, f"{EXP}/favicon-{n}.png", n)
png(fav, f"{EXP}/apple-touch-icon-180.png", 180)
png(avatar, f"{EXP}/avatar-512.png", 512)
png(og, f"{EXP}/og.png", 1200, 630)
png(mono, f"{EXP}/monograma-512.png", 512)
Image.open(f"{EXP}/favicon-48.png").save(f"{EXP}/favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print("ok")
