'use strict';
/* ============ 10 quater. Le mode Survivant ============
   Plus de vies : un ballon perdu, et celui qui l'a perdu quitte le terrain. Les autres resserrent les rangs et le niveau continue.
   S.surv existe seulement dans ce mode : sortis, les joueurs dehors dans l'ordre de leur sortie ; part, celui qui est en train de sortir.
   mates ne contient que ceux qui jouent (rangs() dans effectif.js). Avec cinq joueurs, tout se calcule comme dans le match normal.
   Un but fait revenir le premier sorti ; la cible bonus, un deuxième. Un joueur qui a son étoile la perd au lieu de sortir. Un tir raté ne fait sortir personne : on refait le niveau, et personne ne revient.
   Seul sur le terrain : phase 'solo', un geste par danger, de plus en plus vite, jusqu'au but. À la première faute, le match est fini.
   Pas de caméra ni de tacle assassin dans ce mode ; le géant seulement à cinq. */
const survCle=()=>S.surv?'survie':sk('best'), survNeuf=()=>{ joueurs.forEach(j=>{ j.sorti=false; survTenue(j,0); }); if(S.surv) S.surv={ sortis:[], part:null }; };
function survLance(){ if(!S.demo||S.eq||S.bal||S.tab||S.lab||body.on) return; S.surv={}; newGame(); }
$('survb').addEventListener('click',e=>{ if(e.pointerType) mode(e.pointerType==='touch'); audioInit(); view.focus({preventScroll:true}); survLance(); });
/* Moins on est, plus chaque défenseur pèse : la défense s'allège un peu à trois, davantage à deux. Premier réglage, à l'estime */
const ALLEGE={ 3:{ gap:1.10, double:.55, mur:.6, marque:.85 }, 2:{ gap:1.22, double:.25, mur:.35, marque:.7 } };
/* Un but fait revenir un joueur : à vitesse plafonnée, l'équipe resterait au complet pour toujours. Ici la difficulté monte plus vite, puis ce sont les terrains qui s'allongent :
   plus de défenseurs entre deux retours, donc plus de chances de perdre quelqu'un. Premier réglage, choisi sur quelques dizaines de parties simulées (outils/essais/survieparties.js). */
const SURV={ pente:1.6, vagues:2, long:36 };
const survRegles=R0=>{ if(!S.surv) return R0; const L=S.level, v=1+(L-1)*SURV.pente, a=ALLEGE[mates.length]; let l=Math.round(v); while(PLUIE(l)!==PLUIE(L)) l++; /* il pleut aux mêmes niveaux que dans le match normal */ const R={ ...levelRules(v), ...glisse(l,1), waves:min(SURV.long,Math.round(6+(L-1)*SURV.vagues)) }; return a?{ ...R, gap:R.gap*a.gap, pDouble:R.pDouble*a.double, pWall:R.pWall*a.mur, pBlock:R.pBlock*a.marque }:R; };
// à trois ou à deux, le lob n'a parfois personne au loin : on ne ferme tout que si un geste reste possible
const gesteLibre=w=>w.gl||(me().geste||0)<=max(0,w.ttc-S.R.good);

/* ---- sortir, revenir ---- */
// au bord du terrain, une tenue d'échauffement grise : on ne les prend pas pour quelqu'un à qui passer le ballon
const SURVETEMENT={ 1:0x8f97a5, 2:0x8f97a5, 3:0x59616f, 4:0x59616f, 5:0xbcc2cc };
const survTenue=(j,bord)=>{ if(!j.bord===!bord) return; j.bord=bord?1:0; j.f.pal=bord?Object.assign([...KIT(j.d.skin,j.d.hair)].map((c,i)=>SURVETEMENT[i]??c),{kit:[0,0,0,0]}):KIT(j.d.skin,j.d.hair); };
// début de niveau : ceux qui viennent de rentrer arrivent en courant depuis la touche
function survEntree(){ S.R=survRegles(rulesFor(S.level)); for(const j of S.surv.la||[]){ const m=mates.find(m=>m.j===j); if(m&&m.i!==S.carrier){ m.x+=(m.x<0?-1:1)*(camera.aspect<1?3.5:7); m.z-=1.5; } } S.surv.la=null; }
// intercepté : il n'est pas à terre, il s'en va vers la touche pendant que le jeu le dépasse
function survDepit(m){ m.depit=m.x<0?-1:1; m.f.face=m.d.chute; m.f.act=null; }
function survMarche(m,dt){ m.z+=S.speed*dt; m.x+=m.depit*2.6*dt; m.f.yaw=damp(m.f.yaw,-m.depit*1.5,6,dt); m.f.pace=3; m.f.base='run'; }
function survSort(){ const V=S.surv, m=V.part, c=mates.indexOf(m), mil=milieu(); V.part=null; if(c<0||mates.length<2) return; m.j.sorti=true; V.sortis.push(m.j); m.down=m.depit=0; m.f.act=null; m.f.yaw=0; m.f.on=false; mates.splice(c,1); PLACES.splice(PLACES.indexOf(m),1); PLACES.push(m); mates.forEach((o,i)=>o.i=i);
  S.carrier=clamp(c>mil?c-1:c,0,mates.length-1); S.last=null; S.R=survRegles(rulesFor(S.level)); jaugesNeuves(); note('sorti',{j:m.d.id,reste:mates.length,niv:S.level}); S.stat.sortis=(S.stat.sortis||0)+1; }
// ceux qui reviennent après un but ; s'il joue déjà le renfort d'une frappe, il reprendra sa place au niveau suivant
function survRentre(n){ const V=S.surv, l=V.sortis.splice(0,n); for(const j of l){ j.sorti=false; survTenue(j,0); if(renforts.some(r=>r.j===j)) continue; const i=mates.length, m=PLACES[i]; Object.assign(m,{ j, d:j.d, f:j.f, i, x:0, z:9, off:0, hop:-1, down:0, depit:0, geste:0 }); mates.push(m); } if(l.length){ jaugesNeuves(); S.stat.rentres=(S.stat.rentres||0)+l.length; } return l; }
const survNoms=l=>l.length>1?`${l[0].d.nom} et ${l[1].d.nom} reviennent !`:`${l[0].d.nom} revient !`;

/* ---- au bord du terrain ----
   Ceux qui sont sortis ne disparaissent pas : ils suivent l'action en courant le long de la touche, un de chaque côté, tournés vers le ballon. Ils s'effacent devant le but, les super tirs et la fête. */
function survBord(dt){ const V=S.surv, la=S.phase==='attack'||S.phase==='solo'&&S.solo?.etape==='course'||S.phase==='lost'||S.phase==='box'&&!S.duel, p=camera.aspect<1; V.sortis.forEach((j,i)=>{ const f=j.f; if(renforts.some(r=>r.j===j)){ survTenue(j,0); return; } if(!la){ if(j.bord) f.on=false; survTenue(j,0); return; }
    const c=i%2?-1:1, z=-(p?15:10)-(i>>1)*(p?2.6:3.2), hw=(camera.position.z-z)*Math.tan(camera.fov*PI/360)*camera.aspect, x=c*min(11.5,hw*(p&&mates.length>1?.6:.84)); /* debout, un coéquipier cacherait celui du bord */ if(!j.bord){ survTenue(j,1); j.bx=x+c*3; f.act=null; f.lean=0; f.big[0]=1; f.face=j.d.cri?cri(j.d):j.d.face; } j.bx=damp(j.bx,x,2.5,dt);
    f.on=true; f.base=S.speed<1.2?'idle':'run'; f.pace=S.speed; f.yaw=damp(f.yaw,c*.55,5,dt); f.group.position.set(j.bx,0,z+.25*sin(S.clock*.8+i*2)); if(art()<dt*.35) dire(f,.9); f.tick(dt); }); }

/* ---- seul contre tous ----
   Un danger à la fois, et pour chacun un geste, montré par une flèche au-dessus du défenseur : côté libre (roulette), bas (saut), haut (sombrero, par-dessus deux défenseurs).
   Comme avec le géant, le geste compte dès que la flèche est là : le joueur le retient et le fait au bon moment. Ce qui fait la difficulté, c'est le rythme, qui accélère jusqu'au but.
   Une première erreur de loin se rattrape, une fois par danger ; de près, ou la seconde, non. [au début, à la fin d'une montée de haut niveau], en secondes. */
const SOLO={ vu:[1.75,.9], ecart:[1.4,.74], min:6, max:14, pres:.55, entree:1.7, feu:{ cote:.34, glisse:.42, mur:.46 }, net:.36, vite:.25, neuf:{ cote:'srg', glisse:'srs', mur:'srm' } };
const soloDur=()=>{ const V=S.solo; return clamp(.55*V.fait/max(1,V.total-1)+.45*clamp((S.level-1)/14)); }, soloVitesse=()=>S.solo.etape==='entree'?S.R.speed*.5:S.R.speed*(1+SOLO.vite*soloDur());
const soloDanger=()=>S.solo.file.find(w=>!w.ok), soloNeuf=w=>!S.learn[SOLO.neuf[w.k]];
function soloEntre(){ const m=me(), n=clamp(S.total-S.done,SOLO.min,SOLO.max); clearWaves(); S.q.length=0; S.lock=0; S.combo=0; S.left=0; m.hop=-1; m.off=0; S.total=n; S.done=0; buildTrack(); S.solo={ etape:'entree', t:0, total:n, fait:0, reste:n, next:.4, file:[], chaine:0, k0:'', derT:0 }; S.stat.solo=(S.stat.solo||0)+1; note('solo',{j:m.d.id,niv:S.level,n}); setPhase('solo'); cutin({ name:'Seul contre tous !', glow:'#ff6a3a', bg:[0xf2b48a,0x5a1e2c] }); sfx.cutin(); }
function soloMenace(){ const V=S.solo, m=me(), q=soloDur(), h=rnd(), dir=rnd()<.5?-1:1; let k=h<.5?'cote':h<.76?'glisse':'mur'; if(k===V.k0&&k!=='cote') k='cote'; V.k0=k; const w={ k, dir, ttc:lerp(...SOLO.vu,q), ok:false, rs:[] }; for(let i=0;i<(k==='mur'?2:1);i++){ const r=takeRival(m.x,m.z-40); if(r){ r.rang=i; w.rs.push(r); } } V.file.push(w); V.reste--; V.next=lerp(...SOLO.ecart,q)*(.93+rnd()*.14); soloPlace(w,0); }
function soloPlace(w,dt){ const m=me(), t=max(0,w.ttc), cl=S.speed+4, p=camera.aspect<1; for(const r of w.rs){ if(r.free||r.leave) continue; const f=r.f, e=r.rang?1:-1; let x,z,y=PI; f.rage=1; f.pace=11;
    if(w.k==='cote'){ x=m.x+w.dir*(.5+min(t,2.4)*(p?1.25:2.1)); z=m.z-.35-t*cl*.8; y=PI-w.dir*(t<.34?.62:.34); if(t<.26&&f.act?.name!=='slide'){ f.play('slide',1.1,{stay:true}); dire(f,.4); } }
    else if(w.k==='glisse'){ x=m.x+w.dir*(.25+t*2.7); z=m.z-.6-t*cl; y=PI-w.dir*.34; if(t<1.1&&f.act?.name!=='slide'){ f.play('slide',1.2,{stay:true}); dire(f,.6); sfx.glisse(); } if(t<1.1&&dt>0) sillage(r); }
    else { x=m.x+e*(w.pret&&t<.5?lerp(1.15,.52,t/.5):.52); z=m.z-.9-t*cl; f.pace=8; }
    r.x=dt?damp(r.x,x,14,dt):x; r.z=dt?damp(r.z,z,26,dt):z; f.yaw=dt?damp(f.yaw,y,12,dt):y; } }

function soloGeste(a){ const V=S.solo; if(V.etape!=='course'||!['left','right','jump','super'].includes(a)) return; const w0=soloDanger(), w=w0?.pret?V.file.find(w=>!w.ok&&!w.pret):w0; if(!w||w.faux) return; const bon=BONGESTE[w.k](w);
  if(a===bon){ w.pret={ q:w.ttc<=SOLO.net?2:1 }; w.vert=0; if(w!==w0||w.ttc>SOLO.feu[w.k]) sfx.verrou(2); return; }
  if(w!==w0||a===V.der&&V.derT>0) return; // un geste répété pour le danger d'avant ne coûte rien
  if(soloNeuf(w)){ sfx.early(); pop('Mauvais geste','suis la flèche','#cfd8ff'); return; } V.chaine=0; sfx.early(); if(w.rate||w.ttc<=SOLO.pres){ w.faux=true; soloBouge(a,w); return; } w.rate=1; pop('Mauvais geste','','#cfd8ff'); }
function soloBouge(g,w){ const m=me(), b=S.ball; if(g==='left'||g==='right'){ m.f.play('spin',.48); m.off=(g==='left'?-1:1)*1.25; sfx.feint(); } else { const haut=g==='super', d=haut?.74:.66; m.f.play(haut?'hop':'saut',haut?.62:d,{h:haut?.5:.98}); Object.assign(b,{ mode:'fly', lob:false, suit:m, t:0, d, q:w.pret?.q||1, fx:b.x, fy:b.y, fz:b.z, to:m, arc:haut?2.5:.98 }); haut?sfx.lob():sfx.saut(); } puff(m.x,.05,m.z,7,{s:.07,k:2,c:0x5d8a3c,v:2.6,up:1.7}); }
function soloFait(w){ const V=S.solo, m=me(), g=BONGESTE[w.k](w), q=w.pret.q, n=SOLO.neuf[w.k]; w.ok=true; V.der=g; V.derT=.4; soloBouge(g,w); if(soloNeuf(w)){ S.learn[n]=1; retiens(); } V.fait++; V.chaine++; S.done++; pip(S.done-1,q); S.score+=(q===2?150:100)*(1+floor(V.chaine/3)); S.lines=.6; if(q===2){ sfx.perfect(V.chaine%10); S.punch=1; } else sfx.good(); if(V.chaine%4===0){ sfx.ole(); S.jump=1; }
  for(const r of w.rs) if(!r.free){ r.leave=true; r.v=4.5; r.px=w.k==='mur'?m.x+(r.rang?1.5:-1.5):m.x+w.dir*(w.k==='cote'?.7:.2); if(w.k!=='mur'&&r.f.act?.name!=='slide') r.f.play('slide',1.1,{stay:true}); if(w.k==='glisse') r.file=.4; }
  pop({ cote:'Roulette !', glisse:'Saut !', mur:'Sombrero !' }[w.k],V.chaine>1?`${V.chaine} de suite`:'',q===2?'#e9b93c':'#ffffff'); addPts(1); }
function soloTouche(w){ const V=S.solo, m=me(); w.ok=true; V.chaine=0;
  if(pretM(m)){ m.j.jauge=JAUGE.rendu; S.stat.sauves=(S.stat.sauves||0)+1; S.done++; V.fait++; S.shake=.7; sfx.tackle(); sfx.metal(); slow(.3,.3); puff(m.x,1.5,m.z,14,{s:.1,k:2,c:0xe9b93c,v:4,up:2.2,l:.8}); for(const r of w.rs) if(!r.free){ r.leave=true; r.v=-S.speed-3; r.px=m.x+w.dir*(1.8+r.rang); r.f.play('blown',.9,{dir:w.dir,stay:true}); } pop('Touché !',`${m.d.nom} perd son étoile, mais reste`,'#ff3b30',true); for(const k of V.file) if(!k.ok) k.ttc+=.5; V.next=max(V.next,.7); return; }
  for(const k of V.file) if(k!==w) k.rs.forEach(dropRival); S.lives=0; lose('Taclé !',{ r:w.rs[0], dir:w.dir, gl:w.k==='glisse', parti:w.k==='glisse' }); pop('Taclé !','plus personne sur le terrain','#ff3b30'); if(w.rs[1]) w.rs[1].leave=true; }
// la toute première fois de chaque geste, le temps s'arrête et attend ; ensuite, il ne ralentit qu'un peu dans les premiers niveaux
function soloTemps(){ const V=S.solo; if(V.etape==='entree') return V.t<.5?.35:.8; const w=soloDanger(); if(!w||w.pret||w.faux) return 1; if(soloNeuf(w)) return w.ttc<.14?0:w.ttc<.7?.4:1; return w.ttc<.5?lerp(.72,1,soloDur()):1; }
function soloTick(dt,rt){ const V=S.solo, b=S.ball; V.t+=rt; V.derT=max(0,V.derT-rt); if(V.etape==='entree'){ if(V.t>=SOLO.entree){ V.etape='course'; V.t=0; } return; }
  for(const w of V.file) if(!w.ok){ w.ttc-=dt; soloPlace(w,dt); } const p=soloDanger(); if(p?.pret&&p.ttc<=SOLO.feu[p.k]&&b.mode==='feet') soloFait(p); else if(p&&p.ttc<=0&&!(p.pret&&p.ttc>-.12)) return soloTouche(p); V.file=V.file.filter(w=>!w.ok);
  if(V.reste>0&&(V.next-=dt)<=0&&!(soloDanger()&&soloNeuf(soloDanger()))) soloMenace(); if(!V.reste&&!V.file.length&&b.mode==='feet'){ S.solo=null; openBox(); } }
function survTick(dt,rt){ survBord(dt); if(S.phase==='attack'&&mates.length===1&&S.ball.mode==='feet') soloEntre(); if(S.phase==='solo') soloTick(dt,rt); }
const soloHint=()=>{ const w=soloDanger(); return w&&!w.pret&&soloNeuf(w)?['b',touch()?'Glisse dans le sens de la flèche !':`${key({left:'←',right:'→',jump:'↓',super:'↑'}[BONGESTE[w.k](w)])} Suis la flèche !`]:null; };
function soloCadre(m,T,tp,tl){ if(S.solo.etape==='entree'){ const k=clamp(S.solo.t/SOLO.entree); tp.set(m.x-1.2+.5*k,.9,m.z-(3.6-.5*k)*T); tl.set(m.x,1.25,m.z); if(k>.86){ S.cam.cut=true; } else return { fov:46, roll:-.06, rate:60 }; } tp.set(m.x*.9,T>1?2.5:2.3,m.z+cam.D*(T>1?.74:.95)); tl.set(m.x*.9,T>1?1.5:1.3,m.z-9); return { fov:cam.base, roll:0, rate:6 }; }

/* les flèches : le danger du moment en grand, le suivant en petit ; une coche quand le geste est retenu */
const soloTex=(a,col)=>canvasTex(160,160,c=>{ c.translate(80,80); c.lineJoin=c.lineCap='round'; c.beginPath(); c.arc(0,0,68,0,7); c.fillStyle=col; c.fill(); c.lineWidth=18; c.strokeStyle='#0b1230'; c.stroke(); c.lineWidth=8; c.strokeStyle='#fff'; c.stroke(); if(a===null){ c.beginPath(); c.moveTo(-32,2); c.lineTo(-8,28); c.lineTo(34,-24); c.lineWidth=26; c.strokeStyle='#0b1230'; c.stroke(); c.lineWidth=15; c.strokeStyle='#fff'; c.stroke(); return; } c.rotate(a); const p=new Path2D('M0 -46L40 -4H17V42H-17V-4H-40Z'); c.lineWidth=14; c.strokeStyle='#0b1230'; c.stroke(p); c.fillStyle='#fff'; c.fill(p); });
const soloMap={}, soloCarte=(g,ok)=>soloMap[ok?'ok':g]??=ok?soloTex(null,'#3f8f5a'):soloTex({left:-PI/2,right:PI/2,jump:PI,super:0}[g],{left:'#2f6fb0',right:'#2f6fb0',jump:'#d9542e',super:'#8a4bb0'}[g]);
const soloSigne=[0,1].map(i=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true, map:soloCarte('super') })); s.renderOrder=22-i; s.visible=false; scene.add(s); return s; });
function soloSignes(rt){ const l=S.phase==='solo'&&S.solo?.etape==='course'?S.solo.file.filter(w=>!w.ok):[]; soloSigne.forEach((s,i)=>{ const w=l[i], r=w?.rs[0]; s.visible=!!r; if(!r) return; const c=camera.position, d=max(2,c.z-r.z), vu=d*Math.tan(camera.fov*PI/360), hw=vu*camera.aspect, k=vu*(camera.aspect<1?.30:.34)*(i?.55:1)*(w.pret?.8:1)*(w.faux?.01:1); w.vert=min(1,(w.vert||0)+rt*6); const e=k*(1+.45*sin(PI*w.vert)*(1-w.vert)), x0=w.k==='mur'?(r.x+(w.rs[1]?.x??r.x))/2:r.x; s.material.map=soloCarte(BONGESTE[w.k](w),!!w.pret); s.material.opacity=i?.8:1; s.scale.set(e,e,1); s.position.set(clamp(x0,c.x-hw+k*.55,c.x+hw-k*.55),(w.k==='glisse'?1.1:2.0)+k*.55-dip(x0,r.z),r.z); }); }
// le robot des essais : il lui faut un temps pour lire la flèche, et il se trompe parfois
function soloRobot(){ const V=S.solo, w=V.file.find(w=>!w.ok&&!w.pret); if(!w||w.faux||S.ball.mode!=='feet'&&!V.file[0]?.pret) return; w.lit??=S.clock+(S.lire??.55)*(.75+.5*rnd()); if(S.clock<w.lit) return; const bon=BONGESTE[w.k](w); if(rnd()<(S.trompe??.05)){ w.lit=S.clock+.3; return ['left','right','jump','super'].filter(g=>g!==bon)[floor(rnd()*3)]; } w.lit=S.clock+9; return bon; }
