// GRID 30 — Day 8 ki badi khep (G033 se aage) ke saanjhe purze. engine.mjs nahi badla; yahan sirf order lagane ki aam seedhi hai.
import { resample } from './engine.mjs';
export const H = 36e5, DAY = 864e5, OTH = ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'];
export const wd = (t) => new Date(t).getUTCDay(), hr = (t) => (t % DAY) / H;
export const dayNo = (t) => Math.floor((t + 2 * H) / DAY), dayStart = (t) => dayNo(t) * DAY - 2 * H; // trading din 22:00 UTC se
export const daily = (h) => { let dn = -1; return (t) => { const q = Math.floor(t / DAY), k = hr(t), w = wd(t); if (q === dn || k < h || k >= h + 1 || w === 0 || w === 6) return false; dn = q; return true; }; }; // Som-Shukra roz ek baar, h UTC par
export const units = (risk, w, uv, max = 5) => Math.max(0, Math.min(max, Math.round(risk / (w * uv)))); // $risk / SL ki doori = kitne 0.01; 0 = chhutti
export const fresh = () => { let l = -1; return (k) => { if (k === l) return false; l = k; return k >= 0; }; }; // nayi band candle?
const lastSun = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, d.getUTCDate() - d.getUTCDay()) + H; }; // London ki ghadi: March ke aakhri Ravivaar se October ke aakhri Ravivaar tak +1
export const ldnOff = (t) => { const y = new Date(t).getUTCFullYear(); return t >= lastSun(y, 2) && t < lastSun(y, 9) ? 1 : 0; };
export function weekly(D) { // D1 se hafte ki candle (Som-Shukra); last(t) = aakhri BAND hafta
  const t = [], h = [], l = [], c = [], o = [], end = []; let cur = NaN;
  for (let i = 0; i < D.n; i++) { const w = Math.floor((dayNo(D.t[i]) + 3) / 7); if (w !== cur) { cur = w; t.push(w); end.push(((w + 1) * 7 - 3 - 2) * DAY - 2 * H); o.push(D.o[i]); h.push(D.h[i]); l.push(D.l[i]); c.push(D.c[i]); } else { const k = t.length - 1; if (D.h[i] > h[k]) h[k] = D.h[i]; if (D.l[i] < l[k]) l[k] = D.l[i]; c[k] = D.c[i]; } }
  let p = -1; return { n: t.length, wk: t, o, h, l, c, last(x) { while (p + 1 < t.length && end[p + 1] <= x) p++; return p; } };
}
// Profit ki taraf wali aam seedhi. o.sig(x) → null ya { side, w, u, ... }. Saari doori bid ke hisaab se.
//  side ±1 · u = kitne 0.01 · w = pehle trade ka SL · g = gap · n = kul level · wAdd = naye level ka apna SL (na ho to w) · trail = sabse achhe bhaav se SL ki doori
//  at = bhaav (na ho to turant market) · dip: true = baaki level ulti taraf LIMIT, sabka SL wahi (TP zaroori) · tp = pehle level se target · until = kab sab band · oUntil = order kab hatana · both = [{side, at}, ..] ek bhare to doosra cancel
// o.hold(x, st) = trade khula ho tab har candle; o.flat(x, r, st) = basket band
export function ladder(o) {
  let st = null; const adj = (x, s) => (s > 0 ? 0 : x.spread), px = (x, s, b) => (s > 0 ? b + x.spread : b);
  const galat = (x, s, a, side) => a !== undefined && a !== null && ((side > 0 ? a <= x.bid : a >= x.bid) !== !!s.dip); // STOP bhaav ke aage, LIMIT peeche; warna order nahi
  const put = (x, s, a, side) => { const n = s.n || 1, b0 = a ?? x.bid;
    const sl0 = b0 - side * s.w + adj(x, side), tp = s.tp ? b0 + side * s.tp + adj(x, side) : null;
    if (a === undefined || a === null) x.market(side, s.u, { sl: sl0, tp, tag: { side, j: 0, b0 } }); else x.pend(side, px(x, side, a), s.u, { sl: sl0, tp, tag: { side, j: 0, b0 } });
    for (let j = 1; j < n; j++) { const b = b0 + (s.dip ? -1 : 1) * side * s.g * j; x.pend(side, px(x, side, b), s.u, { sl: s.dip ? sl0 : b - side * (s.wAdd ?? s.w) + adj(x, side), tp, tag: { side, j, b0: b } }); } };
  return {
    init(x) { if (o.init) o.init(x); },
    onBar(x) {
      if (o.tick) o.tick(x);
      if (x.nPos) {
        if (st.until && x.t >= st.until) { x.closeAll('time'); x.cancel(); return; }
        if (st.side > 0 ? x.bid > st.best : x.bid < st.best) st.best = x.bid;
        if (st.trail) { const sl = st.best - st.side * st.trail + adj(x, st.side); for (const p of x.basket().pos) p.sl = st.side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); }
        if (o.hold) o.hold(x, st); return; }
      if (x.pendings.length && st && ((st.oUntil && x.t >= st.oUntil) || (st.until && x.t >= st.until) || (o.drop && o.drop(x, st)))) x.cancel();
      const s = o.sig(x, st); if (!s || !s.u || !(s.w > 0) || (s.both || [s]).some((q) => galat(x, s, q.at, q.side))) return; x.cancel(); st = { ...s, best: x.bid, t0: x.t };
      if (s.both) for (const q of s.both) put(x, s, q.at, q.side); else put(x, s, s.at, s.side);
    },
    onFill(x, p) { const b = x.basket(); st.side = p.side; if (b.n === 1) { st.best = x.bid; st.e = p.e; st.t0 = x.t; if (st.both) x.cancel((q) => q.side !== p.side); return; }
      if (st.dip) return; let z = p.sl; for (const q of b.pos) z = p.side > 0 ? Math.max(z, q.sl) : Math.min(z, q.sl); for (const q of b.pos) q.sl = z; },
    onFlat(x, r) { x.cancel(); if (o.flat) o.flat(x, r, st); },
  };
}
// Roz ek faisla wali BUY seedhi: o.want(x, d) → { u: kitne level, w: SL ki doori } ya null (sab band); roz 1 naya, sirf profit me
export function dailyBuy(o) { let go, best = 0, sl = 0, until = 0; return {
  init(x) { go = daily(o.h ?? 7); o.init(x); },
  onBar(x) { if (x.nPos && x.bid > best) best = x.bid; if (!go(x.t)) return; const w = o.want(x); if (w === undefined) return; if (!w || !w.u) { if (x.nPos) x.closeAll('trend'); return; }
    while (x.nPos > w.u) { const b = x.basket(); x.close(b.pos[b.n - 1], 'budget'); } if (!x.nPos) { if (x.t < until || w.wait) return; best = x.bid; sl = -Infinity; }
    sl = Math.max(sl, w.line ?? best - w.w); if (sl >= x.bid) { if (x.nPos) x.closeAll('sl'); return; }
    const b = x.basket(); if (!w.wait && (!b.n || (b.n < w.u && x.pl() > 0 && x.bid > b.pos[b.n - 1].e))) x.market(1, 1, { sl }); for (const p of x.basket().pos) p.sl = sl; },
  onFlat(x, r) { if (r.why === 'sl' && o.cool) until = x.t + o.cool * DAY; } }; }
