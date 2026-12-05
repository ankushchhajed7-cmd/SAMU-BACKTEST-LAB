// SAMU GOLD KILLER v1.13 baseline vs "Shield" ideas — Idea Bank Lab test (4 Dec 2026).
// v1.13 rules (ea-storage 1-MERE-EA/SAMU-GOLD-KILLER/code/SAMU GOLD KILLER v1.13.mq5, tester mode):
//  - START khud har session ke shuru par (09:00 + 22:30 IST), window 60 min, max 2 TP (TP / DEEP TP gine jaate).
//  - START ke dauraan shaant check nahi (StartOverride = true). News filter simulate NAHI (purana calendar nahi).
//  - SAFE EXIT (START chalu ho tab): START ke baad ke 5 min range >= $8 / 15 min ek disha >= $12 / kisi side ka level >= 6 -> START band.
//  - START band ke baad: nayi basket nahi; khuli basket level jodti rehti; side TP $30 (deep: $15) / hard $4000 chalu;
//    BUY + SELL ka KUL profit >= $5 -> sab band (loss me kabhi nahi).
//  - Grid: STOP $0.80 door, trail $0.05, gap $0.80, lot 0.01 x 1.3^(k-1), max 22. Deep bounce L8: 0.20 lot, $2 door, $2 gap, max 2.
// Ideas (option se ON):
//  - B22 Alpha Engine: ae = {from1, g1, l1, from2, g2, l2}: level >= from1 -> gap x g1, lot = L(from1-1) x l1; level >= from2 -> gap x g2, lot = L(from1-1) x l2.
//  - B24 MAE: har basket ka sabse bura floating $ + max level + minute (TP-wali vs baaki) -> maeTable().
//  - B26 Ulcer Index + Martin ratio: equity har ghante (peak se % neeche) -> UI = sqrt(mean(R^2)), Martin = return% / UI.
//  - B37 basket stop (5 Dec 2026): bstop = k (jaise 0.04) -> kisi side ka floating (deep trades samet) <= -k x balance -> poori side band ('BSTOP').
//    Measuring run: balance $1M (stop-out kabhi nahi) -> sabse buri basket ka $ (MAE) -> capital ka andaaza.
// Walk-forward: data ko pehle 60% / baaki 40% me baant kar dono par alag (B22 ke number paper se fixed hain, data se chune nahi).
// Usage: node shield.mjs [XAUUSDm_M1.csv.gz]       (default: ./data/XAUUSDm_M1.csv.gz = Exness XAUUSDm M1, INVESTOR-ID data/m1 ki copy, 4 Dec 2026)
//        node shield.mjs --selftest                 (synthetic data par sirf code check — score ke liye NAHI)
import { loadM1 } from './sim.mjs';

export const BASE = {
  D: 0.80, gap: 0.80, step: 0.05, lot0: 0.01, mult: 1.3, tp: 30, maxLv: 22, balance: 10000, path: 'auto',
  starts: [540, 1350], win: 60, maxTP: 2, safe5: 8, safe15: 12, safeLv: 6, netClose: 5,
  deep: { fromLv: 8, lot: 0.2, D: 2, gap: 2, max: 2, tp: 15, hard: 4000 },
  ae: null, bstop: 0, restart: true
};

export function runShield(M, cfg, from = 0, to = M.n) {
  const C = Object.assign({}, BASE, cfg);
  const r2 = x => Math.round(x * 100) / 100;
  const lotRaw = k => Math.max(0.01, r2(C.lot0 * Math.pow(C.mult, k - 1)));
  const lotAt = k => {
    if (C.ae && k >= C.ae.from1) { const base = lotRaw(C.ae.from1 - 1); return Math.max(0.01, r2(base * (k >= C.ae.from2 ? C.ae.l2 : C.ae.l1))); }
    return lotRaw(k);
  };
  const gapAt = k => C.ae ? C.gap * (k >= C.ae.from2 ? C.ae.g2 : k >= C.ae.from1 ? C.ae.g1 : 1) : C.gap;
  const val = (p, b, a) => p.s > 0 ? (b - p.e) * p.lot * 100 : (p.e - a) * p.lot * 100;
  const prof = (S, b, a) => S.pos.reduce((x, p) => x + val(p, b, a), 0);
  const side = [1, -1].map(d => ({ d, pos: [], pend: null, nb: 0, mae: 0, t0: 0, lv: 0 }));
  const ist = t => (Math.floor((t + 19800) / 60) % 1440 + 1440) % 1440;
  let bal = C.balance, peak = C.balance, maxDD = 0, maxDDpct = 0, pnl = 0, worstFloat = 0;
  const baskets = [], blows = [], R = [];
  let armed = false, armEnd = 0, armT0 = 0, armPx = 0, armTP = 0, lastArm = -1, safeN = 0, starts = 0;
  const closeSide = (S, b, a, t, why) => {
    const pl = prof(S, b, a); bal += pl;
    baskets.push({ d: S.d, lv: S.lv, deep: S.nb, pl, mae: Math.min(S.mae, pl), min: Math.round((t - S.t0) / 60), why, t });
    S.pos = []; S.pend = null; S.nb = 0; S.mae = 0; S.lv = 0;
  };
  const countTP = () => { if (!armed) return; armTP++; if (armTP >= C.maxTP) armed = false; };
  for (let i = from; i < to; i++) {
    const t = M.t[i], sp = M.s[i] || 0.2, o = M.o[i], h = M.h[i], l = M.l[i], c = M.c[i], m = ist(t);
    if (!armed && C.starts.includes(m) && Math.floor(t / 60) !== lastArm) { armed = true; lastArm = Math.floor(t / 60); armT0 = t; armPx = o; armEnd = t + C.win * 60; armTP = 0; starts++; }
    if (armed && t >= armEnd) armed = false;
    // 5 min range: START ke baad wale pichhle bar
    let hi5 = -1e9, lo5 = 1e9;
    for (let j = Math.max(from, i - 4); j < i; j++) if (M.t[j] + 60 > armT0) { hi5 = Math.max(hi5, M.h[j]); lo5 = Math.min(lo5, M.l[j]); }
    const ref15 = t - armT0 < 900 ? armPx : (i - 15 >= from ? M.o[i - 15] : armPx);
    const path = c >= o ? [o, l, h, c] : [o, h, l, c];
    for (const b of path) {
      const a = b + sp;
      if (armed) {   // SAFE EXIT
        hi5 = Math.max(hi5, b); lo5 = Math.min(lo5, b);
        if ((C.safe5 && hi5 - lo5 >= C.safe5) || (C.safe15 && Math.abs(b - ref15) >= C.safe15) || (C.safeLv && side.some(S => S.pos.length >= C.safeLv))) { armed = false; safeN++; }
      }
      for (const S of side) {
        const n = S.pos.length, deep = C.deep && n >= C.deep.fromLv;
        if (n) { const p = prof(S, b, a); if (p < S.mae) S.mae = p; }
        if (n && !deep && prof(S, b, a) >= C.tp) { closeSide(S, b, a, t, 'TP'); countTP(); continue; }
        if (deep && prof(S, b, a) >= C.deep.tp) { closeSide(S, b, a, t, 'DEEP_TP'); countTP(); continue; }
        if (deep && C.deep.hard && prof(S, b, a) <= -C.deep.hard) { closeSide(S, b, a, t, 'HARD'); continue; }
        if (n && C.bstop && prof(S, b, a) <= -C.bstop * bal) { closeSide(S, b, a, t, 'BSTOP'); continue; }
        if ((C.maxLv && n >= C.maxLv) || (n === 0 && !armed) || (deep && S.nb >= C.deep.max)) { S.pend = null; continue; }
        const k = n + 1;
        const dist = deep ? C.deep.D : C.D, gap = deep ? C.deep.gap : gapAt(k), lot = deep ? C.deep.lot : lotAt(k);
        const want = S.d > 0 ? a + dist : b - dist;
        const ext = n ? (S.d > 0 ? Math.min(...S.pos.map(p => p.e)) : Math.max(...S.pos.map(p => p.e))) : null;
        const gapOk = w => ext === null || (S.d > 0 ? w <= ext - gap + 1e-9 : w >= ext + gap - 1e-9);
        if (S.pend && (S.pend.k !== k || S.pend.lot !== lot)) S.pend = null;
        if (!S.pend) { if (gapOk(want)) S.pend = { px: want, k, lot }; }
        else if ((S.d > 0 ? want <= S.pend.px - C.step + 1e-9 : want >= S.pend.px + C.step - 1e-9) && gapOk(want)) S.pend.px = want;
        if (S.pend && (S.d > 0 ? a >= S.pend.px : b <= S.pend.px)) {
          const e = S.d > 0 ? Math.max(a, S.pend.px) : Math.min(b, S.pend.px);
          if (!n) S.t0 = t;
          S.pos.push({ s: S.d, e, lot }); S.pend = null; if (deep) S.nb++; else S.lv = k;
        }
      }
      // START band ke baad: KUL profit >= $5 -> sab band
      if (!armed && C.netClose >= 0) {
        const open = side.filter(S => S.pos.length);
        if (open.length && open.reduce((x, S) => x + prof(S, b, a), 0) >= C.netClose) for (const S of open) closeSide(S, b, a, t, 'NET');
      }
      const fl = side.reduce((x, S) => x + prof(S, b, a), 0);
      if (fl < worstFloat) worstFloat = fl;
      const eq = bal + fl;
      if (eq > peak) peak = eq;
      if (peak - eq > maxDD) { maxDD = peak - eq; maxDDpct = maxDD / peak * 100; }
      if (eq <= 0) {
        for (const S of side) if (S.pos.length) closeSide(S, b, a, t, 'BLOWN');
        blows.push(t); if (!C.restart) { i = to; break; }
        pnl += bal - C.balance; bal = C.balance; peak = C.balance;
      }
    }
    if (m % 60 === 0) { const eq = bal + side.reduce((x, S) => x + prof(S, c, c + sp), 0); R.push(Math.max(0, (peak - eq) / peak * 100)); }
  }
  const L = to - 1, b = M.c[L], a = b + (M.s[L] || 0.2);
  const openPL = side.reduce((x, S) => x + prof(S, b, a), 0);
  pnl += bal - C.balance;
  const net = pnl + openPL;
  const ui = Math.sqrt(R.reduce((x, y) => x + y * y, 0) / Math.max(1, R.length));
  return { net, openPL, maxDD, maxDDpct, worstFloat, blows, baskets, starts, safeN, ui, martin: ui > 0 ? (net / C.balance * 100) / ui : null,
    maxLv: Math.max(0, ...baskets.map(x => x.lv), ...side.map(S => S.lv)), worstBasket: Math.min(0, ...baskets.map(x => x.pl)), days: (M.t[L] - M.t[from]) / 86400 };
}

const q = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
export function maeTable(r) {
  const good = r.baskets.filter(x => x.why === 'TP' || x.why === 'DEEP_TP' || (x.why === 'NET' && x.pl >= 0));
  const bad = r.baskets.filter(x => !good.includes(x));
  const row = (a) => ({ n: a.length, lvP50: q(a.map(x => x.lv), .5), lvP95: q(a.map(x => x.lv), .95), lvMax: q(a.map(x => x.lv), 1),
    maeP50: a.length ? +q(a.map(x => x.mae), .5).toFixed(0) : null, maeP05: a.length ? +q(a.map(x => x.mae), .05).toFixed(0) : null,
    minP95: q(a.map(x => x.min), .95) });
  return { profit_baskets: row(good), loss_baskets: row(bad) };
}
export function fmt(r) {
  return { net: Math.round(r.net), maxDD: Math.round(r.maxDD), maxDDpct: +r.maxDDpct.toFixed(1), worstFloat: Math.round(r.worstFloat), blown: r.blows.length,
    maxLv: r.maxLv, worstBasket: Math.round(r.worstBasket), hard: r.baskets.filter(x => x.why === 'HARD').length, baskets: r.baskets.length,
    bstop: r.baskets.filter(x => x.why === 'BSTOP').length, bstopLoss: Math.round(r.baskets.filter(x => x.why === 'BSTOP').reduce((x, y) => x + y.pl, 0)),
    tp: r.baskets.filter(x => x.why === 'TP' || x.why === 'DEEP_TP').length, worstMAE: Math.round(Math.min(0, ...r.baskets.map(x => x.mae))),
    starts: r.starts, safeExit: r.safeN, UI: +r.ui.toFixed(2), martin: r.martin === null ? null : +r.martin.toFixed(2) };
}

export const VARIANTS = [
  ['v1.13 baseline', {}],
  ['B22a: L7+ gap 2x, lot ruke (deep L8 ON)', { ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
  ['B22b: deep OFF, L7-10 gap 2x, L11+ gap 4x lot 1/2', { deep: null, ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
  ['v1.13 deep OFF (B22b ki tulna)', { deep: null }],
  ['B37 measuring run (balance $1M, v1.13 lot)', { balance: 1e6 }],
  ['B37: basket stop 4% balance (mukhya)', { bstop: 0.04 }],
  ['B37: basket stop 3% balance', { bstop: 0.03 }],
  ['B37: basket stop 5% balance', { bstop: 0.05 }],
];

function synth(n = 30000, seed = 7) {   // sirf code check: random walk M1 (gold jaisa $0.25 / min)
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n };
  let p = 2000, t = Date.UTC(2026, 0, 5) / 1000;
  for (let i = 0; i < n; i++) { const o = p, c = o + (rnd() - 0.5) * 0.9; const h = Math.max(o, c) + rnd() * 0.3, l = Math.min(o, c) - rnd() * 0.3;
    M.t.push(t); M.o.push(o); M.h.push(h); M.l.push(l); M.c.push(c); M.s.push(0.2); p = c; t += 60; }
  return M;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const self = process.argv[2] === '--selftest';
  const M = self ? synth() : loadM1(process.argv[2] || new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
  const cut = Math.floor(M.n * 0.6);
  console.log(self ? 'SELFTEST (synthetic, score ke liye NAHI)' : 'DATA', M.n, 'bars', new Date(M.t[0] * 1000).toISOString().slice(0, 10), '->', new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 10), '| WF cut', new Date(M.t[cut] * 1000).toISOString().slice(0, 10));
  for (const [name, v] of VARIANTS) {
    for (const path of ['auto']) {
      const all = runShield(M, { ...v, path }), A = runShield(M, { ...v, path }, 0, cut), B = runShield(M, { ...v, path }, cut, M.n);
      console.log(name.padEnd(50), 'ALL', JSON.stringify(fmt(all)));
      console.log(''.padEnd(50), 'WF-1 (60%)', JSON.stringify(fmt(A)), '| WF-2 (40%)', JSON.stringify(fmt(B)));
      if (name === 'v1.13 baseline') console.log(''.padEnd(50), 'MAE (B24)', JSON.stringify(maeTable(all)));
    }
  }
}
