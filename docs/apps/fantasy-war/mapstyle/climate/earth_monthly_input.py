# 切り分け用: 地球の月降水(CPC 2年平均)を、世界地図の月降水の代わりに daily_gen.py へ入れる。日々の式そのものの当たりを見る。
# 使い方: python3 -I earth_monthly_input.py <earth05.npz> <out.npz> → SAVE_FULL=<full.npz> python3 -I daily_gen.py run daily_coef.json <out.npz> <任意のworld-data.png> 1 → python3 -I spell_check.py <earth05.npz> <full.npz>
import sys, numpy as np
e = np.load(sys.argv[1]); z = e['z']; P = e['P'].astype(np.float32); MO = np.array([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365])
Pm = np.stack([np.nan_to_num(P[:, MO[m]:MO[m + 1]].sum(1).mean(0)) for m in range(12)]).astype(np.float32)
np.savez(sys.argv[2], P=Pm, land=(z > 0) & ~np.isnan(P[0, 0]))
