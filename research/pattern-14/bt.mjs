// PATTERN page (SAMUSIGNAL AI) ke 14 pattern ka asli backtest — Exness M1 data par.
// Owner (4 Dec 2026): "score nakli nahi, asli data par". Har band candle par wahi analyzeAll() chalta hai jo app chalata hai
// (wahi 250 candle ki khidki), har mila pattern (score kuch bhi) ka order (MARKET / LIMIT / STOP) M1 par simulate.
// Spread CSV se (BUY ask par bharta, SELL ask par band). Pending 4 ghante, max 24 ghante. Ek M1 me TP + SL dono = SL.
// Usage: node bt.mjs <dataDir> [SYMBOLS comma] [TFS comma]   -> stats.json + REPORT ke numbers
// Engine: PATTERN_ENGINE env ya samusignal-ai ka src/patternrules.js
import fs from 'node:fs';
import zlib from 'node:zlib';
const P = await import(process.env.PATTERN_ENGINE || '/home/claude/samusignal-ai/src/patternrules.js');

const DIR = process.argv[2] || '/tmp/m1';
const SYMS = (process.argv[3] || 'XAUUSD').split(',');
const TFS = (process.argv[4] || '5min,15min,1h').split(',');
const SEC = {'5min': 300, '15min': 900, '1h': 3600};
const WIN = 250, PEND = 4 * 3600, HOLD = 24 * 3600, DEDUP = 12;

export function loadM1(sym){
  const f = fs.readdirSync(DIR).find(x => x.toUpperCase().startsWith(sym) && x.endsWith('_M1.csv.gz'));
  if(!f) return null;
  const meta = JSON.parse(fs.readFileSync(DIR + '/' + f.replace('.csv.gz', '.json')));
  const L = zlib.gunzipSync(fs.readFileSync(DIR + '/' + f)).toString().split(/\r?\n/), pt = meta.point || Math.pow(10, -meta.digits);
  const R = [];
  for(let i = 1; i < L.length; i++){
    const p = L[i].split('\t'); if(p.length < 6) continue;
    const d = p[0].split('.'), tm = p[1].split(':');
    R.push({t: Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000, o: +p[2], h: +p[3], l: +p[4], c: +p[5], s: (+(p[8] || 0)) * pt});
  }
  return {sym, meta, m1: R, contract: meta.contract || 100};
}
export function agg(m1, sec){
  const out = []; let cur = null;
  for(const x of m1){ const b = Math.floor(x.t / sec) * sec;
    if(!cur || cur.t !== b){ cur = {t: b, o: x.o, h: x.h, l: x.l, c: x.c, s: x.s, i0: 0}; out.push(cur) }
    else{ if(x.h > cur.h) cur.h = x.h; if(x.l < cur.l) cur.l = x.l; cur.c = x.c; cur.s = x.s } }
  return out;
}
/* M1 index jahan t >= T */
function idxAt(m1, T){ let lo = 0, hi = m1.length; while(lo < hi){ const m = (lo + hi) >> 1; if(m1[m].t < T) lo = m + 1; else hi = m } return lo }

/* ek signal ko M1 par chalao. $ = 0.01 lot */
export function sim(m1, start, it, usd1){
  const s = it.dir === 'BUY' ? 1 : -1, {type, entry, sl, tp} = it.plan;
  let i = idxAt(m1, start); if(i >= m1.length) return null;
  const t0 = m1[i].t;
  let fill = null, fi = -1;
  if(type === 'MARKET'){ fill = s > 0 ? m1[i].o + m1[i].s : m1[i].o; fi = i }
  else{
    for(; i < m1.length && m1[i].t < t0 + PEND; i++){
      const b = m1[i], ask = x => x + b.s;
      const hit = s > 0 ? (type === 'LIMIT' ? ask(b.l) <= entry : ask(b.h) >= entry) : (type === 'LIMIT' ? b.h >= entry : b.l <= entry);
      if(hit){ fill = entry; fi = i; break }
    }
    if(fill === null) return {res: 'NOFILL'};
  }
  for(let j = fi; j < m1.length; j++){
    const b = m1[j];
    const hSL = s > 0 ? b.l <= sl : b.h + b.s >= sl, hTP = s > 0 ? b.h >= tp : b.l + b.s <= tp;
    if(hSL) return out('SL', sl);
    if(hTP && j > fi) return out('TP', tp);
    if(b.t - m1[fi].t >= HOLD) return out('TIME', s > 0 ? b.c : b.c + b.s);
  }
  return {res: 'OPEN'};
  function out(res, px){ const pl = s * (px - fill), risk = Math.abs(fill - sl) || 1e-9; return {res, pl: pl * usd1, r: pl / risk} }
}

export function runSym(D, tf){
  const B = agg(D.m1, SEC[tf]), usd1 = D.contract * 0.01, sigs = [], last = {};
  for(let i = WIN; i < B.length - 1; i++){
    const win = B.slice(i - WIN + 1, i + 1), close = B[i].t + SEC[tf];
    let r; try{ r = P.analyzeAll(win, {px: B[i].c, minScore: 0, now: close * 1000}) }catch(e){ continue }
    for(const it of r.list){
      const key = it.k + it.dir, L = last[key];
      if(L && i - L.i <= DEDUP && Math.abs(L.e - it.plan.entry) <= 0.15 * r.a) continue;   /* wahi setup dobara nahi gina */
      last[key] = {i, e: it.plan.entry};
      const res = sim(D.m1, close, it, usd1); if(!res || res.res === 'OPEN') continue;
      sigs.push({t: close, k: it.k, dir: it.dir, type: it.plan.type, score: it.score, rr: it.plan.rr, best: !!(r.best && r.best.k === it.k), ...res});
    }
  }
  return sigs;
}
export function summarize(sigs){
  const done = sigs.filter(x => x.res !== 'NOFILL');
  const g = arr => { const n = arr.length, w = arr.filter(x => x.pl > 0).length, net = arr.reduce((p, x) => p + x.pl, 0), R = arr.reduce((p, x) => p + x.r, 0);
    return {n, w, pct: n ? +(w / n * 100).toFixed(1) : 0, net: +net.toFixed(2), avgR: n ? +(R / n).toFixed(3) : 0} };
  const by = f => { const o = {}; done.forEach(x => (o[f(x)] = o[f(x)] || []).push(x)); return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, g(v)])) };
  const bucket = s => s >= 85 ? '85+' : s >= 70 ? '70-84' : s >= 55 ? '55-69' : '<55';
  return {all: g(done), signals: sigs.length, nofill: sigs.length - done.length, best: g(done.filter(x => x.best)),
    byPat: by(x => x.k), byPatDir: by(x => x.k + '|' + x.dir), byType: by(x => x.type), byScore: by(x => bucket(x.score)),
    byPatScore: by(x => x.k + '|' + (x.score >= 70 ? 'fit' : 'nofit'))};
}

/* app ke liye chhota record: sirf FIT (score >= 70) signal, pattern-wise. Pehla 60% (A) aur baad ka 40% (B) alag —
   ok = 30+ trade, kul औसत R >= 0.10 aur A, B dono (10+ trade) me R >= 0.05 (ek hi hisse ki kismat nahi). R = (nikasi − bharav) / risk, spread ke baad. */
export function compact(sigs, minN = 30){
  const S = sigs.filter(x => x.res !== 'NOFILL' && x.score >= 70); if(!S.length) return {n: 0, pat: {}};
  const ts = S.map(x => x.t).sort((a, b) => a - b), mid = ts[Math.floor(ts.length * 0.6)];
  const g = a => { const n = a.length; return {n, pct: n ? Math.round(a.filter(x => x.pl > 0).length / n * 100) : 0, R: n ? +(a.reduce((p, x) => p + x.r, 0) / n).toFixed(2) : 0} };
  const pat = {};
  [...new Set(S.map(x => x.k))].forEach(k => { const a = S.filter(x => x.k === k), A = g(a.filter(x => x.t < mid)), Bh = g(a.filter(x => x.t >= mid)), T = g(a);
    pat[k] = {...T, RA: A.R, nA: A.n, RB: Bh.R, nB: Bh.n, ok: T.n >= minN && T.R >= 0.1 && A.n >= 10 && Bh.n >= 10 && A.R >= 0.05 && Bh.R >= 0.05} });
  return {...g(S), pat};
}

if(import.meta.url === 'file://' + process.argv[1]){
  const APP = {v: 1, at: new Date().toISOString().slice(0, 10), engine: P.PT_VERSION, rule: 'fit (score>=70), 30+ trade, R>=0.10 kul, dono hisse (60/40) R>=0.05', data: {}, rec: {}};
  const OUT = {at: new Date().toISOString(), data: {}, res: {}};
  for(const sym of SYMS){
    const D = loadM1(sym); if(!D){ console.error('no data', sym); continue }
    OUT.data[sym] = {from: D.meta.from, to: D.meta.to, days: D.meta.days}; APP.data[sym] = {from: D.meta.from.slice(0, 10), to: D.meta.to.slice(0, 10), days: Math.round(D.meta.days)};
    for(const tf of TFS){
      const t0 = Date.now(), sigs = runSym(D, tf), S = summarize(sigs);
      OUT.res[sym + '|' + tf] = S; APP.rec[sym + '|' + tf] = compact(sigs);
      console.error(sym, tf, 'signals', sigs.length, 'done', S.all.n, 'win', S.all.pct, 'net', S.all.net, 'avgR', S.all.avgR, ((Date.now() - t0) / 1000).toFixed(1) + 's');
      if(process.env.DUMP) fs.writeFileSync(`${process.env.DUMP}/${sym}_${tf}.json`, JSON.stringify(sigs));
    }
  }
  fs.writeFileSync(process.env.OUTFILE || 'stats.json', JSON.stringify(OUT, null, 1));
  fs.writeFileSync(process.env.APPFILE || 'pattern-stats.json', JSON.stringify(APP));
}
