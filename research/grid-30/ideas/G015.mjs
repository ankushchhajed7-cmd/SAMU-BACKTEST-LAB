import { resample, atr } from '../engine.mjs';
// 1, 2.5, 5, 10, 25, 50 ... me se v ke sabse paas wala gol number
export const gol = (v) => { let r = 0, m = Infinity; for (let k = -6; k <= 5; k++) for (const f of [1, 2.5, 5]) { const c = f * 10 ** k, q = Math.abs(Math.log(c / v)); if (q < m) { m = q; r = c; } } return r; };
export default {
  id: 'G015', day: 4, name: 'Round Number Ladder', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'लोग अपने SL गोल number (2000, 2050 ...) के ठीक पार रखते हैं। गोल number टूटे तो वे SL लगते हैं और भाव उसी तरफ़ और भागता है। इसलिए grid की लाइनें हमने नहीं, बाज़ार ने चुनी हैं: हर लाइन एक गोल number।',
  plan: {
    'शुरुआत': 'H1 candle लगातार दो गोल number एक ही तरफ़ तोड़े (हर एक के पार गोल gap का 10% बंद हो) → उसी तरफ़ पहला trade',
    'Gap': 'गोल gap = 1 D1 ATR के सबसे पास का गोल number ($10 / 25 / 50 / 100)। महीने में एक बार तय, trade खुला हो तो नहीं बदलता',
    'Lot / Level': 'हर trade 0.01; हर अगले गोल number के पार एक और, ज़्यादा से ज़्यादा 4 level',
    'Profit': 'कोई TP नहीं; हर नया गोल number टूटे तो SL एक gap आगे',
    'Loss की हद': 'SL एक गोल number पीछे, और उसके भी 10% पार, ताकि भीड़ के SL के साथ न कटे। पहले trade पर करीब 1.2 gap' },
  sabak: 'लगभग सारी कमाई अकेले 2026 की है (+$2,388, कुल +$2,496)। Win सिर्फ़ 22%, 2021–23 में −$343 और DD $1,635। गोल number अकेले काफ़ी filter नहीं; forex के पाँचों pair भी घाटे में।',
  params: { k: 1, buf: 0.1, back: 1, levels: 4, run: 2 }, vary: ['k', 'buf', 'back'],
  make(P) { let H, D, A, R = 0, mon = -1, n = 0, dir = 0, run = 0, last = -1, side = 0; return {
    init(x) { H = resample(x.B, 60); D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      const k = H.last(x.t), d = D.last(x.t); if (k < 1 || d < 20 || k === last) return; last = k; const c = H.c[k], m = new Date(x.t).getUTCMonth();
      if (!x.nPos && m !== mon) { mon = m; const r = gol(P.k * A[d]); if (r !== R) { R = r; n = Math.round(c / R); dir = 0; run = 0; } } if (!R) return;
      const b = P.buf * R; let up = 0, dn = 0; while (c >= (n + 1) * R + b) { n++; up++; } while (c <= (n - 1) * R - b) { n--; dn++; } if (!up && !dn) return;
      const mv = up ? 1 : -1; run = mv === dir ? run + up + dn : up + dn; dir = mv; const L = n * R, back = P.back * R + b, sp = (s) => (s < 0 ? x.spread : 0); // SELL ka SL ask par
      if (x.nPos) { if (mv === side) { const sl = L - side * back + sp(side); for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); } return; }
      if (run < P.run) return; side = mv; const sl0 = L - side * back + sp(side); if (side > 0 ? x.bid <= sl0 : x.ask >= sl0) return; x.market(side, 1, { sl: sl0 });
      for (let j = 1; j < P.levels; j++) { const g = L + side * (R * j + b); if (side > 0 ? g > x.bid : g < x.bid) x.pend(side, g + (side > 0 ? x.spread : 0), 1, { sl: L + side * R * j - side * back + sp(side) }); }
    },
    onFill(x, p) { for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); p.sl = x.basket().pos[0].sl; }, onFlat(x) { x.cancel(); } }; },
};
