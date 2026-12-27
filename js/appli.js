'use strict';
/* ============ 18. L'appli du téléphone : l'installer sur l'écran d'accueil ============ */
// Android propose l'installation lui-même : on garde sa demande pour notre bouton. Sur iPhone et iPad, rien ne peut l'ouvrir à la place du joueur : le bouton explique le chemin.
const appli={ ouverte:navigator.standalone===true||matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches, demande:null, doigt:matchMedia('(pointer: coarse)').matches };
if(appli.ouverte) document.querySelectorAll('.fs').forEach(x=>x.style.display='none'); // déjà en plein écran
else if('standalone' in navigator&&appli.doigt) $('instb').hidden=false;
addEventListener('beforeinstallprompt',e=>{ if(!appli.doigt) return; e.preventDefault(); appli.demande=e; $('instb').hidden=false; }); // sur ordinateur, le navigateur a déjà son bouton dans la barre d'adresse
addEventListener('appinstalled',()=>{ appli.demande=null; $('instb').hidden=true; });
$('instb').addEventListener('click',async()=>{ const d=appli.demande; if(!d) return $('appd').showModal(); appli.demande=null; $('instb').hidden=true; await d.prompt(); });
$('appx').addEventListener('click',()=>$('appd').close());
/* Sans connexion : sw.js garde une copie du jeu. Une fois la page entière chargée, on lui dit quels fichiers elle a utilisés ; il n'adopte la nouvelle version qu'à ce moment-là.
   Jamais sur l'ordinateur de travail (fichier ouvert ou aperçu de l'éditeur), où une copie gardée cacherait les changements ; pour l'essayer là : ?appli à l'adresse */
if('serviceWorker' in navigator&&location.protocol!=='file:'&&(!LOCALE||new URLSearchParams(location.search).has('appli'))) addEventListener('load',async()=>{ try{ await navigator.serviceWorker.register('sw.js'); const r=await navigator.serviceWorker.ready; await document.fonts.ready; setTimeout(()=>{ if(!window.__game) return; r.active.postMessage({complet:[...performance.getEntriesByType('resource').map(x=>x.name),...[...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(x=>x.href)]}); },2500); }catch{} }); // sans lui, le jeu marche comme avant
