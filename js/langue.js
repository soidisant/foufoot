'use strict';
/* ============ 0. Les langues ============
   Le jeu est écrit en français. Dans une autre langue, chaque texte affiché passe par le tableau js/langues/xx.js, chargé seul.
   Le reste du code n'a pas à y penser : on observe la page, et tout texte ajouté est traduit avant d'être dessiné.
   Pour ajouter une langue : copier un tableau, l'ajouter à LANGS et à la liste des fichiers en haut de index.html. */
const manque=new Set(), NOMS=new Set(Object.values(LANGS)), TABLES={fr:null}; // NOMS : prénoms et noms des langues, jamais traduits
if(LANG!=='fr'&&typeof TEXTES!=='undefined') TABLES[LANG]=TEXTES;
let LOC, VIRGULE, tr;
function regleLangue(){ LOC={fr:'fr-FR',en:'en-US',es:'es-ES',ja:'ja-JP',zh:'zh-CN'}[LANG]; VIRGULE={ja:'、',zh:'，'}[LANG]||', '; tr=traducteur(TABLES[LANG]); }
function traducteur(D){ if(!D) return s=>s;
  const NB='\\d+(?:[.,\\u202f\\u00a0]\\d+)*', reNB=new RegExp(NB,'g'), colle=LANG==='ja'||LANG==='zh', vu=new Map();
  const remplit=(m,n,p)=>{ let i=0,j=0; return m.replace(/#(\d)?/g,(_,k)=>n[k?k-1:i++]).replace(/\{(\d)?\}/g,(_,k)=>p[k?k-1:j++]); };
  // phrases à trous : la plus précise d'abord
  const P=Object.keys(D).filter(k=>k.includes('{}')).sort((a,b)=>b.length-a.length).map(k=>{ const t=[]; return { m:D[k], t, re:new RegExp('^'+k.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/#|\{\}/g,q=>{ t.push(q); return q==='#'?`(${NB})`:'(.+?)'; })+'$') }; });
  const cherche=s=>{ if(NOMS.has(s)) return s; if(D[s]!==undefined) return D[s]; const n=[], k=s.replace(reNB,v=>{ n.push(v); return '#'; }); if(D[k]!==undefined) return remplit(D[k],n,[]);
    for(const q of P){ const m=s.match(q.re); if(!m) continue; const nb=[],p=[]; let bon=true; q.t.forEach((t,i)=>{ if(t==='#') nb.push(m[i+1]); else { const r=/\p{L}/u.test(m[i+1])?cherche(m[i+1]):m[i+1]; if(r===null&&!/\.json$/.test(m[i+1])) bon=false; p.push(r??m[i+1]); } }); if(bon) return remplit(q.m,nb,p); }
    for(const [sep,joint] of [[/(?<=[.!?])\s+/,colle?'':' '],[/\.\s+/,colle?'。':'. '],[/,\s+/,VIRGULE]]){ const l=s.split(sep); if(l.length<2) continue; const r=l.map(cherche); if(r.every(v=>v!==null)) return r.join(joint); } // plusieurs phrases, ou une liste
    return null; };
  return s=>{ if(!s||!/\p{L}/u.test(s)) return s; let r=vu.get(s); if(r===undefined){ const [,a,c,z]=s.match(/^(\s*)([\s\S]*?)(\s*)$/); r=cherche(c.replace(/\s+/g,v=>/[\u202f\u00a0]/.test(v)?v:' ')); if(r===null){ manque.add(c); r=s; } else r=a+r+z; if(vu.size>3000) vu.clear(); vu.set(s,r); } return r; }; }
regleLangue();
function traduit(n){ if(n.nodeType===3){ if(n._t===n.data) return; n._f=n.data; const r=tr(n.data); if(r!==n.data) n.data=r; n._t=r; return; } if(n.nodeType!==1||n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='OPTION') return;
  const a=n.getAttribute('aria-label'); if(a&&n._a!==a){ n._af=a; const r=tr(a); n._a=r; if(r!==a) n.setAttribute('aria-label',r); } for(const c of n.childNodes) traduit(c); }
let guette=false; function surveille(){ traduit(document.body); if(guette) return; guette=true; new MutationObserver(L=>{ for(const m of L){ if(m.type==='childList') m.addedNodes.forEach(traduit); else traduit(m.target); } }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label']}); }
if(LANG!=='fr') surveille();
document.documentElement.classList.remove('attend');
/* Le choix : gardé pour la prochaine fois, puis la page se recharge avec le bon tableau */
{ const e=document.getElementById('langue'); for(const k in LANGS){ const o=new Option(LANGS[k],k,k===LANG,k===LANG); o.lang=k; e.append(o); } e.setAttribute('aria-label','Langue'); traduit(e);
  e.addEventListener('change',()=>{ try{ localStorage.setItem('foufoot.langue',e.value); }catch{} const u=new URL(location.href); u.searchParams.delete('lang'); try{ localStorage.getItem('foufoot.langue')===e.value||u.searchParams.set('lang',e.value); }catch{ u.searchParams.set('lang',e.value); } u.href===location.href?location.reload():location.replace(u.href); }); }
/* En pause : la langue change sans recharger la page, le match reste où il en est. Chaque texte se souvient du français d'où il vient (n._f, n._af) ; on y revient, puis on traduit.
   Rend false si le tableau n'a pas pu être chargé (pas de réseau) : rien ne change. */
let langueVoulue=LANG; const auChangement=[]; // à prévenir : ce qui est dessiné hors de la page (les panneaux du stade)
function auFrancais(n){ if(n.nodeType===3){ if(n._f!==undefined&&n._t===n.data&&n._f!==n.data) n.data=n._f; n._t=undefined; return; } if(n.nodeType!==1||n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='OPTION') return;
  const a=n.getAttribute('aria-label'); if(a){ if(n._af!==undefined&&n._a===a&&n._af!==a) n.setAttribute('aria-label',n._af); n._a=undefined; } for(const c of n.childNodes) auFrancais(c); }
async function changeLangue(k){ langueVoulue=k; const deja=TABLES[k]!==undefined; if(TABLES[k]===undefined){ const s=document.createElement('script'); s.src=TRADUCTIONS[k]; const ok=await new Promise(f=>{ s.onload=()=>{ TABLES[k]=TEXTES; f(true); }; s.onerror=()=>f(false); document.head.append(s); }); s.remove(); if(!ok) return langueVoulue!==k; }
  if(langueVoulue!==k||(k===LANG&&deja)) return true; LANG=k; document.documentElement.lang=k==='zh'?'zh-Hans':k; if(k==='zh'&&!document.querySelector('link[href*="Noto+Sans+SC"]')){ const l=document.createElement('link'); l.rel='stylesheet'; l.crossOrigin=''; l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@900&display=swap'; document.head.append(l); }
  auFrancais(document.body); regleLangue(); surveille(); document.getElementById('langue').value=k; for(const f of auChangement) f();
  try{ localStorage.setItem('foufoot.langue',k); }catch{} try{ const u=new URL(location.href); if(u.searchParams.has('lang')){ u.searchParams.delete('lang'); history.replaceState(history.state,'',u.href); } }catch{} return true; }
{ const g=document.getElementById('langs'), marque=()=>{ for(const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.langue===LANG); }; for(const k in LANGS){ const b=document.createElement('button'); b.type='button'; b.dataset.act='langue'; b.dataset.langue=k; b.lang=k==='zh'?'zh-Hans':k; b.textContent=LANGS[k]; g.append(b); } marque(); auChangement.push(marque); }
