【旧・使わない 11-30 ユーザー指示「全てをやり直し」。簡易版は ../climate_gauss/】

# 気候シミュレーター 簡易版(式版) — プログラム一覧と手順
状態: 採用中(確定ではない。11-29 03:29 ユーザーが確定を外した。懸念が無くなるまで追求する)。11-29 03:22 ユーザー: 月降水の式(climate_formula2)+日ごとの雨(daily_gen)の手法を採用。

## 流れ(世界データ → 月ごとの気温・降水 → 毎日の雨)
1. `get_earth_data.sh` / `earth_build.py` … 地球の基準データ(NOAA: CPC日降水365日・ETOPO標高・NCEP湿度/風)。**係数の当てはめ用**(世界地図の計算には不要)。
2. `climate_formula2.py fit` … 地球へ当てはめ → `formula2_coef.json`(係数)。
3. `climate_formula2.py apply <coef> <world-data.png> <out>` … 世界地図の**月ごとの気温・降水**(`climate_formula2.npz`)。入力=陸海・標高・緯度だけ。
4. `daily_gen.py prep <earth05.npz> <daily_coef.json>`(係数は `daily_coef.json` に保存済み)→ `daily_gen.py run <daily_coef.json> <climate_formula2.npz> <world-data.png> [seed]` … **毎日の雨**(波形→雨の有無→量)。
5. `climate_flood.py` … 洪水の危うさ(取り分を順に引く・正規分布の尾)。`flood_simple.json` は結果。

## 部品
- 土台: `climate_base.py`(読み込み・緯度・気温の曲線・風の帯。移流版の本体=イベント時の完全計算の候補)、`climate_formula.py`(特徴量: 海距離・風上たどり・登った高さ・気温・風=式)。
- 試験・検証: `compare_earth.py`, `wave_sim.py`(地球の地形で波形を試験), `daily_wave.py`(周期の力), `daily_fit.py`, `humid_trace.py`, `humid_trace2.py`, `rain_formula.py`, `coupling_est.py`(連動係数・未完), `climate_simple.py`(旧・ガウス簡易版), `render.py`。
- 結果: `*.json`(係数・実測)。大きいデータ(`earth05.npz` 60MB 等)はgit外。`get_earth_data.sh` で再作成。

## 実行例(世界地図 seed31)
```
python3 -I climate_formula2.py apply formula2_coef.json ../pwgsphere/sp31/world-data.png out
python3 -I daily_gen.py run daily_coef.json out/climate_formula2.npz ../pwgsphere/sp31/world-data.png
```
注意: `climate_formula2.py` は `climate_formula.py` を、両方 `climate_base.py` を読む(同じフォルダに置く)。距離は地球換算(世界地図の半分解像度の1マス≒地球0.5度)。

## 月の式の見直し(11-29 03:5x・採用中の案)
- 倍率は強さλ=0.5に弱め、緯度5度帯ごとに平均1へ規格化(土台が帯の平均を決め、倍率は帯の中の乾湿を振り分ける)。地球で月降水の相関 0.542(旧0.508)・亜熱帯 588mm(実測547)。`lam_eval.py`。
- 倍率で説明できない地球のばらつき(log標準偏差 年平均0.9・月ごと0.8、広がり約2000km・約1100km)を、地域の揺らぎ(ガウス)として足した(`formula2_coef.json` の noise。`RESID=1 python3 -I lam_eval.py ...` で測定)。`climate_formula2.py apply <coef> <world-data.png> <out> [seed]`。
- 日々の式の検証: `earth_monthly_input.py`(地球の月降水を入力)・`spell_check.py`(緯度帯×海距離で乾いた期間・連続・前日相関を地球と比較。結果 `spell_check_result.txt`)・`pband_fit.py`(緯度帯別の雨の日曲線。不採用)・`season_eval.py`(季節項の試験。効果なし)。
- 持続の強さ `RAIN_CONT`(既定1.5)は月降水の入力に依存する調整値。

- 雨の日=1mm以上(量=1mm+指数分布。`FLOOR1`)・雨の日の曲線は緯度帯ごと(`pband_coef.json`、`pband_fit.py`で作成。`BAND_P`)を既定に。持続 `RAIN_CONT` 既定1.0(月降水入力に依存する調整値)。

- 亜熱帯の砂漠: `desert_eval.py`・`desert_probe.py`(地球の湿度・距離・向き別距離と年降水の関係。結果は rag カード)・`noise_quantiles.py`(地域の揺らぎの年平均を地球の緯度帯別分位点で写す表を係数ファイルに書く)。

- 砂漠など: 年降水の順位を、地図データの群系(world-data.png のG。Azgaar番号)の乾きの順で決める(`noise.biome_rank`)。`terrain_desert.py` は地球の地形の幾何では説明できないことの検証。`apply` は world-data.png の群系を読む。

- 季節の寄せ(`season_gamma`): 月降水をγ乗して年降水に規格化し、雨季へ寄せる。`season_check.py`(結果 `season_check_result.txt`)で地球と比べる。持続 `RAIN_CONT` 既定0.8。

- 3本のサブエージェントの結果を統合(11-29。係数はすべて【仮】=採用中の案):
  - 連動: `daily_gen.py` の空間フィルターを、地球の同時相関から作った距離で減る式(有無は約650km・量は約230〜300km)に置換。`COUPLING=iso` で旧(等方ガウス1.5マス)。根拠は `coupling_stats.py` `coupling_fit.py` `coupling_ablate.py` `coupling_measure.py` と各 `coupling_*_result.txt`・`coupling_compare_sp31/32.txt`。試験版 `coupling_daily.py`(daily_gen.py は同じ内容)。
  - 海の月降水: `ocean_fit.py`(土台×倍率)・`ocean_noise.py`(地域の揺らぎの測定→`ocean_coef.json` の noise)・`ocean_apply.py <coef> <world-data.png> <陸のnpz> <出力> [seed]`(陸と海をつなぐ。`OCEAN_NOISE=0` で揺らぎなし)。海岸のつなぎ目は陸の `formula2_coef.json noise.coast_damp_km`(250)・海の `ocean_coef.json noise.coast_damp_km`(250)で、海岸から近い所の揺らぎを弱めた(環境変数 `COAST_DAMP_KM` で上書き)。
  - 海の毎日の雨: `ocean_daily.py`(GPCP 1DDで曲線・周期の力を当てはめ `ocean_daily_coef.json`)・`ocean_daily_gen.py`(世界地図の海の毎日の雨。`OCEAN_STRIDE` `OCEAN_G`)。
  - 季節風: `monsoon_*.py`。効果が小さく統合は見送り(成果物と結果は残す)。

- 異常係数(11-29。世界の異常気象=年・月ごとの降水の係数。魔力は含めない。係数は【仮】=採用中の案):
  - `anomaly_fit.py <earth05.npz> <gpcp.nc> anomaly_coef.json`: GPCP 月降水(1979〜2025)で、係数(=月降水÷平年)の分位点表(緯度帯×陸/海×平年の多さ)・月ごとの持続・年の共通部分・空間の広がりを測る。
  - `anomaly_gen.py test|world`: 発生器。`anomaly_coef(coef, 平年の月降水, 陸海, 緯度, 年数, seed)` で (年,12,h,w) の係数。`test`=地球の格子で地球と比較、`world`=世界地図で発生して地球と比較。
  - 日々の雨への接続: `ANOM_YEAR=<年の番号> python3 -I daily_gen.py run …`(海は `ocean_daily_gen.py`)でその年の係数を月降水にかける。
