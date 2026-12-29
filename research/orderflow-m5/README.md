# ORDER FLOW M5 — 5m BTC candle ka PEHLA minute, 5 check, usi candle me chhota trade (29 Dec 2026)

Ankush (29 Dec 2026): "5 मिनट की कैंडल का पहला मिनट ... ऑर्डर फ्लो 70% ... ट्रेंड ... वॉल्यूम ... एनालिसिस ने सिर्फ बताया कि बाय करो या सेल करो", "सपोर्ट के नीचे SL ... टीपी भी ट्रेल", "$0.25 से $0.50", "100 में से 80 ट्रेड?"

## Niyam (app ka wahi code: `app/orderflow.js` = samu-fx-prime `src/orderflow.js` v1.1.14)
1. pehle minute me ek taraf 70%+ (Binance taker) · 2. 1H trend usi taraf (swing) · 3. volume ≥ 1.5 × pichhle 20 pehle-minute ka ausat · 4. minute apne high / low ke paas band (70%+) · 5. saamne ka level $50 se door. Spread ≤ 20%. SELL ulta.
- **Data:** Binance BTCUSDT spot 1m + taker, 1 Jan 2025 → 25 Dec 2026 (branch `feature-pressure5m-data`); exit 1-second klines se (GitHub Action `orderflow-m5-exit.yml`). Bid = Binance bhaav, ask = bid + $7. 0.01 lot. Slippage / der nahi joda. News lock nahi laga (calendar itihaas nahi).
- **Control:** wahi samay, random disha, 20 seed.

## Bhaag A — TP = SL (candle ke andar), `run.mjs`, `results.json`
5/5 signal din me 2–3. TP = SL = 0.5–1.5 ATR: **jeet 42–45%**, har setting har saal minus (−$0.04 se −$0.09), random jaisa. Flow 60 / 65 / 70 / 75 / 80% — koi bhi plus nahi. Koi akela check bhi nahi.

## Bhaag B — app ka asli exit, `exit.mjs`, `results-exit.json`, `trades-exit.csv`
SL support ke neeche ($0.50–$2.00), +$0.35 par +$0.25 lock, $0.10 trail, candle band tak lock na lage to band. 2,613 trade:

| | 2025 | 2026 |
|---|---|---|
| Jeet | 58.2% | 56.6% |
| Ausat / trade | +$0.021 (±0.020) | +$0.010 (±0.020) |
| **Random disha, wahi exit** | **+$0.028** | **+$0.008** |

Kul +$42 (2 saal), sabse badi giraavat $32, ausat jeet +$0.48, ausat haar −$0.60. 15 min tak rakho to jeet ~64%, 60 min ~66% — par random disha bhi utni hi.

## Saar
- **5 check disha nahi batate:** nateeja random disha ke barabar. Sudhaar (minus se lagbhag barabar) sirf lock + trail se aaya, jaise `pressure-5m/RESULTS-EXIT.md` me.
- **Lagbhag brake-even**, aur isme slippage / EA ki der nahi. Asli me thoda minus maano. 80% jeet nahi.
- App me sirf paper + DEMO. 100+ demo trade se asli spread / slippage dekhna.
- Galti jo pakdi gayi: pehle run me lock ke paar khulne par bhi lock wala bhaav maana tha (random bhi plus dikha), `settle()` theek karke run 2.
- `node run.mjs --selftest` 6 PASS.
