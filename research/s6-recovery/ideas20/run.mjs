// node research/s6-recovery/ideas20/run.mjs [--seeds 40]  -> research/s6-recovery/ideas20/RESULTS.md + results.json
import fs from 'fs'; import * as E from './engine.mjs';
const HERE = new URL('.', import.meta.url).pathname, DATA = HERE + '../data', TAG = '2026-09-28_2026-12-19';
const SEEDS = +(process.argv[process.argv.indexOf('--seeds') + 1] || 40) || 40;
const D = E.load(DATA, TAG);
const brent = E.readCsv(`${DATA}/brentcmdusd-bid-${TAG}.csv.gz`), eur = E.readCsv(`${DATA}/eurusd-bid-${TAG}.csv.gz`);
const I = E.indicators(D, {brent, eur});
const L = E.locks(D), n = D.n, M = E.M;
const mvT = D.t.filter((_, i) => D.mv[i]), SPLIT = mvT[Math.floor(mvT.length * 2 / 3)];
const hr = i => new Date(D.t[i]).getUTCHours(), mn = i => new Date(D.t[i]).getUTCMinutes(), dkey = i => new Date(D.t[i]).toISOString().slice(0, 10);
const is5close = i => I.k5[i] >= 0 && (I.k5[i - 1] !== I.k5[i]);   // a 5m candle closed at the end of bar i
const c5 = I.c5;

/* ===== base entries ===== */
const P = i => (I.agree[i] && I.conf[i] > 75) ? I.agree[i] : 0;                // Ankush ka live rule: 4/4 + conf > 75
const R = r => () => r() < 1 / 30 ? (r() < 0.5 ? 1 : -1) : 0;                   // random: ~1 entry / 30 min, random side
const F = (base, ok) => (i, ctx, h) => { const s = base(i, ctx, h); if(!s) return 0; const d = s.dir || s; return ok(i, d) ? s : 0 };
const REV = base => (i, ctx, h) => { const s = base(i, ctx, h); if(!s) return 0; return typeof s === 'object' ? {...s, dir: -s.dir} : -s };

/* ===== precomputed signals ===== */
// EIA (Wednesday 10:30 New York): 14:30 UTC till 1 Nov (EDT), 15:30 UTC after
const eiaT = []; for(let i = 0; i < n; i++){ const d = new Date(D.t[i]); if(d.getUTCDay() === 3 && mn(i) === 30 && hr(i) === (D.t[i] < Date.UTC(2026, 10, 2) ? 14 : 15)) eiaT.push(i) }
const nearEIA = new Int8Array(n); for(const e of eiaT) for(let i = Math.max(0, e - 30); i <= Math.min(n - 1, e + 30); i++) nearEIA[i] = 1;
const eiaSig = new Int8Array(n), eiaSigRev = new Int8Array(n);
for(const e of eiaT){ const p0 = D.c[e - 1], p30 = D.c[e + 30], mv = p30 - p0; if(Math.abs(mv) < 0.20) continue;
  for(let i = e + 60; i <= e + 90 && i < n; i++){ if((mv > 0 && D.c[i] <= p0 + mv / 2) || (mv < 0 && D.c[i] >= p0 + mv / 2)){ eiaSig[i] = Math.sign(mv); eiaSigRev[i] = -Math.sign(mv); break } } }
// ORB London 08:00 / NY 13:00 UTC (Ankush: 1:30 PM / 6:30 PM IST)
function orb(mode){ const s = new Int8Array(n); const byDay = {};
  for(let i = 0; i < n; i++) if(D.mv[i]) (byDay[dkey(i)] ||= []).push(i);
  for(const idx of Object.values(byDay)) for(const H of [8, 13]){
    const rg = idx.filter(i => hr(i) === H && mn(i) < 30); if(rg.length < 20) continue;
    const hi = Math.max(...rg.map(i => D.h[i])), lo = Math.min(...rg.map(i => D.l[i])), t0 = D.t[rg[rg.length - 1]];
    let br = 0, done = false;
    for(const i of idx){ if(D.t[i] <= t0 || D.t[i] > t0 + 150 * M || done) continue;
      if(!br){ if(D.c[i] > hi) br = 1; else if(D.c[i] < lo) br = -1; if(br && mode === 'break'){ s[i] = br; done = true } continue }
      if(mode === 'retest' && ((br > 0 && D.l[i] <= hi + 0.02 && D.c[i] > hi) || (br < 0 && D.h[i] >= lo - 0.02 && D.c[i] < lo))){ s[i] = br; done = true }
      if(mode === 'fade' && ((br > 0 && D.c[i] < hi) || (br < 0 && D.c[i] > lo))){ s[i] = -br; done = true } } }
  return s }
// Asia range 00:00-06:59 UTC sweep + close back inside on 5m, 07:00-16:00 UTC
function asia(back){ const s = new Int8Array(n); let day = '', hi = -1e9, lo = 1e9, usedU = false, usedD = false;
  for(let i = 0; i < n; i++){ if(!D.mv[i]) continue; const k = dkey(i), h = hr(i);
    if(k !== day){ day = k; hi = -1e9; lo = 1e9; usedU = usedD = false }
    if(h < 7){ hi = Math.max(hi, D.h[i]); lo = Math.min(lo, D.l[i]); continue }
    if(h >= 16 || !is5close(i) || hi < 0) continue; const c = c5[I.k5[i]];
    if(!usedU && c.h > hi && c.c < hi - back){ s[i] = -1; usedU = true } else if(!usedD && c.l < lo && c.c > lo + back){ s[i] = 1; usedD = true } }
  return s }
// Daily pivot S1/R1 (previous UTC day)
function pivot(rej){ const s = new Int8Array(n); const dayHLC = {}; let ord = [];
  for(let i = 0; i < n; i++){ if(!D.mv[i]) continue; const k = dkey(i); if(!dayHLC[k]){ dayHLC[k] = {h: D.h[i], l: D.l[i], c: D.c[i]}; ord.push(k) } const x = dayHLC[k]; x.h = Math.max(x.h, D.h[i]); x.l = Math.min(x.l, D.l[i]); x.c = D.c[i] }
  const prev = {}; ord.forEach((k, j) => { if(j) prev[k] = dayHLC[ord[j - 1]] });
  for(let i = 0; i < n; i++){ if(!D.mv[i] || !is5close(i)) continue; const p = prev[dkey(i)]; if(!p) continue;
    const PP = (p.h + p.l + p.c) / 3, S1 = 2 * PP - p.h, R1 = 2 * PP - p.l, c = c5[I.k5[i]], body = Math.abs(c.c - c.o);
    if(c.l <= S1 + 0.02 && c.c > S1 && (!rej || (c.c > c.o && Math.min(c.o, c.c) - c.l >= body))) s[i] = 1;
    else if(c.h >= R1 - 0.02 && c.c < R1 && (!rej || (c.c < c.o && c.h - Math.max(c.o, c.c) >= body))) s[i] = -1 }
  return s }
// Two-clock (S6-024): 1m dabaav aur 5m dabaav ek disha, phir 1m pullback candle close par entry
function twoClock(mode){ const s = new Int8Array(n); let prev = -1;
  for(let i = 0; i < n; i++){ if(!D.mv[i]) continue; const p = prev; prev = i; if(p < 0) continue;
    const d = Math.sign(I.S[i]); if(!d || Math.sign(I.b1p[p]) !== d || Math.abs(I.S[i]) < 0.2) continue;
    if(mode === 'conf' && I.conf[i] <= 75) continue;
    const col = Math.sign(D.c[i] - D.o[i]), colp = Math.sign(D.c[p] - D.o[p]);
    if(mode === 'confirm'){ if(colp === -d && col === d) s[i] = d; continue }
    if(col === -d && colp === d) s[i] = d }
  return s }
const sig = {orbR: orb('retest'), orbB: orb('break'), orbF: orb('fade'), asia: asia(0), asia3: asia(0.03), pivR: pivot(true), pivT: pivot(false),
  tc: twoClock('pull'), tcC: twoClock('conf'), tcK: twoClock('confirm')};
const S = arr => i => arr[i] || 0;
// EURUSD trend (USD weak = EURUSD above its ~15m EMA20 ≈ M1 EMA300) and Brent 15-min change
const eE = E.ema(Array.from(I.eur).map((x, i, a) => isNaN(x) ? (a.find(v => !isNaN(v)) || 1) : x), 300);
const usdOk = (i, d, rev) => { const up = I.eur[i] > eE[i]; return rev ? (d > 0 ? !up : up) : (d > 0 ? up : !up) };
const eurSlope = (i, d) => { const a = I.eur[i], b = I.eur[Math.max(0, i - 60)]; return d > 0 ? a > b : a < b };
const brentOk = (i, d, th) => { const a = I.brent[i], b = I.brent[Math.max(0, i - 15)]; if(!(a > 0 && b > 0)) return false; const ch = (a - b) / b * 100; return d > 0 ? ch >= th : ch <= -th };
const apct = i => I.apct[I.k5[i]] ?? 50;
const roll = new Set(['2026-10-14', '2026-10-15', '2026-10-16', '2026-11-16', '2026-11-17', '2026-11-18', '2026-12-16', '2026-12-17', '2026-12-18']);
const round = (fade) => i => { const c = D.c[i], lv = Math.round(c * 2) / 2, dist = lv - c, a = Math.abs(dist); if(a < 0.02 || a > 0.05) return 0; return fade ? {dir: -Math.sign(dist), tp: 0.10} : {dir: Math.sign(dist), tp: 0.05} };

/* ===== mechanics ===== */
function closeLeg(D, i, api, dir){ const k = api.pos.findIndex(x => x.lock && x.dir === dir); if(k < 0) return false; const x = api.pos[k]; api.addReal(x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * E.K); api.pos.splice(k, 1); return true }
const addLeg = (D, i, api, dir) => api.pos.push({dir, lot: 1, e: dir > 0 ? D.ac[i] : D.c[i], lock: 1});
// S6-013: H1 support/resistance par lock khole (bounce: SELL leg band) / break variant; wapas aaye to dobara lock
const m013 = (mode) => (D, i, ctx, api) => { const st = ctx.st; const k = I.k60[i]; if(k < 24) return;
  const sup = Math.min(...I.c60.slice(k - 23, k + 1).map(x => x.l)), res = Math.max(...I.c60.slice(k - 23, k + 1).map(x => x.h));
  if(!st.open){ if(mode === 'bounce' && D.l[i] <= sup && D.c[i] < ctx.lk.Lp){ if(closeLeg(D, i, api, -1)){ st.open = -1; st.px = D.c[i] } }
                else if(mode === 'break' && D.c[i] < sup - 0.03){ if(closeLeg(D, i, api, 1)){ st.open = 1; st.px = D.c[i] } }
                else if(mode === 'bounce' && D.h[i] >= res && D.c[i] > ctx.lk.E){ if(closeLeg(D, i, api, 1)){ st.open = 1; st.px = D.c[i]; st.side = 'res' } } return }
  // re-lock when price comes back 0.05 against the open leg
  if(st.open === -1 && D.c[i] <= st.px - 0.05){ addLeg(D, i, api, -1); st.open = 0 }      // BUY left alone, falls again -> new SELL
  else if(st.open === 1 && mode === 'break' && D.c[i] >= st.px + 0.05){ addLeg(D, i, api, 1); st.open = 0 }
  else if(st.open === 1 && mode === 'bounce' && D.c[i] >= st.px + 0.05){ addLeg(D, i, api, 1); st.open = 0 } };
// S6-025: 15m swing toote to galat leg band, sahi leg ka SL unlock se $1.5
const m025 = (bars, fade) => (D, i, ctx, api) => { const st = ctx.st; const k = I.k15[i]; if(k < bars) return;
  if(st.done) { const x = api.pos.find(p => p.lock); if(!x) return; const adv = x.dir > 0 ? st.px - D.c[i] : D.ac[i] - st.px; if(adv >= 0.15) return 'STOP'; return }
  const w = I.c15.slice(k - bars + 1, k + 1), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l));
  let brk = 0; if(D.c[i] < lo) brk = -1; else if(D.c[i] > hi) brk = 1; if(!brk) return;
  const keep = fade ? -brk : brk;   // break down -> keep SELL (close BUY)
  if(closeLeg(D, i, api, -keep)){ st.done = true; st.px = keep > 0 ? D.ac[i] : D.c[i] } };
// S6-026: SELL leg +$cash par band (bank), sell stop se dobara lock
const m026 = (cash, gap) => (D, i, ctx, api) => { const st = ctx.st; const s = api.pos.find(p => p.lock && p.dir < 0);
  if(s){ if((s.e - D.ac[i]) * E.K >= cash){ closeLeg(D, i, api, -1); st.stop = D.c[i] - gap } return }
  if(st.stop != null && D.l[i] <= st.stop){ api.pos.push({dir: -1, lot: 1, e: st.stop, lock: 1}); st.stop = null } };
// S6-017: zone recovery 0.01 / 0.02 / 0.03, zone 0.15 ($1.5), zone net +$1 = band, cap -$4.5 = STOP
const m017 = (dirFn, width = 0.15, lots = [1, 2, 3], cap = -4.5) => (D, i, ctx, api) => { const z = ctx.st;
  const zpos = api.pos.filter(p => p.zone), zm = zpos.reduce((p, x) => p + x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * E.K * x.lot, 0);
  if(zpos.length){ if(zm >= 1 || zm <= cap){ zpos.forEach(x => { api.addReal(x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * E.K * x.lot); api.pos.splice(api.pos.indexOf(x), 1) }); const st = zm <= cap; z.n = 0; ctx.nrec++; return st ? 'STOP' : undefined }
    if(z.n < lots.length){ const last = zpos[zpos.length - 1], nd = -last.dir, edge = nd === z.d ? z.X : z.X - z.d * width;
      if((nd > 0 && D.ac[i] <= edge && z.d > 0) || (nd > 0 && D.ac[i] >= edge && z.d < 0) || (nd < 0 && D.c[i] <= edge && z.d > 0) || (nd < 0 && D.c[i] >= edge && z.d < 0)){
        api.pos.push({dir: nd, lot: lots[z.n], e: nd > 0 ? D.ac[i] : D.c[i], zone: 1}); z.n++ } } return }
  const d = dirFn(i); if(!d) return; z.d = d; z.X = d > 0 ? D.ac[i] : D.c[i]; z.n = 1; api.pos.push({dir: d, lot: lots[0], e: z.X, zone: 1}) };

/* ===== S6-021 ML meta-labeling (logistic regression, train = pehle 2/3, test = aakhri 1/3) ===== */
function mlFilter(){
  const lab = E.tradeTest(D, P); const X = [], Y = [], T = [];
  const feat = i => { const k = I.k5[i], a = I.atr5[k] || 0.05, h = hr(i) + mn(i) / 60; return [Math.sin(h / 24 * 2 * Math.PI), Math.cos(h / 24 * 2 * Math.PI), apct(i) / 100, I.r5[k] / 100, (D.c[i] - I.e5[k]) / a * Math.sign(I.S[i]), I.conf[i] / 100] };
  for(const t of lab){ X.push(feat(t.i)); Y.push(t.usd > 0 ? 1 : 0); T.push(t.t) }
  const tr = X.map((x, j) => j).filter(j => T[j] < SPLIT); const m = X[0].map((_, f) => tr.reduce((p, j) => p + X[j][f], 0) / tr.length), sd = X[0].map((_, f) => Math.sqrt(tr.reduce((p, j) => p + (X[j][f] - m[f]) ** 2, 0) / tr.length) || 1);
  const z = x => x.map((v, f) => (v - m[f]) / sd[f]); let w = new Array(X[0].length + 1).fill(0);
  for(let it = 0; it < 400; it++){ const g = new Array(w.length).fill(0); for(const j of tr){ const x = z(X[j]); const p = 1 / (1 + Math.exp(-(w[0] + x.reduce((s, v, f) => s + v * w[f + 1], 0)))); const e = p - Y[j]; g[0] += e; x.forEach((v, f) => g[f + 1] += e * v) } w = w.map((v, f) => v - 0.5 * g[f] / tr.length) }
  const prob = i => { const x = z(feat(i)); return 1 / (1 + Math.exp(-(w[0] + x.reduce((s, v, f) => s + v * w[f + 1], 0)))) };
  const ps = tr.map(j => prob(lab[j].i)).sort((a, b) => a - b), thr = ps[Math.floor(ps.length / 2)];
  return {ok: i => prob(i) >= thr, w: w.map(v => +v.toFixed(3)), thr: +thr.toFixed(3), trainN: tr.length, trainWin: +(100 * tr.reduce((p, j) => p + Y[j], 0) / tr.length).toFixed(1)} }
const ML = mlFilter();

/* ===== idea table ===== */
// each variant: {v, desc, opt: (r) => cycleOpt, rand: true if uses random r, trade: entryFn for trade test or null}
const T1 = (b) => ({target: () => 1, ...b});
const ideas = [
 {id: 'S6-012', name: 'EIA बुधवार परहेज़ + बाद की वापसी', vars: [
   {v: 'R+EIA±30m बंद', rand: 1, opt: r => T1({entry: F(R(r), i => !nearEIA[i])})},
   {v: 'P+EIA±30m बंद', opt: () => T1({entry: F(P, i => !nearEIA[i])}), trade: F(P, i => !nearEIA[i])},
   {v: 'EIA आधी वापसी पर साथ वाली दिशा (trade test)', trade: S(eiaSig)},
   {v: 'EIA आधी वापसी पर उल्टी दिशा (trade test)', trade: S(eiaSigRev)}]},
 {id: 'S6-013', name: 'Lock पैर H1 S/R पर खोलना', vars: [
   {v: 'support छुए तो SELL पैर बंद (bounce), लौटे तो फिर lock', opt: () => T1({mech: m013('bounce')})},
   {v: 'उल्टा: support टूटे तो BUY पैर बंद', opt: () => T1({mech: m013('break')})},
   {v: 'bounce + P recovery trades', opt: () => T1({mech: m013('bounce'), entry: P})}]},
 {id: 'S6-014', name: 'Session ORB (London 1:30 PM / NY 6:30 PM IST)', vars: [
   {v: 'breakout + retest', opt: () => T1({entry: S(sig.orbR)}), trade: S(sig.orbR)},
   {v: 'सिर्फ breakout', opt: () => T1({entry: S(sig.orbB)}), trade: S(sig.orbB)},
   {v: 'उल्टा: false breakout fade', opt: () => T1({entry: S(sig.orbF)}), trade: S(sig.orbF)},
   {v: 'retest उल्टी दिशा', opt: () => T1({entry: REV(S(sig.orbR))}), trade: REV(S(sig.orbR))}]},
 {id: 'S6-015', name: 'ATR बैंड (बहुत कम/बहुत ज़्यादा में रुको)', vars: [
   {v: 'R+ATR 20–80 pct', rand: 1, opt: r => T1({entry: F(R(r), i => apct(i) >= 20 && apct(i) <= 80)})},
   {v: 'P+ATR 20–80 pct', opt: () => T1({entry: F(P, i => apct(i) >= 20 && apct(i) <= 80)}), trade: F(P, i => apct(i) >= 20 && apct(i) <= 80)},
   {v: 'P+ATR 10–90', opt: () => T1({entry: F(P, i => apct(i) >= 10 && apct(i) <= 90)}), trade: F(P, i => apct(i) >= 10 && apct(i) <= 90)},
   {v: 'उल्टा: P सिर्फ ATR <20 या >80', opt: () => T1({entry: F(P, i => apct(i) < 20 || apct(i) > 80)}), trade: F(P, i => apct(i) < 20 || apct(i) > 80)}]},
 {id: 'S6-016', name: 'Asia high/low sweep + वापस अंदर', vars: [
   {v: 'sweep उलटी दिशा', opt: () => T1({entry: S(sig.asia)}), trade: S(sig.asia)},
   {v: 'sweep + 0.03 अंदर close', opt: () => T1({entry: S(sig.asia3)}), trade: S(sig.asia3)},
   {v: 'उल्टा: sweep की दिशा में', opt: () => T1({entry: REV(S(sig.asia))}), trade: REV(S(sig.asia))}]},
 {id: 'S6-017', name: 'Zone recovery 3 कदम (0.01/0.02/0.03)', vars: [
   {v: 'P दिशा, zone $1.5, cap −$4.5', opt: () => T1({mech: m017(P)})},
   {v: 'random दिशा, zone $1.5', rand: 1, opt: r => { const f = R(r); return T1({mech: m017(i => f(i))}) }},
   {v: 'P दिशा, zone $1.0, lots 1/1/2', opt: () => T1({mech: m017(P, 0.10, [1, 1, 2])})},
   {v: 'P दिशा, zone $2.0', opt: () => T1({mech: m017(P, 0.20)})}]},
 {id: 'S6-018', name: 'Daily pivot S1/R1 rejection', vars: [
   {v: 'S1/R1 rejection candle', opt: () => T1({entry: S(sig.pivR)}), trade: S(sig.pivR)},
   {v: 'सिर्फ छूना (rejection नहीं)', opt: () => T1({entry: S(sig.pivT)}), trade: S(sig.pivT)},
   {v: 'उल्टा: level टूटने की दिशा', opt: () => T1({entry: REV(S(sig.pivR))}), trade: REV(S(sig.pivR))}]},
 {id: 'S6-019', name: 'समय के साथ लक्ष्य घटे (0–8h +$1, 8–20h BE, 20–24h −$1)', vars: [
   {v: 'R + decay', rand: 1, opt: r => ({entry: R(r), target: h => h < 8 ? 1 : h < 20 ? 0 : -1})},
   {v: 'P + decay', opt: () => ({entry: P, target: h => h < 8 ? 1 : h < 20 ? 0 : -1})},
   {v: 'R + तेज़ decay (0–4h +1, 4–12h BE, फिर −1)', rand: 1, opt: r => ({entry: R(r), target: h => h < 4 ? 1 : h < 12 ? 0 : -1})},
   {v: 'R + सिर्फ BE लक्ष्य', rand: 1, opt: r => ({entry: R(r), target: () => 0})},
   {v: 'R + −$1 लक्ष्य शुरू से', rand: 1, opt: r => ({entry: R(r), target: () => -1})}]},
 {id: 'S6-020', name: 'USD (EURUSD) साथ दे तभी', vars: [
   {v: 'R+USD साथ', rand: 1, opt: r => T1({entry: F(R(r), (i, d) => usdOk(i, d))})},
   {v: 'P+USD साथ', opt: () => T1({entry: F(P, (i, d) => usdOk(i, d))}), trade: F(P, (i, d) => usdOk(i, d))},
   {v: 'उल्टा: P+USD उल्टा', opt: () => T1({entry: F(P, (i, d) => usdOk(i, d, 1))}), trade: F(P, (i, d) => usdOk(i, d, 1))},
   {v: 'P+EURUSD 60 min slope', opt: () => T1({entry: F(P, eurSlope)}), trade: F(P, eurSlope)}]},
 {id: 'S6-021', name: 'ML meta-labeling (सरल model)', oos: 1, vars: [
   {v: 'P + model ≥ median (सिर्फ OOS आख़िरी 1/3)', opt: () => T1({entry: F(P, i => ML.ok(i))}), trade: F(P, i => ML.ok(i))},
   {v: 'उल्टा: P + model < median', opt: () => T1({entry: F(P, i => !ML.ok(i))}), trade: F(P, i => !ML.ok(i))}]},
 {id: 'S6-022', name: 'Spread-gate ≤ 0.03', untestable: 'Dukascopy data में spread लगभग हर मिनट 0.050 (0.03 से नीचे 0%) — broker का spread log चाहिए', vars: []},
 {id: 'S6-023', name: 'ATR percentile 40–70 ("perfect time")', vars: [
   {v: 'R+ATR 40–70', rand: 1, opt: r => T1({entry: F(R(r), i => apct(i) >= 40 && apct(i) <= 70)})},
   {v: 'P+ATR 40–70', opt: () => T1({entry: F(P, i => apct(i) >= 40 && apct(i) <= 70)}), trade: F(P, i => apct(i) >= 40 && apct(i) <= 70)},
   {v: 'P+ATR 0–40 (शांत)', opt: () => T1({entry: F(P, i => apct(i) < 40)}), trade: F(P, i => apct(i) < 40)},
   {v: 'P+ATR 70–100 (तेज़)', opt: () => T1({entry: F(P, i => apct(i) > 70)}), trade: F(P, i => apct(i) > 70)}]},
 {id: 'S6-024', name: 'Two-clock confirm (1m + 5m दबाव, 1m pullback)', vars: [
   {v: 'pullback candle close पर', opt: () => T1({entry: S(sig.tc)}), trade: S(sig.tc)},
   {v: '+ conf > 75', opt: () => T1({entry: S(sig.tcC)}), trade: S(sig.tcC)},
   {v: 'pullback के बाद वापसी candle पर', opt: () => T1({entry: S(sig.tcK)}), trade: S(sig.tcK)},
   {v: 'उल्टा', opt: () => T1({entry: REV(S(sig.tc))}), trade: REV(S(sig.tc))}]},
 {id: 'S6-025', name: '🤖 Unlock-on-structure (15m swing)', vars: [
   {v: '8×15m swing टूटे, सही पैर रखो, SL $1.5', opt: () => T1({mech: m025(8)})},
   {v: '16×15m swing', opt: () => T1({mech: m025(16)})},
   {v: '4×15m swing', opt: () => T1({mech: m025(4)})},
   {v: 'उल्टा: टूटने के उलट पैर रखो', opt: () => T1({mech: m025(8, true)})}]},
 {id: 'S6-026', name: '🤖 Hedge पैर +$1 पर cash, sell stop से फिर lock', vars: [
   {v: '+$1 cash, stop 0.03', opt: () => T1({mech: m026(1, 0.03)})},
   {v: '+$0.50 cash', opt: () => T1({mech: m026(0.5, 0.03)})},
   {v: '+$2 cash', opt: () => T1({mech: m026(2, 0.03)})},
   {v: '+$1 cash + P recovery', opt: () => T1({mech: m026(1, 0.03), entry: P})}]},
 {id: 'S6-027', name: 'Roll-day परहेज़ (roll + 2 दिन पहले)', vars: [
   {v: 'R+roll दिन बंद', rand: 1, opt: r => T1({entry: F(R(r), i => !roll.has(dkey(i)))})},
   {v: 'P+roll दिन बंद', opt: () => T1({entry: F(P, i => !roll.has(dkey(i)))}), trade: F(P, i => !roll.has(dkey(i)))},
   {v: 'उल्टा: P सिर्फ roll दिन', opt: () => T1({entry: F(P, i => roll.has(dkey(i)))}), trade: F(P, i => roll.has(dkey(i)))}]},
 {id: 'S6-028', name: 'Brent भी उसी दिशा 0.1% (15 min)', vars: [
   {v: 'R+Brent 0.1%', rand: 1, opt: r => T1({entry: F(R(r), (i, d) => brentOk(i, d, 0.1))})},
   {v: 'P+Brent 0.1%', opt: () => T1({entry: F(P, (i, d) => brentOk(i, d, 0.1))}), trade: F(P, (i, d) => brentOk(i, d, 0.1))},
   {v: 'P+Brent 0.05%', opt: () => T1({entry: F(P, (i, d) => brentOk(i, d, 0.05))}), trade: F(P, (i, d) => brentOk(i, d, 0.05))},
   {v: 'उल्टा: Brent उल्टी दिशा 0.1%', opt: () => T1({entry: F(P, (i, d) => brentOk(i, -d, 0.1))}), trade: F(P, (i, d) => brentOk(i, -d, 0.1))}]},
 {id: 'S6-029', name: 'Round number (.00/.50) magnet', vars: [
   {v: 'level की तरफ़ $0.50', opt: () => T1({entry: round(false)}), trade: round(false)},
   {v: 'उल्टा: level से दूर $1', opt: () => T1({entry: round(true)}), trade: round(true)}]},
 {id: 'S6-030', name: '🤖 Recovery budget (6h में max 2, 30 min cooldown)', vars: [
   {v: 'R + budget', rand: 1, opt: r => { const f = R(r); return T1({entry: (i, ctx, h) => { const b = Math.floor(h / 6); ctx.st.b ??= {}; if((ctx.st.b[b] || 0) >= 2 || i - ctx.last < 30) return 0; const s = f(i); if(s) ctx.st.b[b] = (ctx.st.b[b] || 0) + 1; return s }}) }},
   {v: 'P + budget', opt: () => T1({entry: (i, ctx, h) => { const b = Math.floor(h / 6); ctx.st.b ??= {}; if((ctx.st.b[b] || 0) >= 2 || i - ctx.last < 30) return 0; const s = P(i); if(s) ctx.st.b[b] = (ctx.st.b[b] || 0) + 1; return s }})},
   {v: 'R + budget 3/6h, 15 min', rand: 1, opt: r => { const f = R(r); return T1({entry: (i, ctx, h) => { const b = Math.floor(h / 6); ctx.st.b ??= {}; if((ctx.st.b[b] || 0) >= 3 || i - ctx.last < 15) return 0; const s = f(i); if(s) ctx.st.b[b] = (ctx.st.b[b] || 0) + 1; return s }}) }}]},
 {id: 'S6-031', name: 'Loss-split ladder ($3 के 3 हिस्से, virtual)', vars: [
   {v: 'R + BE लक्ष्य (ladder = सिर्फ हिसाब)', rand: 1, opt: r => ({entry: R(r), target: () => 0})},
   {v: 'R + लक्ष्य नहीं, पूरे 24h scalp', rand: 1, opt: r => ({entry: R(r), target: () => Infinity})},
   {v: 'R + −$2 मान लो (2/3 वसूली)', rand: 1, opt: r => ({entry: R(r), target: () => -2})}]},
];
// trail variant for the two good ideas & base
const extraGood = [
 {id: 'S6-019+024', name: 'जोड़ी: two-clock entry + समय-decay लक्ष्य', vars: [
   {v: 'tc + decay', opt: () => ({entry: S(sig.tc), target: h => h < 8 ? 1 : h < 20 ? 0 : -1})},
   {v: 'tc conf>75 + decay', opt: () => ({entry: S(sig.tcC), target: h => h < 8 ? 1 : h < 20 ? 0 : -1})}]}];

/* ===== run ===== */
const run = (opt, lks = L) => lks.map(lk => E.cycle(D, lk, opt));
const half = (rs) => ({is: E.summarize(rs.filter(r => r.t < SPLIT)), oos: E.summarize(rs.filter(r => r.t >= SPLIT))});
const Loos = L.filter(lk => D.t[lk.j] >= SPLIT);
// baselines
const base = {R: [], Roos: [], Rtrade: []};
for(let s = 1; s <= SEEDS; s++){ const rs = run(T1({entry: R(E.rng(s))})); base.R.push({all: E.summarize(rs), ...half(rs)}); base.Rtrade.push(E.tsum(E.tradeTest(D, R(E.rng(1000 + s))))) }
const mean = (arr, f) => +(arr.reduce((p, x) => p + f(x), 0) / arr.length).toFixed(1);
const Rm = {okPct: mean(base.R, x => x.all.okPct), net: mean(base.R, x => x.all.net), left: mean(base.R, x => x.all.left), isNet: mean(base.R, x => x.is.net), oosNet: mean(base.R, x => x.oos.net), isN: base.R[0].is.n, oosN: base.R[0].oos.n,
  okPctIS: mean(base.R, x => x.is.okPct), okPctOOS: mean(base.R, x => x.oos.okPct), trWin: mean(base.Rtrade, x => x.win), trPer: +(base.Rtrade.reduce((p, x) => p + x.per, 0) / SEEDS).toFixed(3)};
const nets = base.R.map(x => x.all.net).sort((a, b) => a - b), pct = v => +(100 * nets.filter(x => x < v).length / nets.length).toFixed(0);
const pRes = E.summarize(run(T1({entry: P}))), pTrade = E.tsum(E.tradeTest(D, P));
const waitAll = run(T1({})), WAIT = {all: E.summarize(waitAll), ...half(waitAll)};   // kuch na karo: 24h baad lock band
// random trade test IS/OOS
const rIS = [], rOOS = []; for(let s = 1; s <= SEEDS; s++){ const tr = E.tradeTest(D, R(E.rng(1000 + s))); rIS.push(E.tsum(tr.filter(x => x.t < SPLIT)).per); rOOS.push(E.tsum(tr.filter(x => x.t >= SPLIT)).per) }
// spread sensitivity: broker spread 0.03 (Dukascopy 0.05)
const D3 = {...D, ah: D.h.map(x => x + 0.03), al: D.l.map(x => x + 0.03), ac: D.c.map(x => x + 0.03)};
const sens = (fn) => E.tsum(E.tradeTest(D3, fn));
const r3 = []; for(let s = 1; s <= SEEDS; s++) r3.push(E.tsum(E.tradeTest(D3, R(E.rng(1000 + s)))).per);
// TP/SL grid for the best entry ideas (ulta-sulta)
const GRID = [[0.10, 0.30], [0.10, 0.10], [0.20, 0.20], [0.30, 0.10], [0.05, 0.30]];
const gridOf = fn => GRID.map(([tp, sl]) => ({tp: tp * 10, sl: sl * 10, ...E.tsum(E.tradeTest(D, fn, {tp, sl}))}));
const gridR = GRID.map(([tp, sl]) => { const a = []; for(let s = 1; s <= 10; s++) a.push(E.tsum(E.tradeTest(D, R(E.rng(500 + s)), {tp, sl}))); return {tp: tp * 10, sl: sl * 10, win: mean(a, x => x.win), per: +(a.reduce((p, x) => p + x.per, 0) / a.length).toFixed(3)} });
const extra = {WAIT, randomTradeIS: +(rIS.reduce((a, b) => a + b, 0) / SEEDS).toFixed(3), randomTradeOOS: +(rOOS.reduce((a, b) => a + b, 0) / SEEDS).toFixed(3),
  spread03: {random: +(r3.reduce((a, b) => a + b, 0) / SEEDS).toFixed(3), P: sens(P), orbRetest: sens(S(sig.orbR)), twoClock: sens(S(sig.tc)), atr040: sens(F(P, i => apct(i) < 40)), asiaRev: sens(REV(S(sig.asia)))},
  grid: {random: gridR, P: gridOf(P), orbRetest: gridOf(S(sig.orbR)), orbBreak: gridOf(S(sig.orbB)), twoClock: gridOf(S(sig.tc)), asiaRev: gridOf(REV(S(sig.asia))), pivR: gridOf(S(sig.pivR))}};
const out = {meta: {from: new Date(D.t[0]).toISOString(), to: new Date(D.t[n - 1]).toISOString(), bars: n, moving: mvT.length, locks: L.length, split: new Date(SPLIT).toISOString(), seeds: SEEDS, eia: eiaT.length, ml: {w: ML.w, thr: ML.thr, trainN: ML.trainN, trainWin: ML.trainWin}},
  random: Rm, randomNetRange: [nets[0], nets[Math.floor(SEEDS * 0.1)], nets[Math.floor(SEEDS * 0.9)], nets[SEEDS - 1]], P: {cycle: pRes, ...half(run(T1({entry: P}))), trade: pTrade}, ideas: []};
for(const idea of [...ideas, ...extraGood]){
  const row = {id: idea.id, name: idea.name, untestable: idea.untestable, vars: []};
  for(const v of idea.vars){ const r = {v: v.v};
    if(v.opt){ if(v.rand){ const seeds = []; let beat = 0; for(let s = 1; s <= SEEDS; s++){ const rs = run(v.opt(E.rng(s)), idea.oos ? Loos : L); const sm = {all: E.summarize(rs), ...half(rs)}; seeds.push(sm); if(sm.all.net > (idea.oos ? base.R[s - 1].oos.net : base.R[s - 1].all.net)) beat++ }
        r.cycle = {n: seeds[0].all.n, okPct: mean(seeds, x => x.all.okPct), bePct: mean(seeds, x => x.all.bePct), net: mean(seeds, x => x.all.net), left: mean(seeds, x => x.all.left), stop: mean(seeds, x => x.all.stop), tout: mean(seeds, x => x.all.tout), trades: mean(seeds, x => x.all.trades), isNet: mean(seeds, x => x.is.net), oosNet: mean(seeds, x => x.oos.net)};
        r.pairBeat = +(100 * beat / SEEDS).toFixed(0); r.rand = true }
      else { const rs = run(v.opt(), idea.oos ? Loos : L); r.cycle = {...E.summarize(rs)}; const h = half(rs); r.cycle.isNet = h.is.net; r.cycle.oosNet = h.oos.net; r.cycle.okIS = h.is.okPct; r.cycle.okOOS = h.oos.okPct; if(!idea.oos) r.pctVsRandom = pct(r.cycle.net) } }
    if(v.trade){ const tr = E.tradeTest(D, v.trade, {}), trs = idea.oos ? tr.filter(x => x.t >= SPLIT) : tr; r.trade = E.tsum(trs); r.tradeIS = E.tsum(tr.filter(x => x.t < SPLIT)); r.tradeOOS = E.tsum(tr.filter(x => x.t >= SPLIT)) }
    row.vars.push(r) }
  out.ideas.push(row); process.stderr.write(idea.id + ' ');
}
// OOS baselines for S6-021
out.extra = extra; out.randomOOS = {net: Rm.oosNet, okPct: Rm.okPctOOS, n: Rm.oosN}; out.P_OOS = half(run(T1({entry: P}))).oos;
fs.writeFileSync(HERE + 'results.json', JSON.stringify(out, null, 1));
console.error('\ndone');
