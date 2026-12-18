# 異世界のイレギュラー(大魔導士・巨大龍・魔導兵器・浮遊島・桁外れの才)の効き目を測る(項目 n-nation・12-18 21:16 ユーザー「一度これらのイレギュラーを入れて回してどうなるかやってみて」)
# 使い方: python3 -I realm_irreg_test.py <世界フォルダ> [回数=20] [年=300]  出力: <世界>/realm/irreg.json
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import realm_proto as P
w = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 20; Y = int(sys.argv[3]) if len(sys.argv) > 3 else 300
D, R = P.prep(w); t0 = time.time()
kinds = ['大魔導士', '巨大龍', '魔導兵器', '浮遊島']; st = {k: dict(生まれた=0, 持ち主が付いた=0, 増えた=[], 大きさ前=[]) for k in kinds}
top_has, stories = 0, []
for s in range(N):
    S = P.run(R, 7000 + s, Y, ()); nat = S['nat']
    # 国ごとの大きさの年ごとの記録が無いので、出来事の記録(取った時の大きさ)と最後の大きさで見る
    sz_end = np.bincount(S['own'], minlength=len(nat))
    for e in S['ents']:
        st[e['kind']]['生まれた'] += 1
        got = [l for l in e['log'] if l[1] in ('仕える', '従える', '奪う', '得る', '生まれる') and len(l) >= 4]
        if got:
            st[e['kind']]['持ち主が付いた'] += 1
    peak = max(nat, key=lambda x: x['peak'])
    pk_name = peak['name']
    if any(any(len(l) >= 4 and l[2] == pk_name for l in e['log']) for e in S['ents']): top_has += 1
    if s < 3:
        stories.append(dict(回=s, いちばん大きくなった国=dict(名前=pk_name, 頂点の領邦=peak['peak'], 頂点の年=peak['peak_y']),
                            イレギュラー=[dict(名前=e['name'], 記録=e['log'][:8]) for e in S['ents']]))
out = dict(回=N, 年=Y, 秒=round(time.time() - t0, 1), 種類ごと={k: dict(生まれた=v['生まれた'], 持ち主が付いた=v['持ち主が付いた']) for k, v in st.items()},
           いちばん大きくなった国がイレギュラーを持っていた回=top_has, 例=stories)
os.makedirs(os.path.join(w, 'realm'), exist_ok=True)
json.dump(out, open(os.path.join(w, 'realm', 'irreg.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps({k: out[k] for k in ('回', '秒', '種類ごと', 'いちばん大きくなった国がイレギュラーを持っていた回')}, ensure_ascii=False))
for st_ in stories[:2]:
    print(st_['いちばん大きくなった国']); [print('  ', i['名前'], i['記録'][:5]) for i in st_['イレギュラー'][:8]]
