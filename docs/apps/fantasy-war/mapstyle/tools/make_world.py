# 世界を「ゼロから」作る一本のアプリ(11-23 22:57 ユーザー指示:毎回ゼロから全ての実装を行い、データは塗り替え。12-07 地形はPWGから自前の terra_gen.py へ)
# 12-05 一本化(ユーザー「アプリとして統合して」・計画 docs/apps/sekai-hex/design/world_pipeline_plan.md):
#   段1 地形(PWGの球体→2:1に展開・実標高を同じ切れ目で terrain.npz)
#   段2 気候の基本値(月ごとの中心と分散 climate_base.npz)・段3 水の層(water.npz。地図と別)・段4 土地の種類(気候区分・群系)→ map.npz(その場が何か)
#   段5 魔力・地脈(mana_vein2)→ 魔力の層 magic.npz・pools.json(地図データ 12-06)・段6〜8 経済・人口動態・交通網(未設計のため、まだ無い)
#   段9 絵(気候の群系・水の層の湖と川を読んで、平坦な絵→ローポリ→UV→3D表示 world3d.html 用ファイル)
# 世界フォルダ: <作業場所>/sp<seed>/ に world.json(段ごとの入力の印・秒数・ファイル一覧)と各段の出力。
# 使い方: python3 -I make_world.py <seed> [<seed> ...] [--planet-km 40075] [--keep](--keep=入力が変わっていない段は作り直さない。既定は毎回ゼロから)
#   環境変数 FM_PWG_DIR=PWGのリポジトリ, FM_WORK=作業場所, FM_PINS='{"planetSize":8192,...}'
import sys, os, shutil, subprocess, time, json, hashlib
T = os.path.dirname(os.path.abspath(__file__)); CG = os.path.join(os.path.dirname(T), 'climate_gauss')
PWG = os.environ.get('FM_PWG_DIR', '/tmp/claude-0/pwg')                     # davudk/procedural-world-generation
WORK = os.environ.get('FM_WORK', '/tmp/claude-0/mkworld')
PINS = os.environ.get('FM_PINS', '{"planetSize":8192,"landFraction":0.3,"continentCount":[5,7]}')   # PWGで形を作る時の細かさ(浸食が1マス2〜4km前提のため8192で作る)。陸約3割・大陸5〜7(12-06 22:18 ユーザー「地球に近い形に」・旧=陸5割・大陸3 11-17)。星の大きさは下の --planet-km
# 星の大きさ=地球と同じ(周長40075km・11-20確定・11-22 03:43再確認)。12-06 ユーザー指摘で、私が8192kmにしていたのを戻した。PWGの形はそのまま地球の大きさに当てはめる
# 12-07 05:49 ユーザー「最初から作ってみよう」: 地形はPWGをやめ、自前(terra_gen.py=パンゲアの分裂を真似てガウスで散らす+簡単な浸食)で作る。PWGは辞書として残す(FM_GEN=pwg で旧の作り方)
GEN = os.environ.get('FM_GEN', 'terra'); LAND = float(os.environ.get('FM_LAND', '0.29'))   # 陸の割合(地球=約29%)
def ensure_numba():
    try: import numba
    except ImportError: subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'numba'])
def sh(cmd, cwd=None, env=None, log=None):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, env=env)
    if log: open(log, 'w', encoding='utf-8').write(r.stdout + '\n' + r.stderr)
    if r.returncode: print(r.stdout[-800:], r.stderr[-1500:]); raise SystemExit('失敗: ' + ' '.join(cmd[:3]))
    return r.stdout
def ensure_pwg():
    if not os.path.isdir(os.path.join(PWG, '.git')): sh(['git', 'clone', '--depth', '1', 'https://github.com/davudk/procedural-world-generation.git', PWG])
    if not os.path.isdir(os.path.join(PWG, 'node_modules')): sh(['npm', 'ci'], cwd=PWG)
def mark(paths):                                   # 入力の印(ファイルの中身の指紋)
    h = hashlib.sha256()
    for p in paths:
        if os.path.isdir(p): p = sorted(os.path.join(p, f) for f in os.listdir(p))
        for q in (p if isinstance(p, list) else [p]):
            if os.path.isfile(q): h.update(open(q, 'rb').read())
            else: h.update(str(q).encode())
    return h.hexdigest()[:16]
class World:
    def __init__(s, seed, pkm, keep):
        s.seed, s.pkm, s.keep = seed, pkm, keep; s.dir = os.path.join(WORK, 'sp%d' % seed); s.jp = os.path.join(s.dir, 'world.json')
        if not keep: shutil.rmtree(s.dir, ignore_errors=True)
        os.makedirs(s.dir, exist_ok=True)
        s.j = json.load(open(s.jp)) if (keep and os.path.exists(s.jp)) else {'seed': seed, 'planet_km': pkm, 'size': [1400, 700], 'km_per_px': pkm / 1400, 'stages': {}}
    def stage(s, name, inputs, outputs, fn):
        m = mark(inputs + [str(s.pkm), str(s.seed)]); old = s.j['stages'].get(name, {})
        if s.keep and old.get('mark') == m and all(os.path.exists(o) for o in outputs):
            print('段 %s: 入力が同じなので作り直さない' % name); return
        t = time.time(); info = fn() or {}
        s.j['stages'][name] = {'mark': m, 'sec': round(time.time() - t, 1), 'out': [os.path.relpath(o, s.dir) for o in outputs]} | info
        print('段 %s: %.0f秒' % (name, time.time() - t), info if info else '')
        json.dump(s.j, open(s.jp, 'w'), ensure_ascii=False, indent=1)
def gen(seed, out):
    src = open(os.path.join(T, 'pwg_sphere_probe3.ts'), encoding='utf-8').read().replace('Math.max(...rg.strahler)', 'rg.strahler.reduce((a: number, b: number) => Math.max(a, b), 0)')   # 川が多いと展開で落ちるため
    p = os.path.join(PWG, 'metrics', '_mk_probe.ts'); open(p, 'w', encoding='utf-8').write(src)
    sh(['npx', 'tsx', p, str(seed), PINS, os.path.join(out, 'r%d' % seed)], cwd=PWG)
def build(seed, pkm, keep):
    w = World(seed, pkm, keep); d = w.dir; raw = os.path.join(d, 'pwg'); os.makedirs(raw, exist_ok=True); pre = os.path.join(raw, 'r%d' % seed)
    py = [sys.executable, '-I']; env = dict(os.environ, PLANET_KM=str(pkm))
    # 段1 地形
    if GEN == 'pwg': w.stage('1_PWG', [os.path.join(T, 'pwg_sphere_probe3.ts'), PINS], [pre + '_elev.bin'], lambda: gen(seed, raw))
    else: w.stage('1_地形生成', [os.path.join(T, 'terra_gen.py'), os.path.join(T, 'erode_nb.py'), str(LAND)], [pre + '_elev.bin'],
                  lambda: json.loads(sh(py + [os.path.join(T, 'terra_gen.py'), str(seed), pre, '--land', str(LAND), '--planet-km', str(pkm)]).strip().splitlines()[-1]))
    tz, td = os.path.join(d, 'terrain.npz'), os.path.join(d, 'terrain')
    def terrain():
        sh(py + [os.path.join(T, 'pwg_sphere_convert.py'), pre, td, 'worldsp%d' % seed, str(seed)], cwd=d, env=dict(env, FM_TERRAIN_ONLY='1', FM_TERRAIN_NPZ=tz))
        import numpy as np; z = np.load(tz); return {'切れ目の列': int(z['cut_col']), '陸の割合': round(float((~z['sea']).mean()), 3)}
    w.stage('1_地形', [pre + '_elev.bin', pre + '_biome.bin', pre + '_water.bin', os.path.join(T, 'pwg_sphere_convert.py')], [tz, os.path.join(td, 'world-data.png')], terrain)
    # 段2〜4 気候の基本値・水の層・土地の種類
    cd = os.path.join(d, 'climate')
    def climate():
        o = sh(py + [os.path.join(CG, 'climate_world.py'), os.path.join(td, 'world-data.png'), cd, '--planet-km', str(pkm), '--seed', str(seed), '--terrain', tz], cwd=CG, env=env, log=os.path.join(d, 'log_climate.txt'))
        return {'気候': json.load(open(os.path.join(cd, 'timing.json'))), '水': [l for l in o.splitlines() if l.startswith(('湖', '川(', '氷河'))]}
    w.stage('2_気候と水', [tz, os.path.join(td, 'world-data.png'), CG], [os.path.join(cd, f) for f in ('climate_base.npz', 'water.npz', 'map.npz', 'world-data.png', 'koppen.npz')], climate)
    # 段5 魔力・地脈
    md = os.path.join(d, 'mana'); os.makedirs(md, exist_ok=True)
    w.stage('5_魔力と地脈', [os.path.join(cd, 'world-data.png'), os.path.join(T, 'mana_vein2.py')], [os.path.join(md, 'sp%d_mana2_fields.npz' % seed)],
            lambda: {'結果': sh(py + [os.path.join(T, 'mana_vein2.py'), cd, os.path.join(md, 'sp%d' % seed), str(seed)], cwd=T).strip().splitlines()[-1:]})
    w.stage('5_魔力の層', [os.path.join(md, 'sp%d_mana2_fields.npz' % seed), os.path.join(cd, 'map.npz'), os.path.join(T, 'magic_layer.py')], [os.path.join(d, 'magic.npz'), os.path.join(d, 'pools.json')],
            lambda: {'結果': sh(py + [os.path.join(T, 'magic_layer.py'), os.path.join(md, 'sp%d' % seed), os.path.join(cd, 'map.npz'), d], cwd=T).strip().splitlines()[-1:]})
    # 段6 経済の素(12-07 ユーザー「進めて」・計画書 §10): 食べ物の量(月ごと)・自然の恵み・狩り・水運への近さ・要所の候補・魔力の恵み
    w.stage('6_経済の素', [os.path.join(cd, 'climate_base.npz'), os.path.join(cd, 'water.npz'), os.path.join(d, 'magic.npz'), os.path.join(T, 'econ_base.py')], [os.path.join(d, 'econ.npz'), os.path.join(d, 'nodes.json')],
            lambda: json.loads(sh(py + [os.path.join(T, 'econ_base.py'), d], cwd=T).strip().splitlines()[-1]))
    # 段8 交通網: まだ作らない(計画書 §9)。段7 国の原型は絵の後(確認の絵に重ねるため)
    w.j['stages'].pop('6-8_経済・人口・交通網', None); w.j['stages'].pop('7-8_人口・交通網', None); w.j['stages']['8_交通網'] = {'状態': 'まだ作らない'}
    # 段9 絵(気候と水の層を読む)→ 3D表示のファイルとハブへの配置
    def draw():
        os.environ['FM_CLIMATE_DIR'] = cd; os.environ['PLANET_KM'] = str(pkm); sys.path.insert(0, T); import build_world
        build_world.build(raw, seed, os.path.join(d, 'draw'))
    w.stage('9_絵', [os.path.join(cd, 'world-data.png'), os.path.join(cd, 'water.npz'), os.path.join(cd, 'map.npz'), os.path.join(T, 'pwg_sphere_convert.py'), os.path.join(T, 'water_layer.py')],
            [os.path.join(d, 'draw', 'world-picture.png')], draw)
    # 段7 人口と国の原型(12-09 ユーザー「土台のデータから人口を出して国の原型をつくり、初期世界地図をつくる」・精緻にしない)
    w.stage('7_国の原型', [os.path.join(d, 'econ.npz'), os.path.join(d, 'nodes.json'), os.path.join(T, 'nations_proto.py')], [os.path.join(d, 'nations.npz'), os.path.join(d, 'nations.json')],
            lambda: json.loads(sh(py + [os.path.join(T, 'nations_proto.py'), d], cwd=T).strip().splitlines()[-1]))
    nv = os.path.join(d, 'nations_overlay.png')                                       # 国境と首都を3D表示へ(重ねる層・地図の絵には塗らない)
    if os.path.exists(nv): shutil.copy(nv, os.path.join(os.path.dirname(os.path.dirname(T)), 'w3d', 'worldsp%d_nations.png' % seed))
    ov = os.path.join(d, 'magic_overlay.png')                                         # 魔力の層を3D表示へ(地脈と魔力だまり・重ねる層 12-06)
    if os.path.exists(ov): shutil.copy(ov, os.path.join(os.path.dirname(os.path.dirname(T)), 'w3d', 'worldsp%d_magic.png' % seed))
    w.j['files'] = sorted(os.path.relpath(os.path.join(a, f), d) for a, _, fs in os.walk(d) for f in fs)
    json.dump(w.j, open(w.jp, 'w'), ensure_ascii=False, indent=1)
def main(a):
    pkm = float(a[a.index('--planet-km') + 1]) if '--planet-km' in a else 40075.0; keep = '--keep' in a
    seeds = [int(x) for i, x in enumerate(a) if x.lstrip('-').isdigit() and not (i and a[i - 1] == '--planet-km')] or [31, 32]
    t0 = time.time(); ensure_pwg() if GEN == 'pwg' else ensure_numba(); os.makedirs(WORK, exist_ok=True)
    for s in seeds: build(s, pkm, keep)
    print('全体 %.0f秒。世界フォルダ: %s/sp<seed>/(world.json が目次)。3D: w3d/worldsp<seed>.*' % (time.time() - t0, WORK))
if __name__ == '__main__':
    main(sys.argv[1:])
