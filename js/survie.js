'use strict';
/* ============ 10 quater. Le mode Survivant ============
   Plus de vies : un ballon perdu, et celui qui l'a perdu quitte le terrain. Les autres resserrent les rangs et le niveau continue.
   S.surv existe seulement dans ce mode : sortis, les joueurs dehors dans l'ordre de leur sortie ; part, celui qui est en train de sortir.
   mates ne contient que ceux qui jouent (rangs() dans effectif.js). Avec cinq joueurs, tout se calcule comme dans le match normal.
   Un but fait revenir le premier sorti ; la cible bonus, un deuxième. Un joueur qui a son étoile la perd au lieu de sortir. Un tir raté ne fait sortir personne : on refait le niveau, et personne ne revient.
   Seul sur le terrain : phase 'solo', un geste par danger, de plus en plus vite, jusqu'au but. À la première faute, le match est fini.
   Pas de caméra ni de tacle assassin dans ce mode ; le géant seulement à cinq. */
const survCle=()=>S.surv?'survie':sk('best'), survNeuf=()=>{ joueurs.forEach(j=>j.sorti=false); if(S.surv) S.surv={ sortis:[], part:null }; };
function survLance(){ if(!S.demo||S.eq||S.bal||S.tab||S.lab||body.on) return; S.surv={}; newGame(); }
$('survb').addEventListener('click',e=>{ if(e.pointerType) mode(e.pointerType==='touch'); audioInit(); view.focus({preventScroll:true}); survLance(); });
/* Un but fait revenir un joueur : si la difficulté plafonnait comme dans le match normal, une bonne équipe resterait au complet pour toujours. Elle monte donc plus vite, et plafonne bien plus tard (vers le niveau 28) :
   pente, les niveaux comptent double ou presque ; vagues et long, des terrains plus longs ; après le niveau apres, à chaque niveau, les défenseurs se resserrent (serre), courent plus vite (vite) et laissent moins de marge (marge), jusqu'aux limites [plancher]. */
const SURV={ pente:1.6, vagues:2, long:30, apres:8, serre:[.022,.66], vite:[.35,31], marge:[.012,.8] };
/* En infériorité numérique, il y a moins de choix, donc moins à réfléchir : la défense en profite, elle se resserre et ferme plus souvent les passes, ce qui oblige à feinter */
const SURNOMBRE={ 4:{ gap:.94, double:1.05, mur:1.3 }, 3:{ gap:.86, double:1.1, mur:1.9 }, 2:{ gap:.78, double:1.1, mur:2.6 } };
const survRegles=R0=>{ if(!S.surv) return R0; const L=S.level, v=1+(L-1)*SURV.pente, x=max(0,L-SURV.apres), a=SURNOMBRE[mates.length]||{ gap:1, double:1, mur:1 }; let l=Math.round(v); while(PLUIE(l)!==PLUIE(L)) l++; /* il pleut aux mêmes niveaux que dans le match normal */
  const R={ ...levelRules(v), ...glisse(l,1), waves:min(SURV.long,Math.round(6+(L-1)*SURV.vagues)) }, k=max(SURV.marge[1],1-SURV.marge[0]*x); return { ...R, gap:R.gap*max(SURV.serre[1],1-SURV.serre[0]*x)*a.gap, speed:min(R.speed+SURV.vite[0]*x,SURV.vite[1]), good:R.good*k, perfect:R.perfect*k, pDouble:R.pDouble*a.double, pWall:R.pWall*a.mur }; };
// à trois ou à deux, le lob n'a parfois personne au loin : on ne ferme tout que si un geste reste possible
const gesteLibre=w=>{ const b=S.ball, vol=b.mode==='feet'?0:max(0,(b.d||0)-(b.t||0)); return w.gl&&w.ttc-vol>=S.R.good+.25||(me().geste||0)<=max(0,w.ttc-S.R.good); }; // un glissé n'offre le saut que si le ballon arrive à temps : trop tard, le défenseur y renonce

/* ---- sortir, revenir ---- */
// début de niveau : ceux qui viennent de rentrer arrivent en courant depuis la touche
function survEntree(){ S.R=survRegles(rulesFor(S.level)); for(const j of S.surv.la||[]){ const m=mates.find(m=>m.j===j); if(m&&m.i!==S.carrier){ m.x+=(m.x<0?-1:1)*(camera.aspect<1?3.5:7); m.z-=1.5; } } S.surv.la=null; }
// intercepté : il n'est pas à terre, il s'en va vers la touche pendant que le jeu le dépasse
function survDepit(m){ m.depit=m.x<0?-1:1; m.f.face=m.d.chute; m.f.act=null; }
function survMarche(m,dt){ m.z+=S.speed*dt; m.x+=m.depit*2.6*dt; m.f.yaw=damp(m.f.yaw,-m.depit*1.5,6,dt); m.f.pace=3; m.f.base='run'; }
function survSort(){ const V=S.surv, m=V.part, c=mates.indexOf(m), mil=milieu(); V.part=null; if(c<0||mates.length<2) return; m.j.sorti=true; V.sortis.push(m.j); m.down=m.depit=0; m.f.act=null; m.f.yaw=0; m.f.on=false; mates.splice(c,1); PLACES.splice(PLACES.indexOf(m),1); PLACES.push(m); mates.forEach((o,i)=>o.i=i);
  S.carrier=clamp(c>mil?c-1:c,0,mates.length-1); S.last=null; S.R=survRegles(rulesFor(S.level)); jaugesNeuves(); note('sorti',{j:m.d.id,reste:mates.length,niv:S.level}); S.stat.sortis=(S.stat.sortis||0)+1; }
// ceux qui reviennent après un but ; s'il joue déjà le renfort d'une frappe, il reprendra sa place au niveau suivant
function survRentre(n){ const V=S.surv, l=V.sortis.splice(0,n); for(const j of l){ j.sorti=false; if(renforts.some(r=>r.j===j)) continue; const i=mates.length, m=PLACES[i]; Object.assign(m,{ j, d:j.d, f:j.f, i, x:0, z:9, off:0, hop:-1, down:0, depit:0, geste:0 }); mates.push(m); } if(l.length){ jaugesNeuves(); S.stat.rentres=(S.stat.rentres||0)+l.length; } return l; }
const survNoms=l=>l.length>1?`${l[0].d.nom} et ${l[1].d.nom} reviennent !`:`${l[0].d.nom} revient !`;

/* ---- seul contre tous ----
   Un danger à la fois, et pour chacun un geste, montré par une flèche au-dessus du défenseur : côté libre (roulette), bas (saut), haut (sombrero, par-dessus deux défenseurs).
   Comme avec le géant, le geste compte dès que la flèche est là : le joueur le retient et le fait au bon moment. Ce qui fait la difficulté, c'est le rythme, qui accélère jusqu'au but.
   Une première erreur de loin se rattrape, une fois par danger ; de près, ou la seconde, non.
   On le vit par les yeux du joueur. La première fois d'un match, les flèches apprennent à lire les défenseurs ; dès la deuxième (nu), plus de flèches : c'est leur attitude qui dit le geste,
   et une seule erreur est pardonnée pour toute la course : le temps ralentit, et la flèche de ce danger se montre (aide). Celui qui arrive de côté : roulette de l'autre côté ; celui qui glisse : saut ; les deux qui barrent la route : sombrero. [au début, à la fin d'une montée de haut niveau], en secondes. */
const SOLO={ vu:[1.75,.9], ecart:[1.4,.74], min:6, max:14, pres:.55, entree:1.7, feu:{ cote:.34, glisse:.42, mur:.46 }, net:.36, vite:.25, neuf:{ cote:'srg', glisse:'srs', mur:'srm' }, nu:2, pov:!calm, but:[{ y:2.1, recul:1.7, fov:63, course:11.5, bas:11.5 },{ y:2.1, recul:3, fov:45, course:15, bas:7.5 }] };
const soloDur=()=>{ const V=S.solo; return clamp(.55*V.fait/max(1,V.total-1)+.45*clamp((S.level-1)/14)); }, soloVitesse=()=>S.solo.etape==='entree'?S.R.speed*.5:S.R.speed*(1+SOLO.vite*soloDur());
const soloDanger=()=>S.solo.file.find(w=>!w.ok), soloNeuf=w=>!S.learn[SOLO.neuf[w.k]];
function soloEntre(){ const m=me(), n=clamp(S.total-S.done,SOLO.min,SOLO.max); clearWaves(); S.q.length=0; S.lock=0; S.combo=0; S.left=0; m.hop=-1; m.off=0; S.total=n; S.done=0; buildTrack(); S.surv.solos=(S.surv.solos||0)+1; const nu=S.surv.solos>=SOLO.nu&&Object.values(SOLO.neuf).every(k=>S.learn[k]); S.solo={ nu, pardon:1, etape:'entree', t:0, total:n, fait:0, reste:n, next:.4, file:[], chaine:0, derT:0 }; S.stat.solo=(S.stat.solo||0)+1; note('solo',{j:m.d.id,niv:S.level,n,nu:+nu}); setPhase('solo'); cutin({ name:'Seul contre tous !', glow:'#ff6a3a', bg:[0xf2b48a,0x5a1e2c] }); sfx.cutin(); if(nu) pop('Plus de flèches','lis leurs gestes','#ffb27a',true); }
function soloMenace(){ const V=S.solo, m=me(), q=soloDur(), dir=rnd()<.5?-1:1; if(!V.sac?.length){ const s=!V.sac?['cote','glisse','mur']:['cote','cote','glisse','mur',rnd()<.5?'cote':rnd()<.5?'glisse':'mur']; for(let i=s.length-1;i>0;i--){ const j=floor(rnd()*(i+1)); [s[i],s[j]]=[s[j],s[i]]; } V.sac=s; } const k=V.sac.pop(); /* on pioche dans un sac : les trois dangers sortent dès le début, aucun ne manque jamais longtemps */ const w={ k, dir, ttc:lerp(...SOLO.vu,q), ok:false, rs:[] }; for(let i=0;i<(k==='mur'?2:1);i++){ const r=takeRival(m.x,m.z-40); if(r){ r.rang=i; w.rs.push(r); } } V.file.push(w); V.reste--; V.next=lerp(...SOLO.ecart,q)*(.93+rnd()*.14); soloPlace(w,0); }
function soloPlace(w,dt){ const m=me(), t=max(0,w.ttc), cl=(S.speed+4)*(SOLO.pov?.52:1), p=camera.aspect<1; /* par ses yeux, ils partent de moins loin : il faut pouvoir lire leur attitude dès qu'ils apparaissent */ for(const r of w.rs){ if(r.free||r.leave) continue; const f=r.f, e=r.rang?1:-1; let x,z,y=PI; f.rage=1; f.pace=11;
    if(w.k==='cote'){ x=m.x+w.dir*(.5+min(t,2.4)*(p?1.9:3.1)); z=m.z-.35-t*cl*.8; y=PI-w.dir*(t<.34?.62:.5); if(t<.26&&f.act?.name!=='slide'){ f.play('slide',1.1,{stay:true}); dire(f,.4); } }
    else if(w.k==='glisse'){ x=m.x+w.dir*(.25+t*.4); z=m.z-.6-t*cl; y=PI-w.dir*.16; if(f.act?.name!=='slide'){ f.play('slide',1.2,{stay:true}); dire(f,.6); sfx.glisse(); } if(dt>0) sillage(r); }
    else { x=m.x+e*(w.pret&&t<.5?lerp(1.15,.52,t/.5):.52); z=m.z-.9-t*cl; f.pace=8; }
    r.x=dt?damp(r.x,x,14,dt):x; r.z=dt?damp(r.z,z,26,dt):z; f.yaw=dt?damp(f.yaw,y,12,dt):y; } }

function soloGeste(a){ const V=S.solo; if(V.etape!=='course'||!['left','right','jump','super'].includes(a)) return; const w0=soloDanger(), w=w0?.pret?V.file.find(w=>!w.ok&&!w.pret):w0; if(!w||w.faux) return; const bon=BONGESTE[w.k](w);
  if(a===bon){ w.pret={ q:w.ttc<=SOLO.net?2:1 }; w.vert=0; if(w!==w0||w.ttc>SOLO.feu[w.k]) sfx.verrou(2); return; }
  if(w!==w0||a===V.der&&V.derT>0) return; // un geste répété pour le danger d'avant ne coûte rien
  if(soloNeuf(w)){ sfx.early(); pop('Mauvais geste','suis la flèche','#cfd8ff'); return; } V.chaine=0; sfx.early(); if(V.nu&&V.pardon>0){ V.pardon--; w.rate=1; w.vert=0; V.aide=w; V.lent=clamp(w.ttc,.05,.25); /* plus l'erreur est tardive, plus le temps ralentit : toujours une seconde environ pour se reprendre */ pop('Mauvais geste','dernière chance','#ffb27a'); return; } if(w.rate||w.ttc<=SOLO.pres||V.nu){ w.faux=true; soloBouge(a,w); return; } w.rate=1; pop('Mauvais geste','','#cfd8ff'); }
function soloBouge(g,w){ const m=me(), b=S.ball; if(g==='left'||g==='right'){ m.f.play('spin',.48); m.off=(g==='left'?-1:1)*1.25; sfx.feint(); } else { const haut=g==='super', d=haut?.74:.66; m.f.play(haut?'hop':'saut',haut?.62:d,{h:haut?.5:.98}); Object.assign(b,{ mode:'fly', lob:false, suit:m, t:0, d, q:w.pret?.q||1, fx:b.x, fy:b.y, fz:b.z, to:m, arc:haut?2.5:.98 }); haut?sfx.lob():sfx.saut(); } puff(m.x,.05,m.z,7,{s:.07,k:2,c:0x5d8a3c,v:2.6,up:1.7}); }
function soloFait(w){ const V=S.solo, m=me(), g=BONGESTE[w.k](w), q=w.pret.q, n=SOLO.neuf[w.k]; w.ok=true; V.der=g; V.derT=.4; soloBouge(g,w); if(soloNeuf(w)){ S.learn[n]=1; retiens(); } V.fait++; V.chaine++; S.done++; pip(S.done-1,q); S.score+=(q===2?150:100)*(1+floor(V.chaine/3)); S.lines=.6; if(q===2){ sfx.perfect(V.chaine%10); S.punch=1; } else sfx.good(); if(V.chaine%4===0){ sfx.ole(); S.jump=1; }
  for(const r of w.rs) if(!r.free){ r.leave=true; r.v=4.5; r.px=w.k==='mur'?m.x+(r.rang?1.5:-1.5):m.x+w.dir*(w.k==='cote'?.7:.2); if(w.k!=='mur'&&r.f.act?.name!=='slide') r.f.play('slide',1.1,{stay:true}); if(w.k==='glisse') r.file=.4; }
  if(!soloYeux()) pop({ cote:'Roulette !', glisse:'Saut !', mur:'Sombrero !' }[w.k],V.chaine>1?`${V.chaine} de suite`:'',q===2?'#e9b93c':'#ffffff'); addPts(1); }
function soloTouche(w){ const V=S.solo, m=me(); w.ok=true; V.chaine=0;
  if(pretM(m)){ m.j.jauge=JAUGE.rendu; S.stat.sauves=(S.stat.sauves||0)+1; S.done++; V.fait++; S.shake=.7; sfx.tackle(); sfx.metal(); slow(.3,.3); puff(m.x,1.5,m.z,14,{s:.1,k:2,c:0xe9b93c,v:4,up:2.2,l:.8}); for(const r of w.rs) if(!r.free){ r.leave=true; r.v=-S.speed-3; r.px=m.x+w.dir*(1.8+r.rang); r.f.play('blown',.9,{dir:w.dir,stay:true}); } pop('Touché !',`${m.d.nom} perd son étoile, mais reste`,'#ff3b30',true); for(const k of V.file) if(!k.ok) k.ttc+=.5; V.next=max(V.next,.7); return; }
  for(const k of V.file) if(k!==w) k.rs.forEach(dropRival); S.lives=0; lose('Taclé !',{ r:w.rs[0], dir:w.dir, gl:w.k==='glisse', parti:w.k==='glisse' }); pop('Taclé !','plus personne sur le terrain','#ff3b30'); if(w.rs[1]) w.rs[1].leave=true; }
// la toute première fois de chaque geste, le temps s'arrête et attend ; ensuite, il ne ralentit qu'un peu dans les premiers niveaux
function soloTemps(){ const V=S.solo; if(V.etape==='entree') return V.t<.5?.35:.8; const w=soloDanger(); if(!w||w.pret||w.faux) return 1; if(soloNeuf(w)) return w.ttc<.14?0:w.ttc<.7?.4:1; if(V.aide===w) return w.ttc<.6?V.lent:.5; return w.ttc<.5?lerp(.72,1,soloDur()):1; }
function soloTick(dt,rt){ const V=S.solo, b=S.ball; V.t+=rt; V.derT=max(0,V.derT-rt); if(V.etape==='entree'){ if(V.t>=SOLO.entree){ V.etape='course'; V.t=0; S.cam.cut=true; } return; }
  for(const w of V.file) if(!w.ok){ w.ttc-=dt; soloPlace(w,dt); } const p=soloDanger(); if(p?.pret&&p.ttc<=SOLO.feu[p.k]&&b.mode==='feet') soloFait(p); else if(p&&p.ttc<=0&&!(p.pret&&p.ttc>-.12)) return soloTouche(p); V.file=V.file.filter(w=>!w.ok);
  if(V.reste>0&&(V.next-=dt)<=0&&!(soloDanger()&&soloNeuf(soloDanger()))) soloMenace(); if(!V.reste&&!V.file.length&&b.mode==='feet'){ S.surv.face=soloDur(); S.solo=null; openBox(); } }
function survTick(dt,rt){ if(S.phase==='attack'&&mates.length===1&&S.ball.mode==='feet') soloEntre(); if(S.phase==='solo') soloTick(dt,rt); }
const soloHint=()=>{ const w=soloDanger(); return w&&!w.pret&&soloNeuf(w)?['b',touch()?'Glisse dans le sens de la flèche !':`${key({left:'←',right:'→',jump:'↓',super:'↑'}[BONGESTE[w.k](w)])} Suis la flèche !`]:null; };
/* Par ses yeux : la caméra est à hauteur de tête, le corps du joueur n'est plus dessiné, le ballon roule juste devant. On ne voit pas ses propres gestes, alors c'est le regard qui les fait :
   il penche et se tourne pour la roulette, monte pour le saut, suit le ballon en l'air pour le sombrero. Le champ s'ouvre avec la vitesse, et les bords de l'image s'assombrissent (tunnel). */
const soloYeux=()=>SOLO.pov&&S.phase==='solo'&&S.solo?.etape==='course'; let yeuxF=null;
/* Et jusqu'au tir : l'approche, le face-à-face et le vol du ballon se voient encore par ses yeux. S.surv.face garde la vitesse atteinte à la fin de la course.
   Le regard se fixe sur le but : le champ se resserre, mais les deux poteaux restent toujours à l'image. Le geste de tir, le gardien et le mur ne changent pas.
   Il se dresse un peu (SOLO.but.y) pour voir par-dessus le mur : à 1,85 m, le gardien était caché un quart du temps. */
const soloFace=()=>SOLO.pov&&!S.demo&&!S.lab&&!S.tab&&S.surv?.face!=null&&mates.length===1&&(S.phase==='box'||S.phase==='shot'), parYeux=()=>soloYeux()||soloFace();
function soloBut(m,T,tp,tl){ const D=S.duel, B=SOLO.but[T>1?0:1], q=S.surv.face, p=S.scroll*1.05, v=S.phase==='box'&&!D?1:.35, a=D?1:clamp(S.t/1.4), k=D?ease(clamp((D.age||0)/.8)):0, z=S.goalZ;
  tp.set(m.x+.045*v*sin(p),lerp(1.52,B.y,k)+.05*v*abs(cos(p)),m.z+lerp(.5,B.recul,k)); const d=tp.z-z, cadre=2*Math.atan((POST+.5+abs(tp.x)*.2)/d/camera.aspect)*180/PI;
  tl.set(lerp(m.x,0,.85*ease(a)),tp.y-Math.tan(lerp(B.course,B.bas,k)*PI/180)*d-dip(0,z)*.5,z); if(S.phase==='shot') tl.x=lerp(tl.x,S.ball.x,.3);
  return { fov:min(94,max(lerp((T>1?78:70)+8*q,B.fov,k),cadre)), roll:.012*v*sin(p), rate:S.phase==='shot'?8:14 }; }
function soloVue(rt){ const v=parYeux()||(!!yeuxF&&S.phase==='super'&&S.sup.stage===0&&!S.sup.set), f=v?me().f:null; /* super tir : son corps ne revient qu'une fois le bandeau à l'écran */ if(yeuxF!==f){ if(yeuxF) yeuxF.mesh.visible=yeuxF.ink.visible=true; if(f) f.mesh.visible=f.ink.visible=false; yeuxF=f; S.cam.cut=true; $('power').classList.toggle('yeux',v); } const c=!v?0:soloYeux()?.72+.28*soloDur():S.phase==='box'&&!S.duel?.6:.3; FX.uV.value=v?damp(FX.uV.value,c,5,rt):0; }
function soloCadre(m,T,tp,tl){ const V=S.solo; if(V.etape==='entree'){ const k=clamp(V.t/SOLO.entree); tp.set(m.x-1.2+.5*k,.9,m.z-(3.6-.5*k)*T); tl.set(m.x,1.25,m.z); return { fov:46, roll:-.06, rate:60 }; }
  if(!SOLO.pov){ tp.set(m.x*.9,T>1?2.5:2.3,m.z+cam.D*(T>1?.74:.95)); tl.set(m.x*.9,T>1?1.5:1.3,m.z-9); return { fov:cam.base, roll:0, rate:6 }; }
  const q=soloDur(), p=S.scroll*1.05, a=m.f.act, e=a?clamp(a.t/a.d):1, h=sin(PI*e), sp=a?.name==='spin'?h*(m.off<0?-1:1):0, sa=a?.name==='saut'?h:0, ho=a?.name==='hop'?h:0;
  tp.set(m.x+.045*sin(p),1.52+.05*abs(cos(p))+.85*sa+.35*ho,m.z+.5); tl.set(m.x+.03*sin(p)+sp*2.2,(T>1?.1:-.35)-.9*sa+3.4*ho,m.z-6.5);
  return { fov:(T>1?78:70)+8*q+5*(S.punch||0), roll:.012*sin(p)+sp*.26, rate:30 }; }

/* les flèches : le danger du moment en grand, le suivant en petit ; une coche quand le geste est retenu */
const soloTex=(a,col)=>canvasTex(160,160,c=>{ c.translate(80,80); c.lineJoin=c.lineCap='round'; c.beginPath(); c.arc(0,0,68,0,7); c.fillStyle=col; c.fill(); c.lineWidth=18; c.strokeStyle='#0b1230'; c.stroke(); c.lineWidth=8; c.strokeStyle='#fff'; c.stroke(); if(a===null){ c.beginPath(); c.moveTo(-32,2); c.lineTo(-8,28); c.lineTo(34,-24); c.lineWidth=26; c.strokeStyle='#0b1230'; c.stroke(); c.lineWidth=15; c.strokeStyle='#fff'; c.stroke(); return; } c.rotate(a); const p=new Path2D('M0 -46L40 -4H17V42H-17V-4H-40Z'); c.lineWidth=14; c.strokeStyle='#0b1230'; c.stroke(p); c.fillStyle='#fff'; c.fill(p); });
const soloMap={}, soloCarte=(g,ok)=>soloMap[ok?'ok':g]??=ok?soloTex(null,'#3f8f5a'):soloTex({left:-PI/2,right:PI/2,jump:PI,super:0}[g],{left:'#2f6fb0',right:'#2f6fb0',jump:'#d9542e',super:'#8a4bb0'}[g]);
const soloSigne=[0,1].map(i=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true, map:soloCarte('super') })); s.renderOrder=22-i; s.visible=false; scene.add(s); return s; });
function soloSignes(rt){ const l=S.phase==='solo'&&S.solo?.etape==='course'?S.solo.file.filter(w=>!w.ok):[]; soloSigne.forEach((s,i)=>{ const w=l[i], r=w?.rs[0]; s.visible=!!r&&!(S.solo.nu&&!w.pret&&S.solo.aide!==w); if(!s.visible) return; const c=camera.position, d=max(2,c.z-r.z), vu=d*Math.tan(camera.fov*PI/360), hw=vu*camera.aspect, k=vu*(camera.aspect<1?.30:.34)*(i?.55:1)*(w.pret?.8:1)*(w.faux?.01:1); w.vert=min(1,(w.vert||0)+rt*6); const e=k*(1+.45*sin(PI*w.vert)*(1-w.vert)), x0=w.k==='mur'?(r.x+(w.rs[1]?.x??r.x))/2:r.x; s.material.map=soloCarte(BONGESTE[w.k](w),!!w.pret); s.material.opacity=i?.8:1; s.scale.set(e,e,1); s.position.set(clamp(x0,c.x-hw+k*.55,c.x+hw-k*.55),(w.k==='glisse'?1.1:2.0)+k*.55-dip(x0,r.z),r.z); }); }
// le robot des essais : il lui faut un temps pour lire la flèche, et il se trompe parfois
function soloRobot(){ const V=S.solo, w=V.file.find(w=>!w.ok&&!w.pret); if(!w||w.faux||S.ball.mode!=='feet'&&!V.file[0]?.pret) return; w.lit??=S.clock+(S.lire??.55)*(.75+.5*rnd()); if(S.clock<w.lit) return; const bon=BONGESTE[w.k](w); if(rnd()<(S.trompe??.05)){ w.lit=S.clock+.3; return ['left','right','jump','super'].filter(g=>g!==bon)[floor(rnd()*3)]; } w.lit=S.clock+9; return bon; }
