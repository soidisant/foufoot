'use strict';
/* ============ 15 ter. L'atelier : s'entraîner, voir ce que le jeu a compris, garder une trace ============ */
/* Les points du corps et ce que le jeu en a fait, jamais l'image. D'ordinaire, seules les dernières secondes sont gardées, pour le ralenti de l'atelier ;
   avec ?gestes dans l'adresse, les sept dernières minutes restent en mémoire et les boutons « Enregistrer mes gestes » reviennent. */
const trace={ F:[], E:[] };
function noteFrame(t,lm,asp){ trace.asp=asp; trace.F.push({t,lm,keen:body.g.keen,firm:body.g.firm}); while(trace.F[0].t<t-(TRACE?420:12)) trace.F.shift(); while(trace.E.length&&trace.E[0][0]<trace.F[0].t) trace.E.shift(); }
function note(k,v){ if(!body.live) return; const o={}; for(const i in v) if(v[i]!==undefined&&typeof v[i]!=='object') o[i]=typeof v[i]==='number'?+v[i].toFixed(3):v[i]; trace.E.push([+(performance.now()/1000).toFixed(3),k,o]); }
function saveTrace(){ if(!TRACE||!trace.F.length) return ''; const n=new Date, nom=`foufoot-gestes-${n.getHours()}h${String(n.getMinutes()).padStart(2,'0')}m${String(n.getSeconds()).padStart(2,'0')}.json`;
  const F=trace.F.map(f=>[f.t,f.keen||0,+!!f.firm,...(f.lm?Array.from(f.lm,(v,i)=>Math.round(v*(i<99?i%3===2?100:1e4:1e3))):[])]), a=document.createElement('a'), u=URL.createObjectURL(new Blob([JSON.stringify({v:1,asp:trace.asp,lag:body.lag,F,E:trace.E})],{type:'application/json'}));
  a.href=u; a.download=nom; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),9e3); return `Fichier ${nom} enregistré dans tes téléchargements : les points de ton corps, sans image.`; }

// consignes : c = côté (-1 gauche, 1 droite), h = hauteur demandée, lob, bras = piège : lever un bras ne doit rien déclencher
const SERIES={
  tir:{ nom:'Atelier de tir', l:[{c:1},{c:-1},{c:0},{c:1,h:'haut'},{c:-1,h:'haut'},{c:0},{c:1,h:'ras'},{c:-1,h:'ras'},{c:0,h:'haut'},{c:1},...(TRACE?[1,-1,1,-1,1,-1].map(c=>({c,force:1})):[])] }, // en force : seulement quand on enregistre, pour étudier l'élan
  passe:{ nom:'Atelier de passe', l:[{c:1},{c:-1},{bras:1},{c:-1},{c:1},{c:1,lob:1},{bras:1},{c:-1,lob:1},...(TRACE?[1,-1,1,-1].flatMap(c=>[{c,force:1},{c,lob:1}]):[])] } };
SERIES.doigt={ nom:'Atelier de tir', l:[{c:1},{c:-1},{c:0,h:'haut'},{c:1,h:'haut'},{c:-1,h:'haut'},{c:1,h:'ras'},{c:-1,h:'ras'},{c:1},{c:-1,h:'haut'},{c:1,h:'haut'},{c:-1},{c:1,h:'ras'}] };
// au doigt, deux gestes à comparer ; labNotes garde le résultat de chacun, le temps de la visite
const GESTES=[{ nom:'Geste court', dit:'Petit geste : le viseur suit ton doigt, lâche pour tirer' },{ nom:'Geste direct', dit:'Glisse du ballon jusqu\'à la cible, puis lâche' }], labNotes=[];
const TROPD={ wide:'Geste trop large', post:'Geste un peu trop large', over:'Geste trop haut', bar:'Geste un peu trop haut' };
// version locale : la date du fichier s'affiche à l'accueil, pour ne pas la confondre avec le site
if(LOCALE){ const e=document.createElement('p'), [,m,j,,h,n]=document.lastModified.match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)/); e.id='verl'; e.textContent=`Version locale du ${j}/${m} à ${h} h ${n}`; $('title').append(e); }
const HORS={ wide:'à côté du but', post:'sur le poteau', over:'au-dessus du but', bar:'sur la barre' }; // l'atelier ne ramène pas la frappe dans le cadre : on s'y entraîne à doser
const COTE=c=>c<0?'à gauche':c>0?'à droite':'au milieu', HAUTEUR={ haut:'en haut', mi:'à mi-hauteur', ras:'à ras de terre' };
const consigne=(m,q)=>m!=='passe'?q.force?`En force ${COTE(q.c)} : prends ton élan`:`Frappe ${COTE(q.c)}${q.h?`, ${HAUTEUR[q.h]}`:''}`:q.force?`Passe en force ${COTE(q.c)} : prends ton élan`:q.bras?'Lève juste un bras, pieds au sol':q.lob?`Lob ${COTE(q.c)} : finis le pied bien haut`:`Passe du pied ${COTE(q.c)}`;
const labC=$('labc').getContext('2d'), cible=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,transparent:true,map:canvasTex(256,256,c=>{ for(const [r,s] of [[120,'#0b1230'],[110,'#fff'],[80,'#bf3b2d'],[50,'#fff'],[22,'#bf3b2d']]){ c.fillStyle=s; c.beginPath(); c.arc(128,128,r,0,7); c.fill(); } })})); cible.renderOrder=aim.renderOrder-1; cible.visible=false; scene.add(cible);
const labSay=(s,k='')=>{ $('labr').textContent=s; $('labr').dataset.k=k; };

function labOff(){ if(!S.lab) return; S.lab=null; cible.visible=false; $('atelier').hidden=true; document.body.classList.remove('atelier'); }
function labStart(mode,geste=0){ const main=mode==='doigt'; if(main) audioInit(); else { if(!body.live) return; body.on=true; document.body.classList.add('cam','atelier'); body.seen=performance.now(); } if(camd.open) camd.close(); tidy();
  Object.assign(S,{demo:false,bodyGame:!main,level:1,R:rulesFor(1),lives:3,score:0,combo:0,why:{},passes:{},left:0,total:0,done:0,tut:9,learn:{out:1,sup:1,shot:1,mark:1,pass:1,dec:1}}); videJauges(); applyTheme(0);
  clearTimeout(titleT); for(const i of ['title','over','hud']) $(i).hidden=true; $('atelier').hidden=false; $('labe').hidden=true; view.focus({preventScroll:true});
  S.lab={ mode, geste, T:[], ann:0, pl:main?null:recule(), i:-1, res:[], ok:0, quiet:0, wait:0, pk:null, rep:null, got:null, tb:0, up:0 }; document.body.classList.add('atelier'); note('atelier',{mode}); labScene(); $('labt').textContent=SERIES[mode].nom; $('labv').hidden=main; if(main){ $('labq').textContent=GESTES[geste].nom; return labSay(GESTES[geste].dit); } $('labq').textContent='Recule de deux ou trois mètres'; put('labplace','',()=>labSay('Je dois voir tes pieds')); }
// même terrain, même caméra et mêmes règles qu'en match, mais sans gardien, sans défenseur et sans chrono
function labScene(){ kickoff(0); setPhase('box'); S.guards=[]; S.speed=0; S.score=0; S.lives=3; S.fade=S.fadeTo=0; S.goalZ=S.lab.mode!=='passe'&&!S.lab.done?-20:-62; S.lab.wait=0; }
function labNext(){ const L=S.lab, l=SERIES[L.mode].l; L.i++; Object.assign(L,{pk:null,rep:null,got:null,tb:0,up:0,quiet:.5}); if(L.i>=l.length) L.done=true; labScene(); if(L.done) return labEnd(); L.q=l[L.i]; note('consigne',{...L.q,texte:consigne(L.mode,L.q)}); $('labt').textContent=`${SERIES[L.mode].nom}, ${L.i+1} sur ${l.length}`; $('labq').textContent=consigne(L.mode,L.q); labSay(L.mode==='doigt'?GESTES[L.geste].dit:'À toi'); }
function labEnd(){ const L=S.lab, n=L.res.filter(r=>r.ok).length, main=L.mode==='doigt'; $('labt').textContent=SERIES[L.mode].nom; $('labq').textContent=`${n} sur ${L.res.length} comme demandé`; labSay('');
  $('labs').innerHTML=''; for(const r of L.res){ const e=document.createElement('li'); e.className=r.ok?'ok':''; const b=document.createElement('b'); b.textContent=r.q; e.append(b,` ${r.g}`); $('labs').append(e); }
  $('labe').querySelector('[data-l=autre]').textContent=main?'Essayer l\'autre geste':L.mode==='tir'?'Passes et lobs':'Tirs'; $('labs').hidden=main; $('labg').hidden=$('labm').hidden=!main; if(main) labBilan(L,n); else $('labw').textContent=TRACE?'Le fichier contient les points de ton corps, sans image. Il reste sur ton appareil.':''; $('labe').hidden=false; const re=$('labe').querySelector('[data-l=refaire]'); $('labe').querySelector('[data-l=garder]').hidden=main; re.classList.toggle('main',main||!TRACE); (TRACE&&!main?$('labe').querySelector('[data-l=garder]'):re).focus({preventScroll:true}); }
// ce que le jeu a compris, comparé à la consigne
function labGot(ok,g,why=''){ const L=S.lab; if(L.got) return; L.got={ok,g}; L.res.push({ok,g,q:$('labq').textContent}); note('compris',{ok:+ok,texte:g}); labSay(g+(why?`. ${why}`:''),ok?'ok':'no'); (ok?sfx.good:sfx.early)(); }
const labBusy=()=>!!S.lab&&(S.lab.done||S.lab.i<0||S.lab.quiet>0||!!S.lab.got||!!S.lab.tb);
// de combien le ballon part avant ou après le bout du geste
function labGap(tb){ let b=null; for(const f of trace.F) if(f.k?.hit&&f.t>tb-.7&&f.t<tb+.5&&(!b||f.k.hit>b.k.hit)) b=f; if(!b) return ''; const d=tb-b.t; return abs(d)<.05?'Ballon parti pile au bout de ton geste':`Ballon parti ${abs(d).toFixed(2).replace('.',LANG==='fr'||LANG==='es'?',':'.')} s ${d<0?'avant':'après'} le bout de ton geste`; }
function labTick(dt,rt){ const L=S.lab, now=performance.now()/1000, main=L.mode==='doigt'; if(main&&S.duel&&S.duel.vu!==L.i){ S.duel.vu=L.i; S.duel.cam=max(0,L.i)%3; S.duel.side=L.i%2?-1:1; S.cam.cut=true; } /* les cadrages du match, tour à tour */ keeper.x=99; keeper.f.on=false; if(S.phase==='goal') S.net+=dt; if(L.done) return;
  if(L.i<0&&main){ if((L.ok+=rt)>2.4) labNext(); return; }
  if(L.i<0){ L.ok=enPlace(L.pl,true)?L.ok+rt:0; put('labplace',body.feet&&body.g.mal?'Recule : ta tête sort de l\'image':body.feet?'Je t\'attends, prends ton temps':'Je dois voir tes pieds',v=>labSay(v)); if(L.ok>.4) labNext(); return; } L.quiet=max(0,L.quiet-rt);
  if(L.tb&&!L.got){ // le geste a été pris : on attend que le ballon arrive
    if(L.mode==='passe'){ if(now-L.tb>.78) labGot(!L.q.bras&&(L.dir===L.q.c&&(L.q.force||L.lob===!!L.q.lob)),`Compris : ${L.lob?'lob':'passe'} ${COTE(L.dir)}`); }
    else if(S.phase!=='shot'){ const s=S.shot, c=abs(s.tx)<.9?0:sign(s.tx), h=s.ty<.55?'ras':s.ty>1.5?'haut':'mi'; const rate=HORS[s.res]; labGot((L.q.force||!rate)&&c===L.q.c&&(!L.q.h||L.q.h===h),`Compris : ${COTE(c)}, ${rate??HAUTEUR[h]}`,main?(rate?TROPD[s.res]:''):rate?TROP[s.res]:labGap(L.tb)); if(main) L.T[L.i]={...L.T[L.i],tx:s.tx,ty:s.ty,ok:L.got.ok}; } }
  if(L.got){ L.wait+=rt; if(L.tb&&!main&&!L.rep&&L.wait>.25) L.rep={a:L.tb-.75,b:L.tb+.5,t:0}; const end=main?1.5:L.tb?4.4:1.6; if(L.wait>end-.35) S.fadeTo=1; if(L.wait>end) labNext(); return; }
  if(L.quiet>0||L.tb||main) return; const g=body.g, k=g?.K.live;
  if(L.mode==='tir'){ if(k&&(k.sc>.6||k.lift>.3)){ const p=L.pk??={sc:0,lift:0,dx:0,calm:0}; p.calm=0; p.sc=max(p.sc,k.sc); p.lift=max(p.lift,k.lift); if(abs(k.dx)>abs(p.dx)) p.dx=k.dx; } // un geste vu mais pas compté : dire pourquoi
    else if(L.pk&&(L.pk.calm+=rt)>.35){ const p=L.pk; L.pk=null; note('refus',p); labSay(p.sc<1.1?'Vu, mais geste trop petit. Refais-le plus grand':'Vu, mais pas compté. Refais-le','no'); } }
  else if(L.q.bras&&g){ L.up=max(g.arm[0].r,g.arm[1].r)>.3?L.up+rt:0; if(L.up>1.6) labGot(true,'Rien n\'est parti, c\'est bien'); } }
// appelé quand un geste devient une action
function labFire(dir,lob){ const L=S.lab; if(!L||L.tb||L.got||L.i<0) return; L.tb=performance.now()/1000; L.dir=dir; L.lob=!!lob; if(L.q.bras){ L.got=null; } }
$('labe').addEventListener('click',e=>{ const a=e.target.closest?.('button')?.dataset.l, L=S.lab; if(!a||!L) return; if(a==='garder'){ $('labw').textContent=saveTrace(); return; } if(a==='quitter') return home(); if(L.mode==='doigt') return labStart('doigt',a==='autre'?1-L.geste:L.geste); labStart(a==='autre'?(L.mode==='tir'?'passe':'tir'):L.mode); });

/* ---- au doigt : le trait de chaque essai, puis le bilan en image. Les chiffres du bas servent à régler le geste : départ depuis le ballon, trajet, durée ---- */
function labTrait(G,e){ const B=ecranDe(S.ball.x,S.ball.y,S.ball.z), z=G.P.at(-1), r=Math.round; S.lab.T[S.lab.i]={ d:[r(G.x-B[0]),r(G.y-B[1])], t:[r(e.clientX-G.x),r(e.clientY-G.y)], ms:r(z[0]-G.P[0][0]) }; }
const labPoint=q=>({ x:q.c*2.45, y:q.h==='haut'?1.95:q.h==='ras'?.38:1.1 });
function labBilan(L,n){ labNotes[L.geste]=n; const N=L.res.length, c=$('labg'), g=c.getContext('2d'), W=c.width, H=c.height, k=W/11, X=x=>W/2+x*k, Y=y=>H-26-y*k, l=SERIES.doigt.l;
  $('labw').textContent=GESTES.map((q,i)=>labNotes[i]===undefined?'':`${tr(q.nom)} : ${labNotes[i]}/${N}`).filter(Boolean).join(' · '); g.clearRect(0,0,W,H); g.lineCap=g.lineJoin='round'; g.strokeStyle='#1a244638'; g.lineWidth=2; for(let x=-3.6;x<3.7;x+=.4){ g.beginPath(); g.moveTo(X(x),Y(0)); g.lineTo(X(x),Y(BAR)); g.stroke(); } for(let y=.4;y<BAR;y+=.4){ g.beginPath(); g.moveTo(X(-POST),Y(y)); g.lineTo(X(POST),Y(y)); g.stroke(); }
  g.strokeStyle='#1a2446'; g.lineWidth=10; g.beginPath(); g.moveTo(X(-POST),Y(0)); g.lineTo(X(-POST),Y(BAR)); g.lineTo(X(POST),Y(BAR)); g.lineTo(X(POST),Y(0)); g.stroke(); g.lineWidth=4; g.beginPath(); g.moveTo(8,Y(0)); g.lineTo(W-8,Y(0)); g.stroke();
  g.textAlign='center'; g.textBaseline='middle'; L.T.forEach((t,i)=>{ if(!t||t.tx===undefined) return; const p=labPoint(l[i]), a=X(p.x), b=Y(p.y), x=clamp(X(t.tx),24,W-24), y=clamp(Y(t.ty),24,H-24); g.strokeStyle='#bf3b2d'; g.lineWidth=5; g.beginPath(); g.arc(a,b,15,0,7); g.stroke(); g.lineWidth=3; g.setLineDash([7,7]); g.beginPath(); g.moveTo(a,b); g.lineTo(x,y); g.stroke(); g.setLineDash([]); g.fillStyle=t.ok?'#3b744b':'#e9b93c'; g.strokeStyle='#1a2446'; g.beginPath(); g.arc(x,y,20,0,7); g.fill(); g.stroke(); g.fillStyle=t.ok?'#fff':'#1a2446'; g.font='700 24px sans-serif'; g.fillText(i+1,x,y+1); });
  $('labm').textContent=`${L.geste?'D':'C'} ${innerWidth}×${innerHeight} a${L.ann} | `+L.T.map((t,i)=>t?.t?`${i+1}: ${t.d} ${t.t} ${t.ms}`:'').filter(Boolean).join(' | '); }

/* ---- à chaque image : la silhouette en direct, puis le ralenti du geste ---- */
function labFrame(d){ const L=S.lab; if(!L) return; const W=480, q=L.q, on=L.mode!=='passe'&&!L.done&&L.i>=0&&S.goalZ!==null; cible.visible=on; if(on){ const x=q.c*2.45, y=q.h==='haut'?1.95:q.h==='ras'?.38:1.1, z=S.goalZ+.1, k=q.h?.8:1.15; cible.position.set(x,y-dip(x,z),z); cible.scale.set(k,k,1); cible.material.opacity=L.tb?.45:1; }
  if(L.mode==='doigt') return;
  const r=L.rep, asp=trace.asp||4/3; put('labl',r?'Ralenti':'Toi',v=>{ $('labl').textContent=v; }); $('labv').hidden=!!L.done; if(L.done) return; $('labv').classList.toggle('ral',!!r); if(!r){ $('labv').classList.remove('part'); return sketch(labC,W,W,17,asp); }
  r.t+=d*.4; const t=r.a+r.t%(r.b-r.a+.25), F=trace.F, i=F.findIndex(f=>f.t>=min(t,r.b)&&f.lm); if(i<1||!F[i-1].lm) return; const A=F[i-1], B=F[i], u=clamp((t-A.t)/(B.t-A.t||1)), l=new Float32Array(99); for(let j=0;j<99;j++) l[j]=lerp(A.lm[j],B.lm[j],u); const gone=t>=L.tb;
  sketch(labC,W,W,17,asp,l,gone); $('labv').classList.toggle('part',gone); const P=(m,j)=>[W/2+(.5-m[j*3])*W*asp,m[j*3+1]*W]; labC.fillStyle='#8fd3f7'; for(const f of F) if(f.lm&&f.t>r.a&&f.t<t) for(const j of [27,28]){ const [x,y]=P(f.lm,j); labC.beginPath(); labC.arc(x,y,5,0,7); labC.fill(); }
  const at=F.find(f=>f.t>=L.tb&&f.lm)??B, s=S.shot, foot=[27,28].map(j=>P(at.lm,j)).sort((a,b)=>a[1]-b[1])[0], go=max(0,t-L.tb), bx=foot[0]+(L.mode==='tir'?(s?.tx??0)*110:L.dir*420)*go, by=foot[1]+16-(L.mode==='tir'?60+(s?.ty??0)*170:L.lob?500:20)*go; labC.lineWidth=7; labC.strokeStyle='#1a2446'; labC.fillStyle='#fff'; labC.beginPath(); labC.arc(bx,by,20,0,7); labC.fill(); labC.stroke(); }
