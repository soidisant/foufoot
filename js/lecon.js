'use strict';
/* ============ 15 bis. La leçon : un joueur montre chaque geste, on l'imite ============ */
const filme=c=>{ const t=TRAIT.value; TRAIT.value=.0027; c.r.render(c.scene,c.cam); TRAIT.value=t; }; // petite image : contour proportionnellement plus fort
// Poses décrites côté droit de l'écran ; miroir() donne l'autre côté. Ce sont des gestes que la détection reconnaît, pas les animations du jeu.
const REPOS={L:.16,R:.16,legR:0,kneeR:-.08,legL:0,kneeL:-.08,outR:0,outL:0,Rf:0,x:0,lean:0,y:0}, HAUT={L:2.75,R:2.75}, SORTI={outR:.62,legR:.3,kneeR:-.15}, LEVE={outR:1.25,legR:.45,kneeR:-.45,L:.8,R:.6,lean:-.12};
const miroir=p=>{ const o={}; for(const k in p){ const e=k.slice(-1), b=k.slice(0,-1); o[e==='R'?b+'L':e==='L'?b+'R':k]=k==='x'||k==='lean'?-p[k]:p[k]; } return o; };
// d = durée d'une boucle, k = poses datées, at = place du ballon, hit = départ du ballon, v = sa vitesse
const DEMO={
  place:[{d:3.2,k:[[.4,{R:2.6}],[.75,{R:2.1}],[1.1,{R:2.6}],[1.45,REPOS]]}],
  pass:[{d:2.3,k:[[.5,SORTI],[1,REPOS]],at:[.5,-.2],hit:.6,v:[5.5,0,0]}, {d:2.3,k:[[.5,{R:1.5}],[1.2,REPOS]],at:[.2,-.42],hit:.62,v:[5.5,0,0]}],
  lob:[{d:2.8,k:[[.45,SORTI],[.62,LEVE],[1.45,REPOS]],at:[.5,-.2],hit:.62,v:[2,5.2,0]}, {d:2.6,k:[[.4,HAUT],[1.3,REPOS]],at:[.2,-.42],hit:.55,v:[2,5.2,0]}],
  spin:[{d:2.9,tour:[.6,1.05],k:[[.55,{L:.7,R:.7,legR:.35,kneeR:-.6}],[.85,{L:.7,R:.7,legL:.35,kneeL:-.6}],[1.15,{L:.7,R:.7,legR:.35,kneeR:-.6}],[1.45,{L:.7,R:.7,legL:.2,kneeL:-.35}],[1.7,REPOS]]}],
  saut:[{d:2.6,k:[[.45,{y:-.13,legR:.5,kneeR:-.95,legL:.5,kneeL:-.95,L:.5,R:.5}],[.72,{y:.34,legR:.1,kneeR:-.25,legL:.1,kneeL:-.25,L:.95,R:.95}],[.98,{y:-.08,legR:.35,kneeR:-.7,legL:.35,kneeL:-.7}],[1.2,REPOS]]}],
  kick:[{d:2.4,yaw:.35,k:[[.35,{legR:-.6,kneeR:-.9}],[.62,{legR:1.05,kneeR:-.05,outR:.28}],[1.1,REPOS]],at:[.16,-.5],hit:.7,v:[3.4,2.6,-6]}, {d:2.4,yaw:.35,k:[[.5,{Rf:2.8}],[1.2,REPOS]],at:[.13,-.5],hit:.6,v:[3.4,2.6,-6]}],
  pose:[{d:3.8,yaw:.35,k:[[.3,HAUT],[1.7,{legR:-.6,kneeR:-.9}],[1.97,{legR:1.15,kneeR:-.05}],[2.5,REPOS]],at:[.13,-.5],hit:2.05,v:[0,3.2,-8]}, {d:3,yaw:.35,k:[[.3,HAUT],[1.9,REPOS]],at:[.13,-.5],hit:1.3,v:[0,3.2,-8]}] };
// textes : [avec les pieds, avec les bras]
const LESSON=[
  { g:'place', t:['Place-toi'], p:['Recule de deux ou trois mètres. La caméra doit voir ta tête et tes pieds.'], go:'Je te cherche' },
  { g:'pass', two:true, t:['Passe du pied','Passe'], p:['Sors un pied sur le côté, puis ramène-le. Ton corps reste en place.','Tends un bras sur le côté, puis ramène-le.'], tip:['Plus large : écarte bien le pied','Tends bien le bras'] },
  { g:'lob', t:['Lob'], p:['Fais une passe et finis le geste le pied bien haut.','Lève les deux bras en même temps.'], go:'À toi : une passe, le pied bien haut', ga:'À toi : lève les deux bras', tip:['Monte le pied sur le côté, jusqu\'à la hauteur du genou','Les deux bras au-dessus de la tête'] },
  { g:'spin', t:['Feinte'], p:['Fais un tour complet sur toi-même : c\'est la roulette. Dans le sens que tu veux.'], go:'À toi : un tour complet', tip:['Tourne tout le corps, épaules comprises'] },
  { g:'saut', t:['Saut'], p:['Fais un petit saut sur place, les deux pieds ensemble. En match, il passe au-dessus des tacles glissés.'], go:'À toi : saute', tip:['Les deux pieds quittent le sol en même temps','Un peu plus haut, bien sur place'] },
  { g:'kick', two:true, t:['Tir'], p:['Frappe vers l\'avant, comme dans un vrai ballon. Oriente un peu la jambe : le ballon part de ce côté.','Lève un bras par devant, d\'un coup. Le ballon part du côté de ce bras.'], tip:['Un vrai coup de pied vers l\'avant, bien franc','Plus haut et plus vif'] },
  { g:'pose', t:['Super tir'], p:['Prends la pose : les deux bras vers le ciel. Tiens-la, puis frappe.','Garde les deux bras levés un instant.'], go:'À toi : lève les deux bras', ga:'À toi : garde les deux bras levés', tip:['Les deux bras au-dessus de la tête, sans bouger','Les deux bras au-dessus de la tête'], ok:['Super tir ! En match, chaque joueur a sa pose','Super tir ! En match, le tireur doit avoir son étoile'], w:3 } ];
const lesson={ i:0, side:1, got:0, t:0, quiet:0, win:0, sw:0, ok:0, note:0, arms:false, last:0 }, inLesson=()=>camd.open&&camd.dataset.step==='lesson';
const say=(s,k='')=>{ const e=$('lesm'); if(e._s!==s){ e._s=s; e.textContent=s; } e.dataset.k=k; lesson.note=k==='no'?4:0; };
const askFor=()=>{ const L=lesson, s=LESSON[L.i], c=L.side>0?'à droite':'à gauche'; say(s.two?`À toi : ${s.g!=='kick'?`une passe ${c}`:L.arms?`lève le bras ${L.side>0?'droit':'gauche'}`:`frappe ${c}`}`:L.arms&&s.ga||s.go); };

function lessonStart(){ if(!coachReady()) return step('live'); step('lesson'); camd.scrollTop=0; camd.querySelectorAll('.ok').forEach(e=>e.classList.remove('ok')); lesson.last=performance.now(); lesson.pl=recule(); lessonGo(0); camd.querySelector('[data-c=next]').focus({preventScroll:true}); }
function lessonGo(i){ if(i>=LESSON.length) return lessonEnd(true); const L=lesson, s=LESSON[i]; Object.assign(L,{i,side:1,got:0,t:0,quiet:i?.7:0,win:0,sw:0,ok:0,arms:!body.feet}); coach.t=0; if(coach.f){ coach.f.face=joueur('max').d.face; dire(coach.f,1.8); } camd.dataset.g=s.g;
  const v=+L.arms; $('camt').textContent=s.t[v]??s.t[0]; $('lesp').textContent=s.p[v]??s.p[0]; const d=$('lesd'); d.setAttribute('aria-label',i?`Geste ${i} sur ${LESSON.length-1}`:'Avant de commencer'); [...d.children].forEach((e,n)=>e.classList.toggle('now',n===i-1)); askFor(); }
function lessonHit(){ const L=lesson, s=LESSON[L.i]; L.att=0; if(s.two&&!L.got){ L.got=1; L.side*=-1; L.quiet=.9; L.t=0; coach.t=-.4; sfx.good(); say(`Bien ! Maintenant ${L.side>0?'à droite':'à gauche'}`,'ok'); return; }
  tick4(s.g); $('lesd').children[L.i-1].classList.add('ok'); say(s.ok?.[+L.arms]??'Bien joué !','ok'); L.win=s.w??1.5; if(coach.f){ coach.f.play('joy',L.win); coach.f.face=joueur('max').d.joie; dire(coach.f,.8); } }
// un geste vient d'être reconnu : est-ce le bon ? sinon, dire ce qui a été compris
function lessonSee(n,v){ const L=lesson, g=LESSON[L.i].g; if(L.win>0||L.quiet>0||g==='place') return; const no=s=>say(s,'no');
  const arm=!!v?.arm, foot=n==='foot'&&!arm, side=n==='left'?-1:n==='right'?1:v?.dir, lob=n==='up'||(foot&&v.up), pass=n==='left'||n==='right'||(foot&&!v.up&&v.clear), front=foot&&!v.up&&!v.clear, tour=n==='spin';
  if(g==='pass'){ if(pass) side===L.side?lessonHit():no(side<0?'Ça, c\'était à gauche. Essaie à droite':'Ça, c\'était à droite. Essaie à gauche'); else if(lob) no(L.arms?'Bras en l\'air, c\'est un lob. Baisse-les':'Pied trop haut : ça, c\'est un lob'); else if(n==='step'||tour) no('Tout ton corps a bougé. Sors seulement le pied'); else if(front) no('Vers le côté, pas devant toi'); else if(arm) no('Sur le côté, pas vers le haut'); }
  else if(g==='lob'){ if(lob) lessonHit(); else if((pass||front)&&!L.arms) L.att=performance.now(); /* le pied monte peut-être encore */ else if(pass||front) no('Lève les deux bras'); else if(n==='step'||tour) no('Tout ton corps a bougé. Sors seulement le pied'); }
  else if(g==='spin'){ if(tour) lessonHit(); else if(n==='step') no('Pas de côté. Ici, il faut tourner sur toi-même'); else if(pass||lob) no('Ça, c\'est une passe. Tourne tout ton corps'); }
  else if(g==='saut'){ if(n==='hop') lessonHit(); else if(pass||lob||front) no('Un seul pied a bougé. Saute avec les deux'); else if(tour||n==='step') no('Reste sur place et saute'); }
  else if(g==='kick'){ const c=L.side>0?'à droite':'à gauche'; if(n==='foot'||n==='kick'){ const k=v.dx*L.side; k>.35?lessonHit():no(L.arms?'L\'autre bras':k<-.35?`Ça, c'était de l'autre côté. Frappe ${c}`:`Trop au milieu. Frappe plus ${c}`); } else if(L.arms&&n!=='step'&&!tour) no('Lève le bras par devant, pas sur le côté'); }
  else if(g==='pose'&&(foot||n==='kick')) L.ok?lessonHit():no('Prends d\'abord la pose : les deux bras levés'); }
function lessonFrame(gone){ const L=lesson, s=LESSON[L.i], now=performance.now(), dt=min(.1,(now-L.last)/1000); L.last=now; coachFrame(dt);
  if(L.win>0){ if((L.win-=dt)<=0) lessonGo(L.i+1); return; }
  if(L.att&&now-L.att>450){ L.att=0; if(s.g==='lob') say('Presque ! Finis le pied plus haut','no'); }
  if(gone){ if($('lesm').dataset.k!=='no') say('Place-toi devant la caméra','no'); L.note=.1; L.ok=0; return; }
  if(L.note>0&&(L.note-=dt)<=0) askFor();
  if(s.g==='place'){ L.t+=dt; L.ok=enPlace(L.pl,true)?L.ok+dt:0; if(L.ok>.5){ say('Je te vois en entier','ok'); L.win=1; } else if(L.t>14){ say(body.feet?'On y va':'On continue avec les bras','ok'); L.win=1.6; } else if(L.t>3&&body.feet&&body.g.mal&&L.note<=0) say('Recule encore : ta tête sort de l\'image','no'); else if(L.t>3&&!body.feet&&L.note<=0) say('Recule encore. Sinon, on jouera avec les bras','no'); return; }
  if(body.feet===L.arms){ if((L.sw+=dt)>1.5) lessonGo(L.i); return; } L.sw=0; // les pieds sont entrés dans le cadre, ou en sont sortis
  if(L.quiet>0){ L.quiet-=dt; return; }
  if(s.g==='pose'&&!L.ok&&body.g.pose.deux>CHARGE.hold){ L.ok=1; sfx.star(); if(L.arms) return lessonHit(); say('Chargé ! Maintenant, frappe','ok'); L.note=0; }
  if(floor((L.t+dt)/8)>floor(L.t/8)&&L.note<=0) say(s.tip[+L.arms]??s.tip[0],'no'); // rien reconnu depuis un moment : un conseil
  if((L.t+=dt)>25){ say('Pas grave, on passe au suivant'); L.win=1.8; } }
function lessonEnd(done){ store.set('lecon',1); step('live'); body.g.used=true; if(done){ $('camt').textContent='À toi de jouer !'; sfx.whistle(); } camd.querySelector('[data-c=play]').focus({preventScroll:true}); }

/* ---- le joueur modèle : son propre petit rendu, créé à la première leçon puis gardé ---- */
const coach={ f:null, t:0, cur:{...REPOS} };
const coachReady=()=>{ if(!coach.r&&!coach.bad) try{ coachInit(); }catch{ coach.bad=true; } return !coach.bad; }; // sans modèle 3D, on garde l'écran d'entraînement
const coachBack=()=>canvasTex(800,600,(c,w,h)=>{ // même gouache que le stade : ciel brossé, nuages fondus, foule voilée
  const g=c.createLinearGradient(0,0,0,290); g.addColorStop(0,'#1d5c92'); g.addColorStop(.6,'#4b97b8'); g.addColorStop(1,'#a9cdd0'); c.fillStyle=g; c.fillRect(0,0,w,h);
  const doux=(x,y,r,col,a)=>{ const q=c.createRadialGradient(x,y,r*.25,x,y,r); q.addColorStop(0,col+a); q.addColorStop(1,col+'00'); c.fillStyle=q; c.fillRect(x-r,y-r,r*2,r*2); };
  const nuage=(x,y,k)=>{ const L=[[-78,6,34],[-40,-14,46],[8,-26,56],[54,-8,44],[94,8,30],[6,6,48]]; for(const [a,b,r] of L) doux(x+a*k,y+(b+14)*k,r*k*1.25,'#86b0c2','c8'); for(const [a,b,r] of L) for(let i=0;i<5;i++) doux(x+(a+(art()-.5)*r*.9)*k,y+(b-6+(art()-.6)*r*.6)*k,r*k*.72,'#efece0','c8'); }; nuage(150,140,1.15); nuage(655,105,1.35);
  c.fillStyle='#4d6488'; c.fillRect(0,262,w,16); c.fillStyle='#7d92ae'; c.fillRect(0,278,w,62); for(let i=0;i<3600;i++){ c.globalAlpha=.55; c.fillStyle=['#c3ccd2','#98a9be','#6d86a8','#b8a680','#a37f78','#5b7298'][floor(art()*6)]; c.beginPath(); c.ellipse(art()*w,278+art()*62,3.6,2.8,0,0,7); c.fill(); } c.globalAlpha=1; c.fillStyle='#d9d6c6'; c.fillRect(0,338,w,4); c.fillStyle='#35527e'; c.fillRect(0,342,w,27);
  ['#3d7a42','#316a39','#3f7c44','#356f3c','#447f46'].forEach((k,i)=>{ const y=[369,392,424,470,535][i]; c.fillStyle=k; c.fillRect(0,y,w,h-y); }); c.fillStyle='#f3f2e8d9'; c.fillRect(0,405,w,5); c.fillStyle='#7f9a4e70'; for(let i=0;i<46;i++){ const y=380+art()*215, L=40+art()*150; c.beginPath(); c.ellipse(art()*w,y,L*.6,1.4+(y-370)*.012,0,0,7); c.fill(); } });
function coachInit(){ const c=coach, d=joueur('max').d, f=c.f=new Fighter({style:d.style,pal:KIT(d.skin,d.hair).with(3,0xffffff),num:d.num,face:d.face}); f.on=true; f.base='idle';
  const s=c.scene=new THREE.Scene(), sunC=new THREE.DirectionalLight(0xffffff,2.5), disc=(r,col,y)=>{ const m=new THREE.Mesh(new THREE.CircleGeometry(r,40).rotateX(-PI/2),flat(col)); m.position.y=y; return m; };
  s.background=coachBack(); sunC.position.set(-4,8,-7); c.stage=new THREE.Group(); c.pieds=[disc(1,0x1f4a28,.013),disc(1,0x1f4a28,.013)];
  c.ball=ballM.clone(); c.ball.scale.setScalar(1); c.ball.renderOrder=0; c.ball.castShadow=false; { const m=OMBRE.plat(0x1f4a28,.62,.34,.012), o=new THREE.SkinnedMesh(OMBRE.allege(f.mesh.geometry),m), b=new THREE.Mesh(c.ball.geometry,m); o.bind(f.mesh.skeleton,f.mesh.bindMatrix); o.frustumCulled=b.frustumCulled=false; f.group.add(o); c.ball.add(b); } c.stage.add(f.group,c.ball,...c.pieds); s.add(new THREE.HemisphereLight(0xffffff,0xb8d8a8,1.5),sunC,c.stage);
  c.cam=new THREE.PerspectiveCamera(40,4/3,.1,120); c.cam.position.set(0,1.15,-3.9); c.cam.lookAt(0,.93,0); c.r=new THREE.WebGLRenderer({canvas:$('coach'),antialias:true}); c.r.setPixelRatio(min(devicePixelRatio||1,2)); c.r.setSize(320,240,false); filme(c); }
function coachFrame(dt){ const c=coach, L=lesson, e=$('coach'), w=e.clientWidth, h=e.clientHeight; if(!w||!h) return; if(c.w!==w||c.h!==h){ c.w=w; c.h=h; c.r.setSize(w,h,false); c.cam.aspect=w/h; c.cam.updateProjectionMatrix(); }
  const D=DEMO[LESSON[L.i].g][+L.arms]??DEMO[LESSON[L.i].g][0], f=c.f, b=f.bones, joy=!!f.act; c.t=(c.t+dt)%D.d; let p=REPOS; if(!joy) for(const [t,o] of D.k) if(c.t>=t) p={...p,...o}; if(L.side<0) p=miroir(p);
  const q=c.cur, k=1-exp(-dt*11); for(const i in q) q[i]=lerp(q[i],p[i],k);
  f.yaw=D.tour&&!joy?2*PI*ease(clamp((c.t-D.tour[0])/D.tour[1])):0; f.tick(dt); c.stage.rotation.y=damp(c.stage.rotation.y,D.yaw??0,8,dt); f.group.position.x=-q.x; f.group.position.y=joy?0:q.y;
  if(!joy){ b[1].rotation.z=q.lean; b[4].rotation.set(0,0,-q.L); b[5].rotation.x=b[7].rotation.x=.12; b[6].rotation.set(q.Rf,0,q.R); b[8].rotation.set(q.legL,0,-q.outL); b[9].rotation.x=q.kneeL; b[11].rotation.set(q.legR,0,q.outR); b[12].rotation.x=q.kneeR; }
  const on=!!D.at&&!joy, u=max(0,c.t-(D.hit??99)), B=c.ball; B.visible=on; if(on){ const v=D.v??[0,0,0]; B.position.set((D.at[0]+v[0]*u)*L.side,CFG.ball+max(0,v[1]*u-4.9*u*u),D.at[1]+v[2]*u); B.rotation.set(v[2]*u*3,0,-v[0]*u*L.side*3); }
  c.stage.updateMatrixWorld(true); [10,13].forEach((n,i)=>{ const o=c.pieds[i], e=c.stage.worldToLocal(V3.setFromMatrixPosition(b[n].matrixWorld)), u=1-clamp((e.y-.1)/.42); o.visible=u>.05; o.position.set(e.x,.013,e.z); o.scale.set(.10*u,1,.16*u); });
  filme(c); }
