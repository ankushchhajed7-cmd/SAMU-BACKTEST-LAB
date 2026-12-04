# PATTERN 14 — asli backtest (4 Dec 2026)

**Kya:** SAMUSIGNAL AI ke 🧩 PATTERN page ke 14 pattern (engine `src/patternrules.js` v1.2.0). Har band candle par wahi `analyzeAll()` (250 candle ki khidki), har mila pattern ka order (MARKET / LIMIT / STOP, wahi Entry / SL / TP) Exness **M1** par chalaya.

**Data:** INVESTOR-ID `data/m1` — 28 forex + XAUUSD + US30, 101 din (2026-08-10 → 2026-11-19). Timeframe 5m / 15m / 1H.

**Niyam:** spread CSV se (BUY ask par bharta, SELL ask par band), pending 4 ghante, max 24 ghante, ek M1 me TP + SL dono = SL, fill wali M1 par TP nahi. Ek hi setup 12 candle me dobara nahi gina. R = (nikasi − bharav) / risk.

**Owner ka sawaal (4 Dec):** "score nakli to nahi?" — PATTERN v1.0–1.1 ka score chart ki banawat naapta tha, jeet ki sambhavna nahi; "bharosa" me har saath wale chart ka +4 bonus nakli tha (80 → 92). v1.2.0 se FINAL is record se.

## Nateeja — sab fit signal (score ≥ 70)

| Symbol TF | Fit signal | Jeet % | औसत R |
|---|---|---|---|
| XAUUSD 5min | 12852 | 24 | -0.12 |
| XAUUSD 15min | 3628 | 28 | 0.01 |
| XAUUSD 1h | 657 | 31 | -0.1 |
| US30 15min | 3567 | 28 | 0.05 |
| EURUSD 15min | 3490 | 25 | -0.14 |
| GBPUSD 15min | 3411 | 26 | -0.08 |
| USDJPY 15min | 3522 | 25 | -0.15 |

- Kul mila kar 14 pattern **edge nahi dete**: forex 5m par spread ki wajah se bada minus, gold 15m lagbhag barabar (≈ 0R).
- Gold 15m par score 85+ thode behtar (+0.16R), 55–69 minus (−0.12R): score kuch batata hai, par wo jeet % nahi hai.

## Pass wale chart (app sirf inhi par FINAL deta hai)

Shart: 30+ fit trade, औसत R ≥ 0.10, pehle 60% aur baad ke 40% (dono 10+ trade) me R ≥ 0.05.

| Symbol TF | Pattern | Trade | Jeet % | औसत R | Pehla 60% | Baad 40% |
|---|---|---|---|---|---|---|
| AUDCHF 1h | fvg | 43 | 53 | 0.29 | 0.31 | 0.23 |
| AUDJPY 15min | ch | 543 | 21 | 0.1 | 0.06 | 0.16 |
| AUDJPY 15min | flag | 198 | 45 | 0.36 | 0.48 | 0.16 |
| AUDJPY 15min | hs | 57 | 49 | 0.13 | 0.13 | 0.12 |
| AUDNZD 1h | fvg | 36 | 56 | 0.21 | 0.12 | 0.36 |
| AUDUSD 15min | hs | 62 | 52 | 0.16 | 0.1 | 0.36 |
| AUDUSD 1h | hhhl | 101 | 41 | 0.4 | 0.35 | 0.45 |
| AUDUSD 1h | sd | 48 | 48 | 0.25 | 0.12 | 0.52 |
| CADJPY 1h | rt | 139 | 40 | 0.1 | 0.08 | 0.12 |
| CADJPY 5min | m | 44 | 73 | 0.34 | 0.38 | 0.3 |
| CHFJPY 1h | ch | 108 | 44 | 0.56 | 0.24 | 1.1 |
| CHFJPY 1h | hhhl | 116 | 37 | 0.26 | 0.27 | 0.24 |
| EURCAD 15min | hs | 88 | 55 | 0.3 | 0.4 | 0.09 |
| EURCHF 1h | fvg | 45 | 56 | 0.33 | 0.18 | 0.66 |
| EURJPY 15min | hs | 69 | 64 | 0.42 | 0.35 | 0.53 |
| EURJPY 1h | hhhl | 134 | 32 | 0.13 | 0.09 | 0.19 |
| EURUSD 15min | flag | 138 | 34 | 0.12 | 0.08 | 0.16 |
| EURUSD 15min | hs | 50 | 68 | 0.57 | 0.3 | 1.09 |
| GBPAUD 5min | m | 40 | 65 | 0.19 | 0.16 | 0.29 |
| GBPJPY 1h | hhhl | 120 | 47 | 0.36 | 0.48 | 0.12 |
| GBPNZD 1h | hhhl | 124 | 49 | 0.45 | 0.54 | 0.26 |
| GBPUSD 15min | ch | 401 | 27 | 0.35 | 0.09 | 0.66 |
| GBPUSD 1h | rt | 122 | 48 | 0.38 | 0.23 | 0.63 |
| US30 15min | sweep | 464 | 18 | 0.26 | 0.34 | 0.16 |
| US30 15min | hs | 41 | 49 | 0.16 | 0.12 | 0.25 |
| US30 15min | wedge | 257 | 25 | 0.19 | 0.07 | 0.41 |
| US30 1h | ch | 95 | 37 | 0.9 | 0.29 | 1.77 |
| US30 5min | ch | 2228 | 22 | 0.16 | 0.08 | 0.27 |
| US30 5min | hs | 211 | 55 | 0.29 | 0.18 | 0.44 |
| US30 5min | flag | 601 | 36 | 0.13 | 0.08 | 0.2 |
| USDCAD 1h | flag | 58 | 47 | 0.3 | 0.22 | 0.43 |
| USDJPY 15min | hs | 61 | 62 | 0.34 | 0.39 | 0.23 |
| USDJPY 5min | m | 49 | 69 | 0.29 | 0.29 | 0.28 |
| XAUUSD 15min | ch | 533 | 23 | 0.25 | 0.1 | 0.43 |
| XAUUSD 1h | sd | 56 | 48 | 0.63 | 0.23 | 1.65 |
| XAUUSD 5min | fib | 34 | 38 | 0.37 | 0.42 | 0.23 |

36 combo pass, 1228 me se. Itne combo me kuch kismat se bhi pass ho jaate hain — isliye paper par parakhna zaroori. Data sirf ~100 din ka hai.

## App me
- `pattern-stats.json` → SAMUSIGNAL-AI `data/pattern-stats.json`. PATTERN v1.2.0: FINAL sirf pass wale fit chart se (sabse zyada औसत R); koi nahi / record nahi / ulte = NO TRADE.
- Engine ya data badle to dobara: `node bt.mjs <m1 dir> <SYMBOLS> 5min,15min,1h` → nayi `pattern-stats.json` app me copy.
