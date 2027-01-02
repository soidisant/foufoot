'use strict';
/* Le gardien de l'appli : il garde une copie du jeu sur l'appareil, pour jouer sans connexion.
   Avec du réseau, la page vient toujours du site : une mise à jour arrive dès la première ouverture. La copie ne sert que si le réseau manque ou traîne.
   La caméra, sa bibliothèque et la musique ne passent jamais par ici.
   Pour tout arrêter un jour : publier à la place un sw.js qui vide caches.keys() et appelle registration.unregister(). */
const COPIE='foufoot-copie', PAGE=new URL('./',registration.scope).href, NEUVE=PAGE+'?neuve', PATIENCE=5000;
const FIXES=['https://cdn.jsdelivr.net/npm/three@','https://fonts.gstatic.com/'], POLICES='https://fonts.googleapis.com/css2';
const cestMarque=u=>u.href.startsWith(registration.scope)&&u.searchParams.has('v'), aGarder=u=>cestMarque(u)||FIXES.some(f=>u.href.startsWith(f));
const bonne=r=>r.ok&&r.status===200&&r.type!=='opaque';
// mémoire pleine ou cassée : on joue sans copie, au lieu de bloquer la réponse du réseau
const ouvre=async()=>{ const c=await caches.open(COPIE).catch(()=>null); return { match:u=>c?c.match(u).catch(()=>undefined):undefined, put:(u,r)=>c?c.put(u,r).catch(()=>{}):undefined }; };
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{ const r=e.request, u=new URL(r.url); if(r.method!=='GET'||r.headers.has('range')) return;
  if(r.mode==='navigate'){ if(u.href.split(/[?#]/)[0]===PAGE||u.href.split(/[?#]/)[0]===PAGE+'index.html') e.respondWith(page(e,r.url)); }
  else if(u.href.startsWith(POLICES)) e.respondWith(police(e,r)); else if(aGarder(u)) e.respondWith(copie(r)); });
// la page : le site d'abord, la copie s'il ne répond pas. La nouvelle page attend à part : elle ne remplace la copie qu'une fois tous ses fichiers arrivés (message « complet »)
async function page(e,url){ const c=await ouvre(), garde=await c.match(PAGE);
  let tard=false; const site=fetch(url,{cache:'no-cache',credentials:'same-origin'}).then(async r=>{ if(bonne(r)) await c.put(NEUVE,r.clone()); return r; }); e.waitUntil(site.then(()=>tard&&adopte([])).catch(()=>{})); // arrivée après la copie : prête pour la prochaine ouverture
  if(!garde) return site; const r=await Promise.race([site.catch(()=>null),new Promise(ok=>setTimeout(ok,PATIENCE,null))]); if(r?.ok) return r; /* une page d'erreur, même « introuvable », ne vaut pas la copie */ tard=true; return garde; }
async function copie(r){ const c=await ouvre(), g=await c.match(r.url); if(g) return g; const n=await fetch(r); if(bonne(n)) await c.put(r.url,n.clone()); return n; }
async function police(e,r){ const c=await ouvre(), g=await c.match(r.url), n=fetch(r).then(async x=>{ if(bonne(x)) await c.put(r.url,x.clone()); return x; }); if(!g) return n; e.waitUntil(n.catch(()=>{})); return g; }
// la page s'est chargée en entier : on complète la copie, on adopte la nouvelle page si tous les fichiers qu'elle cite sont là, et on jette leurs anciennes versions
addEventListener('message',e=>{ if(e.data?.complet) e.waitUntil(adopte(e.data.complet)); });
async function adopte(liste){ const c=await caches.open(COPIE), prend=async x=>{ if(await c.match(x)) return true; try{ const r=await fetch(x,{mode:'cors',credentials:'omit'}); if(!bonne(r)) return false; await c.put(x,r); return true; }catch{ return false; } };
  const tout=async l=>!(await Promise.all([...new Set(l)].map(prend))).includes(false); if(!await tout(liste.filter(x=>x.startsWith(POLICES)||aGarder(new URL(x))))) return;
  let n=await c.match(NEUVE); if(!n){ if(await c.match(PAGE)) return; try{ n=await fetch(PAGE,{cache:'no-cache'}); }catch{ return; } if(!bonne(n)) return; }
  const texte=await n.clone().text(), trois=[...texte.matchAll(/https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]+?\.min\.js/g)].map(m=>m[0]); // le moteur 3D aussi : sa version peut changer avec la page
  const cites=[...texte.matchAll(/(?:js|css)\/[\w\/-]+\.(?:js|css)\?v=\w+/g)].map(m=>new URL(m[0],PAGE)); if(!cites.length||!await tout(trois)||!await tout(cites.map(u=>u.href))) return;
  await c.put(PAGE,n); await c.delete(NEUVE); const noms=new Map(cites.map(u=>[u.pathname,u.href]));
  for(const q of await c.keys()){ const u=new URL(q.url), v=noms.get(u.pathname); if(v&&v!==u.href) await c.delete(q); } }
