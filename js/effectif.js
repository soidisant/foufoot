'use strict';
/* ============ 8 bis. L'effectif : une fiche par joueur ============
   Pour ajouter un joueur : une fiche ici, sa coiffure et ses dessins de visage dans personnages.js (VISAGES, REGARD), sa frappe dans frappes.js. Le reste du jeu suit.
   face : visage de tous les jours ; joie : heureux ; cri : il crie ; chute : il est tombé ; effort : pendant son super tir (le cri si rien n'est dit) ; tir : le nom de sa frappe */
// kit : liseré d'épaule (1 large, 2 double), bord de manche, motif (1 rayures, 2 cerceaux, 3 bande, 4 écharpe, 5 moitiés, -1 flancs), étoile
const KIT=(skin,hair)=>Object.assign([skin,0x2452b8,0x2452b8,0xfbfaf4,0x2452b8,0xe2b254,hair,0x1b2140,0xffffff,0xffffff],{kit:[0,1,4,0],with(i,v){ const a=[...this]; a[i]=v; return Object.assign(a,{kit:this.kit}); }});
const EFFECTIF=[
  { id:'ben',    nom:'Ben',    num:10, style:'criniere', skin:0xf0be96, hair:0x6b4428, face:11, joie:12, cri:13, chute:14, tir:'freres', frere:'adrien' },
  { id:'adrien', nom:'Adrien', num:7,  style:'boucle',   skin:0xf4c8a4, hair:0x633d24, face:16, joie:17, cri:18, chute:19, tir:'freres', frere:'ben' },
  { id:'max',    nom:'Max',    num:9,  style:'raie',     skin:0xf6cda8, hair:0x15151d, face:0,  joie:4,  cri:15, chute:20, tir:'chokbar' },
  { id:'senou',  nom:'Sénou',  num:5,  style:'ras',      skin:0x9a5a34, hair:0x1a1210, face:8,  joie:7,  cri:1,  chute:10, tir:'python' }, // provisoire : coiffure et visages à dessiner
  { id:'gaelle', nom:'Gaëlle', num:6,  style:'long',     skin:0xe9b489, hair:0x2a1c16, face:0,  joie:4,  cri:15, chute:20, tir:'ventre' }, // provisoire
  { id:'zephyr', nom:'Zéphyr', num:11, style:'vent',     skin:0xe8b088, hair:0x8a4b1f, face:3,  joie:5,  cri:6,  chute:10, tir:'feuille', effort:1 },
  { id:'sirius', nom:'Sirius', num:8,  style:'ras',      skin:0x8a5636, hair:0x14121a, face:8,  joie:7,  cri:1,  chute:10, tir:'comete' },
];
const cri=d=>d.cri, effort=d=>d.effort??d.cri;
const joueurs=EFFECTIF.map(d=>({ d, f:new Fighter({style:d.style,pal:KIT(d.skin,d.hair),num:d.num,face:d.face}), jauge:0 })), joueur=id=>joueurs.find(j=>j.d.id===id);
// Les cinq titulaires, de gauche à droite : mates[i] garde la place sur le terrain, on y change le joueur. Les autres sont sur le banc
const DEPART=['adrien','senou','ben','gaelle','max'];
const mates=DEPART.map((_,i)=>({ f:null, d:null, j:null, i, x:0, z:-3, off:0, hop:-1, down:0 }));
const renforts=[]; // un joueur du banc venu le temps d'une frappe : même forme que mates, animé comme eux
for(const d of EFFECTIF) NOMS.add(d.nom);
function aligne(ids){ ids.forEach((id,i)=>{ const j=joueur(id); Object.assign(mates[i],{ j, d:j.d, f:j.f }); }); joueurs.forEach(j=>j.f.on=mates.some(m=>m.j===j)); }
const titulaires=()=>{ let l=[]; try{ l=JSON.parse(store.get('equipe','[]')); }catch{} return Array.isArray(l)&&l.length===5&&new Set(l).size===5&&l.every(joueur)?l:DEPART; };
// choisir les cinq qui jouent ; à appeler depuis l'accueil, jamais en plein match
function choisitEquipe(ids){ store.set('equipe',JSON.stringify(ids)); aligne(titulaires()); lineUp(); jaugesNeuves(); }
aligne(titulaires());
