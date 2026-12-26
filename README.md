# FouFoot

Un jeu de foot en 3D dans le navigateur, dessiné comme un dessin animé japonais des années 90. Remonte le terrain de passe en passe, puis fais trembler les filets.

**[Jouer à FouFoot](https://soidisant.github.io/foufoot/)** · en français, [English](https://soidisant.github.io/foufoot/?lang=en), [español](https://soidisant.github.io/foufoot/?lang=es), [日本語](https://soidisant.github.io/foufoot/?lang=ja) ou [简体中文](https://soidisant.github.io/foufoot/?lang=zh)

*A 3D football game that runs in your browser and looks like a 90s Japanese cartoon. Play with the keyboard, by touch, or with your own feet in front of the camera.*

[![L'écran d'accueil de FouFoot : dans un grand stade, un joueur en bleu saute avec le ballon par-dessus un tacle](accueil.jpg)](https://soidisant.github.io/foufoot/)

## Le jeu

- **Passe au bon moment.** Un défenseur arrive : attends-le, puis donne le ballon à un coéquipier libre. Plus tu passes tard, meilleure est la passe.
- **Saute par-dessus les tacles.** Dès le niveau 3, des défenseurs se jettent de loin. Sous la pluie, ils glissent encore plus vite.
- **Tire.** Chaque remontée du terrain finit face au gardien.
- **Gagne des étoiles.** Les belles passes remplissent jusqu'à trois étoiles, et chacune débloque un super tir plus puissant.
- **Regagne tes vies.** Quand il t'en manque une, une cible apparaît dans un coin du but. La toucher rend une vie, mais le gardien la protège et un super tir ne compte pas.
- **Monte de niveau.** Les équipes adverses sont de plus en plus rapides et nombreuses.

## Les commandes

| Action | Clavier | Tactile | Caméra |
|---|---|---|---|
| Passe | ← → | glisser sur le côté | passe du pied sur le côté |
| Lob | ↑ | glisser vers le haut | un bras en l'air + le pied |
| Feinte | Espace | toucher | un tour sur toi-même |
| Saut | ↓ | glisser vers le bas | un petit saut sur place |
| Tir | Espace, deux fois : le côté, puis la hauteur | toucher, deux fois | frappe du pied |
| Super tir | ↑ | glisser vers le haut | tenir la pose affichée, puis frapper |
| Pause | Échap ou P | bouton en bas à droite | les bras en croix |
| Plein écran | F | bouton à l'accueil | – |

## Jouer avec la caméra

Le jeu peut suivre tes mouvements : tu fais les passes et les tirs avec tes vrais pieds. Pose l'écran à hauteur de poitrine et recule de deux ou trois mètres : la caméra doit voir ta tête et tes pieds. Une leçon montre chaque geste la première fois. Ce mode est fait pour un ordinateur ou une tablette.

L'image est analysée sur ton appareil : elle n'est ni enregistrée, ni envoyée. La détection utilise MediaPipe, de Google, qui reçoit des statistiques d'utilisation, jamais l'image.

## Les langues

Le jeu suit la langue du navigateur, et on peut en changer en haut à droite de l'accueil. Le générique existe en japonais et en français : la page « Musique » de l'accueil permet de les écouter en entier et de choisir celui du jeu.

Une tournure sonne faux ? Les textes sont dans `js/langues/`, un fichier par langue, une phrase par ligne.

## Sous le capot

Des fichiers simples, sans installation ni compilation :

- `index.html` : la page et les menus ;
- `css/` : le style ;
- `js/` : le jeu, un fichier par sujet (langues, personnages, monde, son, règles, écran, musique, caméra, leçon, atelier) ;
- `musique/` : les deux versions du générique ; seule celle qui va servir est téléchargée.

Télécharge le dossier entier et ouvre `index.html` d'un double-clic pour y jouer chez toi.

La foule et les bruits de ballon sont fabriqués par le jeu, sans aucun enregistrement. Le générique a été créé avec [Suno](https://suno.com/).

Le jeu utilise [Three.js](https://threejs.org/) pour la 3D et [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) pour suivre le corps, tous deux chargés en ligne : il faut donc une connexion internet.
