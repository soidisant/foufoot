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
