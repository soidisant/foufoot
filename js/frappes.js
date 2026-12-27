'use strict';
/* ============ 9 bis. Les super tirs : une frappe par joueur ============ */
const SHOTS = [
  { id:'tir',     name:'Tir',               mult:1 },
  { id:'feuille', name:'Feuille morte',     mult:2, glow:'#8fe3ff', bg:[0xd2e6de,0x1f3f80], fire:[0xfbf6e6,0xa4d2da,0x356fa6] },
  { id:'comete',  name:'La comète',         mult:3, glow:'#ffb21f', bg:[0xf3dca2,0x8a2620], fire:[0xfff0c4,0xe68a30,0xb03a28] },
  { id:'freres',  name:'Tornade jumelle',   mult:5, glow:'#e9b93c', bg:[0xbccb92,0x33245c], fire:[0xfff6dc,0xf2c65a,0xd9622e] },
];
const tirDe=id=>SHOTS.findIndex(s=>s.id===id);

/* ---- super tir : regard, course d'élan, impact, vol ---- */
const SUP={ cut:1.15, run:.8, sole:.24, hit:.66 }, PIED=new THREE.Vector3(), piedDe=(f,x=0,y=-.03,z=-.235)=>PIED.set(x,y,z).applyMatrix4(f.bones[13].matrixWorld);
const superScale=()=>S.sup.fast?1:S.sup.stage===1?.55:S.sup.stage===2?.2:1;
function superTick(dt,rt){ const u=S.sup, s=S.shot, b=S.ball, m=me(), sh=SHOTS[u.n]; u.t+=rt*(u.fast&&u.stage?2.6:1);
  if(u.stage===0&&u.t>.35&&!u.set){ u.set=true; S.goalZ=-46; mates.forEach(o=>o.f.on=false); m.f.on=true; m.x=0; m.z=0; m.f.yaw=0; m.f.lean=0; m.f.face=effort(m.d); m.f.act=null; keeper.x=s.kx; keeper.f.act=null; for(const r of rivals) if(!r.free&&!S.guards.includes(r)) dropRival(r); S.guards.forEach((r,i)=>{ r.x=[-1.1,1.3,.1][i]; r.block=false; r.guard=r.x; r.gz=[26,17,10][i]; });
    if(u.n===3){ const p=u.pal=mates[S.carrier===3?2:3]; p.f.on=true; p.x=1.9; p.z=.1; p.f.act=null; p.f.face=effort(p.d); p.f.yaw=.25; } b.mode='held'; b.x=.12; b.y=CFG.ball; b.z=-.75; trails.forEach(t=>t.p.length=0);
    auraU.uA.value.set(sh.fire[0]); auraU.uB.value.set(sh.fire[1]); auraU.uC.value.set(sh.fire[2]); auraU.uTw.value=u.n===3?1:0; S.cam.cut=true; }
  if(u.stage===0&&u.t>=SUP.cut){ u.stage=1; u.t=0; m.f.play('windup',.5,{stay:true}); u.pal?.f.play('windup',.5,{stay:true}); hiss(.8,.4,'bandpass',200,2400,2); S.cam.cut=true; }
  if(u.stage===1){ if(art()<.35) puff(b.x+(art()-.5)*2.4,.05,b.z+(art()-.5)*1.6,1,{s:.05,k:3,c:0x1d2350,up:2.2,g:-.15,v:.6,l:.7}); if(art()<.3) puff(b.x+(art()-.5)*2,.02,b.z+(art()-.5)*1.2,1,{s:.2,c:0xffffff,up:.5,v:.9,l:.6}); if(u.t>=SUP.run){ u.stage=2; u.t=0; u.touch=false; m.f.play('volee',1,{stay:true}); if(u.pal){ u.pal.f.play('volee',1,{stay:true}); u.pal.x=.98; u.pal.z=.02; u.pal.f.yaw=.42; } S.cam.cut=true; } }
  if(u.stage===2){ // la semelle fonce vers nous, puis le pied écrase le ballon et le tient quelques images
    const e=u.t<SUP.sole?.40*u.t/SUP.sole:.42+.5*(u.t-SUP.sole)/(SUP.hit-SUP.sole); for(const o of [m,u.pal]) if(o?.f.act) o.f.act.e=e; m.f.big[0]=u.t<SUP.sole?1.15+1.35*ease(u.t/SUP.sole):1.18; m.f.group.updateMatrixWorld(true);
    if(u.t>=SUP.sole){ ballG.quaternion.identity(); if(!u.touch){ u.touch=true; ballM.rotation.set(0,.4,0); u.pal?.f.group.updateMatrixWorld(true); S.cam.cut=true; sfx.boom(); S.shake=1; shockT=0; } const p=piedDe(m.f,0,.03,-.19); b.x=p.x+(u.pal?.12:0); b.y=p.y+.09; b.z=p.z-.15; const q=1-.35*clamp((u.t-SUP.sole)/(SUP.hit-SUP.sole)); ballM.scale.set(1.3*lerp(1,1.16,q),1.3*lerp(1,1.16,q),1.3*lerp(1,.56,q)); }
    ballG.visible=u.t>=SUP.sole;
    if(u.t>=SUP.hit){ u.stage=3; u.t=0; ballG.visible=true; m.f.big[0]=1; ballM.scale.set(1.3,1.3,1.3); S.bg=1; aura.forEach(a=>{ a.visible=true; a.quaternion.identity(); }); ballOnTop(true); u.d=u.n===3?1.75:1.45; sfx.fly(u.d); sfx.roar(u.d); puff(b.x,.05,b.z,16,{s:.34,c:0xfff3dc,v:4,up:1.1,l:.7}); puff(b.x,.1,b.z,14,{s:.1,k:2,c:0x5d8a3c,v:5,up:1.6}); u.x0=b.x; u.y0=b.y; u.z0=b.z; S.jump=1.2; S.cam.cut=true; } }
  if(u.stage===3){ const k=clamp(u.t/u.d), e=k<.75?k*1.06:lerp(.795,1,(k-.75)/.25), ox=b.x, oy=b.y, oz=b.z; u.k=k; b.mode='super'; const ez=s.goal?S.goalZ-.9:S.goalZ+.95;
    b.z=lerp(u.z0,ez,e); if(u.n===1){ b.x=lerp(u.x0,s.tx,e)+sin(e*PI*2)*1.3*(1-e); b.y=lerp(u.y0,s.ty,e)+5.4*pow(sin(PI*pow(e,1.25)),1.4)*(1-pow(e,5)); }
    else if(u.n===2){ b.x=lerp(u.x0,s.tx,ease(e)); b.y=lerp(u.y0,min(s.ty,1.3),e)+sin(e*40)*.03; { puff(b.x,.05,b.z+.7,1,{s:.34,c:0xfff0cf,v:1.8,up:.8,l:.75}); puff(b.x,.05,b.z+.6,1,{s:.13,k:3,c:art()<.6?0x7a4a22:0x9a6a34,v:4,up:1.6,l:.7,g:1.1}); if(art()<.6) puff(b.x,.05,b.z+.6,1,{s:.1,k:2,c:0x5d8a3c,v:4,up:1.4,l:.6}); } }
    else { const a=e*30, q=.85*sin(PI*min(1,e*1.15)); b.x=lerp(u.x0,s.tx,e)+cos(a)*q; b.y=lerp(u.y0,1.2,min(1,e*2))+sin(a)*q*.8; trails[1].col.set(sh.fire[1]); trails[1].w=.11; trails[1].add(lerp(u.x0,s.tx,e)-cos(a)*q,lerp(.3,1.2,min(1,e*2))-sin(a)*q*.8,b.z); puff(b.x,b.y,b.z+.6,1,{s:.06,k:2,c:sh.fire[1+floor(art()*2)],v:2.6,up:.6,l:.5}); }
    trails[0].col.set(sh.fire[1]); trails[0].w=.24; trails[0].add(b.x,b.y,b.z); V3.set(ox-b.x,oy-b.y,oz-b.z); if(V3.lengthSq()>1e-6){ Q.setFromUnitVectors(S3.set(0,0,1),V3.normalize()); aura.forEach(a=>a.quaternion.slerp(Q,.5)); }
    aura.forEach(a=>{ a.position.set(b.x,b.y,b.z); a.scale.setScalar([0,.7,1.12,1.2][u.n]); }); auraU.uK.value=min(1,.7+k*8);
    for(const r of S.guards) if(!r.free&&b.z<r.z+1.2&&r.f.act?.name!=='blown'){ if(u.n>1){ r.f.play('blown',1.3,{dir:r.x>b.x?-1:1,stay:true}); r.guard=null; r.px=r.x+sign(r.x-b.x||1)*4; r.leave=true; r.v=-7; puff(r.x,.5,r.z,6,{s:.26,c:0xfff0cf,v:3.2,up:1,l:.6}); puff(r.x,.5,r.z,9,{s:.07,k:2,c:sh.fire[1],v:5,up:2,l:.6}); } else r.f.play('leap',.7); }
    if(k>.68&&!s.dived) keeperDive(); if(s.dived){ keeper.x=damp(keeper.x,s.kt,8,rt); if(u.n===3&&k>.86) keeper.f.act?.name!=='blown'&&keeper.f.play('blown',1.4,{dir:-s.dir,stay:true}); }
    if(k>=1){ aura.forEach(a=>a.visible=false); ballOnTop(false); if(s.goal){ S.kz=0; FX.uF.value.set(1,1,1,calm?0:.9); scored(); } else { sfx.net(); stopped(); } } } }

