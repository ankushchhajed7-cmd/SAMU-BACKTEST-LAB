# US30 SCALP — $1 TP / $2 SL backtest (15 Dec 2026)

Ankush (call, 15 Dec raat): "SAMUSIGNAL AI me bahut analysis ho gaye, confusion hai — ek hi perfect scalping signal chahiye. Gold par nahi, **US30** par check karna. **TP $1, SL $2**." Isi se SAMUSIGNAL AI ka naya ek-hi SIGNAL page banega (sirf pass wala niyam).

## Faisla (seedha)
**12 niyam me se sirf ek pakka nikla: NY5 = New York market khulne (9:30 ET) ki pehli 5-min candle jis rang ki band ho, usi taraf trade.** Din me 1 trade.
- 0.02 lot (TP 50 / SL 100 point): 73 trade, **jeet 80.8%**, +$31, pehla 60% +$20, baad 40% +$11, DD $3. LIMIT: 64 trade, 82.8%, +$31.
- 0.03 lot (TP 33 / SL 67 point): 73 trade, 76.7%, +$22 · LIMIT 68 trade, **83.8%, +$35**.
- 4 / 4 mahine plus, BUY aur SELL dono plus, +2 point slip par bhi plus, trade median 2–5 min me band (asli scalp).
- Sikka (random 30 seed, wahi samay): 0 / 30 dono hisse plus. Yani NY5 ka fayda sikke se nahi aaya.

**Sawdhan:** sirf 100 din / ~70 trade (din me ek). TP 10–12 point (0.08–0.10 lot) par fail — TP itna chhota ho ki US30 ka shor SL maar de. Pehle paper / demo par forward test.

Baaki 11 niyam (last candle, EMA pullback, RSI, Bollinger, breakout, ulte) ya to minus, ya padosi setting me toot gaye. Asli scalp lot (0.05–0.10) par lagbhag sab minus.

## Data
INVESTOR-ID `data/m1/US30m_M1.csv.gz` (Exness-MT5Trial17, server UTC) → copy `research/us30-scalp/data/`. 100,000 M1 bar, **10 Aug 2026 22:55 → 19 Nov 2026 16:10** (100.7 din). Point 0.1, contract 1 (1 lot = $1 / index point). Ausat spread **1.21 point** (CSV se, har M1 ka apna). IS / OOS split **10 Oct 2026** (60 / 40).

## $1 / $2 ka matlab (lot par nirbhar)
US30 par $1 = lot ke hisaab se alag point. Isliye teen scale jaanche (sab me TP $1, SL $2):

| Scale | Lot | TP | SL | Break-even jeet (spread ke baad) |
|---|---|---|---|---|
| A | 0.01 | 100 pt | 200 pt | 67.1% |
| B | 0.05 | 20 pt | 40 pt | 68.7% |
| C | 0.10 | 10 pt | 20 pt | 70.7% |

SL TP ka dugna hai, isliye **har 3 me se 2 se zyada** trade jeetne padte hain — warna ghaata.

## Niyam (har band M5 candle par, lookahead nahi)
RND (sikka, control) · LAST (pichhli candle ka rang) · LAST_REV · EMA_PB (EMA20 > 50, low EMA20 chhua, close upar) · H1_PB (H1 EMA50 trend + M5 close EMA20 wapas paar) · RSI_MR (< 30 BUY / > 70 SELL) · RSI_TR (H1 trend + RSI 50 cross) · BB_MR (Bollinger 20/2 ke bahar close → ulta) · BRK (12 candle high / low tod) · BRK_REV · **NY5** (NY 9:30 ET ki pehli 5m candle ka rang; 1 Nov tak 13:30 UTC, baad 14:30 UTC) · NY5_REV.

Entry: MKT = agle M1 open (BUY ask) · LIM = signal close se 0.3 × TP peeche, 30 min valid. Session: ALL · CASH (NY 9:30–16:00 ET) · EU (07–13 UTC). Ek waqt ek trade, 4 ghante = band. Ek M1 me TP + SL dono = SL (sakht).
12 niyam × 3 scale × 2 entry × 3 session = **216 setting**.

## Nateeja (`result.txt`, `results.json`)
- 216 me 30 plus, 12 dono hisse plus (50+ trade).
- Niyam-wise ausat (sab setting): NY5 −$9 (8/18 plus, baaki scale C ki wajah se) · RSI_TR −$48 · H1_PB −$54 · EMA_PB −$127 · BRK −$138 · BB_MR −$162 · RND −$166 · RSI_MR −$195 · BRK_REV −$221 · LAST −$628 · LAST_REV −$650.
- RND scale B / C: jeet 59–63% dikhta hai (TP chhota, SL bada) par −$220 se −$646 — **jeet % dekh kar dhokha mat khana**.

## Pakki jaanch (`check-result.txt`, `hold-result.txt`)
| Setting | Padosi lot | Limit doori | +2 pt slip | Mahine | Faisla |
|---|---|---|---|---|---|
| **NY5 LIM CASH** | 0.01–0.06 sab plus, 0.02–0.04 dono hisse plus (82.8–84.1%) | 0.1–0.5 sab plus | +$8 | 4 / 4 plus | ✅ PASS |
| **NY5 MKT CASH** | 0.01–0.03 dono hisse plus; 0.04+ OOS minus | — | +$8.6 | 4 / 4 plus | ✅ PASS (0.02–0.03 lot) |
| RSI_TR LIM CASH 0.05 | 0.08 / 0.10 bada minus | 0.1 minus | −$2 | Sep minus | ❌ kamzor |
| BRK MKT CASH 0.01 | 0.03+ minus | — | plus | Aug minus | ❌ scalp nahi (73 trade 4 ghante time-out), padosi toote |

NY5 timing (`hold.mjs`): 0.02 lot median 5 min (90% 18 min), 0.03 lot median 2 min (90% 6–7 min). BUY 31 trade +$13 · SELL 42 trade +$18 (0.02 MKT) — dono taraf plus.

## Signal page ke liye niyam (NY5)
1. Sirf US30, din me ek baar: NY market khulne ke 5 min baad (IST: 1 Nov tak 7:05 PM, ab winter me **8:05 PM**).
2. 9:30–9:35 ET ki 5m candle hari = BUY, laal = SELL (doji / barabar = trade nahi).
3. Order: Buy Limit (candle close se 0.3 × TP neeche) / Sell Limit (0.3 × TP upar), 30 min me na bhare to cancel. Ya seedha market.
4. Lot 0.02 → TP 50 pt ($1) / SL 100 pt ($2). Lot 0.03 → TP 33 / SL 67. **0.08+ lot (TP 12 pt se kam) mat lena.**
5. Pehle 20–25 trade paper / demo, phir real.

## Files
`bt.mjs` (`--selftest`) · `check.mjs` (padosi, slip, mahina, random 30 seed) · `hold.mjs` (samay + BUY / SELL) · `result.txt` · `check-result.txt` · `hold-result.txt` · `results.json` · `data/US30m_M1.*`
