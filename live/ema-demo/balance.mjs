// Kitne $ ka khaata chahiye? Oct 2025 → Sep 2026 har mahine ki 1 taarikh se shuru, 3 mahine. node live/ema-demo/balance.mjs → balance.json
import { readFileSync, writeFileSync } from 'node:fs'; import { runAccount, joinBars } from './engine.mjs'; import { loadM1, plain } from '../../research/ema-daily/bt.mjs'; import { resample, DAY } from '../../research/grid-30/engine.mjs';
const cfg = JSON.parse(readFileSync(new URL('./config.json', import.meta.url))), out = [], r2 = x => Math.round(x * 100) / 100;
const sl = (B, a, b) => { const i = B.t.findIndex(t => t >= a); let j = B.t.findIndex(t => t >= b); if (j < 0) j = B.n; return { n: j - i, t: B.t.slice(i, j), o: B.o.slice(i, j), h: B.h.slice(i, j), l: B.l.slice(i, j), c: B.c.slice(i, j) }; };
for (const a of cfg.accounts) { const B = loadM1(a.sym), S = cfg.symbols[a.sym], row = { id: a.id, shuru: 0, khatam: { 100: 0, 200: 0, 300: 0, 500: 0 }, m1: [], m3: [], dd3: [] };
  for (let k = 0; k < 12; k++) { const st = Date.UTC(2025, 9 + k, 1); if (st + 84 * DAY > B.t[B.n - 1]) break; row.shuru++;
    const M = sl(B, st - DAY, st + 91 * DAY), J = joinBars(plain(resample(sl(B, 0, st - DAY), 30)), M);
    for (const bal of [100, 200, 300, 500]) if (runAccount({ ...a, bal }, S, J, M, st).dead) row.khatam[bal]++;
    const F = runAccount({ ...a, bal: 1000 }, S, J, M, st, { endClose: true, noStop: true }); row.m3.push(F.net); row.dd3.push(F.dd); row.m1.push(r2(F.trades.filter(x => x.t0 < st + 30 * DAY).reduce((z, x) => z + x.pnl, 0))); }
  const md = v => [...v].sort((x, y) => x - y)[Math.floor(v.length / 2)]; row.aam = { mahina: md(row.m1), teenMahine: md(row.m3), dd: md(row.dd3), sabseBadaDD: Math.max(...row.dd3), plusMahine: row.m1.filter(x => x > 0).length }; out.push(row); console.log(JSON.stringify(row)); }
writeFileSync(new URL('./balance.json', import.meta.url), JSON.stringify(out, null, 1));
