# 典型的な地形の部品(12-07 06:35 ユーザー「全部を作るプロセスを組み込んで。コンセプトはそれらしさを簡易で入れ込む。地形を作る度のランダム性を入れる」)
# 各部品: <名前>.py に apply(ctx) -> dict(報告の数字)。ctx の e(高さm)・land(陸)をその場で書き換える。乱数は common.rng(ctx, 名前)(世界ごと・部品ごとに別)。
# 順番: 高原→地溝→ホットスポット→隕石→(川の道を作り直す)→沖積平野と三角州→フィヨルド→リアス式海岸
import time, importlib, numpy as np
ORDER = ['plateau', 'rift', 'hotspot', 'impact', 'delta', 'fjord', 'ria']
def apply_all(ctx, only=None):
    out = {}
    for n in ORDER:
        if only and n not in only: continue
        try: m = importlib.import_module('landforms.' + n)
        except ModuleNotFoundError as ex:
            if ex.name == 'landforms.' + n: out[n] = 'まだ無い'; continue
            raise
        t = time.time(); r = m.apply(ctx) or {}; r['秒'] = round(time.time() - t, 2); out[n] = r
        ctx.pop('_flow', None)                 # 地形が変わったので、川の道は次の部品で作り直す
        ctx['T'] = -20 + 47 * np.cos(ctx['LA']) ** 1.5 - 6.5 * np.clip(ctx['e'], 0, None) / 1000   # 寒さの見積もりも高さに合わせて作り直す(高原の上など)
    return out
