import sys, json, numpy as np, pandas as pd
np.seterr(all='ignore')
SYM = sys.argv[1]  # oil | gold
import os
LAB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..') + '/'
def load():
    if SYM == 'oil':
        b = pd.read_csv(LAB+'research/s6-recovery/data/oil-2025-01-01_2026-12-22-bid.csv.gz')
        a = pd.read_csv(LAB+'research/s6-recovery/data/oil-2025-01-01_2026-12-22-ask.csv.gz')
        b['t'] = b.timestamp//1000; a['t'] = a.timestamp//1000
        d = b.merge(a, on='t', suffixes=('_b','_a'))
        m = pd.DataFrame({'t': d.t})
        for k in 'open high low close'.split():
            m[k[0]] = (d[k+'_b'] + d[k+'_a'])/2
        m['sp'] = d.close_a - d.close_b
    else:
        fs = [pd.read_csv(LAB+f'data/dukascopy/XAUUSD_M1_{y}.csv.gz', sep='\t') for y in (2025, 2026)]
        d = pd.concat(fs, ignore_index=True)
        m = pd.DataFrame({'t': d.time})
        for k in 'ohlc':
            m[k] = (d['b'+k] + d['a'+k])/2
        m['sp'] = d.ac - d.bc
    m = m.drop_duplicates('t').sort_values('t').reset_index(drop=True)
    flat = (m.h == m.l) & (m.c == m.c.shift())
    m = m[~flat].reset_index(drop=True)   # bazaar band ke flat bar hatao
    return m
m = load()
SC = {'oil': dict(k=10, tgt=0.025, lock=0.20, spreads=[0.014, 0.03, 0.05]),
      'gold': dict(k=1, tgt=0.25, lock=2.0, spreads=[0.16, 0.25])}[SYM]
K, TGT, LOCK = SC['k'], SC['tgt'], SC['lock']
t = m.t.values; o, h, l, c = (m[x].values for x in 'ohlc')
n = len(m)
gap = np.r_[False, np.diff(t) > 1800]          # 30 min se bada gap = naya hissa
print(SYM, 'bars', n, 'from', pd.to_datetime(t[0], unit='s'), 'to', pd.to_datetime(t[-1], unit='s'), 'median sp', round(float(np.median(m.sp)), 4))

def ema(x, nn):
    return pd.Series(x).ewm(span=nn, adjust=False).mean().values
def rsi(x, nn):
    s = pd.Series(x).diff(); up = s.clip(lower=0).ewm(alpha=1/nn, adjust=False).mean(); dn = (-s.clip(upper=0)).ewm(alpha=1/nn, adjust=False).mean()
    return (100 - 100/(1 + up/dn)).values
def atr(hh, ll, cc, nn):
    pc = np.r_[cc[0], cc[:-1]]
    tr = np.maximum(hh-ll, np.maximum(abs(hh-pc), abs(ll-pc)))
    return pd.Series(tr).ewm(alpha=1/nn, adjust=False).mean().values
def adx(hh, ll, cc, nn=14):
    up = np.r_[0, np.diff(hh)]; dn = np.r_[0, -np.diff(ll)]
    pdm = np.where((up > dn) & (up > 0), up, 0.); ndm = np.where((dn > up) & (dn > 0), dn, 0.)
    a = atr(hh, ll, cc, nn)
    pdi = 100*pd.Series(pdm).ewm(alpha=1/nn, adjust=False).mean().values/a
    ndi = 100*pd.Series(ndm).ewm(alpha=1/nn, adjust=False).mean().values/a
    dx = 100*abs(pdi-ndi)/(pdi+ndi)
    return pd.Series(dx).ewm(alpha=1/nn, adjust=False).mean().values

# 1m
e20 = ema(c, 20); a14 = atr(h, l, c, 14); amean = pd.Series(a14).rolling(60).mean().values
r9 = rsi(c, 9)
hi30 = pd.Series(h).shift(1).rolling(30).max().values; lo30 = pd.Series(l).shift(1).rolling(30).min().values
hi60 = pd.Series(h).shift(4).rolling(60).max().values; lo60 = pd.Series(l).shift(4).rolling(60).min().values
low3 = pd.Series(l).rolling(3).min().values; high3 = pd.Series(h).rolling(3).max().values
rngp = np.where(h > l, (c - l)/(h - l), 0.5)

# bade TF: sirf BAND candle ki value (look-ahead nahi)
def htf(sec):
    g = (t // sec) * sec
    df = pd.DataFrame({'g': g, 'o': o, 'h': h, 'l': l, 'c': c})
    B = df.groupby('g').agg(o=('o', 'first'), h=('h', 'max'), l=('l', 'min'), c=('c', 'last'))
    return g, B
g5, B5 = htf(300); g15, B15 = htf(900)
B5['e50'] = ema(B5.c.values, 50); B5['e50s'] = B5.e50 - B5.e50.shift(3)
B5['r14'] = rsi(B5.c.values, 14); B5['adx'] = adx(B5.h.values, B5.l.values, B5.c.values)
B5['a14'] = atr(B5.h.values, B5.l.values, B5.c.values, 14)
B5['e20'] = ema(B5.c.values, 20); B5['e20s'] = B5.e20 - B5.e20.shift(3)
B15['e20'] = ema(B15.c.values, 20); B15['e20s'] = B15.e20 - B15.e20.shift(2)
def closed(B, g, sec, col):
    # 1m bar i ke close par: kaunsi HTF candle band ho chuki? jiska g+sec <= t+60
    end = t + 60
    key = np.where(g + sec <= end, g, g - sec)  # chal rahi candle ho to pichhli
    s = B[col]
    return s.reindex(key).values
F = {}
for col in ['e50', 'e50s', 'r14', 'adx', 'a14', 'c', 'e20', 'e20s']:
    F['5_'+col] = closed(B5, g5, 300, col)
for col in ['e20', 'e20s', 'c']:
    F['15_'+col] = closed(B15, g15, 900, col)

# ---------- एजेंट ----------
v_trend = np.where((F['5_e50s'] > 0) & (c > F['5_e50']) & (F['15_e20s'] >= 0), 1, np.where((F['5_e50s'] < 0) & (c < F['5_e50']) & (F['15_e20s'] <= 0), -1, 0))
v_mom = np.where((r9 >= 50) & (r9 <= 70) & (F['5_r14'] < 75), 1, np.where((r9 <= 50) & (r9 >= 30) & (F['5_r14'] > 25), -1, 0))
sweep_up = (low3 < lo60) & (c > lo60); sweep_dn = (high3 > hi60) & (c < hi60)
bos_up = c > hi30; bos_dn = c < lo30
v_smc = np.where(sweep_up & ~sweep_dn, 1, np.where(sweep_dn & ~sweep_up, -1, np.where(bos_up, 1, np.where(bos_dn, -1, 0))))
trig = np.where(rngp >= 0.7, 1, np.where(rngp <= 0.3, -1, 0))
ratio = a14/amean
regime_trend = F['5_adx'] >= 20
A5 = F['5_a14']
stretch = (c - e20)/A5
V = np.vstack([v_trend, v_mom, v_smc, trig])
names = ['01 Trend', '02 Momentum', '04 Smart Money', '08 Trigger']
yr = pd.to_datetime(t, unit='s').year.values
# market khula (pichhle 10 bar me gap nahi)
okbar = pd.Series(gap.astype(int)).rolling(15).sum().fillna(1).values == 0
okbar &= ~np.isnan(F['5_e50']) & ~np.isnan(amean) & ~np.isnan(F['15_e20'])

# ---------- trade sim ----------
def sim(i, d, entry_mid, sp, mode):
    """i = entry bar (entry us bar ke close par, agla bar se jaanch). d=+1/-1. return ($, bars, kind)"""
    ent = entry_mid + d*sp/2
    stop = None; peak = 0.0
    for j in range(i+1, min(n, i+241)):
        if gap[j]:
            ex = c[j-1] - d*sp/2; return d*(ex-ent)*K, j-i, 'gap'
        # pratikool pehle (saavdhaan)
        worst = (l[j] if d > 0 else h[j]) - d*sp/2
        best = (h[j] if d > 0 else l[j]) - d*sp/2
        pw = d*(worst-ent); pb = d*(best-ent)
        if pw <= -LOCK: return -LOCK*K, j-i, 'lock'
        if stop is not None and pw <= stop: return stop*K, j-i, 'trail'
        if mode == 'a':
            if pb >= TGT: return TGT*K, j-i, 'tp'
        else:
            if pb > peak: peak = pb
            if peak >= TGT + 0.4*TGT:
                lk = TGT + np.floor((peak - TGT - 0.4*TGT)/(0.4*TGT) + 1e-9)*0.4*TGT
                stop = lk if stop is None else max(stop, lk)
            if mode == 'b' and pb >= 2*TGT: return 2*TGT*K, j-i, 'tp'
    j = min(n-1, i+240); ex = c[j] - d*sp/2
    return d*(ex-ent)*K, j-i, 'time'

def run(sig_dir, sig_type, sig_px, sp, mode, exp=None):
    """sig_dir[i] in {+1,-1,0}; sig_type 'M','L','S'; ek samay par ek trade."""
    res = []; i = 0
    idx = np.nonzero(sig_dir)[0]; p = 0
    busy_until = -1
    for i in idx:
        if i <= busy_until: continue
        d = sig_dir[i]; ty = sig_type[i]
        if ty == 'M':
            pnl, nb, kd = sim(i, d, c[i], sp, mode); res.append((i, d, 'M', pnl, kd, 1)); busy_until = i+nb
        else:
            px = sig_px[i]; ex = exp[ty]; filled = None
            for j in range(i+1, min(n, i+1+ex)):
                if gap[j]: break
                if ty == 'L' and ((d > 0 and l[j] + sp/2 <= px) or (d < 0 and h[j] - sp/2 >= px)): filled = j; break
                if ty == 'S' and ((d > 0 and h[j] + sp/2 >= px) or (d < 0 and l[j] - sp/2 <= px)): filled = j; break
            if filled is None:
                res.append((i, d, ty, 0.0, 'nofill', 0)); busy_until = i+ex; continue
            # bhare bar ke andar: entry px par; usi bar ka baaki hissa saavdhaan: bar close se jaanch shuru
            ent_mid = px - d*sp/2
            pnl, nb, kd = sim(filled, d, ent_mid, sp, mode)
            # bhare bar me hi ulta -LOCK? (saavdhaan) - nazarandaaz, M1 me chhota
            res.append((i, d, ty, pnl, kd, 1)); busy_until = filled+nb
    return res

def stats(res, mask_year=None):
    R = [r for r in res if r[5] == 1 and (mask_year is None or yr[r[0]] == mask_year)]
    if not R: return dict(n=0)
    p = np.array([r[3] for r in R]); kinds = [r[4] for r in R]
    eq = np.cumsum(p); dd = float(np.max(np.maximum.accumulate(eq) - eq)) if len(eq) else 0
    mon = pd.Series(p, index=pd.to_datetime([t[r[0]] for r in R], unit='s')).resample('ME').sum()
    nofill = sum(1 for r in res if r[5] == 0 and (mask_year is None or yr[r[0]] == mask_year))
    return dict(n=len(R), win=round(100*float(np.mean(p > 0)), 1), lock=kinds.count('lock'), net=round(float(p.sum()), 1),
                avg=round(float(p.mean()), 3), worst_month=round(float(mon.min()), 1), plus_months=int((mon > 0).sum()), months=int(len(mon)), maxdd=round(dd, 1), nofill=nofill)

# ---------- purana niyam: ⚡ card 4/4 + conf > 75 (pressure5, minute 2:30 ke paas) ----------
B5['sg'] = np.sign(B5.c - B5.o); B5['l3'] = (B5.sg.shift(2) + 2*B5.sg.shift(1) + 3*B5.sg)/6
l3v = closed(B5, g5, 300, 'l3')
mpos = (t - g5)//60
open5 = pd.Series(o).groupby(g5).transform('first').values
A = F['5_a14']
pa = np.tanh((c - open5)/(0.3*A))
bd = pd.Series(c - o).rolling(10).sum().values; rg = pd.Series(np.maximum(h - l, 1e-12)).rolling(10).sum().values
pb = np.clip(bd/rg*2, -1, 1)
pdv = np.clip((c - F['5_e20'])/A*0.5 + np.sign(F['5_e20s'])*0.5, -1, 1)
S = 0.35*pa + 0.30*pb + 0.15*l3v + 0.20*pdv
P = np.vstack([pa, pb, l3v, pdv])
all4 = (np.all(P > 0.05, axis=0) & (S > 0)) | (np.all(P < -0.05, axis=0) & (S < 0))
old_dir = np.where((mpos == 2) & all4 & (abs(S) > 0.5) & okbar, np.sign(S), 0).astype(int)
p5dir = np.sign(S)

def brain(sp, need=3, gates=True, types=True):
    vs = v_trend + v_mom + v_smc
    if need == 3: d = np.where(vs == 3, 1, np.where(vs == -3, -1, 0))
    else:
        anyopp_b = (v_trend < 0) | (v_mom < 0) | (v_smc < 0); anyopp_s = (v_trend > 0) | (v_mom > 0) | (v_smc > 0)
        d = np.where((vs >= 2) & ~anyopp_b, 1, np.where((vs <= -2) & ~anyopp_s, -1, 0))
    d = np.where(okbar, d, 0)
    if gates:
        dead = a14*np.sqrt(5) < (TGT + sp)
        wild = ratio > 3
        big = pd.Series(h - l).rolling(2).max().values > 2*A5
        d = np.where(dead | wild | big, 0, d)
    ty = np.full(n, 'M'); px = c.copy()
    if types:
        inzone = abs(stretch) <= 0.3
        mk = inzone & (trig == d)
        lim = (d*stretch > 0.5) | (~regime_trend)
        nearb = (d > 0) & ((hi30 - c) < 0.2*A5) & (hi30 > c) & (ratio < 0.8)
        nears = (d < 0) & ((c - lo30) < 0.2*A5) & (lo30 < c) & (ratio < 0.8)
        stp = nearb | nears
        ty = np.where(mk, 'M', np.where(stp, 'S', np.where(lim, 'L', 'W')))
        lpx = np.where(d*stretch > 0.5, e20, c - d*0.3*A5)
        spx = np.where(d > 0, hi30 + sp + 0.1*A5, lo30 - sp - 0.1*A5)
        px = np.where(ty == 'L', lpx, np.where(ty == 'S', spx, c))
        d = np.where(ty == 'W', 0, d)
    return d.astype(int), ty, px

EXP = {'L': 5, 'S': 3}
out = {'sym': SYM, 'bars': int(n), 'agents': {}, 'corr': None, 'runs': []}
# एजेंट अकेले (market, mode a = सीधा $0.25 TP) + आपसी मेल
okm = okbar
cm = pd.DataFrame({'Trend': v_trend[okm], 'Momentum': v_mom[okm], 'SmartMoney': v_smc[okm], 'Trigger': trig[okm], 'Old5m': p5dir[okm]})
out['corr'] = cm.corr().round(2).to_dict()
print(cm.corr().round(2))
sp0 = SC['spreads'][len(SC['spreads'])//2]
rng = np.random.default_rng(7)
for nm, vv in [('Trend', v_trend), ('Momentum', v_mom), ('SmartMoney', v_smc), ('Trigger', trig)]:
    # har 5 min par ek baar (mpos==2), taaki tulna barabar
    dd = np.where((mpos == 2) & okbar, vv, 0).astype(int)
    r = run(dd, np.full(n, 'M'), c, sp0, 'a')
    out['agents'][nm] = {str(y): stats(r, y) for y in (2025, 2026)}
    print('agent', nm, out['agents'][nm])
def addrun(label, sp, mode, d, ty, px):
    r = run(d, ty, px, sp, mode, EXP)
    row = dict(label=label, sp=sp, mode=mode, y2025=stats(r, 2025), y2026=stats(r, 2026))
    ty_counts = {}
    for x in r:
        if yr[x[0]] == 2026: ty_counts[x[2]] = ty_counts.get(x[2], 0) + 1
    row['types2026'] = ty_counts
    out['runs'].append(row); print(label, sp, mode, row['y2025'], row['y2026'], ty_counts); return r
for sp in SC['spreads']:
    for mode in ('a', 'b', 'c'):
        d, ty, px = brain(sp); addrun('NEW 3/3 + gate + order type', sp, mode, d, ty, px)
    mode = 'b'
    d, ty, px = brain(sp, types=False); rM = addrun('NEW 3/3 + gate, sab MARKET', sp, mode, d, ty, px)
    d2, ty2, px2 = brain(sp, gates=False); addrun('NEW 3/3 bina gate', sp, mode, d2, ty2, px2)
    d3, ty3, px3 = brain(sp, need=2); addrun('NEW 2/3 + gate + order type', sp, mode, d3, ty3, px3)
    addrun('OLD 4/4 + 75% (⚡ card)', sp, mode, old_dir, np.full(n, 'M'), c)
    addrun('OLD 4/4 + 75% ulta', sp, mode, -old_dir, np.full(n, 'M'), c)
    # random: NEW-market wale samay, disha sikka (10 baar)
    base = np.nonzero(d)[0]
    nets25, nets26, wins = [], [], []
    for s in range(10):
        rd = np.zeros(n, int); rd[base] = rng.choice([-1, 1], size=len(base))
        r = run(rd, np.full(n, 'M'), c, sp, mode)
        a25, a26 = stats(r, 2025), stats(r, 2026); nets25.append(a25.get('net', 0)); nets26.append(a26.get('net', 0)); wins.append(a26.get('win', 0))
    row = dict(label='RANDOM (sikka, NEW wale samay)', sp=sp, mode=mode, y2025={'net_avg': round(float(np.mean(nets25)), 1)}, y2026={'net_avg': round(float(np.mean(nets26)), 1), 'win_avg': round(float(np.mean(wins)), 1)})
    out['runs'].append(row); print(row)
    addrun('NEW ulta (opposite)', sp, mode, -d, np.full(n, 'M'), c)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'res_{SYM}.json'), 'w'), ensure_ascii=False, indent=1, default=str)
