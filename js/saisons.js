'use strict';
/* ============ 6 quinquies. Les saisons ============
   Pour la balade (balade.js) et pour les matchs, où chaque niveau a la sienne (lieuDe) : la même toile, le même dessin, d'autres feuillages ; de la neige au sol, des pétales, des feuilles ou des flocons dans l'air.
   Chaque lieu a sa saison d'origine (LIEUX[k].saison) : peint dans celle-là, il garde le dessin de stades.js. PEINT.s est alors nul. */
const SAISONS=[{ n:'Printemps', lever:6.6, coucher:20, haut:.86 },{ n:'Été', lever:5.6, coucher:21.4, haut:.96 },{ n:'Automne', lever:7.4, coucher:18.8, haut:.72 },{ n:'Hiver', lever:8.4, coucher:17.3, haut:.52 }];
const PEINT={ s:null }, HIVER=3, hexa=c=>'#'+c.toString(16).padStart(6,'0'), lisse=(a,b,k)=>hexa(melange(parseInt(a.slice(1),16),parseInt(b.slice(1),16),k));
/* ---- les couleurs des toiles ---- */
const VERDURE=[['#a3cb6c',.30],['#4a9440',.30],['#c79a48',.50],['#edf2f5',.86]];
const pre=(c,k=1)=>PEINT.s===null?c:lisse(c,VERDURE[PEINT.s][0],VERDURE[PEINT.s][1]*k); // l'herbe et les collines
const neige=(c,k=.86)=>PEINT.s===HIVER?lisse(c,'#f1f5f8',k):c; // ce qui blanchit seulement l'hiver : les toits, les chemins
// un feuillage garde le même tableau de quatre tons ; ses quatre saisons sont rangées dessus. null : l'arbre est nu
const saisonne=(T,...an)=>Object.assign(T,{an}), feuilles=T=>PEINT.s===null||!T.an?T:T.an[PEINT.s];
const CONIFERE=['#2b4a58','#456a70','#b4c8d4','#f3f6f7'];
/* un arbre d'hiver : des branches qui se divisent, un filet de neige dessus. Il tire au sort de son côté : les maisons d'à côté ne bougent pas d'une saison à l'autre */
function branchages(K,x,y,l,h){ const q=mulberry(floor(abs(x)*91+l*37+h*13)), L=[], va=(a,b,t,g,e,n)=>{ const c=a+sin(t)*g, d=b+cos(t)*g; L.push([a,b,c,d,e]); if(n) for(let i=-1;i<2;i++) if(i||q()<.7) va(c,d,t+i*(.42+q()*.2)+(q()-.5)*.24,g*(.60+q()*.16),e*.6,n-1); };
  K.c.globalAlpha=.20; for(let i=0;i<9;i++) K.rond(x+(q()-.5)*l*.62,y+(q()-.4)*h*.56,l*.2,h*.17,i%2?'#8f8a9c':'#aeb6c4'); K.c.globalAlpha=1; for(const t of [-.62,-.12,.44]) va(x,y-h*.42,t,h*.34,l*.030,3); K.c.lineCap='round';
  for(const [a,b,c,d,e] of L) K.trait([[a,b],[c,d]],'#4b3f50',max(.07,e)); for(const [a,b,c,d,e] of L) if(abs(c-a)>.12*abs(d-b)) K.trait([[a,b+e*.5+.03],[c,d+e*.4+.03]],'#f4f7f8',max(.06,e*.55)); K.c.lineCap='butt'; }
// le bonhomme de neige remplace la nappe du pique-nique
function bonhomme(K,x,y,f){ K.rond(x+.3,y-.75,1.7,.28,'#7f9ab444'); K.rond(x,y,1.15,1.05,'#f6f8f8',.1); K.rond(x+.42,y-.12,.62,.82,'#c9d8e666'); K.rond(x,y+1.42,.78,.74,'#f8fafa',.1); K.rond(x+.3,y+1.34,.4,.56,'#c9d8e666'); K.rect(x-.72,y+.72,1.44,.32,f,.07); K.rect(x+.22,y-.1,.34,.9,f,.07); for(const d of [-.26,.24]) K.rond(x+d,y+1.58,.08,.1,ENCRE); K.poly([[x,y+1.42],[x+.72,y+1.3],[x+.02,y+1.24]],'#e08a34',.05); K.rect(x-.78,y+1.98,1.56,.16,'#35466f',.06); K.rect(x-.5,y+2.1,1,.72,'#35466f',.07); for(const s of [-1,1]) K.trait([[x+s*.95,y+.4],[x+s*1.75,y+1.05]],'#5a4450',.11); }
/* la ceinture d'arbres du grand stade, dessinée dans monde.js */
const CIMESA=[['#93c0d6','#72ac9a','#5a9f66','#4a9052'],['#7fb8d8','#4f97a8','#2f7f5a','#1f6a44'],['#a4b8c4','#a8946e','#b8743f','#96502f'],['#c2d4e0','#d6e2ea','#e6eef2','#f3f6f8']], cimesT={ s:-1, t:null, m:trees.material.uniforms.map.value };
function cimesDe(s){ const U=trees.material.uniforms.map, T=cimesT; if(s===null){ U.value=T.m; T.t?.dispose(); T.t=null; T.s=-1; return; } if(T.s===s) return; T.t?.dispose(); T.s=s; U.value=T.t=canvasTex(2048,256,(c,w,h)=>cimes(c,w,h,CIMESA[s])); }

/* ---- la lumière et le sol ---- */
const TONS=[null,{ top:[0x0b4f96,.25], mid:[0x2a8fc4,.20], g1:[0x3a8a30,.18], g2:[0x2f7628,.18] },{ low:[0xecd0a0,.30], mid:[0x7aa0a8,.22], g1:[0x7d7a3a,.38], g2:[0x6b6a34,.38], g3:[0xb39a56,.38], key:[0xfff0d8,.4], haze:[0xb8ac98,.25] },{ top:[0x4a7aa6,.36], mid:[0x98bccd,.38], low:[0xe2e8ea,.42], g1:[0x6f8f7c,.40], g2:[0x648572,.40], g3:[0xa9bcae,.45], crowd:[0xe2e8f0,.25], key:[0xf4f7ff,.4], cl:[0xf4f6f6,.4] }];
const tonDe=(T,s)=>{ const D=TONS[s], j=1-max(T.stars,T.lamp*.7); if(!D||j<=0) return T; const o={...T}; for(const c in D) o[c]=melange(T[c],D[c][0],D[c][1]*j); return o; }; // à la lumière du jour seulement : la nuit garde la sienne
const JONCHEE=[{ n:.30, c:[0xf0bccb,0xf7d9e0,0xe6a3b8] },{ n:0, c:[0,0,0] },{ n:.62, c:[0xb8452e,0xd9853a,0xdcb04a] },{ n:0, c:[0,0,0] }], PAQUERETTES=[1,.55,0,0], ORANGE=0xff9a3c; // ce qui jonche l'herbe, et la part des fleurs
const SOLN=new THREE.Color(), BLANC=new THREE.Color();
// T : la lumière du moment ; s nulle : on range tout ; deblai : en match, l'herbe perce davantage au milieu du terrain
function solDeSaison(s,T,deblai=0){ const n=s===HIVER?1:0, J=s===null?null:JONCHEE[s]; G.uNeige.value=n; if(typeof TRACES!=='undefined'){ TRACES.neuf=true; TRACES.reste=0; } /* neige fraîche à chaque niveau */ G.uDeblai.value=deblai; G.uJonche.value=J?J.n:0; if(s===null) return; SOLN.set(T.crowd); const m=max(SOLN.r,SOLN.g,SOLN.b); BLANC.set(0xf2f6fa); G.uNeigeC.value.copy(SOLN).multiplyScalar(1/max(m,.01)).lerp(deblai?BLANC.set(0xe2ecfd):BLANC,deblai?.86:.45).multiplyScalar(min(1,m*1.32)); /* au couchant, la neige du match reste de la neige, pas du sable */ J.c.forEach((c,i)=>G.uFeuil.value[i].set(c).multiply(SOLN).multiplyScalar(1.15)); if(n){ G.uBordA.value.lerp(G.uNeigeC.value,.9); G.uBordB.value.lerp(G.uNeigeC.value,.8); } }

/* ---- ce qui flotte dans l'air : 0 pétales, 1 lucioles, 2 feuilles, 3 flocons ---- */
const SEME={ uT:{value:0}, uDe:{value:new THREE.Vector2()}, uMi:{value:new THREE.Vector3()}, uN:{value:0}, uQ:{value:0}, uSc:{value:0} /* le terrain qui défile */, uPr:{value:0} /* 1 en match : rien ne passe tout près de l'œil, devant le ballon */, uLu:{value:new THREE.Color(1,1,1)}, uPx:{value:.001}, uCurve:K };
const semis=(()=>{ const N=1500, g=new THREE.InstancedBufferGeometry(), r=mulberry(53), A=()=>{ const a=new Float32Array(N*4); for(let i=0;i<a.length;i++) a[i]=r(); return new THREE.InstancedBufferAttribute(a,4); }; g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0]),3)); g.setIndex([0,1,2,0,2,3]); const S1=A(); for(let i=0;i<N;i++) S1.array[i*4+3]=(i+.5)/N; g.setAttribute('aS',S1); g.setAttribute('aR',A()); g.instanceCount=N;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:SEME, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aS,aR;uniform float uT,uN,uQ,uSc,uPr,uPx,uCurve;uniform vec2 uDe;uniform vec3 uMi;varying vec2 vP;varying vec3 vI;
    void main(){ vP=position.xy; vI=vec3(aR.x,aR.y,0.); gl_Position=vec4(2.,2.,2.,1.); if(aS.w<uN){ float D=uQ>2.5?30.:26., H=uQ>2.5?12.:9., v=uQ<.5?.50+.35*aR.x:uQ<2.5?.80+.55*aR.x:1.05+.8*aR.x;
      vec2 o=uDe*(.6+.8*aR.y)*(uQ>.5&&uQ<1.5?.12:1.)+vec2(sin(uT*(.7+aR.z)+aR.w*6.28),cos(uT*(.6+aR.x)+aR.z*6.28))*(.30+.45*aR.y); o.y+=uSc; vec3 p; p.xz=uMi.xz+mod(aS.xz*D+o-uMi.xz,D)-D*.5; p.y=H-mod(aS.y*H*5.+uT*v,H);
      float t=.055+.03*aR.y, al=smoothstep(.02,.35,p.y)*smoothstep(H,H-1.,p.y); if(uQ>.5&&uQ<1.5){ p.y=.22+1.7*aS.y*aS.y+.28*sin(uT*(.5+aR.x)+aR.y*6.28); t=.20+.08*aR.z; al=pow(.5+.5*sin(uT*(1.1+1.2*aR.x)+aR.w*6.28),3.); } if(uQ>1.5) t=.095+.055*aR.y; if(uQ>2.5) t=.030+.050*aR.y*aR.y;
      vec3 e=p-cameraPosition; float L=length(e); t=max(t,L*uPx*(uQ>2.5?1.1:1.3)); al*=smoothstep(max(uQ>1.5&&uQ<2.5?3.2:1.4,uPr*4.6),max(uQ>1.5&&uQ<2.5?5.2:3.,uPr*7.4),L)*(1.-smoothstep(D*.42,D*.52,distance(p.xz,uMi.xz)));
      float a=uT*(.8+1.9*aR.x)*(aR.y>.5?1.:-1.)+aR.w*6.28, f=uQ<.5||(uQ>1.5&&uQ<2.5)?.30+.70*abs(cos(uT*(1.3+aR.z*1.8)+aR.x*6.28)):1.; vec2 q=vP*t; if(uQ<.5||uQ>1.5){ q.y*=f; q=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a)); }
      p+=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*q.x+vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*q.y; vI.z=al; vec4 wp=vec4(p,1.); vec2 k=wp.xz-cameraPosition.xz; wp.y-=dot(k,k)*uCurve; gl_Position=projectionMatrix*viewMatrix*wp; } }`,
    fragmentShader:`varying vec2 vP;varying vec3 vI;uniform float uQ;uniform vec3 uLu;void main(){ vec2 p=vP; float a=0.; vec3 c=vec3(1.);
      if(uQ<.5){ float r=length(p*vec2(1.,1.45)+vec2(0.,.15*p.x*p.x)); a=1.-smoothstep(.80,1.,r); a*=1.-step(.62,p.x)*(1.-smoothstep(.06,.16,abs(p.y))); c=mix(vec3(.93,.60,.71),vec3(.98,.86,.90),vI.x*.7+.3*smoothstep(-1.,1.,p.x))*uLu; }
      else if(uQ<1.5){ float r=length(p); a=exp(-r*r*9.)*.55+(1.-smoothstep(.10,.20,r)); c=mix(vec3(.78,.95,.35),vec3(1.,1.,.82),1.-smoothstep(.0,.22,r)); a*=1.-smoothstep(.8,1.,r); }
      else if(uQ<2.5){ float t=atan(p.y,p.x), r=length(p)/(.62+.26*abs(cos(t*2.5))*abs(cos(t*2.5))+.10*cos(t)); a=1.-smoothstep(.88,1.,r); float h=vI.x; c=h<.34?vec3(.70,.16,.09):h<.62?vec3(.84,.38,.10):h<.84?vec3(.86,.58,.16):vec3(.52,.22,.12); c*=(.86+.24*step(0.,p.y))*uLu; c*=1.-.35*(1.-smoothstep(.0,.07,abs(p.y)))*step(-.5,p.x); }
      else { a=1.-smoothstep(.45,1.,length(p)); c=mix(vec3(.86,.91,.97),vec3(1.),vI.x)*uLu; }
      a*=vI.z; if(a<.02) discard; gl_FragColor=vec4(c,a);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=17; m.visible=false; scene.add(m); return m; })();
const DROITE=new THREE.Vector3();
/* q : quoi, n : combien (0 à 1), vent : mètres par seconde. Tout part vers la droite de l'écran, comme les drapeaux */
function semisTick(rt,q,n,vent,T){ semis.visible=n>.004; if(!semis.visible) return; SEME.uPr.value=S.bal?0:1; SEME.uQ.value=q; SEME.uN.value=n; SEME.uT.value=(S.clock||0)%3600; const M=camera.matrixWorld.elements; DROITE.set(M[0],0,M[2]).normalize(); SEME.uDe.value.x+=DROITE.x*vent*rt; SEME.uDe.value.y+=DROITE.z*vent*rt; camera.getWorldDirection(SEME.uMi.value).setY(0).normalize().multiplyScalar(q===HIVER?12:10).add(camera.position); SEME.uPx.value=2*Math.tan(camera.fov*PI/360)/max(320,innerHeight); SEME.uLu.value.set(T.crowd).multiplyScalar(q===HIVER?1.3:1.22); }
/* En match : quelques pétales, quelques feuilles, la neige qui tombe quand il pleuvrait. Tout défile avec le terrain, un peu moins vite que lui */
const AIR=[.05,0,.045,.03], AIRV={ z:0, tombe:.75 };
function saisonAir(rt){ if(S.bal) return; const s=S.sai, on=s!=null&&!S.demo&&!S.lab&&S.phase!=='super', n=!on||S.eau?0:s===HIVER&&S.neige?AIRV.tombe:AIR[s]*(calm?.5:1), D=s===HIVER?30:26, d=S.scroll-AIRV.z; AIRV.z=S.scroll; SEME.uSc.value=(SEME.uSc.value+(d>0&&d<5?d*.7:0))%D; semisTick(rt,s??0,n,[.7,.1,1.1,.55][s??0]*(calm?.4:1),S.T); }
