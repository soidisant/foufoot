'use strict';
/* ============ 6 sexies. Les traces dans la neige ============
   En match, sur un terrain enneigé : les pas, la ligne du ballon, le sillon des tacles et la place des corps tombés restent au sol.
   Une seule image, attachée à la pelouse, qui tourne sur elle-même : TRACES.h mètres de long (1200, le tour du terrain, doit en être un multiple), on efface la bande qui entre au loin et on ajoute les nouvelles marques par-dessus.
   Rouge : neige enlevée ; vert : neige repoussée en tas ; bleu : neige tassée. Zéro partout : neige intacte, donc rien à refaire si le téléphone reprend la mémoire graphique.
   Le sol (monde.js) et les brins (gazon.js) la relisent ; c'est le sol qui tranche les bords, en à-plats. */
const TRACES={ on:true, l:24, h:48, devant:37, px:1024, max:280, foulee:1.15, pistes:[], alea:mulberry(0x5e1e), rt:null, n:0, k:0, neuf:true, scroll:0, etat:new WeakMap(), balle:{sol:false,x:0,y:0} };
{ const T=TRACES, quad=()=>{ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0]),3)); g.setIndex([0,1,2,0,2,3]); return g; };
  T.scene=new THREE.Scene(); T.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const g=quad(), A=()=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(T.max*4),4); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('aA',T.a=A()); g.setAttribute('aB',T.b=A());
  // aA : milieu, demi-longueur, demi-largeur ; aB : sens, sorte (0 semelle, 1 sillon, 2 ligne du ballon, 3 tas, 4 creux d'un corps), force
  T.marques=new THREE.Mesh(g,new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, transparent:true, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor,
    vertexShader:`attribute vec4 aA,aB;varying vec2 vQ,vM;varying vec3 vK;void main(){ vQ=position.xy; vK=vec3(aB.zw,aA.w); vec2 d=aB.xy, p=aA.xy+d*position.y*aA.z+vec2(d.y,-d.x)*position.x*aA.w; vM=p; gl_Position=vec4(p.x/${(T.l/2).toFixed(1)},p.y/${(T.h/2).toFixed(1)}-1.,0.,1.); }`,
    fragmentShader:`varying vec2 vQ,vM;varying vec3 vK;`+NOISE+`
    void main(){ float k=vK.x, f=vK.y, x=abs(vQ.x), n=ns(vM*7.)-.5; vec3 c=vec3(0.);
      if(k<.5){ float a=length((vQ-vec2(0.,.30))/vec2(.98,.70)), t=length((vQ-vec2(0.,-.60))/vec2(.74,.40)); c.b=1.-smoothstep(.55,1.05,min(a,t)); }
      else if(k<1.5){ float m=x+n*.16; c.r=(1.-smoothstep(.44,.66,m))*min(1.,f*1.6); float o=ns(vM*3.1+9.); c.g=smoothstep(.42,.60,m)*(1.-smoothstep(.72,1.,m+(.5-o)*.5))*smoothstep(.15,.5,f); }
      else if(k<2.5){ float v=ns(vM*vec2(1.3,.75)+31.); c.b=(1.-smoothstep(.34,1.,x+n*.55+max(0.,.52-v)*2.4))*f; } // le ballon rebondit un peu : la ligne s'affine, s'interrompt, reprend
      else if(k<3.5){ c.g=(1.-smoothstep(.45,1.,length(vQ)+n*.7))*f; }
      else { c.b=(1.-smoothstep(.50,1.,length(vQ)+n*.3))*f; }
      gl_FragColor=vec4(c,1.); }` })); T.marques.frustumCulled=false; T.marques.renderOrder=1;
  T.bande={value:new THREE.Vector4()}; const e=quad(); e.instanceCount=2;
  T.gomme=new THREE.Mesh(e,new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.NoBlending, uniforms:{uB:T.bande}, vertexShader:`uniform vec4 uB;void main(){ float y=mix(uB.x,uB.y,position.y*.5+.5)+float(gl_InstanceID)*${T.h.toFixed(1)}; gl_Position=vec4(position.x,y/${(T.h/2).toFixed(1)}-1.,0.,1.); }`, fragmentShader:'void main(){ gl_FragColor=vec4(0.); }' })); T.gomme.frustumCulled=false;
  T.scene.add(T.gomme,T.marques); }
TRACES.actif=()=>TRACES.on&&G.uNeige.value>0&&!S.bal&&!S.demo&&!S.lab;
// une marque, en mètres sur la pelouse ; à cheval sur le bord de l'image, elle est dessinée des deux côtés
function marqueSol(x,y,dx,dy,l,w,k,f=1){ const T=TRACES, H=T.h, r=max(l,w), v=((y%H)+H)%H; for(const o of v<r?[0,H]:v>H-r?[0,-H]:[0]){ if(T.n>=T.max) return; const i=T.n++*4; T.a.array.set([x,v+o,l,w],i); T.b.array.set([dx,dy,k,f],i); } }
const loinTrace=(x,z)=>abs(x)>TRACES.l/2-.4||z<-TRACES.devant+1||z>TRACES.h-TRACES.devant-1;
function traceEntre(q,x,y,w,k,f){ const dx=x-q.x, dy=y-q.y, d=hypot(dx,dy); if(d<.03) return 0; if(d<3.2) marqueSol((x+q.x)/2,(y+q.y)/2,dx/d,dy/d,d/2+.05,w,k,f??1); q.x=x; q.y=y; return d<3.2?d:0; }
/* un joueur : une semelle à chaque pied qui se pose, un sillon tant que le bassin traîne par terre. A, Z : les pieds ; P : le bassin */
function traceCorps(f,A,Z,P,rt){ const T=TRACES, s=S.scroll, g=f.geant||1; let q=T.etat.get(f); if(!q) T.etat.set(f,q={ bas:[true,true], sol:false, x:0, y:0, v:0, d:0 });
  const loin=loinTrace(P[12],P[14]), c=f.group.rotation.y, sx=-sin(c), sy=-cos(c);
  // à pleine vitesse, le terrain file plus vite que les jambes : un pas tous les TRACES.foulee mètres, à gauche puis à droite. Au ralenti et à l'arrêt, les vrais appuis
  const mx=P[12]-(q.px??P[12]), my=P[14]-s-(q.py??P[14]-s), md=hypot(mx,my), vite=rt>0&&md/rt>5&&md<3; q.px=P[12]; q.py=P[14]-s;
  if(vite&&mx*sx+my*sy<-.3*md){ q.sol=false; q.bas[0]=q.bas[1]=true; return; } // en solo, le danger arrive moins vite que le sol : sa trace passerait devant lui
  if(vite&&!loin&&!q.sol&&min(A[13],Z[13])<.34*g){ q.pas=(q.pas||0)+md; const ux=mx/md, uy=my/md; while(q.pas>T.foulee*g){ q.pas-=T.foulee*g; q.cote=-(q.cote||1); marqueSol(P[12]-uy*.13*g*q.cote-ux*q.pas,P[14]-s+ux*.13*g*q.cote-uy*q.pas,ux,uy,.25*g,.12*g,0); } }
  for(let i=0;i<2;i++){ const E=i?Z:A, h=E[13]/g; if(vite) q.bas[i]=true; else if(q.bas[i]){ if(h>.19) q.bas[i]=false; } else if(h<.145){ q.bas[i]=true; if(!loin&&!q.sol) marqueSol(E[12]+sx*.07*g,E[14]-s+sy*.07*g,sx,sy,.25*g,.12*g,0); } }
  const x=P[12], y=P[14]-s, sol=P[13]<.40*g&&!loin; if(sol&&q.sol){ const ox=q.x, oy=q.y, f=clamp(.3+q.v*.12), d=traceEntre(q,x,y,(.24+.30*f)*g,1,.4+.6*f); if(d){ const v=rt>0?d/rt:0; q.v=lerp(q.v,v,.4); q.d+=d; q.dx=(x-ox)/d; q.dy=(y-oy)/d; } else if(rt>0&&q.d>1.2){ // il s'arrête : la neige poussée devant lui reste en tas
      marqueSol(x+q.dx*.55*g,y+q.dy*.55*g,q.dx,q.dy,.30*g,.62*g,3); q.d=0; } }
  else if(sol){ q.x=x; q.y=y; q.v=0; q.d=0; if(f.act?.name!=='slide') marqueSol(x,y,sx,sy,.55*g,.34*g,4); } q.sol=sol; }
function traceBalle(x,y,z,r){ const q=TRACES.balle, sol=y<r+.05&&!loinTrace(x,z); if(sol&&q.sol) traceEntre(q,x,z-S.scroll,.125*r/CFG.ball,2,1); else { q.x=x; q.y=z-S.scroll; } q.sol=sol; }
/* Ce qu'ont laissé les actions d'avant : des files de pas qui traversent, un vieux sillon de temps en temps. La caméra regarde toujours devant, vers la neige que personne n'a encore foulée : sans elles, on ne verrait presque rien.
   On avance mètre par mètre dans la bande qui vient d'être effacée ; son propre hasard, pour ne pas décaler celui du match */
function vieillesTraces(y1,y0){ const T=TRACES, r=T.alea, D=.5; for(let y=y1;y>y0;y-=D){
    if(T.pistes.length<6&&r()<D/3.6){ const c=r()<.5?-1:1, v=r()<.22; T.pistes.push(v?{ v:1, x:(r()*2-1)*8, p:(r()*2-1)*.9, l:3+3*r(), d:0 }:{ v:0, x:r()<.5?c*(7+4*r()):(r()*2-1)*9, p:-c*(.25+1.1*r()), l:14+20*r(), d:0, c:1, e:.85+.5*r(), s:r()<.5?-1:1 }); }
    for(const p of T.pistes){ const k=hypot(1,p.p), ux=p.p/k, uy=-1/k, l=D*k; p.x+=p.p*D; p.l-=l; p.d+=l; if(abs(p.x)>11.2) p.l=0;
      if(p.v){ const f=clamp(min(p.d,p.l+.4)*.6,.25,1); marqueSol(p.x,y,ux,uy,l/2+.06,.24+.28*f,1,.4+.6*f); } else if(p.d>=p.e){ p.d-=p.e; p.c=-p.c; marqueSol(p.x-uy*.13*p.c,y+ux*.13*p.c,ux*p.s,uy*p.s,.24,.115,0); }
      if(p.v&&p.l<=0) marqueSol(p.x+ux*.5,y+uy*.3,ux,uy,.30,.60,3); }
    T.pistes=T.pistes.filter(p=>p.l>0); } }
// à la fin de chaque image : effacer ce qui entre au loin, poser les marques. Une image sur trois suffit
function tracesPeint(){ const T=TRACES, on=T.actif(); G.uTraceOn.value=on?1:0; G.uTraceS.value=S.scroll; /* au-delà de l'image, l'image se répéterait */ if(!on){ T.n=0; T.neuf=true; return; }
  if(!T.rt){ T.rt=new THREE.WebGLRenderTarget(T.px,T.px*T.h/T.l,{depthBuffer:false,generateMipmaps:false,wrapT:THREE.RepeatWrapping,colorSpace:THREE.NoColorSpace}); G.uTrace.value=T.rt.texture; }
  const d=(S.scroll-T.scroll+1200)%1200, tout=T.neuf||d>T.h-T.devant; if(!tout&&(++T.k<3||(!T.n&&d<1))) return; T.k=0; // la bande effacée garde un mètre d'avance
  const H=T.h, b=T.bande.value, av=-S.scroll-T.devant; let de=T.de??av; if(tout){ b.set(0,H,0,0); T.pistes.length=0; de=av+H-2; } else { const y1=-T.scroll-T.devant+.5, y0=-S.scroll-T.devant-1, v=((y0%H)+H)%H; b.set(v-H,v-H+(y1-y0),0,0); } T.scroll=S.scroll; T.neuf=false; if(de<av-600) de+=1200; /* le terrain vient de boucler */ if(de-av>H) de=av+H-2; while(de>av+1.8){ vieillesTraces(de,de-.5); de-=.5; } T.de=de;
  T.marques.geometry.instanceCount=T.n; T.marques.visible=T.n>0; if(T.n){ for(const a of [T.a,T.b]) a.needsUpdate=true; } T.n=0;
  const c=renderer.autoClear; renderer.autoClear=false; renderer.setRenderTarget(T.rt); film.raw(T.scene,T.cam); renderer.setRenderTarget(null); renderer.autoClear=c; }
