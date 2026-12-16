# 動的メンバー部品コンテナ（注文部品）

12-17 ユーザー指示「動的メンバクラスにして何にでも使えるコンテナ」「部品を作る何かが
要求してきたら作って渡す仕組み」「その設計と仕組みを作りハブの皆が見える所に置いて
使い回せるようにしよう」。

項目: items.json `m-partcontainer`（親 `m-partspec`）。
実装: `part_container.js`（器と登録簿）・`part_kinds.js`（作り手の登録）。
検証: `verify_part_container.mjs`（リポジトリ外の作業フォルダ。node で全部合格）。

## なぜ要るか

今の部品は「作って並べておく」方式で、部品表（KITDEF）に全部登録して使う側が選ぶ。
旗は文化×種で何万通りもあるので、並べる方式では登録できない。家・城・街の物も
クラス化が決まっていて（12-16 ユーザー指示）、種と条件からその場で組む物が増えている。

そこで、登録するのは部品そのものではなく**作り手**にし、使う側が要求したら
その場で作って渡す。器（`Part`）は種類によらず共通で、中身の作り方だけが種類ごとに違う。

## 器の使い方（使う側）

```js
import {Part, listPartKinds} from './part_container.js';
import './part_kinds.js';   // 作り手の登録。kits.js 経由でも読まれる

const p = new Part({kind:'flag', culture:'jp', seed:42}); // 器だけ。中身はまだ作らない
p.placements();   // [{key,x,y,z,ry,rx,mat}] 既存の collect / checkHouse にそのまま渡せる
p.describe();     // 「白地・斜め帯(赤)・金の扇・大紋章・竿頭は扇」
p.signature();    // 見分けの署名（並んだ時に似た物を避ける判定に使う）
p.triangles();    // 三角形の数
p.recipe();       // 組み合わせ表（JSON）の形
p.validate();     // 条件・上限・速さ。{geo,mats,checkHouse} を渡すと K1〜K9 も
JSON.stringify(p);          // 保存は要求だけ {"kind":"flag","culture":"jp","seed":42,"version":1}
Part.fromJSON(json);        // 同じ物に戻る
listPartKinds();            // 登録済みの作り手と条件の一覧
```

入れ子は `group` 種類で書く。器の中に器が入る。

```js
new Part({kind:'group', children:[
  {request:{kind:'house', id:'f_yurt', seed:3}},
  {request:{kind:'flag', culture:'jp', seed:42}, at:[3.5,0,0], ry:30}]});
```

## 決まり（作り手が守ること）

1. **決定的**: 同じ要求には必ず同じ物。乱数は種からだけ作る。
2. **一瞬**: 器の作成は条件の検証だけ。中身の生成も目安 1 ミリ秒未満
   （旗は実測、器だけ約1.6マイクロ秒、生成込み約24マイクロ秒）。
3. **版**: 作り手を改良したら `version` を上げ、古い版は残す。要求に版が入るので、
   既存の国の旗・家が勝手に変わらない。対応しない版は黙って新しい物を作らずエラー。
4. **条件は作る前に弾く**: 型・必須・列挙・範囲を作り手が宣言し、器が検証する。
   知らない条件も弾く（打ち間違いを黙って無視しない）。
5. **上限**: 三角形の上限を作り手が宣言し、超えたら器が弾く。
6. **材料キーだけ**: placements の部品は既存の部品表の物を使い、色は材料キーと
   `mat` の差し替えで表す（Unity式の決まり。K6）。
7. **原点と向き**: 種類ごとに文書化する（旗=竿の根元、家=地面の真ん中、表は +Z）。

## 作り手の足し方（新しい種類を作る人へ）

`part_kinds.js` に1つ足すだけ。器・作業台・地図は変えなくてよい。

```js
registerPartKind('tree', {version:1, name:'木',
  conditions:{culture:{type:'string', required:true, enum:[...]},
              seed:{type:'integer', default:1}},
  limits:{maxTriangles:300, maxMicros:1000},
  note:'原点は幹の根元。',
  make(req){ return {placements, describe, signature, triangles, name, recipe, model}; }});
```

`make` が返す物: `placements`（必須）、`describe`、`signature`、`triangles`、
`name`、`recipe`（無ければ器が placements から組み立て表を作る）、
`model`（K8 の写真と常識の記録。recipe に入る）。

## 今ある作り手

| 種類 | 版 | 条件 | 中身 |
|---|---|---|---|
| `flag` | 1 | culture（22文化）・seed | 旗。`flag_parts.js` の Flag を包んだ物 |
| `house` | 1 | id（組む決まりのある家）・seed | 家。`fantasy_kit1.js` の assemble を包んだ物。kits.js を先に読むと town_kit の家も増える |
| `group` | 1 | children（要求+置き場所の並び） | 入れ子。器の中に器 |

## 既存のクラスとの関係（依頼）

家（`house_build.js` BuildingClass）・城（`castle_class.js`）・街の物
（`townpart_class.js` makeTownPart）は、それぞれの担当の持ち分で、すでに
「種と条件から組む」形になっている。この器はそれらを置き換える物ではなく、
**共通の受け口**として包むための物。包む作業は各担当への依頼とする:

- 城: `kind:'castle'`（文化・種・型）で包む。城の部品は選んだ時に読む決まりなので、
  読み込みの遅延と合わせる必要がある。
- 街の物: `kind:'townpart'`（種類・種・形）。形（線・多角形）は条件として渡す。
- 組み合わせ表の家（recipes/*.json）: 読み込みが非同期なので、表を先に読み込んで
  渡す形か、器に非同期の生成を足すかが要る。今は包んでいない。
- 作業台: 旗タブ（文化と種を選んで見る・同文化20本の見分け表示）は、
  作業台の持ち主の範囲。新しい確認ページは作らない決まり（12-14）に従い、
  タブとして足す依頼とする。今は部品タブと組み合わせ表（flag_<文化>.json）で見られる。
- 材料キー: 旗の色キーと布の仮キーは `flag_parts.js` 内の仮置き。
  共通の表（parts_common.js）への移行は統合担当への既存の依頼のまま。

## 世界地図への置き方（次の段）

国ごとに要求（文化・種・版）だけを保存し、地図を開く時に器から作る。
似た旗は `Flag.assign` の見分け保証で種をずらし、ずれた後の種を保存する。
大きさ（竿4.2m）は世界層の記号としての目安で、配置そのものは未実装。

## 限界

- 作業台の画面・iPhone・世界地図への配置は未確認（node の検証のみ）。
- `house` は組む決まりのある家だけ。組み合わせ表の家と城・街の物は未包み（上の依頼）。
- 生成の速さの上限は目安で、超えても警告どまり（三角形の上限は弾く）。
