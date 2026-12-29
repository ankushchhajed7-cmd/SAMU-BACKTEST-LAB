// Exness BTCUSDm (tick history, tick volume) par T2 + VOL: volume guna ki seedhi, sahi random jaanch ("kabhi shuru nahi" bhi baanta), mahine-var.
// EXN_FILE=... node exness/sweep.mjs [spread]
import fs from 'fs'; import zlib from 'zlib'; import { runCycle, DAY, HOUR } from '../engine.mjs';
const SPR = +(process.argv[2] || 7), HZ = 14;
const L = zlib.gunzipSync(fs.readFileSync(process.env.EXN_FILE)).toString().trim().split('\n'), N = L.length - 1;
const bars = { t: new Int32Array(N), o: new Float64Array(N), h: new Float64Array(N), l: new Float64Array(N), c: new Float64Array(N) }, tv = new Float64Array(N);
for (let i = 0; i < N; i++) { const a = L[i + 1].split(','); bars.t[i] = +a[0]; bars.o[i] = +a[1]; bars.h[i] = +a[2]; bars.l[i] = +a[3]; bars.c[i] = +a[4]; tv[i] = +a[5]; }
const cfg = { u: 100, spread: SPR, horizonSec: HZ * DAY, mode: 'fresh' };
const f5 = { k: [], o: [], h: [], l: [], c: [], v: [] }, B5 = new Map();
for (let i = 0; i < N; i++) { const k = bars.t[i] - bars.t[i] % 300; let j = B5.get(k); if (j === undefined) { j = f5.k.length; B5.set(k, j); f5.k.push(k); f5.o.push(bars.o[i]); f5.h.push(bars.h[i]); f5.l.push(bars.l[i]); f5.c.push(bars.c[i]); f5.v.push(tv[i]); } else { f5.h[j] = Math.max(f5.h[j], bars.h[i]); f5.l[j] = Math.min(f5.l[j], bars.l[i]); f5.c[j] = bars.c[i]; f5.v[j] += tv[i]; } }
const M5 = f5.k.length;
function tfEma(sec, len) { const out = new Float64Array(M5).fill(NaN), a = 2 / (len + 1); let e = NaN, curK = -1, lastC = NaN, cnt = 0;
  for (let j = 0; j < M5; j++) { const k = f5.k[j] - f5.k[j] % sec; if (k !== curK) { if (curK >= 0) { e = isNaN(e) ? lastC : e + a * (lastC - e); cnt++; } curK = k; } lastC = f5.c[j]; out[j] = ((f5.k[j] + 300) % sec) === 0 ? (isNaN(e) ? lastC : e + a * (lastC - e)) : e; if (cnt < len) out[j] = NaN; } return out; }
const a20 = tfEma(900, 20), a50 = tfEma(900, 50), b20 = tfEma(3600, 20), b50 = tfEma(3600, 50);
const T2 = j => a20[j] > a50[j] && b20[j] > b50[j] && f5.c[j] > a20[j] ? 1 : a20[j] < a50[j] && b20[j] < b50[j] && f5.c[j] < a20[j] ? -1 : 0;
const vr = new Float64Array(M5); { let s = 0; for (let j = 0; j < M5; j++) { vr[j] = j >= 48 ? f5.v[j] / (s / 48) : 0; s += f5.v[j]; if (j >= 48) s -= f5.v[j - 48]; } }
const VD = (j, x) => { const rg = f5.h[j] - f5.l[j], bd = f5.c[j] - f5.o[j]; return vr[j] >= x && rg > 0 && Math.abs(bd) >= 0.6 * rg ? Math.sign(bd) : 0; };
export function sigArr(x) { const s = new Int8Array(M5); for (let j = 60; j < M5; j++) { const t = T2(j); s[j] = t && t === VD(j, x) ? t : 0; } return s; }
const starts = []; for (let off = 0; off < 4; off++) { let next = Math.ceil((bars.t[0] + 3 * DAY) / (4 * HOUR)) * 4 * HOUR + off * HOUR; for (let i = 0; i < N; i++) if (bars.t[i] >= next) { if (bars.t[N - 1] - bars.t[i] > HZ * DAY) starts.push(i); next = Math.ceil((bars.t[i] + 1 - off * HOUR) / (4 * HOUR)) * 4 * HOUR + off * HOUR; } }
const wSig = arr => () => { let lastJ = -1; return (i, st) => { const jd = Math.floor((bars.t[i] + 60) / 300) * 300 - 300, jj = B5.get(jd); if (jj === undefined || jj <= lastJ) return 0; const from = Math.max(lastJ + 1, 0); lastJ = jj; for (let j = from; j <= jj; j++) { if (f5.k[j] + 300 <= st.lockT) continue; if (arr[j]) return { dir: arr[j] }; } return 0; }; };
const wDelay = s => () => (i, st) => bars.t[i] + 60 - st.lockT >= s ? { dir: 0 } : 0;
const run = mk => { const R = []; for (const i0 of starts) for (const d of [1, -1]) R.push(runCycle(bars, i0, d, cfg, mk ? mk() : null)); return R; };
const f = (x, d = 2) => (x >= 0 ? '+' : '') + x.toFixed(d), q = (a, p) => a.length ? a[Math.floor(p * (a.length - 1))] : NaN;
let seed = 12345; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
function line(name, R, rand) { const lk = R.filter(r => r.locked), open = lk.filter(r => r.why === 'open' || r.why === 'dataend'), nev = open.filter(r => !r.startT), st = open.length - (name.startsWith('TURANT') ? 0 : nev.length), W = lk.filter(r => r.startT).map(r => r.wait / 3600).sort((a, b) => a - b), pl = lk.reduce((a, r) => a + r.pl, 0) / lk.length;
  console.log([name, lk.length, f(pl), rand ? f(rand.m) + ' (' + f(rand.lo) + '…' + f(rand.hi) + ')' : '-', name.startsWith('TURANT') ? 0 : nev.length, st, f(Math.min(...lk.map(r => r.minFl)), 0), Math.max(...lk.map(r => r.maxLot)).toFixed(2), lk.filter(r => r.minFl < -100).length, W.length ? q(W, .5).toFixed(1) + 'h / ' + q(W, .9).toFixed(0) + 'h' : '-', f(R.reduce((a, r) => a + r.pl, 0) / R.length)].join(' | ')); return { lk, W, pl, nev: nev.length }; }
if (process.argv[1].endsWith('sweep.mjs')) {
  console.log(`Exness BTCUSDm ${new Date(bars.t[0] * 1e3).toISOString().slice(0, 10)} → ${new Date(bars.t[N - 1] * 1e3).toISOString().slice(0, 10)} spread ${SPR}, ${starts.length} start x BUY/SELL, 14 din`);
  console.log('niyam | lock | $/lock | random $/lock (5 beej: sabse kam…zyada) | 14 din me shuru hi nahi | shuru hoke phansi | sabse bura floating | max lot | -$100 se neeche gaye | intezaar median / 90% | $/har cycle');
  line('TURANT', run(null));
  for (const x of [1.3, 1.5, 1.75, 2, 2.5]) { const arr = sigArr(x), R = run(wSig(arr)), lk = R.filter(r => r.locked), W = lk.map(r => r.startT ? r.wait : 1e9), ms = []; for (let s = 0; s < 5; s++) { const Q = run(() => wDelay(W[Math.floor(rnd() * W.length)])()).filter(r => r.locked); ms.push(Q.reduce((a, r) => a + r.pl, 0) / Q.length); }
    line('T2 + VOL ' + x + 'x', R, { m: ms.reduce((a, b) => a + b) / 5, lo: Math.min(...ms), hi: Math.max(...ms) });
    if (x === 2 || x === 1.5) { const mm = {}; for (let j = 60; j < M5; j++) { const k = new Date(f5.k[j] * 1e3).toISOString().slice(0, 7); mm[k] = mm[k] || [0, 0]; mm[k][0] += arr[j] ? 1 : 0; mm[k][1]++; } console.log('   signal / din: ' + Object.entries(mm).map(([k, v]) => k.slice(2) + ' ' + (v[0] / (v[1] / 288)).toFixed(1)).join(', '));
      const c = Date.parse('2026-10-01') / 1e3, Z = lk.filter(r => r.t0 >= c), w = Z.map(r => r.startT ? r.wait / 3600 : 336).sort((a, b) => a - b); console.log(`   Oct-Dec 2026: ${Z.length} lock, intezaar median ${q(w, .5).toFixed(1)}h, 90% ${q(w, .9).toFixed(0)}h, shuru nahi ${Z.filter(r => !r.startT).length}, $/lock ${f(Z.reduce((a, r) => a + r.pl, 0) / Z.length)}`); } }
}
