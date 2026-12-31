"""Ankush's new rule (31 Dec 2026): no SL, every entry its own $20 target.
If the market goes $50 against the newest open entry, analysis runs again and the next signal
(either side) opens a new entry; old trades stay open. Again after the next $50, and so on.
H1 bars (bid + ask) from Dukascopy M1, 0.01 lot ($1 move = $1). New entries 8 AM-11 PM IST Mon-Fri, not 9-10 AM.
Run: python3 research/gold-voice-signal/bt_avg.py"""
import sys, os, json
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import rules, bt

def h1_bars(m1):
    r = m1.resample("1h")
    return pd.DataFrame({"bo": r.bo.first(), "bh": r.bh.max(), "bl": r.bl.min(), "bc": r.bc.last(),
                         "ao": r.ao.first(), "ah": r.ah.max(), "al": r.al.min(), "ac": r.ac.last()}).dropna()

def run(h, ind, mode="LIMIT", off=5.0, gap=50.0, tpd=20.0, same_side=False, cap=99):
    rows = list(ind.itertuples()); idx = h.index
    closes_ist = (idx + pd.Timedelta("1h")).tz_convert("Asia/Kolkata")
    B = h.values  # bo bh bl bc ao ah al ac
    open_t, pending, closed = [], None, []
    realized = 0.0; peak = 0.0; maxdd = 0.0; max_open = 0; maxfloat = 0.0
    for i in range(len(rows) - 1):
        bo, bh, bl, bc, ao, ah, al, ac = B[i + 1]  # next hour = where things happen
        t_next = idx[i + 1]
        # pending LIMIT fill / cancel
        if pending:
            if pending["side"] == "BUY" and al <= pending["entry"] or pending["side"] == "SELL" and bh >= pending["entry"]:
                pending["t"] = t_next; open_t.append(pending); pending = None
            elif (t_next - pending["t0"]).total_seconds() > 24 * 3600:
                pending = None
        # TP checks
        still = []
        for tr in open_t:
            hit = (tr["side"] == "BUY" and bh >= tr["tp"]) or (tr["side"] == "SELL" and al <= tr["tp"])
            if hit:
                realized += tpd; closed.append(dict(side=tr["side"], entry=tr["entry"], t0=str(tr["t"]), t1=str(t_next),
                                                    days=round((t_next - tr["t"]).total_seconds() / 86400, 2)))
            else: still.append(tr)
        open_t = still
        # floating worst within hour
        fl = sum((bl - tr["entry"]) if tr["side"] == "BUY" else (tr["entry"] - ah) for tr in open_t)
        maxfloat = min(maxfloat, fl)
        eq = realized + fl; peak = max(peak, realized + sum((bc - t["entry"]) if t["side"] == "BUY" else (t["entry"] - ac) for t in open_t))
        maxdd = max(maxdd, peak - eq); max_open = max(max_open, len(open_t))
        # new entry allowed?
        ist = closes_ist[i]
        if ist.weekday() >= 5 or not (8 <= ist.hour < 23) or ist.hour == 9 or pending: continue
        if len(open_t) >= cap: continue
        if open_t:
            last = open_t[-1]; px = rows[i].c
            adverse = (last["entry"] - px) if last["side"] == "BUY" else (px - last["entry"] - (ac - bc))
            if adverse < gap: continue
        side = rules.entry_signal(rows[i])
        if not side: continue
        if same_side and open_t and side != open_t[-1]["side"]: continue
        px = ao if side == "BUY" else bo  # next hour open
        if mode == "LIMIT":
            e = px - off if side == "BUY" else px + off
            pending = dict(side=side, entry=e, tp=e + tpd if side == "BUY" else e - tpd, t0=t_next)
        else:
            open_t.append(dict(side=side, entry=px, tp=px + tpd if side == "BUY" else px - tpd, t=t_next))
    last_bc, last_ac = B[-1][3], B[-1][7]
    float_end = sum((last_bc - t["entry"]) if t["side"] == "BUY" else (t["entry"] - last_ac) for t in open_t)
    now = idx[-1]
    stuck = [round((now - t["t"]).total_seconds() / 86400, 1) for t in open_t]
    d = pd.DataFrame(closed)
    yrs = pd.to_datetime(d.t1).dt.year if len(d) else pd.Series(dtype=int)
    return dict(tp_hits=len(closed), realized=round(realized, 2), open_end=len(open_t), floating_end=round(float_end, 2),
                net_end=round(realized + float_end, 2), max_open_together=max_open, worst_floating=round(maxfloat, 2),
                max_dd=round(maxdd, 2), stuck_days_end=stuck,
                hold_days_median=round(float(d.days.median()), 2) if len(d) else 0,
                hold_days_p90=round(float(d.days.quantile(0.9)), 1) if len(d) else 0,
                hold_days_max=round(float(d.days.max()), 1) if len(d) else 0,
                tp_per_year={int(y): int(c) for y, c in yrs.value_counts().sort_index().items()})

if __name__ == "__main__":
    m1 = bt.load(); h = h1_bars(m1)
    hb = h.rename(columns={"bo": "o", "bh": "h", "bl": "l", "bc": "c"})[["o", "h", "l", "c"]]
    out = {}
    for name, mode, atr, same, cap in (("LIMIT $5 + ATR>=30 (app setting)", "LIMIT", 30.0, False, 99),
                                  ("MARKET + ATR>=25 (routine jaisa)", "MARKET", 25.0, False, 99),
                                  ("LIMIT $5 + ATR>=30, sirf usi taraf", "LIMIT", 30.0, True, 99),
                                  ("LIMIT $5 + ATR>=30, max 2 khule", "LIMIT", 30.0, False, 2),
                                  ("LIMIT $5 + ATR>=30, max 3 khule", "LIMIT", 30.0, False, 3)):
        rules.P["MIN_ATR_D1"] = atr
        ind = rules.indicators(hb)
        for period, a, b in (("2021-2026", None, None), ("2021-2023", None, "2024-01-01"), ("2024-2026", "2024-01-01", None)):
            hh = h.loc[a:b] if (a or b) else h; ii = ind.loc[hh.index]
            r = run(hh, ii, mode, same_side=same, cap=cap)
            out[f"{name} | {period}"] = r
            print(f"{name:36s} {period}: TP {r['tp_hits']:4d} closed +${r['realized']:8.0f} | open {r['open_end']} float ${r['floating_end']:8.0f} net ${r['net_end']:8.0f} | max open {r['max_open_together']:2d} worst float ${r['worst_floating']:8.0f} DD ${r['max_dd']:8.0f} | hold med {r['hold_days_median']}d p90 {r['hold_days_p90']}d max {r['hold_days_max']}d")
    json.dump(out, open("research/gold-voice-signal/avg-results.json", "w"), indent=1, ensure_ascii=False)
