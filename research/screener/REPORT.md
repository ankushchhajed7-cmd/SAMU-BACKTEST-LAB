# SAMU FX PRIME Screener — STRONG BULLISH / STRONG BEARISH की जाँच (27 Dec 2026)

Ankush: "सारी पेयर्स का एनालिसिस ... सिर्फ स्ट्रॉन्ग बुलिश या स्ट्रॉन्ग बेरिश ... कोई भी डुप्लीकेशन नहीं" (forex, gold, BTC, US30, US OIL)।

## Data
- Dukascopy M15 bid, 1 Jul 2024 → 24/26 Dec 2026, 32 pair: 28 forex + XAUUSD, BTCUSD, US30, USOIL (`data/dukascopy-scr/`, workflow `screener-data.yml`)।
- 1H candle 15m से बनी। App की तरह सिर्फ़ आख़िरी 250 candle देखी (MT5 feed इतनी ही देता है)।
- Spread (भाव में): majors 0.00012, crosses 0.00025, JPY 0.012/0.025, gold 0.20, BTC 6.4, US30 2.0, USOIL 0.014।

## STRONG का नियम (`screener.js`) — 5 अलग तरह की जाँच, कोई दो बार नहीं
1. बड़ा trend — 1H close और EMA50 दोनों EMA200 के ऊपर / नीचे
2. trend ताक़त — 1H ADX(14) ≥ 25 और +DI / −DI सही तरफ़
3. ढाँचा — 1H पिछले 12 घंटे का high और low दोनों उससे पहले के 12 घंटे से ऊपर / नीचे
4. momentum — 15m RSI(14) 55–75 / 25–45 (थका हुआ नहीं)
5. timing — 15m close > EMA20 > EMA50 / उल्टा
+ रोक: आख़िरी 15m candle 2.5 ATR से बड़ी हो तो WAIT
STRONG = पाँचों एक तरफ़। बाक़ी सब WAIT।

## कैसे नापा
- नया STRONG = एक बार गिना (उसी pair + दिशा पर 4 घंटे तक दोबारा नहीं)। Entry उसी 15m candle का close।
- जीत = 24 घंटे में पहले +1 ATR(1H), हार = पहले −1 ATR(1H) (एक candle में दोनों = हार)। Spread काटा।
- Random = वही pair, हर 4 घंटे, BUY और SELL दोनों (बिना अंदाज़े का आधार)।

## नतीजा (2.5 साल, 32 pair)
| | events | जीत % | औसत R (spread के बाद) |
|---|---|---|---|
| **STRONG (5/5)** | 17,331 (~21/दिन, सब pair मिलाकर) | **48.3%** | −0.17 |
| random | 255,716 | 49.8% | −0.15 |
| सिर्फ़ बड़ा trend (आम bullish/bearish) | 11,656 | 48.8% | −0.18 |
| breakout रूप (ढाँचे की जगह 24 घंटे का high/low टूटा) | 7,976 | 48.9% | −0.15 |
| ±2 ATR, 72 घंटे (STRONG) | 17,331 | 47.9% | −0.11 (random 49.9%, −0.08) |

- तीनों हिस्से (Jul 24–Mar 25 / Apr–Dec 25 / 2026): STRONG 49.1% / 46.6% / 48.9% — तीनों में random (49.8%) से कम।
- कोई एक जाँच हटाने पर भी वही 48% के आसपास — कोई जाँच फ़र्क़ नहीं डाल रही।
- समूह के हिसाब से (STRONG vs random): Forex 48.0% vs 49.8% · Gold 49.8% vs 49.9% · BTC 52.4% vs 50.0% · US30 49.5% vs 49.7% · US OIL 46.4% vs 49.9%।
- Gold / BTC पर breakout रूप 53% / 53% (सिर्फ़ ~330 / ~370 बार) — इतने कम में भरोसे लायक नहीं।

## मतलब
- Screener सही बताता है कि **अभी** कौन-सा pair ज़ोर से ऊपर / नीचे चल रहा है (यही उसकी परिभाषा है)।
- पर STRONG दिखने **के बाद** भाव random से ज़्यादा उसी तरफ़ नहीं गया — forex में थोड़ा उल्टा भी। Spread के बाद अकेले इस पर trade = नुक़सान।
- इसलिए page बने तो "कौन-सा pair देखें" की सूची की तरह, entry उस pair के 🔍 Analysis (AI Council) से।

## फ़ाइलें
`screener.js` (वही नियम app में जाएगा), `run.mjs` (`node research/screener/run.mjs data/dukascopy-scr out.json`; `TGT=2 HZ=72` से ±2 ATR / 72h), `results.json`, `results-2atr-72h.json`।
