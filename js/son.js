'use strict';
/* ============ 8. Son : foule et bruitages fabriqués ici, générique dans musique/. Tout démarre au premier geste ============ */
const snd={ on:store.get('mute','0')!=='1', ctx:null, out:null, crowd:null, noise:null, next:0, beat:0, voix:{}, pret:null };
const flou=(v,a=.1)=>v*(1+a*(Math.random()*2-1)); // deux touches de balle ne sonnent jamais tout à fait pareil
function audioInit(){
  if(snd.ctx){ if(snd.ctx.state!=='running'&&!paused&&!document.hidden) snd.ctx.resume(); return; }
  try{
    const essai=new URLSearchParams(location.search).get('son'), c=snd.ctx=new (window.AudioContext||window.webkitAudioContext)(essai==='large'?{latencyHint:'playback'}:{}); // pour chercher un grésillement sur un téléphone : ?son=large (plus d'avance de calcul), ?son=doux (sans les graves)
    snd.out=c.createGain(); snd.out.gain.value=snd.on?.8:0; const comp=c.createDynamicsCompressor(); if(essai==='doux'){ const h=c.createBiquadFilter(); h.type='highpass'; h.frequency.value=180; snd.out.connect(h); h.connect(comp); } else snd.out.connect(comp); comp.connect(c.destination);
    snd.noise=bruit(c,3);
    const rs=c.createBufferSource(),rf=c.createBiquadFilter(); rs.buffer=snd.noise; rs.loop=true; rf.type='highpass'; rf.frequency.value=2600; snd.rain=c.createGain(); snd.rain.gain.value=0; rs.connect(rf); rf.connect(snd.rain); snd.rain.connect(snd.out); rs.start(0,.7);
    snd.crowd=c.createGain(); snd.crowd.gain.value=0; snd.pub=c.createGain(); snd.pub.connect(snd.out); snd.crowd.connect(snd.pub); snd.pret=tribune();
  }catch{ snd.ctx=null; }
}
function bruit(c,d){ const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate), x=b.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; return b; }

/* ---- la foule : des voix, chacune avec sa hauteur, son accent et sa place dans la tribune, puis l'écho du stade ----
   Une voix = un son de gorge (dent de scie) et un peu de souffle, passés dans les résonances d'une voyelle. Calculé une fois, hors du jeu. */
const VOY={ a:[720,1240,2500], o:[430,830,2400], e:[500,1750,2500], i:[320,2150,2900], ou:[330,760,2300] };
async function choeur(d,dire,{sec=.45,mains=0,souffle=.4,fri=[]}={}){
  const O=window.OfflineAudioContext||window.webkitOfflineAudioContext, sr=32000, o=new O(2,Math.ceil(d*sr),sr), N=bruit(o,3), G=8, R=Math.random;
  const tout=o.createGain(), hp=o.createBiquadFilter(), lp=o.createBiquadFilter(), sc=o.createGain(), ec=o.createGain(), cv=o.createConvolver(); hp.type='highpass'; hp.frequency.value=170; lp.type='lowpass'; lp.frequency.value=4300; lp.Q.value=.3;
  const ir=o.createBuffer(2,sr*1.5,sr); for(let k=0;k<2;k++){ const x=ir.getChannelData(k); let y=0; for(let i=0;i<x.length;i++){ const t=i/sr; y+=.38*((R()*2-1)-y); x[i]=y*exp(-t*3.8)*(t<.018?0:1); } } cv.buffer=ir;
  tout.connect(hp); hp.connect(lp); lp.connect(sc); sc.gain.value=sec; sc.connect(o.destination); lp.connect(cv); cv.connect(ec); ec.gain.value=1-sec*.5; ec.connect(o.destination);
  const src=(g,b)=>{ const s=o.createBufferSource(); s.buffer=N; s.loop=true; s.connect(g); g.connect(b); return s; };
  if(mains) for(let i=0;i<mains;i++){ const f=o.createBiquadFilter(), e=o.createGain(), t=.004+R()*R()*.05; f.type='bandpass'; f.frequency.value=850+R()*1500; f.Q.value=1.6; e.gain.setValueAtTime(.4+R(),t); e.gain.exponentialRampToValueAtTime(.001,t+.05+R()*.03); const s=src(e,f); f.connect(tout); s.start(t,R()*2,.1); }
  else for(let g=0;g<G;g++){ // un coin de tribune : sa voyelle du moment, ses voix, un souffle commun
    const e=o.createGain(), p=o.createStereoPanner?.(), k0=.9+.24*R(), F=[0,1,2].map(k=>{ const f=o.createBiquadFilter(), v=o.createGain(); f.type='bandpass'; f.Q.value=[5,8,9][k]; v.gain.value=[1,.55,.2][k]; e.connect(f); f.connect(v); v.connect(p||tout); return f.frequency; }); if(p){ p.pan.value=(g+.5)/G*1.7-.85; p.connect(tout); }
    const pas=100, n=Math.ceil(d*pas), air=new Float32Array(n), {voyelles,voix}=dire(g,d,R); for(const [t,v] of voyelles) VOY[v].forEach((f,k)=>F[k].setTargetAtTime(f*k0,t,.05));
    for(const mots of voix){ const a=new Float32Array(n), q=new Float32Array(Math.ceil(d*25)); let w=0, f=150; for(const m of mots){ const i0=max(0,floor(m.t*pas)), i1=min(n-1,floor((m.t+m.l)*pas)); for(let i=i0;i<i1;i++){ const u=(i-i0)/pas, v=(i1-i)/pas; a[i]+=m.g*min(1,u/m.att,v/m.rel); air[i]+=a[i]; } }
      let z=0; for(let i=0;i<q.length;i++){ const t=i/25; while(z<mots.length-1&&t>mots[z].t+mots[z].l) z++; const m=mots[z]; if(m) f=m.f(clamp((t-m.t)/m.l)); w=w*.7+(R()*2-1)*.022; q[i]=f*(1+w); }
      const s=o.createOscillator(), v=o.createGain(); s.type='sawtooth'; s.frequency.setValueCurveAtTime(q,0,d-.01); v.gain.setValueCurveAtTime(a,0,d-.01); s.connect(v); v.connect(e); s.start(); }
    const h=o.createGain(); for(let i=0;i<n;i++) air[i]*=souffle; h.gain.setValueCurveAtTime(air,0,d-.01); src(h,e).start(0,R()*2); if(g%3===2) await new Promise(r=>setTimeout(r)); } // on rend la main au jeu
  for(const t of fri) for(let g=0;g<10;g++){ const f=o.createBiquadFilter(), e=o.createGain(), t0=t+R()*.05; f.type='bandpass'; f.frequency.value=2600+R()*1300; f.Q.value=.7; e.gain.setValueAtTime(0,t0); e.gain.linearRampToValueAtTime(.55,t0+.045); e.gain.linearRampToValueAtTime(0,t0+.1); const s=src(e,f); f.connect(tout); s.start(t0,R()*2,.12); } // les « f » : de l'air entre les dents
  const b=await o.startRendering();
  let m=0; for(let k=0;k<2;k++) for(const v of b.getChannelData(k)) if(abs(v)>m) m=abs(v); const q=.9/(m||1); for(let k=0;k<2;k++){ const x=b.getChannelData(k); for(let i=0;i<x.length;i++) x[i]*=q; } return b; }
const gorge=R=>R()<.74?95+R()*95:190+R()*130; // hommes, puis femmes et enfants
const ensemble=(n,{v,retard,d,rel=.3,att=.05,f})=>(g,D,R)=>({ voyelles:v.map(([t,k])=>[t+R()*.05,k]), voix:Array.from({length:n},()=>{ const f0=gorge(R)*1.25*(.9+.2*R()); return [{t:R()*retard,l:min(D-retard-.05,d*(.85+.3*R())),g:.25+.5*R(),att,rel,f:k=>f0*f(k)}]; }) }); // tous le même cri, chacun un peu en avance ou en retard
/* La rumeur du match : la même foule qu'au but, en continu. Quelques voix qui traînent font penser à des fantômes ; ici, quatre éclats
   de foule de dix à soixante voix se recouvrent à tout instant, pris au hasard dans la clameur et dans des gens qui parlent fort. Mesuré : à 3 éclats
   par seconde, la même texture que la clameur ; au-delà de 6, on n'entend plus que du bruit blanc. */
const bavards=(g,D,R)=>{ const V=['a','e','o','a','e','a','o','e'], voyelles=[]; for(let t=0;t<D;t+=.25+R()*.4) voyelles.push([t,V[(R()*V.length)|0]]);
  return { voyelles, voix:Array.from({length:10},()=>{ const f0=gorge(R)*1.3, M=[]; let t=.02+R()*.3; while(t<D-.35){ const l=.12+R()*.3, p=.88+.3*R(), c=R()*.16-.08; M.push({t,l,g:.35+.6*R(),att:.025,rel:.06,f:k=>f0*p*(1+c*k)}); t+=l+.03+R()*.14; } return M; }) }; };
async function rumeur(d,fin,sources){ const O=window.OfflineAudioContext||window.webkitOfflineAudioContext, sr=32000, T=d+fin, o=new O(2,Math.ceil(T*sr),sr), R=Math.random, lp=o.createBiquadFilter(), n=Math.round(T*3); lp.type='lowpass'; lp.frequency.value=5200; lp.Q.value=.3; lp.connect(o.destination);
  for(let i=0;i<n;i++){ const [b,a,z]=sources[i%sources.length], l=.9+R()*.9, t=(i+R())/n*(T+l)-l, s=o.createBufferSource(), v=o.createGain(), p=o.createStereoPanner?.(), k=.8+.42*R(), t0=max(0,t), t1=min(T,t+l), g=(.55+.45*R())*(1+.22*sin(t*2*PI/d*2)); if(t1-t0<.1) continue; // la houle tombe juste au bout de la boucle
    s.buffer=b; s.playbackRate.value=k; v.gain.setValueAtTime(t<0?g:0,t0); if(t>=0) v.gain.linearRampToValueAtTime(g,t0+min(.35,(t1-t0)*.45)); v.gain.setValueAtTime(g,max(t0+(t1-t0)*.5,t1-.4)); v.gain.linearRampToValueAtTime(0,t1); s.connect(v); if(p){ p.pan.value=R()*1.8-.9; v.connect(p); p.connect(lp); } else v.connect(lp); s.start(t0,a+R()*max(0,z-a-l*k)); s.stop(t1); }
  return boucler(await o.startRendering(),fin); }
// une boucle : la fin se fond dans le début ; puis on ramène au même niveau moyen
function boucler(b,fin){ const sr=b.sampleRate, L=b.length-floor(fin*sr), r=(snd.ctx).createBuffer(2,L,sr), X=b.length-L; let e=0; for(let k=0;k<2;k++){ const a=b.getChannelData(k), z=r.getChannelData(k); for(let i=0;i<L;i++){ z[i]=i<X?a[i]*sqrt(i/X)+a[L+i]*sqrt(1-i/X):a[i]; e+=z[i]*z[i]; } } const q=.15/sqrt(e/L/2||1); for(let k=0;k<2;k++){ const x=r.getChannelData(k); for(let i=0;i<L;i++) x[i]*=q; } return r; }
const scande=(g,D,R)=>({ voyelles:[[0,'ou']], voix:Array.from({length:7},()=>{ const f0=gorge(R)*1.3*(.93+.14*R()), r=R()*.05, g0=.3+.45*R(); return [{t:.09+r,l:.17,g:g0,att:.03,rel:.06,f:k=>f0*(1-.04*k)},{t:.40+r,l:.27,g:g0*1.15,att:.03,rel:.07,f:k=>f0*(1.17-.12*k)}]; }) }); // « Fou-Foot ! » : deux syllabes sèches, la seconde plus haute
async function tribune(){ const c=snd.ctx, V=snd.voix, s=c.createBufferSource();
  V.ouais=await choeur(4.2,ensemble(8,{v:[[0,'ou'],[.12,'a'],[1.5,'e']],retard:.35,d:2.5,rel:1.3,att:.12,f:k=>1.1+.5*sin(min(1,k*2.2)*PI/2)-.22*k}));
  V.fond=s.buffer=await rumeur(14,2,[[V.ouais,.35,2.7],[await choeur(3.6,bavards,{sec:.7,souffle:.45}),.3,3.3]]); s.loop=true; s.connect(snd.crowd); s.start(0,Math.random()*9);
  V.mains=await choeur(.9,null,{sec:.7,mains:30});
  V.he=await choeur(1,ensemble(5,{v:[[0,'e']],retard:.05,d:.24,rel:.14,att:.03,f:k=>1.25-.15*k}));
  V.ole=await choeur(1.7,ensemble(6,{v:[[0,'o'],[.2,'e']],retard:.07,d:.68,f:k=>k<.3?1:1.34-.1*k}));
  V.fou=await choeur(1.5,scande,{sec:.55,souffle:.25,fri:[.02,.33]});
  V.oh=await choeur(2.4,ensemble(6,{v:[[0,'o'],[.7,'ou']],retard:.16,d:1.15,rel:.6,att:.09,f:k=>1.32-.5*k})); }
function foule(k,g,{at=0,d=0,ton=1}={}){ const c=snd.ctx, b=snd.voix[k]; if(!c||!b) return; const t=c.currentTime+at, s=c.createBufferSource(), v=c.createGain(); s.buffer=b; s.playbackRate.value=flou(ton,.03); v.gain.setValueAtTime(g,t); if(d){ v.gain.setValueAtTime(g,t+d*.7); v.gain.linearRampToValueAtTime(0,t+d); } s.connect(v); v.connect(snd.pub); s.start(t); if(d) s.stop(t+d+.05); }
/* Quatre coups de ukulélé qui amènent la chanson : dans son ton (si bémol pour la japonaise, ré pour la française) et sur ses temps. Une corde pincée = un souffle
   qui tourne dans une boucle longue d'une période et s'y adoucit. Calculé une fois par chanson, en quelques millisecondes. */
const grattage=(()=>{ const pret={}, SR=32000, COUPS=[[0,.024,.8,[392,293.66,349.23,466.16]],[.35,.012,.8,[466.16,311.13,392,466.16]],[.55,-.012,.72,[440,261.63,349.23,440]],[.75,.020,1,[392,587.33,698.46,932.33]]]; // instant, écart entre les cordes (négatif : vers le haut), force, les quatre notes
  return c=>{ if(pret[c]) return pret[c]; const n=SR*2.1|0, x=new Float32Array(n), ton=c==='fr'?2**(4/12):1; let g=7; const h=()=>(g=g*16807%2147483647)/1073741823-1;
    for(let k=0;k<4;k++) COUPS.forEach(([t,e,v,F],i)=>{ const f=F[k]*ton, P=SR/f-.5, N=floor(P-.3), d=P-N, C=(1-d)/(1+d), rho=pow(.001,1/(f*(i===3?1.5:.75))), L=new Float32Array(N), t0=(t+(e<0?3-k:k)*abs(e))*SR|0, t1=i<3?min(n,(COUPS[i+1][0]+(COUPS[i+1][1]<0?3-k:k)*abs(COUPS[i+1][1]))*SR|0):n; let m=0, y=0, a1=0, b1=0; for(let q=0;q<N;q++){ y+=.62*(h()-y); L[q]=y; m+=y; } m/=N; for(let q=0;q<N;q++) L[q]-=m; { const p=N*.22|0, L0=L.slice(); for(let q=0;q<N;q++) L[q]=L0[q]-.8*L0[(q+N-p)%N]; } // pincée près du cinquième de la corde
      let z=0; for(let q=t0,r=0;q<t1;q++){ const s=L[r], u=rho*.5*(s+z); z=s; const o=C*u+a1-C*b1; a1=u; b1=o; L[r]=o; r=r+1<N?r+1:0; x[q]+=s*v*min(1,(t1-q)/90); } });
    let m=0; for(const v of x) if(abs(v)>m) m=abs(v); for(let q=0;q<n;q++) x[q]=Math.tanh(x[q]/m*1.25)*1.08*min(1,(n-q)/3200); return pret[c]=x; }; })();

/* ---- les bruitages ---- */
function tone(type,f0,f1,d,g,at=0){ const c=snd.ctx; if(!c) return; const t=c.currentTime+at,o=c.createOscillator(),v=c.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(max(20,f1),t+d);
  v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(g,t+.008); v.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(v); v.connect(snd.out); o.start(t); o.stop(t+d+.02); }
function hiss(d,g,type,f0,f1,q=1,at=0,att=min(.05,d*.2)){ const c=snd.ctx; if(!c) return; const t=c.currentTime+at,s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain(); s.buffer=snd.noise; s.loop=true; f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(max(30,f1),t+d);
  v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(g,t+att); v.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(f); f.connect(v); v.connect(snd.out); s.start(t,Math.random()*2); s.stop(t+d+.02); }
const clac=(f,d,g,q=.7,at=0)=>hiss(d,g,'bandpass',f,f*.8,q,at,.0015); // un claquement : tout le son arrive d'un coup, aucune note
/* Le cuir : dans l'animé, une touche est un claquement large (150 à 6000 Hz) qui a perdu 10 dB en 20 à 30 ms, suivi du frottement de l'herbe */
function cuir(g=1,k=1,at=0){ clac(flou(290*k),.15,g*2.9,.8,at); clac(flou(760*k),.13,g*1.5,.7,at); clac(flou(1700*k),.13,g*.8,.7,at); clac(flou(3600*k),.08,g*.22,.7,at); clac(flou(2300),.12,g*.26,.8,at+flou(.058,.25)); tone('sine',flou(130*k),60,.055,g*.2,at); }
/* Le grondement d'une grosse frappe : du grave et de l'air qui se bousculent par rafales */
function rafales(d,g,type,f,q,at=0,monte=0){ const c=snd.ctx; if(!c) return; const t=c.currentTime+at, s=c.createBufferSource(), F=c.createBiquadFilter(), v=c.createGain(), n=max(6,Math.ceil(d*17)), w=new Float32Array(n); for(let i=0;i<n;i++){ const k=i/(n-1); w[i]=g*(.3+.7*Math.random())*(monte?min(1,.45+k*monte):1)*pow(1-k,.9); } w[0]=g; s.buffer=snd.noise; s.loop=true; F.type=type; F.frequency.value=f; F.Q.value=q; v.gain.setValueCurveAtTime(w,t,d); s.connect(F); F.connect(v); v.connect(snd.out); s.start(t,Math.random()*2); s.stop(t+d+.02); }
// le ballon qui fend l'air : un souffle étroit qui monte puis redescend
function siffle(d,g,f0,f1,f2,q=9,at=0){ const c=snd.ctx; if(!c) return; const t=c.currentTime+at, s=c.createBufferSource(), v=c.createGain(), F=[0,1].map(()=>{ const f=c.createBiquadFilter(); f.type='bandpass'; f.Q.value=q; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+d*.5); f.frequency.exponentialRampToValueAtTime(f2,t+d); return f; }); s.buffer=snd.noise; s.loop=true; v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(g,t+d*.4); v.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(F[0]); F[0].connect(F[1]); F[1].connect(v); v.connect(snd.out); s.start(t,Math.random()*2); s.stop(t+d+.02); }
// une note qui se tord puis se calme : poteau qui vibre, ventre qui rebondit. prof : de combien elle se tord, vit : tours par seconde
function vibre(type,f,d,g,prof,vit,at=0,chute=1){ const c=snd.ctx; if(!c) return; const t=c.currentTime+at, o=c.createOscillator(), v=c.createGain(), n=max(24,Math.ceil(d*120)), w=new Float32Array(n); for(let i=0;i<n;i++){ const k=i/(n-1); w[i]=max(20,f*lerp(1,chute,k)*(1+prof*exp(-k*2.6)*sin(2*PI*vit*k*d))); } o.type=type; o.frequency.setValueCurveAtTime(w,t,d); v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(g,t+.012); v.gain.exponentialRampToValueAtTime(.0001,t+d); o.connect(v); v.connect(snd.out); o.start(t); o.stop(t+d+.02); }
const sfx={
  kick(){ cuir(.8); },
  tir(){ cuir(1.05,.85); rafales(.5,.55,'lowpass',260,.6); rafales(.45,.16,'bandpass',3600,.6,.02); },
  good(){ hiss(.13,.09,'bandpass',2600,1700,.8,.03); },                                             // bonne passe : l'herbe, rien de plus
  perfect(n){ clac(3000+n*170,.07,.42,1.1,.004); foule('mains',.2+.03*n,{at:.05}); if(n>1) foule('he',.16+.045*n,{at:.07,ton:.96+.022*n}); }, // passe parfaite : claquement net, et la tribune répond de plus en plus fort
  early(){ clac(190,.12,.5,.9); hiss(.16,.1,'bandpass',900,420,.8,.02); },                          // trop tôt : le pied racle, son sourd
  lob(){ cuir(.55,.72); siffle(.6,.55,620,1900,760,2.6,.05); },
  monte(){ siffle(.5,.5,620,1900,760,2.6); }, // la passe déjà partie s'élève : on a déjà entendu la frappe
  lock(){ clac(2400,.05,.34,1.4); clac(3300,.07,.4,1.4,.075); },
  swoop(){ hiss(.4,.4,'bandpass',260,3200,1.3); tone('sine',90,46,.5,.5); },
  post(){ clac(1700,.05,.5,1); for(const [f,g,d] of [[523,.2,.5],[1187,.26,.42],[1764,.13,.3],[2893,.08,.2]]) tone('sine',f,f*.995,d,g); },
  star(){ clac(150,.3,.8,.8); tone('sine',92,50,.32,.55); rafales(.7,.3,'highpass',4200,.5,.02); foule('ole',.24,{at:.1,ton:1.05}); }, // étoile : coup de tambour, cymbale, la tribune
  saut(){ cuir(.4,.8); hiss(.3,.3,'bandpass',600,2300,1.3,.02); },
  glisse(){ hiss(.75,.34,S.eau?'highpass':'bandpass',S.eau?1500:900,S.eau?3600:320,.8); },
  feint(){ hiss(.22,.3,'bandpass',500,2600,2); },
  tackle(){ cuir(.9,.6); tone('sine',120,40,.25,.7); hiss(.25,.35,'lowpass',1400,200); },
  whistle(n=1){ for(let i=0;i<n;i++){ tone('sine',2350,2300,.2,.13,i*.26); tone('sine',2420,2380,.2,.1,i*.26); } },
  cutin(){ hiss(.35,.45,'bandpass',300,5000,1.2); tone('sawtooth',70,220,.5,.2,.05); },
  boom(){ cuir(1.5,.75); tone('sine',130,28,.7,.9); rafales(1.15,1.5,'lowpass',230,.7); rafales(1.05,.42,'bandpass',3700,.55,.02,1.4); }, // frappe spéciale : l'impact, puis le grondement
  fly(d){ siffle(d,1.3,900,4600,1300,4.5); rafales(d,.4,'lowpass',300,.6); },
  net(){ hiss(.3,.35,'highpass',2500,1500); clac(420,.2,.4,.8); },
  // chokbar : le poteau sonne comme une cloche fêlée ; puis le tube cède par à-coups ; puis il vibre
  chokbar(){ cuir(1.0,.8); clac(1500,.07,.45,.9); for(const [f,g,d] of [[196,.19,1.5],[541,.17,1.2],[1060,.14,.9],[1752,.08,.6],[2617,.05,.4]]) tone('sine',flou(f,.01),f*.985,d,g); tone('sine',120,30,.6,.48); rafales(.9,.9,'lowpass',240,.7); },
  verrou(i=0){ clac(520+60*i,.10,.9,1); clac(1500-90*i,.06,.55,1.6,.02); for(const [f,g,d] of [[147,.22,.9],[392,.16,.7],[931,.10,.5],[1873,.06,.35]]) tone('sine',flou(f*(1+.04*i),.01),f*.985,d,g); tone('sine',110,38,.3,.6); hiss(.22,.35,'highpass',3200,1600,.8,.04); }, // une pièce du Méga-Foufoot s'accroche
  metal(){ for(let i=0,t=0;i<13;i++){ const k=i/12; clac(flou(1500-700*k,.25),.05,.34*(1-.5*k),2.6,t); tone('square',flou(230-90*k,.12),flou(150-60*k,.1),.055,.045,t); t+=.016+.030*k; } tone('sawtooth',340,74,.42,.10); hiss(.42,.30,'bandpass',2600,520,5); tone('sine',150,52,.35,.42); },
  ressort(g=1){ vibre('triangle',146,1.0,.17*g,.30,13); vibre('sine',438,.7,.10*g,.22,13); },
  rebond(){ cuir(.5,.7); tone('sine',150,82,.12,.28); },
  galop(i=0){ cuir(.26+.05*i,.6); clac(170,.07,.22+.04*i,.8); }, // Max arrive de loin, un pas après l'autre
  vrille(){ hiss(.62,1.1,'bandpass',340,2500,1.8); hiss(.5,.45,'bandpass',900,4200,2.2,.12); }, // il s'envole en tournant
  chute(){ tone('sine',1250,210,.24,.14); hiss(.24,.5,'bandpass',2600,500,1.4); }, // le talon tombe du ciel
  // ventre mou : le ballon rebondit comme sur un matelas ; l'oreiller ; les talons qui labourent
  boing(k=1){ vibre('sine',150*k,.42,.30,.42,9,0,1.25); clac(240,.10,.32,.8); },
  // le tube : la pelouse se lève dans un grondement ; dedans, tout sonne creux et loin ; puis il crache son souffle ; à la fin, la vague casse
  lame(d=1.5){ rafales(d,.75,'lowpass',300,.6); hiss(d,.44,'bandpass',300,1500,.8,0,d*.55); vibre('sine',44,d,.26,.12,3,0,1.5); },
  lame2(){ hiss(.8,.42,'bandpass',420,2600,.9,0,.45); tone('sine',62,104,.7,.34); },
  creux(d=1){ hiss(d,.85,'bandpass',380,310,4,0,.12); hiss(d,.55,'bandpass',780,640,6,0,.15); vibre('sine',88,d,.20,.05,2.4,0,1.08); for(let i=0;i<6;i++) clac(flou(700,.4),.05,.10,2.2,.08+i*d/7); },
  crache(){ tone('sine',150,34,.55,.52); hiss(1.25,.84,'highpass',900,2600,.6,0,.02); hiss(.95,.66,'bandpass',620,1900,.8,0,.03); rafales(1.0,.7,'lowpass',420,.6); },
  deferle(){ tone('sine',95,28,.9,.7); hiss(1.5,.95,'lowpass',2600,300,.5,0,.03); hiss(1.2,.55,'bandpass',1500,480,.7,.06,.05); rafales(1.3,.8,'lowpass',240,.6); for(let i=0;i<9;i++) clac(flou(420,.5),.06,.22,1.2,.05+i*.07); },
  ukulele(){ const c=snd.ctx; if(!c) return; const x=grattage(gen.c), t=c.currentTime, s=c.createBufferSource(), b=s.buffer=c.createBuffer(1,x.length,32000), v=c.createGain(); b.getChannelData(0).set(x); v.gain.value=.95; s.connect(v); v.connect(snd.out); s.start(t);
    const p=snd.pub.gain; p.cancelScheduledValues(t); p.setTargetAtTime(.22,t,.05); p.setTargetAtTime(1,t+.78,.10); }, // le public retient son souffle le temps de l'air, puis repart avec la chanson
  mou(){ hiss(.30,.75,'lowpass',620,120,.7,0,.012); tone('sine',118,44,.34,.6); vibre('sine',98,1.25,.42,.50,5.6,.03,1.35); vibre('triangle',196,1.0,.10,.50,5.6,.03,1.35); hiss(.45,.20,'bandpass',900,380,1.4,.16,.10); },
  talons(d=.8){ hiss(d,.55,'bandpass',1500,520,1.1); vibre('sawtooth',540,d*.8,.040,.16,21,.02,.62); rafales(d,.45,'lowpass',420,.7); },
  // frérots : deux ballons qui tournent l'un autour de l'autre, une note haute et une basse qui se croisent
  jumeaux(d=2){ clac(520,.12,.9,.9); clac(700,.12,.9,.9,.045); siffle(d,1.15,700,2600,1500,5,.02); siffle(d,1.15,2600,900,2200,5,.02); rafales(d,.30,'bandpass',1300,.9,.05); vibre('sine',330,d*.8,.05,.28,4.2,.05,1.2); vibre('sine',247,d*.8,.05,-.28,4.2,.05,1.2); },
  // python : il se lève dans un grondement, siffle en ondulant, frotte ses anneaux, happe le ballon
  python(d=2){ tone('sine',58,96,d*.5,.42); vibre('sawtooth',74,d*.7,.045,.10,6,.02,1.35); const n=Math.ceil(d/.34); for(let i=0;i<n;i++) hiss(.36,.30,'bandpass',2600+(i%2)*900,5200-(i%2)*1500,1.6,i*.34,.14); },
  anneau(i=0){ hiss(.30,.42,'bandpass',520+90*i,260,1.6,0,.06); hiss(.22,.16,'bandpass',2100,1300,2,.02,.05); tone('sine',92+8*i,58,.28,.34); },
  tss(d=.7){ hiss(d,.36,'highpass',5200,3800,.8,0,.10); hiss(d*.9,.22,'bandpass',7200,5600,3,.03,.12); },
  happe(){ clac(900,.06,.8,.9); clac(260,.13,.9,.8,.004); tone('sine',150,60,.12,.35); },
  // Cubik : l'éclair sur les lunettes ; le ballon devient cube ; une tranche qui tourne, plastique contre plastique ; les vingt-sept morceaux qui passent ; le dernier clic
  lunettes(){ tone('sine',2350,3100,.42,.13); tone('sine',4700,6200,.30,.05,.015); hiss(.18,.10,'highpass',6500,9000,.8); },
  cube(){ clac(1500,.05,.7,.9); clac(620,.09,.7,.9,.03); tone('triangle',420,840,.14,.16); },
  chandelle(){ siffle(.75,1.5,520,3600,5200,3.2); rafales(.7,.6,'lowpass',280,.6); },
  loinhaut(){ tone('sine',3136,3150,.9,.09); tone('sine',4704,4720,.6,.05,.03); hiss(.30,.07,'highpass',7000,9500,.8); }, // le ballon n'est plus qu'une étoile
  orbite(d=2){ for(const [f,g] of [[98,.13],[196,.09],[293.7,.07],[440,.045]]) vibre('sine',f,d*1.15,g,.012,1.3); siffle(d,.35,420,1500,420,2.2); }, // là-haut, presque le silence
  releve(i=0){ clac(1500+130*(i*3%7),.022,.20,1.7); clac(3100,.014,.10,2,.018); },
  carteFinie(){ clac(2100,.03,.7,1.2); for(const [i,f] of [392,523.25,659.25,784].entries()) tone('triangle',f,f*1.002,.7,.10,.02+i*.05); hiss(.5,.10,'highpass',6000,9000,.8,.05); },
  aiguille(g=1){ clac(2600,.022,.46*g,1.8); clac(820,.03,.34*g,1.1,.008); }, // l'aiguille passe un cran, comme une roue de loterie
  rase(){ siffle(.55,1.7,700,5200,620,3.4); rafales(.6,.8,'lowpass',320,.6); },
  tourne(){ hiss(.55,.16,'bandpass',900,2600,1.6); clac(900,.03,.3,1.2); }, bisou(){ clac(1250,.05,.55,.7); clac(2300,.03,.35,1.2,.035); hiss(.06,.12,'bandpass',2400,900,1.4,.01); },
  cran(i=0,g=1){ clac(1250+170*(i%4),.035,.55*g,1.1); clac(2900+210*(i%3),.022,.34*g,1.6,.028); clac(430+30*(i%4),.05,.42*g,.9,.034); },
  cascade(){ for(let i=0;i<20;i++) clac(900+((i*7)%11)*190,.03,.26+.10*((i*5)%3),1.3,.02+i*.036+((i*13)%7)*.006); hiss(.9,.34,'bandpass',700,2600,1.2,0,.3); },
  moteur(d){ vibre('sawtooth',92,d,.16,.10,11,0,1.75); vibre('square',46,d,.12,.10,11,0,1.75); rafales(d,.42,'lowpass',420,.7,0,2.2); siffle(d,.10,500,1500,2600,5); },
  crisse(d){ vibre('sawtooth',1180,d,.055,.05,31,0,.74); vibre('triangle',1770,d*.92,.07,.06,27,.02,.70); hiss(d,.42,'bandpass',2300,1500,2.2,0,.05); hiss(d*1.1,.40,'lowpass',700,260,.7,.05,.10); },
  bing(){ clac(900,.05,1.4,.8); tone('sine',180,70,.16,.5); for(const [f,g] of [[1244,.20],[1865,.11],[2790,.07]]) tone('triangle',f,f*.996,.62,g,.004); cuir(.8,1.1,.01); },
  coffre(){ clac(1500,.03,.9,1.1); clac(420,.09,.9,.8,.012); siffle(.42,.12,260,520,700,6,.05); tone('sine',95,150,.30,.10,.05); },
  aboie(n=2){ for(let i=0;i<n;i++){ const t=i*.21, f=flou(430,.06); for(const [k,g] of [[1,.26],[1.5,.12],[2.02,.09]]) tone('sawtooth',f*k*1.15,f*k*.62,.13,g,t); hiss(.12,.55,'bandpass',1250,620,1.6,t,.006); clac(330,.07,.5,.8,t); } },
  halete(n=5){ for(let i=0;i<n;i++) hiss(.10,.16,'bandpass',i%2?1500:2200,i%2?1100:1700,1.4,i*.13,.03); },
  gemit(){ siffle(.55,.16,820,1420,980,22); vibre('sine',860,.52,.085,.05,8,0,1.32); vibre('sine',1120,.40,.06,.05,9,.60,.80); },
  clef(){ for(const [f,g] of [[2350,.10],[3520,.06],[5100,.03]]) tone('triangle',flou(f,.04),f*.99,.16,g); clac(2600,.03,.7,1.4); },
  clonk(){ clac(520,.07,1.6,.9); clac(1400,.05,.9,1.1,.004); for(const [f,g] of [[410,.22],[1016,.13],[1734,.08]]) tone('triangle',f,f*.985,.50,g,.003); tone('sine',120,55,.18,.4); },
  demarre(){ for(let i=0;i<3;i++) hiss(.07,.6,'lowpass',520,240,.8,i*.09,.008); vibre('sawtooth',58,.95,.17,.18,13,.27,1.9); vibre('square',29,.95,.12,.18,13,.27,1.9); rafales(.95,.36,'lowpass',380,.7,.27,1.5); },
  roue(){ clac(300,.12,1.5,.7); tone('sine',150,60,.2,.4); for(const [i,t] of [0,.13,.23,.31,.37,.42].entries()){ clac(1500,.03,.6-.08*i,1.2,t); tone('triangle',980+40*i,960,.14,.10-.012*i,t); } },
  coeur(){ for(const [i,f] of [659.25,880,1108.7].entries()) tone('sine',f,f*1.004,.34,.09,i*.09); },
  clic(){ clac(2100,.03,1,1.2); clac(760,.07,.95,.9,.004); clac(3400,.03,.5,1.6,.012); for(const [i,f] of [523.25,659.25,783.99,1046.5].entries()) tone('triangle',f,f*1.002,.55,.10,.05+i*.045); },
  encore(){ foule('ouais',.36,{d:2.4,ton:1.04}); },                                                   // la tribune reprend de plus belle
  roar(d=2.4){ foule('ouais',.68,{d:max(1.4,d*1.25)}); },
  ole(){ foule('ole',.42); },
  groan(){ foule('oh',.45); },
};

/* ---- le tambour des supporters, le niveau de la foule ---- */
function drums(){ generique(); const c=snd.ctx; if(!c||c.state!=='running') return; if(snd.next<c.currentTime-.3) snd.next=c.currentTime+.05;
  const play=!S.demo&&!S.lab&&(S.phase==='attack'||S.phase==='box'||enMega('course')||enMega('but')), st=60/(112+min(S.level,14)*4)/4;
  while(snd.next<c.currentTime+.12){ const i=snd.beat++%16, at=snd.next-c.currentTime; if(play){ const bar=snd.bar=(snd.bar||0)+(i===0), chaud=min(S.combo,20)/20, but=S.phase==='box', chant=!but&&bar%4>(S.combo>5?0:1), tam=(g)=>{ tone('sine',flou(104,.02),52,.17,.28*g,at); clac(flou(210),.09,.15*g,.8,at); };
      if(but){ if(i%2===0) tam(.45+.55*(i/14)); if(i%4===0) foule('mains',.26,{at}); }                    // face au but : le tambour roule
      else if(chant){ if(i===0) foule('fou',.34+.16*chaud,{at}); if([0,3].includes(i)) tam(1); if([8,10,12].includes(i)){ tam(.8); foule('mains',.34+.14*chaud,{at}); } } // « Fou-Foot ! » clap clap clap
      else { if([0,6,8,11].includes(i)) tam(1); if(i===4||i===12||(i===14&&S.combo>5)) foule('mains',.22+.12*chaud,{at}); } } snd.next+=st; }
  const ex=S.demo?.035:S.lab?.07:S.phase==='goal'?.34:S.phase==='super'?.32:S.phase==='mega'?.44:S.phase==='box'?.42:.36+min(S.combo,20)*.003+(S.phase==='attack'&&(head()?.ttc??9)<1?.06:0); // elle monte avec la série, et quand un tacle arrive
  snd.crowd.gain.setTargetAtTime(ex,c.currentTime,.3); snd.rain.gain.setTargetAtTime(S.eau&&S.phase!=='super'?.055:0,c.currentTime,.4);
  const chante=gen.v>.2&&S.phase!=='intro'&&S.phase!=='attack', fete=chante&&S.phase==='goal'&&S.t>1; // au but, la tribune explose, puis elle passe derrière le refrain
  snd.out.gain.setTargetAtTime(!snd.on?0:S.demo?.3:fete?.27:chante?S.phase==='mega'?.68:.5:.8,c.currentTime,fete?.35:.08); }

/* ============ Le générique : un fichier à part, demandé une fois la page affichée, lu pendant qu'il arrive ============
   Il joue à l'accueil, au coup d'envoi, après chaque but (un refrain, qui s'éteint en douceur sur le début du niveau suivant) et à la fin. Pendant l'action il se tait : on doit entendre le jeu.
   À l'ouverture, on tente la musique tout de suite. Beaucoup de navigateurs la refusent avant un premier geste : le bouton « Musique » devient alors
   « Lancer la musique », et un premier appui à côté des boutons la lance aussi, sans commencer le match.
   Sans le fichier, le jeu continue sans musique. */
// deux versions de la même chanson, au même tempo : 150 temps par minute, une mesure = 1,6 s. Dans chaque refrain, « FouFoot ! FouFoot ! » arrive deux secondes après l'instant donné ici.
const CHANSONS={ fr:{ src:'musique/generique.m4a', refrains:[38.4,88], final:129.6 }, ja:{ src:'musique/generique-ja.m4a', refrains:[53.16,104.36], final:147.56 } };
const gen={ a:null, bloque:false, eveil:-9e3, v:0, k:'', tour:0, t:0, panne:false, c:CHANSONS[store.get('chanson','')]?store.get('chanson',''):'ja' }, air=()=>CHANSONS[gen.c];
function generique(){ const n=performance.now()/1000, dt=min(.1,n-gen.t); gen.t=n; if(gen.panne) return; const G=S.phase;
  if(!gen.a){ if(!(navigator.userActivation?navigator.userActivation.hasBeenActive:snd.ctx)||!snd.on) return; ouvreMusique(); }
  if(gen.bloque){ gen.v=0; gen.k=''; return; }
  const entree=G==='goal'&&S.shot?.n&&FETES[feteDe(me())]?.solo||.3, final=air().final+(entree>.3?entree-.3:0); // après un super tir, une fête peut commencer par son propre air : la chanson entre alors plus tard, déjà en route, et « FouFoot ! » tombe au même instant
  const a=gen.a, coupe=!snd.on||document.hidden||(paused&&!S.demo)||$('disques').open, k=S.lab?'':S.demo?'accueil':G==='intro'&&S.level===1?'envoi':G==='goal'&&S.t>entree?'but':G==='mega'?'mega':G==='over'&&S.t>1.5?'fin':'';
  if(k&&k!==gen.k){ // on n'interrompt pas ce qui joue déjà, sauf pour lancer un refrain
    const joue=!a.paused&&gen.v>.05; if(k==='but') aller(S.shot?.n||S.shot?.top?final:air().refrains[gen.tour++%2]); else if(k==='mega') aller(air().refrains[gen.tour%2]-(S.mega.court?ASM.ciel+ASM.sol-ASM.chute:ASM.titre)+2); /* « FouFoot ! » tombe sur le titre, ou quand il retombe au sol */ else if(k==='fin') aller(air().final); else if(!joue) aller(0); }
  gen.k=k; gen.suite=k==='but'||k==='envoi'||k==='mega'||(gen.suite&&(G==='intro'||G==='attack'));
  const vise=coupe?0:k==='accueil'?($('camd').open?.16:.5):k==='envoi'?.5:k==='but'?.66:k==='mega'?(S.mega.etape==='assemble'?.62:.42):k==='fin'?.5:0, vite=coupe?9:vise>gen.v?(k==='but'?5:1.6):gen.suite?.152:k||G==='intro'?.5:.9, v0=gen.v; gen.v+=clamp(vise-gen.v,-vite*dt*.62,vite*dt*.62);
  if(gen.fixe&&!coupe&&!vise&&v0>.01){ const m=floor((a.currentTime-air().final)/1.6), fini=m!==gen.mes&&(!gen.suite||(G==='attack'&&S.t>1.5)); gen.v=fini?0:max(gen.v,.02); gen.mes=m; } // sans réglage du volume, pas de fondu : on coupe à la fin d'une mesure
  const fort=clamp(gen.v*gen.v*1.5); a.volume=fort; if(fort<.9&&a.volume===1) gen.fixe=true; // l'oreille entend en logarithme
  if(gen.v>.01){ gen.prep=-1; if(a.paused&&!gen.att){ gen.att=true; a.play().then(()=>gen.att=false,e=>{ gen.att=false; if(e.name==='NotSupportedError') gen.panne=true; else if(e.name==='NotAllowedError') bloque(true); }); } } else if(!a.paused){ if(!gen.att) a.pause(); } else if(entree>.3&&!coupe&&gen.prep!==final) aller(gen.prep=final); else if(G==='attack'&&!S.demo&&!coupe&&gen.prep!==air().refrains[gen.tour%2]) aller(gen.prep=air().refrains[gen.tour%2]); } // en silence, on prépare déjà le refrain du prochain but : une seule demande, car un navigateur qui se cale à peu près la verrait revenir à chaque image
function bloque(v){ if(gen.bloque&&!v) gen.eveil=performance.now(); gen.bloque=v; document.body.classList.toggle('muette',v); }
addEventListener('load',()=>setTimeout(()=>{ if(gen.a||!snd.on||document.hidden) return; if(navigator.connection?.saveData) return bloque(true); ouvreMusique(); gen.a.volume=.02; gen.att=true; gen.a.play().then(()=>gen.att=false,e=>{ gen.att=false; if(e.name==='NotAllowedError'&&!gen.libre) bloque(true); }); },400)); // à zéro, certains navigateurs diraient oui puis couperaient
function ouvreMusique(){ const a=gen.a=new Audio(); a.preload='auto'; a.loop=true; a.onplaying=()=>gen.libre=true; a.onerror=()=>{ gen.panne=true; gen.v=0; }; a.volume=0; a.src=air().src; }
// le réseau revient : la chanson aussi
addEventListener('online',()=>{ if(!gen.panne||!gen.a) return; gen.panne=gen.att=false; gen.k=''; gen.prep=-1; gen.a.load(); });
// changer de version : on part d'un refrain, sinon l'introduction sans paroles ne dirait pas laquelle joue
function chanson(c){ gen.c=c; store.set('chanson',c); const a=gen.a; if(!a){ gen.panne=false; return; } gen.panne=false; gen.att=false; gen.prep=-1; a.src=air().src; aller(air().refrains[0]); if(gen.v>.01) a.play().catch(()=>{}); }
for(const e of ['click','touchend','keydown']) addEventListener(e,x=>{ if(x.key==='Escape') return; bloque(false); if(gen.libre||gen.panne||!snd.on||$('disques').open) return; if(!gen.a) ouvreMusique(); gen.a.play().catch(()=>{}); }); // certains navigateurs n'acceptent la musique que lancée dans le geste lui-même
function aller(t){ if(abs(gen.a.currentTime-t)>.25) try{ gen.a.currentTime=t; }catch{} }
// écran éteint ou autre appli : tout se tait, où qu'on soit dans le jeu. Au retour le son reprend, sauf si le jeu est en pause
function veille(v){ if(v&&gen.a){ gen.a.pause(); gen.v=0; } if(snd.ctx) v||paused?snd.ctx.suspend():snd.ctx.resume(); }
document.addEventListener('visibilitychange',()=>veille(document.hidden)); addEventListener('pagehide',()=>veille(true)); addEventListener('pageshow',e=>{ if(e.persisted) veille(document.hidden); });
