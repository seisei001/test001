#!/usr/bin/env python3
"""家・城・街の部品の棚卸し(台帳を作り、受け渡しの約束に足りない所を数える)。

使い方(リポジトリの根から): python3 -I docs/apps/fantasy-war/parts_inventory.py
  --write  台帳 docs/apps/fantasy-war/parts_registry.json を書き直す(手で書かない)
  --json   結果を JSON で出す

読むだけで、部品のコードは変えない。コードの書き方(行の形)が変わったら、この読み取りも直す。
統合仕様: docs/apps/fantasy-war/parts_spec.html (12-12 案)
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(HERE, *a)
read = lambda f: open(P(f), encoding='utf-8').read()

def grid_parts():
    s = read('house_lib.js')
    seg = s[s.index('const KITDEF'):s.index('const TYPES')]
    out = []
    for line in seg.split('\n'):
        m = re.match(r"^ \['([a-z0-9_@]+)','([^']*)','([^']*)'", line)
        if m:
            out.append({'id': m[1], 'name': m[2], 'role': m[3], 'family': 'grid'})
    tags = re.findall(r"^ \['([a-z0-9_@]+)'.*?,'(hh|new|new2|only)'\]\s*,?\s*$", seg, re.M)
    tag = dict(tags)
    for p in out:
        p['batch'] = tag.get(p['id'], 'kit')
    types = re.findall(r"\['([A-Z]+)','([^']+)'\]", s[s.index('const TYPES'):s.index('const TN')])
    regs = re.findall(r"^ ([a-z]+):\{n:'([^']+)'", s, re.M)
    return out, types, regs

SIZE = r"\{w:([\d.]+),d:([\d.]+),h:([\d.]+)\}"

def whole_parts(fname, family):
    s = read(fname)
    seg = s[s.index('const ROWS'):]
    heads = re.findall(r"^ \['([a-z0-9_]+)','([^']*)','([^']*)',", seg, re.M)
    tails = re.findall(r"\},'([a-z]+)'," + SIZE + r"(?:,'([a-z]+)')?\]", seg)
    if len(heads) != len(tails):
        raise SystemExit(f'{fname}: 行の頭 {len(heads)} と終わり {len(tails)} の数が合わない(行の形が変わった)')
    out = []
    for (i, n, r), (k, w, d, h, c) in zip(heads, tails):
        out.append({'id': i, 'name': n, 'role': r, 'family': family, 'kind': k,
                    'size': {'w': float(w), 'd': float(d), 'h': float(h)}, 'culture': c or None})
    return out

def tech_parts():
    rep = {}
    for f in ['fantasy_tech.js', 'fantasy_tech2.js', 'fantasy_tech3.js']:
        s = read(f)
        seg = s[s.index('const NEW'):]
        for i, n, r, w, d, h in re.findall(r"(f_[a-z]+):\['([^']*)','([^']*)',[a-zA-Z0-9_]+," + SIZE + r"\]", seg):
            rep[i] = {'file': f, 'name': n, 'role': r, 'size': {'w': float(w), 'd': float(d), 'h': float(h)}}
    return rep

def castle():
    st = read('castle_style.js')
    cul = re.findall(r"^ ([a-z]+):\{name:'([^']+)'", st, re.M)
    mods = re.findall(r"([a-z]+):'([^']+)'", st[st.index('export const MODS'):])
    g = read('castle_gen2.js')
    seg = g[g.index('export const TYPES'):g.index('export const REAL')]
    types = []
    for m in re.finditer(r"([a-z0-9]+):R\(\{(.*?)\}\)", seg):
        body = m[2]
        nm = re.search(r"name:'([^']+)'", body)
        grp = 'fantasy' if "group:'fantasy'" in body else 'real'
        c = re.search(r"culture:'([a-z]+)'", body)
        town = re.search(r"town:'([^']+)'", body)
        types.append({'id': m[1], 'name': nm[1] if nm else '(第1段の型)', 'group': grp,
                      'culture': c[1] if c else 'eu', 'town': town[1] if town else '(第1段の型)'})
    return cul, mods, types

def textures():
    d = P('assets', 'castle', 'tex')
    tex = sorted(f[len('castle_'):-4] for f in os.listdir(d) if f.startswith('castle_') and f.endswith('.jpg'))
    used = set(re.findall(r"'([a-z_]+)'", read('castle_style.js')))
    used |= set(re.findall(r"tex\('([a-z_]+)'\)", read('castle_lib.js')))
    used |= set(re.findall(r"T2\('([a-z_]+)'\)", read('castle_view3d2.js')))
    for f in ['house_lib.js', 'town_parts.js', 'castle_town.html']:
        used |= set(re.findall(r"castle_([a-z_]+)\.jpg", read(f)))
    return tex, [t for t in tex if t not in used]

def cult_houses():
    s = read('town_parts.js')
    m = re.search(r"export const CULT_HOUSES=\{(.*?)\};", s)
    return {k: re.findall(r"'([a-z0-9_]+)'", v) for k, v in re.findall(r"([a-z]+):\[([^\]]*)\]", m[1])}

def common(tex, ckeys, hkeys, fids, regs):
    s = read('parts_common.js')
    mt = re.findall(r"^ ([a-z_]+):\{n:'[^']*',tex:(null|'([a-z_]+)')", s, re.M)
    seg = s[s.index('export const CULTURES'):]
    cu = re.findall(r"^ ([a-z]+):\{n:'[^']*',castle:(null|'[a-z]+'),regions:\[([^\]]*)\],houses:(null|'[a-z]+'),fantasy:\[([^\]]*)\]", seg, re.M)
    keys = {c[0] for c in cu}
    used_f = set()
    for c in cu:
        used_f |= set(re.findall(r"'([a-z_]+)'", c[4]))
    free = set(re.findall(r"'(f_[a-z]+)'", s[s.index('FANTASY_FREE'):]))
    reg_used = set()
    for c in cu:
        reg_used |= set(re.findall(r"'([a-z_]+)'", c[2]))
    return {'materials': len(mt), 'materials_without_texture': [m[0] for m in mt if m[1] == 'null'],
            'materials_bad_texture': [m[0] for m in mt if m[2] and m[2] not in tex],
            'cultures': len(cu), 'castle_cultures_missing': sorted(ckeys - keys), 'house_cultures_missing': sorted(hkeys - keys),
            'fantasy_unlinked': sorted(set(fids) - used_f - free), 'regions_unlinked': sorted(set(regs) - reg_used),
            'unknown_fantasy': sorted((used_f | free) - set(fids))}

def main():
    grid, htypes, regs = grid_parts()
    town = whole_parts('town_parts.js', 'town')
    fant = whole_parts('fantasy_parts.js', 'fantasy')
    tech = tech_parts()
    for p in fant:
        if p['id'] in tech:
            t = tech[p['id']]
            p.update({'name': t['name'], 'role': t['role'], 'size': t['size'], 'remade_by': t['file']})
    cul, mods, ctypes = castle()
    tex, unused = textures()
    ch = cult_houses()
    allp = grid + town + fant
    ids = [p['id'] for p in allp]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    ckeys = {k for k, _ in cul}
    hkeys = set(ch)
    has_model = lambda p: '手本' in p.get('role', '')
    whole = town + fant
    cm = common(tex, ckeys, hkeys, [p['id'] for p in fant], [r[0] for r in regs])
    rep = {
        'counts': {'grid_parts': len(grid), 'town_parts': len(town), 'fantasy_parts': len(fant),
                   'all_parts': len(allp), 'house_types': len(htypes), 'house_regions': len(regs),
                   'castle_types': len(ctypes), 'castle_real': sum(t['group'] == 'real' for t in ctypes),
                   'castle_fantasy': sum(t['group'] == 'fantasy' for t in ctypes),
                   'castle_cultures': len(cul), 'castle_mods': len(mods), 'textures': len(tex),
                   'arch_db_entries': len(json.load(open(P('arch_db.json'), encoding='utf-8'))['entries'])},
        'checks': {
            'duplicate_ids': dup,
            'whole_parts_with_model_in_role': sum(has_model(p) for p in whole),
            'whole_parts_without_model': [p['id'] for p in whole if not has_model(p)],
            'town_houses_without_culture': [p['id'] for p in town if p['kind'] == 'cult' and not p['culture']],
            'cultures_castle_only': sorted(ckeys - hkeys),
            'cultures_house_only': sorted(hkeys - ckeys),
            'cultures_both': sorted(ckeys & hkeys),
            'unused_textures': unused,
            'grid_parts_have_size': False,
            'light_form_declared': 0,
        },
        'common': cm,
        'house_types': htypes, 'house_regions': regs,
        'castle_cultures': cul, 'castle_mods': mods, 'castle_types': ctypes,
        'culture_houses': ch, 'textures': tex, 'parts': allp,
    }
    if '--write' in sys.argv:
        with open(P('parts_registry.json'), 'w', encoding='utf-8') as f:
            json.dump(rep, f, ensure_ascii=False, indent=1)
    if '--json' in sys.argv:
        print(json.dumps(rep, ensure_ascii=False, indent=1)); return
    c, k = rep['counts'], rep['checks']
    print('== 部品の数 ==')
    print(f"格子の部品(house_lib.js) {c['grid_parts']} / 丸ごとの建物: 街(town_parts.js) {c['town_parts']}・異世界(fantasy_*.js) {c['fantasy_parts']} / 合計 {c['all_parts']}")
    print(f"家の型 {c['house_types']}・家の地域 {c['house_regions']} / 城の型 {c['castle_types']}(実在 {c['castle_real']}・異世界 {c['castle_fantasy']})・城の文化 {c['castle_cultures']}・柱 {c['castle_mods']} / 素材絵 {c['textures']} / 建築技法DB {c['arch_db_entries']}件")
    print('== 約束に足りない所 ==')
    print('同じ id:', k['duplicate_ids'] or 'なし')
    print(f"丸ごとの建物で手本が役割に書いてある: {k['whole_parts_with_model_in_role']} / {len(whole)}")
    print('城だけにある文化:', k['cultures_castle_only'])
    print('家だけにある文化:', k['cultures_house_only'])
    print('両方にある文化:', k['cultures_both'])
    print('使っていない素材絵:', k['unused_textures'] or 'なし')
    print('共通の表(parts_common.js):', json.dumps(cm, ensure_ascii=False))
    print('格子の部品の大きさの記載: なし(1マスの寸法で決まる) / 軽い形を宣言した部品: 0')

if __name__ == '__main__':
    main()
