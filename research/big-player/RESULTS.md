# BIG PLAYER plan — Liquidity sweep entry ki jaanch (25 Dec 2026)

Ankush ka sawaal (25 Dec 2026, 8:14 PM IST): bade players (bank, fund) jaisa soch kar trade karne ke liye kaisa platform chahiye. Plan ka pehla kadam: kya "sweep" (level todkar wapas aana, phir ulti disha me entry) me sach me koi fayda hai? Ye test usi ka jawab hai. **Koi EA / app change nahi.**

## Niyam (script `sweep.mjs`)
- **Level:** PD = pichhle din ka high / low (din NY 17:00 se badalta), PW = pichhle hafte ka high / low, RN = round number (oil har $1, gold har $50), H1 = pichhle 1 ghante ka high / low (SAMU FX PRIME ke Smart Money agent jaisa).
- **Sweep BUY:** candle ka low level se neeche gaya, close level ke upar, aur pichhli candle level ke upar band thi. SELL ulta.
- **Entry** agli candle ke open par (BUY = ask). **SL** = sweep wick se 0.1 ATR(14) aage. **TP** = 1R ya 2R. Time stop 12 ghante (1h candle par 48 ghante). Ek waqt me ek trade. Har level har din har side ek baar.
- **Koi time-of-day filter nahi.**
- **Random control:** utne hi trade, random samay + random side + same SL doori + same TP, 20 alag seed. Sweep ka fayda = sweep ka ausat R − random ka ausat R.
- **Data:** US OIL (Dukascopy LIGHTCMDUSD M1 bid / ask) 1 Jan 2025 → 22 Dec 2026; Gold (Dukascopy XAUUSD M1) 3 Jan 2021 → 4 Dec 2026. Spread Exness jaisa rakha: oil 0.014, gold 0.20 (`--spread=`), aur spread 0 par bhi (sirf disha ki jaanch).
- SL aur TP ek hi minute me lage to SL maana (sakht hisaab, random par bhi same).

## Nateeja ek line me
**Sweep entry akele me fayde ka rasta nahi hai.** US OIL par disha me bahut chhota fayda dikhta hai (spread 0 par random se +0.02 se +0.08 R), par Exness spread 0.014 lagate hi sab minus. Gold par 6 saal me random jitna ya usse bhi kharab. 1 ghante ki candle par bhi yahi.

| Jaanch (Exness spread) | Sabse achha roop | Ausat R | Random ausat R | Paisa? |
|---|---|---|---|---|
| US OIL 5m | PD sweep, SL ≥ 1 ATR, TP 1R | −0.049 | −0.107 | Nahi (minus) |
| US OIL 5m | H1 sweep (Smart Money agent jaisa), TP 1R | −0.158 | −0.196 | Nahi |
| US OIL 1h | RN sweep, TP 2R | +0.025 | −0.003 | Lagbhag 0, 1,104 trade me +27 R; random best +0.09 |
| Gold 5m | RN sweep, TP 2R | −0.092 | −0.116 | Nahi |
| Gold 5m | H1 sweep, TP 1R | −0.215 | −0.242 | Nahi |
| Gold 1h | sab level | −0.04 se −0.15 | −0.04 se −0.06 | Nahi, random se kharab |

## Iska matlab plan ke liye
1. BIG PLAYER tab me sweep sirf **jaankari** (nakshe par nishaan) rahe, akela BUY / SELL signal nahi.
2. Smart Money agent abhi H1 sweep par 70 confidence ka vote deta hai — ye test kehta hai us vote me random se zyada dum nahi. Vote ka wazan kam karna Ankush ki haan par.
3. Sweep tabhi kaam ka ho sakta hai jab saath me asli order flow / COT jaisa doosra saboot ho. Wo test agla kadam (data Lab workflow se laana padega).

## Poori table

### US OIL 5m, spread 0 (sirf disha)  (2025-01-01 → 2026-12-22)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 2789 | 50.2 | 0.005 | -0.029 | 0.014 | 0.007 / 0.004 | 411.8 |
| PD | TP1R | 381 | 50.7 | 0.017 | -0.041 | 0.052 | -0.022 / 0.055 | 86.1 |
| PW | TP1R | 203 | 44.3 | -0.113 | -0.034 | 0.106 | -0.048 / -0.184 | 9.1 |
| RN | TP1R | 2324 | 50.9 | 0.017 | -0.031 | 0.001 | 0.024 / 0.014 | 450.5 |
| H1 | TP1R | 15223 | 50.7 | 0.013 | -0.054 | -0.041 | 0.037 / -0.006 | 150.5 |
| ALL | TP2R | 2632 | 34.8 | 0.04 | 0.007 | 0.067 | 0.082 / 0.017 | 163.2 |
| PD | TP2R | 381 | 34.4 | 0.033 | 0.006 | 0.139 | 0.047 / 0.02 | 78.9 |
| PW | TP2R | 202 | 30.2 | -0.098 | -0.016 | 0.165 | -0.09 / -0.107 | 35.3 |
| RN | TP2R | 2196 | 34.7 | 0.039 | 0.009 | 0.049 | 0.096 / 0.012 | -54.4 |
| H1 | TP2R | 12755 | 35.1 | 0.051 | -0.003 | 0.021 | 0.103 / 0.008 | 436.2 |

### US OIL 5m, Exness spread 0.014  (2025-01-01 → 2026-12-22)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 2786 | 44.2 | -0.115 | -0.145 | -0.106 | -0.173 / -0.085 | 94.1 |
| PD | TP1R | 384 | 43 | -0.137 | -0.171 | -0.048 | -0.231 / -0.045 | 35.2 |
| PW | TP1R | 203 | 36.5 | -0.271 | -0.187 | -0.063 | -0.219 / -0.327 | -13 |
| RN | TP1R | 2323 | 45.2 | -0.097 | -0.138 | -0.097 | -0.152 / -0.072 | 177.8 |
| H1 | TP1R | 15302 | 42.1 | -0.158 | -0.196 | -0.182 | -0.196 / -0.127 | -1826.6 |
| ALL | TP2R | 2636 | 29.9 | -0.107 | -0.13 | -0.074 | -0.123 / -0.099 | -190.9 |
| PD | TP2R | 384 | 29.9 | -0.1 | -0.156 | -0.017 | -0.105 / -0.096 | 32.2 |
| PW | TP2R | 202 | 25.2 | -0.247 | -0.185 | -0.062 | -0.233 / -0.262 | 9.4 |
| RN | TP2R | 2201 | 29.8 | -0.11 | -0.118 | -0.058 | -0.122 / -0.104 | -367.7 |
| H1 | TP2R | 12795 | 29 | -0.133 | -0.163 | -0.132 | -0.16 / -0.11 | -1298.5 |

### US OIL 5m, spread 0.014, SL ≥ 1 ATR  (2025-01-01 → 2026-12-22)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 2683 | 47.1 | -0.058 | -0.089 | -0.046 | -0.088 / -0.041 | -53.1 |
| PD | TP1R | 384 | 47.4 | -0.049 | -0.107 | -0.013 | -0.105 / 0.007 | 51.5 |
| PW | TP1R | 203 | 45.3 | -0.094 | -0.13 | -0.036 | -0.105 / -0.082 | 24.3 |
| RN | TP1R | 2237 | 47.2 | -0.056 | -0.075 | -0.008 | -0.092 / -0.04 | -109.6 |
| H1 | TP1R | 12572 | 45.1 | -0.098 | -0.121 | -0.102 | -0.116 / -0.083 | -1448.8 |
| ALL | TP2R | 2480 | 31.9 | -0.047 | -0.055 | 0.019 | -0.057 / -0.042 | -128.1 |
| PD | TP2R | 384 | 30.7 | -0.075 | -0.095 | 0.052 | -0.023 / -0.127 | 32 |
| PW | TP2R | 201 | 25.9 | -0.234 | -0.105 | -0.013 | -0.294 / -0.169 | 0.9 |
| RN | TP2R | 2084 | 31.8 | -0.052 | -0.049 | -0.012 | -0.081 / -0.038 | -237.3 |
| H1 | TP2R | 9814 | 30.8 | -0.08 | -0.094 | -0.065 | -0.085 / -0.077 | -879.5 |

### US OIL 1h, spread 0.014  (2025-01-01 → 2026-12-22)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 1580 | 48.4 | -0.03 | -0.037 | 0.015 | -0.062 / -0.011 | 22.3 |
| PD | TP1R | 313 | 42.8 | -0.145 | -0.046 | 0.047 | -0.099 / -0.193 | -224.3 |
| PW | TP1R | 138 | 44.9 | -0.099 | -0.038 | 0.111 | -0.029 / -0.167 | -97.7 |
| RN | TP1R | 1361 | 50.4 | 0.01 | -0.025 | 0.042 | -0.029 / 0.031 | 231.4 |
| H1 | TP1R | 1607 | 46.6 | -0.068 | -0.045 | -0.012 | -0.057 / -0.078 | -351.2 |
| ALL | TP2R | 1267 | 33.7 | -0.01 | -0.011 | 0.083 | -0.057 / 0.023 | 106.2 |
| PD | TP2R | 307 | 29 | -0.155 | -0.027 | 0.173 | -0.076 / -0.238 | -276.2 |
| PW | TP2R | 137 | 29.2 | -0.129 | -0.009 | 0.258 | -0.308 / 0.048 | 2.4 |
| RN | TP2R | 1104 | 34.9 | 0.025 | -0.003 | 0.09 | -0.01 / 0.046 | 142.5 |
| H1 | TP2R | 1367 | 31.7 | -0.071 | -0.014 | 0.083 | -0.081 / -0.062 | -51 |

### Gold 5m, spread 0 (sirf disha)  (2021-01-03 → 2026-12-04)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 3551 | 48.6 | -0.028 | -0.038 | 0.001 | -0.048 / -0.016 | -548.8 |
| PD | TP1R | 1180 | 48.5 | -0.031 | -0.023 | 0.044 | -0.027 / -0.035 | -49.9 |
| PW | TP1R | 522 | 47.3 | -0.055 | -0.033 | 0.005 | -0.098 / -0.011 | 29.5 |
| RN | TP1R | 2029 | 48.9 | -0.022 | -0.022 | 0.026 | -0.058 / -0.01 | -498.2 |
| H1 | TP1R | 54281 | 49.6 | -0.007 | -0.084 | -0.077 | -0.005 / -0.009 | -1686.2 |
| ALL | TP2R | 3466 | 34.4 | 0.02 | -0.01 | 0.038 | 0.014 / 0.024 | 15.4 |
| PD | TP2R | 1179 | 33.8 | 0.001 | 0.003 | 0.068 | 0.049 / -0.046 | -13 |
| PW | TP2R | 520 | 29.6 | -0.125 | -0.024 | 0.065 | -0.188 / -0.061 | -42.4 |
| RN | TP2R | 1999 | 35.2 | 0.045 | -0.008 | 0.06 | 0.014 / 0.055 | -88.3 |
| H1 | TP2R | 43413 | 33.7 | 0.008 | -0.032 | -0.012 | 0.02 / -0.004 | -1374.3 |

### Gold 5m, Exness spread 0.20  (2021-01-03 → 2026-12-04)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 3549 | 42 | -0.161 | -0.158 | -0.133 | -0.257 / -0.105 | -1345.7 |
| PD | TP1R | 1180 | 40 | -0.202 | -0.16 | -0.099 | -0.267 / -0.137 | -300.2 |
| PW | TP1R | 521 | 39.3 | -0.215 | -0.177 | -0.103 | -0.318 / -0.108 | -54.5 |
| RN | TP1R | 2030 | 43.6 | -0.128 | -0.12 | -0.077 | -0.236 / -0.092 | -1003.7 |
| H1 | TP1R | 54949 | 39.2 | -0.215 | -0.242 | -0.231 | -0.283 / -0.151 | -12530.5 |
| ALL | TP2R | 3468 | 29.2 | -0.135 | -0.137 | -0.088 | -0.232 / -0.077 | -601.8 |
| PD | TP2R | 1179 | 28.5 | -0.162 | -0.147 | -0.086 | -0.185 / -0.138 | -197.6 |
| PW | TP2R | 521 | 24.2 | -0.287 | -0.155 | -0.033 | -0.333 / -0.239 | -156.7 |
| RN | TP2R | 2002 | 30.6 | -0.092 | -0.116 | -0.066 | -0.276 / -0.029 | -435.1 |
| H1 | TP2R | 43844 | 26.7 | -0.202 | -0.204 | -0.191 | -0.262 / -0.146 | -10312.6 |

### Gold 5m, spread 0.20, SL ≥ 1 ATR  (2021-01-03 → 2026-12-04)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 3468 | 43.8 | -0.125 | -0.093 | -0.054 | -0.171 / -0.098 | -1953.8 |
| PD | TP1R | 1180 | 43.6 | -0.129 | -0.102 | -0.041 | -0.151 / -0.107 | -253.9 |
| PW | TP1R | 520 | 41.9 | -0.163 | -0.11 | -0.057 | -0.22 / -0.105 | -86.2 |
| RN | TP1R | 1966 | 44.5 | -0.11 | -0.071 | -0.044 | -0.178 / -0.087 | -1621.4 |
| H1 | TP1R | 43681 | 43.5 | -0.13 | -0.143 | -0.133 | -0.167 / -0.094 | -10630.5 |
| ALL | TP2R | 3350 | 30.7 | -0.089 | -0.09 | -0.024 | -0.147 / -0.055 | -1175.4 |
| PD | TP2R | 1178 | 30.5 | -0.104 | -0.097 | -0.036 | -0.089 / -0.12 | -226.6 |
| PW | TP2R | 519 | 26.4 | -0.221 | -0.097 | -0.007 | -0.251 / -0.191 | -164.4 |
| RN | TP2R | 1918 | 31.8 | -0.057 | -0.057 | -0.011 | -0.175 / -0.016 | -984.7 |
| H1 | TP2R | 32431 | 29.6 | -0.115 | -0.117 | -0.095 | -0.141 / -0.092 | -7863.3 |

### Gold 1h, spread 0.20  (2021-01-03 → 2026-12-04)
| Level | TP | Trades | Jeet % | Ausat R | Random ausat R (20 seed) | Random best | Pehla / doosra aadha | $ 0.01 lot |
|---|---|---|---|---|---|---|---|---|
| ALL | TP1R | 2311 | 45.7 | -0.088 | -0.057 | -0.017 | -0.118 / -0.069 | -1363 |
| PD | TP1R | 957 | 46.3 | -0.078 | -0.057 | 0.017 | -0.118 / -0.037 | -657.9 |
| PW | TP1R | 356 | 43.8 | -0.114 | -0.058 | 0.024 | -0.114 / -0.113 | -75.9 |
| RN | TP1R | 1298 | 46.3 | -0.077 | -0.041 | 0.009 | -0.11 / -0.065 | -1097.7 |
| H1 | TP1R | 4839 | 46.2 | -0.079 | -0.067 | -0.016 | -0.11 / -0.048 | -1747.5 |
| ALL | TP2R | 2105 | 32 | -0.079 | -0.038 | 0.046 | -0.091 / -0.072 | -359.8 |
| PD | TP2R | 935 | 32.5 | -0.063 | -0.051 | 0.008 | -0.085 / -0.04 | -162.8 |
| PW | TP2R | 349 | 32.1 | -0.04 | -0.048 | 0.223 | -0.042 / -0.037 | 264.5 |
| RN | TP2R | 1212 | 32.3 | -0.077 | -0.035 | 0.074 | -0.151 / -0.05 | -310.3 |
| H1 | TP2R | 4017 | 32.7 | -0.059 | -0.051 | -0.001 | -0.094 / -0.024 | 349.6 |

`$ 0.01 lot` = fixed 0.01 lot par kul dollar (oil 0.01 = 10 bbl, $0.10 chaal = $1; gold 0.01 = 1 oz). Fixed lot me bade SL wale trade zyada bhaari padte hain, isliye ye R se alag dikh sakta hai; 2 saal me kuch dollar = har trade par kuch cent, shor ke barabar. Random ka $ nahi naapa.

## Chalaana
```
node research/big-player/sweep.mjs --selftest
node research/big-player/sweep.mjs oil --spread=0.014            # 5m
node research/big-player/sweep.mjs oil --spread=0.014 --minr=1   # SL kam se kam 1 ATR
node research/big-player/sweep.mjs gold --spread=0.2 --tf=60     # 1h candle
```
Nateeje: `results-<sym>-sp<spread>[-minr1][-tf60].json` (`results-oil.json` = Dukascopy ka apna spread).

## Sach
- Ye Dukascopy data hai, Exness ka nahi; spread Exness jaisa daala, slippage nahi daala (asli me thoda aur kharab).
- Sirf ek tarah ka sweep niyam parkha. "Kitna gehra wick", "kitni der me wapas" jaise roop aur bhi ho sakte hain, par zyada roop aazmaane se ulta galat bharosa (overfit) banta hai.
