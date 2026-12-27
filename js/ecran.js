'use strict';
/* ============ 11. Affichage ============ */
const fmt=n=>n.toLocaleString(LOC), touch=()=>document.body.classList.contains('touch');
function pop(t,sub,col){ if(S.demo) return; const e=$('pop'); e.textContent=t; if(sub){ const s=document.createElement('small'); s.textContent=sub; e.append(s); } e.style.color=col; e.classList.toggle('mal',col==='#ff3b30'); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function card(t,r,eau){ const e=$('card'), d=e.querySelector('div'), p=rivalPal(r,RIVALS.indexOf(r)), k=$('cardc'); e.style.setProperty('--a',r.a); e.style.setProperty('--b',r.b); drawCut(k.getContext('2d'),k.width,k.height,{skin:p[0],hair:p[6],num:3+RIVALS.indexOf(r),idx:RIVALS.indexOf(r),iris:r.a,mean:true}); d.textContent=t; const s=document.createElement('small'); s.textContent=`contre ${r.n}`+(eau?', sous la pluie':''); d.append(s); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
function cutin(n){ const e=$('cut'), d=me().d, hex=v=>'#'+v.toString(16).padStart(6,'0'); e.style.setProperty('--skin','#'+peau(d.skin).getHexString()); e.style.setProperty('--hair',hex(d.hair)); e.style.setProperty('--glow',SHOTS[n].glow); e.style.setProperty('--deep',hex(SHOTS[n].bg[1])); e.querySelector('h2').textContent=SHOTS[n].name; const k=$('cutc'); drawCut(k.getContext('2d'),k.width,k.height,d); e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }
const STAR='M20 2.5l5.3 11 12 1.6-8.8 8.3 2.2 12L20 29.6 9.3 35.4l2.2-12L2.7 15.1l12-1.6z', BALL='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#1a2446" stroke-width="2.4"/><path d="M12 7.4l4.4 3.2-1.7 5.1H9.3l-1.7-5.1z" fill="#1a2446"/></svg>';
const etoileTex=canvasTex(128,128,c=>{ c.scale(3.2,3.2); const p=new Path2D(STAR); c.lineJoin='round'; c.lineWidth=5; c.strokeStyle='#0b1230'; c.stroke(p); c.lineWidth=2.4; c.strokeStyle='#fff'; c.stroke(p); c.fillStyle='#f0bf3a'; c.fill(p); });
$('lives').innerHTML=BALL.repeat(3);
function buildTrack(){ $('track').innerHTML='<i></i>'.repeat(S.total)+'<svg viewBox="0 0 26 20" fill="none" stroke="#fff" stroke-width="2.6"><path d="M2 19V3h22v16"/><path d="M8 4v14M13 4v14M18 4v14M3 9h20M3 14h20" stroke-width="1" opacity=".7"/></svg>'; for(let i=0;i<S.done;i++) pip(i,1); }
function pip(i,q){ const e=$('track').children[i]; if(e&&e.tagName==='I') e.className=q===2?'top':'ok'; }
const shown={}; const put=(k,v,f)=>{ if(shown[k]!==v){ shown[k]=v; f(v); } };
const key=k=>`<kbd>${k}</kbd>`;
const twice=w=>w&&closed(w)&&!S.learn.out;
// avant la surface : à qui donner le ballon
function donneHint(){ if(body.on&&!S.stars&&!pretProche()) return null; if(S.stars) return ['b','Garde le ballon : super tir prêt !']; const m=mates.filter(pretM).sort((a,b)=>abs(a.i-S.carrier)-abs(b.i-S.carrier))[0]; return m?['b',`Donne le ballon à ${m.d.nom} : super tir prêt !`]:['','Choisis ton tireur']; }
function hintText(){ const w=head(), t=touch(); if(body.on) return bodyHint(w); if(S.phase==='attack'&&w&&S.ball.mode==='feet'){ const close=w.ttc<S.R.perfect+.1;
    if(S.tut<2) return close?['b',t?'Glisse vers un coéquipier':`${key('←')} ${key('→')} Passe !`]:['','Laisse venir le défenseur'];
    if(w.parti&&S.learn.saut<4&&(S.learn.sauts||0)<3) return w.ttc<=S.R.good?['b',t?'Glisse vers le bas : saute !':`${key('↓')} Saute !`]:['b','Tacle glissé ! Prépare-toi à sauter'];
    if(twice(w)) return close?['b',t?'Glisse vers le haut : lob !':`${key('↑')} Lobe la défense !`]:['','Voisins marqués : lobe vers un coéquipier plus loin'];
    if(w.marks.size&&!S.learn.mark) return ['','Croix rouge : ce coéquipier est marqué']; }
  if(S.phase==='box'&&!S.duel&&S.ball.mode==='feet') return donneHint();
  if(S.phase==='box'&&S.duel){ if(S.stars&&!S.learn.sup) return ['b',t?'Glisse vers le haut : super tir':`${key('↑')} Super tir`]; if(!S.learn.shot) return ['b',S.duel.step?(t?'Touche : la hauteur':`${key('Espace')} La hauteur`):(t?'Touche : le côté':`${key('Espace')} Le côté`)]; if(S.R.wall&&!S.learn.dec&&!S.duel.pen) return ['',t?'Glisse sur le côté pour te décaler':`${key('←')} ${key('→')} pour te décaler`]; }
  return null; }
function bodyHint(w){ if(S.phase==='attack'&&w&&S.ball.mode==='feet'){ const close=w.ttc<S.R.perfect+.1;
    if(S.tut<2) return close?['b',body.feet?'Passe du pied vers un coéquipier !':'Tends le bras vers un coéquipier !']:['','Laisse venir le défenseur'];
    if(w.parti) return ['b',w.ttc>S.R.good?'Tacle glissé ! Prépare-toi':closed(w)?'Saute !':'Saute, ou passe !'];
    if(closed(w)) return ['b',w.ttc>S.R.good?'Marqués ! Prépare un lob':!body.feet?'Lève les deux bras !':body.g.t-(body.g.upAt??-9)<.4?'Maintenant, le pied !':'Lobe : passe, pied bien haut !']; // à chaque fois : de loin, les croix rouges ne suffisent pas
    if(w.marks.size&&!S.learn.mark) return ['','Croix rouge : ce coéquipier est marqué']; }
  if(S.phase==='box'&&!S.duel&&S.ball.mode==='feet') return donneHint();
  if(S.phase==='box'&&S.duel){ if(S.duel.ready) return ['b','Frappe !']; if(!S.stars&&!S.learn.shot) return ['b',body.feet?'Frappe vers un côté du but, loin du gardien':'Lève un bras : le ballon part de ce côté']; if(body.feet&&!S.stars&&dosee()&&!(S.learn.dose>1)) return ['b','Dose ton geste : trop large, le ballon sort']; }
  return null; }
const ceilPct=v=>Math.ceil(v*20)*5;
function hud(){ if(S.demo) return; put('cine',S.phase==='super'||S.phase==='faute'||(S.phase==='goal'&&S.party),v=>$('hud').classList.toggle('cine',v));
  put('lvl',S.level,v=>$('lvl').textContent=`Niveau ${v}`); put('riv',S.rival.n,v=>$('riv').textContent=v); put('score',S.score,v=>$('score').textContent=fmt(v));
  put('lives',S.lives,v=>[...$('lives').children].forEach((e,i)=>e.classList.toggle('off',i>=v)));
  jaugesHud();
  put('chain',S.combo>2?S.combo:0,v=>$('chain').innerHTML=v?`<small>à la suite</small>${v} passes`:'');
  const h=hintText(); if(h&&h[1].startsWith('Croix')&&S.t>4) S.learn.mark=1; put('hint',h?h.join('|'):'',()=>{ const e=$('hint'); e.style.opacity=h?1:0; if(h){ e.className=(h[0]?'big':'')+(body.on?' cam':''); e.innerHTML=h[1]; } });
  put('chute',!!me().down&&(S.phase==='lost'||S.phase==='faute'),v=>$('hud').classList.toggle('chute',v)); put('remonte',S.phase==='attack'||(S.phase==='box'&&!S.duel),v=>$('feint').classList.toggle('range',!v));
  put('feint',S.feint>0?ceilPct(S.feint/(body.on?1.2:CFG.feintCd)):0,v=>{ $('feint').style.setProperty('--p',100-v+'%'); $('feint').classList.toggle('wait',v>0); });
  put('sup',S.phase==='box'&&S.stars>0&&!!S.duel&&!body.on,v=>$('superb').hidden=!v);
  const D=S.duel, n=S.phase==='box'&&D?.body&&D.t>.3&&S.stars?poseFor(S.stars)[2]:0, go=!!D?.ready, P=$('poseb'); put('pose',n+'/'+S.stars+go,()=>{ P.hidden=!n; if(!n) return; P.classList.toggle('go',go); P.style.setProperty('--c',SHOTS[S.stars].glow); P.innerHTML=`${figure(go?0:n)}<span><b>${go?'Frappe !':SHOTS[S.stars].name}</b>${go?'Vise un côté du but, prends ton temps':poseFor(S.stars)[1]}</span>`; });
  if(n) put('posep',Math.round((go?clamp(1-D.aimT/CHARGE.aim):clamp(D.hold/CHARGE.hold))*50)*2,v=>P.style.setProperty('--p',v+'%')); } // la carte se remplit pendant la pose, puis se vide : c'est le temps qui reste pour frapper
const figure=n=>`<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="50" cy="24" r="9" fill="currentColor" stroke="none"/><path d="M50 40V64M50 64L38 92M50 64L62 92${['','M50 42L72 8M50 42L34 62','M50 42H12M50 42H88','M50 42L26 8M50 42L74 8'][n]}"/></svg>`;

/* ============ 12. Caméra ============ */
const cam={ p:new THREE.Vector3(0,1.6,6), l:new THREE.Vector3(0,1.3,-8), f:52, D:5.6, base:50, tall:1 }, tp=new THREE.Vector3(), tl=new THREE.Vector3();
// « ! » au-dessus du défenseur : le moment de jouer, dessiné en aplat, sans clignoter
let alerteT=0; const signe=col=>canvasTex(128,200,(c,w,h)=>{ const P=()=>{ c.beginPath(); c.moveTo(40,16); c.lineTo(100,10); c.lineTo(80,124); c.lineTo(50,126); c.closePath(); c.moveTo(82,160); c.ellipse(62,160,20,19,0,0,7); }; c.lineJoin='round'; P(); c.strokeStyle='#0b1230'; c.lineWidth=22; c.stroke(); P(); c.strokeStyle='#fff'; c.lineWidth=9; c.stroke(); P(); c.fillStyle=col; c.fill(); }), SIGNES=[null,signe('#e0b040'),signe('#e2512c')], alerte=new THREE.Sprite(new THREE.SpriteMaterial({ depthTest:false, transparent:true, map:SIGNES[1] })); /* jaune : il arrive ; vermillon et plus grand : il s'est jeté de loin */ alerte.renderOrder=20; alerte.visible=false; scene.add(alerte);
/* La pellicule : l'image finie est « filmée » — contours un peu fondus, couleurs qui bavent, halo des blancs, grain vivant à 12 images par seconde */
const film={ on:true, scene:new THREE.Scene(), cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1), rt:new THREE.WebGLRenderTarget(4,4,{samples:4,colorSpace:THREE.SRGBColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}), raw:renderer.render.bind(renderer) };
film.u={ t:{value:film.rt.texture}, uP:{value:new THREE.Vector2(1,1)}, uG:{value:0}, uL:{value:5} };
{ const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:film.u, depthTest:false, depthWrite:false, vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vU;uniform sampler2D t;uniform vec2 uP;uniform float uG,uL;
  vec3 S(vec3 c){ c=clamp(c,0.,1.); return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); }
  float Y(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
  float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.); }
  float gr(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y)-.5; }
  void main(){ vec2 d=uP*.62; vec3 a=texture2D(t,vU).rgb, b=(texture2D(t,vU+d).rgb+texture2D(t,vU-d).rgb+texture2D(t,vU+vec2(d.x,-d.y)).rgb+texture2D(t,vU+vec2(-d.x,d.y)).rgb)*.25;
  vec3 c=S(mix(a,b,.6)), w=S(textureLod(t,vU+vec2(uP.x*.9,0.),uL-2.6).rgb), g=S(textureLod(t,vU,uL).rgb); float y=Y(c);
  c=y+mix(c-y,w-Y(w),.42);                                             // la couleur bave un peu, pas le trait
  c+=(1.-c)*max(g-.52,0.)*vec3(.30,.26,.20);                            // halo des blancs
  vec2 q=vU/uP; c+=(gr(q*.95+uG*vec2(37.,17.))*.6+gr(q*.42+uG*vec2(11.,29.))*.4)*.055*(1.-.55*y); // grain
  c*=1.-.16*dot(vU-.5,vU-.5)*2.; gl_FragColor=vec4(c,1.); }` })); m.frustumCulled=false; film.scene.add(m); }
renderer.render=(s,c)=>{ if(!film.on||s!==scene||renderer.getRenderTarget()) return film.raw(s,c); film.u.uG.value=floor((S.clock||0)*12)%64; renderer.setRenderTarget(film.rt); film.raw(s,c); renderer.setRenderTarget(null); film.raw(film.scene,film.cam); };
film.size=()=>{ const v=BG.uRes.value, k=v.y/(v.x<v.y?1180:720); film.rt.setSize(v.x,v.y); film.u.uP.value.set(k/v.x,k/v.y); film.u.uL.value=Math.log2(k*26); };

function resize(){ const w=innerWidth,h=innerHeight,a=w/h; renderer.setPixelRatio(min(devicePixelRatio||1,S.dpr||(film.on?1.6:2))); renderer.setSize(w,h,false); TRAIT.value=max(.0016,1.2/(h*renderer.getPixelRatio())); camera.aspect=a; S.gapX=S.demo?2.1:a<.8?2.8:a<1.15?3.2:3.8; cam.tall=a<1?clamp(1/a*.72,1,1.5):1; cam.D=a>=1.3?5.6:lerp(8.4,5.6,clamp((a-.46)/.84)); cam.base=clamp(2*Math.atan((S.gapX+.85)/((cam.D+3.2)*a))*180/PI,50,68); FX.uA.value=a; BG.uBg.value.w=a; renderer.getDrawingBufferSize(BG.uRes.value); film.size(); S.cam.cut=true; }
function aimCamera(rt){ const m=me(), b=S.ball, u=S.sup, T=cam.tall; let rate=6, fov=cam.base, roll=0;
  tp.set(m.x*.93,2,cam.D); tl.set(m.x*.93,1.32,-9);
  if(S.eq&&S.demo) [fov,roll,rate]=cadreEquipe();
  else if(S.demo){ const n=camera.aspect<1; tp.set(m.x+(n?.25:.35),n?.62:.5,m.z-(n?7.4:5.1)); tl.set(m.x+(n?0:1.05),n?.10:1.2,m.z); fov=n?46.5:36; roll=n?0:-.05; rate=2.2; } // l'accueil les montre de face
  else if(S.phase==='intro'&&!S.ready){ return cam.last?.(); }
  else if(S.phase==='tour'||S.phase==='bilan'){ const g=S.phase==='bilan', d=(g?4.6:3.1)*T; const large=innerWidth>innerHeight, bas=innerHeight<481; tp.set((g?large?1.5:.3:.55)+.18*sin(S.t*.5),g?1.0:1.25,m.z-d); tl.set(g?large?bas?1.75:1.3:0:-.42,g?large?1.25:.62:T>1.2?1.05:1.18,m.z); fov=g?42:38; roll=.02; rate=60; }
  else if(S.phase==='faute'&&S.fa.plan){ const v=cadreFaute(T); fov=v.fov; roll=v.roll; rate=v.rate; }
  else if((S.phase==='lost'||S.phase==='faute')&&m.down){ const o=m.sens||1, q=S.lostWave?.r, e=(q&&!q.free?clamp((q.x-m.x)*.5,-1.3,1.3):o*.6)*(T>1?.45:1); tp.set(m.x+e*1.05-o*.35,.78,m.z-3.05*T); tl.set(m.x+e,.42,m.z+.1); fov=52; roll=-o*.08; rate=9; if(!S.chute){ S.chute=1; S.cam.cut=true; } }
  else if(S.phase==='box'&&S.duel){ // trois cadrages selon le niveau : épaule, ras du sol, grue
    const D=S.duel, z=S.goalZ, tall=T>1, v=(tall?[[.6,2.95,5.4,53,.02],[-.5,3.2,5,56,.05],[.1,4.2,6.4,50,0]]:[[1.35,1.2,3.3,37,.02],[1.6,.5,4.15,42,.06],[.15,3.5,5.4,36,0],[2.25,1.55,4.5,37,.02]])[D.pen&&!tall?3:D.cam], o=v[0]*D.side; // en portrait, on passe toujours au-dessus du joueur
    tp.set(m.x+o,v[1],m.z+v[2]); tl.set(lerp(m.x+o,0,.8),(tall?-.6:D.cam===2?.1:1.1)-dip(0,z)*.9,z); fov=v[3]; roll=v[4]*D.side; rate=5.5; const hero=D.body&&D.hold>.12&&(!D.ready||D.t-D.at<.45); if(hero!==!!D.hero){ D.hero=hero; S.cam.cut=true; } if(hero){ const k=min(1,D.hold/CHARGE.hold); tp.set(m.x-1.5*D.side,.45,m.z-(3.7-.7*k)*T); tl.set(m.x,1.32,m.z); fov=48; roll=-.08*D.side; } } // la pose, vue de face
  else if(S.phase==='shot'&&S.shotCut!==2&&S.shotCut!==3&&!S.lab){ const D=S.duel, q=D?.side||1; S.shotCam=(S.shotCam||0)+rt; tp.set(m.x+q*2.3*T,.5,m.z-.95-.45*T); tl.set(m.x+.05,.87,m.z-.5); fov=50; roll=-.08*q; rate=30; if(!S.shotCut){ S.shotCut=1; S.cam.cut=true; } if((S.shotCam>=.2&&b.t>.035)||S.shotCam>.4) S.shotCut=2; } // le contact, vu de côté : la caméra ne traverse plus le tireur
  else if(S.phase==='goal'&&!S.party&&!S.lab){ const s=S.shot, k=clamp(S.t/1.1), e=sign(s.tx)||1; tp.set(s.tx-e*(T>1?.85:1.9-.35*k),lerp(.8,s.ty,.35)+.2*k,S.goalZ-GOAL.d-(3.3+.4*k)*(1+(T-1)*.6)); tl.set(s.tx-e*(T>1?.05:.12+.5*k),lerp(1.2,s.ty,.4),S.goalZ-GOAL.d+.4); fov=56; roll=.05*e; rate=20; { const v=SHOTS[s.n].camBut?.(s,S.t,T,tp,tl); if(v){ fov=v.fov??fov; roll=v.roll??0; } } if(!S.derriere){ S.derriere=1; S.cam.cut=true; } } // le but vu de derrière : le filet vient vers nous
  else if(S.phase==='saved'&&S.shot.res==='save'&&!S.lab){ const s=S.shot, k=ease(clamp(S.t/1.3)), d=s.late||!s.dived||abs(s.tx-s.kx)<=.7?0:s.dir; tp.set(keeper.x+(d?d*.1:.75)+.12*k*(d||1),d?.95:.95,keeper.z+(d?T>1?6:3.0:3.1*(T>1?1.5:1))-.35*k); tl.set(keeper.x+d*(T>1?.45:.55),d?.55:1.02,keeper.z); fov=d?45:44; roll=d?-d*.05:.03; rate=60; if(!S.prise){ S.prise=1; S.cam.cut=true; for(const g of S.guards) if(g.z<keeper.z+6) g.f.on=false; } } // l'arrêt, de près : les gants se referment
  else if(S.phase==='shot'||S.phase==='saved'||(S.phase==='goal'&&!S.party)){ if(S.shotCut===2){ S.shotCut=3; S.cam.cut=true; } const sh=S.phase==='shot', back=sh?6.4:7.5, e=sh?ease(clamp((b.t/(S.shot?.d||1)-.35)/.5)):1; tp.set(lerp(m.x+(S.duel?.side||1)*1.75,b.x*.65,e),lerp(1.15,1.75,e),(sh?max(b.z,S.goalZ+3)+back*.8:S.goalZ+back)+(T-1)*4); tl.set(b.x*.6,1.15,S.goalZ-1); rate=S.phase==='shot'?4.5:3; if(S.shot?.n&&S.phase!=='shot'){ rate=5; } }
  else if(S.phase==='goal'&&S.plan!==(S.plan=S.t<FETE.large?1:S.t<FETE.visages?2:S.t<FETE.tous?3:4)&&(S.cam.cut=true,0)); // un plan par mesure de musique
  else if(S.phase==='goal'&&S.plan===1){ const k=(S.t-FETE.gros)/(FETE.large-FETE.gros), h=m.f.bones[2].matrixWorld.elements; tp.set(m.x-.42+.1*k,1.38,m.z-1.42*T+.12*k); tl.set(m.x+.05,1.68,m.z); fov=44; roll=-.14; rate=60; }
  else if(S.phase==='goal'&&S.plan===3){ const k=ease(clamp((S.t-FETE.visages)/(FETE.tous-FETE.visages))), x=m.x+(T>1?lerp(-2.45,1.75,k):lerp(-3.3,2.3,k)); tp.set(x+(T>1?.1:.45),1.38,m.z-2.2*(1+(T-1)*1.5)); tl.set(x,1.5,m.z+.9); fov=42; roll=.03; rate=60; } // d'un visage à l'autre
  else if(S.phase==='goal'&&S.plan===4){ const k=ease(clamp((S.t-FETE.tous)/(FETE.fin-FETE.tous))); tp.set(m.x-.5+k,lerp(.45,1.8,k),m.z-lerp(4.5,5.4,k)*(1+(T-1)*1.1)); tl.set(m.x,lerp(1.7,1.6,k),m.z); fov=48; rate=60; } // toute l'équipe devant la tribune
  else if(S.phase==='goal'){ const a=.42+S.t*.16, r=4.5*T*(T>1?1.3:1); tp.set(m.x+sin(a)*r*.6,.85,m.z-r); tl.set(m.x,1.42,m.z); fov=46; rate=8; }
  else if(S.phase==='super'){ rate=9;
    const v=u.stage<3&&SHOTS[u.n].camElan?.(u,b,T,tp,tl);
    if(v){ fov=v.fov; roll=v.roll; rate=v.rate??9; }
    else if(u.stage===1){ const k=u.t/SUP.run; tp.set((-2.05+k*.25)*T,.25,-.75-.2*k); tl.set(.02,1.12+.16*k,.1); fov=62; roll=-.2-.08*k; }
    else if(u.stage===2&&u.t<SUP.sole){ const p=piedDe(m.f,0,-.05,-.05), k=u.t/SUP.sole; tp.set(p.x-.3,max(.12,p.y-.22),min(p.z,-.7)-1.02*T+.1*k); tl.set(p.x*.5+.02,p.y*.35+.62,.1); fov=74; roll=.16; rate=60; }
    else if(u.stage===2){ const k=(u.t-SUP.sole)/(SUP.hit-SUP.sole), P=T>1?1.75:1; tp.set(b.x+(1.5+.1*k)*T*P,max(.22,b.y-.42),b.z-.5*P-.12*k); tl.set(b.x-.1,b.y+.12,b.z+(T>1?.72:.5)); fov=64; roll=-.14; rate=60; }
    else if(u.stage===3){ const k=u.k||0, z=max(b.z,S.goalZ+3.2), vue=k<.24?1:2; if(vue!==u.vue){ u.vue=vue; S.cam.cut=true; }
      if(vue===1){ const q=k/.24; tp.set(b.x+1.15-.5*q,max(.25,b.y-.55),b.z-lerp(2.5,4.4,q)*T); tl.set(b.x-.1,b.y+.05,b.z+1.5); fov=66; roll=.12; rate=60; } // il fonce sur nous
      else { const e=ease(clamp((k-.3)/.6)), h=!!SHOTS[u.n].haut; tp.set(lerp(b.x+(h?1.2:3),b.x*.5,e),lerp(h?.7:.95,1.5,e)+(h?b.y*.38:0),z+lerp(h?3.6:2.4,5.6,e)*T); tl.set(lerp(b.x,0,.25*e),h?lerp(b.y,1.2,k*k):lerp(b.y,1.15,e),b.z-lerp(h?6:1.2,6,e)); fov=lerp(66,54,e); rate=10; roll=sin(k*9)*.05; }
      const v=S.shot&&SHOTS[u.n].cam?.(u,S.shot,b,k,T,tp,tl); if(v){ fov=v.fov??fov; roll=v.roll??0; rate=v.rate??60; if(v.vue!==u.vue2){ u.vue2=v.vue; S.cam.cut=true; } } } }
  if(S.phase!=='saved') S.prise=0; if(S.chute&&S.phase!=='lost'&&S.phase!=='faute'){ S.chute=0; S.cam.cut=true; } if(S.phase!=='shot'){ S.shotCam=0; S.shotCut=0; } if(S.phase!=='goal') S.derriere=0;
  if(S.phase==='attack'&&b.mode==='fly'&&b.lob){ const h=sin(PI*clamp(b.t/b.d)); const x=lerp(b.x,m.x,ease(clamp(b.t/b.d*1.15-.15)))*.93; tp.x=x; tl.x=x; tp.y+=.35*h; tp.z+=1.7*h; tl.y+=1.7*h; fov+=6*h; rate=9; } // le lob reste à l'image
  if(S.phase==='super'&&u.stage===0&&!u.set) return; 
  if(S.cam.cut){ cam.p.copy(tp); cam.l.copy(tl); cam.f=fov; S.cam.cut=false; } const k=1-exp(-rate*rt); cam.p.lerp(tp,k); cam.l.lerp(tl,k); cam.f=lerp(cam.f,fov-(S.punch||0)*4,k);
  const q=calm?0:S.shake*.12; camera.position.set(cam.p.x+(art()-.5)*q,cam.p.y+(art()-.5)*q,cam.p.z); camera.up.set(sin(roll),cos(roll),0); camera.lookAt(cam.l); if(abs(camera.fov-cam.f)>.01){ camera.fov=cam.f; } camera.updateProjectionMatrix(); }
const dip=(x,z)=>CFG.curve*((x-camera.position.x)**2+(z-camera.position.z)**2);

/* ============ 13. Rendu d'une image ============ */
const BV={x:0,y:0,z:0,k:0}, AY=new THREE.Vector3(0,1,0), tous=[...joueurs,...rivals,keeper,arbitre].map(o=>o.f);
function stretch(rt){ const p=ballG.position, fast=['fly','shot','super'].includes(S.ball.mode); const dx=p.x-BV.x,dy=p.y-BV.y,dz=p.z-BV.z,l=hypot(dx,dy,dz),v=rt>0?l/rt:0; BV.x=p.x;BV.y=p.y;BV.z=p.z; BV.k=damp(BV.k,fast&&l<3?clamp((v-5)/22):0,16,rt); if(BV.k>.02&&l>1e-4) ballG.quaternion.setFromUnitVectors(V3.set(0,0,1),S3.set(dx/l,dy/l,dz/l)); const k=BV.k; ballG.scale.set(1-.16*k,1-.16*k,1+.55*k); }
let flashWas=0;
function render(rt){ stretch(rt);
  DROIT.value=S.phase==='super'||(S.phase==='goal'&&!S.party&&S.shot?.n)?0:1; S.camZ=S.demo||S.phase==='super'||S.phase==='goal'||S.phase==='shot'||S.phase==='lost'||S.phase==='faute'?40:cam.p.z; aimCamera(rt); trails.forEach(t=>t.draw()); { const r=rivals.find(r=>!r.free&&r.alerte&&!r.leave&&S.phase==='attack'); alerte.visible=!!r&&!S.demo; if(r){ alerteT=min(1,alerteT+rt*7); const loin=r.alerte===2, k=(1+.5*sin(PI*alerteT)*(1-alerteT))*(loin?clamp((camera.position.z-r.z)/8,1.05,2.7):1); alerte.material.map=SIGNES[loin?2:1]; alerte.position.set(r.x-(camera.aspect<1?sign(r.x-me().x)*.62*k:0),(loin?1.05+.8*k:2.5-.55*clamp((r.f.act?.name==='slide'?r.f.act.t:0)*5)),r.z); alerte.scale.set(.92*k,1.44*k,1); } else alerteT=0; } const c=camera.position, m=me(), b=S.ball, w=head(), R=S.R; far.position.set(c.x,0,c.z); clouds.rotation.y+=rt*.0022; clouds.position.x=0;
  pluie.visible=mouille(); if(pluie.visible){ PLU.uT.value=(S.clock||0)%900; PLU.uZ.value=(S.scroll||0)%3400; PLU.uCam.value.copy(camera.position); camera.getWorldDirection(PLU.uMi.value).setY(0).normalize().multiplyScalar(13).add(camera.position); /* l'averse suit le regard de la caméra */ PLU.uPx.value=2*Math.tan(camera.fov*PI/360)/max(320,innerHeight); }
  const T=S.clock||0; skyU.uT.value=crowdU.uT.value=auraU.uT.value=FX.uT.value=T%600; crowdU.uJump.value=S.jump; G.uScroll.value=S.scroll; G.uMid.value=S.mid; G.uGoal.value=S.goalZ??-1e4; goalG.visible=S.goalZ!==null; if(goalG.visible) goalG.position.z=S.goalZ;
  const fz=S.phase==='super'&&S.sup.stage===3?b.z:S.goalZ!==null&&['shot','saved','goal'].includes(S.phase)&&!S.party?S.goalZ+3:m.z-4; sun.target.position.set(m.x*.6,0,fz); sun.position.set(m.x*.6+7,15,fz+8);
  // filet
  if(S.phase==='goal'&&filet.b) filet.montre(); else if(filet.bouge) filet.pose();
  // repères
  const play=S.phase==='attack'&&!S.demo&&b.mode==='feet'; ringIn.visible=ringOut.visible=play&&!!w&&w.ttc<1.7; if(ringIn.visible){ const pf=w.ttc<=R.perfect, gd=w.ttc<=R.good, r=.64+max(0,w.ttc-R.perfect)*1.7; ringIn.position.x=ringOut.position.x=m.x; ringIn.position.z=ringOut.position.z=m.z; ringOut.scale.setScalar(r); const col=pf?0xe9b93c:gd?0xffffff:0xbcd0ff; ringOut.material.color.set(col); ringIn.material.color.set(pf?0xe9b93c:0xffffff); ringIn.scale.setScalar(pf?1.12+.08*sin(T*40):1); ringOut.material.opacity=gd?1:.55; }
  marks.slice(0,2).forEach((s,i)=>{ const l=S.carrier+(i?1:-1), on=!S.demo&&l>=0&&l<5&&b.mode==='feet'&&((S.phase==='attack'&&!!w)||(S.phase==='box'&&!S.duel)); s.visible=on; if(!on) return; const o=mates[l], bad=S.phase==='attack'&&w.marks.has(l), z=o.z; s.material.map=bad?BT.x:i?BT.r:BT.l; const k=(bad?.72:.6)*(w&&w.ttc<=R.good&&!bad?1.18+.08*sin(T*26):1)*(cam.D>7?1.25:1); s.scale.set(k,k,1); s.position.set(o.x,2.32-dip(o.x,z),z); });
  { const s=marks[2], l=play&&w?lobTo():undefined; s.visible=l!==undefined; if(s.visible){ const o=mates[l], hot=closed(w), d=c.z-o.z, hw=d*Math.tan(camera.fov*PI/360)*camera.aspect-.75, x=clamp(o.x,c.x-hw,c.x+hw), k=(hot?.86+.1*sin(T*22):.62)*(cam.D>7?1.25:1); s.material.map=l<S.carrier?BT.v:BT.u; s.scale.set(k,k,1); s.position.set(x,(x===o.x?2.4:3.6)-dip(x,o.z),o.z);  } }
  jaugesTerrain(rt);
  { const g=S.bonus, on=!!g&&S.goalZ!==null&&(S.phase==='box'||S.phase==='shot'||(S.phase==='goal'&&g.hit&&S.t<.45)); cibleVie.visible=on; if(on){ const P=S.duel, sup=S.phase==='box'&&P&&(P.ready||P.hold>.08), z=S.goalZ-.02, e=g.hit?S.t/.45:0; g.a=min(1,g.a+.05); g.o=lerp(g.o??1,sup?.25:1,.2); // pendant la pose du super tir, elle s'efface : elle ne comptera pas
    const k=2*g.r*(1-(1-g.a)*(1-g.a))*(1+.05*sin(T*5))*(1+e*.9); cibleVie.scale.set(k,k,1); cibleVie.position.set(g.x,g.y-dip(g.x,z),z); cibleVie.material.opacity=g.o*(1-e); } }
  const D=S.phase==='box'&&b.mode==='feet'?S.duel:null; const live=D?.body&&!!body.foot; aim.visible=!!D; aimV.visible=!!D&&(!D.body||live); aimH.visible=!!D&&(D.step===1||live); aim.material.opacity=D?.body&&!live?.8:1; if(D){ const z=S.goalZ+.15, y=D.step||D.body?S.aimY:1.22, k=clamp((c.z-S.goalZ)*.05,.7,1.5)*(D.body?1.35:1), res=D.step?judge(D.tx,max(.2,S.aimY))[0]:null; aimV.position.set(S.aim,1.45,z); aimH.position.set(0,y,z); aim.scale.set(k,k,1); aim.position.set(S.aim,y-dip(S.aim,S.goalZ),z);
    const out=abs(S.aim)>POST-.1||((D.step||live)&&S.aimY>BAR-.1), easy=S.level<3&&(D.step?res==='save':abs(S.aim-keeper.x)<R.reach), col=out?0xbf3b2d:easy?0xff9a8a:0xffffff; aim.material.color.set(col); aimV.material.color.set(D.step?0xe9b93c:col); aimH.material.color.set(col); aim.material.rotation=T*2; }
  { let n=0; const om=(x,z,l,w,r)=>{ if(n<24) pas.setMatrixAt(n++,M4.compose(V3.set(x,.014,z),Q.setFromAxisAngle(AY,r),S3.set(w,1,l))); }; if(BG.uBg.value.x<.3){ // l'ovale suit le corps : rond debout, allongé au sol, plus petit en l'air
    for(const f of tous) if(f.on){ f.group.updateMatrixWorld(true); const [T,P,A,Z]=[2,0,10,13].map(k=>f.bones[k].matrixWorld.elements), eau=pluie.visible&&piedsEau(f,A,Z), fx=(A[12]+Z[12])/2, fz=(A[14]+Z[14])/2, w=clamp((T[13]-.2)/.75), hx=lerp(T[12],P[12],w), hz=lerp(T[14],P[14],w), dx=hx-fx, dz=hz-fz, L=hypot(dx,dz), e=hypot(A[12]-Z[12],A[14]-Z[14]), k=1-.4*clamp((min(A[13],Z[13],P[13]-.2)-.1)/1.6); om((hx+fx)/2+.05,(hz+fz)/2,(.25+L*.46+e*.22)*k,(.25+min(e,.5)*.16)*k,L>.22?Math.atan2(dx,dz):f.group.rotation.y); }
    if(ballG.visible&&ballM.visible&&b.mode!=='held'){ const k=CFG.ball*(1.12-.5*clamp(ballG.position.y/5)); om(ballG.position.x+.04,ballG.position.z,k,k*1.15,0); } } pas.count=n; pas.instanceMatrix.needsUpdate=true; }
  shock.visible=shockT<.7&&BG.uBg.value.x<.3; if(shock.visible){ shock.scale.setScalar(.4+shockT*16); shock.material.uniforms.uO.value=shockT/.7; }
  // plein écran
  const u=S.sup, st=S.phase==='super'?u.stage:-1, lt=st===1?.7:st===3?(1.05-.5*(u.k||0))*(u.fond?.3:u.lignes??SHOTS[u.n].lignes??1):S.phase==='shot'?.35:S.phase==='box'&&S.duel?.22:S.phase==='attack'&&!S.demo?clamp((S.speed-13)/26,0,.34)+(S.punch||0)*.35:0; S.lines=damp(S.lines,lt,10,rt); FX.uL.value=S.lines; V3.set(b.x,b.y,b.z).project(camera); if(st>0) FX.uC.value.set(clamp(V3.x*.5+.5,.2,.8),clamp(V3.y*.5+.5,.2,.8)); else FX.uC.value.set(.5,.56);
  BG.uBt.value=T%60; { const B=BG.uBg.value, on=st===1||st===2||(st===3&&!!u.fond); B.x=damp(B.x,on?1:0,!on?st===3?1e4:26:st===3?1e4:9,rt); if(!on&&B.x<.22) B.x=0; if(on){ B.y=FX.uC.value.x; B.z=FX.uC.value.y; const q=SHOTS[u.n].bg; if(!flashWas){ BG.uBa.value.set(q[0]); BG.uBb.value.set(q[1]); } } if(B.x<.01) B.x=0; }
FX.uI.value=0; { const q=calm?9:st===2&&u.t>=SUP.sole?u.t-SUP.sole:st===3?u.choc??9:9, f=q<.075?1:q<.135?2:q<.2?1:0; if(f!==flashWas){ if(f===1){ BG.uBa.value.set(0xffffff); BG.uBb.value.set(0xffffff); LIT.uKey.value.set(0); LIT.uFill.value.set(0); LIT.uRim.value.w=0; } else if(f===2){ BG.uBa.value.set(0x05060f); BG.uBb.value.set(0x05060f); LIT.uKey.value.setScalar(9); LIT.uFill.value.setScalar(3); } else { const T=THEMES[S.theme||0]; LIT.uKey.value.set(T.key); LIT.uFill.value.set(T.fill); LIT.uRim.value.w=T.rimK; } BG.uInk.value.set(f===2?0xffffff:0x050310); flashWas=f; } }
  const F=FX.uF.value; if(S.fade>.01) F.set(.03,.07,.2,S.fade); else F.w=max(0,F.w-rt*4); fx.visible=FX.uL.value>.01||FX.uI.value>0||F.w>0;
  put('play',playing(),v=>document.body.classList.toggle('playing',v)); put('demo',S.demo,v=>document.body.classList.toggle('demo',v)); hud(); drums(); renderer.render(scene,camera); }

/* ============ 14. Entrées ============ */
const KEYS={ ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'act', Enter:'act', ArrowUp:'super', KeyW:'super', KeyX:'super', ArrowDown:'jump', KeyS:'jump' };
let grab=null;
const mode=t=>{ document.body.classList.toggle('touch',t); document.body.classList.toggle('mouse',!t); };
function mute(){ snd.on=!snd.on; store.set('mute',snd.on?'0':'1'); $('wave').style.display=snd.on?'':'none'; $('mute').setAttribute('aria-label',snd.on?'Couper le son':'Remettre le son'); sonLabel(); }
const sonLabel=()=>{ menu.querySelector('[data-act=son]').textContent=snd.on?'Son : activé':'Son : coupé'; };

/* Pause et commandes : le jeu, le son et les animations s'arrêtent ; court « Prêt ? » avant de repartir */
const menu=$('menu'), playing=()=>!S.demo&&!S.eq&&S.phase!=='over'&&S.phase!=='bilan'; let paused=false, hold=0, place=null; // place : lancé d'un clic en mode caméra, on attend que le joueur se soit replacé
const freeze=v=>{ paused=v; document.body.classList.toggle('paused',v); if(snd.ctx) v?snd.ctx.suspend():snd.ctx.resume(); };
function openMenu(kind,note=''){ if(menu.open) return; $('note').textContent=note; $('note').hidden=!note; grab=null; hold=0; place=null; $('ready').hidden=true; menu.dataset.kind=kind; menu.querySelector('[data-act=restart]').textContent=S.tab?'Recommencer les tirs':'Recommencer au niveau 1'; $('menut').textContent=kind==='pause'?'Pause':'Commandes'; menu.dataset.next=''; sonLabel(); if(kind==='pause') freeze(true); menu.showModal(); menu.scrollTop=0; menu.querySelector(kind==='pause'?'.main.jeu':'.main.aide').focus(); }
menu.addEventListener('click',e=>{ const a=e.target.closest?.('button')?.dataset.act; if(!a) return; if(a==='son'){ audioInit(); mute(); return; } if(a==='plein') return pleinEcran(); if(a==='garder'){ $('note').textContent=saveTrace(); $('note').hidden=false; return; } menu.dataset.next=a; menu.close(); });
menu.addEventListener('close',()=>{ const a=menu.dataset.next; view.focus({preventScroll:true}); if(menu.dataset.kind!=='pause') return; if(a==='restart'||a==='home'){ freeze(false); if(a==='home') home(); else if(S.tab) tabStart(); else { keepBest(); newGame(); } } else { if(a==='camoff'){ if(S.lab){ freeze(false); return home(); } camStop(); } body.seen=performance.now(); attendre(body.on&&mains()?1.6:.8); } });
function attendre(s){ hold=s; place=body.on&&!mains()?recule():null; freeze(true); pret(0); $('ready').hidden=false; }
function pret(d){ if(place&&(!body.on||enPlace(place))) place=null; put('pret',place?(body.feet&&!body.g?.mal)||performance.now()-body.seen>450?'Replace-toi':'Recule encore':'Prêt ?',v=>$('ready').textContent=v); if(!place&&(hold-=d)<=0){ $('ready').hidden=true; freeze(false); } }
const autoPause=()=>{ if(playing()&&!manual&&!menu.open) openMenu('pause'); };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) autoPause(); }); addEventListener('blur',autoPause);
// Plein écran : touche F, accueil ou menu pause. Échap en sort (le navigateur la prend avant nous) : en match, on met alors en pause
const plein=()=>!!document.fullscreenElement; let sortie=false;
function pleinEcran(){ if(!document.fullscreenEnabled) return; if(plein()){ sortie=true; document.exitFullscreen().catch(()=>{}); } else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{ if(menu.open){ $('note').textContent='Le plein écran demande un vrai clic, ou la touche F'; $('note').hidden=false; } }); } // la main devant la caméra ne compte pas comme un clic pour le navigateur
document.addEventListener('fullscreenchange',()=>{ const t=plein()?'Quitter le plein écran':'Plein écran'; $('fsb').textContent=t; menu.querySelector('[data-act=plein]').textContent=t; if(plein()) return; const voulu=sortie; sortie=false; if(!voulu) autoPause(); });
if(!document.fullscreenEnabled) document.querySelectorAll('.fs').forEach(x=>x.style.display='none'); // iPhone, page intégrée ailleurs
addEventListener('keydown',e=>{ if(e.metaKey||e.ctrlKey||e.altKey||e.target===$('langue')||e.target.type==='text') return; const l=e.key.toLowerCase(); if(l==='f'){ if(!e.repeat) pleinEcran(); return; } if(camd.open||$('disques').open||S.eq||tirs.open) return; // P et M : la lettre du clavier, pas sa place (AZERTY)
  if(menu.open){ if(l==='p'&&!e.repeat){ e.preventDefault(); menu.close(); } else if(l==='m'&&!e.repeat) mute(); else if(e.code==='ArrowDown'||e.code==='ArrowUp'){ e.preventDefault(); const b=[...menu.querySelectorAll('button')].filter(x=>x.offsetParent), i=b.indexOf(document.activeElement); b[(i+(e.code==='ArrowDown'?1:-1)+b.length)%b.length].focus(); } return; }
  if((e.key==='Escape'||l==='p')&&playing()){ e.preventDefault(); if(!e.repeat) openMenu('pause'); return; }
  if(l==='m'){ if(!e.repeat){ audioInit(); mute(); } return; }
  const a=KEYS[e.code]; if(a&&place){ e.preventDefault(); place=null; return; } if(!a||paused) return; if(e.target instanceof Element&&e.target.closest('button')&&(e.code==='Space'||e.code==='Enter')) return; e.preventDefault(); if(e.repeat) return; mode(false); audioInit(); press(a); });
addEventListener('pointerdown',e=>{ if(e.target instanceof Element&&e.target.closest('button,dialog,#coin')) return; if(place){ place=null; return; } if(paused) return; mode(e.pointerType==='touch'); audioInit(); view.focus({preventScroll:true}); if(gen.bloque&&S.demo&&!e.target.closest?.('.go-line')) return; /* à côté des boutons, ce premier appui ne lance que la musique */ if(S.demo||S.phase==='over'){ press('act'); return; } grab={id:e.pointerId,x:e.clientX,y:e.clientY,used:false}; });
addEventListener('pointermove',e=>{ if(!grab||grab.used||e.pointerId!==grab.id) return; const x=e.clientX-grab.x,y=e.clientY-grab.y; if(hypot(x,y)<26) return; grab.used=true; if(abs(x)>abs(y)) press(x<0?'left':'right'); else press(y<0?'super':'jump'); });
addEventListener('pointerup',e=>{ if(grab&&e.pointerId===grab.id&&!grab.used) press('act'); grab=null; }); addEventListener('pointercancel',()=>grab=null);
$('superb').addEventListener('pointerdown',e=>{ e.stopPropagation(); audioInit(); press('super'); }); $('mute').addEventListener('click',()=>{ audioInit(); mute(); view.focus({preventScroll:true}); });
$('pauseb').addEventListener('click',()=>openMenu('pause')); $('aideb').addEventListener('click',()=>openMenu('aide')); $('fsb').addEventListener('click',()=>{ pleinEcran(); view.focus({preventScroll:true}); }); $('camb').addEventListener('click',()=>openCam()); $('lecb').addEventListener('click',()=>openCam(true)); $('labb').addEventListener('click',()=>openCam(false,true)); $('camx').addEventListener('click',()=>{ camStop(); view.focus({preventScroll:true}); }); $('garde').addEventListener('click',()=>{ $('why').textContent=saveTrace(); }); $('homeb').addEventListener('click',()=>{ home(); view.focus({preventScroll:true}); });
addEventListener('contextmenu',e=>e.preventDefault()); addEventListener('resize',resize);
if(matchMedia('(pointer: coarse)').matches) mode(true); if(!snd.on){ snd.on=true; mute(); }
