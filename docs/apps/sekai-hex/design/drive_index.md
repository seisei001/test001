# 保管庫の索引(Googleドライブ「ファンタジー世界戦争/世界データ」の入口)
最終更新: 2026-12-05 21:4x(Claude)。保管庫に何かを足したら、必ずこの索引を更新する(ドライブの「00_索引」とリポジトリ docs/apps/sekai-hex/design/drive_index.md の両方)。

## 戻し方(共通)
- 分割ファイル(.part00, .part01 …)は番号順につなげてから展開する: cat 名前.tar.xz.part* > 名前.tar.xz → tar xJf 名前.tar.xz
- 分割の大きさ=2,900,000バイト(コネクタで送れる大きさ)。

## 一覧
| 置き場所 | 名前 | 中身 | 使い道 | 日付 |
|---|---|---|---|---|
| 世界データ直下 | 球体PWG_seed31_生データ_2026-11-23.tar.xz.part00〜03 | PWGの球体世界 seed31 の生データ(r31_*.bin: 標高・群系・海陸・川・湖など) | 世界地図(build_world.py)の入力。make_world.py で毎回作り直せる | 11-23 |
| 世界データ直下 | 球体PWG_seed32_生データ_2026-11-23.tar.xz.part00〜03 | 同 seed32 | 同上 | 11-23 |
| 世界データ直下 | 世界データ_自作5/PWG5/Azgaar5_…_2026-11-20.zip | 旧方式の世界データ(world-data.png など)各5世界 | 過去の試作(辞書) | 11-20 |
| 2026-12-05_気候と水 | 気候の道具の表_2026-12-05.tar.xz.part00〜01 | climate_gauss/cache の表: temp_tables.pkl・tp_anom_tab.npz・wind_daily_tab.npy・snow_fb_norm.npy・wind_gen_tab.npz・wind_gen_monsoon_gain.npy・wind_thermal.json(簡易な表)/season_rf_all.joblib・earth_ref.npz(簡易でない・置き換え予定)/obs.npz(地球の観測の要約・検証用)/runs.json(地球の検証の記録) | 気候シミュレーターが世界を作る時に読む表と、地球の検証用 | 12-05 |
| 2026-12-05_気候と水 | 世界sp31_気候と水_2026-12-05.tar.xz.part00〜15 | 世界sp31(周長8192km・実標高)の気候と水の結果: world-layers.npz(地面・水面・水の種類・川の流量・幅・深さ・川底・流れ先・氷・雪・海氷・群系)/elev_m.npy(実標高 m)/koppen.npz・biome_koppen.npy(気候区分・群系)/world_wind.npz(月ごとの風)/world_temp_az.npy(月ごとの気温)/annual_*.npy(年雨量)/temp_spring_delta.npy/絵(png)/記録(log・timing)/PWG生データ_seed31(s31_elev.bin=実標高の生データ・s31_*.bin=PWGの気候の素・pwg_aligned.npz) | 段1〜4の今の結果の控え。s31_elev.bin はここにしか無い | 12-05 |

## 入れていないもの(理由)
- 毎日の雨・気温・風(world_rain/world_temp/world_wind_daily): 確定12-05 21:31「世界ごとに毎日の雨は持たない」。必要なら基本値+膜から作り直せる。
- 地球の観測の生データ(約1.6GB・NetCDF): 公開データで取り直せる。出典= NCEP/NCAR再解析(気温・風・湿度・可降水量 日平均)/GPCP 日降水 v1.3(1996〜)/GPCP 月降水/CPC 陸の日降水。取り直しの手順は climate_gauss の各 *_test.py・dist_data.py。
- 地球の途中の表(tp_anom.npz 43MB・season_rf.pkl 18MB): 観測から作り直せる中間物。
- 経済の素の試作(econ-layers.npz・nodes.json): 作りかけ(保留中・コードは git stash)。
- 世界sp32 の実標高の生データ: 作業場所に無い(make_world.py で作り直す必要あり)。
