'use strict';
/* ============ 8 bis. L'effectif : une fiche par joueur ============
   Pour ajouter un joueur : une fiche ici, sa coiffure et ses dessins de visage dans personnages.js (VISAGES, REGARD), sa frappe dans frappes.js. Le reste du jeu suit.
   taille : sa taille (1 si rien n'est dit) ;
   face : visage de tous les jours ; joie : heureux ; cri : il crie ; chute : il est tombé ; effort : pendant son super tir (le cri si rien n'est dit) ; tir : le nom de sa frappe ; fete : sa célébration quand il marque (FETES dans monde.js), le bond et le poing au ciel si rien n'est dit ;
   mot : une ou deux phrases pour le menu L'équipe, pure fiction de football, rien sur la vraie vie de qui que ce soit (à traduire dans outils/textes/equipe.txt) */
// kit : liseré d'épaule (1 large, 2 double), bord de manche, motif (1 rayures, 2 cerceaux, 3 bande, 4 écharpe, 5 moitiés, -1 flancs), étoile
const KIT=(skin,hair)=>Object.assign([skin,0x2452b8,0x2452b8,0xfbfaf4,0x2452b8,0xe2b254,hair,0x1b2140,0xffffff,0xffffff],{kit:[0,1,4,0],with(i,v){ const a=[...this]; a[i]=v; return Object.assign(a,{kit:this.kit}); }});
const EFFECTIF=[
  { id:'ben',    nom:'Ben',    num:10, style:'criniere', skin:0xf0be96, hair:0x6b4428, face:11, joie:12, cri:13, chute:14, tir:'tube', frere:'adrien', fete:'shaka', mot:'Le ballon lui revient toujours, comme un chien fidèle. Avec son frérot Adrien, une passe se devine avant d\'être faite.' },
  { id:'adrien', nom:'Adrien', num:7,  style:'boucle',   skin:0xf4c8a4, hair:0x633d24, face:16, joie:17, cri:18, chute:19, tir:'freres', frere:'ben', fete:'freres', mot:'Court après tous les ballons, même ceux du terrain d\'à côté. Son frérot Ben ne regarde plus : il sait que la passe arrive.' },
  { id:'max',    nom:'Max',    num:9,  style:'raie',     skin:0xf6cda8, hair:0x15151d, face:0,  joie:4,  cri:15, chute:20, tir:'chokbar', fete:'chokbar', mot:'Prépare chaque tir comme une surprise d\'anniversaire. Le gardien fait toujours la même tête.' },
  { id:'senou',  nom:'Sénou',  num:5,  style:'degarni',  skin:0xc98a60, hair:0x4b382c, face:24, joie:25, cri:26, chute:27, tir:'python', fete:'python', mot:'Avance en zigzag, même pour aller boire à la mi-temps. Les défenseurs en ont encore le tournis.' },
  { id:'gaelle', nom:'Gaëlle', num:6,  style:'carre',    skin:0xf0bc90, hair:0x30201a, face:29, joie:30, cri:31, chute:32, tir:'ventre', fete:'ventre', mot:'Repère toujours l\'endroit où la défense s\'endort. Le ballon passe par là, sur la pointe des pieds.' },
  { id:'favi',   nom:'Favi',   num:3,  style:'frise',    skin:0xdca274, hair:0x472a1c, face:34, joie:35, cri:36, chute:37, tir:'cubik',   fete:'cubik', taille:.96, mot:'Regarde le terrain comme un casse-tête, et trouve toujours la bonne combinaison. Le gardien, lui, cherche encore.' },
  { id:'matthieu', nom:'Matthieu', num:4, style:'epis',   skin:0xf0bf9a, hair:0x664a35, face:39, joie:40, cri:41, chute:42, tir:'globe',   fete:'globe', mot:'Connaît chaque brin d\'herbe du terrain et ne perd jamais le nord. Le gardien, lui, demande encore son chemin.' },
  { id:'terence', nom:'Térence', num:2, style:'net',    skin:0xefbd97, hair:0x2c211c, face:44, joie:45, cri:46, chute:47, tir:'alphonse',  fete:'garage', mot:'Arrive toujours au stade dans un beau dérapage. Dans le coffre, Alphonse attend son tour, et surtout le ballon.' },
  { id:'zephyr', nom:'Zéphyr', num:11, style:'vent',     skin:0xe8b088, hair:0x8a4b1f, face:3,  joie:5,  cri:6,  chute:10, tir:'feuille', effort:1, fete:'glissade', mot:'Tire si haut que les oiseaux changent de route. Le ballon, lui, retrouve toujours le chemin du but.' },
  { id:'sirius', nom:'Sirius', num:8,  style:'ras',      skin:0x8a5636, hair:0x14121a, face:8,  joie:7,  cri:1,  chute:10, tir:'comete', fete:'etoile', mot:'Laisse derrière chaque tir une belle trace dans l\'herbe. Le jardinier du stade demande une petite pause.' },
];
const cri=d=>d.cri, effort=d=>d.effort??d.cri;
const joueurs=EFFECTIF.map(d=>({ d, f:new Fighter({style:d.style,pal:KIT(d.skin,d.hair),num:d.num,face:d.face,size:d.taille||1}), jauge:0 })), joueur=id=>joueurs.find(j=>j.d.id===id);
// Les cinq titulaires, de gauche à droite : mates[i] garde la place sur le terrain, on y change le joueur. Les autres sont sur le banc
const DEPART=['adrien','senou','ben','gaelle','max'];
const mates=DEPART.map((_,i)=>({ f:null, d:null, j:null, i, x:0, z:-3, off:0, hop:-1, down:0 }));
const PLACES=[...mates]; // mates ne contient que ceux qui sont sur le terrain : cinq, sauf dans « Un pour tous » où il rétrécit (survie.js)
const rangs=n=>{ mates.length=0; for(let i=0;i<n;i++){ PLACES[i].i=i; mates.push(PLACES[i]); } };
const renforts=[]; // un joueur du banc venu le temps d'une frappe : même forme que mates, animé comme eux
for(const d of EFFECTIF) NOMS.add(d.nom);
function aligne(ids){ rangs(ids.length); ids.forEach((id,i)=>{ const j=joueur(id); Object.assign(mates[i],{ j, d:j.d, f:j.f }); }); joueurs.forEach(j=>j.f.on=mates.some(m=>m.j===j)); if(ids.includes('matthieu')&&typeof globe!=='undefined') globe.prepare(); if(ids.includes('ben')&&typeof vague!=='undefined') vague.prepare(); if(ids.includes('terence')&&typeof alphonse!=='undefined'){ bolide.prepare(); alphonse.prepare(); } }
// à chaque niveau, chacun glisse de deux places : en cinq niveaux, tout le monde passe une fois par chaque couloir, et personne ne garde le centre, où le ballon passe le plus souvent
function tourne(L){ const l=titulaires(), k=2*(L-1); aligne(l.map((_,i)=>l[(i+k)%5]).filter(id=>!joueur(id).sorti)); jaugesNeuves(); }
let choix=null; // l'équipe de cette visite, même si le navigateur refuse de la garder
const titulaires=()=>{ let l=choix; if(!l) try{ l=JSON.parse(store.get('equipe','[]')); }catch{} return Array.isArray(l)&&l.length===5&&new Set(l).size===5&&l.every(joueur)?l:DEPART; };
// choisir les cinq qui jouent ; à appeler depuis l'accueil, jamais en plein match
function choisitEquipe(ids){ choix=[...ids]; store.set('equipe',JSON.stringify(ids)); aligne(titulaires()); lineUp(); jaugesNeuves(); }
aligne(titulaires());
