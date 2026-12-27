// noms déclarés au premier niveau de chaque fichier, en suivant les accolades hors chaînes, commentaires et expressions régulières
import fs from 'fs'; import vm from 'vm'; const vus=new Map(), db=[];
for(const f of process.argv.slice(2)){ const s=fs.readFileSync(f,'utf8'); let d=0,i=0,prev='',top=''; const passe=q=>{ i++; while(i<s.length&&s[i]!==q){ if(s[i]==='\\') i++; else if(q==='`'&&s[i]==='$'&&s[i+1]==='{'){ let n=1; i+=2; while(n&&i<s.length){ if(s[i]==='{') n++; else if(s[i]==='}') n--; else if('\'"`'.includes(s[i])) passe(s[i]); i++; } continue; } i++; } };
 for(;i<s.length;i++){ const c=s[i]; if(c==='/'&&s[i+1]==='/'){ while(i<s.length&&s[i]!=='\n') i++; top+='\n'; continue; } if(c==='/'&&s[i+1]==='*'){ i=s.indexOf('*/',i)+1; continue; } if('\'"`'.includes(c)){ passe(c); top+=d?'':'0'; prev='0'; continue; }
  if(c==='/'&&/[(,=:[!&|?{};\n]/.test(prev)){ i++; let k=false; while(s[i]!=='/'||k){ if(s[i]==='\\') i++; else if(s[i]==='[') k=true; else if(s[i]===']') k=false; i++; } prev='0'; top+=d?'':'0'; continue; }
  if('([{'.includes(c)){ if(!d&&c==='{'&&/(const|let)\s*$/.test(top)){ const e=s.indexOf('}',i); top+=s.slice(i+1,e).replace(/\w+\s*:/g,'').split(',').join(' ; const '); i=e; continue; } d++; } else if(')]}'.includes(c)){ d--; if(!d) top+=c==='}'?' ; ':' '; } else if(!d) top+=c; if(!/\s/.test(c)) prev=c; else if(c==='\n'&&!d) top+=''; }
 const N=[]; for(const m of top.matchAll(/\b(?:function\*?|class)\s+([\w$]+)/g)) N.push(m[1]); for(const m of top.matchAll(/\b(?:const|let)\s+([^;]*)/g)) for(const p of m[1].split(',')){ const n=p.match(/^\s*([A-Za-z_$][\w$]*)\s*(=|$)/); if(n) N.push(n[1]); }
 for(const n of N){ if(vus.has(n)) db.push(`${n} : ${vus.get(n)} et ${f.split('/').pop()}`); else vus.set(n,f.split('/').pop()); } }
// le lecteur ci-dessus manque parfois un nom : compiler tous les fichiers à la suite, comme le navigateur les voit, les attrape tous
if(!db.length) try{ new vm.Script(process.argv.slice(2).map(f=>fs.readFileSync(f,'utf8')).join('\n;')); }catch(e){ db.push(e.message); }
if(db.length){ console.log('NOMS EN DOUBLE\n'+db.join('\n')); process.exit(1); } console.log(vus.size+' noms partagés, aucun en double');
