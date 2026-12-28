import { resample, atr, ema } from '../engine.mjs';
export default {
  id: 'G024', day: 6, name: 'London Harvest Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'उल्टी grid: trade जोड़ने की जगह काटने की सीढ़ी। Asia का शांत दायरा London में टूटे तो trend की तरफ़ 0.03 से शुरू, और हर level पर 0.01 का profit जेब में। पहले level के बाद बाक़ी trade घाटे में बंद नहीं हो सकते (gap छोड़कर)। रात से पहले सब बंद, swap लगभग शून्य।',
  plan: {
    'दायरा': 'सोम से शुक्र, 00:00 से 07:00 UTC (05:30 से 12:30 IST) का high-low = Asia का दायरा',
    'Filter': 'D1 बंद भाव EMA50 से ऊपर → सिर्फ़ BUY, नीचे → सिर्फ़ SELL। दायरा D1 ATR के 0.6 से बड़ा या spread के 10 गुना से छोटा हो तो उस दिन छुट्टी',
    'शुरुआत': 'trend की तरफ़ दायरे के किनारे पर STOP order, 0.03 lot। 12:00 UTC (17:30 IST) तक न लगे तो हटाओ। दिन में 1 कोशिश',
    'Level / Gap': 'दायरे की 1 चौड़ाई आगे → 0.01 बंद। 2 चौड़ाई आगे → 0.01 और बंद। आख़िरी 0.01 चलता रहता है',
    'SL का खिसकना': 'पहला level मिला → बाक़ी का SL शुरुआत के भाव पर। दूसरा मिला → SL पहले level पर',
    'Profit': 'ऊपर के level, और आख़िरी 0.01 रात 20:00 UTC (01:30 IST) पर बंद',
    'Loss की हद': 'SL दायरे के दूसरे किनारे पर (1 चौड़ाई × 0.03)। हफ़्ते में 2 पूरे SL लगे → सोमवार तक छुट्टी' },
  sabak: 'Level पर काटने से फ़ायदा हुआ: +$925 और DD $1,186, जबकि बिना काटे +$520 और DD $1,632। फिर भी फेल: 2021–23 में −$444 और PF सिर्फ़ 1.11। 51% basket जीतीं, पर कमाई बहुत पतली है। US OIL पर यही नियम ⭐ (+$804, DD $269), पर वहाँ data सिर्फ़ 2025–26 का है।',
  params: { emaD: 50, maxW: 0.6, slW: 1, tp: 1, weekSL: 2, endR: 7, lastH: 12, endH: 20 }, vary: ['emaD', 'maxW', 'slW', 'tp'],
  make(P) { let D, A, E, dn = -1, wk = -1, bad = 0, hi, lo, nb, set, side = 0, w = 0, got = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); E = ema(D.c, Math.round(P.emaD)); },
    onBar(x) {
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5, B = x.B, i = x.i, wn = Math.floor((q + 3) / 7); if (wn !== wk) { wk = wn; bad = 0; } // hafta Somvaar se
      if (q !== dn) { dn = q; hi = -Infinity; lo = Infinity; nb = 0; set = false; x.cancel(); if (x.nPos) x.closeAll('time'); }
      if (h >= P.endH) { if (x.nPos) x.closeAll('time'); x.cancel(); return; }
      if (set) { if (!x.nPos && x.pendings.length && h >= P.lastH) x.cancel(); return; }
      const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return;
      if (h < P.endR) { if (B.h[i] > hi) hi = B.h[i]; if (B.l[i] < lo) lo = B.l[i]; nb++; return; } // yeh candle 7:00 se pehle band ho jaati hai; order baad me
      set = true; const d = D.last(x.t); w = hi - lo; if (isNaN(E[d] ?? NaN) || nb < 20 || h > P.endR + 0.5 || bad >= P.weekSL || !(w > 10 * x.spread) || w > P.maxW * A[d] || x.bid >= hi || x.bid <= lo) return;
      side = D.c[d] > E[d] ? 1 : -1; got = 0; x.pend(side, side > 0 ? hi + x.spread : lo, 1, { tag: 1, sl: side > 0 ? hi - P.slW * w : lo + P.slW * w + x.spread, tp: lev(x, 1) });
    },
    onFill(x, p) { if (p.tag === 1) for (const g of [2, 3]) x.market(side, 1, { tag: g, sl: p.sl, tp: g === 2 ? lev(x, 2) : null }); }, // 0.03 ek saath, teen tukdon me
    onClose(x, p, why) { if (why !== 'tp') return; got = p.tag; for (const r of x.basket().pos) r.sl = got === 1 ? r.e : lev(x, 1); },
    onFlat(x, r) { x.cancel(); if (r.why === 'sl' && !got) bad++; } };
    function lev(x, k) { return side > 0 ? hi + k * P.tp * w : lo - k * P.tp * w + x.spread; } },
};
