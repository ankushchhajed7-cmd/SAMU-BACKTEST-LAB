// MILLIONAIRE NEXUS: 19 asli signal ke samay se signal-niyam khoj (EMA cross, close x EMA, Supertrend, UT Bot) + SL/TP ikai vs ATR. Usage: node research/millionaire-nexus/rules.mjs
import { loadDukascopy, rsi, ema } from '../auto-lab-fx/engine.mjs';
import { toTF } from '../avs-magic/bt.mjs';
import { SIGNALS } from './check.mjs';
const m = loadDukascopy(new URL('../../data/dukascopy', import.meta.url).pathname,[2026]).m1;
const B = toTF(m, 5); const N=B.t.length;
const bi=t=>{let lo=0,hi=N-1;while(lo<hi){const md=(lo+hi)>>1;if(B.t[md]<t)lo=md+1;else hi=md;}return lo;};
const tg=SIGNALS.map(([s,tm,en,sl])=>({s,i:bi(Date.parse(tm+'Z')/1000-19800),R:Math.abs(en-sl)}));
const w0=tg[0].i-2,w1=bi(Date.parse('2026-12-11T21:15Z')/1000-19800);
function atrW(n){const a=new Array(N).fill(0);for(let i=1;i<N;i++){const tr=Math.max(B.h[i]-B.l[i],Math.abs(B.h[i]-B.c[i-1]),Math.abs(B.l[i]-B.c[i-1]));a[i]=i<=n?(a[i-1]*(i-1)+tr)/i:(a[i-1]*(n-1)+tr)/n;}return a;}
// ATR unit check
for(const n of [14,50,100,200]){const a=atrW(n);const r=tg.map(x=>x.R/6/a[x.i]);const mu=r.reduce((p,v)=>p+v,0)/r.length;const sd=Math.sqrt(r.reduce((p,v)=>p+(v-mu)**2,0)/r.length);console.log(`ATR${n}: unit/ATR mean ${mu.toFixed(3)} sd ${sd.toFixed(3)}`);}
function score(sig,tol=1){const inW=sig.filter(x=>x.i>=w0&&x.i<=w1);let hit=0;const used=new Set();for(const g of tg){const k=inW.findIndex((x,ix)=>!used.has(ix)&&x.side===g.s&&Math.abs(x.i-g.i)<=tol);if(k>=0){hit++;used.add(k);}}return {hit,extra:inW.length-used.size};}
const res=[];const add=(n,sg)=>{const s=score(sg);const s2=score(sg,2);res.push({n,...s,hit2:s2.hit,sc:s.hit-0.5*s.extra});};
const cross=(a,b)=>{const sg=[];for(let i=1;i<N;i++){if(a[i-1]<=b[i-1]&&a[i]>b[i])sg.push({i,side:1});if(a[i-1]>=b[i-1]&&a[i]<b[i])sg.push({i,side:-1});}return sg;};
const src={c:B.c,hl2:B.h.map((h,i)=>(h+B.l[i])/2),hlc3:B.h.map((h,i)=>(h+B.l[i]+B.c[i])/3)};
for(const f of [3,5,8,9,10,12,13,15,20,21])for(const s of [20,21,26,30,34,50,55,89,100,144,200]){if(f>=s)continue;add(`EMA${f}x${s}`,cross(ema(B.c,f),ema(B.c,s)));}
for(const p of [10,20,21,30,34,50,55,89,100,144,200]){add(`C x EMA${p}`,cross(B.c,ema(B.c,p)));}
for(const p of [2,3,5]) for (const s of [50,100,200]) add(`EMA${p}(hl2) x EMA${s}`,cross(ema(src.hl2,p),ema(B.c,s)));
for(const p of [5,7,10,14,20,30,50])for(const mu of [1,1.5,2,2.5,3,4,5,6]){const at=atrW(p);let up=0,dn=0,dir=1;const sg=[];for(let i=1;i<N;i++){const hl=(B.h[i]+B.l[i])/2;let u=hl-mu*at[i],d=hl+mu*at[i];u=B.c[i-1]>up?Math.max(u,up):u;d=B.c[i-1]<dn?Math.min(d,dn):d;const pd=dir;if(B.c[i]>dn)dir=1;else if(B.c[i]<up)dir=-1;up=u;dn=d;if(i>p&&dir!==pd)sg.push({i,side:dir});}add(`ST${p}x${mu}`,sg);}
// UT bot (ATR trailing stop) key a, atr c
for(const c of [1,5,10,14,20])for(const a of [1,2,3,4,6]){const at=atrW(c);let ts=B.c[0],pos=0;const sg=[];for(let i=1;i<N;i++){const nl=a*at[i],src0=B.c[i],p=B.c[i-1];let t;if(src0>ts&&p>ts)t=Math.max(ts,src0-nl);else if(src0<ts&&p<ts)t=Math.min(ts,src0+nl);else if(src0>ts)t=src0-nl;else t=src0+nl;const pp=pos;if(p<ts&&src0>t)pos=1;else if(p>ts&&src0<t)pos=-1;ts=t;if(pos!==pp&&pos!==0)sg.push({i,side:pos});}add(`UT a${a} c${c}`,sg);}
res.sort((a,b)=>b.sc-a.sc);
for(const r of res.slice(0,15))console.log(r.n.padEnd(20),'hit',r.hit,'/19 (±2:',r.hit2,') extra',r.extra);
