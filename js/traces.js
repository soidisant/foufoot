'use strict';
/* ============ 6 sexies. Les traces dans la neige ============
   En match, sur un terrain enneigé : les pas, la ligne du ballon, le sillon des tacles et la place des corps tombés restent au sol.
   Une seule image, attachée à la pelouse, qui tourne sur elle-même : TRACES.h mètres de long (1200, le tour du terrain, doit en être un multiple), on efface la bande qui entre au loin et on ajoute les nouvelles marques par-dessus.
   Rouge : neige enlevée ; vert : neige repoussée en tas ; bleu : neige tassée. Zéro partout : neige intacte, donc rien à refaire si le téléphone reprend la mémoire graphique.
   Le sol (monde.js) et les brins (gazon.js) la relisent ; c'est le sol qui tranche les bords, en à-plats. */
const TRACES={ on:true, l:24, h:48, devant:37, px:1024, max:280, piste:.7, rt:null, n:0, k:0, neuf:true, scroll:0, etat:new WeakMap(), balle:{sol:false,x:0,y:0} };
{ const T=TRACES, quad=()=>{ const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0]),3)); g.setIndex([0,1,2,0,2,3]); return g; };
  T.scene=new THREE.Scene(); T.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const g=quad(), A=()=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(T.max*4),4); a.setUsage(THREE.DynamicDrawUsage); return a; }; g.setAttribute('aA',T.a=A()); g.setAttribute('aB',T.b=A());
  // aA : milieu, demi-longueur, demi-largeur ; aB : sens, sorte (0 semelle, 1 sillon, 2 ligne du ballon, 3 tas, 4 creux d'un corps, 5 piste d'un coureur), force
  T.marques=new THREE.Mesh(g,new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, transparent:true, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor,
    vertexShader:`attribute vec4 aA,aB;varying vec2 vQ,vM;varying vec3 vK;void main(){ vQ=position.xy; vK=vec3(aB.zw,aA.w); vec2 d=aB.xy, p=aA.xy+d*position.y*aA.z+vec2(d.y,-d.x)*position.x*aA.w; vM=p; gl_Position=vec4(p.x/${(T.l/2).toFixed(1)},p.y/${(T.h/2).toFixed(1)}-1.,0.,1.); }`,
    fragmentShader:`varying vec2 vQ,vM;varying vec3 vK;`+NOISE+`
    void main(){ float k=vK.x, f=vK.y, x=abs(vQ.x), n=ns(vM*7.)-.5; vec3 c=vec3(0.);
      if(k<.5){ float a=length((vQ-vec2(0.,.30))/vec2(.98,.70)), t=length((vQ-vec2(0.,-.60))/vec2(.74,.40)); c.b=1.-smoothstep(.55,1.05,min(a,t)); }
      else if(k<1.5){ float m=x+n*.16; c.r=(1.-smoothstep(.44,.66,m))*min(1.,f*1.6); float o=ns(vM*3.1+9.); c.g=smoothstep(.42,.60,m)*(1.-smoothstep(.72,1.,m+(.5-o)*.5))*smoothstep(.15,.5,f); }
      else if(k<2.5){ float v=ns(vM*vec2(1.3,.75)+31.); c.b=(1.-smoothstep(.34,1.,x+n*.55+max(0.,.52-v)*2.4))*f; } // le ballon rebondit un peu : la ligne s'affine, s'interrompt, reprend
      else if(k<3.5){ c.g=(1.-smoothstep(.45,1.,length(vQ)+n*.7))*f; }
      else if(k<4.5){ c.b=(1.-smoothstep(.50,1.,length(vQ)+n*.3))*f; }
      else { float s=sign(vQ.x), v=ns(vM*vec2(.9,.33)+s*17.), e=abs(x-.43)/.50, u=abs(fract(vM.y/2.3+ns(vM*.21)*2.+s*.25)-.5)*2., bt=max(0.,abs(vQ.y)-.6)*2.5; bt*=bt*.7; // un coup de pied à gauche, un à droite : l'herbe reparaît ; entre les deux, la neige est seulement tassée
        c.r=(1.-smoothstep(.46,.94,sqrt(e*e+u*u*1.05)+n*.75+max(0.,.47-v)*2.2+bt))*f; c.b=(1.-smoothstep(.42,.95,x+n*.9+max(0.,.42-v)*1.6+bt))*min(1.,f*1.3); }
      gl_FragColor=vec4(c,1.); }` })); T.marques.frustumCulled=false; T.marques.renderOrder=1;
  T.bande={value:new THREE.Vector4()}; const e=quad(); e.instanceCount=2;
  T.gomme=new THREE.Mesh(e,new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, blending:THREE.NoBlending, uniforms:{uB:T.bande}, vertexShader:`uniform vec4 uB;void main(){ float y=mix(uB.x,uB.y,position.y*.5+.5)+float(gl_InstanceID)*${T.h.toFixed(1)}; gl_Position=vec4(position.x,y/${(T.h/2).toFixed(1)}-1.,0.,1.); }`, fragmentShader:'void main(){ gl_FragColor=vec4(0.); }' })); T.gomme.frustumCulled=false;
  T.scene.add(T.gomme,T.marques); }
TRACES.actif=()=>TRACES.on&&G.uNeige.value>0&&!S.bal&&!S.demo&&!S.lab;
// une marque, en mètres sur la pelouse ; à cheval sur le bord de l'image, elle est dessinée des deux côtés
function marqueSol(x,y,dx,dy,l,w,k,f=1){ const T=TRACES, H=T.h, r=max(l,w), v=((y%H)+H)%H; for(const o of v<r?[0,H]:v>H-r?[0,-H]:[0]){ if(T.n>=T.max) return; const i=T.n++*4; T.a.array.set([x,v+o,l,w],i); T.b.array.set([dx,dy,k,f],i); } }
const loinTrace=(x,z)=>abs(x)>TRACES.l/2-.4||z<-TRACES.devant+1||z>TRACES.h-TRACES.devant-1;
function traceEntre(q,x,y,w,k,f,r=.05){ const dx=x-q.x, dy=y-q.y, d=hypot(dx,dy); if(d<.03) return 0; if(d<3.2) marqueSol((x+q.x)/2,(y+q.y)/2,dx/d,dy/d,d/2+r,w,k,f??1); q.x=x; q.y=y; return d<3.2?d:0; }
/* un joueur : une semelle à chaque pied qui se pose, un sillon tant que le bassin traîne par terre. A, Z : les pieds ; P : le bassin */
function traceCorps(f,A,Z,P,rt){ const T=TRACES, s=S.scroll, g=f.geant||1; let q=T.etat.get(f); if(!q) T.etat.set(f,q={ bas:[true,true], sol:false, x:0, y:0, v:0, d:0 });
  const loin=loinTrace(P[12],P[14]), c=f.group.rotation.y, sx=-sin(c), sy=-cos(c);
  // à pleine vitesse, des pas séparés ne se voient pas (une marque traverse l'écran en un dixième de seconde) : les pieds ouvrent une piste continue. Au ralenti et à l'arrêt, les vrais appuis
  const mx=P[12]-(q.px??P[12]), my=P[14]-s-(q.py??P[14]-s), md=hypot(mx,my), vite=rt>0&&md/rt>5&&md<3; q.px=P[12]; q.py=P[14]-s;
  if(vite&&mx*sx+my*sy<-.3*md){ q.sol=false; q.bas[0]=q.bas[1]=true; return; } // en solo, le danger arrive moins vite que le sol : sa trace passerait devant lui
  if(vite&&!loin&&!q.sol&&min(A[13],Z[13])<.34*g){ const p=q.piste||(q.piste={x:P[12],y:P[14]-s}); if(hypot(P[12]-p.x,P[14]-s-p.y)>=T.piste) traceEntre(p,P[12],P[14]-s,.22*g,5,1,.22); } else q.piste=null;
  for(let i=0;i<2;i++){ const E=i?Z:A, h=E[13]/g; if(vite) q.bas[i]=true; else if(q.bas[i]){ if(h>.19) q.bas[i]=false; } else if(h<.145){ q.bas[i]=true; if(!loin&&!q.sol) marqueSol(E[12]+sx*.07*g,E[14]-s+sy*.07*g,sx,sy,.25*g,.12*g,0); } }
  const x=P[12], y=P[14]-s, sol=P[13]<.40*g&&!loin; if(sol&&q.sol){ const ox=q.x, oy=q.y, f=clamp(.3+q.v*.12), d=traceEntre(q,x,y,(.24+.30*f)*g,1,.4+.6*f); if(d){ const v=rt>0?d/rt:0; q.v=lerp(q.v,v,.4); q.d+=d; q.dx=(x-ox)/d; q.dy=(y-oy)/d; } else if(rt>0&&q.d>1.2){ // il s'arrête : la neige poussée devant lui reste en tas
      marqueSol(x+q.dx*.55*g,y+q.dy*.55*g,q.dx,q.dy,.30*g,.62*g,3); q.d=0; } }
  else if(sol){ q.x=x; q.y=y; q.v=0; q.d=0; if(f.act?.name!=='slide') marqueSol(x,y,sx,sy,.55*g,.34*g,4); } q.sol=sol; }
function traceBalle(x,y,z,r){ const q=TRACES.balle, sol=y<r+.05&&!loinTrace(x,z); if(sol&&q.sol) traceEntre(q,x,z-S.scroll,.125*r/CFG.ball,2,1); else { q.x=x; q.y=z-S.scroll; } q.sol=sol; }
// à la fin de chaque image : effacer ce qui entre au loin, poser les marques. Une image sur trois suffit
function tracesPeint(){ const T=TRACES, on=T.actif(); G.uTraceOn.value=on?1:0; G.uTraceS.value=S.scroll; /* au-delà de l'image, l'image se répéterait */ if(!on){ T.n=0; T.neuf=true; return; }
  if(!T.rt){ T.rt=new THREE.WebGLRenderTarget(T.px,T.px*T.h/T.l,{depthBuffer:false,generateMipmaps:false,wrapT:THREE.RepeatWrapping,colorSpace:THREE.NoColorSpace}); G.uTrace.value=T.rt.texture; }
  const d=(S.scroll-T.scroll+1200)%1200, tout=T.neuf||d>T.h-T.devant; if(!tout&&(++T.k<3||(!T.n&&d<1))) return; T.k=0; // la bande effacée garde un mètre d'avance
  const H=T.h, b=T.bande.value; if(tout) b.set(0,H,0,0); else { const y1=-T.scroll-T.devant+.5, y0=-S.scroll-T.devant-1, v=((y0%H)+H)%H; b.set(v-H,v-H+(y1-y0),0,0); } T.scroll=S.scroll; T.neuf=false;
  T.marques.geometry.instanceCount=T.n; T.marques.visible=T.n>0; if(T.n){ for(const a of [T.a,T.b]) a.needsUpdate=true; } T.n=0;
  const c=renderer.autoClear; renderer.autoClear=false; renderer.setRenderTarget(T.rt); film.raw(T.scene,T.cam); renderer.setRenderTarget(null); renderer.autoClear=c; }
