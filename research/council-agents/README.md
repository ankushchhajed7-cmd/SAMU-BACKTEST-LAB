# SAMU FX PRIME — AI Council के agents की जाँच (29 Dec 2026)

Ankush (29 Dec 2026): "5 कंफर्मेशन मिला उसके बाद मैंने BTC को ट्रेड लिया, लेकिन कल रात का भी ट्रेड मेरा ऑपोजिट गया और आज सवेरे का भी ... कौन सा AI एजेंट रखना है, कौन सा हटाना है, कौन सा ऐड करना है ... बिना कोई एक्सक्यूज़ दिए सर्च करना स्टार्ट करना।"

## कैसे जाँचा
- **App का वही code** (`app/` = SAMU-FX-PRIME v1.1.10 का council.js, pressure.js, engine.js, brain.js), हर 5m candle के 2:00 मिनट पर, जैसे ANALYSIS / AUTO दबाने पर: बंद 1m + चल रही 5m candle, 15m, 1H, BTC पर Binance taker (order flow + volume)।
- **Data:** BTC = Binance BTCUSDT 1m + taker, 1 Jan 2025 → 29 Dec 2026 06:00 UTC (2,06,520 फ़ैसले)। Gold = Dukascopy M1, Jan 2025 → 4 Dec 2026 (1,37,305)। US OIL = Dukascopy M1, Jan 2025 → 23 Dec 2026 (1,38,951)। Gold / oil पर taker नहीं (app जैसा अंदाज़ा वाला order flow, volume की जगह 1m फैलाव)।
- **Spread:** BTC $7, gold 0.20, oil 0.014 (Exness)।
- **जीत:** entry के बाद पहले +1 ATR(5m) मुनाफ़ा या पहले नुकसान (4 घंटे तक)। BUY ask पर, SELL bid पर, इसलिए spread हर trade में। BTC पर ATR(5m) बीच का मान ~$114, यानी brake-even जीत ~51.5%।
- **Random:** उसी समय BUY और SELL दोनों का औसत। agent का "हुनर" = उसकी जीत − random। 2025 (A) और 2026 (B) अलग; पक्का तभी जब दोनों में random से अच्छा।
- **s6:** PERSONAL FX S6 जैसा: +$0.35 पहले या −$2 पहले (0.01 lot), 8 घंटे।

## नतीजा 1: ✅ पक्का (5–6 वोट) random से **कमज़ोर**, तीनों market, दोनों साल
| | BTC 2025 / 2026 | Gold 2025 / 2026 | US OIL 2025 / 2026 |
|---|---|---|---|
| पक्का जीत % | 46.5 / 46.5 | 46.9 / 46.7 | 42.1 / 46.4 |
| random (उसी समय) | 48.5 / 48.0 | 47.6 / 48.4 | 44.9 / 47.5 |
| फ़र्क़ | **−1.9 / −1.5** | **−0.7 / −1.8** | **−2.8 / −1.1** |
| 6/6 का फ़र्क़ | −2.0 / −2.1 | −0.3 / −1.9 | −4.8 / −3.6 |
| पक्का का ULTA | +1.9 / +1.5 | +0.7 / +1.8 | +2.8 / +1.1 |

जितने ज़्यादा agent साथ, उतना बुरा (6/6 सबसे बुरा)। LIMIT / STOP / MARKET तीनों में यही। गहरे LIMIT (0.35–1.5 ATR पीछे, `limit.py`) से भी नहीं सुधरा: जो LIMIT भरते हैं वे और बुरे (BTC 1 ATR पीछे: 42.3% बनाम उल्टा 45.5%)।

## नतीजा 2: agents एक-दूसरे की **नकल** (दोनों ने राय दी तो एक ही दिशा %)
| जोड़ी | BTC | Gold | Oil |
|---|---|---|---|
| Price Action – Volume Scout | 89 | 89 | 90 |
| Price Action – Order Flow | 88 | 87 | 87 |
| Trend – Momentum | 81 | 81 | 81 |
| Price Action – Momentum | 80 | 80 | 80 |
| Order Flow – Volume Scout | 80 | 76 | 77 |
| Smart Money – Trend | 40 | 36 | 35 |

Price Action, Volume Scout, Order Flow तीनों "पिछले कुछ मिनट भाव किधर गया" ही नापते हैं; Momentum और Trend भी साथ चलते हैं। इसलिए "5 confirmation" असल में **2 अलग बातें** हैं: (1) भाव अभी-अभी चला, (2) trend उसी तरफ़। ये वोट चाल **हो जाने के बाद** आते हैं, फिर 5m पर भाव थोड़ा वापस आता है।

## नतीजा 3: हर agent अकेला (साथ चलें) — किसी में हुनर नहीं
BTC फ़र्क़ (2025 / 2026): Trend 0.0 / +0.3 · Price Action −0.7 / −0.7 · Momentum −0.1 / −0.2 · Order Flow −0.3 / −0.3 · Smart Money −0.7 / −0.3 · Volume −0.8 / −0.7। Gold / oil में भी सब −2 से +0.3 के बीच। उल्टा करने पर हल्का (+0.3 से +2) अच्छा, पर spread के बाद फिर भी घाटा।

## नतीजा 4: नए agent (उम्मीदवार)
| नया | BTC | Gold | Oil |
|---|---|---|---|
| 1H EMA200 / 4H EMA50 / 1H EMA50 / 5m EMA200 की तरफ़ | −0.1 से +0.5 | 0.0 से +0.5 | −1.0 से +0.4 |
| कल का high / low टूटा (साथ) | +0.5 / +1.3 | **+1.4 / +1.2** | −0.8 / −0.4 |
| VWAP की तरफ़ | +0.2 / 0.0 | (volume नहीं) | (volume नहीं) |
| Bollinger से बाहर, |%B| > 1 (उल्टा) | +0.9 / +0.1 | +0.2 / +1.0 | +2.7 / +1.6 |
| 1 घंटे में 3 ATR+ चाल (उल्टा) | +1.4 / +0.3 | +0.3 / +0.2 | **+2.6 / +2.3** |
| Binance taker 15 min >55% (साथ) | −1.0 / −0.5 | (taker नहीं) | (taker नहीं) |
| Binance taker 15 min (उल्टा) | +1.0 / +0.5 | (taker नहीं) | (taker नहीं) |
| **पक्का + 1 घंटे में 2 ATR+ चाल → उल्टा** | **+2.1 / +1.3** | **+1.8 / +2.2** | **+2.1 / +2.1** |

सबसे पक्का पैटर्न (तीनों market, दोनों साल): **5–6 agent साथ + पिछले 1 घंटे में 2 ATR से ज़्यादा चाल = पीछा, अगला कदम उल्टा थोड़ा ज़्यादा**। फिर भी जीत ~49–50%, BTC का brake-even ~51.5%: अकेले इससे भी पैसा नहीं।
Funding rate / Binance futures data यहाँ से नहीं मिला (proxy 403), जाँचा नहीं।

## 28 Dec शाम → 29 Dec सुबह के BTC पक्के signal (दोबारा बनाए, IST)
12 पक्के signal: 3 जीते, 9 हारे (1 ATR)। हारे ज़्यादातर तब जब भाव 1 घंटे में पहले ही 2–6 ATR चल चुका था और Bollinger के बाहर था (जैसे 28 Dec 9:00 PM BUY 5/6, 29 Dec 9:45 AM BUY 6/6, 11:00 AM BUY 5/6)। App का अपना record (और → CSV) से पक्का पता चलेगा कि आपने कौन-से दो लिए।

## मतलब (सुझाव, app में अभी कोई बदलाव नहीं)
1. **"5 पक्का" को entry signal न मानें।** यह "चाल हो चुकी" का मीटर है।
2. **हटाएँ / मिलाएँ:** Price Action + Volume Scout + Order Flow = एक वोट ("अभी का दबाव"); Momentum को Trend में मिलाएँ। गिनती ईमानदार होगी (6 की जगह 3 अलग बातें)।
3. **रखें:** Trend (बड़ा timeframe), Smart Money (सबसे कम नकल), News और Risk रोक।
4. **जोड़ें:** "पीछा रोक" agent: पिछले 1 घंटे में फ़ैसले की दिशा में 2 ATR+ चाल या Bollinger बाहर = पक्का नहीं, "रुको, पीछे मत भागो"। Gold पर "कल का high / low टूटा"।
5. 5m पर कोई भी जाँचा गया तरीक़ा spread के बाद पैसा नहीं देता। बड़े timeframe (4H EMA 9/21/50, `research/ema-9-21-50`) पर तीनों market में plus मिला था; वह अलग तरह का trading है (हफ़्ते में कुछ trade)।

## फ़ाइलें
`run.mjs` (फ़ैसले + नतीजे बनाता है; `SYM=XAU/USD` / `USOIL`), `analyze.py` (हर agent / नियम), `combos.py` (मिलान), `limit.py` (गहरा LIMIT), `results-btc.json`, `results-gold.json`, `results-oil.json`, `data/btc-m1-recent.csv` (25–29 Dec, workflow `council-data.yml`)। पुराना BTC 1m data: branch `feature-pressure5m-data`।
