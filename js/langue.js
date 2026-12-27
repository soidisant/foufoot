'use strict';
/* ============ 0. Les langues ============
   Le jeu est écrit en français. Dans une autre langue, chaque texte affiché passe par le tableau js/langues/xx.js, chargé seul.
   Le reste du code n'a pas à y penser : on observe la page, et tout texte ajouté est traduit avant d'être dessiné.
   Pour ajouter une langue : copier un tableau, l'ajouter à LANGS et à la liste des fichiers en haut de index.html. */
const LOC={fr:'fr-FR',en:'en-US',es:'es-ES',ja:'ja-JP',zh:'zh-CN'}[LANG], VIRGULE={ja:'、',zh:'，'}[LANG]||', ', manque=new Set(), NOMS=new Set(); // NOMS : prénoms, jamais traduits
const tr=(()=>{ const D=typeof TEXTES==='undefined'?null:TEXTES; if(!D) return s=>s;
  const NB='\\d+(?:[.,\\u202f\\u00a0]\\d+)*', reNB=new RegExp(NB,'g'), colle=LANG==='ja'||LANG==='zh', vu=new Map();
  const remplit=(m,n,p)=>{ let i=0,j=0; return m.replace(/#(\d)?/g,(_,k)=>n[k?k-1:i++]).replace(/\{(\d)?\}/g,(_,k)=>p[k?k-1:j++]); };
  // phrases à trous : la plus précise d'abord
  const P=Object.keys(D).filter(k=>k.includes('{}')).sort((a,b)=>b.length-a.length).map(k=>{ const t=[]; return { m:D[k], t, re:new RegExp('^'+k.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/#|\{\}/g,q=>{ t.push(q); return q==='#'?`(${NB})`:'(.+?)'; })+'$') }; });
  const cherche=s=>{ if(NOMS.has(s)) return s; if(D[s]!==undefined) return D[s]; const n=[], k=s.replace(reNB,v=>{ n.push(v); return '#'; }); if(D[k]!==undefined) return remplit(D[k],n,[]);
    for(const q of P){ const m=s.match(q.re); if(!m) continue; const nb=[],p=[]; let bon=true; q.t.forEach((t,i)=>{ if(t==='#') nb.push(m[i+1]); else { const r=/\p{L}/u.test(m[i+1])?cherche(m[i+1]):m[i+1]; if(r===null&&!/\.json$/.test(m[i+1])) bon=false; p.push(r??m[i+1]); } }); if(bon) return remplit(q.m,nb,p); }
    for(const [sep,joint] of [[/(?<=[.!?])\s+/,colle?'':' '],[/\.\s+/,colle?'。':'. '],[/,\s+/,VIRGULE]]){ const l=s.split(sep); if(l.length<2) continue; const r=l.map(cherche); if(r.every(v=>v!==null)) return r.join(joint); } // plusieurs phrases, ou une liste
    return null; };
  return s=>{ if(!s||!/\p{L}/u.test(s)) return s; let r=vu.get(s); if(r===undefined){ const [,a,c,z]=s.match(/^(\s*)([\s\S]*?)(\s*)$/); r=cherche(c.replace(/\s+/g,v=>/[\u202f\u00a0]/.test(v)?v:' ')); if(r===null){ manque.add(c); r=s; } else r=a+r+z; if(vu.size>3000) vu.clear(); vu.set(s,r); } return r; }; })();
function traduit(n){ if(n.nodeType===3){ if(n._t===n.data) return; const r=tr(n.data); if(r!==n.data) n.data=r; n._t=r; return; } if(n.nodeType!==1||n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='OPTION') return;
  const a=n.getAttribute('aria-label'); if(a&&n._a!==a){ const r=tr(a); n._a=r; if(r!==a) n.setAttribute('aria-label',r); } for(const c of n.childNodes) traduit(c); }
if(LANG!=='fr'){ traduit(document.body); new MutationObserver(L=>{ for(const m of L){ if(m.type==='childList') m.addedNodes.forEach(traduit); else traduit(m.target); } }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label']}); }
document.documentElement.classList.remove('attend');
/* Le choix : gardé pour la prochaine fois, puis la page se recharge avec le bon tableau */
{ const e=document.getElementById('langue'); for(const k in LANGS){ const o=new Option(LANGS[k],k,k===LANG,k===LANG); o.lang=k; e.append(o); } e.setAttribute('aria-label',e._a=tr('Langue'));
  e.addEventListener('change',()=>{ try{ localStorage.setItem('foufoot.langue',e.value); }catch{} const u=new URL(location.href); u.searchParams.delete('lang'); try{ localStorage.getItem('foufoot.langue')===e.value||u.searchParams.set('lang',e.value); }catch{ u.searchParams.set('lang',e.value); } u.href===location.href?location.reload():location.replace(u.href); }); }
