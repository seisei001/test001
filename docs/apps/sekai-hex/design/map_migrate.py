#!/usr/bin/env python3
"""仕事の地図への載せ替え(1回限り・2026-12-09)。

ユーザー決定(12-09): 木の軸=目的の分解/唯一の正=ハブ(items.json)/最上位5枝/過去の棚=ファイルを動かさず索引。
やること: 根と5枝と、これまで項目が無かった枝(交通網・経済・人口動態・国と戦争・人物など)を足し、
今・これからの項目を新しい親へ付け替える。過去の項目は触らない(辞書として残す)。
新しい持ち物の枠(goal/decided/next/open)を追加する。確定事項の中身は次の工程で移す。
"""
import json, sys, pathlib

P = pathlib.Path(__file__).resolve().parents[2] / 'fantasy-war' / 'items.json'
d = json.load(open(P, encoding='utf-8'))
items = d['items']
ids = {i['id'] for i in items}
if 'r-root' in ids:
    sys.exit('すでに載せ替え済み(r-root がある)。何もしません')

def node(id, t, parent, layer, goal, now, st=None, ph=None, nxt='', decided=None, open_=None):
    n = {'id': id, 't': t, 'layer': layer, 'now': now, 'log': [], 'links': [],
         'goal': goal, 'decided': decided or [], 'next': nxt, 'open': open_ or []}
    if parent: n['parent'] = parent
    if st: n['st'] = st
    if ph: n['ph'] = ph
    return n

D = '12-09'
new = [
 node('r-root', 'ファンタジー世界戦争', None, 'common',
      '物語を自動で作って見せる「見せるシミュレーター」。主題=百人隊長から成り上がれるか。完成条件=見る価値(芸術性)があるとユーザーが認める。',
      'ハブの根。全部の仕事はこの木のどこかにぶら下がる。', st='now'),
 node('b-make', '世界をつくる', 'r-root', 'world',
      '世界地図(地形・気候と水・魔力と地脈・経済の素)を、一本のアプリ(make_world.py)で毎回ゼロから生成する。地図データはシミュレーターが読む完全なデータ。',
      '生成の枝。世界地図の作成(詳細設計)と、足りないデータの検証がここ。', st='now'),
 node('b-run', '世界を動かす', 'r-root', 'world',
      '世界の出来事を計算するシミュレーター群(気候・交通網・経済・人口動態・国と戦争)。生成(一度だけ)と実行(毎ターン=1か月)を分ける。',
      '気候シミュレーターは進行中。交通網・経済・人口動態・国と戦争は、試験台はあるがハブの項目が無かった。', st='now'),
 node('b-story', '人と物語', 'r-root', 'common',
      '群像劇(君主・将軍・大臣・百人隊長)。主人公は百人隊長から成り上がる。結果は「なぜそうなったか」をパラメータの寄与で説明できる。',
      '人物・階級・亜人・昇進の枝。まだ項目が無い。'),
 node('b-show', '世界を見せる', 'r-root', 'world',
      '六つの層(世界/地方/戦域/戦場/俯瞰/兵の視点)で、絵を最優先に見せる。見る価値(芸術性)が完成条件。',
      '世界地図の3D表示と飾り、航宙図、街と商店、ポリゴン部品がここ。', st='now'),
 node('b-ops', '仕事の進め方', 'r-root', 'common',
      '概念→仕様の詰め→仕様の完成→詳細設計→詳細の実装→試験のループで、ハブを仕事の地図として運用する。',
      'ハブの運用と作業規則の枝。', st='now'),
 # 世界をつくる
 node('n-worldgen', '世界地図の生成(一本のアプリ make_world.py)', 'b-make', 'world',
      '地形→気候と水→魔力と地脈→経済の素→絵、を毎回ゼロから一本で作る。',
      '実装済みの段と、詳細設計中の項目(魔力だまり・地脈・森・極・足りないデータの検証)をここにまとめた。', st='now'),
 # 世界を動かす(これまで項目が無かった枝)
 node('n-traffic', '交通網', 'b-run', 'world',
      'どの土地がどう連結するかのシミュレーター。道・橋・港・運河・移動手段ごとの通行コスト。全体の要。',
      'まだ着手していない。実装の順番は未決(移動手段の表→交通網→人口動態、または経済→人口動態→交通網)。'),
 node('n-econ', '経済', 'b-run', 'world',
      '食糧の収支(主役)・産業・交易。放置なら定常状態。交通網と相互に関連する。',
      '経済の素(食べ物・水運・要所)は世界の生成の段6に実装済み。収支・産業・交易のシミュレーターは未着手。'),
 node('n-popdyn', '人口動態', 'b-run', 'world',
      '人口の核と、イベント(戦争・飢饉・疫病・災害・移住・魔物)による増減。ファンタジー制約は決め打ち設定。',
      '試験台 pop_test.py で検証中(人口は養える数の約9割で横ばい)。ハブの項目が無かった。'),
 node('n-nation', '国と戦争', 'b-run', 'world',
      '国は簡易計算で興亡し、見える所(主人公・見ている部隊や国)だけ詳しく見せる。国はシミュレーターが作る。',
      '試験台 war_test.py / rise_fall_test.py、国の原型 nations_proto.py。形は「ひとまず良し」(12-09)。ハブの項目が無かった。'),
 # 人と物語
 node('n-person', '人物・階級・亜人・昇進', 'b-story', 'common',
      '君主・将軍・大臣・百人隊長の人物と階級、亜人、昇進の仕組み。',
      'まだ項目が無かった。能力値(パラメータ)は別に設定する(11-28)。'),
 # 世界を見せる
 node('n-lowlayers', '地方〜兵の層の見せ方', 'b-show', 'common',
      '地方・戦域・戦場・隊・兵の層の見せ方。',
      '今回は着手しない(世界の層を先に)。過去の試作は辞書として残してある。'),
 # 仕事の進め方
 node('n-mapwork', '仕事の地図への作り替え(ラグ方式をやめる)', 'b-ops', 'common',
      'ハブを仕事の地図にし、ラグ(Projectsのカード)方式をやめる。決定の正はハブ(items.json)だけにする。',
      f'{D} ユーザー指示で開始。仕様案(A〜G)承認済み。いまは骨組みの載せ替え→確定事項の移行→過去の棚・入口→規則と検査の更新→試験の順。',
      st='now', ph=5,
      nxt='確定事項を STATE.md・ラグから各ノードへ移す(食い違いはユーザーに質問)',
      decided=[
        f'[{D} ユーザー] ラグ方式はやめて、作業場が仕事の地図になるように構成し直す',
        f'[{D} ユーザー] 木の軸=目的の分解(層は札として付ける)',
        f'[{D} ユーザー] 決定の唯一の正=ハブ(管理表)。STATE.md・ラグ・OVERVIEWは過去の辞書へ(消さない)',
        f'[{D} ユーザー] Projectsには入口1枚だけ置く。ラグのカードは過去の棚へ(消さない)',
        f'[{D} ユーザー] 最上位の枝=世界をつくる/世界を動かす/人と物語/世界を見せる/仕事の進め方',
        f'[{D} ユーザー] 過去の棚=ファイルは動かさず索引だけ。仕様案(A〜G)を承認し実装へ',
      ],
      open_=['確定事項の移行で見つかるハブとラグの食い違いは、ユーザーに質問してから直す']),
]

# 付け替え(派生の名付けを持つ物は親ごと動かす。子の連携は保つ)
REPARENT = {
  'g-unified': 'b-show', 'm-machi': 'b-show', 'g-polymethod': 'b-show', 'n-symbol': 'n-lowlayers',
  'm-climsim': 'b-run', 'f-ops': 'b-ops',
  'f-verify': 'n-worldgen', 'f-mana2': 'n-worldgen', 'f-forest-sp': 'n-worldgen', 'f-pole': 'n-worldgen', 'w-detail': 'n-worldgen',
}
byid = {i['id']: i for i in items}
moved = []
for k, p in REPARENT.items():
    if k not in byid: sys.exit('項目が無い: ' + k)
    moved.append((k, byid[k].get('parent'), p))
    byid[k]['parent'] = p
# 既存の今・これからの項目にも、新しい持ち物の枠を足す(中身は次の工程)
for i in items:
    if i.get('st') != 'past':
        i.setdefault('goal', ''); i.setdefault('decided', []); i.setdefault('next', ''); i.setdefault('open', [])
d['items'] = new + items
d['map'] = {'root': 'r-root', 'since': '2026-12-09',
            'note': '仕事の地図。木の軸=目的の分解。決定の正はここだけ。st: now=今 / 無し=これから / past=過去の棚。層(layer)は札。'}
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('追加', len(new), '付け替え', len(moved))
for m in moved: print(' ', m[0], ':', m[1], '→', m[2])

# 検査: 過去でない全ノードが根に着くか
byid = {i['id']: i for i in d['items']}
orph = []
for i in d['items']:
    if i.get('st') == 'past': continue
    x, seen = i, 0
    while x.get('parent') and seen < 20:
        x = byid.get(x['parent'], {'parent': None, 'id': '?' + x['parent']}); seen += 1
    if x['id'] != 'r-root': orph.append((i['id'], x['id']))
print('孤立(根に着かない過去でないノード):', orph or 'なし')
