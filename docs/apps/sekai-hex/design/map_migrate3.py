#!/usr/bin/env python3
"""仕事の地図: 古い「いま」の扱いと、食い違いの表示(1回限り・2026-12-09)。

- 旧管理表の「いま」(now)は 11-24〜27 のまま更新されていない物が多い。消さずに「旧記録」と印を付け、
  決定(decided)と参照カード(ref)を優先すると分かるようにする。
- 世界地図の生成(n-worldgen)の「いま」は、更新の新しい「現在地・未決」(12-09)から写す。
- ハブとカード・CLAUDE.md の食い違いは、黙って直さず open に出して、ユーザーに質問する(規則)。
"""
import json, re, sys, pathlib

HERE = pathlib.Path(__file__).resolve().parent
P = HERE.parents[1] / 'fantasy-war' / 'items.json'
d = json.load(open(P, encoding='utf-8'))
by = {i['id']: i for i in d['items']}
MARK = '【旧記録(〜11-27)。いまの状態は決定と参照カードを優先】 '
LEGACY = ['f-verify', 'f-pair', 'f-style', 'f-mana2', 'g-final', 'f-view', 'f-river', 'f-forest-sp', 'f-pole', 'f-glow',
          'k0', 'w-detail', 'w-yama', 'g-deco', 'm-machi', 'g-polymethod', 'g-house', 'm-archdb', 'm-hallhouse', 'n-symbol',
          'm-climsim', 'f-ops', 'g-unified']
if by['g-final']['now'].startswith(MARK): sys.exit('すでに実行済み')
for k in LEGACY:
    if k in by and not by[k]['now'].startswith(MARK): by[k]['now'] = MARK + by[k]['now']

# 世界地図の生成の「いま」= 現在地・未決(12-09)の「今」から
card = (HERE / 'rag' / '現在地・未決.md').read_text(encoding='utf-8')
now_sec = re.split(r'^## ', card, flags=re.M)
now_sec = next(s for s in now_sec if s.startswith('今\n'))
lines = [l[2:] for l in now_sec.split('\n') if l.startswith('- [現在地 12-09]')]
if lines: by['n-worldgen']['now'] = ' '.join(lines)
by['n-worldgen'].setdefault('ref', []).append('sekai-hex/design/rag/現在地・未決.md')

# 食い違い(ユーザーに質問する物)
def conflict(nid, text):
    e = '[食い違い 12-09・要確認] ' + text
    if e not in by[nid]['open']: by[nid]['open'].append(e)

conflict('n-mapowner', '「世界地図=PWGの球体展開」(カード「地図データの採用」・11-23確定)と、12-07 の「地形はPWGをやめ自前の terra_gen.py」(CLAUDE.md・ユーザー「最初から作ってみよう」)。後者が新しい。')
conflict('g-final', '旧記録は「世界地図=PWGの球体を平たく展開したデータ」。12-07 に地形は自前生成へ変更(CLAUDE.md)。')
conflict('f-pole', '旧記録は「北緯78〜84度で陸を海へ沈めた・66度より極側は国を置かない」。11-24 23:17 のユーザー決定は「沈める処理は不要・両極は雪や氷の表現(絵)だけ」(カード「極の扱い」)。')
conflict('f-style', '旧記録は「縮尺棒=周長8192km基準」。12-06 のユーザー訂正は「星の大きさ=地球と同じ(周長40075km)」(カード「世界生成の基準・手順」)。')

json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('旧記録の印:', len(LEGACY), '/ n-worldgen.now:', by['n-worldgen']['now'][:120], '…')
print('食い違いを open に出したノード: n-mapowner, g-final, f-pole, f-style')
