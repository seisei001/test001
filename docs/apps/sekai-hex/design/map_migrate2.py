#!/usr/bin/env python3
"""仕事の地図: 確定事項の移行(1回限り・2026-12-09)。

ラグのカード(design/rag/*.md)の「今の確定」から、ユーザーの決定・指示だけを各ノードの decided へ移す。
- 移す: 先頭が [確 / 【確定 / [訂正・確定 / [確・実装 / [指示(ユーザー) の行。続きの行のうち Claudeの記録([実装 [検証 [読み など)は除く
- 「確定ではない」「確定は外」を含む行は移さない(ユーザーが確定を外した物)
- 印なしの行は、今の確定の位置にあったので移すが、先頭に「(印なし)」を付けて区別する
- 案・試作・実測・評価・調査・採用中・置換などは移さない(カードに残る。ref で参照)
- 「これから」の [未決 の行は open へ
元のカードは動かさない(過去の棚)。作業規則・ラグ運用 と 現在地・未決 は移さない(下記)。
"""
import json, re, sys, pathlib, collections

ROOT = pathlib.Path(__file__).resolve().parents[2]
P = ROOT / 'fantasy-war' / 'items.json'
RAG = pathlib.Path(__file__).resolve().parent / 'rag'
DRY = '--dry' in sys.argv

d = json.load(open(P, encoding='utf-8'))
items = d['items']
byid = {i['id']: i for i in items}
if 'n-mana' in byid:
    sys.exit('すでに移行済み(n-mana がある)')

def node(id, t, parent, layer, goal, now, st=None):
    n = {'id': id, 't': t, 'layer': layer, 'now': now, 'log': [], 'links': [], 'goal': goal,
         'decided': [], 'next': '', 'open': [], 'parent': parent}
    if st: n['st'] = st
    return n

NEWN = [
 node('n-magic', '魔法・異世界の定義', 'b-make', 'world',
      '異世界を決める柱=魔法の在り方と異種族の在り方。リアリティの方向=絵本寄り。',
      '「異世界とは何か」の言葉での定義(項目⓪)は未決(協議中)。'),
 node('n-mana', '魔力・四元素・地脈', 'b-make', 'world',
      '魔力の場(四元素)・魔力だまり(魔物の巣)・地脈(龍脈)の生成と効き方。', '実装済み(mana_vein2.py)。見せ方は未。', st='now'),
 node('n-mapowner', '地図データ(採用と持ち主)', 'b-make', 'world',
      '地図データの持ち主と範囲。地図が持つのは「その場が何か」の簡単なデータで、細部は持ち主のシミュレーターが持つ。', '採用の記録は12-07の自前生成への変更より古い。食い違いは確定事項の移行後に確認する。'),
 node('n-monster', '魔物・スタンピード', 'm-climsim', 'world',
      '魔物の巣・スタンピード・征服・大都会。スタンピードは魔力量+ガウス揺らぎの簡易計算で、気候シミュレーターの範疇。', '簡易計算を magic_dyn.py に実装済み(数字は仮)。'),
 node('n-wind', '気流', 'm-climsim', 'world',
      '風(気流)の土台=基本値+季節の波+ガウス揺らぎ。雨・浮島・航宙図で共有する1つの基本値。', '土台は確定(12-03)。山による風の変化の検討が途中。'),
 node('n-island', '浮島', 'k0', 'world',
      '物の持つ斥力で浮く島。動きは気流による。世界地図と航宙図の両方に出す。', '性質は確定(11-22)。数値は初期値の試作。'),
]
NEW_IDS = {n['id'] for n in NEWN}
d['items'] = NEWN + items
items = d['items']; byid = {i['id']: i for i in items}
byid['f-mana2']['parent'] = 'n-mana'   # 魔力だまり・地脈の作り込みは n-mana の中

GOAL = {  # 既存ノードの目的の1行(題の言い換え。決定ではない)
 'g-unified': '世界地図と航宙図を統合した地図(統合世界地図)。形(上下か分けるか・同じ座標)は未決。',
 'g-final': '世界地図(球体展開)を、回して見る3Dで見せる。絵→ローポリ→UVの順。芸術性を高める。',
 'f-verify': '世界地図・航宙図・シミュレーターが読む項目が世界データにあるかの検証表を作る。',
 'f-pair': '世界地図と航宙図をセットで3D表記し、浮島を世界地図に出す。',
 'f-style': '海岸線・方位・縮尺棒・題と枠・地名と都市を球体の世界に当てる。',
 'f-mana2': '魔力だまり・地脈を、同じ揺らぎの場からもっと複雑に作る。',
 'f-view': '世界地図の3D表示を見て評価する。',
 'f-river': '川・湖・森・海の深さ・山の見せ方を球体の世界に当てる。',
 'f-forest-sp': '森の置き方を設計にする(群系28・強調して選ぶ)。',
 'f-pole': '極(北極・南極)の扱い。',
 'f-glow': '地脈の見せ方を決める。',
 'k0': '空の通行図(航宙図)を3Dで作り、世界地図の上にセットで表記する。',
 'f-ops': 'ハブの運用(今・これから・過去と親子の管理)。作業規則の正は fantasy-war/CLAUDE.md。',
 'w-detail': '世界地図の作成の詳細設計(部品一覧と仕様の照合から)。',
 'w-yama': '山の描き込み。',
 'g-deco': '世界地図の見せ方の飾り(地名・都市・方位・縮尺・額縁など)。',
 'm-machi': '街と商店の描き方(区域・建物5種・小物・参考絵)。',
 'g-polymethod': 'ポリゴンを部品の寄せ集めで、安く・ローポリで作る方法。',
 'g-house': '家を部品の組み合わせで多様に作る方法。',
 'm-archdb': '建築技法のデータベースを作り、部品を組む手本にする。',
 'm-hallhouse': '英国の広間型の家を部品で組む試作。',
 'm-climsim': '気候を作り土地の種類を類推する。水の発生・災害・魔力と地脈の動的変更を管理する。',
 'n-symbol': '部品を記号で持ち、映す時だけ描く構成の確認(あとで考える)。',
 'n-worldgen': '地形→気候と水→魔力と地脈→経済の素→絵を、毎回ゼロから一本で作る。',
}
for k, g in GOAL.items():
    if k in byid and not byid[k].get('goal'): byid[k]['goal'] = g

# カード → ノード
CARD = {
 '目的・製品の姿': 'r-root', '世界地図の作り方': 'b-make', 'シミュレーターの役割分担': 'b-run',
 '六つの層': 'b-show', '見せ方・3D表示': 'b-show',
 '世界生成の基準・手順': 'n-worldgen', '地図データの採用': 'n-mapowner', '地図データの持ち主': 'n-mapowner',
 '極の扱い': 'f-pole', '森・植生・特殊地形': 'f-forest-sp', 'ローポリ・UV・山': 'w-yama',
 '絵の描き方': 'g-final', '川・湖と水の持ち主': 'f-river', 'ファンタジー地図に足す要素': 'g-deco',
 '航宙図・禁域': 'k0', '浮島': 'n-island', '気流': 'n-wind', '気候シミュレーターの検討': 'm-climsim',
 '魔物・スタンピード': 'n-monster', '魔力・四元素・地脈': 'n-mana', '魔法・異世界の定義': 'n-magic',
 '食糧・経済の素': 'n-econ', '人口動態シミュレーターの検討': 'n-popdyn',
 '国の興亡の簡易計算': 'n-nation', '国・亜人': 'n-nation', '人物・階級': 'n-person',
 '交通網・天候の概要設計': 'n-traffic', '街と商店の描き方': 'm-machi',
 'ポリゴンの作成手法': 'g-polymethod', '世界の中世建築の決まり': 'm-archdb',
 '作業規則・ラグ運用': 'f-ops', '現在地・未決': None,
}
SKIP_DECIDED = {'作業規則・ラグ運用', '現在地・未決'}   # 規則の正は CLAUDE.md。現在地は地図そのものに置き換わる
CLAUDE_CONT = re.compile(r'^\s*\[(実装|検証|読み|Claude|案|調査|試作|実測|測定|評価)')
DECIDED_HEAD = re.compile(r'^- (\[確|【確定|\[訂正・確定|\[確・実装)')
NOT_DECIDED = re.compile(r'確定ではない|確定は外|確定を外')
INSTR_HEAD = re.compile(r'^- (\[指示[^\]]*ユーザー|【(指示|方針)[^】]*ユーザー)')
BRACKET_HEAD = re.compile(r'^- (\[[^\]]*\]|【[^】]*】)')   # 印のある行(上に当たらなければ案・試作・保留などで、移さない)

def sections(text):
    out = {}
    for s in re.split(r'^## ', text, flags=re.M)[1:]:
        name, _, body = s.partition('\n')
        out[name.strip()] = body
    return out

def bullets(body):
    """トップレベルの '- ' ごとに、続きの行も含めて返す"""
    res, cur = [], None
    for ln in body.split('\n'):
        if ln.startswith('- '):
            if cur is not None: res.append(cur)
            cur = [ln]
        elif cur is not None and ln.strip():
            cur.append(ln)
    if cur is not None: res.append(cur)
    return res

def clean(lines):
    keep = [lines[0]] + [x for x in lines[1:] if not CLAUDE_CONT.match(x)]
    t = '\n'.join(k.rstrip() for k in keep)
    return t[2:] if t.startswith('- ') else t

stats = collections.OrderedDict()
report = []
for card, nid in CARD.items():
    f = RAG / (card + '.md')
    if not f.exists(): report.append('カード無し: ' + card); continue
    if nid is None or card in SKIP_DECIDED:
        report.append(f'移さない: {card}')
        continue
    secs = sections(f.read_text(encoding='utf-8'))
    kk = next((v for k, v in secs.items() if k.startswith('今の確定')), '')
    n = byid.get(nid)
    if n is None: report.append(f'ノード無し: {nid}({card})'); continue
    ref = n.setdefault('ref', [])
    rp = f'sekai-hex/design/rag/{card}.md'
    if rp not in ref: ref.append(rp)
    multi = sum(1 for c, x in CARD.items() if x == nid) > 1
    dec = skipped = untagged = 0
    for b in bullets(kk):
        head = b[0]
        txt = clean(b)
        if txt.strip() in ('(なし)',) or txt.startswith('(なし'): continue
        if DECIDED_HEAD.match(head) or INSTR_HEAD.match(head):
            if NOT_DECIDED.search(head):
                skipped += 1; continue
            e = ('〔' + card + '〕 ' if multi else '') + txt
            if e not in n['decided']: n['decided'].append(e); dec += 1
        elif BRACKET_HEAD.match(head):
            skipped += 1                      # 案・試作・試験・保留・評価・採用中・置換 など。カードに残す
        else:
            e = ('〔' + card + '〕 ' if multi else '') + '(印なし) ' + txt
            if e not in n['decided']: n['decided'].append(e); untagged += 1
    op = 0
    kr = secs.get('これから', '')
    for b in bullets(kr):
        if re.match(r'^- \[未決', b[0]) or b[0].startswith('- 未決'):
            t = clean(b)
            if len(t) > 500: t = t[:500] + '…(続きはカード)'
            e = ('〔' + card + '〕 ' if multi else '') + t
            if e not in n['open']: n['open'].append(e); op += 1
    stats[card] = (nid, dec, untagged, skipped, op)

# 重複する決定の整理: 同じ文が複数のノードにあれば、いちばん深いノードにだけ残し、他は参照にする
def depth(n):
    k = 0
    while n.get('parent') and k < 20:
        n = byid.get(n['parent'], {}); k += 1
    return k
def norm(e): return re.sub(r'^〔[^〕]*〕 ', '', e).strip()
where = collections.defaultdict(list)
for i in items:
    for e in i.get('decided', []): where[norm(e)].append(i['id'])
dup = 0
for txt, ids_ in where.items():
    if len(set(ids_)) < 2: continue
    keep = max(set(ids_), key=lambda x: (depth(byid[x]), x == ids_[0]))
    for i in set(ids_):
        if i == keep: continue
        ds = byid[i]['decided']
        for k, e in enumerate(ds):
            if norm(e) == txt:
                ds[k] = f'→ 同じ決定は「{byid[keep]["t"]}」({keep})にあります: ' + norm(e)[:60].replace('\n', ' ') + '…'
                dup += 1
print('重複を参照に置き換えた件数:', dup)

# 作業規則: 正は CLAUDE.md(複写しない)。ラグの規則は 12-09 の決定で置換
ops = byid['f-ops']
ops['decided'] = ['作業規則の正は docs/apps/fantasy-war/CLAUDE.md。ここには複写しない(重複は食い違いの元)。',
                  '[12-09 置換] ラグ(Projectsのカード)に関する旧規則(11-24)は、12-09 の「ラグ方式をやめる」決定で置き換わった。原文=カード「作業規則・ラグ運用」(過去の棚)。']
ops.setdefault('ref', []).extend(['fantasy-war/CLAUDE.md', 'sekai-hex/design/rag/作業規則・ラグ運用.md'])

print(f'{"カード":22} {"ノード":12} 確定 印なし 除外 未決')
tot = [0, 0, 0, 0]
for c, (nid, a, b, s, o) in stats.items():
    print(f'{c:22} {nid:12} {a:4} {b:4} {s:4} {o:4}'); tot = [tot[0]+a, tot[1]+b, tot[2]+s, tot[3]+o]
print('合計', tot)
for r in report: print(r)
size = sum(len(json.dumps(i, ensure_ascii=False)) for i in items if i.get('st') != 'past')
print('過去でないノードの総文字数:', size)
if DRY: sys.exit('(--dry: 書き込まない)')
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('書き込み済み')
