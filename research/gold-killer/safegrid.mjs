// SAFE GRID — GOLD KILLER v1.20 grid ko kam ghate wala banana (Ankush 15 Dec 2026: "grid se hi asli paisa banta hai,
// par dollar me ghata bahut jaata hai. Grid ki aisi strategy jisme thoda sahi chala sakein").
// Aadhar = trend3.mjs mode A (v1.20 asli niyam, wahi bar-ke-andar raasta). Isme suraksha ke niyam jode:
//   cap      kul floating ≤ −cap → sab band (USC / $; v1.20 = 1500)
//   capPct   cap = capPct × equity (START ke samay), cap ki jagah
//   maxLv    level ki seema (v1.20 = 22)
//   lot      'pair' 0.01 0.01 0.02 0.02 … (v1.20) · 'third' 0.01×3, 0.02×3 … · 'flat' sab 0.01
//   gapAtr   gap = max(gapMin, 0.3 × 5 min range, gapAtr × ATR(M15)) → tez bazaar me level door
//   gapGrow  gap × (1 + gapGrow × (n − 1)) → gehri level aur door
//   pauseH   hadd (cap) lagne ke baad itne ghante koi START nahi
//   dayLoss  din (IST) ka pakka ghata ≤ −dayLoss → us din aur START nahi
// Khata: bal0 = 1,005 USC (Ankush ka cent account). Equity ≤ 0 → "khata khatam" (ruin) gina, sab band, khata phir 1,005 se.
// Units: 0.01 lot = 1 USC per $1 chaal (cent account) = $1 standard.
// Usage: node safegrid.mjs --selftest | --why | --grid | --final
import os from 'node:os';
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { loadDk, atr15 } from './shield.mjs';
import { dayClass } from './trend3.mjs';

export const DEF = {
  D: 0.80, gapMin: 0.80, volGap: 0.3, step: 0.05, maxLv: 22, win: 15, kul: 5, cap: 1500, capPct: 0,
  redFrom: 4, redMin: 1, lot: 'pair', gapAtr: 0, gapGrow: 0, pauseH: 0, dayLoss: 0, fixSp: 0.26, res: 0.10, bal0: 1005
};
const LOT = { pair: k => 0.01 * Math.ceil(k / 2), third: k => 0.01 * Math.ceil(k / 3), flat: () => 0.01 };

export function run(M, cfg = {}) {
  const C = { ...DEF, ...cfg }, lotOf = LOT[C.lot];
  const A = atr15(M);
  const val = (p, b, a) => p.d > 0 ? (b - p.e) * p.lot * 100 : (p.e - a) * p.lot * 100;
  const S = [{ d: 1, pos: [], pend: null }, { d: -1, pos: [], pend: null }];
  const flo = (b, a) => S[0].pos.reduce((x, p) => x + val(p, b, a), 0) + S[1].pos.reduce((x, p) => x + val(p, b, a), 0);
  let bal = C.bal0, peak = C.bal0, maxDD = 0, maxDDp = 0, ruin = 0, net = 0, pauseTo = 0, dayKey = -1, dayPl = 0;
  const ses = []; let cur = null;
  const book = pl => { bal += pl; net += pl; cur.pl += pl; dayPl += pl; };
  const closeAll = (b, a, why, t) => {
    book(flo(b, a));
    for (const s of S) { s.pos = []; s.pend = null; }
    cur.end = t; cur.why = why; ses.push(cur); cur = null;
    if (why === 'CAP' && C.pauseH) pauseTo = t + C.pauseH * 3600;
  };
  for (let i = 31; i < M.n; i++) {
    const t = M.t[i], sp = C.fixSp || M.s[i] || 0.26, o = M.o[i], h = M.h[i], l = M.l[i], c = M.c[i];
    const dk = Math.floor((t + 19800) / 86400); if (dk !== dayKey) { dayKey = dk; dayPl = 0; }
    if (!cur) {
      const m = Math.floor(t / 60) % 1440, wd = new Date(t * 1000).getUTCDay();
      if (!(m % 30 === 0 && wd !== 0 && wd !== 6 && !(wd === 5 && m >= 1200) && !(m >= 1260 && m < 1380))) continue;
      if (t < pauseTo || (C.dayLoss && dayPl <= -C.dayLoss)) continue;
      cur = { t0: t, wEnd: t + C.win * 60, pl: 0, worst: 0, maxLv: 0, red: 0, fills: 0, why: '', p0: c,
        cap: C.capPct ? C.capPct * bal : C.cap, eq0: bal };
    }
    const inWin = t < cur.wEnd;
    let hi = -1e9, lo = 1e9; for (let j = i - 5; j < i; j++) { if (M.h[j] > hi) hi = M.h[j]; if (M.l[j] < lo) lo = M.l[j]; }
    const gap0 = Math.max(C.gapMin, C.volGap * (hi - lo), C.gapAtr * (A[i] || 0));
    const key = c >= o ? [o, l, h, c] : [o, h, l, c], path = [o];
    for (let z = 1; z < 4; z++) { const x0 = key[z - 1], x1 = key[z], k = Math.max(1, Math.ceil(Math.abs(x1 - x0) / C.res)); for (let u = 1; u <= k; u++) path.push(x0 + (x1 - x0) * u / k); }
    for (let q = 0; q < path.length && cur; q++) {
      const b = path[q], a = b + sp;
      for (const s of S) {
        if (!s.pend) continue;
        const px = s.d > 0 ? a : b, hit = s.d > 0 ? px >= s.pend.p : px <= s.pend.p;
        if (!hit) continue;
        const e = q === 0 ? px : s.pend.p;
        s.pos.push({ d: s.d, e, lot: s.pend.lot, n: cur.fills++ }); s.pend = null;
        if (s.pos.length > cur.maxLv) { cur.maxLv = s.pos.length; cur.side = s.d; }
      }
      const f = flo(b, a); if (f < cur.worst) { cur.worst = f; cur.pW = b; }
      const eq = bal + f; if (eq > peak) peak = eq;
      if (peak - eq > maxDD) maxDD = peak - eq; if ((peak - eq) / peak > maxDDp) maxDDp = (peak - eq) / peak;
      if (eq <= 0) { closeAll(b, a, 'RUIN', t); ruin++; bal = C.bal0; peak = C.bal0; break; }   // khata khatam → phir 1,005 se
      if (cur.cap && f <= -cur.cap) { closeAll(b, a, 'CAP', t); break; }
      if (S[0].pos.length + S[1].pos.length && f >= C.kul) { closeAll(b, a, 'KUL', t); break; }
      if (C.redFrom >= 2) for (const s of S) {
        if (s.pos.length < C.redFrom) continue;
        let w = null, nw = null; for (const p of s.pos) { const v = val(p, b, a); if (!w || v < w.v) w = { p, v }; if (!nw || p.n > nw.p.n) nw = { p, v }; }
        if (w.p !== nw.p && w.v + nw.v >= C.redMin) { book(w.v + nw.v); s.pos = s.pos.filter(p => p !== w.p && p !== nw.p); cur.red++; }
      }
      if (!inWin && !S[0].pos.length && !S[1].pos.length) { cur.end = t; cur.why = cur.fills ? 'FLAT' : 'NOFILL'; ses.push(cur); cur = null; for (const s of S) s.pend = null; break; }
      for (const s of S) {
        const n = s.pos.length;
        if ((n === 0 && !inWin) || n >= C.maxLv) { s.pend = null; continue; }
        const lot = lotOf(n + 1), gap = gap0 * (1 + C.gapGrow * Math.max(0, n - 1));
        const want = s.d > 0 ? a + C.D : b - C.D;
        if (n > 0) {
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
  if (cur) { const b = M.c[M.n - 1]; closeAll(b, b + C.fixSp, 'DATA_END', M.t[M.n - 1]); }
  return { cfg: C, ses, net, bal, maxDD, maxDDp, ruin };
}

export function sum(r) {
  const ses = r.ses, tr = ses.filter(s => s.fills), byY = {};
  for (const s of ses) { const y = new Date(s.t0 * 1000).getUTCFullYear(); byY[y] = (byY[y] || 0) + s.pl; }
  return {
    starts: tr.length, win: +(100 * tr.filter(s => s.pl > 0).length / Math.max(1, tr.length)).toFixed(1),
    net: Math.round(r.net), cap: ses.filter(s => s.why === 'CAP').length, ruin: r.ruin,
    worst: Math.round(ses.reduce((m, s) => Math.min(m, s.pl), 0)), dd: Math.round(r.maxDD), ddp: Math.round(100 * r.maxDDp),
    years: Object.fromEntries(Object.entries(byY).map(([y, v]) => [y, Math.round(v)])), minusY: Object.values(byY).filter(v => v < 0).length
  };
}

// ---- grid: suraksha ke niyamon ke combo ----
export function gridSets() {
  const out = [['v1.20 (abhi)', {}]];
  for (const cap of [300, 500, 700]) for (const maxLv of [8, 10, 12, 22]) for (const lot of ['pair', 'third', 'flat']) for (const gapAtr of [0, 0.5, 1])
    out.push([`cap${cap} L${maxLv} ${lot} atr${gapAtr}`, { cap, maxLv, lot, gapAtr }]);
  return out;
}

const IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
if (!isMainThread) {
  const { years, list } = workerData, M = loadDk(years);
  for (const [name, cfg] of list) parentPort.postMessage([name, sum(run(M, cfg))]);
}

export function par(years, list) {   // years ek hi run (lagataar), list baant kar 4 core par
  const k = Math.max(1, Math.min(os.cpus().length, list.length)), parts = Array.from({ length: k }, () => []);
  list.forEach((x, i) => parts[i % k].push(x));
  return Promise.all(parts.map(p => new Promise((res, rej) => {
    const out = []; const w = new Worker(new URL(import.meta.url), { workerData: { years, list: p } });
    w.on('message', m => out.push(m)); w.on('error', rej); w.on('exit', () => res(out));
  }))).then(a => Object.fromEntries(a.flat()));
}

function synth() {   // 3 din: upar trend, range, neeche trend
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 }; let p = 2000, t = Date.UTC(2026, 0, 5) / 1000;
  for (let d = 0; d < 3; d++) for (let k = 0; k < 1440; k++, t += 60) {
    const drift = d === 0 ? 0.12 : d === 2 ? -0.12 : 0, wave = 2.5 * Math.sin(k / 4);
    const o = p; p = p + drift + (wave - 2.5 * Math.sin((k - 1) / 4));
    M.t.push(t); M.o.push(o); M.c.push(p); M.h.push(Math.max(o, p) + 0.1); M.l.push(Math.min(o, p) - 0.1); M.s.push(0.2);
  }
  M.n = M.t.length; return M;
}

const arg = process.argv[2];
if (isMainThread && import.meta.url === 'file://' + process.argv[1]) {
  if (arg === '--selftest') {
    const ok = (x, m) => { if (!x) { console.error('FAIL', m); process.exit(1); } console.log('ok', m); };
    const M = synth();
    const a = run(M, { cap: 1500, bal0: 1e7 }), b = run(M, { cap: 100, bal0: 1e7 }), c = run(M, { maxLv: 6, bal0: 1e7 }), d = run(M, { lot: 'flat', bal0: 1e7 });
    ok(a.ses.length > 10, 'START chale');
    ok(b.ses.some(s => s.why === 'CAP') && b.ses.every(s => s.pl >= -100 - 40), 'cap 100 lagi aur session ka ghata ~100 tak');
    ok(c.ses.every(s => s.maxLv <= 6), 'maxLv 6');
    ok(d.ses.every(s => s.maxLv <= 22), 'flat lot chala');
    const r = run(M, { cap: 0, bal0: 50 }); ok(r.ruin >= 1, 'chhota khata khatam gina');
    const p = run(M, { cap: 100, pauseH: 24, bal0: 1e7 }); ok(p.ses.length < b.ses.length, 'cap ke baad 24 ghante ruka');
    // v1.20 milaan: trend3.mjs A (2021, $0.26) net 1961 — yahan bal0 bada (ruin nahi) to wahi aana chahiye
    if (fs.existsSync(new URL('../../data/dukascopy/XAUUSD_M1_2021.csv.gz', import.meta.url))) {
      const s = sum(run(loadDk([2021]), { bal0: 1e9 })); ok(s.net === 1961, `2021 v1.20 = trend3 A (net ${s.net})`);
    }
    process.exit(0);
  }
  if (arg === '--why') {   // bade ghate kahan se: v1.20, 6 saal lagataar, $0.26
    const M = loadDk([...IS, ...OOS]), cls = dayClass(M), r = run(M, { bal0: 1e9 }), S = r.ses.filter(s => s.fills);
    const big = S.filter(s => s.why === 'CAP'), deep = S.filter(s => s.worst <= -300);
    const hist = (a, f) => { const m = {}; for (const s of a) { const k = f(s); m[k] = (m[k] || 0) + 1; } return m; };
    console.log(`START ${S.length} | net ${Math.round(r.net)} | −1500 hadd ${big.length} (kul ${Math.round(big.reduce((x, s) => x + s.pl, 0))})`);
    console.log(`bina hadd wale START ka jod: ${Math.round(S.filter(s => s.why !== 'CAP').reduce((x, s) => x + s.pl, 0))}`);
    for (const L of [300, 500, 700, 1000]) { const g = S.filter(s => s.worst <= -L); const back = g.filter(s => s.pl > 0);
      console.log(`float ≤ −${L}: ${g.length} START · ${back.length} wapas plus aaye (unka jod +${Math.round(back.reduce((x, s) => x + s.pl, 0))}) · ${g.length - back.length} minus me band (${Math.round(g.filter(s => s.pl <= 0).reduce((x, s) => x + s.pl, 0))})`); }
    console.log('hadd wale: level', JSON.stringify(hist(big, s => s.maxLv)));
    console.log('hadd wale: chaal START se sabse bure bhaav tak ($)', JSON.stringify(hist(big, s => 10 * Math.floor(Math.abs(s.pW - s.p0) / 10))));
    console.log('hadd wale: minute START se', JSON.stringify(hist(big, s => { const m = (s.end - s.t0) / 60; return m < 60 ? '<1h' : m < 240 ? '1-4h' : m < 1440 ? '4-24h' : '>1d'; })));
    console.log('hadd wale: din', JSON.stringify(hist(big, s => cls.get(Math.floor(s.t0 / 86400)) || 'mid')));
    console.log('hadd wale: IST ghanta', JSON.stringify(hist(big, s => Math.floor(((s.t0 + 19800) % 86400) / 3600))));
    console.log('hadd wale: saal', JSON.stringify(hist(big, s => new Date(s.t0 * 1000).getUTCFullYear())));
    console.log('hadd wale: side', JSON.stringify(hist(big, s => s.side > 0 ? 'BUY' : 'SELL')));
    console.log('float ≤ −300 wale: level', JSON.stringify(hist(deep, s => s.maxLv)));
    const lv = {}; for (const s of S) { const k = s.maxLv; (lv[k] || (lv[k] = { n: 0, pl: 0 })); lv[k].n++; lv[k].pl += s.pl; }
    console.log('level tak gaye START: n / jod', Object.entries(lv).map(([k, v]) => `L${k} ${v.n}/${Math.round(v.pl)}`).join(' '));
    process.exit(0);
  }
  if (arg === '--grid') {   // IS 2021–23 par chuno, OOS 2024–26 par jaancho (dono alag, khata 1,005 se)
    const list = gridSets(); const t0 = Date.now();
    const is = await par(IS, list); const oos = await par(OOS, list);
    const rows = list.map(([n]) => ({ n, is: is[n], oos: oos[n] }));
    fs.writeFileSync(new URL('./safegrid-results.json', import.meta.url), JSON.stringify(rows));
    const f = r => `${r.n.padEnd(28)} IS net ${String(r.is.net).padStart(6)} ruin ${r.is.ruin} DD ${r.is.ddp}% cap ${r.is.cap} | OOS net ${String(r.oos.net).padStart(6)} ruin ${r.oos.ruin} DD ${r.oos.ddp}% cap ${r.oos.cap} | bura ${Math.min(r.is.worst, r.oos.worst)}`;
    console.log(f(rows[0]));
    const safeIS = rows.filter(r => r.is.ruin === 0 && r.is.ddp <= 60).sort((a, b) => b.is.net - a.is.net);
    console.log(`\nIS me ruin 0 + DD ≤ 60%: ${safeIS.length}/${rows.length}. IS net ke kram me top 15:`);
    for (const r of safeIS.slice(0, 15)) console.log(f(r));
    console.log(`\nIS + OOS dono: ruin 0 + net > 0: ${rows.filter(r => r.is.ruin === 0 && r.oos.ruin === 0 && r.is.net > 0 && r.oos.net > 0).length}/${rows.length}`);
    console.log(`(${Math.round((Date.now() - t0) / 1000)} s)`);
    process.exit(0);
  }
  if (arg === '--final') {   // padosi + mehenga spread; 2021 → 2026 LAGATAAR, khata 1,005 USC se (asli haalat)
    const list = [['v1.20 (abhi)', {}]];
    for (const cap of [150, 200, 250]) for (const maxLv of [9, 10, 11]) for (const dayLoss of [0, 300]) list.push([`cap${cap} L${maxLv} din${dayLoss}`, { cap, maxLv, dayLoss }]);
    const L2 = list.map(([n, c]) => [n + ' $0.35', { ...c, fixSp: 0.35 }]);
    const R = await par([...IS, ...OOS], [...list, ...L2]);
    const rows = [...list, ...L2].map(([n]) => ({ n, ...R[n] }));
    fs.writeFileSync(new URL('./safegrid-final-results.json', import.meta.url), JSON.stringify(rows));
    for (const r of rows) console.log(`${r.n.padEnd(24)} net ${String(r.net).padStart(7)} | khata khatam ${r.ruin} | DD ${String(r.dd).padStart(5)} (${r.ddp}%) | hadd ${String(r.cap).padStart(3)} | bura START ${r.worst} | jeet ${r.win}% | minus saal ${r.minusY} ${JSON.stringify(r.years)}`);
    process.exit(0);
  }
  if (arg === '--grid2') {   // daur 2: achhe aadhar + ruk jao / din ki hadd / % hadd; aur bada khata (bal0 1e9) par asli DD = kitna khata chahiye
    const base = [['cap300 L10 pair', { cap: 300, maxLv: 10 }], ['cap300 L9 pair', { cap: 300, maxLv: 9 }], ['cap500 L10 pair atr0.5', { cap: 500, maxLv: 10, gapAtr: 0.5 }],
      ['cap300 L12 third atr0.5', { cap: 300, maxLv: 12, lot: 'third', gapAtr: 0.5 }], ['cap200 L10 pair', { cap: 200, maxLv: 10 }]];
    const list = [['v1.20 (abhi)', {}]];
    for (const [bn, b] of base) for (const pauseH of [0, 24, 72]) for (const dayLoss of [0, 300]) list.push([`${bn} ruk${pauseH} din${dayLoss}`, { ...b, pauseH, dayLoss }]);
    for (const capPct of [0.2, 0.3]) for (const pauseH of [0, 24]) list.push([`cap${capPct * 100}% L10 pair ruk${pauseH}`, { cap: 0, capPct, maxLv: 10, pauseH }]);
    const big = list.map(([n, c]) => [n + ' |BIG', { ...c, bal0: 1e9, capPct: 0, ...(c.capPct ? { cap: 300 } : {}) }]);
    const is = await par(IS, list), oos = await par(OOS, list), all = await par([...IS, ...OOS], big);
    const rows = list.map(([n]) => ({ n, is: is[n], oos: oos[n], all: all[n + ' |BIG'] }));
    fs.writeFileSync(new URL('./safegrid2-results.json', import.meta.url), JSON.stringify(rows));
    for (const r of rows) console.log(`${r.n.padEnd(34)} IS ${String(r.is.net).padStart(6)} ruin ${r.is.ruin} cap ${String(r.is.cap).padStart(3)} | OOS ${String(r.oos.net).padStart(6)} ruin ${r.oos.ruin} cap ${String(r.oos.cap).padStart(3)} | 6 saal (bada khata) net ${String(r.all.net).padStart(6)} DD ${String(r.all.dd).padStart(6)} cap ${r.all.cap} minus saal ${r.all.minusY} ${JSON.stringify(r.all.years)}`);
    process.exit(0);
  }
}
