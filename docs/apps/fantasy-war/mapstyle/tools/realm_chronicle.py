# 主人公の年代記(12-19 05:16〜05:18 ユーザー「設計をもっと鷹の目で見てみよう 目的は？」→ 物差しを数字から年代記へ)
# 12-19 05:25 ユーザー: ライバル・恋・戦の記録・作戦・窮地・天災を入れる
# 使い方: python3 -I realm_chronicle.py <世界のフォルダ> <本数> <年>
# 出力: <世界>/realm/chronicle.md と chronicle.json
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import realm_proto as P

COME = {'趙雲型': '自ら主を探して歩き、たどり着いた', '孔明型': '噂を聞いた主人公が訪ねて迎えた'}
TAC = {'火計': '火を放ち', '水計': '堤を切って水を流し', '伏兵': '兵を伏せて待ち受け', '夜襲': '夜陰に乗じて斬り込み', '騎馬の突撃': '騎馬で真正面から突き破り',
       '大魔法': '大魔法で戦場を焼き払い', '離間の計': '敵の諸侯に噂を流して仲を裂き', '籠城': '城に籠もって耐え抜き'}


WIN = ['勝利。', '敵を打ち破る。', '敵陣を崩して勝つ。', '大勝する。']
LOSE = ['敗北。', '押し返される。', '大敗を喫する。', '退却を強いられる。']
HIT = ['策は見事に決まる。', '敵は総崩れになる。', '敵の不意を突く。']
MISS = ['策は外れる。', '敵に読まれる。', '空振りに終わる。']


def pick_(lst, y, b):
    return lst[(y * 7 + len(b['地'])) % len(lst)]


def group_line(G, rival):
    y0, y1 = G[0][0], G[-1][0]; foe = (rival + 'の国') if G[0][1].get('宿敵') else G[0][1]['相手']
    w = sum(1 for _, b in G if b['勝ち']); l = len(G) - w; net = sum(b['取った'] for _, b in G)
    pl = max(set(b['地'] for _, b in G), key=lambda p_: sum(1 for _, b in G if b['地'] == p_))
    key = [x for x in G if x[1]['窮地'] and x[1]['勝ち']] or [x for x in G if x[1].get('作戦') and x[1]['成否'] and x[1]['勝ち']] or [G[-1]]
    ky, kb = max(key, key=lambda x: abs(x[1]['取った']))
    tags = [t for t in ('包囲網', '宿敵') if G[0][1].get(t)]
    s = '- %d〜%d年 **%sをめぐる攻防**(対 %s・%d戦%d勝%d敗%s): ' % (y0, y1, pl, foe, len(G), w, l, ('・' + '・'.join(tags)) if tags else '')
    if kb.get('作戦') and kb['成否'] and kb['勝ち']: s += '%d年、%sが%s勝負を決める。' % (ky, kb['将'], TAC[kb['作戦']] + '、')
    elif kb.get('敵の作戦'): s += '%sの将%sの策に苦しむ。' % (rival, kb['敵の将'])
    s += ('差し引き%d領邦を得る。' % net) if net > 0 else ('差し引き%d領邦を失う。' % -net) if net < 0 else '国境は動かない。'
    return s


def battle_line(y, b, rival):
    ratio = b['兵力比']; rt = '1対%.1f' % (1 / ratio) if ratio < 1 else '%.1f対1' % ratio
    tags = [t for t, k in (('窮地', '窮地'), ('包囲網', '包囲網'), ('宿敵', '宿敵')) if b.get(k)]
    head = '- %d年 **%sの戦い**(対 %s・兵力%s%s): ' % (y, b['地'], (rival + 'の国') if b.get('宿敵') else b['相手'], rt, ('・' + '・'.join(tags)) if tags else '')
    s = ''
    if b.get('作戦'):
        if b['成否'] and not b['勝ち']: s += '%sが%s、策は決まるが、多勢に無勢。' % (b['将'], TAC[b['作戦']])
        else: s += '%sが%s、' % (b['将'], TAC[b['作戦']]) + (pick_(HIT, y, b) if b['成否'] else pick_(MISS, y, b))
    if b.get('敵の作戦'):
        s += '%sの将%sも%s、' % (rival, b['敵の将'], TAC[b['敵の作戦']])
    if b['勝ち']:
        s += ('**起死回生の勝利**。' if b['窮地'] else pick_(WIN, y, b)) + ('%d領邦を得る。' % b['取った'] if b['取った'] > 0 else '敵を退ける。')
    else:
        s += pick_(LOSE, y, b) + ('%d領邦を失う。' % -b['取った'] if b['取った'] < 0 else '攻め落とせずに退く。')
        if b.get('都'): s += '都を落とされる。'
    return head + s


def pc_hit(e, lord):
    return lord in e[4]


def love_line(e, lv):
    y, kind = e[0], e[2]
    if kind == '出会う': return '- %d年: %s(%s%s)と出会う。' % (y, lv['name'], lv['kind'], ('・' + e[5]) if e[5] else '')
    if kind == '結ばれる': return '- %d年: %sと結ばれる。' % (y, lv['name'])
    if kind == '父を捨ててついて来る': return '- %d年: %sは父を捨て、主人公について来る。' % (y, lv['name'])
    if kind == '引き裂かれる': return '- %d年: %sは父のもとに残され、二人は引き裂かれる。' % (y, lv['name'])
    if kind == '悲恋': return '- %d年: **悲恋**。%sは%s。' % (y, lv['name'], e[4])
    return '- %d年: %s' % (y, kind)


def chronicle(S, Y):
    ev, CH = S['ev'], S['CHARS']; pc = CH[0]; rv = CH[1]; me = '主人公の国'; rvn = rv['name'] + 'の国'
    L = []
    rise = [e for e in ev if e[1] == '旗揚げ' and e[2] == me]
    ry = rise[0][0] if rise else Y + 1
    dead = [e for e in ev if e[1] == '名前持ちが死ぬ' and e[2] == '主人公']
    dy = dead[0][0] if dead else Y + 1
    fl = [e for e in ev if e[1] == '滅亡' and e[2] == me]
    end = min(dy, Y)
    others = {c['name'] + 'の国': c for c in CH[1:]}
    lord = rise[0][3] if rise else '仕える国'
    lv = pc['love']
    L.append('## 第1部 百人隊長の時代(0〜%d年)' % min(ry, Y))
    L.append('- 0年: 主人公は「%s」に仕える百人隊長。世は時代の波の中にある。' % lord)
    L.append('- 宿命のライバル **%s**(%s・%s)は、近くの国に仕えている。' % (rv['name'], rv['tie'], rv['trait']))
    for e in ev:
        y = e[0]
        if y > ry: break
        if e[1] == '仲間になる' and e[2] == '主人公':
            extra = '。元は無能な主君に疎まれて在野にいた' if e[8] else ''
            visit = '(三顧の礼)' if e[6] == '孔明型' and e[9] >= 3 else ''
            L.append('- %d年: %s(%sの才%.0f・%s)が仲間になる。%s%s%s。' % (y, e[3], e[4], e[7], e[5], COME[e[6]], visit, extra))
        elif e[1] == '恋': L.append(love_line(e, lv))
        elif e[1] == '汚名を着せられる' and e[3] == '主人公':
            L.append('- %d年: 仲間が5人を越え、主人公の声望が主君に並ぶ。主君は恐れ、主人公に汚名を着せて消しにかかる。主人公は仲間とともにこれを跳ね除ける。' % y)
        elif e[1] == '旗揚げ' and e[2] == rvn:
            L.append('- %d年: ライバル%sが先に旗揚げする(%d領邦)。' % (y, rv['name'], e[4]))
        elif e[1] == '天災' and pc_hit(e, lord):
            L.append('- %d年: %sが%sを襲う。' % (y, e[2], e[3]))
    if not rise:
        L.append('- 主人公は最後まで旗揚げできなかった。'); return L, dict(旗揚げ=None)
    e = rise[0]
    L.append('- %d年: **旗揚げ**。%s(%d領邦・仲間%d人)。' % (ry, '主君から国を譲られる' if e[7] == '国を譲られる' else '領邦を率いて独立する', e[4], e[5]))
    for e in ev:
        if e[1] == '味方が付く' and e[2] == me: L.append('- %d年: %sが味方に付く。' % (e[0], e[3]))
    L.append('')
    h2 = '## 第2部 群雄の時代(%d〜%d年)' % (ry, end); L.append(h2); body = []
    size = dict((a, b) for a, b in pc.get('size', []))
    peak = max(size.values()) if size else 0; py_ = min([k for k, v in size.items() if v == peak], default=ry)
    nb_w = nb_l = 0; agg = {}; bats = []
    for e in ev:
        y = e[0]
        if y <= ry or y > end: continue
        k = e[1]
        if k == '合戦':
            b = e[2]; nb_w += b['勝ち']; nb_l += not b['勝ち']; bats.append((y, b))
        elif k == '恋': body.append(love_line(e, lv))
        elif k == '婚姻の和議': body.append('- %d年: 姫の故郷%sと、婚姻による和議を結ぶ。' % (y, e[3]))
        elif k == '包囲網': body.append('- %d年: **包囲網**。急に伸びた主人公の国を恐れ、%sが手を結んで攻め寄せる。' % (y, '・'.join(e[3])))
        elif k == '大事件':
            t = e[2]
            if t == '謀反': body.append('- %d年: **謀反**。勝ち続けて驕った国で、%s(%s)が%d領邦を率いて背き、%sを名乗る。' % (y, e[3], e[4], e[5], e[6]))
            elif t == '暗殺未遂': body.append('- %d年: **暗殺未遂**。%sの王が刺客に襲われ、深手を負う。国中が浮き足立つ。' % (y, e[3]))
            elif t == '大天災': body.append('- %d年: **大天災**。%sが都の%sを襲い、民の三分の一が失われる。' % (y, e[3], e[4]))
            elif t == '宿敵の再起': body.append('- %d年: **宿敵の再起**。死んだと思われた%sが、再び兵を挙げる。' % (y, e[3]))
        elif k == '天災' and me in e[4]: body.append('- %d年: %sが%sを襲い、国が揺れる。' % (y, e[2], e[3]))
        elif k in ('宿敵', '盟友') and me in (e[2], e[3]):
            o = e[3] if e[2] == me else e[2]; c = others.get(o)
            if c is rv: body.append('- %d年: ライバル%sの国と、ついに宿敵として向き合う。' % (y, rv['name']))
            elif c: body.append('- %d年: %s%s(%s・目指すは%s)と%sになる。' % (y, c['bg'], c['name'], c['trait'], c['goal'], k))
        elif k == '旗揚げ' and e[2] == rvn: body.append('- %d年: ライバル%sが旗揚げする(%d領邦)。' % (y, rv['name'], e[4]))
        elif k == '滅亡' and e[3] == me and e[2] in others:
            c = others[e[2]]; body.append('- %d年: %s%sの国を滅ぼす。' % (y, 'ライバル' if c is rv else c['bg'], c['name']))
        elif k == '仲間になる' and e[2] == '主人公' and e[7] >= 12:
            body.append('- %d年: 傑物%s(%sの才%.0f)が加わる。%s。' % (y, e[3], e[4], e[7], COME[e[6]]))
        elif k in ('龍を従える', '大魔導士が仕える', '浮遊島を得る', '魔導兵器を奪う') and me in e[2:]:
            body.append('- %d年: %s(%s)。' % (y, k, e[2]))
        elif k == '味方が去る' and e[2] == me: body.append('- %d年: 国が大きくなり、%sは静かに去る。' % (y, e[3]))
        elif k in ('独立', '将軍の独立') and e[3] == me: agg.setdefault(y, [0, 0, 0]); agg[y][0] += e[4]; agg[y][1] += 1
        elif k == '寝返り' and e[2] == me: agg.setdefault(y, [0, 0, 0]); agg[y][2] += 1
        elif k == '滅亡' and e[2] == me: body.append('- %d年: **国を失う**。主人公の国は%sに滅ぼされる。' % (y, e[3]))
        elif k == '敗走' and e[2] == '主人公': body.append('- %d年: 主人公は%d人の仲間のうち%d人と落ちのび、%sに身を寄せる。' % (y, e[4], e[5], e[3]))
        elif k == '再起' and e[2] == me: body.append('- %d年: **再起**。%s(%d領邦・仲間%d人)。' % (y, '身を寄せた国を譲られる' if e[7] == '国を譲られる' else '領邦を率いて独立する', e[4], e[5]))
        elif k == '敗走' and e[2] == rv['name']: body.append('- %d年: ライバル%sは国を失い、落ちのびる。' % (y, rv['name']))
        elif k == '再起' and e[2] == rvn: body.append('- %d年: ライバル%sが再び旗揚げする。' % (y, rv['name']))
        elif k == '汚名を着せられる' and e[3] == '主人公': body.append('- %d年: 身を寄せた国の主君にも疎まれ、汚名を着せられる。主人公はまたも跳ね除ける。' % y)
        elif k == '名前持ちが死ぬ' and e[2] == rv['name']: body.append('- %d年: ライバル%sが世を去る。' % (y, rv['name']))
    foe_k = lambda b: '宿敵' if b.get('宿敵') else b['相手']
    G = []
    def flush(G):
        if len(G) >= 3: body.append(group_line(G, rv['name'])); return
        for y, b in G:
            close = 1 / 3 <= b['兵力比'] <= 3
            if b['窮地'] or b['宿敵'] or (b.get('都') and not b['勝ち']) or (close and b.get('作戦') and b['成否']) or (close and abs(b['取った']) >= 3):
                body.append(battle_line(y, b, rv['name']))
    for y, b in bats:                                                                 # 同じ相手との連戦(3年以内)は1つの攻防にまとめる
        if G and (foe_k(b) != foe_k(G[-1][1]) or y - G[-1][0] > 3): flush(G); G = []
        G.append((y, b))
    if G: flush(G)
    for y, (a, b, c) in sorted(agg.items()):
        if a + c >= 3: body.append('- %d年: 国が揺れ、%s。' % (y, '、'.join(([('%d領邦が背いて独立' % a)] if a else []) + ([('%d領邦が寝返る' % c)] if c else []))))
    body.sort(key=lambda t: int(t.split('年')[0].lstrip('- ').split('〜')[0]) + (0.5 if ('国を失う' in t or '落ちのび' in t) else 0))
    L += body
    L.append('- 合戦は%d勝%d敗。頂点は%d年の%d領邦。' % (nb_w, nb_l, py_, peak))
    L.append('')
    L.append('## 結末')
    if dead and dead[0][3] == '在野':
        L.append('- %d年: 主人公は再起を果たせぬまま、%d歳で世を去る。' % (dead[0][0], dead[0][5]))
    elif dead:
        e = dead[0]; L.append('- %d年: 主人公、%d歳で世を去る。国は%d領邦。' % (e[0], e[5], e[4]))
        if [x for x in ev if x[1] == '世継ぎが立つ' and x[2] == me and x[0] == e[0]]: L.append('- %sとの子が跡を継ぐ。' % lv['name'])
        fall = [x for x in ev if x[1] == '滅亡' and x[2] == me and x[0] >= e[0]]
        L.append(('- %d年: 主人公の国は%sに滅ぼされる。' % (fall[0][0], fall[0][3])) if fall else '- 主人公の国は%d年まで続く。' % Y)
    else: L.append('- %d年の時点で、主人公はまだ生きている。' % Y)
    rf = [x for x in ev if x[1] == '滅亡' and x[2] == rvn]
    L.append('- ライバル%s: %s' % (rv['name'], ('%d年に国が%sに滅ぼされる。' % (rf[0][0], rf[0][3])) if rf else
                                ('旗揚げできずに終わる。' if rv['born_y'] is None else '最後まで国を保つ。')))
    L.append('- 恋人%s: %s' % (lv['name'], '出会えなかった。' if lv['met'] is None else '結ばれた。' if lv['wed'] else '失われた。' if lv['lost'] else '結ばれないまま。'))
    band = sorted(pc['band'], key=lambda t: -t['才'])[:3]
    L.append('- 最後まで仕えた仲間の筆頭: ' + '、'.join('%s(%sの才%.0f・%s)' % (t.get('名', '?'), t['得意'], t['才'], t['性格']) for t in band))
    nbt = sum(1 for e in ev if e[1] == '合戦')
    return L, dict(旗揚げ=ry, 頂点=peak, 合戦=nbt, 恋=('結ばれた' if lv['wed'] else '失った' if lv['lost'] else 'なし'), ライバル旗揚げ=rv['born_y'])


if __name__ == '__main__':
    w, N, Y = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    D, R = P.prep(w); out = []; md = ['# 百人隊長の年代記(試作・%d本)' % N, '']
    for i in range(N):
        S = P.run(R, 11000 + i, Y, (), pc=True)
        L, sm = chronicle(S, Y)
        md += ['# 第%d話(種 %d)' % (i + 1, 11000 + i), ''] + L + ['']
        out.append(dict(種=11000 + i, 要約=sm, 文=L))
    os.makedirs(os.path.join(w, 'realm'), exist_ok=True)
    open(os.path.join(w, 'realm', 'chronicle.md'), 'w', encoding='utf-8').write('\n'.join(md))
    json.dump(out, open(os.path.join(w, 'realm', 'chronicle.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1, default=str)
    print('\n'.join(md))
