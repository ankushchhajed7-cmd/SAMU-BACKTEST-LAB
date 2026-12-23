"""SAMU FX PRIME scalping entry — ASLI TICK par (23 Dec 2026).
Chalao: python3 research/fx-prime-scalp/scalp.py <ticks folder>
  ticks: branch feature-fx-prime-scalp-20261223 (1 Oct–23 Dec 2026) aur feature-fx-prime-ticks-oos (1 Jun–30 Sep 2026), folder research/fx-prime-scalp/ticks
Niyam / indicator: ../fx-prime-entry/bt.py se hi liye (wahi formula jo app ka src/brain.js). Bhaav: Dukascopy tick mid, spread 0.014 (Exness USOILm), 0.01 lot = 10 barrel.
Entry 1m candle band hone ke 20 sec baad. LIMIT 5 min. Exit har tick par: +$0.35 -> stop +$0.25, har +$0.10; −$2 = band. Ek samay ek trade."""
import sys, os, glob, gzip, time, calendar, ctypes, subprocess, tempfile
import numpy as np, pandas as pd
HERE = os.path.dirname(os.path.abspath(__file__)); DIR = sys.argv[1]
TT = []; TM = []
for f in sorted(glob.glob(os.path.join(DIR, '*.bin.gz'))):
    b = np.frombuffer(gzip.open(f).read(), dtype=np.dtype([('t', '<i4'), ('m', '<i4'), ('s', '<i2')]))
    TT.append(calendar.timegm(time.strptime(os.path.basename(f)[:10], '%Y-%m-%d'))*1000 + b['t'].astype(np.int64)); TM.append(b['m']/10000.)
TT = np.concatenate(TT); TM = np.concatenate(TM); q = np.argsort(TT, kind='stable'); TT, TM = np.ascontiguousarray(TT[q]), np.ascontiguousarray(TM[q])
g = TT//60000; s0 = np.r_[0, np.nonzero(np.diff(g))[0]+1]; e0 = np.r_[s0[1:], len(g)]-1
BARS = pd.DataFrame({'t': g[s0]*60, 'o': TM[s0], 'h': np.maximum.reduceat(TM, s0), 'l': np.minimum.reduceat(TM, s0), 'c': TM[e0], 'sp': 0.014})
src = open(os.path.join(HERE, '..', 'fx-prime-entry', 'bt.py')).read()
sys.argv = ['bt.py', 'oil']
exec(src[:src.index('def load():')].replace('__file__', 'HERE') + 'm = BARS\n' + src[src.index("SC = {'oil'"):src.index('# ---------- trade sim ----------')])
so = os.path.join(tempfile.mkdtemp(), 'tsim.so'); subprocess.check_call(['gcc', '-O3', '-shared', '-fPIC', '-o', so, os.path.join(HERE, 'tsim.c'), '-lm'])
Lb = ctypes.CDLL(so); D = ctypes.c_double; I = ctypes.c_int; LL = ctypes.c_longlong; P = np.ctypeslib.ndpointer
Lb.trun.argtypes = [I, P(np.int64), P(np.int32), P(np.int32), P(np.float64), I, P(np.int64), P(np.float64), D, I, D, D, D, D, D, LL, LL, LL, D, P(np.int32), P(np.float64), P(np.int32), P(np.int64), ctypes.POINTER(I)]
days = int(np.sum(np.isin((np.unique(t//86400)+4) % 7, [1, 2, 3, 4, 5]))); mon = pd.to_datetime(t, unit='s').month.values
def run(d, ty, px, sp=.014, mode=1, tp=.25, sl=2., start=.35, lock=.25, step=.10, lat=20):
    i = np.nonzero(d)[0]; k = len(i); ri = np.empty(k, np.int32); rp = np.empty(k); rk = np.empty(k, np.int32); rt = np.empty(k, np.int64); nf = I()
    m_ = Lb.trun(k, ((t[i]+60+lat)*1000).astype(np.int64), d[i].astype(np.int32), (ty[i] != 'M').astype(np.int32), np.ascontiguousarray(px[i], float), len(TT), TT, TM, sp, mode, tp, sl, start, lock, step, 240*60000, 5*60000, 0, float(K), ri, rp, rk, rt, ctypes.byref(nf))
    return i[ri[:m_]], rp[:m_], rk[:m_]
def show(lb, r):
    p = r[1]; k = len(p); print(f"{lb:42} {k:5} trade {k/days:5.1f}/din  jeet {100*np.mean(p > 0):4.1f}%  -$2 {100*np.mean(r[2] == 0):4.1f}%  net {p.sum():8.1f}  avg {p.mean():+.3f} (±{p.std()/k**.5:.3f}) | " + ' '.join(f"{x}:{p[mon[r[0]] == x].sum():+.0f}" for x in np.unique(mon)))
def yaad(N): return pd.Series(np.where(v_smc != 0, v_smc, np.nan)).ffill(limit=N-1).fillna(0).values.astype(int) if N > 1 else v_smc
ok = okbar & ~(a14*np.sqrt(5) < TGT+.014) & ~(ratio > 3) & ~(pd.Series(h-l).rolling(2).max().values > 2*A5)
def app(d0):
    iz = abs(stretch) <= .3; ty = np.where(iz & (trig == d0), 'M', np.where((d0*stretch > .5) | ~regime_trend, 'L', 'W'))
    return np.where((ty == 'W') | ~ok, 0, d0), ty, np.where(d0*stretch > .5, e20, c-d0*.3*A5)
print('ticks', len(TT), 'candle', n, 'trading din', days)
for N in (1, 3, 5, 10, 15):
    v = v_trend+v_mom+yaad(N); x = app(np.where(v == 3, 1, np.where(v == -3, -1, 0)))
    show(f'3/3, Smart Money {N} min yaad' + (' (= app)' if N == 1 else ''), run(*x))
    if N in (1, 5):
        show('    seedha TP $0.25', run(*x, mode=0)); show('    seedha TP $0.50', run(*x, mode=0, tp=.5)); show('    TP $0.50, SL $1', run(*x, mode=0, tp=.5, sl=1.)); show('    +$0.50 par stop $0.25, har $0.25', run(*x, start=.5, step=.25))
        show('    spread 0.020', run(*x, sp=.02)); show('    spread 0.007', run(*x, sp=.007)); show('    ulti disha', run(-x[0], x[1], np.where(x[1] == 'L', 2*c-x[2], c)))
show('2/2 Trend + Momentum', run(*app(np.where(v_trend+v_mom == 2, 1, np.where(v_trend+v_mom == -2, -1, 0)))))
rng = np.random.default_rng(5); rd = np.where(okbar & (rng.random(n) < .05), rng.choice([-1, 1], n), 0); show('sikka (random)', run(rd, np.full(n, 'M'), c))
