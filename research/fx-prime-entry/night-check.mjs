import fs from 'node:fs'; import zlib from 'node:zlib';
import {brain} from '/home/claude/samu-fx-prime/src/brain.js';
const rd = f => zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n').slice(1).map(l => l.split(',').map(Number));
const SYM = process.argv[2] || 'USOIL', SP = process.argv[3];
let bars;
if(SYM === 'USOIL'){ const B = rd('/home/claude/bw/oil-2026-12-15_2026-12-24-bid.csv.gz'), A = new Map(rd('/home/claude/bw/oil-2026-12-15_2026-12-24-ask.csv.gz').map(r => [r[0], r]));
  bars = B.filter(r => A.has(r[0])).map(r => { const a = A.get(r[0]); return {t: r[0], o: (r[1] + a[1]) / 2, h: (r[2] + a[2]) / 2, l: (r[3] + a[3]) / 2, c: (r[4] + a[4]) / 2, sp: +(a[4] - r[4]).toFixed(3)} }) }
else bars = rd('/home/claude/bw/xauusd-bid-2026-12-15_2026-12-24.csv.gz').map(r => ({t: r[0], o: r[1], h: r[2], l: r[3], c: r[4], sp: 0.16}));
const per = SYM === 'USOIL' ? 10 : 1, d = SYM === 'USOIL' ? 3 : 2, spDef = SYM === 'USOIL' ? 0.03 : 0.25;
const agg = (b1, ms) => { const m = new Map(); b1.forEach(b => { const g = Math.floor(b.t / ms) * ms, x = m.get(g); if(!x) m.set(g, {t: g, o: b.o, h: b.h, l: b.l, c: b.c}); else { x.h = Math.max(x.h, b.h); x.l = Math.min(x.l, b.l); x.c = b.c } }); return [...m.values()] };
const from = Date.parse(process.argv[4] || '2026-12-22T18:00:00Z'), to = Date.parse(process.argv[5] || '2026-12-23T05:30:00Z');
const st = {n: 0, v3: 0, trades: 0, why: {}, votes: {}, trend: {}, mom: {}, smc: {}, vol: {}}; const T = [];
for(let k = 0; k < bars.length; k++){
  const t = bars[k].t + 60e3; if(t < from || t > to) continue;
  const b1 = bars.slice(Math.max(0, k - 1400), k + 1), b5 = agg(b1, 300e3), b15 = agg(b1, 900e3);
  const spv = SP === 'live' ? bars[k].sp : SP != null ? +SP : null;
  const B = brain({b1, b5, b15, live: bars[k].c, now: t + 15e3, per, d, sp: {v: spv, src: 'live'}, spDef, sym: SYM, news: {ok: true, nextMin: 999}});
  st.n++; const a = Object.fromEntries(B.agents.map(x => [x.k, x.v]));
  for(const q of ['trend', 'mom', 'smc', 'vol']) st[q][a[q]] = (st[q][a[q]] || 0) + 1;
  const vk = `${B.votes.buy}B${B.votes.sell}S`; st.votes[vk] = (st.votes[vk] || 0) + 1;
  if(B.votes.buy === 3 || B.votes.sell === 3){ st.v3++; const w = B.final === 'WAIT' ? B.why.map(x => x.replace(/[\d.]+/g, '#')).join(' + ') : 'TRADE'; st.why[w] = (st.why[w] || 0) + 1 }
  if(B.final !== 'WAIT'){ st.trades++; T.push(new Date(t).toISOString().slice(5, 16) + ' ' + B.final + ' ' + B.type + ' ' + B.levels.entry) }
}
console.log(SYM, 'sp', SP, JSON.stringify(st, null, 0)); console.log(T.slice(0, 30).join('\n'));
