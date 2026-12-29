// node research/s7-recovery-start/selftest.mjs — naya engine purane (both-side-grid roop D, EA se mila hua) se milta hai?
import { runCycle } from './engine.mjs';
import { simulate } from '../both-side-grid/engine.mjs';
let fail = 0, pass = 0;
const ok = (c, m) => { if (!c) { console.log('FAIL ' + m); fail++; } else pass++; };
function rng(seed) { let x = seed >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
const t0s = Date.UTC(2026, 0, 5, 1, 0) / 1000;
for (let seed = 1; seed <= 300; seed++) {
  const r = rng(seed); const n = 400; let p = 100;
  const T = new Int32Array(n), O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), Cc = new Float64Array(n);
  const objs = [];
  for (let i = 0; i < n; i++) {
    const o = p; const c = Math.round((o + (r() - 0.5) * 1.6) * 100) / 100;
    const h = Math.round((Math.max(o, c) + r() * 0.5) * 100) / 100, l = Math.round((Math.min(o, c) - r() * 0.5) * 100) / 100;
    T[i] = t0s + i * 60; O[i] = o; H[i] = h; L[i] = l; Cc[i] = c; p = c;
    objs.push({ t: T[i] * 1000, o, h, l, c });
  }
  const spread = [0, 0.2, 0.05][seed % 3];
  const a = runCycle({ t: T, o: O, h: H, l: L, c: Cc }, 0, 1, { u: 1, spread, horizonSec: 1e12 }, null);
  const b = simulate(objs, { unit: 1, spread, step: 1, variant: 'D', sellGap: 3, lockUsd: 0.25, tpUsd: 0.5, trailUsd: 0.1 });
  if (b.closed > 0) {
    // purane engine me pehli cycle
    ok(a.why !== 'dataend' && a.why !== 'open', `seed ${seed}: purana band, naya nahi`);
    // pl compare via realized of first cycle: re-run old on bars up to a.end
    const firstPl = b.closed ? null : null;
  }
}
// pehli cycle ka pl: purane engine ko cycle-wise chalane ke liye 'from' ke saath — seedha tulna: sirf pehli cycle wale path
for (let seed = 301; seed <= 700; seed++) {
  const r = rng(seed); const n = 300; let p = 100;
  const T = new Int32Array(n), O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), Cc = new Float64Array(n);
  const objs = [];
  for (let i = 0; i < n; i++) {
    const o = p; const c = Math.round((o + (r() - 0.5) * 1.4) * 100) / 100;
    const h = Math.round((Math.max(o, c) + r() * 0.4) * 100) / 100, l = Math.round((Math.min(o, c) - r() * 0.4) * 100) / 100;
    T[i] = t0s + i * 60; O[i] = o; H[i] = h; L[i] = l; Cc[i] = c; p = c;
    objs.push({ t: T[i] * 1000, o, h, l, c });
  }
  const spread = [0, 0.2, 0.05][seed % 3];
  const a = runCycle({ t: T, o: O, h: H, l: L, c: Cc }, 0, 1, { u: 1, spread, horizonSec: 1e12 }, null);
  if (a.why !== 'tp' && a.why !== 'trail') continue;
  const endIdx = (a.end - t0s) / 60; // band hone wali candle
  const b = simulate(objs.slice(0, endIdx + 1), { unit: 1, spread, step: 1, variant: 'D', sellGap: 3, lockUsd: 0.25, tpUsd: 0.5, trailUsd: 0.1 });
  ok(b.closed >= 1, `seed ${seed}: purane me band nahi`);
  // purane ki pehli cycle ka pl = realized agar 1 hi band
  if (b.closed === 1) ok(Math.abs(b.realized - a.pl) < 1e-6, `seed ${seed}: pl naya ${a.pl.toFixed(4)} purana ${b.realized.toFixed(4)}`);
}
// wait: lock ke baad ruka rahe — 100 BUY, 97 SELL lock, neeche 95 tak koi trade nahi
{
  const pr = [100, 98, 96.9, 96, 95, 93.8];
  const n = pr.length; const T = new Int32Array(n), O = new Float64Array(n), H = new Float64Array(n), L = new Float64Array(n), Cc = new Float64Array(n);
  for (let i = 0; i < n; i++) { const o = i ? pr[i - 1] : pr[0]; T[i] = t0s + i * 60; O[i] = o; Cc[i] = pr[i]; H[i] = Math.max(o, pr[i]); L[i] = Math.min(o, pr[i]); }
  const a = runCycle({ t: T, o: O, h: H, l: L, c: Cc }, 0, 1, { u: 1, spread: 0, horizonSec: 1e12 }, () => 0);
  ok(a.locked && a.trades === 2 && Math.abs(a.pl - (-3)) < 1e-6, `wait: lock ke baad 2 hi trade, kul -3 (mila ${a.trades}, ${a.pl})`);
  const b = runCycle({ t: T, o: O, h: H, l: L, c: Cc }, 0, 1, { u: 1, spread: 0, horizonSec: 1e12 }, null);
  ok(b.trades >= 4, `turant: neeche aur SELL (mila ${b.trades})`);
  // fresh start at 95 (bar 4 close): next SELL 94
  const c = runCycle({ t: T, o: O, h: H, l: L, c: Cc }, 0, 1, { u: 1, spread: 0, horizonSec: 1e12, mode: 'fresh' }, (i) => i === 4 ? { dir: -1 } : 0);
  ok(c.trades === 3 && Math.abs(c.pl - (-2.8)) < 1e-6, `fresh: 95 se shuru, 94 par SELL, 93.8 par kul -2.8 (mila ${c.trades}, ${c.pl})`);
}
console.log(`${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
