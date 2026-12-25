# SETUP 12 — duniya ke jaane-maane 25 setup, SL fixed + TP = 2 x SL (1:2), US OIL / GOLD / BTC
# Ankush 25 Dec 2026: "SL TP ke saath ... din me 1-2 trade ... 1:2 ratio"
# Chalana: python3 research/setup-12/bt.py [--quick]    (nateeja: results.json + RESULTS-raw.txt)
# Niyam (sab setup ke liye same, pehle se tay, koi tuning nahi):
#  - entry: signal candle band hone ke baad agli M1 candle ka open (BUY = ask, SELL = bid); limit / stop order M1 par bharta
#  - SL = d, TP = 2d; ek M1 candle me SL aur TP dono -> SL maana (bura maan kar)
#  - ek waqt me ek trade, din me max 2 trade, time stop har setup ka
#  - R = (exit - entry) / d, spread entry/exit me, swap (sirf US OIL SELL) R me ghata
#  - IS / OOS alag; random control = wahi samay + wahi d, disha sikka (20 seed)
import gzip, json, sys, os, math
import numpy as np, pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
QUICK = '--quick' in sys.argv

# ---------------- data ----------------
def _clean_fx(df):
    t = pd.to_datetime(df.t, unit='s', utc=True)
    wd = t.dt.weekday; hr = t.dt.hour
    keep = ~((wd == 5) | ((wd == 6) & (hr < 21)) | ((wd == 4) & (hr >= 22)))
    df = df[keep.values]
    flat = (df.o == df.h) & (df.h == df.l) & (df.l == df.c) & (df.o == df.c.shift(1))
    return df[~flat.values].reset_index(drop=True)

def load(inst):
    if inst == 'GOLD':
        parts = []
        for y in range(2021, 2027):
            d = pd.read_csv(os.path.join(ROOT, f'data/dukascopy/XAUUSD_M1_{y}.csv.gz'), sep='\t')
            parts.append(pd.DataFrame({'t': d.time, 'o': d.bo, 'h': d.bh, 'l': d.bl, 'c': d.bc}))
        df = pd.concat(parts)
        # GRID 30 LOCK: 1 Jul 2026 ke baad ka gold data nahi kholna
        df = df[df.t < 1782864000]
        return _clean_fx(df), 60
    if inst == 'OIL':
        d = pd.read_csv(os.path.join(ROOT, 'research/s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz'))
        df = pd.DataFrame({'t': d.timestamp // 1000, 'o': d.open, 'h': d.high, 'l': d.low, 'c': d.close})
        return _clean_fx(df), 60
    if inst == 'OILH1':
        d = pd.read_csv(os.path.join(ROOT, 'research/ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz'))
        df = pd.DataFrame({'t': d.timestamp // 1000, 'o': d.open, 'h': d.high, 'l': d.low, 'c': d.close})
        return _clean_fx(df), 3600
    if inst == 'BTC':
        d = pd.read_csv(os.path.join(HERE, 'data/btc-m5-2021-01_2026-11.csv.gz'), header=None, names=['t', 'o', 'h', 'l', 'c'])
        return d.reset_index(drop=True), 300
    raise ValueError(inst)

INST = {
    # spread = bhaav me; swapS = SELL par har raat bhaav me (Exness USOILm short −44.9 pts, 0.001 point); IS/OOS seema (unix sec)
    'OIL':   dict(spread=0.014, stress=0.03, swapS=0.0449, swapL=0.0, split=1767225600, label='US OIL M1 2025-01 → 2026-12-23', isl='2025', oosl='2026'),
    'OILH1': dict(spread=0.014, stress=0.03, swapS=0.0449, swapL=0.0, split=1609459200, label='US OIL H1 2014 → 2026-12-22', isl='2014–2020', oosl='2021–2026'),
    'GOLD':  dict(spread=0.20, stress=0.40, swapS=0.0, swapL=0.0, split=1704067200, label='GOLD M1 2021 → 2026-06-30', isl='2021–2023', oosl='2024–Jun 2026'),
    'BTC':   dict(spread=18.0, stress=30.0, swapS=0.0, swapL=0.0, split=1704067200, label='BTC M5 2021 → 2026-11', isl='2021–2023', oosl='2024–2026'),
}

# ---------------- frames / indicators ----------------
def resample(b, sec):
    k = (b.t // sec) * sec
    g = b.groupby(k)
    f = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last()})
    f['t'] = f.index.values.astype(np.int64)
    f['tc'] = f.t + sec          # band hone ka samay
    return f.reset_index(drop=True)

def daily(b, btc):
    shift = 0 if btc else 2 * 3600   # FX/oil: din 22:00 UTC par badalta (NY 17:00 ke kareeb)
    k = ((b.t + shift) // 86400)
    g = b.groupby(k)
    f = pd.DataFrame({'o': g.o.first(), 'h': g.h.max(), 'l': g.l.min(), 'c': g.c.last(), 'tc': g.t.last() + 60})
    f['day'] = f.index.values
    return f.reset_index(drop=True)

def atr(f, n=14):
    pc = f.c.shift(1).fillna(f.o)
    tr = np.maximum(f.h - f.l, np.maximum((f.h - pc).abs(), (f.l - pc).abs()))
    return tr.ewm(alpha=1 / n, adjust=False).mean()

def ema(s, n): return s.ewm(span=n, adjust=False).mean()

def rsi(s, n):
    d = s.diff(); up = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean(); dn = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + up / dn.replace(0, np.nan))

def supertrend(f, n=10, m=3.0):
    a = atr(f, n).bfill().values; h = f.h.values; l = f.l.values; c = f.c.values
    hl2 = (h + l) / 2; ub = hl2 + m * a; lb = hl2 - m * a
    fu = ub.copy(); fl = lb.copy(); d = np.ones(len(c))
    for i in range(1, len(c)):
        fu[i] = ub[i] if (ub[i] < fu[i - 1] or c[i - 1] > fu[i - 1]) else fu[i - 1]
        fl[i] = lb[i] if (lb[i] > fl[i - 1] or c[i - 1] < fl[i - 1]) else fl[i - 1]
        d[i] = 1 if c[i] > fu[i - 1] else (-1 if c[i] < fl[i - 1] else d[i - 1])
    return d

def adx(f, n=14):
    up = f.h.diff(); dn = -f.l.diff()
    pdm = np.where((up > dn) & (up > 0), up, 0.0); ndm = np.where((dn > up) & (dn > 0), dn, 0.0)
    a = atr(f, n)
    pdi = 100 * pd.Series(pdm).ewm(alpha=1 / n, adjust=False).mean() / a
    ndi = 100 * pd.Series(ndm).ewm(alpha=1 / n, adjust=False).mean() / a
    dx = 100 * (pdi - ndi).abs() / (pdi + ndi).replace(0, np.nan)
    return dx.ewm(alpha=1 / n, adjust=False).mean()

def htf_on(f_low, f_high, col):
    # f_high ka aakhri BAND hua value f_low ke har candle ke band hone par
    idx = np.searchsorted(f_high.tc.values, f_low.tc.values, side='right') - 1
    v = f_high[col].values
    out = np.where(idx >= 0, v[np.clip(idx, 0, None)], np.nan)
    return out

def local_min(t, tz):
    lt = pd.to_datetime(t, unit='s', utc=True).tz_convert(tz)
    return (lt.hour * 60 + lt.minute).values, lt.date

def clipd(x, a, lo, hi): return float(np.clip(x, lo * a, hi * a))

# ---------------- signals ----------------
# har signal: dict(k='mkt'|'lim'|'stp', t=samay(entry iske baad pehli base candle), dir, d, tmax, [level, texp])

def sig_orb(F, open_min, nmin, last_min, exit_min, tz):
    m5 = F['M5']; a15 = htf_on(m5, F['M15'], 'atr')
    lm, ld = local_min(m5.t.values, tz)
    out = []; cur = None; hi = lo = None; done = False
    for i in range(len(m5)):
        day = ld[i]
        if day != cur:
            cur = day; hi = -1e18; lo = 1e18; done = False; ok = False
        mm = lm[i]
        if open_min <= mm < open_min + nmin:
            hi = max(hi, m5.h.values[i]); lo = min(lo, m5.l.values[i]); ok = True
        elif ok and not done and open_min + nmin <= mm < last_min and not np.isnan(a15[i]):
            c = m5.c.values[i]; a = a15[i]
            tmax = m5.tc.values[i] + (exit_min - mm - 5) * 60
            if c > hi:
                out.append(dict(k='mkt', t=m5.tc.values[i], dir=1, d=clipd(c - lo, a, 1, 3), tmax=tmax)); done = True
            elif c < lo:
                out.append(dict(k='mkt', t=m5.tc.values[i], dir=-1, d=clipd(hi - c, a, 1, 3), tmax=tmax)); done = True
    return out

def sig_asia(F, sweep):
    m5 = F['M5']; a15 = htf_on(m5, F['M15'], 'atr')
    t = m5.t.values; mm = (t % 86400) // 60; day = t // 86400
    out = []; cur = None
    for i in range(len(m5)):
        if day[i] != cur:
            cur = day[i]; hi = -1e18; lo = 1e18; done = False
        if mm[i] < 7 * 60:
            hi = max(hi, m5.h.values[i]); lo = min(lo, m5.l.values[i]); continue
        if done or hi < -1e17 or np.isnan(a15[i]): continue
        a = a15[i]; c = m5.c.values[i]; tmax = day[i] * 86400 + 20 * 3600
        if not sweep and 7 * 60 <= mm[i] < 12 * 60:
            if c > hi: out.append(dict(k='mkt', t=m5.tc.values[i], dir=1, d=clipd(c - lo, a, 1, 3), tmax=tmax)); done = True
            elif c < lo: out.append(dict(k='mkt', t=m5.tc.values[i], dir=-1, d=clipd(hi - c, a, 1, 3), tmax=tmax)); done = True
        if sweep and 7 * 60 <= mm[i] < 11 * 60:
            h = m5.h.values[i]; l = m5.l.values[i]
            if h > hi and c < hi: out.append(dict(k='mkt', t=m5.tc.values[i], dir=-1, d=clipd(h - c + 0.1 * a, a, 1, 3), tmax=tmax)); done = True
            elif l < lo and c > lo: out.append(dict(k='mkt', t=m5.tc.values[i], dir=1, d=clipd(c - l + 0.1 * a, a, 1, 3), tmax=tmax)); done = True
    return out

def sig_pd(F, sweep):
    m = F['M15']; D = F['D1']
    pdh = htf_on(m, D, 'h'); pdl = htf_on(m, D, 'l'); dayend = htf_on(m, D, 'tc')
    a = m.atr.values; out = []; lastkey = None; usedL = usedS = False
    for i in range(len(m)):
        key = pdh[i]
        if key != lastkey: lastkey = key; usedL = usedS = False
        if np.isnan(key) or np.isnan(a[i]): continue
        tmax = dayend[i] + 86400 - 600
        c = m.c.values[i]; h = m.h.values[i]; l = m.l.values[i]
        if not sweep:
            if c > pdh[i] and not usedL: out.append(dict(k='mkt', t=m.tc.values[i], dir=1, d=1.5 * a[i], tmax=tmax)); usedL = True
            if c < pdl[i] and not usedS: out.append(dict(k='mkt', t=m.tc.values[i], dir=-1, d=1.5 * a[i], tmax=tmax)); usedS = True
        else:
            if h > pdh[i] and c < pdh[i] and not usedS: out.append(dict(k='mkt', t=m.tc.values[i], dir=-1, d=clipd(h - c + 0.1 * a[i], a[i], 1, 3), tmax=tmax)); usedS = True
            if l < pdl[i] and c > pdl[i] and not usedL: out.append(dict(k='mkt', t=m.tc.values[i], dir=1, d=clipd(c - l + 0.1 * a[i], a[i], 1, 3), tmax=tmax)); usedL = True
    return out

def sig_donch(F, tf, n, hold_h):
    f = F[tf]; hh = f.h.rolling(n).max().shift(1); ll = f.l.rolling(n).min().shift(1); a = f.atr
    out = []
    up = (f.c > hh) & (f.c.shift(1) <= hh.shift(1)); dn = (f.c < ll) & (f.c.shift(1) >= ll.shift(1))
    for i in np.where(up | dn)[0]:
        if np.isnan(a.values[i]): continue
        out.append(dict(k='mkt', t=f.tc.values[i], dir=1 if up.values[i] else -1, d=2 * a.values[i], tmax=f.tc.values[i] + hold_h * 3600))
    return out

def sig_emapb(F):
    m = F['M15']; H = F['H1']
    e50 = htf_on(m, H, 'e50'); e200 = htf_on(m, H, 'e200'); hc = htf_on(m, H, 'c')
    e20 = ema(m.c, 20).values; a = m.atr.values; o = m.o.values; c = m.c.values; h = m.h.values; l = m.l.values
    out = []
    for i in range(1, len(m)):
        if np.isnan(a[i]) or np.isnan(e200[i]): continue
        if e50[i] > e200[i] and hc[i] > e50[i] and l[i] <= e20[i] and c[i] > e20[i] and c[i] > o[i]:
            out.append(dict(k='mkt', t=m.tc.values[i], dir=1, d=1.5 * a[i], tmax=m.tc.values[i] + 86400))
        elif e50[i] < e200[i] and hc[i] < e50[i] and h[i] >= e20[i] and c[i] < e20[i] and c[i] < o[i]:
            out.append(dict(k='mkt', t=m.tc.values[i], dir=-1, d=1.5 * a[i], tmax=m.tc.values[i] + 86400))
    return out

def sig_vwap(F, btc):
    m = F['M15']; H = F['H1']
    shift = 0 if btc else 7200
    day = (m.t.values + shift) // 86400
    tp = (m.h + m.l + m.c) / 3
    tw = tp.groupby(day).cumsum() / tp.groupby(day).cumcount().add(1)   # TWAP (volume nahi hai) = VWAP ka andaaz
    tw = tw.values; e50 = htf_on(m, H, 'e50'); e50p = htf_on(m, H, 'e50p')
    c = m.c.values; l = m.l.values; h = m.h.values; a = m.atr.values
    above = pd.Series(c > tw).rolling(6).sum().shift(1).values; below = pd.Series(c < tw).rolling(6).sum().shift(1).values
    out = []
    for i in range(10, len(m)):
        if np.isnan(a[i]) or np.isnan(e50p[i]): continue
        tmax = (day[i] + 1) * 86400 - shift - 600
        if above[i] == 6 and e50[i] > e50p[i] and l[i] <= tw[i] and c[i] > tw[i]:
            out.append(dict(k='mkt', t=m.tc.values[i], dir=1, d=1.5 * a[i], tmax=tmax))
        elif below[i] == 6 and e50[i] < e50p[i] and h[i] >= tw[i] and c[i] < tw[i]:
            out.append(dict(k='mkt', t=m.tc.values[i], dir=-1, d=1.5 * a[i], tmax=tmax))
    return out

def sig_inside(F):
    f = F['H1']; h = f.h.values; l = f.l.values; c = f.c.values; a = f.atr.values; out = []
    for i in range(2, len(f)):
        if np.isnan(a[i]): continue
        if h[i - 1] <= h[i - 2] and l[i - 1] >= l[i - 2]:
            if c[i] > h[i - 2]: out.append(dict(k='mkt', t=f.tc.values[i], dir=1, d=clipd(c[i] - l[i - 2], a[i], 1, 3), tmax=f.tc.values[i] + 86400))
            elif c[i] < l[i - 2]: out.append(dict(k='mkt', t=f.tc.values[i], dir=-1, d=clipd(h[i - 2] - c[i], a[i], 1, 3), tmax=f.tc.values[i] + 86400))
    return out

def sig_nr7(F):
    H = F['H1']; D = F['D1']; rng = D.h - D.l
    nr7 = (rng == rng.rolling(7).min()).values; Da = D.atr.values
    di = np.searchsorted(D.tc.values, H.tc.values, side='right') - 1
    out = []; used = set()
    for i in range(len(H)):
        j = di[i]
        if j < 7 or not nr7[j] or j in used or np.isnan(Da[j]): continue
        c = H.c.values[i]
        if H.tc.values[i] > D.tc.values[j] + 86400: continue
        if c > D.h.values[j]: out.append(dict(k='mkt', t=H.tc.values[i], dir=1, d=clipd(c - D.l.values[j], Da[j], 0.5, 1.5), tmax=H.tc.values[i] + 2 * 86400)); used.add(j)
        elif c < D.l.values[j]: out.append(dict(k='mkt', t=H.tc.values[i], dir=-1, d=clipd(D.h.values[j] - c, Da[j], 0.5, 1.5), tmax=H.tc.values[i] + 2 * 86400)); used.add(j)
    return out

def sig_squeeze(F):
    m = F['M15']; mid = m.c.rolling(20).mean(); sd = m.c.rolling(20).std()
    up = mid + 2 * sd; dn = mid - 2 * sd; bw = (up - dn) / mid
    sq = (bw.shift(1) <= bw.rolling(100).min().shift(1) * 1.0001).values
    c = m.c.values; a = m.atr.values; out = []
    for i in np.where(sq)[0]:
        if np.isnan(a[i]): continue
        if c[i] > up.values[i]: out.append(dict(k='mkt', t=m.tc.values[i], dir=1, d=1.5 * a[i], tmax=m.tc.values[i] + 86400))
        elif c[i] < dn.values[i]: out.append(dict(k='mkt', t=m.tc.values[i], dir=-1, d=1.5 * a[i], tmax=m.tc.values[i] + 86400))
    return out

def sig_macd(F):
    f = F['H1']; macd = ema(f.c, 12) - ema(f.c, 26); sg = ema(macd, 9)
    cu = (macd > sg) & (macd.shift(1) <= sg.shift(1)) & (macd < 0) & (f.c > f.e200)
    cd = (macd < sg) & (macd.shift(1) >= sg.shift(1)) & (macd > 0) & (f.c < f.e200)
    return [dict(k='mkt', t=f.tc.values[i], dir=1 if cu.values[i] else -1, d=1.5 * f.atr.values[i], tmax=f.tc.values[i] + 72 * 3600)
            for i in np.where(cu | cd)[0] if i > 200]

def sig_st(F):
    f = F['H1']; d = supertrend(f); out = []
    for i in range(201, len(f)):
        if d[i] != d[i - 1]: out.append(dict(k='mkt', t=f.tc.values[i], dir=int(d[i]), d=1.5 * f.atr.values[i], tmax=f.tc.values[i] + 72 * 3600))
    return out

def sig_rsi2(F):
    f = F['H1']; r = rsi(f.c, 2)
    lo = (f.c > f.e200) & (r < 10); sh = (f.c < f.e200) & (r > 90)
    return [dict(k='mkt', t=f.tc.values[i], dir=1 if lo.values[i] else -1, d=1.5 * f.atr.values[i], tmax=f.tc.values[i] + 48 * 3600)
            for i in np.where(lo | sh)[0] if i > 200]

def sig_engulf(F):
    f = F['H1']; o = f.o.values; c = f.c.values; h = f.h.values; l = f.l.values; e50 = f.e50.values; e200 = f.e200.values; a = f.atr.values; out = []
    for i in range(201, len(f)):
        bull = c[i - 1] < o[i - 1] and c[i] > o[i - 1] and o[i] <= c[i - 1] and c[i] > o[i]
        bear = c[i - 1] > o[i - 1] and c[i] < o[i - 1] and o[i] >= c[i - 1] and c[i] < o[i]
        if bull and e50[i] > e200[i] and min(l[i], l[i - 1]) <= e50[i]: out.append(dict(k='mkt', t=f.tc.values[i], dir=1, d=1.5 * a[i], tmax=f.tc.values[i] + 72 * 3600))
        elif bear and e50[i] < e200[i] and max(h[i], h[i - 1]) >= e50[i]: out.append(dict(k='mkt', t=f.tc.values[i], dir=-1, d=1.5 * a[i], tmax=f.tc.values[i] + 72 * 3600))
    return out

def sig_silver(F):
    m5 = F['M5']; a15 = htf_on(m5, F['M15'], 'atr'); lm, ld = local_min(m5.t.values, 'America/New_York')
    h = m5.h.values; l = m5.l.values; out = []; cur = None
    for i in range(2, len(m5)):
        if ld[i] != cur: cur = ld[i]; done = False
        if done or not (600 <= lm[i] < 660) or np.isnan(a15[i]): continue
        a = a15[i]; texp = m5.tc.values[i] + (690 - lm[i] - 5) * 60; tmax = m5.tc.values[i] + (960 - lm[i] - 5) * 60
        if l[i] > h[i - 2]:
            lv = h[i - 2]; out.append(dict(k='lim', t=m5.tc.values[i], texp=texp, level=lv, dir=1, d=clipd(lv - l[i - 2], a, 1, 3), tmax=tmax)); done = True
        elif h[i] < l[i - 2]:
            lv = l[i - 2]; out.append(dict(k='lim', t=m5.tc.values[i], texp=texp, level=lv, dir=-1, d=clipd(h[i - 2] - lv, a, 1, 3), tmax=tmax)); done = True
    return out

def sig_fvg(F):
    m = F['M15']; H = F['H1']; e50 = htf_on(m, H, 'e50'); e200 = htf_on(m, H, 'e200')
    h = m.h.values; l = m.l.values; a = m.atr.values; out = []
    for i in range(2, len(m)):
        if np.isnan(a[i]) or np.isnan(e200[i]): continue
        if e50[i] > e200[i] and l[i] - h[i - 2] >= 0.3 * a[i]:
            mid = (l[i] + h[i - 2]) / 2; out.append(dict(k='lim', t=m.tc.values[i], texp=m.tc.values[i] + 8 * 900, level=mid, dir=1, d=clipd(mid - l[i - 2], a[i], 1, 3), tmax=m.tc.values[i] + 86400))
        elif e50[i] < e200[i] and l[i - 2] - h[i] >= 0.3 * a[i]:
            mid = (h[i] + l[i - 2]) / 2; out.append(dict(k='lim', t=m.tc.values[i], texp=m.tc.values[i] + 8 * 900, level=mid, dir=-1, d=clipd(h[i - 2] - mid, a[i], 1, 3), tmax=m.tc.values[i] + 86400))
    return out

def sig_bos(F):
    m = F['M15']; h = m.h.values; l = m.l.values; c = m.c.values; a = m.atr.values; out = []
    sh = None; sl = None
    for i in range(4, len(m)):
        j = i - 2   # fractal 2+2, i par pakka
        if h[j] > max(h[j - 2], h[j - 1], h[j + 1], h[j + 2]): sh = h[j]
        if l[j] < min(l[j - 2], l[j - 1], l[j + 1], l[j + 2]): sl = l[j]
        if np.isnan(a[i]): continue
        if sh is not None and c[i] > sh and c[i - 1] <= sh:
            out.append(dict(k='lim', t=m.tc.values[i], texp=m.tc.values[i] + 12 * 900, level=sh, dir=1, d=1.0 * a[i], tmax=m.tc.values[i] + 86400)); sh = None
        elif sl is not None and c[i] < sl and c[i - 1] >= sl:
            out.append(dict(k='lim', t=m.tc.values[i], texp=m.tc.values[i] + 12 * 900, level=sl, dir=-1, d=1.0 * a[i], tmax=m.tc.values[i] + 86400)); sl = None
    return out

def sig_maplan(F):
    f = F['H4']; D = F['D1']; ma = f.c.rolling(50).mean(); dma = D.c.rolling(50).mean(); D2 = D.assign(dma=dma, dc=D.c)
    dc = htf_on(f, D2, 'dc'); dm = htf_on(f, D2, 'dma')
    cu = (f.c > ma) & (f.c.shift(1) <= ma.shift(1)) & (dc > dm); cd = (f.c < ma) & (f.c.shift(1) >= ma.shift(1)) & (dc < dm)
    return [dict(k='mkt', t=f.tc.values[i], dir=1 if cu.values[i] else -1, d=2 * f.atr.values[i], tmax=f.tc.values[i] + 10 * 86400)
            for i in np.where(cu | cd)[0] if not np.isnan(f.atr.values[i])]

def sig_swingstop(F):
    m = F['M30']; h = m.h.values; l = m.l.values; c = m.c.values; a = m.atr.values; ad = adx(m).values; tcv = m.tc.values
    sh = []; sl = []; out = []
    for i in range(4, len(m)):
        j = i - 2
        if h[j] > max(h[j - 2], h[j - 1], h[j + 1], h[j + 2]): sh.append((tcv[j], h[j]))
        if l[j] < min(l[j - 2], l[j - 1], l[j + 1], l[j + 2]): sl.append((tcv[j], l[j]))
        sh = [x for x in sh if x[0] > tcv[i] - 72 * 3600 and x[1] > c[i]]
        sl = [x for x in sl if x[0] > tcv[i] - 72 * 3600 and x[1] < c[i]]
        if np.isnan(a[i]) or np.isnan(ad[i]) or ad[i] < 20: continue
        if sh: out.append(dict(k='stp', t=tcv[i], texp=tcv[i] + 1800, level=min(x[1] for x in sh), dir=1, d=1.5 * a[i], tmax=tcv[i] + 86400))
        if sl: out.append(dict(k='stp', t=tcv[i], texp=tcv[i] + 1800, level=max(x[1] for x in sl), dir=-1, d=1.5 * a[i], tmax=tcv[i] + 86400))
    return out

def sig_keltner(F):
    f = F['H1']; mid = ema(f.c, 20); a10 = atr(f, 10)
    up = (f.c > mid + 2 * a10) & (f.c.shift(1) <= (mid + 2 * a10).shift(1)); dn = (f.c < mid - 2 * a10) & (f.c.shift(1) >= (mid - 2 * a10).shift(1))
    return [dict(k='mkt', t=f.tc.values[i], dir=1 if up.values[i] else -1, d=1.5 * f.atr.values[i], tmax=f.tc.values[i] + 72 * 3600)
            for i in np.where(up | dn)[0] if i > 50]

def sig_ichi(F):
    f = F['H1']; ten = (f.h.rolling(9).max() + f.l.rolling(9).min()) / 2; kij = (f.h.rolling(26).max() + f.l.rolling(26).min()) / 2
    sa = ((ten + kij) / 2).shift(26); sb = ((f.h.rolling(52).max() + f.l.rolling(52).min()) / 2).shift(26)
    top = np.maximum(sa, sb); bot = np.minimum(sa, sb)
    up = (f.c > top) & (f.c.shift(1) <= top.shift(1)) & (ten > kij); dn = (f.c < bot) & (f.c.shift(1) >= bot.shift(1)) & (ten < kij)
    return [dict(k='mkt', t=f.tc.values[i], dir=1 if up.values[i] else -1, d=1.5 * f.atr.values[i], tmax=f.tc.values[i] + 72 * 3600)
            for i in np.where(up | dn)[0] if i > 100]

NY = 'America/New_York'; LON = 'Europe/London'
SETUPS = [
    # id, naam, kis base par chalta (intraday = sirf M1/M5 base), fn
    ('S01', 'ORB NY 15 min (9:30 NY)', 'intra', lambda F, b: sig_orb(F, 570, 15, 720, 955, NY)),
    ('S02', 'ORB NY 30 min (9:30 NY)', 'intra', lambda F, b: sig_orb(F, 570, 30, 720, 955, NY)),
    ('S03', 'London ORB 30 min (8:00 London)', 'intra', lambda F, b: sig_orb(F, 480, 30, 720, 990, LON)),
    ('S04', 'Asia range breakout (00–07 UTC)', 'intra', lambda F, b: sig_asia(F, False)),
    ('S05', 'Asia range sweep ulta (Judas)', 'intra', lambda F, b: sig_asia(F, True)),
    ('S06', 'PDH/PDL breakout M15', 'intra', lambda F, b: sig_pd(F, False)),
    ('S07', 'PDH/PDL sweep ulta (turtle soup)', 'intra', lambda F, b: sig_pd(F, True)),
    ('S08', 'Donchian 20 H1 (turtle)', 'swing', lambda F, b: sig_donch(F, 'H1', 20, 120)),
    ('S09', 'Donchian 55 H4 (turtle 2)', 'swing', lambda F, b: sig_donch(F, 'H4', 55, 240)),
    ('S10', 'EMA20 pullback M15 + H1 trend', 'intra', lambda F, b: sig_emapb(F)),
    ('S11', 'VWAP(TWAP) pullback M15', 'intra', lambda F, b: sig_vwap(F, b)),
    ('S12', 'Inside bar breakout H1', 'swing', lambda F, b: sig_inside(F)),
    ('S13', 'NR7 din breakout', 'swing', lambda F, b: sig_nr7(F)),
    ('S14', 'Bollinger squeeze breakout M15', 'intra', lambda F, b: sig_squeeze(F)),
    ('S15', 'MACD cross + EMA200 H1', 'swing', lambda F, b: sig_macd(F)),
    ('S16', 'Supertrend 10/3 flip H1', 'swing', lambda F, b: sig_st(F)),
    ('S17', 'RSI(2) pullback + EMA200 H1', 'swing', lambda F, b: sig_rsi2(F)),
    ('S18', 'Engulfing at EMA50 H1 trend', 'swing', lambda F, b: sig_engulf(F)),
    ('S19', 'ICT Silver Bullet FVG (10–11 NY)', 'intra', lambda F, b: sig_silver(F)),
    ('S20', 'FVG retrace M15 + H1 trend', 'intra', lambda F, b: sig_fvg(F)),
    ('S21', 'BOS + retest M15', 'intra', lambda F, b: sig_bos(F)),
    ('S22', 'MA plan: H4 MA50 cross + D1 filter', 'swing', lambda F, b: sig_maplan(F)),
    ('S23', 'BTC EA idea: M30 swing stop + ADX20', 'intra', lambda F, b: sig_swingstop(F)),
    ('S24', 'Keltner breakout H1', 'swing', lambda F, b: sig_keltner(F)),
    ('S25', 'Ichimoku cloud breakout H1', 'swing', lambda F, b: sig_ichi(F)),
]

# ---------------- simulator ----------------
class Base:
    def __init__(self, df, step):
        self.t = df.t.values.astype(np.int64); self.o = df.o.values; self.h = df.h.values; self.l = df.l.values; self.c = df.c.values; self.step = step

def nights(t0, t1):
    # 22:00 UTC rollover ginti, Friday 3x
    n = 0; first = ((t0 - 79200) // 86400 + 1) * 86400 + 79200
    for r in range(int(first), int(t1) + 1, 86400):
        n += 3 if pd.Timestamp(r, unit='s').weekday() == 4 else (0 if pd.Timestamp(r, unit='s').weekday() >= 5 else 1)
    return n

def sim_one(B, i0, dr, ep, d, tmax, spr, swS, swL, start_mid_bar=False):
    imax = np.searchsorted(B.t, tmax, side='right') - 1
    imax = max(imax, i0)
    imax = min(imax, i0 + 20000)
    sl = ep - dr * d; tp = ep + dr * 2 * d
    if dr == 1:
        hs = B.l[i0:imax + 1] <= sl; ht = B.h[i0:imax + 1] >= tp
    else:
        hs = B.h[i0:imax + 1] + spr >= sl; ht = B.l[i0:imax + 1] + spr <= tp
    js = np.argmax(hs) if hs.any() else 10 ** 9; jt = np.argmax(ht) if ht.any() else 10 ** 9
    if js == 10 ** 9 and jt == 10 ** 9:
        j = imax - i0; px = B.c[imax] + (spr if dr == -1 else 0); ex = px
    elif js <= jt:
        j = js; ob = B.o[i0 + j] + (spr if dr == -1 else 0)
        ex = ob if (j > 0 and ((dr == 1 and ob < sl) or (dr == -1 and ob > sl))) else sl   # gap ho to (aur bura) open par
    else:
        j = jt; ex = tp
    texit = B.t[i0 + j] + B.step
    pnl = (ex - ep) * dr
    sw = swS if dr == -1 else swL
    if sw: pnl -= sw * nights(B.t[i0], texit)
    return pnl / d, int(texit), int(i0 + j)

def fill(B, s, spr):
    i0 = np.searchsorted(B.t, s['t'], side='left')
    if i0 >= len(B.t): return None
    if s['k'] == 'mkt':
        return i0, B.o[i0] + (spr if s['dir'] == 1 else 0)
    ie = np.searchsorted(B.t, s['texp'], side='left')
    if ie <= i0: return None
    lv = s['level']; dr = s['dir']
    if s['k'] == 'lim':
        m = (B.l[i0:ie] + spr <= lv) if dr == 1 else (B.h[i0:ie] >= lv)
        if not m.any(): return None
        j = i0 + np.argmax(m); ob = B.o[j] + (spr if dr == 1 else 0)
        return j, (min(lv, ob) if dr == 1 else max(lv, ob))
    m = (B.h[i0:ie] + spr >= lv) if dr == 1 else (B.l[i0:ie] <= lv)
    if not m.any(): return None
    j = i0 + np.argmax(m); ob = B.o[j] + (spr if dr == 1 else 0)
    return j, (max(lv, ob) if dr == 1 else min(lv, ob))

def run(B, sigs, P, spr, rnd=None, dm=1.0):
    swS = P['swapS']; swL = P['swapL']; dayshift = 0 if P is INST['BTC'] else 7200
    sigs = sorted(sigs, key=lambda s: s['t'])
    busy = -1; perday = {}; tr = []
    for s in sigs:
        if s['t'] < busy: continue
        if not (s['d'] > 0) or np.isnan(s['d']): continue
        f = fill(B, s, spr)
        if f is None: continue
        i0, ep = f
        if B.t[i0] < busy: continue
        day = (B.t[i0] + dayshift) // 86400
        if perday.get(day, 0) >= 2: continue
        dr = s['dir']
        if rnd is not None:
            dr = 1 if rnd.random() < 0.5 else -1
            ep = B.o[i0] + (spr if dr == 1 else 0)
        r, tx, ix = sim_one(B, i0, dr, ep, s['d'] * dm, s['tmax'], spr, swS, swL)
        perday[day] = perday.get(day, 0) + 1; busy = tx
        tr.append((int(B.t[i0]), dr, r))
    return tr

def stats(tr, days):
    if not tr: return dict(n=0)
    r = np.array([x[2] for x in tr]); eq = np.cumsum(r); dd = float(np.max(np.maximum.accumulate(np.concatenate([[0], eq]))[1:] - eq)) if len(eq) else 0
    w = r[r > 0].sum(); lz = -r[r < 0].sum()
    return dict(n=len(r), perDay=round(len(r) / max(days, 1), 2), win=round(100 * float((r > 0).mean()), 1), avgR=round(float(r.mean()), 3),
                sumR=round(float(r.sum()), 1), ddR=round(dd, 1), pf=round(float(w / lz), 2) if lz > 0 else None)

def tradedays(B, a, b, btc):
    t = B.t[(B.t >= a) & (B.t < b)]
    return len(np.unique((t + (0 if btc else 7200)) // 86400))

def frames(df, step, btc):
    F = {}
    for name, sec in [('M5', 300), ('M15', 900), ('M30', 1800), ('H1', 3600), ('H4', 14400)]:
        if sec < step: continue
        F[name] = resample(df, sec) if sec > step else df.assign(tc=df.t + sec).reset_index(drop=True)
    F['D1'] = daily(df, btc)
    for k in F:
        F[k]['atr'] = atr(F[k]).values
    for k in ('M15', 'H1', 'H4'):
        if k in F:
            F[k]['e50'] = ema(F[k].c, 50).values; F[k]['e200'] = ema(F[k].c, 200).values; F[k]['e50p'] = F[k]['e50'].shift(1).values
    return F

def main():
    out = {}
    insts = sys.argv[sys.argv.index('--inst') + 1].split(',') if '--inst' in sys.argv else ['OIL', 'GOLD', 'BTC', 'OILH1']
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    seeds = 5 if QUICK else 20
    for inst in insts:
        P = INST[inst]; df, step = load(inst); btc = inst == 'BTC'
        B = Base(df, step); F = frames(df, step, btc)
        t0, t1 = int(B.t[0]), int(B.t[-1]); sp = P['split']
        dIS = tradedays(B, t0, sp, btc); dOOS = tradedays(B, sp, t1 + 1, btc)
        print(f'== {inst}: {P["label"]}  bars={len(df)}  IS days={dIS} OOS days={dOOS}', flush=True)
        res = {}
        for sid, name, kind, fn in SETUPS:
            if only and sid not in only: continue
            if step > 300 and kind == 'intra': continue
            if step == 300 and sid in ('S23',) and False: pass
            sigs = fn(F, btc)
            row = {'name': name}
            for tag, spr in (('main', P['spread']), ('stress', P['stress'])):
                tr = run(B, sigs, P, spr)
                IS = [x for x in tr if x[0] < sp]; OOS = [x for x in tr if x[0] >= sp]
                row[tag] = dict(all=stats(tr, dIS + dOOS), IS=stats(IS, dIS), OOS=stats(OOS, dOOS))
            # random disha control (main spread)
            rIS = []; rOOS = []
            for sd in range(seeds):
                rt = run(B, sigs, P, P['spread'], rnd=np.random.default_rng(1000 + sd))
                a = [x[2] for x in rt if x[0] < sp]; b = [x[2] for x in rt if x[0] >= sp]
                rIS.append(np.mean(a) if a else np.nan); rOOS.append(np.mean(b) if b else np.nan)
            m = row['main']
            row['rand'] = dict(IS=round(float(np.nanmean(rIS)), 3), OOS=round(float(np.nanmean(rOOS)), 3),
                               beatIS=int(sum(1 for x in rIS if m['IS'].get('avgR', -9) > x)), beatOOS=int(sum(1 for x in rOOS if m['OOS'].get('avgR', -9) > x)), seeds=seeds)
            res[sid] = row
            a = m['all']; i = m['IS']; o = m['OOS']
            print(f"{sid} {name[:34]:34s} n={a.get('n',0):5d} /d={a.get('perDay',0):4} win={a.get('win',0):5} avgR={a.get('avgR',0):+.3f} sumR={a.get('sumR',0):+8.1f} DD={a.get('ddR',0):6.1f} | IS {i.get('avgR',0):+.3f} ({i.get('n',0)}) OOS {o.get('avgR',0):+.3f} ({o.get('n',0)}) | rnd IS {row['rand']['IS']:+.3f} OOS {row['rand']['OOS']:+.3f} beat {row['rand']['beatIS']}/{row['rand']['beatOOS']} | stress OOS {row['stress']['OOS'].get('avgR',0):+.3f}", flush=True)
        out[inst] = dict(label=P['label'], spread=P['spread'], stress=P['stress'], isl=P['isl'], oosl=P['oosl'], daysIS=dIS, daysOOS=dOOS, setups=res)
    if not QUICK and not only:
        for k, v in out.items():
            json.dump(v, open(os.path.join(HERE, f'results-{k}.json'), 'w'), indent=1, ensure_ascii=False)

def selftest():
    ok = 0
    def mk(rows, t0=1704182400):   # Tue 2 Jan 2024 08:00 UTC se M1
        return Base(pd.DataFrame({'t': [t0 + 60 * i for i in range(len(rows))], 'o': [r[0] for r in rows], 'h': [r[1] for r in rows], 'l': [r[2] for r in rows], 'c': [r[3] for r in rows]}), 60)
    P = dict(swapS=0.0, swapL=0.0)
    # 1) BUY: entry 100 (spread 0), d=1 -> TP 102 teesri candle me
    B = mk([(100, 100.5, 99.5, 100.2), (100.2, 101.5, 99.8, 101), (101, 102.2, 100.9, 102)])
    r, tx, ix = sim_one(B, 0, 1, 100.0, 1.0, B.t[-1], 0.0, 0, 0); assert abs(r - 2) < 1e-9 and ix == 2; ok += 1
    # 2) ek candle me SL aur TP dono -> SL (bura maan kar)
    B = mk([(100, 102.5, 98.5, 100)])
    r, tx, ix = sim_one(B, 0, 1, 100.0, 1.0, B.t[-1], 0.0, 0, 0); assert abs(r + 1) < 1e-9; ok += 1
    # 3) SELL ask par: bid high 100.9 + spread 0.2 = 101.1 >= SL 101 -> haar
    B = mk([(100, 100.3, 99.6, 100), (100, 100.9, 99.9, 100.5)])
    r, tx, ix = sim_one(B, 0, -1, 100.0, 1.0, B.t[-1], 0.2, 0, 0); assert abs(r + 1) < 1e-9 and ix == 1; ok += 1
    # 4) gap: BUY SL 99, agli candle open 98 -> exit 98 (R = -2)
    B = mk([(100, 100.2, 99.5, 99.6), (98, 98.3, 97.5, 98)])
    r, tx, ix = sim_one(B, 0, 1, 100.0, 1.0, B.t[-1], 0.0, 0, 0); assert abs(r + 2) < 1e-9; ok += 1
    # 5) time stop: na SL na TP -> aakhri close par
    B = mk([(100, 100.5, 99.5, 100.2), (100.2, 100.6, 99.9, 100.4)])
    r, tx, ix = sim_one(B, 0, 1, 100.0, 1.0, B.t[-1], 0.0, 0, 0); assert abs(r - 0.4) < 1e-9; ok += 1
    # 6) swap raat ginti: Thu 22:00 -> Mon 01:00 = Thu 1 + Fri 3 = 4
    assert nights(1704405600 - 3600, 1704675600) == 4, nights(1704405600 - 3600, 1704675600); ok += 1
    # 7) limit BUY bharna: level 99.5, teesri candle low 99.4 (spread 0.05 -> ask low 99.45) -> fill 99.5
    B = mk([(100, 100.2, 99.8, 100), (100, 100.1, 99.6, 99.7), (99.7, 99.8, 99.4, 99.6)])
    f = fill(B, dict(k='lim', t=B.t[0], texp=B.t[-1] + 60, level=99.5, dir=1), 0.05); assert f[0] == 2 and abs(f[1] - 99.5) < 1e-9; ok += 1
    # 8) din me max 2 trade, ek waqt me ek
    B = mk([(100, 100.01, 99.99, 100)] * 400)
    sg = [dict(k='mkt', t=B.t[0] + 60 * i, dir=1, d=5.0, tmax=B.t[0] + 60 * i + 120) for i in range(0, 300, 10)]
    tr = run(B, sg, dict(swapS=0, swapL=0, spread=0), 0.0); assert len(tr) == 2, len(tr); ok += 1
    print(f'selftest PASS ({ok}/8)')

if __name__ == '__main__':
    selftest() if '--selftest' in sys.argv else main()
