# SKY CORE — 敵キャラクター管理一覧（ID / 名前）

今後のバランス調整や挙動変更の際に、**コードID（例: `E06`, `B02`）** または **英語名 / 日本語名** で指示するためのリファレンスです。
数値 `type`（`0`〜`14`）はマルチプレイ通信互換のためそのまま維持し、コード内では `C.ENEMY_ID.*` 定数と `C.ENEMY_CATALOG`（[js/config.js](js/config.js)）を一元管理の正としています。

---

## 通常敵（`E01` 〜 `E08`）

| コードID | `type` | 定数 (`C.ENEMY_ID.*`) | 名称（英 / 日） | 見た目 | 登場ステージ | 基本HP | 半径 | 基本スコア | 移動・攻撃の特徴 |
| --- | ---: | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| **`E01`** | `0` | `SCOUT_DRONE` | Scout Drone / スカウトドローン | 赤い八面体 | LV1+ | 45 | 0.95 | 120 | 中距離を左右移動しつつ単発弾を射撃 |
| **`E02`** | `1` | `CHARGER_CUBE` | Charger Cube / チャージャーキューブ | 橙赤の装甲立方体 | LV1+ | 75 | 1.10 | 160 | 射撃なしで高速突進し接触ダメージ（16） |
| **`E03`** | `2` | `SNIPER_SENTINEL` | Sniper Sentinel / スナイパーセンチネル | 紫の三角柱 | LV1+ | 60 | 1.05 | 220 | 高高度ホバー・0.7秒チャージ後に高速狙撃弾 |
| **`E04`** | `5` | `THORN_WEAVER` | Thorn Weaver / ソーンウィーバー | 緑のコア＋回転トゲ刃 | LV2 / LV5 / LV6 | 72 | 1.08 | 190 | 俊敏な横跳び移動＋水平3方向トゲ弾 |
| **`E05`** | `8` | `CANOPY_STALKER` | Canopy Stalker / キャノピーストーカー | 羽ばたく緑〜黄緑の襲撃機 | LV2 / LV5 / LV6 | 46 | 1.05 | 210 | 高速ジグザグ突進＋接触ダメージ＆2連毒弾 |
| **`E06`** | `6` | `MAGMA_LASER_STRIKER` | Magma Laser Striker / マグマレーザーストライカー | 黒曜石リング＋溶岩砲塔 | LV3 / LV6 | 86 | 1.25 | 260 | 中高高度旋回・0.45秒チャージ後に 8.5m 棒レーザー |
| **`E07`** | `10` | `SOLAR_SCARAB` | Solar Scarab / ソーラースカラベ | 金色の甲虫コア＋翼 | LV4 / LV6 | 94 | 1.20 | 280 | 滑空旋回・0.45秒チャージ後に金レーザー2本＋中央弾 |
| **`E08`** | `12` | `SPORE_DRIFTER` | Spore Drifter / スポアドリフター | 銀のキノコ傘＋紫胞子茎 | LV5 / LV6 | 102 | 1.22 | 300 | 上下に跳ねながら浮遊＋4発の胞子バースト |

---

## ボス（`B01` 〜 `B06`：LV1〜LV6 に対応）

| コードID | `type` | 定数 (`C.ENEMY_ID.*`) | 名称（英 / 日） | 見た目 | 登場ステージ / Wave | 基本HP | 半径 | 基本スコア | 移動・攻撃の特徴 |
| --- | ---: | --- | --- | --- | --- | ---: | ---: | ---: | --- |
| **`B01`** | `3` | `OVERLORD_CORE` | Overlord Core / オーバーロードコア | 巨大マゼンタ八面体＋浮遊片4基 | LV1 W5 / LV3 W4(中ボス) | 840 | 2.40 | 1200 | 5方向拡散弾 |
| **`B02`** | `7` | `SYLVAN_WARDEN` | Sylvan Warden / シルヴァンウォーデン | エメラルド十字翼＋結晶6基 | LV2 W5 / LV6 W1 | 1230 | 2.55 | 1200 | 強ノックバックの8方向リング弾／3連突風弾 |
| **`B03`** | `9` | `IGNIS_COLOSSUS` | Ignis Colossus / イグニスコロッサス | 黒曜石装甲＋双角＋溶岩輪＋砲塔6基 | LV3 W5 / LV6 W2 | 1725 | 2.80 | 2200 | 5連9.5mレーザー扇／3連高速槍／10方向噴火＋2連レーザー |
| **`B04`** | `11` | `PHARAOH_RA_CORE` | Pharaoh Ra-Core / ファラオ・ラーコア | 金のピラミッド核＋太陽輪＋柱6基 | LV4 W5 / LV6 W3 | 1980 | 2.75 | 2400 | 5連太陽レーザー扇／12方向ノヴァ／3連高速太陽槍 |
| **`B05`** | `13` | `MYCELIA_SOVEREIGN` | Mycelia Sovereign / マイセリアソブリン | 巨大な銀の毒キノコ＋胞子ポッド6基 | LV5 W5 / LV6 W4 | 2280 | 2.85 | 2800 | 12方向胞子リング／4連銀レーザー触手／8方向毒渦 |
| **`B06`** | `14` | `ABYSS_ARCHON` | Abyss Archon / アビスアルコン | 紫の虚空セラフィム（第2形態で赤紫・双翼拡大） | LV6 W5（単体） | 3300 | 3.00 | 5000 | HP 50% 以下で覚醒（移動1.55倍・弾幕大幅強化・2重リング化） |

---

## 練習用（`D00`）

| コードID | `type` | 定数 (`C.ENEMY_ID.*`) | 名称（英 / 日） | 見た目 | 登場ステージ | 固定HP | 半径 | 特徴 |
| --- | ---: | --- | --- | --- | --- | ---: | ---: | --- |
| **`D00`** | `4` | `TARGET_DUMMY` | Target Dummy / 練習ダミー | 水色の八面体 | PRACTICE | 80 | 1.05 | 不動・攻撃なし・撃破2.5秒後に自動リスポーン（Wave倍率なし） |

---

## 編集箇所の早見表

| 変更したい内容 | 対象ファイル | 主な箇所 |
| --- | --- | --- |
| 基本HP・当たり判定半径・撃破スコア・頭上HPバー高さ・爆散エフェクト・初回射撃間隔 | [js/config.js](js/config.js) | `C.ENEMY_CATALOG`（`id` / `code` / `key`） |
| ステージ・Waveごとの出現構成・数・ステージHP倍率 | [js/combat.js](js/combat.js) | `F.spawnEnemy` / `F.startWave` / `F.setupFreeModeDummies` |
| 移動AI・チャージ時間・攻撃頻度・弾速・ダメージ・ノックバック | [js/sim.js](js/sim.js) | `F.updateSimulation` 内の `if (e.type === EID.*)` |
| 3Dモデル形状・色・回転アニメーション | [js/scene.js](js/scene.js) | `F.renderFrame` 内の `if (e.type === EID.*)` |
| マルチプレイ同期（`en.radius` / `onEnemyKilled`） | [js/game.js](js/game.js) | `onEnemySnapshot` / `onEnemyKilled`（`F.getEnemyDef` を参照） |
| 裏モード全体倍率（`ver 4.0.26`） | [js/config.js](js/config.js) / [js/combat.js](js/combat.js) / [js/sim.js](js/sim.js) | `C.URA_HP_MULT` (`1.65`) / `C.URA_ATK_MULT` (`1.45`) / `C.URA_FIRE_RATE_MULT` (`1.22`) / `C.URA_MOVE_MULT` (`1.18`) / `C.URA_SCORE_MULT` (`1.5`) |
| 敵の上下追従アルゴリズム（`ver 4.1.27`） | [js/config.js](js/config.js) / [js/sim.js](js/sim.js) | `C.ENEMY_Y_SPEED_SCALE` (`1/3`) / `C.ENEMY_Y_RISE_SCALE` (`0.5`) / `applyEnemyVertical` |

### 裏モード（`ver 4.0.26`）について
- **解放条件**: 1人用アリーナモードで **LEVEL 6（`abyss` — ABYSS CITADEL）** をクリアすると解放されます（`localStorage` の `skycore_progression_v1` に保存）。
- **倍率**: 全ステージ共通で通常敵・ボスすべてに `HP ×1.65`・`攻撃力 ×1.45`・`攻撃頻度 ×1.22`・`移動速度 ×1.18`・`撃破スコア ×1.5` が適用されます（練習場・マルチプレイは対象外）。

### 指示の例
- 「`E06` のレーザーの威力を下げて」
- 「`B02` のノックバックを少し弱くして」
- 「`B06` の第2形態への変化ラインを HP 40% にして」
- 「`E08` のHPを 120 にして」
