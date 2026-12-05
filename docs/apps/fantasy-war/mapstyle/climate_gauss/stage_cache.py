"""途中までのデータを保存して使い回す(12-04 ユーザー「効率を考えて途中までのデータを作ってそれを使いなよ」)。
cached(名前, 依存, 作る関数): 依存(ファイルは場所+更新時刻+大きさ・他は文字)が同じなら保存済みを読む。違えば作って保存。
保存先=環境変数 STAGECACHE(既定 climate_gauss/cache/stage・gitに入れない)。STAGECACHE=off で使わない。"""
import os, hashlib, time, sys, numpy as np
DIR = os.environ.get('STAGECACHE', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cache', 'stage'))
def _tag(x):
    x = str(x)
    if os.path.isfile(x): st = os.stat(x); return '%s:%d:%d' % (os.path.abspath(x), st.st_mtime_ns, st.st_size)
    return x
def cached(name, deps, fn):
    t0 = time.time()
    if DIR == 'off': out = fn(); print('[段] %s 作成 %.1f秒(保存なし)' % (name, time.time() - t0), file=sys.stderr); return out
    key = hashlib.sha1('|'.join([_tag(d) for d in deps] + ['PLANET_KM=' + os.environ.get('PLANET_KM', '40075'), 'ELEV=' + _tag(os.environ.get('ELEVNPY', '')), 'HMAX=' + os.environ.get('HMAX', '7000')]).encode()).hexdigest()[:16]; f = os.path.join(DIR, '%s_%s.npz' % (name, key))   # 星の大きさも依存に入れる
    if os.path.exists(f):
        z = np.load(f); out = tuple(z['a%d' % i] for i in range(len(z.files)))
        print('[段] %s 読込 %.1f秒' % (name, time.time() - t0), file=sys.stderr); return out if len(out) > 1 else out[0]
    out = fn(); tup = out if isinstance(out, tuple) else (out,)
    os.makedirs(DIR, exist_ok=True); np.savez(f, **{'a%d' % i: np.asarray(a) for i, a in enumerate(tup)})
    print('[段] %s 作成 %.1f秒' % (name, time.time() - t0), file=sys.stderr); return out
