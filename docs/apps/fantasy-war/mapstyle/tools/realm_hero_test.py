import sys, json, numpy as np, time
sys.path.insert(0, '/home/user/test001/docs/apps/fantasy-war/mapstyle/tools')
import realm_proto as P
from story_proto import load
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
w = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mkworld/sp36'; D = load(w); rug, coast = P.terrain(w, D); R = P.duchies(D, rug, coast, np.random.default_rng(1))
A = R['A']; _, lab = connected_components(coo_matrix((np.ones(len(A)), (A[:, 0], A[:, 1])), shape=(R['m'], R['m'])), directed=False)
big = np.bincount(lab).max(); print('領邦', R['m'], 'いちばん大きな陸続き', big)
out = {}
for kind in ('小国', '大国'):
    res = []; t = time.time()
    for s in range(40):
        S = P.run(R, 5000 + s, 300, (), hero=kind); h = S['hsz']
        life = sum(1 for v in h if v[1]); pk_life = max([v[0] for v in h if v[1]] or [0]); pk = max(v[0] for v in h)
        world_max = max(c[2] for c in S['cnt'])
        res.append(dict(治世=life, 治世中の頂点=pk_life, 頂点=pk, 誰でも最大=world_max, 頂点の年=int(np.argmax([v[0] for v in h])) + 1))
    a = lambda k: np.array([r[k] for r in res])
    out[kind] = dict(回=40, 秒=round(time.time() - t, 1), 治世の年_中央=float(np.median(a('治世'))), 治世中の頂点_中央=float(np.median(a('治世中の頂点'))),
                     治世中の頂点_最大=int(a('治世中の頂点').max()), 陸続きの半分を越えた回=int((a('治世中の頂点') > big / 2).sum()),
                     統一9割の回=int((a('治世中の頂点') >= 0.9 * big).sum()), 死後も含む頂点_最大=int(a('頂点').max()), 例=res[:8])
    print(kind, json.dumps({k: v for k, v in out[kind].items() if k != '例'}, ensure_ascii=False))
json.dump(dict(陸続きの領邦=int(big), 結果=out), open(w + '/realm/hero.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
