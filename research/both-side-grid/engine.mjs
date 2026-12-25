// BOTH-SIDE $1 GRID (Ankush 25 Dec 2026) — simulator
// Niyam: cycle ka pehla trade BUY 0.01. Bhaav har $step upar naye level par BUY 0.01, har $step neeche naye level par SELL 0.01.
// Koi SL nahi. Saare khule trade (BUY + SELL + swap) ka kul >= +lockUsd hote hi lock, phir trailing (peak - trailUsd, kam se kam lock),
// kul >= +tpUsd par turant sab band. Band hote hi nayi cycle (naya BUY) usi bhaav par.
// Roop 'A' (pakki seedhi, Ankush ki misaal): levels pehle BUY ke bhaav se tay; BUY sirf sabse upar wale BUY se +step par,
//   SELL sirf sabse neeche wale SELL (shuru me pehle BUY) se -step par. Har level cycle me ek hi baar.
// Roop 'B' (doosra padhna): pichhle kisi bhi trade se +step = BUY, -step = SELL (zig-zag).
// Bhaav bid me. BUY = ask (bid+spread) par khule, bid par band. SELL = bid par khule, ask par band.
// M1 candle ke andar O→L→H→C (hari) / O→H→L→C (laal); candle ke beech gap par sab level open bhaav par.
// Kul (basket) bhaav ka seedha (linear) function hai jab tak naya trade na khule → TP / lock / trailing ka sahi bhaav nikalta hai.
const DAY = 86400000, HOUR = 3600000;

export function rollovers(a, b, tripleDay) { // a < 22:00 UTC <= b; tripleDay din = 3, Sat/Sun = 0
  let n = 0;
  for (let r = Math.floor(a / DAY) * DAY + 22 * HOUR; r <= b; r += DAY) {
    if (r <= a) continue;
    const wd = new Date(r).getUTCDay();
    n += wd === tripleDay ? 3 : (wd === 0 || wd === 6) ? 0 : 1;
  }
  return n;
}

export function simulate(bars, cfg) {
  const M = cfg.unit;            // $ per 1.00 bhaav per 0.01 lot (gold 1, oil 10)
  const s = cfg.spread, step = cfg.step;
  const lock = cfg.lockUsd ?? 0.25, tp = cfg.tpUsd ?? 0.50, trail = cfg.trailUsd ?? 0.10;
  const swL = cfg.swapLong || 0, swS = cfg.swapShort || 0, triple = cfg.tripleDay ?? 5;
  const variant = cfg.variant || 'A', maxTrades = cfg.maxTrades || Infinity, lossCap = cfg.lossCap || 0;
  const from = cfg.from || 0, to = cfg.to || Infinity;
  // Roop C (Ankush 25 Dec, doosra badlaav): pehla SELL pehle BUY se sellGap kadam neeche (3 = $3), phir har kadam.
  // SELL shuru hone ke baad (agar tab tak koi aur BUY nahi) BUY ki seedhi pehle BUY se buyBack kadam neeche se: 99, 100, 101…
  // buyReuse = false: 100 wala level pehle BUY ka maana, yaani 99 ke baad seedha 101.
  const sellGap = cfg.sellGap ?? 3, buyBack = cfg.buyBack ?? 1, buyReuse = cfg.buyReuse ?? true;
  const ladder = variant === 'A' || variant === 'C' || variant === 'D';
  // Roop D (Ankush 25 Dec, teesra): seedhi roop A jaisi (SELL pehle BUY se sellGap neeche se), par har naye level par lot =
  // max(0.01, doosri taraf ka kul − is taraf ka kul) → palatne ka pehla trade dono taraf barabar kar deta hai, phir 0.01.
  const maxLotU = cfg.maxLot ? Math.round(cfg.maxLot * 100) : 0;
  let anchor = 0, backPending = false;
  const EPS = 1e-9;

  let realized = 0;
  let K = 0, Cst = 0, nB = 0, nS = 0, nT = 0;  // nB / nS = 0.01 ki ikaai, nT = trade ginti  // basket(p) = K*M*p + Cst  (Cst me swap bhi)
  let hiLvl = 0, loLvl = 0, lastLvl = 0;
  let inCycle = false, armed = false, peak = -Infinity;
  let cyc = null;
  const cycles = [];
  let eqPeak = 0, maxDD = 0, ddPeakT = 0, ddTroughT = 0, worstEq = 0, under = null, longestUnder = 0;
  let maxTrades_ = 0, maxGross = 0, maxNet = 0, maxBuys = 0, maxSells = 0;
  const yearly = {};
  const bk = (p) => K * M * p + Cst;

  function open(side, lvl, fillBid, t, u = 1) {
    if (nT >= maxTrades || (maxLotU && nB + nS + u > maxLotU)) return false;
    if (side > 0) { K += u; Cst -= M * u * (fillBid + s); nB += u; }
    else { K -= u; Cst += M * u * (fillBid - s); nS += u; }   // close at ask = p + s
    lastLvl = lvl; nT++;
    const n = nT;
    if (n > maxTrades_) maxTrades_ = n;
    if (nB + nS > maxGross) maxGross = nB + nS;
    if (nB + nS > cyc.maxGross) cyc.maxGross = nB + nS;
    if (Math.abs(K) > maxNet) maxNet = Math.abs(K);
    if (nB > maxBuys) maxBuys = nB; if (nS > maxSells) maxSells = nS;
    if (n > cyc.maxTrades) cyc.maxTrades = n;
    return true;
  }
  function startCycle(p, t) {
    inCycle = true; armed = false; peak = -Infinity; K = 0; Cst = 0; nB = 0; nS = 0; nT = 0;
    cyc = { start: t, startP: p, minFloat: 0, minAt: t, maxTrades: 0, maxGross: 0 };
    hiLvl = p; loLvl = p; lastLvl = p; anchor = p; backPending = false;
    if (variant === 'C' || variant === 'D') loLvl = p - (sellGap - 1) * step;
    open(1, p, p, t);
  }
  function endCycle(p, t, why, value) {
    const v = value ?? bk(p);
    realized += v;
    cycles.push({ start: cyc.start, end: t, pl: v, why, minFloat: cyc.minFloat, minAt: cyc.minAt, maxTrades: cyc.maxTrades, maxGross: cyc.maxGross });
    inCycle = false;
  }
  function mark(t, p) {
    const fl = inCycle ? bk(p) : 0;
    const eq = realized + fl;
    if (inCycle && fl < cyc.minFloat) { cyc.minFloat = fl; cyc.minAt = t; }
    if (eq >= eqPeak) {
      if (under !== null && t - under > longestUnder) longestUnder = t - under;
      eqPeak = eq; under = null;
    } else {
      if (under === null) under = t;
      if (eqPeak - eq > maxDD) { maxDD = eqPeak - eq; ddPeakT = under; ddTroughT = t; }
    }
    if (eq < worstEq) worstEq = eq;
    const y = new Date(t).getUTCFullYear();
    const Y = yearly[y] || (yearly[y] = { startEq: eq, endEq: eq, peak: eq, dd: 0 });
    Y.endEq = eq; if (eq > Y.peak) Y.peak = eq; if (Y.peak - eq > Y.dd) Y.dd = Y.peak - eq;
  }
  // Ek seedhe tukde a→b par (K bina badle) basket ki jaanch. Lautata: null (kuch nahi) ya {p} jahan cycle band hui.
  function checkSeg(a, b, t) {
    const va = bk(a), vb = bk(b);
    if (lossCap && vb <= -lossCap + EPS && va > -lossCap) { // nuksaan ki hadd
      const p = K ? (-lossCap - Cst) / (K * M) : b;
      return { p, why: 'cap', value: -lossCap };
    }
    if (lossCap && va <= -lossCap) return { p: a, why: 'cap', value: va };
    if (vb > va) { // upar ja raha
      if (vb >= tp - EPS) { const p = K ? (tp - Cst) / (K * M) : b; return { p, why: 'tp', value: Math.max(tp, va) }; }
      if (vb > peak) peak = vb;
      if (vb >= lock - EPS) armed = true;
      return null;
    } else if (vb < va) { // neeche
      if (armed) {
        const floor = Math.max(lock, peak - trail);
        if (va <= floor + EPS) return { p: a, why: 'trail', value: va };
        if (vb <= floor + EPS) { const p = K ? (floor - Cst) / (K * M) : b; return { p, why: 'trail', value: floor }; }
      }
      return null;
    }
    return null;
  }
  function nextLevels() {
    if (ladder) return { up: hiLvl + step, dn: loLvl - step };
    return { up: lastLvl + step, dn: lastLvl - step };
  }
  // ek level: trade kholo (hadd bhari ho to sirf level aage badhao)
  function hitLevel(dir, L, fillBid, t) {
    const u = variant === 'D' ? Math.max(1, dir > 0 ? nS - nB : nB - nS) : 1;
    open(dir, L, fillBid, t, u);
    if (ladder) { if (dir > 0) hiLvl = L; else loLvl = L; }
    if (variant === 'C') {
      if (dir < 0 && nS === 1 && hiLvl === anchor) { hiLvl = anchor - (buyBack + 1) * step; backPending = !buyReuse; }
      else if (dir > 0 && backPending && L >= anchor - buyBack * step - 1e-9) { backPending = false; if (hiLvl < anchor) hiLvl = anchor; }
    }
    lastLvl = L;
  }
  // bhaav a se b tak chalna (gap = true: beech ke sab level b par bhare)
  function walk(a, b, t, gap) {
    let cur = a, guard = 0;
    while (guard++ < 1000000) {
      if (!inCycle) { if (t >= from && t < to) startCycle(cur, t); else return; }
      if (cur === b) return;
      const { up, dn } = nextLevels();
      const dir = b > cur ? 1 : -1;
      const lvl = dir > 0 ? up : dn;
      const reach = dir > 0 ? (lvl <= b + EPS) : (lvl >= b - EPS);
      if (gap) {
        const r = checkSeg(cur, b, t);
        if (r) { endCycle(b, t, r.why, bk(b)); cur = b; mark(t, cur); continue; }
        cur = b;
        let L = lvl;
        while (dir > 0 ? L <= b + EPS : L >= b - EPS) { hitLevel(dir, L, b, t); L += dir * step; }
        mark(t, cur);
        return;
      }
      const tgt = reach ? lvl : b;
      const r = checkSeg(cur, tgt, t);
      if (r) { endCycle(r.p, t, r.why, r.value); cur = r.p; mark(t, cur); continue; }
      cur = tgt; mark(t, cur);
      if (reach) hitLevel(dir, lvl, lvl, t);
    }
    throw new Error('walk loop');
  }

  let prevC = null, lastT = null, lastBar = bars[0];
  for (let i = 0; i < bars.length; i++) {
    const B = bars[i];
    if (B.t >= to) break;
    lastBar = B;
    if (lastT !== null && inCycle && (swL || swS)) {
      const n = rollovers(lastT, B.t, triple);
      if (n) Cst += (nB * swL + nS * swS) * n;
    }
    lastT = B.t;
    if (prevC !== null && inCycle && prevC !== B.o) walk(prevC, B.o, B.t, true);
    if (B.t >= from && !inCycle) startCycle(B.o, B.t);
    const up = cfg.path === 'rev' ? B.c < B.o : B.c >= B.o; // 'rev' = ulta kram (jaanch ke liye)
    const path = up ? [B.o, B.l, B.h, B.c] : [B.o, B.h, B.l, B.c];
    if (B.t >= from) for (let j = 0; j < 3; j++) walk(path[j], path[j + 1], B.t, false);
    mark(B.t, B.c);
    prevC = B.c;
  }

  const openFloat = inCycle ? bk(lastBar.c) : 0;
  const endT = lastBar.t;
  if (under !== null && endT - under > longestUnder) longestUnder = endT - under;
  const closed = cycles.length, wins = cycles.filter((c) => c.pl > 0).length;
  let worst = null, longest = null;
  for (const c of cycles) { if (!worst || c.minFloat < worst.minFloat) worst = c; if (!longest || c.end - c.start > longest.end - longest.start) longest = c; }
  const openCyc = inCycle ? { start: cyc.start, minFloat: cyc.minFloat, minAt: cyc.minAt, float: openFloat, trades: nT, buys: nB, sells: nS, maxGross: cyc.maxGross, days: (endT - cyc.start) / DAY, open: true } : null;
  if (openCyc && (!worst || openCyc.minFloat < worst.minFloat)) worst = openCyc;
  const longestDays = Math.max(longest ? (longest.end - longest.start) / DAY : 0, openCyc ? openCyc.days : 0);
  const capCycles = cycles.filter((c) => c.why === 'cap');
  const days = (c) => (c.end - c.start) / DAY;
  const stuck = (d) => cycles.filter((c) => days(c) >= d).length + (openCyc && openCyc.days >= d ? 1 : 0);
  return {
    net: realized + openFloat, realized, openFloat, closed, wins, winPct: closed ? 100 * wins / closed : 0,
    capCount: capCycles.length, capLoss: capCycles.reduce((a, c) => a + c.pl, 0),
    maxDD, ddPeakT, ddTroughT, worstEq, longestUnderDays: longestUnder / DAY,
    maxTrades: maxTrades_, maxLot: maxGross / 100, maxNetLot: maxNet / 100, maxBuys, maxSells,
    worst: worst && { start: worst.start, minFloat: worst.minFloat, minAt: worst.minAt, open: !!worst.open, maxTrades: worst.maxTrades ?? worst.trades, maxLot: (worst.maxGross ?? (worst.buys + worst.sells)) / 100 },
    longestCycleDays: longestDays, longestStart: longestDays === (openCyc ? openCyc.days : -1) ? openCyc.start : longest?.start,
    stuck7: stuck(7), stuck30: stuck(30),
    medianCycleMin: closed ? cycles.map((c) => (c.end - c.start) / 60000).sort((a, b) => a - b)[Math.floor(closed / 2)] : 0,
    avgWin: wins ? cycles.filter((c) => c.pl > 0).reduce((a, c) => a + c.pl, 0) / wins : 0,
    openCycle: openCyc, yearly,
  };
}
