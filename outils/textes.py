#!/usr/bin/env python3
"""Fabrique js/langues/xx.js à partir de outils/textes/*.txt (français¦anglais¦espagnol¦japonais¦chinois, une ligne par texte)."""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
N = ['en', 'es', 'ja', 'zh']; NOM = dict(en='English', es='Español', ja='日本語', zh='简体中文'); T = {k: [] for k in N}; vus = set()
for f in sorted((R/'outils/textes').glob('*.txt')):
    for l in f.read_text().split('\n'):
        if not l: continue
        if l[0] == '@':
            for k in N: T[k].append('\n  // '+l[2:])
            continue
        p = l.split('¦'); assert len(p) == 5, f'{f.name} : il faut cinq langues : {l}'; assert p[0] not in vus, f'{f.name} : texte déjà présent : {p[0]}'; vus.add(p[0])
        for k, v in zip(N, p[1:]):
            assert v.strip(), l; T[k].append('  '+json.dumps(p[0], ensure_ascii=False)+': '+json.dumps(v, ensure_ascii=False)+',')
for k in N: (R/f'js/langues/{k}.js').write_text("'use strict';\n/* "+NOM[k]+" : à gauche le texte français du jeu, à droite sa traduction.\n   # remplace un nombre, {} un morceau de phrase traduit à part ; #1, #2, {1}, {2} quand l'ordre change. */\nconst TEXTES={"+'\n'.join(T[k])+'\n};\n')
print(len(vus), 'textes par langue')
