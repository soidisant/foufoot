# Piloter le jeu dans un navigateur invisible, chacun le sien. Dans un terminal zsh ou bash, à la racine du projet :
#   export NAV=a1            un nom à soi, lettres a-f, chiffres et tirets seulement : deux personnes avec le même nom se gênent
#   . outils/essais/nav.sh
#   ouvre 1280x720 390x844x3,mobile,touch    une page du jeu par taille ; elles portent les numéros 2, 3…
#   js 2 "() => __game.S.phase"              une petite question, réponse tout de suite
#   lance 2 outils/essais/regles.js 40       un script entier (il rend un texte), 40 s au plus
#   photo 2 /chemin/image.png                capture d'écran
#   erreurs 2 ; ferme
RACINE=${RACINE:-$PWD}; CDT_="${CDT_:-$HOME/Applications/IntelliJ IDEA.app/Contents/plugins/chromeConnect/bin/chrome-devtools}"; : ${NAV:?choisis un nom : export NAV=a1}
TMPNAV=${TMPDIR:-/tmp}/nav-$NAV; mkdir -p "$TMPNAV"
nav(){ "$CDT_" --sessionId="$NAV" "$@"; }
ouvre(){ nav stop >/dev/null 2>&1; nav start --isolated --chromeArg=--use-fake-device-for-media-stream --chromeArg=--use-fake-ui-for-media-stream >/dev/null 2>&1; nav list_pages >/dev/null 2>&1; sleep .5; n=2; for t in "${@:-1280x720}"; do nav new_page "file://${PAGE:-$RACINE/index.html}${ADRESSE:-}" >/dev/null 2>&1; nav emulate $n --viewport "$t" >/dev/null; n=$((n+1)); done; sleep 1; }
js(){ nav evaluate_script "$2" --pageId $1 | sed -n 3p; }
charge(){ nav evaluate_script --pageId $1 --sourcePath "$(cd "$(dirname "$2")"; pwd)/$(basename "$2")" --format script >/dev/null; }
lance(){ f="$TMPNAV/lance$1.js"; sed '1s/^/window.__r=null;Promise.resolve().then(()=>/; $s/;*[[:space:]]*$//' "$2" > "$f"; echo ').then(r=>window.__r=String(r),e=>window.__r="ERREUR "+(e.stack||e)); 1' >> "$f"; charge $1 "$f"; r=null; for i in $(seq 1 $3); do r=$(js $1 "() => window.__r"); [ "$r" != null ] && break; sleep 1; done; echo "$r" | sed 's/\\n/\n/g; s/\\"/"/g; s/^"//; s/"$//'; }
photo(){ nav take_screenshot $1 --filePath "$2" >/dev/null; }
erreurs(){ nav list_console_messages $1 --types error | grep msgid | grep -v XNN | cut -c1-300; }
ferme(){ nav stop >/dev/null 2>&1; }
planche(){ lance $1 "$RACINE/outils/essais/planche.js" 45 | cut -c1-600; js $1 "() => PLURL" | sed 's/^"data:image\/jpeg;base64,//; s/"$//' | base64 -d > "$2"; } # planche 2 image.jpg, après avoir rempli window.PL
