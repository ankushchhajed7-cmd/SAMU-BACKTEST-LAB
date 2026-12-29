// ASIA GHAR — alag code se jaanch. bt.py ka koi hissa use nahi. Chalana: node research/asia-ghar/check.mjs
// CSV padho -> khud ghar, H4 EMA, value area, signal, trade banao -> trades-*.csv se ek-ek trade milao.
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const rd = f => zlib.gunzipSync(fs.readFileSync(path.join(ROOT, f))).toString().trim().split('\n').slice(1);
const DAY = 86400, ts = s => Date.parse(s + 'Z') / 1000;
const SETS = {
  GOLD: { spr: 0.25, usd: 1, row: 0.1, sig: 900, step: 60, lock: ts('2026-07-01T00:00:00'), kinds: 'ABCD', get: () => [2021, 2022, 2023, 2024, 2025, 2026].flatMap(y => rd(`data/dukascopy/XAUUSD_M1_${y}.csv.gz`).map(l => l.split('\t').slice(0, 5).map(Number))) },
  OIL: { spr: 0.014, usd: 10, row: 0.01, sig: 900, step: 60, lock: ts('2026-10-01T00:00:00'), kinds: 'ABCD', get: () => rd('research/s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz').map(l => { const a = l.split(',').map(Number); a[0] = Math.floor(a[0] / 1000); return a.slice(0, 5); }) },
  OILH1: { spr: 0.014, usd: 10, row: 0.01, sig: 3600, step: 3600, lock: ts('2025-01-01T00:00:00'), kinds: 'ABC', get: () => rd('research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz').map(l => { const a = l.split(',').map(Number); a[0] = Math.floor(a[0] / 1000); return a.slice(0, 5); }) },
};
function clean(raw, lock) {
  const m = new Map(); for (const r of raw) if (r[0] < lock && r.every(Number.isFinite) && !m.has(r[0])) m.set(r[0], r);
  let a = [...m.values()].sort((x, y) => x[0] - y[0]);
  a = a.filter((r, i) => !(r[2] === r[3] && r[1] === r[4] && i > 0 && r[4] === a[i - 1][4]));
  return a.filter((r, i) => !(r[2] === r[3] && Math.floor((r[0] % DAY) / 3600) === 0 && i + 1 < a.length && a[i + 1][0] - r[0] > 21600));
}
function bars(a, sec) { const o = []; let k = null; for (const [t, op, h, l, c] of a) { const b = Math.floor(t / sec) * sec; if (!k || k.t !== b) o.push(k = { t: b, o: op, h, l, c }); else { if (h > k.h) k.h = h; if (l < k.l) k.l = l; k.c = c; } } return o; }
function va(m5, row, share) {
  const L = Math.floor(Math.min(...m5.map(x => x.l)) / row + 1e-9), H = Math.ceil(Math.max(...m5.map(x => x.h)) / row - 1e-9), n = Math.max(1, H - L), c = Array(n).fill(0);
  for (const x of m5) { const a = Math.floor(x.l / row + 1e-9) - L, b = Math.max(Math.ceil(x.h / row - 1e-9) - L, a + 1); for (let i = a; i < b && i < n; i++) c[i]++; }
  const mx = Math.max(...c), mid = (n - 1) / 2; let p = -1; c.forEach((v, i) => { if (v === mx && (p < 0 || Math.abs(i - mid) < Math.abs(p - mid))) p = i; });
  const need = share * c.reduce((x, y) => x + y, 0); let a = p, b = p, s = mx;
  while (s < need && (a > 0 || b < n - 1)) { const d = a > 0 ? c[a - 1] : -1, u = b < n - 1 ? c[b + 1] : -1; if (u >= d) { b++; s += u; } if (d >= u && d >= 0) { a--; s += d; } }
  return [(L + a) * row, (L + b + 1) * row];
}
let bad = 0;
for (const [name, S] of Object.entries(SETS)) {
  const a = clean(S.get(), S.lock), sg = bars(a, S.sig), h4 = bars(a, 14400), m5 = S.step === 60 ? bars(a, 300) : [];
  let e2 = h4[0].c, e5 = h4[0].c; h4.forEach((b, i) => { if (i) { e2 += (b.c - e2) * 2 / 21; e5 += (b.c - e5) * 2 / 51; } b.tr = i < 60 ? 0 : b.c > e5 && e2 > e5 ? 1 : b.c < e5 && e2 < e5 ? -1 : 0; });
  const byDay = (arr, t) => { const m = new Map(); for (const x of arr) { const d = Math.floor(t(x) / DAY); (m.get(d) || m.set(d, []).get(d)).push(x); } return m; };
  const M = byDay(a, x => x[0]), G = byDay(sg, x => x.t), F = byDay(m5, x => x.t), Q = {}; for (const k of S.kinds) Q[k] = [];
  let hp = -1;
  for (const [d, rows] of [...M].sort((x, y) => x[0] - y[0])) {
    const t0 = d * DAY, te = t0 + 25200, tx = t0 + 57600; while (hp + 1 < h4.length && h4[hp + 1].t + 14400 <= te) hp++;
    if ([0, 6].includes(new Date(t0 * 1000).getUTCDay())) continue;
    const as = rows.filter(r => r[0] < te); if (as.length < (S.step === 60 ? 300 : 5)) continue;
    let hi = -Infinity, lo = Infinity; for (const r of as) { hi = Math.max(hi, r[2]); lo = Math.min(lo, r[3]); }
    const tr = hp >= 0 ? h4[hp].tr : 0, sig = (G.get(d) || []).filter(x => x.t >= te && x.t + S.sig < tx), aft = rows.filter(r => r[0] >= te && r[0] < tx);
    for (const k of S.kinds) {
      let up = hi, dn = lo; if (k === 'D') [dn, up] = va(F.get(d).filter(x => x.t < te), S.row, 0.7);
      const side = c => c > up ? 1 : c < dn ? -1 : 0; let hit = null;
      for (let i = 0; i < sig.length && !hit; i++) { const s = side(sig[i].c); if (!s) continue; if (k === 'C') { if (!i || sig[i].t - sig[i - 1].t !== S.sig || side(sig[i - 1].c) !== s) continue; if ((s > 0 ? sig[i].c - up : dn - sig[i].c) < 0.2 * (up - dn)) continue; } hit = [s, sig[i]]; }
      if (!hit || (k !== 'A' && hit[0] !== tr)) continue;
      const [s, b] = hit, mid = (up + dn) / 2; if (Math.abs(b.c - mid) < 2 * S.spr) continue;
      const w = aft.filter(r => r[0] >= b.t + S.sig); if (!w.length) continue;
      const ep = w[0][1] + (s > 0 ? S.spr : 0), risk = (ep - mid) * s; if (risk <= 0) continue; const tp = ep + s * 2 * risk; let ex = null, why = 'TIME';
      for (let i = 0; i < w.length && ex === null; i++) { const [, o, h, l] = w[i], add = s > 0 ? 0 : S.spr;
        if (s > 0 ? l <= mid : h + add >= mid) { ex = i && (s > 0 ? o < mid : o + add > mid) ? o + add : mid; why = 'SL'; } else if (s > 0 ? h >= tp : l + add <= tp) { ex = tp; why = 'TP'; } }
      if (ex === null) ex = w[w.length - 1][4] + (s > 0 ? 0 : S.spr);
      Q[k].push([w[0][0], s > 0 ? 'BUY' : 'SELL', why, (ex - ep) * s / risk]);
    }
  }
  for (const k of S.kinds) {
    const f = fs.readFileSync(path.join(HERE, `trades-${name}-${k}.csv`), 'utf8').trim().split('\n').slice(1).map(l => l.split(',')); let same = 0;
    const m = new Map(Q[k].map(x => [x[0], x])); for (const r of f) { const x = m.get(ts(r[0].replace(' ', 'T'))); if (x && x[1] === r[2] && x[2] === r[9] && Math.abs(x[3] - +r[10]) < 0.0005) same++; }
    const ok = same === f.length && Q[k].length === f.length; if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} ${k}: ${same} / ${f.length} same (Node ${Q[k].length})`);
  }
}
process.exit(bad ? 1 : 0);
