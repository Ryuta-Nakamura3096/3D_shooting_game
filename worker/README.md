# SKY CORE Co-op WebSocket Server (Cloudflare Workers + Durable Objects)

最大4人協力マルチプレイ用のリアルタイム通信サーバーです。
**Cloudflare Pages** は静的サイト専用で Durable Object クラスを直接定義できないため、この `worker/` ディレクトリを独立した **Cloudflare Worker** としてデプロイします。

## 仕組み
- **1ルーム（6桁招待コード `[a-z0-9]{6}`）＝ 1 Durable Object インスタンス (`CoopRoom`)**
- `env.COOP_ROOM.idFromName(roomCode)` により、同じ招待コードを入力した最大4人が必ず同じインスタンスへ接続します。
- **WebSocket Hibernation API** を使用しているため、通信がアイドル状態の間は自動スリープして無料枠を節約します。
- **SQLite バックエンド (`new_sqlite_classes`)** を使用しているため、Cloudflare Free プランでも動作します。
- 投票制限時間（20秒）やステージ決定後カウントダウン（5秒）は **Alarm (`this.ctx.storage.setAlarm`)** でサーバー主導管理します。

## ローカル開発
```bash
cd worker
npm install
npm run dev
```
起動後、フロントエンドURLに `?ws=local` を付けると `ws://127.0.0.1:8787/ws` に接続します。

## デプロイ方法

### 方法A: CLI (`npx wrangler`)
```bash
cd worker
npm install
npx wrangler login
npx wrangler deploy
```

### 方法B: Cloudflare Dashboard (GitHub 連携)
1. Cloudflare Dashboard → **Workers & Pages** → **アプリケーションを作成する** → **Workers** → GitHub リポジトリ `Ryuta-Nakamura3096/3D_shooting_game` をインポート
2. プロジェクト名: `sky-core-coop`
3. ブランチ: `main`
4. ルートディレクトリ（詳細設定）: `worker`
5. デプロイコマンド: `npx wrangler deploy`
