# SKY CORE (`3d_shooting_game`) プロジェクト運用ルール

対象リポジトリ: `Ryuta-Nakamura3096/3D_shooting_game`
本番デプロイ先: `https://3d-shooting-game.pages.dev/`（`main` push で Cloudflare Pages 自動デプロイ）

## 1. バージョン更新ルール（`ver X.Y.Z`）

- **`minor-update` ブランチでの更新**: 3番目（patch）を `+1` します（例: `3.9.26` → `3.9.27`）。
- **`minor-update` 以外のブランチでの更新**: 2番目（minor）を `+1` します（例: `3.9.26` → `3.10.26`）。
- **1番目（major）**: ユーザーから明示的な指示があった場合のみ変更します。
- バージョン変更時は、`index.html` の `#appVersionBadge` と `js/config.js` の `C.GAME_VERSION` を必ず同じ値（`ver X.Y.Z`）に同期します。
- `GEMINI.md` などゲーム挙動に影響しないルール・設定ファイルのみのコミットは、ユーザーから明示的な指示がない限りバージョン更新および GitHub Release 作成の対象外とします。

## 2. マージ・デプロイ手順

- 作業ブランチでの変更・構文チェック完了後、自動的に `main` へ `--no-ff` でマージし、`origin main` へ push して Cloudflare Pages の自動デプロイを実行します。
- push 後、作業ブランチも `main` に fast-forward で同期します。
- デプロイ後は必要に応じて本番 URL（`https://3d-shooting-game.pages.dev/`）の反映を確認します。

## 3. GitHub Releases 自動作成ルール

- コード更新を `main` へ反映した際は、裸の Git タグのみを作成するのではなく、必ず GitHub の **Releases**（`Ryuta-Nakamura3096/3D_shooting_game`）を作成します。
- GitHub CLI はインストール済みプラグインのランチャー `/Users/ryuta/.gemini/config/plugins/github/skills/github/scripts/gh` を使用します。
  - `gh` と `git` は同一コマンド行に連結しません（必ず別コマンドで実行します）。
- タグ名およびリリース名は **`v` 付きの `vX.Y.Z` 形式**（例: `v3.9.27`）とします。
- 対象コミットは `main` のマージコミットとし、`--latest` を付与して公開します。
- リリースノートは日本語の **「です。ます。」調** で簡潔かつ分かりやすくまとめます。
- リリース作成後、別コマンドで `git fetch --tags` を実行してローカルのタグ情報を同期します。

## 4. 敵カタログの同期

- 敵のステータス・挙動の調整や新規追加を行う際は、`js/config.js`（`C.ENEMY_ID` / `C.ENEMY_CATALOG`）と `ENEMIES.md` を必ず同期します。
