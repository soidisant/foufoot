'use strict';
/* ============ 9 bis. Les super tirs : une frappe par joueur ============
   Une fiche par frappe ; le reste (bandeau, élan, semelle, impact, caméra) est commun et se déroule dans superTick. n = place dans SHOTS, u = S.sup, s = S.shot, b = S.ball.
   pose     la charge devant la caméra : 'deux', 'croix' ou 'un' (POSES) ; geste : l'attitude du personnage s'il fait autre chose que la pose demandée (numéro de ACTS.pose)
   mult     score du but ; glow, bg, fire : couleurs du bandeau, du fond, de l'aura
   aura     taille de la flamme autour du ballon ; tw : 1 = aura en double hélice ; duree : secondes de vol
   souffle  true : les défenseurs sont soufflés, false : ils sautent dans le vide ; haut : la caméra suit un ballon qui monte
   facultatifs — vise(visée,xGardien) => [x,y] où le ballon finit dans le but ; pret(u,s,m) juste avant l'élan ; vole(u,s,b,e,k,rt) place le ballon (e : trajet 0 à 1, k : temps 0 à 1) ;
                 gardien(u,s,k,rt) à la place du plongeon ; cam(u,s,b,k,T,tp,tl) => {fov,roll,rate} cadre pendant le vol ; but(s) => true s'il s'occupe lui-même du filet ; fin() range tout ce qui a été sorti */
const SHOTS=[
  { id:'tir', name:'Tir', mult:1 },
  { id:'feuille', name:'Feuille morte', mult:3, pose:'deux', glow:'#8fe3ff', bg:[0xd2e6de,0x1f3f80], fire:[0xfbf6e6,0xa4d2da,0x356fa6], aura:.7, haut:true, duree:1.45, souffle:false,
    vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,e)+sin(e*PI*2)*1.3*(1-e); b.y=lerp(u.y0,s.ty,e)+5.4*pow(sin(PI*pow(e,1.25)),1.4)*(1-pow(e,5)); } },
  { id:'comete', name:'La comète', mult:3, pose:'un', glow:'#ffb21f', bg:[0xf3dca2,0x8a2620], fire:[0xfff0c4,0xe68a30,0xb03a28], aura:1.12, duree:1.45, souffle:true,
    vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,ease(e)); b.y=lerp(u.y0,min(s.ty,1.3),e)+sin(e*40)*.03; laboure(b); } },
  { id:'freres', name:'La frappe des frérots', mult:3, pose:'croix', glow:'#e9b93c', bg:[0xbccb92,0x33245c], fire:[0xfff6dc,0xf2c65a,0xd9622e], aura:1.2, tw:1, duree:1.75, souffle:true,
    pret(u,s,m){ const p=u.pal=appelle(m.d.frere); p.f.on=true; p.x=1.9; p.z=.1; p.f.act=null; p.f.face=effort(p.d); p.f.yaw=.25; }, // le frère est toujours de la partie, même s'il était sur le banc
    vole(u,s,b,e){ const a=e*30, q=.85*sin(PI*min(1,e*1.15)); b.x=lerp(u.x0,s.tx,e)+cos(a)*q; b.y=lerp(u.y0,1.2,min(1,e*2))+sin(a)*q*.8; trails[1].col.set(this.fire[1]); trails[1].w=.11; trails[1].add(lerp(u.x0,s.tx,e)-cos(a)*q,lerp(.3,1.2,min(1,e*2))-sin(a)*q*.8,b.z); puff(b.x,b.y,b.z+.6,1,{s:.06,k:2,c:this.fire[1+floor(art()*2)],v:2.6,up:.6,l:.5}); },
    gardien(u,s,k,rt){ plonge(s,k,rt); if(k>.86&&keeper.f.act?.name!=='blown') keeper.f.play('blown',1.4,{dir:-s.dir,stay:true}); },
    but(s){ filet.frappe(s.tx,s.ty,1.55,true); return true; } },
  // provisoires : la fiche est bonne, l'effet reste à faire
  { id:'python', name:'La frappe du python vaudou', mult:3, pose:'deux', glow:'#7fc46a', bg:[0xd9d79a,0x1f3d2c], fire:[0xf3efb0,0x8cbf4f,0x2f6b3a], aura:1, duree:1.6, souffle:true, vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,e)+sin(e*14)*.9*(1-e); b.y=lerp(u.y0,1.2,e)+sin(e*9)*.3; } },
  { id:'ventre', name:'La frappe du ventre mou', mult:3, pose:'deux', glow:'#ff9a6a', bg:[0xf5d3b0,0x7a2a3a], fire:[0xfff2dc,0xf0a070,0xc04a4a], aura:1, duree:1.6, souffle:true, vole(u,s,b,e){ b.x=lerp(u.x0,s.tx,ease(e)); b.y=lerp(u.y0,1.1,e); } },
  /* Le ballon s'écrase sur un poteau (choc), tout se fige sous l'onomatopée, le poteau se plie en V (plie), le ballon ressort, rebondit par terre et entre (sort) */
  { id:'chokbar', name:'La frappe chokbar', mult:3, pose:'un', glow:'#ff5a3c', bg:[0xf6e3a6,0x8e1f1a], fire:[0xffffff,0xf0c040,0xd03028], aura:1.05, duree:3.4, souffle:true, T:{ choc:.31, gel:.565, sort:.70, sol:.86, h:1.32, fond:.80 },
    vise(v,kx){ const c=sign(v)||-sign(kx)||1; return [c*2.05,.75+rnd()*.5]; },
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
function finSuper(){ for(const s of SHOTS) s.fin?.(); for(const r of renforts) if(!mates.some(m=>m.f===r.f)) r.f.on=false; renforts.length=0; joueurs.forEach(j=>j.f.big[0]=1); ballG.visible=true; }

/* ---- super tir : regard, élan de face, semelle, impact, vol ---- */
const SUP={ cut:1.15, run:.8, sole:.24, hit:.66 }, PIED=new THREE.Vector3(), piedDe=(f,x=0,y=-.03,z=-.235)=>PIED.set(x,y,z).applyMatrix4(f.bones[13].matrixWorld);
const superScale=()=>{ const u=S.sup; return u.stage===3?SHOTS[u.n].temps?.(u,u.k||0)??1:u.fast?1:u.stage===1?.55:u.stage===2?.2:1; };
function superTick(dt,rt){ const u=S.sup, s=S.shot, b=S.ball, m=me(), sh=SHOTS[u.n]; u.t+=rt*(u.fast&&u.stage?2.6:1);
  if(u.stage===0&&u.t>.35&&!u.set){ u.set=true; S.goalZ=-46; mates.forEach(o=>o.f.on=false); m.f.on=true; m.x=0; m.z=0; m.f.yaw=0; m.f.lean=0; m.f.face=effort(m.d); m.f.act=null; keeper.x=s.kx; keeper.f.act=null; for(const r of rivals) if(!r.free&&!S.guards.includes(r)) dropRival(r); S.guards.forEach((r,i)=>{ r.x=[-1.1,1.3,.1][i]; r.block=r.vu=false; r.guard=r.x; r.gz=[26,17,10][i]; });
    sh.pret?.(u,s,m); b.mode='held'; b.x=.12; b.y=CFG.ball; b.z=-.75; trails.forEach(t=>t.p.length=0);
    auraU.uA.value.set(sh.fire[0]); auraU.uB.value.set(sh.fire[1]); auraU.uC.value.set(sh.fire[2]); auraU.uTw.value=sh.tw||0; S.cam.cut=true; }
  if(u.stage===0&&u.t>=SUP.cut){ u.stage=1; u.t=0; m.f.play('windup',.5,{stay:true}); u.pal?.f.play('windup',.5,{stay:true}); hiss(.8,.4,'bandpass',200,2400,2); S.cam.cut=true; }
  if(u.stage===1){ if(art()<.35) puff(b.x+(art()-.5)*2.4,.05,b.z+(art()-.5)*1.6,1,{s:.05,k:3,c:0x1d2350,up:2.2,g:-.15,v:.6,l:.7}); if(art()<.3) puff(b.x+(art()-.5)*2,.02,b.z+(art()-.5)*1.2,1,{s:.2,c:0xffffff,up:.5,v:.9,l:.6}); if(u.t>=SUP.run){ u.stage=2; u.t=0; u.touch=false; m.f.play('volee',1,{stay:true}); if(u.pal){ u.pal.f.play('volee',1,{stay:true}); u.pal.x=.98; u.pal.z=.02; u.pal.f.yaw=.42; } S.cam.cut=true; } }
  if(u.stage===2){ // la semelle fonce vers nous, puis le pied écrase le ballon et le tient quelques images
    const e=u.t<SUP.sole?.40*u.t/SUP.sole:.42+.5*(u.t-SUP.sole)/(SUP.hit-SUP.sole); for(const o of [m,u.pal]) if(o?.f.act) o.f.act.e=e; m.f.big[0]=u.t<SUP.sole?1.15+1.35*ease(u.t/SUP.sole):1.18; m.f.group.updateMatrixWorld(true);
    if(u.t>=SUP.sole){ ballG.quaternion.identity(); if(!u.touch){ u.touch=true; ballM.rotation.set(0,.4,0); u.pal?.f.group.updateMatrixWorld(true); S.cam.cut=true; sfx.boom(); S.shake=1; shockT=0; } const p=piedDe(m.f,0,.03,-.19); b.x=p.x+(u.pal?.12:0); b.y=p.y+.09; b.z=p.z-.15; const q=1-.35*clamp((u.t-SUP.sole)/(SUP.hit-SUP.sole)); ballM.scale.set(1.3*lerp(1,1.16,q),1.3*lerp(1,1.16,q),1.3*lerp(1,.56,q)); }
    ballG.visible=u.t>=SUP.sole;
    if(u.t>=SUP.hit){ u.stage=3; u.t=0; ballG.visible=true; m.f.big[0]=1; ballM.scale.set(1.3,1.3,1.3); S.bg=1; aura.forEach(a=>a.quaternion.identity()); ballOnTop(!!sh.aura); u.d=sh.duree; sfx.fly(u.d); sfx.roar(u.d); puff(b.x,.05,b.z,16,{s:.34,c:0xfff3dc,v:4,up:1.1,l:.7}); puff(b.x,.1,b.z,14,{s:.1,k:2,c:0x5d8a3c,v:5,up:1.6}); u.x0=b.x; u.y0=b.y; u.z0=b.z; S.jump=1.2; S.cam.cut=true; } }
  if(u.stage===3){ const k=clamp(u.t/u.d), e=k<.75?k*1.06:lerp(.795,1,(k-.75)/.25), ox=b.x, oy=b.y, oz=b.z; u.k=k; b.mode='super';
    b.z=lerp(u.z0,S.goalZ-.9,e); sh.vole(u,s,b,e,k,rt);
    if(!u.eteint){ trails[0].col.set(sh.fire[1]); trails[0].w=.24; trails[0].add(b.x,b.y,b.z); } V3.set(ox-b.x,oy-b.y,oz-b.z); if(V3.lengthSq()>1e-6){ Q.setFromUnitVectors(S3.set(0,0,1),V3.normalize()); aura.forEach(a=>a.quaternion.slerp(Q,.5)); }
    aura.forEach(a=>{ a.visible=!!sh.aura&&!u.eteint; a.position.set(b.x,b.y,b.z); a.scale.setScalar(sh.aura||1); }); auraU.uK.value=min(1,.7+k*8);
    for(const r of S.guards) if(!r.free&&b.z<r.z+1.2&&r.f.act?.name!=='blown'&&!r.vu){ if(sh.garde){ r.vu=true; sh.garde(r,u,b); } else if(sh.souffle){ r.f.play('blown',1.3,{dir:r.x>b.x?-1:1,stay:true}); r.guard=null; r.px=r.x+sign(r.x-b.x||1)*4; r.leave=true; r.v=-7; puff(r.x,.5,r.z,6,{s:.26,c:0xfff0cf,v:3.2,up:1,l:.6}); puff(r.x,.5,r.z,9,{s:.07,k:2,c:sh.fire[1],v:5,up:2,l:.6}); } else r.f.play('leap',.7); }
    sh.gardien?sh.gardien(u,s,k,rt):plonge(s,k,rt);
    if(k>=1){ aura.forEach(a=>a.visible=false); ballOnTop(false); S.kz=0; FX.uF.value.set(1,1,1,calm?0:.9); scored(); } } }
