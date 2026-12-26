# SAMU Backtest Lab — 5m PRESSURE (Ankush 26 Dec 2026)
# Sawaal: BTC par 5 min candle ka "dabaav" (pressure) padh kar chhota profit ($0.10–$0.30 / 0.01 lot)
# kis taraf milta hai? Har candle par nahi, sirf jo candle niyam par khari utre.
#
# Data: Binance BTCUSDT 1m + taker buy volume (workflow pressure5m-data.yml), Binance bhaav = Exness bid maana,
#       ask = bid + spread (fixed). 0.01 lot => $1 bhaav = $0.01.
# Trade: signal candle band hone ke baad agli 5m candle ke open par MARKET (intra signal: candle ke 2nd/1st min ke baad).
#        Exit: TP (spread ke baad net $0.10/0.20/0.30) ya time-out (15 / 60 min) par jo bhaav ho. Koi SL nahi.
#        Ek waqt me ek hi trade. Har signal ke liye wahi entry samay, random disha (20 seed) = control.
# Chalao: python3 -I bt.py <data.csv.gz> [--selftest]
import sys, json, gzip, math
import numpy as np

LOT_MULT = 0.01          # 0.01 lot BTC: $1 bhaav = $0.01
S7_LOCK_USD = 3.0        # PERSONAL FX S7 lock gap ($3 on 0.01 lot = $300 bhaav)
TPS = [0.10, 0.20, 0.30]
TOS = [15, 60]           # minute
SPREADS = [3.5, 7.0, 18.0]
MAIN_SPREAD = 7.0
SEEDS = 20


def load(path):
    a = np.loadtxt(gzip.open(path, 'rt'), delimiter=',')
    return {'t': a[:, 0].astype(np.int64), 'o': a[:, 1], 'h': a[:, 2], 'l': a[:, 3], 'c': a[:, 4],
            'v': a[:, 5], 'n': a[:, 6], 'tb': a[:, 7]}


def ema(x, n):
    out = np.empty_like(x); k = 2 / (n + 1); e = x[0]
    for i, v in enumerate(x):
        e = v * k + e * (1 - k); out[i] = e
    return out


def sma(x, n):
    c = np.cumsum(np.insert(x, 0, 0.0)); out = np.full_like(x, np.nan)
    out[n - 1:] = (c[n:] - c[:-n]) / n
    return out


def build5(m):
    """1m -> 5m (sirf poori 5 minute wali candle). Lautaata hai 5m arrays + har 5m ka pehla 1m index."""
    t = m['t']; slot = t // 300
    # 5m candle tabhi jab 5 lagatar 1m ho
    start = np.where((t % 300) == 0)[0]
    start = start[start + 4 < len(t)]
    ok = (t[start + 4] - t[start]) == 240
    start = start[ok]
    idx = start[:, None] + np.arange(5)
    f = {'i1': start, 't': t[start], 'o': m['o'][start], 'c': m['c'][start + 4],
         'h': m['h'][idx].max(1), 'l': m['l'][idx].min(1), 'v': m['v'][idx].sum(1), 'tb': m['tb'][idx].sum(1)}
    return f


def features(f):
    o, h, l, c, v, tb = f['o'], f['h'], f['l'], f['c'], f['v'], f['tb']
    rng = np.maximum(h - l, 1e-9)
    body = c - o
    tr = np.maximum(h - l, np.maximum(abs(h - np.roll(c, 1)), abs(l - np.roll(c, 1))))
    atr = sma(tr, 14)
    clv = (c - l) / rng
    ratio = np.where(v > 0, tb / np.maximum(v, 1e-12), 0.5)
    vavg = sma(v, 20)
    e20 = ema(c, 20)
    # UTC din ka VWAP
    day = f['t'] // 86400
    tp = (h + l + c) / 3
    vwap = np.empty_like(c); cum_pv = cum_v = 0.0; dprev = -1
    for i in range(len(c)):
        if day[i] != dprev:
            cum_pv = cum_v = 0.0; dprev = day[i]
        cum_pv += tp[i] * v[i]; cum_v += v[i]
        vwap[i] = cum_pv / cum_v if cum_v > 0 else c[i]
    col = np.sign(body)
    return dict(rng=rng, body=body, atr=atr, clv=clv, ratio=ratio, vavg=vavg, e20=e20, vwap=vwap, col=col,
                uw=(h - np.maximum(o, c)) / rng, lw=(np.minimum(o, c) - l) / rng)


def signals_5m(f, F):
    """Har signal: dir array (+1 BUY, -1 SELL, 0 nahi) us 5m candle ke band hone par. Entry agli candle ke open."""
    S = {}
    br = np.abs(F['body']) / F['rng']; col = F['col']; atr = F['atr']; okatr = ~np.isnan(atr)
    big = F['rng'] >= 0.5 * np.nan_to_num(atr, nan=1e18)
    # B1 bada body + close kinare par
    S['B1 body>=60% + close kinare'] = np.where(okatr & big & (br >= 0.6) & (F['clv'] >= 0.75), 1,
                                         np.where(okatr & big & (br >= 0.6) & (F['clv'] <= 0.25), -1, 0))
    # B2 close candle ke top/bottom 15% me
    S['B2 close top/bottom 15%'] = np.where(F['clv'] >= 0.85, 1, np.where(F['clv'] <= 0.15, -1, 0))
    # B3 taker buy ratio (order flow)
    for th in (0.55, 0.58, 0.62):
        S[f'B3 taker BUY >={th:.2f}'] = np.where(F['ratio'] >= th, 1, np.where(F['ratio'] <= 1 - th, -1, 0))
    # B4 taker + volume spike
    vs = f['v'] >= 1.5 * np.nan_to_num(F['vavg'], nan=1e18)
    S['B4 taker>=0.56 + volume 1.5x'] = np.where(vs & (F['ratio'] >= 0.56), 1, np.where(vs & (F['ratio'] <= 0.44), -1, 0))
    # B5 teen lagatar ek rang
    c3 = col + np.roll(col, 1) + np.roll(col, 2)
    S['B5 3 lagatar same rang'] = np.where(c3 == 3, 1, np.where(c3 == -3, -1, 0))
    # B6 badi candle (range >= 1.5 ATR)
    bigc = okatr & (F['rng'] >= 1.5 * np.nan_to_num(atr, nan=1e18))
    S['B6 badi candle 1.5 ATR'] = np.where(bigc, col, 0).astype(int)
    # B7 EMA20 trend + palat ke wapas (lal ke baad hari, upar EMA20 & EMA badh raha)
    up = (f['c'] > F['e20']) & (F['e20'] > np.roll(F['e20'], 3))
    dn = (f['c'] < F['e20']) & (F['e20'] < np.roll(F['e20'], 3))
    pc = np.roll(col, 1)
    S['B7 EMA20 trend + pullback ke baad'] = np.where(up & (col > 0) & (pc < 0), 1, np.where(dn & (col < 0) & (pc > 0), -1, 0))
    # B8 VWAP side + candle rang
    S['B8 VWAP side + rang'] = np.where((f['c'] > F['vwap']) & (col > 0) & (F['clv'] >= 0.7), 1,
                                     np.where((f['c'] < F['vwap']) & (col < 0) & (F['clv'] <= 0.3), -1, 0))
    # B8b VWAP se bahut door = ulta (stretch)
    d = (f['c'] - F['vwap']) / np.where(okatr, atr, np.inf)
    S['B8b VWAP se 3 ATR door (ulta)'] = np.where(d >= 3, -1, np.where(d <= -3, 1, 0))
    # B9 combo: taker + close kinare + EMA side
    S['B9 taker0.55 + close kinare + EMA20'] = np.where((F['ratio'] >= 0.55) & (F['clv'] >= 0.7) & (f['c'] > F['e20']), 1,
                                                   np.where((F['ratio'] <= 0.45) & (F['clv'] <= 0.3) & (f['c'] < F['e20']), -1, 0))
    # B10 lambi poonch (rejection)
    S['B10 lambi neeche/upar poonch'] = np.where(okatr & big & (F['lw'] >= 0.6), 1, np.where(okatr & big & (F['uw'] >= 0.6), -1, 0))
    return S


def signals_intra(m, f, F, k):
    """5m candle ke pehle k minute: chaal >= 0.25 ATR aur taker usi taraf (>=0.55) -> k minute baad entry.
    Lautaata hai (entry 1m index, dir)."""
    i1 = f['i1']; idx = i1[:, None] + np.arange(k)
    mv = m['c'][i1 + k - 1] - m['o'][i1]
    vv = m['v'][idx].sum(1); tb = m['tb'][idx].sum(1)
    r = np.where(vv > 0, tb / np.maximum(vv, 1e-12), 0.5)
    atrp = np.roll(F['atr'], 1)  # pichhli candle tak ka ATR (aage ka nahi)
    ok = ~np.isnan(atrp)
    th = 0.25 * np.nan_to_num(atrp, nan=1e18)
    d = np.where(ok & (mv >= th) & (r >= 0.55), 1, np.where(ok & (mv <= -th) & (r <= 0.45), -1, 0))
    return i1 + k, d


def sim(m, ent, dirs, tp_usd, to_min, spread, hold_max=None):
    """ent: 1m index jahan open par entry. dirs: +1/-1. Ek waqt ek trade (lalchi kram).
    Lautaata hai dict of arrays for liye gaye trades."""
    n = len(m['o']); W = to_min
    keep = (ent + W) < n
    ent = ent[keep]; dirs = dirs[keep]
    if len(ent) == 0:
        return None
    o = m['o'][ent]
    mv = tp_usd / LOT_MULT
    idx = ent[:, None] + np.arange(W)
    H = m['h'][idx]; L = m['l'][idx]
    buy = dirs > 0
    eprice = np.where(buy, o + spread, o)               # BUY ask par, SELL bid par
    # TP: BUY bid high >= eprice + mv ; SELL ask low (= bid low + s) <= eprice - mv
    hit = np.where(buy[:, None], H >= (eprice + mv)[:, None], (L + spread) <= (eprice - mv)[:, None])
    anyhit = hit.any(1)
    first = np.where(anyhit, hit.argmax(1), W - 1)
    exit_idx = ent + first
    cexit = m['c'][ent + W - 1]
    pnl_to = np.where(buy, cexit - eprice, eprice - (cexit + spread)) * LOT_MULT
    pnl = np.where(anyhit, tp_usd, pnl_to)
    # MAE (sabse bura chalta nuksaan) trade ke dauran (exit bar tak)
    mask = np.arange(W)[None, :] <= first[:, None]
    adv = np.where(buy[:, None], L - eprice[:, None], eprice[:, None] - (H + spread))
    mae = np.where(mask, adv, np.inf).min(1) * LOT_MULT
    # lalchi: ek waqt ek trade
    take = np.zeros(len(ent), bool); busy = -1
    for j in range(len(ent)):
        if ent[j] > busy:
            take[j] = True; busy = exit_idx[j]
    return dict(ent=ent[take], dir=dirs[take], pnl=pnl[take], hit=anyhit[take], mae=mae[take],
                t=m['t'][ent[take]], mins=(first[take] + 1))


def stats(r):
    if r is None or len(r['pnl']) == 0:
        return dict(n=0)
    p = r['pnl']; eq = np.cumsum(p); dd = float((np.maximum.accumulate(np.insert(eq, 0, 0))[1:] - eq).max())
    to = ~r['hit']
    days = max(1.0, (r['t'][-1] - r['t'][0]) / 86400)
    return dict(n=int(len(p)), perday=round(len(p) / days, 1), win=round(100 * float((p > 0).mean()), 1),
                tp=round(100 * float(r['hit'].mean()), 1), avg=round(float(p.mean()), 4), total=round(float(p.sum()), 2),
                worst=round(float(p.min()), 2), dd=round(dd, 2),
                to_avg=round(float(p[to].mean()), 3) if to.any() else 0.0,
                mae_worst=round(float(r['mae'].min()), 2),
                s7=round(100 * float((r['mae'] <= -S7_LOCK_USD).mean()), 2))


def split(r, cut):
    if r is None:
        return None, None
    a = r['t'] < cut
    return ({k: v[a] for k, v in r.items()}, {k: v[~a] for k, v in r.items()})


def random_ctrl(m, ent, tp, to, sp, cut):
    tot = []; parts = []
    for s in range(SEEDS):
        rs = np.random.default_rng(1000 + s)
        d = rs.choice([-1, 1], size=len(ent))
        r = sim(m, ent, d, tp, to, sp)
        a, b = split(r, cut)
        tot.append(r['pnl'].sum()); parts.append((a['pnl'].mean() if len(a['pnl']) else 0, b['pnl'].mean() if len(b['pnl']) else 0))
        avg = r['pnl'].mean()
    pa = np.array(parts)
    return dict(avg_mean=round(float(np.mean([x for x in pa.mean(1)])), 4),
                a_mean=round(float(pa[:, 0].mean()), 4), b_mean=round(float(pa[:, 1].mean()), 4),
                a_p95=round(float(np.percentile(pa[:, 0], 95)), 4), b_p95=round(float(np.percentile(pa[:, 1], 95)), 4))


def selftest():
    # 3 candle (15 1m bar) ka chhota data: BUY 0 par, bhaav +12 jata hai -> TP 0.10 (spread 2 => +10 net chahiye 12)
    t = np.arange(0, 60 * 40, 60, dtype=np.int64)
    base = 100000.0
    o = np.full(len(t), base); c = o.copy(); h = o + 1; l = o - 1
    h[3] = base + 12.0   # bar 3 par high 12
    m = {'t': t, 'o': o, 'h': h, 'l': l, 'c': c, 'v': np.ones(len(t)), 'n': np.ones(len(t)), 'tb': np.full(len(t), 0.5)}
    r = sim(m, np.array([0]), np.array([1]), 0.10, 15, 2.0)
    assert r['hit'][0] and abs(r['pnl'][0] - 0.10) < 1e-9 and r['mins'][0] == 4, r
    # TP nahi: spread 3 => chahiye 13, nahi mila -> time-out: close base, eprice base+3 -> -0.03
    r = sim(m, np.array([0]), np.array([1]), 0.10, 15, 3.0)
    assert (not r['hit'][0]) and abs(r['pnl'][0] + 0.03) < 1e-9, r
    # SELL: low ko 89 kar do bar 5 -> ask low = 89+1=90 <= 100-10 -> TP
    l2 = l.copy(); l2[5] = base - 11.0; m2 = dict(m, l=l2)
    r = sim(m2, np.array([0]), np.array([-1]), 0.10, 15, 1.0)
    assert r['hit'][0] and r['mins'][0] == 6, r
    # ek waqt ek trade: dusri entry pehle trade ke andar => skip
    r = sim(m, np.array([0, 2, 10]), np.array([1, 1, 1]), 0.10, 15, 2.0)
    assert list(r['ent']) == [0, 10], r['ent']
    # 5m banana
    f = build5(m)
    assert len(f['o']) == 8 and f['h'][0] == base + 12.0, (len(f['o']), f['h'][:2])
    print('selftest PASS (5)')


def main():
    if '--selftest' in sys.argv:
        selftest(); return
    path = sys.argv[1]
    m = load(path)
    f = build5(m); F = features(f)
    cut = 1767225600  # 1 Jan 2026 UTC: 2025 = A (chunaav), 2026 = B (jaanch)
    S = signals_5m(f, F)
    entries = {}
    nxt = np.append(f['i1'][1:], -1)
    contig = np.append((f['t'][1:] - f['t'][:-1]) == 300, False)
    for name, d in S.items():
        ok = (d != 0) & contig
        entries[name + ' (follow)'] = (nxt[ok], d[ok])
        entries[name + ' (ULTA)'] = (nxt[ok], -d[ok])
    for k in (1, 2):
        e, d = signals_intra(m, f, F, k)
        ok = d != 0
        entries[f'I{k} pehle {k} min chaal+taker (follow)'] = (e[ok], d[ok])
        entries[f'I{k} pehle {k} min chaal+taker (ULTA)'] = (e[ok], -d[ok])
    # har candle par (sirf disha random) = sabse bada control
    allent = nxt[contig]
    res = {'meta': dict(bars_1m=int(len(m['t'])), from_utc=int(m['t'][0]), to_utc=int(m['t'][-1]),
                        spreads=SPREADS, main_spread=MAIN_SPREAD, tps=TPS, timeouts=TOS, seeds=SEEDS,
                        split_utc=cut), 'rows': []}
    for name, (e, d) in entries.items():
        for sp in SPREADS:
            for tp in TPS:
                for to in TOS:
                    r = sim(m, e, d, tp, to, sp)
                    a, b = split(r, cut)
                    row = dict(sig=name, spread=sp, tp=tp, to=to, all=stats(r), A=stats(a), B=stats(b))
                    if sp == MAIN_SPREAD:
                        row['rand'] = random_ctrl(m, e, tp, to, sp, cut)
                    res['rows'].append(row)
        print('done', name, flush=True)
    # control: har 5m candle, random disha
    for sp in SPREADS:
        for tp in TPS:
            for to in TOS:
                rs = np.random.default_rng(7)
                d = rs.choice([-1, 1], size=len(allent))
                r = sim(m, allent, d, tp, to, sp)
                a, b = split(r, cut)
                res['rows'].append(dict(sig='CONTROL har candle random disha', spread=sp, tp=tp, to=to,
                                        all=stats(r), A=stats(a), B=stats(b)))
    json.dump(res, open(sys.argv[2] if len(sys.argv) > 2 else 'results-BTC.json', 'w'), indent=1)


if __name__ == '__main__':
    main()
