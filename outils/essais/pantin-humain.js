// joueur imparfait : styles de passe, poids qui bascule, pied mal ramené, bras et corps qui bougent
window.HUM=(()=>{ let sd=11; const R=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; }, U=(a,b)=>a+(b-a)*R(), P=puppet; const S0={ base:{...REST}, on:false };
const other=k=>k.endsWith('R')?k.slice(0,-1)+'L':k.slice(0,-1)+'R'; const flip=p=>{ const o={}; for(const k in p) o[/[RL]$/.test(k)?other(k):k==='Lf'?'Rf':k==='Rf'?'Lf':k]=k==='x'||k==='lean'||k==='twist'?-p[k]:p[k]; return o; };
const STY={ exterieur:()=>({outR:U(.38,.6),legR:U(.1,.3),kneeR:-.15}), petit:()=>({outR:U(.24,.34),legR:U(.1,.25),kneeR:-.2}), interieur:()=>({legR:U(.5,.75),kneeR:U(-.25,-.1),outR:U(.05,.22)}), croise:()=>({outL:U(-.5,-.35),legL:U(.45,.6),kneeL:-.1,twist:U(-.3,-.1)}) };
const pass=(style,dir,o={})=>{ const s=STY[style](), sh=o.shift??U(.03,.13), sp=o.speed??U(8,14), hold=U(180,320); let p={...s,x:(S0.base.x||0)+sh,lean:-U(0,.12),speed:sp,Rf:U(-.4,.4),Lf:U(-.4,.4),L:U(.16,.5),R:U(.16,.5)}; if(dir<0) p=flip({...p,x:p.x}); if(dir<0) p.x=(S0.base.x||0)-sh;
 // retour approximatif : appuis un peu écartés, bassin un peu décalé
 const back={...REST,outR:U(0,.16),outL:U(0,.16),x:(S0.base.x||0)*.6+U(-.07,.07),speed:sp}; S0.base=back; const wind=style==='interieur'&&R()<.6?U(120,180):0; if(wind) Object.assign(P,dir<0?{legL:-.35,kneeL:-.6,speed:12}:{legR:-.35,kneeR:-.6,speed:12},o.up||{}); setTimeout(()=>Object.assign(P,p,o.up||{}),wind); setTimeout(()=>Object.assign(P,back),wind+hold); return wind+hold+200; };
const step=dir=>{ const x0=S0.base.x||0, d=-dir*U(.32,.5); Object.assign(P,{speed:11,[dir>0?'outR':'outL']:.38}); setTimeout(()=>Object.assign(P,{x:x0+d*.6}),90); setTimeout(()=>{ S0.base={...REST,x:x0+d}; Object.assign(P,S0.base); },240); return 500; };
let k=0; const idle=setInterval(()=>{ if(!S0.on) return; k++; const b=S0.base; }, 100);
return { S0,U,R,pass,step,STY,seed(s){ sd=s; },rest(){ S0.base={...REST}; Object.assign(P,REST); } }; })(); 'ok'
