# 魔力の量を月ごとに動かす(場所は固定)・スタンピードの判定(12-08 ユーザー「魔力量が動的になればどう? 場所の変化は重すぎる」→「進めて」)
# 考え方(数式なし):
#  ・魔力の地図(どこが濃いか)は世界を作る時の1回だけ(magic.npz)。動かすのは「倍率」だけ。
#  ・倍率は2種類: だまり(巣)ごとに1つ/広い地域ごとに1つ(星にぼんやりした大きな塊を16個置き、その重なりで地図の倍率にする)。
#  ・毎月、前の月の値を引きずりながらガウスの揺らぎで少し動かす(急に飛ばない)。
#  ・スタンピード(確定の鎖 魔力→大量発生→食糧不足→溢れ出す): だまりの倍率がここ3か月で上がった分 ÷ その月のだまりの辺りの育ち(餌)。しきい値を超えたら発生。
#    凶作の月(育ちが少ない)に魔力が高まると起きやすい。強いだまりほど起きやすく大きい。
#  ・同じ地域の倍率が、地の魔力の収穫の押し上げ(上限1.2倍)・火水風の天候・人の能力にも効く(相関の規則)。
# 使い方(試験): python3 -I magic_dyn.py <世界フォルダ> [年数]  → 年ごとのスタンピードの数・月ごとの偏り・凶作との関係
import sys, os, json, numpy as np
H, W = 700, 1400
RHO, SIG = 0.9, 0.12                     # 前の月を引きずる強さ・揺らぎの幅(倍率で約±0.12の揺れが続く)
NREG = 16                                # 広い地域の塊の数
TIER_K = {'強': 1.5, '中': 1.0, '弱': 0.6}  # だまりの強さで起きやすさを変える
THRESH = float(os.environ.get('FM_STAMP_TH', '1.0'))   # しきい値(世界で1年に約10回を目安に調整・§10-2)

class MagicDyn:
    def __init__(self, d, seed=0):
        self.rng = np.random.default_rng([seed, 4242])
        self.pools = json.load(open(os.path.join(d, 'pools.json')))['pools']
        mg = np.load(os.path.join(d, 'magic.npz')); self.pid = mg['pools']; self.earth = mg['elem'][0].astype(np.float32)
        ec = np.load(os.path.join(d, 'econ.npz')); self.grow = ec['grow'].astype(np.float32)      # 月の育ち(12枚)
        la = np.deg2rad(90 - (np.arange(H) + .5) * 180 / H); lo = np.deg2rad((np.arange(W) + .5) * 360 / W)
        LA, LO = np.meshgrid(la, lo, indexing='ij'); P = np.stack([np.cos(LA) * np.cos(LO), np.cos(LA) * np.sin(LO), np.sin(LA)], -1)
        c = self.rng.standard_normal((NREG, 3)); c /= np.linalg.norm(c, axis=1, keepdims=True)
        ang = np.arccos(np.clip(P @ c.T, -1, 1)); self.blob = np.exp(-(ang / 0.45) ** 2).astype(np.float32)   # 広い地域の塊(半径 約2900km)
        self.blob /= np.maximum(self.blob.sum(-1, keepdims=True), 1e-6)
        n = len(self.pools); self.a_pool = np.zeros(n); self.a_reg = np.zeros(NREG); self.hist = []
        ys = np.array([p['y'] for p in self.pools]); xs = np.array([p['x'] for p in self.pools])
        self.pool_rc = (np.clip(ys, 0, H - 1), np.clip(xs, 0, W - 1)); self.tk = np.array([TIER_K[p['tier']] for p in self.pools])
        # だまりの辺りの育ち(半径約3マスの平均・月ごと)
        g = self.grow; self.pool_grow = np.stack([g[:, max(y - 3, 0):y + 4, max(x - 3, 0):x + 4].mean((1, 2)) for y, x in zip(*self.pool_rc)], 1)   # (12, n)
        self.pool_food_mean = self.pool_grow.mean(0)                                # そのだまりの普段の育ち
    def step(self, month):
        e = lambda k: self.rng.standard_normal(k) * SIG * np.sqrt(1 - RHO ** 2)
        self.a_pool = RHO * self.a_pool + e(len(self.a_pool)); self.a_reg = RHO * self.a_reg + e(NREG)
        reg_at_pool = (self.blob[self.pool_rc] * self.a_reg).sum(-1)
        mult = 1 + self.a_pool + reg_at_pool                                       # だまりの倍率
        self.hist.append(mult)
        rise = mult - self.hist[-4] if len(self.hist) >= 4 else np.zeros_like(mult)
        # 餌の足りなさ=その月の育ち÷そのだまりの普段(年平均)の育ち。普段から餌の無い所(氷の上など)は魔物が住めない=起きない
        rel = self.pool_grow[month % 12] / np.maximum(self.pool_food_mean, 1e-6)
        score = np.where(self.pool_food_mean >= 0.02, self.tk * np.clip(rise, 0, None) / np.maximum(rel, 0.2), 0)
        return mult, np.nonzero(score > THRESH)[0], score
    def region_mult(self):                                                          # 地図全体の倍率(収穫・天候・能力に効く)
        return 1 + (self.blob * self.a_reg).sum(-1)
    def harvest_boost(self):                                                         # 地の魔力の押し上げ(上限1.2倍は変えない)
        return 1 + 0.2 * np.clip(self.earth * self.region_mult() / 2, 0, 1)

if __name__ == '__main__':
    d = sys.argv[1]; yrs = int(sys.argv[2]) if len(sys.argv) > 2 else 50
    md = MagicDyn(d, 1); per_year = []; per_month = np.zeros(12); low_food = []; tier = {'強': 0, '中': 0, '弱': 0}
    for t in range(yrs * 12):
        m = t % 12; mult, ev, sc = md.step(m)
        if t >= 12:                                                                  # 最初の1年は慣らし
            per_month[m] += len(ev); low_food += list(md.pool_grow[m, ev])
            for i in ev: tier[md.pools[i]['tier']] += 1
        if t % 12 == 11 and t >= 12: per_year.append(int(per_month.sum() - sum(per_year)))
    allg = md.pool_grow.mean()
    print(json.dumps({'年数': yrs - 1, '1年のスタンピード(世界) 平均': round(float(np.mean(per_year)), 1), '最少〜最多': [int(min(per_year)), int(max(per_year))],
                      '月ごとの割合(1月〜12月)%': [round(100 * x / max(per_month.sum(), 1)) for x in per_month], 'だまりの強さ別の回数': tier,
                      '起きた所の育ち(餌)の平均': round(float(np.mean(low_food)), 3) if low_food else None, 'だまり全体の育ちの平均': round(float(allg), 3),
                      'だまりの倍率の範囲(最後の月)': [round(float(mult.min()), 2), round(float(mult.max()), 2)]}, ensure_ascii=False))
