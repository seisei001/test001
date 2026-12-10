# 採れる量の窓口(仮テーブル・12-10 13:17 ユーザー確定「案A=地図の基本の値+倍率の表+窓口」・ハブ e-foodtable)
# 決まり:
#  ・食糧の変数の設計はゲームに関わるので後で考える。今は仮のテーブル。ただし雑にして後で変えられない形にはしない(12-10 13:08 ユーザー)。
#  ・採れる量は変数。のちに国の状態など(開墾・開拓・治水など)から変動させる(12-10 09:12 ユーザー)。
#  ・最初の値(時間ゼロ)は地球に合わせた式(econ_base.py・12-08)で作った地図の値(12-10 09:13 ユーザー)。
# 形(数式なし):
#  1 基本の採れる量 = 世界フォルダの econ.npz(段6 経済の素が作る)。ゲームの中では書き換えない。
#  2 倍率の表 = 世界フォルダの food_factors.npz(地図と共に持つ)。名前つきの欄ごとに倍率。無い欄・ファイルが無い時は1倍。
#     欄の値は「1つの数(世界全体)」でも「地図と同じ細かさの面(700×1400)」でもよい。細かさは後で決める(今はどちらも受ける)。
#  3 窓口 = このファイル。採れる量を使う部品は、econ.npz の food_year・food_month・pasture・fish を直接読まず、必ずここを通す。
#     倍率は畑・牧畜・漁のすべてに同じように掛ける(12-10 17:33 ユーザー「牧畜と漁にも掛ける」)。
#  後でクラス化・表の作り直しをするときは、このファイルの中だけを直す(使う側の呼び方は変えない)。
# 使う側: pop_test.py・war_test.py・rise_fall_test.py・nations_proto.py
import os, numpy as np

FACTORS = ('開墾', '開拓', '治水')            # 仮の欄(12-10 ユーザーの例)。欄を足すときはここに足す
FACTOR_FILE = 'food_factors.npz'


class FoodTable:
    def __init__(self, world_dir):
        self.dir = world_dir
        self._ec = np.load(os.path.join(world_dir, 'econ.npz'))
        p = os.path.join(world_dir, FACTOR_FILE)
        self.factors = {k: 1.0 for k in FACTORS}
        if os.path.exists(p):
            f = np.load(p)
            for k in f.files:
                self.factors[k] = f[k] if f[k].ndim else float(f[k])

    def factor(self):                         # 採れる量の倍率の合計の効き(欄の掛け合わせ)。全部1倍なら 1.0
        m = 1.0
        for k in self.factors.values(): m = m * k
        return m

    def contrib(self):                        # 欄ごとの効き(「なぜ採れる量が変わったか」の説明用)
        return dict(self.factors)

    # ---- 読む窓口 ----
    def base_crop_year(self):                 # 基本の畑の採れる量(トン/km2/年・時間ゼロ)
        return self._ec['food_year'].astype(np.float64)

    def crop_year(self):                      # いま実際に採れる畑の量(トン/km2/年)=基本×倍率
        return self.base_crop_year() * self.factor()

    def crop_month(self):                     # いま実際に採れる畑の量の月ごと(12枚・育った月に採れる)
        return self._ec['food_month'].astype(np.float64) * self.factor()

    def harvest_share(self):                  # 年の収穫が入る月の割合(12枚)。倍率では変わらない
        fm = self._ec['food_month'].astype(np.float64)
        return fm / np.maximum(fm.sum(0), 1e-9)

    def pasture(self):                        # 牧畜(穀物換算トン/km2/年)=基本×倍率
        return self._ec['pasture'].astype(np.float64) * self.factor()

    def fish(self):                           # 漁(穀物換算トン/km2/年)=基本×倍率
        return self._ec['fish'].astype(np.float64) * self.factor()

    def pasture_fish(self):                   # 牧畜+漁(穀物換算トン/km2/年)=基本×倍率。毎月同じだけ入る分(試験台がまとめて使う)
        return (self._ec['pasture'] + self._ec['fish']).astype(np.float64) * self.factor()

    def base_pasture(self): return self._ec['pasture'].astype(np.float64)   # 基本の牧畜(時間ゼロ)
    def base_fish(self): return self._ec['fish'].astype(np.float64)         # 基本の漁(時間ゼロ)

    # ---- 書く窓口 ----
    def set_factor(self, name, value):        # 欄に倍率を入れる(1つの数か 700×1400 の面)
        self.factors[name] = value

    def save(self):                           # 倍率の表を世界フォルダに書く(地図と共に持つ)
        np.savez_compressed(os.path.join(self.dir, FACTOR_FILE), **{k: np.asarray(v, np.float32) for k, v in self.factors.items()})


def load(world_dir):
    return FoodTable(world_dir)
