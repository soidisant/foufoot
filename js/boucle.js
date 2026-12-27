'use strict';
/* ============ 16. Boucle ============ */
let last=0, acc=0, manual=false, slowF=0, seen=0; const cout=[];
// Vrai temps de travail d'une image, du début de l'image à la fin du dessin. Sur batterie faible le navigateur bride à 30 images/s : ce n'est pas un appareil lent, on ne dégrade rien
function chrono(t){ const gl=renderer.getContext(), f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); if(!f){ cout.push(99); return; } gl.flush(); const lire=()=>{ const n=performance.now()-t; if(n<80&&gl.getSyncParameter(f,gl.SYNC_STATUS)!==gl.SIGNALED) setTimeout(lire,1); else { gl.deleteSync(f); cout.push(n); } }; setTimeout(lire,0); }
function frame(t){ requestAnimationFrame(frame); const d=min(.05,(t-last)/1000||0); last=t; bodyFrame(); labFrame(d); if(hold>0) pret(d); const stop=manual||paused; if(!stop){ acc+=d; while(acc>=CFG.step){ tick(CFG.step); acc-=CFG.step; } }
  render(stop?0:d); if(++seen>60&&!stop){ slowF=lerp(slowF,d,.04); if(slowF>.024&&((S.dpr||2)>1||film.on)) if(cout.length<9) chrono(t); else if(cout.sort((a,b)=>a-b)[4]<15){ cout.length=0; slowF=0; seen=-300; } else { cout.length=0; const q=S.dpr||(film.on?1.6:2); if(q>1.3||!film.on) S.dpr=max(1,q-.35); else film.on=false; slowF=0; seen=0; const cut=S.cam.cut; resize(); S.cam.cut=cut; } } }
applyTheme(0); S.seed=(Math.random()*1e9)|0; rnd=mulberry(S.seed); resize(); lineUp(); jaugesNeuves(); S.camZ=cam.D; S.tail=.8; for(let i=0;i<30;i++) tick(CFG.step);
window.__game={ S, joueurs, joueur, renforts, SHOTS, JAUGE, film, THREE, scene, camera, renderer, cam, mates, rivals, keeper, press, step(n=1){ for(let i=0;i<n;i++) tick(CFG.step); render(CFG.step*min(n,30)); return S.phase; },
  sim(n=1){ for(let i=0;i<n;i++) tick(CFG.step); return S.phase; }, // sans dessiner : pour les mesures
  setSeed(s){ S.seed=s; rnd=mulberry(s); }, debug:{ TRAIT, GLISSE, FIGE, dire, rit, enPlace, attendre, trace, saveTrace, labStart, labNext, lesson, coach, lessonGo, manual(v){ manual=v; }, bot(b){ robot=b; }, lobTo, closed, judge, home, openMenu, gen, snd, sfx, body, POSE, openCam, camStop, readBody, newPose, bodyRules, startPose, rules:levelRules, level(L){ S.demo=false; $('title').hidden=true; $('hud').hidden=false; $('over').hidden=true; startLevel(L); }, box(){ clearWaves(); S.left=0; S.done=S.total; }, head, sides, goalDist, laneX } };
requestAnimationFrame(t=>{ last=t; $('load').remove(); frame(t); });
