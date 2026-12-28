'use strict';
/* ============ 10 bis. Le Méga-Foufoot ============
   Quand les cinq étoiles brillent, les cinq joueurs s'assemblent en un footballeur géant, seul contre toute l'équipe adverse jusqu'au but.
   Une seule phase, 'mega', et son état dans S.mega : etape vaut assemble, course, but, tir ou disloque. Rien du match normal (vagues, passes, vies, jauges) ne passe par ici.
   L'énergie, ce sont les étoiles elles-mêmes : un tacle en éteint une, celle de la tête en dernier ; le méga-tir coûte la dernière touchée, ou celle de la tête ; les autres restent à leurs joueurs.
   Quand chacun des cinq a allumé son étoile (j.brille), même à des moments différents, il est débloqué pour une fois (S.deblo) : perdre une étoile, ou la dépenser en super tir, n'enlève rien ; il suffit d'en avoir une allumée pour l'appeler.
   Un niveau à refaire reprend les étoiles qu'on y avait allumées, marques comprises ; débloqué, il le reste.
   Tant qu'il reste une étoile, il peut revenir au niveau suivant (S.retour = ce niveau-là), abîmé : les membres sans étoile sont éteints. C'est au joueur de choisir, sinon il garde ses étoiles.
   À zéro, le géant se disloque et les cinq reprennent le match là où il en était, sans perdre de vie.
   Un geste par danger : côté libre (roulette), bas (saut), haut (séisme). Toucher ou Espace fait la roulette du bon côté, pour moitié moins de points.
   Le geste compte dès qu'on voit le danger : fait tôt, le géant le retient (w.pret, une coche, son armure brille), le temps file, et il l'exécute au bon moment (MEGA.feu). L'attendre rapporte plus, c'est un choix.
   De loin, se tromper ne coûte rien. Une fois le danger tout près (MEGA.fen), un premier mauvais geste casse seulement la série ; le second ne se rattrape pas.
   Pas à la caméra pour l'instant. */
const MEGA={ taille:2.6, lent:.5, fen:.72, net:.30, ts:.34, vite:1.7, feu:{ cote:.44, glisse:.50, mur:.66 }, ecart:1.5, vu:2.1, large:3.4, but:33, auto:2.2, mult:4,
  /* la caméra de course, [recul, hauteur, hauteur visée, distance visée, angle] : assez haute pour lire le danger par-dessus lui. Debout, puis couché */ haut:[9.4,9.5,2.4,8.5,57], bas:[8.4,8.7,1.1,9,55] };
const MEGATIR={ name:'Méga-tir', glow:'#ffd34a', bg:[0xf6e2a0,0x23408f] };
const BONGESTE={ cote:w=>w.dir<0?'right':'left', glisse:()=>'jump', mur:()=>'super' }, SAIT={ cote:'mgc', glisse:'mgg', mur:'mgm' }; // SAIT : ce que le joueur a déjà appris à faire
const megaPret=()=>!S.demo&&!S.lab&&!S.tab&&!S.eq&&!S.mega&&!body.on&&S.phase==='attack'&&S.done<S.total*LOIN&&(mates.every(pretM)||(S.deblo||revient())&&mates.some(pretM));
const oublieEtoiles=()=>joueurs.forEach(j=>j.brille=0);
function debloque(){ if(S.deblo||S.mega||S.demo||S.lab||S.tab||S.eq||body.on) return; for(const m of mates) if(pretM(m)) m.j.brille=1; if(!mates.every(m=>m.j.brille)) return; S.deblo=1; note('deblo',{niv:S.level}); S.dit=.7; } // l'annonce laisse d'abord lire « Super tir prêt »
function annonce(rt){ if(!S.dit||S.phase!=='attack'&&S.phase!=='box'||S.duel||(S.dit-=rt)>0) return; S.dit=0; pop('Méga-Foufoot débloqué !',megaPret()?touch()?'Touche le bouton doré':'Touche X':'Il t\'attend au prochain niveau','#ffd34a'); sfx.star(); }
const revient=()=>S.retour===S.level; // il a marqué au niveau d'avant
const enMega=e=>S.phase==='mega'&&S.mega.etape===e, menace=()=>S.mega.file.find(w=>!w.ok);

/* ---- entrer, sortir ---- */
function megaLance(){ if(!megaPret()||S.ball.mode!=='feet') return; const m=me(), R=S.R; clearWaves(); finFaute(); Object.assign(S,{ bonus:null, feint:0, lock:0, combo:0, last:null, lobs:0 }); m.hop=-1; m.off=0; S.deblo=S.dit=0; oublieEtoiles(); S.learn.mega=(S.learn.mega||0)+1; S.stat.mega=(S.stat.mega||0)+1;
  S.mega={ etape:'assemble', court:revient(), t:0, c:S.carrier, avant:[S.done,S.total], reste:clamp(Math.round(R.waves*.7*(1-S.done/S.total)),4,11), next:1.1, file:[], chaine:0, belle:0, touches:0, lock:0, k0:'', f:geant(m) };
  { const [bg,jg,jd,bd]=mates.filter(o=>o!==m); S.mega.membres=[[jg,-1,0],[jd,1,0],[bg,-1,1],[bd,1,1]].map(([o,sd,haut],p)=>({o,sd,haut,p})); armure.met(S.mega.f,S.mega.membres.map(q=>q.o.j),m.d.num); for(const q of S.mega.membres) if(!pretM(q.o)) armure.pieces[q.p].u.uVie.value=0; } // de gauche à droite : bras, jambe, jambe, bras
  S.total=S.mega.reste; S.done=0; buildTrack(); S.left=0; note('mega',{niv:S.level,retour:+S.mega.court}); setPhase('mega'); sfx.star(); }
// on rend les vrais joueurs, à n'importe quel moment
function finMega(){ const M=S.mega; if(!M) return; M.f.on=false; M.f.act=null; for(const m of mates) m.f=m.j.f; megaTitre(false); fils.forEach(q=>q.p.length=0); ballG.visible=true; ballM.scale.setScalar(1); goalG.position.y=0; goalG.rotation.set(0,0,0); S.mega=null; }
const geants={};
// le contour du corps d'origine s'efface avec lui ; ailleurs, le même trait que les autres, ramené à sa taille
const encreTete=inkBody.clone(); encreTete.customProgramCacheKey=()=>'encreTete'; encreTete.onBeforeCompile=s=>{ inkBody.onBeforeCompile(s); s.uniforms.uTrait={ get value(){ return TRAIT.value/MEGA.taille*1.15; } }; s.vertexShader='flat varying float vS_;varying float vY_;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS_=aSlot; vY_=position.y;'); s.fragmentShader='flat varying float vS_;varying float vY_;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nif((vS_<5.5||vS_>6.5&&vS_<10.5)&&vY_<1.47) discard;'); };
function geant(m){ const j=m.j; let f=geants[j.d.id]; if(!f){ f=geants[j.d.id]=new Fighter({style:j.d.style,pal:KIT(j.d.skin,j.d.hair),num:j.d.num,face:j.d.face,size:MEGA.taille/(j.d.style==='carre'?.97:1)}); f.u.uMega.value=1; f.ink.material=encreTete; f.epaule=1.56; f.bones[8].position.x=-.126; f.bones[11].position.x=.126; f.bones[2].scale.setScalar(.84); f.geant=MEGA.taille; f.lent=MEGA.lent; tous.push(f); } f.face=j.d.face; f.act=null; f.base='run'; f.yaw=0; f.lean=0; return f; }
/* ---- l'assemblage : l'appel des cinq, l'envol, puis chaque pièce s'accroche ; le titre tombe sur « FouFoot ! », deux secondes et des poussières après le début du refrain ----
   Les cinq se placent face à nous ; de pose() à la chute, le vrai décor laisse la place au fond dessiné des super tirs. */
const ASM={ saut:.80, ciel:1.45, un:.40, tete:3.45, titre:4.10, chute:5.05, sol:5.45, fin:6.05, ordre:[4,0,1,2,3] }, VIENT=[[-3,-5,2],[3,-5,2],[-8,1,-1],[8,1,-1],[0,8,3]], FILS=[0xffd34a,0x8fd0ff,0xffffff,0xff9a6a,0xc8f09a], fils=[];
const PART=[[-6,6,1],[6,5,2],[-9,8,-1],[9,9,1],[0,10,4],[2,13,-2]]; // où part chaque pièce quand il se disloque
const pieceA=p=>ASM.ciel+.12+ASM.un*ASM.ordre.indexOf(p);
function megaAppel(){ const M=S.mega; S.speed=0; S.ball.mode='held'; ballG.visible=false; if(!fils.length) for(const c of FILS){ const t=new Trail(22); t.col.set(c); t.w=.34; fils.push(t); trails.push(t); } let k=0; const haut=camera.aspect<1; for(const o of mates){ const e=k++-2; o.x=e*(haut?.66:1.02); o.z=abs(e)*(haut?.52:.28); o.off=0; o.f.on=true; o.f.yaw=0; o.f.lean=0; o.f.base='idle'; o.f.face=o.d.face; o.f.play('pose',1,{stay:true,n:3,net:1}); } S.cam.cut=true; }
function megaAssemble(rt){ const M=S.mega, A=ASM, m=me(), f=M.f; let t0=M.t; if(M.court&&t0<A.ciel&&t0+rt>=A.ciel){ megaRetombe(); M.t=t0=A.chute-rt/2; } const t=M.t+=rt, passe=q=>t0<q&&t>=q;
  if(t0===0) megaAppel(); if(passe(.34)) for(const o of mates){ o.f.play('pose',1,{stay:true,n:1}); o.f.face=cri(o.d); dire(o.f,.6); } if(passe(.38)){ sfx.star(); sfx.roar(2); S.jump=1.2; }
  if(passe(A.saut)){ sfx.swoop(); sfx.fly(1); S.shake=.6; for(const o of mates){ o.f.on=false; puff(o.x,.1,o.z,7,{s:.26,c:0xfff6dc,v:3.4,up:1.4,l:.6}); puff(o.x,1,o.z,8,{s:.09,k:2,c:0xe9b93c,v:3,up:4,l:.7}); } FX.uF.value.set(1,1,1,calm?0:.7); }
  if(t>=A.saut&&t<A.ciel) mates.forEach((o,i)=>{ const k=(t-A.saut)/(A.ciel-A.saut), a=i*1.257+k*5, r=lerp(abs(o.x),1.5,min(1,k*2)); fils[i].add(lerp(o.x,cos(a)*r,min(1,k*2)),1+26*k*k,lerp(o.z,sin(a)*r,min(1,k*2))); });
  if(passe(A.ciel)){ m.f=f; f.on=true; f.mesh.visible=f.ink.visible=false; m.x=m.z=0; m.off=0; f.base='idle'; f.alt=0; f.play('pose',1,{stay:true,n:4,net:1}); for(const p of armure.pieces) p.voir(false); M.fond=MEGATIR.bg; M.motif=0; fils.forEach(q=>q.p.length=0); S.cam.cut=true; }
  if(!M.court) for(let p=0;p<5;p++){ const a=pieceA(p), q=armure.pieces[p], u=q.u, k=(t-a+.20)/.20; if(t>=a-.20&&t<A.tete){ if(!q.mesh.visible){ q.voir(true); S.cam.cut=true; M.vue=p; } const e=k<1?(1-k*k)*1.35:0; u.uVol.value.set(...VIENT[p]).multiplyScalar(e); } if(passe(a)){ M.motif=1; S.shake=.55; S.punch=1; u.uFl.value=1; sfx.verrou(p); const o=M.membres.find(z=>z.p===p); if(o) pop(o.o.d.nom,armure.NOMS[p],'#ffffff'); for(let i=0;i<7;i++) puff(m.x+(art()-.5)*2,(p<2?1:3)+art()*1.2,-.9,1,{s:.12,k:2,c:i%2?0xffffff:0xffd34a,v:5,up:2,l:.4}); } u.uFl.value=max(0,u.uFl.value-rt*5); }
  if(passe(A.tete)){ f.mesh.visible=f.ink.visible=true; armure.pieces[5].voir(true); f.face=m.d.joie; M.vue=5; S.cam.cut=true; FX.uF.value.set(1,1,1,calm?0:.9); sfx.verrou(5); S.punch=1; } if(passe(A.tete+.34)){ f.face=cri(m.d); }
  if(passe(A.titre)){ M.vue=6; f.play('heros',1,{stay:true,net:1}); S.cam.cut=true; megaTitre(true); sfx.boom(); sfx.roar(3); S.shake=1; }
  if(passe(A.chute)){ M.fond=null; M.vue=7; f.alt=9; f.play('leap',2,{stay:true,net:1}); S.cam.cut=true; megaTitre(false); hiss(.5,.6,'bandpass',2600,300,1.4); }
  if(t>=A.chute){ const k=clamp((t-A.chute)/(A.sol-A.chute)); f.alt=9*(1-k*k); } if(passe(A.sol)){ f.alt=0; f.play('pose_sol',.7,{stay:true}); S.shake=1.6; S.jump=1.6; sfx.boom(); sfx.verrou(4); shock.position.set(0,.06,0); shockT=0; for(let i=0;i<20;i++){ const a=i/20*2*PI; puff(cos(a)*1.5,.1,sin(a)*1.2,1,{s:.42,c:0xf6f3e0,vx:cos(a)*6,vz:sin(a)*4,v:.8,up:1,l:.9}); puff(cos(a),.1,sin(a),1,{s:.18,k:3,c:0x5a4630,v:3,up:5,l:1}); } }
  if(t>=A.fin) megaEntre(); }
// il revient : pas de nouvel assemblage pièce par pièce, il retombe du ciel tel qu'on l'a laissé
function megaRetombe(){ const M=S.mega, m=me(), f=M.f; m.f=f; f.on=f.mesh.visible=f.ink.visible=true; m.x=m.z=0; m.off=0; f.base='idle'; f.face=cri(m.d); for(const p of armure.pieces){ p.voir(true); p.u.uVol.value.set(0,0,0); p.u.uFl.value=0; } fils.forEach(q=>q.p.length=0); FX.uF.value.set(1,1,1,calm?0:.6); }
function megaTitre(v){ const e=$('megat'); e.classList.remove('go'); e.hidden=!v; if(v){ void e.offsetWidth; e.classList.add('go'); } }
function megaEntre(){ const M=S.mega, m=me(); megaTitre(false); mates.forEach(o=>o.f.on=false); m.f=M.f; m.f.on=m.f.mesh.visible=m.f.ink.visible=true; m.f.face=m.d.face; m.f.act=null; m.f.base='run'; m.f.alt=0; for(const p of armure.pieces){ p.voir(true); p.u.uVol.value.set(0,0,0); p.u.uFl.value=0; } fils.forEach(q=>q.p.length=0); M.fond=null; ballG.visible=true; S.speed=S.R.speed*.6; S.ball.x=.3; S.ball.y=3; S.ball.z=-2; m.x=0; m.z=0; M.etape='course'; M.t=0; ballM.scale.setScalar(MEGA.taille*.92); S.cam.cut=true; }

/* ---- les dangers ---- */
const aApprendre=()=>['cote','glisse','mur'].find(k=>!S.learn[SAIT[k]]); // tant qu'il reste un geste à découvrir, les dangers viennent un par un
function megaMenace(){ const M=S.mega, m=me(), tuto=aApprendre(), h=rnd(), dir=rnd()<.5?-1:1; let k=tuto??(h<.4?'cote':h<.7?'glisse':'mur'); if(k===M.k0&&!tuto&&rnd()<.6) k={cote:'mur',glisse:'cote',mur:'glisse'}[k]; M.k0=k;
  const w={ k, dir, ttc:MEGA.vu, ok:false, rs:[] }, n=k==='mur'?3:k==='cote'?2:1; for(let i=0;i<n;i++){ const r=takeRival(m.x,m.z-40); if(r){ r.rang=i; w.rs.push(r); } } M.file.push(w); M.reste--; M.next=max(1.08,MEGA.ecart-.04*S.level)*(.92+rnd()*.16); megaPlace(w,0); }
function megaPlace(w,dt){ const m=me(), t=max(0,w.ttc), cl=S.speed+4, L=MEGA.taille; for(const r of w.rs){ if(r.free||r.leave) continue; const f=r.f, i=r.rang; f.rage=1; f.pace=11; let x,z,y=PI;
    if(w.k==='cote'){ const p=camera.aspect<1; x=m.x+w.dir*(L*.34+t*(p?1.9:5.2)+i*1.1); z=m.z-.35-t*cl*(p?.7:.42)-i*.75; /* l'écran debout est étroit : ils arrivent plus de face, pour qu'on les voie venir */ y=PI-w.dir*(t<.4?1.15:.72); if(t<.26&&f.act?.name!=='slide'){ f.play('slide',1.1,{stay:true}); dire(f,.4); } }
    else if(w.k==='glisse'){ x=m.x+w.dir*(.25+t*3.7); z=m.z-.7-t*cl; y=PI-w.dir*.34; if(t<1.35&&f.act?.name!=='slide'){ f.play('slide',1.2,{stay:true}); dire(f,.6); sfx.glisse(); } if(t<1.35&&dt>0) sillage(r); }
    else { x=m.x+(i-1)*1.5; z=m.z-(w.ok?2.4:1.5)-t*cl; f.pace=6; }
    r.x=dt?damp(r.x,x,14,dt):x; r.z=dt?damp(r.z,z,26,dt):z; f.yaw=dt?damp(f.yaw,y,12,dt):y; const h=menace(); r.alerte=w===h?(w.pret?3:t<=MEGA.fen?2:1):h?.pret&&w===S.mega.file.find(q=>!q.ok&&q!==h)?(w.pret?5:4):false; } } // 4 et 5 : le danger d'après, dont on peut déjà choisir le geste

/* ---- les gestes ---- */
function megaGeste(a){ const M=S.mega, m=me(), f=m.f, D=1/MEGA.lent; if(M.etape==='assemble'){ if(M.t>.5&&S.learn.mega>1){ megaEntre(); sfx.verrou(5); S.shake=.8; } return; } if(M.etape==='but'){ if(M.pret&&M.att>.15) megaTir(); return; } if(M.etape!=='course'||a==='loin') return;
  const w0=menace(); if(!w0||w0.faux) return; const w=w0.pret?M.file.find(w=>!w.ok&&!w.pret):w0; if(!w) return; // le premier est réglé : le geste vaut pour le suivant, s'il est déjà en vue
  const bon=BONGESTE[w.k](w), auto=a==='act', g=auto?(w.k==='cote'?bon:w.dir<0?'right':'left'):a, neuf=!S.learn[SAIT[w.k]];
  if(g!==bon){ if(w!==w0||M.lock>0||(g===M.der&&M.derT>0)) return; const compte=!auto&&!neuf&&w.ttc<=MEGA.fen; if(compte&&w.rate){ megaBouge(g,w,false); w.faux=true; return; } // un geste répété pour le danger d'avant ne coûte rien
    if(compte){ w.rate=1; M.chaine=0; } /* de loin, se tromper ne coûte rien */ M.lock=.15; w.aide=true; sfx.early(); pop('Mauvais geste','','#cfd8ff'); return; } // la première fois, ou un glissé trop court : le jeu attend le bon
  w.pret={ g, auto, neuf, q:auto?1:w.ttc<=MEGA.net?2:1 }; if(w===w0&&w.ttc<=MEGA.feu[w.k]) megaFait(w); else { sfx.verrou(2); M.recu=.35; } }
// le geste retenu part : tout de suite s'il est temps, sinon quand le danger est à portée
function megaFait(w){ const M=S.mega, { g, auto, neuf, q }=w.pret; M.der=g; M.derT=.45; megaBouge(g,w,true);
  w.ok=true; S.learn[SAIT[w.k]]=min(9,(S.learn[SAIT[w.k]]||0)+1); if(neuf) retiens(); S.done++; pip(S.done-1,q); M.chaine++; M.belle=max(M.belle,M.chaine); S.score+=(auto?50:q===2?150:100)*M.chaine; S.lines=.7;
  if(q===2){ sfx.perfect(M.chaine%10); S.punch=1; } else sfx.good(); if(M.chaine%5===0) sfx.ole(); S.jump=max(S.jump,.8);
  pop({cote:'Méga-roulette !',glisse:'Méga-saut !',mur:'Séisme !'}[w.k],M.chaine>1?`${M.chaine} de suite`:'',q===2?'#e9b93c':'#ffffff'); megaPasse(w); }
function megaBouge(g,w,ok){ const M=S.mega, m=me(), f=m.f, D=1/MEGA.lent, L=MEGA.taille;
  if(g==='left'||g==='right'){ f.play('spin',.5); m.off=(g==='left'?-1:1)*MEGA.large; sfx.feint(); puff(m.x,.05,m.z,9,{s:.2,c:0xf6f3e0,v:3,up:.8,l:.6}); }
  else if(g==='jump'){ f.play('saut',.46,{h:.98}); M.vol={t:0,d:.92}; sfx.saut(); puff(m.x,.05,m.z,12,{s:.26,c:0xf6f3e0,v:3.6,up:1,l:.7}); }
  else { f.play('seisme',.27); M.choc={ t:0, w:ok?w:null }; } }
// ce que deviennent les défenseurs évités ; ceux du mur s'envolent quand le pied touche le sol
function megaPasse(w){ const m=me(); for(const r of w.rs){ if(r.free) continue; r.alerte=false; if(w.k==='cote'){ r.leave=true; r.v=1.5; r.px=m.x+w.dir*.3-r.rang*.5*w.dir; if(r.f.act?.name!=='slide') r.f.play('slide',1.1,{stay:true}); } else if(w.k==='glisse'){ r.leave=true; r.v=6; r.px=m.x+w.dir*.1; r.file=.9; } } }
const ecarte=(r,w)=>me().x+(r.rang===1?w.dir*2.5:(r.rang-1)*3.5); // un défenseur projeté passe à côté du géant, jamais à travers
function megaChoc(w){ const m=me(); S.shake=1.1; S.jump=1.2; sfx.boom(); shock.position.set(m.x+.4,.06,m.z-1.2); shockT=0; for(let i=0;i<14;i++){ const a=i/14*2*PI; puff(m.x+.4+cos(a)*1.6,.05,m.z-1.2+sin(a)*1.3,1,{s:.34,c:0xf6f3e0,vx:cos(a)*4,vz:sin(a)*3,v:.8,up:1,l:.7}); puff(m.x+.4+cos(a)*1.1,.1,m.z-1.2+sin(a),1,{s:.16,k:3,c:0x5a4630,v:2.4,up:5,l:.9}); }
  if(w) for(const r of w.rs) if(!r.free&&!r.leave){ r.alerte=false; r.leave=true; r.v=-S.speed-1-r.rang; r.px=ecarte(r,w); r.f.play('blown',1.25+.12*r.rang,{dir:r.rang===1?1:r.rang-1,stay:true}); dire(r.f,1); } }

/* ---- touché ---- */
function megaTouche(w){ const M=S.mega, m=me(), L=M.membres.filter(q=>pretM(q.o)), n=q=>(q.sd===w.dir?0:2)+q.haut, v=L.sort((a,b)=>n(a)-n(b))[0], o=v?.o??m; if(v) v.eteint=.5; w.ok=true; // d'abord la jambe du côté du tacle, la tête en dernier
  o.j.jauge=JAUGE.rendu; M.touches++; M.chaine=0; S.done++; S.stat.megat=(S.stat.megat||0)+1; note('megat',{k:w.k,faux:+!!w.faux}); S.learn[SAIT[w.k]]=min(1,S.learn[SAIT[w.k]]||0); // la consigne de ce geste revient jusqu'à la prochaine réussite
 
  S.shake=.9; sfx.tackle(); sfx.metal(); sfx.groan(); slow(.3,.3); m.f.play('choc',.5,{dir:w.dir}); puff(m.x+w.dir*.5,1.2,m.z-.5,14,{s:.12,k:2,c:0xe9b93c,v:5,up:2.6,l:.8}); puff(m.x,.1,m.z-.4,8,{s:.28,c:0xf6f3e0,v:3,l:.6});
  for(const r of w.rs) if(!r.free&&!r.leave){ r.alerte=false; r.leave=true; r.v=-S.speed-(w.k==='glisse'?7:3); r.px=w.k==='mur'?ecarte(r,w):m.x+w.dir*(2.8+r.rang*.7); r.f.play('blown',.9,{dir:w.dir,stay:true}); }
  pop('Touché !',`${o.d.nom} perd son étoile`,'#ff3b30',true); for(const k of M.file) if(!k.ok) k.ttc+=.55; M.next=max(M.next,.8); if(!mates.some(pretM)){ M.etape='disloque'; M.t=0; M.file.forEach(k=>k.rs.forEach(r=>{ if(!r.leave) dropRival(r); })); } }
// plus d'énergie : les cinq joueurs jaillissent, et le match reprend à la même hauteur
function megaDisloque(){ const M=S.mega, m=me(), x=m.x, [fait,total]=M.avant, part=S.total?S.done/S.total:0; puff(x,2.2,m.z,26,{s:.3,c:0xfff6dc,v:6,up:2,l:.7}); puff(x,2,m.z,20,{s:.12,k:2,c:0xe9b93c,v:6,up:3,l:.9}); sfx.boom(); S.shake=1; FX.uF.value.set(1,1,1,calm?0:.8);
  finMega(); clearWaves(); S.total=total; S.done=min(total-1,Math.round(fait+(total-fait)*part)); S.left=total-S.done; buildTrack(); lineUp(); mates.forEach(o=>{ o.x=x+(laneX(o.i)-x)*.15; o.z*=.3; o.f.play('hop',.7,{h:1.3}); }); Object.assign(S,{ second:false, nextGap:S.R.gap, tail:CFG.reveal-S.R.gap+.9 }); Object.assign(S.ball,{ mode:'fly', lob:false, suit:null, t:0, d:.7, q:0, fx:x, fy:1.6, fz:S.ball.z, to:me(), arc:1.6 }); setPhase('attack'); S.cam.cut=true; pop('Disloqué !','les cinq reprennent le match','#ffffff',true); }

/* ---- le but ---- */
function megaTir(){ const M=S.mega, m=me(); M.etape='tir'; M.t=0; M.st=0; (pretM(m)?m:mates.find(pretM)).j.jauge=0; S.stat.megab=(S.stat.megab||0)+1; S.shot={ n:0, mega:true, tx:.2, ty:1.3, kx:keeper.x, dir:1, res:'goal', goal:true, g:null, top:false, dived:false }; cutin(MEGATIR); sfx.cutin(); }
function megaTirTick(dt,rt){ const M=S.mega, m=me(), b=S.ball, f=m.f, L=MEGA.taille; M.t+=rt;
  if(M.st===0&&M.t>.35&&!M.pose){ M.pose=true; S.goalZ=-54; m.x=0; m.z=0; m.off=0; f.lean=0; f.yaw=0; f.face=effort(m.d); f.act=null; keeper.x=0; keeper.f.act=null; for(const r of rivals) if(!r.free&&!S.guards.includes(r)) dropRival(r); S.guards.forEach((r,i)=>{ r.x=r.guard=[-1.5,1.7,.1][i]; r.gz=[30,20,11][i]; r.vu=false; }); b.x=.35; b.y=CFG.ball*L; b.z=-2.6; S.cam.cut=true; }
  if(M.st===0&&M.t>=1.15){ M.st=1; M.t=0; f.play('windup',.8/MEGA.lent,{stay:true}); hiss(.8,.45,'bandpass',160,2000,2); S.cam.cut=true; }
  if(M.st===1){ f.act.e=clamp(M.t/.85); if(art()<.5) puff((art()-.5)*5,.05,b.z+(art()-.5)*3,1,{s:.10,k:3,c:0x1d2350,up:3,g:-.15,v:.8,l:.7}); if(M.t>=.85){ M.st=2; M.t=0; f.play('volee',1,{stay:true}); S.cam.cut=true; } }
  if(M.st===2){ f.act.e=M.t<.2?.42*M.t/.2:.42+.5*(M.t-.2)/.35; if(M.t>=.2&&!M.touche){ M.touche=true; sfx.boom(); sfx.tir(); S.shake=1.4; shockT=0; shock.position.set(b.x,.06,b.z); FX.uF.value.set(1,1,1,calm?0:.9); for(let i=0;i<16;i++) puff(b.x+(art()-.5)*2,.1,b.z,1,{s:.4,c:0xfff3dc,v:5,up:1.4,l:.8}); puff(b.x,.2,b.z,16,{s:.18,k:3,c:0x5a4630,v:5,up:4,l:.9}); }
    if(M.t>=.55){ M.st=3; M.t=0; M.z0=b.z; sfx.fly(1.1); sfx.roar(1.6); S.cam.cut=true; } }
  if(M.st===3){ const k=clamp(M.t/1.15); b.x=lerp(.35,.1,k); b.y=lerp(CFG.ball*L,1.25,k)+sin(PI*k)*1.1; b.z=lerp(M.z0,S.goalZ-.6,k); trails[0].col.set(0xffd34a); trails[0].w=.55; trails[0].add(b.x,b.y,b.z); ballM.rotation.x-=dt*30; M.k=k; if(art()<.7) puff(b.x,.05,b.z+.8,2,{s:.3,c:0xf6f3e0,v:3,up:.8,l:.6});
    for(const r of S.guards) if(!r.free&&!r.vu&&b.z<r.z+2){ r.vu=true; r.guard=null; r.leave=true; r.v=-9; r.px=r.x+sign(r.x-b.x||1)*6; r.f.play('blown',1.4,{dir:r.x>b.x?-1:1,stay:true}); dire(r.f,1); }
    if(k>.93&&!M.gard){ M.gard=true; keeper.f.play('blown',1.1,{dir:-1,stay:true}); } if(k>=1){ M.etape='envol'; M.t=0; scored(); } } }
// le but s'arrache et part avec le ballon, au-dessus des tribunes
function megaEnvol(dt){ const M=S.mega, u=S.t, b=S.ball; if(!M||M.etape!=='envol') return; const e=u*u; b.mode='geant'; goalG.position.y=min(60,2.2*u+15*e); M.recul=11*u+26*e; goalG.rotation.set(-1.5*u-1.1*e,.35*u,.25*u); b.x=.1; b.y=goalG.position.y+1.2; b.z=S.goalZ-M.recul-.5; keeper.x=damp(keeper.x,2.6,2.5,dt); if(u<.12) puff(b.x,.2,S.goalZ,6,{s:.4,c:0xf6f3e0,v:5,up:2,l:.8});
  if(u>.95&&!M.pret2){ M.pret2=true; const m=me(); m.f.face=cri(m.d); m.f.play('heros',9,{stay:true,net:1}); S.cam.cut=true; } }

/* ---- un pas ---- */
const megaVitesse=()=>{ const M=S.mega; return M.etape==='course'?S.R.speed:M.etape==='but'?S.R.speed*.8:M.etape==='tir'?(M.st<2?3.5:0):M.etape==='disloque'?3:0; };
function megaTemps(){ const M=S.mega; if(M.etape==='but') return M.pret?.12:1; if(M.etape!=='course') return 1; const w=menace(); if(w?.pret) return MEGA.vite; if(!w||w.faux||w.ttc>MEGA.fen) return 1; return !S.learn[SAIT[w.k]]&&w.ttc<.12?0:clamp(MEGA.ts+.02*(S.level-5),MEGA.ts,.6); }
function megaTick(dt,rt){ const M=S.mega, m=me(), b=S.ball, L=MEGA.taille; M.lock=max(0,M.lock-rt); M.derT=max(0,(M.derT||0)-rt);
  if(M.etape==='assemble') return megaAssemble(rt);
  if(M.etape==='tir') return megaTirTick(dt,rt);
  M.t+=dt; { const c=sin(m.f.ph), v=M.vol; let h=0; if(v){ v.t+=dt; const k=v.t/v.d; if(k>=1){ M.vol=null; S.shake=.7; sfx.boom(); puff(m.x,.05,m.z,14,{s:.3,c:0xf6f3e0,v:4,up:.8,l:.7}); shock.position.set(m.x,.06,m.z); shockT=0; } else h=sin(PI*k)*2.3; } b.mode='geant'; b.x=damp(b.x,m.x+.34,22,dt); b.z=damp(b.z,m.z-.62*L-.42*c,22,dt); b.y=damp(b.y,CFG.ball*L*.92+h,30,dt); ballM.rotation.x-=S.speed*dt/(CFG.ball*L); }
  if(M.recu>0){ M.recu-=rt; const v=(calm?.12:.4)*clamp(M.recu/.35); for(const q of armure.pieces) q.u.uFl.value=v; }
  for(const q of M.membres) if(q.eteint!==undefined&&q.eteint>-1){ q.eteint-=dt; const u=armure.pieces[q.p].u, on=q.eteint>0&&floor(q.eteint*18)%2; u.uVie.value=on?1:0; u.uFl.value=on?.6:0; }
  if(M.choc){ M.choc.t+=dt; if(M.choc.t>.36){ const w=M.choc.w; M.choc=null; megaChoc(w); } }
  for(const w of M.file){ if(!w.ok) w.ttc-=dt; if(!w.ok||(w.k==='mur'&&w.rs.some(r=>!r.leave))) { if(w.ok) w.ttc-=dt; megaPlace(w,dt); } } M.file=M.file.filter(w=>!w.ok||w.rs.some(r=>!r.free&&!r.leave));
  if(M.etape==='disloque'){ if(m.f.act?.name!=='chute2'&&M.t>.12) m.f.play('chute2',.8,{stay:true}); const e=max(0,M.t-.62); armure.pieces.forEach((q,p)=>{ const [x,y,z]=PART[p], u=q.u; u.uVol.value.set(x*e,y*e-7*e*e,z*e); u.uVie.value=floor(M.t*16)%2?.35:0; if(e>0&&art()<.5) puff(m.x+x*e,1.6+y*e,m.z+z*e,1,{s:.10,k:2,c:p%2?0xffffff:0xe9b93c,v:2,up:1,l:.5}); }); if(e>0&&!M.eclat){ M.eclat=true; m.f.mesh.visible=m.f.ink.visible=false; sfx.boom(); sfx.metal(); S.shake=1.1; FX.uF.value.set(1,1,1,calm?0:.7); puff(m.x,2.2,m.z,20,{s:.34,c:0xfff6dc,v:6,up:2,l:.7}); } if(M.t>1.05) megaDisloque(); return; }
  if(M.etape==='course'){ const p=menace(); if(p?.pret&&p.ttc<=MEGA.feu[p.k]&&(!M.vol||p.ttc<=.42)) megaFait(p); /* il finit d'abord son saut */ if(M.reste>0&&(M.next-=dt)<=0&&!(aApprendre()&&menace())) megaMenace(); const w=menace(); if(w&&w.ttc<=0) return megaTouche(w);
    if(!w&&!M.reste&&!M.choc&&!M.vol&&!M.file.length){ M.etape='but'; M.t=0; S.goalZ=-68; keeper.x=0; keeper.f.act=null; keeper.f.on=true; S.guards=gardes(max(2,S.R.wall)); } }
  if(M.etape==='but'){ keeper.x=damp(keeper.x,.9*sin(S.clock*2),3,dt); if(!M.pret&&-S.goalZ<=MEGA.but){ M.pret=true; M.att=0; sfx.swoop(); dire(keeper.f,1.2); } if(M.pret&&(M.att+=rt)>MEGA.auto) megaTir(); } }

/* ---- les poses du géant ---- */
ACTS.seisme=(T,k)=>{ const h=ease(clamp(k/.55)), s=ease(clamp((k-.70)/.16)), r=ease(clamp((k-.90)/.10)); mix(T,h*(1-s),{0:1.0,4:-.05,7:.12,10:.1,13:-1.5,14:.7,16:1.5,17:.7,18:.05,20:-.12,22:1.95,24:-1.9,25:-.2}); if(s>0) mix(T,s*(1-r),{0:-1,4:-.12,7:-.46,10:.3,12:.4,13:-1.1,14:.6,15:.4,16:1.1,17:.6,18:-.1,20:-.5,22:.85,24:-.75,25:.1}); };
ACTS.heros=(T,k,a)=>{ T.fill(0); T[0]=-1; mix(T,1,{4:.06,5:.22,7:.06+.03*sin(a.t*6),8:-.18,10:.10,11:-.12,12:-.30,13:-.66,14:1.60,26:-1.05,15:-.25,16:2.35,17:.05,18:.20,19:-.34,20:-.12,22:-.10,23:.34,24:-.10}); }; // un poing sur la hanche, l'autre au ciel
ACTS.pose_sol=(T,k,a)=>{ const r=ease(clamp((k-.55)/.45)); T.fill(0); T[0]=-1; mix(T,1-r*.8,{4:-.15,7:-.62,10:.52,12:.5,13:-1.15,14:.5,15:.9,16:.5,17:.4,18:1.05,19:-.35,20:-1.75,21:.5,22:.55,23:.4,24:-1.35,25:.4}); }; // réception : genoux pliés, puis il se redresse
ACTS.choc=(T,k,a)=>{ const h=sin(PI*clamp(k)); mix(T,h,{3:-.34*a.dir,7:-.4,8:.4*a.dir,10:.3,13:-1.7,14:.4,16:1.7,17:.4,18:.5,20:-.9,22:.2,24:-.9}); };
ACTS.chute2=(T,k)=>{ const h=ease(clamp(k*1.6)); T.fill(0); T[0]=lerp(.93,.52,h); mix(T,h,{4:.05,7:-.55,10:.7,12:.5,13:-.35,14:.5,15:.5,16:.35,17:.5,18:-.1,19:-.2,20:-1.5,21:-.6,22:-.1,23:.2,24:-1.5,25:-.6}); T[3]=.05*sin(k*60)*(1-k); };

/* ---- ce qu'on dit au joueur : les deux premières fois, et après chaque tacle reçu, le geste ; ensuite, à lui de lire le danger ---- */
function megaHint(){ const M=S.mega, t=touch(); if(M.etape==='but') return M.pret?['b',t?'Touche l\'écran : méga-tir !':`${key('Espace')} Méga-tir !`]:null; if(M.etape!=='course') return null; const h=menace(), w=h?.pret?M.file.find(q=>!q.ok&&!q.pret):h; if(!w||w.faux||(!w.aide&&(S.learn[SAIT[w.k]]||0)>=2)) return null;
  if(w.k==='cote'){ const g=BONGESTE.cote(w)==='left'; return ['b',t?(g?'Glisse à gauche : roulette !':'Glisse à droite : roulette !'):`${key(g?'←':'→')} Roulette !`]; }
  if(w.k==='glisse') return ['b',t?'Glisse vers le bas : saute !':`${key('↓')} Saute !`];
  return ['b',t?'Glisse vers le haut : séisme !':`${key('↑')} Séisme !`]; }
// le géant laisse sa place aux cinq joueurs, juste avant que la caméra passe devant les visages
function megaSepare(){ const m=me(); finMega(); if(mates.some(pretM)) S.retour=S.level+1; m.x=0; m.z=0; puff(0,1.6,-.2,18,{s:.3,c:0xfff6dc,v:5,up:1.6,l:.6}); puff(0,1.6,-.2,16,{s:.1,k:2,c:0xe9b93c,v:5,up:2.6,l:.8}); FX.uF.value.set(1,1,1,calm?0:.8); }

/* ---- la caméra ---- */
function megaCadre(m,T,tp,tl){ const M=S.mega, L=MEGA.taille, b=S.ball, g=S.goalZ??0; if(S.phase==='goal'&&S.party) return null;
  if(M.etape==='assemble'){ const t=M.t, A=ASM, V={ 4:[[-2.3,3.9,-4.3],[0,3.2,0],50,-.10], 0:[[-2.4,.7,-3.6],[-.35,1.25,0],52,.12], 1:[[2.5,.5,-3.3],[T>1?.15:.35,1.3,0],52,-.12], 2:[[-3.7,2.7,-2.5],[-.55,3.2,0],50,.14], 3:[[3.7,3.0,-2.1],[.55,3.2,0],50,-.14] }[M.vue];
    if(t<A.ciel){ const k=ease(seg(t,A.saut,A.ciel)); tp.set(-.5+.5*seg(t,0,A.saut),lerp(.75,1.3,k),-(camera.aspect<1?8.6:5.1)-1.5*k); tl.set(0,lerp(1.22,13,k),0); return { fov:lerp(50,64,k), roll:-.05*(1-k), rate:60 }; }
    if(M.vue===5){ const k=seg(t,A.tete,A.titre); tp.set(.55-.35*k,3.95,-(3.0-.7*k)*(T>1?1.25:1)); tl.set(0,4.12,0); return { fov:42, roll:.05, rate:60 }; }
    if(M.vue===6){ const k=seg(t,A.titre,A.chute); tp.set(-1.5+.5*k,.55,-(6.7-.7*k)*T); tl.set(0,T>1?2.5:2.75,0); return { fov:52, roll:-.06, rate:60 }; }
    if(M.vue===7){ tp.set(2.7,.7,-(7.6*T)); tl.set(0,lerp(6,2.4,ease(seg(t,A.chute,A.sol))),0); return { fov:58, roll:.06, rate:60 }; }
    const v=V??[[-2.3,3.9,-4.3],[0,3.2,0],50,0], e=T>1?1.3:1; tp.set(v[0][0]*e,v[0][1],v[0][2]*e); tl.set(...v[1]); return { fov:v[2], roll:v[3], rate:60 }; }
  if(M.etape==='course'||M.etape==='but'){ if(M.pret){ tp.set(m.x*.75+2.6,1.7,m.z+(T>1?11.2:7.9)); tl.set(m.x*.68,2.4,m.z-6); return { fov:T>1?54:52, roll:0, rate:5 }; } // face au but, elle redescend derrière lui : il redevient immense
    const [z,y,ly,lz,fov]=T>1?MEGA.haut:MEGA.bas, h=M.f.hy>1.05?(M.f.hy-1.05)*L*.2:0; tp.set(m.x*.75,y+h*2.4,m.z+z); tl.set(m.x*.68,ly+h*.6,m.z-lz); return { fov, roll:0, rate:5 }; } // quand il saute, elle monte plus haut que lui : le danger suivant reste en vue
  if(M.etape==='disloque'){ tp.set(m.x+3.2,1.3,m.z-8.5*T); tl.set(m.x,2.2,m.z); return { fov:50, roll:-.05, rate:60 }; }
  if(M.etape==='tir'){ if(!M.pose) return { fov:cam.f, roll:0, rate:0 };
    if(M.st<=1){ const k=clamp(M.t/.85); tp.set((-3.6+.5*k)*T,.5,-6.6*T+1); tl.set(.2,2.5,-.2); return { fov:58, roll:-.12, rate:60 }; }
    if(M.st===2){ tp.set(b.x+3.1*T,.8,b.z-1.2); tl.set(b.x-.3,1.5,b.z+1.6); return { fov:60, roll:.1, rate:60 }; }
    const k=M.k||0; tp.set(b.x+1.8,lerp(1.2,2.6,k),b.z+6.5*T); tl.set(b.x*.6,1.6,b.z-8); return { fov:58, roll:.05*sin(k*8), rate:30 }; }
  if(M.etape==='envol'){ if(S.t<=.95){ tp.set(1.6,1.5,S.goalZ+13*T); tl.set(.4,lerp(2,16,ease(clamp(S.t/.9))),S.goalZ-6); return { fov:56, roll:-.04, rate:30 }; } const k=S.t-.95; tp.set(m.x-3.2+.5*k,.6+.12*k,m.z-(7.6-.3*k)*T); tl.set(m.x,2.9,m.z); return { fov:54, roll:-.05, rate:60 }; }
  return null; }
