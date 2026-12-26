# BTC SWING TRAIL: Bitcoin Dad जैसे नियम + trailing TP + $1 SL
26 दिसंबर 2026 · Lab v0.9.73 · Ankush: "TP trailing करेंगे और SL $1 रखेंगे", फिर "Yes" (पाँचों सुझाव मान्य)

## नियम
- **Entry** (कंपनी की वेबसाइट पर लिखे नियम, उनकी .ex5 से कोड नहीं लिया): M15, M30, H1 पर MT5 ZigZag (12, 5, 3)। पक्के हो चुके swing high पर BUY STOP, swing low पर SELL STOP। 72 घंटे में expire।
- **Ankush के बदलाव:** fixed TP नहीं, सिर्फ़ trailing SL। SL $1 (0.01 lot = BTC 100)। तुलना में SL $2.50 (250)।
- Trailing 50 / 100 / 150 (शुरू = दूरी)। Lot 0.01। हर timeframe पर 1 trade, कुल 3। दिन में $5 का बंद नुकसान = उस दिन नया trade नहीं।
- **मूल** = SL 250, TP 400, trailing 50/50।

## Data और तरीका
- Binance BTCUSDT, 1 Jan 2025 → 25 Dec 2026, **हर सौदा (aggTrades, 57.3 करोड़ भाव-बदलाव)**। साथ में 1-second data 2023 → 2026। GitHub Actions में (`btc-swing-trail.yml`), data repo में नहीं।
- Bid = Binance भाव, ask = bid + spread। Spread $7 (मुख्य), $3.5 और $18।
- **Fill असली Exness जैसी:** Ankush के असली Exness account के 71 BTC stop order (12–21 Dec 2026, `slip-real.json`): 35% फिसले, औसत $11.36, सबसे बुरा $66। Simulator को इसी पर मिलाया (90 ms की देर) → backtest में औसत $10.23। SL की फिसलन असली $2.13, backtest $2.52। Trailing SL 200 ms देर से लगता है।

## नतीजा: Exness जैसी fill, spread $7, 0.01 lot, 24 महीने
| Setting | trades | net $ | जीत % | PF | max DD $ | plus महीने | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|
| **SL $1, trail 50** | 4,751 | **+1,648** | 72.2 | 2.27 | **29** | 24/24 | +873 | +775 |
| SL $1, trail 100 | 4,504 | +1,500 | 58.7 | 1.80 | 39 | 24/24 | +839 | +661 |
| SL $1, trail 150 | 4,291 | +1,462 | 49.5 | 1.66 | 52 | 23/24 | +892 | +570 |
| SL $2.50, trail 50 | 4,402 | +1,609 | 84.3 | 2.05 | 30 | 24/24 | +857 | +752 |
| SL $2.50, trail 100 | 3,983 | +1,531 | 75.2 | 1.66 | 51 | 24/24 | +899 | +631 |
| SL $2.50, trail 150 | 3,595 | +1,454 | 68.3 | 1.51 | 55 | 24/24 | +906 | +547 |
| मूल (SL 250 / TP 400) + हद | 4,391 | +1,591 | 84.7 | 2.04 | 34 | 24/24 | +829 | +762 |

SL $1 trail 50: औसत +$0.35 / trade, जीत औसत $0.86, हार औसत $0.98, 6.6 trade/दिन, 104 में 7 हफ़्ते minus (सबसे बुरा −$11), सबसे बुरा दिन −$14, लगातार 9 हार, $5 की हद 18 दिन लगी।
**$1 SL की गारंटी नहीं:** एक तेज़ झटके में 2 trade −$9.99 पर कटे।

## क्या इसे तोड़ सकता है: order भरने की देर (SL $1, trail 50, net $)
| देर | spread $3.5 | spread $7 | spread $18 |
|---|---|---|---|
| 0 | +2,235 | +2,078 | +1,487 |
| 100 ms | +1,547 | +1,365 | +861 |
| 250 ms | +1,196 | +1,013 | +434 |
| 500 ms | +878 | +713 | +226 |
| 1 s | +648 | +506 | +28 |
| 2 s | – | +248 | – |

Exness जैसी fill पर spread $18: +$1,128। कमाई का बड़ा हिस्सा level टूटने के पहले पल की तेज़ी से आता है। इसलिए order **broker के server पर असली BUY STOP / SELL STOP** हो, EA भाव देखकर market order न लगाए।

## भरोसे की जाँच
- नकली random भाव (बिना किसी pattern) पर simulator औसतन −$0.07 / trade देता है = ठीक spread जितना, यानी simulator अपने-आप मुनाफ़ा नहीं बनाता।
- Tick data पर उसी वक्त सिक्के से दिशा: +$0.03 / trade, असली दिशा +$0.35।
- `check.py` (अलग Python) से Dec 2026 का 1 हफ़्ता, 102 / 102 trade बिल्कुल same (बिना देर वाला रूप)। देर / Exness वाला हिस्सा selftest और random भाव से जाँचा, अलग code से नहीं।
- पड़ोसी settings (SL 50–400, trail 50–500, 30 जोड़) सब plus, यानी एक lucky ank नहीं। 1-second पर ZigZag depth 5 और 24 भी plus (आसान fill पर)।
- M1 candle वाला test ज़्यादा अच्छा दिखाता है (सिक्का भी plus), इसलिए M1 के अंक इस्तेमाल नहीं किए।

## सीमाएँ
1. Binance का भाव है, Exness BTCUSDm का नहीं। असली fill का नमूना छोटा है (71 order, 10 दिन, दूसरी EA के)।
2. USD news वाला pause test में नहीं है। तेज़ news में spread बढ़ने का असर अलग से नहीं गिना।
3. Bitcoin Dad के ZigZag की बाकी settings और entry की दूरी पता नहीं, इसलिए यह हूबहू वही bot नहीं।

## सलाह
SL $1 + trailing 50 / 50, order server पर, पहले DEMO। Demo में हर order की फिसलन log हो: औसत $20 से ऊपर जाए तो रुककर सोचें। EA बन गया: `ea/AMCBTC v1.00.mq5` (Lab v0.9.74)।

## चलाना
`gcc -O3 -march=native -o bt bt.c -lm; ./bt --selftest` · `run.json` में mode `1s` / `tick` / `delay` / `exness` बदलकर `feature-v*` पर push · `python3 -I table.py out/results-exness.jsonl`
