# 主人公の年代記(12-19 05:16〜05:18 ユーザー「設計をもっと鷹の目で見てみよう 目的は？」→ 物差しを数字から年代記へ)
# 使い方: python3 -I realm_chronicle.py <世界のフォルダ> <本数> <年>
# 出力: <世界>/realm/chronicle.md と chronicle.json
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import realm_proto as P

COME = {'趙雲型': '自ら主を探して歩き、たどり着いた', '孔明型': '噂を聞いた主人公が訪ねて迎えた'}


def chronicle(S, Y):
    ev, CH, nat = S['ev'], S['CHARS'], S['nat']; pc = CH[0]; me = '主人公の国'
    L = []
    rise = [e for e in ev if e[1] == '旗揚げ' and e[2] == me]
    ry = rise[0][0] if rise else Y + 1
    dead = [e for e in ev if e[1] == '名前持ちが死ぬ' and e[2] == '主人公']
    dy = dead[0][0] if dead else Y + 1
    fl = [e for e in ev if e[1] == '滅亡' and e[2] == '主人公の国']
    if fl and fl[0][0] < dy: dy = fl[0][0]
    others = {c['name'] + 'の国': c for c in CH[1:]}
    rel = {}
    L.append('## 第1部 百人隊長の時代(0〜%s年)' % (ry if rise else Y))
    lord = rise[0][3] if rise else '仕える国'
    L.append('- 0年: 主人公は「%s」に仕える百人隊長。世は時代の波の中にある。' % lord)
    for e in ev:
        y = e[0]
        if y > ry: break
        if e[1] == '仲間になる' and e[2] == '主人公':
            extra = '。元は無能な主君に疎まれて在野にいた' if e[8] else ''
            visit = '(三顧の礼)' if e[6] == '孔明型' and e[9] >= 3 else ''
            L.append('- %d年: %s(%sの才%.0f・%s)が仲間になる。%s%s%s。' % (y, e[3], e[4], e[7], e[5], COME[e[6]], visit, extra))
        if e[1] == '汚名を着せられる' and e[2] == lord:
            L.append('- %d年: 仲間が5人を越え、主人公の声望が主君に並ぶ。主君は恐れ、主人公に汚名を着せて消しにかかる。' % y)
        if e[1] == '跳ね除ける' and e[2] == lord:
            L.append('- %d年: 主人公は仲間とともにこれを跳ね除ける。' % y)
    if not rise:
        L.append('- 主人公は最後まで旗揚げできなかった。'); return L, dict(旗揚げ=None)
    e = rise[0]
    L.append('- %d年: **旗揚げ**。%s(%d領邦・仲間%d人)。' % (ry, '主君から国を譲られる' if e[7] == '国を譲られる' else '領邦を率いて独立する', e[4], e[5]))
    for e in ev:
        if e[1] == '味方が付く' and e[2] == me: L.append('- %d年: 流浪の%sが味方に付く。' % (e[0], e[3]))
    L.append('')
    L.append('## 第2部 群雄の時代(%d〜%d年)' % (ry, min(dy, Y)))
    size = dict((a, b) for a, b in pc.get('size', []))
    peak, py_ = 0, ry; drops = []; hi, hy = 0, ry
    for y in range(ry, min(dy, Y) + 1):
        s = size.get(y)
        if s is None: continue
        if s > peak: peak, py_ = s, y
        if s > hi: hi, hy = s, y
        if hi >= 6 and s <= 0.6 * hi: drops.append((hy, y, hi, s)); hi, hy = s, y
    # 10年ごとの戦の流れと、名のある出来事
    for y0 in range(ry, min(dy, Y) + 1, 10):
        y1 = min(y0 + 9, dy, Y); w = l = 0; foes = {}; lines = []
        for e in ev:
            if not (y0 <= e[0] <= y1): continue
            if e[1] == '戦' and me in (e[2], e[3]):
                win = (e[2] == me) == (e[4] == '勝ち'); w += win; l += not win
                foe = e[3] if e[2] == me else e[2]; foes[foe] = foes.get(foe, 0) + 1
            elif e[1] in ('宿敵', '盟友') and me in (e[2], e[3]):
                o = e[3] if e[2] == me else e[2]; c = others.get(o)
                if c: rel[o] = e[1]; lines.append('- %d年: %s%s(%s・%s・目指すは%s)と%sになる。' % (e[0], c['bg'], c['name'], c['trait'], c['bg'], c['goal'], e[1]))
            elif e[1] == '滅亡' and e[3] == me and e[2] in others:
                lines.append('- %d年: %sの%sを滅ぼす。' % (e[0], others[e[2]]['bg'], e[2]))
            elif e[1] == '仲間になる' and e[2] == '主人公' and e[7] >= 12:
                lines.append('- %d年: 傑物%s(%sの才%.0f)が加わる。%s。' % (e[0], e[3], e[4], e[7], COME[e[6]]))
            elif e[1] in ('龍を従える', '大魔導士が仕える', '浮遊島を得る', '魔導兵器を奪う') and me in e[2:]:
                lines.append('- %d年: %s(%s)。' % (e[0], e[1], e[2]))
            elif e[1] == '味方が去る' and e[2] == me:
                lines.append('- %d年: 国が大きくなり、%sは静かに去る。' % (e[0], e[3]))
            elif e[1] in ('独立', '将軍の独立') and e[3] == me:
                lines.append('- %d年: %s領邦が背いて独立する(%s)。' % (e[0], e[4], e[2]))
            elif e[1] == '寝返り' and e[2] == me:
                lines.append('- %d年: 領邦が%sへ寝返る。' % (e[0], e[3]))
        top = max(foes, key=foes.get) if foes else None
        s = size.get(y1) or size.get(max([k for k in size if k <= y1], default=ry), 0)
        head = '- %d〜%d年: 戦%d勝%d敗%s。国は%d領邦。' % (y0, y1, w, l, ('、主な相手は%s' % top) if top else '', s)
        L.append(head)
        agg = {}; rest = []
        for t in lines:
            if '背いて独立する' in t or 'へ寝返る' in t:
                yy = t.split('年')[0]; agg.setdefault(yy, []).append(t)
            else: rest.append(t)
        for yy, ts in agg.items():
            n_ind = sum(int(t.split(': ')[1].split('領邦')[0]) for t in ts if '背いて独立' in t); n_bt = sum(1 for t in ts if 'へ寝返る' in t)
            k_ = sum(1 for t in ts if '背いて独立' in t)
            parts = ((['%d領邦が%dつの国に分かれて独立' % (n_ind, k_)] if k_ > 1 else ['%d領邦が背いて独立' % n_ind]) if n_ind else []) + (['%d領邦が寝返る' % n_bt] if n_bt else [])
            rest.append('%s年: %s。' % (yy, '、'.join(parts)))
        L.extend(sorted(rest, key=lambda t: int(t.split('年')[0].lstrip('- '))))
    for a, b, h, s in drops:
        L.append('- **挫折**: %d年の%d領邦から、%d年には%d領邦まで失う。' % (a, h, b, s))
    L.append('- 頂点: %d年、%d領邦。' % (py_, peak))
    L.append('')
    L.append('## 結末')
    if dead:
        e = dead[0]; L.append('- %d年: 主人公、%d歳で世を去る。国は%d領邦。' % (e[0], e[5], e[4]))
        fall = [x for x in ev if x[1] == '滅亡' and x[2] == me and x[0] >= e[0]]
        if fall: L.append('- %d年: 主人公の国は%sに滅ぼされる。' % (fall[0][0], fall[0][3]))
        else: L.append('- 主人公の国は%d年まで続く。' % Y)
    else:
        fall = [x for x in ev if x[1] == '滅亡' and x[2] == me]
        if fall: L.append('- %d年: 主人公の国は%sに滅ぼされる。主人公のその後は、今の作りでは記録されない。' % (fall[0][0], fall[0][3]))
        else: L.append('- %d年の時点で、主人公はまだ生きている。' % Y)
    band = sorted(pc['band'], key=lambda t: -t['才'])[:3]
    L.append('- 最後まで仕えた仲間の筆頭: ' + '、'.join('%sの才%.0f(%s)' % (t['得意'], t['才'], t['性格']) for t in band))
    return L, dict(旗揚げ=ry, 頂点=peak, 頂点の年=py_, 死=dy if dead else None, 挫折=len(drops))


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
    json.dump(out, open(os.path.join(w, 'realm', 'chronicle.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('\n'.join(md))
