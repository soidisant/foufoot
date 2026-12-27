#!/usr/bin/env python3
"""À lancer avant d'essayer ou de publier : vérifie qu'aucun nom n'est déclaré deux fois (tous les fichiers partagent la même portée),
puis marque chaque fichier de l'empreinte de son contenu dans index.html, pour que le navigateur ne mélange jamais deux versions."""
import hashlib, pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent; h = (R/'index.html').read_text(); L = []
def marque(m):
    f = m.group(2); L.append(f); return m.group(1)+f+'?v='+hashlib.sha1((R/f).read_bytes()).hexdigest()[:8]+'"'
h = re.sub(r'((?:src=|href=|[a-z]{2}:)")((?:js|css)/[a-z/-]+\.(?:js|css))(?:\?v=[0-9a-f]+)?"', marque, h)
js = [str(R/f) for f in L if f.endswith('.js') and 'langues/' not in f]+[str(R/'js/langues/ja.js')]
oublis = sorted(str(p.relative_to(R)) for d in ('js', 'css') for p in (R/d).rglob('*.*') if p.suffix in ('.js', '.css') and str(p.relative_to(R)) not in L and p.name not in ('app.js', 'style.css') and 'vendor' not in p.parts)
if oublis: print('Pas appelés par index.html :', ', '.join(oublis))
r = subprocess.run(['node', str(R/'outils/doublons.mjs'), *js], capture_output=True, text=True); print(r.stdout.strip() or r.stderr[:600])
if r.returncode: sys.exit(1)
if '--verifier' not in sys.argv: (R/'index.html').write_text(h); print(len(L), 'fichiers marqués')
