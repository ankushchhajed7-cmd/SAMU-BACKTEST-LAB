# SAMU FX PRIME — 🧠 MASTER AI BRAIN entry backtest (22 Dec 2026)

Ankush: "एंट्री पॉइंट को परफेक्ट बनाना है ... एक ही फाइनल डिसीजन" + scalping ($0.25 lock, हर $0.10 trailing, −$2 पर उल्टा trade).
Yahi niyam SAMU FX PRIME v1.0.31 (`src/brain.js`) me hain — asli US OIL ke 2,613 minute par JS faisla = is Python ka faisla (100%).

## Chalaana
```
python3 -I research/fx-prime-entry/bt.py oil    # sab roop + random / ulta / purana ⚡ card, res_oil.json likhta hai
python3 -I research/fx-prime-entry/bt.py gold
python3 -I research/fx-prime-entry/bt2.py oil   # samay (NY / London / Asia) + LIMIT-only, exit c
python3 -I research/fx-prime-entry/bt3.py oil   # final (NY samay) vs ulta vs sikka (same samay + same order type)
```
Data (repo me pehle se): `research/s6-recovery/data/oil-2025-01-01_2026-12-22-{bid,ask}.csv.gz` (Dukascopy LIGHTCMDUSD M1), `data/dukascopy/XAUUSD_M1_2025.csv.gz`, `..._2026.csv.gz`.
Hisaab mid = (bid + ask) / 2 par, spread alag scenario (oil 0.014 / 0.03 / 0.05, gold 0.16 / 0.25). 0.01 lot: oil 10 barrel ($0.10 bhaav = $1), gold 1 oz.
−$2 chhoona = "lock" = −$2 gina (asli me ulta trade, nateeja haath ke faisle par). Ek samay par ek trade. 2025 = banaya, 2026 = bina badle jaancha.

Exit: a = seedha TP $0.25 · b = +$0.35 par stop +$0.25, har +$0.10 aage, $0.50 par band · **c = b bina $0.50 seema (final)**.

Nateeja aur final niyam: `RESULTS.md`.
