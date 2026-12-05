"""星の大きさ(12-05 ユーザー「気候を地図の大きさに合わせる」)。地表の距離(海からの距離・湿気の運び・還元・陸の大陸性)は km で測り、この値で度→km に直す。
環境変数 PLANET_KM=星の周長(km)。既定=地球 40075km(地球の検証用)。sp31 の世界は 8192km(世界生成の確定)。
大気の模様の大きさ(風の帯・季節風・揺らぎの広がり)は星に対する割合(度)のまま=地球の表をそのまま使う。"""
import os
PLANET_KM = float(os.environ.get('PLANET_KM', '40075'))
KM_PER_DEG = PLANET_KM / 360.0

# 高さ(m)(12-05 ユーザー「海の陸地の高さがあるでしょ」): 地図データのRは高さの見せ方に合わせた変換(94%点で折れ曲がる・ぼかしあり)で、mに戻せない。
# 環境変数 ELEVNPY=元の地形の高さ(m・陸は正・海底は負・地図データと同じ向きと大きさ)があればそれを使う。無ければ R から直線で(陸 R≥51 を 0〜HMAX m・既定7000=地球の検証用の取り決め)。
import numpy as _np
def height_m(R, land, shape=None):
    """R: 地図データのR(全解像度)・land: その陸海・shape: 欲しい大きさ(半分など)。戻り=(高さm・陸は0以上・海は海底(元の地形があれば)/0)"""
    p = os.environ.get('ELEVNPY')
    if p and os.path.exists(p):
        e = _np.load(p).astype(_np.float32)
    else:
        e = _np.where(land, (R.astype(_np.float32) - 51) / 204.0 * float(os.environ.get('HMAX', '7000')), 0.0).astype(_np.float32)
    if shape is not None and e.shape != tuple(shape):
        fy, fx = e.shape[0] // shape[0], e.shape[1] // shape[1]; e = e[:shape[0] * fy, :shape[1] * fx].reshape(shape[0], fy, shape[1], fx).mean((1, 3))
    return e
