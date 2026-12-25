# FouFoot

Un jeu de foot en 3D dans le navigateur, dessiné comme un dessin animé japonais des années 90. Remonte le terrain de passe en passe, puis fais trembler les filets.

**[Jouer à FouFoot](https://soidisant.github.io/foufoot/)**

[![L'écran d'accueil de FouFoot : une équipe en bleu court vers toi dans un grand stade](accueil.jpg)](https://soidisant.github.io/foufoot/)

## Le jeu

- **Passe au bon moment.** Un défenseur arrive : attends-le, puis donne le ballon à un coéquipier libre. Plus tu passes tard, meilleure est la passe.
- **Tire.** Chaque remontée du terrain finit face au gardien.
- **Gagne des étoiles.** Les belles passes remplissent jusqu'à trois étoiles, et chacune débloque un super tir plus puissant.
- **Monte de niveau.** Les équipes adverses sont de plus en plus rapides et nombreuses.

## Les commandes

| Action | Clavier | Tactile | Caméra |
|---|---|---|---|
| Passe | ← → | glisser sur le côté | passe du pied sur le côté |
| Lob | ↑ | glisser vers le haut | un bras en l'air + le pied |
| Feinte | Espace | toucher | un tour sur toi-même |
| Tir | Espace, deux fois : le côté, puis la hauteur | toucher, deux fois | frappe du pied |
| Super tir | ↑ | glisser vers le haut | tenir la pose affichée, puis frapper |
| Pause | Échap ou P | bouton en bas à droite | les bras en croix |
| Plein écran | F | bouton à l'accueil | – |

## Jouer avec la caméra

Le jeu peut suivre tes mouvements : tu fais les passes et les tirs avec tes vrais pieds. Pose l'écran à hauteur de poitrine et recule de deux ou trois mètres. Une leçon montre chaque geste la première fois. Ce mode est fait pour un ordinateur ou une tablette.

L'image est analysée sur ton appareil : elle n'est ni enregistrée, ni envoyée. La détection utilise MediaPipe, de Google, qui reçoit des statistiques d'utilisation, jamais l'image.

## Sous le capot

Tout le jeu tient dans `index.html`, sans installation ni compilation. Il utilise [Three.js](https://threejs.org/) pour la 3D et [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) pour suivre le corps, tous deux chargés en ligne : il faut donc une connexion internet.
