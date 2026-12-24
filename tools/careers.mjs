// Plays many whole careers and prints how they turn out. node tools/careers.mjs [careers] [seasons]; POL=auto|safe|rand picks how decisions are made, S= the seed.
import {fork} from 'node:child_process';
const A=process.argv.slice(2);
if(A[0]!=='w'){const [N,Y]=[+A[0]||16,+A[1]||8];const out=[];let left=4;for(let k=0;k<4;k++){const c=fork(process.argv[1],['w',k,N,Y]);c.on('message',x=>out.push(...x));c.on('exit',()=>{if(--left)return;
 const avg=(L,f)=>{const v=L.map(f).filter(x=>x!=null&&!isNaN(x));return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(2):'-'};
 console.log('careers',out.length,'pct ok by kind:');const K={};for(const o of out)for(const [k,[n,s,ex]] of Object.entries(o.k)){const q=K[k]||(K[k]=[0,0,0]);q[0]+=n;q[1]+=s;q[2]+=ex}for(const [k,[n,s,ex]] of Object.entries(K).sort())console.log(' ',k.padEnd(14),n,(s/n*100).toFixed(0)+'%','exp',(ex/n*100).toFixed(0)+'%');
 for(const l of ['GK','FB','HB','MF','HF','FF']){const L=out.filter(o=>o.line===l);if(L.length)console.log(l,'dec/gm',avg(L,o=>o.dec),'pts/gm',avg(L,o=>o.pts),'goals/gm',avg(L,o=>o.gl),'avg mark',avg(L,o=>o.mk))}
 const byAge={};for(const o of out)for(const r of o.rows)(byAge[r.a]||(byAge[r.a]=[])).push(r);for(const a in byAge)console.log('age',a,'n',byAge[a].length,'rt',avg(byAge[a],r=>r.rt),'county',avg(byAge[a],r=>r.g),'club',avg(byAge[a],r=>r.cg),'other',avg(byAge[a],r=>r.ug),'mark',avg(byAge[a],r=>r.avg),'on panel',avg(byAge[a],r=>r.g>0?1:0));
 for(const o of out)console.log(o.line,o.cty,'pot',o.pot,'panel@',o.first,o.tier,o.v,JSON.stringify(o.t),'*',o.st,o.fo,'riv',o.riv,'st',o.fe,o.team);});}}
else{const [,k,N,Y]=A.map(Number);const d=new URL('..',import.meta.url).pathname;const v=(await import('fs')).readFileSync(d+'index.html','utf8').match(/main\.js(\?v=\d+)/)[1];const P=await import(d+'pro.js'+v);const {ARCH}=await import(d+'data/proskills.js'+v);const pol=process.env.POL||'auto';
 const lines=['FF','HF','MF','HB','FB','GK'],ct=['KER','LEI','GAL','CAV','DUB','WIC','TYR','LIM','MEA','CLA','DOW'];const res=[];
 for(let i=k;i<N;i+=4){const seed=(process.env.S||'b')+i,line=lines[i%6],D=P.rollParents(seed,'dad','Test'),M=P.rollParents(seed,'mum','Test');
 const w=P.create({seed,first:'Test',last:'Player',cty:process.env.CTY||ct[i%11],club:(i*5)%8,line,arch:ARCH[line][i%3][0],dad:D[i%4],mum:M[i%4],youth:[i%3,(i>>1)%3,(i>>2)%3,i%2]});const r=P.dice(w,'t'),X=w.pro,ks={};let dec=0,gm=0;
 const pick=(w,M)=>{const c=M.now;let j;if(c.plan||pol==='rand')j=r.int(0,c.ch.length-1);else if(pol==='safe')j=c.ch.map((h,i)=>[i,P.chance(w,M,c,h)]).sort((a,b)=>b[1]-a[1])[0][0];else j=P.auto(w,M);if(!c.plan){const h=c.ch[j],q=ks[h[3]]||(ks[h[3]]=[0,0,0]);q[0]++;q[2]+=P.chance(w,M,c,h);const n0=X.sea.calls[1];M._k=[q,n0];dec++}return j};
 let foc=0;const foci=P.focusList(w).map(x=>x[0]).filter(f=>line!=='GK'||['keep','air','ball'].includes(f)),sk={FF:['shoot','engine','air'],HF:['shoot','ball','engine'],MF:['air','engine','ball'],HB:['defend','engine','ball'],FB:['defend','engine','air'],GK:['keep','ball','air']}[line];
 for(let y=0;y<Y&&X.stage!=='done';y++){let g=0;X.plan.focus=sk[y%3];while(X.stage==='play'&&g++<80){
  X.plan.spare=X.st.body<55||w.players[900001].cond<70?'rest':X.st.work<45?'work':X.st.fam<45?'fam':'extra';
  for(let G,z=0;(G=P.nextGame(w))&&z<5;z++){const sel=P.selection(w,G);if(sel.role==='out')break;const M=P.startMatch(w,G,sel);let mo=P.toMoment(w,M);while(mo){const j=pick(w,M),o=P.play(w,M,j);if(!o.plan&&o.ok)M._k[0][1]++;mo=P.toMoment(w,M)}P.endMatch(w,M);gm++}
  X.q=X.q.filter(x=>x.k!=='after');P.endWeek(w);let z=0;while(X.q.length&&z++<20){const q=X.q[0];if(q.k==='event'){const e=P.eventOf(q.id,w);P.choose(w,q.id==='hangup'?0:r.int(0,e.ch.length-1));}else X.q.shift();}
  const B=P.abilities(w).filter(a=>!X.ab.own.includes(a.id)&&!P.buyBlock(w,a.id));if(B.length)P.buy(w,r.pick(B).id);if(X.done)break}
  if(X.done){P.finish(w,X.done);break}P.newSeason(w)}
 const L=P.legacy(w),T=X.tot,n=X.rows.reduce((s,q)=>s+q.n,0)||1;res.push({line,cty:X.cty,pot:Math.round(P.potential(w)),first:X.f.first?X.f.first-2027+16:'-',tier:L.tier,v:L.v,t:X.titles,st:X.stars,fo:X.foty,riv:X.riv.games+' '+X.riv.years,fe:Object.values(X.st).map(Math.round).join('/'),rows:X.rows,k:ks,dec:dec/gm,pts:(T.gl*3+T.pt)/n,gl:T.gl/n,mk:X.rows.reduce((s,q)=>s+(q.avg||0)*q.n,0)/n,team:''});}
 process.send(res,()=>process.exit());}
