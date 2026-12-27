/* SAMU Backtest Lab — Screener RANK jaanch (27 Dec 2026, Ankush: "स्ट्रॉन्ग बुलिश में से सबसे ज़्यादा कौन सा पावरफुल है").
   Har 4 ghante (UTC 0/4/8/…) par saare 32 pair: jo abhi STRONG hain unki taaqat ke 5 naap. Phir dekha:
   (1) usi samay usi taraf ke STRONG pairs me No.1 (naap ke hisaab se) vs baaki — kaun aage behtar chala;
   (2) saare STRONG me naap ka upar 1/3 vs neeche 1/3.
   Nateeja = +1 / −1 ATR(1H) 24h (run.mjs jaisa, spread kaata). Chalao: node research/screener/rank.mjs data/dukascopy-scr out.json */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import {screen} from './screener.js';
const DIR = process.argv[2] || 'data/dukascopy-scr', OUT = process.argv[3] || 'research/screener/rank-results.json';
const SPREAD = {XAUUSD: 0.20, BTCUSD: 6.4, US30: 2.0, USOIL: 0.014};
const spreadOf = p => SPREAD[p] ?? (/JPY$/.test(p) ? (/^(USD|EUR)/.test(p) ? 0.012 : 0.025) : (/^(EURUSD|GBPUSD|USDCHF|USDCAD|AUDUSD|NZDUSD)$/.test(p) ? 0.00012 : 0.00025));
const load = f => { const t = zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); t.shift(); return t.map(l => { const v = l.split(',').map(Number); return {t: v[0] * 1000, o: v[1], h: v[2], l: v[3], c: v[4]} }) };
function toH1(b){ const out = []; let cur = null; for(const x of b){ const h = Math.floor(x.t / 3600e3) * 3600e3;
  if(!cur || cur.t !== h){ if(cur) out.push(cur); cur = {t: h, o: x.o, h: x.h, l: x.l, c: x.c} } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c } } if(cur) out.push(cur); return out }
function atrAt(b, i, n = 14){ let a = 0; const s = Math.max(1, i - 60); for(let k = s; k <= i; k++){ const t = Math.max(b[k].h - b[k].l, Math.abs(b[k].h - b[k - 1].c), Math.abs(b[k].l - b[k - 1].c)); a = k === s ? t : (a * (n - 1) + t) / n } return a }
function outcome(b, i, dir, atr1, sp){ const e = b[i].c, up = e + atr1, dn = e - atr1; let hit = 0, k = i;
  for(k = i + 1; k < b.length; k++){ if(b[k].t - b[i].t > 24 * 3600e3) { k--; break } const hU = b[k].h >= up, hD = b[k].l <= dn;
    if(hU && hD){ hit = -1; break } if(hU){ hit = dir; break } if(hD){ hit = -dir; break } }
  const kk = Math.min(k, b.length - 1), spA = sp / atr1;
  return {hit, res: (hit !== 0 ? hit : (b[kk].c - e) * dir / atr1) - spA} }
const FEAT = ['adx', 'er', 'mom', 'dist', 'rsi', 'combo'];
const NAME = {adx: '1H ADX (ताक़त)', er: 'साफ़ चाल (24 घंटे, efficiency)', mom: '24 घंटे की चाल (ATR में)', dist: 'EMA50 से दूरी (ATR में)', rsi: '15m RSI 50 से कितना दूर', combo: 'मिला-जुला (ADX + साफ़ चाल + 24h चाल का rank)'};
const S = {};   /* tc -> [{pair, dir, f..., hit, res}] */
for(const f of fs.readdirSync(DIR).filter(f => /_M15\.csv\.gz$/.test(f)).sort()){
  const pair = f.replace('_M15.csv.gz', ''), b = load(path.join(DIR, f)), h = toH1(b), sp = spreadOf(pair); let hi = 0;
  for(let i = 260; i < b.length - 1; i++){
    const tc = b[i].t + 900e3; while(hi < h.length && h[hi].t + 3600e3 <= tc) hi++;
    if(hi < 215 || tc % (4 * 3600e3) !== 0) continue;
    const b15 = b.slice(i - 249, i + 1), b1h = h.slice(Math.max(0, hi - 250), hi), r = screen(b15, b1h);
    if(!r.sig) continue;
    const dir = r.sig === 'BULL' ? 1 : -1, a1 = atrAt(h, hi - 1); if(!(a1 > 0)) continue;
    const c1 = b1h.map(x => x.c), L = c1.length - 1, net = Math.abs(c1[L] - c1[L - 24]); let path_ = 0; for(let k = L - 23; k <= L; k++) path_ += Math.abs(c1[k] - c1[k - 1]);
    const X = Object.fromEntries(r.checks.map(c => [c.k, c.x]));
    const row = {pair, dir, adx: X.adx.adx, er: path_ ? net / path_ : 0, mom: (c1[L] - c1[L - 24]) * dir / a1, dist: (X.trend.px - X.trend.e50) * dir / a1, rsi: (X.rsi.rsi - 50) * dir, ...outcome(b, i, dir, a1, sp)};
    (S[tc] = S[tc] || []).push(row);
  }
  console.error(pair, 'done');
}
const agg = L => { const w = L.filter(x => x.hit > 0).length, l = L.filter(x => x.hit < 0).length; return {n: L.length, winPct: +(100 * w / Math.max(1, w + l)).toFixed(1), avgR: L.length ? +(L.reduce((s, x) => s + x.res, 0) / L.length).toFixed(3) : null} };
/* combo: har samay+taraf ke andar adx, er, mom ka rank jod */
const groups = []; for(const [tc, rows] of Object.entries(S)) for(const d of [1, -1]){ const g = rows.filter(r => r.dir === d); if(g.length) groups.push({tc: +tc, d, g}) }
for(const {g} of groups){ for(const r of g) r.combo = 0; for(const k of ['adx', 'er', 'mom']){ [...g].sort((a, b) => a[k] - b[k]).forEach((r, i) => r.combo += g.length > 1 ? i / (g.length - 1) : 0.5) } }
const all = groups.flatMap(x => x.g), R = {statesAll: agg(all), groups2plus: groups.filter(x => x.g.length >= 2).length, byFeat: {}};
const P1 = Date.UTC(2025, 6, 1);
for(const k of FEAT){
  const top = [], rest = [], topA = [], restA = [], topB = [], restB = [], last = [], lastA = [], lastB = [];
  for(const {tc, g} of groups){ if(g.length < 2) continue; const s = [...g].sort((a, b) => b[k] - a[k]); top.push(s[0]); rest.push(...s.slice(1));
    if(tc < P1){ topA.push(s[0]); restA.push(...s.slice(1)) } else { topB.push(s[0]); restB.push(...s.slice(1)) }
    const z = s[s.length - 1]; last.push(z); (tc < P1 ? lastA : lastB).push(z) }
  const sorted = [...all].sort((a, b) => a[k] - b[k]), n3 = Math.floor(sorted.length / 3);
  R.byFeat[k] = {name: NAME[k], no1: agg(top), others: agg(rest), no1_A: agg(topA), others_A: agg(restA), no1_B: agg(topB), others_B: agg(restB),
    topThird: agg(sorted.slice(-n3)), bottomThird: agg(sorted.slice(0, n3)), last: agg(last), last_A: agg(lastA), last_B: agg(lastB)};
}
/* ek hi pair (dono taraf milake) — No.1 combo across both sides */
const oneTop = [], oneRest = [], oneLast = [];
for(const rows of Object.values(S)){ if(rows.length < 2) continue; const g = rows.map(r => ({...r})); for(const r of g) r.c2 = 0;
  for(const k of ['adx', 'er', 'mom']) [...g].sort((a, b) => a[k] - b[k]).forEach((r, i) => r.c2 += i / (g.length - 1));
  const s = g.sort((a, b) => b.c2 - a.c2); oneTop.push(s[0]); oneRest.push(...s.slice(1)); oneLast.push(s[s.length - 1]) }
R.singlePick = {no1: agg(oneTop), others: agg(oneRest), last: agg(oneLast)};
fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1));
