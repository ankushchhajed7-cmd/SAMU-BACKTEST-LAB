// MILLIONAIRE NEXUS - Intelligence (Ankush ka kharida TradingView indicator) — asli signals ka jaanch
// Signals: Ankush ke screenshots (OANDA XAUUSD M5, label time = IST, settings Target 3 / Stop 6).
// Label: ENTRY = signal candle ka close; SL = ENTRY ∓ R; TP_k = ENTRY ± k·R/2 (TP1 0.5R … TP4 2R).
// Signal hamesha ulta-palta aata hai (Sell → Buy → Sell …) = trend palatne wala indicator.
// Price: Dukascopy M1 bid/ask (data/dukascopy). BUY exit bid par, SELL exit ask par. Ek minute me SL + TP → pehle SL.
// Usage: node research/millionaire-nexus/check.mjs
import path from 'path';
import { loadDukascopy } from '../auto-lab-fx/engine.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
// [side, label time IST, ENTRY, SL]  (TP label se jaanchne ke liye TP1 bhi)
export const SIGNALS = [
  [-1, '2026-12-08T17:50', 3772.249, 3804.601, 3756.073],
  [1, '2026-12-08T20:00', 3785.170, 3751.925, 3801.792],
  [-1, '2026-12-09T00:15', 3768.129, 3801.354, 3751.516],
  [1, '2026-12-09T06:00', 3768.951, 3739.898, 3783.478],
  [-1, '2026-12-09T07:10', 3750.770, 3782.506, 3734.902],
  [1, '2026-12-09T08:50', 3768.859, 3732.371, 3787.103],
  [-1, '2026-12-09T10:50', 3765.296, 3800.494, 3747.698],
  [1, '2026-12-09T13:20', 3772.031, 3737.135, 3789.479],
  [-1, '2026-12-09T17:45', 3772.175, 3804.343, 3756.091],
  [1, '2026-12-09T19:50', 3784.082, 3752.058, 3800.095],
  [-1, '2026-12-09T21:55', 3784.519, 3820.792, 3766.382],
  [1, '2026-12-10T02:15', 3827.584, 3767.201, 3857.776],   // ENTRY label par chhupa tha: SL + TP1 se nikala
  [-1, '2026-12-10T06:35', 3805.146, 3866.283, 3774.578],
  [1, '2026-12-10T09:50', 3787.472, 3728.278, 3817.070],
  [-1, '2026-12-10T11:20', 3780.886, 3837.187, 3752.736],
  [1, '2026-12-10T16:40', 3780.987, 3734.748, 3804.107],
  [-1, '2026-12-10T20:35', 3750.371, 3808.170, 3721.472],
  [1, '2026-12-11T12:20', 3666.219, 3623.396, 3687.630],
  [-1, '2026-12-11T18:15', 3721.684, 3761.489, 3701.781],
];

const ist = t => new Date((t + 19800) * 1000).toISOString().slice(5, 16).replace('T', ' ');

export function run(m, { exitK = 4, scale = false, reverse = true } = {}) {
  const idx = t => { let lo = 0, hi = m.t.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (m.t[md] < t) lo = md + 1; else hi = md; } return lo; };
  const out = [];
  for (let q = 0; q < SIGNALS.length; q++) {
    const [s, tm, en, sl] = SIGNALS[q]; const R = Math.abs(en - sl);
    const t0 = Date.parse(tm + 'Z') / 1000 - 19800 + 300;              // signal candle band = entry
    const tRev = q + 1 < SIGNALS.length ? Date.parse(SIGNALS[q + 1][1] + 'Z') / 1000 - 19800 + 300 : Infinity;
    const j0 = idx(t0);
    if (m.t[j0] - t0 > 3600 || j0 >= m.t.length - 1) { out.push({ q, s, tm, R, open: true }); continue; }
    const e = s > 0 ? m.ao[j0] : m.o[j0];                               // asli fill: agle minute ka open (spread sahit)
    const shift = e - en;                                               // OANDA label vs Dukascopy farq
    let stop = sl + shift;
    const ks = scale ? [1, 2, 3, 4] : [exitK];
    const legs = ks.map(k => ({ tp: e + s * k * R / 2, pl: null, why: null }));
    let open = legs.length, maxFav = 0, last = j0;
    for (let j = j0; j < m.t.length && open; j++) {
      last = j;
      const xo = s > 0 ? m.o[j] : m.ao[j], xh = s > 0 ? m.h[j] : m.ah[j], xl = s > 0 ? m.l[j] : m.al[j];
      if (reverse && m.t[j] >= tRev) { for (const L of legs) if (L.pl === null) { L.pl = s * (xo - e); L.why = 'REV'; open--; } break; }
      if (s > 0 ? xl <= stop : xh >= stop) {
        const px = s > 0 ? Math.min(stop, xo) : Math.max(stop, xo);
        for (const L of legs) if (L.pl === null) { L.pl = s * (px - e); L.why = stop === sl + shift ? 'SL' : 'BE'; open--; }
        break;
      }
      maxFav = Math.max(maxFav, s > 0 ? (xh - e) / R : (e - xl) / R);
      legs.forEach((L, i) => {
        if (L.pl !== null) return;
        if (s > 0 ? xh >= L.tp : xl <= L.tp) { const px = s > 0 ? Math.max(L.tp, xo) : Math.min(L.tp, xo); L.pl = s * (px - e); L.why = 'TP' + ks[i]; open--; if (scale && i === 0) stop = e; }
      });
    }
    if (open) { out.push({ q, s, tm, R, open: true, maxFav, shift }); continue; }
    const pl = legs.reduce((a, L) => a + L.pl, 0) / legs.length;
    out.push({ q, s, tm, R: +R.toFixed(2), e: +e.toFixed(3), shift: +shift.toFixed(2), pl: +pl.toFixed(2), r: +(pl / R).toFixed(3), maxFav: +maxFav.toFixed(2), why: legs.map(L => L.why).join('/'), closed: ist(m.t[last]) });
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('check.mjs')) {
  const m = loadDukascopy(process.env.DK || path.join(HERE, '../../data/dukascopy'), [2026]).m1;
  console.log('data tak:', ist(m.t[m.t.length - 1]), 'IST');
  // label ka apna hisaab sahi? (TP1 = ENTRY ± R/2)
  for (const [s, tm, en, sl, tp1] of SIGNALS) { const d = Math.abs(en + s * Math.abs(en - sl) / 2 - tp1); if (d > 0.01) console.log('TP1 mismatch', tm, d.toFixed(3)); }
  const base = run(m, { exitK: 4, reverse: false });
  for (const r of base) console.log(r.open ? `${r.tm} ${r.s > 0 ? 'BUY ' : 'SELL'} R ${r.R.toFixed(2)} — abhi khula / data nahi` : `${r.tm.slice(5).replace('T', ' ')} ${r.s > 0 ? 'BUY ' : 'SELL'} E ${r.e} (label farq ${r.shift}) R ${r.R} | SL se pehle max ${r.maxFav}R | TP4-ya-SL: ${r.why} ${r.r}R`);
  const plans = [];
  for (const reverse of [false, true]) {
    for (const k of [1, 2, 3, 4]) plans.push([`TP${k} (${k * 0.5}R)${reverse ? ' + ulta signal par band' : ''}`, { exitK: k, reverse }]);
    plans.push([`¼ har TP + TP1 ke baad BE${reverse ? ' + ulta signal par band' : ''}`, { scale: true, reverse }]);
  }
  console.log('\nExit plan → trade, jeet, net R, net $ (0.01 lot)');
  for (const [name, o] of plans) {
    const tr = run(m, o).filter(x => !x.open);
    const R = tr.reduce((a, x) => a + x.r, 0), $ = tr.reduce((a, x) => a + x.pl, 0), w = tr.filter(x => x.pl > 0).length;
    console.log(`${name.padEnd(42)} ${tr.length} trade · jeet ${w} · net ${R.toFixed(2)} R · $${$.toFixed(0)}`);
  }
}
