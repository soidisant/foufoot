#!/usr/bin/env python3
"""Dessine l'icône : le ballon seul pour l'onglet, et le ballon lancé sur fond bleu pour l'écran d'accueil du téléphone. Écrit les deux SVG ; les PNG en sont tirés par outils/essais/icones.js."""
import math, pathlib
D = pathlib.Path(__file__).resolve().parent.parent/'icones'
ENCRE, CREME, OMBRE, BLEU, OR = '#1a1420', '#fbf5e3', '#d9cfb4', '#1f5f8c', '#f0bf3a'
def p(a, r, cx=0, cy=0): a = math.radians(a-90); return f'{cx+r*math.cos(a):.1f} {cy+r*math.sin(a):.1f}'
def poly(l): return 'M'+'L'.join(l)+'Z'
def ballon(cx, cy, R, trait, tour, bord=.80, large=17):
    c = poly([p(tour+72*i, R*.36) for i in range(5)])                                                        # la pastille du milieu
    b = ''.join(poly([p(tour+72*i-large-5, R*1.1), p(tour+72*i-large, R*(bord+.08)), p(tour+72*i, R*bord), p(tour+72*i+large, R*(bord+.08)), p(tour+72*i+large+5, R*1.1)]) for i in range(5))   # celles du bord, coupées par la rondeur
    l = ''.join(f'M{p(tour+72*i, R*.3)}L{p(tour+72*i, R*(bord+.05))}' for i in range(5))                     # les coutures
    return f'''<g transform="translate({cx} {cy})"><clipPath id="r"><circle r="{R}"/></clipPath><circle r="{R}" fill="{CREME}"/><g clip-path="url(#r)"><path d="M{-R*1.1:.0f} {R*1.1:.0f}H{R*1.1:.0f}V{-R*.55:.0f}A{R*1.18:.0f} {R*1.18:.0f} 0 0 1 {-R*.62:.0f} {R*.74:.0f}Z" fill="{OMBRE}"/><path d="{l}" stroke="{ENCRE}" stroke-width="{trait*.62:.1f}" fill="none"/><path d="{c}{b}" fill="{ENCRE}" stroke="{ENCRE}" stroke-width="{trait*.5:.1f}" stroke-linejoin="round"/></g><circle r="{R}" fill="none" stroke="{ENCRE}" stroke-width="{trait}"/></g>'''
def traine(cx, cy, R, l, w, a, c, ep):   # une flamme derrière le ballon : large contre lui, en pointes dans le coin
    u = lambda x, y: (lambda t: f'{cx+x*math.cos(t)-y*math.sin(t):.1f} {cy+x*math.sin(t)+y*math.cos(t):.1f}')(math.radians(a))
    return f'<path d="{poly([u(0, -w), u(l*.70, -w*.94), u(l*.62, -w*.60), u(l*.96, -w*.50), u(l*.80, -w*.16), u(l*1.18, w*.06), u(l*.80, w*.30), u(l*.98, w*.62), u(l*.62, w*.64), u(l*.68, w*.98), u(0, w)])}" fill="{c}" stroke="{ENCRE}" stroke-width="{ep}" stroke-linejoin="round"/>'
# pour l'onglet : un liseré clair autour du trait, sinon le ballon se perd sur un navigateur sombre
(D/'ballon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31.5" fill="{OR}"/>{ballon(32, 32, 26, 4.4, 0, .86, 15)}</svg>\n')
X, Y = 292, 220
f = ''.join(f'<path d="{poly([p(a-3, 640, X, Y), p(a, 178, X, Y), p(a+3, 640, X, Y)])}" fill="#ffffff" opacity=".17"/>' for a in range(6, 366, 18))
(D/'appli.svg').write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="{BLEU}"/>{f}{traine(X, Y, 146, 330, 138, 135, OR, 15)}{traine(X, Y, 146, 238, 92, 135, "#c8452f", 11)}{ballon(X, Y, 146, 18, -14)}</svg>\n''')
