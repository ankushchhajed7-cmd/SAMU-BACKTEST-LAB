# 5m PRESSURE part 2 — EXIT TEST: lock + trailing vs fixed TP, BTC 1-second (26 Dec 2026)

Ankush (26 Dec 2026): "हाँ, exit test करो" — part 1 ne dikhaya ki BTC TP chhoone wali minute me avg ~$11 aage jaata hai, isliye chhota fixed TP jeet kaatta hai.

## Data aur niyam
- **Data:** Binance BTCUSDT **1-second** klines, 1 Jun 2026 → 25 Dec 2026 23:59 UTC, 1,79,71,200 second. GitHub Actions workflow `pressure5m-exit.yml` me download + chalaya (data repo me nahi), nateeja `results-exit.json`, log `exit-run-output.txt`. `exit.py --selftest` 4 PASS.
- **Spread:** $7 (main) aur $3.5. Bhaav = Exness bid, ask = bid + spread. 0.01 lot.
- **Entry:** har 5 min ka pehla second, ek waqt ek trade. Entry me hunar nahi (part 1), isliye SAB BUY aur SAB SELL dono chala ke milaya → sirf exit ka asar.
- **Exit:** fixed TP (net) ya trailing: P&L trigger chhue → lock; stop = max(floor, peak − trail); stop chhua → band; cap chhua → band. Nahi to time-out 15 min / 60 min / 24 ghante. Ek second ke andar pehle stop (pichhle second tak ke peak se), phir cap.
- **Aadhe:** Jun–mid Sep (h1) aur mid Sep–Dec (h2).

## Nateeja (avg $ per trade, 0.01 lot)

### Spread $7
| Exit | 15 min | 60 min | 24 ghante |
|---|---|---|---|
| FIX 0.10 | −0.143 | −0.160 | −0.172 |
| FIX 0.20 | −0.135 | −0.155 | −0.179 |
| FIX 0.30 | −0.130 | −0.150 | −0.172 |
| **S7: lock 0.25, trail 0.10, cap 0.50** | −0.059 | −0.064 | −0.072 |
| lock 0.25, trail 0.10, **cap nahi** | −0.015 | −0.010 | −0.007 |
| v11.25: +0.35 par lock 0.25, trail 0.10 | −0.018 | −0.008 | −0.000 |
| lock 0.10, trail 0.05 | −0.007 | −0.008 | −0.013 |
| lock 0.25, trail 0.20 | −0.013 | −0.006 | −0.001 |
| +0.50 par lock 0.30, trail 0.20 | −0.022 | −0.007 | +0.022 |

### Spread $3.5
| Exit | 15 min | 60 min | 24 ghante |
|---|---|---|---|
| FIX 0.20 | −0.102 | −0.120 | −0.141 |
| **S7 (cap 0.50)** | −0.022 | −0.029 | −0.042 |
| lock 0.25, trail 0.10, cap nahi | **+0.026** (h1 +0.029, h2 +0.023) | +0.027 | +0.023 |
| lock 0.10, trail 0.05 | +0.031 | +0.029 | +0.028 |
| lock 0.25, trail 0.20 | +0.028 | +0.031 | +0.029 |
| v11.25 (+0.35 par lock) | +0.020 | +0.031 | +0.038 |

- **Trailing fixed TP se bahut behtar:** $7 par nuksaan −$0.13…−0.18 se ghat kar −$0.01…−0.02 (lagbhag 90% kam). $3.5 par trailing (cap ke bina) **+$0.02–0.03 per trade, dono aadhe plus.**
- **S7 ka $0.50 cap mehnga:** cap hatane se har spread aur time-out par +$0.04–0.065 per trade. Wajah wahi: jeet ko aage chalne do.
- **Lock / trail ka aakaar kam maayne rakhta hai:** lock 0.10 / trail 0.05, lock 0.25 / trail 0.10, lock 0.25 / trail 0.20 sab $0.01 ke andar.
- **Haar wahi rehti hai:** jeet 74–97%, par haarne wala avg −$1.2 (15 min), −$2.7 (60 min), −$14…−$16 (24 ghante, 2–3% trade). Worst: −$22.8 (15 min), −$45 (60 min), −$67 (24 ghante). 3–13% trade −$3 (S7 lock) tak jaate hain (24 ghante: 8–18%).
- **24 ghante hold me disha ka asar:** is samay BTC neeche gaya, isliye BUY minus, SELL plus (jaise S7 cap nahi: BUY −$0.074, SELL +$0.047 @ $7). Plus ka bada hissa trend ka; isliye 15 / 60 min wale aank zyada bharose ke.

## Saar
- Exit badalne se fayda saaf aur dono aadhe me same: **fixed chhota TP nahi, lock + trailing, aur upar ka cap nahi.**
- Plus / minus spread par tika hai: $3.5 par plus, $7 par lagbhag barabar (thoda minus). Asli Exness BTCUSDm spread (Ankush ke samay par) dekhna zaroori.
- Entry ab bhi random — Ankush ki apni entry agar random se behtar hai (v11.29 TRADE LOG), to woh upar se judega.
- 1-second candle me bhi second ke andar ka kram pata nahi; EA tick par chalta hai, Exness ka fill / slippage alag ho sakta hai → DEMO pe pehle.
- EA / app me koi badlaav nahi.
