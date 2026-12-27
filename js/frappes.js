'use strict';
/* ============ 9 bis. Les super tirs : une frappe par joueur ============
   Une fiche par frappe ; le reste (bandeau, élan, semelle, impact, caméra) est commun et se déroule dans superTick. n = place dans SHOTS, u = S.sup, s = S.shot, b = S.ball.
   pose     la charge devant la caméra : 'deux', 'croix' ou 'un' (POSES) ; geste : l'attitude du personnage s'il fait autre chose que la pose demandée (numéro de ACTS.pose), tenue une demi-seconde avant l'élan
   mult     score du but ; glow, bg, fire : couleurs du bandeau, du fond, de l'aura
   aura     taille de la flamme autour du ballon, 0 : pas de flamme ; tw : 1 = aura en double hélice ; duree : secondes de vol ; vent : secondes de sifflement du ballon, s'il s'arrête avant la fin du vol ; lignes : force des traits de vitesse (1 d'habitude)
   souffle  true : les défenseurs sont soufflés, false : ils sautent dans le vide ; haut : la caméra suit un ballon qui monte
   Tout le vol se calcule à partir de k (0 à 1) : le joueur peut accélérer. Un bruitage part à l'image de l'événement, avec un repère posé dans u.
   La signature (élan et impact), propre à chaque joueur — coup : son élan et son coup de pied (numéro de ELANS et COUPS dans monde.js ; rien : la reprise de volée) ; motif : le dessin du fond (uBm dans personnages.js) ;
                 semelle:false : le pied ne grossit pas vers la caméra ; doux:true : contact mou, sans explosion ; tete : bascule de la tête à l'impact, pour montrer le visage ;
                 elan(u,b,m,k) à chaque pas de l'élan, k de 0 à 1, puis de 1 à 2 pendant que la jambe part ; contact(u,b,p,q) place et écrase le ballon contre le pied (p : le pied, q : 1 puis .65) ; camElan(u,b,T,tp,tl) => {fov,roll,rate} cadre de l'élan et de l'impact, ou rien pour le cadre habituel
   Facultatif, pendant le tir — vise(visée,xGardien) => [x,y] où le ballon finit dans le but (tire un rnd() et un seul) ; pret(u,s,m) juste avant l'élan ;
                 vole(u,s,b,e,k,rt) place le ballon (e : trajet 0 à 1) ; temps(u,k) vitesse du temps (1 normale, .1 ralenti) ; gardien(u,s,k,rt) à la place du plongeon (S.kz : le gardien s'avance) ;
                 garde(r,u,b) quand le ballon passe un défenseur ; cam(u,s,b,k,T,tp,tl) => {vue,fov,roll,rate} cadre du vol, on coupe quand vue change ; T > 1 : écran en hauteur
   Facultatif, après — but(s) => true s'il s'occupe lui-même du filet ; apres(s,dt) à chaque pas une fois le but marqué (S.t : secondes, S.party : la fête) ; camBut(s,t,T,tp,tl) => {fov,roll} cadre derrière le filet ;
                 fin() range tout ce qui a été sorti : appelée au niveau suivant, à l'accueil, à un nouveau match, même en pleine action, et même si la frappe n'a pas servi
   Dans u : fond = true, fond de manga pendant le vol ; choc = secondes depuis un choc (images en noir et blanc) ; eteint = true, plus de flamme ni de traînée ; lignes = traits de vitesse du moment.
   Dans effets.js : motChoc et motMou (les onomatopées), yeuxRonds, ventreMou (un corps qui s'enfonce), python, jumeau (le second ballon). Dans monde.js : charpente.plie (le but tordu). */
const SHOTS=[
  { id:'tir', name:'Tir', mult:1 },
  { id:'feuille', name:'Feuille morte', mult:3, pose:'deux', glow:'#8fe3ff', bg:[0xd2e6de,0x1f3f80], fire:[0xfbf6e6,0xa4d2da,0x356fa6], aura:.7, haut:true, duree:1.45, souffle:false, coup:4, motif:4, semelle:false,
    /* Accroupi, il s'envole en vrille avec le ballon, puis retourné acrobatique, dos au but, dans un tourbillon de feuilles */
    elan(u,b,m,k){ const q=ease(seg(k,.30,1.7)); if(k>.3&&!u.vr){ u.vr=true; sfx.vrille(); } m.f.yaw=PI*ease(seg(k,.30,.95)); b.x=.12*(1-q); b.y=lerp(CFG.ball,2.62,q); b.z=lerp(-.75,-.35,q); if(k>1) ballG.visible=true; if(art()<.7){ const a=art()*7; puff(cos(a)*1.1,.2+art()*2,sin(a)*.9-.3,1,{s:.09,k:2,c:[0xd98a2b,0xb8c24a,0x5d8a3c][floor(art()*3)],up:2.4,v:2,g:-.1,l:.8}); } },
    contact(u,b,p,q){ b.x=p.x; b.y=p.y+.02; b.z=p.z-.21; const k=(1-q)*1.6; ballM.scale.set(1.3*(1+.18*k),1.3*(1+.18*k),1.3*(1-.5*k)); },
    camElan(u,b,T,tp,tl){ const P=T>1?1.75:1; if(u.stage===1){ const k=clamp(u.t/SUP.run); tp.set(2.55*P,.22,-.95*P); tl.set(0,lerp(.72,1.55,ease(seg(k,.3,1))),-.30); return {fov:60,roll:.10,rate:14}; } if(u.stage!==2) return; if(u.t<SUP.sole){ const k=u.t/SUP.sole; tp.set(1.0*P,.35,-2.1*P); tl.set(0,1.95,-.2); return {fov:62,roll:-.12+.3*k,rate:60}; } const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole); tp.set((2.35-.15*k)*P*(T>1?1.14:1),1.05,-.75); tl.set(0,1.80,-.36); return {fov:56,roll:.10-.06*k,rate:60}; },
    vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,e)+sin(e*PI*2)*1.3*(1-e); b.y=lerp(u.y0,s.ty,e)+5.4*pow(sin(PI*pow(e,1.25)),1.4)*(1-pow(e,5)); if(e>.3) me().f.yaw=0; },
    but(){ me().f.yaw=0; }, fin(){ joueurs.forEach(j=>{ if(j.f.act?.coup===4){ j.f.yaw=0; j.f.act=null; } }); } },
  { id:'comete', name:'La comète', mult:3, pose:'un', glow:'#ffb21f', bg:[0xf3dca2,0x8a2620], fire:[0xfff0c4,0xe68a30,0xb03a28], aura:1.12, duree:1.45, souffle:true, coup:5, motif:5,
    /* Un bond immense, la jambe au-dessus de la tête, puis le talon s'abat du ciel : le ballon s'écrase au sol et part en labourant */
    elan(u,b,m,k){ if(k>.32&&!u.bond){ u.bond=true; sfx.swoop(); puff(0,.05,0,6,{s:.16,c:0xfff0cf,v:2.4,up:.6,l:.5}); } if(k>1&&!u.tombe){ u.tombe=true; sfx.chute(); } },
    contact(u,b,p,q){ const k=(1-q)*2.8; b.x=p.x; b.z=p.z+.06; ballM.scale.set(1.3*(1+.24*k),1.3*(1-.42*k),1.3*(1+.24*k)); b.y=CFG.ball*ballM.scale.y+.01; if(!u.sol){ u.sol=true; puff(b.x-.1,.05,b.z+.55,9,{s:.16,c:0xfff0cf,v:3,vz:1.5,up:.6,l:.8}); puff(b.x-.1,.1,b.z+.5,12,{s:.09,k:3,c:0x7a4a22,v:3,vx:-1.2,vz:2,up:3.6,l:.9,g:1}); } },
    camElan(u,b,T,tp,tl){ const P=T>1?1.7:1; if(u.stage===1){ const k=clamp(u.t/SUP.run); const L_=T>1?0:ease(seg(k,.28,.95)); tp.set(-.95*P,.14+.10*L_,(-2.15-.75*L_)*P); tl.set(.05,lerp(.62,T>1?1.75:1.36,ease(seg(k,.28,.95))),-.1); return {fov:68,roll:-.10,rate:16}; } if(u.stage!==2) return; if(u.t<SUP.sole){ const p=piedDe(me().f,0,-.05,-.05); tp.set(.30,.10,-1.42*P); tl.set(p.x-.02,p.y+.10,p.z+.2); return {fov:64,roll:.10,rate:60}; } const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole); tp.set(b.x+(1.50+.1*k)*P,.16,b.z-(1.30+.1*k)*P); tl.set(b.x-.10,.76,b.z+.34); return {fov:62,roll:-.20,rate:60}; },
    vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,ease(e)); b.y=lerp(u.y0,min(s.ty,1.3),e)+sin(e*40)*.03; laboure(b); } },
  /* Les deux frères, en miroir, écrasent le ballon entre leurs pieds ; il se dédouble, flamme d'or et flamme bleue tournent l'une autour de l'autre, passent de chaque côté du gardien, qui fait la toupie, et se rejoignent dans le but */
  { id:'freres', name:'La frappe des frérots', mult:3, pose:'croix', glow:'#e9b93c', bg:[0xf3e3a4,0x2a2f86], fire:[0xfff6dc,0xf6c03c,0xe0742a], bleu:[0xf2fbff,0x66bdf5,0x2c52c8], tete:-.62, aura:.92, lignes:.55, duree:2.7, souffle:true,
    pret(u,s,m){ const p=u.pal=appelle(m.d.frere); p.f.on=true; m.x=-.66; p.x=.90; p.z=m.z=0; m.f.yaw=-.40; p.f.yaw=.40; p.f.lean=0; p.f.act=null; p.f.face=effort(p.d); p.f.group.scale.x=-abs(p.f.group.scale.x); }, // le frère est toujours de la partie, même s'il était sur le banc
    camElan(u,b,T,tp,tl){ const P=T>1?1.62:1; if(u.stage===1){ const k=u.t/SUP.run; tp.set(.12+.7*(1-k),.30,-(3.15-.35*k)*P); tl.set(.12,1.02,0); return {fov:58,roll:-.07*(1-k)}; }
      if(u.t<SUP.sole){ const k=u.t/SUP.sole; tp.set(.12,.24,-(2.75-.25*k)*P); tl.set(.12,.98,0); return {fov:62,roll:.05,rate:60}; } const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole); tp.set(.12,.90,-(2.42+.10*k)*P); tl.set(.12,1.10,0); return {fov:56,roll:0,rate:60}; },
    temps(u,k){ return k<.055?.26:k>.80&&k<.90?.62:1; },
    vole(u,s,b,e,k,rt){ const gz=S.goalZ, zk=gz+3.4, x=s.kx, f=ease(seg(k,.87,1)), cx=lerp(lerp(u.x0,x,ease(seg(k,.05,.7))),s.tx,f), cy=lerp(lerp(u.y0,1.28,seg(k,0,.15)),s.ty,f), q=1.12*ease(seg(k,0,.075))*(1-ease(seg(k,.895,.99))), a=PI+7*PI*ease(seg(k,.12,.82)), dx=cos(a)*q, dy=sin(a)*q*.74;
      b.z=k<.8?lerp(u.z0,zk,seg(k,0,.8)**1.08):lerp(zk,gz-.9,seg(k,.8,1)); b.x=cx+dx; b.y=cy+dy; if(k<.985) jumeau.montre(cx-dx,cy-dy,b.z,this.bleu,this.aura); else jumeau.cache(); trails[1].col.set(this.bleu[1]); trails[1].w=.24; trails[1].add(cx-dx,cy-dy,b.z);
      if(!u.duo){ u.duo=true; sfx.jumeaux(2.2); S.shake=calm?0:.9; } 
      for(const [v,w,c] of [[b.x,b.y,this.fire],[cx-dx,cy-dy,this.bleu]]) if(art()<.5) puff(v,w,b.z+.6,1,{s:.06,k:2,c:c[1+floor(art()*2)],v:2.6,up:.6,l:.5}); if(cy-abs(dy)<.62&&art()<.6) puff(dy<0?b.x:cx-dx,.05,b.z+.5,1,{s:.10,k:2,c:0x5d8a3c,v:3.4,up:1.5,l:.6}); },
    gardien(u,s,k,rt){ const f=keeper.f; S.kz=1.45*ease(seg(k,.1,.6)); keeper.x=damp(keeper.x,s.kx+.22*sin(k*46)*seg(k,.4,.5)*(1-seg(k,.74,.8)),12,rt); f.yaw=PI+.5*sin(k*46)*seg(k,.35,.5)*(1-seg(k,.76,.80))+s.dir*6*PI*seg(k,.80,.95)**.8; if(k>.80) f.face=1; if(k>.93&&f.act?.name!=='blown') f.play('blown',1.4,{dir:-s.dir,stay:true}); }, // laquelle est la bonne ?
    cam(u,s,b,k,T,tp,tl){ const gz=S.goalZ, x=s.kx, P=T>1, z=b.z; if(k<.19){ const q=seg(k,0,.19); tp.set(.12,lerp(.55,.8,q),z-lerp(2.75,4.6,q)*(P?2.12:1)); tl.set(.12,1.08,z+2); return {vue:1,fov:58,roll:0}; }
      if(k<.42){ tp.set(1.1,P?2.8:2.3,z+(P?7.8:5.6)); tl.set(.1,1.05,z-3); return {vue:2,fov:P?62:58,roll:.05,rate:26}; }
      if(k<.66){ tp.set(P?6.2:4.8,1.3,z-(P?1.4:1.1)); tl.set(0,1.22,z+(P?.7:1.7)); return {vue:3,fov:P?60:56,roll:-.05,rate:40}; }
      if(k<.80){ tp.set(x+(P?.2:.5),1.95,gz+1.45-(P?3.2:2.3)); tl.set(x,1.12,gz+6); return {vue:4,fov:P?77:58,roll:.04}; }
      tp.set(lerp(x,s.tx,.25),1.25,gz+(P?14.6:7.8)); tl.set(lerp(x,s.tx,P?.32:.3),1.25,gz); return {vue:5,fov:P?54:50,roll:s.dir*.03}; },
    but(s){ const p=S.sup.pal; jumeau.cache(); filet.frappe(s.tx,s.ty,1.55,true); me().x=0; if(p) p.f.group.scale.x=abs(p.f.group.scale.x); keeper.f.yaw=PI; return true; },
    apres(s){ S.kz=1.45; const p=S.sup.pal, m=me(); if(p?.i!==-1||!S.party) return; const o=u=>mates.filter(o=>o!==m).sort((a,b)=>abs(a.x-m.x)-abs(b.x-m.x))[0], r=o(); // venu du banc : à la fête, il prend la place du voisin de son frère
      p.x=r.x; p.z=r.z; p.f.yaw=r.f.yaw; if(r.f.on){ r.f.on=false; p.f.on=true; p.f.play('joy',9,{stay:true,n:r.f.act?.n??1}); p.f.face=cri(p.d); dire(p.f,2.2); } },
    fin(){ jumeau.cache(); joueurs.forEach(j=>{ const g=j.f.group.scale; g.x=abs(g.x); }); S.kz=0; if(keeper.f.act?.name==='blown'){ keeper.f.act=null; } keeper.f.yaw=PI; } },
  /* Le python naît du ballon (nait), l'attrape et ondule entre les défenseurs, s'enroule autour du gardien (tour), se dresse (leve), le regarde dans les yeux (face), puis plonge dans le but (mord) */
  { id:'python', name:'La frappe du python vaudou', mult:3, pose:'deux', glow:'#e8c14a', bg:[0xe6dc8c,0x14402e], fire:[0xf6f0b4,0xe8c14a,0x2f7a44], aura:0, lignes:.25, coup:2, motif:2, semelle:false, duree:4.1, vent:1.8, T:{ nait:.055, tour:.44, leve:.645, face:.735, mord:.845 },
    chemin(u,s){ const c=s.c=sign(s.tx-s.kx)||1, x=s.kx, z=S.goalZ+.55+(S.kz=.9), r=.76, gz=S.goalZ, L=[[u.x0,u.y0,u.z0+.7],[1.1,1.15,-5.5],[-1.7,.62,-12.5],[.95,.55,-20],[-.95,.55,-28.5],[1.45,.55,-35.5],[x+c*1.45,.55,z+3.2]]; for(let j=0;j<7;j++) L.push([x+c*r*cos(j*PI/2),.42+.178*j,z-r*sin(j*PI/2)]);
      L.push([x-c*1.05,1.95,z+.95],[x-c*.62,2.62,z+1.95],[x+c*.10,2.52,z+2.10],[x+c*.22,2.12,z+1.45],[x+c*.62,1.95,z+.55],[lerp(x+c*.8,s.tx,.55),lerp(1.7,s.ty,.5),gz+.25],[s.tx,s.ty,gz-.9],[s.tx,s.ty+.05,gz-2.2]); // il se dresse, retombe face au gardien, puis passe par-dessus son épaule
      u.d_=python.trace(L.map(p=>[...p,0,1,0])); },
    ou(u,k){ const T=this.T, D=u.d_, q=(a,b)=>seg(k,a,b); return k<T.tour?D(7)*(.25*q(0,T.tour)+.75*q(0,T.tour)**1.15):k<T.leve?lerp(D(7),D(13),q(T.tour,T.leve)):k<T.face?lerp(D(13),D(17),1-(1-q(T.leve,T.face))**2):k<T.mord?D(17)-.16*ease(q(T.face,T.mord)):lerp(D(17)-.16,D(20)-.75,q(T.mord,1)**1.7); }, // le chemin parcouru par la tête
    temps(u,k){ return k>this.T.face&&k<this.T.mord?.6:1; },
    vise(v,kx){ return [clamp(v,-2.75,2.75),.7+rnd()*.9]; },
    garde(r){ r.f.play('leap',.75); dire(r.f,.5); },
    // il s'enroule ras du sol, la caméra tourne avec lui ; puis un tour complet, et la jambe fouette, vue du ciel
    camElan(u,b,T,tp,tl){ const P=T>1?1.7:1; if(u.stage===1){ const k=u.t/SUP.run, a=lerp(1.35,.28,ease(k)); tp.set(2.35*sin(a)*P,.42,-.25-2.35*cos(a)*P); tl.set(.05,.72,-.25); return {fov:56,roll:.14*(1-k)}; } if(u.stage!==2) return; const s_=u.t<SUP.sole, k=s_?u.t/SUP.sole:(u.t-SUP.sole)/(SUP.hit-SUP.sole); if(s_){ tp.set(-.6*P,.35,-2.2*P); tl.set(0,.85,-.2); return {fov:60,roll:-.10,rate:60}; } tp.set(.55,(3.05-.12*k)*P,-1.55*P); tl.set(.05,.80,-.42); return {fov:54,roll:lerp(-.42,-.20,k),rate:60}; },
    vole(u,s,b,e,k,rt){ const T=this.T, f=keeper.f; if(!u.d_){ this.chemin(u,s); u.eteint=true; trails.forEach(t=>t.p.length=0); python.ballon(true); python.fond(0); sfx.python(1.9); u.an=0; }
      const h=this.ou(u,k), g=k<T.nait?lerp(1.25,.50,seg(k,.03,T.nait)):k>T.mord?.5+.12*sin(k*90)*(1-k):.5; if(k>=T.nait&&!u.happe){ u.happe=true; sfx.happe(); S.shake=calm?0:.4; }
      const oeil=S3.set(keeper.x,1.62,keeper.z); python.montre(h,{gueule:g,taille:lerp(.45,1.12,ease(clamp(k/.075))),vers:oeil,tourne:ease(seg(k,T.leve+.03,T.face))*(1-ease(seg(k,T.mord,T.mord+.05))),souffle:sin(k*70)*seg(k,T.face,T.face+.02)*(k<T.mord?1:0)});
      python.voile(.9*seg(k,0,.10)); python.lueur(lerp(1,.5,seg(k,T.tour-.02,T.tour))*seg(k,.02,.1)); python.soleil(ease(seg(k,T.leve+.04,T.face))*(1-seg(k,T.mord-.028,T.mord-.012)),u.t); this.tient(b);
      const y=b.y; for(let i=0;i<2;i++) if(art()<.55){ python.lieu(max(0,h-art()*6),V3); puff(V3.x+(art()-.5)*2.6,.05,V3.z+(art()-.5)*2,1,{s:.34,c:art()<.5?0xf3efc4:0xd7e6b0,v:.7,up:.35,l:1.0,g:-.05}); } // brume
      if(k<T.tour&&y<1&&art()<.7) puff(b.x,.05,b.z+.6,1,{s:.10,k:2,c:0x5d8a3c,v:3,up:1.4,l:.6}); if(art()<.5){ python.lieu(max(0,h-art()*5),V3); puff(V3.x,V3.y+.35,V3.z,1,{s:.055,k:2,c:art()<.6?0xffd54a:0x9fdc5a,v:.9,up:1.2,l:.8,g:-.1}); }
      const n=floor(clamp(seg(k,T.tour,T.leve))*3.99); if(n>u.an){ u.an=n; sfx.anneau(n); } if(k>T.tour+.03&&f.act?.name!=='serre'){ f.play('serre',9,{stay:true,s:0}); f.face=1; } if(k>T.face&&!u.tss){ u.tss=true; sfx.tss(.9); } if(k>T.mord&&!u.mord){ u.mord=true; sfx.swoop(); }
      yeuxRonds.pose(f,1.15*seg(k,T.tour+.05,T.tour+.09),0,.55*seg(k,T.leve,T.face)); },
    tient(b){ const p=V3.set(0,-.03,.70).applyMatrix4(python.tete.matrix); b.x=p.x; b.y=p.y; b.z=p.z; BV.k=0; ballG.quaternion.identity(); ballM.rotation.set(.2,.3,0); ballM.scale.setScalar(1.3); }, // le ballon dans la gueule
    gardien(u,s,k,rt){ keeper.x=damp(keeper.x,s.kx,9,rt); S.kz=.9*ease(seg(k,.1,this.T.tour-.05)); },
    cam(u,s,b,k,T,tp,tl){ const t=this.T, c=s.c||1, x=s.kx, z=S.goalZ+1.45, gz=S.goalZ, P=T>1; if(k<.085){ const q=k/.085; tp.set(b.x+1.5-.5*q,max(.3,b.y-.45),b.z-lerp(1.5,2.9,q)*T); tl.set(b.x-.1,b.y+.12,b.z+1.2); return {vue:1,fov:60,roll:.10}; }
      if(k<.235){ tp.set(b.x*.3+(P?1.2:2.6),1.15,b.z-(P?6.4:4.6)); tl.set(b.x*(P?.95:.6),.95,b.z+(P?1.2:3)); return {vue:2,fov:58,roll:.06,rate:20}; }
      if(k<.375){ tp.set(-1.4,P?5.4:4.0,b.z+(P?9.6:7.2)); tl.set(.1,.3,b.z-2.0); return {vue:3,fov:58,roll:-.06,rate:60}; }
      if(k<t.tour-.004){ tp.set(x+c*(P?.75:1.25),1.9,z-(P?3.0:2.1)); tl.set(x+c*(P?.55:.55),1.05,z+3); return {vue:4,fov:P?64:58,roll:c*-.05}; }
      if(k<t.leve){ const q=seg(k,t.tour,t.leve), a=lerp(-.95,-.30,q); tp.set(x+c*sin(a)*(P?5.6:3.5),lerp(1.0,1.6,q),z+cos(a)*(P?6.6:3.7)); tl.set(x-c*(P?.18:0),1.12,z); return {vue:5,fov:P?58:50,roll:c*lerp(-.05,.05,q)}; }
      if(k<t.mord){ const q=seg(k,t.leve,t.mord); tp.set(x+c*lerp(P?6.0:3.7,P?5.5:3.1,q),lerp(1.45,1.7,q),z+lerp(2.7,2.3,q)); tl.set(x-c*.05,P?1.8:1.95,z+(P?1.15:.9)); return {vue:6,fov:P?62:50,roll:c*.05}; }
      tp.set(s.tx+c*.05,max(.35,s.ty-.35),gz-1.62); tl.set(lerp(x,s.tx,.35),1.55,z+.4); return {vue:7,fov:64,roll:c*.07}; },
    but(s){ python.ballon(false); s.h=python.long-1.3-.75; filet.frappe(s.tx,s.ty,1.45); sfx.tss(.8); return true; },
    apres(s,dt){ const t=S.t, f=keeper.f, a=f.act, k=seg(t,.30,1.02); S.kz=.9; if(t>1.12||S.party){ if(python.tete.parent.visible) python.cache(); yeuxRonds.cache(); return; }
      python.montre(s.h+.95*(1-exp(-t*7)),{gueule:.5+.28*seg(t,0,.12),taille:1.12}); python.fond(k); python.lueur(.6*(1-k)); python.voile(.9*(1-seg(t,.45,1.05))); python.soleil(0);
      if(k>0&&k<.95) for(let i=0;i<(calm?1:4);i++){ python.lieu(max(0,s.h-art()*9),V3); puff(V3.x,V3.y+(art()-.5)*.5,V3.z,1,{s:.085,k:2,c:[0xffd54a,0x9fdc5a,0xfff3b8][floor(art()*3)],v:1.6,up:1.6,l:.8,g:-.05}); } // il s'envole en écailles
      if(a?.name==='serre'){ a.s=ease(seg(t,.75,1.05)); f.yaw=PI+s.c*4*PI*ease(seg(t,.15,.95)); } yeuxRonds.pose(f,1.15,sin(t*16)*.5,cos(t*16)*.5); },
    fin(){ python.cache(); yeuxRonds.cache(); S.kz=0; keeper.f.yaw=PI; keeper.f.face=2; if(keeper.f.act?.name==='serre') keeper.f.act=null; } },
  /* Le ballon arrive en rebondissant comme sur un matelas ; le gardien, sûr de lui, s'avance (choc) ; le ventre s'enfonce au ralenti (mou) ; il glisse sur les talons jusqu'au filet, qui se tend et le laisse assis */
  { id:'ventre', name:'La frappe du ventre mou', mult:3, pose:'deux', geste:4, glow:'#ff9a6a', bg:[0xffe9c6,0xd97a58], fire:[0xfff2dc,0xf6b083,0xe0705a], aura:.85, coup:3, motif:3, semelle:false, doux:true, duree:3.7, vent:1.25, T:{ choc:.34, mou:.60, sort:3.4 }, S:[.10,.18,.26],
    vise(v,kx){ return [clamp(v,-2.3,2.3),.8+rnd()*.2]; },
    garde(r){ r.f.play('leap',.75); dire(r.f,.5); },
    // de face, les mains sur le ventre ; puis le pied s'enfonce dans le ballon comme dans un coussin
    contact(u,b,p,q){ const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole), w=.55+.55*exp(-k*2.4)*cos(k*17), h=1.3*(1-.44*w); b.x=p.x; b.y=p.y-.04+CFG.ball*h; b.z=p.z-.04; ballM.scale.set(1.3*(1+.30*w),h,1.3*(1+.30*w)); motMou.montre(u.t-SUP.sole-.02); if(!u.mol){ u.mol=true; sfx.boing(1.2); } },
    camElan(u,b,T,tp,tl){ const P=T>1?1.62:1; if(u.stage===1){ const k=u.t/(SUP.run+.5); tp.set(-.42,.74,-(2.95-.20*k)*P); tl.set(.06,.80+.02*sin(u.t*14)*(calm?0:1),0); return {fov:50,roll:0}; } if(u.stage!==2) return; if(u.t<SUP.sole){ tp.set(-1.5*P,.55,-1.7*P); tl.set(.05,.86,-.15); return {fov:54,roll:.08,rate:60}; } const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole); tp.set(b.x-(1.35+.08*k)*P,.92,b.z-(1.15+.08*k)*P); tl.set(b.x+(T>1?-.06:.02),b.y+.12,b.z+(T>1?.50:.25)); return {fov:T>1?62:56,roll:.06,rate:60}; },
    temps(u,k){ const T=this.T; return k<T.choc||k>=T.mou?1:lerp(.16,.40,seg(k,T.choc+.03,T.mou)); },
    vole(u,s,b,e,k,rt){ if(k<.09) motMou.montre(SUP.hit-SUP.sole+u.t,seg(k,.055,.085)); const T=this.T, R=this.S, gz=S.goalZ, zk=gz+.55+T.sort; if(k<T.choc){ // trois rebonds mous : tout le terrain fait trampoline
        const f=pow(k/T.choc,1.12), n=R.filter(v=>k>v).length, a=n?R[n-1]:-.04, z=n<3?R[n]:T.choc, r=seg(k,a,z), sol=.30, h=[1.9,1.7,1.5,.55][n]; b.z=lerp(u.z0,zk-.35,f); b.x=lerp(u.x0,s.tx,ease(f)); b.y=n<3?lerp(n?sol:u.y0,sol,r)+h*4*r*(1-r)*(n?1:.8):lerp(sol,1.13,r)+h*4*r*(1-r)*.6;
        if(n!==u.n3&&n){ u.n3=n; sfx.boing(1+n*.12); shock.position.set(b.x,.06,b.z); shockT=.25; puff(b.x,.05,b.z,6,{s:.17,c:0xfff0dc,v:3,up:.5,l:.55}); u.reb=k; } const w=u.reb!=null?exp(-(k-u.reb)*38)*cos((k-u.reb)*230):0; ballM.scale.set(1.3*(1+.34*w),1.3*(1-.42*w),1.3*(1+.34*w)); ballM.rotation.set(0,ballM.rotation.y+rt*3,0); return; }
      const f=keeper.f, m=seg(k,T.choc,T.mou), g=ease(seg(k,T.mou-.03,.97)); if(!u.touche){ u.touche=true; u.tm=0; u.eteint=true; u.lignes=0; ballOnTop(false); trails.forEach(t=>t.p.length=0); f.play('encaisse',9,{stay:true,e:0,g:0,s:0}); f.face=1; sfx.mou(); S.shake=calm?0:.5; puff(b.x,b.y,b.z+.1,7,{s:.12,c:0xfff0dc,v:2.6,l:.5}); }
      u.tm+=rt*(u.fast?2.6:1); u.fond=k<T.mou-.02; if(k>=T.mou&&!u.glisse){ u.glisse=true; sfx.talons(1.2); } const a=f.act; if(a?.name==='encaisse'){ a.e=min(1,1-pow(1-min(1,m*2.2),3)); a.g=seg(k,T.mou-.03,T.mou+.05); }
      S.kz=lerp(T.sort-.10*m,-1.55,g); ventreMou.regle((1-exp(-m*9))*(1-.16*sin(u.tm*16)*exp(-u.tm*2)),u.tm*1.15,.062*(1-seg(u.tm,.7,1.25))); yeuxRonds.pose(f,min(1,1.25*seg(k,T.choc+.02,T.choc+.07))-.25*seg(k,T.choc+.07,T.choc+.11),0,-.25+.5*m);
      if(g>0&&g<1){ for(const q of [10,13]){ const p=V3.setFromMatrixPosition(f.bones[q].matrixWorld); if(art()<.75) puff(p.x,.04,p.z+.1,1,{s:.13,c:0xf6f3e0,v:1.3,vz:2.5,up:.9,l:.55}); if(art()<.8) puff(p.x,.05,p.z+.1,1,{s:.085,k:art()<.5?3:2,c:art()<.5?0x7a4a22:0x5d8a3c,v:2.4,vz:2.5,up:1.6,l:.6}); } }
      this.colle(b,m); },
    // le ballon reste planté dans le ventre : on suit le buste, à la place qu'il aura après ce pas
    colle(b,m){ const f=keeper.f, p=ventreMou.lieu(f,V3), g=f.group.position, k=lerp(1.3,ventreMou.R/CFG.ball,min(1,m*4)); b.x=p.x-g.x+keeper.x; b.y=p.y; b.z=p.z-g.z+S.goalZ+.55+S.kz; ballM.rotation.set(0,.3,0); ballM.scale.set(k,k,k*.96); },
    gardien(u,s,k,rt){ if(k<this.T.choc){ keeper.x=damp(keeper.x,s.tx,7,rt); S.kz=this.T.sort*ease(seg(k,.03,this.T.choc-.06)); } },
    cam(u,s,b,k,T,tp,tl){ const t=this.T, gz=S.goalZ, c=-sign(s.tx)||1, x=keeper.x, z=gz+.55+(S.kz||0), P=T>1; if(k<.07){ const q=k/.07; tp.set(b.x+1.15-.5*q,max(.25,b.y-.55),b.z-lerp(2.4,3.8,q)*T); tl.set(b.x-.1,b.y+.05,b.z+1.5); return {vue:1,fov:66,roll:.12}; }
      if(k<t.choc-.075){ tp.set(b.x+c*(P?2.6:4.6),1.0,b.z+(P?6.4:4.6)); tl.set(b.x-c*.2,1.35,b.z-(P?3:2.2)); return {vue:2,fov:58,roll:c*.05,rate:14}; }
      if(k<t.choc-.004){ tp.set(x+c*.85,1.62,z-(P?3.1:2.3)); tl.set(lerp(x,b.x,.5),1.12,z+3); return {vue:3,fov:56,roll:c*-.06}; } // dans le dos du gardien : il a l'air tranquille
      if(k<t.mou-.02){ const q=seg(k,t.choc,t.mou); tp.set(x+c*lerp(1.95,1.62,q)*(P?1.45:1),lerp(1.0,.95,q),z+lerp(1.15,1.42,q)*(P?1.4:1)); tl.set(x-c*.02,.96,z+(P?.34:.12)); return {vue:4,fov:50,roll:c*-.07}; }
      const q=seg(k,t.mou,1); tp.set(x+c*lerp(1.1,1.7,q),lerp(.55,.75,q),lerp(z+3.0,z+3.9,q)+(P?1.6:0)); tl.set(x,.88,z); return {vue:5,fov:50,roll:c*.05,rate:16}; },
    but(s){ S.ball.mode='ventre'; S.kz=-1.55; s.xg=keeper.x; filet.frappe(keeper.x,1.05,1.05); return true; },
    apres(s,dt){ const f=filet.b, a=keeper.f.act; if(!f||S.party) return; filet.tick(dt); S.kz=clamp(f.z-GOAL.d-.55+.16,-3.4,-1.62); if(a?.name==='encaisse'){ a.g=1-seg(S.t,.1,.4); a.s=ease(seg(S.t,.30,.85)); } ventreMou.regle(1-.18*seg(S.t,.3,.9),2,0); this.colle(S.ball,1); },
    camBut(s,t,T,tp,tl){ const c=-sign(s.tx)||1, k=clamp(t/1.1), P=T>1; tp.set(s.xg+c*(P?1.2:1.75),lerp(.95,.8,k),S.goalZ+lerp(1.3,1.0,k)+(P?1.5:0)); tl.set(s.xg-c*.05,lerp(.85,.68,k),S.goalZ-GOAL.d-.3); return {fov:50,roll:c*.04}; },
    fin(){ motMou.cache(); yeuxRonds.cache(); ventreMou.regle(0,0,0); S.kz=0; keeper.f.face=2; if(keeper.f.act?.name==='encaisse') keeper.f.act=null; } },
  /* Le ballon s'écrase sur un poteau (choc), tout se fige sous l'onomatopée, le poteau se plie en V (plie), le ballon ressort, rebondit par terre et entre (sort) */
  { id:'chokbar', name:'La frappe chokbar', mult:3, pose:'un', glow:'#ff5a3c', bg:[0xf6e3a6,0x8e1f1a], fire:[0xffffff,0xf0c040,0xd03028], aura:1.05, coup:1, motif:1, duree:3.4, vent:1.05, souffle:true, T:{ choc:.31, gel:.565, sort:.70, sol:.86, h:1.32, fond:.80 },
    vise(v,kx){ const c=sign(v)||-sign(kx)||1; return [c*2.05,.75+rnd()*.5]; },
    // il arrive de très loin, au galop, ballon au premier plan ; la semelle fonce sur nous ; puis il vole derrière son pied, comme un obus
    elan(u,b,m,k){ if(k>1) return; m.z=6.5*(1-ease(clamp(k/.72))); const n=floor(k*21/PI); if(k<.68&&n!==u.pas){ u.pas=n; sfx.galop(n); } if(k<.7&&art()<.8) puff(m.x+(art()-.5)*.4,.04,m.z+.3,1,{s:.15,c:0xfff0cf,v:1.2,up:.6,l:.5}); },
    contact(u,b,p,q){ b.x=p.x; b.y=p.y-.06; b.z=p.z-.17; },
    camElan(u,b,T,tp,tl){ const P=T>1?1.5:1; if(u.stage===1){ const k=clamp(u.t/SUP.run); tp.set(.50,.24,-.75-1.75*P); tl.set(.10,lerp(.60,.98,ease(k)),1.2); return {fov:52,roll:.07,rate:16}; } if(u.stage!==2||u.t<SUP.sole) return; const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole); tp.set(b.x-(.98+.06*k)*P,b.y-.34,b.z-(.98+.10*k)*P*(T>1?1.18:1)); tl.set(b.x+(T>1?-.04:.02),b.y+.06,b.z+(T>1?.56:.55)); return {fov:T>1?70:60,roll:.16,rate:60}; },
    pli(u,k){ const T=this.T; return k<T.choc?0:k<T.gel?.10+.03*seg(k,T.choc,T.gel):k<T.sort?lerp(.13,T.fond*1.12,1-pow(1-seg(k,T.gel+.012,T.gel+.085),2.4)):T.fond*(1+.12*exp(-(k-T.sort)*30)*cos((k-T.sort)*190)); }, // enfoncement du poteau, en mètres
    temps(u,k){ return k>=this.T.choc&&k<this.T.gel?.015:1; },
    vole(u,s,b,e,k,rt){ const T=this.T, c=sign(s.tx), d=this.pli(u,k), P=charpente.pli(c,T.h,d,V3), gz=S.goalZ; P.x-=c*.20; P.z+=gz+.13;
      if(k<T.choc){ const q=k/T.choc, f=q<.30?.10*q/.30:.10+.90*pow((q-.30)/.70,1.25); b.x=lerp(u.x0,P.x,f); b.y=lerp(u.y0,P.y,min(1,f*4)); b.z=lerp(u.z0,P.z,f); laboure(b); if(f>.1) puff(b.x,b.y,b.z+.5,1,{s:.2,c:0x4a4048,v:1.2,up:.5,l:.4}); return; }
      if(!u.touche){ u.touche=true; u.choc=0; sfx.chokbar(); S.shake=calm?0:1.4; S.jump=1.4; u.eteint=true; trails.forEach(t=>t.p.length=0); const n=calm?8:26; for(let i=0;i<n;i++) puff(P.x+c*.1,P.y,P.z,1,{s:.06+.05*art(),k:2,c:[0xfff6c8,0xffc93a,0xff7a2a][i%3],v:7,up:1.2,vx:-c*3,vz:3,l:.7,g:.5}); puff(P.x,P.y,P.z+.1,5,{s:.2,c:0xfff3dc,v:3,l:.5}); }
      u.choc+=rt; u.fond=k<T.gel; motChoc.montre(u.t-T.choc*u.d,seg(k,T.gel-.035,T.gel+.012)); charpente.plie(c,T.h,d); if(k<T.sort) BV.k=0; ballG.quaternion.identity(); ballM.rotation.set(0,c*1.08,0); if(k>T.gel) u.lignes=0;
      if(k<T.sort){ if(k>=T.gel&&!u.plie){ u.plie=true; sfx.metal(); S.shake=calm?0:.9; puff(P.x,.05,gz-.3,5,{s:.13,c:0xf6f3e0,v:2.4,up:.5,l:.5}); puff(P.x,.1,gz,12,{s:.08,k:2,c:0x5d8a3c,v:3.4,up:1.5}); } const q=k<T.gel?1-.12*seg(k,T.choc,T.gel):.75*(1-seg(k,T.gel,T.sort)); b.x=P.x; b.y=P.y; b.z=P.z; ballM.scale.set(1.3*lerp(1,1.2,q),1.3*lerp(1,1.2,q),1.3*lerp(1,.42,q)); return; }
      if(!u.sort){ u.sort=true; sfx.ressort(.9); u.px=P.x; u.py=P.y; u.pz=P.z; } ballM.scale.set(1.3,1.3,1.3);
      const gx=c*2.35, gg=gz+1.75; if(k<T.sol){ const r=seg(k,T.sort,T.sol); b.x=lerp(u.px,gx,r); b.z=lerp(u.pz,gg,r); b.y=lerp(u.py,CFG.ball*1.3,r)+2.6*r*(1-r); } // premier saut, dans le but tout tordu
      else { if(!u.sol){ u.sol=true; sfx.rebond(); puff(gx,.04,gg,4,{s:.16,c:0xf6f3e0,v:1.5,l:.5}); puff(gx,.06,gg,6,{s:.07,k:2,c:0x5d8a3c,v:2.6,up:1.6}); } const r=seg(k,T.sol,1); b.x=lerp(gx,s.tx,r); b.z=lerp(gg,gz-.9,r); b.y=lerp(CFG.ball*1.3,s.ty,r)+2.9*r*(1-r); } },
    gardien(u,s,k,rt){ if(k>.235&&!s.dived) keeperDive(); if(s.dived&&(k<this.T.choc||k>this.T.gel)) keeper.x=damp(keeper.x,s.kt,6,rt); },
    cam(u,s,b,k,T,tp,tl){ const c=sign(s.tx), gz=S.goalZ, W=GOAL.w, t=this.T, P=T>1; if(k<.10){ const q=k/.10; tp.set(b.x+1.15-.5*q,max(.25,b.y-.55),b.z-lerp(2.3,3.6,q)*T); tl.set(b.x-.1,b.y+.05,b.z+1.5); return {vue:1,fov:66,roll:.12}; }
      if(k<t.choc-.045){ tp.set(b.x-c*1.5,.75,b.z+3.4*T); tl.set(b.x+c*.25,1.25,b.z-5); return {vue:2,fov:64,roll:c*-.06,rate:26}; }
      if(k<t.gel){ const q=seg(k,t.choc,t.gel); tp.set(c*(W-lerp(1.95,1.7,q)),.42,gz+lerp(3.5,3.1,q)*(P?1.35:1)); tl.set(c*(W-(P?.25:.75)),P?1.95:1.78,gz); return {vue:3,fov:P?62:56,roll:c*.10}; }
      if(k<t.sort+.035){ const q=seg(k,t.gel,t.sort); tp.set(c*(P?2.9:2.0),.8,gz+lerp(P?6.2:4.0,P?6.6:4.4,q)); tl.set(c*(P?3.8:3.45),1.28,gz); return {vue:4,fov:46,roll:c*.05}; } // le poteau cède
      tp.set(c*(P?2.2:1.0),1.25,gz+(P?9.2:6.6)); tl.set(c*(P?2.75:2.15),P?1.5:1.3,gz); return {vue:5,fov:50,roll:c*-.03}; },
    camBut(s,t,T,tp,tl){ if(T>1){ const c=sign(s.tx), k=clamp(t/1.1); tp.set(c*(1.9+.3*k),1.0,S.goalZ-GOAL.d-6.6-.5*k); tl.set(c*3.1,1.25,S.goalZ); return {fov:52,roll:c*.05}; } }, // en portrait : le ballon et le poteau tordu
    but(s){ motChoc.cache(); filet.frappe(s.tx,s.ty,1.15); return true; },
    fin(){ motChoc.cache(); charpente.redresse(); } },
];
const tirDe=id=>max(0,SHOTS.findIndex(s=>s.id===id));
const laboure=b=>{ puff(b.x,.05,b.z+.7,1,{s:.34,c:0xfff0cf,v:1.8,up:.8,l:.75}); puff(b.x,.05,b.z+.6,1,{s:.13,k:3,c:art()<.6?0x7a4a22:0x9a6a34,v:4,up:1.6,l:.7,g:1.1}); if(art()<.6) puff(b.x,.05,b.z+.6,1,{s:.1,k:2,c:0x5d8a3c,v:4,up:1.4,l:.6}); };
// un joueur précis entre dans le champ : lui-même s'il est titulaire, sinon un renfort venu du banc
function appelle(id){ const m=mates.find(o=>o.d.id===id); if(m) return m; const j=joueur(id), r={ f:j.f, d:j.d, j, i:-1, x:0, z:0, off:0, hop:-1, down:0 }; renforts.push(r); return r; }
const plonge=(s,k,rt)=>{ if(k>.68&&!s.dived) keeperDive(); if(s.dived) keeper.x=damp(keeper.x,s.kt,8,rt); };
// fin de l'action, retour à l'accueil, nouveau match : rien ne doit rester d'une frappe
function finSuper(){ for(const s of SHOTS) s.fin?.(); for(const r of renforts) if(!mates.some(m=>m.f===r.f)) r.f.on=false; renforts.length=0; joueurs.forEach(j=>{ j.f.big[0]=1; j.f.vif=false; }); ballG.visible=true; }

/* ---- super tir : regard, élan de face, semelle, impact, vol ---- */
const SUP={ cut:1.15, run:.8, sole:.24, hit:.66 }, PIED=new THREE.Vector3(), piedDe=(f,x=0,y=-.03,z=-.235)=>PIED.set(x,y,z).applyMatrix4(f.bones[13].matrixWorld);
const superScale=()=>{ const u=S.sup; return u.stage===3?SHOTS[u.n].temps?.(u,u.k||0)??1:u.fast?1:u.stage===1?.55:u.stage===2?.2:1; };
function superTick(dt,rt){ const u=S.sup, s=S.shot, b=S.ball, m=me(), sh=SHOTS[u.n]; u.t+=rt*(u.fast&&u.stage?2.6:1);
  if(u.stage===0&&u.t>.35&&!u.set){ u.set=true; S.goalZ=-46; mates.forEach(o=>o.f.on=false); m.f.on=true; m.x=0; m.z=0; m.f.yaw=0; m.f.lean=0; m.f.face=effort(m.d); m.f.act=null; keeper.x=s.kx; keeper.f.act=null; if(u.loin){ rivals.forEach(dropRival); S.guards=gardes(S.R.wall); } for(const r of rivals) if(!r.free&&!S.guards.includes(r)) dropRival(r); S.guards.forEach((r,i)=>{ r.x=[-1.1,1.3,.1][i]; r.block=r.vu=false; r.guard=r.x; r.gz=[26,17,10][i]; });
    sh.pret?.(u,s,m); b.mode='held'; b.x=.12; b.y=CFG.ball; b.z=-.75; ballM.scale.setScalar(1.3); trails.forEach(t=>t.p.length=0);
    auraU.uA.value.set(sh.fire[0]); auraU.uB.value.set(sh.fire[1]); auraU.uC.value.set(sh.fire[2]); auraU.uTw.value=sh.tw||0; S.cam.cut=true; }
  if(u.stage===0&&u.t>=SUP.cut){ u.stage=1; u.t=0; b.y=CFG.ball*ballM.scale.y; m.f.vif=true; if(u.pal) u.pal.f.vif=true; if(sh.geste){ m.f.play('pose',1,{stay:true,n:sh.geste}); sfx.boing(.8); } else m.f.play('windup',.5,{stay:true,coup:sh.coup}); u.pal?.f.play('windup',.5,{stay:true}); hiss(.8,.4,'bandpass',200,2400,2); S.cam.cut=true; }
  if(u.stage===1){ const L=SUP.run+(sh.geste?.5:0), q=clamp(u.t/L); if(sh.geste&&!u.arme&&u.t>.62){ u.arme=true; m.f.play('windup',.5,{stay:true,coup:sh.coup}); } if(m.f.act?.name==='windup') m.f.act.e=sh.geste?seg(u.t,.62,L):q; sh.elan?.(u,b,m,q); if(art()<.35) puff(b.x+(art()-.5)*2.4,.05,b.z+(art()-.5)*1.6,1,{s:.05,k:3,c:0x1d2350,up:2.2,g:-.15,v:.6,l:.7}); if(art()<.3) puff(b.x+(art()-.5)*2,.02,b.z+.5+art()*.8,1,{s:.2,c:0xffffff,up:.5,v:.5,vz:.5,l:.6}); /* la poussière reste derrière le ballon : elle ne le cache jamais */ if(u.t>=L){ u.stage=2; u.t=0; u.touch=false; for(const o of [m,u.pal]) o?.f.play('volee',1,{stay:true,tete:sh.tete,coup:sh.coup}); S.cam.cut=true; } }
  if(u.stage===2){ // la semelle fonce vers nous, puis le pied écrase le ballon et le tient quelques images
    const e=u.t<SUP.sole?.40*u.t/SUP.sole:.42+.5*(u.t-SUP.sole)/(SUP.hit-SUP.sole); for(const o of [m,u.pal]) if(o){ if(o.f.act) o.f.act.e=e; o.f.big[0]=u.t<SUP.sole?1.15+(sh.semelle===false?0:1.35)*ease(u.t/SUP.sole):1.18; o.f.group.updateMatrixWorld(true); }
    if(u.t>=SUP.sole){ ballG.quaternion.identity(); if(!u.touch){ u.touch=true; ballM.rotation.set(0,.4,0); S.cam.cut=true; sh.doux?sfx.mou():sfx.boom(); S.shake=sh.doux?.35:1; shockT=0; } const p=piedDe(m.f,0,.03,-.19); b.x=p.x; b.y=p.y+.09; b.z=p.z-.15; const q=1-.35*clamp((u.t-SUP.sole)/(SUP.hit-SUP.sole)), l=1.3*lerp(1,1.16,q), h=1.3*lerp(1,.56,q); ballM.scale.set(l,l,h);
      if(u.pal){ piedDe(u.pal.f,0,.03,-.19); b.x=(b.x+p.x)/2; b.y=(b.y+p.y)/2-.06; b.z=(b.z+p.z)/2-.02; ballM.rotation.set(0,PI/2,0); } sh.contact?.(u,b,p,q); }
    ballG.visible=u.t>=SUP.sole; if(u.t<SUP.sole) sh.elan?.(u,b,m,1+u.t/SUP.sole);
    if(u.t>=SUP.hit){ u.stage=3; u.t=0; joueurs.forEach(j=>j.f.vif=false); ballG.visible=true; m.f.big[0]=1; if(u.pal) u.pal.f.big[0]=1; ballM.scale.set(1.3,1.3,1.3); S.bg=1; aura.forEach(a=>a.quaternion.identity()); ballOnTop(!!sh.aura); u.d=sh.duree; sfx.fly(sh.vent||u.d); sfx.roar(u.d); puff(b.x,.05,b.z,16,{s:.34,c:0xfff3dc,v:4,up:1.1,l:.7}); puff(b.x,.1,b.z,14,{s:.1,k:2,c:0x5d8a3c,v:5,up:1.6}); u.x0=b.x; u.y0=b.y; u.z0=b.z; S.jump=1.2; S.cam.cut=true; } }
  if(u.stage===3){ const k=clamp(u.t/u.d), e=k<.75?k*1.06:lerp(.795,1,(k-.75)/.25), ox=b.x, oy=b.y, oz=b.z; u.k=k; b.mode='super';
    b.z=lerp(u.z0,S.goalZ-.9,e); sh.vole(u,s,b,e,k,rt);
    if(!u.eteint){ trails[0].col.set(sh.fire[1]); trails[0].w=.24; trails[0].add(b.x,b.y,b.z); } V3.set(ox-b.x,oy-b.y,oz-b.z); if(V3.lengthSq()>1e-6){ Q.setFromUnitVectors(S3.set(0,0,1),V3.normalize()); aura.forEach(a=>a.quaternion.slerp(Q,.5)); }
    aura.forEach(a=>{ a.visible=!!sh.aura&&!u.eteint; a.position.set(b.x,b.y,b.z); a.scale.setScalar(sh.aura||1); }); auraU.uK.value=min(1,.7+k*8);
    for(const r of S.guards) if(!r.free&&b.z<r.z+1.2&&r.f.act?.name!=='blown'&&!r.vu){ if(sh.garde){ r.vu=true; sh.garde(r,u,b); } else if(sh.souffle){ r.f.play('blown',1.3,{dir:r.x>b.x?-1:1,stay:true}); r.guard=null; r.px=r.x+sign(r.x-b.x||1)*4; r.leave=true; r.v=-7; puff(r.x,.5,r.z,6,{s:.26,c:0xfff0cf,v:3.2,up:1,l:.6}); puff(r.x,.5,r.z,9,{s:.07,k:2,c:sh.fire[1],v:5,up:2,l:.6}); } else r.f.play('leap',.7); }
    sh.gardien?sh.gardien(u,s,k,rt):plonge(s,k,rt);
    if(k>=1){ aura.forEach(a=>a.visible=false); ballOnTop(false); S.kz=0; FX.uF.value.set(1,1,1,calm?0:.9); scored(); } } }
