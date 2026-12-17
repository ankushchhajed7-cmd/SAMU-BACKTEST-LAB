// US30 / US OIL ⚡ sanket — SUDHAAR ke idea (Ankush 17 Dec 2026: "kal ka report galat aaye to kya points jod sakte hain, research shuru rakho")
// Har idea ek "variant": kaun sa sanket (US30 / OIL / dono), filter (session, ATR, trend, volume, conf), entry (turant / pullback), TP/SL.
// Trade hamesha US OIL par (Ankush wahi trade karta hai), 0.01 lot, asli Dukascopy bid/ask (+ ek "broker spread 0.03" scenario).
// Tulna: usi waqt SIKKA (sanket aur ulti disha ka ausat). IS = data ka pehla 2/3, OOS = aakhri 1/3 (overfit jaanch).
// node research/us30-oil/ideas.mjs --us30 dl/us30-bid.csv --oilb dl/oil-bid.csv --oila dl/oil-ask.csv --out research/us30-oil/ideas
import fs from 'fs'; import path from 'path';
import {pressure5} from './pressure.mjs';
import {readCsv} from './check.mjs';

const A = Object.fromEntries(process.argv.slice(2).reduce((acc, x, i, arr) => { if(x.startsWith('--')) acc.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]); return acc }, []));
const M = 60e3, F = 300e3, H = 3600e3;
const ix = b => ({b, idx: new Map(b.map((x, i) => [x.t, i]))});
function agg(b1, P){ const out = []; let cur = null;
  for(const b of b1){ const t0 = Math.floor(b.t / P) * P;
    if(!cur || cur.t !== t0){ cur = {t: t0, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0}; out.push(cur) }
    else{ cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v || 0 } }
  return out }
function ema(v, n){ const k = 2 / (n + 1); let e = v[0]; return v.map(x => (e = x * k + e * (1 - k))) }

/* 1) har 5m candle ke 2:00 aur 3:00 minute par dono ka ⚡ */
function snapshots(us, oil){
  const out = [], U = ix(us), O = ix(oil);
  const t0s = new Set(us.map(b => Math.floor(b.t / F) * F));
  for(const t0 of [...t0s].sort((a, b) => a - b)){
    const pair = [];
    for(const el of [2, 3]){
      const now = t0 + el * M, iu = U.idx.get(now - M), io = O.idx.get(now - M);
      if(iu === undefined || io === undefined || !U.idx.has(t0) || !O.idx.has(t0)) continue;
      const pu = p5(us, iu, now, 'US30'), po = p5(oil, io, now, 'USOIL'); if(!pu || !po) continue;
      /* oil ke filter ke liye: 1H EMA50 dhalaan, 15m EMA20 disha, 5m ATR, 10-min volume / 100-min median */
      const ob = oil.slice(Math.max(0, io - 3600), io + 1);
      const h1 = agg(ob, H).filter(b => b.t + H <= now), m15 = agg(ob, 900e3).filter(b => b.t + 900e3 <= now);
      const eh = h1.length > 55 ? ema(h1.map(b => b.c), 50) : null, e15 = m15.length > 25 ? ema(m15.map(b => b.c), 20) : null;
      const vol = ob.slice(-10).reduce((p, b) => p + (b.v || 0), 0), vs = []; for(let k = 1; k <= 10; k++) vs.push(ob.slice(-10 * (k + 1), -10 * k).reduce((p, b) => p + (b.v || 0), 0)); vs.sort((a, b) => a - b);
      pair.push({t: now, el, h: new Date(now).getUTCHours() + new Date(now).getUTCMinutes() / 60, us: pu, oil: po,
        h1: eh ? Math.sign(eh[eh.length - 1] - eh[eh.length - 4]) : 0, m15: e15 ? Math.sign(oil[io].c - e15[e15.length - 1]) : 0,
        vr: vs[5] > 0 ? vol / vs[5] : 1, atr: po.atr});
    }
    if(pair.length) out.push(pair);   // har candle: [2:00, 3:00] — variant pehla jo shart poori kare wahi leta (app jaisa)
  }
  return out;
}
function p5(b, i, now, sym){ const b1 = b.slice(Math.max(0, i - 400), i + 1); try{ const p = pressure5({b1, b5: agg(b1, F), live: b[i].c, now, sym}); return {dir: p.dir, conf: p.conf, ready: p.ready.pct, even: p.even, mvA: p.mvA, atr: p.atr} }catch(e){ return null } }

/* 2) trade: entry turant ya pullback (limit, 3 min tak), TP/SL price me; ek minute me dono -> SL */
function sim(O, OA, t, dir, tpP, slP, sp, pb){
  const i0 = O.idx.get(t - M); if(i0 === undefined) return null;
  const askOf = i => { const b = O.b[i], a = OA && OA.idx.has(b.t) ? OA.b[OA.idx.get(b.t)] : null; return sp != null || !a ? {o: b.o + (sp ?? 0.03), h: b.h + (sp ?? 0.03), l: b.l + (sp ?? 0.03), c: b.c + (sp ?? 0.03)} : a };
  let entry = dir > 0 ? askOf(i0).c : O.b[i0].c, start = i0 + 1;
  if(pb){ const lim = entry - dir * pb; let filled = false;
    for(let i = i0 + 1; i <= i0 + 3 && i < O.b.length; i++){ const b = O.b[i], a = askOf(i); if(dir > 0 ? a.l <= lim : b.h >= lim){ entry = lim; start = i; filled = true; break } }
    if(!filled) return {skip: true} }
  for(let i = start; i < O.b.length && O.b[i].t < t + 60 * M; i++){
    const b = O.b[i], a = askOf(i), fav = dir > 0 ? b.h - entry : entry - a.l, adv = dir > 0 ? entry - b.l : a.h - entry;
    if(adv >= slP) return {r: -slP, w: 0};
    if(fav >= tpP) return {r: tpP, w: 1};
  }
  const j = Math.min(O.b.length - 1, i0 + 60), ex = dir > 0 ? O.b[j].c : askOf(j).c, r = dir > 0 ? ex - entry : entry - ex;
  return {r, w: r > 0 ? 1 : 0};
}

/* 3) variants */
const sess = {asia: h => h >= 0 && h < 7, london: h => h >= 7 && h < 12, nyopen: h => h >= 13.5 && h < 16, ny: h => h >= 12 && h < 20};
const ok = (p, c = 75, r = 100) => p && !p.even && p.conf >= c && p.ready >= r;
const D = d => d === 'BUY' ? 1 : -1;
export const VARIANTS = [
  ['A US30 sanket (Ankush ka abhi ka niyam)', s => ok(s.us) && D(s.us.dir)],
  ['A- US30 sanket ULTA (fade)', s => ok(s.us) && -D(s.us.dir)],
  ['B OIL ka apna sanket', s => ok(s.oil) && D(s.oil.dir)],
  ['C US30 + OIL dono ek disha', s => ok(s.us) && ok(s.oil, 70, 80) && s.us.dir === s.oil.dir && D(s.us.dir)],
  ['D1 US30 sanket + sirf London 12:30-17:30 IST', s => ok(s.us) && sess.london(s.h) && D(s.us.dir)],
  ['D2 US30 sanket + sirf NY open 19:00-21:30 IST', s => ok(s.us) && sess.nyopen(s.h) && D(s.us.dir)],
  ['D3 US30 sanket + Asia 05:30-12:30 IST band', s => ok(s.us) && !sess.asia(s.h) && D(s.us.dir)],
  ['E US30 sanket + OIL ATR >= 0.10 (chaal kaafi)', s => ok(s.us) && s.atr >= 0.10 && D(s.us.dir)],
  ['F1 US30 sanket + OIL 1H trend saath', s => ok(s.us) && s.h1 === D(s.us.dir) && D(s.us.dir)],
  ['F2 US30 sanket + OIL 15m EMA20 saath', s => ok(s.us) && s.m15 === D(s.us.dir) && D(s.us.dir)],
  ['F3 OIL sanket + OIL 1H trend saath', s => ok(s.oil) && s.h1 === D(s.oil.dir) && D(s.oil.dir)],
  ['G US30 sanket conf >= 85', s => ok(s.us, 85) && D(s.us.dir)],
  ['J US30 sanket + OIL volume tez (>= 1.5x)', s => ok(s.us) && s.vr >= 1.5 && D(s.us.dir)],
  ['K OIL sanket + 1H trend + volume >= 1.2x', s => ok(s.oil) && s.h1 === D(s.oil.dir) && s.vr >= 1.2 && D(s.oil.dir)],
];
/* TP/SL ($ at 0.01 lot) aur entry */
const EXITS = [['TP 0.50 / SL 1', 0.5, 1, 0], ['TP 0.50 / SL 3', 0.5, 3, 0], ['TP 1 / SL 1', 1, 1, 0], ['TP 2 / SL 2', 2, 2, 0], ['TP 0.50 / SL 1 + pullback 0.02', 0.5, 1, 0.02]];

function run(snaps, O, OA, contract, sp){
  const k = contract * 0.01, cut = snaps.length ? snaps[Math.floor(snaps.length * 2 / 3)][0].t : 0, res = [];
  for(const [vn, f] of VARIANTS) for(const [en, tp, sl, pb] of EXITS){
    const parts = {IS: {n: 0, w: 0, usd: 0, cw: 0, cusd: 0}, OOS: {n: 0, w: 0, usd: 0, cw: 0, cusd: 0}};
    for(const pr of snaps){ const s = pr.find(x => f(x)); if(!s) continue; const d = f(s);
      const a = sim(O, OA, s.t, d, tp / k, sl / k, sp, pb && pb), b = sim(O, OA, s.t, -d, tp / k, sl / k, sp, pb && pb);
      if(!a || !b || a.skip) continue;
      const P = parts[s.t < cut ? 'IS' : 'OOS']; P.n++; P.w += a.w; P.usd += a.r * k;
      if(!b.skip){ P.cw += (a.w + b.w) / 2; P.cusd += (a.r + b.r) * k / 2 } else { P.cw += a.w / 2 + 0.25; P.cusd += a.r * k / 2 } }
    const all = {n: parts.IS.n + parts.OOS.n, w: parts.IS.w + parts.OOS.w, usd: parts.IS.usd + parts.OOS.usd, cw: parts.IS.cw + parts.OOS.cw, cusd: parts.IS.cusd + parts.OOS.cusd};
    const R = x => ({n: x.n, win: x.n ? Math.round(x.w / x.n * 100) : 0, usd: +x.usd.toFixed(2), per: x.n ? +(x.usd / x.n).toFixed(3) : 0, coinWin: x.n ? Math.round(x.cw / x.n * 100) : 0, coinUsd: +x.cusd.toFixed(2), edge: +(x.usd - x.cusd).toFixed(2)});
    res.push({variant: vn, exit: en, contract, spread: sp == null ? 'dukascopy' : sp, all: R(all), IS: R(parts.IS), OOS: R(parts.OOS)});
  }
  return res;
}

if(import.meta.url === `file://${process.argv[1]}`){
  const out = A.out || 'research/us30-oil/ideas';
  const us = readCsv(A.us30), ob = readCsv(A.oilb), oa = A.oila && fs.existsSync(A.oila) ? readCsv(A.oila) : null;
  const vol = f => { const m = new Map(); if(!f || !fs.existsSync(f)) return m; for(const ln of fs.readFileSync(f, 'utf8').split(/\r?\n/)){ const p = ln.split(','); if(p.length >= 6 && !isNaN(+p[0])) m.set(+p[0], +p[5]) } return m };
  const V = vol(A.oilb); ob.forEach(b => { b.v = V.get(b.t) || 0 });
  const t1 = Date.now(), snaps = snapshots(us, ob);
  console.log('snapshots', snaps.length, 'in', Math.round((Date.now() - t1) / 1000), 's', new Date(snaps[0][0].t).toISOString(), '->', new Date(snaps[snaps.length - 1][0].t).toISOString());
  const O = ix(ob), OA = oa ? ix(oa) : null, res = [];
  for(const c of [1000, 100]) for(const sp of [null, 0.03]) res.push(...run(snaps, O, OA, c, sp));
  fs.mkdirSync(out, {recursive: true});
  fs.writeFileSync(path.join(out, 'ideas.json'), JSON.stringify({made: new Date().toISOString(), from: new Date(snaps[0][0].t).toISOString(), to: new Date(snaps[snaps.length - 1][0].t).toISOString(), snaps: snaps.length, res}, null, 0));
  const L = ['# US30 / US OIL ⚡ — sudhaar ke idea', '', `Data ${new Date(snaps[0][0].t).toISOString().slice(0, 10)} → ${new Date(snaps[snaps.length - 1][0].t).toISOString().slice(0, 10)} (Dukascopy M1). IS = pehla 2/3, OOS = aakhri 1/3. edge = sanket $ − sikka $ (usi waqt).`, ''];
  for(const c of [1000, 100]) for(const sp of ['dukascopy', 0.03]){
    L.push(`## contract ${c} bbl · spread ${sp}`, '', '| Idea | Exit | Trade | Jeet % | $ | Sikka jeet % | edge $ | IS edge | OOS edge |', '|---|---|---|---|---|---|---|---|---|');
    res.filter(r => r.contract === c && r.spread === sp).sort((a, b) => b.all.edge - a.all.edge).forEach(r => L.push(`| ${r.variant} | ${r.exit} | ${r.all.n} | ${r.all.win} | ${r.all.usd} | ${r.all.coinWin} | ${r.all.edge} | ${r.IS.edge} (${r.IS.n}) | ${r.OOS.edge} (${r.OOS.n}) |`));
    L.push('');
  }
  fs.writeFileSync(path.join(out, 'IDEAS.md'), L.join('\n'));
  console.log('done');
}
