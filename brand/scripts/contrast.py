#!/usr/bin/env python3
"""Verifica contraste WCAG 2.x de los pares de color de la marca. Sale con código 1 si un par 'texto' no llega a AA."""
import sys
P = dict(crema="#FAF6EC", papel="#FFFDF8", tinta="#1B1A17", tinta2="#5A5448", celeste="#75AADB", celeste_prof="#2B6396",
         celeste_suave="#DCEAF6", oro="#B8862B", oro_claro="#E3C173", apto="#1E7A4C", apto_bg="#E3F1E8", sello="#B03A2E", sello_bg="#F8E4E1")
def lum(h):
    h = h.lstrip("#"); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def cr(a, b):
    la, lb = sorted((lum(P[a]), lum(P[b])), reverse=True); return (la + 0.05) / (lb + 0.05)
# (primer plano, fondo, uso, requisito) ; requisito: 4.5 texto normal, 3 texto grande / elementos gráficos, 0 = solo decorativo
PAIRS = [("tinta","crema","Texto principal",4.5),("tinta","papel","Texto en tarjetas",4.5),("tinta2","crema","Texto secundario",4.5),
 ("tinta2","papel","Texto secundario en tarjetas",4.5),("celeste_prof","crema","Links y acentos de texto",4.5),("celeste_prof","papel","Links en tarjetas",4.5),
 ("celeste_prof","celeste_suave","Texto acentuado sobre celeste suave",4.5),("tinta","celeste","Texto sobre celeste (botones, tile)",4.5),
 ("papel","celeste_prof","Texto sobre botón azul profundo",4.5),("crema","tinta","Texto invertido",4.5),("oro_claro","tinta","Detalle dorado sobre tinta",3),
 ("oro","tinta","Detalle dorado sobre tinta (variante oscura)",3),("oro","crema","Detalle dorado sobre crema (solo gráfico)",3),
 ("apto","crema","Texto APTO",4.5),("apto","apto_bg","Sello APTO",4.5),("sello","crema","Texto alerta",4.5),("sello","sello_bg","Sello TODAVÍA NO",4.5),
 ("celeste","crema","Celeste como relleno (NO texto)",0),("oro","crema","Oro como texto (NO permitido)",0)]
bad = 0
print("| Primer plano | Fondo | Uso | Ratio | Requisito | Resultado |\n|---|---|---|---|---|---|")
for fg, bg, uso, req in PAIRS:
    r = cr(fg, bg)
    res = "decorativo" if req == 0 else ("AA OK" if r >= req else "FALLA")
    if res == "FALLA": bad += 1
    print(f"| {fg} {P[fg]} | {bg} {P[bg]} | {uso} | {r:.2f}:1 | {'—' if req==0 else str(req)+':1'} | {res} |")
sys.exit(1 if bad else 0)
