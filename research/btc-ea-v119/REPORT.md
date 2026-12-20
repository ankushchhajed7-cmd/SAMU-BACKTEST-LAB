# BTC EA v1.19 — Rk Combo ke hisse ka backtest (BTC + GOLD)
20 दिसंबर 2026 · Lab v0.9.54 · `engine.mjs` + `run.mjs` → `results.json`

## क्या जाँचा
BTC EA v1.18 (Buster BTC clone) के नियम: M30 पर ZigZag swing high/low पर BUY STOP / SELL STOP (72 घंटे पुराने swing तक,
ADX ≥ 20, ATR filter), breakeven, Buster trailing, day loss। उस पर Rk Combo के हिस्से जोड़कर देखे:

| रूप | क्या |
|---|---|
| A | v1.18 जैसा है (BTC: SL $1.50, TP $6, trail $0.55 / $0.50 · Gold: BTCGOLD v1.02 — SL $5, TP $20, trail $1.80 / $1.60) |
| B1 | A + fill के बाद SL (असली fill price से): BTC $1 · Gold $2.5 / $3.3 / $5 |
| B2 | A + profit lock ($1 BTC / $3 gold से 50%) — Buster trailing की जगह |
| B | B1 + B2 (Rk वाला exit) |
| C1 / C2 / C | B + RSI filter / + BOS-CHoCH filter / + दोनों |

सब $ 0.01 lot पर। Data: BTC = Binance BTCUSDT M1 1 Apr–3 Dec 2026 (`data/`), spread $18 और $25।
Gold = Dukascopy XAUUSD M1 2021 → 4 Dec 2026 (असली bid/ask, औसत spread ~$0.40) और Exness जैसा fixed $0.26।
Model: M1 candle पर; पहले SL/TP (candle शुरू वाले SL से), फिर candle के best price से BE / trailing / lock (अगली candle से लागू)।
News filter model नहीं हुआ।

## BTC (spread $18) — 1 Apr–3 Dec 2026
| रूप | trades | net $ | जीत % | PF | max DD $ | IS Apr–Jul | OOS Aug–Dec |
|---|---|---|---|---|---|---|---|
| A v1.18 | 467 | +101.9 | 63.8 | 1.51 | 33.1 | +31.4 (DD 33.1) | +69.8 (DD 20.4) |
| **B1 fill के बाद SL $1** | 467 | **+101.7** | 58.7 | 1.57 | **18.7** | +30.1 (DD 10.2) | +71.4 (DD 18.7) |
| B2 profit lock | 460 | +80.5 | 63.9 | 1.40 | 37.3 | +16.4 | +64.4 |
| B Rk exit | 467 | +90.5 | 59.3 | 1.51 | 16.7 | +24.8 | +65.1 |
| C1 B + RSI | 453 | +98.4 | 60.0 | 1.59 | 15.1 | +31.6 | +66.1 |
| C2 B + BOS | 408 | +82.7 | 57.6 | 1.50 | 16.1 | +29.7 | +53.1 |
| C B + RSI + BOS | 394 | +84.7 | 57.4 | 1.54 | 14.3 | +29.9 | +54.8 |

Spread $25: A +75.0 (DD 34.0) · B1 +77.7 (DD 19.6) · B +61.8 (DD 18.6) · C1 +64.8 (DD 16.6)।

**BTC नतीजा:** fill के बाद $1 SL (B1) से कमाई लगभग वही, पर drawdown आधा (33 → 19), IS और OOS दोनों में।
Profit lock (B2) Buster trailing से कमज़ोर। RSI filter थोड़ा DD घटाता है; BOS filter BTC पर कमाई घटाता है।

## GOLD — Dukascopy असली spread (~$0.40)
हर रूप, हर SL ($2.5 / $3.3 / $5), हर दौर में **minus**:
- A v1.18 (BTCGOLD): 2021–23 −$463 · 2024–26 −$460 · Apr–Dec 2026 −$241
- सबसे कम बुरा C (B + RSI + BOS), SL $3.3: −$284 · −$168 · −$50

## GOLD — spread $0.26 (Exness जैसा), fill SL $3.3
| रूप | 2021–23 | 2024–26 | Apr–Dec 2026 (DD) |
|---|---|---|---|
| A v1.18 | −322 | +209 | −16 (161) |
| B1 | −309 | +142 | +15 (127) |
| B | −349 | +123 | +3 (107) |
| C1 | −362 | +191 | +19 (98) |
| C2 | −219 | +216 | +87 (127) |
| **C B + RSI + BOS** | −225 | +258 | **+116 (114)** |

**GOLD नतीजा:** यह swing-stop तरीका gold पर पक्का नहीं। Spread तय करता है: $0.40 पर हर रूप minus,
$0.26 पर 2024–26 में plus पर 2021–23 में minus। Gold पर BOS + RSI filter मदद करते हैं (BTC का उल्टा)।
एक जाँच: profit lock बिना TP के gold पर एक BUY 2024 से 2026 तक 2.7 साल चला (+$1,769) — इसलिए TP max हमेशा रखा।

## फ़ैसले की सलाह
1. BTC preset = v1.18 + fill के बाद SL $1 (B1), Buster trailing रहे। RSI filter एक switch (default OFF)।
2. Profit lock 50% एक option रहे, default OFF।
3. Gold preset: demo / paper पर ही, RSI + BOS ON, SL $3.3, सिर्फ़ $0.26 या कम spread वाले broker पर। Real पर नहीं।
4. सीमा: M1 data पर trailing का अंदाज़ा थोड़ा अच्छा दिखता है; BTC data Binance का है (Exness BTCUSDm नहीं); news filter नहीं।
