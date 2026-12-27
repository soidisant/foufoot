(()=>{ const g=__game,S=g.S,d=g.debug,out={}; d.manual(true); const v=document.getElementById('view');
const ev=(t,x,y)=>v.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,pointerType:'touch',clientX:x,clientY:y}));
const swipe=(dx,dy)=>{ ev('pointerdown',200,600); ev('pointermove',200+dx/2,600+dy/2); ev('pointermove',200+dx,600+dy); ev('pointerup',200+dx,600+dy); }, tap=()=>{ ev('pointerdown',200,600); ev('pointerup',202,601); };
tap(); if(S.demo) newGame(); /* musique bloquée : le premier appui ne lance que le son */ out.start=[S.phase,S.demo,document.body.className]; g.setSeed(3); g.step(100); S.tut=9; S.learn={feint:1,sup:1,shot:1,mark:1};
const to=t=>{ let n=0; while(n++<900){ const w=d.head(); if(w&&w.set&&w.ttc<=t&&S.ball.mode==='feet') return w; g.sim(1);} };
to(.3); swipe(-60,8); g.step(2); out.left=[S.carrier,S.combo]; to(.3); swipe(60,-5); g.step(2); out.right=[S.carrier,S.combo]; to(.3); tap(); g.step(2); out.feint=[S.carrier,S.combo,S.feint>0]; to(.3); swipe(5,-60); g.step(2); out.lob=[S.carrier,S.combo,S.ball.lob]; g.step(60);
d.box(); let n=0; while(!S.duel&&n++<2000) g.sim(1); S.stars=1; swipe(4,-70); g.step(2); out.sup=[S.phase,S.stars];
n=0; while(S.phase!=='intro'&&S.phase!=='attack'&&n++<900) g.sim(1); out.next=[S.phase,S.level,S.lives];
g.step(110); d.box(); n=0; while(!S.duel&&n++<2000) g.sim(1); tap(); g.step(8); out.toucher=[S.phase,S.duel.step]; swipe(60,-110); g.step(2); out.shot=S.phase; g.step(1); return JSON.stringify(out); })()
