// BTC EA v1.19 research engine — BTC EA v1.18 (Buster BTC clone) ke niyam + Rk Combo ke naye hisse
// M1 data par chalta hai, signal M30 par. $ sab 0.01 lot ke hisaab se.
import fs from 'fs';
import zlib from 'zlib';

// ---------- data ----------
// BTC: Binance 1m CSV (ts,o,h,l,c) -> bid = price, ask = price + spread
export function loadBTC(path, spread) {
  const txt = zlib.gunzipSync(fs.readFileSync(path)).toString();
  const L = txt.split('\n');
  const n = L.length;
  const D = mk(n);
  let k = 0;
  for (const line of L) {
    if (!line) continue;
    const p = line.split(',');
    const t = +p[0];
    if (!(t > 0)) continue;
    D.t[k] = t; D.bo[k] = +p[1]; D.bh[k] = +p[2]; D.bl[k] = +p[3]; D.bc[k] = +p[4];
    D.ao[k] = D.bo[k] + spread; D.ah[k] = D.bh[k] + spread; D.al[k] = D.bl[k] + spread; D.ac[k] = D.bc[k] + spread;
    k++;
  }
  return trim(D, k);
}
// Gold: Dukascopy TSV (time bo bh bl bc ao ah al ac), kai files
export function loadGold(paths, fixedSpread = 0) {
  const rows = [];
  for (const p of paths) {
    const L = zlib.gunzipSync(fs.readFileSync(p)).toString().split('\n');
    for (const line of L) {
      if (!line || line[0] === 't') continue;
      rows.push(line);
    }
  }
  const D = mk(rows.length);
  let k = 0;
  for (const line of rows) {
    const p = line.split('\t');
    const t = +p[0];
    if (!(t > 0)) continue;
    D.t[k] = t; D.bo[k] = +p[1]; D.bh[k] = +p[2]; D.bl[k] = +p[3]; D.bc[k] = +p[4];
    if (fixedSpread > 0) {
      D.ao[k] = D.bo[k] + fixedSpread; D.ah[k] = D.bh[k] + fixedSpread; D.al[k] = D.bl[k] + fixedSpread; D.ac[k] = D.bc[k] + fixedSpread;
    } else {
      D.ao[k] = +p[5]; D.ah[k] = +p[6]; D.al[k] = +p[7]; D.ac[k] = +p[8];
    }
    k++;
  }
  return trim(D, k);
}
function mk(n) {
  const f = () => new Float64Array(n);
  return { t: f(), bo: f(), bh: f(), bl: f(), bc: f(), ao: f(), ah: f(), al: f(), ac: f() };
}
function trim(D, k) { const o = {}; for (const key in D) o[key] = D[key].subarray(0, k); o.n = k; return o; }
export function slice(D, fromT, toT) {
  let a = 0; while (a < D.n && D.t[a] < fromT) a++;
  let b = a; while (b < D.n && D.t[b] < toT) b++;
  const o = {}; for (const key in D) if (key !== 'n') o[key] = D[key].subarray(a, b); o.n = b - a; return o;
}

// ---------- M30 bars + indicators (bid) ----------
function buildBars(D, tf) {
  const B = { t: [], o: [], h: [], l: [], c: [], first: [] };
  let cur = -1;
  for (let i = 0; i < D.n; i++) {
    const bt = Math.floor(D.t[i] / tf) * tf;
    if (bt !== cur) {
      cur = bt; B.t.push(bt); B.o.push(D.bo[i]); B.h.push(D.bh[i]); B.l.push(D.bl[i]); B.c.push(D.bc[i]); B.first.push(i);
    } else {
      const j = B.t.length - 1;
      if (D.bh[i] > B.h[j]) B.h[j] = D.bh[i];
      if (D.bl[i] < B.l[j]) B.l[j] = D.bl[i];
      B.c[j] = D.bc[i];
    }
  }
  const n = B.t.length, P = 14;
  const atr = new Float64Array(n), adx = new Float64Array(n), rsi = new Float64Array(n);
  let tr14 = 0, pdm14 = 0, mdm14 = 0, adxv = 0, dxc = 0, dxs = 0, ag = 0, al = 0;
  for (let i = 1; i < n; i++) {
    const tr = Math.max(B.h[i] - B.l[i], Math.abs(B.h[i] - B.c[i - 1]), Math.abs(B.l[i] - B.c[i - 1]));
    const up = B.h[i] - B.h[i - 1], dn = B.l[i - 1] - B.l[i];
    const pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0;
    const ch = B.c[i] - B.c[i - 1];
    if (i <= P) {
      tr14 += tr; pdm14 += pdm; mdm14 += mdm; ag += Math.max(ch, 0); al += Math.max(-ch, 0);
      if (i === P) { ag /= P; al /= P; }
    } else {
      tr14 = tr14 - tr14 / P + tr; pdm14 = pdm14 - pdm14 / P + pdm; mdm14 = mdm14 - mdm14 / P + mdm;
      ag = (ag * (P - 1) + Math.max(ch, 0)) / P; al = (al * (P - 1) + Math.max(-ch, 0)) / P;
    }
    if (i >= P) {
      atr[i] = tr14 / P;
      const pdi = tr14 > 0 ? 100 * pdm14 / tr14 : 0, mdi = tr14 > 0 ? 100 * mdm14 / tr14 : 0;
      const dx = pdi + mdi > 0 ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
      if (dxc < P) { dxs += dx; dxc++; if (dxc === P) adxv = dxs / P; }
      else adxv = (adxv * (P - 1) + dx) / P;
      adx[i] = dxc >= P ? adxv : 0;
      rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
    }
  }
  B.atr = atr; B.adx = adx; B.rsi = rsi; B.n = n;
  return B;
}

// ---------- swing scan (v1.18 FindSwingsT jaisa) ----------
// bars 0..cur-1 complete, cur = abhi khuli candle (open price se)
function findSwings(B, cur, curOpen, highs, ref, tol, D, lookback, maxAgeSec, nowT, maxN) {
  const out = [];
  let ext = curOpen;
  const oldest = nowT - maxAgeSec;
  // series index s: s=0 -> cur (forming), s>=1 -> cur-s
  const val = (s) => (s === 0 ? curOpen : (highs ? B.h[cur - s] : B.l[cur - s]));
  const lim = Math.min(lookback + D + 2, cur);
  for (let s = 1; s < lim - D; s++) {
    const i = cur - s;
    if (B.t[i] < oldest) break;
    if (s >= D) {
      let piv = true;
      const L = highs ? B.h[i] : B.l[i];
      for (let k = 1; k <= D && piv; k++) {
        const a = val(s - k), b = highs ? B.h[i - k] : B.l[i - k];
        if (highs) { if (!(L > a && L >= b)) piv = false; }
        else { if (!(L < a && L <= b)) piv = false; }
      }
      if (piv) {
        const unbroken = highs ? L > ext : L < ext;
        const side = highs ? L > ref : L < ref;
        if (unbroken && side && !out.some(o => Math.abs(o.p - L) < tol)) {
          out.push({ p: L, t: B.t[i] });
          if (out.length >= maxN) break;
        }
      }
    }
    const v = highs ? B.h[i] : B.l[i];
    ext = highs ? Math.max(ext, v) : Math.min(ext, v);
  }
  return out;
}

// structure break (BOS/CHoCH) disha: aakhri band candle ne kaunsa pichhla swing toda
function bosDir(B, cur, D) {
  let lastH = null, lastL = null, dir = 0;
  const start = Math.max(D, cur - 400);
  for (let i = start; i < cur; i++) {
    // pivot i-D confirm hota hai i par
    const j = i - D;
    if (j - D >= 0) {
      let ph = true, pl = true;
      for (let k = 1; k <= D; k++) {
        if (!(B.h[j] > B.h[j - k] && B.h[j] >= B.h[j + k])) ph = false;
        if (!(B.l[j] < B.l[j - k] && B.l[j] <= B.l[j + k])) pl = false;
      }
      if (ph) lastH = B.h[j];
      if (pl) lastL = B.l[j];
    }
    if (lastH !== null && B.c[i] > lastH) { dir = 1; lastH = null; }
    else if (lastL !== null && B.c[i] < lastL) { dir = -1; lastL = null; }
  }
  return dir;
}

// ---------- main sim ----------
// cfg (sab $ = 0.01 lot par):
//  K: $ per 1.0 price move per 0.01 lot (BTC 0.01, gold 1)
//  slMax, tpMax, beTrig, bePlus, trailStart, trailDist, dayLoss
//  postSL (0 = off): fill ke baad SL is $ par, fill price se
//  lockStart, lockPct (0 = off): peak profit ka % lock (Rk profit lock)
//  trail (bool) Buster trailing, be (bool)
//  adxThr, atrThr, bufPrice, minDist, depth, lookback, ageH, expiryH, maxPos, maxPendSide
//  rsiF (bool): BUY sirf RSI < 70, SELL sirf RSI > 30   bosF (bool): sirf aakhri structure break ki disha
export function run(D, cfg) {
  const TF = 1800;
  const B = buildBars(D, TF);
  const K = cfg.K;
  const d2m = (dist) => dist * K;      // price doori -> $ (0.01 lot)
  const m2d = (m) => m / K;
  const pend = [];  // {buy, price, exp, key}
  const pos = [];   // {buy, op, sl, tp, peak}
  const used = new Set();
  const trades = [];
  let eq = 0, peakEq = 0, maxDD = 0, minFloat = 0;
  let day = -1, dayPL = 0, dayStop = false;
  let bi = 0;

  const closePos = (p, px, t, why) => {
    const pl = d2m(p.buy ? px - p.op : p.op - px);
    trades.push({ t, buy: p.buy, op: p.op, cl: px, pl, why, ot: p.ot });
    eq += pl; dayPL += pl;
    if (eq > peakEq) peakEq = eq;
    if (peakEq - eq > maxDD) maxDD = peakEq - eq;
  };

  for (let i = 0; i < D.n; i++) {
    const t = D.t[i];
    const dnum = Math.floor(t / 86400);
    if (dnum !== day) { day = dnum; dayPL = 0; dayStop = false; }

    // ---- new M30 candle: entries ----
    while (bi + 1 < B.n && B.first[bi + 1] <= i) bi++;
    if (B.first[bi] === i && bi > cfg.lookback / 4 + 30) {
      // expire
      for (let k = pend.length - 1; k >= 0; k--) if (pend[k].exp <= t) pend.splice(k, 1);
      const c1 = B.c[bi - 1], atr = B.atr[bi - 1], adx = B.adx[bi - 1], rsi = B.rsi[bi - 1];
      const dead = atr / c1 < cfg.atrThr;
      const trendOK = adx >= cfg.adxThr && !dead && !dayStop;
      if (dayStop) pend.length = 0;
      if (trendOK) {
        const ask = D.ao[i], bid = D.bo[i];
        const tol = Math.max(cfg.minDist, atr * 0.25);
        let allowBuy = true, allowSell = true;
        if (cfg.rsiF) { allowBuy = rsi < 70; allowSell = rsi > 30; }
        if (cfg.bosF) { const bd = bosDir(B, bi, cfg.depth); allowBuy = allowBuy && bd > 0; allowSell = allowSell && bd < 0; }
        const age = cfg.ageH * 3600;
        const hs = findSwings(B, bi, B.o[bi], true, ask, tol, cfg.depth, cfg.lookback, age, t, 10);
        const ls = findSwings(B, bi, B.o[bi], false, bid, tol, cfg.depth, cfg.lookback, age, t, 10);
        const near = (buy, price) => pos.some(p => p.buy === buy && Math.abs(p.op - price) < tol) ||
                                      pend.some(p => p.buy === buy && Math.abs(p.price - price) < tol);
        const slot = (buy) => {
          if (pos.length + pend.length >= cfg.maxPos) return false;
          const n = pend.filter(p => p.buy === buy).length;
          return n < cfg.maxPendSide;
        };
        let best = null;
        if (allowBuy) for (const s of hs) {
          const key = 'H' + s.t; if (used.has(key)) continue;
          const p = s.p + cfg.bufPrice; if (p <= ask) continue;
          if (near(true, p)) continue; if (!slot(true)) continue;
          if (!best || s.t > best.st) best = { buy: true, price: p, key, st: s.t };
        }
        if (allowSell) for (const s of ls) {
          const key = 'L' + s.t; if (used.has(key)) continue;
          const p = s.p - cfg.bufPrice; if (p >= bid) continue;
          if (near(false, p)) continue; if (!slot(false)) continue;
          if (!best || s.t > best.st) best = { buy: false, price: p, key, st: s.t };
        }
        if (best) { pend.push({ buy: best.buy, price: best.price, exp: t + cfg.expiryH * 3600, key: best.key }); used.add(best.key); }
      }
    }

    // ---- positions: SL / TP pehle (candle ki shuruaat wale SL se) ----
    for (let k = pos.length - 1; k >= 0; k--) {
      const p = pos[k];
      if (p.buy) {
        if (D.bl[i] <= p.sl) { closePos(p, Math.min(p.sl, D.bo[i]), t, 'SL'); pos.splice(k, 1); continue; }
        if (p.tp > 0 && D.bh[i] >= p.tp) { closePos(p, Math.max(p.tp, D.bo[i]), t, 'TP'); pos.splice(k, 1); continue; }
      } else {
        if (D.ah[i] >= p.sl) { closePos(p, Math.max(p.sl, D.ao[i]), t, 'SL'); pos.splice(k, 1); continue; }
        if (p.tp > 0 && D.al[i] <= p.tp) { closePos(p, Math.min(p.tp, D.ao[i]), t, 'TP'); pos.splice(k, 1); continue; }
      }
    }

    // ---- pending fills ----
    for (let k = pend.length - 1; k >= 0; k--) {
      const o = pend[k];
      let fill = 0;
      if (o.buy && D.ah[i] >= o.price) fill = Math.max(o.price, D.ao[i]);
      if (!o.buy && D.bl[i] <= o.price) fill = Math.min(o.price, D.bo[i]);
      if (!fill) continue;
      pend.splice(k, 1);
      const base = cfg.postSL > 0 ? fill : o.price;           // AdjustSLTPOnFill
      const sld = m2d(cfg.postSL > 0 ? cfg.postSL : cfg.slMax);
      const tpd = cfg.tpMax > 0 ? m2d(cfg.tpMax) : 0;
      const p = { buy: o.buy, op: fill, sl: o.buy ? base - sld : base + sld, tp: tpd ? (o.buy ? base + tpd : base - tpd) : 0, peak: 0, ot: t };
      // fill wali candle: sirf close par SL dekho
      if ((p.buy && D.bc[i] <= p.sl) || (!p.buy && D.ac[i] >= p.sl)) { closePos(p, p.buy ? D.bc[i] : D.ac[i], t, 'SL'); continue; }
      pos.push(p);
    }

    // ---- management (BE / lock / trailing) candle ke best price se ----
    let flt = 0;
    for (const p of pos) {
      const fav = p.buy ? D.bh[i] : D.al[i];
      const prof = d2m(p.buy ? fav - p.op : p.op - fav);
      if (prof > p.peak) p.peak = prof;
      let best = p.sl;
      const better = (c) => { best = p.buy ? Math.max(best, c) : Math.min(best, c); };
      if (cfg.be && prof >= cfg.beTrig) better(p.buy ? p.op + m2d(cfg.bePlus) : p.op - m2d(cfg.bePlus));
      if (cfg.lockStart > 0 && p.peak >= cfg.lockStart) {
        const keep = p.peak * cfg.lockPct / 100;
        better(p.buy ? p.op + m2d(keep) : p.op - m2d(keep));
      }
      if (cfg.trail && prof >= cfg.trailStart) {
        const c = p.buy ? fav - m2d(cfg.trailDist) : fav + m2d(cfg.trailDist);
        if ((p.buy && c > p.op) || (!p.buy && c < p.op)) better(c);
      }
      p.sl = best;
      flt += d2m(p.buy ? D.bl[i] - p.op : p.op - D.ah[i]);
    }
    if (flt < minFloat) minFloat = flt;
    if (peakEq - (eq + flt) > maxDD) maxDD = peakEq - (eq + flt);

    // ---- day loss ----
    if (cfg.dayLoss > 0 && !dayStop && dayPL + flt <= -cfg.dayLoss) {
      for (const p of pos) closePos(p, p.buy ? D.bc[i] : D.ac[i], t, 'DAY');
      pos.length = 0; pend.length = 0; dayStop = true;
    }
  }
  // end: sab band
  const last = D.n - 1;
  for (const p of pos) closePos(p, p.buy ? D.bc[last] : D.ac[last], D.t[last], 'END');
  return summarize(trades, maxDD);
}

export function summarize(trades, maxDD) {
  const n = trades.length;
  const wins = trades.filter(x => x.pl > 0);
  const gw = wins.reduce((a, x) => a + x.pl, 0);
  const gl = -trades.filter(x => x.pl <= 0).reduce((a, x) => a + x.pl, 0);
  const net = gw - gl;
  const worst = n ? Math.min(...trades.map(x => x.pl)) : 0;
  return {
    n, net: +net.toFixed(2), win: n ? +(100 * wins.length / n).toFixed(1) : 0,
    pf: gl > 0 ? +(gw / gl).toFixed(2) : (gw > 0 ? 99 : 0), dd: +maxDD.toFixed(2), worst: +worst.toFixed(2),
    avgWin: wins.length ? +(gw / wins.length).toFixed(2) : 0,
    avgLoss: n - wins.length ? +(-gl / (n - wins.length)).toFixed(2) : 0,
    buy: trades.filter(x => x.buy).reduce((a, x) => a + x.pl, 0).toFixed(2),
    sell: trades.filter(x => !x.buy).reduce((a, x) => a + x.pl, 0).toFixed(2),
    trades,
  };
}
