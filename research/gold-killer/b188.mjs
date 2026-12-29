// Lab test 21 (Idea Bank 29 Dec 2026 17:13): B188 TD REI (DeMark Range Expansion Index) "zone-duration" — basket ke BEECH ka freeze.
// Sawaal: jab H4 par REI lagaatar 6+ band bar se -60 ke neeche ho (girawat "taakat" me, DeMark: lamba oversold = kamzori nahi, taakat)
// to BUY basket ka L5+ (naya level + deep bounce) rokna — aur ulta SELL ke liye (+60 ke upar 6+ bar) — kya hard / DD ghatata hai,
// aur kya ye utne hi freeze-samay ke RANDOM (samay-khiska) mask se behtar hai?
// Niyam TEST SE PEHLE tay (IDEAS B188 + PLAN-STATUS "Agla kadam" 29 Dec 11:13; data dekhe bina, koi optimize nahi, ek hi set):
//  REI (N 8) har band TF bar j par (UTC TF bar, M1 se):
//    diff_j = (H_j - H_j-2) + (L_j - L_j-2);  den_j = |H_j - H_j-2| + |L_j - L_j-2|
//    shart_j = [(H_j >= L_j-5 || H_j >= L_j-6) && (L_j <= H_j-5 || L_j <= H_j-6)]  YA  [(H_j-2 >= C_j-7 || H_j-2 >= C_j-8) && (L_j-2 <= C_j-7 || L_j-2 <= C_j-8)]
//    REI_j = 100 x sum_{8 bar} (shart ? diff : 0) / sum_{8 bar} den   (DeMark ki "overlap" shart ka aam roop)
//  Zone: up_j = lagaatar kitne band bar REI > +60; dn_j = REI < -60. M1 bar i par sirf PICHHLA BAND TF bar dekha jaata (lookahead nahi).
//  Freeze: BUY side (d +1) ka level >= 5 ho aur dn >= 6 -> BUY ka naya level / deep nahi; SELL (d -1) aur up >= 6 -> SELL ka. TP / hard / NET same.
//  Mukhya = H4. H1 = doosri jaanch (same niyam). D1 (B165, test 19 / 20) ke upar bhi: D1 + REI-H4.
//  RANDOM control (B104, count-matched): wahi H4 zone mask (dono side) TF-bar index par gol-ghuma ke khiskao (offset = K/4 .. 3K/4, 5 seed 1881..1885; rng 20 baar garam — pehle run me seed paas-paas hone se offset same aaya tha, wo galti theek)
//   -> freeze ka kul samay + jhund same, sirf samay REI se juda nahi.
//  PASS (B188 ⭐⭐⭐, v1.13 ke khilaaf REI-H4): Exness (max DD < AUR net >=) + 6 saal apna (sabse bura saal-DD < AUR kul net >=)
//   + 6 saal $0.26 (saal-DD < AUR net >=) + random: apne spread me REI-H4 kul net > random ausat AUR saal-DD <= random median.
//  D1 ke upar jodne layak = D1 + REI-H4 vs D1 par wahi teen shart. ⭐⭐⭐⭐ = ⭐⭐⭐ + Exness WF-1 / WF-2 dono (net >=, DD <=) + 2021-23 / 2024-26 dono aadhe net >= (apna).
//  NAAP (sirf v1.13 baskets): L5 bharne ke samay (t5) khilaaf-zone chalu tha ya nahi -> L8+ % / hard+blown % / TP % / ausat P/L.
//  DISHA naap: zone shuru (count pehli baar 6) ke baad agle 4 TF bar me usi disha chaal % vs saare TF bar ka 4-bar same-disha base rate.
//  B191 fold-rate column: har UTC quarter me variant ki basket P/L ka jod > v1.13 ka jod? (barabar chhodo) -> jeete quarter % (sirf report).
// Usage: node b188.mjs  (~5-8 min)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const N = 8, Z = 60, DUR = 6;

export function rei(M, tf) {
  const key = '_rei' + tf; if (M[key]) return M[key];
  const H = [], L = [], C = [], B = [], first = []; let cur = -1;
  for (let i = 0; i < M.n; i++) { const b = Math.floor(M.t[i] / tf);
    if (b !== cur) { B.push(b); H.push(M.h[i]); L.push(M.l[i]); C.push(M.c[i]); first.push(i); cur = b; }
    else { const k = H.length - 1; if (M.h[i] > H[k]) H[k] = M.h[i]; if (M.l[i] < L[k]) L[k] = M.l[i]; C[k] = M.c[i]; } }
  const K = H.length, R = new Float64Array(K).fill(NaN), up = new Int32Array(K), dn = new Int32Array(K), num = new Float64Array(K), den = new Float64Array(K);
  for (let j = 8; j < K; j++) {
    const s1 = (H[j] >= L[j - 5] || H[j] >= L[j - 6]) && (L[j] <= H[j - 5] || L[j] <= H[j - 6]);
    const s2 = (H[j - 2] >= C[j - 7] || H[j - 2] >= C[j - 8]) && (L[j - 2] <= C[j - 7] || L[j - 2] <= C[j - 8]);
    num[j] = (s1 || s2) ? (H[j] - H[j - 2]) + (L[j] - L[j - 2]) : 0; den[j] = Math.abs(H[j] - H[j - 2]) + Math.abs(L[j] - L[j - 2]);
  }
  for (let j = 8 + N - 1; j < K; j++) { let a = 0, d = 0; for (let k = 0; k < N; k++) { a += num[j - k]; d += den[j - k]; }
    R[j] = d > 0 ? 100 * a / d : 0; up[j] = R[j] > Z ? (up[j - 1] || 0) + 1 : 0; dn[j] = R[j] < -Z ? (dn[j - 1] || 0) + 1 : 0; }
  const tfIdx = new Int32Array(M.n); { let j = 0; for (let i = 0; i < M.n; i++) { while (j + 1 < K && first[j + 1] <= i) j++; tfIdx[i] = j; } }
  return (M[key] = { K, R, up, dn, C, tfIdx });
}
// mask arrays per TF bar (band bar j ke baad lagta): bBuy[j] = dn >= DUR, bSell[j] = up >= DUR; off = random khiskaav
function masks(X, off = 0) { const bBuy = new Uint8Array(X.K), bSell = new Uint8Array(X.K);
  for (let j = 0; j < X.K; j++) { const s = off ? (j + off) % X.K : j; bBuy[j] = X.dn[s] >= DUR ? 1 : 0; bSell[j] = X.up[s] >= DUR ? 1 : 0; } return { bBuy, bSell }; }
const gateOf = (X, mk) => ({ from: 5, block: (d, i) => { const j = X.tfIdx[i] - 1; if (j < 0) return false; return d > 0 ? mk.bBuy[j] === 1 : mk.bSell[j] === 1; } });

const D1 = { dm: { dmax: 0.15, eps: 0.015, cut: 0.7, mode: 'now', waitD: 7 } };
const SEEDS = [1881, 1882, 1883, 1884, 1885];
function configs(M) {
  const X4 = rei(M, 14400), X1 = rei(M, 3600), g4 = gateOf(X4, masks(X4)), g1 = gateOf(X1, masks(X1));
  const V = [['v1.13 baseline', {}], ['REI-H4', { mf: g4 }], ['REI-H1', { mf: g1 }], ['D1 (B165)', D1], ['D1 + REI-H4', { ...D1, mf: g4 }]];
  for (const s of SEEDS) { const r = rng(s); for (let w = 0; w < 20; w++) r(); const off = Math.floor(X4.K / 4 + r() * X4.K / 2); V.push([`RAND s${s}`, { mf: gateOf(X4, masks(X4, off)) }]); }
  return V;
}
const pick = f => ({ net: f.net, maxDD: f.maxDD, hard: f.hard, blown: f.blown, maxLv: f.maxLv, worstBasket: f.worstBasket, baskets: f.baskets, mfOnPct: f.mfOnPct, mfCancel: f.mfCancel });
const qKey = t => { const d = new Date(t * 1000); return d.getUTCFullYear() + 'Q' + (1 + Math.floor(d.getUTCMonth() / 3)); };
const qSums = bks => { const m = new Map(); for (const b of bks) m.set(qKey(b.t), (m.get(qKey(b.t)) || 0) + b.pl); return m; };
function foldRate(base, v) { const A = qSums(base), B = qSums(v), ks = new Set([...A.keys(), ...B.keys()]); let w = 0, n = 0;
  for (const k of ks) { const a = A.get(k) || 0, b = B.get(k) || 0; if (Math.abs(a - b) < 0.5) continue; n++; if (b > a) w++; } return { won: w, of: n }; }

// NAAP: L5 par khilaaf zone
function l5Naap(M, bks) { const X = rei(M, 14400), mk = masks(X), out = { zone: [], free: [] };
  const idxAt = t => { let lo = 0, hi = M.n - 1, r = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (M.t[m] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
  for (const b of bks) { if (!b.t5) continue; const j = X.tfIdx[idxAt(b.t5)] - 1; const z = j >= 0 && (b.d > 0 ? mk.bBuy[j] : mk.bSell[j]); (z ? out.zone : out.free).push(b); }
  return out; }
const summ = a => ({ n: a.length, L8pct: a.length ? +(100 * a.filter(b => b.lv >= 8).length / a.length).toFixed(1) : null, hardPct: a.length ? +(100 * a.filter(b => b.why === 'HARD' || b.why === 'BLOWN').length / a.length).toFixed(1) : null,
  tpPct: a.length ? +(100 * a.filter(b => b.why === 'TP' || b.why === 'DEEP_TP').length / a.length).toFixed(1) : null, avgPL: a.length ? Math.round(a.reduce((x, b) => x + b.pl, 0) / a.length) : null });
// DISHA naap
function dishaNaap(M) { const X = rei(M, 14400), ev = { n: 0, cont: 0 }, base = { n: 0, up: 0 };
  for (let j = 20; j + 4 < X.K; j++) { const mv = X.C[j + 4] - X.C[j]; if (mv !== 0) { base.n++; if (mv > 0) base.up++; }
    for (const [cnt, dir] of [[X.up, 1], [X.dn, -1]]) if (cnt[j] === DUR) { ev.n++; if (mv * dir > 0) ev.cont++; ev[dir > 0 ? 'nu' : 'nd'] = (ev[dir > 0 ? 'nu' : 'nd'] || 0) + 1; ev[dir > 0 ? 'cu' : 'cd'] = (ev[dir > 0 ? 'cu' : 'cd'] || 0) + (mv * dir > 0 ? 1 : 0); } }
  return { events: ev.n, upEv: ev.nu || 0, upCont: ev.cu || 0, dnEv: ev.nd || 0, dnCont: ev.cd || 0, baseUpPct: +(100 * base.up / Math.max(1, base.n)).toFixed(1), barsK: X.K }; }

if (import.meta.url === 'file://' + process.argv[1]) {
  const t0 = Date.now();
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  console.log('EX disha', JSON.stringify(dishaNaap(E)));
  const VE = configs(E); let baseAll = null;
  for (const [name, v] of VE) { const r = runShield(E, v), a = fmt(runShield(E, v, 0, cut)), b = fmt(runShield(E, v, cut, E.n)); if (!baseAll) baseAll = r;
    console.log('EX', name.padEnd(16), JSON.stringify(pick(fmt(r))), '| WF-1', a.net, a.maxDD, '| WF-2', b.net, b.maxDD, '| foldQ', JSON.stringify(foldRate(baseAll.baskets, r.baskets)));
    if (name === 'v1.13 baseline') { const z = l5Naap(E, r.baskets); console.log('EX L5 naap', 'zone', JSON.stringify(summ(z.zone)), '| bina', JSON.stringify(summ(z.free))); } }

  const ys = [2021, 2022, 2023, 2024, 2025, 2026], tot = {}, pool = { zone: [], free: [] }, dis = [], bk = {};
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars', iso(K.t[0]), '->', iso(K.t[K.n - 1]), `(${Math.round((Date.now() - t0) / 1000)}s)`);
    const d = dishaNaap(K); dis.push(d); console.log('  disha', JSON.stringify(d));
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) {
      const V = configs(KK);
      for (const [name, v] of V) {
        const r = runShield(KK, v), f = fmt(r), key = sp + '|' + name;
        const T = tot[key] = tot[key] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, h1: 0, h2: 0, yrs: {} };
        T.net += f.net; T.worstYearDD = Math.max(T.worstYearDD, f.maxDD); T.hard += f.hard; T.blown += f.blown; T.maxLv = Math.max(T.maxLv, f.maxLv);
        if (y <= 2023) T.h1 += f.net; else T.h2 += f.net; T.yrs[y] = f.net;
        (bk[key] = bk[key] || []).push(...r.baskets);
        if (sp === 'own' && name === 'v1.13 baseline') { const z = l5Naap(KK, r.baskets); pool.zone.push(...z.zone); pool.free.push(...z.free); }
        if (!name.startsWith('RAND')) console.log(' ', sp.padEnd(5), name.padEnd(16), JSON.stringify(pick(f)));
      }
    }
  }
  console.log('=== 6 SAAL KUL ===');
  for (const [k, T] of Object.entries(tot)) { const sp = k.split('|')[0]; console.log(k.padEnd(26), JSON.stringify(T), '| foldQ', JSON.stringify(foldRate(bk[sp + '|v1.13 baseline'], bk[k]))); }
  for (const sp of ['own', '0.26']) { const R = SEEDS.map(s => tot[`${sp}|RAND s${s}`]), nets = R.map(x => x.net), dds = R.map(x => x.worstYearDD).sort((a, b) => a - b);
    console.log('RANDOM', sp, 'net ausat', Math.round(nets.reduce((a, b) => a + b, 0) / nets.length), 'saal-DD median', dds[Math.floor((dds.length - 1) / 2)], 'nets', JSON.stringify(nets)); }
  console.log('6 SAAL L5 naap (apna, v1.13): zone', JSON.stringify(summ(pool.zone)), '| bina', JSON.stringify(summ(pool.free)));
  const S = dis.reduce((a, d) => ({ upEv: a.upEv + d.upEv, upCont: a.upCont + d.upCont, dnEv: a.dnEv + d.dnEv, dnCont: a.dnCont + d.dnCont }), { upEv: 0, upCont: 0, dnEv: 0, dnCont: 0 });
  console.log('6 SAAL disha: up', S.upEv, 'cont', S.upCont, `(${(100 * S.upCont / Math.max(1, S.upEv)).toFixed(1)}%)`, '| dn', S.dnEv, 'cont', S.dnCont, `(${(100 * S.dnCont / Math.max(1, S.dnEv)).toFixed(1)}%)`, '| base up% saal-wise', dis.map(d => d.baseUpPct).join(' / '));
  console.log('done', Math.round((Date.now() - t0) / 1000), 's');
}
