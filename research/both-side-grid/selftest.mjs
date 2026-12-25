// node research/both-side-grid/selftest.mjs — chhote nakli bhaav par niyam ki jaanch
import { simulate } from './engine.mjs';
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const t0 = Date.UTC(2026, 0, 5, 1, 0); // Monday
const mk = (prices) => prices.map((p, i) => { const o = i ? prices[i - 1] : p; return { t: t0 + i * 60000, o, h: Math.max(o, p), l: Math.min(o, p), c: p }; });
const base = { unit: 1, spread: 0, step: 1, lockUsd: 0.25, tpUsd: 0.5, trailUsd: 0.10 };
// 1) seedha upar: BUY 100, 100.7 par TP +0.50
let r = simulate(mk([100, 100.7]), base);
ok(r.closed >= 1 && Math.abs(r.realized - 0.5) < 1e-6, `seedha upar TP +0.50 (mila ${r.realized.toFixed(3)})`);
// 2) spread 0.20: BUY ask 100.20, TP bid 100.70
r = simulate(mk([100, 100.6, 100.69]), { ...base, spread: 0.2 });
ok(r.closed === 0, 'spread 0.20: 100.69 tak TP nahi');
r = simulate(mk([100, 100.71]), { ...base, spread: 0.2 });
ok(r.closed === 1 && Math.abs(r.realized - 0.5) < 1e-6, 'spread 0.20: 100.70 par TP');
// 3) Ankush ki misaal: 100 BUY, 99 SELL, 98 SELL, 101 BUY → 101 par kul = 1 + 0 - 2 - 3 = -4
r = simulate(mk([100, 99, 98, 101]), base);
ok(r.closed === 0 && r.openCycle.buys === 2 && r.openCycle.sells === 2 && Math.abs(r.openFloat + 4) < 1e-6, `misaal: 2 BUY + 2 SELL, kul -4 (mila ${r.openFloat})`);
// 4) lock + trailing: 100.40 tak, phir neeche → +0.30 par band (peak 0.40 - 0.10)
r = simulate(mk([100, 100.4, 99.9]), base);
ok(r.closed === 1 && Math.abs(r.realized - 0.30) < 1e-6, `trailing: +0.30 par band (mila ${r.realized.toFixed(3)})`);
// 5) +0.27 chhoo kar neeche → +0.25 (lock) par band
r = simulate(mk([100, 100.27, 99.9]), base);
ok(r.closed === 1 && Math.abs(r.realized - 0.25) < 1e-6, `lock: +0.25 par band (mila ${r.realized.toFixed(3)})`);
// 6) neeche trend: 100 BUY, 99 S, 98 S, 97 S → kul at 96.x : buy -(100-p) + sells; 3 SELL - 1 BUY, net -2 → upar jaana bura
// 100 B, 99 S (-1), 98 S (-1), 97 S (0), phir K = -2 → 96.75 par +0.50
r = simulate(mk([100, 99, 98, 97, 96]), base);
ok(r.closed === 1 && Math.abs(r.realized - 0.5) < 1e-6 && r.maxTrades === 4, `neeche trend: 3 SELL ke baad 96.75 par +0.50 (band ${r.closed}, ${r.realized.toFixed(2)}, max ${r.maxTrades})`);
// kul at 96: buy -4, sells (99-96)+(98-96)+(97-96)+(96-96)=6 → +2 → TP pehle hi aa jaana chahiye tha
r = simulate(mk([100, 99, 98, 97, 96, 95.5, 95]), base);
ok(r.closed >= 1, `neeche gehra trend: kul plus hone par cycle band (${r.closed})`);
// 7) roop B: 100 B, 99 S, 98 S, upar 99 par BUY (pichhle trade se +1)
r = simulate(mk([100, 99, 98, 99]), { ...base, variant: 'B' });
ok(r.openCycle && r.openCycle.buys === 2 && r.openCycle.sells === 2, 'roop B: 99 par BUY');
r = simulate(mk([100, 99, 98, 99]), base);
ok(r.openCycle && r.openCycle.buys === 1 && r.openCycle.sells === 2, 'roop A: 99 par BUY nahi');
// 8) max trades 3: 4th level nahi
r = simulate(mk([100, 99, 98, 97, 101, 102]), { ...base, maxTrades: 3 });
ok(r.maxTrades === 3, `max 3 trade (mila ${r.maxTrades})`);
// 9) loss cap $3: -3 par band
r = simulate(mk([100, 99, 98, 101, 103]), { ...base, lossCap: 3 });
ok(r.capCount >= 1 && Math.abs(r.capLoss + 3) < 1e-6, `loss cap -3 (mila ${r.capLoss})`);
// 10) oil unit 10: 0.10 step, TP 0.05 bhaav = $0.50
r = simulate(mk([60, 60.07]), { ...base, unit: 10, step: 0.1, spread: 0.014 });
ok(r.closed === 1 && Math.abs(r.realized - 0.5) < 1e-6, `oil: 60.064 par TP $0.50 (mila ${r.realized.toFixed(3)})`);
// 11) swap: SELL ek raat -0.449
const bars = [{ t: Date.UTC(2026, 0, 5, 21, 0), o: 60, h: 60, l: 60, c: 60 }, { t: Date.UTC(2026, 0, 5, 21, 1), o: 59.9, h: 59.9, l: 59.9, c: 59.9 }, { t: Date.UTC(2026, 0, 5, 23, 0), o: 59.9, h: 59.9, l: 59.9, c: 59.9 }];
r = simulate(bars, { ...base, unit: 10, step: 0.1, spread: 0, swapShort: -0.449, tripleDay: 5 });
ok(Math.abs(r.openFloat - (-1 + 0 - 0.449)) < 1e-6, `swap: SELL ki ek raat -0.449 (kul ${r.openFloat.toFixed(3)})`);
// 12) roop C: pehla SELL 97 par (99, 98 par nahi)
const C = { ...base, variant: 'C' };
r = simulate(mk([100, 99, 98, 97.5]), C);
ok(r.openCycle.sells === 0 && r.openCycle.buys === 1, 'roop C: 97.5 tak koi SELL nahi');
r = simulate(mk([100, 99, 98, 97, 96.5]), C);
ok(r.openCycle.sells === 1, 'roop C: 97 par pehla SELL');
// 13) roop C misaal: 100 B, 97 S, upar 99 B, 100 B, 101 B
r = simulate(mk([100, 97, 99]), C);
ok(r.openCycle && r.openCycle.buys === 2 && r.openCycle.sells === 1, `roop C: 97 ke baad 99 par BUY (B${r.openCycle?.buys}/S${r.openCycle?.sells})`);
// 100→97→100: kul = buy100(0) + buy99(1) + sell97(-3) = -2 → band nahi; 101: +1+2-4 = -1 + buy100(0)... ginti jaanch
r = simulate(mk([100, 97, 99, 100]), C);
ok(r.openCycle && r.openCycle.buys === 3, `roop C: 100 par doosra BUY (buyReuse) (B${r.openCycle?.buys})`);
r = simulate(mk([100, 97, 99, 100.5]), { ...C, buyReuse: false });
ok(r.openCycle && r.openCycle.buys === 2, `roop C buyReuse=false: 100 par BUY nahi (B${r.openCycle?.buys})`);
// 14) roop C: pehle upar 101, 102 BUY, phir neeche: SELL 97 par
r = simulate(mk([100, 101, 102, 101.5]), C);
ok(r.openCycle && r.openCycle.buys >= 1, 'roop C: upar BUY seedhi same (ya band)');
// 15) roop D (Ankush ki misaal): 100 B 0.01, 97 S 0.01 (lock), 96/95/94 S 0.01, phir neeche → 93.83 par +0.50
const D = { ...base, variant: 'D' };
r = simulate(mk([100, 97, 96, 95, 94, 93.9]), D);
ok(r.openCycle && r.openCycle.buys === 1 && r.openCycle.sells === 4 && Math.abs(r.openFloat - 0.3) < 1e-6, `roop D: B 0.01 / S 0.04, 93.9 par kul +0.30 (B${r.openCycle?.buys}/S${r.openCycle?.sells} ${r.openFloat?.toFixed(2)})`);
r = simulate(mk([100, 97, 94, 93]), D);
ok(r.closed === 1 && Math.abs(r.realized - 0.5) < 1e-6, `roop D: neeche 93.83 par +0.50 (${r.realized.toFixed(2)})`);
// 16) upar lautna: 101 par BUY 0.03 (barabar), 102/103/104 par 0.01 → B 0.07 / S 0.04
r = simulate(mk([100, 97, 94, 101, 104.5]), D);
ok(r.openCycle && r.openCycle.buys === 7 && r.openCycle.sells === 4 && r.maxTrades === 9, `roop D: 101 par 0.03, phir 0.01 → B0.07 S0.04, 9 trade (B${r.openCycle?.buys}/S${r.openCycle?.sells} t${r.maxTrades})`);
// kul at 104.5: buys (4.5 + 3*3.5 + 2.5 + 1.5 + 0.5) = 19.5; sells (97+96+95+94 - 4*104.5) = -36 → -16.5
ok(Math.abs(r.openFloat + 16.5) < 1e-6, `roop D: 104.5 par kul -16.5 (${r.openFloat?.toFixed(2)})`);
// 17) phir neeche: beech me kuch nahi, 93 par SELL 0.03 (barabar), 92 par 0.01
r = simulate(mk([100, 97, 94, 101, 104.5, 95, 93.5]), D);
ok(r.openCycle && r.openCycle.sells === 4 && r.openCycle.buys === 7, 'roop D: 104 → 93.5 beech me koi trade nahi');
r = simulate(mk([100, 97, 94, 101, 104.5, 92.5]), D);
ok(r.openCycle && r.openCycle.sells === 7 && r.openCycle.buys === 7 && r.maxLot === 0.14, `roop D: 93 par SELL 0.03 → S0.07, kul lot 0.14 (S${r.openCycle?.sells} lot ${r.maxLot})`);
r = simulate(mk([100, 97, 94, 101, 104.5, 91.5]), D);
ok(r.openCycle && r.openCycle.sells === 8, `roop D: 92 par 0.01 (S${r.openCycle?.sells})`);
console.log(fail ? `${fail} FAIL` : 'SAB PASS');
process.exit(fail ? 1 : 0);
