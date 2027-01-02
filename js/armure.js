'use strict';
/* ============ 8 ter. L'armure du Méga-Foufoot ============
   Un robot footballeur aux couleurs du club, en cinq pièces : deux jambes, deux bras et le torse ; la tête est celle du joueur, avec un casque (pièce 5).
   Chaque pièce est un maillage accroché aux os d'un Fighter agrandi : toutes les animations du jeu marchent sans rien changer. Du corps d'origine, on ne garde que la tête et les cheveux (uMega).
   Les formes sont des blocs arrondis, décrits section par section dans la pose de repos ; l'avant du corps regarde vers -z.
   armure.met(f, joueurs) habille un géant ; pieces[i].u : uVol, décalage en mètres quand la pièce arrive de loin ; uVie, 1 allumée, 0 éteinte ; uFl, éclair blanc */
const armure=(()=>{
  const C={ bleu:0x2b4fa6, ivoire:0xefe8d4, or:0xdaa53a, rouge:0xb5402c, nuit:0x262c4c, acier:0x98a2b4 }, JG=0, JD=1, BG_=2, BD=3, TO=4, CA=5, NOMS_=['jambe gauche','jambe droite','bras gauche','bras droit'];
  const G=[0,1,2,3,4,5].map(()=>({ p:[], n:[], c:[], o:[], b:[], si:[], ix:[] })), teinte={};
  const couleur=k=>teinte[k]??=(()=>{ const c=new THREE.Color(C[k]), o=shadeOf(c); return [c,o]; })();
  // rend les triangles d'un morceau, normales lissées ; tout est accroché à un seul os
  function pose_(g,P,I,os,col,bad){ const v0=g.p.length/3, N=P.map(()=>[0,0,0]), [c,o]=couleur(col); for(let i=0;i<I.length;i+=3){ const [a,b,d]=[P[I[i]],P[I[i+1]],P[I[i+2]]], u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]], n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; for(const k of [0,1,2]) for(const q of [0,1,2]) N[I[i+k]][q]+=n[q]; }
    P.forEach((p,i)=>{ const l=hypot(...N[i])||1; g.p.push(...p); g.n.push(...N[i].map(x=>x/l)); g.c.push(c.r,c.g,c.b); g.o.push(o.r,o.g,o.b); g.b.push(...(bad?bad[i]:[0,0,0])); g.si.push(os,0,0,0); }); for(const i of I) g.ix.push(v0+i); }
  // bloc arrondi : S = [hauteur, demi-largeur, demi-profondeur, centre x, centre z], du bas vers le haut ; e : 2 rond, 4 carré aux coins doux ; b : biseau des deux bouts
  function bloc(k,os,col,S,{e=3.4,b=.010,n=22,tr}={}){ const A=S[0], Z=S.at(-1), r=(s,d)=>[s[0]+d,max(.002,s[1]-b),max(.002,s[2]-b),s[3]||0,s[4]||0], R=[r(A,0),[A[0]+b,...A.slice(1)],...S.slice(1,-1),[Z[0]-b,...Z.slice(1)],r(Z,0)], P=[], I=[];
    for(const [y,w,d,x=0,z=0] of R) for(let i=0;i<n;i++){ const a=i/n*2*PI, c=cos(a), s=sin(a); P.push([x+sign(c)*pow(abs(c),2/e)*w,y,z+sign(s)*pow(abs(s),2/e)*d]); }
    for(let j=0;j<R.length-1;j++) for(let i=0;i<n;i++){ const a=j*n+i, b2=j*n+(i+1)%n; I.push(a,a+n,b2,b2,a+n,b2+n); }
    for(const [j,haut] of [[0,0],[R.length-1,1]]){ const c=P.length; P.push([R[j][3]||0,R[j][0],R[j][4]||0]); for(let i=0;i<n;i++) haut?I.push(c,j*n+(i+1)%n,j*n+i):I.push(c,j*n+i,j*n+(i+1)%n); }
    if(tr) P.forEach((p,i)=>P[i]=tr(p)); pose_(G[k],P,I,os,col); }
  // le même bloc, couché le long d'un axe quelconque : de a vers b, sections [part de 0 à 1, demi-largeur, demi-épaisseur], z0 : ce qui sert de largeur
  function barre(k,os,col,a,b,S,o={}){ const Y=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]), l=Y.length(), X=new THREE.Vector3(...(o.x||[1,0,0])), Z=new THREE.Vector3().crossVectors(X,Y.normalize()).normalize(); X.crossVectors(Y,Z).normalize(); bloc(k,os,col,S.map(([t,w,d])=>[t*l,w,d]),{b:.006,n:14,...o,tr:([x,y,z])=>[a[0]+X.x*x+Y.x*y+Z.x*z,a[1]+X.y*x+Y.y*y+Z.y*z,a[2]+X.z*x+Y.z*y+Z.z*z]}); }
  const boule=(k,os,col,x,y,z,r)=>bloc(k,os,col,[-.92,-.6,-.2,.2,.6,.92].map(t=>[y+t*r,r*sqrt(1-t*t),r*sqrt(1-t*t),x,z]),{e:2,b:.001,n:14});
  // médaillon : un cercle doré et, dedans, une image de la planche (case 0 à 5). s : 1 vers l'arrière, -1 vers l'avant
  function medaille(k,os,x,y,z,r,s,cas,bord='or'){ barre(k,os,bord,[x,y,z-s*.03],[x,y,z],[[0,r*1.16,r*1.16],[1,r*1.16,r*1.16]],{e:2,n:26,b:.006}); const P=[[x,y,z+s*.004]], B=[[(cas+.5)/6,.5,1]], I=[], n=26; for(let i=0;i<n;i++){ const a=i/n*2*PI; P.push([x+cos(a)*r,y+sin(a)*r,z+s*.004]); B.push([(cas+.5+s*cos(a)*.48)/6,.5+sin(a)*.48,1]); s>0?I.push(0,1+i,1+(i+1)%n):I.push(0,1+(i+1)%n,1+i); } pose_(G[k],P,I,os,'ivoire',B); }

  /* ---- les jambes : cuisse ivoire comme le short, tibia bleu comme la chaussette, soulier vermillon ---- */
  for(const [k,s,ci,ti,pi] of [[JG,-1,B.thighL,B.shinL,B.footL],[JD,1,B.thighR,B.shinR,B.footR]]){ const x=s*.094;
    boule(k,ci,'nuit',s*.092,.885,0,.072);
    bloc(k,ci,'ivoire',[[.545,.066,.076,x,0],[.66,.082,.092,x,0],[.80,.090,.100,x,0],[.865,.074,.086,x,0]]);
    bloc(k,ci,'bleu',[[.700,.020,.080,s*.186,0],[.76,.026,.098,s*.186,0],[.90,.024,.092,s*.176,0],[.935,.014,.07,s*.164,0]]); bloc(k,ci,'or',[[.688,.027,.090,s*.186,0],[.712,.027,.092,s*.186,0]],{b:.004});
    boule(k,ti,'nuit',s*.095,.495,0,.068);
    bloc(k,ti,'ivoire',[[.425,.060,.036,x,-.066],[.50,.066,.046,x,-.076],[.575,.046,.030,x,-.070]]);
    bloc(k,ti,'bleu',[[.095,.106,.120,x,.004],[.16,.108,.124,x,.006],[.30,.096,.114,x,.010],[.40,.078,.090,x,.006],[.440,.070,.080,x,.004]]);
    bloc(k,ti,'or',[[.392,.086,.099,x,.006],[.416,.083,.095,x,.005]],{b:.004}); bloc(k,ti,'ivoire',[[.076,.114,.128,x,.004],[.118,.114,.130,x,.005]],{b:.006});
    medaille(k,ti,x,.268,.139,.076,1,k); medaille(k,ti,x,.262,-.124,.066,-1,k);
    bloc(k,pi,'rouge',[[.016,.082,.150,x,-.062],[.050,.084,.152,x,-.062],[.085,.074,.118,x,-.036],[.118,.058,.072,x,-.002]]); bloc(k,pi,'ivoire',[[-.012,.088,.158,x,-.062],[.022,.088,.158,x,-.062]],{b:.005}); for(const [a,b] of [[-.045,.045],[.045,.045],[-.055,-.09],[.055,-.09],[0,-.165]]) bloc(k,pi,'nuit',[[-.032,.013,.013,x+a,b],[-.008,.019,.019,x+a,b]],{e:2,n:10,b:.003}); bloc(k,pi,'or',[[.018,.060,.036,x,-.196],[.050,.058,.034,x,-.192],[.066,.044,.022,x,-.180]]); }

  /* ---- les bras : épaulière bleue, gantelet ivoire, poing sombre ---- */
  for(const [k,s,ep,br,av] of [[BG_,-1,B.epL,B.armL,B.foreL],[BD,1,B.epR,B.armR,B.foreR]]){ const x=y=>s*lerp(.152,.184,(1.385-y)/.235);
    boule(k,br,'nuit',s*.154,1.375,0,.060); bloc(k,br,'ivoire',[[1.175,.046,.052,x(1.17),0],[1.26,.054,.060,x(1.26),0],[1.35,.050,.056,x(1.35),0]]);
    bloc(k,ep,'bleu',[[1.262,.098,.130,s*.194,0],[1.35,.116,.146,s*.194,0],[1.44,.106,.134,s*.186,0],[1.510,.066,.088,s*.172,0]],{b:.014}); bloc(k,ep,'or',[[1.248,.108,.141,s*.195,0],[1.279,.109,.142,s*.195,0]],{b:.005});
    medaille(k,ep,s*.194,1.378,.160,.080,1,k); medaille(k,ep,s*.194,1.378,-.160,.080,-1,k);
    boule(k,av,'nuit',s*.184,1.150,0,.052);
    bloc(k,av,'ivoire',[[.935,.072,.080,s*.200,0],[.98,.078,.088,s*.199,0],[1.06,.070,.078,s*.194,0],[1.120,.054,.062,s*.188,0]]); bloc(k,av,'bleu',[[.958,.026,.066,s*.262,0],[1.02,.028,.070,s*.258,0],[1.09,.016,.050,s*.246,0]]); bloc(k,av,'or',[[.926,.078,.086,s*.200,0],[.948,.079,.087,s*.200,0]],{b:.004});
    bloc(k,av,'nuit',[[.812,.046,.054,s*.204,-.004],[.85,.060,.068,s*.204,-.004],[.905,.060,.066,s*.202,0],[.930,.048,.052,s*.201,0]]); }

  /* ---- le torse : il porte l'étoile devant, le numéro du joueur dans le dos, et deux tuyères ---- */
  bloc(TO,B.hips,'ivoire',[[.780,.070,.080,0,0],[.83,.112,.112,0,0],[.90,.132,.122,0,0],[.955,.124,.112,0,0]]); bloc(TO,B.hips,'or',[[.940,.126,.114,0,0],[.978,.122,.110,0,0]],{b:.005}); bloc(TO,B.hips,'rouge',[[.835,.034,.020,0,-.118],[.90,.046,.022,0,-.124],[.945,.050,.020,0,-.118]]);
  for(const y of [.985,1.030,1.075]) bloc(TO,B.spine,'nuit',[[y-.01,.094,.082,0,0],[y+.012,.102,.090,0,0],[y+.036,.096,.084,0,0]],{b:.006,e:2.8});
  bloc(TO,B.spine,'bleu',[[1.105,.116,.100,0,0],[1.165,.172,.134,0,0],[1.28,.222,.154,0,0],[1.38,.216,.146,0,0],[1.440,.156,.118,0,0],[1.468,.090,.086,0,0]]);
  bloc(TO,B.spine,'ivoire',[[1.170,.096,.034,0,-.118],[1.22,.140,.044,0,-.138],[1.33,.164,.046,0,-.140],[1.398,.140,.034,0,-.124]],{e:4.5}); bloc(TO,B.spine,'rouge',[[1.135,.060,.024,0,-.108],[1.185,.082,.026,0,-.128]],{e:4.5,b:.006});
  medaille(TO,B.spine,0,1.292,-.192,.078,-1,5); bloc(TO,B.spine,'or',[[1.446,.090,.088,0,0],[1.492,.078,.078,0,0]],{e:2,b:.006});
  bloc(TO,B.spine,'ivoire',[[1.165,.098,.050,0,.150],[1.22,.122,.062,0,.160],[1.36,.126,.062,0,.160],[1.420,.100,.044,0,.142]],{e:4.5}); medaille(TO,B.spine,0,1.300,.232,.088,1,4);
  for(const s of [-1,1]){ barre(TO,B.spine,'acier',[s*.082,1.215,.170],[s*.100,1.090,.205],[[0,.030,.030],[.5,.036,.036],[1,.046,.046]],{e:2}); barre(TO,B.spine,'rouge',[s*.098,1.100,.202],[s*.1015,1.078,.208],[[0,.030,.030],[1,.034,.034]],{e:2}); barre(TO,B.spine,'or',[s*.060,1.360,.200],[s*.150,1.520,.225],[[0,.022,.010],[.45,.030,.011],[1,.004,.004]],{e:3,x:[1,0,0]});
    barre(CA,B.head,'or',[s*.006,1.752,-.166],[s*.150,1.915,-.128],[[0,.026,.012],[.4,.024,.010],[1,.003,.003]],{e:3,x:[1,0,0]}); barre(CA,B.head,'bleu',[s*.118,1.672,.004],[s*.162,1.672,.004],[[0,.046,.046],[.7,.046,.046],[1,.034,.034]],{e:2,x:[0,1,0]}); barre(CA,B.head,'or',[s*.150,1.672,.004],[s*.172,1.672,.004],[[0,.020,.020],[1,.016,.016]],{e:2,x:[0,1,0]}); }
  barre(CA,B.head,'rouge',[0,1.722,-.166],[0,1.792,-.176],[[0,.012,.010],[.5,.022,.013],[1,.008,.008]],{e:2.4});

  /* ---- la planche des médaillons : quatre portraits, le numéro, l'étoile ---- */
  const cv=document.createElement('canvas'); cv.width=1536; cv.height=256; const x=cv.getContext('2d'), tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  const fond=(i,col)=>{ x.fillStyle=col; x.fillRect(i*256,0,256,256); };
  redessine(tex,()=>armure.eq&&planche_(armure.eq,armure.num));
  function planche_(eq,num){ armure.num=num; armure.reste=eq.length; eq.forEach((j,i)=>{ fond(i,'#7fb0c8'); const im=new Image(); im.onload=()=>{ if(armure.eq!==eq) return; armure.reste--; fond(i,'#7fb0c8'); x.drawImage(im,i*256+8,4,240,240); tex.needsUpdate=true; }; im.src=portrait(j); });
    fond(4,'#20284e'); x.font='900 150px "Arial Black",Arial,sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=20; x.strokeStyle='#0d1226'; x.strokeText(num,4.5*256,134); x.fillStyle='#f0bf3a'; x.fillText(num,4.5*256,134);
    fond(5,'#b5402c'); x.save(); x.translate(5*256+18,14); x.scale(5.5,5.5); const s=new Path2D(STAR); x.lineJoin='round'; x.lineWidth=5; x.strokeStyle='#3a120c'; x.stroke(s); x.fillStyle='#f0bf3a'; x.fill(s); x.restore(); tex.needsUpdate=true; }

  /* ---- matières : la même gouache que les joueurs, avec un reflet franc de tôle peinte ---- */
  const VOL=CURVED.replace('wp=modelMatrix*wp;','wp=modelMatrix*wp; wp.xyz+=uVol;'), trait={ get value(){ return TRAIT.value/MEGA.taille*1.15; } };
  const matiere=u=>{ const m=new THREE.MeshToonMaterial({gradientMap:ramp}); m.customProgramCacheKey=()=>'armure'; m.onBeforeCompile=s=>{ Object.assign(s.uniforms,LIT,u,{uCurve:K,uDroit:DROIT,uBadge:{value:tex}});
      s.vertexShader='uniform float uDroit;uniform vec3 uVol;attribute vec3 aCol,aOmb,aBad;varying vec3 vCol,vOmb,vBad;\n'+curveGLSL+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCol=aCol; vOmb=aOmb; vBad=aBad;').replace('#include <project_vertex>',VOL+REDRESSE);
      s.fragmentShader='uniform sampler2D uBadge;uniform float uVie,uFl;varying vec3 vCol,vOmb,vBad;\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',CELPARS).replace('#include <color_fragment>',`vec3 base=vCol, shd=vOmb; if(vBad.z>.5){ base=texture2D(uBadge,vBad.xy).rgb; shd=base*vec3(.66,.68,.80); }
        { float g=dot(base,vec3(.3,.59,.11)), h=dot(shd,vec3(.3,.59,.11)); base=mix(vec3(g*.34+.03,g*.35+.03,g*.40+.04),base,uVie); shd=mix(vec3(h*.30,h*.31,h*.38),shd,uVie); } diffuseColor.rgb=base;`)
        .replace(OUTLIGHT,celMain('base','shd',`{ float sp=dot(normal,normalize(kL+normalize(vViewPosition))), a2=max(fwidth(sp),.004); outgoingLight=mix(outgoingLight,vec3(1.,.98,.93),smoothstep(.955-a2,.955+a2,sp)*(vBad.z>.5?.18:.62)*uVie); } outgoingLight=mix(outgoingLight,vec3(1.,.97,.86),uFl);`)); }; return m; };
  const encre=u=>{ const m=new THREE.MeshBasicMaterial({color:INK,side:THREE.BackSide}); m.customProgramCacheKey=()=>'armureEncre'; m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uCurve:K,uDroit:DROIT,uTrait:trait,uVol:u.uVol}); s.vertexShader='uniform float uDroit,uTrait;uniform vec3 uVol;\n'+curveGLSL+s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n  float od=distance((modelMatrix*vec4(transformed,1.)).xyz,cameraPosition); transformed+=normalize(objectNormal)*clamp(uTrait*od*2./projectionMatrix[1][1],.0010,.030);').replace('#include <project_vertex>',VOL+REDRESSE); }; return m; };
  const pieces=G.map(g=>{ const q=new THREE.BufferGeometry(), F=(n,a,k)=>q.setAttribute(n,new THREE.Float32BufferAttribute(a,k)); F('position',g.p,3); F('normal',g.n,3); F('aCol',g.c,3); F('aOmb',g.o,3); F('aBad',g.b,3); q.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(g.si,4)); F('skinWeight',g.si.map((_,i)=>i%4?0:1),4); q.setIndex(g.ix);
    const u={ uVol:{value:new THREE.Vector3()}, uVie:{value:1}, uFl:{value:0} }, mesh=new THREE.SkinnedMesh(q,matiere(u)), ink=new THREE.SkinnedMesh(q,encre(u)); mesh.frustumCulled=ink.frustumCulled=false; mesh.castShadow=true; return { mesh, ink, u, voir(v){ mesh.visible=ink.visible=v; } }; });
  return { pieces, eq:null, reste:0 /* portraits pas encore peints sur les médaillons */, NOMS:NOMS_, met(f,eq,num){ const cle=eq.map(j=>j.d.id)+'/'+num; if(cle!==this.cle||this.reste){ this.cle=cle; this.eq=eq; planche_(eq,num); } /* mêmes cinq : les médaillons sont déjà peints */ for(const p of pieces){ f.group.add(p.mesh,p.ink); const q=p.mesh.userData.omb; if(q) f.group.add(q); /* sa silhouette, pour l'ombre, change de corps avec elle */ for(const o of [p.mesh,p.ink,q]) o?.bind(f.mesh.skeleton,f.mesh.bindMatrix); p.u.uVol.value.set(0,0,0); p.u.uVie.value=1; p.u.uFl.value=0; p.voir(true); } } }; })();
