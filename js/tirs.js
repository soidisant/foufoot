'use strict';
/* ============ 15 bis. Tirs au but, à plusieurs sur le même appareil ============
   Chacun son tour face au gardien : cinq tirs, puis mort subite. Tout seul, on tient jusqu'à trois ratés.
   S.tab = { J:[{nom,id,t:[1,0,…]}], tour, i, en:[ceux qui tirent encore], mort, seul } ; phases ajoutées : 'tour' (« À toi… ») et 'bilan'. */
const TAB={ tirs:5, max:6, rates:3, fete:3.3 };
const tirs=$('tirs'), nomDe=i=>`Joueur ${i+1}`, butsDe=j=>j.t.reduce((a,b)=>a+b,0);
let humains=[]; try{ humains=JSON.parse(store.get('humains','[]')); }catch{} if(!Array.isArray(humains)) humains=[]; humains=humains.filter(h=>h&&joueur(h.id)&&typeof h.nom==='string').slice(0,TAB.max); if(!humains.length) humains=[{nom:'',id:'ben'},{nom:'',id:'adrien'}];
const gardeHumains=()=>store.set('humains',JSON.stringify(humains));

/* ---- qui joue ? ---- */
function tirsListe(garde){ const L=$('tirsl'); L.innerHTML=''; humains.forEach((h,i)=>{ const j=joueur(h.id), li=document.createElement('li'), im=document.createElement('img'), n=document.createElement('input'), q=document.createElement('span'), bt=(t,l,f)=>{ const b=document.createElement('button'); b.type='button'; b.textContent=t; b.setAttribute('aria-label',l); b.addEventListener('click',f); return b; };
    const change=s=>()=>{ const k=EFFECTIF.length, a=EFFECTIF.findIndex(d=>d.id===h.id); h.id=EFFECTIF[(a+s+k)%k].id; gardeHumains(); tirsListe([i,s<0?0:1]); };
    im.src=portrait(j); im.alt=''; n.type='text'; n.maxLength=14; n.placeholder=tr(nomDe(i)); n.enterKeyHint='go'; n.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.isComposing){ e.preventDefault(); $('tirsg').click(); } }); n.value=h.nom; n.setAttribute('aria-label',`Nom du joueur ${i+1}`); n.addEventListener('input',()=>{ h.nom=n.value.trim(); gardeHumains(); }); q.textContent=j.d.nom;
    const moins=bt('✕','Retirer ce joueur',()=>{ humains.splice(i,1); gardeHumains(); tirsListe(); const o=[...L.querySelectorAll('.ote')][min(i,humains.length-1)]; (o?.disabled||!o?$('tirsg'):o).focus(); }); moins.className='ote'; moins.disabled=humains.length<2; li.append(bt('‹','Personnage précédent',change(-1)),im,bt('›','Personnage suivant',change(1)),n,q,moins); L.append(li); });
  $('tirsp').disabled=humains.length>=TAB.max; $('tirsp').hidden=humains.length>=TAB.max; $('tirsr').textContent=humains.length>1?'Cinq tirs chacun, puis mort subite':'Tout seul : trois ratés, et c\'est fini'; if(garde) L.children[garde[0]]?.querySelectorAll('button')[garde[1]]?.focus(); }
function ouvreTirs(){ tirsListe(); $('tirsc').hidden=body.live; tirs.showModal(); tirs.scrollTop=0; $('tirsg').focus(); }
$('tirb').addEventListener('click',ouvreTirs);
$('tirsp').addEventListener('click',()=>{ const pris=humains.map(h=>h.id), d=EFFECTIF.find(d=>!pris.includes(d.id))||EFFECTIF[0]; humains.push({nom:'',id:d.id}); gardeHumains(); tirsListe(); if($('tirsp').hidden) $('tirsg').focus(); });
$('tirsg').addEventListener('click',()=>{ tirs.close(); audioInit(); tabStart(); }); $('tirsc').addEventListener('click',()=>{ tirs.close(); openCam(false,false,true); }); $('tirsx').addEventListener('click',()=>tirs.close());
tirs.addEventListener('close',()=>(S.demo&&!body.on?$('tirb'):view).focus({preventScroll:true}));

/* ---- la séance ---- */
function tabOff(){ if(!S.tab) return; S.tab=null; document.body.classList.remove('tab'); for(const i of ['tabs','tabq','tabb']) $(i).hidden=true; aligne(titulaires()); }
function tabStart(){ if(body.live){ body.on=true; document.body.classList.add('cam'); body.seen=performance.now(); } if(camd.open) camd.close(); tidy(); robot=null; const n=humains.length;
  Object.assign(S,{ demo:false, bodyGame:body.on, level:1, R:rulesFor(1), lives:3, score:0, combo:0, why:{}, passes:{}, left:0, total:0, done:0, tut:9, learn:{out:1,sup:1,shot:1,mark:1,pass:1,dec:1,feint:1}, seed:(Math.random()*1e9)|0 }); rnd=mulberry(S.seed); S.rival=RIVALS[S.seed%RIVALS.length]; keeper.f.pal=keeperPal(S.seed%RIVALS.length); applyTheme(S.seed%THEMES.length);
  for(const h of humains) if(h.nom) NOMS.add(h.nom);
  S.tab={ J:humains.map((h,i)=>({ nom:h.nom||nomDe(i), id:h.id, t:[] })), tour:0, i:0, en:humains.map((_,i)=>i), mort:false, seul:n===1 }; clearTimeout(titleT); for(const i of ['title','over']) $(i).hidden=true; $('hud').hidden=false; document.body.classList.add('tab'); view.focus({preventScroll:true}); sfx.whistle(2); note('tirs',{n}); tabTour(); }
// le suivant s'avance : on attend qu'il soit prêt
function tabTour(){ const T=S.tab, j=T.J[T.i], autres=[...T.J.map(o=>o.id),...DEPART].filter((id,i,l)=>id!==j.id&&l.indexOf(id)===i); S.level=1+T.tour; S.R=rulesFor(S.level); tabScene([autres[0],autres[1],j.id,autres[2],autres[3]]); setPhase('tour'); dire(me().f,.9); me().f.face=me().d.joie;
  $('tabq').hidden=false; $('tabb').hidden=true; $('tabn').textContent=T.seul?'À toi !':`À toi, ${j.nom} !`; $('tabt').textContent=T.mort?'Mort subite':T.seul?`Tir ${T.tour+1}`:`Tir ${T.tour+1} sur ${TAB.tirs}`; tabScore(); }
function tabScene(ids){ clearWaves(); finFaute(); rangeFete(); Object.assign(S,{ party:0, duel:null, guards:[], bonus:null, faute:null, goalZ:null, speed:0, fade:0, fadeTo:0, carrier:2 }); aligne(ids); videJauges(); lineUp(); if(filet.bouge) filet.pose(); mates.forEach((o,i)=>{ o.f.on=i===2; o.f.base='idle'; }); const m=me(); m.x=0; keeper.f.on=false; S.goalZ=m.z-.66-11; trails.forEach(t=>t.p.length=0); Object.assign(S.ball,{mode:'feet',x:.13,y:CFG.ball,z:m.z-.7,lob:false,suit:null}); S.cam.cut=true; }
function tabTir(){ $('tabq').hidden=true; penalty(); S.duel.side=S.tab.tour%2?1:-1; }
// un tir vient de finir : au suivant, ou le bilan
function tabSuite(ok){ const T=S.tab, J=T.J; J[T.i].t.push(ok); note('tirfini',{i:T.i,ok}); S.duel=null;
  if(T.seul){ if(J[0].t.filter(v=>!v).length>=TAB.rates) return tabBilan(); T.tour++; return tabTour(); }
  if(!T.mort){ const reste=j=>TAB.tirs-j.t.length, a=J.findIndex((j,i)=>J.every((o,k)=>k===i||butsDe(o)+reste(o)<butsDe(j))); if(a>=0){ T.en=[a]; return tabBilan(); } } // personne ne peut plus le rattraper
  const k=T.en.indexOf(T.i)+1; if(k<T.en.length){ T.i=T.en[k]; return tabTour(); } T.tour++;
  if(T.tour>=TAB.tirs){ if(!T.mort){ const m=max(...J.map(butsDe)); T.en=T.en.filter(i=>butsDe(J[i])===m); } else { const b=T.en.filter(i=>J[i].t.at(-1)); if(b.length) T.en=b; } if(T.en.length===1) return tabBilan(); T.mort=true; }
  T.i=T.en[0]; tabTour(); }
function tabBilan(){ const T=S.tab, J=T.J, rang=J.map((j,i)=>i).sort((a,b)=>(T.en.includes(b)-T.en.includes(a))||butsDe(J[b])-butsDe(J[a])||J[b].t.length-J[a].t.length), g=J[rang[0]]; { const l=[...new Set([...rang.slice(1).map(i=>J[i].id),...DEPART])].filter(id=>id!==g.id).slice(0,4); l.splice(2,0,g.id); tabScene(l); } setPhase('bilan'); S.net=0;
  const b=butsDe(g); let rec=false; if(T.seul){ const k=sk('seance'), vieux=+store.get(k,0)||0; rec=b>vieux; if(rec) store.set(k,b); T.rec=max(b,vieux); } $('tabw').textContent=T.seul?`${b} ${b>1?'buts':'but'} !`:`${g.nom} gagne !`; $('tabp').textContent=T.seul?rec?'Nouveau record !':`Record : ${T.rec} ${T.rec>1?'buts':'but'}`:T.mort?'Victoire à la mort subite':'';
  $('tabl').innerHTML=''; if(!T.seul) rang.forEach(i=>{ const li=document.createElement('li'); li.append(...tabLigne(J[i],1)); $('tabl').append(li); }); $('tabs').hidden=true; $('tabq').hidden=true; $('tabb').hidden=false; $('tabb').querySelector('.main').focus({preventScroll:true}); sfx.whistle(3); sfx.roar(3);
  let r=0; mates.forEach((o,i)=>{ o.f.on=true; if(o===me()){ o.f.play('joy',60,{stay:true,n:0,d:9}); o.f.face=cri(o.d); return; } r++; o.x=(r%2?-1:1)*(r>2?2.5:1.3); o.z=r>2?1.5:.8; o.f.play('joy',60,{stay:true,n:r,d:9}); o.f.face=o.d.joie; rit(o.f,3); }); confetti(0,2.8,me().z,140); }
const tabLigne=(j,fin)=>{ const im=document.createElement('img'), b=document.createElement('b'), p=document.createElement('span'), n=document.createElement('i'), seul=S.tab.seul; im.src=portrait(joueur(j.id)); im.alt=''; b.textContent=j.nom; n.textContent=butsDe(j); p.className='pts'; const l=seul?[...Array(TAB.rates)].map((_,i)=>i<j.t.filter(v=>!v).length?0:2):[...j.t,...Array(max(0,TAB.tirs-j.t.length)).fill(2)]; for(const v of l.slice(-8)){ const e=document.createElement('u'); e.className=v===2?'':v?'but':'non'; p.append(e); } p.setAttribute('role','img'); p.setAttribute('aria-label',`${butsDe(j)} buts`); return [im,b,p,n]; };
function tabScore(){ const T=S.tab, L=$('tabs'); L.hidden=false; L.innerHTML=''; T.J.forEach((j,i)=>{ const li=document.createElement('li'); li.className=(i===T.i?'moi ':'')+(T.en.includes(i)?'':'sorti'); li.append(...tabLigne(j)); L.append(li); }); }
// le résultat s'affiche dès que le ballon est au fond, avant de passer au suivant
function tabMarque(ok){ const j=S.tab.J[S.tab.i]; j.t.push(ok); tabScore(); j.t.pop(); }
$('tabb').addEventListener('click',e=>{ const a=e.target.closest?.('button')?.dataset.t; if(!a) return; if(a==='encore') return tabStart(); home(); if(a==='change') ouvreTirs(); });
