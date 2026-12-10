# 釣り合いの試験台(第1歩・12-08 22:19 ユーザー「いまの条件で簡易計算をして人口の増減を調べて。滅ばないか?」)
# 絵を出さずに月ごとに回す。今の条件=経済の素(食べ物の量・月ごと)+魔力量の揺らぎとスタンピード(magic_dyn)+凶作の揺らぎ。
# 考え方(数式なし):
#  ・地図を4×4マスずつまとめた区画(175×350)で数える。区画ごとに 人の数・倉の食べ物 を持つ。
#  ・収穫: 育った月に、その区画の畑・牧畜・漁(使える割合と耕す割合を掛けた分)が倉に入る。凶作の揺らぎ(年ごと・広い地域で似る・幅約15%)と地の魔力の押し上げを掛ける。
#  ・食べる: 毎月 人×1人1年0.25トン÷12。倉は月2%傷む。
#  ・生まれる・死ぬ: 中世の目安=年に生まれる約4%・死ぬ約3.6%(ほぼ横ばい)。倉が1年分を超えると少し増えやすく、足りない分だけ飢えて死ぬ(足りない割合の半分)。
#  ・スタンピード: magic_dyn で起きたら、半径の中の人を中心ほど減らし(最大35%)・畑を半分に・3年で戻る。魔物狩りの強さは毎年、今の人の数から出し直す。
#  ・人の移動は入れていない(次の段階)。
# 使い方: python3 -I pop_test.py <世界フォルダ> [年数=300]
import sys, os, json, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import magic_dyn as MD
import food_table as FT                                  # 採れる量の窓口(12-10 案A・e-foodtable)
B = 4; H, W = 700 // B, 1400 // B
BIRTH, DEATH, PER_HEAD, SPOIL = 0.04, 0.036, 0.25, 0.02
WEATHER_SD, WEATHER_RHO = 0.15, 0.3                     # 凶作の揺らぎ(年ごと・前の年を少し引きずる)

def coarse(a, how='sum'):
    a = a[..., :H * B, :W * B].reshape(a.shape[:-2] + (H, B, W, B))
    return a.sum((-3, -1)) if how == 'sum' else a.mean((-3, -1))

def main(d, yrs=300, seed=7):
    t0 = time.time(); rng = np.random.default_rng(seed)
    ec = np.load(os.path.join(d, 'econ.npz')); ft = FT.load(d); kmpx = 40075 / 1400
    la = np.deg2rad(90 - (np.arange(700) + .5) * 180 / 700); area = (kmpx ** 2 * np.cos(la))[:, None] * np.ones((1, 1400))
    us = ec['usable'].astype(np.float64); people0 = ec['people'].astype(np.float64)
    feed_year = (ft.base_crop_year() + ft.pasture() + ft.fish()) * us * area   # 耕す割合は時間ゼロの基本の値で合わせる(倍率で打ち消さない)     # 区画にまとめる前の、使える割合を掛けた年の食べ物(耕す割合はまだ)
    cult = people0.sum() * PER_HEAD / max(feed_year.sum(), 1)                                      # 経済の素と同じ耕す割合(総人口の目標に合わせた係数)
    share = ft.harvest_share()          # 収穫が入る月の割合(畑)。牧畜と漁は毎月同じ
    crop_y = ft.crop_year() * us * area * cult; other_y = (ft.pasture() + ft.fish()).astype(np.float64) * us * area * cult
    crop_m = coarse(crop_y[None] * share); other_m = coarse(other_y) / 12
    P = coarse(people0); stock = P * PER_HEAD * 0.5                                               # 半年分の蓄えから始める
    md = MD.MagicDyn(d, seed); farm = np.ones((H, W)); farm_back = np.zeros((H, W))
    # 凶作の揺らぎ: 広い地域ごと(magic_dyn の地域の塊を流用)
    blob = coarse(md.blob.transpose(2, 0, 1), 'mean'); wx = np.zeros(blob.shape[0])
    hist = []; famine_deaths = 0.0; stamp_deaths = 0.0; nst = 0; dead_cells = 0
    occ0 = P > 1000
    for t in range(yrs * 12):
        m = t % 12
        if m == 0:
            wx = WEATHER_RHO * wx + np.sqrt(1 - WEATHER_RHO ** 2) * rng.standard_normal(len(wx)) * WEATHER_SD
            weather = np.clip(1 + (blob * wx[:, None, None]).sum(0) / np.maximum(blob.sum(0), 1e-6), 0.4, 1.6)
            # 魔物狩りの強さを今の人の数から出し直す(冒険者=人口の2%)
            fine = np.repeat(np.repeat(P / (B * B), B, 0), B, 1); pad = np.zeros((700, 1400)); pad[:H * B, :W * B] = fine
            md.adv = np.array([pad.ravel()[md._ball[i]].sum() for i in range(len(md.pools))]) * MD.ADV_SHARE if hasattr(md, '_ball') else md.adv
        boost = 1.0
        stock = stock * (1 - SPOIL) + (crop_m[m] * farm * weather + other_m) * boost
        need = P * PER_HEAD / 12
        eat = np.minimum(stock, need); stock -= eat
        short = np.where(need > 0, 1 - eat / np.maximum(need, 1e-9), 0)                         # 足りない割合
        surplus = np.clip(stock / np.maximum(P * PER_HEAD, 1e-9) - 1, 0, 1)                       # 1年分を超えた蓄え
        births = P * BIRTH / 12 * (1 + 0.5 * surplus); deaths = P * DEATH / 12 + P * short * 0.5
        famine_deaths += (P * short * 0.5).sum(); P = np.maximum(P + births - deaths, 0)
        # スタンピード
        _, hit, press = md.step(m)
        for i in hit:
            ev = md.event(i, press[i]); dm = coarse(md.damage(ev)[None], 'mean')[0]
            loss = P * MD.LOSS_MAX * dm; P -= loss; stamp_deaths += loss.sum(); nst += 1
            farm = np.minimum(farm, 1 - MD.FARM_CUT * dm); farm_back = np.maximum(farm_back, dm)
        if m == 11: farm = np.minimum(1, farm + MD.FARM_CUT / MD.YEARS_BACK * (farm < 1))       # 畑は3年で戻る
        if m == 11: hist.append(float(P.sum()))
    dead_cells = int((occ0 & (P < 10)).sum())
    h = np.array(hist)
    print(json.dumps({'世界': os.path.basename(d), '年数': yrs, '人口 最初→最後(億人)': [round(h[0] / 1e8, 2), round(h[-1] / 1e8, 2)],
                      '人口 最小〜最大(億人)': [round(h.min() / 1e8, 2), round(h.max() / 1e8, 2)], '50年ごと(億人)': [round(x / 1e8, 2) for x in h[::50]],
                      '飢えで死んだ(億人・累計)': round(famine_deaths / 1e8, 2), 'スタンピードで死んだ(万人・累計)': round(stamp_deaths / 1e4, 1), 'スタンピードの回数': nst,
                      '人の住んでいた区画のうち、ほぼ0人になった区画': dead_cells, '人の住んでいた区画': int(occ0.sum()), '秒': round(time.time() - t0, 1)}, ensure_ascii=False))

if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 300)
