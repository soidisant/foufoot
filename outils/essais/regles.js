(()=>{ const g=__game,S=g.S,d=g.debug,out={}; d.manual(true); d.bot(null);
const box=(L,stars)=>{ g.setSeed(9); S.lives=3;S.score=0;S.combo=0;S.pts=0;S.stars=stars;S.learn={feint:1,mark:1};S.tut=9; d.level(L); g.step(100); d.box(); let n=0; while(!S.duel){ g.sim(1); if(n++>2000) return 'timeout '+S.phase; } return n; };
const run=(max=900)=>{ const seq=[S.phase]; let n=0; while(n++<max){ g.sim(1); if(seq.at(-1)!==S.phase) seq.push(S.phase); if(S.phase==='attack'||S.phase==='intro'||S.phase==='over') break; } return seq.join('>')+' '+n; };
const aimAt=(ok)=>{ let n=0; while(n++<400&&(ok?Math.abs(S.aim-g.keeper.x)<S.R.reach+.2:Math.abs(S.aim-g.keeper.x)>S.R.reach-.2)) g.sim(1); };
out.approach=box(1,0); d.bot('good'); let q=0; while((S.phase==='box'||S.phase==='attack')&&q++<900) g.sim(1); d.bot(null); out.normalGoal=run()+' score '+S.score+' lvl '+S.level;
box(1,0); S.duel.step=1; S.duel.tx=.3; S.duel.u=.4; g.press('act'); g.sim(1); out.normalSave=run()+' lives '+S.lives+' left '+S.left;
box(1,0); out.timeout=run()+' lives '+S.lives;
for(const n of [1,2,3]){ box(2,n); aimAt(true); g.press('super'); g.sim(1); out['super'+n]=run()+' score '+S.score+' stars '+S.stars+' lvl '+S.level; }
box(2,3); aimAt(false); g.press('super'); out.super3blocked=run()+' score '+S.score;
S.lives=1; g.setSeed(4); d.level(1); g.step(100); S.lives=1; let n=0; while(S.phase!=='over'&&n++<1200) g.sim(1); out.over=S.phase+' '+document.getElementById('sum').textContent; g.press('act'); out.guard=S.phase; g.step(60); g.press('act'); out.restart=S.phase+' lives '+S.lives+' score '+S.score;
return JSON.stringify(out,null,1); })()
