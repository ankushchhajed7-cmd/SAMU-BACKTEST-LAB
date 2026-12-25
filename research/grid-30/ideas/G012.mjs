import { resample, atr } from '../engine.mjs';
export default {
  id: 'G012', day: 3, name: 'Vote Lot Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'तीन घड़ियाँ (1, 3 और 6 महीने की चाल) वोट देती हैं। जितने वोट एक तरफ़, उतने ज़्यादा trade। Gold शांत हो तो lot बड़ा, उछल रहा हो तो lot छोटा, ताकि हर समय जोखिम लगभग बराबर रहे।',
  plan: {
    'शुरुआत': 'रोज़ एक बार, London खुलने पर (07:00 UTC, 12:30 IST): भाव 20, 60 और 120 दिन पहले से ऊपर है या नीचे? तीन वोट',
    'Lot / Level': 'तीनों वोट एक तरफ़ → पूरा lot = $150 ÷ D1 ATR (0.01 के टुकड़ों में, ज़्यादा से ज़्यादा 0.10)। 2-1 का वोट → उसका एक तिहाई',
    'Gap': 'भाव से नहीं, वोट से: वोट बढ़े तो trade जुड़ें, घटे तो सबसे नए trade पहले कटें',
    'वोट पलटे': 'दिशा बदले तो पुराने सब बंद, नई तरफ़ शुरू',
    'Profit': 'कोई TP नहीं; SL रोज़ एक बार आगे खिसकता है',
    'Loss की हद': 'सबका एक SL: सबसे अच्छे भाव से 3 D1 ATR पीछे। SL लगे तो 5 दिन कोई नया trade नहीं' },
  sabak: '6/6 पास, पर पक्का नहीं: 2021–23 में सिर्फ़ +$325। इसी lot और SL से हमेशा BUY रखते तो ज़्यादा मिलता (+$9,452, DD $2,778), यानी कमाई gold की तेज़ी की है, वोट की नहीं। SELL वाले trade घाटे में (−$346)।',
  params: { n1: 20, risk: 150, maxU: 10, trail: 3, cool: 5 }, vary: ['n1', 'trail', 'cool'],
  make(P) { let D, A, dd = -1, side = 0, best = 0, sl = 0, until = 0; const N = [1, 3, 6].map((m) => Math.round(P.n1 * m)); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      if (x.nPos && (side > 0 ? x.bid > best : x.bid < best)) best = x.bid;
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (d < N[2] + 1) return; const a = A[d]; let v = 0; for (const n of N) v += Math.sign(D.c[d] - D.c[d - n]);
      const s = Math.sign(v), u = Math.min(P.maxU, Math.round(P.risk / (a * x.S.uv) * Math.abs(v) / 3));
      if (x.nPos && (s !== side || !u)) x.closeAll('vote');
      if (!u || (!x.nPos && x.t < until)) return;
      if (!x.nPos) { side = s; best = x.bid; sl = side > 0 ? -Infinity : Infinity; }
      const z = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; sl = side > 0 ? Math.max(sl, z) : Math.min(sl, z);
      const b = x.basket(); while (b.n > u) x.close(b.pos[b.n - 1], 'vote'); while (b.n < u) x.market(side, 1, { sl }); for (const p of b.pos) p.sl = sl;
    },
    onFlat(x, r) { if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; },
};
