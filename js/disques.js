/* La page Musique : écouter en entier les deux versions du générique, et choisir celle que joue le jeu.
   Elle a son propre lecteur : le générique du jeu se tait tant qu'elle est ouverte (voir generique() dans son.js). */
const disques=$('disques'), platine={ a:null, c:'' }, faces=[...disques.querySelectorAll('section')], face=c=>faces.find(f=>f.dataset.v===c), minutes=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');
function montreDisque(){ for(const f of faces){ const c=f.dataset.v, ici=platine.c===c, joue=ici&&!platine.a.paused, r=f.querySelector('[type=range]'), l=f.querySelector('.lire'), t=ici?platine.a.currentTime:0; f.classList.toggle('joue',joue);
  const e=joue?'Mettre en pause':c==='ja'?'Écouter la version japonaise':'Écouter la version française'; if(l.dataset.dit!==e){ l.dataset.dit=e; l.setAttribute('aria-label',e); }
  if(!r.dataset.tenu) r.value=t; const p=minutes(r.dataset.tenu?+r.value:t)+' / '+minutes(+r.max), s=f.querySelector('.temps'); if(s.textContent!==p) s.textContent=p; r.setAttribute('aria-valuetext',p); } }
function panneDisque(oui){ $('dispanne').textContent=oui?'Ce morceau ne se charge pas. Vérifie ta connexion, puis réessaie.':''; $('dispanne').hidden=!oui; }
function metDisque(c,t){ let a=platine.a; if(!a){ a=platine.a=new Audio(); a.volume=.8; for(const e of ['timeupdate','play','pause','ended']) a.addEventListener(e,montreDisque); a.addEventListener('ended',()=>{ a.currentTime=0; }); a.addEventListener('error',()=>{ if(!a.getAttribute('src')) return; platine.c=''; panneDisque(true); montreDisque(); }); }
  if(platine.c!==c){ platine.c=c; a.src=CHANSONS[c].src; } if(t!==undefined) a.currentTime=t; panneDisque(false); return a; }
function lance(a){ a.play().catch(e=>{ if(e.name!=='AbortError') montreDisque(); }); }
for(const f of faces){ const c=f.dataset.v, r=f.querySelector('[type=range]');
  f.querySelector('.lire').addEventListener('click',()=>{ if(platine.c===c&&!platine.a.paused) platine.a.pause(); else lance(metDisque(c,platine.c===c?undefined:+r.value)); });
  r.addEventListener('input',()=>{ r.dataset.tenu=1; montreDisque(); }); r.addEventListener('change',()=>{ delete r.dataset.tenu; const a=metDisque(c,+r.value); if(a.paused) lance(a); montreDisque(); });
  f.querySelector('[type=radio]').addEventListener('change',()=>chanson(c)); }
$('musb').addEventListener('click',()=>{ if(gen.bloque||performance.now()-gen.eveil<700){ audioInit(); return; } face(gen.c).querySelector('[type=radio]').checked=true; panneDisque(false); montreDisque(); disques.showModal(); disques.scrollTop=0; });
$('disf').addEventListener('click',()=>disques.close());
disques.addEventListener('close',()=>{ platine.a?.pause(); view.focus({preventScroll:true}); });
