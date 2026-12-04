"""気温から潜在蒸発(空気が水を蒸発させる最大の量・mm)を出す簡易式(項目4・12-04)。
考え方=『暖かいほど・昼が長いほど・空気の含める水蒸気が多いほど蒸発しやすい』(ハモン式の考え方・自前で実装)。
  日の潜在蒸発 = K × 0.1651 × (昼の長さ÷12時間) × 飽和水蒸気密度(気温から)。0℃以下は0。
  Kは地球の陸の水収支(蒸発÷降水≒0.66)に1回だけ合わせた定数(pet_test.py で求める)。
入力=日または月の平均気温(℃)・緯度。標高は気温に入っている。"""
import numpy as np
K_DEFAULT = 1.0
def daylength_h(lat, doy):
    d = np.deg2rad(23.44) * np.sin(2 * np.pi * (np.asarray(doy) - 80) / 365.0)
    x = -np.tan(np.deg2rad(lat))[..., None] * np.tan(d); return 24 / np.pi * np.arccos(np.clip(x, -1, 1))
def pet_daily(T, lat, doy, K=None):
    """T: (..., 日) ℃  lat: (...)  doy: (日,) → (..., 日) mm/日"""
    K = K_DEFAULT if K is None else K
    Tp = np.maximum(T, 0.0); es = 6.108 * np.exp(17.26939 * Tp / (Tp + 237.3)); rho = 216.7 * es / (Tp + 273.3)
    return K * 0.1651 * daylength_h(lat, doy) / 12.0 * rho * (T > 0)
