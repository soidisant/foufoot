'use strict';
/* ============ 5. Animation : poses procédurales ============ */
// 0 y | 1-3 racine xyz | 4-6 bassin | 7-9 buste | 10-11 tête | 12-14 bras G (x,z,coude) | 15-17 bras D | 18-21 jambe G (x,z,genou,pied) | 22-25 jambe D | 26-27 bras G et D tournés sur eux-mêmes | y<0 = posé au sol tout seul
const up=v=>max(0,v);
/* La foulée d'une jambe, en phases : pose du pied, appui, poussée, talon qui monte, genou qui passe, genou haut, jambe qui s'ouvre. Colonnes : instant, cuisse, genou, cheville, écart vers l'axe */
const FOULEE=[[0,.52,-.30,-.04,.05],[.10,.07,-.42,.44,.08],[.21,-.44,-.12,.22,.06],[.36,-.50,-1.05,-.30,.02],[.53,.12,-1.86,-.22,.01],[.70,1.08,-1.70,.12,.0],[.85,1.12,-.92,.10,.01]];
function foulee(u,c){ const F=FOULEE,n=F.length; u-=floor(u); let i=n-1; while(F[i][0]>u) i--; const at=k=>F[(k+n)%n][c], tm=k=>F[(k+n)%n][0]+floor(k/n), t0=tm(i),t1=tm(i+1),d=t1-t0, m0=(at(i+1)-at(i-1))/(t1-tm(i-1))*d, m1=(at(i+2)-at(i))/(tm(i+2)-t0)*d, x=(u-t0)/d,y=x*x,z=y*x; return (2*z-3*y+1)*at(i)+(z-2*y+x)*m0+(3*y-2*z)*at(i+1)+(z-y)*m1; }
function runPose(T,p,a=1){ // renvoie la hauteur de vol du bassin et son balancement vers la jambe d'appui
  const u=(p-PI/2)/(2*PI)+.80, s=sin(p), c=-cos(2*PI*(u-.10));
  T.fill(0); T[0]=-1;
  T[3]=.02*c*a; T[4]=-.12*a; T[5]=.24*s*a; T[6]=.13*c*a; T[7]=-.26*a; T[8]=-.50*s*a; T[9]=-.13*c*a; T[10]=.27*a; T[11]=.16*s*a;
  T[12]=-.22-.98*s*a; T[13]=-.17-.12*s*a; T[14]=1.55-.38*s; T[15]=-.22+.98*s*a; T[16]=.17-.12*s*a; T[17]=1.55+.38*s; T[26]=-.40+.34*s*a; T[27]=.40+.34*s*a; // devant, le poing rentre vers la poitrine ; derrière, le coude s'ouvre
  for(const [k,q,m] of [[18,u,1],[22,u+.5,-1]]){ T[k]=.10+(foulee(q,1)-.10)*a; T[k+1]=foulee(q,4)*m; T[k+2]=-.2+(foulee(q,2)+.2)*a; T[k+3]=foulee(q,3)*a; }
  const v=(u*2-floor(u*2))*.5, x=clamp((v-.19)/.31); return [v>.13?lerp(.845,.885,x)+.065*4*x*(1-x)*a:.0, .022*c*a];
}
/* Appuis latéraux : pas chassés dont le rythme suit la vitesse réelle, petits appuis sur place à l'arrêt. L'écart des pieds grandit quand l'un pousse, se referme quand l'autre se pose : rien ne glisse. */
function appuis(f,T,dt,bas=1){ const g=f.group.position, w=f.lx==null||dt<=0?0:(g.x-f.lx)/dt; f.lx=g.x; if(abs(w)<7) f.vx=damp(f.vx||0,w,14,dt); const v=(f.vx||0)*cos(f.yaw), a=clamp(abs(v)/1.1), d=v<0?-1:1;
  const pd=max(8.5,2*PI*abs(v)/.62), amp=abs(v)*PI/pd/.70; f.gp=(f.gp??f.ph)+dt*pd; const p=f.gp, o=.5+Math.asin(clamp(sin(p),-1,1))/PI, lead=pow(up(cos(p)),.6)*a, trail=pow(up(-cos(p)),.6)*a, t=(1-a)*.5, s=sin(p*.5), L=(d<0?lead:trail)+t*up(s), R=(d<0?trail:lead)+t*up(-s), e=.11+amp*o+.12*(1-a);
  T[0]=-1-.035*a*abs(cos(p))-.012*(1-a)*abs(s); T[3]-=.05*clamp(v,-1.6,1.6); T[6]+=.05*(1-a)*s+.05*a*d*(o-.5); T[8]+=.12*(1-a)*s;
  T[18]=.55*bas+.5*L; T[19]=-e; T[20]=-1.0*bas-1.0*L; T[21]=.42*bas-.35*L; T[22]=.55*bas+.5*R; T[23]=e; T[24]=-1.0*bas-1.0*R; T[25]=.42*bas-.35*R; return o*a; }
const mix=(T,k,o)=>{ for(const i in o) T[i]=lerp(T[i],o[i],k); };
const ACTS={
  pass:(T,k,a)=>{ const r=a.side>0, w=k<.28?ease(k/.28):0, h=k>=.28?ease(clamp((k-.28)/.22))*(1-ease(clamp((k-.6)/.4))):0;
    mix(T,w,r?{22:-.75,24:-1.2,7:-.05}:{18:-.75,20:-1.2,7:-.05}); mix(T,h,r?{22:1.15,23:.35,24:-.1,25:-.3,8:.5,16:1.1,13:-.9}:{18:1.15,19:-.35,20:-.1,21:-.3,8:-.5,13:-1.1,16:.9}); },
  hop:(T,k,a)=>{ const h=sin(PI*clamp(k)); mix(T,h,{18:1.25,20:-1.7,22:.75,24:-1.5,7:-.35,13:-1.3,16:1.3,14:.5,17:.5}); T[0]=.93+h*(a.h??.62); },
  saut:(T,k,a)=>{ const h=sin(PI*clamp(k)), q=min(1,h*1.7); mix(T,q,{4:-.10,7:-.42,10:.36,12:.35,13:-2.05,14:.35,15:.35,16:2.05,17:.35,18:1.62,19:-.16,20:-2.05,21:-.35,22:1.28,23:.18,24:-2.1,25:-.45}); T[0]=.90+h*(a.h??.95); }, // genoux au buste, bras en V : on ne le confond pas avec le petit bond après une passe
  spin:(T,k)=>{ T[2]+=2*PI*ease(k); mix(T,sin(PI*k),{7:-.35,13:-1.2,16:1.2,14:.5,17:.5}); },
  slide:(T,k,a)=>{ const h=ease(clamp(a.t*5.2)), q=ease(clamp((a.t-.5)/.45)); if(T[0]<0) T[0]=.9; mix(T,h,{0:.145,1:0,3:-.16,4:.62,5:.18,7:.30,8:.22,9:.12,10:-.52,11:.12,12:-1.12,13:-.42,14:1.15,15:.75,16:.85,17:.75,18:.90,19:.06,20:-.04,21:.30,22:.88,23:.52,24:-1.80,25:-.5});
    if(q>0) mix(T,q,{3:-.06,4:.50,7:.02,8:.30,10:-.34,12:-.86,14:.55,15:.70,16:.52,17:.95,18:1.02,20:-.16}); T[7]+=.03*sin(a.t*5)*q; },
  windup:(T,k,a)=>{ if(a.coup){ T.fill(0); T[0]=1; return ELANS[a.coup](T,clamp(a.e||0),a); } const h=ease(clamp(k*1.6)); T.fill(0); T[0]=.95+.5*ease(clamp(k*1.2)); mix(T,1,{3:.1,4:-.05,5:.4,7:.15,8:-.4,10:-.2,11:.3,12:.7,13:-1.25,14:.35,15:-1.1,16:.75,17:.7,18:.85,20:-.95,21:-.2,22:-.6,24:-1.2,25:-.6}); mix(T,h,{3:.22,4:-.42,5:.5,7:.55,8:-.85,10:-.5,12:1.9,13:-.7,14:.15,15:-1.35,16:1.05,17:.25,18:.72,20:-1.25,21:-.3,22:-.62,23:.26,24:-.78,25:-.8}); },
  elan:(T,k,a)=>{ mix(T,clamp(a.e*1.3),{4:.1,7:.2,8:-.5,12:.55,13:-1.1,15:-.9,16:.7,18:.2,20:-.3,22:-1.05,24:-1.6}); },
  strike:(T,k)=>{ const h=ease(clamp(k*5)); T.fill(0); T[0]=.95+.22*(1-k); mix(T,1,{4:.1,7:.3,8:-.6,12:.5,13:-1.2,14:.3,15:-1,16:.8,17:.6,18:.15,20:-.35,21:0,22:-1.1,24:-1.6}); mix(T,h,{4:.2,7:-.55,8:.55,10:.25,12:-1.1,13:-.7,15:.9,16:.7,18:-.3,20:-.25,22:1.75,23:-.15,24:-.03,25:-.6}); },
  dive:(T,k,a)=>{ // détente, vol, chute libre, réception sur le flanc, puis il se redresse à genoux, battu
    const h=ease(clamp(k*2.4)), haut=a.low?.45:1.15, t0=a.d*.42, y=max(.17,lerp(.93,haut,h)-4.9*up(a.t-t0)**2), sol=a.sol=t0+sqrt(max(0,haut-.17)/4.9), c=a.t-sol; T.fill(0); T[0]=y+(c>0?.05*sin(PI*clamp(c/.22)):0); T[3]=a.dir*1.42*h;
    mix(T,h,{12:2.95,15:2.95,13:-.15,16:.15,14:.12,17:.12,18:.1,20:-.2,22:.85,24:-1.5,10:.35});
    if(c>0){ const q=ease(clamp(c/.3)); mix(T,q,{3:a.dir*1.50,9:a.dir*-.16,12:2.45,15:2.2,14:.5,17:.7,18:.20,20:-.45,22:1.25,24:-1.75,23:.12,10:-.05,21:-.5,25:-.3}); } // amorti : bras et genoux se plient
    if(a.stay&&c>.62){ const q=ease(clamp((c-.62)/.62)), s=sin(PI*q); mix(T,q,{0:.50,3:0,4:-.30,5:0,7:-.62,8:0,9:0,10:-.42,12:.92,13:-.16,14:.14,15:.92,16:.16,17:.14,18:.42,19:-.16,20:-1.86,21:-.7,22:.42,23:.16,24:-1.86,25:-.7}); T[0]+=.05*s; T[7]+=.02*sin(a.t*3.2)*q; } },
  hold:(T,k)=>{ T.fill(0); T[0]=-1; mix(T,1,{4:-.2,7:-.25,12:1.45,13:.25,14:.25,15:1.45,16:-.25,17:.25,18:.75,19:-.3,20:-1.1,21:.35,22:.35,23:.35,24:-.9,25:.4,10:.15}); },
  joy:(T,k,a)=>{ const n=a.n||0, q=k*a.d*3.927+(n===2?0:n*1.3)+.2, /* un saut toutes les 0,8 s : deux temps du générique */ b=abs(sin(q)), s=sin(q); T.fill(0);
    if(n===0){ T[0]=.93+b*.5; T[3]=-.1; mix(T,1,{5:-.25,7:.12,8:.35,10:.04,12:.5,13:-.55,14:2.0,15:0,16:2.95,17:-.05,18:.25+b*.95,20:-.2-b*1.7,22:-.1,24:-.25-b*.9,25:-.4}); } // bond, poing au ciel
    else if(n===1){ T[0]=-1; T[3]=s*.24; mix(T,1,{7:-.12,10:.2,13:-1.62+s*.12,14:.12,16:1.62+s*.12,17:.12,18:.35+s*.55,20:-.5-up(s)*.9,22:.35-s*.55,24:-.5-up(-s)*.9}); } // l'avion
    else if(n===2){ T[0]=.93+b*.42; mix(T,1,{7:.16,10:.28,13:-2.75,14:-.05,16:2.75,17:-.05,18:.15+b*.5,20:-.15-b*1.1,22:.05,24:-.15-b*.3}); } // saut, deux bras en V
    else if(n===3){ T[0]=-1-.05*b; mix(T,1,{4:-.1,5:.3,7:-.42-b*.1,8:-.35,10:.5,12:1.0+b*.35,13:-.35,14:2.1,15:1.25-b*.3,16:.3,17:1.9,18:.75,19:-.28,20:-1.25,21:.4,22:.2,23:.3,24:-.8,25:.3}); } // poings serrés, genoux fléchis
    else { T[0]=.5+.02*b; mix(T,1,{4:.05,7:.34+.05*s,10:.35,12:.35,13:-1.35-.1*s,14:.3,15:.35,16:1.35+.1*s,17:.3,18:-.12,19:-.22,20:-1.5,21:-.6,22:-.12,23:.22,24:-1.5,25:-.6}); } }, // à genoux, bras ouverts
  volee:(T,k,a)=>{ const e=a.e||0, h=ease(clamp(e*2.6)), f=ease(clamp((e-.75)*4)); T.fill(0); T[0]=1.0; if(a.coup&&COUPS[a.coup](T,e,h,f,a)) return; // la frappe des super tirs : tout le corps part en arrière, la jambe claque
    mix(T,1,{3:.12,4:-.1,5:.35,7:.28,8:-.7,10:-.2,12:1.0,13:-1.3,14:.3,15:-1.0,16:1.0,17:.5,18:.1,20:-.5,22:-1.15,24:-1.75,25:-.5});
    mix(T,h,{0:.98,3:-.3,4:.5,5:-.3,7:.1,8:.55,10:-.38,12:.75,13:-1.45,14:.2,15:-.95,16:1.3,17:.3,18:-.5,19:-.1,20:-.42,21:-.2,22:1.12+f*.4,23:.06,24:-.05,25:lerp(.12,-.85,clamp((e-.405)*80))}); if(a.tete) mix(T,h,{7:-.22,10:a.tete}); }, // a.tete : le visage redressé vers la caméra
  pose:(T,k,a)=>{ T.fill(0); T[0]=-1; mix(T,1,{4:-.04,7:.1,10:.22,18:.22,19:-.3,20:-.3,22:-.05,23:.3,24:-.15}); mix(T,1,a.n===1?{15:0,16:2.85,17:0,12:.15,13:-.75,14:1.5}:a.n===2?{12:0,13:-1.5,14:.04,15:0,16:1.5,17:.04}:a.n===4?{4:.10,7:.12+.035*sin(a.t*7),10:.16,12:-.30,13:-.62,14:1.62,26:-1.05,15:-.30,16:.62,17:1.62,27:1.05,18:.16,22:.02}:{12:0,13:-2.7,14:0,15:0,16:2.7,17:0}); },
  fall:(T,k,a)=>{ const t=a.t, e=ease(clamp(t/.13)), h=ease(clamp((t-.13)/.27)), c=t-.40, q=ease(clamp((t-.62)/.42)); if(T[0]<0) T[0]=.9; T[2]=0;
    mix(T,e,{0:1.0,1:0,3:0,4:.20,5:.30,7:.22,8:-.50,9:.12,10:.10,11:.2,12:1.35,13:-1.15,14:.55,15:-.55,16:1.55,17:.45,18:1.30,19:-.08,20:-.55,21:-.2,22:.62,23:.10,24:-1.45,25:-.4});
    mix(T,h,{0:.17,1:0,3:0,4:.5,5:.1,7:.5,8:-.1,9:0,10:-.22,11:0,12:-.98,13:-.55,14:.12,15:-.98,16:.55,17:.12,18:1.62,19:-.1,20:-1.35,21:-.1,22:1.05,23:.16,24:-.12,25:-.3}); if(c>0) T[0]+=.05*sin(PI*clamp(c/.2));
    if(q>0){ mix(T,q,{4:.40,7:.24,8:.12,10:-.46,11:-.16,12:-.80,13:-.46,14:.10,15:-.35,16:.30,17:.9,18:1.72,20:-1.62}); T[7]+=.03*sin(t*4.5)*q; } },
  blown:(T,k,a)=>{ const c=up(a.t-a.d), v=clamp(k); T.fill(0); T[0]=max(.17,1+sin(PI*v)*2.3-.83*v*v); T[1]=v*2*PI*a.dir; T[3]=lerp(v*3,a.dir*(v>.5?1.5:3),ease(clamp(v*2-1))); mix(T,1,{12:2.2,15:2.2,13:-.8,16:.8,18:.7,20:-.9,22:-.4,24:-.6}); mix(T,ease(clamp(v*4-3)),{13:-.12,16:.12}); if(c>0) mix(T,ease(clamp(c/.35)),{12:2.45,13:-.12,15:2.2,16:.12,14:.5,17:.7,18:.20,20:-.45,22:1.1,23:.12,24:-1.6}); },
  /* le ballon planté dans le ventre : a.e plié autour (0 à 1), a.g il glisse sur les talons, a.s il finit assis */
  encaisse:(T,k,a)=>{ const e=a.e||0, g=a.g||0, s=a.s||0, v=sin(a.t*31)*.05*g; T.fill(0); T[0]=-1; mix(T,1,{4:-.2,7:-.12,10:.2,12:.7,13:-.8,14:.7,15:.7,16:.8,17:.7,18:.45,19:-.12,20:-.6,21:.35,22:.45,23:.12,24:-.6,25:.35});
    mix(T,e,{4:-.24,7:-.74,10:.72,12:1.94,13:-.72,14:.26,15:2.06,16:.74,17:.20,18:.98,19:-.14,20:-.42,21:-.16,22:.66,23:.14,24:-.34,25:-.05}); mix(T,g,{4:-.06,7:-.70,18:1.06+v,20:-.24,21:-.46,22:.84-v,24:-.20,25:-.34,12:2.14+v*3,15:2.26-v*3});
    if(s>0){ mix(T,s,{4:.16,7:-.36,10:.12,12:.62,13:-.62,14:.9,15:.62,16:.62,17:.9,18:1.36,19:-.26,20:-.20,21:-.1,22:1.40,23:.26,24:-.26,25:-.1}); T[0]=lerp(T[0],-1,s); } },
  /* serré dans les anneaux du python : bras collés, épaules hautes ; a.s il finit assis, étourdi */
  serre:(T,k,a)=>{ const s=a.s||0, v=sin(a.t*26)*.03*(1-s), n=sin(a.t*7)*.10*s; T.fill(0); T[0]=-1; mix(T,1,{4:.02,7:.06,10:.10,12:.06,13:.10,14:.12,15:.06,16:-.10,17:.12,18:.05+v,19:.05,20:-.08,22:.05-v,23:-.05,24:-.08,11:v*2}); if(s>0) mix(T,s,{4:.16,7:-.20+n,9:n,10:.05,11:n*1.6,12:.25,13:-.62,14:.3,15:.25,16:.62,17:.3,18:1.40,19:-.30,20:-.16,22:1.36,23:.30,24:-.20}); T[0]=-1; },
  leap:(T,k)=>{ const h=sin(PI*clamp(k)); T.fill(0); T[0]=.93+h*1.2; mix(T,1,{12:2.95,15:2.95,13:-.2,16:.2,10:.5,18:.2,20:-.4,22:.5,24:-1}); },
};
/* Super tirs : à chacun son élan (a.e de 0 à 1) et son coup de pied (a.e : 0 à .42 la jambe part, .42 à .92 le contact). Le champ coup de la fiche choisit : 1 obus, 2 serpent, 3 coussin, 4 retourné, 5 marteau.
   Un coup qui rend false laisse la frappe d'habitude. Le contact est toujours au pied droit */
const ELANS=[null,
  (T,e,a)=>{ const c=clamp(e/.66), q=ease(seg(e,.66,.92)); T[0]=.93+runPose(T,e*21,1)[0]*0; mix(T,.7,{7:-.5,10:.42}); if(q>0){ mix(T,q,{0:1.22,3:0,4:-.10,5:0,6:0,7:.52,8:-.35,10:-.42,11:0,12:.6,13:-1.55,14:.3,15:-.5,16:1.6,17:.35,18:.55,19:0,20:-.65,21:-.3,22:-1.05,23:.05,24:-2.15,25:-.7}); } }, // il arrive de loin, au galop, puis arme jusqu'aux épaules
  (T,e,a)=>{ const q=ease(clamp(e*1.7)), s=sin(e*9); T[0]=-1; mix(T,q,{4:-.30,5:-.55,6:.10*s,7:-.34,8:-.95,9:-.22*s,10:.30,11:.85,12:1.25,13:-.30,14:1.05,15:-.75,16:.95,17:.30,18:1.10,19:-.22,20:-1.65,21:.1,22:.35,23:.30,24:-1.55,25:.15}); }, // il s'enroule sur lui-même, ras du sol
  (T,e,a)=>{ const q=ease(clamp(e*1.2)); T[0]=-1.03; mix(T,1,{4:.06,7:.22,10:-.05,12:.35,13:-1.05-.35*q,14:.75,15:.35,16:1.05+.35*q,17:.75,18:.05,20:-.12,22:-.65*q,24:-.95*q,25:-.3}); }, // gonflé comme un coussin
  (T,e,a)=>{ const c=ease(clamp(e/.36)), q=ease(seg(e,.36,1)); T[0]=lerp(.93,.60,c); mix(T,c,{4:-.35,7:-.42,10:.30,12:-.75,13:-.35,14:.3,15:-.75,16:.35,17:.3,18:1.15,20:-1.9,21:.4,22:1.05,24:-1.85,25:.4}); if(q>0){ mix(T,q,{0:1.45,1:.55,4:.05,7:.10,10:.15,12:2.3,13:-.7,14:.3,15:2.1,16:.8,17:.3,18:1.35,20:-1.6,21:-.4,22:.10,24:-.9,25:-.5}); } }, // accroupi, puis il s'envole en vrille
  (T,e,a)=>{ const c=ease(clamp(e/.30)), q=ease(seg(e,.30,.95)); T[0]=lerp(.93,.62,c); mix(T,c,{4:-.30,7:-.40,10:.45,12:-.8,13:-.3,14:.2,15:-.8,16:.3,17:.2,18:1.1,20:-1.85,21:.4,22:1.0,24:-1.8,25:.4}); if(q>0) mix(T,q,{0:2.15,4:.32,7:-.12,8:.12,10:-.10,12:.55,13:-1.35,14:.35,15:-.35,16:1.25,17:.35,18:.25,19:-.12,20:-1.55,21:-.5,22:2.45,23:.05,24:-.05,25:-.15}); }, // un bond immense, la jambe au-dessus de la tête
];
const COUPS=[null,
  (T,e,h,f)=>{ if(e<.41) return false; mix(T,1,{0:1.14,3:-.10,4:.66,5:-.12,7:-.22,8:.34,10:-.62,12:-.25,13:-1.45,14:.2,15:-.55,16:1.5,17:.2,18:-.70,19:-.14,20:-1.35,21:-.6,22:1.02,23:.02,24:-.02,25:-.80+f*.1}); return true; }, // l'obus : tout le corps vole derrière un pied tendu
  (T,e,h,f)=>{ const g=ease(clamp(e*2.3)); mix(T,1,{0:.84,2:-3.6*(1-g)*(e<.41?1:0),4:-.2,5:-.5,7:-.2,8:-.9,12:1.2,13:-.6,14:.8,15:-.8,16:1.0,17:.3,18:.7,20:-1.3,22:.3,24:-1.5}); if(e>=.41) mix(T,1,{0:.86,2:.35,3:-.62,4:.30,5:-.35,7:.0,8:.75,9:.18,10:-.18,11:-.35,12:.55,13:-1.75,14:.25,15:-1.15,16:1.35,17:.55,18:-.05,19:-.10,20:-.42,21:-.1,22:1.38+f*.1,23:.62,24:-.10,25:-.55}); return true; }, // le fouet : un tour sur lui-même, la jambe balaie à l'horizontale
  (T,e,h,f)=>{ const w=e<.41?0:sin((e-.41)*26)*exp(-(e-.41)*5); mix(T,1,{0:1.0,4:.20,7:.12,10:.10,12:.4,13:-1.55-.15*w,14:.75,15:.4,16:1.55+.15*w,17:.75,18:-.12,19:-.06,20:-.22,21:.05,22:lerp(-.6,1.08+.12*w,h),23:.10,24:lerp(-1.2,-.42,h),25:lerp(-.3,.35,h)}); T[0]=-1; return true; }, // le coussin : pied à plat, tout en douceur
  (T,e,h,f)=>{ const q=ease(clamp(e*2.35)); mix(T,1,{0:lerp(1.45,1.62,q),1:lerp(.55,1.62,q),4:.05,7:lerp(.1,-.25,q),10:lerp(.15,.35,q),11:.75*q,12:lerp(2.3,.9,q),13:lerp(-.7,-1.5,q),14:.25,15:lerp(2.1,.7,q),16:lerp(.8,1.5,q),17:.25,18:lerp(1.35,.30,q),20:lerp(-1.6,-1.15,q),21:-.5,22:lerp(.1,1.72+f*.14,q),23:.03,24:lerp(-.9,-.04,q),25:-.62}); return true; }, // le retourné : couché dans le ciel, dos au but
  (T,e,h,f)=>{ const q=ease(seg(e,.10,.40)), o=e<.41?0:1; mix(T,1,{0:lerp(2.15,1.02,q),4:.30,7:-.12,8:.12,10:.1,12:.55,13:-1.35,14:.35,15:-.35,16:1.25,17:.35,18:.25,19:-.12,20:-1.55,21:-.5,22:lerp(2.45,.62,q),23:.05,24:-.05,25:.30}); if(o) mix(T,1,{0:1.13-.186*seg(e,.42,.92),4:.16,5:-.18,7:-.42,8:.42,10:.02,12:-.5,13:-2.05,14:.35,15:-.7,16:1.75,17:.35,18:-.42,19:-.16,20:-1.75,21:-.7,22:.60,23:.04,24:-.04,25:.18}); return true; }, // le marteau : le talon s'abat du ciel
];
/* Visages vivants : clignement, regard, parole. Tout avance par dessins tenus deux images, comme à la télé. f.parle(durée) fait parler ; f.regard = -1 (vers +x), 0 ou 1 (vers -x) quand il court devant lui ; f.vif : les yeux grands ouverts du super tir, sans un clignement ; FIGE coupe tout (planches d'essai) */
const CRIS={0:15,4:15,15:15,20:15,24:26,25:26,26:26,27:26,29:31,30:31,31:31,32:31,3:6,5:6,6:6,8:1,7:1,1:1,11:13,12:13,13:13,14:13,16:18,17:18,18:18,19:18,2:1,9:1,10:1}, HURLE={1:1,6:1,13:1,15:1,18:1,26:1,31:1}, MAL={10:1,14:1,19:1,20:1,27:1,32:1}, FIGE={ v:false };
const SYL=[-1,.72,1,-1,.62,1,.76,-1,1,.60]; // -1 : lèvres fermées ; sinon l'ouverture. Trois dessins bien distincts, sinon un grand sourire a l'air figé quand il parle
const FERME={0:21,4:21,15:21,11:22,12:22,13:22,7:23,8:23,3:3,5:23,6:23,16:16,17:16,18:16,24:28,25:28,26:28,29:33,30:33,31:33,2:2,9:2};
function visage(f,dt){ const v=f.vie, u=f.u, i=f.visage, al=()=>(v.g=v.g*16807%2147483647)/2147483647; if(FIGE.v){ u.uPau.value.z=0; u.uBou.value.z=0; return; } if(dt<=0) return; v.t+=dt;
  v.b=up(v.b-dt); if((v.cl-=dt)<=0){ v.b=.17; v.cl=al()<.22?.30:1.4+3.2*al(); if(f.regard==null&&al()<.6) v.r=al()<.45?0:al()<.5?-1:1; }
  v.rire=up(v.rire-dt); const B=BANDES[i]||{}, r=f.regard??v.r, e=f.vif&&B.vif?'vif':v.rire>0&&B.rit?'rit':v.b>.135||v.b>0&&v.b<.035?'mi':v.b>0?'clos':r<0?'g':r>0?'d':'', b=MAL[i]?null:B[e]; if(b) u.uPau.value.copy(b); else u.uPau.value.z=0;
  v.p=up(v.p-dt); let s=0, k=CRIS[i]??1; if(!MAL[i]){ const n=floor(v.t*9.5); if(v.p>0) s=v.p<.05?0:SYL[(n+(v.g%7))%SYL.length]; else if(HURLE[i]) s=.86+.14*(floor(v.t*11)%2); if(s<0){ k=FERME[i]??i; s=k===i?0:1; } } // un cri tremble, une phrase ouvre et ferme
  if(s>0){ const o=faceRect(k); u.uBou.value.set(o.x,o.y,1,s); } else u.uBou.value.z=0; }
const dire=(f,t=.7)=>{ f.vie.p=max(f.vie.p,t); }, rit=(f,t=.7)=>{ f.vie.rire=t; };
const OUVERTE={encaisse:1,serre:1,pass:1,hop:1,saut:1,spin:1,slide:1,dive:1,hold:1,fall:1,blown:1,leap:1,windup:1,volee:1};
function pose(f,dt){
  const T=f.T,J=f.J; f.ph+=dt*(11.6+f.pace*.16)*min(1,f.pace/7);
  let vol=0, bal=0; if(f.base==='run'){ [vol,bal]=runPose(T,f.ph,clamp(f.pace/9,.25,1)); if(f.rage) mix(T,f.rage,{7:-.5,10:.46}); }
  else if(f.base==='keep'){ T.fill(0); const b=sin(f.ph*.7); mix(T,1,{4:-.25,7:-.3,10:.3,12:.5,13:-.75+b*.06,14:.8,15:.5,16:.75-b*.06,17:.8}); appuis(f,T,dt,1.15); const s=sin((f.gp||0)*.5); T[12]+=.30*s; T[15]-=.30*s; T[13]-=.30*s; T[16]-=.30*s; T[14]+=.25*s; T[17]-=.25*s; }
  else if(f.base==='garde'){ T.fill(0); const b=sin(f.ph*.45), o=appuis(f,T,dt,.85); mix(T,1,{4:-.16,7:-.26,10:.26,12:.42+b*.1,13:-.62-.3*o,14:.95,15:.42-b*.1,16:.62+.3*o,17:.95}); const s=sin((f.gp||0)*.5); T[12]+=.42*s; T[15]-=.42*s; T[13]-=.34*s; T[16]-=.34*s; T[14]+=.35*s; T[17]-=.35*s; T[8]+=.10*s; }
  else { T.fill(0); const b=sin(f.ph*.5); T[0]=-1; mix(T,1,{7:-.04+b*.02,12:.05,13:-.07,14:.3,15:.05,16:.07,17:.3,26:-.3,27:.3,18:.08,20:-.12,22:-.04,24:-.08}); }
  const cote=!f.act&&(f.base==='garde'||f.base==='keep'); f.net=cote?min(1,(f.net||0)+dt*5):0; let hard=f.rate; // une fois en place, les jambes suivent le pas sans retard
  if(f.act){ const a=f.act; a.t+=dt; const k=a.t/a.d; if(k>=1&&!a.stay) f.act=null; else { ACTS[a.name](T,min(k,1),a); hard=a.name==='strike'?60:a.name==='volee'?900:a.name==='encaisse'?110:a.name==='serre'?45:30; } }
  T[3]+=f.lean;
  if(f.act&&f.act.n!==4){ T[26]*=.25; T[27]*=.25; }
  for(let i=0;i<28;i++) J[i]=i===2?T[2]:damp(J[i],T[i],cote&&(i===3||i===6||i>17&&i<26)?lerp(hard,600,f.net*f.net):hard,dt);
  const b=f.bones, foot=(t,k,c)=>.41*cos(J[4]+t)+.41*cos(J[4]+t+k)+max(.11,.07-.2*sin(J[4]+t+k+c)); // la pointe compte quand le talon se lève
  let ground=max(foot(J[18],J[20],J[21]),foot(J[22],J[24],J[25])); const chute=f.act&&(f.act.name==='fall'||f.act.name==='slide'); if(vol&&!f.act) ground=max(ground,vol); if(f.act?.name==='slide') ground=foot(J[18],J[20],J[21]);
  if(cote){ const r=J[3]+J[6], h=(t,k,z,m)=>(.41*cos(J[4]+t)+.41*cos(J[4]+t+k))*cos(r+z)-m*.092*sin(r)+.09; ground=max(h(J[18],J[20],J[19],-1),h(J[22],J[24],J[23],1)); } // jambes écartées et bassin penché : le pied d'appui touche vraiment
  // y négatif = « pose-toi au sol » ; on fond les deux régimes pour éviter les sauts
  f.air=damp(f.air??0,T[0]<0?0:1,24,dt); const base=T[0]<0?ground+(-T[0]-1):chute?max(T[0],ground-.07):T[0]; f.hy=damp(f.hy??.93,base,f.act?.name==='volee'?900:T[0]<0?(cote?lerp(40,240,f.net):40):26,dt);
  b[0].position.y=f.hy+f.alt; f.bal=damp(f.bal||0,f.act?0:bal,20,dt); b[0].position.x=f.bal; b[0].rotation.set(J[1]+J[4],J[2]+J[5],J[3]+J[6]);
  b[1].rotation.set(J[7],J[8],J[9]); b[2].rotation.set(J[10],J[11],0);
  for(const [m,i,h] of [[-1,12,4],[1,15,6]]){ const l=ease(clamp((.35-cos(J[i])*cos(J[i+1]))/1.25)), x=m*(.152-.016*l), y=.365+.046*l; b[h].position.x=b[m<0?18:19].position.x=x; b[h].position.y=b[m<0?18:19].position.y=y; } // la clavicule accompagne le bras
  f.plie=damp(f.plie||0,f.act?.name==='slide'?1:0,16,dt); b[18].rotation.set(J[12]*.5,J[26]*.5,J[13]*.5); b[19].rotation.set(J[15]*.5,J[27]*.5,J[16]*.5); b[4].rotation.set(J[12],J[26],J[13]); b[5].rotation.x=J[14]; b[6].rotation.set(J[15],J[27],J[16]); b[7].rotation.x=J[17];
  f.axe=damp(f.axe||0,f.base==='run'&&!f.act?-J[5]*.85:0,20,dt); b[8].rotation.set(J[18],f.axe,J[19]); b[9].rotation.x=J[20]; b[10].rotation.x=J[21]; b[11].rotation.set(J[22],f.axe+f.plie*1.30,J[23]); b[12].rotation.x=J[24]; b[13].rotation.x=J[25];
  f.hairV+=((-.12*min(1,f.pace/12)-(f.hy-(f.hy0??f.hy))*9)-f.hairA)*dt*190-f.hairV*dt*13; f.hy0=f.hy; f.hairA=clamp(f.hairA+f.hairV*dt,-.5,.5); b[3].rotation.x=-f.hairA*.9;
  { const n=f.act?.name, o=OUVERTE[n]||f.act?.n===4&&n==='pose'?1:0; f.main=damp(f.main,o,18,dt); const H=f.big[1], p=max(.001,(1-f.main)*H), q=max(.001,f.main*H); b[14].scale.setScalar(p); b[16].scale.setScalar(p); b[15].scale.setScalar(f.gants?H:q); b[17].scale.setScalar(f.gants?H:q); b[13].scale.setScalar(f.big[0]); } // poing ou main ouverte
  visage(f,dt); f.group.rotation.y=f.yaw; if(f.tresses&&dt>0) cheveux(f,min(dt,1/30));
}
// Cheveux longs : chaque articulation est un pendule qui traîne derrière le corps, retombe avec la pesanteur et se soulève à la course
const CH={A:new THREE.Vector3(),D:new THREE.Vector3(),C:new THREE.Vector3(),S:new THREE.Vector3(),Q:new THREE.Quaternion(),I:new THREE.Quaternion(),W:new THREE.Vector3()};
function cheveux(f,dt){ const {A,D,C,S:Z,Q,I,W}=CH, g=f.group, souffle=f.act||f.base!=='run'?0:min(1,f.pace/12); g.updateMatrixWorld(true); W.set(sin(f.yaw),0,cos(f.yaw));
  for(const t of f.tresses){ t.par.matrixWorld.decompose(A,Q,Z); A.copy(t.b.position).applyMatrix4(t.par.matrixWorld); I.copy(Q).invert(); const l=t.l*Z.x;
    D.copy(t.d).applyQuaternion(Q); D.y-=.55; if(souffle) D.addScaledVector(W,souffle*(t.av?.06:t.bout?.40:.24)*(1+.22*sin(f.ph*2+(t.bout?1.1:0)))); C.copy(D.normalize()).multiplyScalar(l).add(A); // où la mèche voudrait être
    if(!t.on||t.p.distanceToSquared(C)>1){ t.on=true; t.p.copy(C); t.v.set(0,0,0); }
    const k=t.bout?95:150, c=t.bout?6:8; t.v.addScaledVector(D.copy(C).sub(t.p),k*dt).multiplyScalar(exp(-c*dt)); t.p.addScaledVector(t.v,dt);
    D.copy(t.p).sub(A).normalize().applyQuaternion(I); if(t.av) D.z=min(D.z,t.d.z+.03); else D.z=max(D.z,t.d.z-.02); D.normalize(); // ni dans le torse, ni dans le dos
    const w=D.angleTo(t.d), v=f.act?.name==='volee', m=v?t.av?.10:min(t.m??1,.55):t.m??(t.av?.6:1.0); /* couché en arrière pour frapper, il garde le visage dégagé */ if(w>m) D.lerp(t.d,1-m/w).normalize(); t.b.quaternion.setFromUnitVectors(t.d,D); t.b.updateMatrixWorld(true); t.p.copy(D.applyQuaternion(Q)).multiplyScalar(l).add(A); } }

/* ============ 6. Le stade : décor peint ============ */
const far=new THREE.Group(); scene.add(far);         // ciel, nuages, tribunes : suivent la caméra
const G={ uWet:{value:0}, uEau:{value:new THREE.Color()}, uScroll:{value:0}, uGoal:{value:-1e4}, uMid:{value:-1e4}, uG1:{value:new THREE.Color()}, uG2:{value:new THREE.Color()}, uG3:{value:new THREE.Color()} };
const ground=new THREE.Mesh(new THREE.PlaneGeometry(260,260,72,120).rotateX(-PI/2), new THREE.MeshToonMaterial({gradientMap:ramp}));
ground.material.onBeforeCompile=s=>{ Object.assign(s.uniforms,G,LIT,BG,{uCurve:K});
  s.vertexShader='varying vec2 vG;\n'+curveGLSL+s.vertexShader.replace('#include <project_vertex>',CURVED+'\nvG=wp.xz;');
  s.fragmentShader=`varying vec2 vG;uniform float uScroll,uGoal,uMid,uWet;uniform vec3 uG1,uG2,uG3,uEau;
  `+NOISE+BGGLSL+`float ln(float d,float w){float a=max(fwidth(d),.0015);return 1.-smoothstep(w-a*.5,w+a*.5,abs(d));}
  `+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS).replace('#include <color_fragment>',`
  vec2 g=vec2(vG.x,vG.y-uScroll); float dist=distance(vG,cameraPosition.xz), near=1.-smoothstep(10.,58.,dist), nn=1.-smoothstep(5.,17.,dist);
  float bd=abs(fract((g.y+(ns(vec2(g.x*.9,g.y*.6))-.5)*.9)/24.)-.5)*2.; vec3 c=mix(uG1,uG2,smoothstep(.485,.515,bd));
  // coups de brosse : larges à-plats horizontaux, clairs et sombres
  float wv=(ns(vec2(g.x*.5,g.y*.4))-.5)*.8, b1=ns(vec2(g.x*.085+7.,g.y*1.15+wv)), b2=ns(vec2(g.x*.12+31.,g.y*1.9+wv)), b3=ns(vec2(g.x*.55,g.y*6.));
  c=mix(c,c*vec3(.82,.90,.86),smoothstep(.62,.66,b1)*near); c=mix(c,mix(c,uG3,.2),smoothstep(.68,.72,b2)*near); c=mix(c,mix(c,uG3,.3),smoothstep(.78,.81,b3)*nn);
  c=mix(c,uG3,smoothstep(9.,46.,dist)*.55);
  { vec2 q=g/vec2(.36,.58), ci=floor(q), f=fract(q)-.5; float r=h2(ci+3.); if(r>.87&&nn>0.){ vec2 o=f-vec2(h2(ci+9.)-.5,h2(ci+21.)-.5)*.4; float t=clamp(.5-o.y*2.2,0.,1.), bl=0.; for(int k=-1;k<=1;k++){ float fk=float(k); bl=max(bl,(1.-smoothstep(.022*(1.-t)+.006,.03*(1.-t)+.02,abs(o.x-fk*.075-fk*.13*t)))*step(abs(o.y),.2+.05*float(k==0))); } c=mix(c,r>.95?mix(c,uG3,.6):c*vec3(.58,.76,.68),bl*nn*.8*smoothstep(1.6,3.2,dist)); } }
  // terrain trempé : herbe plus sombre, flaques étirées où le ciel se reflète
  if(uWet>0.){ c*=mix(vec3(1.),vec3(.78,.86,.88),uWet); vec2 gw=g+vec2(ns(g*.45+11.)-.5,ns(g*.45+27.)-.5)*vec2(2.6,1.5); float pf=ns(vec2(gw.x*.16+3.,gw.y*.42))*.75+ns(vec2(gw.x*.7,gw.y*1.7))*.25, fl=smoothstep(.63,.655,pf); c=mix(c,mix(c,uEau,.46),fl*uWet); c=mix(c,mix(c,uEau,.75),fl*smoothstep(.60,.64,ns(vec2(g.x*.35+40.,g.y*2.6)))*uWet); c=mix(c,mix(c,uEau,.35),uWet*smoothstep(12.,50.,dist)*.8); }
  float e=vG.y-uGoal, x=abs(vG.x), w=.075, L=0.;
  L=max(L,ln(x-27.,w));
  if(e>-.2){ L=max(L,ln(e,w)*step(x,27.)); L=max(L,ln(x-9.16,w)*step(e,5.5)); L=max(L,ln(e-5.5,w)*step(x,9.16)); float wa=w*(1.5+dist*.022); L=max(L,ln(x-20.15,wa)*step(e,16.5+wa)); L=max(L,ln(e-16.5,wa)*step(x,20.15+wa)); { float dans=step(x,20.15)*step(e,16.5)*step(0.,e); c=mix(c,c*mix(vec3(.80,.90,.84),vec3(1.06,1.05,.98),smoothstep(-.03,.03,sin(vG.x*PI/3.36))),dans*.85); }
    float r=length(vec2(vG.x,e-11.)); L=max(L,1.-smoothstep(.17,.20,r)); L=max(L,ln(r-9.15,wa)*step(16.5,e)); }
  L=max(L,ln(vG.y-uMid,w)*step(x,27.)); L=max(L,ln(length(vec2(vG.x,vG.y-uMid))-9.15,w));
  c=mix(c,vec3(.86,.89,.80),L*(1.-.35*step(.80,ns(g*vec2(5.,7.)))*near));
  float out_=max(smoothstep(30.,30.1,x),1.-smoothstep(-6.1,-6.,e)); vec3 tr=mix(vec3(.66,.19,.09),vec3(.52,.13,.08),step(.55,ns(g*vec2(.5,1.6)))); tr=mix(tr,vec3(.93),ln(fract((x-30.)/1.3)-.5,.03)*step(30.1,x)); c=mix(c,tr,out_);
  diffuseColor.rgb=c;`).replace(OUTLIGHT,`vec3 outgoingLight; { float sm=smoothstep(.35,.65,getShadowMask()); outgoingLight=bgp(mix(diffuseColor.rgb*vec3(.22,.34,.36)*uFill,diffuseColor.rgb*uKey,sm)); }`); };
ground.receiveShadow=true; ground.frustumCulled=false; scene.add(ground);

const skyU={ uTop:{value:new THREE.Color()}, uMidC:{value:new THREE.Color()}, uLow:{value:new THREE.Color()}, uSunC:{value:new THREE.Color()}, uSunP:{value:new THREE.Vector3()}, uStars:{value:0}, uT:{value:0}, ...BG };
const sky=new THREE.Mesh(new THREE.SphereGeometry(480,32,24), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, uniforms:skyU,
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vD;uniform vec3 uTop,uMidC,uLow,uSunC,uSunP;uniform float uStars,uT;`+NOISE+BGGLSL+`
  void main(){ vec3 d=normalize(vD); float y=clamp(d.y,0.,1.), sz=atan(d.x,-d.z), az=abs(atan(d.z,d.x))+1.57;
  float n=ns(vec2(az*3.+20.,y*26.)), n2=ns(vec2(az*9.+50.+n*2.,y*90.)); float k=y+(n-.5)*.10+(n2-.5)*.022; // poils de brosse
  vec3 c=mix(uLow,uMidC,smoothstep(.02,.24,k)); c=mix(c,uTop,smoothstep(.20,.62,k));
  float st=ns(vec2(az*2.2+9.,y*34.+az*2.))*.7+ns(vec2(az*14.,y*110.))*.3; c=mix(c,mix(c,uLow,.55),smoothstep(.60,.76,st)*smoothstep(.10,.2,y)*(1.-uStars*.8)); // cirrus
  vec2 s=vec2(sz-uSunP.x,(d.y-uSunP.y)); float sr=length(s)+(n2-.5)*.004; if(uSunP.z>0.){ float bigs=step(.07,uSunP.z); c=mix(c,mix(c,uSunC,.35),(1.-smoothstep(uSunP.z*1.7,uSunP.z*3.1,sr))*bigs); c=mix(c,mix(c,uSunC,.5),(1.-smoothstep(uSunP.z*1.05,uSunP.z*2.0,sr))*bigs); c+=uSunC*.55*exp(-sr*sr/(uSunP.z*uSunP.z*5.))*(1.-bigs); c=mix(c,uSunC,1.-smoothstep(uSunP.z*.98,uSunP.z*1.02,sr)); }
  vec2 a=vec2(az*28.,d.y*44.),i=floor(a),f=fract(a)-.5; float q=h2(i+40.); vec2 o=f-vec2(h2(i+3.)-.5,h2(i+7.)-.5)*.5; float star=max(smoothstep(.13,.03,length(o)),smoothstep(.035,.0,min(abs(o.x),abs(o.y)))*smoothstep(.34,.05,length(o))*step(.965,q));
  c+=uStars*step(.88,q)*star*(.65+.35*sin(uT*3.+q*90.)); gl_FragColor=vec4(bgp(c),1.);
  #include <colorspace_fragment>
  }` })); sky.renderOrder=-10; far.add(sky);

/* Nuages à l'aérographe : lobes fondus les uns dans les autres, dessus clair, dessous dans l'ombre, bords qui s'effilochent. Rouge = lumière, alpha = matière */
const vnoise=(seed)=>{ const r=mulberry(seed), T=Float32Array.from({length:4096},r), at=(x,y)=>T[((y&63)<<6)|(x&63)]; return (x,y)=>{ const i=floor(x),j=floor(y); let f=x-i,g=y-j; f=f*f*(3-2*f); g=g*g*(3-2*g); return lerp(lerp(at(i,j),at(i+1,j),f),lerp(at(i,j+1),at(i+1,j+1),f),g); }; };
const cloudTex=[0,1,2].map(v=>canvasTex(400,200,(c,w,h)=>{ const n=vnoise(31+v), r=mulberry(90+v*7), L=[]; const N=[7,9,6][v];
  for(let i=0;i<N;i++){ const k=(i+.5)/N, e=sin(PI*k); L.push([.13+.74*k+(r()-.5)*.05,.66-.05*r(),.07+.09*e*(.7+r()*.5)]); if(e>.5) L.push([.13+.74*k+(r()-.5)*.09,.64-.17*e-.06*r(),.07+.06*r()]); if(e>.85) L.push([.24+.52*k+(r()-.5)*.08,.40-.07*r(),.06+.05*r()]); }
  for(let i=0,n0=L.length;i<34;i++){ const [a,b,s]=L[floor(r()*n0)], q=-PI*(.08+.84*r()), t=s*(.34+.3*r()); L.push([a+cos(q)*s*1.02,b+sin(q)*s*1.9,t*.62]); }
  const im=c.createImageData(w,h), D=im.data; for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const X=x*1.6,Y=y*1.6, a1=X*.83+Y*.56,b1=Y*.83-X*.56,a2=X*.45-Y*.89,b2=Y*.45+X*.89, nx=n(a1/34,b1/30)*.6+n(a2/15+9,b2/14)*.4,nf=n(a2/7,b2/6), ns_=n(X/46,Y/5), u=x/w+(nx-.5)*.04, q=y/h+(nx-.5)*.075+(nf-.5)*.018; let W=0,lx=0,ly=0;
    for(const [a,b,s] of L){ const dx=(u-a)/s,dy=(q-b)/s*.5, m=1-hypot(dx,dy); if(m<-.35) continue; const e=Math.exp(m*13); W+=e; lx+=dx*e; ly+=dy*e; } // lobes fondus, aucune arête
    const best=W>0?Math.log(W)/13:-1; if(W>0){ lx/=W; ly/=W; } const al=clamp(best*4.2+.12+(nf-.5)*.35)*(1-clamp((y/h-.69-(ns_-.5)*.12)*7)), t=clamp(.60-lx*.34-ly*.78+(.50-q)*1.25+(nx-.5)*.34+(nf-.5)*.10-clamp(best-.45)*.25); const k=(y*w+x)*4; D[k]=D[k+1]=D[k+2]=t*255; D[k+3]=al*255; }
  c.putImageData(im,0,0); }));
cloudTex.forEach(t=>t.colorSpace=THREE.NoColorSpace);
const cloudU={ uCl:{value:new THREE.Color()}, uCs:{value:new THREE.Color()}, ...BG };
const clouds=new THREE.Group(); far.add(clouds);
for(let i=0;i<14;i++){ const a=i/14*2*PI+.24, m=new THREE.Mesh(new THREE.PlaneGeometry(2,1),new THREE.ShaderMaterial({ uniforms:{map:{value:cloudTex[i%3]},...cloudU}, transparent:true, depthWrite:false, side:THREE.DoubleSide, vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vU;uniform sampler2D map;uniform vec3 uCl,uCs;'+NOISE+BGGLSL+'void main(){vec4 t=texture2D(map,vU);if(uBg.x>.6)discard;float m=texture2D(map,vU,4.6).r*.62+texture2D(map,vU,3.4).r*.26+(vU.y-.42)*.42+.07, br=(ns(vU*vec2(26.,90.))-.5)*.10+(ns(vU*vec2(9.,22.))-.5)*.10; m+=br; float k=.52*smoothstep(.36,.46,m)+.48*smoothstep(.56,.70,m);float bd=min(vU.x,1.-vU.x)+br*.35; float a=smoothstep(.12,.80,(t.a+br*.8)*smoothstep(.01,.13,bd));gl_FragColor=vec4(bgp(mix(uCs,uCl,k)),a*mix(.62,.97,k));\n#include <colorspace_fragment>\n}' }));
  m.renderOrder=-9; clouds.add(m); }
function ciel(n){ const r=mulberry(n*7+3), g=.16+r()*.5; clouds.rotation.y=0; clouds.children.forEach((m,i)=>{ const a=(i+(r()-.5)*.85)/14*2*PI+g, h=r(), e=88+118*pow(h,1.3), s=(64+66*r())*(e>150?.82:1); m.visible=r()>.12; m.position.set(sin(a)*400,e,-cos(a)*400); m.scale.set(s*(r()<.5?-1:1)*(1+.35*r()),s,1); m.lookAt(0,e*.6,0); m.renderOrder=-9-e*.001; }); } ciel(1); // un ciel par niveau

/* Tribune : deux étages de foule à l'aquarelle, façade bleue, garde-corps, panneaux. Hauteurs en mètres, 0 = regard */
const TB=-15, TT=11.5, TW=4096, TH=640, tY=m=>(TT-m)/(TT-TB)*TH, tX=TW/157;
const GROS=n=>LANG==='zh'?`900 ${n}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`:`400 ${n}px "Dela Gothic One","Arial Black",sans-serif`, mots=[];
const drawBoards=c=>{ const names=[['FOUFOOT','#ffffff','#2c5a9c'],['UNE-DEUX','#bf3b2d','#ffffff'],['TIKI-TAKA','#e9b93c','#1a2446'],['LA LUCARNE','#1a2446','#ffffff'],['PETIT PONT','#ffffff','#bf3b2d'],['GRAND PONT','#2f7a4d','#ffffff'],['COUP FRANC','#2c5a9c','#e9b93c'],['HORS-JEU','#ffffff','#1a2446'],['MI-TEMPS','#c96f2e','#ffffff'],['PLEINE AXE','#86b2c6','#1a2446'],['CONTRE-PIED','#ffffff','#2f7a4d'],['LE VIRAGE','#bf3b2d','#e9b93c']], bw=TW/names.length, y=tY(-10.4), h=tY(-13.6)-y;
  c.textAlign='center'; c.textBaseline='middle'; names.forEach(([n,b,f],i)=>{ const t=tr(n), x=i*bw; mots.push(t); c.fillStyle=b; c.fillRect(x,y,bw,h); c.fillStyle='#00000022'; c.fillRect(x,y+h*.78,bw,h*.22); c.fillStyle=f; c.font=GROS(58); const m=c.measureText(t).width; c.save(); c.translate(x+bw/2,y+h*.52); c.scale(min(1.25,bw*.84/m),1); c.fillText(t,0,0); c.restore(); c.strokeStyle='#0b1230'; c.lineWidth=5; c.strokeRect(x,y,bw,h); });
  const ban=[['ALLEZ FOUFOOT !','#dfe9ff','#2a55b8',300,560],['PASSE ET VA','#1f3f94','#cfdcff',1500,430],['ONZE ÉTOILES','#dfe9ff','#2a55b8',2500,470],['TOUS DERRIÈRE','#1f3f94','#cfdcff',3440,480]]; const by=tY(3.05), bh=tY(.55)-by;
  for(const [n,b,f,x,l] of ban){ const t=tr(n); mots.push(t); c.fillStyle=b; c.beginPath(); c.moveTo(x,by); c.lineTo(x+l,by); c.lineTo(x+l-6,by+bh); c.quadraticCurveTo(x+l/2,by+bh+7,x+6,by+bh); c.fill(); c.strokeStyle='#0b1230'; c.lineWidth=4; c.stroke(); c.fillStyle=f; c.font=GROS(46); const m=c.measureText(t).width; c.save(); c.translate(x+l/2,by+bh*.54); c.scale(min(1.2,l*.9/m),1); c.fillText(t,0,0); c.restore(); } };
const crowdC=canvasTex(TW,TH,(c,w,h)=>{ const r=mulberry(12), pick=a=>a[floor(r()*a.length)];
  const tier=(y0,y1,wash,k)=>{ const a=tY(y1),b=tY(y0); const g=c.createLinearGradient(0,a,0,b); g.addColorStop(0,wash[0]); g.addColorStop(1,wash[1]); c.fillStyle=g; c.fillRect(0,a,w,b-a); c.save(); c.beginPath(); c.rect(0,a,w,b-a); c.clip();
    for(let i=0;i<90;i++){ c.globalAlpha=.28+r()*.3; c.fillStyle=pick(['#dfe6ea','#c6d2de','#6f8db4','#55709e','#7f7fae','#a9a6c6','#42639a']); c.beginPath(); c.ellipse(r()*w,a+r()*(b-a),60+r()*130,16+r()*30,(r()-.5)*.3,0,7); c.fill(); } c.globalAlpha=1;
    const packs=[['#eef0ee','#dfe6ea','#c6d2de','#eef0ee','#9fb4cc'],['#d5dfe8','#7f9fc4','#5a7fae','#3f6296','#b7c8da'],['#a9a6c6','#7a7fb0','#d8dce6','#5d679c','#cbb9c4'],['#e8ecf0','#d9b866','#c9d4e2','#b9626a','#8fa6c4'],['#3f6296','#2f4a7c','#7f9fc4','#d5dfe8','#66689c']], big=vnoise(77), dy=21*k, dx=29*k;
    for(let y=a+2;y<b+14;y+=dy) for(let x=(floor(y/dy)%2)*dx/2;x<w;x+=dx){ if(r()<.05) continue; const X=x+(r()-.5)*9,Y=y+(r()-.5)*6,s=k*(1.5+r()*.5), cols=packs[floor(big(X/190,Y/60+k*9)*4.99)]; c.fillStyle=pick(cols); c.globalAlpha=.95; c.beginPath(); c.ellipse(X,Y+7*s,9.4*s,8.6*s,(r()-.5)*.5,0,7); c.fill(); if(r()<.1){ c.lineWidth=4*s; c.lineCap='round'; c.strokeStyle=c.fillStyle; c.beginPath(); c.moveTo(X-7*s,Y+3*s); c.lineTo(X-10*s,Y-9*s); c.moveTo(X+7*s,Y+3*s); c.lineTo(X+10*s,Y-9*s); c.stroke(); }
      if(r()<.42){ c.fillStyle=pick(['#dcb290','#c99a76','#e2c2a4']); c.beginPath(); c.ellipse(X,Y-3*s,4.9*s,5.2*s,0,0,7); c.fill(); c.fillStyle=pick(['#2b2f5c','#34406f','#4a3f6a']); c.beginPath(); c.ellipse(X,Y-5.4*s,5.3*s,3.8*s,0,PI*.92,PI*2.08); c.fill(); } }
    c.globalAlpha=1; for(let x=130;x<w;x+=w/11){ c.fillStyle='#cfd9f2'; c.beginPath(); c.moveTo(x-9,a); c.lineTo(x+9,a); c.lineTo(x+17,b); c.lineTo(x-17,b); c.fill(); c.strokeStyle='#5b74b8'; c.lineWidth=2.4; for(let y=a;y<b;y+=11){ c.beginPath(); c.moveTo(x-14,y); c.lineTo(x+14,y); c.stroke(); } }
    for(let i=0;i<46;i++){ c.globalAlpha=.14+r()*.2; c.fillStyle=pick(['#dfe6ea','#3f6296','#66689c','#26406e','#7fa9c0']); c.beginPath(); c.ellipse(r()*w,a+r()*(b-a),80+r()*120,18+r()*34,(r()-.5)*.4,0,7); c.fill(); } c.globalAlpha=1; c.restore(); };
  tier(-8.7,.3,['#6b85b0','#93a9c8'],1.06); tier(3.4,TT,['#3c5288','#6a82b0'],.92);
  c.fillStyle='#0d1a5a70'; c.beginPath(); c.moveTo(0,tY(TT)); for(let x=0;x<=w;x+=w/8) c.lineTo(x,tY(x/(w/8)%2?7.6:8.3)); c.lineTo(w,tY(TT)); c.fill(); // ombre du toit
  c.fillStyle='#0d1a5a5c'; c.fillRect(0,tY(.3),w,tY(-1.1)-tY(.3));
  const wall=(y0,y1,a,b)=>{ const g=c.createLinearGradient(0,tY(y1),0,tY(y0)); g.addColorStop(0,a); g.addColorStop(1,b); c.fillStyle=g; c.fillRect(0,tY(y1),w,tY(y0)-tY(y1)); };
  wall(.3,3.4,'#4a76ac','#2b5088'); for(let x=0;x<w;x+=64){ c.fillStyle='#233f70'; c.fillRect(x,tY(3.2),4,tY(.3)-tY(3.2)); } c.fillStyle='#bfe0ff'; c.fillRect(0,tY(.55),w,5);
  wall(-10.4,-8.7,'#5680b0','#305a92'); wall(TB-1,-13.6,'#1b6a3c','#124c2e');
  const rail=(y,h)=>{ const a=tY(y+h),b=tY(y); c.strokeStyle='#eaf4ff'; c.lineWidth=5; c.beginPath(); c.moveTo(0,a); c.lineTo(w,a); c.stroke(); c.lineWidth=3; c.beginPath(); c.moveTo(0,(a+b)/2); c.lineTo(w,(a+b)/2); for(let x=8;x<w;x+=26){ c.moveTo(x,a); c.lineTo(x,b); } c.stroke(); };
  rail(3.4,1.05); rail(-8.7,1); c.strokeStyle='#0b1230'; c.lineWidth=4; for(const y of [3.4,.3,-8.7,-10.4]){ c.beginPath(); c.moveTo(0,tY(y)); c.lineTo(w,tY(y)); c.stroke(); }
  drawBoards(c); });
crowdC.wrapS=THREE.RepeatWrapping; crowdC.anisotropy=2;
document.fonts?.load(GROS(60),mots.join('')).then(()=>{ drawBoards(crowdC.image.getContext('2d')); crowdC.needsUpdate=true; }).catch(()=>{});
const crowdU={ uJump:{value:0}, uT:{value:0}, uCrowd:{value:new THREE.Color()}, uHaze:{value:new THREE.Color()}, map:{value:crowdC}, ...BG };
const stand=new THREE.Mesh(new THREE.CylinderGeometry(150,150,54,120,1,true).translate(0,TT-27,0), new THREE.ShaderMaterial({ uniforms:crowdU, side:THREE.BackSide, vertexShader:'varying vec3 vQ;void main(){vQ=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vQ;uniform sampler2D map;uniform float uJump,uT;uniform vec3 uCrowd,uHaze;`+NOISE+BGGLSL+`
  void main(){ float th=atan(vQ.x,-vQ.z), y=vQ.y, front=1.-smoothstep(.755,.775,min(abs(th),3.14159-abs(th))); float top=mix(6.6,${TT.toFixed(1)},front); if(y>top) discard;
  vec2 u=vec2(th/6.28318*6.,(y-(${TB.toFixed(1)}))/${(TT-TB).toFixed(1)}); float cell=floor(u.x*170.), hh=fract(sin(cell*12.9)*4375.5); float inC=step(-8.2,y)*step(y,-.3)+step(4.6,y); vec2 dx=dFdx(u),dy=dFdy(u); if(abs(dx.x)>.5) dx.x=0.; if(abs(dy.x)>.5) dy.x=0.;
  u.y-=(.003+uJump*.026)*inC*abs(sin(uT*(3.+uJump*6.)+hh*6.28)); float fl=mix(1.6,5.2,inC); vec3 c=textureGrad(map,u,dx*fl,dy*fl).rgb; { float y=dot(c,vec3(.2126,.7152,.0722)), t=ns(vec2(u.x*46.,y*3.+vQ.y*.35)); c=mix(c,mix(vec3(.05,.10,.24),mix(vec3(.13,.13,.34),vec3(.10,.26,.34),t),smoothstep(.05,.5,y))*2.1*(.35+y),inC*.42); } c*=uCrowd; c=mix(c,vec3(.012,.02,.07),step(top-.26,y)*(1.-front)); c=mix(c,uHaze,.24+.20*step(y,-10.4)*step(-13.7,y)); gl_FragColor=vec4(bgp(c),1.);
  #include <colorspace_fragment>
  }` })); stand.renderOrder=-8; far.add(stand);

/* Toit au-dessus de la tribune d'en face (et de son vis-à-vis) : charpente sombre, bandeau clair, drapeaux */
const flatFar=(map,o={})=>new THREE.ShaderMaterial({ uniforms:{map:{value:map},uCrowd:crowdU.uCrowd,uHaze:crowdU.uHaze,...BG}, side:THREE.DoubleSide, transparent:!!o.t, depthWrite:!o.t, vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'varying vec2 vU;uniform sampler2D map;uniform vec3 uCrowd,uHaze;'+BGGLSL+'void main(){vec4 t=texture2D(map,vU);if(t.a<.5)discard;gl_FragColor=vec4(bgp(mix(t.rgb*uCrowd,uHaze,.20)),1.);\n#include <colorspace_fragment>\n}' });
{ const tex=canvasTex(512,512,(c,w,h)=>{ const g=c.createLinearGradient(0,h,0,150); g.addColorStop(0,'#141f52'); g.addColorStop(1,'#2c4390'); c.fillStyle=g; c.fillRect(0,0,w,h); c.strokeStyle='#6f8edb'; c.lineWidth=5; for(let x=0;x<=w;x+=64){ c.beginPath(); c.moveTo(x,h); c.lineTo(x,150); c.stroke(); } c.lineWidth=3; for(let x=0;x<w;x+=64){ c.beginPath(); c.moveTo(x,420); c.lineTo(x+32,300); c.lineTo(x+64,420); c.moveTo(x,290); c.lineTo(x+32,190); c.lineTo(x+64,290); c.stroke(); } for(const y of [420,290,180]){ c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke(); }
    c.fillStyle='#f4f8ff'; c.fillRect(0,20,w,130); c.fillStyle='#c3d3f2'; c.fillRect(0,112,w,38); c.fillStyle='#33629c'; c.fillRect(0,54,w,24); c.strokeStyle='#8fa6d6'; c.lineWidth=2.5; for(let x=0;x<=w;x+=32){ c.beginPath(); c.moveTo(x,20); c.lineTo(x,150); c.stroke(); } c.strokeStyle='#0b1230'; c.lineWidth=8; for(const y of [16,152]){ c.beginPath(); c.moveTo(0,y); c.lineTo(w,y); c.stroke(); } }); tex.wrapS=THREE.RepeatWrapping;
  const mat=flatFar(tex), P=[],U=[],I=[],N=48,rows=[[150,TT-.4,0],[133,14.9,.70],[132.6,17.4,1]]; for(let i=0;i<=N;i++) for(const [r,y,v] of rows){ const a=lerp(-.74,.74,i/N); P.push(sin(a)*r,y,-cos(a)*r); U.push(i/N*13,v); } for(let i=0;i<N;i++) for(let k=0;k<2;k++){ const a=i*3+k; I.push(a,a+3,a+1,a+1,a+3,a+4); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); for(const q of [0,PI]){ const m=new THREE.Mesh(g,mat); m.rotation.y=q; m.renderOrder=-7; far.add(m); } }
/* Bout de la tribune : le mur descend en biais vers les petits gradins, percé d'arcades ; dessiné au même trait que la foule (44 px par mètre) */
{ const pignon=flatFar(canvasTex(616,1320,(c,w,h)=>{ const X=x=>x*44, Y=y=>(19.5-y)*44, NV='#0b1230', r=mulberry(8), sl=x=>13.6-(x-5.2)*.932, poly=(P,f,s)=>{ c.beginPath(); P.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](X(x),Y(y))); c.closePath(); if(f){ c.fillStyle=f; c.fill(); } if(s){ c.strokeStyle=NV; c.lineWidth=s; c.stroke(); } }, lin=(a,b,y0,y1)=>{ const g=c.createLinearGradient(0,Y(y0),0,Y(y1)); g.addColorStop(0,a); g.addColorStop(1,b); return g; };
    c.lineJoin='round'; const mur=[[0,14.9],[3.9,14.9],[5.2,sl(5.2)],[12.6,6.7],[13.3,6.6],[13.3,-9.2],[0,-9.2]];
    poly(mur,lin('#eaf0fd','#b7c6ea',14,-9)); c.save(); poly(mur); c.clip();
    for(let i=0;i<40;i++){ c.globalAlpha=.10+r()*.14; c.fillStyle=['#ffffff','#8fa6dc','#c9b6ec'][floor(r()*3)]; c.beginPath(); c.ellipse(r()*w,r()*h,40+r()*90,14+r()*26,(r()-.5)*.4,0,7); c.fill(); } c.globalAlpha=1;
    poly([[4.4,14.9],[5.2,12.5],[11.7,6.4],[11.7,-9.3],[14,-9.3],[14,15]],'#9db0de'); // l'épaisseur du mur, à l'ombre
    const arche=(x,y0,y1,l)=>{ const t=y1-l/2, P=()=>{ c.beginPath(); c.moveTo(X(x),Y(y0)); c.lineTo(X(x),Y(t)); c.arc(X(x+l/2),Y(t),X(l/2),PI,0); c.lineTo(X(x+l),Y(y0)); c.closePath(); }; P(); c.fillStyle=lin('#2c3f86','#6780c6',y1,y0); c.fill(); c.save(); P(); c.clip(); c.strokeStyle='#8ea4dc'; c.lineWidth=4; for(let k=0;k<7;k++){ c.beginPath(); c.moveTo(X(x),Y(y0+k*.9)); c.lineTo(X(x+l),Y(y0+k*.9+.9)); c.stroke(); } c.fillStyle='#1d2c68'; c.fillRect(X(x),Y(y1),X(.24),X(y1-y0)); c.restore(); P(); c.strokeStyle='#31437f'; c.lineWidth=4; c.stroke(); };
    for(let i=0;i<4;i++){ const x=.75+2.75*i; arche(x,-8,-3.5,1.75); arche(x,-1.1,3.3,1.75); if(sl(x+1.9)>10.6) arche(x,5.7,10,1.75); }
    for(const y of [-2.3,4.5]){ c.fillStyle='#f8fbff'; c.fillRect(0,Y(y+.42),w,X(.42)); c.fillStyle='#7f94cc'; c.fillRect(0,Y(y),w,X(.2)); }
    c.restore();
    poly([[3.6,15.1],[5.3,sl(5.3)+.35],[12.7,7.1],[12.7,6.4],[5.1,sl(5.1)-.45],[3.6,14.1]],'#ffffff',5); // rampant
    c.strokeStyle='#dfe9ff'; c.lineWidth=4; c.beginPath(); for(let x=5.6;x<12.6;x+=.62){ c.moveTo(X(x),Y(sl(x)+.2)); c.lineTo(X(x),Y(sl(x)+1.25)); } c.moveTo(X(5.4),Y(sl(5.4)+1.25)); c.lineTo(X(12.6),Y(sl(12.6)+1.25)); c.stroke();
    c.strokeStyle=NV; c.lineWidth=5; c.beginPath(); [[12.7,6.9],[13.3,6.6],[13.3,-9.2]].forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](X(x),Y(y))); c.stroke();
    const toit=[[-.2,17.55],[4.3,17.2],[5.4,16.3],[4.6,15.1],[-.2,14.8]]; poly(toit,'#f4f8ff'); c.save(); poly(toit); c.clip(); c.fillStyle='#c3d3f2'; c.fillRect(0,Y(15.5),w,60); c.fillStyle='#33629c'; c.fillRect(0,Y(16.75),X(4.4),X(.45)); c.restore(); poly(toit,null,5); }));
  for(const q of [0,PI]) for(const s of [-1,1]){ const a=q+s*.783, m=new THREE.Mesh(new THREE.PlaneGeometry(14,30),pignon); m.position.set(sin(a)*131,4.5,-cos(a)*131); m.rotation.y=-a; m.scale.x=s; m.renderOrder=-6.9; far.add(m); } }
/* Drapeaux : tissu qui ondule, cinq dessins, trois tons de pli, un trait fin ; hampe à boule dorée */
const FN=14, FO=new THREE.Object3D(), flags=new THREE.InstancedMesh(new THREE.PlaneGeometry(5.4,3.2,22,6).translate(2.7,0,0),new THREE.ShaderMaterial({ side:THREE.DoubleSide, uniforms:{ uT:crowdU.uT, uCrowd:crowdU.uCrowd, uHaze:crowdU.uHaze, ...BG },
  vertexShader:`uniform float uT;varying vec2 vF;varying float vS;varying vec3 vC;flat varying int vN;
  void main(){ vec3 p=position; float x=p.x/5.4, s=float(gl_InstanceID)*1.7, k=x*6.6-uT*5.6+s, a=smoothstep(0.,.45,x)*(.35+.65*x);
  vS=cos(k+p.y*.42)*.75*min(1.,x*3.)+cos(k*1.7+p.y*.8+s)*.3*a; p.y+=(sin(k+p.y*.25)*.46+sin(k*1.7+s)*.13)*a-.5*x*x; p.x-=(.5+.5*cos(2.*k))*a*.3+.22*x; vF=uv; vC=instanceColor; vN=gl_InstanceID; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }`,
  fragmentShader:`varying vec2 vF;varying float vS;varying vec3 vC;flat varying int vN;uniform vec3 uCrowd,uHaze;`+BGGLSL+`
  float st(float e,float v){ float a=max(fwidth(v),1e-4)*.75; return smoothstep(e-a,e+a,v); }
  void main(){ int n=vN%5; vec2 u=vF, q=vec2(u.x*5.4,(u.y-.5)*3.2); vec3 W=vec3(.95,.97,1.)*uCrowd, c=vC; float queue=n==1||n==4?1.05*(1.-abs(q.y)/1.6):0., bord=5.4-queue-q.x; if(bord<0.) discard;
  if(n==0) c=mix(c,W,st(-.53,q.y)*(1.-st(.53,q.y))); else if(n==1) c=mix(c,W,st(-.42,q.y-q.x*.5+1.2)*(1.-st(.42,q.y-q.x*.5+1.2))); else if(n==2) c=mix(W,c,st(2.5,q.x)); else if(n==3) c=mix(W,c,st(.86,length(q-vec2(2.6,0.)))); else c=mix(c,W,st(1.3,q.x)*(1.-st(1.95,q.x)));
  c*=.70+.17*st(-.42,vS)+.13*st(.12,vS)+.07*st(.72,vS); float e=min(min(q.x,bord*.8),1.6-abs(q.y)); c=mix(vec3(.012,.02,.07),c,st(.085,e)); c=mix(c,uHaze,.14); gl_FragColor=vec4(bgp(c),1.);
  #include <colorspace_fragment>
  }` }),FN), poles=new THREE.InstancedMesh(new THREE.PlaneGeometry(.9,7.4).translate(0,-1.6,0),new THREE.ShaderMaterial({ side:THREE.DoubleSide, transparent:true, depthWrite:false, uniforms:{ uCrowd:crowdU.uCrowd, ...BG }, vertexShader:'varying vec2 vF;void main(){vF=vec2(position.x,position.y);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vF;uniform vec3 uCrowd;'+BGGLSL+'void main(){ float a=fwidth(vF.x), b=length(vF-vec2(0.,1.82)), p=1.-smoothstep(.12-a,.12+a,abs(vF.x)), o=1.-smoothstep(.27-a,.27+a,b); p*=step(vF.y,1.8); vec3 c=mix(mix(vec3(.05,.08,.24),vec3(.42,.52,.80),step(abs(vF.x+.03),.045)),mix(vec3(.05,.07,.2),mix(vec3(.98,.62,.10),vec3(1.,.88,.35),step(vF.x,.0)),1.-smoothstep(.17,.17+a,b)),o)*uCrowd; float k=max(p,o); if(k<.02) discard; gl_FragColor=vec4(bgp(c),k);\n#include <colorspace_fragment>\n}' }),FN);
{ const c=new THREE.Color(1,1,1); for(let i=0;i<FN;i++){ const h=i%(FN/2), a=lerp(-.66,.66,h/(FN/2-1))+(i<FN/2?0:PI); FO.position.set(sin(a)*132,21.4+(i%2)*.7,-cos(a)*132); FO.rotation.y=-a; FO.updateMatrix(); flags.setMatrixAt(i,FO.matrix); poles.setMatrixAt(i,FO.matrix); flags.setColorAt(i,c); } flags.renderOrder=-6.95; poles.renderOrder=-6.9; far.add(poles,flags); }
/* Derrière les virages : arbres et pylônes */
const trees=new THREE.Mesh(new THREE.CylinderGeometry(172,172,20,96,1,true).translate(0,11,0),flatFar(canvasTex(2048,256,(c,w,h)=>{ const r=mulberry(5), lay=(col,y,s,n)=>{ c.fillStyle=col; for(let i=0;i<n;i++){ const x=(i+r()*.8)/n*w,q=s*(.7+r()*.6); for(const o of [-w,0,w]){ c.beginPath(); c.arc(x+o,y+r()*8,q,0,7); c.fill(); } } c.fillRect(0,y,w,h-y); }; c.clearRect(0,0,w,h); lay('#7fb8d8',150,26,26); lay('#4f97a8',168,34,34); lay('#2f7f6a',190,32,44); lay('#1f6a50',214,26,60); })));
trees.material.uniforms.map.value.wrapS=THREE.RepeatWrapping; trees.geometry.attributes.uv.array.forEach((v,i,a)=>{ if(i%2===0) a[i]=v*5; }); trees.renderOrder=-8.5; trees.material.side=THREE.BackSide; far.add(trees);
const mast=canvasTex(256,512,(c,w,h)=>{ c.strokeStyle='#26366e'; c.lineWidth=11; c.beginPath(); c.moveTo(104,h); c.lineTo(120,130); c.moveTo(152,h); c.lineTo(136,130); for(let y=170,k=0;y<h;y+=46,k++){ c.moveTo(k%2?108:148,y); c.lineTo(k%2?150:106,y+46); } c.stroke(); c.fillStyle='#1b2756'; c.fillRect(20,14,216,128); for(let i=0;i<5;i++) for(let j=0;j<3;j++){ c.fillStyle='#fdfcf0'; c.beginPath(); c.arc(46+i*41,36+j*42,15,0,7); c.fill(); c.strokeStyle='#8ea4dc'; c.lineWidth=4; c.stroke(); } });
const glowT=canvasTex(128,128,(c)=>{ const g=c.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(225,236,255,.55)'); g.addColorStop(1,'rgba(180,205,255,0)'); c.fillStyle=g; c.fillRect(0,0,128,128); });
const lamps=[-.95,.95,2.2,-2.2].map(a=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(17,34),flatFar(mast,{t:1})); m.position.set(sin(a)*160,20,-cos(a)*160); m.rotation.y=-a; m.renderOrder=-8.4; const g=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})); g.position.set(sin(a)*156,32,-cos(a)*156); g.scale.set(62,46,1); g.renderOrder=-6; far.add(m,g); return g; });
function paintTheme(T,riv,eau=0){ const c=(u,v)=>u.value.set(v); G.uWet.value=eau; c(G.uEau,T.low); if(eau){ EAU.set(T.low).lerp(C3.set(0xf4f6f0),.58); gerbeM.material.color.copy(EAU); rondM.material.color.copy(EAU); } c(skyU.uTop,T.top); c(skyU.uMidC,T.mid); c(skyU.uLow,T.low); c(skyU.uSunC,T.sunC); skyU.uSunP.value.set(...T.sunAt); skyU.uStars.value=T.stars; c(G.uG1,T.g1); c(G.uG2,T.g2); c(G.uG3,T.g3); c(crowdU.uCrowd,T.crowd); c(crowdU.uHaze,T.haze); c(cloudU.uCl,T.cl); c(cloudU.uCs,T.cs);
  LIT.uKey.value.set(T.key); LIT.uFill.value.set(T.fill); const r=new THREE.Color(T.rim); LIT.uRim.value.set(r.r,r.g,r.b,T.rimK); lamps.forEach(g=>{ g.visible=T.lamp>0; g.material.opacity=T.lamp; }); const t=new THREE.Color(T.crowd); for(let i=0;i<FN;i++) flags.setColorAt(i,C3.set(i%4===0?0x2c5a9c:i%4===2?riv?.a??0xbf3b2d:i%4===1?0xe0b040:riv?.b??0x2c5a9c).multiply(t)); flags.instanceColor.needsUpdate=true; }

/* Sous chaque pied, une tache d'ombre : les joueurs touchent vraiment le sol */
const pas=new THREE.InstancedMesh(new THREE.CircleGeometry(1,26).rotateX(-PI/2),flat(0x07261a,{transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}),24); pas.frustumCulled=false; pas.renderOrder=-1; scene.add(pas);
const goalG=new THREE.Group(); goalG.visible=false; scene.add(goalG);
const GOAL={ w:3.66,h:2.44,d:1.7 };
const barres=[]; { const white=toon(0xfafcff), bar=(l)=>new THREE.CylinderGeometry(.075,.075,l,10,24); // 24 anneaux : une super frappe peut les plier
  for(const s of [-1,1]){ const p=inked(new THREE.Mesh(bar(GOAL.h),white)); p.position.set(s*GOAL.w,GOAL.h/2,0); p.castShadow=true; goalG.add(p); barres.push(p); }
  const b=inked(new THREE.Mesh(bar(GOAL.w*2+.15).rotateZ(PI/2),white)); b.position.y=GOAL.h; b.castShadow=true; goalG.add(b); barres.push(b); goalG.traverse(o=>o.frustumCulled=false); }
const netTex=canvasTex(64,64,(c)=>{ c.clearRect(0,0,64,64); c.strokeStyle='#ffffff'; c.lineWidth=4.5; c.beginPath(); for(const o of [-64,0,64]){ c.moveTo(o,0); c.lineTo(o+64,64); c.moveTo(o+64,0); c.lineTo(o,64); } c.stroke(); }); netTex.wrapS=netTex.wrapT=THREE.RepeatWrapping; netTex.generateMipmaps=true;
const netMat=(u,v,op=.55)=>{ const t=netTex.clone(); t.repeat.set(u,v); t.needsUpdate=true; return flat(0xd3dade,{map:t,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}); };
const netBack=new THREE.Mesh(new THREE.PlaneGeometry(GOAL.w*2,GOAL.h,44,16),netMat(30,10)); netBack.position.set(0,GOAL.h/2,-GOAL.d); goalG.add(netBack);
/* Le fond du filet est un vrai tissu : des nœuds reliés par des fils qui résistent quand on tire dessus. Le ballon le pousse, l'onde court jusqu'aux poteaux, puis il retombe.
   Un tir en force, ou la frappe des frérots, casse les fils autour du ballon, qui passe à travers. */
const FIL={ nx:44, ny:16, pas:1/120, tours:4, raide:.5, mou:.985, g:7, frein:.988, touche:.3, entre:.1, tient:.3, craque:.075 };
const filet=(()=>{ const N=netBack.geometry.attributes.position, I=netBack.geometry.index, P=N.array, repos=P.slice(), avant=P.slice(), faces=I.array.slice(), {nx,ny}=FIL, w=nx+1, libre=new Float32Array(w*(ny+1)), A=[],B=[],L=[],vif=[],bord=[]; // vif : le fil tient encore ; bord : les mailles qu'il borde
  for(let y=0;y<=ny;y++) for(let x=0;x<=nx;x++){ const i=y*w+x; libre[i]=y===0||x===0||x===nx?0:y===ny?.25:1; if(x<nx){ A.push(i); B.push(i+1); L.push(GOAL.w*2/nx*FIL.mou); bord.push([y?(y-1)*nx+x:-1,y<ny?y*nx+x:-1]); } if(y<ny){ A.push(i); B.push(i+w); L.push(GOAL.h/ny*FIL.mou); bord.push([x?y*nx+x-1:-1,x<nx?y*nx+x:-1]); } }
  const f={ b:null, k:0, reste:0, trou:false, fort:false, creux:1.15, bouge:false };
  f.pose=()=>{ P.set(repos); avant.set(repos); I.array.set(faces); I.needsUpdate=N.needsUpdate=true; vif.length=0; for(let i=0;i<A.length;i++) vif.push(1); f.b=null; f.trou=f.bouge=false; for(const m of coteFilet) m.position.copy(m.userData.p); };
  f.frappe=(x,y,creux,fort)=>{ f.pose(); Object.assign(f,{ b:{x,y:y-GOAL.h/2,z:.16,vx:0,vy:0,vz:0}, k:0, reste:0, fort, creux, bouge:true }); };
  const dechire=()=>{ const b=f.b, bras=[0,1,2,3,4,5].map(i=>[i*1.047+art()*.7,.55+art()*.5]); f.trou=true; const parti=new Set; for(let y=0;y<ny;y++) for(let x=0;x<nx;x++){ const dx=(x+.5)/nx*GOAL.w*2-GOAL.w-b.x, dy=GOAL.h/2-(y+.5)/ny*GOAL.h-b.y, r=hypot(dx,dy), a=Math.atan2(dy,dx); if(r<.36+art()*.12||bras.some(([t,l])=>r<l&&abs(sin(a-t))*r<.09&&cos(a-t)>0)){ const c=y*nx+x; parti.add(c); for(let k=0;k<6;k++) I.array[c*6+k]=0; } }
    I.needsUpdate=true; for(let i=0;i<A.length;i++) if(bord[i].every(c=>c<0||parti.has(c))) vif[i]=0; for(let i=0,j=0;i<libre.length;i++,j+=3){ const r=hypot(P[j]-b.x,P[j+1]-b.y); if(libre[i]&&r<1.1) avant[j+2]=P[j+2]+.05*(1.1-r); } /* les bords du trou claquent vers l'extérieur */ b.vz=-9; b.vy=1.1; b.vx=b.x*.25; puff(b.x,b.y+GOAL.h/2,S.goalZ-GOAL.d+b.z,14,{s:.05,k:2,c:0xf4f6f8,v:3.4,up:1.2,l:.9}); S.shake=max(S.shake,.6); };
  const pas=h=>{ const b=f.b, R=CFG.ball; f.k+=h; const k=f.k;
    if(!f.trou&&k<FIL.tient){ b.z=.16-f.creux*ease(min(1,k/FIL.entre)); if(f.fort&&k>FIL.craque) dechire(); if(k>FIL.entre){ b.y-=(k-FIL.entre)*h*2.2; } if(k+h>=FIL.tient) b.vz=2.4; }
    else { b.vy-=9.8*h; b.x+=b.vx*h; b.y+=b.vy*h; b.z+=b.vz*h; b.vz*=1-(f.trou?.25:1.1)*h; const sol=R-GOAL.h/2; if(b.y<sol){ b.y=sol; b.vy*=-.42; b.vx*=.8; b.vz*=.86; } if(f.trou&&b.z<-6.2){ b.z=-6.2; b.vz*=-.25; } }
    const G=FIL.g*h*h; for(let i=0,j=0;i<libre.length;i++,j+=3){ const m=libre[i]; if(!m) continue; for(let q=0;q<3;q++){ const v=(P[j+q]-avant[j+q])*FIL.frein; avant[j+q]=P[j+q]; P[j+q]+=v*(m<1?.6:1); } P[j+1]-=G*(m<1?0:1); if(m<1) for(let q=0;q<3;q++) P[j+q]+=(repos[j+q]-P[j+q])*.12; }
    for(let n=0;n<FIL.tours;n++){ for(let i=0;i<A.length;i++){ if(!vif[i]) continue; const a=A[i]*3, c=B[i]*3, x=P[c]-P[a], y=P[c+1]-P[a+1], z=P[c+2]-P[a+2], d=sqrt(x*x+y*y+z*z); if(d<=L[i]) continue; const u=libre[A[i]], v=libre[B[i]], s=u+v; if(!s) continue; const e=(d-L[i])/d*FIL.raide/s; P[a]+=x*e*u; P[a+1]+=y*e*u; P[a+2]+=z*e*u; P[c]-=x*e*v; P[c+1]-=y*e*v; P[c+2]-=z*e*v; }
      if(!f.trou&&b.z<.1) for(let i=0,j=0;i<libre.length;i++,j+=3){ if(!libre[i]) continue; const d=hypot(P[j]-b.x,P[j+1]-b.y); if(d<FIL.touche){ const z=b.z-R*sqrt(max(0,1-(d/FIL.touche)**2)); if(P[j+2]>z) P[j+2]=z; } } } };
  f.tick=dt=>{ if(!f.b) return; f.reste=min(.1,f.reste+dt); while(f.reste>=FIL.pas){ pas(FIL.pas); f.reste-=FIL.pas; } const a=.11*exp(-f.k*2.6)*sin(f.k*19); coteFilet.forEach((m,i)=>{ m.position.copy(m.userData.p); if(i) m.position.x+=a*.6; else m.position.y+=a*.5; }); };
  f.montre=()=>{ N.needsUpdate=true; }; return f; })();
const coteFilet=[]; { const top=new THREE.Mesh(new THREE.PlaneGeometry(GOAL.w*2,GOAL.d,8,2).rotateX(-PI/2),netMat(30,7,.26)); top.position.set(0,GOAL.h,-GOAL.d/2); goalG.add(top); coteFilet.push(top);
  for(const s of [-1,1]){ const m=new THREE.Mesh(new THREE.PlaneGeometry(GOAL.d,GOAL.h,4,12).rotateY(PI/2),netMat(7,10,.42)); m.position.set(s*GOAL.w,GOAL.h/2,-GOAL.d/2); goalG.add(m); coteFilet.push(m); } for(const m of coteFilet) m.userData.p=m.position.clone(); filet.pose(); goalG.traverse(o=>o.frustumCulled=false); }
/* Un but qui se tord : charpente.plie(côté -1 ou 1, hauteur du choc, enfoncement en mètres) plie un poteau en V, vers l'extérieur et vers l'arrière ; la barre penche et les filets suivent.
   charpente.redresse() remet tout droit. charpente.pli(côté,haut,d) dit où se trouve la pointe du V, là où le ballon est planté */
const charpente=(()=>{ const V=[...barres,...coteFilet].map(m=>m.geometry.attributes.position), R=V.map(a=>a.array.slice()), H=GOAL.h, W=GOAL.w, UX=.90, UZ=-.44; let tordu=false; // R : le but neuf
  const bout=(h,d)=>{ const a=sqrt(1-min(.96,d/h)**2), b=sqrt(1-min(.96,d/(H-h))**2); return { a, b, haut:h*a+(H-h)*b }; }, cran=h=>round24(h/H)*H, round24=k=>clamp(Math.round(k*24),4,20)/24;
  const redresse=()=>{ if(!tordu) return; V.forEach((a,i)=>{ a.array.set(R[i]); a.needsUpdate=true; }); tordu=false; };
  const plie=(cote,h,d)=>{ h=cran(h); d=max(0,d); if(d<.002) return redresse(); const {a,b,haut}=bout(h,d), t=y=>d*(y<h?y/h:(H-y)/(H-h)), hy=y=>y<h?y*a:h*a+(y-h)*b, ip=cote<0?0:1; V.forEach((q,i)=>q.array.set(R[i])); tordu=true;
    { const p=V[ip].array; for(let i=0;i<p.length;i+=3){ const y=p[i+1]+H/2, k=y<h?a:b, u=(p[i]*cote*UX+p[i+2]*UZ)*(1/k-1); p[i]+=cote*UX*(t(y)+u); p[i+2]+=UZ*(t(y)+u); p[i+1]=hy(y)-H/2; } } // chaque moitié garde sa longueur et son épaisseur : le haut du poteau descend
    { const p=V[2].array; for(let i=0;i<p.length;i+=3) p[i+1]-=(H-haut)*pow(clamp((p[i]*cote+W)/(2*W)),1.35); }
    { const p=V[3].array; for(let i=0;i<p.length;i+=3) p[i+1]-=(H-haut)*pow(clamp((p[i]*cote+W)/(2*W)),1.35)*clamp(p[i+2]/GOAL.d+.5); }
    { const p=V[4+ip].array; for(let i=0;i<p.length;i+=3){ const y=p[i+1]+H/2, w=clamp(p[i+2]/GOAL.d+.5); p[i]+=cote*UX*t(y)*w; p[i+2]+=UZ*t(y)*w; p[i+1]=lerp(y,hy(y),w)-H/2; } }
    V.forEach(q=>q.needsUpdate=true); };
  const pli=(cote,h,d,o)=>{ h=cran(h); o.set(cote*(W+UX*d),h*bout(h,d).a,UZ*d); return o; };
  return { plie, redresse, pli, get tordu(){ return tordu; } }; })();

/* ============ 7. Ballon, traînées, flammes, poussière ============ */
const ballTex=canvasTex(512,256,(c,w,h)=>{ // icosaèdre tronqué calculé pixel par pixel
  const f=(1+sqrt(5))/2, V=[]; for(const a of [-1,1]) for(const b of [-f,f]) V.push([0,a,b],[a,b,0],[b,0,a]); const l=hypot(1,f); V.forEach(v=>v.forEach((_,i)=>v[i]/=l));
  const im=c.createImageData(w,h), D=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], X=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const near=V.map(p=>V.filter(q=>q!==p&&D(p,q)>.4&&D(p,q)<.5)), planes=V.map((p,i)=>near[i].map(q=>{ const n=X(p,q),m=hypot(...n); return n.map(v=>v/m); }));
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const t=(y+.5)/h*PI,a=(x+.5)/w*2*PI,d=[sin(t)*cos(a),cos(t),sin(t)*sin(a)]; let bi=0,bd=-2; V.forEach((v,i)=>{ const q=D(d,v); if(q>bd){bd=q;bi=i;} });
    let edge=-2,ei=0; near[bi].forEach((q,i)=>{ const v=D(d,q); if(v>edge){edge=v;ei=i;} }); const penta=bd-edge>.232, seam=!penta&&abs(D(d,planes[bi][ei]))<.026, k=(y*w+x)*4,v=penta||seam?[18,20,34]:[250,250,250]; im.data[k]=v[0];im.data[k+1]=v[1];im.data[k+2]=v[2];im.data[k+3]=255; }
  c.putImageData(im,0,0); });
const ballM=inked(new THREE.Mesh(new THREE.SphereGeometry(CFG.ball,28,20),toon(0xffffff,{map:ballTex}))); ballM.castShadow=true; ballM.frustumCulled=false;
const ballInk=ballM.children[0]; ballInk.material=inkProp.clone(); ballInk.material.onBeforeCompile=inkProp.onBeforeCompile; ballInk.material.customProgramCacheKey=inkProp.customProgramCacheKey; ballInk.renderOrder=5; 
function ballOnTop(v){ ballM.renderOrder=v?6:0; for(const m of [ballM.material,ballInk.material]){ m.transparent=v; m.depthTest=!v; m.needsUpdate=true; } } // dans les flammes, le ballon reste lisible
const ballG=new THREE.Group(); ballG.add(ballM); scene.add(ballG);

/* Traînée : coup de pinceau effilé, cœur blanc, poils qui se séparent vers la queue */
const trailMat=()=>new THREE.ShaderMaterial({ uniforms:{uCol:{value:new THREE.Color(1,1,1)},uCurve:K,uT:auraT}, transparent:true, side:THREE.DoubleSide, depthWrite:false,
  vertexShader:'uniform float uCurve;attribute vec3 aT;varying vec3 vT;void main(){vT=aT;vec3 transformed=position;'+CURVED+'}',
  fragmentShader:`varying vec3 vT;uniform vec3 uCol;uniform float uT;`+NOISE+`void main(){ float s=vT.y*2.-1., k=vT.x; float n=ns(vec2(s*5.+20.,k*2.6-uT*5.))*.55+ns(vec2(s*15.+50.,k*4.-uT*9.))*.45; if(n<k*.92-.06||abs(s)>1.02-.5*n*k) discard; float h=step(abs(s+.1)+(n-.5)*.8,.42-.5*k); gl_FragColor=vec4(mix(uCol,vec3(1.),h),1.);
  #include <colorspace_fragment>
  }` });
const auraT={value:0};
class Trail { constructor(n=20){ this.n=n; this.p=[]; const g=new THREE.BufferGeometry(); this.a=new Float32Array(n*6); this.c=new Float32Array(n*6); g.setAttribute('position',new THREE.BufferAttribute(this.a,3)); g.setAttribute('aT',new THREE.BufferAttribute(this.c,3));
    const ix=[]; for(let i=0;i<n-1;i++){ const a=i*2; ix.push(a,a+1,a+2,a+1,a+3,a+2); } g.setIndex(ix); this.m=new THREE.Mesh(g,trailMat()); this.m.frustumCulled=false; this.m.visible=false; scene.add(this.m); this.col=this.m.material.uniforms.uCol.value; this.w=.16; }
  add(x,y,z){ this.p.unshift([x,y,z,1]); if(this.p.length>this.n) this.p.length=this.n; }
  age(dt,dz){ for(const q of this.p){ q[2]+=dz; q[3]-=dt*3.4; } while(this.p.length&&this.p.at(-1)[3]<=0) this.p.pop(); }
  draw(){ const P=this.p; this.m.visible=P.length>2; if(!this.m.visible) return; // la largeur reste modeste à l'écran, et nulle derrière la caméra
    const e=camera.position,f=camera.matrixWorld.elements,N=P.length-1; for(let i=0;i<this.n;i++){ const j=min(i,N),q=P[j],r=P[min(j+1,N)],s=P[max(j-1,0)]; let dx=s[0]-r[0],dy=s[1]-r[1],d=s[2]-r[2], vx=q[0]-e.x,vy=q[1]-e.y,vz=q[2]-e.z; const depth=-(vx*f[8]+vy*f[9]+vz*f[10]), k=j/N;
      let nx=dy*vz-d*vy,ny=d*vx-dx*vz,nz=dx*vy-dy*vx,l=hypot(nx,ny,nz)||1,w=depth<.5?0:min(this.w,depth*.02)*min(1,.6+k*4)*pow(1-k,.6); nx*=w/l;ny*=w/l;nz*=w/l; const o=i*6; this.a.set([q[0]+nx,q[1]+ny,q[2]+nz,q[0]-nx,q[1]-ny,q[2]-nz],o); this.c.set([k,0,q[3],k,1,q[3]],o); }
    this.m.geometry.attributes.position.needsUpdate=this.m.geometry.attributes.aT.needsUpdate=true; } }
const trails=[new Trail(22),new Trail(22)];

const auraU={ uT:auraT, uA:{value:new THREE.Color()}, uB:{value:new THREE.Color()}, uC:{value:new THREE.Color()}, uK:{value:0}, uTw:{value:0} };
// La flamme : une tête ronde qui enveloppe le ballon (centre en z=0), puis des langues pointues vers l'arrière (+z)
const auraGeo=new THREE.LatheGeometry(Array.from({length:34},(_,i)=>{ if(i<11){ const a=i/10*PI/2; return new THREE.Vector2(.002+.41*sin(a),-.41*cos(a)); } const k=(i-10)/23; return new THREE.Vector2(.002+.41*pow(1-k,.8)*(1+1.1*k*(1-k)),3.3*k); }),56).rotateX(PI/2);
const aura=[0,1,2].map(i=>{ const m=new THREE.Mesh(auraGeo,new THREE.ShaderMaterial({ uniforms:{...auraU,uL:{value:i},uCurve:K}, transparent:true, depthWrite:false, side:THREE.DoubleSide,
  vertexShader:`uniform float uCurve,uL,uT,uTw;varying vec3 vP;void main(){vP=position;vec3 transformed=position;float z=max(0.,position.z/3.3),a=atan(position.y,position.x)+uTw*z*7.,t=uT+uL*.37;
  float tongue=sin(a*6.+1.6*sin(z*5.-t*17.))*.6+sin(a*11.+2.*sin(z*8.-t*23.+2.))*.4, tete=uL<.5?1.32:uL<1.5?.99:.69, bat=.035*sin(t*40.); float s=tete*(1.+(.04+.62*smoothstep(.02,.6,z))*tongue+bat);
  transformed.xy*=s; transformed.z*=position.z<0.?tete*(1.+bat+.03*tongue):(uL<.5?1.08:uL<1.5?.86:.62)*(1.+.12*sin(a*5.-t*13.)*z); ${CURVED}}`,
  fragmentShader:`uniform float uT,uK,uL,uTw;uniform vec3 uA,uB,uC;varying vec3 vP;`+NOISE+`
  void main(){ float z=max(0.,vP.z/3.3),a=abs(atan(vP.y,vP.x)/6.2832+uTw*z*.8),t=uT+uL*.37; float n=ns(vec2(fract(a)*16.+uL*30.,z*3.2-uT*9.+40.))*.7+ns(vec2(fract(a)*34.+uL*60.,z*7.-uT*15.+90.))*.3;
  float q=abs(fract(a*10.+.16*sin(z*9.-t*19.)+uL*.3)-.5)*2., h=.5+.5*sin(floor(a*10.+uL*.3)*2.4+uL), bout=.30+(.34+.36*h)*pow(1.-q,.8); // chaque langue finit en pointe, plus ou moins loin
  if(z>bout+.05*n||(n+1.02-z*1.05)*uK<.42) discard; gl_FragColor=vec4(uL<.5?uC:uL<1.5?uB:uA,1.);
  #include <colorspace_fragment>
  }` })); m.frustumCulled=false; m.visible=false; m.renderOrder=3+i*.5; scene.add(m); return m; });
const shock=new THREE.Mesh(new THREE.PlaneGeometry(2,2).rotateX(-PI/2),new THREE.ShaderMaterial({ uniforms:{uCurve:K,uO:{value:0}}, transparent:true, depthWrite:false, vertexShader:`uniform float uCurve;varying vec2 vP;void main(){vP=position.xz;vec3 transformed=position;${CURVED}}`,
  fragmentShader:`uniform float uO;varying vec2 vP;float h(float n){return fract(sin(n*91.7)*4731.3);}float n1(float x){float i=floor(x);return mix(h(i),h(i+1.),smoothstep(0.,1.,fract(x)));}
  void main(){float r=length(vP),a=atan(vP.y,vP.x)/6.2832+.5,g=n1(a*90.)*.6+n1(a*37.)*.4,w=(.05+.2*g)*(1.-uO*.8);if(r>.97-.05*g||r<.97-w||g<uO*.95-.12)discard;gl_FragColor=vec4(1.,.99,.94,1.);}` })); shock.visible=false; shock.position.y=.06; scene.add(shock); let shockT=9;

/* Particules dessinées : 0 poussière qui se déchire, 1 flammèche, 2 brin d'herbe, 3 motte de terre */
const bitTex=canvasTex(512,128,c=>{ const blob=(P,col)=>{ c.fillStyle=col; for(const [x,y,r] of P){ c.beginPath(); c.arc(x,y,r,0,7); c.fill(); } }, poly=(P,col)=>{ c.fillStyle=col; c.beginPath(); P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.fill(); };
  const P=[[36,78,24],[52,50,25],[80,44,21],[96,70,24],[68,84,26],[64,64,28]]; blob(P,'#a0a0a0'); blob(P.map(([x,y,r])=>[x-3,y-8,r-3]),'#ffffff');
  const fl=(k,col,dy)=>{ c.save(); c.translate(192,122-dy); c.scale(k,k); c.fillStyle=col; c.beginPath(); c.moveTo(0,0); c.bezierCurveTo(-34,-2,-42,-30,-24,-52); c.bezierCurveTo(-22,-40,-14,-38,-13,-46); c.bezierCurveTo(-14,-72,-6,-96,20,-118); c.bezierCurveTo(12,-92,22,-80,28,-62); c.bezierCurveTo(32,-68,33,-74,31,-82); c.bezierCurveTo(50,-50,46,-4,0,0); c.fill(); c.restore(); }; fl(1,'#808080',0); fl(.62,'#ffffff',4);
  poly([[320,6],[330,40],[331,74],[322,122],[312,80],[313,42]],'#ffffff'); poly([[322,122],[312,80],[313,42],[320,6],[320,70]],'#a0a0a0');
  poly([[408,72],[427,36],[449,44],[468,18],[498,60],[477,70],[486,102],[446,90],[428,110]],'#a0a0a0'); poly([[408,72],[427,36],[449,44],[468,18],[472,50],[440,66]],'#ffffff'); });
const PN=190, bits=Array.from({length:PN},()=>({l:0,k:0})), bitK=new THREE.InstancedBufferAttribute(new Float32Array(PN*2),2), bitM=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),flat(0xffffff,{map:bitTex,alphaTest:.5,side:THREE.DoubleSide},s=>{ s.vertexShader='attribute vec2 aK;varying vec3 vKi;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((uv.x+aK.x)/4.,uv.y); vKi=vec3(aK,fract(float(gl_InstanceID)*.37)*9.);');
  s.fragmentShader='varying vec3 vKi;float bh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*4375.85);}float bn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh(i),bh(i+vec2(1,0)),f.x),mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader.replace('#include <color_fragment>','float kd=diffuseColor.r; if(vKi.x>.5&&vKi.x<1.5) diffuseColor.rgb=kd>.6?mix(vColor.rgb,vec3(1.,.93,.55),.72):vColor.rgb; else diffuseColor.rgb=vColor.rgb*(kd>.6?vec3(1.):vKi.x<.5?vec3(.74,.78,.86):vec3(.55)); if(vKi.x<.5){ vec2 q=fract(vMapUv*vec2(4.,1.)); if(bn(q*5.5+vKi.z)*.75+bn(q*13.+vKi.z)*.25<vKi.y) discard; }'); }),PN); bitM.geometry.setAttribute('aK',bitK); bitM.frustumCulled=false; scene.add(bitM); const QR=new THREE.Quaternion(), ZA=new THREE.Vector3(0,0,1);
const flakes=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7,.62,4,1),flat(0xffffff,{side:THREE.DoubleSide}),150); flakes.frustumCulled=false; scene.add(flakes); const paper=Array.from({length:150},()=>({l:0}));
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),V3=new THREE.Vector3(),S3=new THREE.Vector3(),C3=new THREE.Color(),E3=new THREE.Euler(); let bitN=0,flakeN=0;
for(let i=0;i<PN;i++) bitM.setColorAt(i,C3.set(0xffffff)); for(let i=0;i<150;i++) flakes.setColorAt(i,C3.set(0xffffff));
function puff(x,y,z,n=1,o={}){ if(gerbeM.visible&&o.c===0xf6f3e0&&!o.k){ if(n>1||art()<.3) eclabousse(x,z,.66+n*.11); return; } /* pas de poussière sous la pluie : de l'eau */ for(let i=0;i<n;i++){ const p=bits[bitN=(bitN+1)%PN], s=o.v??1.2; Object.assign(p,{l:o.l??.5,m:o.l??.5,x:x+(art()-.5)*.25,y,z:z+(art()-.5)*.25,a:(art()-.5)*2*s+(o.vx||0),b:art()*s*(o.up??1),c:(art()-.5)*2*s+(o.vz||0),s:(o.s??.12)*(.6+art()*.8),g:o.g??.6,k:o.k||0,r:o.k===1?(art()-.5)*.7:o.k?art()*6.28:(art()-.5)*1.2,w:(art()-.5)*(o.k>1?14:1)}); bitK.array[bitN*2]=o.k||0; bitK.array[bitN*2+1]=0; bitM.setColorAt(bitN,C3.set(o.c??0xffffff)); } bitM.instanceColor.needsUpdate=bitK.needsUpdate=true; }
function confetti(x,y,z,n){ const cs=[0xece8c8,0xf6f2dc,0xe6dfb4,0xdcbc72,0xece8c8,0xd8dcc8,0xf6efd8]; for(let i=0;i<n;i++){ const p=paper[flakeN=(flakeN+1)%150]; Object.assign(p,{l:3.2,x:x+(art()-.5)*7,y:y+art()*3.4,z:z+(art()-.5)*5,a:(art()-.5)*2,b:1+art()*1.5,c:(art()-.5)*2,r:art()*6,q:3+art()*7}); flakes.setColorAt(flakeN,C3.set(cs[floor(art()*7)])); } flakes.instanceColor.needsUpdate=true; }
function bitsTick(dt,dz){ for(let i=0;i<PN;i++){ const p=bits[i]; if(p.l>0){ p.l-=dt; p.x+=p.a*dt; p.y=max(.03,p.y+p.b*dt); p.z+=p.c*dt+dz; p.b-=p.g*dt*4; p.a*=1-dt*2; p.r+=p.w*dt; const k=clamp(p.l/p.m),cd=hypot(p.x-camera.position.x,p.y-camera.position.y,p.z-camera.position.z),s=min(p.s*1.45*(p.k?min(1,k*2.6):(1.75-k)*min(1,(1-k)*9+.35)),cd*(p.k?.055:.075))*clamp((cd-1)/1.6); if(!p.k) bitK.array[i*2+1]=clamp((.72-k)*1.35); M4.compose(V3.set(p.x,p.y+(p.k===1?s*.6:p.k?0:s*.62),p.z),Q.copy(camera.quaternion).multiply(QR.setFromAxisAngle(ZA,p.r)),S3.set(s,p.k===1?s*1.35:s,s)); } else M4.makeScale(0,0,0); bitM.setMatrixAt(i,M4); } bitM.instanceMatrix.needsUpdate=bitK.needsUpdate=true;
  for(let i=0;i<150;i++){ const p=paper[i]; if(p.l>0){ p.l-=dt; p.b=max(-1.3,p.b-dt*4); p.x+=(p.a+sin(p.r*2)*.6)*dt; p.y+=p.b*dt; p.z+=p.c*dt+dz; p.r+=dt*p.q; const s=p.y<.02?0:.11; M4.compose(V3.set(p.x,p.y,p.z),Q.setFromEuler(E3.set(p.r,p.r*.7,p.r*.4)),S3.set(s,s,s)); } else M4.makeScale(0,0,0); flakes.setMatrixAt(i,M4); } flakes.instanceMatrix.needsUpdate=true; }

/* Repères de jeu : anneau de timing au sol, pastilles au-dessus des coéquipiers */
const ringIn=new THREE.Mesh(new THREE.RingGeometry(.56,.66,48).rotateX(-PI/2),flat(0xffffff,{transparent:true,opacity:.9,depthWrite:false})), ringOut=new THREE.Mesh(new THREE.RingGeometry(.9,1,56).rotateX(-PI/2),flat(0xffffff,{transparent:true,depthWrite:false}));
ringIn.position.y=.035; ringOut.position.y=.045; scene.add(ringIn,ringOut);
const badge=(bg,d)=>canvasTex(128,128,c=>{ c.fillStyle='#0b1230'; c.beginPath(); c.arc(64,64,62,0,7); c.fill(); if(bg==='#e9b93c'){ c.fillStyle='#fff'; c.beginPath(); c.arc(64,64,57,0,7); c.fill(); c.fillStyle='#0b1230'; c.beginPath(); c.arc(64,64,51,0,7); c.fill(); } c.fillStyle=bg; c.beginPath(); c.arc(64,64,bg==='#e9b93c'?46:53,0,7); c.fill(); c.strokeStyle=bg==='#bf3b2d'?'#fff':'#1a2446'; c.lineWidth=16; c.lineCap=c.lineJoin='round'; c.beginPath(); d(c); c.stroke(); });
const BT={ l:badge('#f8f1de',c=>{c.moveTo(94,64);c.lineTo(36,64);c.moveTo(58,40);c.lineTo(34,64);c.lineTo(58,88);}), r:badge('#f8f1de',c=>{c.moveTo(34,64);c.lineTo(92,64);c.moveTo(70,40);c.lineTo(94,64);c.lineTo(70,88);}), v:badge('#e9b93c',c=>{c.moveTo(90,92);c.quadraticCurveTo(84,40,42,44);c.moveTo(62,28);c.lineTo(38,44);c.lineTo(56,66);}), u:badge('#e9b93c',c=>{c.moveTo(38,92);c.quadraticCurveTo(44,40,86,44);c.moveTo(66,28);c.lineTo(90,44);c.lineTo(72,66);}), x:badge('#bf3b2d',c=>{c.moveTo(42,42);c.lineTo(86,86);c.moveTo(86,42);c.lineTo(42,86);}) };
const marks=[0,1,2].map(i=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:[BT.l,BT.r,BT.u][i],depthTest:false,transparent:true})); s.renderOrder=20; s.visible=false; scene.add(s); return s; });
const aim=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,transparent:true,map:canvasTex(256,256,c=>{ for(const [w,s] of [[30,'#0b1230'],[16,'#e9b93c']]){ c.strokeStyle=s; c.lineWidth=w; c.lineCap='round'; c.beginPath(); c.arc(128,128,78,0,7); for(const a of [0,1,2,3]){ const q=a*PI/2; c.moveTo(128+cos(q)*58,128+sin(q)*58); c.lineTo(128+cos(q)*110,128+sin(q)*110); } c.stroke(); } })})); aim.renderOrder=22; aim.visible=false; scene.add(aim);
// la cible qui rend une vie : le ballon des vies, dans un anneau doré ; elle est dans le but, donc derrière le gardien
const cibleVie=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false,map:canvasTex(256,256,c=>{ const R=(r,s)=>{ c.fillStyle=s; c.beginPath(); c.arc(128,128,r,0,7); c.fill(); }; R(126,'#0b1230'); R(117,'#e9b93c'); R(92,'#0b1230'); R(84,'#bf3b2d'); R(64,'#0b1230'); R(57,'#ffffff');
  c.fillStyle=c.strokeStyle='#0b1230'; c.lineWidth=7; c.lineCap='round'; const P=(r,i)=>[128+r*Math.sin(i*2*PI/5),128-r*Math.cos(i*2*PI/5)]; c.beginPath(); for(let i=0;i<5;i++) c.lineTo(...P(21,i)); c.fill(); for(let i=0;i<5;i++){ c.beginPath(); c.moveTo(...P(20,i)); c.lineTo(...P(42,i)); c.stroke(); c.beginPath(); c.moveTo(...P(56,i-.24)); c.lineTo(...P(42,i)); c.lineTo(...P(56,i+.24)); c.fill(); }
  c.fillStyle='#fff6dc'; for(let i=0;i<8;i++){ const a=(i+.5)*PI/4; c.beginPath(); c.arc(128+104.5*cos(a),128+104.5*sin(a),6.5,0,7); c.fill(); } })})); cibleVie.renderOrder=3; cibleVie.visible=false; scene.add(cibleVie);
const aimLine=(w,h)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h,1,8),flat(0xffffff,{depthTest:false,transparent:true})); m.renderOrder=21; m.visible=false; m.frustumCulled=false; scene.add(m); return m; };
const aimV=aimLine(.09,2.9), aimH=aimLine(8.4,.09);

/* Sous la pluie, chaque pied qui se pose soulève une couronne d'eau (huit images dessinées) et un rond qui s'élargit. Réserve à part : une foulée n'efface pas la gerbe d'un tacle */
const GN=72, gerbes=Array.from({length:GN},()=>({l:0})), GT={ vie:.62, haut:.38 }; let gerbeN=0;
const gerbeTex=canvasTex(1024,256,c=>((c,r)=>{ const TAU=6.2832; for(let v=0;v<2;v++){ const L=[-1,-.62,-.2,.28,.66,1].map((a,j)=>({ a:a+(r()-.5)*.16, h:[.62,.98,.7,1,.8,.55][v?5-j:j]*(.86+r()*.22), w:7+r()*4, d:r() }));
  for(let i=0;i<8;i++){ const t=(i+.7)/8, q=pow(t,.55), X=64+128*i, Y=v*128+121, up=min(1,t*3.4)*(1-pow(clamp((t-.2)/.62),1.15)), mince=clamp(1.2-t*1.25); // la couronne jaillit d'un coup, s'ouvre, s'amincit puis retombe en gouttes
    const langue=(s,k,dx,col)=>{ const b=X+s.a*(7+20*q)+dx, h=84*s.h*up*k, w=s.w*mince*k+.6, x=b+s.a*(10+34*q)*k, y=Y-h, cx=b+s.a*3, cy=Y-h*.72; if(h<9||mince<=0) return; c.fillStyle=col; c.beginPath(); c.moveTo(b-w*1.5,Y+2); c.quadraticCurveTo(cx-w*.5,cy,x-w*.42,y); c.arc(x,y,w*.46,PI,0); c.quadraticCurveTo(cx+w*.9,cy,b+w*1.5,Y+2); c.fill(); };
    const goutte=(x,y,R,g,col)=>{ if(R<1.1) return; c.save(); c.translate(x,y); c.rotate(g); c.fillStyle=col; c.beginPath(); c.arc(0,0,R,-.35,PI+.35); c.quadraticCurveTo(-R*.35,-R*1.1,0,-R*1.9); c.quadraticCurveTo(R*.35,-R*1.1,R*.94,-R*.34); c.fill(); c.restore(); };
    for(const [k,dx,col] of [[1,0,'#a2a2a2'],[.86,-2.4,'#ffffff']]){ for(const s of L) langue(s,k,dx,col); if(t>.72) continue; c.fillStyle=col; c.beginPath(); c.ellipse(X+dx*.5,Y,(12+36*q)*(k>.9?1:.9),max(.6,(8.5-1.5*k)*(1-t*.92)),0,0,TAU); c.fill(); }
    if(t<.62){ c.strokeStyle='#a2a2a2'; c.lineCap='round'; for(const s of L){ const h=84*s.h*up; if(h<20) continue; const b=X+s.a*(7+20*q)*.8; c.lineWidth=2.6*mince; c.beginPath(); c.moveTo(b,Y-4); c.quadraticCurveTo(b+s.a*2,Y-h*.34,b+s.a*(5+12*q),Y-h*(.42+.2*s.d)); c.stroke(); } }
    if(t>.16) for(const s of L) for(const [n,e] of [[0,1],[1,.62]]){ const u=t-.10-n*.07; if(u<=0) continue; const vy=(150+60*s.d)*s.h, x=X+s.a*(16+44*u+n*6), y=Y-22*s.h-vy*u*1.28+210*u*u*(.9+.3*n), R=(7.6-4.2*t)*e*(.8+.5*s.d), g=s.a*.5+(u>.42?PI:0)*0; if(y>Y-1) continue; goutte(x,max(Y-116,y),R,g,'#a2a2a2'); goutte(x-R*.18,max(Y-116,y),R*.72,g,'#ffffff'); } } } })(c,mulberry(41)));
const gerbeK=new THREE.InstancedBufferAttribute(new Float32Array(GN*2),2), gerbeM=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).translate(0,.4375,0),flat(0xffffff,{map:gerbeTex,alphaTest:.5,side:THREE.DoubleSide},s=>{ s.vertexShader='attribute vec2 aG;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2((uv.x+aG.x)/8.,(uv.y+aG.y)/2.);'); }),GN); gerbeM.geometry.setAttribute('aG',gerbeK); gerbeM.frustumCulled=false; gerbeM.visible=false; scene.add(gerbeM);
const rondK=new THREE.InstancedBufferAttribute(new Float32Array(GN),1), rondM=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2).rotateX(-PI/2),flat(0xffffff,{transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4},s=>{ s.vertexShader='attribute float aR;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=vec3(position.xz,aR);'); s.fragmentShader='varying vec3 vR;\n'+s.fragmentShader.replace('#include <color_fragment>','float rr=length(vR.xy); if(rr>1.||rr<.70+.30*vR.z) discard;'); }),GN); rondM.geometry.setAttribute('aR',rondK); rondM.frustumCulled=false; rondM.visible=false; rondM.renderOrder=-1; scene.add(rondM);
function eclabousse(x,z,s=1){ Object.assign(gerbes[gerbeN=(gerbeN+1)%GN],{l:GT.vie,x,z,w:z,s:s*(.8+art()*.45),v:floor(art()*2),m:art()<.5?-1:1}); }
function eauTick(dt,dz,on){ gerbeM.visible=rondM.visible=on; if(!on){ for(const p of gerbes) p.l=0; return; }
  for(let i=0;i<GN;i++){ const p=gerbes[i]; p.l-=dt; if(p.l>0){ p.z+=dz; const a=GT.vie-p.l, k=a/GT.haut; p.w+=dz*min(1,.16+k*.55); /* l'eau est emportée par le pied, le rond reste sur place */ const cd=hypot(p.x-camera.position.x,camera.position.y,p.w-camera.position.z), near=clamp((cd-1.2)/1.6), s=min(.66*p.s,cd*.17)*near; if(k<1){ gerbeK.setXY(i,min(7,floor(k*8)),p.v); gerbeM.setMatrixAt(i,M4.compose(V3.set(p.x,.02,p.w),Q.copy(camera.quaternion),S3.set(s*p.m,s,s))); } else gerbeM.setMatrixAt(i,M4.makeScale(0,0,0)); const e=a/GT.vie, r=min((.10+.34*sqrt(e))*p.s,max(0,hypot(p.x-camera.position.x,camera.position.y,p.z-camera.position.z)-1.6)*.062); /* de près, il ne doit pas passer pour l'anneau de timing */ rondK.setX(i,e); rondM.setMatrixAt(i,M4.compose(V3.set(p.x,.022,p.z),Q.identity(),S3.set(r,1,r))); } else { M4.makeScale(0,0,0); gerbeM.setMatrixAt(i,M4); rondM.setMatrixAt(i,M4); } } for(const o of [gerbeK,rondK,gerbeM.instanceMatrix,rondM.instanceMatrix]) o.needsUpdate=true; }
// un pied touche l'eau quand il redescend au sol après s'être levé ; plus la chute est haute, plus la gerbe est grande
function piedsEau(f,A,Z){ const e=f.eau??=[0,0], bas=min(A[13],Z[13]); f.chute=bas>.34?max(f.chute||0,bas):f.chute||0; if(f.act?.name==='slide'){ e[0]=e[1]=f.chute=0; return; } [A,Z].forEach((M,i)=>{ if(M[13]>.17) e[i]=1; else if(M[13]<.125&&e[i]){ e[i]=0; const gros=f.chute>.34; eclabousse(M[12],M[14]-.05,gros?1.1+min(f.chute,1)*.45:f.pace<3?.6:1); if(gros){ puff(M[12],.08,M[14],3,{s:.05,k:2,c:EAU.getHex(THREE.LinearSRGBColorSpace),v:2.6,up:2.2,l:.4,g:1.2}); if(!e[1-i]) f.chute=0; } } }); }
const EAU=new THREE.Color();

/* La pluie : de longs traits clairs qui filent en biais, et des gouttes qui éclatent sur la pelouse. Un seul dessin pour tout. */
const PLU={ uT:{value:0}, uZ:{value:0}, uCam:{value:new THREE.Vector3()}, uMi:{value:new THREE.Vector3()}, uPx:{value:.001}, uCurve:K };
const pluie=(()=>{ const N=560, S_=150, g=new THREE.InstancedBufferGeometry(), a=new Float32Array((N+S_)*4), r=mulberry(77); for(let i=0;i<a.length;i++) a[i]=r(); for(let i=0;i<N+S_;i++) a[i*4+3]=i<N?r()*.999:1+r()*.999;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0, 1,0,0, 1,1,0, -1,1,0]),3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('aS',new THREE.InstancedBufferAttribute(a,4)); g.instanceCount=N+S_;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:PLU, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aS;uniform float uT,uZ,uPx,uCurve;uniform vec3 uCam,uMi;varying vec3 vP;
    void main(){ vec3 p; vP=vec3(position.xy,0.);
      if(aS.w<1.){ float v=15.+7.*aS.w, H=13., D=34., y=H-mod(aS.y*H*7.+uT*v,H), z=uMi.z+mod(aS.z*D+uZ+uT*2.5-uMi.z,D)-D*.5, x=uMi.x+mod(aS.x*36.-uMi.x+y*.16,36.)-18.; vec3 b=vec3(x,y-1.,z), d=normalize(vec3(-.16,-1.,.12)), e=b-uCam; float L=length(e); vec3 s=normalize(cross(d,e)); float w=max(.006+.004*aS.w,L*uPx*.8);
        p=b+s*position.x*w-d*position.y*(.75+.7*aS.w); vP.z=(.20+.34*aS.w)*smoothstep(1.2,3.2,L)*(1.-smoothstep(22.,34.,L)); }
      else { float u=fract(uT*2.6+aS.y*9.), n=floor(uT*2.6+aS.y*9.), D=20., q=fract(aS.x+n*.618), z=uMi.z+mod(aS.z*D+n*7.3+uZ-uMi.z,D)-D*.5, x=uMi.x+(q-.5)*24.; float R=.05+.16*u; p=vec3(x+position.x*R,.03+position.y*.34*(1.-u)*step(.5,aS.w-1.),z+(position.y-.5)*R*1.2*step(aS.w-1.,.5)); vP.z=(1.-u)*.62+ (aS.w>1.5?10.:20.); }
      vec4 wp=vec4(p,1.); if(aS.w>=1.){ vec2 k=wp.xz-cameraPosition.xz; wp.y-=dot(k,k)*uCurve; } gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader:`varying vec3 vP;void main(){ float a=vP.z; if(a>15.){ float r=length(vec2(vP.x,vP.y*2.-1.)); a=(a-20.)*smoothstep(.62,.74,r)*(1.-smoothstep(.88,1.,r)); } else if(a>5.){ float x=abs(vP.x); a=(a-10.)*(1.-smoothstep(.05,.16,abs(x-vP.y*.7)))*(1.-vP.y); } else a*=smoothstep(0.,.25,vP.y)*(1.-smoothstep(.55,1.,vP.y))*(1.-.5*abs(vP.x)); gl_FragColor=vec4(.88,.93,.96,a); }` }));
  m.frustumCulled=false; m.renderOrder=18; m.visible=false; scene.add(m); return m; })();

/* Plein écran : lignes de vitesse, éclairs d'impact */
const FX={ uL:{value:0}, uC:{value:new THREE.Vector2(.5,.5)}, uT:{value:0}, uA:{value:1}, uI:{value:0}, uF:{value:new THREE.Vector4(1,1,1,0)} };
const fx=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:FX, transparent:true, depthTest:false, depthWrite:false,
  vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vU;uniform float uL,uT,uA,uI;uniform vec2 uC;uniform vec4 uF;float h(float n){return fract(sin(n*127.1)*43758.5453);}
  void main(){vec2 p=(vU-uC)*vec2(uA,1.);float r=length(p),a=atan(p.y,p.x)*44.,t=floor(uT*16.),i=floor(a),f=abs(fract(a)-.5)*2.,s=h(i+t*17.);
  float r0=mix(.74,.36,clamp(uL*1.15,0.,1.))+h(i+t)*.34,wd=clamp((r-r0)*1.7,0.,.92),da=88.*fwidth(p.y)/max(r,.05);float l=step(1.-uL*.5,s)*(1.-smoothstep(wd-da,wd+da,f))*step(r0,r)*max(step(.5,uL),step(.08,p.y));vec4 c=vec4(1.,1.,1.,l*.9);
  if(uI>.5){float k=step(.52,h(floor(a*1.08)+t*3.))*smoothstep(.1,.2,r+h(i)*.12);float v=uI>1.5?1.-k:k;c=vec4(vec3(v),1.);}
  c=mix(c,vec4(uF.rgb,1.),uF.a);gl_FragColor=c;}` })); fx.frustumCulled=false; fx.renderOrder=99; scene.add(fx);
