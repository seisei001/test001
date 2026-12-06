# 部品の試験: python3 -I landforms/test_one.py <部品名> <seed> [出力dir]
# 地形を①〜⑥まで作った状態(ctx)を保存しておき(初回だけ約10秒)、その部品だけを当てて、数字と前後の絵(全体の半分・変わった所の拡大)を出す
import sys, os, time, json, numpy as np
T = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, T)
from PIL import Image
def load(seed):
    cp = '/tmp/claude-0/tg_ctx/sp%d.npz' % seed
    if not os.path.exists(cp):
        os.makedirs(os.path.dirname(cp), exist_ok=True); os.environ['FM_TG_CTX'] = cp; os.environ['FM_TG_NOLF'] = '1'
        import terra_gen; terra_gen.make(seed)
    z = np.load(cp); return {k: (z[k].item() if z[k].ndim == 0 else z[k].copy()) for k in z.files}
def main(name, seed, out):
    import landforms
    from landforms import common
    ctx = load(seed); e0 = ctx['e'].copy(); l0 = ctx['land'].copy(); f0 = common.land_frac(ctx)
    t = time.time(); r = landforms.apply_all(ctx, only=[name])[name]; dt = time.time() - t
    e1, l1 = ctx['e'], ctx['land']
    ch = (np.abs(e1 - e0) > 50) | (l1 != l0)
    print(json.dumps({'部品': name, 'seed': seed, '秒': round(dt, 2), '陸の割合 前→後': [round(f0, 4), round(common.land_frac(ctx), 4)],
                      '変わった画素': int(ch.sum()), '陸→海': int((l0 & ~l1).sum()), '海→陸': int((~l0 & l1).sum()), '報告': r}, ensure_ascii=False, default=str))
    os.makedirs(out, exist_ok=True)
    a = common.shade(e0, l0); b = common.shade(e1, l1)
    Image.fromarray(np.concatenate([a[::2, ::2], b[::2, ::2]], 0)).save(os.path.join(out, '%s_%d_whole.png' % (name, seed)))
    if ch.any():                                 # 一番変わった所のまわり 300x300 を前後で並べる
        ys, xs = np.nonzero(ch); cy, cx = int(np.median(ys)), int(np.median(xs)); y0 = int(np.clip(cy - 150, 0, 400)); xr = (np.arange(cx - 150, cx + 150)) % 1400
        Image.fromarray(np.concatenate([a[y0:y0 + 300][:, xr], b[y0:y0 + 300][:, xr]], 1)).save(os.path.join(out, '%s_%d_zoom.png' % (name, seed)))
if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]), sys.argv[3] if len(sys.argv) > 3 else '/tmp/claude-0/tg_test')
