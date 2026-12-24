// Bandar test: sabse achhe dikhne wale 2 setup (H1 ±25) ke signal ko samay me kahin bhi khiska kar (circular shift) wahi trade. node monkey.mjs
// Yeh nateeja dekhne ke BAAD ki jaanch hai: sawaal "itna to kismat se bhi aata?" Fixed seed.
import { simulate, metrics, resample, ema, atr, SYMS } from '../grid-30/engine.mjs'; import { clean, sddSeries, signals, strat } from './bt.mjs'; import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const S = SYMS.XAUUSD, B = clean('XAUUSD'), H = resample(B, 60), A = atr(H, 14), E = ema(H.c, 200), sg = signals(sddSeries(H.c).s, 25), N = 300, out = {}; let q = 12345; const rnd = () => (q = (q * 1103515245 + 12345) % 2147483648) / 2147483648;
for (const [tp, mode] of [[3, 'sab'], [1.5, 'trend']]) { const go = (g) => { const m = metrics(simulate(B, S, strat(resample(B, 60), A, E, g, { sl: 1.5, tp, mode })), S); return [m.net, m.pf, m.trades]; }, real = go(sg), L = [];
  for (let k = 0; k < N; k++) { const off = 200 + Math.floor(rnd() * (H.n - 400)), g = new Int8Array(H.n); for (let i = 0; i < H.n; i++) g[(i + off) % H.n] = sg[i]; L.push(go(g)); }
  const net = L.map((v) => v[0]).sort((a, b) => a - b), pf = L.map((v) => v[1]); out[`H1 ±25 TP${tp} ${mode}`] = { real, better_net: L.filter((v) => v[0] >= real[0]).length / N, better_pf: pf.filter((v) => v >= real[1]).length / N, median: net[N / 2], p95: net[Math.floor(N * 0.95)] }; console.log(JSON.stringify(out)); }
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'monkey.json'), JSON.stringify(out, null, 1));
