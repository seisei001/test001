"""ケッペン-ガイガー分類(Peel ら2007の基準)。月ごとの気温(12,H,W ℃)と月降水(12,H,W mm/月)・緯度から、気候クラスを返す。
基準: E=最暖月<10℃(ET:0℃超・EF:以下)/ B=年降水<10×Pth(BW:5×Pth未満・BS)・Pth=2×年平均気温(冬に70%以上)・+28(夏に70%以上)・+14(その他)/ A=最寒月≥18℃(f:最乾月≥60mm・m:最乾月≥100−年降水/25・w)/
C=最暖月>10℃・最寒月0〜18℃・D=最寒月≤0℃(第2文字 s:夏の最乾月<40mmかつ冬の最湿月の1/3未満・w:冬の最乾月<夏の最湿月の1/10未満・f。第3文字 a:最暖月≥22℃・b:10℃超の月が4か月以上・c・d:最寒月<−38℃)。夏=暖かい側の6か月。"""
import numpy as np
NAMES = ['Af','Am','Aw','BWh','BWk','BSh','BSk','Csa','Csb','Csc','Cwa','Cwb','Cwc','Cfa','Cfb','Cfc','Dsa','Dsb','Dsc','Dsd','Dwa','Dwb','Dwc','Dwd','Dfa','Dfb','Dfc','Dfd','ET','EF']
JA = {'Af':'熱帯雨林','Am':'熱帯モンスーン','Aw':'サバンナ','BWh':'暑い砂漠','BWk':'寒い砂漠','BSh':'暑い草原(ステップ)','BSk':'寒い草原(ステップ)','Csa':'地中海(暑夏)','Csb':'地中海(温夏)','Csc':'地中海(冷夏)','Cwa':'温暖冬乾(暑夏)','Cwb':'温暖冬乾(温夏)','Cwc':'温暖冬乾(冷夏)','Cfa':'温暖湿潤','Cfb':'西岸海洋性','Cfc':'亜寒帯海洋性','Dsa':'冷帯夏乾(暑夏)','Dsb':'冷帯夏乾(温夏)','Dsc':'冷帯夏乾(冷夏)','Dsd':'冷帯夏乾(極寒)','Dwa':'冷帯冬乾(暑夏)','Dwb':'冷帯冬乾(温夏)','Dwc':'冷帯冬乾(冷夏)','Dwd':'冷帯冬乾(極寒)','Dfa':'冷帯湿潤(暑夏)','Dfb':'冷帯湿潤(温夏)','Dfc':'冷帯(亜寒帯)','Dfd':'冷帯(極寒)','ET':'ツンドラ','EF':'氷雪'}
def classify(T, P, lat):
    """T,P: (12,H,W)。戻り: クラス番号(H,W)・NAMESの添字"""
    _, H, W = T.shape; Tn = T.min(0); Tx = T.max(0); mat = T.mean(0); pa = P.sum(0)
    north = (lat > 0)[:, None] * np.ones((1, W), bool)
    summer_idx = np.where(north, 1, 0)       # 北=4〜9月(添字3〜8)・南=10〜3月。暖かい側の6か月で決める
    warm = np.zeros((H, W), bool)
    mA = np.arange(12); aj = (mA >= 3) & (mA <= 8)                                  # 4〜9月
    tA = T[aj].mean(0); tO = T[~aj].mean(0); summerA = tA >= tO                  # 4〜9月のほうが暖かい=その格子の夏
    S = np.where(summerA[None], aj[:, None, None], ~aj[:, None, None])            # 夏の月(12,H,W)
    Ps = np.where(S, P, np.nan); Pw = np.where(~S, P, np.nan)
    Psum = np.nansum(np.where(S, P, 0), 0); Pwin = np.nansum(np.where(~S, P, 0), 0)
    Psmin = np.nanmin(Ps, 0); Psmax = np.nanmax(Ps, 0); Pwmin = np.nanmin(Pw, 0); Pwmax = np.nanmax(Pw, 0)
    pth = 10 * np.where(Pwin >= 0.7 * pa, 2 * mat, np.where(Psum >= 0.7 * pa, 2 * mat + 28, 2 * mat + 14))
    code = np.full((H, W), -1, int); ix = {n: i for i, n in enumerate(NAMES)}
    E = Tx < 10; code[E & (Tx > 0)] = ix['ET']; code[E & (Tx <= 0)] = ix['EF']
    B = ~E & (pa < pth); hot = mat >= 18
    code[B & (pa < 0.5 * pth) & hot] = ix['BWh']; code[B & (pa < 0.5 * pth) & ~hot] = ix['BWk']
    code[B & (pa >= 0.5 * pth) & hot] = ix['BSh']; code[B & (pa >= 0.5 * pth) & ~hot] = ix['BSk']
    A_ = ~E & ~B & (Tn >= 18); pmin = P.min(0)
    code[A_ & (pmin >= 60)] = ix['Af']; code[A_ & (pmin < 60) & (pmin >= 100 - pa / 25)] = ix['Am']; code[A_ & (pmin < 60) & (pmin < 100 - pa / 25)] = ix['Aw']
    CD = ~E & ~B & ~A_; isC = CD & (Tn > 0); isD = CD & (Tn <= 0)
    s_ = (Psmin < 40) & (Psmin < Pwmax / 3); w_ = (Pwmin < Psmax / 10); second = np.where(s_ & w_, np.where(Psum > Pwin, 'w', 's'), np.where(s_, 's', np.where(w_, 'w', 'f')))
    nwarm = (T > 10).sum(0); third = np.where(Tx >= 22, 'a', np.where(nwarm >= 4, 'b', np.where(Tn < -38, 'd', 'c')))
    for grp, m in (('C', isC), ('D', isD)):
        for sec in 'swf':
            for th in 'abcd':
                nm = grp + sec + th
                if nm in ix: code[m & (second == sec) & (third == th)] = ix[nm]
    code[(code < 0) & CD & isC] = ix['Cfc']; code[(code < 0) & CD & isD] = ix['Dfc']
    return code
def shares(code, area, mask=None):
    m = np.ones(code.shape, bool) if mask is None else mask; tot = (area * m).sum(); g = {}
    for gname in 'ABCDE':
        k = np.array([n.startswith(gname) for n in NAMES]); g[gname] = (area * m * (code >= 0) * k[np.maximum(code, 0)]).sum() / tot * 100
    return g
