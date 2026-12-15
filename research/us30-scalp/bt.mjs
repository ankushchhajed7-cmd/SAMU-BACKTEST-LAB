// US30 SCALP — $1 TP / $2 SL scalping signal ka asli backtest (Ankush call, 15 Dec 2026).
// Owner: "gold par nahi, US30 par check karna — TP 1 dollar, SL 2 dollar". SAMUSIGNAL AI ka naya ek-hi SIGNAL page isi par banega.
// Data: INVESTOR-ID Exness US30m M1 (10 Aug → 19 Nov 2026, ~100 din, server UTC), spread CSV se (point 0.1, contract 1).
// $ ka matlab: lot × contract × points. Teen "scale" jaanche (tino me TP $1 / SL $2):
//   A = 0.01 lot → TP 100 / SL 200 index point · B = 0.05 lot → 20 / 40 · C = 0.10 lot → 10 / 20.
// Signal har band M5 candle par; entry agle M1 open par (MKT) ya LIMIT (signal close se 0.3 × TP peeche, 30 min valid).
// BUY ask par bharta (bid + spread), bid par band; SELL bid par, ask par band. Ek M1 me TP + SL dono = SL. 4 ghante = band.
// Ek rule ek waqt ek trade. IS = pehle 60% din, OOS = baaki 40%. RND = sikka (control).
// Usage: node bt.mjs [--selftest]
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function loadM1(file = HERE + '/data/US30m_M1.csv.gz'){
  const meta = JSON.parse(fs.readFileSync(file.replace('.csv.gz', '.json')));
  const pt = meta.point, L = zlib.gunzipSync(fs.readFileSync(file)).toString().split(/\r?\n/), R = [];
  for(const ln of L){
    const a = ln.split('\t'); if(a.length < 9 || a[0][0] === '<') continue;
    const t = Date.parse(a[0].replace(/\./g, '-') + 'T' + a[1] + 'Z') / 1000 - (meta.server_offset_h || 0) * 3600;
    R.push({t, o: +a[2], h: +a[3], l: +a[4], c: +a[5], s: +a[8] * pt});
  }
  return {meta, m1: R};
}

export function agg(m1, sec){
  const out = []; let cur = null;
  for(let i = 0; i < m1.length; i++){
    const x = m1[i], b = Math.floor(x.t / sec) * sec;
    if(!cur || cur.t !== b){ if(cur) out.push(cur); cur = {t: b, o: x.o, h: x.h, l: x.l, c: x.c, last: i} }
    else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c; cur.last = i }
  }
  if(cur) out.push(cur);
  return out;
}

function ema(v, n){ const k = 2 / (n + 1), o = []; let e = null; for(const x of v){ e = e === null ? x : e + k * (x - e); o.push(e) } return o }
function rsi(v, n = 14){
  const o = new Array(v.length).fill(50); let g = 0, l = 0;
  for(let i = 1; i < v.length; i++){
    const d = v[i] - v[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if(i <= n){ g += up / n; l += dn / n } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n }
    if(i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  return o;
}
function sma(v, n){ const o = []; let s = 0; for(let i = 0; i < v.length; i++){ s += v[i]; if(i >= n) s -= v[i - n]; o.push(i >= n - 1 ? s / n : null) } return o }
function sd(v, n, m){ const o = []; for(let i = 0; i < v.length; i++){ if(i < n - 1){ o.push(null); continue } let s = 0; for(let j = i - n + 1; j <= i; j++) s += (v[j] - m[i]) ** 2; o.push(Math.sqrt(s / n)) } return o }

// NY cash open (9:30 ET) UTC me: 1 Nov 2026 tak EDT = 13:30, baad EST = 14:30
const DST_END = Date.parse('2026-11-01T06:00:00Z') / 1000;
const nyOpen = t => (t < DST_END ? 13.5 : 14.5);
const hourUTC = t => ((t % 86400) + 86400) % 86400 / 3600;

export function features(m1){
  const m5 = agg(m1, 300), h1 = agg(m1, 3600), c = m5.map(b => b.c);
  const e20 = ema(c, 20), e50 = ema(c, 50), r = rsi(c, 14), mid = sma(c, 20), dev = sd(c, 20, mid);
  const h1c = h1.map(b => b.c), h1e = ema(h1c, 50);
  // har M5 ke liye pichhla BAND H1 ka trend (lookahead nahi)
  const h1tr = []; let j = -1;
  for(const b of m5){ while(j + 1 < h1.length && h1[j + 1].t + 3600 <= b.t + 300) j++; h1tr.push(j >= 50 ? (h1[j].c > h1e[j] ? 1 : -1) : 0) }
  return {m5, e20, e50, r, mid, dev, h1tr};
}

// rule(k) → +1 BUY / -1 SELL / 0 ; k = abhi band hui M5
export function makeRules(F, seed = 7){
  const {m5, e20, e50, r, mid, dev, h1tr} = F;
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hiN = (k, n) => { let x = -Infinity; for(let i = k - n; i < k; i++) x = Math.max(x, m5[i].h); return x };
  const loN = (k, n) => { let x = Infinity; for(let i = k - n; i < k; i++) x = Math.min(x, m5[i].l); return x };
  const col = k => Math.sign(m5[k].c - m5[k].o);
  const nyBar = k => { const h = hourUTC(m5[k].t); return Math.abs(h - nyOpen(m5[k].t)) < 1e-6 };
  return {
    RND:      k => (k % 6 === 0 ? (rnd() < 0.5 ? 1 : -1) : 0),
    LAST:     k => col(k),
    LAST_REV: k => -col(k),
    EMA_PB:   k => (e20[k] > e50[k] && m5[k].l <= e20[k] && m5[k].c > e20[k] ? 1 : e20[k] < e50[k] && m5[k].h >= e20[k] && m5[k].c < e20[k] ? -1 : 0),
    H1_PB:    k => (h1tr[k] > 0 && m5[k - 1].c < e20[k - 1] && m5[k].c > e20[k] ? 1 : h1tr[k] < 0 && m5[k - 1].c > e20[k - 1] && m5[k].c < e20[k] ? -1 : 0),
    RSI_MR:   k => (r[k] < 30 ? 1 : r[k] > 70 ? -1 : 0),
    RSI_TR:   k => (h1tr[k] > 0 && r[k - 1] < 50 && r[k] >= 50 ? 1 : h1tr[k] < 0 && r[k - 1] > 50 && r[k] <= 50 ? -1 : 0),
    BB_MR:    k => (dev[k] && m5[k].c < mid[k] - 2 * dev[k] ? 1 : dev[k] && m5[k].c > mid[k] + 2 * dev[k] ? -1 : 0),
    BRK:      k => (m5[k].c > hiN(k, 12) ? 1 : m5[k].c < loN(k, 12) ? -1 : 0),
    BRK_REV:  k => (m5[k].c > hiN(k, 12) ? -1 : m5[k].c < loN(k, 12) ? 1 : 0),
    NY5:      k => (nyBar(k) ? col(k) : 0),
    NY5_REV:  k => (nyBar(k) ? -col(k) : 0),
  };
}

export const SCALES = {A: {lot: 0.01, tp: 100, sl: 200}, B: {lot: 0.05, tp: 20, sl: 40}, C: {lot: 0.10, tp: 10, sl: 20}};
export const SESS = {
  ALL:  () => true,
  CASH: t => { const h = hourUTC(t), o = nyOpen(t); return h >= o && h < o + 6.5 },   // NY cash 9:30–16:00 ET
  EU:   t => { const h = hourUTC(t); return h >= 7 && h < 13 },                      // London subah, NY se pehle
};
const HOLD = 4 * 3600, LIM_VALID = 30 * 60;

// ek trade M1 par; i = entry M1 index se shuru
export function simTrade(m1, i, dir, sc, mode, ref){
  const T0 = m1[i]?.t; if(T0 === undefined) return null;
  let fill, fi;
  if(mode === 'MKT'){ fi = i; fill = dir > 0 ? m1[i].o + m1[i].s : m1[i].o }
  else {
    const px = ref - dir * (sc.off ?? 0.3) * sc.tp;   // BUY limit neeche, SELL limit upar
    for(; i < m1.length && m1[i].t < T0 + LIM_VALID; i++){
      const b = m1[i];
      if(dir > 0 && b.l + b.s <= px){ fill = Math.min(px, b.o + b.s); fi = i; break }
      if(dir < 0 && b.h >= px){ fill = Math.max(px, b.o); fi = i; break }
    }
    if(fi === undefined) return {res: 'NOFILL', end: i};
  }
  const tp = fill + dir * sc.tp, sl = fill - dir * sc.sl, X = sc.x || 0;   // X = extra kharcha (slip) point
  for(let j = fi; j < m1.length; j++){
    const b = m1[j];
    // fill wali M1 me sirf fill ke baad ka hissa pata nahi — sakht: usi M1 me SL chhua to SL
    const lo = dir > 0 ? b.l : b.l + b.s, hi = dir > 0 ? b.h : b.h + b.s;
    const hitSL = dir > 0 ? lo <= sl : hi >= sl, hitTP = dir > 0 ? hi >= tp : lo <= tp;
    if(hitSL) return {res: 'SL', pts: -sc.sl - X, end: j, t: m1[fi].t};
    if(hitTP && j > fi) return {res: 'TP', pts: sc.tp - X, end: j, t: m1[fi].t};
    if(hitTP && j === fi){ const cl = dir > 0 ? b.c : b.c + b.s; if(dir * (cl - tp) >= 0) return {res: 'TP', pts: sc.tp - X, end: j, t: m1[fi].t} }
    if(b.t - m1[fi].t >= HOLD){ const x = dir > 0 ? b.c : b.c + b.s; return {res: 'TIME', pts: dir * (x - fill) - X, end: j, t: m1[fi].t} }
  }
  return {res: 'OPEN', end: m1.length};
}

export function run(D, F, rules, name, scKey, mode, sessKey, splitT){
  const {m1} = D, {m5} = F, sc = typeof scKey === 'object' ? scKey : SCALES[scKey], rule = rules[name], sess = SESS[sessKey];
  const usd = p => p * sc.lot * D.meta.contract;
  const st = {n: 0, w: 0, l: 0, time: 0, nofill: 0, net: 0, isN: 0, isNet: 0, osN: 0, osNet: 0, peak: 0, dd: 0, eq: 0};
  let busyUntil = -1;
  for(let k = 60; k < m5.length - 1; k++){
    if(m5[k].last <= busyUntil) continue;
    if(!sess(m5[k].t + 300)) continue;
    const d = rule(k); if(!d) continue;
    const i = m5[k].last + 1; if(i >= m1.length) break;
    const t = simTrade(m1, i, d, sc, mode, m5[k].c); if(!t) break;
    if(t.res === 'NOFILL'){ st.nofill++; busyUntil = t.end - 1; continue }
    if(t.res === 'OPEN') break;
    const $ = usd(t.pts);
    st.n++; st.net += $; if(t.res === 'TP') st.w++; else if(t.res === 'SL') st.l++; else st.time++;
    if(t.t < splitT){ st.isN++; st.isNet += $ } else { st.osN++; st.osNet += $ }
    st.eq += $; st.peak = Math.max(st.peak, st.eq); st.dd = Math.max(st.dd, st.peak - st.eq);
    busyUntil = t.end;
  }
  st.win = st.n ? st.w / st.n : 0;
  return st;
}

// TP / SL / spread se break-even jeet % (TIME trade chhod kar)
export const breakEven = (sc, spPts) => (sc.sl + spPts) / (sc.tp - spPts + sc.sl + spPts);

function selftest(){
  const m1 = []; let p = 50000;
  for(let i = 0; i < 600; i++){ const o = p; p += (i % 40 < 20 ? 3 : -3); m1.push({t: 1786000200 + i * 60, o, h: Math.max(o, p) + 1, l: Math.min(o, p) - 1, c: p, s: 1}) }
  const sc = {tp: 10, sl: 20};
  const a = simTrade(m1, 0, 1, sc, 'MKT');
  console.assert(a.res === 'TP' && a.pts === 10, 'BUY uptrend TP', a);
  const b = simTrade(m1, 0, -1, sc, 'MKT');
  console.assert(b.res === 'SL' && b.pts === -20, 'SELL uptrend SL', b);
  const c = simTrade(m1, 25, -1, sc, 'MKT');
  console.assert(c.res === 'TP', 'SELL downtrend TP', c);
  const be = breakEven({tp: 100, sl: 200}, 1.1);
  console.assert(Math.abs(be - 0.6703) < 0.001, 'break-even', be);
  const ag = agg(m1, 300);
  console.assert(ag.length === 120 && ag[0].last === 4, 'agg', ag.length);
  const fails = []; for(const [ok, m] of [[a.res === 'TP' && a.pts === 10, 'buy'], [b.res === 'SL', 'sell'], [c.res === 'TP', 'sell dn'], [Math.abs(be - 0.6703) < 0.001, 'be'], [ag.length === 120, 'agg']]) if(!ok) fails.push(m);
  if(fails.length){ console.error('selftest FAIL', fails); process.exit(1) }
  console.log('selftest OK');
}

if(process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])){
  if(process.argv.includes('--selftest')){ selftest(); process.exit(0) }
  const D = loadM1(), F = features(D.m1), rules = makeRules(F);
  const t0 = D.m1[0].t, t1 = D.m1[D.m1.length - 1].t, splitT = t0 + 0.6 * (t1 - t0);
  const spAvg = D.m1.reduce((a, b) => a + b.s, 0) / D.m1.length;
  const out = {at: new Date().toISOString(), data: D.meta, spreadAvgPts: +spAvg.toFixed(2), split: new Date(splitT * 1000).toISOString().slice(0, 10), res: []};
  console.log(`US30 M1 ${D.m1.length} bar, ${D.meta.from} → ${D.meta.to}, avg spread ${spAvg.toFixed(2)} pt, IS/OOS split ${out.split}`);
  for(const [k, sc] of Object.entries(SCALES)) console.log(`scale ${k}: ${sc.lot} lot, TP ${sc.tp} pt = $1, SL ${sc.sl} pt = $2, break-even jeet ${(breakEven(sc, spAvg) * 100).toFixed(1)}%`);
  for(const name of Object.keys(rules)) for(const scK of Object.keys(SCALES)) for(const mode of ['MKT', 'LIM']) for(const ss of Object.keys(SESS)){
    const st = run(D, F, rules, name, scK, mode, ss, splitT);
    out.res.push({rule: name, scale: scK, mode, sess: ss, ...Object.fromEntries(Object.entries(st).map(([a, b]) => [a, typeof b === 'number' ? +b.toFixed(3) : b]))});
  }
  fs.writeFileSync(HERE + '/results.json', JSON.stringify(out, null, 1));
  const R = out.res, pass = R.filter(x => x.n >= 50 && x.isNet > 0 && x.osNet > 0);
  const line = x => `${x.rule.padEnd(9)} ${x.scale} ${x.mode} ${x.sess.padEnd(4)} n=${String(x.n).padStart(4)} jeet ${(x.win * 100).toFixed(1).padStart(5)}%  net $${x.net.toFixed(2).padStart(7)}  IS $${x.isNet.toFixed(2).padStart(7)} (${x.isN})  OOS $${x.osNet.toFixed(2).padStart(7)} (${x.osN})  DD $${x.dd.toFixed(2)}  time ${x.time}`;
  console.log(`\nKul ${R.length} setting. Plus (net > 0): ${R.filter(x => x.net > 0).length}. IS + OOS dono plus (50+ trade): ${pass.length}`);
  console.log('\n— TOP 25 net —'); for(const x of [...R].sort((a, b) => b.net - a.net).slice(0, 25)) console.log(line(x));
  console.log('\n— IS + OOS dono plus —'); for(const x of pass.sort((a, b) => b.net - a.net)) console.log(line(x));
  console.log('\n— RND (sikka) control —'); for(const x of R.filter(x => x.rule === 'RND' && x.sess === 'ALL')) console.log(line(x));
  console.log('\n— rule-wise ausat net (sab setting) —');
  for(const name of Object.keys(rules)){ const a = R.filter(x => x.rule === name); console.log(`${name.padEnd(9)} ausat $${(a.reduce((s, x) => s + x.net, 0) / a.length).toFixed(2).padStart(7)}  plus ${a.filter(x => x.net > 0).length}/${a.length}  ausat jeet ${(a.reduce((s, x) => s + x.win, 0) / a.length * 100).toFixed(1)}%`) }
}
