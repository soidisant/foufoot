'use strict';
/* ============ 9 ter. Les gros effets des super tirs : dessinés et fabriqués une fois au chargement, cachés, puis sortis le temps d'une frappe ============
   Rien ici ne connaît le match : les fiches de frappes.js commandent. Chaque effet a de quoi se ranger (cache), appelé par le fin() de sa fiche.
   motChoc     « CHOKBAR ! », lettres dessinées à la main, plein écran : montre(t) t = secondes depuis le choc, cache() ; motMou : « BOING ! », pareil, en lettres molles
   yeuxRonds   deux yeux ronds posés sur le visage d'un joueur : pose(f,k) k = taille 0 à 1, cache() */
const effetAlea=(g,n)=>{ const r=mulberry(g); return ()=>(r()-.5)*2*n; };

/* ---- les onomatopées : des lettres dessinées à la main (planche de 4 × 2 cases), qui claquent une à une à l'écran ----
   motDessine(planche, places en largeur, places en hauteur, mou) rend { montre(t, sortie 0 à 1), cache() } ; une place = [x, y, taille, penché] ; mou = 1 : les lettres gigotent comme de la gelée */
function motDessine(tex,large,haut,mou=0){
  const P=[],U=[],A=[],B=[],I=[]; for(let n=0;n<large.length;n++){ for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ P.push(x,y,n); U.push((n%4+(x+1)/2)/4,1-(floor(n/4)+(1-y)/2)/2); A.push(...large[n]); B.push(...haut[n]); } const a=n*4; I.push(a,a+1,a+2,a,a+2,a+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4)); g.setAttribute('aB',new THREE.Float32BufferAttribute(B,4)); g.setIndex(I);
  const u={ t:{value:tex}, uT:{value:0}, uS:{value:0}, uA:FX.uA, uV:{value:calm?0:1}, uM:{value:mou} };
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u, transparent:true, depthTest:false, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aA,aB;uniform float uT,uS,uA,uV,uM;varying vec2 vU;varying float vO;
    void main(){ vU=uv; float n=position.z, e=clamp((uT-n*.028)/.10,0.,1.); vec4 L=uA<1.?aB:aA; if(uA>=1.){ float q=min(1.,uA/1.74); L.xyz*=vec3(q,1.,q); } else { float q=uA/.47; q=min(q,1.35); L.xz*=q; }
      float s=L.z*mix(1.+1.9*uV,1.,1.-(1.-e)*(1.-e))*(1.+uV*.10*sin(min(1.,max(0.,uT-n*.028-.1)*7.)*3.14159)), h=floor(uT*12.), r=L.w+uV*.035*sin(h*2.3+n*1.7); vec2 c=L.xy+uV*vec2(sin(h*3.1+n),cos(h*4.7+n*2.))*.007;
      c+=uS*uS*(vec2(c.x*.9+(n-3.5)*.12,.5+.12*n)+vec2(0.,c.y)*.6); r+=uS*(mod(n,2.)<.5?.8:-.7); s*=1.+uS*.7; vO=step(.001,e)*(1.-smoothstep(.55,1.,uS));
      vec2 p=position.xy*s; float g=uM*uV*.13*sin(uT*17.-n*.85)*exp(-uT*1.6); p*=vec2(1.+g,1.-g); c.y+=uM*uV*.030*sin(uT*17.-n*.85+1.6); p=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r))+c; gl_Position=vec4(p.x/uA,p.y,0.,1.); }`,
    fragmentShader:`varying vec2 vU;varying float vO;uniform sampler2D t;void main(){ vec4 c=texture2D(t,vU); if(c.a*vO<.01) discard; gl_FragColor=vec4(c.rgb,c.a*vO);
    #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=60; m.visible=false; scene.add(m);
  return { montre(t,sortie=0){ m.visible=t>0&&sortie<1; u.uT.value=t; u.uS.value=sortie; }, cache(){ m.visible=false; } }; }
/* « CHOKBAR ! » : huit lettres taillées à grands coups, encre, papier, puis deux couleurs à plat */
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
  const LG=[1,1.02,1.05,1.14,1.05,1.12,1.10,.66], place=(ids,x0,x1,y0,y1,s0,s1)=>{ const w=ids.map((n,i)=>LG[n]*lerp(s0,s1,i/(ids.length-1))), T=w.reduce((a,b)=>a+b); let x=0; return ids.map((n,i)=>{ const k=(x+w[i]/2)/T; x+=w[i]; return [lerp(x0,x1,k),lerp(y0,y1,k)+(i%2?.035:-.03),lerp(s0,s1,i/(ids.length-1)),[.13,-.05,.07,-.10,.08,-.06,.09,-.14][n]]; }); };
  const large=place([0,1,2,3,4,5,6,7],-1.71,1.73,.42,.62,.335,.485), haut=[...place([0,1,2,3],-.455,.44,.79,.83,.195,.205),...place([4,5,6,7],-.445,.45,.40,.44,.225,.235)];
  return motDessine(tex,large,haut); })();

/* « BOING ! » : des lettres rondes et molles, gonflées comme des coussins, trait à la plume */
const motMou=(()=>{ const C=256, L=[ // chaque lettre : un ou plusieurs traits (case de 100 × 130), tracés au gros pinceau rond
    [[[22,14],[20,112]],[[22,14],[62,8],[78,34],[58,56],[24,60]],[[24,60],[74,58],[88,90],[62,116],[20,112]]],
    [[[50,8],[14,30],[10,84],[40,118],[80,100],[90,48],[66,10],[50,8]]],
    [[[50,46],[48,116]],[[50,8],[51,10]]],
    [[[16,116],[18,16],[80,112],[84,12]]],
    [[[86,32],[58,6],[20,28],[12,78],[38,116],[80,104],[88,70],[58,68]]],
    [[[54,8],[48,76]],[[46,112],[47,114]]] ];
  const tex=canvasTex(C*4,C*2,c=>{ L.forEach((T,n)=>{ c.save(); c.beginPath(); c.rect((n%4)*C,floor(n/4)*C,C,C); c.clip(); c.translate((n%4)*C+C/2,floor(n/4)*C+C/2); c.scale(1.22,1.22); c.translate(-50,-62); c.lineCap=c.lineJoin='round';
    const trait=(w,f,dx=0,dy=0)=>{ c.strokeStyle=f; c.lineWidth=w; for(const P of T){ c.beginPath(); c.moveTo(P[0][0]+dx,P[0][1]+dy); for(let i=1;i<P.length-1;i++){ const m=[(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2]; c.quadraticCurveTo(P[i][0]+dx,P[i][1]+dy,m[0]+dx,m[1]+dy); } const q=P[P.length-1]; c.lineTo(q[0]+dx,q[1]+dy); c.stroke(); } };
    trait(58,'#1a0f16'); trait(48,'#fff8e4'); trait(37,'#1a0f16'); trait(29,'#c8432f'); trait(23,'#ff8f5e',-1.5,-2.5); trait(7,'#ffd9b0',-5.5,-7); c.restore(); }); });
  return motDessine(tex,[[-1.44,.50,.315,.16],[-1.06,.66,.30,-.10],[-.755,.53,.265,.06],[-.44,.68,.30,-.07],[-.05,.56,.315,.10],[.26,.70,.28,-.12]],[[-.345,.64,.150,.14],[-.185,.715,.145,-.10],[-.065,.645,.125,.06],[.075,.715,.145,-.07],[.235,.65,.150,.10],[.375,.72,.130,-.12]],1); })();

/* ---- les yeux ronds : deux billes blanches cernées d'encre qui jaillissent du visage ---- */
const yeuxRonds=(()=>{ const g=new THREE.Group(), geo=new THREE.SphereGeometry(1,20,14), pu=new THREE.CircleGeometry(1,16), blanc=flat(0xfffdf4), noir=flat(INK,{side:THREE.DoubleSide}), Y=[-1,1].map(c=>{ const o=inked(new THREE.Mesh(geo,blanc)), p=new THREE.Mesh(pu,noir); p.position.z=-1.04; p.scale.set(.24,.24,1); o.add(p); o.frustumCulled=p.frustumCulled=false; g.add(o); o.userData.c=c; return o; }); g.visible=false;
  return { pose(f,k,dx=0,dy=0){ const h=f.bones[2]; if(g.parent!==h) h.add(g); g.visible=k>.02; for(const o of Y){ const c=o.userData.c, r=.054*k*(c<0?1.06:.96); o.position.set(c*.056,.172,-.128-.02*k); o.rotation.y=c*-.16; o.scale.set(r,r*1.14,r*.62); const p=o.children[1]; p.position.x=dx*.5; p.position.y=dy*.5; } }, cache(){ g.visible=false; g.removeFromParent(); } }; })();

/* ---- le corps mou : le ballon s'enfonce à moitié dans le ventre, le maillot l'épouse, déborde tout autour et se plisse, et l'onde parcourt tout le corps ----
   ventreMou.equipe(f) une fois, à la création du joueur ; ventreMou.regle(creux 0 à 1, temps de l'onde, force de l'onde), et regle(0,0,0) pour le remettre comme avant ;
   ventreMou.lieu(f,v) = le centre du ballon planté, au nombril, buste penché ou pas ; ventreMou.R = son rayon */
const ventreMou=(()=>{ const u={ value:new THREE.Vector4() }, Y=1.185, R=.182, fond=c=>-.300+.125*c, C_=`uniform vec4 uMou;\nconst float YB=${Y.toFixed(3)}, RB=${R.toFixed(3)};\n`, MOU=`#include <begin_vertex>
  if(uMou.x+uMou.z>0.){ vec3 q=position-vec3(0.,YB,0.); float r=length(q.xy), av=smoothstep(.03,-.03,position.z), tronc=(1.-smoothstep(.185,.215,abs(position.x)))*smoothstep(.90,.955,position.y)*(1.-smoothstep(1.40,1.47,position.y))*step(aUv.x*step(.5,aSlot)*step(aSlot,1.5),0.), zb=-.300+.125*uMou.x;
    float creux_=zb+sqrt(max(0.,RB*RB-r*r))+.004, bord_=exp(-pow((r-RB*1.04)/.062,2.)), flanc_=smoothstep(.09,-.03,position.z); // devant : la surface suit l'arrière du ballon ; autour : un bourrelet qui le serre
    transformed.z=mix(transformed.z,max(transformed.z,creux_)-bord_*(.060+.022*step(q.y,0.))*uMou.x,tronc*av*step(.001,uMou.x)); transformed.z-=tronc*(flanc_-av*bord_)*.075*uMou.x*smoothstep(.09,.15,abs(position.x))*exp(-q.y*q.y*22.); transformed.z+=tronc*(1.-av)*uMou.x*.055*exp(-r*r*26.); transformed.x+=sign(position.x)*uMou.x*tronc*.052*smoothstep(.06,.15,abs(position.x))*exp(-q.y*q.y*26.); transformed.y+=uMou.x*tronc*av*sign(q.y)*.018*bord_;
    float d=length(q*vec3(.7,1.,.7))-uMou.y, main_=1.-step(.176,abs(position.x))*step(position.y,1.03); float short_=1.-.92*smoothstep(.54,.62,position.y)*(1.-smoothstep(.93,1.0,position.y)); transformed+=normalize(objectNormal)*uMou.z*main_*short_*step(position.y,1.50)*(exp(-d*d*70.)-.55*exp(-(d+.17)*(d+.17)*90.)+.45*exp(-(d+.34)*(d+.34)*90.)); } // l'onde : un bourrelet qui part du ventre et descend jusqu'aux pieds, suivi d'un plus petit
`, PLIS=`if(s==1&&uMou.x>.02&&abs(Rp.x)<.205){ vec2 m_=Rp.xy-vec2(0.,YB); float r_=length(vec3(m_,min(0.,-.10-Rp.z)*.9)), a_=atan(m_.y,abs(m_.x)+.03)*4.4+.35+step(0.,m_.x)*9., h_=fract(sin(floor(a_)*7.73)*43.7), l_=(.07+.13*h_)*uMou.x, e_=clamp((r_-RB*.96)/l_,0.,1.); // des plis qui rayonnent du ballon jusque sur les flancs, plus ou moins longs, et l'ombre du ballon
    ink=max(ink,LN((fract(a_+.10*sin(r_*34.+h_*9.))-.5)*r_/4.4,.0046*(1.-e_)+.0004)*step(e_,.99)*step(RB*.8,r_)*step(.15,h_)); sha=max(sha,smoothstep(px,-px,r_-RB-.030*uMou.x-.022*h_*uMou.x));
    float o_=abs(r_-uMou.y); ink=max(ink,LN(o_-.012,.0030)*step(.012,uMou.z)*step(RB+.03,r_)*.9); }
  sha=clamp(sha,0.,1.);`;
  const mouille_=(m,cle)=>{ const av=m.onBeforeCompile; m.onBeforeCompile=s=>{ av(s); s.uniforms.uMou=u; s.vertexShader=C_+s.vertexShader.replace('#include <begin_vertex>',MOU); if(s.fragmentShader.includes('sha=clamp(sha,0.,1.);')) s.fragmentShader=C_+s.fragmentShader.replace('sha=clamp(sha,0.,1.);',PLIS); }; m.customProgramCacheKey=()=>cle; m.needsUpdate=true; return m; };
  return { R, equipe(f){ mouille_(f.mesh.material,'fighterMou'); const e=inkBody.clone(); e.onBeforeCompile=inkBody.onBeforeCompile; f.ink.material=mouille_(e,'inkMou'); }, regle(creux,t,o){ u.value.set(creux,t,o,0); }, lieu(f,v){ return v.set(0,Y-REST[1][1],fond(u.value.x)).applyMatrix4(f.bones[1].matrixWorld); } }; })();

/* ---- le python : un long tube qui suit un chemin tracé d'avance, une tête, une mâchoire, un disque de lumière, un voile vert et or ----
   python.trace(points) points = [x,y,z, dosx,dosy,dosz] ; rend une fonction qui donne la distance parcourue à chaque point
   python.montre(h,{gueule,balance,taille}) la tête est à h mètres du départ, le corps suit derrière ; python.lieu(h,o) = un endroit du chemin ; vers+tourne : la tête se tourne vers un point (0 à 1)
   python.voile(k) lumière de légende, python.soleil(k) disque derrière la tête, python.fond(k) il se défait en écailles d'or, python.rang(r) ordre de dessin, python.cache() */
const python=(()=>{
  const N=104, M=12, DS=.1, MAX=900, LONG=17.5, R=.35, C=new Float32Array(MAX*6), E=new Float32Array((N+4)*6); let n=0, enGueule=false;
  const OR='#edbb3c', NUIT='#143324', VERT='#5da03f', SAPIN='#22623b', CREME='#f6eabc', ENCRE='#15101a';
  const los=(c,x,y,w,h,col)=>{ c.fillStyle=col; c.beginPath(); c.moveTo(x,y-h); c.lineTo(x+w,y); c.lineTo(x,y+h); c.lineTo(x-w,y); c.fill(); };
  /* La peau : à gauche le corps (le ventre aux deux bords, le dos au milieu, se répète en longueur), à droite la tête vue de dessus */
  const peauT=canvasTex(1024,512,c=>{ c.fillStyle=VERT; c.fillRect(0,0,1024,512); c.save(); c.beginPath(); c.rect(0,0,512,512); c.clip();
    c.strokeStyle='#3f7d35'; c.lineWidth=2.5; c.beginPath(); for(let k=-16;k<32;k++){ c.moveTo(k*32,0); c.lineTo(k*32+512,512); c.moveTo(k*32,0); c.lineTo(k*32-512,512); } c.stroke();
    for(let k=-1;k<3;k++){ const y=128+256*k; for(const s of [-1,1]){ los(c,256+s*128,y+128,58,96,NUIT); los(c,256+s*128,y+128,45,76,SAPIN); los(c,256+s*128,y+128,21,36,OR); } los(c,256,y,112,124,NUIT); los(c,256,y,98,109,OR); los(c,256,y,70,79,NUIT); los(c,256,y,59,67,SAPIN); los(c,256,y,33,38,CREME); los(c,256,y,17,20,NUIT); }
    for(const s of [-1,1]){ const X=v=>256+s*(256-v); c.fillStyle=CREME; c.fillRect(min(X(0),X(74)),0,74,512); c.fillStyle=NUIT; c.beginPath(); c.moveTo(X(70),0); for(let y=0;y<512;y+=64){ c.lineTo(X(70),y); c.lineTo(X(112),y+32); c.lineTo(X(70),y+64); } c.fill(); c.fillStyle=OR; for(let y=0;y<512;y+=64){ c.beginPath(); c.moveTo(X(72),y+9); c.lineTo(X(99),y+32); c.lineTo(X(72),y+55); c.fill(); } c.strokeStyle='#b79a55'; c.lineWidth=5; c.beginPath(); for(let y=16;y<512;y+=32){ c.moveTo(X(0),y); c.lineTo(X(66),y); } c.stroke(); c.strokeStyle=NUIT; c.lineWidth=5; c.beginPath(); c.moveTo(X(72),0); c.lineTo(X(72),512); c.stroke(); } c.restore();
    c.save(); c.beginPath(); c.rect(512,0,512,512); c.clip(); const X=x=>768+x*512, Y=z=>512*(1-(z+.32)/1.36), P=(L,col,w)=>{ c.beginPath(); for(const s of [-1,1]){ L.forEach(([x,z],i)=>c[i?'lineTo':'moveTo'](X(x*s),Y(z))); c.closePath(); } if(w){ c.strokeStyle=col; c.lineWidth=w; c.lineJoin='round'; c.stroke(); } else { c.fillStyle=col; c.fill(); } };
    c.fillStyle='#58993c'; c.fillRect(512,0,512,512); c.strokeStyle='#3f7d35'; c.lineWidth=3; c.beginPath(); for(let k=-12;k<24;k++){ c.moveTo(512+k*34,0); c.lineTo(512+k*34+512,512); c.moveTo(512+k*34,0); c.lineTo(512+k*34-512,512); } c.stroke();
    P([[.0,1.005],[.082,.98],[.142,.90],[.186,.76],[.217,.60],[.266,.42],[.314,.24],[.318,.06],[.6,.06],[.6,1.2],[0,1.2]],OR); P([[.0,1.005],[.082,.98],[.142,.90],[.186,.76],[.217,.60],[.266,.42],[.314,.24],[.318,.06],[.6,.06],[.6,1.2],[0,1.2]],NUIT,6); // lèvres d'or
    P([[.335,.10],[.245,.40],[.195,.36],[.20,.05],[.17,-.32],[.30,-.32]],NUIT); P([[.305,.08],[.243,.31],[.222,.29],[.225,.04],[.205,-.32],[.272,-.32]],SAPIN); // un bandeau sombre part de l'œil
    los(c,X(0),Y(.30),66,104,NUIT); los(c,X(0),Y(.30),55,90,OR); los(c,X(0),Y(.30),36,62,NUIT); los(c,X(0),Y(.30),27,49,CREME); los(c,X(0),Y(.30),12,24,SAPIN); los(c,X(0),Y(-.12),50,58,NUIT); los(c,X(0),Y(-.12),39,46,OR); los(c,X(0),Y(-.12),20,25,SAPIN); los(c,X(0),Y(.67),24,40,NUIT); los(c,X(0),Y(.67),16,29,OR);
    c.fillStyle=ENCRE; for(const s of [-1,1]){ c.beginPath(); c.ellipse(X(s*.085),Y(.89),9,14,s*.5,0,7); c.fill(); } c.restore();
    for(const [x,y,col] of [[512,0,'#c4525a'],[512,56,'#7c1f30'],[968,0,'#fff8e0'],[968,56,SAPIN]]){ c.fillStyle=col; c.fillRect(x,y,56,54); } }); peauT.wrapT=THREE.RepeatWrapping;
  const UV={ gorge:[.525,.95], fond:[.525,.84], dent:[.972,.95], sapin:[.972,.84] };
  /* Les matières : la même celluloïd que le reste, plus de quoi se défaire en écailles */
  const uD={ value:0 }, uG={ value:0 }, TEINTE={ value:new THREE.Color(.36,.56,.52) }, tetes='uniform float uD;varying vec3 vDi;\n'+NOISE, defait=`{ float dq=ns(vDi.xy*vec2(9.,7.)+vDi.z*5.)*.7+ns(vDi.xy*vec2(23.,19.)+3.)*.3; if(dq<uD) discard; if(uD>.01&&dq<uD+.09) diffuseColor.rgb=vec3(1.,.72,.12); }`, sommet=s=>{ s.uniforms.uD=uD; s.vertexShader='varying vec3 vDi;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDi=vec3(position.x+position.z*.7,position.y+position.z*.4,position.x*.3);'); };
  const cle=(m,k)=>{ m.customProgramCacheKey=()=>k; return m; };
  const peauM=cle(curved(new THREE.MeshToonMaterial({gradientMap:ramp,map:peauT,transparent:true}),s=>{ sommet(s); Object.assign(s.uniforms,LIT,{uTint:TEINTE}); s.fragmentShader='uniform vec3 uTint;\n'+tetes+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS).replace('#include <map_fragment>','#include <map_fragment>\n'+defait).replace(OUTLIGHT,celMain('diffuseColor.rgb','diffuseColor.rgb*uTint')); }),'pythonPeau');
  const oeilM=cle(flat(0xffffff,{vertexColors:true,transparent:true},s=>{ sommet(s); s.fragmentShader=tetes+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+defait); }),'pythonOeil');
  const encreM=cle(flat(INK,{side:THREE.BackSide,transparent:true},s=>{ sommet(s); inkOn('normal')(s); s.fragmentShader=tetes+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+defait); }),'pythonEncre');
  const lueurM=cle(flat(0xffe27a,{side:THREE.BackSide,transparent:true,depthWrite:false},s=>{ s.uniforms.uG=uG; s.uniforms.uT=auraT; s.vertexShader='uniform float uG,uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*uG*(.075+.05*sin(position.x*5.+position.z*4.1-uT*13.)*sin(position.y*6.+position.z*2.3+uT*9.));'); }),'pythonLueur');
  /* Le corps */
  const g=new THREE.BufferGeometry(), P=new Float32Array(N*(M+1)*3), T_=new Float32Array(N*(M+1)*3), U=new Float32Array(N*(M+1)*2), I=[]; for(let i=0;i<N-1;i++) for(let j=0;j<M;j++){ const a=i*(M+1)+j, b=a+1, c=a+M+1, d=c+1; I.push(a,c,b,b,c,d); }
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(T_,3)); g.setAttribute('uv',new THREE.BufferAttribute(U,2)); g.setIndex(I); const CO=Array.from({length:M+1},(_,j)=>cos(PI+2*PI*j/M)), SI=Array.from({length:M+1},(_,j)=>sin(PI+2*PI*j/M));
  /* La tête et la mâchoire : des tranches posées l'une derrière l'autre. [avant-arrière, demi-largeur, haut (ou bas), lèvre] */
  const tranche=(S,haut)=>{ const J=12, p=[],u=[],ix=[], w=J+1; S.forEach(([z,l,t,v])=>{ for(let j=0;j<=J;j++){ const a=PI*j/J, q=cos(a), s=sin(a), x=-sign(q)*pow(abs(q),.72)*l*(haut?1:-1); p.push(x,v+(t-v)*pow(s,.80),z); haut?u.push(.75+x*.5,max(.006,(z+.32)/1.36)):u.push(.02+.045*(j/J),z*.48); } }); // la peau
    for(let i=0;i<S.length-1;i++) for(let j=0;j<J;j++){ const a=i*w+j, c=a+w; ix.push(a,c,a+1,a+1,c,c+1); } const o=p.length/3; S.forEach(([z,l,,v],i)=>{ for(let j=0;j<=4;j++){ const x=(j/2-1)*l*.96*(haut?1:-1); p.push(x,v+(haut?1:-1)*.05*(1-(j/2-1)**2),z); u.push(...(i<1?UV.sapin:i<2?UV.fond:UV.gorge)); } }); for(let i=0;i<S.length-1;i++) for(let j=0;j<4;j++){ const a=o+i*5+j, c=a+5; ix.push(a,a+1,c,a+1,c+1,c); }
    const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); G.setIndex(ix); G.computeVertexNormals(); return G; };
  const colle=(L,coul)=>{ const p=[],q=[],u=[],k=[],ix=[], c=new THREE.Color(); for(const [G,m,v] of L){ const h=G.clone().applyMatrix4(m), o=p.length/3, A=h.attributes; p.push(...A.position.array); q.push(...A.normal.array); if(coul){ c.set(v); for(let i=0;i<A.position.count;i++) k.push(c.r,c.g,c.b); } else if(v) for(let i=0;i<A.position.count;i++) u.push(...v); else u.push(...A.uv.array); for(const i of h.index.array) ix.push(i+o); } const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); G.setAttribute('normal',new THREE.Float32BufferAttribute(q,3)); if(coul) G.setAttribute('color',new THREE.Float32BufferAttribute(k,3)); else G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); G.setIndex(ix); return G; };
  const mat=(x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz)), ID=mat(0,0,0,1), bille=new THREE.SphereGeometry(1,16,12), dent=new THREE.ConeGeometry(1,1,7).translate(0,.5,0);
  const hautG=colle([[tranche([[-.34,.18,.19,-.17],[-.14,.265,.235,-.11],[.06,.345,.255,-.06],[.24,.340,.27,-.035],[.42,.290,.255,-.02],[.60,.238,.20,-.01],[.76,.205,.16,0],[.90,.160,.125,.005],[.98,.10,.09,.012],[1.02,.012,.05,.03]],true),ID],
    ...[-1,1].flatMap(s=>[[bille,mat(s*.206,.226,.41,.062,.034,.185,.30,s*-.22,s*-.50),UV.sapin],[dent,mat(s*.105,.03,.88,.022,.095,.022,PI),UV.dent],[dent,mat(s*.165,.02,.72,.017,.07,.017,PI),UV.dent],[dent,mat(s*.20,.015,.56,.015,.055,.015,PI),UV.dent]]),[bille,mat(0,-.03,.07,.25,.11,.11),UV.fond]]);
  const basG=colle([[tranche([[-.20,.20,-.19,-.07],[.06,.318,-.175,-.05],[.28,.298,-.155,-.04],[.50,.238,-.13,-.03],[.70,.192,-.105,-.02],[.84,.148,-.08,-.015],[.93,.082,-.055,-.015],[.96,.012,-.035,-.02]],false),ID], ...[-1,1].flatMap(s=>[[dent,mat(s*.10,-.03,.83,.020,.08,.020),UV.dent],[dent,mat(s*.155,-.035,.66,.016,.06,.016),UV.dent]])]);
  const yeuxG=colle([-1,1].flatMap(s=>{ const a=s*.96; return [[bille,mat(s*.216,.148,.42,.080),'#ffd23a'],[bille,mat(s*(.216+.050),.152,.42+.038,.020,.064,.042,0,a),'#120d14'],[bille,mat(s*(.216+.046),.182,.42+.058,.015),'#fffdf0']]; }),true);
  const G=new THREE.Group(), tete=new THREE.Group(), haut=new THREE.Group(), bas=new THREE.Group(), tous_=[]; G.visible=false; scene.add(G);
  const piece=(geo,mt,ou,r)=>{ const m=new THREE.Mesh(geo,mt); m.frustumCulled=false; m.userData.r=r; ou.add(m); tous_.push(m); return m; }, corps=piece(g,peauM,G,.2); piece(g,encreM,G,.1); piece(g,lueurM,G,0); piece(hautG,peauM,haut,.4); piece(hautG,encreM,haut,.3); piece(hautG,lueurM,haut,0); piece(basG,peauM,bas,.4); piece(basG,encreM,bas,.3); piece(basG,lueurM,bas,0); piece(yeuxG,oeilM,haut,.6); piece(yeuxG,encreM,haut,.5);
  tete.add(haut,bas); tete.matrixAutoUpdate=false; G.add(tete); haut.position.set(0,0,-.05); bas.position.set(0,-.02,-.05);
  /* Le disque de lumière : triangles et losanges, comme une étoffe */
  const soleil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),flat(0xffffff,{transparent:true,depthWrite:false,map:canvasTex(512,512,c=>{ c.translate(256,256); const T=(k,r0,r1,w,col)=>{ c.fillStyle=col; for(let i=0;i<k;i++){ c.save(); c.rotate(i/k*2*PI); c.beginPath(); c.moveTo(-w,-r0); c.lineTo(0,-r1); c.lineTo(w,-r0); c.fill(); c.restore(); } }, O=(r,col,w)=>{ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.arc(0,0,r,0,7); c.stroke(); };
    T(16,196,250,27,'#f3c64a'); T(16,196,232,15,'#fff3b8'); O(188,'#f3c64a',14); O(170,'#fff3b8',5); for(let i=0;i<24;i++){ c.save(); c.rotate(i/24*2*PI); los(c,0,-146,10,15,i%2?'#f3c64a':'#9fce5a'); c.restore(); } O(122,'#f3c64a',6); c.fillStyle='#fff6c8'; c.globalAlpha=.55; c.beginPath(); c.arc(0,0,119,0,7); c.fill(); })})); soleil.frustumCulled=false; soleil.visible=false; scene.add(soleil);
  /* Le voile : tout le stade passe dans une lumière verte en haut, dorée en bas ; le python, dessiné après, garde ses couleurs */
  const uV={ value:0 }, voile=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:{uV}, transparent:true, depthTest:false, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.DstColorFactor, blendDst:THREE.ZeroFactor, vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 vU;uniform float uV;void main(){ vec3 c=mix(vec3(.80,.74,.34),vec3(.16,.42,.30),smoothstep(.05,.95,vU.y)); gl_FragColor=vec4(mix(vec3(1.),c,uV),1.); }' })); voile.frustumCulled=false; voile.visible=false; scene.add(voile);
  const rang=r=>{ tous_.forEach(m=>m.renderOrder=r+m.userData.r); voile.renderOrder=r-.5; soleil.renderOrder=r-.2; }; rang(8);
  /* Le chemin : une courbe souple par les points donnés, recoupée tous les dix centimètres */
  const D=new Float32Array(6), trace=Q=>{ const O=[], K=Q.length, at=(i,c)=>Q[clamp(i,0,K-1)][c]; n=0; let px=0,py=0,pz=0, reste=0; const pose_=v=>{ if(n<MAX){ C.set(v,n*6); n++; } };
    for(let i=0;i<K-1;i++){ O.push(max(0,(n-1)*DS)); for(let s=0;s<40;s++){ const t=s/40, a=[]; for(let c=0;c<6;c++){ const p0=at(i-1,c),p1=at(i,c),p2=at(i+1,c),p3=at(i+2,c); a.push(.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)); }
        if(!n){ pose_(a); [px,py,pz]=a; continue; } let d=hypot(a[0]-px,a[1]-py,a[2]-pz); while(d>=DS&&n<MAX){ const k=DS/d; px+=(a[0]-px)*k; py+=(a[1]-py)*k; pz+=(a[2]-pz)*k; pose_([px,py,pz,a[3],a[4],a[5]]); d=hypot(a[0]-px,a[1]-py,a[2]-pz); } } } O.push((n-1)*DS); return i=>lerp(O[floor(i)],O[min(K-1,floor(i)+1)],i-floor(i)); };
  const lit=(h,o,j)=>{ const q=clamp(h/DS,0,n-1.001), i=floor(q), k=q-i, a=i*6, b=a+6; for(let c=0;c<6;c++) o[j+c]=C[a+c]+(C[b+c]-C[a+c])*k; if(h>(n-1)*DS){ const e=h-(n-1)*DS; for(let c=0;c<3;c++) o[j+c]+=(C[b+c]-C[a+c])/DS*e; } };
  const lieu=(h,o)=>{ lit(h,D,0); return o.set(D[0],D[1],D[2]); }, X=new THREE.Vector3(), Y=new THREE.Vector3(), Z=new THREE.Vector3(), W=new THREE.Vector3();
  function montre(h,{gueule=.6,balance=0,taille=1,souffle=0,vers=null,tourne=0}={}){ G.visible=true; const L=min(LONG,max(.02,h)), dd=L/(N-1), fin=min(LONG*.5,L*.7), v0=(S.clock||0); // E : l'axe du corps, avec un point de plus à chaque bout pour les tangentes
    for(let i=-1;i<=N;i++){ const d=i*dd; lit(h-d,E,(i+1)*6); const s=balance*exp(-max(0,d)/1.1); if(s) E[(i+1)*6]+=s; }
    for(let i=0;i<N;i++){ const e=(i+1)*6, d=i*dd; let tx=E[e-6]-E[e+6],ty=E[e-5]-E[e+7],tz=E[e-4]-E[e+8], l=hypot(tx,ty,tz)||1; tx/=l;ty/=l;tz/=l; let nx=E[e+3],ny=E[e+4],nz=E[e+5]; const s=nx*tx+ny*ty+nz*tz; nx-=s*tx;ny-=s*ty;nz-=s*tz; l=hypot(nx,ny,nz)||1; nx/=l;ny/=l;nz/=l; const bx=ty*nz-tz*ny,by=tz*nx-tx*nz,bz=tx*ny-ty*nx;
      const r=taille*(lerp(.215,R,ease(clamp((d-.1)/2.6)))*(1+.035*sin(d*2.6-v0*7)+souffle*.10*exp(-(d-1.6)*(d-1.6))))*pow(clamp((L-d)/fin),.62)+.002; if(!i){ X.set(ny*tz-nz*ty,nz*tx-nx*tz,nx*ty-ny*tx); Y.set(nx,ny,nz); Z.set(tx,ty,tz); }
      for(let j=0;j<=M;j++){ const o=(i*(M+1)+j)*3, c=CO[j], w=SI[j], qx=c*nx+w*bx,qy=c*ny+w*by,qz=c*nz+w*bz; T_[o]=qx;T_[o+1]=qy;T_[o+2]=qz; P[o]=E[e]+qx*r;P[o+1]=E[e+1]+qy*r;P[o+2]=E[e+2]+qz*r; const q=(i*(M+1)+j)*2; U[q]=.5*j/M; U[q+1]=d/2.1; } }
    for(const k of ['position','normal','uv']) g.attributes[k].needsUpdate=true;
    if(tourne>0){ W.set(vers.x-E[6],vers.y-E[7],vers.z-E[8]).normalize(); Z.lerp(W,tourne).normalize(); X.set(0,1,0).cross(Z).normalize(); Y.copy(Z).cross(X); }
    tete.matrix.makeBasis(X,Y,Z).setPosition(E[6],E[7],E[8]).scale(V3.setScalar(taille)); tete.matrixWorldNeedsUpdate=true; haut.rotation.x=-.42*gueule; bas.rotation.x=.62*gueule; return tete.matrix; }
  return { trace, lieu, montre, rang, tete, axe:{ X, Y, Z }, get long(){ return (n-1)*DS; }, lueur(k){ uG.value=k; }, voile(k){ uV.value=k; voile.visible=k>.005; }, fond(k){ uD.value=k; for(const m of tous_) if(!m.userData.r) m.visible=k<.02; if(k>=1) G.visible=false; },
    soleil(k,t=0){ soleil.visible=k>.01; if(!soleil.visible) return; const e=tete.matrix.elements; soleil.position.set(e[12]-Z.x*.75,e[13]-Z.y*.75+.1,e[14]-Z.z*.75); soleil.quaternion.copy(camera.quaternion).multiply(QR.setFromAxisAngle(ZA,t*.35)); soleil.scale.setScalar(1.75*k); soleil.material.opacity=min(1,k); },
    ballon(v){ ballOnTop(false); ballM.renderOrder=v?tous_[0].renderOrder+.5:0; ballInk.renderOrder=v?ballM.renderOrder-.05:5; enGueule=v; for(const m of [ballM.material,ballInk.material]){ m.transparent=v; m.needsUpdate=true; } }, // dans la gueule, le ballon garde ses couleurs sous le voile
    cache(){ if(enGueule) this.ballon(false); G.visible=soleil.visible=voile.visible=false; uD.value=0; uV.value=0; } }; })();

/* ---- le ballon jumeau : un second ballon dans sa propre flamme (la frappe des frérots). jumeau.montre(x,y,z,couleurs,taille) le pose et le tourne dans le sens de sa course ; jumeau.cache() */
const jumeau=(()=>{ const U={ uT:auraT, uA:{value:new THREE.Color()}, uB:{value:new THREE.Color()}, uC:{value:new THREE.Color()}, uK:{value:1}, uTw:{value:0} }, G=new THREE.Group(), D=new THREE.Vector3(), O=new THREE.Vector3(), AV=new THREE.Vector3(0,0,1), q=new THREE.Quaternion(); G.visible=false; scene.add(G);
  const copie=m=>Object.assign(m.clone(),{ onBeforeCompile:m.onBeforeCompile, customProgramCacheKey:m.customProgramCacheKey, transparent:true, depthTest:false }), pose=(m,r)=>{ m.frustumCulled=false; m.userData.r=r; G.add(m); return m; };
  const F=aura.map((a,i)=>pose(new THREE.Mesh(auraGeo,new THREE.ShaderMaterial({ uniforms:{...U,uL:{value:i},uCurve:K}, transparent:true, depthWrite:false, side:THREE.DoubleSide, vertexShader:a.material.vertexShader, fragmentShader:a.material.fragmentShader })),i*.1)), E=pose(new THREE.Mesh(ballInk.geometry,copie(ballInk.material)),.4), B=pose(new THREE.Mesh(ballM.geometry,copie(ballM.material)),.5); E.scale.setScalar(1.3); B.scale.setScalar(1.3);
  return { montre(x,y,z,c,t=1){ if(!G.visible){ G.visible=true; O.set(x,y,z-1); F.forEach(m=>m.quaternion.identity()); } D.set(O.x-x,O.y-y,O.z-z); O.set(x,y,z); if(D.lengthSq()>1e-6){ q.setFromUnitVectors(AV,D.normalize()); F.forEach(m=>m.quaternion.slerp(q,.5)); } G.position.set(x,y,z); F.forEach(m=>m.scale.setScalar(t)); B.rotation.x-=.5; U.uA.value.set(c[0]); U.uB.value.set(c[1]); U.uC.value.set(c[2]);
      const b=ballG.position, p=camera.position, loin=p.distanceToSquared(G.position)>p.distanceToSquared(b)?2:7; for(const m of G.children) m.renderOrder=loin+m.userData.r; }, // le plus proche des deux passe devant
    cache(){ G.visible=false; } }; })();
