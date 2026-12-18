# 主人公と名前持ちの準主人公の試し(項目 n-nation・12-18 21:36 ユーザー)
# 使い方: python3 -I realm_chars_test.py <世界フォルダ> [回数=50] [年=300]  出力: <世界>/realm/chars.json
import sys, os, json, time, numpy as np
from collections import Counter, defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import realm_proto as P
w = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 50; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 300
D, R = P.prep(w); big = 202; t0 = time.time()
by = defaultdict(lambda: dict(人数=0, 旗揚げ=0, 頂点=[], 世界最大=0, 統一=0)); rels = Counter(); exs = []; pcy = []
for s in range(N):
    S = P.run(R, 11000 + s, Y, (), pc=True); nat = S['nat']; wm = max(x['peak'] for x in nat)
    for c in S['CHARS']:
        b = by[c['bg']]; b['人数'] += 1
        if c['born_y'] is not None:
            b['旗揚げ'] += 1; b['頂点'].append(c['peak']); b['世界最大'] += c['peak'] >= wm; b['統一'] += c['peak'] >= 0.9 * big
    pcy.append([S['CHARS'][0]['born_y'], len(S['CHARS'][0]['band']), S['CHARS'][0]['how'], S['out'], [e[5] for e in S['ev'] if e[1] == '旗揚げ' and e[2] == '主人公の国'][:1]])
    rels.update(S['rel'].values())
    if s < 3:
        exs.append(dict(回=s, 世界最大の国=max(nat, key=lambda x: x['peak'])['name'],
                        人物=[dict(名前=c['name'], 背景=c['bg'], 目指す=c['goal'], 性格=c['trait'], 旗揚げ=c['born_y'], 頂点=c['peak'], 頂点の年=c['peak_y'],
                                  仲間=len(c['band']), 筆頭=sorted(c['band'], key=lambda t_: -t_['才'])[:3]) for c in S['CHARS']],
                        関係=[[S['CHARS'][i]['name'], S['CHARS'][j]['name'], r] for (i, j), r in S['rel'].items()],
                        年表=[e for e in S['ev'] if e[1] in ('旗揚げ', '宿敵', '盟友') or (e[1] == '滅亡' and 'の国' in str(e[2]) and any(c['name'] in str(e[2]) for c in S['CHARS']))][:40]))
out = dict(回=N, 年=Y, 秒=round(time.time() - t0, 1),
           背景ごと={k: dict(人数=v['人数'], 旗揚げ=v['旗揚げ'], 頂点の中央=float(np.median(v['頂点'])) if v['頂点'] else 0, 世界最大になった=int(v['世界最大']), 統一9割=int(v['統一'])) for k, v in by.items()},
           関係=dict(rels), 主人公の旗揚げ=pcy, 例=exs)
os.makedirs(os.path.join(w, 'realm'), exist_ok=True)
json.dump(out, open(os.path.join(w, 'realm', 'chars.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: out[k] for k in ('回', '秒', '背景ごと', '関係')}, ensure_ascii=False, indent=0))
e = exs[0]; print(e['世界最大の国'])
for c in e['人物']: print('  ', {k: c[k] for k in ('名前', '背景', '目指す', '性格', '旗揚げ', '頂点', '頂点の年', '仲間')})
print('  ', e['関係'][:8]); [print('  ', x) for x in e['年表'][:14]]
