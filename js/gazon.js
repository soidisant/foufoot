'use strict';
/* ============ 6 quater. Le gazon : des brins en relief autour de la caméra ============
   Une seule grande touffe de triangles, toujours la même, posée devant la caméra : chaque brin a sa place fixe sur la pelouse et réapparaît de l'autre côté quand on l'a dépassé.
   Il prend la couleur du sol sous son pied (tonte, heure, pluie, surface), l'ombre des joueurs, le vent du lieu, et se couche sous les pieds et le ballon. Pas de brin sur les lignes, la terre ni les flaques. */
const GAZON={ cote:24, touffes:5200, brins:5, fleurs:620, // la parcelle, en mètres, et ce qu'on y sème
  lieu:{ 0:{ haut:.070, vent:.45, fleurs:0 }, 1:{ haut:.120, vent:.9, fleurs:1 }, 2:{ haut:.088, vent:1.4, fleurs:.3 }, 3:{ haut:.052, vent:0, fleurs:0 } } }; // hauteur des brins, force du vent, part de pâquerettes, selon la façon de tondre
const HU={ uCote:{value:GAZON.cote}, uPortee:{value:16}, uHaut:{value:.06}, uFleurs:{value:0}, uCercle:{value:[new THREE.Vector4(),new THREE.Vector4()]}, uPied:{value:Array.from({length:12},()=>new THREE.Vector3(0,0,0))} };
const herbe=(()=>{ const r=mulberry(31), {cote,touffes,brins,fleurs}=GAZON, pos=[], o=[], v=[]; // position : centre de la touffe ; aO : écart, penché, hasard ; aV : largeur, hauteur, sorte (0 brin, 1 pétales, 2 cœur)
  const som=(x,z,a,b)=>{ pos.push(x,0,z); o.push(...a); v.push(...b); };
  for(let i=0;i<touffes;i++){ const x=r()*cote, z=r()*cote, t=r(); for(let k=0;k<brins;k++){ const e=(k-(brins-1)/2)/brins, a=[e*.11+(r()-.5)*.05,(r()-.5)*.09,e*1.5+(r()-.5)*.7,(t*.7+r()*.3)]; som(x,z,a,[-1,0,0]); som(x,z,a,[1,0,0]); som(x,z,a,[0,.7+r()*.6,0]); } }
  for(let i=0;i<fleurs;i++){ const x=r()*cote, z=r()*cote, a=[0,0,(r()-.5)*.5,r()]; for(const [n,R,s] of [[10,1,1],[5,.36,2]]) for(let k=0;k<n;k++){ const p=k/n*2*PI, q=(k+1)/n*2*PI; som(x,z,a,[0,0,s]); const U=s<2&&k%2?R*.5:R, V=s<2&&!(k%2)?R*.5:R; som(x,z,a,[cos(p)*U,sin(p)*U,s]); som(x,z,a,[cos(q)*V,sin(q)*V,s]); } }
  const g=new THREE.BufferGeometry(), F=(a,n)=>new THREE.Float32BufferAttribute(a,n); g.setAttribute('position',F(pos,3)); g.setAttribute('normal',F(pos.map((_,i)=>i%3===1?1:0),3)); g.setAttribute('aO',F(o,4)); g.setAttribute('aV',F(v,3));
  const m=new THREE.Mesh(g,new THREE.MeshToonMaterial({gradientMap:ramp,side:THREE.DoubleSide})); m.material.onBeforeCompile=s=>{ Object.assign(s.uniforms,G,HU,LIT,BG,{uCurve:K});
    s.vertexShader=`attribute vec4 aO;attribute vec3 aV;varying vec3 vHe;varying vec2 vOm;uniform float uScroll,uGoal,uMid,uWet,uTonte,uCote,uPortee,uHaut,uVent,uFleurs,uHt,uNeige;uniform vec2 uFla;uniform vec3 uNeigeC,uG1,uG2,uG3,uEau,uBordA,uBordB,uPied[12];uniform vec4 uCercle[2];
    `+NOISE+TONTE+curveGLSL+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=vec3(0.,-9.,0.); vHe=vec3(0.); vOm=vec2(0.);
    { vec2 cp=cameraPosition.xz, fd=normalize(-vec2(viewMatrix[0][2],viewMatrix[2][2])+vec2(1e-4)), sc=vec2(0.,uScroll), coin=cp+fd*uCote*.36-uCote*.5, w=coin+mod(position.xz+sc-coin,uCote)+aO.xy, g=w-sc; float d=distance(w,cp), rnd=aO.w, reste=1.-smoothstep(uPortee*.42,uPortee,d), fleur=step(.5,aV.z);
      float garde=step(rnd,reste)*smoothstep(.9,1.5,d); if(fleur>.5) garde*=step(fract(rnd*13.7),uFleurs*smoothstep(.50,.66,ns((g-aO.xy)*.24+60.)))*(1.-smoothstep(uPortee*.55,uPortee*.7,d)); // par plaques, et de près
      if(garde>0.){ float e=w.y-uGoal, x=abs(w.x), l=1.; // sur une ligne, hors du terrain : rien
        l=min(l,abs(x-27.)); if(e>-.3){ if(x<27.2) l=min(l,abs(e)); if(e<5.7) l=min(l,abs(x-9.16)); if(x<9.3) l=min(l,abs(e-5.5)); if(e<16.7) l=min(l,abs(x-20.15)); if(x<20.3) l=min(l,abs(e-16.5)); float r=length(vec2(w.x,e-11.)); l=min(l,r-.12); if(e>16.5) l=min(l,abs(r-9.15)); }
        if(x<27.2) l=min(l,abs(w.y-uMid)); l=min(l,abs(length(vec2(w.x,w.y-uMid))-9.15)); if(x>29.9||e<-5.9) l=0.; float h=uHaut*(.62+.76*fract(rnd*5.3))*smoothstep(.09,.20,l)*smoothstep(0.,.14,reste-rnd*.999+.004)*smoothstep(.9,1.5,d); // il pousse en approchant, au lieu de surgir
        float terre=0., bd=abs(fract((g.y+(ns(vec2(g.x*.9,g.y*.6))-.5)*.9)/24.)-.5)*2.; vec3 c=mix(uG1,uG2,smoothstep(.485,.515,bd)); if(uTonte>.5) c=tonte(g,bd,d,terre); h*=1.-.92*smoothstep(.2,.6,terre);
        c=mix(c,uG3,smoothstep(9.,46.,d)*.55); if(e>0.&&e<16.5&&x<20.15) c*=mix(vec3(.83,.915,.864),vec3(1.05,1.04,.98),step(0.,sin(w.x*PI/3.36)));
        if(uWet>0.){ c*=mix(vec3(1.),vec3(.78,.86,.88),uWet); h*=1.-smoothstep(-.016,-.002,flaque(g)-uFla.y)*uWet; h*=1.-.25*uWet; }
        if(uTraceOn>0.&&uNeige<=0.){ vec4 tr_=traces(g); h*=1.-.9*smoothstep(.22,.55,tr_.r); }
        if(uNeige>0.){ vec4 tr_=traces(g); h*=1.-.8*max(smoothstep(.3,.5,tr_.r),smoothstep(.3,.5,tr_.b)); float ne=uNeige*smoothstep(-.02,.02,manteau(g)+tr_.g*(1.-tr_.r)*.48-tr_.r*.75)*smoothstep(.22,.4,l); h*=.75-.40*ne; c=mix(c,uNeigeC*vec3(.74,.82,.86),ne*.62); }
        for(int i=0;i<12;i++){ vec3 p=uPied[i]; if(p.z>0.) h*=mix(.28,1.,smoothstep(p.z*.55,p.z*1.25,distance(w,p.xy))); }
        for(int i=0;i<2;i++){ vec4 a=uCercle[i]; if(a.z>0.) h*=mix(.1,1.,smoothstep(.06,.34,abs(distance(w,a.xy)-a.z))); } // les cercles de passe couchent l'herbe, pour rester nets
        if(e>0.&&e<7.&&x<4.8) h*=mix(.35,1.,smoothstep(.55,1.,length(vec2(x/4.8,(e-1.2)/5.4)))); // devant le but, l'herbe est usée
        if(h>uHaut*.12){ { vec2 q_=w-cp; vec4 r_=projectionMatrix*viewMatrix*vec4(w.x,-dot(q_,q_)*abs(uCurve),w.y,1.); vOm=r_.xy/max(r_.w,.01)*.5+.5; } vec3 dr=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])), ht=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); float raf=rafale(w), v=(sin(uHt*2.6+g.x*1.3+g.y*.9+rnd*2.)*.22+(raf-.35)*1.3)*uVent; v/=1.+abs(v)*.9; /* même par grand vent, un brin plie sans se coucher */
        vec3 clair=mix(c,uG3,.55)*1.08, sombre=c*vec3(.50,.68,.62); float ton=fract(rnd*9.1); vec3 bout=ton<.34?sombre:ton<.72?mix(c,clair,.45):clair; bout=mix(bout,clair,smoothstep(.56,.62,raf)*min(1.,uVent)*.6);
        if(fleur<.5){ float la=.0085*(1.+d*.10)*(.8+.5*fract(rnd*3.7)); transformed=vec3(w.x,0.,w.y)+dr*(aV.x*la+aV.y*h*(aO.z*.55+v*.5))+vec3(0.,aV.y*h,0.); vHe=mix(c*vec3(.86,.92,.88),bout,min(1.,aV.y)); }
        else { float R=.024; h=max(h,.05)*1.05; transformed=vec3(w.x,h,w.y)+dr*(aO.z*.4+v*.4)*h+(dr*aV.x+ht*aV.y)*R; vHe=aV.z>1.5?vec3(.90,.62,.12):mix(vec3(.93,.92,.86),uG3,.12); if(l<.2||terre>.4) transformed.y=-9.; if(uWet>0.) vHe*=.8; } } } }`).replace('#include <project_vertex>',CURVED);
    s.fragmentShader='varying vec3 vHe;varying vec2 vOm;uniform sampler2D uOmb;uniform vec3 uOmbF;\n'+BGGLSL+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS).replace('#include <color_fragment>','diffuseColor.rgb=vHe;').replace(OUTLIGHT,`vec3 outgoingLight; { float sm=1.; if(uOmbF.x+uOmbF.y+uOmbF.z>0.){ vec3 b_=1.-uOmbF*smoothstep(.22,.78,texture2D(uOmb,vOm).rgb); sm=b_.x*b_.y*b_.z; } outgoingLight=bgp(mix(diffuseColor.rgb*vec3(.22,.34,.36)*uFill,diffuseColor.rgb*uKey,sm)); }`); };
  m.receiveShadow=true; m.frustumCulled=false; scene.add(m); return m; })();
/* Le réglage du menu, retenu d'une visite à l'autre. Coupée, la pelouse redevient peinte à plat, sans vent. La sécurité de boucle.js la coupe aussi, mais seulement pour la visite en cours */
function herbeRelief(on){ G.uHerbe.value=on?1:0; store.set('herbe',on?'1':'0'); cout.length=0; slowF=0; seen=0; }
if(store.get('herbe')==='0') G.uHerbe.value=0;

/* À chaque image : le vent avance, les pieds et le ballon écrasent l'herbe autour d'eux */
function gazonTick(){ const on=G.uHerbe.value>0&&BG.uBg.value.x<.3; /* pas d'herbe sur les fonds dessinés des super tirs */ herbe.visible=on; if(!G.uHerbe.value) G.uVent.value=0; if(!on) return; const l=GAZON.lieu[G.uTonte.value]||GAZON.lieu[0], P=HU.uPied.value, m=pas.instanceMatrix.array, x=camera.position.x, z=camera.position.z; let n=0;
  HU.uHaut.value=l.haut; G.uVent.value=calm?0:l.vent*(1+.4*G.uWet.value); HU.uFleurs.value=S.bal?max(l.fleurs,.35)*PAQUERETTES[S.bal.s]:l.fleurs*(S.sai==null||S.sai===LIEUX[atelierLieux.k]?.saison?1:PAQUERETTES[S.sai]); G.uHt.value=(S.clock||0)%900; HU.uPortee.value=clamp(cam.D+10,13,21);
  herbe.geometry.drawRange.count=HU.uFleurs.value>0?Infinity:GAZON.touffes*GAZON.brins*3; // les pâquerettes sont rangées après les brins : sans fleurs, on s'arrête avant
  for(let i=0;i<pas.count&&n<12;i++){ const j=i*16, px=m[j+12], pz=m[j+14]; if(hypot(px-x,pz-z)<HU.uPortee.value) P[n++].set(px,pz,max(.12,hypot(m[j],m[j+2])*.8)); } for(;n<12;n++) P[n].z=0;
  [ringIn,ringOut].forEach((o,i)=>HU.uCercle.value[i].set(o.position.x,o.position.z,o.visible?(i?.95:.61)*o.scale.x:0,0)); }
