'use strict';
/* ============ 9. État de la partie ============ */
const FETE={ gros:1.15, large:1.9, visages:3.5, tous:5.1, fin:6.7 }; // la fête d'un but, calée sur le refrain : il part à 0,3 s et chaque mesure dure 1,6 s
const SKINS=[0xf0c19a,0xd79d70,0x8d5a3a,0xf6d0ae], HAIRS=[0x1a1a22,0x3b2314,0x0f0f16,0x7a4a20], RS=['brosse','bol','vent','pics','ras','long','brosse','bol','vent','ras'];
const rivalPal=(r,i)=>Object.assign([SKINS[i%4],...r.c.slice(0,5),HAIRS[(i*3)%4],0x20222c,0xffffff,r.n9],{kit:r.k});
const rivals=RS.map((s,i)=>({ f:new Fighter({style:s,pal:rivalPal(RIVALS[0],i),num:2+i%10,face:i%4===2?9:2,size:1.03}), i, x:0, z:0, v:0, free:true }));
const keeperPal=i=>Object.assign([SKINS[i%2],...(i===2||i===5||i===6?[0xc6c84a,0xc6c84a,0x2f3c70,0xc6c84a,0x1b2140]:[0xc04c78,0xc04c78,0x2f3c70,0xc04c78,0x1b2140]),i%2?0x4a2c1a:0x5f3a20,0x20222c,0xfff3d0,0xffffff],{kit:[0,1,3,0]}); // framboise, ou citron quand l'adversaire porte une couleur proche
const keeper={ f:new Fighter({style:'gardien',pal:keeperPal(0),num:1,face:2,size:1.06}), x:0, z:0 };
ventreMou.equipe(keeper.f); keeper.f.gants=true; keeper.f.base='keep'; keeper.f.yaw=PI;

const S={ phase:'attack', demo:true, why:{}, passes:{}, t:0, level:1, lives:3, score:0, best:+store.get('best',0)||0, combo:0, carrier:2, waves:[], left:99, done:0, total:99, tail:0, nextGap:2.2, second:false,
  lock:0, scroll:0, speed:9, cz:0, gapX:3.8, goalZ:null, mid:-30, q:[], ts:1, slowT:0, slowK:1, shake:0, fade:0, fadeTo:0, lines:0, jump:0, tut:0, learn:{}, R:levelRules(1), rival:RIVALS[0], seed:1, theme:0, aim:0,
  duel:null, aimY:0, sig:.06, ball:{ mode:'feet', x:0, y:CFG.ball, z:0, t:0 }, cam:{cut:true}, stat:{ noExit:0, minNotice:9, waves:0 } };
let rnd=mulberry(1);
/* Une jauge par joueur (j.jauge, de 0 à 1) : elle monte quand il REÇOIT une passe réussie, et reste d'un niveau à l'autre. Pleine, elle ouvre SA frappe, une fois.
   S.stars se lit comme avant : le numéro de la frappe du porteur si sa jauge est pleine, sinon 0. L'écrire remplit ou vide la jauge du porteur (essais). */
/* taille d'une jauge en passes parfaites reçues par vague du niveau ; part perdue d'un niveau à l'autre, sauf par le mieux chargé, qui garde tout ; part gardée par celui qui se fait tacler.
   Sans cette exception, les places tournant à chaque niveau, les cinq plafonnaient entre 50 et 80 % : un super tir tous les 6 niveaux avec 78 passes parfaites sur 83 (match du 27/12, 15 h 18). */
const JAUGE={ taille:.95, oubli:.25, meneur:0, tacle:.5, premier:2.2, but:.2, sauve:1, rendu:.5, arret:1 }; // but : ce que gagne le buteur ; sauve : ballon perdu, l'étoile paie à la place de la vie (1 : celle du porteur, 2 : n'importe laquelle, 0 : jamais) ; rendu : ce qui reste dans la jauge quand l'étoile est perdue ; arret : 1, un tir raté fait reprendre le niveau au lieu de coûter une vie
const pretM=m=>m.j.jauge>=1, enTete=()=>mates.filter(m=>!pretM(m)).sort((a,b)=>b.j.jauge-a.j.jauge||a.i-b.i)[0], videJauges=()=>joueurs.forEach(j=>j.jauge=0);
Object.defineProperty(S,'stars',{ enumerable:true, get:()=>pretM(me())?tirDe(me().d.tir):0, set:v=>{ me().j.jauge=v?1:0; } });
/* Le délai entre deux gestes (roulette, saut d'un défenseur debout) appartient au joueur qui vient d'en faire un : après une passe, le coéquipier peut enchaîner le sien.
   À la caméra il reste commun, mais court. S.feint se lit comme avant : ce qu'il reste à attendre au porteur du ballon. */
const gestesPrets=()=>{ S.geste=0; mates.forEach(m=>m.geste=0); };
Object.defineProperty(S,'feint',{ enumerable:true, get:()=>body.on?S.geste||0:me().geste||0, set:v=>{ body.on?S.geste=v:me().geste=v; } });
/* Avec la caméra : un geste est plus lent qu'une touche. La difficulté monte moins vite, une nouveauté à la fois, et les fenêtres comptent le retard mesuré. */
const body={ act:0, on:false, live:false, foot:null, passT:-9, lastG:0, lag:.15, feet:true, seen:0, g:null };
const bodyRules=L=>{ const E=levelRules(1+(L-1)*.6), soft=max(0,.18-.03*L); return { ...E, waves:min(4+L,14), speed:E.speed*.88, gap:E.gap*1.32, pair:1.9, apresLob:1.75, perfect:E.perfect+.17+body.lag+soft, good:E.good+.25+body.lag+soft,
  pBlock:min(.14*(L-1),.8), pWall:L<4?0:min(.05*(L-2),.3), pDouble:L<4?0:min(.08*(L-3),.4), pFar:L<7?0:min(.07*(L-6),.45), pDelay:0, ...glisse(L,.55,1), reach:E.reach*.9, kv:min(1+.22*L,3.4), wall:L<4?0:L<9?1:2, duel:max(6.2,8.2-.2*L) }; };
const EARLY=.35; // un geste fait un peu trop tôt attend le bon moment
// la pose qui charge chaque super tir : ce que la caméra cherche, ce qu'on dit au joueur
const POSES={deux:['deux','les deux bras levés',3],croix:['croix','les bras en croix',2],un:['un','un bras vers le ciel',1]}, CHARGE={ hold:.45, look:3.5, free:4, aim:6 }, poseFor=n=>POSES[body.feet?SHOTS[n].pose:'deux'], posee=n=>{ const p=body.g?.ps; return !!p&&(p[poseFor(n)[0]]||p.deux); }; // les deux bras levés marchent pour tout le monde
const rulesFor=L=>body.on?bodyRules(L):levelRules(L), sk=k=>S.bodyGame?k+(k==='learn'?'Pied':'Cam'):k; // records et conseils séparés
const laneX=i=>(i-(mates.length-1)/2)*S.gapX, milieu=()=>(mates.length-1)>>1, me=()=>mates[S.carrier], head=()=>S.waves.find(w=>!w.beaten), sides=()=>[S.carrier-1,S.carrier+1].filter(i=>i>=0&&i<mates.length), closed=w=>!sides().some(i=>!w.marks.has(i));
// cible du lob : deux couloirs plus loin ; depuis le centre, du côté demandé (glissé en biais, pied), sinon du côté opposé au défenseur.
// Au doigt (glisse), s'il n'y a que le voisin de ce côté, c'est lui, sauf quand la défense attend le lob (repli) : le geste ne part jamais à l'opposé tant que quelqu'un y est libre
function lobTo(dir,glisse){ const w=head(), c=S.carrier, d=dir||-(w?.dir??1), loin=c+2*d, bord=glisse&&!mates[loin]&&!w?.recul?c+d:-1; return [loin,bord,c-2*d].find(i=>i>=0&&i<mates.length&&!w?.marks.has(i)); }
const learnt=()=>{ try{ return JSON.parse(store.get(sk('learn'),'{}'))||{}; }catch{ return {}; } };
const debute=()=>S.level===1&&S.tut<9&&!S.learn.shot; // n'a encore jamais marqué
const setPhase=p=>{ S.phase=p; S.t=0; S.q.length=0; };
const slow=(k,t)=>{ S.slowK=k; S.slowT=t; };

function takeRival(x,z){ const r=rivals.find(r=>r.free); if(!r) return null; Object.assign(r,{alerte:false,tueur:false,file:0,free:false,x,z,v:0,leave:false,px:null,lane:null,guard:null}); const f=r.f; f.act=null; f.base='run'; f.rage=0; f.yaw=PI; f.lean=0; f.alt=0; f.vx=0; f.lx=null; f.on=true; f.neuf=1; /* il revient d'ailleurs : pas de fondu depuis sa dernière pose */ return r; }
// ce que soulève un corps qui glisse : herbe et poussière, ou gerbes d'eau sous la pluie
function sillage(r){ const z=r.z-.35; if(G.uNeige.value){ for(const e of [-1,1]) puff(r.x+e*.28,.05,z,1,{s:.15,c:0xf4f8fb,vx:e*1.8,v:1.4,up:1.7,l:.5,g:.9}); puff(r.x,.03,z,1,{s:.24,c:0xe6eef4,v:1.6,up:.8,l:.6}); } else if(S.eau){ for(const e of [-1,1]) puff(r.x+e*.3,.05,z,1,{s:.10,k:2,c:0xdfeaf2,vx:e*2.4,v:1.6,up:2.2,l:.42,g:1.2}); puff(r.x,.03,z,1,{s:.24,c:0xe9f0f2,v:1.8,up:.8,l:.5}); } else { if(art()<.6) puff(r.x,.03,z,1,{s:.17,c:0xf6f3e0,v:1.2,up:.6,l:.6}); if(art()<.7) puff(r.x,.05,z,1,{s:.08,k:2,c:0x5d8a3c,v:3,up:1.3}); } }
function dropRival(r){ if(r){ r.free=true; r.f.on=false; } }
function clearWaves(){ S.waves=[]; rivals.forEach(dropRival); }

const mouille=()=>!!S.eau&&S.phase!=='super'&&(!S.demo||!!S.bal); // il pleut à l'image
/* i : l'heure ; la saison vient du niveau. L'hiver, l'averse devient de la neige, avec les mêmes règles ; le ballon devient orange. Peint dans sa saison d'origine, un lieu garde exactement ses couleurs */
function applyTheme(i,lieu='maison'){ S.theme=i; vaA(lieu); const s=S.sai=lieu==='maison'?null:saisonDe(lieu), gris=!!S.R?.pluie&&!S.demo&&!S.lab, neige=gris&&s===HIVER, eau=gris&&!neige, B=s===null||s===LIEUX[lieu].saison?THEMES[i]:tonDe(THEMES[i],s), T0=teinte(B,LIEUX[lieu]?.sol), T=S.T=neige?{ ...entre(T0,averse(T0),.62), sunAt:[0,0,0] }:gris?averse(T0):T0; LAMPE.value=T.lamp; pavoise(T,S.rival); S.eau=eau; S.neige=neige; sun.intensity=2.5; paintTheme(T,S.rival,+eau); solDeSaison(s,T,neige?.045:.085); for(const r of ringNeige) r.visible=s===HIVER; ballM.material.color.set(s===HIVER?ORANGE:0xffffff); ciel(S.level||1); }
function lineUp(){ mates.forEach((m,i)=>{ m.x=laneX(i); m.z=slotZ(i); m.off=0; m.down=0; m.depit=0; m.hop=-1; m.f.act=null; m.f.base='run'; m.f.yaw=0; m.f.on=true; m.f.regard=null; m.f.face=S.demo?m.d.joie:m.d.face; }); }
const slotZ=i=>(S.demo?[0,2.4,3.4,5,6]:[0,-3.2,-5.4,-7,-8.2])[abs(i-S.carrier)];

// efface toute mise en scène en cours : appelé quand on quitte ou relance une partie
let titleT=0;
function tidy(){ S.solo=null; labOff(); tabOff(); finMega(); finSuper(); finFaute(); Object.assign(S,{bonus:null,appel:null,retour:0,party:0,plan:0,fade:0,fadeTo:0,slowT:0,shake:0,punch:0,duel:null}); ballM.scale.set(1,1,1); ballOnTop(false); aura.forEach(a=>a.visible=false); trails.forEach(t=>t.p.length=0); for(const id of ['card','cut','pop']) $(id).classList.remove('go'); }
const retiens=()=>store.set(sk('learn'),JSON.stringify(S.learn)); // les conseils déjà compris ne reviennent pas à la partie suivante
const keepBest=()=>{ if(S.lab||S.tab||ESSAI) return false; const rec=S.score>S.best; if(rec){ S.best=S.score; store.set(survCle(),S.best); } retiens(); return rec; };
function home(){ if(S.phase!=='over') keepBest(); S.surv=null; survNeuf(); if(!body.on||!mains()) camStop(); tidy(); /* revenu avec la main : la caméra reste allumée, pour choisir la suite sans toucher l'écran */ robot=null; Object.assign(S,{demo:true,level:1,R:levelRules(1),rival:RIVALS[0],total:99,done:0,lives:3,score:0,combo:0,speed:9}); aligne(titulaires()); videJauges(); setPhase('attack'); applyTheme(0); rivals.forEach(r=>r.f.pal=rivalPal(S.rival,r.i)); keeper.f.pal=keeperPal(RIVALS.indexOf(S.rival)); kickoff(99);
  clearTimeout(titleT); $('hud').hidden=true; $('over').hidden=true; $('superb').hidden=true; delete shown.sup; $('title').hidden=$('title').inert=false; $('title').style.opacity=1; }
const ESSAI=LOCALE&&new URLSearchParams(location.search).has('geant')?clamp(+new URLSearchParams(location.search).get('geant')||1,1,40):0; // sur le Mac seulement : index.html?geant=13 commence au niveau 13, les cinq étoiles allumées, sans toucher au record
function newGame(){ tidy(); S.demo=false; S.bodyGame=body.on; survNeuf(); S.best=+store.get(survCle(),0)||0; S.level=0; S.lives=3; S.score=0; S.combo=0; videJauges(); if(ESSAI) joueurs.forEach(j=>j.jauge=1); joueurs.forEach(j=>j.buts=j.belles=0); S.fauteNiv=0; S.deblo=S.dit=0; oublieEtoiles(); S.why={}; S.passes={}; S.learn=learnt(); S.tut=S.learn.pass?2:0; S.an=S.seed; /* le voyage de cette partie : tiré d'avance, le premier lieu est déjà peint */ S.seed=(Math.random()*1e9)|0; rnd=mulberry(S.seed); $('title').style.opacity=0; $('title').inert=true; $('over').hidden=true; clearTimeout(titleT); titleT=setTimeout(()=>$('title').hidden=true,260); $('hud').hidden=false; sfx.whistle(2); startLevel(ESSAI||1); if(body.on&&!mains()) attendre(.8); }
function startLevel(L){ S.level=L; S.R=survRegles(rulesFor(L)); finFaute(); S.rival=RIVALS[(L-1)%RIVALS.length]; S.done=S.lobs=0; if(L>1){ const tete=max(0,...joueurs.map(j=>j.jauge<1?j.jauge:0)); for(const j of joueurs) if(j.jauge<1) j.jauge*=1-(j.jauge===tete?JAUGE.meneur:JAUGE.oubli); } S.avant={j:joueurs.map(j=>j.jauge),b:joueurs.map(j=>j.brille),score:S.score}; S.total=S.left=S.R.waves; S.ready=false; setPhase('intro'); { const l=lieuDe(L); card(`Niveau ${L}`,S.rival,S.R.pluie,LIEUX[l.k]?.nom,l.s); } }
function kickoff(waves){ // remet tout le monde en jeu
  finMega(); finSuper(); clearWaves(); S.solo=S.enchaine=null; S.party=0; S.fe=null; astre.visible=false; S.carrier=milieu(); S.goalZ=null; S.duel=null; S.bonus=null; S.mid=-34; S.left=waves; S.tail=CFG.reveal-S.R.gap+.35; S.nextGap=S.R.gap; S.second=false; gestesPrets(); S.last=null; keeper.f.on=false; lineUp(); S.ball.mode='feet'; aura.forEach(a=>a.visible=false); trails.forEach(t=>t.p.length=0); S.cam.cut=true; S.cz=0; }

/* ---- vagues ---- */
function spawnWave(ttc,second){ const m=me(), dir=S.demo?(art()<.78?1:-1):rnd()<.5?-1:1, r=takeRival(m.x+dir*min(ttc,2.4)*1.9, S.cz-(S.speed+4)*ttc); S.waves.push({ ttc, second, dir, r, beaten:false, set:false, marks:new Set(), blockers:[], delay:!second&&rnd()<S.R.pDelay?.35:0 }); const w=S.waves.at(-1); if(!S.demo&&!second&&!w.delay&&S.R.pGl&&(rnd()<S.R.pGl||(!S.learn.saut&&S.left<S.total-1))) w.gl=true; /* le tout premier vient à coup sûr, et le jeu l'attend */ S.stat.waves++; }
function mark(w,lane){ w.marks.add(lane); const m=mates[lane], r=takeRival(m.x+(lane<S.carrier?1:-1)*3,m.z-15); if(r){ r.lane=lane; w.blockers.push(r); } }
/* ---- l'accueil : un défenseur arrive de côté, à la hauteur du porteur, et tacle ; l'équipe l'évite. Aucune règle du match ne passe par ici ---- */
const PARADES=['passe','roulette','saut','passe'], SEUIL={passe:.33,roulette:.36,saut:.35}, GLISSE={yaw:.85,passe:1.0,saut:.8,roulette:.9,v:.80,k:3.2,z:-.45,h:.80}; // GLISSE : où finit le tacleur, pour que son corps ne croise jamais à l'écran celui qu'il vise
function accourt(w,r,dt){ const c=me(), t=max(0,w.ttc), f=r.f; r.x=damp(r.x,c.x+w.dir*(1.15+max(0,t-.36)*3.5),t>1?30:14,dt); r.z=damp(r.z,c.z+GLISSE.z+max(0,t-.36)*1.5,20,dt); f.pace=11; f.rage=1; f.lean=damp(f.lean,w.dir*.12,8,dt);
  f.yaw=damp(f.yaw,w.dir*(t<.38?GLISSE.yaw:.62),t<.38?18:8,dt); if(t<.38&&f.act?.name!=='slide'){ f.play('slide',1.2,{stay:true}); dire(f,.45); puff(r.x,.04,r.z-.2,3,{s:.15,c:0xf6f3e0,v:1.4,l:.5}); } }
function vitrine(dt){ S.left=99; const w=head(), m=me(), b=S.ball;
  if((S.cause=(S.cause??.4)-dt)<=0){ const V=mates.filter(o=>o!==m&&abs(o.i-m.i)<3), o=V[floor(art()*V.length)], [q,a]=(S.tour=!S.tour)?[m,o]:[o,m], n=.8+.8*art(); dire(q.f,n); q.f.vie.r=a.x>q.x?-1:1; a.f.vie.r=-q.f.vie.r; S.cause=n+.15+.35*art(); } // ils se répondent, le porteur une fois sur deux
  if(!w||b.mode!=='feet'||S.phase!=='attack') return; if(!w.esq){ let n=S.parade??-1; n=(n+1+(art()<.25))%PARADES.length; S.parade=n; w.esq=PARADES[n]; }
  if(!w.vu&&w.ttc<.95){ w.vu=1; m.f.regard=w.dir>0?-1:1; mates.forEach(o=>o!==m&&art()<.5&&dire(o.f,.6)); } if(w.ttc>SEUIL[w.esq]) return; const r=w.r, d=w.dir; m.f.regard=null; rit(m.f,.9);
  if(w.esq==='passe'){ const o=sides(), v=S.carrier+d; doPass((d<0||camera.aspect<1)&&o.includes(v)?d:o[floor(art()*o.length)]>S.carrier?1:-1); /* venu du bord du cadre, il reste à l'image si la passe part de son côté */ m.hop=-1; m.f.play('hop',.62,{h:.55}); dire(me().f,.5); }
  else { beat(w,2); S.punch=.6; if(w.esq==='saut'){ m.f.play('hop',.66,{h:GLISSE.h}); Object.assign(b,{mode:'fly',lob:false,t:0,d:.56,q:2,fx:b.x,fy:b.y,fz:b.z,to:m,arc:.80,suit:m}); slow(.5,.3); } else { m.f.play('spin',.56); m.off=-d*1.2; } puff(m.x,.05,m.z,5,{s:.07,k:2,c:0x5d8a3c,v:2.2,up:1.6}); }
  if(r){ r.v=-S.speed*GLISSE.v; r.px=m.x+d*GLISSE[w.esq]; } }
function setMarks(w){ // décide qui est marqué, en laissant toujours une issue
  w.set=true; if(w.second||S.demo) return; const nb=sides(), a=rnd(), b=rnd(), c=rnd();
  // les deux voisins marqués : le lob reste toujours libre, la feinte est un second recours
  if(a<S.R.pWall+(w.gl&&S.level>4?.15:0)&&(lobTo()!==undefined||gesteLibre(w))) return nb.forEach(i=>mark(w,i));
  if(nb.length===2&&a<S.R.pWall+S.R.pBlock) { const [g,d]=nb.map(i=>mates[i].j.jauge), cible=S.level>=5&&abs(g-d)>.3&&b>.15&&b<.85; /* dès le niveau 5, ils surveillent surtout celui dont la jauge est la plus pleine */ mark(w,nb[cible?g>d?0:1:b<.5?0:1]); }
  if(c<S.R.pFar){ const f=lobTo(); if(f!==undefined) mark(w,f); } }
/* La parade aux lobs à répétition : après deux lobs réussis de suite, la défense recule et marque aussi les joueurs éloignés, jusqu'à la prochaine passe au sol.
   Jamais quand les deux voisins sont marqués : le lob y est la seule issue. Pas à la caméra, où un lob lancé sans attendre le défenseur est déjà refusé. */
const PARADE=2;
function repli(w){ w.recul=false; if(!PARADE||(S.lobs||0)<PARADE||S.demo||S.lab||body.on||w.second||sides().every(i=>w.marks.has(i))) return; for(const i of [S.carrier-2,S.carrier+2]) if(mates[i]&&!w.marks.has(i)){ mark(w,i); w.recul=true; } if(w.recul) S.learn.recul=min(9,(S.learn.recul||0)+1); }
function beat(w,q){ w.beaten=true; w.q=q; S.done++; if(w.r){ w.r.leave=true; w.r.v=4.5; w.r.px=me().x+w.dir*.98; if(w.r.f.act?.name!=='slide') w.r.f.play('slide',1.1,{stay:true}); } w.blockers.forEach(b=>{ b.leave=true; b.v=0; b.lane=null; }); if(!S.demo) pip(S.done-1,q); }
function addPts(n,m=me()){ const j=m.j, a=j.jauge; S.don=null; if(n<=0||a>=1) return; j.jauge=min(1,a+n*(S.learn.sup||S.tut>8||joueurs.some(j=>j.jauge>=1)?1:JAUGE.premier)/(2*JAUGE.taille*S.R.waves)+.004); S.don={j,a,n}; if(pretM(m)){ sfx.star(); S.stat.pretes=(S.stat.pretes||0)+1; pop('Super tir prêt !',`${m.d.nom}, ${SHOTS[tirDe(m.d.tir)].name}`,'#e9b93c'); } }
// le ballon a changé de destinataire en vol : ce que la passe rapportait le suit
function suitDon(m){ const d=S.don; if(!d||d.j===m.j) return; d.j.jauge=d.a; addPts(d.n,m); }
function gain(q,pts,word,sub){ S.combo++; { const j=me().j; j.belles=(j.belles||0)+1; } const mult=1+floor(S.combo/5); S.score+=(q===2?100:50)*mult; if(q===2) sfx.perfect(S.combo%10); else sfx.good();
  if(!S.demo){ pop(word??(q===2?'Parfait !':'Bien'),sub??(mult>1?`score ×${mult}`:''),q===2?'#e9b93c':'#ffffff'); if(S.combo%10===0){ sfx.ole(); S.jump=1; pop('Olé !',`${S.combo} de suite`,'#e9b93c'); } addPts(pts); }
  if(q===2){ slow(.3,.1); S.punch=1; S.jump=max(S.jump,.4); } }

/* ---- gestes du joueur ---- */
function kickTo(to,o={}){ const m=me(), b=S.ball; S.enchaine=null; m.f.play('pass',.42,{side:to>S.carrier?-1:1}); Object.assign(b,{mode:'fly',lob:false,suit:null,t:0,d:CFG.flight,fx:b.x,fy:b.y,fz:b.z,to:o.to??mates[to],arc:.34}); sfx.kick(); puff(b.x,.03,b.z,2,{s:.13,c:0xf6f3e0,v:.8}); puff(b.x,.08,b.z,4,{s:.07,k:2,c:0x5d8a3c,v:2.4,up:1.6}); }
function doPass(dir,voulu){ // voulu : côté demandé, quand la passe est renvoyée vers le joueur libre
  const from=S.carrier, to=from+dir, w=head(), R=S.R; S.lobs=0; if(!mates[to]){ sfx.early(); if(!S.demo) pop('Touche !','personne de ce côté','#ffffff'); return; }
  if(S.phase==='attack'&&w?.marks.has(to)){ const r=w.blockers.find(b=>b.lane===to); kickTo(to,{to:r??mates[to]}); return lose('Intercepté !',w); }
  const m=me(), q=S.phase!=='attack'||!w?0:w.ttc<=R.perfect?2:w.ttc<=R.good?1:0;
  if(q){ m.hop=max(0,w.ttc-.24); beat(w,q); }
  kickTo(to); S.ball.q=q; S.carrier=to; labFire(dir); const cote=voulu&&(voulu<0?'à gauche':'à droite'), renvoi=voulu?[!mates[from+voulu]?`Personne ${cote}`:`Marqué ${cote} !`,`le ballon part ${dir<0?'à gauche':'à droite'}`]:null;
  if(q){ const back=S.last===to&&mates.length>2; /* à deux, toute passe serait un une-deux */ S.last=back?null:from; gain(q,(q===2?2:1)+(back?1:0),renvoi?.[0]??(back?(q===2?'Une-deux !':'Une-deux'):undefined),renvoi?.[1]); if(back) S.score+=50; if(S.tut<2&&++S.tut===2) S.learn.pass=1; }
  else if(S.phase==='attack'&&w){ S.last=null; S.combo=0; sfx.early(); if(!S.demo) pop('Trop tôt','attends le défenseur','#cfd8ff'); }
  else if(S.phase==='box'&&body.on) pop(`Pour ${mates[to].d.nom} !`,'','#ffffff');
}
// à la caméra, avant la surface : les mêmes dernières passes qu'au doigt. Le pied de côté donne au voisin de ce côté, le pied bien haut à celui dont le super tir est prêt, même loin
const passeFinale=()=>S.phase==='box'&&!S.duel&&!S.tab&&S.ball.mode==='feet'&&-S.goalZ>CFG.duel+4;
/* Le ballon change de destination en plein vol (à la caméra, la passe part avant que le pied ait fini de monter) : il garde sa vitesse du moment et s'infléchit, au lieu de rebondir dans le vide */
const INFLEX=.13;
function devie(to,d,arc,o){ const b=S.ball, k=clamp(b.t/b.d), a=b.to, vx=(a.x+.1-b.fx)/b.d, vy=(CFG.ball-b.fy)/b.d+PI*b.arc/b.d*cos(PI*k), vz=(a.z-.6-b.fz)/b.d; Object.assign(b,{t:0,d,fx:b.x,fy:b.y,fz:b.z,to,arc,...o}); b.el={fx:b.fx,to,x:vx-(to.x+.1-b.x)/d,y:vy-(CFG.ball-b.y)/d-PI*arc/d,z:vz-(to.z-.6-b.z)/d}; }
const pretProche=d=>mates.filter(m=>m!==me()&&pretM(m)&&(!d||(m.i-S.carrier)*d>0)).sort((a,b)=>abs(a.i-S.carrier)-abs(b.i-S.carrier))[0];
function donneA(m){ const loin=abs(m.i-S.carrier)>1; kickTo(m.i); if(loin){ Object.assign(S.ball,{d:CFG.lob,arc:2.9,lob:true}); sfx.lob(); } S.ball.q=0; S.carrier=m.i; S.last=null; pop(`Pour ${m.d.nom} !`,'super tir prêt','#e9b93c'); }
function doLob(v){ const dir=v?.cote??v; // par-dessus la défense : sûr, mais remplit moins les étoiles. v : le côté, donné par le pied (nombre) ou par un glissé en biais ({cote})
  { const p=S.phase==='box'&&!head()&&!pretM(me())&&(pretProche(dir)||(!mates[S.carrier+dir]&&pretProche())); if(p) return donneA(p); } // avant la surface : au coéquipier dont le super tir est prêt, du côté montré s'il y en a un
  const from0=S.carrier, to=lobTo(dir,!!v?.cote), w=head(), R=S.R, m=me(); if(to===undefined){ if(S.surv&&w&&S.phase==='attack') return doSombrero(w); sfx.early(); pop('Marqué !','personne au loin','#cfd8ff'); return; }
  const q=!w?0:w.ttc<=R.perfect?2:w.ttc<=R.good?1:0; if(q){ if(closed(w)) S.learn.out=1; m.hop=max(0,w.ttc-.24); beat(w,q); S.lobs=(S.lobs||0)+1; }
  kickTo(to); Object.assign(S.ball,{q,d:CFG.lob,arc:2.9,lob:true}); S.carrier=to; S.last=null; sfx.lob(); labFire(sign(to-from0),true);
  if(q) gain(q,q-1,q===2?'Lob parfait !':'Lob !'); else if(w){ S.combo=0; if(!S.demo) pop('Trop tôt','attends le défenseur','#cfd8ff'); } }
/* Le saut avec le ballon : passe au-dessus de tous les tacles. Contre un tacle glissé lancé de loin il est toujours prêt et rapporte autant qu'une passe ;
   contre un défenseur debout il partage le délai de la roulette et rapporte moins : la passe reste le meilleur choix. */
const SAUT={ part:.5, vol:.6 }; /* face à un tacle lancé de loin, au doigt et au clavier (secondes réelles) : le saut peut partir à 0,5 s du contact. Demandé plus tôt, dès le départ du tacle ou pendant que le ballon vole encore, il est retenu et part de lui-même : réagir vite n'est plus une faute */
const sautDes=w=>w.parti&&!body.on?max(S.R.good,SAUT.part*S.R.glK):S.R.good, vaGlisser=w=>!body.on&&!!w&&(w.parti||w.gl&&w.ttc<=S.R.glDe);
function doSaut(){ const w=head(), R=S.R, b=S.ball, m=me(), gl=w?.parti; if(vaGlisser(w)&&w.ttc>sautDes(w)){ w.saute=true; return; } if(S.lock>0) return; if(!w||w.ttc>sautDes(w)){ S.lock=.25; if(w){ sfx.early(); pop('Trop tôt','attends le tacle','#cfd8ff'); } return; }
  if(!gl){ if(S.feint>0){ S.lock=.25; sfx.early(); pop('Pas encore','fais une passe','#cfd8ff'); return; } S.feint=feintDelai(); }
  note('saut',{gl:+!!gl,ttc:w.ttc,niv:S.level}); const q=w.ttc<=R.perfect?2:1, r=w.r, tc=clamp(w.ttc/(gl?R.glK:1),.17,gl&&!body.on?.5:.46), d=max(.64,tc*1.9), loin=r?m.z-r.z:0; // tc : quand il passe dessous
  m.f.play('saut',d,{h:.98}); Object.assign(b,{mode:'fly',lob:false,suit:m,t:0,d:d*.94,q,fx:b.x,fy:b.y,fz:b.z,to:m,arc:.98}); beat(w,q); if(r){ r.px=m.x+w.dir*.22; r.v=max(4.5,loin/tc-S.speed); r.file=tc; }
  sfx.saut(); puff(m.x,.04,m.z,4,{s:.15,c:0xf6f3e0,v:1.5,l:.5}); puff(m.x,.05,m.z,9,{s:.07,k:2,c:0x5d8a3c,v:2.8,up:1.8}); S.last=null; S.enchaine=m; /* il vient de faire un geste : le défenseur suivant lui laissera une passe */ S.stat.sauts=(S.stat.sauts||0)+1; if(gl){ S.learn.saut=3; S.learn.sauts=(S.learn.sauts||0)+1; } if(closed(w)) S.learn.out=1;
  gain(q,gl?q:q-1,q===2?'Saut parfait !':'Saut !'); if(q===2) slow(.32,.34); }
const feintDelai=()=>body.on?1.2:CFG.feintCd; // avant le prochain geste du même joueur
function doFeint(){ const w=head(), R=S.R; if(S.lock>0) return; if(w?.parti&&w.ttc<=R.good){ S.lock=.25; sfx.early(); pop('Il glisse !','saute, ou passe le ballon','#cfd8ff'); return; } if(S.feint>0){ if(!body.on&&w&&w.ttc<=R.good){ S.lock=.25; sfx.early(); pop('Pas encore','fais une passe','#cfd8ff'); } return; } if(!w||w.ttc>R.good){ S.lock=.25; if(w){ sfx.early(); pop('Trop tôt','','#cfd8ff'); } return; }
  const q=w.ttc<=R.perfect?2:1, m=me(); S.feint=feintDelai(); m.f.play('spin',.5); m.off=(w.dir>0?-1:1)*1.15; beat(w,q); if(w.r) w.r.px=m.x+w.dir*.5; sfx.feint(); S.last=null; S.enchaine=m; if(closed(w)) S.learn.out=1; gain(q,q-1,q===2?'Feinte parfaite !':'Feinte !'); }
// « Un pour tous », à deux ou trois : quand personne ne peut recevoir le lob, le même geste passe le ballon par-dessus le défenseur, et le joueur le reprend derrière. Mêmes règles que la roulette
function doSombrero(w){ const R=S.R, m=me(), b=S.ball; if(S.lock>0) return; if(w.ttc>R.good){ S.lock=.25; sfx.early(); pop('Trop tôt','attends le défenseur','#cfd8ff'); return; } if(w.parti){ S.lock=.25; sfx.early(); pop('Il glisse !','saute, ou passe le ballon','#cfd8ff'); return; } if(S.feint>0){ S.lock=.25; sfx.early(); pop('Pas encore','fais une passe','#cfd8ff'); return; }
  const q=w.ttc<=R.perfect?2:1; note('sombrero',{ttc:w.ttc,q,niv:S.level}); S.feint=feintDelai(); S.stat.sombreros=(S.stat.sombreros||0)+1; m.f.play('hop',.62,{h:.5}); m.off=(w.dir>0?-1:1)*.75; Object.assign(b,{mode:'fly',lob:false,suit:m,t:0,d:.74,q,fx:b.x,fy:b.y,fz:b.z,to:m,arc:2.5}); beat(w,q); if(w.r) w.r.px=m.x+w.dir*.35;
  sfx.lob(); puff(m.x,.05,m.z,7,{s:.07,k:2,c:0x5d8a3c,v:2.6,up:1.7}); S.last=null; S.enchaine=m; if(closed(w)) S.learn.out=1; gain(q,q-1,q===2?'Sombrero parfait !':'Sombrero !'); }
// un tour commence souvent par un pas : si une passe vient de partir à cause de lui, le ballon revient et c'est une roulette
function takeBack({from,w},geste='act'){ note('reprise',{from,geste}); const b=S.ball; S.carrier=from; S.last=null; suitDon(me()); Object.assign(b,{mode:'fly',lob:false,suit:null,t:0,d:.16,fx:b.x,fy:b.y,fz:b.z,to:mates[from],arc:.12}); if(w&&!w.beaten){ S.feint=S.lock=0; press(geste); return; } S.feint=1.2; me().f.play('spin',.5); sfx.feint(); pop('Roulette !','','#e9b93c'); }
const tally=k=>{ if(S.bodyGame) S.passes[k]=(S.passes[k]||0)+1; };
const why=k=>{ if(S.bodyGame) S.why[k]=(S.why[k]||0)+1; }; // pour dire à la fin ce qui a coûté des ballons
function lose(word,w){ note('perdu',{mot:word,gl:+!!w?.parti,niv:S.level}); const m=me(); why(word!=='Taclé !'?'inter':performance.now()-body.lastG<1300?'tard':'nonvu'); S.combo=S.lobs=0; const etoile=pretM(m)?JAUGE.sauve&&m:JAUGE.sauve>1&&mates.find(pretM); if(!pretM(m)) m.j.jauge*=JAUGE.tacle; if(etoile){ etoile.j.jauge=JAUGE.rendu; S.stat.sauves=(S.stat.sauves||0)+1; puff(m.x,1.9,m.z,12,{s:.1,k:2,c:0xe9b93c,v:3.6,up:2.2,l:.8}); } else if(S.surv) S.surv.part=m; else S.lives--; S.last=null; S.lostWave=w; S.shake=.5; S.stat.lost=(S.stat.lost||0)+1; sfx.tackle(); sfx.groan(); setPhase('lost'); pop(word,etoile?S.surv?`${etoile.d.nom} perd son étoile, mais reste`:`${etoile.d.nom} perd son étoile, pas une vie`:S.surv?`${m.d.nom} quitte le terrain`:S.lives>0?`${S.lives} ${S.lives>1?'vies':'vie'}`:'','#ff3b30',etoile);
  if(S.surv?.part&&word!=='Taclé !') survDepit(m); if(word!=='Taclé !'&&w?.r){ w.r.px=m.x+w.dir*1.05; w.r.leave=true; w.r.v=2.2; } if(word==='Taclé !'){ m.f.play('fall',1.25,{stay:true}); m.f.face=m.d.chute; m.down=1; m.tx=m.x-w.dir*.95; m.tz=0; m.sens=w.dir; if(w.r){ w.r.px=m.x+w.dir*1.22; w.r.leave=true; w.r.v=1.5; if(w.r.f.act?.name!=='slide') w.r.f.play('slide',1.2,{stay:true}); } const b=S.ball; Object.assign(b,{mode:'loose',vx:w.dir*1,vy:4.8,vz:8}); for(const e of [-1,1]) puff(m.x+e*.5,.03,m.z-.1,3,{s:.15,c:0xf6f3e0,v:1.6,l:.55}); puff(m.x,.1,m.z-.3,12,{s:.06,k:2,c:0x5d8a3c,v:3.4,up:1.5}); slow(.3,.35); } }
function press(a,v){ if(S.demo){ if(a!=='mute'&&!S.eq&&!S.bal) newGame(); return; } if(S.phase==='over'){ if(S.t>(v==='voulu'?.8:2.2)) newGame(); return; } /* des touches martelées ne font pas disparaître le score */ if(S.phase==='tour'){ if(S.t>.5) tabTir(); return; } if(S.phase==='bilan'){ if(S.t>1.5) tabStart(); return; }
  if(S.phase==='faute'){ if(S.t>.9&&S.fa) S.fa.passe=1; return; } if(S.phase==='super'){ if(S.t>1.4&&S.t-(S.sup.asked||0)>.3) S.sup.fast=true; return; } if(S.phase==='goal'&&S.t>1.3){ S.t=max(S.t,FETE.fin+.1); return; } if(S.q.length<2) S.q.push({a,v,t:S.clock}); }

/* ---- face au but : duel au ralenti, on choisit le côté puis la hauteur ---- */
/* La cible : seule façon de regagner une vie. Elle apparaît dans un coin du but quand il en manque une, le gardien la protège et laisse l'autre côté plus libre,
   et un super tir ne compte pas : on assure le but, ou on tente la vie. Son tirage a son propre hasard, pour ne pas décaler celui du match. */
const CIBLE={ haut:1.8, ras:.6, cam:{x:2.95,r:.55}, main:{x:2.85,r:.7}, doigt:{x:2.85,r:.58}, garde:.15 }; // plus grande au clavier, où viser est plus dur ; mesuré : la viser mène un joueur moyen au niveau 10, l'ignorer au niveau 6
function poseCible(){ S.bonus=null; if((S.surv?S.surv.sortis.length<2:S.lives>=3)||S.lab||S.demo) return; const { x:X, r }=body.on?CIBLE.cam:touch()?CIBLE.doigt:CIBLE.main, h=mulberry(S.seed+S.level*131+S.lives*17), x=h()<.5?-X:X, bas=h()<.4&&!S.R.wall&&!(body.on&&mates.some(pretM)); // à ras de terre, un défenseur la cacherait ; et avec une étoile, la caméra attend un geste franc
  S.bonus={ x, y:bas?CIBLE.ras:CIBLE.haut, r, a:0, hit:false }; }
function openBox(){ setPhase('box'); S.duel=null; note('surface',{c:S.carrier,j:mates.map(m=>+m.j.jauge.toFixed(2)),niv:S.level}); S.faute=fauteIci(); poseCible(); /* un tacle assassin prévu ne se devine pas : même cible, même mur que d'habitude */ S.goalZ=-max(CFG.goalFrom,CFG.duel+S.R.speed*(body.on?3.8:3)); /* avant la surface, plus personne ne vient : trois secondes pour donner le ballon à celui qui tirera */ keeper.x=S.kz=0; keeper.f.act=null; keeper.f.base='keep'; keeper.f.yaw=PI; keeper.f.on=true; S.guards=gardes(S.R.wall); }
const gardes=k=>[0,1,2].slice(0,max(k,min(3,1+floor(S.level/2)))).map(i=>{ const block=i<k, x=block?(i?1.6:-1.2):[-5.4,5.4,-6.4][i], r=takeRival(x,S.goalZ+8); if(r){ r.guard=x; r.gz=block?6+i*1.7:9+i*1.5; r.block=block; r.ph=i*2.4+rnd()*2; } return r; }).filter(Boolean);
const goalDist=()=>me().z-(S.goalZ??-999), POST=GOAL.w, BAR=GOAL.h;
const aimX=t=>S.R.amp*sin(t*2*PI/S.R.aim), aimYat=u=>1.5*(1-cos(u*2*PI/S.R.aimY));
function startDuel(){ const x=me().x; note('duel',{c:S.carrier,et:S.stars,m:+(-S.goalZ).toFixed(1)}); S.duel={ t:body.on?0:rnd()*S.R.aim, u:0, step:0, x:clamp(x*.4,-2.6,2.6), tx:0, side:x>1?-1:1, cam:(S.level-1)%3, cd:0, body:body.on, p:.5, hold:0, look:0, back:0, spent:0, aimT:0, ready:false, kw:0, ks:rnd()<.5?-1:1, kt:0 }; if(S.bonus) S.duel.ks=-sign(S.bonus.x); /* le gardien commence par aller couvrir la cible */ S.aim=0; S.aimY=body.on?.35:0; dire(keeper.f,.9); sfx.swoop(); pop('Face au but !',!S.bonus?'':S.surv?S.stars?'Cible : un deuxième retour, mais sans super tir':'Vise la cible : un deuxième joueur reviendra':S.stars?'Cible : une vie, mais sans super tir':'Vise la cible pour regagner une vie','#ffffff'); S.shake=.15; if(soloFace()&&S.stars&&S.clock-(S.surv.haut??-9)<.6) press('super'); if(S.surv) S.surv.haut=-9; sortieDebut(); }
// un défenseur gêne-t-il la trajectoire ? au-dessus de 1,75 m, le ballon passe
function blocker(tx,ty){ const b=S.ball; return S.guards.find(r=>{ if(!r.block||r.free) return false; const k=(b.z-r.z)/(b.z-S.goalZ); return k>.05&&k<1&&abs(lerp(b.x,tx,k)-r.x)<.5&&lerp(CFG.ball,ty,k)+sin(PI*k)*.55<1.75; }); }
/* Aux tirs au but, le gardien ne montre rien : il sautille au milieu et choisit au moment de la frappe, un côté ou le centre. Son choix et sa réussite sont tirés une fois par tir (D.gk), pour que judge() réponde toujours pareil.
   Parti du bon côté, il arrête presque tout ce qui est mal placé, et de moins en moins près du poteau, en hauteur ou en force. Il progresse à chaque tour. Mesuré avec de vraies frappes : voir outils/essais/seance.js */
const PLONGE={ cote:.36, loin:.62, pres:.98, tour:.035, milieu:.85, reste:.045 };
function choixGardien(T){ const h=mulberry(S.seed+T.tour*131+T.i*17+7), a=h(); return { c:a<PLONGE.cote?-1:a<2*PLONGE.cote?1:0, u:h(), tour:T.tour }; }
function arrete({c,u,tour},tx,ty,k){ const ax=abs(tx), e=sign(tx), haut=clamp((ty-1.2)/.8); if(!c) return u<clamp(1.75-ax)*k; if(ax<PLONGE.milieu) return u<min(.5,PLONGE.reste*tour); /* le milieu surprend de moins en moins : au fil des tirs, il attend plus souvent */ if(c!==e) return false; return u<clamp((lerp(PLONGE.pres,PLONGE.loin,clamp((ax-1.1)/2.25))-.16*haut+PLONGE.tour*tour)*k,.1,.98); }
function judge(tx,ty,k=1){ const g=blocker(tx,ty), ax=abs(tx), h=ty>1.65?.72:ty<.45?.9:1; if(g) return ['block',g]; if(ax>POST+.14||ty>BAR+.14) return [ax>POST+.14?'wide':'over']; if(ax>POST-.14) return ['post']; if(ty>BAR-.1) return ['bar'];
  if(sort_()) return sortieJuge(tx,ty,k); if(S.duel?.gk) return [arrete(S.duel.gk,tx,ty,k)?'save':'goal'];
  return [abs(tx-keeper.x)>S.R.reach*h*k*(S.duel?.pen&&!S.tab?FAUTE.reach:1)?'goal':'save']; }
function crochet(dir){ const D=S.duel; if(D.cd>0||D.step||D.pen) return; D.cd=.7; S.learn.dec=1; D.x=clamp(D.x+dir*1.7,-3.4,3.4); me().f.play('spin',.42); sfx.feint(); }
/* Au doigt : un seul geste. Le viseur part du milieu du but et suit le doigt, d'où qu'il soit parti ; lâcher tire. Les distances sont en parts du petit côté de l'écran.
   Vif, le geste est moins précis mais surprend le gardien ; lent, il lui laisse le temps de lire le côté visé et d'y aller. Largeur (cote) réglée sur de vrais glissés relevés à l'atelier, qui allaient 24 % trop loin avec .30 ; le reste avec des doigts simulés : voir outils/essais/glisse.js */
const DOIGT={ cote:.37, haut:.58, vu:.32, suit:.5, lent:1.25, vif:1.2, mou:1.1, sec:3.2 };
const viseDoigt=(dx,dy,s)=>({ x:dx/(s*DOIGT.cote)*POST, y:.2+max(0,-dy)/(s*DOIGT.haut)*(BAR-.2) });
const ecranDe=(x,y,z)=>{ const p=new THREE.Vector3(x,y,z).project(camera); return [(p.x*.5+.5)*innerWidth,(.5-p.y*.5)*innerHeight]; };
const duelLibre=()=>{ const D=S.duel; return S.phase==='box'&&!!D&&!D.body&&!D.step&&S.ball.mode==='feet'&&!(S.lab&&labBusy()); };
function tirDoigt({x,y,v}){ if(!duelLibre()) return; const D=S.duel; Object.assign(D,{ vise:null, step:1, doigt:true, tx:x, p:clamp((v-DOIGT.mou)/(DOIGT.sec-DOIGT.mou)) }); S.aim=x; S.aimY=y; S.learn.gli=1; shoot(0); if(S.lab) labFire(sign(x)); }
/* Le super tir de loin : dès la moitié de la montée, un porteur qui a son étoile peut tirer sans attendre le face-à-face, même avec des défenseurs devant lui.
   Le prix : les passes qui restaient, leurs points et leurs jauges. Pas à la caméra, où l'on n'aurait pas le temps de tenir la pose. */
const LOIN=.5;
const loinPret=()=>!S.demo&&!S.lab&&!S.tab&&!S.eq&&!body.on&&pretM(me())&&(S.phase==='attack'?S.done>=S.total*LOIN:S.phase==='box'&&!S.duel);
function superLoin(){ if(!loinPret()||S.ball.mode!=='feet') return; const m=me(); if(S.phase==='attack'){ S.waves=[]; S.left=0; S.guards=[]; S.bonus=null; S.goalZ=-CFG.goalFrom; keeper.x=0; keeper.f.act=null; keeper.f.on=true; } finFaute(); m.hop=0; S.feint=S.lock=0; S.q.length=0; S.learn.loin=1; S.stat.loin=(S.stat.loin||0)+1; S.aim=(rnd()<.5?-1:1)*(2.2+rnd()*.5); shoot(S.stars,true); } // superTick remet les défenseurs en place, une fois le bandeau à l'écran
function shoot(n,loin){ const D=S.duel, d=goalDist(); if(S.ball.mode!=='feet') return; if(!D&&!loin){ pop('Trop loin','','#cfd8ff'); return; } if(n&&!S.stars) return;
  if(!n&&!D.step){ D.step=1; D.tx=S.aim; D.u=0; S.aimY=0; sfx.lock(); return; }
  const kx=keeper.x, sh=SHOTS[n], [tx,ty]=n?sh.vise?.(S.aim,kx)??[clamp(D?.step?D.tx:S.aim,-3.2,3.2),.55+rnd()*1.35]:[D.tx,max(.2,S.aimY)], dir=sign(tx-kx)||1, /* un super tir se mérite : il marque toujours */ [res,g]=n?['goal']:judge(tx,ty,(D.body?lerp(1.12,.85,D.p):D.doigt&&!D.gk?lerp(DOIGT.lent,DOIGT.vif,D.p):1)*(D.force?FORCE.reach:1));
  if(D?.body){ note('tir',{x:tx,y:ty,res,n,cx:S.bonus?.x,cy:S.bonus?.y}); labFire(sign(tx)); } S.shot={ n, force:!n&&!!D?.force, tx:res==='post'?sign(tx)*POST:tx, ty:res==='bar'?BAR:ty, kx, dir, res, goal:res==='goal', g, top:!n&&res==='goal'&&ty>1.65&&abs(tx)>2, dived:false }; S.stat[res]=(S.stat[res]||0)+1;
  if(!n){ setPhase('shot'); me().f.play('strike',.55); if(D.body&&body.feet) me().f.act.t=.05; S.shot.d=(.3+max(0,d)/48)*(D.body||D.doigt?lerp(1.25,.8,D.p):1)*(D.force?FORCE.d:1); S.shot.foot=!!D.body&&body.feet&&performance.now()-(body.kickT??-9e3)<400; S.shot.end=g?clamp((S.ball.z-g.z-.3)/(S.ball.z-S.goalZ),.1,.95):sort_()?sortieFin(S.shot):1; if(sort_()?.etape==='vient') S.shot.arc=sortieArc(S.shot.ty); Object.assign(S.ball,{mode:'shot',t:D.body&&body.feet?0:-.07,fx:S.ball.x,fz:S.ball.z}); S.shake=D.force?.45:.18; slow(.35,.16); return; }
  S.stars=0; S.learn.sup=1; S.stat.supers=(S.stat.supers||0)+1; S.sup={ n, t:0, stage:0, loin }; setPhase('super'); cutin(n); sfx.cutin(); }
/* Tir dosé : à la caméra, dès le niveau 3 et à l'atelier, le ballon suit l'ampleur du geste, et un geste exagéré sort du cadre. Avant, le jeu ramène toujours la frappe dans le but.
   Le ballon part dès que le pied frappe, mais le geste n'est alors pas fini : son ampleur, encore trompeuse, se lit pendant les 0,15 s suivantes, quand le ballon a à peine quitté le pied.
   En largeurs d'épaules, mesuré sur 33 frappes de match : la moitié sont sous 1,96, 8 atteignent 2,2 (essayé à 2,4 : il fallait vraiment exagérer pour rater). */
/* Tir en force : une frappe précédée d'un vrai élan. Plus dure à garder dans le cadre, elle part plus vite et le gardien couvre moins de but. */
const FORCE={ d:.72, reach:.6 };
const DOSE={ des:3, fin:.15, bord:2.2, sort:3.5, haut:1.95 }, dosee=()=>!!S.duel&&!S.duel.ready&&!S.demo&&(!!S.lab||S.level>=DOSE.des);
const doseX=dx=>{ const e=abs(dx), a=max(0,e-.12)/(DOSE.bord-.12), c=POST-.16; return sign(dx)*(a<1?c*Math.sqrt(a):c+(e-DOSE.bord)*DOSE.sort); }, doseH=l=>kickH(l)+max(0,l-DOSE.haut)*1.6;
const viseePied=v=>dosee()?{...kickAim(v),x:doseX(v.dx),h:doseH(v.lift)}:kickAim(v);
function finGeste(s,rt){ const q=s.geste, K=body.g?.K, k=q.m&&K?.m===q.m?K.live:null; q.t+=rt; if(k){ if(!q.mid&&k.dx*q.dx>0&&abs(k.dx)>abs(q.dx)) q.dx=k.dx; q.l=max(q.l,k.lift); if(q.t<DOSE.fin) return; }
  s.geste=null; const x=doseX(q.dx), y=max(.2,doseH(q.l)), p=clamp((hypot(q.dx,q.l)*1.6-.8)/2.4), [res,g]=judge(x,y,lerp(1.12,.85,p)*(s.force?FORCE.reach:1)), b=S.ball; S.stat[s.res]--; S.stat[res]=(S.stat[res]||0)+1; S.learn.dose=(S.learn.dose||0)+1; note('dose',{dx:q.dx,lift:q.l,x,y,res});
  Object.assign(s,{ res, g, dir:sign(x-s.kx)||1, tx:res==='post'?sign(x)*POST:x, ty:res==='bar'?BAR:y, goal:res==='goal', top:res==='goal'&&y>1.65&&abs(x)>2, end:g?clamp((b.fz-g.z-.3)/(b.fz-S.goalZ),.1,.95):1 }); }
// vrai coup de pied : le ballon part où va le pied (x, h), plus vite si le geste est ample (p)
function kickShot({x,h,p,v}){ const D=S.duel; if(!D?.body||S.ball.mode!=='feet'||D.t<.35) return; S.aim=x; if(D.ready){ if(abs(x)<1.3) S.aim=keeper.x>0?-2.4:2.4; return shoot(S.stars); } // super tir frappé droit devant : il part du côté libre
  const dose=!!v&&dosee(); D.step=1; D.tx=x; D.p=p; D.force=!!v?.elan; S.aimY=h; shoot(0); if(dose&&S.shot) Object.assign(S.shot,{ dose, geste:{ m:body.g?.K.m, t:0, dx:v.dx, l:v.lift, mid:v.cls==='mid' } }); }
// avec une étoile, tenir la pose charge le super tir ; le jeu attend, mais pas indéfiniment
function charge(D,rt){ const n=S.stars, m=me(); if(!n) return; const was=D.hold; if(!D.ready) { D.hold=posee(n)?D.hold+rt:max(0,D.hold-rt*.5); D.look+=rt; } const on=D.ready||D.hold>.08; if(D.ready) D.aimT+=rt; else if(on) D.spent+=rt; D.wait=D.ready?D.aimT<CHARGE.aim:D.look<CHARGE.look||(on&&D.spent<CHARGE.free);
  if(on&&m.f.act?.name!=='pose') m.f.play('pose',1,{stay:true,n:SHOTS[n].geste??poseFor(n)[2]}); if(!on&&m.f.act?.name==='pose') m.f.act=null; if(on&&art()<(D.ready?.25:.7)){ const a=art()*7; puff(m.x+cos(a)*.75,.1,m.z+sin(a)*.5,1,{s:D.ready?.035:.055,k:2,c:SHOTS[n].fire[1+floor(art()*2)],up:4,g:-.5,v:.3,l:.6}); } if(was<=.08&&D.hold>.08) hiss(.7,.3,'bandpass',200,2200,2);
  if(!D.ready&&D.hold>=CHARGE.hold){ D.ready=true; D.at=D.t; sfx.star(); sfx.boom(); S.shake=.5; S.jump=1; if(body.feet) pop('Frappe !',SHOTS[n].name,SHOTS[n].glow); else { S.aim=keeper.x>0?-2.7:2.7; shoot(n); } } }
function keeperDive(){ if(sort_()) return sortiePlonge(S.shot); const s=S.shot, dx=s.tx-s.kx, sv=s.res==='save', gk=S.duel?.gk; s.dived=true;
  if(gk&&!sv){ const c=gk.c, bon=c===sign(s.tx)&&abs(s.tx)>PLONGE.milieu; s.contre=c!==0&&!bon; s.kt=s.kx+(!c?s.dir*.25:bon?c*min(abs(dx)*.6,2.1):c*1.5); return c?keeper.f.play('dive',.8,{dir:c,low:bon?s.ty<1:gk.u>.6,stay:true}):keeper.f.play(s.ty<1.3?'bloque':'leap',.7); } /* battu : à contre-pied, trop court du bon côté, ou resté au milieu */
  s.kt=sv?s.tx-s.dir*(abs(dx)>.7?1.2:0):s.kx+s.dir*min(abs(dx)*.4,S.R.reach*.6);
  if(sv&&abs(dx)<=.7) s.bas=s.ty<1.3, keeper.f.play(s.bas?'bloque':'leap',.7,{stay:s.bas}); else keeper.f.play('dive',.8,{dir:s.dir,low:s.ty<1,stay:true,vain:!sv&&s.res!=='goal'}); }
// un but (sans super tir) remplit un peu la jauge du buteur ; s'il a déjà son étoile, c'est le mieux chargé des autres qui en profite
function prime(){ const j=pretM(me())?enTete()?.j:me().j; if(!j||S.tab||S.lab) return null; j.jauge=min(1,j.jauge+JAUGE.but); const plein=j.jauge>=1; if(plein){ sfx.star(); S.stat.pretes=(S.stat.pretes||0)+1; } return { plein, mot:plein?`Super tir prêt : ${j.d.nom}`:`${j.d.nom} se rapproche de son super tir` }; }
function scored(){ { const j=me().j; j.buts=(j.buts||0)+1; } const s=S.shot, sh=SHOTS[s.n], mult=s.mega?MEGA.mult:s.top?2:sh.mult; s.hit=1; trails.forEach(t=>t.p.length=0); setPhase('goal'); if(S.tab) tabMarque(1); S.ball.mode='net'; S.score+=500*S.level*mult; S.learn.shot=1; S.jump=1.6; sfx.net(); sfx.roar(3); sfx.whistle(); S.shake=s.n?.7:.3; if(s.n) sfx.boom(); if(!s.mega&&!sh.but?.(s)) filet.frappe(s.tx,s.ty,(s.n?1.55:s.force?1.3:1.1)*lerp(.42,1,clamp((min(GOAL.w-abs(s.tx),GOAL.h-s.ty)-.25)/.95)),!!s.force); /* tout près du poteau ou de la barre, le filet est tendu : il se creuse moins */ const pr=s.n||s.mega?null:prime(); pop(s.mega?'Méga-but !':s.top?'Lucarne !':s.force?'Boulet de canon !':'But !',s.mega?`score ×${MEGA.mult}`:s.n?`${sh.name} ×${sh.mult}`:pr?.plein?pr.mot:s.top?'score ×2':s.force?'le filet a craqué':s.contre?'gardien à contre-pied':pr?.mot??'','#e9b93c');
  const g=S.bonus; if(g&&!s.n&&hypot(s.tx-g.x,s.ty-g.y)<g.r){ g.hit=true; if(!S.surv) S.lives=min(3,S.lives+1); note('cible',{ok:1}); sfx.star(); pop('Dans la cible !',S.surv?'deux joueurs reviennent':s.top?'une vie regagnée, score ×2':'une vie regagnée','#e9b93c'); puff(g.x,g.y,S.goalZ+.1,16,{s:.1,k:2,c:0xe9b93c,v:4.5,up:1.5,l:.8}); puff(g.x,g.y,S.goalZ+.1,8,{s:.2,c:0xfff6dc,v:3,up:.8,l:.5}); $('lives').children[S.lives-1]?.animate?.([{transform:'scale(2.4) rotate(-40deg)'},{transform:'none'}],{duration:700,easing:'cubic-bezier(.2,1.6,.4,1)'}); }
  if(S.surv) S.surv.la=survRentre(g?.hit?2:1);
  hud(); }
function stopped(word='Arrêt !',v,conseil=''){ why('tir'); const pen=S.lab||S.duel?.pen, paye=!pen&&!JAUGE.arret; S.refait=!pen&&!S.tab&&!!JAUGE.arret; S.degage=0; /* un penalty raté ne coûte pas de vie : la faute était imparable */ if(paye) S.lives--; S.combo=0; setPhase('saved'); if(S.tab) tabMarque(0); if(v) Object.assign(S.ball,{mode:'loose',vx:v[0],vy:v[1],vz:v[2]}); else { S.ball.mode='hands'; trails[0].p.length=0; } sfx.tackle(); sfx.groan(); const vies=S.refait?conseil?'on reprend le niveau':'On reprend le niveau':S.lives>0&&paye?`${S.lives} ${S.lives>1?'vies':'vie'}`:''; pop(word,conseil&&vies?`${conseil}, ${vies}`:conseil||vies,'#ff3b30'); }
/* tir raté : pas de vie perdue, on rejoue le niveau. Rien de ce qu'on y a gagné n'est gardé (score, jauges), rien de ce qu'on y a perdu n'est rendu : rater exprès ne rapporte jamais rien */
function degage(){ const b=S.ball, x=keeper.x, z=keeper.z; // le gardien lâche le ballon et dégage de volée, par-dessus la caméra
  if(!S.degage){ S.degage=1; S.cam.cut=true; keeper.f.act=null; Object.assign(b,{mode:'loose',x:x-.12,y:1.02,z:z+.52,vx:0,vy:0,vz:0}); }
  else if(S.degage===1&&S.t>1.14){ S.degage=2; keeper.f.play('strike',.62); }
  else if(S.degage===2&&S.t>1.24){ S.degage=3; Object.assign(b,{vx:-1.2,vy:8.6,vz:25}); sfx.kick(); S.shake=.3; puff(b.x,b.y,b.z,8,{s:.13,c:0xfff6dc,v:3.4,l:.35}); puff(x,.06,z+.3,6,{s:.06,k:2,c:0x5d8a3c,v:2.6,up:1.6}); } }
function reprend(){ joueurs.forEach((j,i)=>{ j.jauge=min(j.jauge,S.avant.j[i]); if(!S.deblo) j.brille=S.avant.b[i]; }); S.score=S.avant.score; S.combo=S.lobs=0; S.stat.repris=(S.stat.repris||0)+1; }
function missed(){ const s=S.shot, e=sign(s.tx)||1; if(s.res==='post'||s.res==='bar') sfx.post();
  if(s.res==='block'){ s.g.f.play('hold',1.2,{stay:true}); puff(S.ball.x,S.ball.y,S.ball.z,8,{s:.12,v:2}); }
  stopped(...{ block:['Contré !',[s.dir*3.5,3.5,6]], post:['Poteau !',[-e*3.5,2.2,8]], bar:['Barre !',[e*1.5,4.2,6]], wide:['À côté !',[e*3,1,-15]], over:['Au-dessus !',[e*.8,3.2,-15]] }[s.res],s.dose?TROP[s.res]:''); }
const TROP={ wide:'Geste trop large', post:'Geste un peu trop large', over:'Pied trop haut', bar:'Pied un peu trop haut' };
function gameOver(){ setPhase('over'); sfx.whistle(3); const rec=keepBest(); $('sum').textContent=`Niveau ${S.level}, ${fmt(S.score)} points. ${rec?'Nouveau record !':`Record : ${fmt(S.best)}`}`; { const w=S.why, l=[[w.nonvu,'tacle sans geste vu','tacles sans geste vu'],[w.tard,'tacle au geste trop tardif','tacles au geste trop tardif'],[w.inter,'passe interceptée','passes interceptées'],[w.tir,'tir manqué','tirs manqués']].filter(e=>e[0]).map(([n,a,b])=>`${n} ${n>1?b:a}`); $('why').textContent=S.bodyGame&&l.length?`Ballons perdus : ${l.join(', ')}.`:''; const p=S.passes, k=(p.net||0)+(p.petit||0); if(S.bodyGame&&k) $('why').textContent+=` Passes : ${k}, dont ${p.petit||0} sur un petit mouvement${p.tourne?` et ${p.tourne} ${p.tourne>1?'renvoyées':'renvoyée'} vers le joueur libre`:''}.`; }
  duMatch(); $('over').hidden=false; $('hud').hidden=true; }

/* ---- robot : anime l'écran titre et sert aux essais ---- */
let robot=null;
// joueur malin (S.malin) : il nourrit la jauge la plus pleine, puis donne le ballon à ce joueur avant la surface
const buteur=()=>mates.filter(pretM).sort((a,b)=>abs(a.i-S.carrier)-abs(b.i-S.carrier))[0], vers=i=>{ const t=enTete(); return t?abs(t.i-i):0; };
const bots={ good(){ const w=head(), R=S.R; if(S.phase==='attack'&&w&&S.ball.mode==='feet'&&w.set&&w.ttc<=R.perfect*.85){ const o=sides().filter(i=>!w.marks.has(i)); if(o.length) return o[floor(rnd()*o.length)]>S.carrier?'right':'left'; return S.surv&&lobTo()===undefined?w.parti?'jump':S.feint>0?null:'act':w.parti||S.feint>0?'super':'act'; }
    const D=S.duel; if(D?.sortie&&S.phase==='box') return sortieRobot(true); if(S.phase==='box'&&D&&S.ball.mode==='feet'){ if(S.stars) return 'super'; if(!D.step) return abs(S.aim)<POST-.3&&abs(S.aim-keeper.x)>R.reach+.25&&!blocker(S.aim,1.9)?'act':null; return judge(D.tx,S.aimY)[0]==='goal'?'act':null; } },
  human(){ // joueur moyen : vise juste, mais avec une erreur de rythme de S.sig secondes
    const w=head(), R=S.R, D=S.duel, g=()=>sqrt(-2*Math.log(1-rnd()))*cos(2*PI*rnd())*S.sig; if(S.ball.mode!=='feet') return;
    if(S.phase==='attack'&&w&&w.set){ w.hb??=R.perfect*.62+g()*(w.gl?R.glK:1); if(w.ttc<=w.hb){ w.hb=-9; const o=sides().filter(i=>!w.marks.has(i)); return o.length?((S.malin?o.sort((a,b)=>vers(a)-vers(b))[0]:o[floor(rnd()*o.length)])>S.carrier?'right':'left'):S.surv&&lobTo()===undefined?w.gl?'jump':'act':'super'; } }
    if(S.phase==='solo') return soloRobot(); if(sort_()&&S.phase==='box') return sortieRobot();
    if(S.phase==='box'&&!D){ const v=S.malin?buteur():null; if(v&&v.i!==S.carrier&&S.t>.4) return v.i>S.carrier?'right':'left'; }
    if(S.phase==='box'&&D){ if(S.stars) return 'super'; if(!D.step){ D.e??=g(); const R1=POST-.15,a=keeper.x+R.reach,b=keeper.x-R.reach,t=R1-a>b+R1?(R1+a)/2:(b-R1)/2; return abs(aimX(D.t+D.e)-t)<.14?'act':null; } D.f??=g(); return aimYat(D.u+D.f)>1.15&&D.u>.12?'act':null; } },
  wild(){ const r=rnd(); if(r<.035) return 'left'; if(r<.07) return 'right'; if(r<.085) return 'act'; if(r<.09) return 'super'; } };

/* ============ 10. Un pas de simulation ============ */
let demoWas=true; // à l'accueil, l'équipe court serrée
function tick(rt){ if(S.eq&&equipeTick(rt)) return; if(S.bal) return baladeTick(rt); if(S.demo!==demoWas){ demoWas=S.demo; resize(); }
  S.clock=(S.clock||0)+rt; S.t+=rt; const R=S.R, b=S.ball;
  if(S.demo) vitrine(rt); else if(robot){ const a=bots[robot](); if(a) press(a); }
  // échelle de temps : arrêts sur image et tutoriel comptent en temps réel
  let ts=1; if(S.slowT>0){ S.slowT-=rt; ts=S.slowK; }
  const w0=head(); if(!S.demo&&S.phase==='attack'&&w0&&b.mode==='feet'&&w0.ttc<R.perfect+.1&&(S.tut<2||(!S.learn.out&&closed(w0))||(w0.parti&&S.learn.saut<3))) ts=min(ts,w0.ttc<.1?0:.16); else if(debute()&&w0&&!S.demo&&S.phase==='attack'&&b.mode==='feet'&&w0.ttc<R.good) ts=min(ts,.45); // la première fois, le jeu attend la touche ; puis il ralentit encore, jusqu'au premier but
  if(body.on&&S.phase==='attack'&&w0&&b.mode==='feet'&&w0.ttc<.7) ts=min(ts,lerp(.5,1,clamp((S.level-1)/7)),body.g?.foot&&!body.g.foot.used?.35:1); // caméra : le temps ralentit quand le tacle arrive, et pendant le geste
  if(body.on&&body.vu&&S.phase==='attack'&&!S.demo&&w0&&b.mode==='feet'&&performance.now()-body.vu>220) ts=min(ts,.12); // la caméra a un trou : le tacle attend qu'elle revoie le joueur
  if(S.phase==='box'&&S.duel&&!surgi()) ts=.5; if(S.phase==='attack'&&body.on&&(body.g?.slim>.04||body.g?.bond)&&head()?.ttc<.45) ts=min(ts,.35); if(S.phase==='super') ts=superScale(); if(S.phase==='mega'){ const k=megaTemps(); ts=k>1?ts*k:min(ts,k); } if(S.phase==='solo') ts=min(ts,soloTemps()); S.ts=ts; const dt=rt*ts;

  // vitesse du monde
  let v=R.speed; if(S.demo) v=9.5; if(S.phase==='box') v=S.duel?surgi()?elanFaute():S.duel.sortie?sortieVitesse():S.duel.wait||S.duel.pen?0:(CFG.duel-CFG.shootTo)*2/R.duel:R.speed; if(S.phase==='lost') v=S.t<.75?2.5:R.speed*.8; if(S.lab) v=0; if(['shot','saved','goal'].includes(S.phase)) v=S.phase==='shot'?3:0; if(S.phase==='faute') v=S.t<.75?2.5:0; if(S.phase==='over'||S.phase==='tour'||S.phase==='bilan') v=0; if(S.phase==='super') v=S.sup.stage<2?3.5:0; if(S.phase==='mega') v=megaVitesse(); if(S.phase==='solo') v=soloVitesse();
  S.speed=S.phase==='super'?v:damp(S.speed,v,S.phase==='goal'||S.phase==='saved'||S.duel?9:3.4,dt);
  S.geste=max(0,(S.geste||0)-dt); for(const m of mates) m.geste=max(0,(m.geste||0)-dt); S.lock=max(0,S.lock-(ts<.2?rt:dt)); /* quand le jeu attend la bonne touche, le temps est arrêté : le verrou, lui, continue */

  // actions : une touche pressée pendant une passe attend l'arrivée du ballon
  while(S.q.length){ const {t,v}=S.q[0]; let {a}=S.q[0]; if(b.mode==='fly'&&(S.phase==='attack'||S.phase==='box')){ if(S.clock-t<(body.on?.8:a==='loin'&&pretM(me())?1:a==='jump'&&!b.suit?SAUT.vol:.22)) break; S.q.shift(); continue; }
    if(body.on&&S.phase==='attack'&&w0&&w0.ttc>R.good&&w0.ttc<R.good+EARLY&&S.clock-t<1) break; S.q.shift(); if(S.lab?.mode==='doigt'&&a!=='doigt') continue;
    if(S.phase==='mega'){ megaGeste(a); continue; } if(S.phase==='solo'){ soloGeste(a); continue; } if(a==='loin'&&megaPret()){ megaLance(); continue; }
    if(a==='loin'){ if(loinPret()){ superLoin(); continue; } if(S.phase==='attack'&&pretM(me())&&!body.on){ pop('Trop loin','attends la moitié du terrain','#cfd8ff'); continue; } a='super'; } // ailleurs, la touche X fait comme la flèche du haut
    if(a==='jump'&&!body.on&&S.clock-t>.25&&S.phase==='attack'&&!vaGlisser(w0)) continue; /* gardé longtemps en vol, il ne vaut que face à un tacle glissé */ if(w0&&a!=='jump') w0.saute=false; /* le dernier geste l'emporte */ if(S.phase==='attack'){ if(a==='left') doPass(-1,v); else if(a==='right') doPass(1,v); else if(a==='act') doFeint(); else if(a==='super') doLob(v); else if(a==='jump') doSaut(); }
    else if(S.phase==='box'){ if(sortieGeste(a)) continue; if(S.faute&&S.duel&&(a!=='act'||S.duel.step)){ if(a!=='left'&&a!=='right') S.faute.arme=1; continue; } /* trop tard : le tacle arrive avant la frappe */ if(a==='left') S.duel?crochet(-1):doPass(-1); else if(a==='right') S.duel?crochet(1):doPass(1); else if(a==='act') shoot(0); else if(a==='kick') kickShot(v); else if(a==='doigt') tirDoigt(v); else if(a==='super'&&!S.duel){ if(soloFace()) S.surv.haut=S.clock; /* seul, il n'y a personne à lober : c'est un super tir demandé trop tôt, startDuel le garde */ else doLob(v); } else if(a==='super'&&S.stars){ if(+v===v&&S.duel) S.aim=v; shoot(S.stars); } } }

  if(S.phase==='intro'){ if(!S.ready&&S.t>.45){ S.ready=true; { const l=lieuDe(S.level); applyTheme(l.heure,l.k); } rivals.forEach(r=>r.f.pal=rivalPal(S.rival,r.i)); keeper.f.pal=keeperPal(RIVALS.indexOf(S.rival)); tourne(S.level); kickoff(R.waves); if(S.surv) survEntree(); buildTrack(); appelGeant(); } if(S.t>1.55){ setPhase('attack'); if(S.level===2) pop('On tourne !','chacun change de place','#e9b93c'); } }
  if(S.surv) survTick(dt,rt);
  if(S.phase==='attack') attack(dt);
  if(S.phase==='lost'&&S.t>1.35){ if(S.lives<=0) gameOver(); else { const back=S.waves.filter(w=>!w.beaten).length; S.waves.forEach(w=>{ if(!w.beaten) dropRival(w.r); w.blockers.forEach(dropRival); }); S.waves=[]; S.left+=back; S.tail=CFG.reveal-R.gap+.7; S.nextGap=R.gap; S.second=false; if(S.surv?.part) survSort(); else S.carrier=clamp(S.carrier+(S.carrier>milieu()?-1:1),0,mates.length-1); b.mode='fly'; Object.assign(b,{t:0,d:.4,suit:null,fx:b.x,fy:b.y,fz:b.z,to:me(),arc:.8,q:0}); setPhase('attack'); } }
  if(S.phase==='box') box(dt,rt);
  debloque(); annonce(rt); appelTick(rt); if(S.phase==='mega') megaTick(dt,rt); else if(S.phase==='goal'&&S.mega) megaEnvol(dt);
  if(S.phase==='faute') fauteTick(dt,rt); arbitreTick(dt);
  if(S.phase==='shot'||S.phase==='super') (S.phase==='shot'?shotTick:superTick)(dt,rt);
  if(S.lab) labTick(dt,rt);
  if(S.phase==='goal'&&S.shot?.n) SHOTS[S.shot.n].apres?.(S.shot,dt);
  if(S.phase==='goal'&&!S.lab){ if(S.t>(S.mega?FETE.visages:FETE.gros)&&!S.party){ if(S.mega) megaSepare(); S.party=1; S.cam.cut=true; const m=S.scorer=me(); m.f.on=true; m.f.yaw=0; m.x=S.shot.n?m.x:clamp(m.x,-4,4); let rang=0; m.f.face=cri(m.d); const tour=floor(art()*3); voisins(m).forEach(o=>{ o.f.on=true; { const r=++rang; o.f.play('joy',9,{stay:true,n:r>3?4:1+(r+tour)%3,net:1}); o.f.face=r%3===1?cri(o.d):o.d.joie; if(r%3!==1) dire(o.f,2.2); else rit(o.f,2.2); o.x=m.x+(r%2?-1.34:1)*(r>2?2.95:1.55)-.1; o.z=m.z+(r>2?1.15:.7)+(r%2)*.3; o.f.yaw=clamp((o.x-m.x)*.16,-.5,.5); } }); rivals.forEach(dropRival); confetti(m.x,2.6,m.z,130); feteDebut(m); }
    if(S.party===1&&S.t<=FETE.visages) feteTick(S.scorer); // après le géant, la fête commence directement aux visages
    if(S.party===1&&S.t>FETE.visages){ S.party=2; if(S.surv?.la?.length) pop(survNoms(S.surv.la),`${5-S.surv.sortis.length} sur le terrain`,'#e9b93c'); const m=S.scorer; feteFin(m); m.f.face=m.d.joie; rit(m.f,1.6); mates.forEach((o,i)=>{ if(o!==m) i%2?rit(o.f,1.6):dire(o.f,1.6); }); } // la caméra passe devant les visages
    if(S.party>1) FETES[feteDe(S.scorer)]?.suite?.(S.scorer,dt);
    if(S.party===2&&S.t>FETE.tous){ S.party=3; const m=S.scorer, etroit=innerWidth<innerHeight; let rang=0; mates.forEach(o=>{ o.f.on=true; o.f.face=cri(o.d); dire(o.f,1.6); if(o===m) return; const r=++rang; o.x=m.x+(r%2?-1:1)*(r>2?etroit?1.5:2.15:etroit?.88:1.08); o.z=m.z+(r>2?1.15:.4); o.f.yaw=clamp((o.x-m.x)*.12,-.3,.3); o.f.play('joy',9,{stay:true,n:2,t:m.f.act?.t||0}); }); /* serrés comme sur une photo d'équipe */ if(S.shot.n) SHOTS[S.shot.n].apres?.(S.shot,0); /* le frère venu du banc prend une place, une seule */ confetti(m.x,3.6,m.z+.5,150); sfx.encore(); } // tout le monde saute ensemble
    if(S.t>(S.tab?TAB.fete:FETE.fin)){ S.party=0; S.tab?tabSuite(1):startLevel(S.level+1); } }
  if(S.phase==='saved'&&!S.lab){ const pied=S.refait&&S.shot.res==='save'?.5:0; if(pied&&S.t>1) degage(); if(S.t>1.25+pied) S.fadeTo=1; if(S.t>1.7+pied){ if(S.tab) tabSuite(0); else if(S.lives<=0) gameOver(); else { S.left=S.refait?R.waves:min(3,R.waves); if(S.refait&&S.surv) S.total=R.waves; /* la séquence « seul » avait son propre compte */ S.done=S.total-S.left; if(S.refait) reprend(); buildTrack(); kickoff(S.left); S.speed=R.speed*.7; setPhase('attack'); if(S.refait){ pop(`Niveau ${S.level}`,'nouvel essai','#e9b93c'); appelGeant(); } } S.fadeTo=0; } }
  S.fade=damp(S.fade,S.fadeTo,S.fadeTo?14:6,rt);

  // coéquipiers ; le porteur qui recule vers la caméra fait gagner du terrain
  // pendant le duel, les autres s'écartent, puis passent derrière l'objectif sans jamais le traverser
  let drift=0; const free=!['super','goal','saved'].includes(S.phase)&&(S.phase!=='intro'||S.ready)&&!enMega('assemble')&&!enMega('tir'); /* sous le bandeau du niveau, on ne change de place qu'une fois l'écran couvert */
  for(const m of mates){ if(m.depit){ survMarche(m,dt); continue; } const i=m.i, mine=i===S.carrier; if(m.hop>=0){ m.hop-=dt; if(m.hop<0) m.f.play('hop',.42); } m.off=damp(m.off,0,2.4,dt);
    if(free){ const ox=m.x, oz=m.z; if(m.down&&(S.phase==='lost'||S.phase==='faute')){ const k=1-exp(-5.5*dt); m.x+=(m.tx-m.x)*k; const e=(-.55-m.tz)*k; m.tz+=e; m.z+=S.speed*dt+e; m.f.yaw=damp(m.f.yaw,m.sens*.62,7,dt); } else { if(m.down){ m.down=0; m.f.face=m.d.face; m.f.yaw=0; m.f.act=null; m.z=6.5; m.x=laneX(i); } const D=S.duel; m.x=damp(m.x,(D?mine?D.x:D.x+(i-S.carrier)*S.gapX+sign(i-S.carrier)*3.2:S.mega?0:laneX(i))+m.off+(mine?0:sin(S.clock*1.3+i*2)*.16),mine?9:4,dt); m.z=damp(m.z,D&&!mine&&(D.pen||abs(m.x-me().x-1.35*D.side)>1.7)?7:slotZ(i)+(mine?0:sin(S.clock*.9+i)*.18),mine?3:2.1,dt); if(mine) drift=m.z-oz; }
      if(dt>0) m.f.lean=damp(m.f.lean,clamp(-(m.x-ox)/dt*.05,-.3,.3),9,dt); m.f.pace=S.speed; m.f.base=S.speed<1.2?'idle':'run'; }
    else { m.f.pace=S.speed; if(S.speed<1.2&&m.f.base==='run') m.f.base='idle'; } }
  const dz=S.speed*dt+(free&&S.phase!=='lost'?max(0,drift):0); S.scroll=(S.scroll+dz)%1200; S.mid+=dz; S.cz=damp(S.cz,me().z,8,dt);
  if(S.goalZ!==null) S.goalZ+=dz;

  // adversaires
  const cl=S.speed+4;
  for(const w of S.waves){ const r=w.r; if(!r||r.free||w.beaten) continue; if(S.demo){ accourt(w,r,dt); continue; } if(S.phase==='lost'){ if(!r.leave) r.z+=(S.speed-6)*dt; continue; } const tx=me().x+w.dir*(w.gl?.35+min(w.ttc,1.9)*4.6:.5+min(w.ttc,2.4)*1.9); /* le tacle glissé arrive en diagonale : on le voit venir */ r.x=damp(r.x,tx,7,dt); r.z=damp(r.z,S.cz-.35-cl*w.ttc,22,dt); r.f.pace=11; r.f.rage=1; r.f.yaw=damp(r.f.yaw,PI-w.dir*(w.ttc<.34?.62:.34),w.ttc<.34?14:6,dt); r.f.lean=w.hold?sin(S.clock*22)*.2:w.dir*-.1; r.alerte=w===w0&&(w.parti?2:w.ttc<=R.good); if(w.parti&&dt>0){ sillage(r); } if(w.ttc<(R.pluie?.34:.24)&&!w.hold&&r.f.act?.name!=='slide'){ r.f.play('slide',1.1,{stay:true}); dire(r.f,.4); puff(r.x,.04,r.z-.2,3,{s:.15,c:0xf6f3e0,v:1.4,l:.5}); } }
  for(const r of rivals){ if(r.free||r.tueur) continue; const f=r.f; if(r.leave){ if(r.file>0) r.file-=dt; else r.v=damp(r.v,0,S.demo?GLISSE.k:S.eau||S.neige?.9:1.6,dt); r.z+=dz+r.v*dt; if(r.px!==null) r.x=damp(r.x,r.px,6,dt); if(f.act?.name!=='slide') f.pace=4; }
    else if(r.lane!=null){ const m=mates[r.lane]; r.x=damp(r.x,m.x+(r.lane<S.carrier?1:-1)*.78,9,dt); r.z=damp(r.z,m.z+.5,8,dt); f.pace=S.speed; f.yaw=damp(f.yaw,r.z>m.z-2.5?0:PI,9,dt); }
    else if(r.guard!=null&&S.goalZ!==null&&f.act?.name!=='blown'){ r.x=damp(r.x,r.block?r.guard+sin(S.clock*1.25+r.ph)*1.7:r.guard,3,dt); if(!r.block&&S.phase==='box') r.x=damp(r.x,r.guard+sin(S.clock*.85+(r.ph||0))*1.1,3,dt); r.z=S.goalZ+r.gz; f.base='garde'; f.yaw=damp(f.yaw,PI+clamp(Math.atan2(S.ball.x-r.x,max(2,S.ball.z-r.z)),-.7,.7),6,dt); }
    if(r.z>(S.demo?16:S.camZ-1.3)||(r.leave&&r.z<-95)) { r.lane=null; r.guard=null; dropRival(r); } }
  if(S.goalZ!==null){ keeper.z=S.goalZ+.55+(S.kz||0); }

  ballTick(dt,dz);
  for(const m of renforts.length?[...mates,...renforts]:mates) if(m.f.on&&!m.f.esprit){ m.f.group.position.set(m.x,0,m.z); m.f.tick(dt*(m.f.lent||1)); if(S.speed>5&&m.f.base==='run'&&!m.f.act&&art()<.05) puff(m.x,.05,m.z+.25,2,{s:.055,k:2,c:0x6b9646,v:1.6,up:1.4,l:.4}); }
  for(const r of rivals) if(!r.free){ r.f.group.position.set(r.x,0,r.z); r.f.tick(dt); if(r.f.act?.name==='slide'&&r.f.act.t<.5&&(r.v>1||r.v<-2)) { puff(r.x,.03,r.z+.7,1,{s:.2,c:0xf6f3e0,v:1.4,up:.6}); puff(r.x,.05,r.z+.7,2,{s:.08,k:2,c:0x5d8a3c,v:3,up:1.3}); } }
  if(keeper.f.on){ keeper.f.group.position.set(keeper.x+(keeper.f.act?.gl||0),0,keeper.z); keeper.f.pace=6; keeper.f.tick(dt); const a=keeper.f.act; if(a?.name==='dive'&&a.sol&&a.t>a.sol&&!a.pose){ a.pose=1; puff(keeper.x+a.dir*.5,.05,keeper.z,5,{s:.16,c:0xf6f3e0,v:1.6,l:.5}); puff(keeper.x+a.dir*.4,.08,keeper.z,7,{s:.06,k:2,c:0x5d8a3c,v:2.6,up:1.4}); } if(S.ball.mode==='hands') enMain(dt); if(S.mega) megaAccroche(); }
  bitsTick(dt,dz); embruns.tick(dt,dz); eauTick(dt,dz,mouille()); trails.forEach(t=>t.age(dt,dz)); S.shake=max(0,S.shake-rt*1.6); S.jump=damp(S.jump,S.phase==='goal'?1:0,1.6,rt); S.punch=damp(S.punch||0,0,7,rt); shockT+=dt; shock.position.z+=dz;
}

const FREINE=.6, freineDefense=t=>{ if(t>0){ for(const k of S.waves) if(!k.beaten) k.ttc+=t; S.tail+=t; } }; // FREINE : part de sa vitesse que perd le défenseur suivant pendant une roulette
function attack(dt){ const R=S.R, b=S.ball; let w=head(); if(S.appel) return; // le géant est proposé : la défense attend la réponse
  if(w&&w.delay>0&&w.ttc<R.good+.25){ w.delay-=dt; w.hold=true; } else { for(const k of S.waves) k.ttc-=dt; S.tail-=dt; if(w) w.hold=false; }
  if(S.left>0&&S.tail+S.nextGap<=CFG.reveal){ const t=S.tail+S.nextGap; spawnWave(t,S.second); S.tail=t; S.left--; S.second=!S.second&&rnd()<R.pDouble; S.nextGap=S.second?max(.64,1.02-.04*S.level)*(R.pair??1):R.gap*(.93+rnd()*.14); }
  S.waves=S.waves.filter(k=>!k.beaten||(k.r&&!k.r.free&&k.r.leave)); w=head();
  if(!w){ if(S.left===0&&b.mode==='feet'&&!S.demo) openBox(); return; }
  if(!w.set&&w.ttc<=CFG.reveal+.05){ setMarks(w); repli(w); if(!S.demo&&w.marks.size) S.stat.minNotice=min(S.stat.minNotice,w.ttc); }
  if(w.gl&&!w.parti&&w.set&&b.mode==='feet'&&w.ttc<=R.glDe){ if(w.ttc<R.good+(body.on?.14:.22)) w.gl=false; else { w.parti=true; S.stat.gl=(S.stat.gl||0)+1; S.learn.saut=min(3,(S.learn.saut||0)+1); if(w.r){ w.r.f.play('slide',1.2,{stay:true}); dire(w.r.f,.6); } sfx.glisse(); } } // il se jette de loin : dès lors il arrive plus vite
  if(w.saute&&b.mode==='feet'&&w.ttc<=sautDes(w)){ w.saute=false; S.lock=0; doSaut(); return; }
  if(w.parti&&b.mode==='feet'){ const e=dt*(R.glK-1); for(const k of S.waves) k.ttc-=e; S.tail-=e; } // toute l'équipe adverse accélère avec lui : pas de temps mort derrière
  if(b.mode==='fly'){ let late=(b.suit?R.apresSaut:b.lob?R.apresLob??.5:.12)-w.ttc; if(b.suit||(b.lob&&R.apresLob)) late=min(late,dt*2.2); freineDefense(late); return; } // on laisse le temps de recevoir
  { const a=me().f.act; if(a?.name==='spin') freineDefense(min(R.apresSaut+max(0,a.d-a.t)-w.ttc,dt*FREINE)); } // la roulette laisse le même temps que le saut pour repartir : le suivant ralentit pendant le tour, sans jamais reculer
  if(w.ttc<=R.good&&w.set&&(S.feint>0&&!(S.surv&&w.gl)||w.parti&&!S.surv)&&closed(w)&&lobTo()===undefined){ S.stat.noExit++; const i=[...w.marks][0]; w.marks.delete(i); }
  if(w.ttc<=0&&b.mode==='feet'&&!S.demo) lose('Taclé !',w); }

function box(dt,rt){ const R=S.R, D=S.duel, m=me(); const garde=S.bonus?sign(S.bonus.x):0; let kt=clamp(m.x*.4,-1.5,1.5)*(garde?.5:1)+sin(S.clock*1.7)*.35+garde*CIBLE.garde, mv=(2.4+.25*S.level)*dt;
  if(D?.gk){ kt=.42*sin(S.clock*2.3)*sin(S.clock*.9+1); mv=1.7*dt; }
  if(D) D.age=(D.age||0)+rt; if(D&&S.faute){ assassin(dt,rt); if(S.phase!=='box') return; } if(D?.sortie) return sortieTick(dt,rt);
  if(!D){ if(-S.goalZ<=CFG.duel&&S.ball.mode==='feet') startDuel(); }
  else if(D.body){ D.t+=rt; const f=body.foot; S.aim=damp(S.aim,f?f.x:0,f?30:5,rt); S.aimY=damp(S.aimY,f?f.h:.35,f?30:5,rt); // le rond suit le pied
    if((D.kw-=rt)<=0){ D.ks*=-1; const u=rnd(), ici=garde===D.ks; D.kt=D.ks*(!garde?1.1+u*.9:ici?1.8+u*.5:.2+u*.8); D.kw=abs(D.kt-keeper.x)/R.kv+.35+rnd()*.5+(ici?.6:0); } if(!D.gk){ kt=D.kt; mv=R.kv*rt*(!D.ready?1:f?.1:.45); } if(!S.faute) charge(D,rt); if(S.phase!=='box') return; D.back=damp(D.back,body.g?.K.live?.back??0,18,rt); if(D.back>.08&&(D.ready||!(D.hold>.08))){ if(m.f.act?.name!=='elan') m.f.play('elan',1,{stay:true}); m.f.act.e=D.back; } else if(m.f.act?.name==='elan') m.f.act=null; /* le joueur arme sa frappe avec toi */ } // le gardien va d'un côté à l'autre : on tire du côté qu'il laisse libre
  else { D.cd-=rt; if(D.vise&&!D.step){ const V=D.vise; D.t+=rt; V.t+=rt; S.aim=V.x; S.aimY=V.y; if(!D.gk&&V.t>DOIGT.vu){ kt=clamp(V.x,-2.6,2.6); mv=min(1+.22*S.level,3.4)*DOIGT.suit*rt; } } /* le gardien suit le doigt qui hésite */ else if(!D.step){ D.t+=rt; S.aim=aimX(D.t); } else { D.u+=rt; S.aim=D.tx; S.aimY=aimYat(D.u); if(!D.gk){ kt=clamp(D.tx,-2.4,2.4); mv=(.55+.12*S.level)*rt; } } } // le gardien lit le côté choisi
  keeper.x+=clamp(kt-keeper.x,-mv,mv);
  if(-S.goalZ<CFG.shootTo){ S.shot={n:0,tx:m.x*.3,ty:.5,kx:keeper.x,dir:1,res:'save',goal:false,late:1}; S.kz=0; stopped('Trop tard !'); } }

function shotTick(dt,rt){ const s=S.shot, b=S.ball; if(s.geste) finGeste(s,rt); b.t+=dt; const k=min(s.end,clamp(b.t/s.d)); if(s.foot&&!s.dose&&k<.6&&s.res==='goal'&&body.g){ s.ty=max(s.ty,min(2.2,kickH(body.g.K.lift??0))); s.top=s.ty>1.65&&abs(s.tx)>2; } // le pied monte encore après le contact : le ballon aussi
  if((k>(sort_()?min(.3,s.end*.3):.3)||(S.duel?.gk&&b.t>0&&!s.geste))&&!s.dived) keeperDive(); if(s.dived) keeper.x=damp(keeper.x,s.kt,9,dt);
  const ez=S.goalZ+({goal:-.9,save:.7,wide:-2.5,over:-2.5}[s.res]??.12); if(b.t>=0){ b.x=lerp(b.fx,s.tx,k)+(s.res==='block'?0:sin(PI*k)*.5*s.dir); b.y=lerp(CFG.ball,s.ty,k)+sin(PI*k)*(s.arc??.55); b.z=lerp(b.fz,ez,k); trails[0].col.set(s.force?0xffb84d:0xffffff); trails[0].w=s.force?.27:.17; trails[0].add(b.x,b.y,b.z); if(!s.off){ s.off=1; sfx.tir(); if(s.force) sfx.boom(); sfx.fly(s.d); puff(b.fx,.03,b.fz,6,{s:.22,c:0xf6f3e0,v:2.2,up:.7,l:.6}); puff(b.fx,.1,b.fz,12,{s:.09,k:2,c:0x5d8a3c,v:3.6,up:1.4}); } }
  if(k>=s.end) s.goal?scored():s.res==='save'?stopped('Arrêt !',null,s.dose&&abs(s.tx)<2.3?'Frappe plus large':''):missed(); }

// entre les deux gants, un peu devant : le ballon arrêté ne quitte plus les mains
const MAIN=[14,16,5,7].map(()=>new THREE.Vector3());
function enMain(dt){ const f=keeper.f, b=S.ball, s=S.shot; f.group.updateMatrixWorld(true); const [g,d,h,l]=MAIN.map((v,i)=>v.setFromMatrixPosition(f.bones[[14,16,5,7][i]].matrixWorld)); g.add(d).multiplyScalar(.5); h.add(l).multiplyScalar(.5); g.sub(h); g.multiplyScalar(1+.11/max(.05,g.length())).add(h); g.z+=.07;
  const k=s.pris?1:.55; s.pris=S.t>.05; b.x=lerp(b.x,g.x,k); b.y=max(CFG.ball,lerp(b.y,g.y,k)); b.z=lerp(b.z,g.z,k); ballG.position.set(b.x,b.y,b.z); }

function ballTick(dt,dz){ const b=S.ball, m=me();
  if(b.mode==='feet'){ const c=sin(m.f.ph); b.x=damp(b.x,m.x+.13,26,dt); b.z=damp(b.z,m.z-.66-.16*c,26,dt); b.y=CFG.ball+(m.f.act?.name==='spin'?.05:0); ballM.rotation.x-=S.speed*dt/CFG.ball*.6; }
  else if(b.mode==='fly'){ b.t+=dt; const k=clamp(b.t/b.d), t=b.to, avec=b.suit===t&&t; if(!avec) b.fz+=dz; b.x=lerp(b.fx,t.x+.1,k); b.z=avec?lerp(b.fz,t.z-.66,k)-.34*sin(PI*k):lerp(b.fz,t.z-.6,k); /* saut avec le ballon : il avance avec le joueur, toujours devant ses jambes */ b.y=lerp(b.fy,CFG.ball,k)+sin(PI*k)*b.arc; if(b.el?.fx===b.fx&&b.el.to===t){ const e=b.t*exp(-b.t/INFLEX)*(1-k); b.x+=b.el.x*e; b.y+=b.el.y*e; b.z+=b.el.z*e; } ballM.rotation.x-=dt*26; trails[0].col.set(b.q===2?0xe9b93c:0xffffff); trails[0].w=b.q===2?.17:.1; if(S.t>.45) trails[0].add(b.x,b.y,b.z);
    if(k>=1){ if(S.phase==='lost'){ b.mode='stolen'; } else { b.mode='feet'; b.suit=null; trails[0].p.length=min(trails[0].p.length,5); puff(b.x,.05,b.z,3,{s:.055,k:2,c:0x6b9646,v:1.8}); } } }
  else if(b.mode==='stolen'){ const t=b.to; b.x=damp(b.x,t.x,18,dt); b.z=damp(b.z,t.z+.5,18,dt); }
  else if(b.mode==='loose'){ b.vy-=14*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt+dz*.4; if(b.y<CFG.ball){ b.y=CFG.ball; b.vy*=-.5; } b.vx*=1-dt; ballM.rotation.x-=dt*12; }
  else if(b.mode==='shot'||b.mode==='super') ballM.rotation.x-=dt*40;
  else if(b.mode==='net'&&filet.b){ filet.tick(dt); const f=filet.b; b.x=f.x; b.y=f.y+GOAL.h/2; b.z=S.goalZ-GOAL.d+f.z; ballM.rotation.x-=dt*(filet.trou?22:3); }
  else if(b.mode==='hands'){ const s=S.shot, a=keeper.f.act; if(a?.name==='dive') a.prise=1; else if(!s.held&&(s.late||S.t>.30)){ s.held=1; keeper.f.play('hold',1.4,{stay:true}); } } // les gants se sont refermés : le ballon les suit (enMain)
  const g=ballG.position; S.bo=damp(S.bo||0,b.mode==='feet'&&S.phase==='attack'?.15:0,9,dt); g.set(b.x+S.bo,b.y,b.z); if(S.phase!=='super'&&S.bg){ S.bg=0; ballM.scale.set(1,1,1); } }
