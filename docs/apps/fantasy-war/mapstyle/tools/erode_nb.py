# 簡単な浸食の一回分(terra_gen.py から使う。numba で速くする)
# 手順(数式なし): ①海から低い順に陸をたどって窪みを埋めた面を作る ②その面で一番急に下る隣を流れ先にする
#   ③高い所から低い所へ、流れ込む面積を足し合わせる ④低い所から順に、集まる面積が大きいほど流れ先の高さに近づける(=深く削る)
import numpy as np, heapq
from numba import njit

@njit(cache=True)
def flow_erode(h, land, dx, dy, area, kdt, m):
    H, W = h.shape; N = H * W
    fill = h.copy(); done = np.zeros(N, np.bool_)
    heap = [(0.0, np.int64(0))]; heap.pop()
    for i in range(H):
        for j in range(W):
            p = i * W + j
            if not land[i, j]:
                done[p] = True
                coast = False
                for di in (-1, 0, 1):
                    for dj in (-1, 0, 1):
                        ii = i + di
                        if 0 <= ii < H and land[ii, (j + dj) % W]: coast = True
                if coast: heapq.heappush(heap, (fill[i, j], np.int64(p)))
    order = np.empty(N, np.int64); no = 0
    while len(heap) > 0:
        e, p = heapq.heappop(heap); i = p // W; j = p % W
        if land[i, j]:
            order[no] = p; no += 1
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                ii = i + di
                if ii < 0 or ii >= H or (di == 0 and dj == 0): continue
                jj = (j + dj) % W; q = ii * W + jj
                if done[q]: continue
                done[q] = True
                v = fill[ii, jj]
                if v <= e + 1e-3: v = e + 1e-3
                fill[ii, jj] = v
                heapq.heappush(heap, (v, np.int64(q)))
    rec = np.full(N, -1, np.int64); dist = np.ones(N)
    for k in range(no):
        p = order[k]; i = p // W; j = p % W; best = 0.0
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                ii = i + di
                if ii < 0 or ii >= H or (di == 0 and dj == 0): continue
                jj = (j + dj) % W
                d = np.sqrt((di * dy) ** 2 + (dj * 0.5 * (dx[i] + dx[ii])) ** 2)
                s = (fill[i, j] - fill[ii, jj]) / d
                if s > best: best = s; rec[p] = ii * W + jj; dist[p] = d
    A = np.empty(N)
    for i in range(H):
        for j in range(W): A[i * W + j] = area[i, j]
    for k in range(no - 1, -1, -1):
        p = order[k]
        if rec[p] >= 0: A[rec[p]] += A[p]
    out = h.copy()
    for k in range(no):
        p = order[k]; i = p // W; j = p % W; r = rec[p]
        if r < 0: continue
        ri = r // W; rj = r % W; hr = out[ri, rj] if land[ri, rj] else 0.0
        f = kdt * A[p] ** m / dist[p]
        hn = (fill[i, j] + f * hr) / (1.0 + f)
        out[i, j] = hn
    return out


@njit(cache=True)
def flow_acc(h, land, dx, dy, area):
    """流れの道(部品の共通の道具 12-07): 窪みを埋めた面で一番急に下る隣を流れ先にし、集まる面積(km2)を足す。
    返す: A(集水面積・平らな並び H*W)・rec(流れ先の番号。海岸では海の画素の番号が入る。流れ先が無い所は-1)・order(低い順の陸の番号・no個)・no"""
    H, W = h.shape; N = H * W
    fill = h.copy(); done = np.zeros(N, np.bool_)
    heap = [(0.0, np.int64(0))]; heap.pop()
    for i in range(H):
        for j in range(W):
            p = i * W + j
            if not land[i, j]:
                done[p] = True
                coast = False
                for di in (-1, 0, 1):
                    for dj in (-1, 0, 1):
                        ii = i + di
                        if 0 <= ii < H and land[ii, (j + dj) % W]: coast = True
                if coast: heapq.heappush(heap, (fill[i, j], np.int64(p)))
    order = np.empty(N, np.int64); no = 0
    while len(heap) > 0:
        e, p = heapq.heappop(heap); i = p // W; j = p % W
        if land[i, j]:
            order[no] = p; no += 1
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                ii = i + di
                if ii < 0 or ii >= H or (di == 0 and dj == 0): continue
                jj = (j + dj) % W; q = ii * W + jj
                if done[q]: continue
                done[q] = True
                v = fill[ii, jj]
                if v <= e + 1e-3: v = e + 1e-3
                fill[ii, jj] = v
                heapq.heappush(heap, (v, np.int64(q)))
    rec = np.full(N, -1, np.int64)
    for k in range(no):
        p = order[k]; i = p // W; j = p % W; best = 0.0
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                ii = i + di
                if ii < 0 or ii >= H or (di == 0 and dj == 0): continue
                jj = (j + dj) % W
                d = np.sqrt((di * dy) ** 2 + (dj * 0.5 * (dx[i] + dx[ii])) ** 2)
                s = (fill[i, j] - fill[ii, jj]) / d
                if s > best: best = s; rec[p] = ii * W + jj
    A = np.empty(N)
    for i in range(H):
        for j in range(W): A[i * W + j] = area[i, j]
    for k in range(no - 1, -1, -1):
        p = order[k]
        if rec[p] >= 0: A[rec[p]] += A[p]
    return A, rec, order, no
