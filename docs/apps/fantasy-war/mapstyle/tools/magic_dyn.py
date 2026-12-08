# 魔力の量を月ごとに動かす(場所は固定)・スタンピードの判定(12-08 ユーザー「魔力量が動的になればどう? 場所の変化は重すぎる」→「進めて」)
# 考え方(数式なし):
#  ・魔力の地図(どこが濃いか)は世界を作る時の1回だけ(magic.npz)。動かすのは「倍率」だけ。
#  ・倍率は2種類: だまり(巣)ごとに1つ/広い地域ごとに1つ(星にぼんやりした大きな塊を16個置き、その重なりで地図の倍率にする)。
#  ・毎月、前の月の値を引きずりながらガウスの揺らぎで少し動かす(急に飛ばない)。
#  ・スタンピード(確定の鎖 魔力→大量発生→食糧不足→溢れ出す): だまりごとに魔物の数を持つ(下地)。魔力が高まると住める数が増えて魔物が増え、魔物狩りで減る。その月の餌で養える数を超えるほど起きやすく(くじ)、溢れ出た数で規模が決まる(12-08 22:06)。
#    凶作の月(育ちが少ない)に魔力が高まると起きやすい。強いだまりほど起きやすく大きい。
#  ・同じ地域の倍率が、地の魔力の収穫の押し上げ(上限1.2倍)・火水風の天候・人の能力にも効く(相関の規則)。
# 使い方(試験): python3 -I magic_dyn.py <世界フォルダ> [年数=1000]  → 回数・間隔・規模の例
import sys, os, json, numpy as np
H, W = 700, 1400
RHO, SIG = 0.9, 0.12                     # 前の月を引きずる強さ・揺らぎの幅(倍率で約±0.12の揺れが続く)
NREG = 32                                # 広い地域の塊の数(12-08 22:00 ユーザー「場所的にランダム化」で16→32・大きさも塊ごとにばらばら)
TIER_K = {'強': 1.15, '中': 1.0, '弱': 0.85}  # だまりの強さで起きやすさを少しだけ変える(22:00 場所をばらけさせるため 1.5/1.0/0.6→弱めた。強さは規模に効かせる)
SENS_SD = 0.35                           # だまりごとの揺れやすさ(世界ごとにくじで決める。揺れやすいだまり・おとなしいだまりができる)
HUNT_R_KM, ADV_SHARE, ADV_HALF, HUNT_POW = 300, 0.02, 20000, 3   # 魔物狩り(12-08 22:02 ユーザー「魔物狩りで防げる・狩りの行われない所で起こりやすく」): だまりから300km以内の冒険者(人口の2%・確定)が多いほど起きにくい。冒険者2万人で狩りの強さ0.5
GROW_R, HUNT_RATE, PRESS_K = 0.04, 0.06, 2.0   # 魔物の増え方(月)・狩りで減る速さ(狩りの強さ1で月6%)・足りなさの効き
RISE_K, FOOD_K = 1.0, 1.5                # 見込みへの効き: 魔力の上がり(揺らぎの幅を1として)・餌の足りなさ
BASE = float(os.environ.get('FM_STAMP_BASE', '7e-5'))   # 見込みの土台(12-08 21:56 ユーザー「回数を10年に一度」=世界で平均10年に1回になるよう合わせる)
THRESH = 1.0                             # 規模の物差し(見込みの強さ。規模の計算だけに使う)
# 規模(12-08 21:56 ユーザー「規模を大きく」・数字は仮): 地方一つを飲み込む大災害(半径は見込みの強さで下限〜上限)
RAD_KM = {'強': (600, 1200), '中': (400, 800), '弱': (250, 500)}   # 被害の半径(しきい値ちょうど〜2倍以上の強さ)
MON = {'強': 300000, '中': 120000, '弱': 50000}                       # だまりの普段の魔物の数の目安(餌が普通の所。餌の多い所は最大3倍)。規模は溢れ出た数÷これ
LOSS_MAX, FARM_CUT, YEARS_BACK = 0.35, 0.5, 3                          # 中心での人の減り(最大35%)・畑の使える割合を半分に・戻るまでの年数

class MagicDyn:
    def __init__(self, d, seed=0):
        self.rng = np.random.default_rng([seed, 4242])
        self.pools = json.load(open(os.path.join(d, 'pools.json')))['pools']
        mg = np.load(os.path.join(d, 'magic.npz')); self.pid = mg['pools']; self.earth = mg['elem'][0].astype(np.float32)
        ec = np.load(os.path.join(d, 'econ.npz')); self.grow = ec['grow'].astype(np.float32)      # 月の育ち(12枚)
        la = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); lo = np.deg2rad((np.arange(W) + .5) * 360 / W)
        LA, LO = np.meshgrid(la, lo, indexing='ij'); P = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
        c = self.rng.standard_normal((NREG, 3)); c /= np.linalg.norm(c, axis=1, keepdims=True)
        rad = self.rng.uniform(0.25, 0.6, NREG)                                     # 塊ごとの大きさ(半径 約1600〜3800km)
        ang = np.arccos(np.clip(P @ c.T, -1, 1)); self.blob = np.exp(-(ang / rad) ** 2).astype(np.float32)
        self.blob /= np.maximum(self.blob.sum(-1, keepdims=True), 1e-6)
        n = len(self.pools); self.a_pool = np.zeros(n); self.a_reg = np.zeros(NREG); self.hist = []
        self.sens = np.exp(self.rng.normal(0, SENS_SD, n))                         # だまりごとの揺れやすさ
        ys = np.array([p['y'] for p in self.pools]); xs = np.array([p['x'] for p in self.pools])
        self.pool_rc = (np.clip(ys, 0, H - 1), np.clip(xs, 0, W - 1)); self.tk = np.array([TIER_K[p['tier']] for p in self.pools])
        # だまりの辺りの育ち(半径約3マスの平均・月ごと)
        g = self.grow; self.pool_grow = np.stack([g[:, max(y - 3, 0):y + 4, max(x - 3, 0):x + 4].mean((1, 2)) for y, x in zip(*self.pool_rc)], 1)   # (12, n)
        self.pool_food_mean = self.pool_grow.mean(0)                                # そのだまりの普段の育ち
        self.P = P; self.km_rad = 6371.0                                             # 被害の範囲を球の上の距離で測る(星=地球と同じ大きさ)
        # 魔物狩りの強さ: だまりの周りに住む人の数から冒険者の数を出す(生成時の養える人数。実行時は人口動態の人数に置き換える)
        from scipy.spatial import cKDTree
        ppl = np.load(os.path.join(d, 'econ.npz'))['people'].astype(np.float64); m_ = ppl > 0
        tr = cKDTree(P[m_]); pts = P[self.pool_rc]; w_ = ppl[m_]
        self.adv = np.array([w_[tr.query_ball_point(q, HUNT_R_KM / self.km_rad)].sum() for q in pts]) * ADV_SHARE
        self._ball = cKDTree(P.reshape(-1, 3)).query_ball_point(pts, HUNT_R_KM / self.km_rad)   # だまりから300km以内のマスの番号(実行時に今の人の数で狩りの強さを出し直すため)
        self.extra_hunt = np.zeros(len(self.pools))                                 # 国が送る討伐(冒険者・兵の数。実行時に足す)
        fm = self.pool_food_mean; self.K0 = np.array([MON[p['tier']] for p in self.pools]) * np.clip(fm / max(fm[fm >= 0.02].mean(), 1e-6), 0, 3) * (fm >= 0.02)   # 普段の住める数=強さ×餌(氷の上は0)
        self.M = self.K0 * 0.8; self.released = {}
    def hunt(self):                                                                  # 狩りの強さ0〜1(人の多い所ほど1に近い)
        a = self.adv + self.extra_hunt; return a / (a + ADV_HALF)
    def step(self, month):
        e = lambda k: self.rng.standard_normal(k) * SIG * np.sqrt(1 - RHO ** 2)
        self.a_pool = RHO * self.a_pool + e(len(self.a_pool)) * self.sens; self.a_reg = RHO * self.a_reg + e(NREG)
        reg_at_pool = (self.blob[self.pool_rc] * self.a_reg).sum(-1)
        mult = 1 + self.a_pool + reg_at_pool                                       # だまりの倍率
        self.hist.append(mult)
        rise = mult - self.hist[-4] if len(self.hist) >= 4 else np.zeros_like(mult)
        # 魔物の数(だまりごと・12-08 22:06 ユーザー「スタンピードの芽は魔物の生息数の下地が必要」): 確定 12-06「魔物の多さ=餌×魔力」を月ごとに動かす
        #  住める数(上限)=そのだまりの普段の数×魔力の倍率(魔力が高まると強くなり種が増える)
        #  増え方=今の数に比例して増え、上限に近づくと止まる/魔物狩りの分だけ減る(狩りが防ぐ)
        #  その月の餌で養える数=住める数×(その月の育ち÷普段の育ち)。今の数がこれを超えた分=食糧不足の重さ
        rel = np.clip(self.pool_grow[month % 12] / np.maximum(self.pool_food_mean, 1e-6), 0, 1)
        cap = self.K0 * np.maximum(mult, 0.3)
        self.M = self.M + GROW_R * mult * self.M * (1 - self.M / np.maximum(cap, 1)) - HUNT_RATE * self.hunt() * self.M
        self.M = np.maximum(self.M, 0)
        feed = self.K0 * (0.5 + 0.5 * rel)                                          # その月の餌で養える数(普段の数が基準。魔物は季節には慣れているので、冬でも半分までしか下がらない)
        press = self.M / np.maximum(feed, 1)                                         # 1を超えると食べ物が足りない
        risk = np.where(self.K0 > 0, np.exp(PRESS_K * (press - 1)) * (self.M / np.maximum(self.K0, 1)), 0)   # 数が多く、足りなさが大きいほど起きやすい(くじで決める)
        hit = np.nonzero(self.rng.random(len(risk)) < BASE * risk)[0]
        out = self.M[hit] - feed[hit]
        self.released = dict(zip(hit.tolist(), np.maximum(out, 0.5 * self.M[hit]).tolist()))   # 溢れ出す数(足りない分か、少なくとも群れの半分。22:00「規模を大きく」)
        self.M[hit] = 0.5 * self.K0[hit]                                             # 溢れ出た後は数が減る
        return mult, hit, press
    def event(self, i, score):                                                      # スタンピード1回の規模(溢れ出た魔物の数で決める)
        p = self.pools[i]; r0, r1 = RAD_KM[p['tier']]; n = self.released.get(int(i), 0.0)
        k = float(np.clip(n / MON[p['tier']], 0, 1))
        return dict(pool=int(i), tier=p['tier'], row=int(self.pool_rc[0][i]), col=int(self.pool_rc[1][i]), strength=round(k, 2),
                    radius_km=int(r0 + (r1 - r0) * k), monsters=int(n), months=int(1 + 2 * k), 食糧不足の重さ=round(float(score), 2))
    def damage(self, ev):                                                           # 被害の地図(0〜1): 中心ほど強く、半径の外で0
        c = self.P[ev['row'], ev['col']]; dkm = np.arccos(np.clip(self.P @ c, -1, 1)) * self.km_rad
        return np.clip(1 - dkm / ev['radius_km'], 0, 1) ** 0.7                       # 人の減り=LOSS_MAX×これ・畑=FARM_CUT×これ(YEARS_BACK年で戻る)
    def region_mult(self):                                                          # 地図全体の倍率(収穫・天候・能力に効く)
        return 1 + (self.blob * self.a_reg).sum(-1)
    def harvest_boost(self):                                                         # 地の魔力の押し上げ(上限1.2倍は変えない)
        return 1 + 0.2 * np.clip(self.earth * self.region_mult() / 2, 0, 1)

if __name__ == '__main__':
    d = sys.argv[1]; yrs = int(sys.argv[2]) if len(sys.argv) > 2 else 1000
    md = MagicDyn(d, 1); evs = []; per_month = np.zeros(12)
    people = np.load(os.path.join(d, 'econ.npz'))['people'].astype(np.float64)
    for t in range(yrs * 12):
        m = t % 12; mult, ev, sc = md.step(m)
        if t >= 12:
            for i in ev: e_ = md.event(i, sc[i]); e_['year'] = t // 12; e_['month'] = m + 1; evs.append(e_); per_month[m] += 1
    for e_ in evs[:6]: e_['人の被害(万人)'] = round(float((people * LOSS_MAX * md.damage(e_)).sum()) / 1e4, 1); e_['範囲の人(万人)'] = round(float(people[md.damage(e_) > 0].sum()) / 1e4)
    gaps = np.diff([e_['year'] for e_ in evs]) if len(evs) > 1 else []
    print(json.dumps({'年数': yrs - 1, '回数': len(evs), '平均の間隔(年)': round((yrs - 1) / max(len(evs), 1), 1),
                      '間隔の最短〜最長(年)': [int(min(gaps)), int(max(gaps))] if len(gaps) else None, '月ごと': [int(x) for x in per_month],
                      '強さ別': {k: sum(1 for e_ in evs if e_['tier'] == k) for k in RAD_KM}, '起きただまりの数': len({e_['pool'] for e_ in evs}),
                      '狩りの強さ(起きた所の平均/だまり全体の平均)': [round(float(np.mean([md.hunt()[e_['pool']] for e_ in evs])), 2) if evs else None, round(float(md.hunt().mean()), 2)],
                      '狩りの強さ別 だまり1つ1000年あたりの回数 弱(0.2未満)/中/強(0.5以上)': [round(sum(1 for e_ in evs if md.hunt()[e_['pool']] < a) / max(((md.hunt() >= b) & (md.hunt() < a)).sum(), 1) * 1 if False else sum(1 for e_ in evs if b <= md.hunt()[e_['pool']] < a) / max(int(((md.hunt() >= b) & (md.hunt() < a) & (md.pool_food_mean >= 0.02)).sum()), 1), 2) for b, a in ((0, .2), (.2, .5), (.5, 1.01))],
                      '狩りの弱いだまり(0.2未満)の割合/そこで起きた割合': [round(float((md.hunt() < 0.2).mean()), 2), round(float(np.mean([md.hunt()[e_['pool']] < 0.2 for e_ in evs])), 2) if evs else None],
                      '一番多いだまりの回数': max([sum(1 for e_ in evs if e_['pool'] == q) for q in {e_['pool'] for e_ in evs}] or [0]), '例(最初の6回)': evs[:6]}, ensure_ascii=False))
