# 5m PRESSURE — BTC par 5 min candle ka dabaav, chhota profit (26 Dec 2026)

Ankush (26 Dec 2026, Strategy 7 manual BTC trade): "5 मिनट की कैंडल का एक प्रेशर बताया जो छोटा सा प्रॉफिट निकालने में हमें मदद करे ... हर कैंडल पे नहीं ... जो भी प्रॉफिट मिले ... लेके बाहर निकलना है ... ऑटो करना है"।

## Data aur niyam
- **Data:** Binance BTCUSDT spot **1m + taker buy volume** (order flow), 1 Jan 2025 → 25 Dec 2026 23:59 UTC, 10,42,560 bar. Workflow `pressure5m-data.yml`; data file sirf branch `feature-pressure5m-data` par (`research/pressure-5m/data/btc-m1-2025-01_2026-12-25.csv.gz`, 23 MB), main par nahi.
- **Spread:** Binance bhaav = Exness bid, ask = bid + spread. **Main $7**, jaanch $3.5 aur $18. Wajah: Ankush ke 26 Dec ke 3 trade jo EA ne turant kaat diye (v11.27 galti) −$0.04 / −$0.06 / −$0.07 = $3.5–7 spread; Lab ka purana BTC number $18.
- **0.01 lot:** $1 bhaav = $0.01. TP net (spread ke baad) **$0.10 / $0.20 / $0.30** = $10 / $20 / $30 bhaav.
- **Entry:** signal wali 5m candle band → agli candle ke open par MARKET. Intra signal (I1 / I2): candle ke pehle 1 / 2 minute ke baad.
- **Exit:** TP ya **time-out 15 / 60 min** par jo bhaav ho. Koi SL nahi. Ek waqt ek trade.
- **Control:** har signal ke wahi entry samay, **random disha 20 seed** (signal ka disha wala hunar alag dikhe). Saath me "har candle random disha".
- **A / B:** 2025 (A) aur 2026 (B) alag; pakka tabhi jab dono me plus aur random se behtar.
- `bt.py --selftest` 5 PASS. `hold.py` = TP tak hold (24 ghante tak), aapke S7 jaisa (trade chhodte nahi).

## Pressure ke tareeke (har ek follow + ULTA)
B1 bada body ≥60% + close kinare · B2 close top/bottom 15% · B3 taker BUY ratio ≥0.55 / 0.58 / 0.62 · B4 taker ≥0.56 + volume 1.5× · B5 3 lagatar ek rang · B6 badi candle 1.5 ATR · B7 EMA20 trend + pullback ke baad · B8 VWAP side + rang · B8b VWAP se 3 ATR door · B9 taker + close kinare + EMA20 · B10 lambi poonch · I1 / I2 pehle 1 / 2 min chaal ≥0.25 ATR + taker usi taraf. Kul 36 signal × 3 TP × 2 time-out × 3 spread.

## Nateeja
**186 me se ek bhi setting 2025 aur 2026 dono me plus nahi — kisi bhi spread par ($3.5 bhi).**

| Spread $7, TP $0.20, 15 min | trade | jeet % | avg 2025 / random | avg 2026 / random |
|---|---|---|---|---|
| Har candle random disha | 1,28,452 | 79.6 | −0.178 | −0.131 |
| B3 taker ≥0.58 (follow) | 93,059 | 77.3 | −0.193 / −0.176 | −0.145 / −0.135 |
| B1 bada body (follow) | 57,388 | 77.0 | −0.193 / −0.178 | −0.138 / −0.134 |
| I2 pehle 2 min (follow) | 68,346 | 78.0 | −0.160 / −0.168 | −0.144 / −0.140 |
| B5 3 same rang (ULTA) | — | — | random se +0.02 | random se +0.02 |

- **Dabaav ke saath (follow) random se kharab**, ULTA (fade) thoda behtar (best: B5 ULTA / B4 ULTA, random se +$0.02–0.04 per trade, dono saal) — par phir bhi **−$0.09 se −$0.15 per trade**. Sabse achha: B5 ULTA TP $0.30 / 60 min: 2025 −$0.125, 2026 −$0.110, worst −$60.73, 10.6% trade −$3 tak gaye.
- **Jeet 75–93% dikhti hai**, par haarne wale bade: time-out par avg −$1.4 (15 min) / −$3.5 (60 min).
- **Spread 0 par bhi random −$0.10 / trade.** Wajah (data se jaancha): BTC 1m candle jab TP ka bhaav chhooti hai to usi minute me avg ~$11 aur aage band hoti hai (`c − target | touch` +$11 har level $5–$100 par, BUY aur SELL dono; 1m ke baad aage koi jhukaav nahi, autocorr ≈ 0). Matlab **fixed chhota TP jeet ko kaat deta hai, haar poori lagti hai.** Ye trade-chunaav se nahi sudhrega; exit ka sawaal hai.

### TP tak hold (24 ghante, koi SL nahi) — `results-hold.json`, spread $7
| | trade | TP tak % | median min | 24h me bhi nahi (avg) | −$3 tak gaye (S7 lock) | sabse bura chalta |
|---|---|---|---|---|---|---|
| Random, TP $0.10 | 22,707 | 98.5 | 1 | 1.5% (−$21.9) | 9.1% | −$110 |
| Random, TP $0.30 | 15,144 | 97.7 | 3 | 2.3% (−$21.3) | 13.9% | −$165 |
| B4 ULTA, TP $0.30 | 9,844 | 97.7 | 3 | 2.3% (−$19.8) | 13.1% | −$90 |
| B3 taker follow, TP $0.30 | 13,111 | 97.5 | 3 | 2.5% (−$20.7) | 15.0% | −$99 |
Avg phir bhi −$0.11 se −$0.22 per trade. Har 100 me ~9–15 trade S7 cycle shuru karenge; un ka nateeja S7 grid par tikta hai (Lab both-side-grid roop D: gold par DD $58k).

## Saar
- 5m candle ka dabaav (body, close, taker buy/sell, volume, EMA, VWAP, pehle minute) **BTC par disha nahi batata** jo chhote TP ke liye spread aur haar ka kharcha nikaale.
- Ankush ke 26 Dec ke 6 / 6 plus aam baat hai (bina hunar ke bhi 80–98% TP lagta hai); asli hisaab haarne wale trade (S7 cycle) ka hai → v11.29 TRADE LOG (`PFX_TradeLog_<account>.csv`) se 50–100 trade baad unki apni entry vs random dekhni chahiye.
- Agla sahi test: **exit** (lock + trailing, jaise S7 $0.25 / $0.10) — 1m candle par trailing galat aata hai (FX PRIME scalp sabak), isliye Binance aggTrades / tick data chahiye.
- EA / app me koi badlaav nahi.
