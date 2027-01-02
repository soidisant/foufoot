#!/bin/zsh
# Tous les contrôles qui rendent un verdict, quatre à la fois, chacun dans son navigateur. À lancer à la racine du projet avant de publier :
#   zsh outils/essais/tout.sh                 tout (plusieurs minutes)
#   zsh outils/essais/tout.sh survie sortie   seulement ceux-là
#   ENSEMBLE=2 zsh outils/essais/tout.sh      deux à la fois, si l'ordinateur est chargé : un contrôle trop lent est compté comme un échec
# Échec : une ligne « NON » ou « RATÉ », une erreur dans la page, ou aucune réponse. La commande rend alors 1.
cd "${0:A:h}/../.." || exit 1; python3 outils/assembler.py --verifier || exit 1
D=$(mktemp -d); typeset -a L; L=($@); [ $#L = 0 ] && L=($(grep -lE "'NON |NON '|RATÉ" outils/essais/*.js | xargs -n1 basename | sed 's/\.js$//'))
un(){ local qui=$1; export NAV=f$2; . outils/essais/nav.sh; local ecran=412x915x1,mobile,touch; [ $qui = geantcam ] && ecran=1280x720 # les noms courts (f, i, n, r, t) servent à nav.sh
  ouvre $ecran; lance 2 outils/essais/$qui.js 110 > $D/$qui.txt; [ $qui = pauselangue ] || erreurs 2 | sed 's/^/ERREUR DE PAGE /' >> $D/$qui.txt; ferme; } # pauselangue fait manquer un fichier exprès
E=${ENSEMBLE:-4}; for k in $(seq 1 $E); do ( rang=$k; while [ $rang -le $#L ]; do un $L[$rang] $k; rang=$((rang+E)); done ) & done; wait # quatre files d'attente, pas plus de quatre navigateurs
mal=0; for f in $L; do t=$D/$f.txt; if ! grep -q '[^[:space:]]' $t || grep -qx 'null' $t; then echo "MUET   $f : aucune réponse"; mal=$((mal+1)); elif grep -qE '^ *NON |RATÉ|ERREUR' $t; then echo "ÉCHEC  $f"; grep -E '^ *NON |RATÉ|ERREUR' $t | head -6 | cut -c1-240 | sed 's/^/       /'; mal=$((mal+1)); else echo "ok     $f : $(tail -1 $t | cut -c1-110)"; fi; done
echo "$(($#L-mal)) contrôles réussis sur $#L (détail : $D)"; [ $mal = 0 ]
