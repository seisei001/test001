# 主人公まわりの人材チートの試し(項目 n-nation・12-18 21:32〜21:34 ユーザー「入れてみて 回して回して回して」)
# 使い方: python3 -I realm_pc_test.py <世界フォルダ> [回数=100] [年=300]  出力: <世界>/realm/pc.json
import sys, os, json, time, numpy as np
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import realm_proto as P
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
w = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 100; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 300
D, R = P.prep(w); A = R['A']
_, lab = connected_components(coo_matrix((np.ones(len(A)), (A[:, 0], A[:, 1])), shape=(R['m'], R['m'])), directed=False); big = int(np.bincount(lab).max())
t0 = time.time(); rs = []; fl = Counter(); ex = None
for s in range(N):
    S = P.run(R, 9000 + s, Y, (), pc=True); pc = S['PC']; nat = S['nat']
    r = dict(旗揚げ=pc['born_y'], 頂点=pc['peak'], 頂点の年=pc['peak_y'], 仲間=len(pc['band']), 加わった=pc['joined'], 去った=pc['left'],
             最後まで残る=bool(pc['king'] >= 0 and nat[pc['king']]['alive']), 世界最大=max(x['peak'] for x in nat))
    rs.append(r); fl.update(t_['得意'] for t_ in pc['band'])
    if ex is None and pc['king'] >= 0 and pc['peak'] >= 40:
        nm = nat[pc['king']]['name']
        ex = dict(回=s, 国=nm, **r, 仲間の顔ぶれ=sorted(pc['band'], key=lambda t_: -t_['才'])[:10],
                  年表=[e for e in S['ev'] if nm in [str(v) for v in e[2:5]]][:40])
f = [r for r in rs if r['旗揚げ'] is not None]; pk = np.array([r['頂点'] for r in f] or [0])
out = dict(回=N, 年=Y, 秒=round(time.time() - t0, 1), いちばん大きな陸続き=big, 旗揚げした回=len(f),
           旗揚げの年_中央=float(np.median([r['旗揚げ'] for r in f])) if f else None, 頂点の領邦_中央=float(np.median(pk)), 頂点の領邦_最大=int(pk.max()),
           陸続きの半分を越えた回=int((pk > big / 2).sum()), 統一9割の回=int((pk >= 0.9 * big).sum()), 世界最大の国だった回=sum(1 for r in f if r['頂点'] >= r['世界最大']),
           仲間の数_中央=float(np.median([r['仲間'] for r in rs])), 仲間の得意=dict(fl), 例=ex)
os.makedirs(os.path.join(w, 'realm'), exist_ok=True)
json.dump(out, open(os.path.join(w, 'realm', 'pc.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in out.items() if k != '例'}, ensure_ascii=False))
if ex: print(json.dumps({k: ex[k] for k in ('回', '国', '旗揚げ', '頂点', '頂点の年', '仲間')}, ensure_ascii=False)); [print('  ', t_) for t_ in ex['仲間の顔ぶれ'][:6]]; [print('  ', e) for e in ex['年表'][:15]]
