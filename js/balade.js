'use strict';
/* ============ 15 ter. Les stades : une balade dans les quatre lieux, à toute heure et en toute saison ============
   Aucun match ici : l'équipe regarde le stade, on tourne autour d'elle au doigt, l'heure se règle ou défile.
   S.bal = { k : le lieu à l'écran, s : la saison, veut : {k,s} qu'on est en train de peindre, h : l'heure (0 à 24), file : le temps passe, pluie, pl : la pluie qui s'installe (0 à 1), yaw, haut : le regard, nu : réglages cachés } ; nul quand la page est fermée.
   Tant que S.bal existe, S.demo est vrai, baladeTick remplace le pas de jeu et cadreBalade la caméra. Les matchs gardent leurs lieux, leurs heures et leur saison à eux. */
const balade=$('balade');
const AUBE={ top:0x3f5f90, mid:0xa890ae, low:0xf0c8a4, g1:0x4a7a4c, g2:0x3f6b44, g3:0x8fa070, crowd:0xc8b8b8, cl:0xf0d2c0, cs:0x8f86a8, haze:0xb0a0b0, key:0xffe6d2, fill:0xd6cce6, rim:0xffd9b8, rimK:.32, sunC:0xfff0d0, stars:0, lamp:.1 },
  BRUNE={ top:0x1a2350, mid:0x5a4470, low:0xc07a5c, g1:0x44604a, g2:0x395343, g3:0x72806a, crowd:0xa593a0, cl:0x9a7890, cs:0x40365e, haze:0x6a5a78, key:0xe2d0d8, fill:0x9d92bc, rim:0xf0b48c, rimK:.42, sunC:0xffe0b0, stars:.35, lamp:.7 };
const SAISONS=[{ n:'Printemps', lever:6.6, coucher:20, haut:.86 },{ n:'Été', lever:5.6, coucher:21.4, haut:.96 },{ n:'Automne', lever:7.4, coucher:18.8, haut:.72 },{ n:'Hiver', lever:8.4, coucher:17.3, haut:.52 }];
const FILE={ jour:2.4, nuit:.9 }; // secondes pour une heure : la nuit passe plus vite
const COULT=['top','mid','low','g1','g2','g3','crowd','cl','cs','haze','key','fill','rim','sunC'], entre=(A,B,k)=>{ if(k<=0) return A; if(k>=1) return B; const o={}; for(const c of COULT) o[c]=melange(A[c],B[c],k); for(const c of ['rimK','stars','lamp']) o[c]=lerp(A[c],B[c],k); return o; };
// les lumières de la journée, calées sur le lever et le coucher de la saison
const lumieresDe=(R,C)=>[[R-1.5,THEMES[3]],[R+.3,AUBE],[R+2.4,THEMES[0]],[C-4.2,THEMES[0]],[C-2,THEMES[1]],[C-.4,THEMES[2]],[C+.55,BRUNE],[C+1.6,THEMES[3]]];
function lumiereA(h,s){ const L=lumieresDe(SAISONS[s].lever,SAISONS[s].coucher); if(h<=L[0][0]||h>=L[7][0]) return THEMES[3]; let i=0; while(h>L[i+1][0]) i++; return entre(L[i][1],L[i+1][1],ease((h-L[i][0])/(L[i+1][0]-L[i][0]))); }
// le soleil se lève derrière nous à droite et se couche en face, un peu à gauche ; la lune prend le relais
function astreA(h,s){ const { lever:R, coucher:C, haut }=SAISONS[s], u=(h-R)/(C-R); if(h>R-1&&h<C+1){ const y=.03+haut*sin(PI*u); return [lerp(2.5,-.40,u),y,lerp(.085,.036,clamp(y/.45))]; } const v=((h-C-1+24)%24)/(22-C+R); return [lerp(1,-.75,v),-.04+.40*sin(PI*v),.03]; }
const nuitA=(h,s)=>h<SAISONS[s].lever-1||h>SAISONS[s].coucher+1;

function baladeLumiere(oui){ const q=S.bal, c=q.h.toFixed(2)+q.s+q.k+q.pl.toFixed(3); if(!oui&&c===q.cle) return; q.cle=c; const T0=teinte(lumiereA(q.h,q.s),LIEUX[q.k]?.sol), A=astreA(q.h,q.s), T={ ...(q.pl>0?entre(T0,averse(T0),q.pl):T0), sunAt:q.pl>.5?[0,0,0]:A }; q.astre=A; LAMPE.value=T.lamp; pavoise(T,S.rival); S.eau=q.pl>.25; paintTheme(T,S.rival,q.pl); }
/* La lumière vient du soleil : les ombres tournent et s'allongent. La nuit, elle vient des projecteurs, comme en match */
const JOURNEE=new THREE.Vector3();
function soleilBalade(){ const q=S.bal, [az,y]=q.astre, k=q.jour, e=max(.42,Math.asin(clamp(y))); JOURNEE.set(sin(az)*cos(e),sin(e),-cos(az)*cos(e)).multiplyScalar(19); sun.target.position.set(0,0,-1); sun.position.set(lerp(7,JOURNEE.x,k),lerp(15,JOURNEE.y,k),lerp(7,JOURNEE.z,k)-1); }

/* ---- la scène : cinq amis debout au bord du rond central ---- */
const BPOSE=[['bras'],['pied',1],['pied'],['bras'],['pied',1]];
function baladeScene(){ tidy(); S.demo=true; S.t=0; S.phase='attack'; kickoff(0); S.speed=0; S.left=0; S.goalZ=-27; mates.forEach((m,i)=>{ const [a,n]=BPOSE[i]; m.x=(i-2)*(camera.aspect<1?.84:1.12); m.z=abs(i-2)*.28; Object.assign(m.f,{on:true,act:null,base:'idle',yaw:(2-i)*.07,lean:0,alt:0,regard:null,face:m.d.face}); m.f.big[0]=1; m.f.play(a,1,{stay:true,n}); m.f.act.t=i*1.7; m.f.group.position.set(m.x,0,m.z); }); Object.assign(S.ball,{mode:'pose',x:-.16,y:CFG.ball,z:-.40}); ballG.visible=ballM.visible=true; ballM.scale.set(1,1,1); S.cam.cut=true; }
function baladeTick(rt){ const q=S.bal, A=atelierLieux; S.clock=(S.clock||0)+rt; S.t+=rt; S.speed=0; if(!q.g) q.lache+=rt;
  if(q.file&&!q.veut){ q.h=(q.h+rt/(nuitA(q.h,q.s)?FILE.nuit:FILE.jour))%24; baladeHeure(); }
  q.pl=abs(q.pl-+q.pluie)<.004?+q.pluie:damp(q.pl,+q.pluie,1.5,rt); q.jour=damp(q.jour,q.pl>.5||nuitA(q.h,q.s)?0:1,2.2,rt); baladeLumiere();
  // le lieu demandé est peint : un voile, on change, le voile se lève
  const v=q.veut, la=!!v&&LIEUX[v.k].pret===cleLieu(v.k); S.fadeTo=la||A.fini?1:0; S.fade=damp(S.fade,S.fadeTo,S.fadeTo?16:7,rt); if(la&&S.fade>.97){ q.veut=null; Object.assign(q,v); vaA(q.k); ciel(1+2*TOUR.indexOf(q.k)); baladeLumiere(true); baladeVu(); }
  q.yaw+=q.va*rt; q.va=damp(q.va,0,3.2,rt); q.bas=damp(q.bas,q.nu?0:1,4,rt); 
  for(const m of mates){ if(art()<rt*.10) art()<.5?rit(m.f,.8):dire(m.f,.7); m.f.tick(rt); } ballG.position.set(S.ball.x,S.ball.y,S.ball.z); bitsTick(rt,0); eauTick(rt,0,mouille()); trails.forEach(t=>t.age(rt,0)); S.shake=0; S.jump=damp(S.jump,0,1.6,rt); S.punch=0; }
function cadreBalade(){ const q=S.bal, n=camera.aspect<1, D=n?9.4:6.6, t=calm?0:clamp((q.lache-2)/4), y=q.yaw+.10*t*sin((S.clock||0)*.16), h=n?1.75:1.5, tv=Math.tan((n?29:23)*PI/180), f=lerp(.93,min(.9,q.sol-.035),q.bas), e=-Math.atan(h/D)-Math.atan((1-2*f)*tv)+q.haut; /* les pieds se posent juste au-dessus des réglages */ tp.set(sin(y)*D,h,cos(y)*D); tl.set(tp.x-sin(y)*cos(e)*20,tp.y+sin(e)*20,tp.z-cos(y)*cos(e)*20); return [n?58:46,0,60]; }

/* ---- la page ---- */
const deuxC=n=>String(n).padStart(2,'0');
function baladeHeure(){ const q=S.bal, m=floor(q.h*60/5)*5%1440; if(m===q.min) return; q.min=m; const t=deuxC(floor(m/60))+':'+deuxC(m%60); $('bao').textContent=t; if(document.activeElement!==$('bah')||q.file) $('bah').value=m; $('bah').setAttribute('aria-valuetext',t); balade.style.setProperty('--h',m/1440); balade.classList.toggle('nuit',nuitA(q.h,q.s)); }
const hexa=c=>'#'+c.toString(16).padStart(6,'0');
function baladeVu(){ const q=S.bal, v=q.veut||q; $('bat').textContent=LIEUX[v.k].nom; balade.classList.toggle('peint',!!q.veut); for(const b of balade.querySelectorAll('[data-lieu]')) b.setAttribute('aria-pressed',b.dataset.lieu===v.k); for(const b of balade.querySelectorAll('[data-saison]')) b.setAttribute('aria-pressed',+b.dataset.saison===v.s); $('bac').setAttribute('aria-pressed',q.pluie); $('bac').querySelector('span').textContent=v.s===3?'Neige':'Pluie'; $('bae').setAttribute('aria-pressed',q.file); $('bae').setAttribute('aria-label',q.file?'Arrêter le temps':'Laisser passer le temps');
  const L=lumieresDe(SAISONS[v.s].lever,SAISONS[v.s].coucher); balade.style.setProperty('--jour',`linear-gradient(90deg,${[[0,THEMES[3]],...L,[24,THEMES[3]]].map(([h,T])=>hexa(melange(T.mid,T.low,.45))+' '+(h/24*100).toFixed(1)+'%').join(',')})`); }
function baladeVa(o){ const q=S.bal, v={ k:q.veut?.k??q.k, s:q.veut?.s??q.s, ...o }; q.veut=v.k===q.k&&v.s===q.s&&LIEUX[q.k].pret===cleLieu(q.k,q.s)?null:v; sfx.feint(); baladeVu(); }
function ouvreBalade(e){ if(S.bal||S.eq||!S.demo) return; audioInit(); S.bal={ k:'college', s:0, veut:null, h:16.5, min:-1, file:!calm, pluie:false, pl:0, yaw:0, va:0, haut:0, sol:.8, lache:9, nu:false, bas:1, jour:1, g:null, cle:'', astre:[0,.5,.04], clavier:e?.isTrusted&&!e.detail }; $('title').hidden=true; document.body.classList.add('balade'); vaA('college'); ciel(1); atelierLieux.attend=true; baladeScene(); baladeLumiere(true); baladeHeure(); baladeVu(); balade.showModal(); baladeMesure(); sfx.swoop(); (S.bal.clavier?$('bae'):balade).focus({preventScroll:true}); }
function fermeBalade(){ if(!S.bal) return; const {clavier}=S.bal; S.bal=null; Object.assign(atelierLieux,{attend:false,fini:false}); tidy(); document.body.classList.remove('balade'); aligne(titulaires()); S.speed=9; S.phase='attack'; S.t=0; applyTheme(0); kickoff(99); $('title').hidden=false; $('title').style.opacity=1; (clavier?$('stadb'):view).focus({preventScroll:true}); }
const baladeMesure=()=>{ if(S.bal) S.bal.sol=balade.querySelector('.panneau').offsetTop/innerHeight; }; addEventListener('resize',baladeMesure);
const baladeNu=v=>{ S.bal.nu=v; balade.classList.toggle('nu',v); };
$('stadb').addEventListener('click',ouvreBalade); balade.addEventListener('close',fermeBalade); $('baf').addEventListener('click',()=>balade.close());
balade.addEventListener('click',e=>{ const b=e.target.closest?.('button'); if(!b||!S.bal) return; if(b.dataset.lieu) baladeVa({k:b.dataset.lieu}); else if(b.dataset.saison) baladeVa({s:+b.dataset.saison}); });
$('bac').addEventListener('click',()=>{ S.bal.pluie=!S.bal.pluie; sfx.feint(); baladeVu(); }); $('bae').addEventListener('click',()=>{ S.bal.file=!S.bal.file; sfx.feint(); baladeVu(); });
$('bah').addEventListener('input',()=>{ const q=S.bal; q.h=+$('bah').value/60; if(q.file){ q.file=false; baladeVu(); } baladeHeure(); });
// le doigt ou la souris font tourner la vue ; un simple appui cache ou montre les réglages
balade.addEventListener('pointerdown',e=>{ mode(e.pointerType==='touch'); const q=S.bal; if(!q||!e.isPrimary||e.button!==0||e.target.closest('.panneau,.tete')) return; q.g={ id:e.pointerId, x:e.clientX, y:e.clientY, yaw:q.yaw, haut:q.haut, t:performance.now(), lx:e.clientX, v:0, loin:false }; q.va=0; });
addEventListener('pointermove',e=>{ const q=S.bal, g=q?.g; if(!g||e.pointerId!==g.id) return; const x=e.clientX-g.x, y=e.clientY-g.y, s=max(innerWidth,innerHeight); if(!g.loin&&hypot(x,y)<9) return; g.loin=true; q.lache=0; const n=performance.now(), d=max(4,n-g.t); g.v=lerp(g.v,(e.clientX-g.lx)/s*2.6/d*1000,.4); g.t=n; g.lx=e.clientX; q.yaw=g.yaw+x/s*2.6; q.haut=clamp(g.haut+y/s*1.4,-.06,.42); });
for(const t of ['pointerup','pointercancel']) addEventListener(t,e=>{ const q=S.bal, g=q?.g; if(!g||e.pointerId!==g.id) return; q.g=null; if(g.loin){ if(performance.now()-g.t<80&&!calm) q.va=clamp(g.v,-2.4,2.4); } else if(t==='pointerup') baladeNu(!q.nu); });
balade.addEventListener('keydown',e=>{ const q=S.bal; if(!q||e.metaKey||e.ctrlKey||e.altKey) return; if(q.nu){ if(e.key==='Escape') e.preventDefault(); if(e.key==='Escape'||e.key==='Enter'||e.key===' '||e.key==='Tab') return baladeNu(false); } if(e.key.toLowerCase()==='m'&&!e.repeat){ audioInit(); mute(); } const v={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.code]; if(!v||e.target===$('bah')) return; e.preventDefault(); mode(false); q.lache=0; if(v[0]) q.va=v[0]*.9; q.haut=clamp(q.haut+v[1]*.04,-.06,.42); });
