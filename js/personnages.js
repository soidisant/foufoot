'use strict';
/* ============ 1. Réglages ============ */
const CFG = { step:1/60, curve:.0017, flight:.26, feintCd:3.5, contact:.9, reveal:1.9, lob:.56, goalFrom:68, duel:27, shootTo:10.5, ball:.17 };
const PLUIE = L => L>=4 && L%3===1; // il pleut aux niveaux 4, 7, 10, 13…
const glisse = (L,k,cam) => { const p=PLUIE(L); return { pluie:p, pGl:L<3?0:Math.min((cam?.14:.16)+.045*(L-3)+(p?.16:0), cam?.45:.55), glDe:cam?(p?1.88:1.8):p?1.75:1.5, glK:1+(min(.18+.045*max(0,L-3),.55)+(p?.2:0))*k, apresSaut:cam?1.3:.5 }; };
const levelRules = L => ({
  waves:   Math.min(5+L, 16),
  gap:     Math.max(1.05, 2.25-.14*(L-1)),
  speed:   Math.min(11+1.1*L, 24),
  good:    Math.max(.62, .95-.025*(L-1)),
  perfect: Math.max(.24, .42-.014*(L-1)),
  pBlock:  L<2 ? 0 : Math.min(.35+.08*L, .85),
  pWall:   L<3 ? 0 : Math.min(.1+.03*L, .34),
  pFar:    L<5 ? 0 : Math.min(.05*L, .5),
  pDouble: L<3 ? 0 : Math.min(.1+.04*L, .45),
  pDelay:  L<4 ? 0 : Math.min(.1+.03*L, .35),
  // duel : portée du gardien, balayage de la visée (déborde des poteaux), durée, défenseurs dans l'axe
  reach:   Math.min(1.45+.09*(L-1), 2.35),
  amp:     Math.min(3.85+.04*L, 4.2),
  aim:     Math.max(1.45, 2.4-.09*(L-1)),
  aimY:    Math.max(.95, 1.5-.05*(L-1)),
  duel:    Math.max(2.7, 4.3-.16*(L-1)),
  wall:    L<3 ? 0 : L<9 ? 1 : 2,
  // tacles glissés lancés de loin : fréquence, instant du départ, vitesse ; la pluie les rend plus fréquents, plus longs et plus rapides
  ...glisse(L, 1, 0),
});
const RIVALS = [ // c : maillot, manches, short, bas, liseré ; n9 : numéro ; k : dessin du maillot (voir KIT)
  { n:'Les Roseaux',     c:[0xf7c62b,0xf7c62b,0x1f7a3f,0xf7c62b,0x1f7a3f], n9:0x1f7a3f, k:[1,1,0,0],  a:'#d8aa3e', b:'#33613f' },
  { n:'Granit FC',       c:[0x8f9bb0,0x8f9bb0,0x2b3142,0x2b3142,0x2b3142], n9:0xffffff, k:[0,1,1,0],  a:'#565d68', b:'#2b2f3a' },
  { n:'Les Faucons',     c:[0xd24a3e,0xd24a3e,0xf6f7fb,0xd24a3e,0xffffff], n9:0xffffff, k:[0,1,5,0],  a:'#b13a2e', b:'#5a1c18' },
  { n:'AS Tempête',      c:[0x17a79c,0x17a79c,0x0e4560,0x17a79c,0x0e4560], n9:0xffffff, k:[1,1,3,0],  a:'#2f8880', b:'#1c4350' },
  { n:'Loups Noirs',     c:[0x363a4a,0x363a4a,0x2b2e3c,0x363a4a,0xd8483c], n9:0xffffff, k:[1,1,-1,0], a:'#24242e', b:'#b13a2e' },
  { n:'Union du Volcan', c:[0xf47c1c,0xf47c1c,0x7a1f1c,0xf47c1c,0x7a1f1c], n9:0xffffff, k:[0,1,4,0],  a:'#c96f2e', b:'#5f2118' },
  { n:'Les Scorpions',   c:[0xa58cc8,0xa58cc8,0xf2ead2,0xa58cc8,0x4a2f70], n9:0x2b1b48, k:[0,1,3,0],  a:'#684598', b:'#2b1b48' },
  { n:'Étoile Boréale',  c:[0xf1f6ff,0xf1f6ff,0x141d4a,0xf1f6ff,0x141d4a], n9:0x141d4a, k:[0,1,2,0],  a:'#141d4a', b:'#86b2c6' },
];
const THEMES = [ // ciel en trois tons, pelouse proche/bande/lointaine, foule, nuages (soleil, ombre), lumière et ombre des dessins, liseré à contre-jour ; gouaches un peu passées, comme une bande vidéo des années 90
  { top:0x0f4a86, mid:0x2f86b0, low:0x9fcbd0, g1:0x35803f, g2:0x2c7037, g3:0x6f9e54, crowd:0xd2cfc0, cl:0xf1efe2, cs:0x7fb0c4, haze:0x7fa6b8, key:0xfff8e6, fill:0xf4f2ff, rim:0xffffff, rimK:0,   sunC:0xfffdf0, sunAt:[0,0,0],       stars:0, lamp:0 },
  { top:0x2a6690, mid:0x6aa4b0, low:0xe6d3a0, g1:0x677f3a, g2:0x566e33, g3:0xa89f58, crowd:0xd4c8b0, cl:0xf3e8cc, cs:0xb7a48c, haze:0xa9b3ac, key:0xffedcb, fill:0xf6e2d2, rim:0xfff0b8, rimK:.2, sunC:0xfff6d8, sunAt:[.40,.34,.045],   stars:0, lamp:0 },
  { top:0x34315f, mid:0x9c5058, low:0xdc9550, g1:0x65703c, g2:0x56633a, g3:0x9a8a4c, crowd:0xd4ae94, cl:0xdcb184, cs:0x76506a, haze:0xae7a68, key:0xffd9b4, fill:0xb097b4, rim:0xffb45a, rimK:.5,  sunC:0xffecb8, sunAt:[-.30,.135,.085], stars:0, lamp:.25 },
  { top:0x080e28, mid:0x16305e, low:0x3a6490, g1:0x27643f, g2:0x1f5537, g3:0x55886a, crowd:0x7f8aa8, cl:0x647aa0, cs:0x212d52, haze:0x2f4870, key:0xe6ecf4, fill:0x8c98c0, rim:0xcfe0ff, rimK:.35, sunC:0xf4f6ff, sunAt:[.36,.36,.03],   stars:1, lamp:1 },
];

// le même moment de la journée sous la pluie : ciel d'ardoise, nuages lourds, pelouse trempée, projecteurs allumés
const melange=(a,b,k)=>{ let o=0; for(const s of [16,8,0]) o|=Math.round((a>>s&255)*(1-k)+(b>>s&255)*k)<<s; return o; };
const averse=T=>({ top:melange(T.top,0x2f3f52,.72), mid:melange(T.mid,0x5d7384,.74), low:melange(T.low,0x9aa9ae,.70), g1:melange(T.g1,0x24503f,.55), g2:melange(T.g2,0x1d4437,.55), g3:melange(T.g3,0x5f7f74,.62), crowd:melange(T.crowd,0x8e99a3,.6), cl:melange(T.cl,0x93a1ab,.72), cs:melange(T.cs,0x4b5b6b,.74), haze:melange(T.haze,0x7c8d98,.6), key:melange(T.key,0xdfe7ea,.7), fill:melange(T.fill,0xa9b6c4,.6), rim:0xdfeaf2, rimK:.28, sunC:T.sunC, sunAt:[0,0,0], stars:0, lamp:max(T.lamp,.6) });

/* ============ 2. Outils ============ */
const mulberry = a => () => { a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const { sin, cos, abs, min, max, PI, floor, sqrt, pow, exp, hypot, sign } = Math;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k, damp=(a,b,k,dt)=>lerp(a,b,1-exp(-k*dt));
const ease=k=>k*k*(3-2*k), seg=(t,a,b)=>clamp((t-a)/(b-a));
const $=id=>document.getElementById(id);
const store={ get(k,d){ try{ return localStorage.getItem('foufoot.'+k) ?? d; }catch{ return d; } }, set(k,v){ try{ localStorage.setItem('foufoot.'+k,v); }catch{} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const art = mulberry(7);          // hasard du décor, séparé de celui du jeu

/* ============ 3. Rendu : scène, lumière, monde bombé, encre ============ */
const view=$('view');
const renderer=new THREE.WebGLRenderer({ canvas:view, antialias:true });
renderer.shadowMap.enabled=false; // comme sur celluloïd : pas d'ombre calculée, un ovale peint sous chaque joueur
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(52,1,.08,700);
const sun=new THREE.DirectionalLight(0xffffff,2.5), amb=new THREE.HemisphereLight(0xffffff,0xb8d8a8,1.5);
sun.position.set(-9,15,-7); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02;
Object.assign(sun.shadow.camera,{left:-15,right:15,top:16,bottom:-16,near:1,far:50});
scene.add(sun,sun.target,amb);

const K={ value:CFG.curve };
// Le terrain tombe avec le carré de la distance : tout surgit de derrière l'horizon.
const CURVED=`vec4 wp=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;
#endif
wp=modelMatrix*wp; if(uCurve<0.) wp.y=-wp.y; vec2 cd=wp.xz-cameraPosition.xz; wp.y-=dot(cd,cd)*abs(uCurve);
vec4 mvPosition=viewMatrix*wp; gl_Position=projectionMatrix*mvPosition; if(uCurve<0.) gl_Position.y=-gl_Position.y;`; // courbure négative : le reflet dans l'eau. Le corps est retourné avant la courbure, il reste collé aux pieds partout ; l'image aussi, pour que les faces gardent leur sens
const curveGLSL='uniform float uCurve;\n';
// Un grand angle étire en largeur ce qui est au bord de l'image : chaque personnage est resserré d'autant autour de son axe. Le cadrage et les appuis au sol ne bougent pas
const DROIT={ value:1 }, REDRESSE=`
{ vec4 ce=modelMatrix*vec4(0.,1.,0.,1.); if(uCurve<0.) ce.y=-ce.y; vec2 ch=ce.xz-cameraPosition.xz; ce.y-=dot(ch,ch)*abs(uCurve); ce=viewMatrix*ce; if(ce.z<-.5&&mvPosition.z<-.05){ float cx=ce.x/-ce.z, px_=mvPosition.x/-mvPosition.z; gl_Position.x=(cx+(px_-cx)*mix(1.,inversesqrt(1.+cx*cx),uDroit))*projectionMatrix[0][0]*gl_Position.w; } }`;
function curved(m,extra){ m.onBeforeCompile=s=>{ s.uniforms.uCurve=K; s.vertexShader=curveGLSL+s.vertexShader.replace('#include <project_vertex>',CURVED); extra?.(s); }; m.customProgramCacheKey=()=>'c'+(extra?extra.toString().length:0); return m; }
const ramp=new THREE.DataTexture(new Uint8Array([150,150,150,255, 255,255,255,255, 255,255,255,255]),3,1);
ramp.minFilter=ramp.magFilter=THREE.NearestFilter; ramp.needsUpdate=true;
/* Celluloïd : une couleur au soleil, une couleur à l'ombre, choisies comme à la gouache ; rien n'est simplement assombri */
const LIT={ uKey:{value:new THREE.Color(1,1,1)}, uFill:{value:new THREE.Color(1,1,1)}, uRim:{value:new THREE.Vector4(1,1,1,0)} };
const HS={};
function shadeOf(c,skin){ const o=c.isColor?c.clone():new THREE.Color(c); o.getHSL(HS,THREE.SRGBColorSpace); let {h,s,l}=HS;
  if(skin) return o.setHSL((h-.006+1)%1,s*.74,l*.83,THREE.SRGBColorSpace);
  if(l>.86&&s<.6||l>.95) return o.setHSL(.60,.17,.74,THREE.SRGBColorSpace);           // blanc : ombre bleutée
  if(l<.16) return o.setHSL(h,s,l*.55,THREE.SRGBColorSpace);
  const d=((.68-h+1.5)%1)-.5; return o.setHSL((h+clamp(d,-.03,.03)+1)%1,s*.98,l*.68,THREE.SRGBColorSpace); }
const peau=v=>{ const o=new THREE.Color(v), h=o.getHSL({},THREE.SRGBColorSpace); return o.setHSL(h.h,h.s*.86,h.l*.915,THREE.SRGBColorSpace); };
const CELPARS='#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nuniform vec3 uKey,uFill;uniform vec4 uRim;\n';
const OUTLIGHT='vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;';
const celMain=(lit,shade,flash='',seuil='.12')=>`
#if NUM_DIR_LIGHTS > 0
  vec3 sunV=directionalLights[0].direction;
#else
  vec3 sunV=normalize(vec3(-.5,.7,.5));
#endif
  vec3 kL=normalize(sunV*.30+vec3(-.66,.50,.44)); float nl=dot(normal,kL), aa=max(fwidth(nl),.004);
  float lt=smoothstep(${seuil}-aa,${seuil}+aa,nl); lt=min(lt,step(.5,getShadowMask()));
  vec3 cL=${lit}, cS=${shade}; vec3 outgoingLight=mix(cS*uFill,cL*uKey,lt);
  { float nv=max(0.,dot(normal,normalize(vViewPosition))), rm=smoothstep(.62,.66,1.-nv)*smoothstep(.05,.12,dot(normal,sunV)); outgoingLight=mix(outgoingLight,max(outgoingLight,cL*uRim.rgb),rm*uRim.a); }
  ${flash}`;
// Fond de super tir : dégradé radial et rayons d'encre, dessinés à la place du stade, derrière les joueurs
const BG={ uBg:{value:new THREE.Vector4(0,.5,.5,1)}, uBa:{value:new THREE.Color()}, uBb:{value:new THREE.Color()}, uInk:{value:new THREE.Color(0x050310)}, uRes:{value:new THREE.Vector2(1,1)}, uBt:{value:0}, uBm:{value:0} };
// uBm : le motif, un par frappe (champ motif de la fiche) — 0 rayons droits, 1 éclats en étoile, 2 rayons qui ondulent et losanges d'écailles, 3 ronds mous, 4 tourbillon, 5 pluie de comètes, 6 cubes empilés, 7 étoiles l'une dans l'autre (le Méga-Foufoot), 8 courbes de niveau
const BGGLSL=`uniform vec4 uBg;uniform vec3 uBa,uBb,uInk;uniform vec2 uRes;uniform float uBt,uBm;float bh(float n){return fract(sin(n*91.7)*43758.5);}
float bl(float d,float w){float a=max(fwidth(d),.0008);return 1.-smoothstep(w-a*.6,w+a*.6,abs(d));}
float bz(float a,float n,float g){float x=a*n,i=floor(x),f=fract(x);float e=abs(2.*f-1.);return mix(.24,.42+.58*bh((f<.5?i:mod(i+1.,n))+g),e*sqrt(e))+.02;}
vec3 bgm(vec2 p){ float r=length(p), A=atan(p.y,p.x)/6.28318+.5, t=floor(uBt*12.), l=0.; vec3 k=mix(uBa,uBb,smoothstep(.04,.78,r));
  if(uBm<.5||uBm>3.5&&uBm<4.5){ // des traits d'encre qui filent vers le bord : droits ou en spirale
    float ond=uBm<.5?0.:.20*log(r+.06)+uBt*.16; float n=uBm<.5?210.:72., a=fract(A+ond)*n, i=floor(a), f=abs(fract(a)-.5)*2., s=bh(i+(uBm<3.?t*13.:floor(t*.5)*13.)); l=step(uBm<.5?.38:.30,s)*step(f,clamp((r-.24-s*.34)*1.5,0.,.62));
    if(uBm>3.5){ float b=fract(A+ond)*9., g=abs(fract(b)-.5)*2.; k=mix(k,mix(uBa,vec3(1.),.35),step(g,clamp((r-.16)*.9,0.,.34))*.55); } }
  else if(uBm>1.5&&uBm<2.5){ vec2 q=vec2(A*32.,log(r+.02)*5.1-uBt*.85+.34*sin(A*37.7+uBt*3.)*smoothstep(.12,.5,r)), g=abs(fract(vec2(q.x+q.y,q.x-q.y)*.5)-.5)*2.; float d=1.-min(g.x,g.y), e=smoothstep(.24,.56,r); // la peau du serpent : des losanges en rangs, qui ondulent
    k=mix(k,mix(uBa,uBb,.84),step(d,.90)*e*.85); k=mix(k,mix(mix(uBa,vec3(.80,.50,.06),.45),uBb,.34),step(d,.50)*e); k=mix(k,uBb,step(d,.22)*e); l=max(bl(d-.90,.05),bl(d-.52,.045))*e; }
  else if(uBm<1.5){ float j=floor(t*.34), R1=.40*bz(A,14.,j*7.)+.09, R2=.78*bz(A,18.,3.+j*5.)+.15, R3=1.25*bz(A,22.,9.+j*3.)+.22; vec3 m=mix(uBa,uBb,.45); k=r<R1?mix(uBa,vec3(1.),.55):r<R2?uBa:r<R3?m:uBb; l=max(max(bl(r-R1,.006),bl(r-R2,.008)),bl(r-R3,.011)); float a=A*150.,i=floor(a); l=max(l,step(R3,r)*step(.62,bh(i+t*7.))*step(abs(fract(a)-.5)*2.,clamp((r-R3)*1.6,0.,.7))); }
  else if(uBm<3.5){ float w=r*(1.+.022*sin(A*18.85+uBt*4.)), q=pow(w,.8)*5.6-uBt*2., g=smoothstep(.02,.9,r); k=mix(uBa,uBb,clamp(g*.80+.26*step(.5,fract(q)),0.,1.)); k=mix(k,mix(uBa,vec3(1.),.5),step(.5,fract(q))*step(fract(q),.62)*.75); l=max(bl(fract(q)-.5,.030),bl(fract(q+.5)-.5,.030))*step(.12,r); } // des ronds dans l'eau, bombés, qui s'élargissent
  else if(uBm>7.5){ vec2 q=p*2.5+vec2(uBt*.16,-uBt*.10); float h=sin(q.x*1.9+1.3*sin(q.y*1.3+uBt*.5))+sin(q.y*2.3-1.1*sin(q.x*1.7-uBt*.4))+.6*sin((q.x+q.y)*1.4+2.1*sin(q.x*.9)), z=(h+2.6)*1.75, n=floor(z), e=smoothstep(.08,.36,r), g=mod(floor(z+.5),4.); // une carte en relief : une teinte par étage, une courbe plus grasse sur quatre
    k=mix(k,mix(mix(uBa,vec3(1.),.25),uBb,clamp(n/8.,0.,1.)),e*.94); l=bl(fract(z+.5)-.5,g<.5?.085:.030)*e*.72; }
  else if(uBm>6.5){ float a=abs(fract(A*5.+.25)-.5)*1.2566, d=r*(cos(a)+2.026*sin(a)), q=log(d+.03)*2.3-uBt*1.5, f=fract(q), h=mod(floor(q),3.), m=exp((floor(q)+.5+uBt*1.5)/2.3)-.03, e=smoothstep(.12,.42,m); // de grandes étoiles à plat, l'une dans l'autre, qui foncent sur nous
    vec3 o=mix(uBa,vec3(.72,.40,.07),.62), c=h<.5?mix(uBa,o,.30*e):h<1.5?mix(uBa,o,.45+.5*e):mix(o,uBb,smoothstep(.15,.27,m)); k=mix(c,uBb*.8,smoothstep(.30,1.25,d)*.42); k=mix(k,mix(uBa,vec3(1.),.65),1.-smoothstep(.13,.14,d)); l=max(1.-smoothstep(.0,.05,f),smoothstep(.97,1.,f))*smoothstep(.13,.2,d); }
  else if(uBm>5.5){ vec2 s=vec2(1.,1.7320508), q=p*(3.7+.5*r)+vec2(uBt*.16,-uBt*.42); vec4 g=floor(vec4(q,q-vec2(.5,.8660254))/s.xyxy)+.5, h=vec4(q-g.xy*s,q-(g.zw+.5)*s); bool z=dot(h.xy,h.xy)<dot(h.zw,h.zw); vec2 c=z?h.xy:h.zw, n=z?g.xy:g.zw+7.3, w=abs(c); // des cubes empilés en quinconce, trois tons chacun, quelques-uns allumés
    float e=smoothstep(.10,.46,r), f=c.y>w.x*.57735?0.:c.x<0.?1.:2., on=step(.80,bh(n.x*3.1+n.y*17.7+floor(uBt*1.5)*5.)); vec3 a=mix(uBa,uBb,.46), b=mix(uBa,uBb,.72), d=uBb*.86; if(on>.5){ a=mix(uBa,vec3(1.),.2); b=mix(uBa,uBb,.34); d=mix(uBa,uBb,.60); }
    k=mix(k,f<.5?a:f<1.5?b:d,e*.92); float x=min(c.y<0.?w.x:9.,abs(c.y-w.x*.57735)*.866+(c.y<0.?9.:0.)), y=.5-max(w.x,dot(w,vec2(.5,.8660254))); l=max(bl(x,.013),bl(y,.013))*e*.8; }
  else { float c=cos(.62),d=sin(.62); vec2 q=vec2(p.x*c-p.y*d,p.x*d+p.y*c); float n=46., v=q.x*n, i=floor(v), h=bh(i*1.7+3.), y=fract(q.y*(.42+.3*h)+h*7.-uBt*(1.1+1.6*h)), f=abs(fract(v)-.5)*2.; k=mix(uBa,uBb,smoothstep(.05,.62,r)); float e=smoothstep(.10,.34,r); // traits parallèles : le ciel tombe
    l=step(.45,h)*step(f,.62*smoothstep(0.,.75,y)*step(y,.80))*e; float T=step(.62,bh(i*3.1+1.))*step(f,.80*smoothstep(.15,.92,y)*step(y,.94)); k=mix(k,mix(uBa,vec3(1.),.4),T*e); l*=1.-T; }
  return mix(k,uInk,l*.94); }
vec3 bgp(vec3 c){ { float y=dot(c,vec3(.2126,.7152,.0722)), g=bh(dot(floor(gl_FragCoord.xy*.6),vec2(1.,57.)))-.5; c=mix(vec3(y),c,.97)*vec3(1.,.985,.95)*(1.+g*.03)+vec3(.004,.004,.005); } if(uBg.x<.004) return c; vec2 p=(gl_FragCoord.xy/uRes-uBg.yz)*vec2(uBg.w,1.); if(length(p)>uBg.x*1.7) return c; return bgm(p); }
`;
const NOISE=`float h2(vec2 p){p=mod(p,vec2(512.,240.));return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const toon=(color,o={})=>{ const c=new THREE.Color(color), d=shadeOf(c), t=new THREE.Color(d.r/max(.02,c.r),d.g/max(.02,c.g),d.b/max(.02,c.b)); return curved(new THREE.MeshToonMaterial({color,gradientMap:ramp,...o}),s=>{ Object.assign(s.uniforms,LIT,{uTint:{value:t}}); s.fragmentShader='uniform vec3 uTint;\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS).replace(OUTLIGHT,celMain('diffuseColor.rgb','diffuseColor.rgb*uTint')); }); };
const flat=(color,o={},x)=>curved(new THREE.MeshBasicMaterial({color,...o}),x);
const INK=0x15101a;
const TRAIT={value:.0016}; // épaisseur du contour, en part de la hauteur de l'image : la même à l'accueil, en match et en gros plan
const inkOn=(n)=>s=>{ s.uniforms.uTrait=TRAIT; s.vertexShader='uniform float uTrait;\n'+s.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
  float od=distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition); transformed+=normalize(${n})*clamp(uTrait*od*2./projectionMatrix[1][1],.0018,.050)${n==='objectNormal'?'*(.96+.36*sin(position.x*31.+position.y*17.+position.z*23.))*(aSlot>10.5&&position.y<1.60?1.45:aSlot>.5&&aSlot<1.5&&aUv.x>.4&&abs(position.x)<.190&&position.y>1.22?.35:aSlot>11.5?.2:aSlot<.5&&abs(position.x)>.145&&position.y<.95&&position.y>.75?.5:aSlot>7.5&&aSlot<8.5&&position.y<.05?.3:aSlot>8.5&&aSlot<9.5&&aUv.x>3.5?.22:1.)':''};`);
  if(n==='objectNormal') s.vertexShader='attribute float aSlot;attribute vec2 aUv;\n'+s.vertexShader; };
const inkBody=flat(INK,{side:THREE.BackSide}); { const e=inkOn('objectNormal'); inkBody.onBeforeCompile=s=>{ s.uniforms.uCurve=K; s.uniforms.uDroit=DROIT; s.vertexShader='uniform float uDroit;\n'+curveGLSL+s.vertexShader.replace('#include <project_vertex>',CURVED+REDRESSE+'\nif(aSlot>5.5&&aSlot<6.2||aSlot>.5&&aSlot<1.5&&abs(position.x)>.10&&position.y>1.18){ vec4 vv=viewMatrix*wp; vec4 qq=projectionMatrix*vec4(vv.xyz*(1.+.055/length(vv.xyz)),1.); gl_Position.z=qq.z/qq.w*gl_Position.w; }'); e(s); }; inkBody.customProgramCacheKey=()=>'inkBody'; }
const inkProp=flat(INK,{side:THREE.BackSide}); { const e=inkOn('normal'); inkProp.onBeforeCompile=s=>{ s.uniforms.uCurve=K; s.vertexShader=curveGLSL+s.vertexShader.replace('#include <project_vertex>',CURVED); e(s); }; inkProp.customProgramCacheKey=()=>'inkProp'; }
const inked=m=>{ const o=new THREE.Mesh(m.geometry,inkProp); o.frustumCulled=false; m.add(o); return m; };
function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }

/* ============ 4. Personnages : un seul maillage souple par joueur ============ */
const B={ hips:0,spine:1,head:2,hair:3,armL:4,foreL:5,armR:6,foreR:7,thighL:8,shinL:9,footL:10,thighR:11,shinR:12,footR:13, fistL:14,openL:15,fistR:16,openR:17, epL:18,epR:19 };
const REST=[[0,.93,0],[0,1.02,0],[0,1.5,0],[0,1.7,0],[-.152,1.385,0],[-.184,1.15,0],[.152,1.385,0],[.184,1.15,0],[-.092,.9,0],[-.095,.49,0],[-.095,.08,0],[.092,.9,0],[.095,.49,0],[.095,.08,0],[-.203,.94,0],[-.203,.94,0],[.203,.94,0],[.203,.94,0],[-.152,1.385,0],[.152,1.385,0]];
const PARENT=[-1,0,1,2,1,4,1,6,0,8,9,0,11,12,5,5,7,7,1,1];
// Couleurs par emplacement : peau, maillot, manches, short, bas, liseré, cheveux, chaussures, blanc, numéro ; 11 = peau du visage
const SL={ skin:0,shirt:1,sleeve:2,shorts:3,sock:4,trim:5,hair:6,boot:7,white:8,head:11 };

const HEAD={ y:1.69, rx:.137, ry:.18, rz:.156 };
const machoire=l=>l<.55?1-.045*(l/.55)**2:l<.93?.955-.375*pow((l-.55)/.38,1.15):.58; // droite jusqu'à l'angle de la mâchoire, puis en biais vers le menton
const headPt=(az,t,k=1,dz=0)=>{ const y=cos(t), low=max(0,-y), r=pow(sin(t),.86-.42*ease(seg(low,.45,.93))), f=max(0,cos(az));
  const q=ease(seg(-cos(az),-.22,.62))*ease(seg(low,.26,.86)); // de profil, le dessous de la tête monte du menton vers l'oreille
  return [sin(az)*r*HEAD.rx*machoire(low)*k*(1-.10*q), HEAD.y+y*HEAD.ry*k+.056*q, -cos(az)*r*HEAD.rz*(1-.16*low*low-.05*f*(1-low))*(1-.34*q)*k-low*low*.010-f*f*.024*exp(-(((low-.80)/.19)**2))+dz]; }; // menton avancé
const TORSO=[[.93,.136,.102],[.985,.136,.102],[.892,.15,.118],[.884,.168,.132],[.92,.165,.13],[.985,.15,.12],[1.06,.143,.112],[1.12,.145,.111],[1.22,.156,.118],[1.31,.163,.121],[1.365,.158,.115],[1.4,.142,.105],[1.43,.119,.094],[1.455,.095,.083],[1.478,.08,.074],[1.492,.075,.07]];
const armX=y=>lerp(.161,.205,clamp((1.42-y)/.5));

// cheveux longs du n° 10 : deux chaînes de deux articulations, devant l'épaule (20, 21) et dans le dos (22, 23)
const TRESSE=[[.150,1.56,-.02],[.146,1.33,-.140],[0,1.58,.13],[0,1.42,.130]], TPAR=[1,20,1,22], TBOUT=[[.118,1.06,-.142],[0,1.28,.135]];
const PENDANTS=[[.141,1.633,-.014],[-.141,1.633,-.014]]; // boucles d'oreilles du n° 6 : deux petits pendules accrochés à la tête (20, 21)
const bodies={};
/* Cheveux mi-longs : quatre pendules autour du crâne (devant, à sa gauche, à sa droite, derrière). p : la racine ; n : vers où pointe la mèche ; o : le côté libre (elle ne rentre pas dans la tête) ; m : l'angle permis ; l : la longueur ; s : le décalage du souffle. Au repos, tête droite, l'angle est nul : la coiffure dessinée ne bouge pas */
const FLOTS=[{p:[0,1.79,-.085],n:[0,-.30,-.95],o:[0,0,-1],m:.42,l:.13,s:0},{p:[.112,1.715,0],n:[.66,-.74,.12],o:[1,0,0],m:.62,l:.15,s:1.9},{p:[-.112,1.715,0],n:[-.66,-.74,.12],o:[-1,0,0],m:.62,l:.165,s:3.7},{p:[0,1.725,.095],n:[0,-.66,.75],o:[0,0,1],m:.72,l:.18,s:.9}];
const FLOTTE={boucle:1,raie:1,carre:1,vent:.8,frise:.6,epis:.45}; // la souplesse de chaque coiffure ; absente de la liste, elle garde sa seule articulation
function bodyOf(style){
  if(bodies[style]) return bodies[style];
  const pos=[],slot=[],uv=[],si=[],sw=[],idx=[],nrm=[]; const rnd=mulberry(style.length*97+style.charCodeAt(0)), gk=style==='gardien', elle=style==='carre'; // elle : silhouette plus fine. Seuls les rayons changent, les hauteurs restent : le dessin du maillot suit
  const add=(p,s,w,u)=>{ pos.push(p[0],p[1],p[2]); slot.push(s); uv.push(u[0],u[1]); const b=w[1]||[0,0], d=w[2]||[0,0]; si.push(w[0][0],b[0],d[0],0); sw.push(w[0][1],b[1],d[1],0); return slot.length-1; };
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], nz=v=>{ const l=hypot(...v)||1; return v.map(q=>q/l); };
  const close=(v0,i0,out)=>{ // oriente les faces vers l'extérieur puis lisse les normales par position
    const P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]]; let vol=0;
    for(let i=i0;i<idx.length;i+=3){ const a=P(idx[i]),b=P(idx[i+1]),c=P(idx[i+2]); if(out){ const n=cross(sub(b,a),sub(c,a)); vol+=dot(n,sub(a,out)); } else vol+=dot(a,cross(b,c)); }
    if(vol<0) for(let i=i0;i<idx.length;i+=3){ const t=idx[i]; idx[i]=idx[i+1]; idx[i+1]=t; }
    const acc=new Map(), key=p=>p.map(v=>Math.round(v*2e4)).join();
    for(let i=i0;i<idx.length;i+=3){ const a=P(idx[i]),b=P(idx[i+1]),c=P(idx[i+2]),n=cross(sub(b,a),sub(c,a)); for(const q of [a,b,c]){ const k=key(q),v=acc.get(k)||[0,0,0]; v[0]+=n[0];v[1]+=n[1];v[2]+=n[2]; acc.set(k,v); } }
    for(let i=v0;i<slot.length;i++){ const v=acc.get(key(P(i)))||[0,1,0], l=hypot(...v)||1; nrm[i*3]=v[0]/l;nrm[i*3+1]=v[1]/l;nrm[i*3+2]=v[2]/l; } };
  // anneaux reliés ; u fait le tour (0 = +x, .25 = dos), v = position le long du membre ; la couture est doublée pour que le dessin se referme
  const doux=(R,k=4)=>{ const o=[],c=(a,b,d,e,t)=>.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t); for(let i=0;i<R.length-1;i++) for(let j=0;j<k;j++){ const q=[R[max(0,i-1)],R[i],R[i+1],R[min(R.length-1,i+2)]]; o.push(R[i].map((_,n)=>c(q[0][n],q[1][n],q[2][n],q[3][n],j/k))); } o.push(R.at(-1)); return o; }; // courbe lissée entre les sections
  const flot=FLOTTE[style], J0=elle?22:20, partage=(w,p)=>{ const h=w.find(q=>q[0]===B.hair); if(!h||h[1]<.002) return w; const x=p[0], z=p[2]-.01, r=x*x+z*z||1, X=x*x/r, Z=z*z/r; return [...w.filter(q=>q!==h),[J0+(x>0?1:2),h[1]*X],[J0+(z>0?3:0),h[1]*Z]]; }; // le poids de la mèche va aux deux pendules les plus proches
  const mou=(fin,ph)=>flot?min(1,lerp(fin,1,.45)*(.74+.42*abs(sin(ph*2.7+.6)))):fin; // chaque mèche a sa souplesse : elles ne bougent pas d'un bloc
  const loft=rings=>{ if(flot) rings=rings.map(r=>({...r,w:r.w.call?p=>partage(r.w(p),p):r.w.some(q=>q[0]===B.hair)?p=>partage(r.w,p):r.w})); const v0=slot.length,i0=idx.length,n=rings[0].p.length,m=n+1,st=rings.map((r,j)=>{ const s=slot.length; for(let i=0;i<m;i++) add(r.p[i%n],r.s,r.w.call?r.w(r.p[i%n]):r.w,[(r.u0||0)+i/n*(r.m??1),r.v??j/(rings.length-1)]); return s; });
    for(let j=0;j<rings.length-1;j++) for(let i=0;i<n;i++){ const a=st[j]+i,b=a+1,c=st[j+1]+i,d=c+1; idx.push(a,c,b,b,c,d); }
    const mid=r=>r.p.reduce((q,o)=>[q[0]+o[0]/n,q[1]+o[1]/n,q[2]+o[2]/n],[0,0,0]); const A=rings[0],Z=rings.at(-1),bout=(r,v)=>add(mid(r),r.s,r.w.call?r.w(mid(r)):r.w,[.5,v]),ca=bout(A,0),cz=bout(Z,1),sz=st.at(-1);
    for(let i=0;i<n;i++){ idx.push(ca,st[0]+i,st[0]+i+1); idx.push(cz,sz+i+1,sz+i); } close(v0,i0); };
  const O=(x,y,z,rx,rz,n=14)=>Array.from({length:n},(_,i)=>{ const a=i/n*2*PI; return [x+cos(a)*rx,y,z+sin(a)*rz]; });
  const Oz=(x,y,z,rx,ry,n=12,flat=.004)=>Array.from({length:n},(_,i)=>{ const a=i/n*2*PI; return [x+cos(a)*rx,max(flat,y+sin(a)*ry),z]; });

  // tronc : le maillot blouse au-dessus de la ceinture
  const tw=y=>y<.96?[[B.hips,1]]:y<1.03?[[B.hips,.6],[B.spine,.4]]:y<1.1?[[B.spine,.8],[B.hips,.2]]:y<1.485?[[B.spine,1]]:[[B.spine,.5],[B.head,.5]];
  loft(TORSO.slice(0,2).map(([y,rx,rz])=>({p:O(0,y,0,rx*(elle?.92:1),rz*(elle?.92:1),24),s:SL.shorts,w:tw(y)})));
  { /* maillot d'une seule pièce : les manches sortent du buste. Le patron est dessiné bras écartés, puis ramené bras baissés ; un os intermédiaire, tourné de moitié, garde l'épaule pleine quand le bras se lève */
    const v0=slot.length,i0=idx.length,n=24,B0=.135,A0=.87,P=[.152,1.385],des=[],mat=[];
    const put=(p,t,base,u,fo=0)=>{ const sd=p[0]<0?-1:1, q=1-t, k=[q*q,2*t*q,t*t], L=sd<0, W=t<.004?base:[[B.spine,k[0]],[L?B.epL:B.epR,k[1]],[L?B.armL:B.armR,k[2]]]; if(fo) W.splice(0,3,[L?B.armL:B.armR,1-fo],[L?B.foreL:B.foreR,fo]);
      const cs=t<.004?1:k[0]+k[1]*cos(A0/2)+k[2]*cos(A0), sn=t<.004?0:(k[1]*sin(A0/2)+k[2]*sin(A0))*sd, dd=cs*cs+sn*sn, x=p[0]-sd*P[0], y=p[1]-P[1]; des.push(p); mat.push([cs,sn,dd]); return add([sd*P[0]+(cs*x+sn*y)/dd,P[1]+(cs*y-sn*x)/dd,p[2]],SL.shirt,W,u); };
    const R=[[.93,.128,.095],[.892,.15,.118],[.884,.168,.132],[.92,.165,.13],[.985,.151,.12],[1.06,.144,.112],[1.12,.147,.111],[1.2,.154,.116],[1.262,.157,.119],[1.302,.159,.120],[1.342,.158,.117],[1.38,.154,.110],[1.414,.144,.102],[1.429,.131,.0975],[1.443,.115,.092],[1.46,.0985,.0865],[1.472,.0905,.0825],[1.49,.0855,.0795],[1.489,.078,.0725],[1.45,.066,.062]], H0=8,H1=12, id=[];
    R.forEach(([y,rx,rz],j)=>{ if(elle){ const q=exp(-(((y-1.085)/.085)**2)); rx*=y>1.455?.92:.955-.115*q; rz*=y>1.455?.92:.95-.065*q; } for(let i=0;i<n;i++){ const a=i/n*2*PI, f=max(0,-sin(a)), ny=j===R.length-1?1.489:y, p=[cos(a)*rx,y-.034*pow(f,1.4)*seg(ny,1.40,1.468),sin(a)*rz], e=hypot(abs(p[0])-.165,p[1]-1.405,p[2]*.8), t=y>1.15?.36*exp(-((e/.082)**2)):0; id.push(put(p,t,y>1.47?[[B.spine,.82],[B.head,.18]]:tw(min(y,1.47)),[-.5,ny])); } });
    const at=(j,i)=>id[j*n+(i+n*2)%n], trou=(j,i)=>j>=H0&&j<H1&&(i<2||i>21||(i>9&&i<14)); let a0=idx.length;
    const sens=(i1,axe)=>{ let v=0; for(let i=i1;i<idx.length;i+=3){ const a=des[idx[i]-v0],b=des[idx[i+1]-v0],d=des[idx[i+2]-v0]; v+=dot(cross(sub(b,a),sub(d,a)),axe(a)); } if(v<0) for(let i=i1;i<idx.length;i+=3){ const t=idx[i]; idx[i]=idx[i+1]; idx[i+1]=t; } };
    for(let j=0;j<R.length-1;j++) for(let i=0;i<n;i++) if(!trou(j,i)){ const a=at(j,i),b=at(j,i+1),d=at(j+1,i),e=at(j+1,i+1); idx.push(a,d,b,b,d,e); } sens(a0,a=>[a[0],0,a[2]]);
    // manche : distance (dessus, dessous), rayon (dessus, côtés, dessous), part du bras, part de l'avant-bras
    const M=[[.010,.074,.0535,.0605,.092,.18],[.032,.083,.0585,.061,.085,.42],[.054,.098,.063,.063,.075,.68],[.085,.114,.0645,.0645,.070,.89],[.118,.131,.066,.066,.068,1],...(gk?[[.16,.16,.063,.063,.063,1,.08],[.21,.21,.058,.058,.058,1,.3],[.237,.237,.057,.057,.057,1,.5],[.265,.265,.058,.058,.058,1,.72],[.31,.31,.058,.058,.058,1,1],[.39,.39,.053,.053,.053,1,1],[.438,.438,.05,.05,.05,1,1],[.444,.444,.03,.03,.03,1,1]]:[[.156,.16,.0685,.0685,.0685,1],[.192,.192,.072,.072,.072,1],[.198,.198,.070,.070,.070,1],[.192,.192,.056,.056,.056,1],[.15,.15,.052,.052,.052,1]])];
    for(const sd of [-1,1]){ const col=k=>sd>0?k:12-k, bord=[[H1,0],[H1,1],[H1,2],[H1-1,2],[H1-2,2],[H1-3,2],[H0,2],[H0,1],[H0,0],[H0,-1],[H0,-2],[H0+1,-2],[H0+2,-2],[H0+3,-2],[H1,-2],[H1,-1]].map(([j,k])=>at(j,col(k))), al=B0+A0, ux=cos(al), uy=sin(al), m=16; let prev=bord; a0=idx.length;
      const t0=bord.map(i=>1-sqrt(sw[i*4]||1)), haut=[[.166,1.4085],[.190,1.3895],[.2065,1.359],[.2165,1.322],[.2245,1.283]]; 
      M.forEach(([d0,d1,r0,rs,r1,tp,fo],q)=>{ if(elle){ r0*=.93; rs*=.93; r1*=.93; } if(q<5){ const t=lerp(t0[0],1,tp), k=[(1-t)**2,2*t*(1-t),t*t], cs=k[0]+k[1]*cos(A0/2)+k[2]*cos(A0), sn=k[1]*sin(A0/2)+k[2]*sin(A0), x=haut[q][0]-P[0], y=haut[q][1]-P[1], X=cs*x-sn*y, Y=sn*x+cs*y; d0=X*uy-Y*ux; r0=X*ux+Y*uy; }
        const ring=Array.from({length:m},(_,k)=>{ const th=k/m*2*PI, h=(1-cos(th))/2, s=abs(sin(th)), dd=lerp(d0,d1,h), r=lerp(lerp(r0,r1,h),rs,s*s), x=P[0]+dd*uy+r*cos(th)*ux, y=P[1]-dd*ux+r*cos(th)*uy; return put([sd*x,y,r*.98*sin(th)],lerp(t0[k],1,tp),null,[q?1:.5,P[1]-dd*cos(B0)],fo||0); }); for(let k=0;k<m;k++){ const e=(k+1)%m; idx.push(prev[k],ring[k],prev[e],prev[e],ring[k],ring[e]); } prev=ring; });
      sens(a0,a=>{ const x=abs(a[0])-P[0], y=a[1]-P[1], q=x*ux+y*uy; return [sd*q*ux,q*uy,a[2]]; }); }
    const acc=des.map(()=>[0,0,0]); for(let i=i0;i<idx.length;i+=3){ const [a,b,d]=[0,1,2].map(k=>des[idx[i+k]-v0]), v=cross(sub(b,a),sub(d,a)); for(let k=0;k<3;k++){ const q=acc[idx[i+k]-v0]; q[0]+=v[0]; q[1]+=v[1]; q[2]+=v[2]; } }
    acc.forEach((v,i)=>{ const l=hypot(...v)||1,[cs,sn,dd]=mat[i], o=nz([(cs*v[0]+sn*v[1])/dd/l,(cs*v[1]-sn*v[0])/dd/l,v[2]/l]), k=v0+i; nrm[k*3]=o[0]; nrm[k*3+1]=o[1]; nrm[k*3+2]=o[2]; }); }
  loft([[1.40,.082,.074,.002,0],[1.44,.0745,.069,.004,.05],[1.475,.0665,.064,.005,.25],[1.51,.0625,.0615,.006,.6],[1.55,.0615,.062,.008,.9],[1.61,.063,.066,.012,1],...(style==='degarni'?[[1.632,.062,.070,.026,1],[1.655,.058,.068,.038,1]]:[])].map(([y,rx,rz,z,h])=>{ if(elle){ rx*=.89; rz*=.91; } else if(style==='frise'){ rx*=.92; rz*=.94; } else if(style==='degarni'){ const q=seg(y,1.44,1.61); rx*=1+.05*q; rz+=.012*q; z+=.012*q; } return {p:O(0,y,z,rx,rz,18),s:SL.skin,w:[[B.head,h],[B.spine,1-h]]}; })); // cou large, évasé vers les trapèzes
  /* le fond du short, d'une jambe à l'autre : au milieu il suit le bassin, sur les côtés il suit chaque cuisse et disparaît dans la jambe du short. Sans lui, jambes écartées, le short s'ouvrait jusqu'à la ceinture */
  loft([[.955,.124,.088],[.915,.139,.098],[.875,.150,.105],[.835,.155,.109],[.808,.134,.105],[.789,.088,.084],[.774,.044,.052],[.768,.012,.016]].map(([y,rx,rz])=>({p:O(0,y,0,rx*(elle?.95:1),rz*(elle?.93:1),32),s:SL.shorts,w:p=>{ const t=ease(clamp((abs(p[0])-.012)/.078))*ease(clamp((.965-y)/.06)); return [[B.hips,1-t],[p[0]<0?B.thighL:B.thighR,t]]; }})));
  // jambes, short, chaussures, bras
  for(const sd of [-1,1]){
    const L=sd<0, th=L?B.thighL:B.thighR, sh=L?B.shinL:B.shinR, ft=L?B.footL:B.footR, ar=L?B.armL:B.armR, fo=L?B.foreL:B.foreR, lx=sd*.095;
    // jambe(y, rx, rz, z) : un anneau dont le rayon enfle là où il y a un muscle. Angle 0 = dehors, PI/2 = derrière, PI = dedans, -PI/2 = devant
    const MUSCLES=[[-1.57,.640,.13,.85,.075,.062],[-2.42,.560,.24,.48,.050,.028],[-.62,.615,.18,.56,.070,.048],[1.05,.620,.17,.45,.085,.062],[2.10,.625,.17,.45,.085,.062],[1.57,.495,-.12,.55,.038,.034],
      [2.10,.298,.44,.70,.078,.060],[1.02,.320,.40,.66,.070,.060],[-.95,.300,.07,.42,.080,.080],[1.57,.120,-.10,.5,.05,.05],[-2.6,.585,.05,.6,.06,.05]];
    const jambe=(y,rx,rz,z)=>Array.from({length:26},(_,i)=>{ const t=i/26*2*PI, a=sd>0?t:PI-t; let k=1; for(const [a0,y0,am,sa,hi,lo] of MUSCLES){ let d=((a-a0+PI)%(2*PI)+2*PI)%(2*PI)-PI; k+=am*exp(-((d/sa)**2)-(((y-y0)/(y>y0?hi:lo))**2)); } if(elle) k*=.94; return [lx+cos(t)*rx*k,y,z+sin(t)*rz*k]; });
    const W={a:[[th,1]],b:[[th,.8],[sh,.2]],c:[[th,.5],[sh,.5]],d:[[sh,.8],[th,.2]],e:[[sh,1]],f:[[sh,.5],[ft,.5]],g:[[ft,1]]};
    {
      loft([[.945,.062,.09],[.885,.078,.102],[.80,.098,.116],[.735,.104,.119],[.698,.107,.121],[.686,.105,.119],[.694,.088,.097]].map(([y,rx,rz],i)=>({p:O(sd*(.074+.008*i)*(elle?.96:1),y,0,rx*(elle?.94:1),rz*(elle?.93:1),18),s:SL.shorts,w:i==0?[[B.hips,.7],[th,.3]]:i==1?[[th,.75],[B.hips,.25]]:[[th,1]]})));
      loft([[.80,.084,.092,0,0,'a'],[.72,.084,.092,0,0,'a'],[.68,.081,.089,.001,0,'a'],[.65,.078,.086,.002,0,'a'],[.62,.075,.082,.002,0,'a'],[.59,.071,.077,.002,0,'b'],[.565,.067,.072,.001,0,'b'],[.54,.062,.067,-.001,0,'b'],[.515,.0585,.063,-.004,0,'b'],[.49,.057,.062,-.007,0,'c'],[.45,.054,.058,-.003,0,'d'],[.415,.056,.059,.002,0,'e'],
        [.415,.063,.067,.002,4,'e'],[.405,.067,.071,.003,4,'e'],[.38,.0625,.067,.004,4,'e'],[.355,.061,.066,.005,4,'e'],[.33,.060,.065,.006,4,'e'],[.305,.059,.064,.007,4,'e'],[.28,.0575,.062,.007,4,'e'],[.255,.055,.059,.007,4,'e'],[.23,.052,.056,.006,4,'e'],[.20,.048,.052,.005,4,'e'],[.17,.0445,.049,.004,4,'e'],[.13,.041,.046,.002,4,'e'],[.1,.0405,.045,.001,4,'f'],[.05,.042,.046,0,4,'g']]
        .map(([y,rx,rz,z,s,w])=>({p:jambe(y,rx,rz,z),s,w:W[w]})));
    }
    loft(doux([[.092,.024,.026,.055],[.078,.04,.046,.062],[.04,.047,.058,.066],[0,.049,.056,.062],[-.05,.05,.047,.052],[-.1,.052,.039,.043],[-.15,.05,.032,.037],[-.19,.038,.024,.031],[-.212,.014,.01,.026]],2).map(([z,rx,ry,y])=>({p:Oz(lx,y,z,rx,ry,20,.016),s:SL.boot,w:W.g})));
    loft(doux([[.092,.012,.012],[.082,.034,.013],[.05,.048,.015],[-.02,.044,.015],[-.11,.055,.015],[-.17,.047,.014],[-.203,.028,.013],[-.216,.010,.012]],3).map(([z,rx,ry])=>({p:Oz(lx,.013+.007*exp(-(((z+.02)/.05)**2)),z,rx,ry,24),s:SL.white,w:W.g})));
    for(const [x,z] of [[-.026,-.14],[.026,-.14],[-.036,-.085],[.036,-.085],[-.024,.045],[.024,.045]]) loft([[.004,.0125],[-.012,.0085],[-.0125,.001]].map(([y,r])=>({p:O(lx+x,y,z,r,r,12),s:SL.trim,w:W.g})));
    const ax=y=>sd*armX(y), Aw={t:[[B.spine,.72],[ar,.28]],u:[[ar,.8],[B.spine,.2]],s:[[B.spine,.5],[ar,.5]],a:[[ar,1]],b:[[ar,.75],[fo,.25]],c:[[ar,.5],[fo,.5]],d:[[fo,.8],[ar,.2]],e:[[fo,1]]};
    const R3=(L)=>L.map(([y,r,w,s,kz=.98])=>({p:O(ax(y),y,0,r*(elle?.83:1),r*kz*(elle?.83:1),14),s,w:Aw[w]}));
    if(!gk){
      loft(R3([[1.26,.047,'a',0],[1.2,.049,'b',0],[1.15,.043,'c',0],[1.11,.045,'d',0],[1.06,.046,'e',0],[1,.038,'e',0],[.955,.028,'e',0],[.93,.026,'e',0]])); }
    // deux mains par bras : le poing et la main ouverte, doigts écartés (le gardien a toujours ses gants ouverts)
    const g=gk?1.38:elle?.92:1.04, hs=gk?SL.white:SL.skin, hx=ax(.88)+sd*.002, wF=[[L?B.fistL:B.fistR,1]], wO=[[L?B.openL:B.openR,1]], hp=(x,y,z)=>[hx+x*sd*g,.935-(.935-y)*g,z*g-.004];
    const tube=(P,r,w=wO,bx=1)=>loft(P.map((p,i)=>{ const q=P[max(0,i-1)],n=P[min(P.length-1,i+1)],d=nz(sub(n,q)),e=nz(cross(d,[1,0,.01])),f=nz(cross(e,d)); return {p:Array.from({length:7},(_,k)=>{ const a=k/7*2*PI; return [0,1,2].map(m=>p[m]+(e[m]*cos(a)+f[m]*sin(a))*r[i]*g); }),s:hs,w}; }));
    if(!gk){ loft([[.95,.0,.0235,.0245],[.925,.0,.0228,.030],[.905,.002,.021,.0375],[.882,.003,.0205,.0425],[.866,.003,.0195,.0425],[.856,.0,.013,.037]].map(([y,x,rx,rz])=>({p:O(hx+x*sd*g,hp(0,y,0)[1],-.004,rx*g,rz*g,12),s:hs,w:wF})));
      [[-.031,.0,1.04],[-.0103,.003,1.08],[.0103,.001,1.02],[.031,-.003,.92]].forEach(([z,d,q])=>{ const y=v=>.862-(.862-v)*q-d; tube([hp(.006,.876,z*.97),hp(.0165,.864-d,z),hp(.013,y(.846),z),hp(-.008,y(.836),z),hp(-.027,y(.838),z),hp(-.033,y(.852),z),hp(-.032,y(.872),z*.97),hp(-.022,.884,z*.95),hp(-.018,.886,z*.95)],[.0095,.0118,.0124,.0118,.0118,.0116,.0108,.009,.002],wF); });
      tube([hp(-.002,.916,-.026),hp(-.014,.902,-.040),hp(-.030,.884,-.043),hp(-.043,.868,-.030),hp(-.046,.860,-.012),hp(-.044,.858,-.004)],[.0125,.0142,.0132,.0125,.0105,.002],wF); }
    loft([[.945,.021,.025],[.925,.024,.033],[.9,.02,.043],[.872,.0165,.046],[.856,.012,.043],[.852,.004,.03]].map(([y,rx,rz])=>({p:O(hp(0,y,0)[0],hp(0,y,0)[1],-.004,rx*g,rz*g,12),s:hs,w:wO})));
    [[-.033,-.3,.072],[-.0115,-.09,.082],[.0105,.11,.078],[.031,.32,.062]].forEach(([z,s,l])=>{ const q=k=>hp(-.016*k*k,.866-l*k*cos(s),z+l*k*sin(s)*(gk?1.15:.8)); tube([q(-.12),q(.1),q(.5),q(.85),q(1),q(1.04)],[.0095,.0108,.0104,.0092,.006,.001]); });
    { const q=k=>hp(-.004-.012*k,.912-.052*k,-.03-.05*k+.012*k*k); tube([q(-.2),q(.15),q(.55),q(.9),q(1.08),q(1.13)],[.013,.0135,.0125,.0108,.007,.001]); }
  }
  // tête, oreilles, nez
  const occi=(p,a,t)=>{ p[0]*=.955; p[2]-=.013*ease(seg(-cos(a),.1,.9))*ease(seg(t,1.45,2.25))*(1-.6*seg(t,2.3,2.8)); return p; }; // crâne qui rentre vers le cou quand rien ne le cache
  const carree=t=>1+.075*ease(seg(-cos(t),.28,.90)); // la mâchoire du n° 4, plus large que les autres ; sa barbe la suit
  const nezv={criniere:1,boucle:.82,raie:.82,degarni:.95,carre:.66,frise:.92,epis:1.02}[style]||0, Hd=[[B.head,1]], Az=Array.from({length:30},(_,i)=>i/30*2*PI);
  loft([.08,.3,.6,.9,1.2,1.42,1.58,1.72,1.82,1.9,...(nezv?[1.96,2.02]:[]),2.1,2.3,2.5,2.7,2.82,2.92,3.0,3.09].map(t=>({p:Az.map((a,i)=>{ const p=headPt(a,t); if(nezv){ const n=nezv*({1.42:.002,1.58:.007,1.72:.015,1.82:.0235,1.9:.031,1.96:.034,2.02:.026,2.1:.004}[t]||0); p[2]-=!i?n:i===1||i===29?n*.40*seg(t,1.75,1.95):0; } else if(!i) p[2]-={1.58:.004,1.72:.014,1.82:.022,1.9:.006}[t]||0; if(elle||style==='frise') p[0]*=1-(elle?.075:.055)*ease(seg(-cos(t),.30,.95)); else if(style==='epis') p[0]*=carree(t); else if(style==='degarni'){ p[0]*=1+.100*ease(seg(-cos(t),.30,.88)); p[1]-=.009*ease(seg(-cos(t),.72,.97)); occi(p,a,t); } return p; }),s:SL.head,w:Hd})));
  // oreille : un vrai pavillon (contour, ourlet, creux), collé devant, décollé derrière et un peu penché ; ses plis sont dessinés par le shader dans le même repère
  if(style!=='long') for(const sd of [-1,1]){ const der=style==='degarni', F=der?.36:.50, T=.16, cF=cos(F), sF=sin(F), C=[.017,.004], E=doux([[-.001,.016],[.003,.033],[.013,.044],[.027,.045],[.038,.035],[.042,.020],[.039,.003],[.032,-.012],[.025,-.026],[.016,-.039],[.006,-.041],[.000,-.031],[-.002,-.014],[-.002,.002],[-.001,.016]],2).slice(0,-1);
    loft([[.55,-.018],[.90,-.008],[1,0],[.95,.0055],[.80,.0045],[.60,-.003],[.2,-.005]].map(([k,d])=>({p:E.map(([b,v])=>{ b=C[0]+(b-C[0])*k; v=C[1]+(v-C[1])*k; const B_=b*cos(T)+v*sin(T), V=v*cos(T)-b*sin(T); return [sd*(.1385*(der?.962:1)+B_*sF+d*cF),1.672+V,-.012+B_*cF-d*sF]; }),s:SL.skin,w:Hd}))); }

  // coiffe : une seule masse près du crâne, dont le bord est taillé en dents courtes, toutes penchées du même côté
  const poil=(a,t,k,hug)=>{ if(t<=1.6) return headPt(a,t,k,.012); const p=headPt(a,1.6,k,.012), d=t-1.6, s=1-hug*d; return [p[0]*s,p[1]-d*.18,(p[2]-.012)*s+.012]; };
  const mix=(P,a)=>{ const x=abs(((a+PI)%(2*PI)+2*PI)%(2*PI)-PI); let i=0; while(i<P.length-2&&x>P[i+1][0]) i++; return lerp(P[i][1],P[i+1][1],ease(seg(x,P[i][0],P[i+1][0]))); };
  const bas=u=>flot&&u>.6?[[B.head,1-.38*seg(u,.6,1)],[B.hair,.38*seg(u,.6,1)]]:Hd; // le bord de la coiffe suit un peu les mèches
  let biais=0; // décalage du vent : l'ouverture de l'oreille doit le compenser
  const coque=({n=17,amp=.3,lean=.12,sweep=0,edge,vol=()=>1.1,hug=.3,fl=.03})=>{ biais=sweep; const M=n*5, H=Array.from({length:n},()=>.62+.62*rnd()), am=typeof amp==='number'?()=>amp:amp, le=typeof lean==='number'?()=>lean:lean;
    const P=(u,q)=>Array.from({length:M},(_,i)=>{ const a=i/M*2*PI, f=i%5/5, d=(f<=.6?f/.6:(1-f)/.4)*H[floor(i/5)], g=ease(seg(u,.5,1)), t=u*edge(a)+am(a)*d*g; return poil(a+sweep*u*u+le(a)*d*g,t,(vol(a,t)+fl*d*g)*q,hug); });
    loft([...[.05,.2,.38,.56,.7,.82,.92,1].map(u=>({p:P(u,1),s:u>.75?6.3:SL.hair,w:bas(u),v:u*.2,m:n})),{p:P(1,.93),s:6.3,w:bas(1),v:.2,m:n}]); };
  const blade=(az,t,dir,len,wd,bend=[0,0,0],fl=.5,root=1.06,sl=SL.hair)=>{ const b=headPt(az,t,root,.012), d=nz(dir), out=nz(sub(b,[0,HEAD.y,.012])); let e=nz(cross(d,out)), f=nz(cross(e,d));
    const ring=(k,q)=>Array.from({length:8},(_,i)=>{ const a=i/8*2*PI; return [0,1,2].map(j=>b[j]+d[j]*len*k+bend[j]*len*k*k+(e[j]*cos(a)+f[j]*sin(a)*fl)*wd*q); });
    const hw=k=>[[B.head,1-.9*k],[B.hair,.9*k]]; loft([[-.3,.8],[.05,1],[.32,.94],[.58,.68],[.82,.33],[1,.015]].map(([k,q])=>({p:ring(k,q),s:k<.3?SL.hair:sl,w:hw(clamp(k)),v:.2+.8*clamp(k)}))); };
  const nor=(a,t)=>[sin(a)*sin(t),cos(t),-cos(a)*sin(t)], j=v=>(rnd()-.5)*v;
  // tuiles(rangées, vent, relief) : mèches courtes et larges, couchées sur le crâne dans le sens du vent
  const tuiles=(rows,V,lift=.2)=>rows.forEach(([t,n,l,w,arc=2*PI,mid=PI],r)=>{ for(let i=0;i<n;i++){ const a=arc>6?i/n*arc+r*.5:mid+(n>1?i/(n-1)-.5:0)*arc, tt=t+j(.1), q=nor(a,tt), k=dot(V,q), d=nz([0,1,2].map(m=>V[m]-k*q[m])); blade(a+j(.12),tt,[0,1,2].map(m=>d[m]+q[m]*lift),l*(1+j(.35)),w*(1+j(.2)),[0,1,2].map(m=>-q[m]*.22+d[m]*.05),.5,1.07); } });
  const nuque=(n=7,l=.13,w=.05,arc=2.3,back=.1)=>{ for(let i=0;i<n;i++){ const k=i/(n-1)-.5, a=PI+k*arc; blade(a,1.86+.06*(i%2),[sin(a)*.12-k*.1,-1,back],l*(1+.25*(i%2)+j(.15)),w,[0,0,.12],.5,1.03); } };
  const oreille=(a,f)=>{ const x=abs(((a+biais+PI)%(2*PI)+2*PI)%(2*PI)-PI); return x>1.38&&x<1.98?f:null; }; // la coiffe s'ouvre autour de l'oreille
  if(style==='pics'){ // cheveux rabattus d'un seul côté par le vent, bandeau noué
    coque({n:18,amp:a=>oreille(a,.07)??(cos(a)>.42?.36:cos(a)>.1?.2:.32),lean:a=>oreille(a,0)??(abs(sin(a))>.8?0:cos(a)>.42?.2:.08),sweep:.12,edge:a=>oreille(a,1.36)??mix([[0,1.06],[.7,1.12],[1.05,1.28],[1.24,1.66],[1.36,1.72],[2.0,2.1],[2.3,2.3],[PI,2.42]],a),vol:(a,t)=>1.10+.075*exp(-(((t-.5)/.5)**2))+.075*seg(cos(a),.25,.6)*seg(t,.8,1.05),hug:.34});
    tuiles([[.25,5,.135,.056],[.62,8,.135,.054]],[.8,.1,.55],.62); tuiles([[1.0,9,.10,.044,4.0]],[.75,-.25,.6],.42); tuiles([[1.75,8,.10,.044,2.3]],[.35,-.9,.45],.22);
    { const by=a=>1.742-.018*cos(a)-.012*(1-cos(a)), R=[[-.017,1.1],[-.015,1.155],[.015,1.15],[.017,1.1]]; // bandeau
      loft(R.map(([dy,k])=>({p:Az.map(a=>{ const y=by(a)+dy, u=(y-HEAD.y)/HEAD.ry, r=pow(sqrt(max(0,1-u*u)),.86); return [sin(a)*r*HEAD.rx*k,y,-cos(a)*r*HEAD.rz*k+.012]; }),s:SL.trim,w:Hd})));
      const n0=[.022,by(PI),.196], ruban=(dx,dy,l)=>loft([0,.2,.45,.7,1].map(k=>{ const x=n0[0]+dx*k, y=n0[1]+dy*k-.05*k*k, z=n0[2]+l*k, h=.012+.014*k; return {p:Array.from({length:8},(_,i)=>{ const a=i/8*2*PI; return [x+cos(a)*.0045+sin(a)*h*.35,y+sin(a)*h,z]; }),s:SL.trim,w:[[B.head,1-.95*k],[B.hair,.95*k]]}; }));
      loft([-.02,-.012,.004,.016,.022].map((z,i)=>({p:Array.from({length:9},(_,k)=>{ const a=k/9*2*PI, r=[.006,.024,.029,.02,.004][i]; return [n0[0]+cos(a)*r*1.15,n0[1]+sin(a)*r,n0[2]+z]; }),s:SL.trim,w:Hd}))); ruban(.15,-.03,.2); ruban(.07,-.12,.21); } }
  if(style==='vent'){ coque({n:18,amp:a=>oreille(a,.07)??(cos(a)>.3?.34:.34),lean:a=>oreille(a,0)??(abs(sin(a))>.8?0:-.2),sweep:-.12,edge:a=>oreille(a,1.36)??mix([[0,1.06],[.8,1.16],[1.15,1.7],[1.36,1.9],[2.2,2.35],[PI,2.6]],a),vol:(a,t)=>1.11+.06*exp(-(((t-.6)/.5)**2)),hug:.26,fl:.05}); tuiles([[.3,5,.135,.056],[.7,8,.14,.056]],[-.8,.1,.45],.58); tuiles([[1.2,9,.125,.048,4.2]],[-.65,-.55,.4],.36); tuiles([[1.8,7,.12,.046,2.2]],[-.35,-.9,.5],.24); }
  if(style==='long') coque({n:19,amp:a=>cos(a)>.55?.24:.3,lean:a=>sin(a)*.1,edge:a=>mix([[0,.86],[.55,1.12],[.95,2.05],[1.3,2.6],[2.2,2.68],[PI,2.72]],a),vol:(a,t)=>1.12+.03*seg(t,1.5,2.6)+.09*abs(sin(a))*seg(t,1.0,1.5),hug:-.02,fl:.03});
  if(style==='criniere'){ // cheveux longs rejetés en arrière, front dégagé, passés derrière les oreilles ; le gros de la masse tombe devant l'épaule droite
    const bord=a=>oreille(a,1.43)??mix([[0,1.13],[.10,1.06],[.42,1.09],[.74,1.23],[1.00,1.42],[1.2,1.49],[1.36,1.46],[2.02,1.86],[PI,1.95]],a);
    coque({n:25,amp:a=>oreille(a,0)??(cos(a)>-.1?0:.16),lean:a=>oreille(a,0)??(cos(a)>-.1?0:sin(a)*.22),edge:bord,vol:(a,t)=>1.135+.045*exp(-(((t-.30)/.38)**2))+.016*cos(a*11+t*3)*seg(t,.3,.7)*seg(abs(a>PI?a-2*PI:a),.15,.5)-.045*exp(-(((a>PI?a-2*PI:a)/.10)**2))*seg(t,.12,.5)-.095*seg(t,bord(a)-.36,bord(a)+.02)*seg(cos(a),-.4,.1),hug:.10,fl:0});
    // mèches : [x, y, z, demi-largeur, demi-épaisseur] du crâne vers la pointe ; le haut suit la tête, les longueurs pendent au bout de deux articulations (cheveux())
    const poids=(y,av)=>{ const a=av?seg(y,1.49,1.62):seg(y,1.52,1.64), k=1-(av?seg(y,1.22,1.38):seg(y,1.36,1.47)), i=av?20:22; return [[B.head,a],[i,(1-a)*(1-k)],[i+1,(1-a)*k]]; };
    const meche=(R,ph=0,N=14,am=.017,av=0)=>{ const Q=doux(R,4), n=Q.length-1; loft(Q.map(([x,y,z,w,e],i)=>{ const k=i/n, r=hypot(x,z-.01)||1, rx=x/r, rz=(z-.01)/r, m=seg(k,.18,.6), o=am*sin(y*33+ph)*m, W=w*(1+.16*sin(y*47+ph*2)*m), E=e*(1+.18*sin(y*41+ph)*m); return {p:Array.from({length:N},(_,q)=>{ const a=q/N*2*PI, g=1+.10*cos(3*a+ph), c=cos(a)*W*g+o, d=sin(a)*E*g; return [x+rz*c+rx*d,y,z-rx*c+rz*d]; }),s:SL.hair,w:poids(y,x>.1&&z<.06||av),v:.25+.75*k,u0:30+Math.round(ph*10)}; })); };
    // la masse de devant part de derrière l'oreille, passe sous elle le long du cou et retombe devant l'épaule
    meche([[.108,1.77,.085,.028,.02],[.140,1.70,.082,.034,.028],[.150,1.635,.058,.040,.032],[.146,1.575,.006,.046,.034],[.146,1.515,-.062,.053,.036],[.146,1.445,-.112,.059,.036],[.136,1.37,-.138,.059,.034],[.122,1.285,-.154,.055,.031],[.116,1.20,-.158,.048,.028],[.104,1.12,-.152,.031,.021],[.118,1.045,-.140,.004,.004]],0,16,.021,1);
    meche([[.112,1.75,.100,.028,.02],[.156,1.68,.092,.036,.028],[.176,1.60,.060,.042,.032],[.184,1.525,-.012,.047,.033],[.188,1.455,-.086,.049,.032],[.180,1.385,-.122,.047,.030],[.168,1.31,-.134,.041,.026],[.160,1.235,-.136,.030,.020],[.176,1.16,-.128,.004,.004]],3.7,14,.020,1);
    meche([[.100,1.74,.090,.028,.02],[.132,1.655,.066,.032,.027],[.122,1.58,.000,.036,.028],[.108,1.51,-.076,.040,.028],[.090,1.43,-.122,.041,.027],[.068,1.35,-.146,.038,.026],[.060,1.265,-.158,.033,.023],[.072,1.19,-.158,.023,.017],[.054,1.12,-.148,.003,.003]],2.1,14,.020,1);
    meche([[.112,1.75,.095,.03,.02],[.150,1.66,.098,.044,.030],[.158,1.56,.084,.048,.032],[.150,1.47,.072,.042,.028],[.136,1.40,.095,.035,.022],[.122,1.335,.122,.021,.016],[.132,1.275,.128,.003,.003]],4.0);
    meche([[.055,1.78,.14,.04,.02],[.082,1.68,.176,.052,.030],[.090,1.58,.164,.056,.034],[.088,1.49,.132,.052,.032],[.078,1.415,.122,.044,.026],[.066,1.355,.134,.026,.018],[.078,1.30,.134,.003,.003]],1.2);
    meche([[0,1.79,.155,.05,.02],[0,1.69,.194,.056,.030],[-.004,1.58,.180,.058,.034],[-.002,1.49,.142,.054,.032],[.008,1.41,.124,.042,.026],[-.004,1.355,.134,.024,.017],[.008,1.31,.134,.003,.003]],3.3);
    meche([[-.055,1.78,.14,.04,.02],[-.082,1.68,.176,.052,.030],[-.090,1.58,.164,.054,.034],[-.088,1.49,.130,.050,.030],[-.078,1.42,.120,.040,.026],[-.064,1.365,.132,.024,.017],[-.078,1.32,.132,.003,.003]],5.0);
    meche([[-.120,1.75,.06,.03,.02],[-.156,1.67,.088,.042,.028],[-.160,1.57,.080,.046,.030],[-.150,1.48,.064,.044,.028],[-.134,1.41,.086,.036,.022],[-.120,1.345,.118,.020,.015],[-.132,1.285,.124,.003,.003]],.7);
    // de la raie vers les tempes : grandes mèches couchées en arrière, qui passent au-dessus de l'oreille
    const vague=(R,ph,av=0)=>{ const Q=doux(R,4), n=Q.length-1, N=12; loft(Q.map((r,i)=>{ const a=Q[max(0,i-1)], b=Q[min(n,i+1)], d=nz(sub(b,a)), o=nz([r[0],r[1]-1.70,r[2]-.01]), e=nz(cross(d,o)), f=nz(cross(e,d)); return {p:Array.from({length:N},(_,q)=>{ const t=q/N*2*PI, g=1+.05*cos(3*t+ph); return [0,1,2].map(m=>r[m]+e[m]*cos(t)*r[3]*g+f[m]*sin(t)*r[4]*g); }),s:SL.hair,w:poids(r[1],av),v:.25+.75*i/n,u0:30+Math.round(ph*10)}; })); };
    for(const m of [-1,1]){ const M=R=>R.map(([x,...q])=>[x*m,...q]);
      vague(M([[.020,1.862,-.074,.018,.011],[.072,1.866,-.040,.031,.018],[.122,1.822,.026,.036,.023],[.146,1.752,.072,.037,.025],[.152,1.68,.100,.033,.023],[.148,1.60,.098,.012,.010]]),2.6+m);
      vague(M([[.004,1.800,-.138,.009,.006],[.032,1.833,-.126,.022,.013],[.078,1.829,-.098,.031,.019],[.119,1.792,-.052,.034,.021],[.143,1.745,.004,.031,.021],[.152,1.690,.062,.029,.021],[.150,1.61,.086,.012,.010]]),.9+m); }
    // quelques mèches folles : elles cassent le contour
    vague([[-.140,1.62,.08,.016,.010],[-.168,1.55,.078,.016,.010],[-.176,1.485,.08,.011,.007],[-.188,1.445,.085,.0005,.0005]],.4); vague([[.128,1.80,.05,.014,.009],[.158,1.74,.066,.014,.009],[.172,1.67,.072,.010,.007],[.190,1.625,.068,.001,.001]],1.1);
    vague([[.196,1.50,-.030,.012,.008],[.222,1.42,-.090,.012,.008],[.224,1.34,-.112,.009,.006],[.246,1.28,-.108,.001,.001]],3.1,1); vague([[.062,1.38,-.150,.011,.007],[.040,1.29,-.168,.011,.007],[.042,1.21,-.170,.008,.005],[.022,1.155,-.162,.001,.001]],1.7,1);
    // barbe : du volume, bien ronde, sur la mâchoire et le menton ; la moustache et les favoris sont peints (uBarbe)
    loft(Array.from({length:45},(_,i)=>{ const a=lerp(-1.40,1.40,i/44), A=abs(a), haut=A<.54?2.62:mix([[.54,2.62],[.72,2.42],[.92,2.24],[1.12,2.05],[1.27,1.76],[1.40,1.62]],a), bas=lerp(3.04,2.55,ease(seg(A,.5,1.4))), dent=abs(((a*3.2+50.5)%1)-.5)*2, M=12, P=[];
      for(let j=0;j<=M;j++){ const u=j/M, t=lerp(haut,bas,u), bo=pow(sin(PI*min(1,u*.66+.02)),.7), q=1.004+(.066+.05*exp(-(((A-.62)/.42)**2))+.075*exp(-(((A-.92)/.30)**2)))*bo*(1-.45*seg(A,1.12,1.4)), p=headPt(a,t,q,0), f=seg(t,2.25,2.85); p[1]-=(.016*exp(-((A/.8)**2))+.007*dent*seg(1.2-A,0,.4))*f; p[0]*=1+.16*f*exp(-(((A-.5)/.4)**2)); p[2]-=.005*exp(-((A/.6)**2))*f; P.push(p); }
      for(let j=4;j>=0;j--) P.push(headPt(a,lerp(haut+.04,bas,j/4),.93,0)); return {p:P,s:10,w:Hd}; })); }
  // onde(points [x,y,z,l,e]) : une mèche libre ; surf(points [tour, hauteur, écart], largeur, épaisseur) : une mèche couchée sur le crâne
  const onde=(R,ph=0,fin=.8,N=10)=>{ const Q=doux(R,4), n=Q.length-1; loft(Q.map((r,i)=>{ const a=Q[max(0,i-1)], b=Q[min(n,i+1)], d=nz(sub(b,a)), o=nz([r[0],r[1]-1.70,r[2]-.01]), e=nz(cross(d,o)), f=nz(cross(e,d)), k=i/n; return {p:Array.from({length:N},(_,q)=>{ const t=q/N*2*PI, g=1+.05*cos(3*t+ph); return [0,1,2].map(m=>r[m]+e[m]*cos(t)*max(.0006,r[3])*g+f[m]*sin(t)*max(.0006,r[4])*g); }),s:SL.hair,w:[[B.head,1-mou(fin,ph)*k*k],[B.hair,mou(fin,ph)*k*k]],v:.25+.75*k,u0:30+Math.round(ph*10)}; })); };
  const pointe=(P,l,e,ph=0,fin=.4)=>onde(P.map(([a,t,k],i)=>{ const q=i/(P.length-1), f=q<.1?.55:.02+.98*pow(1-pow(q,2.1),.85); return [...headPt(a+.085*q*sin(q*5.4+ph*1.9),t,k+.05*pow(q,4),.012),l*f,e*f]; }),ph,fin);
  const surf=(P,l,e,ph=0,fin=.35)=>onde(P.map(([a,t,k],i)=>{ const q=i/(P.length-1), f=q<.1?.6:q>.99?.03:q>.5?lerp(1,.42,(q-.5)/.5):1; return [...headPt(a,t,k,.012),l*f,e*f]; }),ph,fin);
  if(style==='raie'){ // n° 9 : raie au milieu, deux rideaux jusqu'aux tempes, longueurs qui rebiquent dans la nuque
    coque({n:19,amp:a=>oreille(a,.03)??(cos(a)>-.1?.03:.22),lean:a=>oreille(a,0)??(abs(sin(a))>.8?0:sin(a)*.1),edge:a=>oreille(a,1.42)??mix([[0,1.16],[.10,1.08],[.34,1.05],[.56,1.13],[.76,1.27],[1.0,1.44],[1.25,1.56],[1.42,1.56],[2.0,1.98],[2.4,2.12],[PI,2.20]],a),vol:(a,t)=>1.085+.045*exp(-(((t-.45)/.45)**2))-.035*seg(-cos(a),.1,.9)*seg(t,.5,1.4)-.05*exp(-(((a>PI?a-2*PI:a)/.10)**2))*seg(t,.1,.5)+.03*seg(t,1.7,2.4)-.05*seg(t,.7,1.1)*seg(cos(a),.3,.8),hug:.12,fl:.01});
    for(const m of [-1,1]){ const M=P=>P.map(([a,...q])=>[a*m,...q]), L=P=>P.map(([x,...q])=>[x*m,...q]), h=m*.03;
      surf(M([[.03,.52,1.11],[.24,.66,1.18],[.52,.90,1.20],[.78,1.16,1.17],[.93,1.40,1.13],[.96+h,1.60,1.10]]),.040,.022,1+m); surf(M([[.03,.72,1.10],[.20,.74,1.18],[.45,.90,1.20],[.65,1.13,1.17],[.74,1.38,1.12],[.67,1.56,1.09]]),.032,.019,2.3+m);
      surf(M([[.02,.95,1.10],[.14,.90,1.16],[.32,.98,1.18],[.47,1.14,1.15],[.53,1.32,1.11],[.45+h,1.47,1.09]]),.023,.015,.4+m); surf(M([[.04,.34,1.10],[.45,.52,1.17],[.88,.82,1.20],[1.18,1.12,1.19],[1.34,1.36,1.17],[1.62,1.52,1.16]]),.044,.022,3+m);
      onde(L([[0.128,1.79,0.03,0.03,0.018],[0.154,1.73,0.062,0.036,0.022],[0.158,1.672,0.078,0.034,0.022],[0.15,1.63,0.074,0.028,0.018],[0.1659,1.5971,0.066,0.018,0.012],[0.2058,1.581,0.056,0.0008,0.0008]]),.7+m); onde(L([[0.12,1.77,0.08,0.034,0.02],[0.14,1.693,0.108,0.04,0.024],[0.136,1.63,0.1,0.038,0.024],[0.1344,1.581,0.084,0.03,0.018],[0.147,1.5495,0.076,0.018,0.012],[0.1869,1.5334,0.074,0.0008,0.0008]]),1.9+m);
      onde(L([[0.055,1.775,0.108,0.036,0.016],[0.080,1.690,0.140,0.044,0.024],[0.08,1.616,0.128,0.044,0.026],[0.072,1.56,0.112,0.034,0.02],[0.078,1.5285,0.108,0.02,0.013],[0.1113,1.511,0.116,0.0008,0.0008]]),2.7+m); onde(L([[0.14,1.755,0.04,0.014,0.009],[0.17,1.7,0.066,0.016,0.01],[0.176,1.6685,0.075,0.011,0.008],[0.208,1.6566,0.07,0.002,0.002]]),3.3+m); }
    surf([[.02,.62,1.10],[.03,.86,1.14],[.015,1.04,1.13],[-.01,1.17,1.09]],.026,.014,.6);
    onde([[0,1.785,0.122,0.045,0.016],[0,1.692,0.154,0.050,0.026],[0,1.609,0.138,0.048,0.028],[0.006,1.553,0.118,0.034,0.02],[-0.004,1.5215,0.118,0.018,0.012],[0.01,1.5005,0.128,0.003,0.003]],.2); }
  if(style==='boucle'){ // n° 7 : cheveux courts en bataille, frange bouclée, pointes qui s'échappent
    coque({n:15,amp:a=>oreille(a,.05)??(cos(a)>.3?.16:.30),lean:a=>oreille(a,0)??(abs(sin(a))>.8?0:.14),sweep:.05,edge:a=>oreille(a,1.38)??mix([[0,.74],[.6,.86],[1.0,1.26],[1.28,1.62],[1.42,1.64],[2.0,2.05],[2.4,2.26],[PI,2.36]],a),vol:(a,t)=>1.145+.065*exp(-(((t-.50)/.50)**2))+.022*sin(a*6+t*5)*seg(t,.15,.5)-.04*seg(t,.75,1.05)*seg(cos(a),.3,.8),hug:.28,fl:.03});
    pointe([[.02,.30,1.15],[.40,.50,1.27],[.70,.78,1.29],[.80,1.04,1.23],[.72,1.26,1.17],[.52,1.36,1.20]],.050,.026,.3); pointe([[-.04,.32,1.15],[.24,.52,1.27],[.46,.76,1.29],[.52,1.00,1.23],[.45,1.17,1.17],[.29,1.25,1.21]],.044,.025,1.2);
    pointe([[-.14,.34,1.15],[.08,.54,1.26],[.23,.76,1.27],[.25,.95,1.21],[.17,1.08,1.17],[.03,1.12,1.21]],.038,.022,2.1); pointe([[-.30,.34,1.15],[-.14,.58,1.26],[-.02,.84,1.27],[-.02,1.06,1.20],[-.12,1.22,1.16],[-.29,1.30,1.20]],.044,.024,2.9);
    pointe([[-.52,.38,1.15],[-.42,.64,1.25],[-.32,.86,1.26],[-.35,1.03,1.20],[-.47,1.15,1.17],[-.64,1.19,1.21]],.040,.022,3.6); pointe([[.32,.34,1.15],[.78,.60,1.27],[1.06,.90,1.27],[1.14,1.20,1.21],[1.05,1.44,1.15],[.86,1.58,1.16]],.050,.026,4.4);
    pointe([[-.68,.42,1.15],[-.80,.72,1.25],[-.80,.98,1.25],[-.80,1.20,1.19],[-.70,1.36,1.15],[-.52,1.42,1.19]],.042,.023,.9); pointe([[-.86,.38,1.15],[-1.16,.72,1.25],[-1.26,1.02,1.24],[-1.22,1.32,1.18],[-1.10,1.54,1.13],[-.96,1.66,1.14]],.044,.023,1.5);
    for(const m of [-1,1]){ const M=P=>P.map(([a,...q])=>[a*m,...q]), L=P=>P.map(([x,...q])=>[x*m,...q]);
      pointe(M([[.9,.36,1.14],[1.3,.70,1.25],[1.62,1.02,1.25],[1.76,1.26,1.28],[1.66,1.44,1.40],[1.50,1.46,1.56]]),.044,.024,1.6+m); pointe(M([[1.6,.40,1.14],[1.95,.80,1.24],[2.16,1.16,1.24],[2.24,1.44,1.30],[2.12,1.62,1.42],[1.92,1.62,1.60]]),.044,.024,2.4+m); pointe(M([[2.4,.42,1.14],[2.6,.86,1.24],[2.72,1.24,1.23],[2.78,1.56,1.26],[2.68,1.76,1.36],[2.50,1.78,1.50]]),.046,.025,3.1+m);
      onde(L([[.122,1.74,.07,.034,.02],[.140,1.67,.092,.036,.022],[.132,1.605,.090,.030,.020],[.132,1.565,.084,.018,.012],[.164,1.545,.080,.0008,.0008]]),.5+m); onde(L([[.070,1.74,.13,.040,.02],[.084,1.65,.146,.040,.024],[.076,1.58,.126,.032,.020],[.072,1.535,.114,.018,.012],[.096,1.512,.124,.0008,.0008]]),1.4+m); }
    onde([[0,1.75,.15,.044,.02],[0,1.65,.164,.042,.024],[.004,1.575,.138,.032,.020],[-.002,1.53,.128,.017,.012],[.014,1.505,.138,.003,.003]],2.2);
    pointe([[.2,.44,1.14],[.62,.36,1.27],[1.06,.44,1.32],[1.30,.62,1.37],[1.38,.82,1.45]],.036,.020,.8); pointe([[2.9,.36,1.14],[2.1,.26,1.27],[1.76,.40,1.31],[1.62,.58,1.37],[1.56,.78,1.46]],.034,.019,1.7); pointe([[-.3,.44,1.14],[-.78,.38,1.27],[-1.12,.50,1.31],[-1.32,.70,1.36],[-1.40,.90,1.44]],.035,.020,2.6); pointe([[-2.7,.34,1.14],[-2.0,.28,1.26],[-1.76,.44,1.31],[-1.64,.64,1.37],[-1.60,.84,1.45]],.032,.018,3.4);
    pointe([[.9,.10,1.12],[.3,.16,1.26],[-.4,.26,1.30],[-.9,.36,1.36]],.030,.017,4.1); pointe([[3.0,.30,1.12],[2.8,.62,1.26],[2.72,.90,1.32],[2.62,1.10,1.46]],.036,.019,.2); pointe([[-3.0,.30,1.12],[-2.8,.58,1.26],[-2.6,.84,1.33],[-2.42,1.00,1.47]],.034,.019,1.1); }
  if(style==='degarni'){ // n° 5 : cheveux ras qui suivent le crâne, golfes dégarnis, tempes nettes, tour d'oreille et nuque taillés
    const M=132, bord=a=>mix([[0,.80],[.25,.79],[.46,.745],[.64,.715],[.80,.76],[.93,.90],[1.03,1.02],[1.12,1.30],[1.17,1.57],[1.20,1.80],[1.33,1.86],[1.43,1.45],[1.70,1.36],[1.92,1.44],[2.10,1.69],[2.34,1.84],[2.70,1.91],[PI,1.93]],a);
    const P=(u,q)=>Array.from({length:M},(_,i)=>{ const a=i/M*2*PI, t=u*(bord(a)+.010*sin(a*37)*seg(u,.8,1)); return occi(headPt(a,t,(1.017+.012*exp(-(((t-.30)/.55)**2))+.012*seg(-cos(a),0,1)*seg(t,.8,1.5))*(1-.004*pow(u,5))*q,.003),a,t); });
    loft([...[.03,.10,.18,.27,.36,.45,.54,.63,.72,.80,.88,.95,1].map(u=>({p:P(u,1),s:SL.hair,w:Hd,v:u,u0:-90,m:60})),{p:P(1,.965),s:SL.hair,w:Hd,v:1,u0:-90,m:60}]); }
  if(style==='carre'){ // n° 6 : carré ondulé, raie de côté, tout le volume emporté vers sa gauche par le vent
    coque({n:21,amp:a=>oreille(a,.02)??(cos(a)>-.1?.03:.16),lean:a=>oreille(a,0)??sin(a)*.1,edge:a=>(a<PI?null:oreille(a,1.40))??mix([[0,.86],[.3,.86],[.55,.98],[.8,1.20],[1.05,1.40],[1.25,1.54],[1.42,1.72],[2.0,1.96],[2.4,2.04],[PI,2.08]],a),vol:(a,t)=>1.12+.07*exp(-(((t-.5)/.5)**2))-.06*seg(t,.6,1.0)*seg(cos(a),.3,.8)-.035*seg(-cos(a),-.1,.5)*seg(t,.35,.9),hug:.10,fl:.01});
    // ondule(haut [tour, hauteur, écart] sur le crâne, bas [tour, y, écart] dans le vide, demi-largeur, demi-épaisseur)
    const ondule=(H,B,l,e,ph=0,fin=.8,bt=.52)=>{ const Q=[...H.map(([a,t,k])=>headPt(a,t,k,.012)),...B.map(([a,y,r])=>[sin(a)*.137*r,y,-cos(a)*.156*r+.012])], n=Q.length-1; onde(Q.map((p,i)=>{ const q=i/n, f=i===0?.5:i===n?bt*.28:q>.5?lerp(1.06,bt,(q-.5)/.5):1; return [...p,l*f,e*f]; }),ph,fin,10); };
    // nuque et arrière : mèches larges et plates qui se recouvrent, à peine ondulées ; les pointes s'affinent et rebiquent dans le vent (épaisses et rondes, elles faisaient des dreadlocks vues de dos en match)
    const v0=slot.length;
    ondule([[PI,.40,1.12],[PI,.95,1.165]],[[3.09,1.68,1.18],[3.17,1.628,1.18],[3.12,1.585,1.17],[3.19,1.552,1.17],[3.33,1.520,1.27]],.050,.017,.2,.8,.10);
    ondule([[2.66,.40,1.12],[2.64,.95,1.165]],[[2.58,1.68,1.19],[2.66,1.628,1.19],[2.61,1.590,1.17],[2.69,1.558,1.17],[2.86,1.528,1.26]],.048,.017,1.3,.8,.10);
    ondule([[-2.62,.40,1.12],[-2.62,.95,1.17]],[[-2.68,1.68,1.20],[-2.59,1.628,1.21],[-2.66,1.585,1.20],[-2.57,1.555,1.25],[-2.38,1.538,1.42]],.048,.017,2.2,.8,.10);
    ondule([[2.10,.42,1.12],[2.12,.95,1.165]],[[2.06,1.68,1.19],[2.16,1.632,1.19],[2.12,1.598,1.17],[2.24,1.572,1.15],[2.46,1.548,1.24]],.044,.016,3.1,.8,.10);
    ondule([[1.62,.50,1.12],[1.66,.98,1.175]],[[1.66,1.69,1.24],[1.76,1.648,1.25],[1.72,1.618,1.19],[1.84,1.595,1.16],[2.06,1.574,1.25]],.040,.015,5.1,.8,.10);
    ondule([[-2.08,.42,1.12],[-2.14,.95,1.18]],[[-2.22,1.69,1.28],[-2.12,1.648,1.33],[-2.10,1.615,1.42],[-1.97,1.600,1.60],[-1.84,1.616,1.78],[-1.78,1.648,1.87]],.042,.016,4.4,.8,.08);
    ondule([[-1.62,.45,1.12],[-1.78,.92,1.22]],[[-2.02,1.715,1.32],[-1.98,1.680,1.40],[-1.94,1.655,1.51],[-1.83,1.653,1.66],[-1.76,1.682,1.75]],.034,.014,.9,.8,.08);
    // pointes libres : fines, elles dentellent le bas de la coupe
    for(const [a,y,l,r,ph] of [[1.92,1.60,.10,1.30,.5],[2.34,1.575,.11,1.30,1.6],[2.86,1.555,.12,1.31,2.7],[-2.92,1.545,.12,1.34,.9],[-2.44,1.565,.13,1.48,3.3],[-2.22,1.60,.12,1.66,4.2]]) ondule([[a-.06,1.05,1.19]],[[a-.05,y+.075,1.24],[a-.02,y+.030,1.22],[a+.05,y,1.22],[a+.05+l*1.6,y-.030,r]],.017,.008,ph,.9,.06);
    // du côté du vent : de grandes mèches partent de la raie, balaient le front et filent au-dessus de l'oreille gauche
    ondule([[.44,.60,1.10],[.12,.56,1.25],[-.40,.72,1.29],[-.84,1.00,1.27],[-1.20,1.22,1.28]],[[-1.62,1.742,1.36],[-1.98,1.705,1.44],[-2.00,1.690,1.56],[-1.93,1.697,1.69],[-1.90,1.724,1.75]],.044,.025,1.7,.7,.30);
    ondule([[.46,.72,1.10],[.16,.72,1.21],[-.26,.88,1.25],[-.62,1.08,1.23],[-.92,1.25,1.21],[-1.22,1.36,1.22],[-1.60,1.42,1.29]],[[-2.00,1.690,1.40]],.032,.019,2.8,.6);
    ondule([[.42,.86,1.09],[.18,.87,1.17],[-.10,.98,1.20],[-.36,1.13,1.18],[-.60,1.26,1.16],[-.80,1.32,1.19]],[],.021,.013,3.9,.4);
    ondule([[.10,.62,1.18],[-.30,.80,1.28],[-.66,1.06,1.29],[-.96,1.28,1.26],[-1.18,1.42,1.23],[-1.32,1.47,1.27]],[],.022,.014,1.2,.4);
    // de l'autre côté : la joue droite est encadrée, pointes retroussées
    ondule([[.32,.44,1.12],[.70,.60,1.24],[1.16,.92,1.27],[1.48,1.24,1.26]],[[1.70,1.68,1.30],[1.56,1.632,1.36],[1.68,1.597,1.24],[1.68,1.570,1.20],[1.84,1.552,1.18]],.044,.018,.6,.7,.10);
    ondule([[.32,.66,1.10],[.60,.78,1.20],[.94,1.04,1.22],[1.20,1.32,1.21]],[[1.40,1.68,1.23],[1.30,1.638,1.27],[1.41,1.606,1.19],[1.36,1.583,1.18],[1.48,1.566,1.13]],.031,.014,2.3,.6,.12);
    ondule([[.34,.84,1.09],[.50,.94,1.16],[.72,1.14,1.17],[.92,1.36,1.15]],[[1.08,1.675,1.17],[1.03,1.645,1.19],[1.09,1.622,1.16]],.019,.012,4.0,.5);
    // pointes folles, fines et couchées : elles suivent toutes le vent
    ondule([[.10,.30,1.12],[-.50,.38,1.24],[-1.10,.58,1.30],[-1.50,.82,1.35],[-1.70,.98,1.42]],[],.028,.014,.8,.5);
    ondule([[-2.7,.34,1.12],[-2.36,.62,1.26],[-2.10,.92,1.33],[-1.94,1.20,1.40],[-1.84,1.30,1.48]],[],.028,.014,2.0,.5);
    ondule([[.60,.42,1.12],[1.12,.66,1.27],[1.52,.94,1.31],[1.80,1.20,1.33],[1.92,1.38,1.34]],[],.026,.013,3.1,.5);
    // la lumière glisse sur toute la coiffure et non sur chaque mèche : les normales tournées vers dehors se rapprochent de celles du crâne
    for(let i=v0;i<slot.length;i++){ const q=nz([pos[i*3]/.0188,(pos[i*3+1]-1.69)/.0324,(pos[i*3+2]-.012)/.0243]), n=[nrm[i*3],nrm[i*3+1],nrm[i*3+2]], k=.72*seg(dot(n,q),-.25,.25), m=nz([0,1,2].map(j=>lerp(n[j],q[j],k))); nrm[i*3]=m[0]; nrm[i*3+1]=m[1]; nrm[i*3+2]=m[2]; }
    // boucles d'oreilles : perles noires, or et vertes, pompon rouge ; chacune pend à sa propre articulation (PENDANTS). u0 = la couleur
    for(const [x,y,z,i] of [[...PENDANTS[0],20],[...PENDANTS[1],21]]){ const W=[[i,1]], perle=(d,r,k)=>loft([[-1,.05],[-.72,.70],[0,1],[.72,.70],[1,.05]].map(([h,q])=>({p:O(x,y-d+h*r*.86,z,r*q,r*q,9),s:9,w:W,u0:k,m:0}))); perle(.002,.0085,2); perle(.017,.0092,1); perle(.0305,.0068,2); perle(.044,.0092,3); perle(.0565,.0068,2);
      loft([[.060,.003],[.063,.0085],[.071,.0095],[.075,.0075],[.082,.0120],[.102,.0160],[.126,.0182],[.129,.013],[.127,.001]].map(([d,r])=>({p:O(x,y-d,z,r,r,10),s:9,w:W,u0:0,m:0}))); } }
  if(style==='frise'){ // n° 3 : boucles serrées, hautes sur la tête, courtes autour des oreilles, quelques-unes tombent sur le front
    const M=96, bord=a=>mix([[0,1.13],[.5,1.14],[.80,1.19],[.96,1.36],[1.10,1.56],[1.20,1.60],[1.34,1.44],[1.72,1.36],[1.94,1.48],[2.12,1.74],[2.4,1.90],[PI,1.97]],a), base=(u,q)=>Array.from({length:M},(_,i)=>{ const a=i/M*2*PI, t=u*(bord(a)+.020*sin(a*19)*seg(u,.8,1)); return occi(headPt(a,t,(lerp(1.20,1.030,ease(seg(t,.40,1.35)))-.02*seg(cos(a),.3,.8)*seg(t,.7,1.0))*q,.006),a,t); });
    loft([...[.03,.12,.24,.36,.48,.60,.72,.82,.90,.96,1].map(u=>({p:base(u,1),s:SL.hair,w:Hd,v:.2+.6*u,u0:209,m:0})),{p:base(1,.95),s:SL.hair,w:Hd,v:.8,u0:209,m:0}]);
    // une boucle : un tube qui s'enroule, couché sur le crâne ; r son rayon, tr le nombre de tours, s le sens
    const frisette=(a,t,k,r,{tr=1.15,s=1,ph=0,ep=.40,lev=.35}={})=>{ const c=occi(headPt(a,t,k,.006),a,t), q=nor(a,t); let e=nz(cross(q,[.3,.2,1])), h=nz(cross(e,q)); const n=11, P=Array.from({length:n+1},(_,i)=>{ const u=i/n, f=ph+s*u*tr*2*PI, d=r*(1-.62*u); return [0,1,2].map(m=>c[m]+(e[m]*cos(f)+h[m]*sin(f))*d+q[m]*r*lev*(.2+1.5*u)); });
      loft(P.map((p,i)=>{ const u=i/n, x=P[max(0,i-1)], y=P[min(n,i+1)], d=nz(sub(y,x)), o=nz(sub(p,[0,HEAD.y,.012])), g=nz(cross(d,o)), w=nz(cross(g,d)), l=r*ep*(u<.08?.55:u>.72?lerp(1,.10,seg(u,.72,1)):1); return {p:Array.from({length:6},(_,z)=>{ const z_=z/6*2*PI; return [0,1,2].map(m=>p[m]+(g[m]*cos(z_)+w[m]*sin(z_))*l); }),s:SL.hair,w:[[B.head,1-.55*u],[B.hair,.55*u]],v:.25+.7*u,u0:200+Math.round(ph*10)%9}; })); };
    let sens=1; for(const [t,n,r,k,arc,mid] of [[.10,3,.050,1.255],[.42,7,.050,1.245],[.72,10,.046,1.205],[.98,12,.041,1.155],[1.20,11,.032,1.085,4.1,PI],[1.40,10,.024,1.045,3.4,PI],[1.58,9,.020,1.035,2.7,PI],[1.74,8,.017,1.03,2.3,PI],[1.87,7,.014,1.025,2.0,PI]]) for(let i=0;i<n;i++){ sens=-sens; const a=arc?mid+(i/(n-1)-.5)*arc:i/n*2*PI+t*3; if(t>1.3&&cos(a)>-.42) continue; frisette(a+j(.14),t+j(.10),k+j(t<.9?.07:.015),r*(1+j(.40)),{s:sens,ph:rnd()*6.28,tr:1+.35*rnd(),lev:t<.9?.55:.3}); }
    // quelques frisottis qui dépassent : ils cassent le contour
    for(const [a,t,r,s] of [[.35,.34,.040,1],[-.55,.46,.036,-1],[1.15,.56,.036,1],[-1.35,.60,.038,-1],[2.1,.42,.036,1],[-2.3,.50,.038,-1],[PI,.62,.034,1],[1.62,.92,.028,-1],[-1.66,.96,.028,1],[.02,.10,.038,-1]]) frisette(a,t,1.27,r,{s,ph:rnd()*6,tr:.82,ep:.24,lev:.95});
    // les tempes, devant l'oreille
    for(const m of [-1,1]) for(const [a,t,r] of [[.98,1.16,.028],[1.12,1.36,.021],[1.17,1.53,.016]]) frisette(m*(a+j(.05)),t,1.055,r,{s:m,ph:rnd()*6});
    // la frange : des boucles qui pendent sur le front, chacune à sa hauteur
    for(const [a,t,r,s] of [[-.62,1.12,.030,1],[-.36,1.17,.031,-1],[-.10,1.10,.033,1],[.14,1.20,.029,-1],[.38,1.13,.032,1],[.64,1.14,.029,-1]]) frisette(a,t,1.13,r,{s,ph:s>0?2.2:.9,tr:1.4,lev:.25,ep:.46});
  }
  if(style==='epis'){ // n° 4 : tempes et nuque courtes, le dessus relevé en épis, tous poussés vers sa droite
    const M=132, bord=a=>mix([[0,1.02],[.30,1.01],[.50,1.00],[.66,1.00],[.80,1.08],[.90,1.22],[.98,1.42],[1.03,1.60],[1.08,1.74],[1.13,1.80],[1.36,1.80],[1.45,1.47],[1.70,1.38],[1.92,1.48],[2.08,1.74],[2.34,1.93],[2.70,2.02],[PI,2.04]],a);
    const C=(u,q)=>Array.from({length:M},(_,i)=>{ const a=i/M*2*PI, t=u*(bord(a)+.012*sin(a*37)*seg(u,.8,1)); return occi(headPt(a,t,(1.046+.040*exp(-(((t-.45)/.50)**2))+.018*seg(-cos(a),-.1,.8)*seg(t,.7,1.2)*(1-seg(t,1.5,1.95))-.016*seg(t,1.35,1.75))*(1-.012*pow(u,5))*q,.003),a,t); });
    loft([...[.03,.10,.18,.27,.36,.45,.54,.63,.72,.80,.88,.95,1].map(u=>({p:C(u,1),s:SL.hair,w:Hd,v:u,u0:-90,m:60})),{p:C(1,.965),s:SL.hair,w:Hd,v:1,u0:-90,m:60}]);
    // un épi part du crâne, monte, puis se couche vers sa droite (+x) ; dy, dz : vers le haut, vers l'arrière
    const epi=(a,t,len,l,dx,dy,dz,ph,co=.30)=>{ const r=headPt(a,t,1.012,.010), q=nor(a,t), d=nz([q[0]*.55+dx,q[1]*.35+dy,q[2]*.55+dz]); onde([[0,.80],[.24,1],[.50,.84],[.78,.46],[1,.02]].map(([s,g])=>[r[0]+(d[0]*s+co*s*s)*len,r[1]+(d[1]*s-co*.35*s*s)*len,r[2]+d[2]*s*len,l*g,l*.62*g]),ph,.55); };
    for(let i=0;i<9;i++){ const a=-.70+i*.175+j(.05), h=1-.30*abs(i-5)/5; epi(a,.97+j(.05),(.112+j(.028))*h,.0245,.34+j(.20),.95,-.10+j(.10),.2+i*.43); } // la rangée du front, la plus haute
    for(let i=0;i<9;i++) epi(-1.12+i*.28+j(.08),.72+j(.06),.092+j(.026),.0250,.42+j(.20),.80,.12,.4+i*.41);
    for(let i=0;i<9;i++) epi(-1.5+i*.375+j(.08),.44+j(.06),.090+j(.022),.0265,.48+j(.18),.66,.34,.1+i*.43);
    // le dessus et l'arrière : des mèches couchées, en tuiles, du sommet vers la nuque
    const couche=(a,t,l,L,ph,dv=.16,h=1)=>surf([[a,t,1.050],[a+dv*.35,t+l*.36,1.052+.040*h],[a+dv*.75,t+l*.72,1.050+.038*h],[a+dv,t+l,1.044]],L,.009,ph,.30);
    for(const [t,n,l,L,a0,a1] of [[.05,7,.46,.034,0,5.5],[.30,13,.44,.026,1.0,5.3],[.54,15,.44,.024,1.15,5.13],[.76,15,.40,.021,1.25,5.03]]) for(let i=0;i<n;i++){ const a=lerp(a0,a1,(i+(n%2?.2:.6))/n)+j(.10); couche(a,t+j(.07),l*(1+j(.25)),L*(1+j(.2)),.2+((i*7+n)%10)*.41,a<PI?-.10:.16); }
    for(const m of [-1,1]) for(const [a,t,l,L] of [[.74,.76,.26,.020],[.90,.70,.36,.022],[1.08,.66,.42,.023],[1.26,.70,.40,.022]]) couche(m*a,t+j(.04),l,L,1.2+a+m*.6,m*.10,.8);
    // la barbe : courte, un peu d'épaisseur sous la mâchoire et au menton ; tout le reste est peint (uQui 3)
    loft(Array.from({length:41},(_,i)=>{ const a=lerp(-1.26,1.26,i/40), A=abs(a), haut=A<.50?2.60:mix([[.50,2.60],[.72,2.42],[.94,2.22],[1.10,2.05],[1.26,1.90]],a), bas=lerp(3.04,2.60,ease(seg(A,.5,1.26))), n=10, Q=[]; for(let k=0;k<=n;k++){ const u=k/n, t=lerp(haut,bas,u), p=headPt(a,t,1.002+(.046+.034*exp(-((A/.80)**4)))*pow(sin(PI*min(1,u*.66+.01)),.8)*(1-.75*seg(A,.85,1.26)),0); p[0]*=carree(t); p[1]-=(.010*exp(-((A/.95)**4))+.0035*(abs(((a*4.1+50.5)%1)-.5)*2-.5)*seg(1.1-A,0,.4))*seg(t,2.3,2.85); Q.push(p); } for(let k=3;k>=0;k--) Q.push(headPt(a,lerp(haut+.04,bas,k/3),.94,0)); return {p:Q,s:10,w:Hd}; })); }
  if(style==='frise'){ // lunettes rondes en écaille : deux cercles posés sur les yeux dessinés (256 ± 88 px, 246 px de la planche), un pont, deux branches jusqu'aux oreilles. En volume : les paupières bougent derrière, et on les voit de profil
    const px=.32/512, AZ=88*px/.142, Y0=1.5+(512-256)*px, RX=80*px/.142, RY=77*px, K=1.075, sur=(a,y,k=K)=>[sin(a)*HEAD.rx*k,y,-cos(a)*HEAD.rz*k], e_=.0023;
    const fil=(P,r,boucle_)=>{ const n=P.length; loft(P.map((p,i)=>{ const x=P[boucle_?(i-1+n-1)%(n-1):max(0,i-1)], y=P[boucle_?(i+1)%(n-1):min(n-1,i+1)], d=nz(sub(y,x)), o=nz([p[0],0,p[2]]), g=nz(cross(d,o)), w=nz(cross(g,d)); return {p:Array.from({length:7},(_,z)=>{ const z_=z/7*2*PI; return [0,1,2].map(m=>p[m]+(g[m]*cos(z_)+w[m]*sin(z_))*r); }),s:9,w:Hd,u0:4,m:0}; })); };
    for(const sd of [-1,1]){ fil(Array.from({length:33},(_,i)=>{ const f=i/32*2*PI; return sur(sd*AZ+cos(f)*RX,Y0+sin(f)*RY); }),e_,true);
      fil([sur(sd*(AZ+RX),Y0+.012),[sd*.1330,Y0+.017,-.108],[sd*.1475,Y0+.018,-.070],[sd*.1500,Y0+.017,-.030],[sd*.1490,Y0+.014,.004]],e_*.95); } // la branche file au-dessus de l'oreille
    fil([-1,-.5,0,.5,1].map(q=>sur(q*(AZ-RX)*1.02,Y0+.010+.006*(1-q*q),K+.055*(1-q*q))),e_*1.1); }
  if(style==='bol'){ coque({n:21,amp:.2,lean:a=>sin(a)*.05+.03,edge:a=>mix([[0,1.2],[.75,1.26],[1.1,1.78],[1.7,2.0],[PI,2.25]],a),vol:(a,t)=>1.12+.04*exp(-(((t-1.3)/.5)**2))+.09*pow(abs(sin(a)),3)*seg(t,1.0,1.5),hug:.42,fl:.03}); tuiles([[.12,2,.06,.03,1.4]],[.5,.3,.8],.7); }
  if(style==='brosse'){ coque({n:24,amp:.15,lean:.03,edge:a=>oreille(a,1.34)??mix([[0,.96],[.7,1.05],[1.05,1.56],[1.36,1.74],[2.1,2.0],[PI,2.15]],a),vol:(a,t)=>1.07+.09*exp(-(((t-.35)/.5)**2)),hug:.45,fl:.012}); tuiles([[.12,3,.045,.034],[.4,8,.05,.036],[.72,12,.045,.034]],[.1,.5,.35],1.1); }
  if(style==='ras'||gk){ coque({n:20,amp:.06,lean:0,edge:a=>oreille(a,1.36)??mix([[0,1.08],[.8,1.17],[1.2,1.66],[2,2.1],[PI,2.25]],a),vol:()=>1.05,hug:.4,fl:0}); const boucle=(a,t,r)=>{ const b=headPt(a,t,1.03,.01), q=nor(a,t); loft([.25,.75,1.25,1.8,2.5].map((f,k)=>{ const c=cos(f)*r,d=sin(f)*r; let e=nz(cross(q,[.3,.2,1])), h=nz(cross(e,q)); return {p:Array.from({length:9},(_,i)=>{ const g=i/9*2*PI; return [0,1,2].map(m=>b[m]+q[m]*c*.9+(e[m]*cos(g)+h[m]*sin(g))*d); }),s:SL.hair,w:Hd,v:k<2?.36+.1*k:.95}; })); };
    for(const [t,n,r,arc] of [[.05,1,.042,7],[.42,7,.043,7],[.78,12,.042,7],[1.12,13,.04,4.9],[1.40,12,.035,4.1],[1.72,7,.034,2.3],[1.98,8,.032,2.7],[2.2,6,.028,2.0]]) for(let i=0;i<n;i++) boucle(arc>6?i/n*2*PI+t*3+j(.15):PI+(i/(n-1||1)-.5)*arc,t+j(.1),r*(1+j(.25))); }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
  g.setAttribute('aSlot',new THREE.Float32BufferAttribute(slot,1)); g.setAttribute('aUv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4)); g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4)); g.setIndex(idx);
  return bodies[style]=g;
}

/* Trait de pinceau : part fin, gonfle, finit fin */
function brush(c,P,w,col='#0b1230',a0=.08,a1=.05){ const n=22, q=k=>{ const m=P.length===3?[(1-k)**2,2*k*(1-k),k*k]:[(1-k)**3,3*k*(1-k)**2,3*k*k*(1-k),k**3]; return [0,1].map(i=>P.reduce((s,p,j)=>s+p[i]*m[j],0)); }, L=[],R=[];
  for(let i=0;i<=n;i++){ const k=i/n,[x,y]=q(k),[x1,y1]=q(min(1,k+.02)),[x0,y0]=q(max(0,k-.02)),l=hypot(x1-x0,y1-y0)||1,r=w*.5*max(k<.5?a0:a1,pow(sin(PI*clamp(k,.001,.999)),.62)); L.push([x-(y1-y0)/l*r,y+(x1-x0)/l*r]); R.unshift([x+(y1-y0)/l*r,y-(x1-x0)/l*r]); }
  c.fillStyle=col; c.beginPath(); [...L,...R].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.fill(); }

function drawEye(c,x,y,m,z,o){ z*=o.oeil||1; y-=o.monte||0; c.save(); c.translate(x,y); c.scale(m*z,z); // x positif = vers le nez ; o.up = colère : la paupière et le sourcil plongent vers le nez
    const w=45, a=o.up, k=o.open/.8, N='#0b0a12', O=[-w-2,-9], I=[w+1,-27+a*.45], T=-37*k-a*.05, Tp=o.lid===.5?T*.22+7:T, U1=[-w*.72,Tp-2], U2=[w*.38,Tp+a*.22], L=34*min(1.06,.62+.38*k)*(o.amande||1), ferme=o.lid===1||o.lid===2; // œil rond : un bol blanc fermé par une paupière droite
    if(o.lid===1){ brush(c,[[O[0]-6,O[1]+7],[-w*.62,L*.60],[w*.20,L*.74],[I[0]+3,L*.10]],12.5,N,.34,.30); brush(c,[[-w*.5,-4],[w*.1,2],[w*.6,-5]],3.6,'#6a3622',.4,.3); } // paupière baissée
    else if(o.lid===2) brush(c,[[-w*1.05,17],[-w*.55,-10],[w*.10,-14],[w*.92,15]],13,N,.34,.30); // œil qui rit
    if(!ferme){ c.fillStyle='#faf8f4'; c.beginPath(); c.moveTo(...O); c.bezierCurveTo(...U1,...U2,...I); c.bezierCurveTo(w*1.08,L*.42,w*.62,L,0,L); c.bezierCurveTo(-w*.64,L,-w*1.10,L*.40,...O); c.closePath(); c.fill(); c.save(); c.clip();
    c.fillStyle='#a9a7bd'; c.globalAlpha=.8; c.beginPath(); c.moveTo(O[0]-4,O[1]-60); c.lineTo(I[0]+6,I[1]-70); c.lineTo(I[0]+6,I[1]+9); c.bezierCurveTo(U2[0],U2[1]+13,U1[0],U1[1]+14,O[0]-4,O[1]+12); c.fill(); c.globalAlpha=1;
    const ix=5+o.look*m, iy=-6+a*.10, rx=25*o.iris, ry=28*o.iris; c.fillStyle=N; c.beginPath(); c.ellipse(ix,iy,rx,ry,0,0,7); c.fill(); // iris rond et sombre, deux reflets francs
    c.fillStyle=o.col; c.beginPath(); c.ellipse(ix,iy,rx-3.6,ry-3.6,0,0,7); c.fill(); c.save(); c.clip(); c.fillStyle=o.col2; c.beginPath(); c.ellipse(ix,iy+ry*.98,rx*.92,ry*.62,0,0,7); c.fill(); c.fillStyle=N; c.beginPath(); c.ellipse(ix,iy-ry*.12,rx*.56,ry*.56,0,0,7); c.fill(); c.restore();
    c.fillStyle='#fff'; c.beginPath(); c.arc(ix+8*m,iy-7,9.6*o.iris,0,7); c.fill(); c.beginPath(); c.arc(ix-9*m,iy+10,4.9*o.iris,0,7); c.fill(); c.restore();
    brush(c,[[O[0]-5,O[1]+6],[U1[0]-1,U1[1]+1],[U2[0],U2[1]-2],[I[0]+4,I[1]+2]],12.5,N,.34,.30); // paupière
    brush(c,[[-w*.56,L*.94],[0,L*1.07],[w*.50,L*.95]],4.2,N,.4,.4); if(o.poche) brush(c,[[w*1.20,L*1.02],[w*.92,L*1.34],[w*.52,L*1.52]],3.2,'#6a3622',.3,.1);
    } if(o.cils||o.rides) if(!ferme) brush(c,[[-w*.86,T-2],[-w*.10,T-15],[w*.80,T-3+a*.3]],3.2,o.rides||'#7a3a22',.05,.05); // pli de la paupière
    if(o.cils){ const Z=o.lid===1?[[O[0]-6,O[1]+7],[-w*.62,L*.60],[w*.20,L*.74],[I[0]+3,L*.10]]:[[O[0]-5,O[1]+6],[U1[0]-1,U1[1]+1],[U2[0],U2[1]-2],[I[0]+4,I[1]+2]], bz=k=>[0,1].map(i=>(1-k)**3*Z[0][i]+3*k*(1-k)**2*Z[1][i]+3*k*k*(1-k)*Z[2][i]+k**3*Z[3][i]); // cils : ils partent du trait de la paupière, au coin de l'œil
      for(const [k,x,y,e] of o.lid===2?[]:o.lid===1?[[.05,-17,9,11],[.17,-14,16,9],[.30,-8,18,7.5]]:[[.03,-24,-9,13],[.13,-20,-18,10],[.24,-13,-19,8]]){ const [p,q]=bz(k), l=hypot(x,y), a=-y/l*e*.5, b=x/l*e*.5; c.fillStyle=N; c.beginPath(); c.moveTo(p+a+3,q+b+2); c.quadraticCurveTo(p+x*.5+a*.7,q+y*.28+b*.7,p+x,q+y); c.quadraticCurveTo(p+x*.4-a*.8,q+y*.30-b*.8,p-a+3,q-b+2); c.fill(); }
      for(const k of [0,1,2]) brush(c,[[-w*1.02+k*9,L*1.40+k*2],[-w*1.06+k*9,L*1.52+k*2],[-w*1.13+k*9,L*1.64+k*2]],2.8,'#a8492c',.2,.05); }
    if(o.rides){ for(const k of [0,1]) brush(c,[[-w*1.26-k*3,L*(.62+k*.30)],[-w*1.42-k*2,L*(.56+k*.30)],[-w*1.60,L*(.44+k*.30)]],3.4,o.rides,.1,.05); brush(c,[[-w*.38,L*1.46],[w*.12,L*1.58],[w*.62,L*1.36]],3.4,o.rides,.05,.05); } // rides d'expression
    if(o.cerne) brush(c,[[-w*.5,L*1.46],[-w*.1,L*1.62],[w*.3,L*1.60]],3.4,'#8a4a2c');
    const t=o.brow*.60, e=o.nez||1.24, y0=T-27-a*.08, y1=T-21+a*(.40+.33*e); c.beginPath(); c.moveTo(-w*1.62,y0+t*1.9); c.quadraticCurveTo(-w*1.22,y0+t*.35,-w*.72,y0); c.quadraticCurveTo(w*.25,y0+(y1-y0)*.40,w*e,y1); c.lineTo(w*(e-.16),y1+t*.88); c.quadraticCurveTo(w*.25,y0+(y1-y0)*.44+t*1.02,-w*.66,y0+t*1.02); c.quadraticCurveTo(-w*1.14,y0+t*1.15,-w*1.62,y0+t*1.9); c.closePath(); c.fillStyle=o.hair; c.fill(); c.lineWidth=3; c.lineJoin='round'; c.strokeStyle=N; c.stroke(); c.restore(); }
// Atlas : 8 visages (512 px), 11 numéros (rouge = chiffre, vert = contour), puis les visages à partir du 8
const AW=3072, AH=4096, VISAGES=[], casier=i=>i<24?[i%4,i<8?floor(i/4):floor(i/4)+1]:i<32?[4,i-24]:i<36?[i-32,7]:[5,i-36]; // 24 et suivants : la cinquième colonne, puis la rangée du bas, puis la sixième colonne (39 à 43 : le n° 4, elle est pleine)
function drawAtlas(c){
  c.clearRect(0,0,AW,AH); c.lineCap=c.lineJoin='round';
  // visage vu de face, 512 px = 32 cm ; l'œil est dessiné à gauche puis retourné
  const eye=(m,o)=>drawEye(c,256+m*-88,246,m,1.17,o), noter=(i,o)=>{ VISAGES[i]=o; };
  // le n° 10 : nez, moustache arquée, bouche dans sa fenêtre de peau. Bleu = barbe, vert = peau : le shader y remet les vraies teintes, ombre comprise
  const barbu=o=>{ const rn=mulberry(77), X=256, N='#0d090c';
    const cr=(P,pas)=>{ const Q=[]; for(let i=0;i<P.length-1;i++) for(let k=0;k<12;k++){ const t=k/12,a=P[max(0,i-1)],b=P[i],d=P[i+1],e=P[min(P.length-1,i+2)]; Q.push([0,1].map(n=>.5*(2*b[n]+(d[n]-a[n])*t+(2*a[n]-5*b[n]+4*d[n]-e[n])*t*t+(3*b[n]-a[n]-3*d[n]+e[n])*t*t*t))); } Q.push(P.at(-1)); const o_=[Q[0]]; let r=0, lim=pas; for(let i=1;i<Q.length;i++){ r+=hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]); if(r>=lim||i===Q.length-1){ o_.push(Q[i]); r=0; lim=pas*(.45+1.3*rn()); } } return o_; };
    const poils=(P,am,pas=9,pen=.5)=>{ const Q=cr(P,pas), o_=[Q[0]]; for(let i=1;i<Q.length;i++){ const [x0,y0]=Q[i-1],[x1,y1]=Q[i],l=hypot(x1-x0,y1-y0)||1,h=am*(.2+1.25*rn()*rn()+.35*min(1.4,l/pas)); o_.push([lerp(x0,x1,pen)+(y1-y0)/l*h,lerp(y0,y1,pen)-(x1-x0)/l*h],[x1,y1]); } return o_; };
    const mir=P=>P.map(([x,y])=>[-x,y]).reverse(), tr=P=>P.forEach(([x,y],i)=>i?c.lineTo(X+x,y):c.moveTo(X+x,y));
    const b=o.bas||0, G=[[-262,286],[-246,297],[-222,309],[-200,324],[-180,345],[-164,369],[-152,391]], M=[[-152,391],[-143,374],[-133,357],[-114,343],[-88,334],[-56,330],[-26,333],[0,341]];
    const haut=[...poils(G,9,15,-.25),...poils(M,4.5,15,1.1),...poils(mir(M),4.5,15,-.1),...poils(mir(G),9,15,1.25)];
    c.fillStyle='#00f'; c.beginPath(); tr(haut); c.lineTo(X+270,520); c.lineTo(X-270,520); c.fill(); c.strokeStyle=N; c.lineWidth=4.4; c.lineJoin='miter'; c.miterLimit=3; c.beginPath(); tr(haut); c.stroke();
    // fenêtre autour de la bouche, puis la mouche sous la lèvre
    const F=[...poils([[-108,360],[-72,356],[-34,353],[0,347],[34,352],[72,353],[110,354]],-4.5,15,.8),...poils([[110,354],[117,374],[115,396+b*.4],[104,417+b*.6],[88,434+b*.6],[74,442+b*.6]],-7,14,1.15),...cr([[74,442+b*.6],[60,432+b*.8],[50,420+b],[44,411+b]],6),...cr([[-44,411+b],[-50,420+b],[-60,432+b*.8],[-74,442+b*.6]],6),...poils([[-74,442+b*.6],[-88,434+b*.6],[-104,417+b*.6],[-115,398+b*.4],[-117,378],[-108,360]],-7,14,-.15)];
    if(o.mouth==='clos') for(const p of F) if(p[1]>352){ p[0]*=.80; p[1]=352+(p[1]-352)*.70; } // lèvres fermées : la fenêtre de peau se resserre
    c.fillStyle='#0f0'; c.beginPath(); tr(F); c.closePath(); c.fill(); c.strokeStyle=N; c.lineWidth=4; c.stroke(); c.lineJoin='round';
    const br=(P,w,col=N,a=.08,z=.05)=>brush(c,P.map(([x,y])=>[X+x,y]),w,col,a,z);
    if(o.mouth==='clos'){ br([[-66,373],[-12,386],[62,371]],8.5,N,.16,.14); br([[-30,398],[0,404],[30,397]],7,'#00a000',.1,.1); br([[-72,366],[-66,374],[-63,383]],6,N,.1,.1); br([[69,363],[63,372],[61,381]],6,N,.1,.1); } else {
    br([[-62,408+b],[-52,418+b],[-40,414+b]],8,'#00a000',.1,.2); br([[62,408+b],[52,418+b],[40,414+b]],8,'#00a000',.1,.2); br([[-60,407+b],[0,413+b],[60,406+b]],6.5,N,.1,.1); }
    for(const [x,y,l,q] of [[-196,372,34,14],[-168,420,30,16],[-138,398,26,8],[136,400,28,-8],[170,414,32,-16],[200,366,34,-14],[-24,436,18,3],[14,440,16,-2]]) br([[x,y+b*.3],[x+q*.3,y+l*.5],[x+q,y+l]],5,'#000058',.05,.05);
    const bo=(f,L)=>{ c.beginPath(); c.moveTo(X+L[0][0],L[0][1]); for(let i=1;i<L.length;i+=3) c.bezierCurveTo(X+L[i][0],L[i][1],X+L[i+1][0],L[i+1][1],X+L[i+2][0],L[i+2][1]); c.closePath(); if(f){ c.fillStyle=f; c.fill(); } }, trait=(w=5.4)=>{ c.strokeStyle=N; c.lineWidth=w; c.lineJoin='round'; c.stroke(); }, D_='#fcfcf8';
    if(o.mouth==='clos'); else if(o.mouth==='rire'||o.mouth==='cri'){ const L=o.mouth==='rire'?[[-92,368],[-50,376],[34,376],[88,360],[84,398],[52,427],[2,428],[-48,428],[-82,402],[-92,368]]:[[-74,370],[-40,361],[34,360],[74,367],[82,404],[52,440],[2,440],[-50,440],[-82,406],[-74,370]];
      bo('#7a1424',L); c.save(); c.clip(); c.fillStyle='#e8808c'; c.beginPath(); c.ellipse(X+2,o.mouth==='rire'?436:450,42,24,0,0,7); c.fill(); c.fillStyle=D_; c.beginPath(); c.moveTo(X-110,350); c.lineTo(X+110,350); c.lineTo(X+92,376); c.quadraticCurveTo(X,o.mouth==='rire'?404:392,X-94,382); c.fill(); c.strokeStyle=N; c.lineWidth=2.6; c.stroke(); c.restore(); bo(0,L); trait(); }
    else { const s_=o.mouth==='serre', L=s_?[[-86,388],[-66,366],[-26,364],[2,366],[34,364],[70,360],[86,376],[80,398],[40,404],[0,403],[-40,404],[-76,408],[-86,388]]:[[-94,370],[-48,377],[30,377],[88,361],[76,391],[42,405],[0,405],[-44,405],[-78,394],[-94,370]];
      bo(D_,L); c.save(); c.clip(); if(s_){ br([[-88,389],[0,383],[88,379]],4.5,N,.3,.3); for(const [x,a,z] of [[-54,366,402],[-24,366,400],[8,366,400],[38,364,398],[64,364,394]]) br([[x,a],[x+1,(a+z)/2],[x,z]],3.6,N,.3,.3); } else { br([[-82,384],[-62,388],[-40,388]],4.2,N,.3,.05); br([[34,386],[56,384],[76,377]],4.2,N,.05,.3); br([[-90,372],[-70,392],[-36,402]],7,'#cfcfcb',.1,.1); } c.restore(); bo(0,L); trait(); }
    if(o.mouth!=='cri'&&o.mouth!=='clos'){ br([[-103,361],[-95,368],[-84,377]],9,N,.1,.1); br([[97,352],[89,361],[80,373]],8,N,.1,.1); }
    // nez : l'arête d'un côté, puis le dessous, les narines et un éclat
    c.fillStyle='#8a3a2055'; c.beginPath(); c.moveTo(X+12,232); c.lineTo(X+19,284); c.quadraticCurveTo(X+34,276,X+31,252); c.quadraticCurveTo(X+30,238,X+22,230); c.fill(); br([[11,232],[17,258],[19,286]],4.6,'#3a1810',.05,.5);
    c.fillStyle='#a03c2466'; c.beginPath(); c.moveTo(X-42,302); c.quadraticCurveTo(X-54,314,X-40,326); c.lineTo(X-4,331); c.quadraticCurveTo(X-22,318,X-42,302); c.fill(); c.beginPath(); c.moveTo(X+25,298); c.quadraticCurveTo(X+42,308,X+32,321); c.lineTo(X+6,331); c.quadraticCurveTo(X+30,316,X+25,298); c.fill();
    br([[-39,316],[-26,311],[-11,321]],5.6,'#1c0c0c',.1,.15); br([[24,292],[36,312],[20,324],[-4,331]],8,'#1c0c0c',.12,.2); br([[-3,281],[-4,290],[-2,300]],7,'#ffe9cf',.4,.4); };
  // visages jeunes dessinés à la main (n° 7 et n° 9) : nez à une arête, bouche fine, barbe de trois jours en petits traits
  const jeune=o=>{ const rn=mulberry(31), X=256, N='#0d090c', D_='#fcfcf8', br=(P,w,col=N,a=.08,z=.05)=>brush(c,P.map(([x,y])=>[X+x,y]),w,col,a,z);
    const bo=(f,L)=>{ c.beginPath(); c.moveTo(X+L[0][0],L[0][1]); for(let i=1;i<L.length;i+=3) c.bezierCurveTo(X+L[i][0],L[i][1],X+L[i+1][0],L[i+1][1],X+L[i+2][0],L[i+2][1]); c.closePath(); if(f){ c.fillStyle=f; c.fill(); } }, trait=(w=5.2)=>{ c.strokeStyle=N; c.lineWidth=w; c.lineJoin='round'; c.stroke(); };
    if(o.ombre){ const J=[[0,430],[60,427],[100,416],[140,396],[180,370],[215,342],[250,296]], bas=o.bas||0, jl=a=>{ let i=0; while(i<J.length-2&&a>J[i+1][0]) i++; return lerp(J[i][1],J[i+1][1],clamp((a-J[i][0])/(J[i+1][0]-J[i][0]))); }, T=[];
      for(let y=342;y<510;y+=10.5) for(let x=-250;x<=250;x+=10.5){ const u=x+(rn()-.5)*8, v=y+(rn()-.5)*8, a=abs(u); if(v>jl(a)+bas*.5||(v<358&&v>343+a*.06&&a>7&&a<92)||(a>76+(v-350)*.02&&a<100-(v-350)*.05&&v>=350)) T.push([u,v,a]); }
      c.fillStyle='#4a2a1a'; c.globalAlpha=.075; for(const [u,v] of T){ c.beginPath(); c.ellipse(X+u,v+4,11,12,0,0,7); c.fill(); } c.globalAlpha=1;
      for(const [u,v,a] of T){ const l=8+rn()*6, d=v<358&&a<92?sign(u)*l*.35:-sign(u)*l*.18*min(1,a/80); br([[u,v],[u+d*.4,v+l*.5],[u+d,v+l]],3.5,'#26150d',.3,.1); } }
    if(o.eclat){ br([[-96,305],[-74,312],[-52,309]],8,'#ffecdccc',.1,.1); br([[90,300],[108,304],[126,297]],8,'#ffecdccc',.1,.1); }
    const M=o.mouth;
    if(M==='calme'){ br([[-58,380],[-8,394],[55,381]],8,N,.16,.14); br([[49,373],[58,379],[55,389]],5); br([[-64,375],[-58,381],[-56,388]],4.4); br([[-22,414],[2,423],[26,413]],8.5,'#4a2216',.1,.1); }
    else if(M==='franc'){ const L=[[-60,373],[-30,380],[22,381],[62,365],[58,391],[32,405],[2,405],[-28,405],[-52,394],[-60,373]]; bo(D_,L); c.save(); c.clip(); br([[-54,378],[-34,396],[0,403]],6,'#cfcfcb',.1,.1); c.restore(); bo(0,L); trait(); br([[-69,363],[-61,372],[-56,383]],7.5,N,.1,.1); br([[67,356],[62,365],[55,375]],6.5,N,.1,.1); c.fillStyle='#b8563a55'; c.beginPath(); c.ellipse(X+4,421,24,7,0,0,7); c.fill(); br([[-20,424],[5,431],[30,423]],6,'#2a120c',.1,.1); }
    else if(M==='serre'){ const L=[[-62,388],[-46,366],[-18,365],[4,367],[28,365],[50,362],[64,378],[58,398],[30,403],[2,402],[-26,403],[-54,406],[-62,388]]; bo(D_,L); c.save(); c.clip(); br([[-64,387],[0,383],[66,380]],4.5,N,.3,.3); for(const x of [-38,-14,10,34]) br([[x,364],[x+1,383],[x,404]],3.4,N,.3,.3); c.restore(); bo(0,L); trait(); br([[-20,422],[3,428],[26,421]],5.5,'#4a2216',.1,.1); }
    else { const L=M==='rire'?[[-68,366],[-34,376],[28,376],[70,358],[67,396],[42,426],[2,427],[-38,427],[-62,400],[-68,366]]:[[-60,370],[-32,360],[30,359],[62,367],[70,404],[44,440],[2,440],[-42,440],[-68,406],[-60,370]]; bo('#7a1424',L); c.save(); c.clip(); c.fillStyle='#e8808c'; c.beginPath(); c.ellipse(X+2,M==='rire'?436:450,34,23,0,0,7); c.fill(); c.fillStyle=D_; c.beginPath(); c.moveTo(X-90,345); c.lineTo(X+90,345); c.lineTo(X+76,374); c.quadraticCurveTo(X,M==='rire'?400:389,X-76,380); c.fill(); c.strokeStyle=N; c.lineWidth=2.6; c.stroke(); c.restore(); bo(0,L); trait(); if(M==='rire'){ br([[-77,358],[-69,366],[-65,377]],7,N,.1,.1); br([[76,349],[70,358],[64,368]],6.5,N,.1,.1); } br([[-18,M==='rire'?442:455],[3,M==='rire'?447:460],[24,M==='rire'?441:454]],5,'#4a2216',.1,.1); }
    c.fillStyle='#a8492c70'; c.beginPath(); c.moveTo(X-6,322); c.quadraticCurveTo(X+16,317,X+37,309); c.quadraticCurveTo(X+38,326,X+25,334); c.quadraticCurveTo(X+8,337,X-6,330); c.fill();
    br([[26,238],[23,262],[31,284]],4.8,'#2a120c',.05,.45); br([[31,283],[46,300],[36,317]],5.6,'#2a120c',.4,.3); br([[37,314],[29,335],[0,331]],7.2,'#1c0c0c',.3,.1); br([[4,294],[5,303],[8,312]],6.5,'#ffe9cf',.3,.3); };
  // visages à partir du 24 : un trait de pinceau et une forme fermée, centrés sur le visage
  const br=(P,w,col='#0d090c',a=.08,z=.05)=>brush(c,P.map(([x,y])=>[256+x,y]),w,col,a,z), forme=(L,f,w=5,s='#0d090c')=>{ c.beginPath(); c.moveTo(256+L[0][0],L[0][1]); for(let i=1;i<L.length;i+=3) c.bezierCurveTo(256+L[i][0],L[i][1],256+L[i+1][0],L[i+1][1],256+L[i+2][0],L[i+2][1]); c.closePath(); if(f){ c.fillStyle=f; c.fill(); } if(w){ c.strokeStyle=s; c.lineWidth=w; c.lineJoin='round'; c.stroke(); } };
  // une bouche : contour L ; dents seules (haut, bas), ou ouverte sur la langue
  const bouche=(L,{dents,langue,grille,ombre})=>{ forme(L,langue?'#7a1424':'#fcfcf8',0); c.save(); c.clip(); if(langue){ c.fillStyle='#e8808c'; c.beginPath(); c.ellipse(258,langue[0],langue[1],langue[2],0,0,7); c.fill(); c.fillStyle='#fcfcf8'; c.beginPath(); c.moveTo(136,340); c.lineTo(376,340); c.lineTo(346,dents[0]); c.quadraticCurveTo(256,dents[1],166,dents[2]); c.fill(); c.strokeStyle='#0d090c'; c.lineWidth=2.6; c.stroke(); }
    if(grille){ br([[-90,388],[0,384],[90,380]],4.5,'#0d090c',.3,.3); for(const x of grille) br([[x,360],[x+1,384],[x,410]],3.4,'#0d090c',.3,.3); } if(ombre) br(ombre,6,'#cfcfcb',.1,.1); c.restore(); forme(L,0); };
  // bord en petits poils : la ligne avance par touches inégales
  const duvet=(P,am,rn,pas=8)=>{ const Q=[P[0]]; for(let i=1;i<P.length;i++){ const [x0,y0]=P[i-1],[x1,y1]=P[i],l=hypot(x1-x0,y1-y0)||1,n=max(1,Math.round(l/pas)); for(let k=1;k<=n;k++){ const t=(k-.45)/n,u=k/n,h=am*(.3+1.1*rn()); if(l>pas) Q.push([lerp(x0,x1,t)+(y1-y0)/l*h,lerp(y0,y1,t)-(x1-x0)/l*h]); Q.push([lerp(x0,x1,u),lerp(y0,y1,u)]); } } return Q; };
  const lisse=(P,k=5)=>{ const Q=[]; for(let i=0;i<P.length-1;i++) for(let j=0;j<k;j++){ const t=j/k,a=P[max(0,i-1)],b=P[i],d=P[i+1],e=P[min(P.length-1,i+2)]; Q.push([0,1].map(n=>.5*(2*b[n]+(d[n]-a[n])*t+(2*a[n]-5*b[n]+4*d[n]-e[n])*t*t+(3*b[n]-a[n]-3*d[n]+e[n])*t*t*t))); } Q.push(P.at(-1)); return Q; };
  const tache=(Q,f,w=4)=>{ c.beginPath(); Q.forEach(([x,y],i)=>i?c.lineTo(256+x,y):c.moveTo(256+x,y)); c.closePath(); c.fillStyle=f; c.fill(); if(w){ c.strokeStyle='#0d090c'; c.lineWidth=w; c.lineJoin='round'; c.stroke(); } };
  // n° 5 : grand front, moustache dont les bouts descendent, mouche sous la lèvre, sourire bouche fermée ; le collier de barbe est peint par le shader (uQui 2), il va jusqu'aux oreilles
  const bouc=o=>{ const rn=mulberry(55), P_='#7a4024', F_='#4f372b', b=o.bas||0, M=o.mouth; c.save(); c.translate(256,0); c.scale(1.11,1); c.translate(-256,0); const mi=P=>P.map(([x,y])=>[-x,y]).reverse();
    br([[-70,120],[-8,110],[62,121]],4,P_,.05,.05); br([[-34,96],[12,90],[54,97]],3.6,P_,.05,.05);
    br([[-60,318],[-96,338],[-110,368]],4.2,P_,.1,.05); br([[62,314],[97,333],[111,363]],4.2,P_,.1,.05);
    // moustache : deux moitiés, la peau reste visible sous le nez
    const m=[[7,347],[22,339],[47,338],[70,344],[87,353],[96,366]], n=[[90,371],[80,363],[66,357],[44,354],[22,354],[8,352]];
    for(const q of [1,-1]){ const T=[...duvet(lisse(m,3),2.6,rn,10),...duvet(lisse(n,3),1.4,rn,9)]; tache(T.map(([x,y])=>[x*q,y]),F_,1.6); }
    const L=414+b, H=[[-32,L+3],[-14,L+6],[0,L+7],[14,L+6],[33,L+2]], e=M==='cri'?.55:1, B=[[21,L+6+9*e],[10,L+6+17*e],[0,L+6+14*e],[-11,L+6+18*e],[-21,L+6+8*e]]; tache([...lisse(H,3),...duvet(lisse(B,2),1.6,rn,7)].map(([x,y])=>[x*.6,y]),'#46322a48',0);
    br([[104,326],[124,352],[126,388]],3.4,P_,.05,.05); br([[-104,331],[-123,356],[-124,390]],3.4,P_,.05,.05); // joues creusées
    if(M==='doux'||M==='clos'){ const w=M==='doux'?1:.90, y=M==='doux'?0:2; c.fillStyle='#9c4a3cc0'; c.beginPath(); c.moveTo(256-66*w,372+y); c.quadraticCurveTo(238,362+y,257,367+y); c.quadraticCurveTo(278,361+y,256+70*w,366+y); c.quadraticCurveTo(258,402+y,256-66*w,372+y); c.fill(); // lèvres pleines, à peine rosées
      c.fillStyle='#b85f4fc0'; c.beginPath(); c.moveTo(256-54*w,379+y); c.quadraticCurveTo(258,398+y,256+58*w,375+y); c.quadraticCurveTo(292,409+y,258,411+y); c.quadraticCurveTo(222,410+y,256-54*w,379+y); c.fill();
      br([[-78*w,369+y],[-8,399+y],[87*w,350+y]],8.4,'#0d090c',.18,.16); br([[82*w,340+y],[91*w,349+y],[92*w,361+y]],5.6,'#0d090c',.2,.1); br([[-82*w,361+y],[-82*w,369+y],[-76*w,377+y]],4.8,'#0d090c',.2,.1); } // sourire en coin
    else if(M==='franc'){ bouche([[-74,369],[-36,379],[30,380],[76,363],[70,391],[38,407],[2,407],[-34,407],[-64,395],[-74,369]],{ombre:[[-68,375],[-46,395],[-6,404]]}); br([[80,356],[76,364],[70,374]],6,'#0d090c',.1,.1); br([[-79,362],[-74,370],[-69,381]],6,'#0d090c',.1,.1); }
    else if(M==='serre') bouche([[-72,387],[-54,365],[-20,364],[4,366],[32,364],[58,361],[74,377],[68,397],[34,402],[2,401],[-30,402],[-62,406],[-72,387]],{grille:[-44,-16,12,40]});
    else if(M==='rire') bouche([[-80,366],[-40,376],[34,376],[82,358],[78,397],[48,424],[2,425],[-44,425],[-74,401],[-80,366]],{dents:[376,402,382],langue:[436,38,22]});
    else bouche([[-66,369],[-36,361],[32,360],[68,366],[76,402],[48,436],[2,436],[-46,436],[-74,404],[-66,369]],{dents:[376,391,382],langue:[447,38,24]});
    // nez large : une arête, deux ailes, deux narines
    c.fillStyle='#4a200e70'; c.beginPath(); c.moveTo(268,234); c.quadraticCurveTo(268,268,280,292); c.quadraticCurveTo(294,284,291,260); c.quadraticCurveTo(288,242,278,230); c.fill(); c.beginPath(); c.moveTo(214,316); c.quadraticCurveTo(256,321,304,310); c.quadraticCurveTo(298,327,278,331); c.lineTo(238,331); c.quadraticCurveTo(220,329,214,316); c.fill();
    br([[14,238],[16,262],[25,287]],4.6,P_,.05,.45); br([[28,285],[52,296],[43,318]],6,'#240d05',.4,.3); br([[-31,290],[-50,303],[-37,320]],5.2,'#240d05',.2,.4); br([[43,316],[26,323],[19,331]],6.6,'#140705',.3,.2); br([[-37,318],[-20,322],[-14,330]],6,'#140705',.3,.2); c.restore(); };
  // n° 6 : nez fin, lèvres à peine teintées, plis du sourire, grain de beauté près du menton
  const elle=o=>{ const M=o.mouth, P_='#7a3a22', b=o.bas||0; c.fillStyle='#a8492c58'; c.beginPath(); c.moveTo(254,322); c.quadraticCurveTo(272,319,288,310); c.quadraticCurveTo(290,322,280,328); c.quadraticCurveTo(266,331,254,327); c.fill();
    br([[21,248],[19,268],[26,288]],4,P_,.05,.4); br([[26,287],[37,299],[29,312]],4.8,P_,.4,.3); br([[30,310],[23,327],[0,325]],6,'#3a140c',.3,.1); br([[4,296],[5,303],[8,310]],5.5,'#ffe9cf',.3,.3);
    const sous=(Y,l=24)=>{ c.fillStyle='#b8503a66'; c.beginPath(); c.moveTo(259-l*1.25,Y-7); c.quadraticCurveTo(259,Y+1,259+l*1.25,Y-8); c.quadraticCurveTo(259+l*.7,Y+6,259,Y+6); c.quadraticCurveTo(259-l*.7,Y+6,259-l*1.25,Y-7); c.fill(); br([[2-l*.8,Y+8],[3,Y+12],[4+l*.8,Y+7]],5,P_,.1,.1); };
    const haut=(x0,y0,x1,y1,Y)=>{ c.fillStyle='#b8503a66'; c.beginPath(); c.moveTo(256+x0,y0); c.quadraticCurveTo(236,Y-7,257,Y-3); c.quadraticCurveTo(280,Y-8,256+x1,y1); c.quadraticCurveTo(258,Y+16,256+x0,y0); c.fill(); }; // lèvre du haut
    if(M==='clos'){ haut(-50,381,56,379,378); sous(405,22); br([[-54,380],[-2,394],[58,378]],7,'#0d090c',.16,.14); br([[56,371],[62,377],[61,386]],4.6); br([[-60,374],[-55,381],[-54,388]],4.2); }
    else if(M==='franc'){ haut(-58,370,62,364,374); sous(417); bouche([[-62,369],[-30,380],[24,381],[66,362],[61,393],[35,409],[2,409],[-29,409],[-54,396],[-62,369]],{ombre:[[-56,376],[-37,397],[0,406]]}); br([[-72,360],[-63,369],[-60,380]],6.4,'#0d090c',.1,.1); br([[73,353],[66,362],[59,373]],6,'#0d090c',.1,.1); br([[84,352],[91,366],[85,381]],3.8,P_,.1,.05); br([[-84,360],[-89,372],[-83,385]],3.8,P_,.1,.05); }
    else if(M==='serre'){ sous(413,20); bouche([[-60,388],[-44,367],[-18,366],[4,368],[28,366],[48,363],[62,378],[56,398],[30,403],[2,402],[-26,403],[-52,406],[-60,388]],{grille:[-36,-12,12,36]}); }
    else if(M==='rire'){ haut(-66,366,70,358,369); sous(435,20); bouche([[-70,364],[-34,375],[28,375],[74,355],[71,395],[43,426],[2,427],[-39,427],[-64,399],[-70,364]],{dents:[374,400,380],langue:[437,35,23]}); br([[-79,356],[-71,364],[-67,375]],6.4,'#0d090c',.1,.1); br([[80,346],[74,355],[68,365]],6,'#0d090c',.1,.1); br([[92,344],[100,360],[94,378]],4,P_,.1,.05); br([[-92,353],[-98,368],[-91,384]],4,P_,.1,.05); }
    else { haut(-54,370,56,367,358); sous(449,19); bouche([[-58,370],[-32,360],[30,359],[60,367],[68,404],[44,440],[2,440],[-42,440],[-66,406],[-58,370]],{dents:[374,389,380],langue:[450,34,23]}); }
    c.fillStyle='#3a1a10'; c.beginPath(); c.ellipse(256+60,432+b,4.8,5,0,0,7); c.fill(); };
  // n° 3 : un visage d'adolescent, nez rond, lèvres pleines, sourire en coin, pas une ride. Ses lunettes sont en volume (bodyOf)
  const ado=o=>{ const M=o.mouth, P_='#7a3d20', L_='#b4553c70', b=o.bas||0;
    c.fillStyle='#9a482838'; c.beginPath(); c.moveTo(266,262); c.quadraticCurveTo(268,284,282,300); c.quadraticCurveTo(292,290,286,272); c.fill(); br([[17,262],[19,274],[25,287]],4.2,P_,.05,.5);
    c.fillStyle='#9a482850'; c.beginPath(); c.moveTo(232,318); c.quadraticCurveTo(258,324,290,311); c.quadraticCurveTo(292,325,278,330); c.quadraticCurveTo(258,335,238,330); c.quadraticCurveTo(230,325,232,318); c.fill();
    br([[25,286],[41,297],[33,314]],5.2,P_,.35,.3); br([[33,312],[24,326],[7,328]],6.4,'#33140b',.3,.1); br([[-23,318],[-15,324],[-8,327]],4.6,'#33140b',.15,.15); br([[3,293],[5,303],[9,311]],7,'#ffe3c0',.35,.3);
    const sous=(Y,l=23)=>{ c.fillStyle=L_; c.beginPath(); c.moveTo(259-l*1.3,Y-8); c.quadraticCurveTo(259,Y+1,259+l*1.3,Y-9); c.quadraticCurveTo(259+l*.75,Y+8,259,Y+8); c.quadraticCurveTo(259-l*.75,Y+8,259-l*1.3,Y-8); c.fill(); br([[2-l*.75,Y+10],[3,Y+14],[4+l*.75,Y+9]],5,P_,.1,.1); };
    const haut=(x0,y0,x1,y1,Y)=>{ c.fillStyle=L_; c.beginPath(); c.moveTo(256+x0,y0); c.quadraticCurveTo(234,Y-9,257,Y-4); c.quadraticCurveTo(282,Y-10,256+x1,y1); c.quadraticCurveTo(258,Y+16,256+x0,y0); c.fill(); };
    if(M==='doux'){ haut(-54,378,62,370,378); sous(407,23); br([[-57,377],[-6,394],[64,370]],7.6,'#0d090c',.16,.14); br([[61,361],[69,368],[67,380]],5.2,'#0d090c',.2,.1); br([[-63,371],[-57,378],[-57,386]],4.4,'#0d090c',.2,.1); } // lèvres closes, un coin plus haut que l'autre
    else if(M==='clos'){ haut(-46,382,52,380,379); sous(406,21); br([[-49,381],[2,391],[54,379]],7,'#0d090c',.16,.14); }
    else if(M==='serre'){ sous(414,20); bouche([[-60,388],[-44,367],[-18,366],[4,368],[28,366],[48,363],[62,378],[56,398],[30,403],[2,402],[-26,403],[-52,406],[-60,388]],{grille:[-36,-12,12,36]}); }
    else if(M==='rire'){ haut(-70,365,74,356,368); sous(434,21); bouche([[-74,363],[-36,375],[30,375],[78,354],[75,395],[45,425],[2,426],[-41,426],[-68,399],[-74,363]],{dents:[375,402,381],langue:[436,36,23]}); br([[-83,355],[-75,363],[-70,375]],6.4,'#0d090c',.1,.1); br([[84,345],[78,354],[71,365]],6,'#0d090c',.1,.1); }
    else { haut(-54,370,56,367,358); sous(449,19); bouche([[-58,370],[-32,360],[30,359],[60,367],[68,404],[44,440],[2,440],[-42,440],[-66,406],[-58,370]],{dents:[374,389,380],langue:[450,34,23]}); } };
  // n° 4 : nez droit et long, lèvres claires dans une barbe courte. La barbe et la moustache sont peintes par le shader (uQui 3)
  const court=o=>{ const M=o.mouth, P_='#7a3d22';
    c.fillStyle='#8a3f2452'; c.beginPath(); c.moveTo(267,226); c.quadraticCurveTo(268,266,280,296); c.quadraticCurveTo(293,288,289,262); c.quadraticCurveTo(286,240,277,224); c.fill(); br([[13,226],[17,256],[24,290]],4.6,P_,.05,.45);
    c.fillStyle='#a03c2458'; c.beginPath(); c.moveTo(228,316); c.quadraticCurveTo(256,322,290,311); c.quadraticCurveTo(291,325,277,331); c.lineTo(242,331); c.quadraticCurveTo(230,327,228,316); c.fill();
    br([[25,288],[43,300],[34,316]],5.6,'#3a160c',.35,.3); br([[35,314],[25,328],[8,331]],6.6,'#1c0c0c',.3,.1); br([[-27,300],[-35,312],[-25,322]],4.4,'#3a160c',.2,.3); br([[-26,320],[-16,327],[-7,330]],5,'#1c0c0c',.15,.15); br([[3,290],[4,302],[7,312]],7,'#ffe9cf',.35,.3);
    const levres=(x0,y0,x1,y1,Y,B,bl=1)=>{ c.fillStyle='#ad5f4cd8'; c.beginPath(); c.moveTo(256+x0,y0); c.quadraticCurveTo(236,Y-9,257,Y-4); c.quadraticCurveTo(280,Y-10,256+x1,y1); c.quadraticCurveTo(258,Y+18,256+x0,y0); c.fill(); if(bl){ c.fillStyle='#c98270d8'; c.beginPath(); c.moveTo(256+x0*.86,y0+4); c.quadraticCurveTo(258,Y+22,256+x1*.86,y1+4); c.quadraticCurveTo(256+x1*.55,B,258,B); c.quadraticCurveTo(256+x0*.55,B,256+x0*.86,y0+4); c.fill(); } };
    const sous=(Y,l)=>{ c.fillStyle='#c98270c0'; c.beginPath(); c.moveTo(258-l*1.3,Y-8); c.quadraticCurveTo(258,Y,258+l*1.3,Y-9); c.quadraticCurveTo(258+l*.7,Y+7,258,Y+7); c.quadraticCurveTo(258-l*.7,Y+7,258-l*1.3,Y-8); c.fill(); };
    if(M==='doux'){ levres(-60,379,64,372,376,406); br([[-63,378],[-6,396],[68,369]],7.8,'#0d090c',.16,.14); br([[64,361],[72,368],[71,379]],5,'#0d090c',.2,.1); br([[-68,371],[-63,378],[-60,386]],4.6,'#0d090c',.2,.1); } // un début de sourire
    else if(M==='clos'){ levres(-50,382,54,380,378,405); br([[-53,381],[2,391],[57,379]],7.2,'#0d090c',.16,.14); }
    else if(M==='serre'){ bouche([[-64,388],[-48,366],[-18,365],[4,367],[28,365],[52,362],[68,378],[62,398],[32,403],[2,402],[-28,403],[-56,406],[-64,388]],{grille:[-40,-14,12,38]}); sous(414,24); }
    else if(M==='rire'){ bouche([[-78,364],[-38,376],[34,376],[82,356],[78,397],[47,426],[2,427],[-43,427],[-72,400],[-78,364]],{dents:[376,403,382],langue:[437,37,23]}); sous(437,26); br([[-86,356],[-79,364],[-74,375]],6,'#0d090c',.1,.1); br([[88,347],[82,356],[75,366]],6,'#0d090c',.1,.1); }
    else { bouche([[-62,370],[-34,361],[31,360],[64,367],[73,404],[46,438],[2,438],[-44,438],[-70,406],[-62,370]],{dents:[375,390,381],langue:[449,36,24]}); sous(449,22); } };
  const face=(i,o)=>{ if(!o.levres) noter(i,o); // levres : ce visage ne prête que sa bouche
    c.save(); c.translate(casier(i)[0]*512,casier(i)[1]*512); c.beginPath(); c.rect(0,0,512,512); c.clip(); eye(1,o); if(o.clos){ brush(c,[[300,262],[346,236],[392,240]],12,'#0b0a12',.4,.3); brush(c,[[304,262],[340,262],[382,274]],8,'#0b0a12',.4,.1); brush(c,[[286,222],[330,196],[404,190]],o.brow,o.hair,.7,.2); } else eye(-1,o);
    if(o.barbe) barbu(o); else if(o.jeune) jeune(o); else if(o.bouc) bouc(o); else if(o.elle) elle(o); else if(o.ado) ado(o); else if(o.court) court(o); else { c.fillStyle='#8a3f2466'; c.beginPath(); c.moveTo(263,262); c.lineTo(284,322); c.lineTo(254,333); c.lineTo(262,312); c.fill(); brush(c,[[264,248],[270,286],[284,320]],4,'#5a2a18',.02,.7); brush(c,[[284,317],[279,331],[252,331]],6,'#5a2a18',.6,.1); // arête et ombre du nez
    const M=o.mouth; if(M==='cri'){ c.fillStyle='#7d1626'; c.beginPath(); c.moveTo(196,364); c.quadraticCurveTo(256,350,316,364); c.quadraticCurveTo(312,440,256,446); c.quadraticCurveTo(200,440,196,364); c.fill(); c.save(); c.clip(); c.fillStyle='#fff'; c.fillRect(190,350,132,27); c.fillStyle='#e8788a'; c.beginPath(); c.ellipse(256,446,38,28,0,0,7); c.fill(); c.restore(); c.strokeStyle='#0b0e1c'; c.lineWidth=5.5; c.beginPath(); c.moveTo(192,362); c.quadraticCurveTo(256,348,320,362); c.stroke(); c.lineWidth=4; c.beginPath(); c.moveTo(196,366); c.quadraticCurveTo(202,440,256,446); c.quadraticCurveTo(310,440,316,366); c.stroke(); }
    else if(M==='dents'){ c.fillStyle='#fff'; c.strokeStyle='#0b0e1c'; c.lineWidth=5; c.beginPath(); c.moveTo(206,386); c.quadraticCurveTo(256,366,308,382); c.quadraticCurveTo(306,410,256,410); c.quadraticCurveTo(210,412,206,386); c.fill(); c.stroke(); c.lineWidth=2.5; c.beginPath(); c.moveTo(210,395); c.lineTo(304,393); c.stroke(); }
    else if(M==='rire'){ const L=()=>{ c.beginPath(); c.moveTo(194,364); c.quadraticCurveTo(256,382,320,358); c.quadraticCurveTo(312,428,254,430); c.quadraticCurveTo(204,428,194,364); }; L(); c.fillStyle='#7d1626'; c.fill(); c.save(); c.clip(); c.fillStyle='#fff'; c.beginPath(); c.moveTo(190,350); c.lineTo(326,350); c.lineTo(322,384); c.quadraticCurveTo(256,406,194,388); c.fill(); c.fillStyle='#ee8c98'; c.beginPath(); c.ellipse(256,432,34,17,0,0,7); c.fill(); c.restore(); L(); c.strokeStyle='#0b0e1c'; c.lineWidth=6.5; c.stroke(); brush(c,[[184,358],[194,366],[196,378]],6); brush(c,[[330,350],[320,360],[318,372]],6); }
    else if(M==='decide'){ brush(c,[[212,388],[254,396],[303,377]],9.5); brush(c,[[299,371],[306,377],[305,387]],4.5); brush(c,[[238,413],[256,416],[274,411]],3.6,'#8a4a2c'); }
    else if(M==='calme'){ brush(c,[[216,388],[256,390],[296,386]],8.5,'#0b0e1c',.2,.15); brush(c,[[240,411],[256,414],[272,410]],3.4,'#8a4a2c'); }
    else if(M==='serre'){ c.fillStyle='#fff'; c.strokeStyle='#0b0e1c'; c.lineWidth=5.5; c.lineJoin='round'; c.beginPath(); c.moveTo(204,398); c.quadraticCurveTo(216,366,262,366); c.quadraticCurveTo(306,366,314,390); c.quadraticCurveTo(300,412,256,408); c.quadraticCurveTo(222,406,204,398); c.fill(); c.stroke(); c.lineWidth=3; c.beginPath(); c.moveTo(212,390); c.lineTo(306,388); for(const x of [234,257,281]){ c.moveTo(x,370); c.lineTo(x,406); } c.stroke(); }
    else if(M==='fier'){ c.fillStyle='#fff'; c.strokeStyle='#0b0e1c'; c.lineWidth=5.5; c.lineJoin='round'; c.beginPath(); c.moveTo(204,380); c.quadraticCurveTo(256,389,312,370); c.quadraticCurveTo(303,404,258,407); c.quadraticCurveTo(216,406,204,380); c.fill(); c.stroke(); brush(c,[[306,362],[315,370],[313,381]],5); brush(c,[[236,420],[257,424],[278,418]],3.6,'#5a2a18'); }
    else if(M==='sourire') { brush(c,[[200,374],[250,408],[316,360]],10); brush(c,[[310,358],[318,364],[314,374]],4); brush(c,[[238,408],[256,413],[274,407]],3.4,'#8a4a2c'); }
    else { brush(c,[[210,392],[256,M==='ferme'?378:385],[303,392]],9.5,'#0b0e1c',.2,.2); brush(c,[[236,413],[256,417],[276,413]],3.6,'#8a4a2c'); } }
    if(o.pli){ brush(c,[[238,176],[246,196],[242,214]],4,'#5a2a18'); brush(c,[[274,176],[266,196],[270,214]],4,'#5a2a18'); }
    c.restore(); };
  // 0, 3, 8, 11 : en jeu, concentrés ; 4, 5, 7, 12 : les mêmes, heureux (accueil et fête) ; 1, 6, 13 : cri ; 10, 14 : fauché ; 2, 9 : adversaires. 11 à 14 : le n° 10
  const D={open:.80,iris:1,look:0,up:20,brow:23,hair:'#14131c',col:'#2f3b5c',col2:'#8792ac'}, BR={hair:'#4e2a12',col:'#2c5a40',col2:'#7c9c80'}, N8={col:'#4a2e1a',col2:'#a07a4a'}, N10={poche:1,barbe:1,hair:'#3a2519',col:'#3f281b',col2:'#5e3f2a',brow:29}, AD={open:.68,up:29,brow:27,iris:.90,col:'#3c261e',col2:'#94704a',pli:1};
  face(3,{...D,...BR,mouth:'ferme',up:17,open:.84,brow:21}); face(8,{...D,...N8,mouth:'fier',up:21,brow:25});
  face(5,{...D,...BR,mouth:'fier',open:.95,up:9,brow:19}); face(11,{...D,...N10,mouth:'fier',up:20,open:.80}); face(12,{...D,...N10,bas:16,mouth:'rire',up:9,open:.94,brow:24}); face(13,{...D,...N10,bas:26,mouth:'cri',up:24,open:.92,iris:.92,pli:1}); face(14,{...D,...N10,mouth:'serre',up:27,open:.62,iris:.9,pli:1,clos:1}); face(10,{...D,mouth:'serre',up:27,open:.62,iris:.9,pli:1,clos:1}); face(7,{...D,...N8,mouth:'rire',open:.95,up:11,brow:23});
  const N9={jeune:1,eclat:1,hair:'#0f0f16',col:'#3a2a21',col2:'#6d4f3b',brow:30}, N7={jeune:1,ombre:1,hair:'#47291a',col:'#462f1f',col2:'#7e5b3e',brow:23}; // 0, 4, 15, 20 : le n° 9 ; 16 à 19 : le n° 7
  face(0,{...D,...N9,mouth:'franc',up:23,open:.90}); face(4,{...D,...N9,mouth:'rire',up:11,open:.98,brow:26}); face(15,{...D,...N9,mouth:'cri',up:26,open:.94,iris:.94,pli:1});
  face(20,{...D,...N9,mouth:'serre',up:25,open:.62,iris:.9,pli:1,clos:1});
  face(16,{...D,...N7,mouth:'calme',up:9,open:.88}); face(17,{...D,...N7,mouth:'franc',up:6,open:.94,brow:21}); face(18,{...D,...N7,mouth:'cri',bas:20,up:21,open:.94,iris:.94,pli:1}); face(19,{...D,...N7,mouth:'serre',up:25,open:.62,iris:.9,pli:1,clos:1});
  face(1,{...D,mouth:'cri',open:.92,up:25,iris:.92,pli:1}); face(6,{...D,...BR,mouth:'cri',open:1,up:12,iris:.98});
  face(21,{...D,...N9,mouth:'calme',levres:1}); face(22,{...D,...N10,mouth:'clos',levres:1}); face(23,{...D,...N8,mouth:'sourire',levres:1}); // lèvres fermées, entre deux syllabes
  const N5={bouc:1,rides:'#8a4e2e',hair:'#231812',col:'#2b1a13',col2:'#5f3c28',brow:27,iris:.93,oeil:.93,amande:.76,monte:13}, N6={elle:1,cils:1,hair:'#1f1512',col:'#4a2918',col2:'#a86a3e',brow:21,iris:1.03}; // 24 à 28 : le n° 5 ; 29 à 33 : le n° 6 (visage, joie, cri, chute, lèvres fermées)
  face(24,{...D,...N5,mouth:'doux',up:3,open:.64}); face(25,{...D,...N5,mouth:'rire',bas:16,up:-3,open:.78,brow:25}); face(26,{...D,...N5,mouth:'cri',bas:27,up:23,open:.92,iris:.90,pli:1}); face(27,{...D,...N5,mouth:'serre',up:25,open:.62,iris:.88,pli:1,clos:1}); face(28,{...D,...N5,mouth:'clos',levres:1});
  face(29,{...D,...N6,mouth:'franc',up:17,open:.95}); face(30,{...D,...N6,mouth:'rire',up:6,open:1.02,brow:19}); face(31,{...D,...N6,mouth:'cri',bas:22,up:24,open:.98,iris:.96,pli:1}); face(32,{...D,...N6,mouth:'serre',up:25,open:.62,iris:.9,pli:1,clos:1}); face(33,{...D,...N6,mouth:'clos',levres:1});
  const N3={ado:1,hair:'#2a1910',col:'#3a2213',col2:'#7d5030',brow:26,iris:.95,nez:1.12}; // 34 à 38 : le n° 3 (visage, joie, cri, chute, lèvres fermées)
  face(34,{...D,...N3,mouth:'doux',up:11,open:.75}); face(35,{...D,...N3,mouth:'rire',up:8,open:.84,brow:24}); face(36,{...D,...N3,mouth:'cri',bas:22,up:22,open:.98,iris:.95,pli:1}); face(37,{...D,...N3,mouth:'serre',up:24,open:.62,iris:.9,pli:1,clos:1}); face(38,{...D,...N3,mouth:'clos',levres:1});
  const N4={court:1,hair:'#4a3425',col:'#45443a',col2:'#8f8e72',brow:32,iris:.92,oeil:.90,amande:.84,nez:1.14,monte:3}; // 39 à 43 : le n° 4 (visage, joie, cri, chute, lèvres fermées)
  face(39,{...D,...N4,mouth:'doux',up:8,open:.70}); face(40,{...D,...N4,mouth:'rire',up:5,open:.80,brow:25}); face(41,{...D,...N4,mouth:'cri',up:23,open:.94,iris:.90,pli:1}); face(42,{...D,...N4,mouth:'serre',up:25,open:.62,iris:.88,pli:1,clos:1}); face(43,{...D,...N4,mouth:'clos',levres:1});
  face(2,{...D,...AD,mouth:'ferme'}); face(9,{...D,...AD,mouth:'dents',open:.72,up:27});
  c.textAlign='center'; c.textBaseline='alphabetic'; c.font='400 176px "Dela Gothic One","Arial Black",Impact,sans-serif';
  for(let n=1;n<=11;n++){ const x=((n-1)%8)*256+128,y=1024+floor((n-1)/8)*256; c.save(); c.translate(x,y+196); const w=c.measureText(n).width; c.scale(min(1.12,216/w),1.12); c.lineWidth=26; c.strokeStyle='#0f0'; c.strokeText(n,0,0); c.fillStyle='#ff0'; c.fillText(n,0,0); c.restore(); }
}
/* Le regard : bande de visage peinte, mêmes yeux que les joueurs */
// Bande des yeux : un regard, une coiffure et un signe par personnage
const REGARD={ 4:{hs:'epis',mark:'courte',arete:1,open:.78,iris:.96,amande:.92,brow:33,up:15,nez:1.55,hair:'#33231a',col:'#45443a',col2:'#94937a'}, 3:{hs:'frise',mark:'lunettes',arete:0,open:.94,brow:24,up:15,nez:1.35,hair:'#2a1910',col:'#3d2414',col2:'#8a5a34'}, 5:{hs:'degarni',mark:'plis',arete:1,open:.72,iris:.95,amande:.86,brow:31,up:7,hair:'#231812',col:'#2b1a13',col2:'#5f3c28',rides:'#8a4e2e'}, 6:{hs:'carre',mark:'pompon',arete:1,open:.94,iris:1.03,brow:26,up:24,hair:'#1f1512',col:'#4a2918',col2:'#a86a3e',cils:1}, 9:{hs:'raie',arete:1,open:.92,brow:33,up:24,hair:'#0f0f16',col:'#3a2a21',col2:'#6d4f3b'}, 8:{hs:'ras',open:.86,brow:34,up:22}, 10:{hs:'criniere',mark:'barbe',open:.80,brow:31,up:23}, 11:{hs:'vent',mark:'rousseur',open:.84,brow:26,up:23}, 7:{hs:'boucle',mark:'poils',arete:1,open:.86,brow:25,up:17,hair:'#47291a',col:'#462f1f',col2:'#7e5b3e'},
  a0:{hs:'bol',mark:'traits',mc:'#1f7a3f',open:.72,brow:28}, a1:{hs:'ras',mark:'pansement',open:.58,brow:42,up:24}, a2:{hs:'pics',mark:'bandeau',mc:'#c9241f',open:.68,brow:32}, a3:{hs:'long',mark:'grain',open:.76,brow:21,up:25}, a4:{hs:'vent',mark:'balafre',open:.60,brow:34,up:33}, a5:{hs:'pics',mark:'eclair',mc:'#7a1f1c',open:.66,brow:36}, a6:{hs:'long',mark:'ombre',mc:'#7b3cc9',open:.60,brow:22,up:32}, a7:{hs:'ras',mark:'rousseur',open:.78,iris:.86,brow:26,up:24} };
function drawCut(c,w,h,d,glow){ const hex=v=>'#'+v.toString(16).padStart(6,'0'), V=REGARD[d.mean?'a'+(d.idx||0):d.num]||REGARD[9], sk=peau(d.skin), dk='#'+shadeOf(sk,true).getHexString(), hr=hex(d.hair), hl='#'+new THREE.Color(d.hair).lerp(new THREE.Color(0x7c86a8),.22).getHexString(), rn=mulberry(d.num*13+1), z=h/205, X=[w*.5-z*122,w*.5+z*122], Y=h*.60, NV='#15101a';
  c.fillStyle='#'+sk.getHexString(); c.fillRect(0,0,w,h); c.fillStyle=dk; if(!['criniere','degarni','carre','frise','epis'].includes(V.hs)){ c.beginPath(); c.moveTo(0,0); c.lineTo(w,0); c.lineTo(w,h*.36); for(let i=0;i<=16;i++){ const x=w*(1-i/16); c.lineTo(x+w/32,h*(i%2?.47:.32)); c.lineTo(x,h*(i%3?.36:.42)); } c.fill(); } c.beginPath(); c.moveTo(w,h*.2); c.lineTo(w,h); c.lineTo(w*.86,h); c.quadraticCurveTo(w*.93,h*.6,w*.86,h*.3); c.fill(); c.beginPath(); c.moveTo(w*.5,h*.46); c.quadraticCurveTo(w*.555,h*.72,w*.535,h*.9); c.lineTo(w*.5,h*.86); c.quadraticCurveTo(w*.512,h*.66,w*.5,h*.46); c.fill();
  if(V.mark==='ombre') for(const x of X){ c.fillStyle=V.mc+'b0'; c.beginPath(); c.ellipse(x,Y-h*.05,z*66,z*54,0,0,7); c.fill(); }
  const o={open:.98,iris:1,look:0,up:21,brow:21,nez:1.74,poche:V.mark==='barbe',hair:V.mark==='barbe'?'#3a2519':d.hair>0x202020&&(d.hair>>16)>0x40?'#4a2a14':'#10111c',col:d.mean?'#3a2620':d.face===3?'#2f6a4a':V.mark==='barbe'?'#3f281b':d.num===8?'#5a3a22':'#33457a',col2:d.mean?(d.iris||'#96724c'):d.face===3?'#7fa488':V.mark==='barbe'?'#5e3f2a':d.num===8?'#a8804e':'#8d9ab4',...V}; if(d.mean) o.up=max(o.up,25); drawEye(c,X[0],Y,1,z,o); drawEye(c,X[1],Y,-1,z,o);
  if(V.mark==='barbe'||V.arete) brush(c,[[w*.517,h*.47],[w*.524,h*.70],[w*.534,h*.93]],11,'#3a1810',.05,.5); else brush(c,[[w*.507,h*.76],[w*.524,h*.92],[w*.494,h*.94]],13,'#5a2a18'); if(o.open<.85) for(const m of [-1,1]) brush(c,[[w*.5+m*w*.028,h*.38],[w*.5+m*w*.012,h*.48],[w*.5+m*w*.018,h*.56]],11,'#5a2a18');
  const ink=(f,s=NV,lw=6)=>{ c.fillStyle=f; c.fill(); c.lineWidth=lw; c.lineJoin='round'; c.strokeStyle=s; c.stroke(); };
  if(V.mark==='traits') for(const x of X) for(const k of [0,1]){ const s=sign(x-w/2); c.beginPath(); c.moveTo(x-s*z*34,h*(.86+k*.07)); c.lineTo(x+s*z*52,h*(.83+k*.07)); c.lineTo(x+s*z*50,h*(.87+k*.07)); c.lineTo(x-s*z*32,h*(.90+k*.07)); c.closePath(); ink(V.mc,NV,3); }
  if(V.mark==='eclair') for(const x of X){ const s=sign(x-w/2); c.beginPath(); [[-30,.84],[6,.80],[0,.87],[40,.83],[-6,.98],[2,.90],[-26,.94]].forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](x+s*z*(a+14),h*b)); c.closePath(); ink(V.mc,NV,3); }
  if(V.mark==='balafre'){ const x=X[1]+z*16; brush(c,[[x-z*22,h*.22],[x,h*.6],[x+z*10,h*.98]],20,'#f1c4ae',.3,.3); brush(c,[[x-z*22,h*.22],[x,h*.6],[x+z*10,h*.98]],7,'#8a3a2c'); for(const k of [.32,.84,.92]) brush(c,[[x-z*20,h*k+4],[x,h*k],[x+z*18,h*k-6]],6,'#8a3a2c'); }
  if(V.mark==='grain'){ c.fillStyle='#4a2418'; c.beginPath(); c.ellipse(X[1]+z*36,h*.89,z*5,z*5,0,0,7); c.fill(); }
  if(V.mark==='rousseur'){ c.fillStyle='#b8603a'; for(const x of X) for(let i=0;i<9;i++){ c.beginPath(); c.ellipse(x+(rn()-.5)*z*110,h*(.85+rn()*.12),z*(2.4+rn()*1.8),z*(2+rn()*1.4),0,0,7); c.fill(); } }
  if(V.mark==='barbe'){ for(const m of [-1,1]){ const X_=v=>w*.5+m*w*v; c.beginPath(); c.moveTo(X_(.47),h*.50); c.lineTo(X_(.415),h*.52); c.quadraticCurveTo(X_(.405),h*.74,X_(.375),h*.86); c.lineTo(X_(.355),h*.88); c.lineTo(X_(.335),h*.945); c.lineTo(X_(.315),h*.95); c.lineTo(X_(.285),h*1.02); c.lineTo(X_(.52),h*1.02); c.closePath(); ink('#3d2b22',NV,6); for(const [a,b] of [[.395,.80],[.36,.93],[.42,.68]]) brush(c,[[X_(a),h*b],[X_(a-.006),h*(b+.07)],[X_(a+.004),h*(b+.13)]],5,'#241814',.5,.05); } }
  if(V.mark==='poils') for(const m of [-1,1]) for(let i=0;i<30;i++){ const u=.29+rn()*.17, y=1.03-(u-.27)*1.35*rn(), x=w*.5+m*w*u; brush(c,[[x,h*y],[x-m*3,h*(y+.035)],[x-m*7,h*(y+.07)]],5.5,'#2a170e',.3,.1); }
  if(V.mark==='pansement'){ c.save(); c.translate(w*.5,h*.80); c.rotate(-.07); c.beginPath(); c.roundRect(-z*46,-z*17,z*92,z*34,z*15); ink('#f3d9a8',NV,6); c.fillStyle='#e3bd80'; c.fillRect(-z*17,-z*14,z*34,z*28); c.fillStyle='#b98d52'; for(const a of [-32,-26,26,32]) for(const b of [-6,6]){ c.beginPath(); c.arc(z*a,z*b,z*1.7,0,7); c.fill(); } c.restore(); }
  if(V.mark==='bandeau'){ c.beginPath(); c.moveTo(-10,h*.10); c.quadraticCurveTo(w*.5,h*.03,w+10,h*.10); c.lineTo(w+10,h*.30); c.quadraticCurveTo(w*.5,h*.22,-10,h*.30); c.closePath(); ink(V.mc,NV,8); c.fillStyle='#00000026'; c.beginPath(); c.moveTo(-10,h*.23); c.quadraticCurveTo(w*.5,h*.15,w+10,h*.23); c.lineTo(w+10,h*.30); c.quadraticCurveTo(w*.5,h*.22,-10,h*.30); c.fill(); brush(c,[[w*.3,h*.12],[w*.32,h*.18],[w*.31,h*.24]],6); brush(c,[[w*.71,h*.12],[w*.70,h*.18],[w*.72,h*.23]],6); }
  // frange d'un seul tenant : dents courtes penchées du même côté, trait plein, quelques traits de mèche
  const lock=(x,l,b,k)=>{ c.beginPath(); c.moveTo(x-b,-10); c.quadraticCurveTo(x-b*.5+k*.3,l*.55,x+k,l); c.quadraticCurveTo(x+b*.75+k*.4,l*.5,x+b,-10); c.closePath(); ink(hr,NV,7); };
  const frange=(n,haut,amp,bord,pen)=>{ const T=[]; for(let i=-1;i<=n;i++){ const x=w*(i+.5)/n, e=abs(x/w-.5)*2; T.push([x,h*(haut+bord*pow(e,3)),h*amp*(.6+.8*rn())*(1+.5*pow(e,3))]); } const b=w/n; c.beginPath(); c.moveTo(-60,-20); c.lineTo(T[0][0]-b/2,T[0][1]); for(const [x,y,a] of T){ const t=x+pen*w; c.quadraticCurveTo(x-b*.2+pen*w*.2,y+a*.55,t,y+a); c.quadraticCurveTo(x+b*.36+pen*w*.3,y+a*.45,x+b/2,y); } c.lineTo(w+60,-20); c.closePath(); ink(hr,NV,9);
    for(const [x,y,a] of T){ if(rn()<.8) brush(c,[[x+b*.5,y+2],[x+b*.42-pen*w*.2,y-h*.05],[x+b*.34-pen*w*.5,y-h*(.09+.08*rn())]],7,NV,.7,.02); if(rn()<.5) brush(c,[[x-b*.1,y-h*.02],[x-pen*w*.2,y-h*.07],[x-pen*w*.5,y-h*.13]],5+rn()*6,hl,.4,.05); } };
  if(V.hs==='pics') frange(11,.13,.20,.40,.028);
  else if(V.hs==='vent') frange(9,.12,.26,.46,-.05);
  else if(V.hs==='boucle') for(const [u,v,b,k] of [[-.01,.80,.075,-.02],[.99,.84,.07,.03],[.90,.62,.07,.035],[.09,.60,.07,.035],[.19,.42,.066,.04],[.79,.46,.066,-.035],[.30,.33,.06,.042],[.68,.37,.062,.04],[.41,.24,.055,-.03],[.545,.29,.062,.045]]){ // mèches en virgule, pointe relevée
    const x=w*u, l=h*v, B=w*b, t=w*k; c.beginPath(); c.moveTo(x-B,-12); c.bezierCurveTo(x-B*1.05,l*.42,x-B*.55-t*.4,l*.98,x+t*.35,l); c.quadraticCurveTo(x+t*.95,l*1.0,x+t*1.5,l*.86); c.quadraticCurveTo(x+t*.8+B*.12,l*.88,x+B*.34,l*.70); c.bezierCurveTo(x+B*.8,l*.45,x+B*.95,l*.2,x+B,-12); c.closePath(); ink(hr,NV,8);
    brush(c,[[x-B*.35,-6],[x-B*.45,l*.38],[x-B*.08,l*.80]],6,NV,.5,.05); brush(c,[[x+B*.25,-6],[x+B*.22,l*.28],[x+B*.10,l*.56]],7,hl,.4,.05); }
  else if(V.hs==='frise'){ // boucles serrées : une seule masse au bord festonné, creusée de colimaçons ; quelques boucles se détachent sur le front
    c.fillStyle=dk; c.beginPath(); c.moveTo(0,0); c.lineTo(w,0); c.lineTo(w,h*.62); for(let i=0;i<=14;i++){ const x=w*(1-i/14), e=abs(x/w-.5)*2; c.quadraticCurveTo(x+w/28,h*(.42+.36*pow(e,3)),x,h*(.27+.34*pow(e,3))); } c.fill();
    const K=[]; for(const [n,y,r,dx,b] of [[13,-.03,.14,.5,.30],[19,.075,.10,0,.44],[17,.165,.072,.5,.52]]) for(let i=0;i<=n;i++){ const x=w*(i+dx)/n, e=abs(x/w-.5)*2; K.push([x+(rn()-.5)*w*.02,h*(y+(rn()-.5)*.06+b*pow(e,3.6)),h*r*(.80+.45*rn()),rn()*6.28,i%2?1:-1]); } for(const [u,v,r,s] of [[.012,.70,.075,1],[.988,.72,.075,-1],[.035,.56,.09,1],[.968,.58,.09,-1]]) K.push([w*u,h*v,h*r,2,s]);
    const tour=(x,y,r,f,k=0)=>{ c.beginPath(); for(let i=0;i<=36;i++){ const a=i/36*2*PI, q=r*(1+.05*sin(a*3+f))+k; c.lineTo(x+q*cos(a),y+q*sin(a)); } c.fill(); }; c.fillStyle=NV; for(const [x,y,r,f] of K) tour(x,y,r,f,8); c.fillStyle=hr; for(const [x,y,r,f] of K) tour(x,y,r,f); c.fillRect(0,-10,w,h*.11+10);
    K.forEach(([x,y,r,f,s],i)=>{ const sp=(r0,r1,t0,t1,l,col)=>{ const P=[0,1/3,2/3,1].map(u=>{ const a=f+s*lerp(t0,t1,u), q=r*lerp(r0,r1,u); return [x+q*cos(a),y+q*sin(a)]; }); brush(c,P,l,col,.12,.06); }; if(i%4!==3){ sp(1.0,.66,-.2,1.7,8,NV); sp(.66,.34,1.7,3.8,6.5,NV); } else sp(.9,.6,0,1.5,6,NV); if(i%3!==1) sp(.76,.80,3.0,4.4,9,'#80503a'); });
    for(const [u,v,r,m] of [[.292,.235,.060,1],[.402,.205,.055,-1],[.655,.245,.062,-1],[.556,.215,.055,1]]){ const x=w*u, y=h*v, R=h*r, L=[[x-m*R*.5,-8],[x-m*R*1.5,y-R*.8],[x-m*R*.9,y+R],[x+m*R*.15,y+R*.95]], T=[[x+m*R*.15,y+R*.95],[x+m*R*1.0,y+R*.85],[x+m*R*.9,y-R*.25],[x+m*R*.15,y-R*.05]]; for(const [l,col] of [[31,NV],[17,hr]]){ c.strokeStyle=col; c.lineWidth=l; c.lineCap='round'; c.beginPath(); c.moveTo(...L[0]); c.bezierCurveTo(...L[1],...L[2],...L[3]); c.bezierCurveTo(...T[1],...T[2],...T[3]); c.stroke(); } brush(c,L.map(([a,b])=>[a-m*3,b-3]),6,'#80503a',.1,.1); } } // une boucle qui pend
  else if(V.hs==='bol') frange(13,.24,.13,.42,.008);
  else if(V.hs==='ras'){ const K=[]; for(const [r,y,n] of [[.10,.10,17],[.13,-.03,14]]) for(let i=0;i<=n;i++){ const x=w*(i+(y<0?.5:0))/n, e=abs(x/w-.5)*2; K.push([x+(rn()-.5)*30,h*(y+(rn()-.5)*.07+.36*pow(e,3.2)),h*r*(.85+.4*rn())]); } // boucles fondues en une seule masse festonnée
    c.fillStyle=NV; for(const [x,y,r] of K){ c.beginPath(); c.arc(x,y,r+9,0,7); c.fill(); } c.fillStyle=hr; for(const [x,y,r] of K){ c.beginPath(); c.arc(x,y,r,0,7); c.fill(); } c.fillRect(0,0,w,h*.05); K.forEach(([x,y,r],i)=>{ if(i%2) brush(c,[[x-r*.5,y+r*.1],[x-r*.05,y+r*.75],[x+r*.55,y+r*.2]],7,NV,.2,.1); else if(i%3) brush(c,[[x-r*.5,y-r*.1],[x-r*.1,y-r*.5],[x+r*.4,y-r*.2]],6,hl,.3,.1); }); }
  else if(V.hs==='long'||V.hs==='raie'){ for(const m of [-1,1]) for(let i=0;i<4;i++){ const a=w*(.5+m*(.012+i*.10)), b=w*(.5+m*(.20+i*.085)), l=h*(.40+i*.24); c.beginPath(); c.moveTo(a-m*w*.02,-10); c.bezierCurveTo(a+m*w*.03,h*.12,b-m*w*.03,l*.55,b,l); c.bezierCurveTo(b+m*w*.035,l*.6,b+m*w*.05,h*.1,b+m*w*.06,-10); c.closePath(); ink(hr,NV,7); for(let k=0;k<3;k++) brush(c,[[a+m*w*(.03+k*.03),0],[b-m*w*(.03-k*.018),l*.4],[b+m*w*(.004+k*.012),l*.78]],5,hl,.6,.02); } }
  else if(V.hs==='criniere') for(const m of [-1,1]){ const X_=v=>w*.5+m*w*v, B4=(d,k0=0)=>[[X_(.12+d*1.5),h*(-.06+k0)],[X_(.33+d*1.15),h*(.02+k0)],[X_(.435+d*.8),h*.34],[X_(.446+d*.75),h*1.08]], q=B4(0); // une masse rejetée en arrière, puis des traits qui suivent le même mouvement
    c.beginPath(); c.moveTo(X_(.6),-20); c.lineTo(...q[0]); c.bezierCurveTo(...q[1],...q[2],...q[3]); c.lineTo(X_(.6),h*1.1); c.closePath(); ink(hr,NV,9); c.fillStyle='#'+new THREE.Color(d.hair).multiplyScalar(.45).getHexString(); for(const [d0,d1] of [[.030,.044],[.084,.094]]){ const u=B4(d0,.06), v=B4(d1,.02); c.beginPath(); c.moveTo(...u[0]); c.bezierCurveTo(...u[1],...u[2],...u[3]); c.lineTo(...v[3]); c.bezierCurveTo(...v[2],...v[1],...u[0]); c.fill(); }
    for(const [d_,l,f] of [[.014,7,'#93643c'],[.030,8,NV],[.056,6,NV],[.070,9,'#93643c'],[.094,7,NV]]) brush(c,B4(d_,.03),l,f,.1,.6); }
  else if(V.hs==='degarni'){ // front haut, golfes, tempes taillées net ; plis du front et pommettes
    const rf='#5d4638', dents=(P,k,m)=>{ const Q=[]; for(let i=0;i<P.length-1;i++) for(let j=0;j<k;j++){ const t=j/k, a=P[max(0,i-1)],b=P[i],e=P[i+1],f=P[min(P.length-1,i+2)], q=[0,1].map(n=>.5*(2*b[n]+(e[n]-a[n])*t+(2*a[n]-5*b[n]+4*e[n]-f[n])*t*t+(3*b[n]-a[n]-3*e[n]+f[n])*t*t*t)); Q.push([q[0]*w,q[1]*h]); const s=(.25+rn()*rn()*1.5)*h*.034; Q.push([q[0]*w+m*s*.45+(rn()-.5)*4,q[1]*h+s]); } Q.push([P.at(-1)[0]*w,P.at(-1)[1]*h]); return Q; }, trace=Q=>Q.forEach(([x,y])=>c.lineTo(x,y));
    c.fillStyle='#'+sk.getHexString(); c.fillRect(w*.8,0,w*.2,h); c.fillStyle=dk; c.beginPath(); c.moveTo(w,0); c.lineTo(w*.885,0); c.quadraticCurveTo(w*.905,h*.30,w*.88,h*.52); c.quadraticCurveTo(w*.93,h*.75,w*.90,h); c.lineTo(w,h); c.fill();
    for(const m of [-1,1]){ const X_=v=>.5+m*v; c.beginPath(); c.moveTo(w*X_(.60),-20); trace(dents([[X_(.392),-.02],[X_(.412),.12],[X_(.426),.30],[X_(.436),.50],[X_(.448),.74],[X_(.460),1.04]],9,-m)); c.lineTo(w*X_(.60),h*1.1); c.closePath(); ink(hr,NV,4);
      for(let i=0;i<150;i++){ const u=.35+rn()*.16, v=rn(); if(u<.405+v*.062+.012) continue; const x=w*X_(u), y=h*v; brush(c,[[x,y],[x+m*3,y+h*.020],[x+m*7,y+h*.036]],3.6,rn()<.4?rf:NV,.3,.05); }
      brush(c,[[w*X_(.355),h*.90],[w*X_(.30),h*.965],[w*X_(.235),h*1.0]],7,'#4a1f0e',.05,.2); }
    brush(c,[[w*.385,h*.185],[w*.50,h*.140],[w*.612,h*.190]],7,'#4a1f0e',.05,.05); brush(c,[[w*.432,h*.262],[w*.50,h*.240],[w*.566,h*.262]],6,'#4a1f0e',.05,.05); }
  else if(V.hs==='carre'){ // la raie est de côté : tout part de là et file avec le vent, une mèche traverse le front
    const mm=(P,l,f=hr,lw=8)=>{ // mèche : ligne du milieu en 4 points, largeur l (part de la hauteur), pointe effilée
      const G=[],R=[],n=26, B=k=>[0,1].map(i=>(1-k)**3*P[0][i]+3*k*(1-k)**2*P[1][i]+3*k*k*(1-k)*P[2][i]+k**3*P[3][i]).map((v,i)=>v*(i?h:w)); for(let i=0;i<=n;i++){ const k=i/n, [x,y]=B(k), [x1,y1]=B(min(1,k+.01)), [x0,y0]=B(max(0,k-.01)), q=hypot(x1-x0,y1-y0)||1, r=l*h*.5*pow(1-pow(k,2.4),.8)*(.62+.38*min(1,k*4)); G.push([x-(y1-y0)/q*r,y+(x1-x0)/q*r]); R.unshift([x+(y1-y0)/q*r,y-(x1-x0)/q*r]); }
      c.beginPath(); [...G,...R].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.closePath(); ink(f,NV,lw); const s=(d,e,a,b,col)=>brush(c,[a,lerp(a,b,.34),lerp(a,b,.67),b].map(k=>{ const [x,y]=B(k),[x1,y1]=B(min(1,k+.01)),[x0,y0]=B(max(0,k-.01)),q=hypot(x1-x0,y1-y0)||1; return [x-(y1-y0)/q*l*h*d,y+(x1-x0)/q*l*h*d]; }),e,col,.1,.05); s(.17,6,.10,.80,NV); s(-.13,6,.05,.70,NV); s(.02,9,.22,.62,'#69493a'); };
    c.fillStyle=dk; c.beginPath(); c.moveTo(w*.33,0); c.bezierCurveTo(w*.55,h*.22,w*.72,h*.44,w*.90,h*.56); c.lineTo(w,h*.6); c.lineTo(w,0); c.fill(); c.beginPath(); c.moveTo(w*.33,0); c.bezierCurveTo(w*.18,h*.2,w*.13,h*.5,w*.115,h); c.lineTo(0,h); c.lineTo(0,0); c.fill();
    c.beginPath(); c.moveTo(w*.36,-20); c.bezierCurveTo(w*.16,h*.12,w*.10,h*.42,w*.085,h*.80); c.lineTo(w*.05,h*1.1); c.lineTo(-20,h*1.1); c.lineTo(-20,-20); c.closePath(); ink(hr,NV,8); c.beginPath(); c.moveTo(w*.60,-20); c.bezierCurveTo(w*.80,h*.10,w*.93,h*.28,w*.945,h*.62); c.quadraticCurveTo(w*.95,h*.86,w*.985,h*1.1); c.lineTo(w+20,h*1.1); c.lineTo(w+20,-20); c.closePath(); ink(hr,NV,8);
    // côté abrité, à gauche de l'image
    mm([[.36,-.12],[.20,.10],[.055,.42],[.085,1.10]],.36); mm([[.35,-.08],[.23,.06],[.125,.36],[.075,.86]],.24); mm([[.05,-.1],[-.02,.3],[.03,.7],[-.03,1.02]],.42);
    // côté du vent
    mm([[.98,-.2],[1.02,.2],[.94,.66],[1.03,.98]],.44); mm([[.62,-.16],[.86,.02],[.965,.30],[.955,.72]],.34); mm([[.34,-.10],[.60,-.02],[.84,.20],[.985,.52]],.34); mm([[.335,-.05],[.50,.10],[.70,.25],[.885,.445]],.20); mm([[.36,.02],[.45,.14],[.56,.235],[.675,.285]],.085,hr,6); }
  else if(V.hs==='epis'){ // tempes courtes au bord fin, racines du front qui partent vers le haut et vers sa droite ; la patte descend sans coupure dans la barbe
    const bd='#4c3829', dents=(P,k,m)=>{ const Q=[]; for(let i=0;i<P.length-1;i++) for(let j=0;j<k;j++){ const t=j/k, a=P[max(0,i-1)],b=P[i],e=P[i+1],f=P[min(P.length-1,i+2)], q=[0,1].map(n=>.5*(2*b[n]+(e[n]-a[n])*t+(2*a[n]-5*b[n]+4*e[n]-f[n])*t*t+(3*b[n]-a[n]-3*e[n]+f[n])*t*t*t)); Q.push([q[0]*w,q[1]*h]); const r=(.3+rn()*rn()*1.6)*h*.036; Q.push([q[0]*w+m*r*.5+(rn()-.5)*4,q[1]*h+r]); } Q.push([P.at(-1)[0]*w,P.at(-1)[1]*h]); return Q; };
    c.fillStyle=dk; for(const m of [-1,1]){ const X_=v=>w*(.5+m*v); c.beginPath(); c.moveTo(X_(.352),-10); c.bezierCurveTo(X_(.366),h*.30,X_(.405),h*.52,X_(.392),h*.68); c.quadraticCurveTo(X_(.372),h*.82,X_(.24),h*.99); c.lineTo(X_(.6),h*1.1); c.lineTo(X_(.6),-10); c.fill(); }
    for(const m of [-1,1]){ const X_=v=>.5+m*v, G=c.createLinearGradient(0,h*.52,0,h*.74); G.addColorStop(0,hr); G.addColorStop(1,bd);
      c.beginPath(); c.moveTo(w*X_(.60),-20); dents([[X_(.372),-.04],[X_(.384),.12],[X_(.398),.30],[X_(.412),.48],[X_(.414),.64],[X_(.396),.77],[X_(.352),.875],[X_(.292),.95],[X_(.232),1.05]],9,-m).forEach(([x,y])=>c.lineTo(x,y)); c.lineTo(w*X_(.60),h*1.1); c.closePath(); ink(G,NV,4);
      for(let i=0;i<120;i++){ const v=rn()*1.02, lim=v<.64?.372+v*.075:.414-(v-.64)*.42, u=lim+.014+rn()*(.50-lim); const x=w*X_(u), y=h*v; brush(c,[[x,y],[x-m*2,y+h*.026],[x-m*5,y+h*.050]],4.2,rn()<.34?(v<.6?hl:'#7d6048'):NV,.35,.05); }
      for(let i=0;i<16;i++){ const v=.80+rn()*.2, u=.414-(v-.64)*.42-.006-rn()*.05; brush(c,[[w*X_(u),h*v],[w*X_(u-.003),h*(v+.026)],[w*X_(u-.007),h*(v+.048)]],4,bd,.3,.05); } } // quelques poils courts sur la joue
    // la ligne du front : un bord doux, à peine irrégulier, d'où les mèches partent vers le haut et vers sa droite
    const H_=x=>.040+.020*sin(x*9+1)+.012*sin(x*23)+.15*pow(min(1,abs(x-.5)/.40),6), F=[]; for(let i=0;i<=16;i++) F.push([lerp(.07,.93,i/16),H_(lerp(.07,.93,i/16))]);
    c.beginPath(); c.moveTo(-20,-20); c.lineTo(-20,h*.24); c.lineTo(w*.07,h*H_(.07)); dents(F,9,-1).forEach(([x,y])=>c.lineTo(x,y)); c.lineTo(w+20,h*.24); c.lineTo(w+20,-20); c.closePath(); ink(hr,NV,4.5);
    for(let i=0;i<74;i++){ const x=.05+.90*(i+rn())/74, y=H_(x)-.004-rn()*.035, l=.07+rn()*.11, r=rn(); brush(c,[[w*x,h*y],[w*(x-.004),h*(y-l*.5)],[w*(x-.013),h*(y-l)]],r<.55?5.5:7.5,r<.55?NV:hl,.45,.05); } }
  if(V.mark==='lunettes'){ // cercles d'écaille, pont et branches ; deux reflets en biais sur chaque verre
    const R=z*100, y0=Y+z*7, cercle=x=>{ c.beginPath(); c.ellipse(x,y0,R*1.06,R*.99,0,0,7); }, ecaille=(tr,l)=>{ c.lineCap='round'; for(const [q,col] of [[l+9,NV],[l,'#3a1a0e']]){ tr(); c.lineWidth=q; c.strokeStyle=col; c.stroke(); } c.lineCap='butt'; for(const [D,q,col] of [[[13,47,29,38,7,61],.92,'#5f2d12'],[[8,71,17,53],.50,'#94551f']]){ c.setLineDash(D.map(v=>v*z)); tr(); c.lineWidth=l*q; c.strokeStyle=col; c.stroke(); } c.setLineDash([]); };
    for(const x of X){ c.save(); cercle(x); c.clip(); c.fillStyle='#ffffff2e'; for(const [d,l] of [[-46,20],[-14,8]]){ c.beginPath(); c.moveTo(x+z*(d+62),y0-R); c.lineTo(x+z*(d+62+l),y0-R); c.lineTo(x+z*(d-40+l),y0+R); c.lineTo(x+z*(d-40),y0+R); c.fill(); } c.restore(); }
    for(const m of [-1,1]){ const x=w*.5+m*(z*122+R*1.05); ecaille(()=>{ c.beginPath(); c.moveTo(x,y0-z*14); c.lineTo(w*.5+m*w*.6,y0-z*22); },z*9); }
    ecaille(()=>{ c.beginPath(); c.moveTo(w*.5-z*17,y0-z*8); c.quadraticCurveTo(w*.5,y0-z*25,w*.5+z*17,y0-z*8); },z*10); for(const x of X) ecaille(()=>cercle(x),z*10); }
  if(V.mark==='pompon'){ // boucle d'oreille, au bord de l'image
    const x=w*.918, perle=(y,r,f)=>{ c.beginPath(); c.ellipse(x,h*y,r*z*1.05,r*z,0,0,7); ink(f,NV,5); c.fillStyle='#ffffffb0'; c.beginPath(); c.ellipse(x-r*z*.32,h*y-r*z*.34,r*z*.22,r*z*.18,0,0,7); c.fill(); }; perle(.655,6,'#e2ac3c'); perle(.715,7.5,'#15131c'); perle(.775,5.5,'#e2ac3c'); perle(.833,7.5,'#2f7a4a'); c.beginPath(); c.moveTo(x-z*7,h*.872); c.lineTo(x+z*7,h*.872); c.lineTo(x+z*8,h*.90); c.quadraticCurveTo(x+z*15,h*.98,x+z*16,h*1.06); c.lineTo(x-z*16,h*1.06); c.quadraticCurveTo(x-z*15,h*.98,x-z*8,h*.90); c.closePath(); ink('#c9281f',NV,5); for(const k of [-6,0,6]) brush(c,[[x+z*k*.5,h*.92],[x+z*k*.9,h*.97],[x+z*k*1.3,h*1.03]],4,'#6a0f12',.2,.2); }
  if(!['long','raie','criniere','degarni','carre','frise','epis'].includes(V.hs)) for(const m of [-1,1]) for(let i=0;i<3;i++){ const x=w*.5+m*w*(.455-i*.028), l=h*((V.hs==='ras'?.62:.98)-i*.22); c.beginPath(); c.moveTo(x-34,-10); c.quadraticCurveTo(x-20,l*.6,x-m*26,l); c.quadraticCurveTo(x+30,l*.5,x+34,-10); ink(hr,NV,7); } }
const atlasC=document.createElement('canvas'); atlasC.width=AW; atlasC.height=AH; const atlasX=atlasC.getContext('2d'); drawAtlas(atlasX);
// Bandes d'yeux, à mi-taille : paupière mi-close, fermée, œil qui rit, regard d'un côté ou de l'autre. Le shader les pose à la place des yeux du visage en cours
const BANDES={}, yeuxC=document.createElement('canvas'); { const E=[]; VISAGES.forEach((o,i)=>{ E.push([i,'mi',{lid:.5}],[i,'clos',{lid:1}]); if([4,5,7,12,17,25,30,35,40].includes(i)) E.push([i,'rit',{lid:2}]); if([0,3,4,5,7,8,11,12,16,17,24,25,29,30,34,35,39,40].includes(i)) E.push([i,'g',{look:-15}],[i,'d',{look:15}]); if([1,6,13,15,18,26,31,36,41].includes(i)) E.push([i,'vif',{open:o.open*1.2,up:34,iris:.86,brow:o.brow*1.12}]); }); // vif : le cri d'un super tir, yeux grands ouverts et sourcils cassés
  yeuxC.width=2048; yeuxC.height=Math.ceil(E.length/8)*96; const c=yeuxC.getContext('2d'); c.lineCap=c.lineJoin='round'; E.forEach(([i,n,v],k)=>{ const o={...VISAGES[i],...v}, X=(k%8)*256, Y=floor(k/8)*96; c.save(); c.beginPath(); c.rect(X,Y,256,96); c.clip(); c.translate(X,Y); c.scale(.5,.5); c.translate(0,-126); drawEye(c,168,246,1,1.17,o); if(!o.clos) drawEye(c,344,246,-1,1.17,o); else { brush(c,[[300,262],[346,236],[392,240]],12,'#0b0a12',.4,.3); brush(c,[[304,262],[340,262],[382,274]],8,'#0b0a12',.4,.1); brush(c,[[286,222],[330,196],[404,190]],o.brow,o.hair,.7,.2); }
    if(o.eclat){ brush(c,[[160,305],[182,312],[204,309]],8,'#ffecdccc',.1,.1); brush(c,[[346,300],[364,304],[382,297]],8,'#ffecdccc',.1,.1); } c.restore(); (BANDES[i]??={})[n]=new THREE.Vector4(X/2048,1-(Y+96)/yeuxC.height,1/8,96/yeuxC.height); }); }
const yeux=new THREE.CanvasTexture(yeuxC); yeux.colorSpace=THREE.NoColorSpace; yeux.anisotropy=4;
const atlas=new THREE.CanvasTexture(atlasC); atlas.colorSpace=THREE.NoColorSpace; atlas.anisotropy=8;
document.fonts?.load('400 100px "Dela Gothic One"','0123456789').then(()=>{ drawAtlas(atlasX); atlas.needsUpdate=true; }).catch(()=>{});
const numRect=n=>new THREE.Vector4(((n-1)%8)*256/AW,1-(1280+floor((n-1)/8)*256)/AH,256/AW,256/AH), faceRect=i=>new THREE.Vector4(casier(i)[0]*512/AW,1-(casier(i)[1]+1)*512/AH,512/AW,512/AH);

/* Plis du tissu : rouge = trait d'encre, vert = ombre peinte. Haut : maillot déroulé (dos à .25, ventre à .75). Bas : jambe du short, manche, bas */
const plis=canvasTex(1024,1024,c=>{ c.fillStyle='#000'; c.fillRect(0,0,1024,1024); c.globalCompositeOperation='lighter';
  const Y=y=>512*(1-(y-.96)/.54), ink=(P,w=4)=>brush(c,P,w,'#f00'), sh=P=>{ c.fillStyle='#0f0'; c.beginPath(); P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.fill(); };
  const back=(cx,f)=>{ for(const m of [-1,1]){ const X=v=>cx+m*v;
      ink([[X(168),Y(1.335)],[X(120),Y(1.3)],[X(74),Y(1.315)]],5); ink([[X(172),Y(1.29)],[X(140),Y(1.235)],[X(88),Y(1.225)]],5); ink([[X(150),Y(1.16)],[X(110),Y(1.13)],[X(66),Y(1.14)]],4);
      ink([[X(150),Y(.995)],[X(136),Y(1.05)],[X(146),Y(1.1)]],5); ink([[X(96),Y(.99)],[X(92),Y(1.03)],[X(72),Y(1.07)]],5); ink([[X(44),Y(.985)],[X(40),Y(1.02)],[X(52),Y(1.05)]],4);
      sh([[X(256),Y(1.36)],[X(196),Y(1.34)],[X(150),Y(1.27)],[X(172),Y(1.24)],[X(150),Y(1.17)],[X(178),Y(1.12)],[X(160),Y(1.05)],[X(200),Y(1.0)],[X(256),Y(1.0)]]);
      sh([[X(256),Y(.96)],[X(256),Y(1.0)],[X(206),Y(.995)],[X(176),Y(.975)],[X(150),Y(.96)]]);
      if(f){ ink([[X(110),Y(1.4)],[X(92),Y(1.35)],[X(60),Y(1.33)]],4); } } };
  back(256,0); back(768,1);
  // short : dehors à 0, arrière à .25, dedans à .5, devant à .75
  const Ys=y=>512+512*(1-(y-.62)/.36); for(const cx of [128,384]){ ink([[cx+100,Ys(.9)],[cx+30,Ys(.86)],[cx-30,Ys(.8)]],6); ink([[cx+110,Ys(.84)],[cx+50,Ys(.79)],[cx+6,Ys(.72)]],5); ink([[cx+20,Ys(.95)],[cx+14,Ys(.91)],[cx+26,Ys(.88)]],5); ink([[cx-40,Ys(.95)],[cx-34,Ys(.92)],[cx-44,Ys(.89)]],5); ink([[cx-20,Ys(.65)],[cx-10,Ys(.71)],[cx-26,Ys(.77)]],5); ink([[cx+60,Ys(.65)],[cx+48,Ys(.69)],[cx+58,Ys(.73)]],4);
    sh([[256,Ys(.98)],[cx<256?cx+70:cx-70,Ys(.94)],[cx<256?cx+88:cx-88,Ys(.82)],[cx<256?cx+60:cx-60,Ys(.76)],[cx<256?cx+90:cx-90,Ys(.7)],[cx<256?cx+70:cx-70,Ys(.62)],[256,Ys(.62)]]); }
  sh([[0,Ys(.98)],[0,Ys(.945)],[512,Ys(.945)],[512,Ys(.98)]]); ink([[0,Ys(.704)],[256,Ys(.702)],[512,Ys(.704)]],3); 
  // manche et bas
  const Ym=y=>512+256*(1-(y-1.19)/.28), Yb=y=>768+256*(1-(y-.04)/.38); for(const x of [560,700,830,960]){ ink([[x,Ym(1.38)],[x+20,Ym(1.33)],[x+8,Ym(1.28)]],4); ink([[x+50,Ym(1.25)],[x+36,Ym(1.29)],[x+44,Ym(1.33)]],4); }
  for(const x of [580,700,840,960]){ ink([[x-40,Yb(.12)],[x,Yb(.105)],[x+30,Yb(.118)]],4); ink([[x-20,Yb(.085)],[x+10,Yb(.075)],[x+40,Yb(.088)]],4); }
}); plis.colorSpace=THREE.NoColorSpace; plis.wrapS=THREE.RepeatWrapping; plis.anisotropy=8;

const shotOfPal=p=>p.map(v=>new THREE.Color(v));
/* La matière : dessinée, jamais du bruit. TISSU.value la dose (0 : tout en aplats, comme avant). Elle tire l'aplat vers le ton d'ombre du même tissu, donc un short blanc ne se salit pas ; elle s'efface avec la distance (px : taille d'un point à l'écran, en mètres). Les visages n'en ont pas.
   mche : un coup de pinceau par case de x, de la racine (y=0) à la pointe (y=1) : +1 clair, -1 foncé, 0 rien */
const TISSU={value:1};
const TISSUGLSL=`uniform float uTissu;
float mche(float x,float y){ float h=fract(sin(floor(x)*12.9898)*43758.5453), w=fwidth(x), l=(.15+.24*fract(h*7.7))*smoothstep(0.,.22,y-.25*fract(h*3.3))*smoothstep(1.,.62,y+.2*fract(h*5.1)); return (step(.52,h)-step(h,.30))*(1.-smoothstep(l-w*.6,l+w*.6,abs(fract(x)-.5)))*step(.004,l)*smoothstep(.60,.28,w); }
`;
const KITGLSL=`
  vec3 BARBE=uQui>2.5?vec3(.098,.052,.032):vec3(.060,.0285,.0165); // la barbe du n° 4 est plus claire
  int s=int(vSlot+.5); if(s==1&&vDuv.x>0.) s=2; float Ny=vDuv.y; vec3 Rp=vRest; vec3 base=uPal[s>9?0:s], shd=uShd[s>9?0:s]; float ink=0., sha=0.; vec2 U=s==1?vec2(fract(atan(vRest.z*1.34,vRest.x)/6.28318),0.):vDuv; float sdx=sign(Rp.x), lx=abs(Rp.x);
  float px=max(length(fwidth(Rp)),1e-5), lod=log2(px*620.);
  float hach=0., plat=0., pres=uTissu*smoothstep(.0034,.0016,px), mi=uTissu*smoothstep(.0085,.0040,px), gros=uTissu*smoothstep(.0018,.0028,px)*smoothstep(.0058,.0040,px), ray=(.20+.15*smoothstep(.0013,.0026,px)*smoothstep(.0090,.0055,px))*uTissu*smoothstep(.030,.012,px); // gros : la trame dessinée plus large, pour la distance des célébrations ; ray : les bandes, plus franches à cette distance
  #define TX(a) { float q_=(a); base=mix(base,shd,max(q_,0.)); base*=1.+max(-q_,0.); shd*=1.-.5*max(q_,0.); }
  #define HX(v) if(uTissu>0.){ float q_=(v)*uTissu; base=mix(mix(base,uShine,max(q_,0.)*.42),shd,max(-q_,0.)*.62); shd*=1.+.30*q_; hach-=q_*.16; }
  #define LN(d,w) (1.-smoothstep((w)-px*.6,(w)+px*.6,abs(d)))
  #define TR(m) { float q_=(m); base=mix(base,uPal[5],q_); shd=mix(shd,uShd[5],q_); }
  if(s==1){ float back=step(U.x,.5), cu=(back>.5?U.x-.25:U.x-.75)*1.06; vec2 f=textureLod(uPlis,vec2(U.x,.5+.5*clamp((Rp.y-.96)/.54,.002,.998)) ,lod).rg; ink=f.r; sha=f.g;
    float k=uKit.z; float m=0.; if(k>.5&&k<1.5) m=smoothstep(-px,px,sin(U.x*6.2832*7.+1.57)*.03); else if(k>1.5&&k<2.5) m=smoothstep(-px,px,sin((Rp.y-1.)*52.)*.02); else if(k>2.5&&k<3.5) m=LN(Rp.y-1.29,.045); else if(k>3.5&&k<4.5) m=LN((Rp.y-1.24)*.86-Rp.x*1.13,.045); else if(k>4.5) m=smoothstep(-px,px,Rp.x); else if(k<-.5) m=smoothstep(.115,.115+px*1.5,abs(cu)); TR(m);
    float st=uKit.x>1.5?LN(abs(Rp.z)-.0165,.0072):uKit.x>.5?LN(Rp.z,.017):0.; TR(st*step(1.385,Rp.y)); TR(smoothstep(-px,px,Ny-1.4685)); ink=max(ink,LN(Ny-1.4675,.0014)*.9); ink=max(ink,LN(Rp.y-.9185,.0015)*.55);
    { float b_=smoothstep(-px,px,sin(U.x*62.832)*.015); if(k<.5||k>2.5&&k<4.5) TX(b_*ray*step(Ny,1.4685)); if(gros>0.&&Ny<1.4685) TX(LN((fract((Rp.y+(b_>.5?1.:-1.)*U.x*.93)/.022)-.5)*.0156,.0026)*.17*gros); if(pres>0.){ if(Ny>1.4685) TX(LN((fract(U.x*76.)-.5)*.0072,.0014)*.42*pres) else TX(LN((fract((Rp.y+(b_>.5?1.:-1.)*U.x*.93)/.0105)-.5)*.0074,.0011)*.20*pres) } } // bandes satinées ton sur ton, tissées en chevrons ; col à côtes
    if(back>.5){ vec2 q=vec2(.5-cu/.25,(Rp.y-1.15)/.235); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=textureLod(uAtlas,uNum.xy+q*uNum.zw,log2(px*1000.)); vec3 oc=uPal[1]; float ds=dot(abs(uPal[9]-oc),vec3(1.)); vec3 ol=uNumO; base=mix(base,ol,t.a); shd=mix(shd,ol*.72,t.a); base=mix(base,uPal[9],t.r*t.a); shd=mix(shd,uShd[9],t.r*t.a); ink*=1.-t.a*.6; plat=t.a; } }
    else { vec2 q=(vec2(cu,Rp.y)-vec2(-.062,1.335))/.026; float r=length(q), a=atan(q.x,q.y), star=cos(floor(.5+a/1.2566)*1.2566-a)*r; TR((1.-smoothstep(.55,.55+px/.026,star))*uKit.w); } }
  else if(s==2){ float axe=.152+.1358*(1.385-Rp.y), ang=fract(atan(Rp.z,lx-axe)/6.28318); vec2 f=textureLod(uPlis,vec2(.5+.5*clamp(ang,.004,.996),.25+.25*clamp((Ny-1.19)/.28,.01,.99)),lod).rg; if(Ny>1.187&&Ny<1.34) ink=f.r; float outr=step(axe,lx), z=Rp.z; float st=uKit.x>1.5?LN(abs(z)-.0165,.0072):uKit.x>.5?LN(z,.017):0.; TR(st*outr); { float b_=smoothstep(-px,px,sin(ang*31.416)*.0135), k=uKit.z; if(Ny>1.2235||Ny<1.187){ if(k<.5||k>2.5&&k<4.5) TX(b_*ray); if(gros>0.) TX(LN((fract((Ny+(b_>.5?1.:-1.)*ang*.42)/.022)-.5)*.0156,.0026)*.17*gros); if(pres>0.) TX(LN((fract((Ny+(b_>.5?1.:-1.)*ang*.42)/.0105)-.5)*.0074,.0011)*.20*pres) } else if(pres>0.) TX(LN((fract(ang*54.)-.5)*.0078,.0014)*.36*pres) } if(Ny>1.187){ float hem=1.-smoothstep(1.222-px,1.222+px,Ny); TR(hem*uKit.y); ink=max(ink,LN(Ny-1.2235,.0015)*.8*uKit.y); } else { TR(1.-smoothstep(.968-px,.968+px,Ny)); ink=max(ink,LN(Ny-1.13-.4*z*z,.002)*step(0.,z)*.8); } sha=step(lx,axe-.03)*step(Ny,1.31); if(uQui>.5&&uQui<1.5&&Rp.x<0.){ float b_=LN(Ny-1.270,.027)*step(.98,vDuv.x); base=mix(base,vec3(.60,.018,.014),b_); shd=mix(shd,vec3(.31,.008,.020),b_); ink=max(ink*(1.-b_),LN(abs(Ny-1.270)-.0275,.0016)*step(.98,vDuv.x)*.9); } } // brassard de capitaine, bras gauche
  else if(s==3){ float ang=sdx>0.?U.x:fract(.5-U.x); if(lx>.001&&Rp.y<.95){ vec2 f=textureLod(uPlis,vec2(.5*clamp(ang,.004,.996),.5*clamp((Rp.y-.62)/.36,.004,.996)),lod).rg; ink=Rp.y>.62?f.r:0.; sha=Rp.y>.62?f.g:0.; } float e=min(ang,1.-ang)*.86; TR((1.-smoothstep(.02-px,.02+px,e))*min(1.,uKit.x)*step(Rp.y,.95)); if(pres>0.) TX(LN((fract(U.x*72.)-.5)*.0094,.0012)*.16*pres) }
  else if(s==4){ vec2 f=textureLod(uPlis,vec2(.5+.5*clamp(U.x,.004,.996),.25*clamp((Rp.y-.04)/.38,.01,.99)),lod).rg; ink=f.r; float b=LN(Rp.y-.398,.0085)+LN(Rp.y-.372,.0085)*step(1.5,uKit.x); TR(min(1.,b)); ink=max(ink,LN(Rp.y-.3545,.0012)*.5); TX(smoothstep(-px,px,sin(U.x*188.5)*.0021)*.26*uTissu*smoothstep(.0058,.0026,px)*step(.075,Rp.y)) // côtes
    float kx=lx-.095, dos=step(.006,Rp.z), bas_=kx<.004?.236:.258, xx=kx-.004; float cv=Rp.y-bas_-xx*xx*22., tr_=clamp(1.-abs(xx)/.052,0.,1.); ink=max(ink,dos*LN(xx-(Rp.y-.30)*.08,.0013*clamp((Rp.y-.25)*26.,.2,1.))*step(.254,Rp.y)*step(Rp.y,.318)*.75); ink=max(ink,dos*LN(cv,.0022*tr_)*step(.02,tr_)*.85); sha=max(sha,dos*step(cv,0.)*step(-.026*tr_*tr_,cv)); }
  else if(s==0){ sha=smoothstep(-px,px,.03-abs(Rp.y-.675))*step(Rp.y,.72)+step(1.452+.55*max(0.,lx-.016)+max(0.,Rp.z)*.5,Rp.y)*step(lx,.09)*step(Rp.y,1.62)+step(1.172,Rp.y)*step(Rp.y,1.3); if(Rp.y>1.4&&Rp.y<1.505&&Rp.z<-.01&&lx<.08) ink=LN(lx-.010-(Rp.y-1.425)*.62,.0013)*step(1.428,Rp.y)*.75; if(Rp.y<.6&&Rp.y>.42){ float kx=lx-.095; ink=LN(Rp.y-.497+kx*kx*6.,.0017)*step(abs(kx),.03)*step(.01,Rp.z)+LN(Rp.y-.478-kx*kx*9.,.0016)*step(abs(kx),.024)*step(Rp.z,-.02); }
    if(Rp.y<.688&&Rp.y>.50){ float kx=lx-.095; vec2 g_=vec2(kx+.031,(Rp.y-.566)*.62); ink=max(ink,LN(length(g_)-.0215,.0014)*step(g_.y,.002)*step(g_.x,.016)*step(Rp.z,-.018)); ink=max(ink,LN(kx-.027-(Rp.y-.60)*.10,.0013)*step(.556,Rp.y)*step(Rp.y,.648)*step(Rp.z,-.02)*.8); // vaste interne, puis le trait du quadriceps
      float td=clamp((.585-Rp.y)*16.,0.,1.); ink=max(ink,LN(abs(kx+.002)-.020-(Rp.y-.5)*.10,.0017*td)*step(.508,Rp.y)*step(.02,td)*step(.018,Rp.z)*.9); ink=max(ink,LN(kx+.001-(Rp.y-.63)*.06,.0013)*step(.602,Rp.y)*step(Rp.y,.668)*step(.03,Rp.z)*.6); }
    if(Rp.y<.888&&Rp.y>.79&&lx>.145){ float zz=(Rp.z+.004)/.02142; ink=max(ink,LN((fract(zz+.5)-.5)*.02142,.0013)*step(abs(zz),1.6)*step(Rp.y,.866)); } if(Rp.y>1.6&&lx>.125){ float B_=(Rp.z+.012)*.8776+(lx-.1385)*.4794, V_=Rp.y-1.672; vec2 q=vec2(B_*.9872-V_*.1593,V_*.9872+B_*.1593), c_=q-vec2(.0195,.013); float e_=length(c_/vec2(.0225,.031)); ink=LN((e_-.66)*.024,.0011)*step(-.0125,dot(c_,vec2(.62,.78)))*.9;
      vec2 k_=(q-vec2(.0135,-.001))/vec2(.0080,.0135); sha=max(sha,smoothstep(.12,-.12,dot(k_,k_)-1.)); ink=max(ink,LN((length(k_)-1.)*.0095,.0010)*step(k_.x,.25)*step(-.9,k_.y)*.9); } }
  else if(s==7){ float tx=lx-.095; float lace=LN((fract((Rp.z+.012)/.026)-.5)*.026,.0042)*step(abs(tx),.022)*step(-.118,Rp.z)*step(Rp.z,-.012)*step(.045,Rp.y); base=mix(base,vec3(.96),lace); shd=mix(shd,vec3(.62,.68,.84),lace); float bar=LN(Rp.z*.8+Rp.y*.55-.012,.0085)*step(.03,abs(tx))*step(Rp.y,.085); base=mix(base,uPal[5],bar); shd=mix(shd,uShd[5],bar); }
  else if(s==10){ base=BARBE; shd=BARBE*.62; float a_=atan(Rp.x,-Rp.z); ink=LN((fract(a_*3.4+.25*sin(Rp.y*60.)+.5)-.5)*.05,.0011)*step(Rp.y,1.56)*step(.42,fract(sin(floor(a_*3.4+.5)*7.7)*43.7))*.8; }
  else if(s==9){ vec3 c_=U.x<.75?vec3(.62,.020,.014):U.x<1.5?vec3(.012,.011,.016):U.x<2.5?vec3(.80,.47,.09):U.x<3.5?vec3(.035,.24,.10):mix(vec3(.030,.013,.010),vec3(.17,.055,.016),step(.64,fract(sin(floor(atan(Rp.y-1.662,lx-.052)*2.6+Rp.z*21.)*7.3)*43.7))); base=c_; shd=c_*vec3(.52,.50,.62); if(U.x<.5) ink=LN((fract(Rp.x*150.+Rp.z*95.)-.5)*.0062,.0007)*step(Rp.y,1.553)*.8; } // boucles d'oreilles
  else if(s==8&&Rp.y<.022){ base=vec3(.50,.50,.58); shd=vec3(.34,.34,.44); }
  else if(s==8&&Rp.y>.6){ if(Rp.y<1.){ float zz=(Rp.z+.004)/.031; ink=LN((fract(zz+.5)-.5)*.031,.0015)*step(abs(zz),1.6)*step(Rp.y,.862); TR(step(.912,Rp.y)); } }
  
  else if(s==6&&U.x>=199.5){ float re_=dot(normalize(vNormal),normalize(vec3(-.42,.70,.58))); base=mix(base,uShine*1.35,step(.955-.03*fract((U.x-150.)*3.7),re_)*step(U.y,.86)*step(U.x,208.9)); if(U.x>208.9){ base*=.72; shd*=.8; } else HX(mche(fract(U.x)*12.+floor(U.x)*13.,(U.y-.25)*1.43)) } // boucles serrées : un éclat sur chaque tube, le fond plus sombre
  else if(s==6&&U.x>=29.5){ float w=(U.y-.25)/.75, g_=floor(U.x/1.0001), f=fract(U.x)*7.+.30*sin(Rp.y*31.+g_), i_=floor(f), h=fract(sin(i_*5.1+g_*3.3)*37.7), a=min(fract(f),1.-fract(f)), cl=smoothstep(1.62,1.18,Rp.y); base*=mix(vec3(1.),vec3(2.7,2.45,1.95),cl); shd*=mix(vec3(1.),vec3(2.45,2.2,1.8),cl);
    float elle=step(.5,uQui)*step(uQui,1.5), loin=smoothstep(.0046,.0022,px), l=(.085-.035*elle)*smoothstep(0.,.2,w-.10*h)*smoothstep(1.,.75,w); ink=max(ink,(1.-smoothstep(l-fwidth(f)*.6,l+fwidth(f)*.6,a))*step(.25,h)*step(.01,l)*(elle>.5?.55*loin:.85)); sha=(elle>.5?loin:1.)*step(elle>.5?.86:.66,h)*step(.08+.5*abs(fract(f)-.5),w); base=mix(base,uShine*1.15,step(h,.45+.13*elle)*step(abs(fract(f)-.5),.16+.12*elle)*max(step(abs(Rp.y-1.61-.05*h),.026),step(abs(Rp.y-1.805-.03*h),.016+.010*elle))); HX(mche(fract(U.x)*26.+1.1*sin(Rp.y*31.+g_)+g_*31.,w)) }
  else if(s==6&&U.x<-1.){ float w=U.y, u_=U.x*3., r_=floor(Rp.y*105.), g_=fract(sin(floor(u_+r_*.37)*12.9+r_*7.23)*43.7), pc=smoothstep(.0036,.0014,px), dent=abs(fract(u_*.5)-.5)*2., b_=smoothstep(-.012,.012,w-.985+.050*dent*(.5+.5*sin(U.x*4.7))); vec3 n_=normalize(Rp-vec3(0.,1.70,.01));
    base=mix(base,uShine,step(.905+.035*dent,dot(n_,vec3(-.50,.74,-.45)))*.5); float f_=.20*step(.86+.03*dent,w); base=mix(base,uPal[0],f_+(.50-f_)*b_); shd=mix(shd,uShd[0],f_+(.50-f_)*b_); // cheveux ras : reflet mat, bord fondu en petits poils
    ink=LN(fract(u_+r_*.37)-.5,.13)*step(.52,g_)*step(abs(fract(Rp.y*105.)-.5),.30)*(1.-b_)*pc*.42; }
  else if(s==6){ float w=U.y, az=atan(Rp.x,-Rp.z), q=az*2.6+.3, i_=floor(q), z=abs(fract(q)-.5), n=fract(sin(i_*7.3)*43.7); base=mix(base,uShine,step(.42,n)*step(abs(Rp.y-1.812-z*.03),.004+(.5-z)*.017)*step(w,.6)); HX(w<=.201?mche(U.x*4.+.35*sin(Rp.y*40.),w*5.):mche(U.x*10.,(w-.2)*1.25))
    if(w<=.201){ float f=fract(U.x), v=w*5., t=floor(U.x), h=fract(sin(t*5.1)*37.7), a=min(f,1.-f), l=.045*smoothstep(.55+.25*h,1.,v); ink=max(ink,(1.-smoothstep(l-fwidth(U.x)*.6,l+fwidth(U.x)*.6,a))*step(.55+.25*h,v)*(.8-.8*step(.75,uBarbe)*step(Rp.z,.02))); sha=step(Rp.y+abs(f-.6)*.05,1.60)*step(.0,Rp.z); } }
  else if(s>=11){ float jl=max(.0036,px*1.15); ink=(1.-.75*smoothstep(.0022,.0065,px))*(1.-smoothstep(.64,.78,dot(normalize(vNormal),normalize(vViewPosition))))*(1.-smoothstep(jl*.5,jl*.5+px,abs(Rp.y-1.527-jl*.5)))*(1.-smoothstep(.0,.045,Rp.z)); ink*=smoothstep(.028,.052,abs(Rp.x))*smoothstep(-.42,-.12,dot(normalize(vViewPosition),normalize(vHaut))); base=mix(base,shd*.62,.75*ink); shd=mix(shd,shd*.6,.75*ink); ink=0.; vec2 q=vec2(.5-atan(Rp.x,-Rp.z)*.142/.32,(Rp.y-1.5)/.32); float az=atan(Rp.x,-Rp.z); float jag=abs(fract(az*2.6+.2)-.5)*.05; sha=step(Rp.y,1.527)+smoothstep(-px,px,Rp.y-1.742-jag+step(1.5,uFringe)*.035)*min(1.,uFringe)+step(1.32,abs(az))*smoothstep(-px,px,.03-abs(Rp.y-1.7))*step(uQui,.5);
    vec3 sk0=base, sk1=shd; if(uBarbe>.75){ float A=abs(az), jg=(abs(fract(az*5.3+.3)-.5)-.25)*.010, top=1.603-.004*exp(-pow(A/.05,2.))-.012*smoothstep(.20,.36,A)*(1.-smoothstep(.40,.60,A))-.010*smoothstep(.40,.62,A)+.044*smoothstep(.74,1.14,A)+.103*smoothstep(1.13,1.27,A)+jg*smoothstep(.1,.5,A), hors=1.-step(A,1.0816)*step(.02,q.y)*step(Rp.z,0.), dt_=top-Rp.y; sk0=base; sk1=shd;
      float b=smoothstep(-px,px,top-Rp.y)*(1.-smoothstep(1.415-px*7.,1.415+px*7.,A+(Rp.y-1.6)*.5*step(1.6,Rp.y)+max(0.,1.588-Rp.y)*5.5+abs(fract(Rp.y*46.)-.5)*.045))*hors; base=mix(base,BARBE,b); shd=mix(shd,BARBE*.62,b); sha*=1.-b*.4; ink=LN(dt_*px/max(fwidth(dt_),1e-6),.0013)*hors*step(A,1.40)*(1.-smoothstep(.0022,.0055,px)); }
    else if(uQui>2.5){ float A=abs(az), jg=(abs(fract(az*8.1+.3)-.5)-.25)*.006+(abs(fract(az*19.+.6)-.5)-.25)*.004, top=1.606-.012*smoothstep(.10,.40,A)+.010*smoothstep(.46,.76,A)+.038*smoothstep(.72,1.06,A)+.125*smoothstep(1.02,1.18,A)+jg; // n° 4 : barbe courte et pleine, même densité des pattes au menton
      float b=smoothstep(-px,px,top-Rp.y)*(1.-smoothstep(1.41-px*7.,1.41+px*7.,A+max(0.,1.575-Rp.y)*4.+abs(fract(Rp.y*52.)-.5)*.04)), r_=floor(Rp.y*150.), u_=az*21.+r_*.37, g_=fract(sin(floor(u_)*12.9+r_*7.23)*43.7), p_=step(.34,g_)*step(abs(fract(u_)-.5),.17)*step(abs(fract(Rp.y*150.)-.5),.38)*smoothstep(.0034,.0013,px), v_=b*mix(.66,.94,smoothstep(top+.001,top-.013,Rp.y))+(1.-b)*p_*.55*smoothstep(top+.012,top+.001,Rp.y)*step(A,1.30);
      vec3 bb=BARBE*mix(1.,.55,p_*b); if(g_>.86) bb=mix(bb,BARBE*2.1,p_*b); base=mix(base,bb,v_); shd=mix(shd,bb*.60,v_); sha*=1.-b*.35; }
    else if(uQui>1.5){ float A=abs(az), jg=(abs(fract(az*7.3+.2)-.5)-.25)*.007+(abs(fract(az*17.+.6)-.5)-.25)*.003, top=1.543+.012*smoothstep(.08,.45,A)+.018*smoothstep(.45,.88,A)+.030*smoothstep(.80,1.10,A)+.095*smoothstep(1.10,1.23,A)+jg;
      float b=smoothstep(-px,px,top-Rp.y)*(1.-smoothstep(1.41-px*7.,1.41+px*7.,A+max(0.,1.575-Rp.y)*4.+abs(fract(Rp.y*52.)-.5)*.04)); vec3 bb=vec3(.045,.026,.018); float r_=floor(Rp.y*190.), u_=az*24.+r_*.37, g_=fract(sin(floor(u_)*12.9+r_*7.23)*43.7), p_=step(.38,g_)*step(abs(fract(u_)-.5),.16)*step(abs(fract(Rp.y*190.)-.5),.34)*smoothstep(.0030,.0012,px), v_=b*(.60+.22*p_)+(1.-b)*p_*.40*smoothstep(top+.013,top+.002,Rp.y)*step(A,1.30); base=mix(base,bb,v_); shd=mix(shd,bb*.6,v_); } // barbe de deux jours : même densité des pattes au menton (plus foncée au menton, elle faisait un bouc ; plus pâle partout, il n'avait plus qu'une moustache), petits poils au bord
    if(q.x>.02&&q.x<.98&&q.y>.02&&q.y<.98&&Rp.z<0.){ vec2 qb=q, fo=uFace.xy; if(uBou.z>0.&&q.y<.336){ fo=uBou.xy; float d=.309-q.y, h=.180, H=uQui>.5?.300:.212, s=uBou.w; if(d>0.&&d<H) qb.y=.309-(d<h*s?d/s:h+(d-h*s)*(H-h)/(H-h*s)); } // la bouche vient d'un autre visage du même joueur, ouverte de 0 à 1 ; le menton suit
      vec4 t=textureLod(uAtlas,fo+qb*uFace.zw,log2(px*1250.)); if(uPau.z>0.&&q.y>.379&&q.y<.753&&abs(q.x-.5)>.062) t=textureLod(uYeux,uPau.xy+vec2(q.x,(q.y-.379)/.375)*uPau.zw,log2(px*625.)); if(abs(q.x-(uBarbe>0.?.495:.525))<(uQui>.5&&q.y>.43?.07:uBarbe>0.?.11:.05)&&q.y>(uBarbe>.75?.352:uBarbe>0.?.34:.33)&&q.y<.56) t.a*=smoothstep(.42,.62,dot(normalize(vNormal),normalize(vViewPosition))); if(uBarbe>0.&&q.y<.43){ float w_=min(t.r,min(t.g,t.b)), kg=t.g-w_, kb=t.b-w_; vec3 re=pow(vec3(t.r,w_,w_),vec3(2.2)); base=mix(base,re+kg*sk0+kb*BARBE,t.a); shd=mix(shd,re*vec3(.8,.82,.94)+kg*sk1+kb*BARBE*.62,t.a); sha*=1.-kb*t.a*.4; } else { vec3 tc=pow(t.rgb,vec3(2.2)); base=mix(base,tc,t.a); shd=mix(shd,tc*vec3(.8,.82,.94),t.a); } } }
  if(mi>0.&&s<5&&Rp.y<1.40){ float c_=(Rp.y+.42*Rp.z+.30*Rp.x+.0022*sin(Rp.y*61.+Rp.z*47.))/(s==0?.0135:.0150), h_=fract(sin(floor(c_)*12.9898)*43758.5453), t_=1.-abs(fract(c_)-.5)*2.; hach=(t_*t_*(s==0?.34:.27)*h_*h_-.03)*mi*(1.-plat); } // le bord de l'ombre se défait en hachures
  sha=clamp(sha,0.,1.); 
`;
const TETE=.95;
const SANSCORPS='\nif(uMega>.5&&(vSlot<5.5||vSlot>6.5&&vSlot<10.5)&&vRest.y<1.47) discard;\n'; // le Méga-Foufoot ne garde que la tête, les cheveux et le cou : le reste est en armure
class Fighter {
  constructor({style='pics',pal,num=9,face=0,size=1}){
    this.group=new THREE.Group(); this.group.visible=false; this.u={ uPal:{value:null}, uShd:{value:null}, uKit:{value:new THREE.Vector4(0,0,0,0)}, uShine:{value:new THREE.Color()}, uNumO:{value:new THREE.Color()}, uAtlas:{value:atlas}, uPlis:{value:plis}, uNum:{value:numRect(num)}, uFace:{value:faceRect(face)}, uBou:{value:new THREE.Vector4(0,0,0,1)}, uPau:{value:new THREE.Vector4()}, uFringe:{value:['ras','gardien','brosse','criniere','raie','boucle','degarni','carre','frise','epis'].includes(style)?0:1}, uMega:{value:0}, uBarbe:{value:style==='criniere'?1:style==='boucle'?.5:style==='raie'||style==='degarni'||style==='carre'||style==='frise'||style==='epis'?.25:0}, uQui:{value:{carre:1,degarni:2,epis:3}[style]||0} }; /* uQui : le n° 6 (brassard), le n° 5 et le n° 4 (leurs barbes) */ this.pal=pal;
    const m=new THREE.MeshToonMaterial({gradientMap:ramp,side:THREE.DoubleSide,shadowSide:THREE.BackSide}); m.customProgramCacheKey=()=>'fighter';
    m.onBeforeCompile=s=>{ Object.assign(s.uniforms,this.u,LIT,{uCurve:K,uDroit:DROIT,uTissu:TISSU,uYeux:{value:yeux}});
      s.vertexShader='uniform float uDroit;attribute float aSlot;attribute vec2 aUv;flat varying float vSlot;varying vec2 vDuv;varying vec3 vRest,vHaut;\n'+curveGLSL+s.vertexShader.replace('#include <project_vertex>',CURVED+REDRESSE+'\nvHaut=(viewMatrix*modelMatrix*(bindMatrixInverse*(boneMatX*(bindMatrix*vec4(0.,1.,0.,0.))))).xyz;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSlot=aSlot; vDuv=aUv; vRest=position;');
      s.fragmentShader=TISSUGLSL+'uniform sampler2D uAtlas,uPlis,uYeux;uniform vec4 uNum,uFace,uKit,uBou,uPau;uniform float uFringe,uBarbe,uQui,uMega;uniform vec3 uPal[10],uShd[10],uShine,uNumO;flat varying float vSlot;varying vec2 vDuv;varying vec3 vRest,vHaut;\nfloat ax_(float y){return mix(.161,.205,clamp((1.42-y)/.5,0.,1.));}\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS)
        .replace('#include <color_fragment>',SANSCORPS+KITGLSL).replace(OUTLIGHT,celMain('base','shd','','(s>=11?-.34:.06+hach)').replace('fwidth(nl)','fwidth(nl-hach)').replace('rm*uRim.a','rm*uRim.a*.3').replace('lt=min(lt,','lt*=1.-sha; lt=min(lt,')+'\noutgoingLight=mix(outgoingLight,mix(outgoingLight*.32,vec3(.014,.009,.014),.6),ink*.88);'); };
    const geo=bodyOf(style), lg=style==='criniere', elle=style==='carre', flot=FLOTTE[style], R_=lg?[...REST,...TRESSE]:[...REST,...(elle?PENDANTS:[]),...(flot?FLOTS.map(q=>q.p):[])], P_=lg?[...PARENT,...TPAR]:[...PARENT,...(elle?[2,2]:[]),...(flot?[2,2,2,2]:[])]; this.bones=R_.map(()=>new THREE.Bone());
    R_.forEach((r,i)=>{ const p=P_[i]; const o=p<0?[0,0,0]:R_[p]; this.bones[i].position.set(r[0]-o[0],r[1]-o[1],r[2]-o[2]); if(p>=0) this.bones[p].add(this.bones[i]); });
    this.mesh=new THREE.SkinnedMesh(geo,m); this.ink=new THREE.SkinnedMesh(geo,inkBody); this.mesh.add(this.bones[0]); this.mesh.castShadow=true;
    this.group.add(this.mesh,this.ink); const sk=new THREE.Skeleton(this.bones); this.mesh.bind(sk); this.ink.bind(sk,this.mesh.bindMatrix);
    this.mesh.frustumCulled=this.ink.frustumCulled=false; this.group.scale.setScalar(size*(elle?.97:1)); scene.add(this.group);
    if(lg) this.tresses=[20,21,22,23].map((i,n)=>{ const a=TRESSE[n], z=n%2?TBOUT[n>>1]:TRESSE[n+1], d=new THREE.Vector3(z[0]-a[0],z[1]-a[1],z[2]-a[2]), l=d.length(); return {b:this.bones[i],par:this.bones[P_[i]],l,d:d.normalize(),av:n<2,bout:n%2,p:new THREE.Vector3(),v:new THREE.Vector3(),on:false}; }); if(lg) this.meche={ p:this.bones[20].position.clone(), a:0, v:0, h:0 };
    if(elle) this.tresses=[20,21].map(i=>({b:this.bones[i],par:this.bones[2],l:.09,m:.6,d:new THREE.Vector3(0,-1,0),av:false,bout:1,p:new THREE.Vector3(),v:new THREE.Vector3(),on:false})); this.epaule=elle?.92:1;
    if(flot) this.tresses=[...(this.tresses||[]),...FLOTS.map((q,i)=>{ const n=new THREE.Vector3(...q.n).normalize(), d=n.clone(); d.y-=.55; d.normalize(); return {b:this.bones[(elle?22:20)+i],par:this.bones[2],l:q.l,m:q.m*flot,n,d,o:new THREE.Vector3(...q.o),s:q.s,p:new THREE.Vector3(),v:new THREE.Vector3(),on:false}; })];
    this.main=0; this.big=[1,1,1]; this.J=new Float32Array(28); this.T=new Float32Array(28); for(const i of [4,6,18,19]) this.bones[i].rotation.order='XZY'; this.bones[2].scale.setScalar(TETE); this.ph=art()*6; this.act=null; this.visage=face; this.vie={g:1+floor(this.ph*1e5)%99991,cl:1+this.ph*.4,b:0,p:0,s:0,r:0,rt:1,rire:0,t:0,off:false}; this.base='run'; this.pace=1; this.lean=0; this.yaw=0; this.alt=0; this.hairV=0; this.hairA=0; this.rate=22;
  }
  set pal(p){ const c=shotOfPal(p), u=this.u; c.forEach((q,i)=>{ if(!i) q.copy(peau(q)); else if(i!==6){ const h=q.getHSL({},THREE.SRGBColorSpace); if(h.l>.9) q.setHSL(.125,.34,.925,THREE.SRGBColorSpace); else q.setHSL(h.h,h.s*.82,h.l*.87,THREE.SRGBColorSpace); } }); u.uPal.value=c; u.uShd.value=c.map((q,i)=>shadeOf(q,i===0)); const h=c[6], l=h.getHSL({},THREE.SRGBColorSpace); const nb=l.l<.13; u.uShine.value.setHSL(nb?.62:l.h,nb?.16:min(1,l.s*.8),nb?.27:min(.7,l.l*1.25+.05),THREE.SRGBColorSpace); u.uKit.value.set(...(p.kit||[1,1,0,0])); const n=c[9].getHSL({},THREE.SRGBColorSpace); u.uNumO.value.set(n.l>.6?0x10183a:0xffffff); }
  set face(i){ this.visage=i; this.u.uFace.value=faceRect(i); }
  play(name,d,o={}){ this.act={name,d,t:0,...o}; }
  get on(){ return this.group.visible; } set on(v){ this.group.visible=v; }
  tick(dt){ pose(this,dt); if(this.epaule!==1) for(const i of [4,6,18,19]) this.bones[i].position.x*=this.epaule; }
}
