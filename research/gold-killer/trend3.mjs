// SAMU GOLD KILLER v1.20 — 3 tarike ka backtest (owner, 15 Dec 2026: "tīnon ka backtest karo").
// Sawal: gold upar ja raha ho to SELL basket gehri hoti hai. Kya trend ke SAATH trade lena (B) ya trend me ULTI side rokna (C)
// abhi wale grid (A) se behtar hai?
//
// A = v1.20 asli niyam (samusignal vps-ea/SAMU GOLD KILLER v1.20.mq5, HandleSide / NetClose / Reducer / LossCap):
//   - START = 15 min window, 1 TP. Window me hi nayi basket (L1); level window ke baad bhi judte rehte.
//   - BUY STOP ask + $0.80 (sirf neeche trail, step $0.05), SELL STOP bid − $0.80 (sirf upar). Dono side alag.
//   - Agla level: pichhle sabse door trade se kam se kam gap = max($0.80, 0.3 × pichhle 5 band M1 ka range).
//   - Lot (PairLots): 0.01 0.01 0.02 0.02 0.03 ... (level k = 0.01 × ceil(k/2)), max 22 level.
//   - KulMode (15 min window): side TP nahi. BUY+SELL kul floating ≥ +$5 → sab band, START khatam.
//   - Reducer: side me 4+ trade → sabse naya + sabse ghata trade jod ≥ +$1 → dono band.
//   - Kul floating ≤ −$1,500 → sab band. Per-trade SL nahi. News filter simulate NAHI (purana calendar nahi).
// B = trend ke SAATH (owner ka idea; exit niyam Claude ka chuna hua):
//   - L1 wahi (trailing STOP dono side, sirf window me).
//   - Naya level sirf chaal ki disha me: BUY side ka agla BUY STOP = sabse upar wale BUY + gap (pyramid); SELL ulta.
//   - Lot har level 0.01 (badhta lot pyramid me khatarnak) — `bLot: 'ladder'` = A jaisa badhta lot (sirf jaanch).
//   - Palat ka niyam: side ka STOP-LOSS = aakhri entry se $1.60 (2 × gap) ulta; chhua → poori side band (loss).
//     Window me side band hui to nayi L1 lag sakti; window ke baad nahi. Kul +$5 / −$1,500 wahi. Reducer nahi.
// C = A + "trend rok": trend tez ho to ulti side me koi naya order nahi (L1 bhi nahi, level bhi nahi, pending hata).
//   - Trend naap (Claude ka chuna): pichhle 30 band M1 ki chaal (close − 30 bar pehle ka close) ≥ k × ATR(M15,14), k = 1.5.
//     Upar ki chaal → nayi SELL nahi; neeche → nayi BUY nahi. k 1.0 / 2.0 sirf padosi jaanch.
// START schedule (teeno ke liye same): har :00 / :30 UTC par, agar pichhla START poora band ho chuka. Sun + Fri 20:00 UTC ke baad nahi,
//   21:00–23:00 UTC nahi (rollover). Ek START = ek "session" (khulne se sab band hone tak).
// Units: 0.01 lot = $1 per $1 chaal (standard). Cent account (XAUUSDc) par yahi ank USC hain → −1,500 seema = 1,500 USC,
//   jabki account ~1,005 USC. Isliye "−$1,000 floating" wale session bhi gine (cent account ke liye account khatam jaisa).
// Bar ke andar: O-L-H-C / O-H-L-C raasta $0.10 ke kadam me (bade bar me bhi har level / TP / seema sahi kram me).
// Usage: node trend3.mjs              (Exness 10 Aug → 19 Nov 2026 + Dukascopy 2021 → 4 Dec 2026, own spread + $0.26)
//        node trend3.mjs --selftest   (banawati data par sirf code jaanch)
//        node trend3.mjs --cap        (extra: A ki kul hadd −1,500 / −1,000 / −500, spread $0.26)
import { loadM1, } from './sim.mjs';
import { loadDk, atr15 } from './shield.mjs';

export const DEF = {
  mode: 'A', D: 0.80, gapMin: 0.80, volGap: 0.3, step: 0.05, maxLv: 22, win: 15, kul: 5, lossCap: 1500,
  redFrom: 4, redMin: 1, bSL: 1.60, bLot: 'flat', tk: 1.5, tMin: 30, fixSp: 0, res: 0.10
};
const lotA = k => 0.01 * Math.ceil(k / 2);

export function run(M, cfg = {}) {
  const C = { ...DEF, ...cfg };
  const A = atr15(M);
  const val = (p, b, a) => p.d > 0 ? (b - p.e) * p.lot * 100 : (p.e - a) * p.lot * 100;
  const S = [{ d: 1, pos: [], pend: null }, { d: -1, pos: [], pend: null }];
  const flo = (b, a) => S[0].pos.reduce((x, p) => x + val(p, b, a), 0) + S[1].pos.reduce((x, p) => x + val(p, b, a), 0);
  let bal = 0, peak = 0, maxDD = 0;
  const ses = []; let cur = null;
  let blocks = 0;
  const closeAll = (b, a, why, t) => {
    const pl = flo(b, a); bal += pl; cur.pl += pl;
    for (const s of S) { s.pos = []; s.pend = null; }
    cur.end = t; cur.why = why; ses.push(cur); cur = null;
  };
  for (let i = 31; i < M.n; i++) {
    const t = M.t[i], sp = C.fixSp || M.s[i] || 0.26, o = M.o[i], h = M.h[i], l = M.l[i], c = M.c[i];
    // START?
    if (!cur) {
      const m = Math.floor(t / 60) % 1440, wd = new Date(t * 1000).getUTCDay();
      if (m % 30 === 0 && wd !== 0 && wd !== 6 && !(wd === 5 && m >= 1200) && !(m >= 1260 && m < 1380))
        cur = { t0: t, wEnd: t + C.win * 60, pl: 0, worst: 0, maxLv: 0, red: 0, fills: 0, why: '' };
      else continue;
    }
    const inWin = t < cur.wEnd;
    // gap (pichhle 5 band M1)
    let hi = -1e9, lo = 1e9; for (let j = i - 5; j < i; j++) { if (M.h[j] > hi) hi = M.h[j]; if (M.l[j] < lo) lo = M.l[j]; }
    const gap = C.volGap > 0 ? Math.max(C.gapMin, C.volGap * (hi - lo)) : C.gapMin;
    // C: trend rok (band bars se, lookahead nahi)
    let blockSide = 0;   // +1 = upar trend → SELL band ; −1 = neeche → BUY band
    if (C.mode === 'C' && A[i] > 0) { const mv = M.c[i - 1] - M.c[i - 1 - C.tMin]; if (mv >= C.tk * A[i]) blockSide = 1; else if (mv <= -C.tk * A[i]) blockSide = -1; }
    // bar ke andar raasta: bullish O→L→H→C, bearish O→H→L→C, har tukda res ($0.10) ke kadam me (fill / TP / seema ek-ek kadam par)
    const key = c >= o ? [o, l, h, c] : [o, h, l, c], path = [o];
    for (let z = 1; z < 4; z++) { const x0 = key[z - 1], x1 = key[z], k = Math.max(1, Math.ceil(Math.abs(x1 - x0) / C.res)); for (let u = 1; u <= k; u++) path.push(x0 + (x1 - x0) * u / k); }
    for (let q = 0; q < path.length && cur; q++) {
      const b = path[q], a = b + sp;
      // 1) pending fill
      for (const s of S) {
        if (!s.pend) continue;
        const px = s.d > 0 ? a : b, hit = s.d > 0 ? px >= s.pend.p : px <= s.pend.p;
        if (!hit) continue;
        const e = q === 0 ? px : s.pend.p;   // bar open par gap → bura bhaav
        s.pos.push({ d: s.d, e, lot: s.pend.lot, n: cur.fills++ }); s.pend = null;
        cur.maxLv = Math.max(cur.maxLv, s.pos.length);
      }
      // 2) B: side stop-loss (aakhri entry se bSL ulta)
      if (C.mode === 'B') for (const s of S) {
        if (!s.pos.length) continue;
        const last = s.pos[s.pos.length - 1].e, hit = s.d > 0 ? b <= last - C.bSL : a >= last + C.bSL;
        if (hit) { const bx = q === 0 ? b : last - C.bSL, ax = q === 0 ? a : last + C.bSL; const pl = s.pos.reduce((x, p) => x + val(p, bx, ax), 0); bal += pl; cur.pl += pl; s.pos = []; s.pend = null; cur.bStops = (cur.bStops || 0) + 1; }
      }
      // 3) kul floating: loss seema / +$5
      const f = flo(b, a); if (f < cur.worst) cur.worst = f;
      const eq = bal + f; if (eq > peak) peak = eq; if (peak - eq > maxDD) maxDD = peak - eq;
      if (C.lossCap && f <= -C.lossCap) { closeAll(b, a, 'LOSS', t); break; }
      if (S[0].pos.length + S[1].pos.length && f >= C.kul) { closeAll(b, a, 'KUL', t); break; }
      // 4) reducer (A, C)
      if (C.mode !== 'B' && C.redFrom >= 2) for (const s of S) {
        if (s.pos.length < C.redFrom) continue;
        let w = null, nw = null; for (const p of s.pos) { const v = val(p, b, a); if (!w || v < w.v) w = { p, v }; if (!nw || p.n > nw.p.n) nw = { p, v }; }
        if (w.p !== nw.p && w.v + nw.v >= C.redMin) { bal += w.v + nw.v; cur.pl += w.v + nw.v; s.pos = s.pos.filter(p => p !== w.p && p !== nw.p); cur.red++; }
      }
      // 5) session khatam? (window khatam + koi trade nahi)
      if (!inWin && !S[0].pos.length && !S[1].pos.length) { cur.end = t; cur.why = cur.fills ? 'FLAT' : 'NOFILL'; ses.push(cur); cur = null; for (const s of S) s.pend = null; break; }
      // 6) pending lagana / trail
      for (const s of S) {
        const n = s.pos.length;
        const blocked = (C.mode === 'C' && blockSide === s.d * -1);   // upar trend (+1) → SELL (d = −1) band
        if ((n === 0 && !inWin) || n >= C.maxLv || blocked) { if (blocked && s.pend) blocks++; s.pend = null; continue; }
        if (C.mode === 'B' && n > 0) {          // pyramid: sabse door (chaal ki disha) trade + gap par STOP, trail nahi
          const ext = s.d > 0 ? Math.max(...s.pos.map(p => p.e)) : Math.min(...s.pos.map(p => p.e));
          const lot = C.bLot === 'ladder' ? lotA(n + 1) : 0.01;
          s.pend = { p: ext + s.d * gap, lot };
          continue;
        }
        const lot = C.mode === 'B' ? 0.01 : lotA(n + 1);
        const want = s.d > 0 ? a + C.D : b - C.D;
        if (n > 0) {   // A / C: agla level pichhle sabse door se gap ulta
          const ext = s.d > 0 ? Math.min(...s.pos.map(p => p.e)) : Math.max(...s.pos.map(p => p.e));
          const ok = s.d > 0 ? want <= ext - gap + 1e-9 : want >= ext + gap - 1e-9;
          if (!s.pend) { if (ok) s.pend = { p: want, lot }; continue; }
          if (Math.abs(s.pend.lot - lot) > 1e-9) { s.pend = null; continue; }
          const better = s.d > 0 ? want <= s.pend.p - C.step + 1e-9 : want >= s.pend.p + C.step - 1e-9;
          if (better && ok) s.pend.p = want;
          continue;
        }
        if (!s.pend || Math.abs(s.pend.lot - lot) > 1e-9) { s.pend = { p: want, lot }; continue; }
        const better = s.d > 0 ? want <= s.pend.p - C.step + 1e-9 : want >= s.pend.p + C.step - 1e-9;
        if (better) s.pend.p = want;
      }
    }
  }
  if (cur) { const b = M.c[M.n - 1], a = b + (C.fixSp || M.s[M.n - 1] || 0.26); closeAll(b, a, 'DATA_END', M.t[M.n - 1]); }
  return { cfg: C, ses, bal, maxDD, blocks };
}

// Din ka mizaaj: efficiency ratio = |din ki kul chaal| ÷ (M15 close ke har kadam ki chaal ka jod). Upar 1/3 = TREND din, neeche 1/3 = RANGE din.
export function dayClass(M) {
  const D = new Map(); let pc = null, pb = -1;
  for (let i = 0; i < M.n; i++) {
    const day = Math.floor(M.t[i] / 86400), b = Math.floor(M.t[i] / 900);
    let d = D.get(day); if (!d) { d = { o: M.o[i], c: M.c[i], path: 0 }; D.set(day, d); }
    d.c = M.c[i];
    if (b !== pb) { if (pc !== null && pb >= 0 && Math.floor(pb * 900 / 86400) === day) d.path += Math.abs(M.c[i] - pc); pc = M.c[i]; pb = b; }
  }
  const er = [...D].filter(([, d]) => d.path > 0).map(([k, d]) => [k, Math.abs(d.c - d.o) / d.path]);
  const s = er.map(x => x[1]).sort((x, y) => x - y), lo = s[Math.floor(s.length / 3)], hi = s[Math.floor(2 * s.length / 3)];
  const cls = new Map(er.map(([k, v]) => [k, v >= hi ? 'trend' : v <= lo ? 'range' : 'mid']));
  return cls;
}

export function stats(r, cls) {
  const ses = r.ses, n = ses.length, traded = ses.filter(s => s.fills), w = traded.filter(s => s.pl > 0);
  const net = ses.reduce((x, s) => x + s.pl, 0);
  const worstS = ses.reduce((m, s) => Math.min(m, s.pl), 0), worstF = ses.reduce((m, s) => Math.min(m, s.worst), 0);
  const by = { trend: 0, range: 0, mid: 0 }, byN = { trend: 0, range: 0, mid: 0 };
  if (cls) for (const s of ses) { const k = cls.get(Math.floor(s.t0 / 86400)) || 'mid'; by[k] += s.pl; byN[k]++; }
  const q = (a, p) => { if (!a.length) return 0; const z = [...a].sort((x, y) => x - y); return z[Math.floor(p * (z.length - 1))]; };
  return {
    starts: n, traded: traded.length, winPct: +(100 * w.length / Math.max(1, traded.length)).toFixed(1),
    net: Math.round(net), perStart: +(net / Math.max(1, traded.length)).toFixed(2),
    loss1500: ses.filter(s => s.why === 'LOSS').length, float1000: ses.filter(s => s.worst <= -1000).length, float500: ses.filter(s => s.worst <= -500).length,
    worstSession: Math.round(worstS), worstFloat: Math.round(worstF), maxDD: Math.round(r.maxDD),
    p50min: Math.round(q(traded.map(s => (s.end - s.t0) / 60), 0.5)), p90min: Math.round(q(traded.map(s => (s.end - s.t0) / 60), 0.9)),
    maxLv: ses.reduce((m, s) => Math.max(m, s.maxLv), 0),
    trendDays: Math.round(by.trend), rangeDays: Math.round(by.range), midDays: Math.round(by.mid)
  };
}

export const VARIANTS = [
  ['A v1.20', { mode: 'A' }],
  ['B trend ke saath', { mode: 'B' }],
  ['C trend rok k1.5', { mode: 'C', tk: 1.5 }],
  ['B lot badhta', { mode: 'B', bLot: 'ladder' }],
  ['C k1.0', { mode: 'C', tk: 1.0 }],
  ['C k2.0', { mode: 'C', tk: 2.0 }]
];

function line(name, s) {
  return `${name.padEnd(18)} START ${String(s.traded).padStart(6)} | jeet ${String(s.winPct).padStart(5)}% | net ${String(s.net).padStart(8)} | /START ${String(s.perStart).padStart(6)} | −1500 ${String(s.loss1500).padStart(3)} | ≤−1000 ${String(s.float1000).padStart(3)} | ≤−500 ${String(s.float500).padStart(3)} | bura session ${String(s.worstSession).padStart(6)} | bura float ${String(s.worstFloat).padStart(6)} | DD ${String(s.maxDD).padStart(6)} | maxLv ${String(s.maxLv).padStart(2)} | min p50/p90 ${s.p50min}/${s.p90min} | TREND din ${s.trendDays} · RANGE din ${s.rangeDays} · beech ${s.midDays}`;
}

function synth() {   // 3 din: 1 seedha upar trend (pullback ke saath), 1 range, 1 seedha neeche
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 }; let p = 2000, t = Date.UTC(2026, 0, 5) / 1000;
  for (let d = 0; d < 3; d++) for (let k = 0; k < 1440; k++, t += 60) {
    const drift = d === 0 ? 0.12 : d === 2 ? -0.12 : 0, wave = 2.5 * Math.sin(k / 4);
    const o = p; p = p + drift + (wave - 2.5 * Math.sin((k - 1) / 4));
    M.t.push(t); M.o.push(o); M.c.push(p); M.h.push(Math.max(o, p) + 0.1); M.l.push(Math.min(o, p) - 0.1); M.s.push(0.2);
  }
  M.n = M.t.length; return M;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  if (process.argv.includes('--selftest')) {
    const M = synth(), cls = dayClass(M);
    const ok = (x, m) => { if (!x) { console.error('FAIL', m); process.exit(1); } console.log('ok', m); };
    const rA = run(M, { mode: 'A' }), rB = run(M, { mode: 'B' }), rC = run(M, { mode: 'C', tk: 0.3 });
    ok(rA.ses.length > 10 && rB.ses.length > 10 && rC.ses.length > 10, 'teeno me START chale');
    ok(rA.ses.every(s => s.maxLv <= 22), 'A max 22 level');
    ok(Math.max(...rA.ses.map(s => s.maxLv)) >= 8, 'A trend me gehri basket (8+ level)');
    ok(rB.ses.some(s => s.bStops > 0), 'B stop-loss chala');
    ok(rC.blocks > 0, 'C trend rok chali');
    console.log(line('A', stats(rA, cls))); console.log(line('B', stats(rB, cls))); console.log(line('C', stats(rC, cls)));
    process.exit(0);
  }
  if (process.argv.includes('--cap')) {   // extra jaanch: A ki kul loss hadd −1,500 / −1,000 / −500 (cent account ~1,005 USC)
    const V = [['A hadd 1500', { lossCap: 1500 }], ['A hadd 1000', { lossCap: 1000 }], ['A hadd 500', { lossCap: 500 }]], T = {};
    const ex = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cl = dayClass(ex);
    for (const [n, v] of V) { const s = stats(run(ex, v), cl); console.log(`EXNESS 101 din  ${n}: net ${s.net} | /START ${s.perStart} | hadd lagi ${s.loss1500} | DD ${s.maxDD}`); }
    for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
      const M = loadDk([y]), c = dayClass(M), row = [];
      for (const [n, v] of V) { const s = stats(run(M, { ...v, fixSp: 0.26 }), c); row.push(`${n}: ${s.net} (hadd ${s.loss1500}, DD ${s.maxDD})`);
        const t = T[n] || (T[n] = { starts: 0, net: 0, hadd: 0, worstYearDD: 0 }); t.starts += s.traded; t.net += s.net; t.hadd += s.loss1500; t.worstYearDD = Math.max(t.worstYearDD, s.maxDD); }
      console.log(`DUKASCOPY ${y} $0.26  ` + row.join(' | '));
    }
    for (const [n, t] of Object.entries(T)) console.log(`6 saal $0.26  ${n}: START ${t.starts} | net ${t.net} | hadd lagi ${t.hadd} | sabse bura saal DD ${t.worstYearDD}`);
    process.exit(0);
  }
  const sets = [];
  const ex = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
  sets.push(['EXNESS 10 Aug → 19 Nov 2026 (apna spread)', ex, 0]);
  for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) { const M = loadDk([y]); sets.push([`DUKASCOPY ${y} (apna spread)`, M, 0]); sets.push([`DUKASCOPY ${y} (spread $0.26)`, M, 0.26]); }
  const tot = {};
  for (const [name, M, fixSp] of sets) {
    const cls = dayClass(M);
    console.log(`\n== ${name} · ${M.n} bar · ${new Date(M.t[0] * 1000).toISOString().slice(0, 16)} → ${new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 16)}`);
    for (const [vn, v] of VARIANTS) {
      const s = stats(run(M, { ...v, fixSp }), cls); console.log(line(vn, s));
      if (name.startsWith('DUKASCOPY')) { const k = vn + (fixSp ? ' $0.26' : ' apna'); const T = tot[k] || (tot[k] = { traded: 0, wins: 0, net: 0, loss1500: 0, float1000: 0, float500: 0, worstFloat: 0, trendDays: 0, rangeDays: 0, midDays: 0, maxDD: 0 });
        T.traded += s.traded; T.wins += Math.round(s.traded * s.winPct / 100); T.net += s.net; T.loss1500 += s.loss1500; T.float1000 += s.float1000; T.float500 += s.float500;
        T.worstFloat = Math.min(T.worstFloat, s.worstFloat); T.trendDays += s.trendDays; T.rangeDays += s.rangeDays; T.midDays += s.midDays; T.maxDD = Math.max(T.maxDD, s.maxDD); }
    }
  }
  console.log('\n== DUKASCOPY 6 saal KUL (har saal alag, DD = sabse bura saal)');
  for (const [k, T] of Object.entries(tot)) console.log(`${k.padEnd(24)} START ${T.traded} | jeet ${(100 * T.wins / Math.max(1, T.traded)).toFixed(1)}% | net ${T.net} | /START ${(T.net / Math.max(1, T.traded)).toFixed(2)} | −1500 ${T.loss1500} | ≤−1000 ${T.float1000} | ≤−500 ${T.float500} | bura float ${T.worstFloat} | DD ${T.maxDD} | TREND din ${T.trendDays} · RANGE din ${T.rangeDays} · beech ${T.midDays}`);
}
