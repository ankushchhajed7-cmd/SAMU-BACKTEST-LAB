// GRID AI roop D (Ankush 23 Dec 2026): Strategy 1 = sirf BUY grid ($5 gap, har BUY alag TP $3, TP ke baad wahi level fir khulta),
// Strategy 2 = recovery SELL: 4+ BUY khule (ghate me) + H1 SuperTrend SELL -> har $5 neeche SELL 0.01 (alag TP $3); SELL ka munafa
// "recovery bank" me; bank >= sabse upar wale BUY ka ghata -> wo BUY band, bank se ghata kata.
// H1 trend BUY ho jaaye (ya koi BUY na bache) -> naye SELL band; khule SELL apne TP par ya barabari (ask <= entry) par band.
// Gold: 0.01 lot = 1 oz. Data Dukascopy XAUUSD M1 2021-01-03 -> 2026-12-04. Spread 0.20, swap 0 (Lab me Exness gold swap nahi).
// node research/grid-ai/d.mjs [--selftest]
import { aggregate, supertrendDir, atrSeries, makeLookup } from './engine.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const H = 3600000, DAY = 86400000;

export function simD(bars, cfg) {
  const s = cfg.spread, UM = cfg.unitMult || 1, tpP = 3 / UM, gap0 = 5 / UM, maxB = cfg.maxBuy || 10, maxS = cfg.maxSell || 10;
  const trig = cfg.trigger || 4, cover = cfg.cover || 1, ddCap = cfg.ddCap || 0, useS2 = cfg.s2 !== false;
  const trend = cfg.trend, gapFn = cfg.gapFn, EPS = 1e-9;
  let buys = [], sells = [];       // {e, k, tp}
  let aB = null, gB = gap0, occB = new Map(), aS = null, gS = gap0, occS = new Map(), s2on = false;
  let realized = 0, bank = 0, capPeak = 0, peak = 0, maxDD = 0, ddAt = 0, under = null, longest = 0, longestAt = null;
  const st = { buyTP: 0, sellTP: 0, sellBE: 0, bankClosed: 0, bankUsed: 0, capHits: 0, capLoss: 0, maxBuys: 0, maxSells: 0, maxLot: 0, s2Starts: 0, cover50Loss: 0 };
  const yearly = {}; let curT = 0, prevC = null, ddPauseUntil = 0;

  const floatAt = (bid) => { let f = 0; for (const p of buys) f += UM * (bid - p.e); for (const p of sells) f += UM * (p.e - bid - s); return f; };
  const lots = () => { const t = buys.length + sells.length; if (buys.length > st.maxBuys) st.maxBuys = buys.length; if (sells.length > st.maxSells) st.maxSells = sells.length; if (t > st.maxLot) st.maxLot = t; };
  function openBuy(k, bid) { const p = { e: bid + s, k }; p.tp = p.e + tpP; buys.push(p); occB.set(k, p); lots(); checkS2(bid); }
  function closeBuy(p, bid, why) {
    const pl = UM * (bid - p.e); realized += pl; buys.splice(buys.indexOf(p), 1); occB.delete(p.k);
    if (why === 'tp') st.buyTP++;
    if (buys.length === 0) { bank = 0; aB = null; occB.clear(); }
    return pl;
  }
  function openSell(k, bid) { const p = { e: bid, k, tp: bid - tpP, anc: aS }; sells.push(p); occS.set(k, p); lots(); }
  function closeSell(p, bid, why) {
    const pl = UM * (p.e - bid - s); realized += pl; sells.splice(sells.indexOf(p), 1); if (p.anc === aS) occS.delete(p.k);
    if (buys.length) bank += pl; // sirf recovery ke liye
    if (why === 'tp') st.sellTP++; else st.sellBE++;
  }
  function checkS2(bid) {
    if (!useS2) return;
    const d = trend(curT);
    if (!s2on && buys.length >= trig && d === -1) {
      const worst = Math.max(...buys.map((p) => p.e)); if (bid + s >= worst) return; // BUY ghate me hon
      s2on = true; st.s2Starts++; aS = bid; occS = new Map(); gS = gapFn ? (gapFn(curT) || gap0) : gap0;
      if (sells.length < maxS) openSell(0, bid);
    } else if (s2on && (d === 1 || buys.length === 0)) s2on = false;
  }
  function tryBank(bid) { // bank se sabse upar wala BUY katna
    for (; ;) {
      if (!buys.length || bank <= 0) return false;
      let w = buys[0]; for (const p of buys) if (p.e > w.e) w = p;
      const loss = UM * (w.e - bid); if (loss <= 0) return false;
      if (bank + EPS >= loss * cover) { const pl = closeBuy(w, bid, 'bank'); st.bankClosed++; st.bankUsed += Math.min(bank, -pl); if (cover < 1) st.cover50Loss += -pl - Math.min(bank, -pl); bank = Math.max(0, bank + pl); if (cover < 1) bank = 0; }
      else return false;
    }
  }
  function capAll(bid) { for (const p of [...buys]) closeBuy(p, bid, 'cap'); for (const p of [...sells]) closeSell(p, bid, 'cap'); bank = 0; s2on = false; aS = null; st.capHits++; ddPauseUntil = curT + DAY; capPeak = realized; }
  function walk(a, b, gapFill) {
    let cur = a; const dir = b > a ? 1 : b < a ? -1 : 0;
    for (let g = 0; g < 100000; g++) {
      if (!buys.length && curT >= ddPauseUntil) { aB = cur; occB = new Map(); gB = gapFn ? (gapFn(curT) || gap0) : gap0; openBuy(0, cur); }
      tryBank(cur);
      if (ddCap && realized + floatAt(cur) <= capPeak - ddCap) { const before = realized; capAll(cur); st.capLoss += realized - before; }
      if (dir === 0) return;
      let best = null, bt = null, ref = null;
      const better = (q) => best === null || (dir < 0 ? q > best : q < best);
      const inR = (q) => dir < 0 ? (q <= cur + EPS && q >= b - EPS) : (q >= cur - EPS && q <= b + EPS);
      if (dir < 0) {
        if (aB !== null && buys.length < maxB) { let k = Math.max(0, Math.ceil((aB - cur) / gB - 1e-7)); for (; ; k++) { const L = aB - k * gB; if (L < b - EPS) break; if (!occB.has(k)) { if (better(L)) { best = L; bt = 'ob'; ref = k; } break; } } }
        if (s2on && aS !== null && sells.length < maxS) { let k = Math.max(0, Math.ceil((aS - cur) / gS - 1e-7)); for (; ; k++) { const L = aS - k * gS; if (L < b - EPS) break; if (!occS.has(k)) { if (better(L)) { best = L; bt = 'os'; ref = k; } break; } } }
        for (const p of sells) { const q = p.tp - s; if (inR(q) && better(q)) { best = q; bt = 'stp'; ref = p; } if (!s2on) { const q2 = p.e - s; if (inR(q2) && better(q2)) { best = q2; bt = 'sbe'; ref = p; } } }
      } else {
        for (const p of buys) { if (inR(p.tp) && better(p.tp)) { best = p.tp; bt = 'btp'; ref = p; } }
        if (buys.length && bank > 0) { let w = buys[0]; for (const p of buys) if (p.e > w.e) w = p; const q = w.e - bank / (UM * cover); if (q > cur && inR(q) && better(q)) { best = q; bt = 'bank'; ref = null; } }
      }
      if (best === null) return;
      cur = best; const ex = gapFill ? b : cur;
      if (bt === 'ob') { if (!occB.has(ref) && buys.length < maxB) openBuy(ref, ex); }
      else if (bt === 'os') { if (!occS.has(ref)) openSell(ref, ex); }
      else if (bt === 'stp') closeSell(ref, ex, 'tp');
      else if (bt === 'sbe') closeSell(ref, ex, 'be');
      else if (bt === 'btp') closeBuy(ref, ex, 'tp');
      else if (bt === 'bank') tryBank(ex + 1e-7);
    }
    throw new Error('guard');
  }
  function mark(t, bid) {
    const eq = realized + floatAt(bid);
    if (eq > capPeak) capPeak = eq;
    if (eq >= peak) { if (under !== null && t - under > longest) { longest = t - under; longestAt = [under, t]; } peak = eq; under = null; }
    else { if (under === null) under = t; if (peak - eq > maxDD) { maxDD = peak - eq; ddAt = t; } }
    const y = new Date(t).getUTCFullYear(); const Y = yearly[y] || (yearly[y] = { s: eq, e: eq, pk: eq, dd: 0 });
    Y.e = eq; if (eq > Y.pk) Y.pk = eq; if (Y.pk - eq > Y.dd) Y.dd = Y.pk - eq;
  }
  for (const B of bars) {
    curT = B.t;
    if (trend(B.t) === undefined) { prevC = B.c; continue; }
    if (s2on || buys.length >= trig) checkS2(B.o);
    if (prevC !== null && prevC !== B.o) walk(prevC, B.o, true);
    const path = B.c >= B.o ? [B.o, B.l, B.h, B.c] : [B.o, B.h, B.l, B.c];
    for (let j = 0; j < 3; j++) { walk(path[j], path[j + 1], false); mark(B.t, path[j + 1]); }
    prevC = B.c;
  }
  const last = bars[bars.length - 1];
  if (under !== null && last.t - under > longest) { longest = last.t - under; longestAt = [under, last.t]; }
  const fl = floatAt(last.c);
  return { net: realized + fl, realized, openFloat: fl, openBuys: buys.length, openSells: sells.length, bankLeft: bank, maxDD, ddAt, longestUnderDays: longest / DAY, longestUnderAt: longestAt, ...st, maxLot: st.maxLot / 100, yearly };
}

function selftest() {
  const bars = []; let t = Date.UTC(2026, 0, 5, 10);
  for (const p of [100, 95, 90, 85, 80, 75, 72, 80, 90]) { bars.push({ t, o: p, h: p, l: p, c: p }); t += 60000; }
  const trend = () => -1;
  const r = simD(bars, { spread: 0, trend, s2: false });
  // BUY 100,95,90,85,80,75 khule; 72 tak; fir 80 -> 75 ka TP 78 (+3 gap me +5), 80 ka TP 83... 90: 85 TP(88)->+2.. gap fill
  if (r.maxBuys !== 6) throw new Error('st1 ' + r.maxBuys);
  const r2 = simD(bars, { spread: 0, trend });
  if (!(r2.s2Starts >= 1 && r2.sellTP >= 1)) throw new Error('st2 ' + JSON.stringify([r2.s2Starts, r2.sellTP]));
  console.log('selftest ok');
}

async function main() {
  if (process.argv.includes('--selftest')) return selftest();
  const bars = [];
  for (let y = 2021; y <= 2026; y++) {
    const lines = gunzipSync(readFileSync(join(here, `../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < lines.length; i++) { const a = lines[i].split('\t'); if (a.length < 5) continue; bars.push({ t: +a[0] * 1000, o: +a[1], h: +a[2], l: +a[3], c: +a[4] }); }
  }
  const HH = aggregate(bars, H), stH1 = supertrendDir(HH, 10, 3), atrH1 = atrSeries(HH, 14);
  const run = (c) => simD(bars, { spread: 0.20, unitMult: 1, trend: makeLookup(HH, stH1, H), ...c,
    gapFn: c.atr ? ((a) => (t) => { const v = a(t); return v ? Math.max(v, 0.5) : undefined; })(makeLookup(HH, atrH1, H)) : null });
  const list = [
    ['S1 akela (recovery nahi)', { s2: false }],
    ['D (S1 + S2)', {}],
    ['D + DD cap $1000', { ddCap: 1000 }],
    ['D + DD cap $2000', { ddCap: 2000 }],
    ['D bank 50% par kaate', { cover: 0.5 }],
    ['D trigger 6 BUY', { trigger: 6 }],
    ['D ATR H1 gap', { atr: true }],
    ['D ATR H1 gap + cap $2000', { atr: true, ddCap: 2000 }],
  ];
  const out = {}; const d = (t) => t ? new Date(t).toISOString().slice(0, 10) : '-';
  for (const [n, c] of list) {
    const r = run(c); out[n] = { cfg: c, ...r };
    const seg = (a, b) => { let p = 0; for (let y = a; y <= b; y++) if (r.yearly[y]) p += r.yearly[y].e - r.yearly[y].s; return p; };
    console.log(`${n.padEnd(26)} net ${r.net.toFixed(0).padStart(7)} (khula ${r.openFloat.toFixed(0)}, ${r.openBuys}B/${r.openSells}S) DD ${r.maxDD.toFixed(0).padStart(6)} @${d(r.ddAt)} under ${r.longestUnderDays.toFixed(0)}d ${r.longestUnderAt ? d(r.longestUnderAt[0]) + '→' + d(r.longestUnderAt[1]) : ''} maxLot ${r.maxLot.toFixed(2)} (B${r.maxBuys}/S${r.maxSells}) buyTP ${r.buyTP} sellTP ${r.sellTP} sellBE ${r.sellBE} bankKata ${r.bankClosed} cap ${r.capHits}/${r.capLoss.toFixed(0)} s2 ${r.s2Starts} | 21-23 ${seg(2021, 2023).toFixed(0)} 24-26 ${seg(2024, 2026).toFixed(0)} | ${Object.entries(r.yearly).map(([k, v]) => k + ':' + (v.e - v.s).toFixed(0)).join(' ')}`);
  }
  writeFileSync(join(here, 'results-d-gold.json'), JSON.stringify(out, null, 1));
}
main().catch((e) => { console.error(e); process.exit(1); });
