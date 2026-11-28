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
