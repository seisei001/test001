#!/usr/bin/env python3
"""Projects に置く「現在地と木」1枚(hub/現在地と木.md)を items.json から自動生成する。手で書かない。
使い方: python3 -I make_entry.py > /tmp/現在地と木.md  → Projects へ project_write(path=hub/現在地と木.md)
中身: 現在地(進行中の枝と次の一手)+ 木の要約 + 読み方。決定の本文は載せない(正は公開ハブ)。"""
import json, pathlib, datetime
P = pathlib.Path(__file__).resolve().parents[2] / 'fantasy-war' / 'items.json'
d = json.load(open(P, encoding='utf-8'))
by = {i['id']: i for i in d['items']}
live = lambda i: i.get('st') != 'past'
kids = lambda i: [x for x in d['items'] if x.get('parent') == i['id'] and live(x)]
def chain(i):
    a = []
    while i: a.insert(0, i); i = by.get(i.get('parent'))
    return a
root = by[d['map']['root']]
out = [f'# {root["t"]} 現在地と木(自動生成・手で直さない)', '',
       '正は公開ハブ https://seisei001.github.io/test001/apps/fantasy-war/ の各ノード。ここは道案内だけ。',
       '作業の前に「いまの位置」の親の連なりを読み、該当ノードの 目的・決定・未決 をハブで確かめる。未決・案を決定として扱わない。', '',
       '## いまの位置(進行中)']
for i in d['items']:
    if live(i) and i.get('st') == 'now' and not any(k.get('st') == 'now' for k in kids(i)):
        out.append(f'- {" › ".join(x["t"] for x in chain(i)[1:])} [{i["id"]}]' + (f' 次の一手: {i["next"]}' if i.get('next') else ''))
out += ['', '## 木(目的の分解)']
def walk(i, dep):
    s = {'now': '今'}.get(i.get('st'), 'これから')
    out.append('  ' * dep + f'- {i["t"]} [{i["id"]}] {s}' + (f' 決定{len(i.get("decided", []))}件' if i.get('decided') else '') + (f' 未決{len(i["open"])}件' if i.get('open') else ''))
    for k in kids(i): walk(k, dep + 1)
for k in kids(root): walk(k, 0)
out += ['', f'生成: {datetime.date.today()}(items.json から)']
print('\n'.join(out))
