// Liquidity Sweep (QUANT PILOT) — 6 saal ka backtest (Dukascopy XAUUSD M1 2021–2026) + Exness milaan.
// Engine = index.html ka <script id="engine"> runSweep (app jaisa hi). Koi parameter yahan chuna NAHI jaata.
// Usage: node research/liquidity-sweep/bt6y.js   (OUT=results.json se JSON save)
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const ctx = { module: { exports: {} } }; vm.createContext(ctx); vm.runInContext(html.split('<script id="engine">')[1].split('</script>')[0], ctx);
const E = ctx.module.exports;
const st = JSON.parse(fs.readFileSync(path.join(root, 'strategies/liquidity-sweep-qp.json'), 'utf8'));
const YEARS = (process.env.YEARS || '2021,2022,2023,2024,2025,2026').split(',').map(Number);
const DK = path.join(root, 'data/dukascopy'), EXF = path.join(root, 'research/gold-killer/data/XAUUSDm_M1.csv.gz');
const POINT = st.point, EXNESS_PTS = 240; // Exness XAUUSDm median spread (pichhla test)

function loadDk(years) { // bid OHLC + spread (ask − bid close, points). Dukascopy me tick volume nahi.
  const a = { t: [], o: [], h: [], l: [], c: [], s: [] };
  for (const y of years) {
    const L = zlib.gunzipSync(fs.readFileSync(path.join(DK, `XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < L.length; i++) {
      const p = L[i].split('\t'); if (p.length < 9) continue; const t = +p[0];
      if (a.t.length && t <= a.t[a.t.length - 1]) continue;
      a.t.push(t); a.o.push(+p[1]); a.h.push(+p[2]); a.l.push(+p[3]); a.c.push(+p[4]); a.s.push(Math.round((+p[8] - +p[4]) / POINT));
    }
  }
  return { t: Float64Array.from(a.t), o: Float64Array.from(a.o), h: Float64Array.from(a.h), l: Float64Array.from(a.l), c: Float64Array.from(a.c), s: Float32Array.from(a.s) };
}
function loadEx() { // MT5 export: DATE TIME O H L C TICKVOL VOL SPREAD (server time = UTC)
  const L = zlib.gunzipSync(fs.readFileSync(EXF)).toString().split(/\r?\n/), a = { t: [], o: [], h: [], l: [], c: [], v: [], s: [] };
  for (let i = 1; i < L.length; i++) {
    const p = L[i].split('\t'); if (p.length < 9) continue; const d = p[0].split('.'), tm = p[1].split(':');
    a.t.push(Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1], +(tm[2] || 0)) / 1000);
    a.o.push(+p[2]); a.h.push(+p[3]); a.l.push(+p[4]); a.c.push(+p[5]); a.v.push(+p[6]); a.s.push(+p[8]);
  }
  return { t: Float64Array.from(a.t), o: Float64Array.from(a.o), h: Float64Array.from(a.h), l: Float64Array.from(a.l), c: Float64Array.from(a.c), v: Float64Array.from(a.v), s: Float32Array.from(a.s) };
}
const day = x => new Date(x * 1000).toISOString().slice(0, 10);
const sec = s => Date.UTC(...s.split('-').map((x, i) => i === 1 ? x - 1 : +x)) / 1000;

function one(ds, opt) {
  const r = E.run(ds, st, Object.assign({ balance: 10000 }, opt)), rep = E.report(r), s = rep.stats;
  const tr = r.baskets, win = tr.filter(b => b.pr > 0).length;
  const side = d => { const a = tr.filter(b => b.dir === d); return { n: a.length, pl: +a.reduce((x, b) => x + b.pr, 0).toFixed(0) }; };
  let streak = 0, ms = 0; for (const b of tr) { streak = b.pr > 0 ? 0 : streak + 1; ms = Math.max(ms, streak); }
  const exits = {}; for (const x of r.trades) { const k = x.r || '?'; exits[k] = exits[k] || { n: 0, pl: 0 }; exits[k].n++; exits[k].pl += x.pr || 0; }
  const veto = r.sweep.veto;
  return {
    trades: tr.length, net: +r.net.toFixed(2), pct: +r.netPct.toFixed(2), win: +(100 * win / Math.max(1, tr.length)).toFixed(1), pf: +r.pf.toFixed(2),
    ddPct: +r.maxDDPct.toFixed(2), dd: +r.maxDD.toFixed(2), loseStreak: ms, perDay: +r.sweep.tradesPerDay.toFixed(2), buy: side(1), sell: side(-1),
    months: rep.months.map(m => m.month + ' ' + m.pl.toFixed(0)).join(' | '),
    exits: Object.entries(exits).map(([k, v]) => k + ' ' + v.n + ' (' + v.pl.toFixed(0) + ')').join(', '),
    setups: r.sweep ? r.sweep.setups : undefined, veto
  };
}
const out = {}, log = (k, v) => { out[k] = v; console.log(k, JSON.stringify(v)); };

// ---- A. Exness milaan (pichhla 19 Nov test, tick volume ke saath / bina) ----
const ex = loadEx();
log('A_exness_range', { from: day(ex.t[0]), to: day(ex.t[ex.t.length - 1]), bars: ex.t.length });
log('A_exness_REAL_csv', one(ex, { preset: 'REAL' }));
log('A_exness_REAL_240', one(ex, { preset: 'REAL', spreadMode: 'fixed', fixedPts: EXNESS_PTS }));
const exNoV = Object.assign({}, ex); delete exNoV.v;
log('A_exness_REAL_240_noVolume', one(exNoV, { preset: 'REAL', spreadMode: 'fixed', fixedPts: EXNESS_PTS }));
log('A_exness_CONF6_240_noVolume', one(exNoV, { preset: 'REAL_CONF6', spreadMode: 'fixed', fixedPts: EXNESS_PTS }));

// ---- B. Dukascopy wahi khidki (10 Aug → 19 Nov 2026) ----
const dk26 = loadDk([2026]);
const w = { from: sec('2026-08-11'), to: sec('2026-11-19') };
log('B_dk_window_REAL_240', one(dk26, Object.assign({ preset: 'REAL', spreadMode: 'fixed', fixedPts: EXNESS_PTS }, w)));
log('B_dk_window_CONF6_240', one(dk26, Object.assign({ preset: 'REAL_CONF6', spreadMode: 'fixed', fixedPts: EXNESS_PTS }, w)));

// ---- C. har saal alag ($10k naya har saal), spread $0.24 fixed (Exness jaisa) ----
const SETS = [['REAL', 'fixed'], ['REAL_CONF6', 'fixed'], ['REAL_ALLDAY', 'fixed'], ['QP', 'fixed'], ['REAL', 'csv']];
const all = loadDk(YEARS);
for (const y of YEARS) {
  const f = sec(y + '-01-01'), t = sec((y + 1) + '-01-01');
  const px = []; for (let i = 0; i < all.t.length; i += 1440) if (all.t[i] >= f && all.t[i] < t) px.push(all.c[i]);
  log('C_' + y + '_price', { min: Math.round(Math.min(...px)), max: Math.round(Math.max(...px)) });
  for (const [p, m] of SETS) {
    const o = { preset: p, from: f, to: t }; if (m === 'fixed') Object.assign(o, { spreadMode: 'fixed', fixedPts: EXNESS_PTS });
    const r = one(all, o); delete r.months; log('C_' + y + '_' + p + '_' + m, r);
  }
}
// ---- D. lagaatar 6 saal (ek hi $10k account) ----
for (const p of ['REAL', 'REAL_CONF6']) log('D_6y_' + p + '_fixed', one(all, { preset: p, spreadMode: 'fixed', fixedPts: EXNESS_PTS }));

if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
