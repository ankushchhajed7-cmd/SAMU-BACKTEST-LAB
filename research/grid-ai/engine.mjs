// GRID AI engine — Ankush 23 Dec 2026
// Bhaav = bid; ask = bid + spread. BUY ask par khule, bid par band. SELL bid par khule, ask par band.
// US OIL: 0.01 lot = 10 bbl, isliye $ per unit (0.01 lot) = 10 x bhaav ka farak.
// Rules:
//  - Cycle shuru: trend (default SuperTrend M15 10/3) jis taraf, 0.01 ka pehla trade (block level 0).
//  - Grid: block ki ulti chaal me har `gapUsd` ($5 per 0.01) par fixed level, ek level par ek trade 0.01.
//    Hedge se pehle har trade ka alag TP `tpUsd` ($3). TP ke baad bhaav level par lautaa to wahi level fir khulta.
//  - Hedge: block ke khule trade 4, 8, 12... hote hi ulti taraf 50% lot (0.02, 0.04, 0.06...), purana hedge band.
//    Pehle hedge ke baad block ke alag TP hat jaate (basket mode).
//  - Cycle band: saare khule trade ka jod (floating + swap) >= basketUsd ($3) ya koi trade khula na rahe.
//  - Variant 'B': har hedge ke turant baad trend dekho; trend block ki taraf hi ho to wahi grid chale (A jaisa),
//    ulta ho to purana block ruk jaata (uske trade + hedge basket me rehte) aur trend ki taraf naya grid
//    turant market par shuru (naye block ke apne alag TP, 4 par apna 50% hedge, fir trend check...).
export const UNIT_BBL = 10;
const HOUR = 3600000, DAY = 24 * HOUR;
export const SWAP_SHORT = -0.449; // $ per raat per 0.01 lot (Exness USOILm short -44.9 points), long 0

export function rolloversBetween(a, b) { // a < 22:00 UTC <= b, Fri = 3, Sat/Sun = 0
  let n = 0;
  for (let r = Math.floor(a / DAY) * DAY + 22 * HOUR; r <= b; r += DAY) {
    if (r <= a) continue;
    const wd = new Date(r).getUTCDay();
    n += wd === 5 ? 3 : (wd === 0 || wd === 6) ? 0 : 1;
  }
  return n;
}

// ---------- indicators on a higher timeframe built from moving bars ----------
export function aggregate(bars, tfMs) {
  const out = []; let cur = null, prevC = null;
  for (const b of bars) {
    const moving = !(b.h === b.l && b.o === b.c && b.c === prevC);
    prevC = b.c;
    if (!moving) continue;
    const k = Math.floor(b.t / tfMs) * tfMs;
    if (!cur || cur.t !== k) { if (cur) out.push(cur); cur = { t: k, o: b.o, h: b.h, l: b.l, c: b.c }; }
    else { if (b.h > cur.h) cur.h = b.h; if (b.l < cur.l) cur.l = b.l; cur.c = b.c; }
  }
  if (cur) out.push(cur);
  return out;
}
function rmaATR(H, n) {
  const atr = new Array(H.length).fill(NaN); let a = 0;
  for (let i = 0; i < H.length; i++) {
    const tr = i === 0 ? H[i].h - H[i].l : Math.max(H[i].h - H[i].l, Math.abs(H[i].h - H[i - 1].c), Math.abs(H[i].l - H[i - 1].c));
    if (i < n) { a += tr; if (i === n - 1) { a /= n; atr[i] = a; } }
    else { a = (a * (n - 1) + tr) / n; atr[i] = a; }
  }
  return atr;
}
export function supertrendDir(H, n = 10, m = 3) {
  const atr = rmaATR(H, n), dir = new Array(H.length).fill(0);
  let fu = NaN, fl = NaN, d = 1;
  for (let i = 0; i < H.length; i++) {
    if (isNaN(atr[i])) continue;
    const hl2 = (H[i].h + H[i].l) / 2, bu = hl2 + m * atr[i], bl = hl2 - m * atr[i];
    const pc = i > 0 ? H[i - 1].c : H[i].c;
    fu = (isNaN(fu) || bu < fu || pc > fu) ? bu : fu;
    fl = (isNaN(fl) || bl > fl || pc < fl) ? bl : fl;
    if (d === 1 && H[i].c < fl) d = -1; else if (d === -1 && H[i].c > fu) d = 1;
    dir[i] = d;
  }
  return dir;
}
export function emaDir(H, n) {
  const dir = new Array(H.length).fill(0); let e = NaN; const k = 2 / (n + 1);
  for (let i = 0; i < H.length; i++) {
    e = isNaN(e) ? H[i].c : e + k * (H[i].c - e);
    if (i >= n) dir[i] = H[i].c >= e ? 1 : -1;
  }
  return dir;
}
export function adxDir(H, n = 14, th = 20) { // ADX >= th: +DI>-DI = 1, ulta -1; kamzor = 0 (cycle nahi)
  const dir = new Array(H.length).fill(0); let trS = 0, pS = 0, mS = 0, adx = NaN, dxSum = 0, cnt = 0;
  for (let i = 1; i < H.length; i++) {
    const up = H[i].h - H[i - 1].h, dn = H[i - 1].l - H[i].l;
    const pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0;
    const tr = Math.max(H[i].h - H[i].l, Math.abs(H[i].h - H[i - 1].c), Math.abs(H[i].l - H[i - 1].c));
    if (i <= n) { trS += tr; pS += pdm; mS += mdm; if (i < n) continue; }
    else { trS = trS - trS / n + tr; pS = pS - pS / n + pdm; mS = mS - mS / n + mdm; }
    const pdi = trS ? 100 * pS / trS : 0, mdi = trS ? 100 * mS / trS : 0;
    const dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
    if (isNaN(adx)) { dxSum += dx; cnt++; if (cnt === n) adx = dxSum / n; continue; }
    adx = (adx * (n - 1) + dx) / n;
    dir[i] = adx >= th ? (pdi > mdi ? 1 : -1) : 0;
  }
  return dir;
}
export function atrSeries(H, n = 14) { return rmaATR(H, n); }
export function adxSeries(H, n = 14) { // ADX value per bar (NaN warmup)
  const v = new Array(H.length).fill(NaN); let trS = 0, pS = 0, mS = 0, adx = NaN, dxSum = 0, cnt = 0;
  for (let i = 1; i < H.length; i++) {
    const up = H[i].h - H[i - 1].h, dn = H[i - 1].l - H[i].l;
    const pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0;
    const tr = Math.max(H[i].h - H[i].l, Math.abs(H[i].h - H[i - 1].c), Math.abs(H[i].l - H[i - 1].c));
    if (i <= n) { trS += tr; pS += pdm; mS += mdm; if (i < n) continue; }
    else { trS = trS - trS / n + tr; pS = pS - pS / n + pdm; mS = mS - mS / n + mdm; }
    const pdi = trS ? 100 * pS / trS : 0, mdi = trS ? 100 * mS / trS : 0;
    const dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
    if (isNaN(adx)) { dxSum += dx; cnt++; if (cnt === n) { adx = dxSum / n; v[i] = adx; } continue; }
    adx = (adx * (n - 1) + dx) / n; v[i] = adx;
  }
  return v;
}

// value at time t from the last CLOSED bar of tf series H (bar k closes at H[k].t + tfMs)
export function makeLookup(H, vals, tfMs) {
  let j = -1;
  return (t) => { // t must be non-decreasing
    while (j + 1 < H.length && H[j + 1].t + tfMs <= t) j++;
    return j >= 0 ? vals[j] : undefined;
  };
}

// ---------- simulator ----------
export function simulate(bars, cfg) {
  const UM = cfg.unitMult || UNIT_BBL; // $ per 0.01 lot per 1.0 bhaav chaal (US OIL 10, gold 1)
  const s = cfg.spread, gapP0 = cfg.gapUsd / UM, tpP = cfg.tpUsd / UM, target = cfg.basketUsd;
  const swS = cfg.swapShort ?? SWAP_SHORT, swL = cfg.swapLong ?? 0;
  const swapOn = cfg.swap !== false, variant = cfg.variant || 'A', hedgeEvery = cfg.hedgeEvery || 4;
  const trend = cfg.trend, gapFn = cfg.gapFn; // trend(t) -> 1/-1/0 ; gapFn(t) -> price gap or undefined
  const hedgeRatio = cfg.hedgeRatio || 0.5, maxLevels = cfg.maxLevels || Infinity, lossCap = cfg.lossCap || 0;
  const stepTP = cfg.stepTP || null; // [[minOpenInBlock, target], ...] e.g. [[12,0],[8,1]]
  const bNewTP = cfg.bNewTP === true; // B: naye block ke alag TP (purana padhna) ya basket mode (default)
  const news = cfg.news || null; let ni = 0; // sorted [start,end] ms windows: is dauraan naya grid trade nahi
  const inNews = (t) => { if (!news) return false; while (ni < news.length && news[ni][1] < t) ni++; return ni < news.length && news[ni][0] <= t; };
  const targetNow = () => { if (!stepTP) return target; let mx = 0; for (const b of blocks) if (b.open > mx) mx = b.open; for (const [n, v] of stepTP) if (mx >= n) return v; return target; };
  // v2 / C (23 Dec): startOk(t) cycle shuru kab, addOk(t) naya level kab, flipStop(t) H1 trend (poore level + ulta = cycle band),
  // basketFrom2 = doosre trade se hi basket (alag TP sirf akele trade par)
  const startOk = cfg.startOk || null, addOk = cfg.addOk || null, flipStop = cfg.flipStop || null, basketFrom2 = cfg.basketFrom2 === true;
  const EPS = 1e-9;

  let pos = [];           // {side, u, e, tp, blk, k, swap}
  let blocks = [];        // {side, A, gap, occ: Map k->pos, open, hedgeN, hedge, frozen, indTP}
  let Ub = 0, Us = 0, C = 0; // basket f(bid) = C + 10*(Ub-Us)*bid
  let realized = 0, inCycle = false, cyc = null, lastT = null, prevC = null;
  const cyc0 = { capped: 0 };
  const R = { cycles: [], maxUnits: 0, maxTrades: 0, maxSideUnits: 0, maxBlocks: 0, hedgeCycles: 0 };
  let peak = 0, maxDD = 0, ddPeakT = null, underStart = null, longestUnder = 0, longestUnderAt = null;
  const yearly = {};

  const f = (bid) => C + UM * (Ub - Us) * bid;
  function addPos(p) {
    pos.push(p);
    if (p.side > 0) { Ub += p.u; C += -UM * p.u * p.e; } else { Us += p.u; C += UM * p.u * (p.e - s); }
    C += p.swap;
    let tu = 0, bu = 0, su = 0; for (const q of pos) { tu += q.u; if (q.side > 0) bu += q.u; else su += q.u; }
    if (tu > R.maxUnits) R.maxUnits = tu;
    if (pos.length > R.maxTrades) R.maxTrades = pos.length;
    const side = Math.max(bu, su); if (side > R.maxSideUnits) R.maxSideUnits = side;
    if (tu > cyc.maxUnits) cyc.maxUnits = tu;
  }
  function closePos(p, bid) {
    const pl = p.side > 0 ? UM * p.u * (bid - p.e) : UM * p.u * (p.e - bid - s);
    realized += pl + p.swap; cyc.pl += pl + p.swap;
    if (p.side > 0) { Ub -= p.u; C -= -UM * p.u * p.e; } else { Us -= p.u; C -= UM * p.u * (p.e - s); }
    C -= p.swap;
    pos.splice(pos.indexOf(p), 1);
    if (p.k >= 0) { const b = blocks[p.blk]; b.occ.delete(p.k); b.open--; }
  }
  function openAt(bi, k, bid) {
    const b = blocks[bi];
    const e = b.side > 0 ? bid + s : bid;
    const p = { side: b.side, u: b.lot, e, tp: null, blk: bi, k, swap: 0 };
    if (b.indTP) p.tp = b.side > 0 ? e + tpP : e - tpP; // sell TP on ask scale
    b.occ.set(k, p); b.open++; addPos(p);
    if (basketFrom2 && b.indTP && b.open >= 2) { b.indTP = false; for (const q of b.occ.values()) q.tp = null; }
    if (b.open === hedgeEvery * (b.hedgeN + 1)) placeHedge(bi, bid);
  }
  function newBlock(side, bid, t, lot = 1, immediate = true, gapOverride = 0) {
    const g = gapOverride || (gapFn ? gapFn(t) : gapP0);
    blocks.push({ side, A: bid, gap: g > 0 ? g : gapP0, occ: new Map(), open: 0, hedgeN: 0, hedge: null, frozen: false, indTP: blocks.length === 0 || bNewTP, lot, grp: false });
    if (blocks.length > cyc.blocks) cyc.blocks = blocks.length;
    if (lot > cyc.maxBlockLot) cyc.maxBlockLot = lot;
    if (immediate) openAt(blocks.length - 1, 0, bid);
  }
  let curT = 0;
  function placeHedge(bi, bid) {
    const b = blocks[bi];
    b.hedgeN++; cyc.hedges++;
    if (b.indTP) { b.indTP = false; for (const p of b.occ.values()) p.tp = null; }
    if (b.hedge) closePos(b.hedge, bid);
    const hs = -b.side, u = Math.max(1, Math.round(b.open * b.lot * hedgeRatio));
    const h = { side: hs, u, e: hs > 0 ? bid + s : bid, tp: null, blk: bi, k: -1, swap: 0 };
    b.hedge = h; addPos(h);
    if (variant === 'B') {
      const d = trend(curT);
      if (d && d !== b.side) { b.frozen = true; newBlock(d, bid, curT); }
    } else if (variant === 'C') {
      // C: block ruk jaata, uske trade ka common TP (group +$3), hedge rehta. Trend wahi -> agla level se naya block (same lot);
      // trend ulta -> trend ki taraf turant naya block, lot dugna.
      b.frozen = true; b.grp = true;
      const d = trend(curT) || b.side;
      if (d === b.side) { let kmax = 0; for (const k of b.occ.keys()) if (k > kmax) kmax = k; newBlock(b.side, b.A - b.side * (kmax + 1) * b.gap, curT, b.lot, false, b.gap); }
      else newBlock(d, bid, curT, b.lot * 2, true);
    }
  }
  function endCycle(bid, t, why) {
    for (const p of pos.slice()) closePos(p, bid);
    cyc.end = t; cyc.why = why; R.cycles.push(cyc);
    if (cyc.hedges > 0) R.hedgeCycles++;
    pos = []; blocks = []; Ub = Us = 0; C = 0; inCycle = false; cyc = null;
  }
  // walk bid from a to b; returns true if cycle ended
  function walk(a, bEnd, t, gapFill) {
    let cur = a; const dir = bEnd > a ? 1 : bEnd < a ? -1 : 0;
    for (let guard = 0; guard < 100000; guard++) {
      if (!inCycle) return true;
      if (pos.length === 0) { endCycle(cur, t, 'flat'); return true; }
      const tg = targetNow();
      if (f(cur) >= tg - EPS) { endCycle(cur, t, 'basket'); return true; }
      if (lossCap && f(cur) <= -lossCap + EPS) { endCycle(cur, t, 'cap'); cyc0.capped++; return true; }
      if (dir === 0) return false;
      const newsNow = inNews(t) || (addOk && !addOk(t));
      // group TP (C): rukay block ke apne trade ka jod >= basketUsd
      for (const B of blocks) {
        if (!B.grp || B.open === 0) continue;
        let K = 0, Cb = 0;
        for (const p of B.occ.values()) { K += p.side * p.u; Cb += (p.side > 0 ? -UM * p.u * p.e : UM * p.u * (p.e - s)) + p.swap; }
        K *= UM; B._K = K; B._C = Cb;
        if (Cb + K * cur >= target - EPS) { for (const p of [...B.occ.values()]) closePos(p, cur); B._hit = true; }
      }
      if (blocks.some((B) => B._hit)) { for (const B of blocks) B._hit = false; continue; }
      let best = null, bt = null, bref = null;
      const better = (q) => best === null || (dir < 0 ? q > best : q < best);
      const inRange = (q) => dir < 0 ? (q <= cur + EPS && q >= bEnd - EPS) : (q >= cur - EPS && q <= bEnd + EPS);
      // grid levels
      for (let bi = 0; bi < blocks.length; bi++) {
        const B = blocks[bi]; if (B.frozen || newsNow || B.open >= maxLevels) continue;
        if (B.side > 0 && dir < 0) { // levels A - k g, crossing downward
          let k = Math.max(0, Math.ceil((B.A - cur) / B.gap - 1e-7));
          for (; ; k++) {
            const L = B.A - k * B.gap; if (L < bEnd - EPS) break;
            if (!B.occ.has(k)) { if (better(L)) { best = L; bt = 'lvl'; bref = [bi, k]; } break; }
          }
        } else if (B.side < 0 && dir > 0) {
          let k = Math.max(0, Math.ceil((cur - B.A) / B.gap - 1e-7));
          for (; ; k++) {
            const L = B.A + k * B.gap; if (L > bEnd + EPS) break;
            if (!B.occ.has(k)) { if (better(L)) { best = L; bt = 'lvl'; bref = [bi, k]; } break; }
          }
        }
      }
      // individual TPs
      for (const p of pos) {
        if (p.tp === null) continue;
        if (p.side > 0 && dir > 0) { const q = p.tp; if (inRange(q) && better(q)) { best = q; bt = 'tp'; bref = p; } }
        else if (p.side < 0 && dir < 0) { const q = p.tp - s; if (inRange(q) && better(q)) { best = q; bt = 'tp'; bref = p; } }
      }
      for (let bi = 0; bi < blocks.length; bi++) {
        const B = blocks[bi]; if (!B.grp || B.open === 0 || !B._K) continue;
        if ((dir > 0 && B._K > 0) || (dir < 0 && B._K < 0)) { const q = (target - B._C) / B._K; if (inRange(q) && better(q)) { best = q; bt = 'grp'; bref = B; } }
      }
      // basket crossing
      const K = UM * (Ub - Us);
      if ((dir > 0 && K > 0) || (dir < 0 && K < 0)) {
        const q = (tg - C) / K; if (inRange(q) && better(q)) { best = q; bt = 'bsk'; bref = null; }
      }
      if (lossCap && ((dir > 0 && K < 0) || (dir < 0 && K > 0))) {
        const q = (-lossCap - C) / K; if (inRange(q) && better(q)) { best = q; bt = 'cap'; bref = null; }
      }
      if (best === null) return false;
      cur = best; const ex = gapFill ? bEnd : cur; // gap me bhaav seedha open par: bharaai open par
      if (bt === 'lvl') { const B = blocks[bref[0]]; if (!B.frozen && !B.occ.has(bref[1])) openAt(bref[0], bref[1], ex); }
      else if (bt === 'tp') closePos(bref, ex);
      else if (bt === 'grp') { for (const p of [...bref.occ.values()]) closePos(p, ex); }
      else if (bt === 'cap') { endCycle(ex, t, 'cap'); cyc0.capped++; return true; }
      else { endCycle(ex, t, 'basket'); return true; }
    }
    throw new Error('walk guard');
  }
  function mark(t, bid) {
    const eq = realized + (inCycle ? f(bid) : 0);
    if (eq >= peak) {
      if (underStart !== null) { const d = t - underStart; if (d > longestUnder) { longestUnder = d; longestUnderAt = [underStart, t]; } }
      peak = eq; underStart = null;
    } else {
      if (underStart === null) underStart = t;
      if (peak - eq > maxDD) { maxDD = peak - eq; ddPeakT = t; }
    }
    if (inCycle) { const fl = f(bid); if (fl < cyc.minFloat) { cyc.minFloat = fl; cyc.minAt = t; } }
    const y = new Date(t).getUTCFullYear(); const Y = yearly[y] || (yearly[y] = { startEq: null, endEq: 0, peak: -Infinity, dd: 0 });
    if (Y.startEq === null) Y.startEq = eq; Y.endEq = eq; if (eq > Y.peak) Y.peak = eq; if (Y.peak - eq > Y.dd) Y.dd = Y.peak - eq;
  }

  for (let i = 0; i < bars.length; i++) {
    const B = bars[i]; curT = B.t;
    if (lastT !== null && swapOn && pos.length) {
      const n = rolloversBetween(lastT, B.t);
      if (n) for (const p of pos) { const sw = (p.side < 0 ? swS : swL) * p.u * n; if (sw) { p.swap += sw; C += sw; } }
    }
    lastT = B.t;
    if (inCycle && flipStop) { // poore level + H1 trend ulta -> poori cycle band
      const ft = flipStop(B.t);
      for (const bk of blocks) if (!bk.frozen && bk.open >= maxLevels && ft === -bk.side) { endCycle(B.o, B.t, 'flip'); cyc0.flipped = (cyc0.flipped || 0) + 1; break; }
      if (!inCycle) { prevC = B.c; mark(B.t, B.c); continue; }
    }
    if (!inCycle) {
      if (cfg.from && B.t < cfg.from) continue;
      if (startOk && !startOk(B.t)) { prevC = B.c; mark(B.t, B.c); continue; }
      const d = trend(B.t);
      if (d === 1 || d === -1) {
        inCycle = true;
        cyc = { start: B.t, side: d, pl: 0, hedges: 0, blocks: 0, minFloat: 0, minAt: B.t, maxUnits: 0, maxBlockLot: 1 };
        newBlock(d, B.o, B.t);
      }
    }
    if (inCycle && prevC !== null && prevC !== B.o) walk(prevC, B.o, B.t, true);
    if (inCycle) {
      const path = B.c >= B.o ? [B.o, B.l, B.h, B.c] : [B.o, B.h, B.l, B.c];
      for (let j = 0; j < 3 && inCycle; j++) { walk(path[j], path[j + 1], B.t); mark(B.t, path[j + 1]); }
    } else mark(B.t, B.c);
    if (inCycle && blocks.length > R.maxBlocks) R.maxBlocks = blocks.length;
    prevC = B.c;
  }
  const lastBid = bars[bars.length - 1].c;
  const openFloat = inCycle ? f(lastBid) : 0;
  if (underStart !== null) { const d = bars[bars.length - 1].t - underStart; if (d > longestUnder) { longestUnder = d; longestUnderAt = [underStart, bars[bars.length - 1].t]; } }
  const cl = R.cycles;
  let worst = null, longest = null;
  for (const c of cl) { if (!worst || c.minFloat < worst.minFloat) worst = c; if (!longest || c.end - c.start > longest.end - longest.start) longest = c; }
  const openCyc = inCycle ? { start: cyc.start, minFloat: cyc.minFloat, minAt: cyc.minAt, float: openFloat, hedges: cyc.hedges, maxUnits: cyc.maxUnits, days: (bars[bars.length - 1].t - cyc.start) / DAY } : null;
  if (openCyc && (!worst || openCyc.minFloat < worst.minFloat)) worst = { ...openCyc, open: true };
  return {
    net: realized + openFloat, realized, openFloat, cycles: cl.length, capped: cyc0.capped, flipped: cyc0.flipped || 0,
    flipLoss: cl.filter((c) => c.why === 'flip').reduce((a, c) => a + c.pl, 0),
    maxBlockLot: Math.max(0, ...cl.map((c) => c.maxBlockLot || 1), inCycle ? cyc.maxBlockLot : 0) / 100,
    capLoss: cl.filter((c) => c.why === 'cap').reduce((a, c) => a + c.pl, 0),
    hedgeCycles: R.hedgeCycles, maxDD, ddAt: ddPeakT, longestUnderDays: longestUnder / DAY, longestUnderAt,
    maxLot: R.maxUnits / 100, maxSideLot: R.maxSideUnits / 100, maxTrades: R.maxTrades, maxBlocks: R.maxBlocks,
    worst: worst && { start: worst.start, minFloat: worst.minFloat, minAt: worst.minAt, open: !!worst.open, maxLot: (worst.maxUnits || 0) / 100 },
    longestCycleDays: longest ? (longest.end - longest.start) / DAY : 0,
    openCycle: openCyc, yearly,
  };
}

export async function loadCsvGz(path) {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const txt = gunzipSync(readFileSync(path)).toString();
  const lines = txt.split('\n'); const out = [];
  for (let i = 1; i < lines.length; i++) {
    const L = lines[i]; if (!L) continue;
    const a = L.split(','); out.push({ t: +a[0], o: +a[1], h: +a[2], l: +a[3], c: +a[4] });
  }
  return out;
}
