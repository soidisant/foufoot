'use strict';
/* ============ 9 ter. Les gros effets des super tirs : dessinés et fabriqués une fois au chargement, cachés, puis sortis le temps d'une frappe ============
   Rien ici ne connaît le match : les fiches de frappes.js commandent. Chaque effet a de quoi se ranger (cache), appelé par le fin() de sa fiche.
   motChoc     « CHOKBAR ! », lettres dessinées à la main, plein écran : montre(t) t = secondes depuis le choc, cache()
   yeuxRonds   deux yeux ronds posés sur le visage d'un joueur : pose(f,k) k = taille 0 à 1, cache() */
const effetAlea=(g,n)=>{ const r=mulberry(g); return ()=>(r()-.5)*2*n; };

/* ---- l'onomatopée : huit lettres taillées à grands coups, encre, papier, puis deux couleurs à plat ---- */
const motChoc=(()=>{
  const L=[ // chaque lettre : son contour (100 × 140), puis ses trous
    [[[98,14],[62,-4],[20,12],[-2,60],[6,116],[42,146],[104,130],[92,96],[58,106],[38,86],[37,56],[56,34],[94,48]]],
    [[[2,8],[42,0],[41,52],[66,47],[62,-6],[102,2],[96,138],[64,146],[67,80],[41,86],[45,136],[0,143]]],
    [[[52,-8],[94,16],[108,70],[88,126],[46,148],[6,122],[-6,64],[12,14]],[[52,38],[37,68],[46,104],[64,100],[71,66]]],
    [[[-10,2],[28,-4],[28,54],[78,-14],[116,8],[66,64],[122,130],[80,150],[29,92],[31,138],[-8,144]]],
    [[[-4,4],[64,-8],[100,18],[96,50],[76,66],[108,90],[104,126],[70,148],[-2,143]],[[36,27],[60,25],[62,45],[37,50]],[[37,84],[66,82],[67,110],[38,115]]],
    [[[36,-4],[74,-8],[114,138],[74,146],[67,114],[39,117],[32,146],[-8,138]],[[54,42],[62,86],[45,88]]],
    [[[0,4],[68,-6],[102,22],[97,60],[74,76],[116,138],[72,147],[42,92],[41,143],[0,140]],[[40,31],[64,29],[62,54],[41,59]]],
    [[[22,-22],[70,-30],[54,90],[30,93]],null,[[26,106],[56,101],[61,137],[28,144]]],
  ], C=256;
  const tex=canvasTex(C*4,C*2,c=>{ L.forEach((P,n)=>{ const al=effetAlea(31+n,2.6), tr=(Q,f)=>{ Q.forEach(([x,y],i)=>{ const [u,v]=Q[(i+1)%Q.length], N=max(1,Math.round(hypot(u-x,v-y)/16)); for(let k=0;k<N;k++){ const a=lerp(x,u,k/N)+(k?al():0), b=lerp(y,v,k/N)+(k?al():0); f[i||k?'lineTo':'moveTo'](a,b); } }); f.closePath(); }, plein=new Path2D(), dehors=new Path2D();
      P.forEach((Q,i)=>{ if(!Q) return; tr(Q,plein); if(!i||P[1]===null) tr(Q,dehors); });
      c.save(); c.beginPath(); c.rect((n%4)*C,floor(n/4)*C,C,C); c.clip(); c.translate((n%4)*C+C/2,floor(n/4)*C+C/2); c.scale(1.27,1.27); c.translate(-50,-64); c.lineJoin='miter'; c.miterLimit=2.4;
      c.strokeStyle='#120c16'; c.lineWidth=34; c.stroke(dehors); c.strokeStyle='#fff8e4'; c.lineWidth=21; c.stroke(dehors); c.strokeStyle='#120c16'; c.lineWidth=9; c.stroke(plein); c.fillStyle='#ffd234'; c.fill(plein,'evenodd');
      c.save(); c.clip(plein,'evenodd'); const r=mulberry(70+n); c.fillStyle='#f4762a'; c.beginPath(); c.moveTo(-20,96); for(let x=-20;x<=130;x+=11) c.lineTo(x+(r()-.5)*5,64-x*.10+(x/11&1?-15:13)*(.6+r()*.7)); c.lineTo(130,170); c.lineTo(-20,170); c.fill(); // rouge qui monte en flammes
      c.fillStyle='#d8261c'; c.beginPath(); c.moveTo(-20,130); for(let x=-20;x<=130;x+=13) c.lineTo(x+(r()-.5)*5,108-x*.10+(x/13&1?-12:12)*(.6+r()*.7)); c.lineTo(130,170); c.lineTo(-20,170); c.fill();
      c.strokeStyle='#120c16'; c.lineCap='round'; for(let i=0;i<7;i++){ const x=-6+i*18+r()*7, y=150-r()*6, l=16+r()*22; c.lineWidth=2.2+r()*1.6; c.beginPath(); c.moveTo(x,y); c.lineTo(x+l*.42,y-l); c.stroke(); } // hachures à la plume
      c.strokeStyle='#fffdf0'; c.lineWidth=5; c.beginPath(); c.moveTo(12,14+r()*5); c.lineTo(34,9); c.moveTo(11,26); c.lineTo(13,38); c.stroke(); c.restore(); c.restore(); }); });
  const LG=[1,1.02,1.05,1.14,1.05,1.12,1.10,.66], P=[],U=[],A=[],B=[],I=[], place=(ids,x0,x1,y0,y1,s0,s1)=>{ const w=ids.map((n,i)=>LG[n]*lerp(s0,s1,i/(ids.length-1))), T=w.reduce((a,b)=>a+b); let x=0; return ids.map((n,i)=>{ const k=(x+w[i]/2)/T; x+=w[i]; return [lerp(x0,x1,k),lerp(y0,y1,k)+(i%2?.035:-.03),lerp(s0,s1,i/(ids.length-1)),[.13,-.05,.07,-.10,.08,-.06,.09,-.14][n]]; }); };
  const large=place([0,1,2,3,4,5,6,7],-1.71,1.73,.42,.62,.335,.485), haut=[...place([0,1,2,3],-.455,.44,.79,.83,.195,.205),...place([4,5,6,7],-.445,.45,.40,.44,.225,.235)];
  for(let n=0;n<8;n++){ for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ P.push(x,y,n); U.push((n%4+(x+1)/2)/4,1-(floor(n/4)+(1-y)/2)/2); A.push(...large[n]); B.push(...haut[n]); } const a=n*4; I.push(a,a+1,a+2,a,a+2,a+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4)); g.setAttribute('aB',new THREE.Float32BufferAttribute(B,4)); g.setIndex(I);
  const u={ t:{value:tex}, uT:{value:0}, uS:{value:0}, uA:FX.uA, uV:{value:calm?0:1} };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u, transparent:true, depthTest:false, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aA,aB;uniform float uT,uS,uA,uV;varying vec2 vU;varying float vO;
    void main(){ vU=uv; float n=position.z, e=clamp((uT-n*.028)/.10,0.,1.); vec4 L=uA<1.?aB:aA; if(uA>=1.){ float q=min(1.,uA/1.74); L.xyz*=vec3(q,1.,q); } else { float q=uA/.47; q=min(q,1.35); L.xz*=q; }
      float s=L.z*mix(1.+1.9*uV,1.,1.-(1.-e)*(1.-e))*(1.+uV*.10*sin(min(1.,max(0.,uT-n*.028-.1)*7.)*3.14159)), h=floor(uT*12.), r=L.w+uV*.035*sin(h*2.3+n*1.7); vec2 c=L.xy+uV*vec2(sin(h*3.1+n),cos(h*4.7+n*2.))*.007;
      c+=uS*uS*(vec2(c.x*.9+(n-3.5)*.12,.5+.12*n)+vec2(0.,c.y)*.6); r+=uS*(mod(n,2.)<.5?.8:-.7); s*=1.+uS*.7; vO=step(.001,e)*(1.-smoothstep(.55,1.,uS));
      vec2 p=position.xy*s; p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+c; gl_Position=vec4(p.x/uA,p.y,0.,1.); }`,
    fragmentShader:`varying vec2 vU;varying float vO;uniform sampler2D t;void main(){ vec4 c=texture2D(t,vU); if(c.a*vO<.01) discard; gl_FragColor=vec4(c.rgb,c.a*vO);
    #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=60; m.visible=false; scene.add(m);
  return { montre(t,sortie=0){ m.visible=t>0&&sortie<1; u.uT.value=t; u.uS.value=sortie; }, cache(){ m.visible=false; } }; })();

/* ---- les yeux ronds : deux billes blanches cernées d'encre qui jaillissent du visage ---- */
const yeuxRonds=(()=>{ const g=new THREE.Group(), geo=new THREE.SphereGeometry(1,20,14), pu=new THREE.CircleGeometry(1,16), blanc=flat(0xfffdf4), noir=flat(INK,{side:THREE.DoubleSide}), Y=[-1,1].map(c=>{ const o=inked(new THREE.Mesh(geo,blanc)), p=new THREE.Mesh(pu,noir); p.position.z=-1.04; p.scale.set(.24,.24,1); o.add(p); o.frustumCulled=p.frustumCulled=false; g.add(o); o.userData.c=c; return o; }); g.visible=false;
  return { pose(f,k,dx=0,dy=0){ const h=f.bones[2]; if(g.parent!==h) h.add(g); g.visible=k>.02; for(const o of Y){ const c=o.userData.c, r=.054*k*(c<0?1.06:.96); o.position.set(c*.056,.172,-.128-.02*k); o.rotation.y=c*-.16; o.scale.set(r,r*1.14,r*.62); const p=o.children[1]; p.position.x=dx*.5; p.position.y=dy*.5; } }, cache(){ g.visible=false; g.removeFromParent(); } }; })();

/* ---- le corps mou : un choc creuse le ventre comme un oreiller, et l'onde parcourt tout le corps ----
   ventreMou.equipe(f) une fois, à la création du joueur ; puis ventreMou.regle(creux en mètres, temps de l'onde, force de l'onde), et regle(0,0,0) pour le remettre comme avant */
const ventreMou=(()=>{ const u={ value:new THREE.Vector4() }, MOU=`#include <begin_vertex>
  if(uMou.x+uMou.z>0.){ vec3 q=position-vec3(0.,1.09,0.); float r=length(q.xy*vec2(1.,.86)), av=smoothstep(.05,-.05,position.z), tronc=(1.-smoothstep(.165,.20,abs(position.x)))*smoothstep(.80,.90,position.y)*(1.-smoothstep(1.36,1.46,position.y))*step(aUv.x*step(.5,aSlot)*step(aSlot,1.5),0.);
    float c=exp(-r*r*48.); transformed.z+=uMou.x*tronc*(c*mix(.75,1.,av)-av*.62*exp(-pow((r-.21)*12.,2.))); transformed.x+=position.x/.15*uMou.x*tronc*.26*exp(-q.y*q.y*26.); // le creux devant, la bosse derrière, le bourrelet autour
    float d=length(q*vec3(.7,1.,.7))-uMou.y, main_=1.-step(.176,abs(position.x))*step(position.y,1.03); transformed+=normalize(objectNormal)*uMou.z*main_*step(position.y,1.50)*(exp(-d*d*70.)-.55*exp(-(d+.17)*(d+.17)*90.)+.45*exp(-(d+.34)*(d+.34)*90.)); } // l'onde : un bourrelet qui part du ventre et descend jusqu'aux pieds, suivi d'un plus petit
`;
  const mouille_=(m,cle)=>{ const av=m.onBeforeCompile; m.onBeforeCompile=s=>{ av(s); s.uniforms.uMou=u; s.vertexShader='uniform vec4 uMou;\n'+s.vertexShader.replace('#include <begin_vertex>',MOU); }; m.customProgramCacheKey=()=>cle; m.needsUpdate=true; return m; };
  return { equipe(f){ mouille_(f.mesh.material,'fighterMou'); const e=inkBody.clone(); e.onBeforeCompile=inkBody.onBeforeCompile; f.ink.material=mouille_(e,'inkMou'); }, regle(creux,t,o){ u.value.set(creux,t,o,0); } }; })();
