import { resample, atr, sma } from '../engine.mjs';
export default {
  id: 'G022', day: 6, name: 'Two Mood Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'Gold के दो मिज़ाज हैं: कभी सीधा चलता है, कभी एक ही जगह घूमता है। रोज़ सुबह नापो कि पिछले 20 दिन की चाल कितनी सीधी थी। सीधी हो तो profit की तरफ़ वाली trend grid, घूम रहा हो तो औसत भाव पर लौटने वाली छोटी range grid। दोनों कभी एक साथ नहीं।',
  plan: {
    'मिज़ाज': 'रोज़ 07:00 UTC (12:30 IST): 20 दिन की असली दूरी ÷ रोज़ की कुल हलचल। 0.30 या ज़्यादा → तेज़। कम → शांत',
    'तेज़: शुरुआत': 'जिधर 20 दिन की चाल है उधर 0.01 का 1 trade (BUY या SELL)',
    'तेज़: Gap / Level': 'भाव आधा D1 ATR profit में जाए → एक और 0.01, कुल 4 तक। मिज़ाज शांत हो जाए तो नए level बंद',
    'तेज़: Profit / SL': 'कोई TP नहीं; सबका SL = सबसे अच्छा भाव − 2 D1 ATR, साथ-साथ चलता है। चाल उल्टी तरफ़ तेज़ हो जाए तो सब बंद',
    'शांत: शुरुआत': '10 दिन के औसत भाव से 1 ATR नीचे BUY LIMIT, 1 ATR ऊपर SELL LIMIT। एक तरफ़ भर जाए तो दूसरी तरफ़ के order हटाओ',
    'शांत: Gap / Level': 'आधा ATR और दूर दूसरा level। हर तरफ़ 0.01 के सिर्फ़ 2 level',
    'शांत: Profit': 'औसत भाव पर सब बंद। 5 दिन में न पहुँचे, या मिज़ाज तेज़ हो जाए, तो भी सब बंद',
    'Loss की हद': 'शांत: दूसरे level से 0.75 ATR आगे SL (दोनों मिलाकर 2 ATR)। दोनों मिज़ाज में SL लगे तो 3 दिन छुट्टी' },
  sabak: 'शांत दिनों वाली range grid घाटे में रही (−$299), सारी कमाई trend grid की है (+$5,178)। 2021, 2022 और 2023 तीनों साल घाटे में (कुल −$1,379), और DD $3,655। Gold में "औसत पर लौटेगा" वाली grid शांत दिनों में भी नहीं चली।',
  params: { n: 20, er: 0.3, step: 0.5, trail: 2, adds: 3, mean: 10, dev: 1, gap: 0.5, slR: 0.75, life: 5, cool: 3 }, vary: ['n', 'er', 'step', 'trail', 'dev', 'slR'],
  make(P) { let D, A, M, ER, dd = -1, mode = '', side = 0, best = 0, a = 0, t0 = 0, until = 0; const N = Math.round(P.n); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, P.mean); ER = new Float64Array(D.n).fill(NaN);
      for (let i = N; i < D.n; i++) { let q = 0; for (let j = i - N + 1; j <= i; j++) q += Math.abs(D.c[j] - D.c[j - 1]); ER[i] = q ? (D.c[i] - D.c[i - N]) / q : 0; } }, // + = upar seedhi chaal, − = neeche
    onBar(x) {
      if (x.nPos && mode === 'T' && (side > 0 ? x.bid > best : x.bid < best)) { best = x.bid; const z = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, z) : Math.min(p.sl, z); }
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t), er = ER[d] ?? NaN; if (isNaN(er) || isNaN(A[d])) return; const fast = Math.abs(er) >= P.er, s = Math.sign(er);
      if (x.nPos) { if (mode === 'T') { if (fast && s !== side) x.closeAll('ulta'); else if (!fast) x.cancel(); } else if (fast) x.closeAll('tez'); else if (x.t - t0 >= P.life * 864e5) x.closeAll('time'); if (x.nPos) return; }
      x.cancel(); if (x.t < until) return; a = A[d];
      if (fast) { mode = 'T'; side = s; best = x.bid; const e = s > 0 ? x.ask : x.bid; x.market(s, 1, { sl: e - s * P.trail * a }); for (let i = 1; i <= P.adds; i++) x.pend(s, e + s * P.step * a * i, 1, { sl: e + s * (P.step * i - P.trail) * a }); return; }
      mode = 'R'; side = 0; const m = M[d]; // tp / sl us subah ke ausat se tay, roz naye order
      for (const k of [1, -1]) { if (k > 0 ? x.ask <= m - P.dev * a : x.bid >= m + P.dev * a) continue; // bhaav pehle hi paar: us taraf aaj nahi
        for (let j = 0; j < 2; j++) x.pend(k, m - k * (P.dev + P.gap * j) * a, 1, { tp: m, sl: m - k * (P.dev + P.gap + P.slR) * a }); }
    },
    onFill(x, p) { if (mode === 'T') { for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); p.sl = x.basket().pos[0].sl; return; } if (x.basket().n === 1) { side = p.side; t0 = x.t; x.cancel((o) => o.side !== side); } },
    onFlat(x, r) { x.cancel(); if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; },
};
