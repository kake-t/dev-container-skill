# dev-container

Docker または Podman で、プロジェクトごとに開発コンテナを構築する AI エージェント向けスキルです。コンテナ内で MulmoTerminal、Claude Code、Codex CLI を起動でき、ホストのブラウザから MulmoTerminal に接続できます。

主な対象環境は Windows 11 と WSL2 です。新規プロジェクトと既存プロジェクトの両方で使えます。

## 使い始める

1. ホストで Docker または Podman と、対応する Compose を使えるようにします。ホストに Node.js があると、同梱の事前調査スクリプトも使えます。
2. このリポジトリをクローンし、利用するエージェントのスキル配置先に `dev-container` という名前で置きます。`SKILL.md` と同じ階層に `assets/`、`references/`、`scripts/` がある状態を保ってください。
3. 開発対象のプロジェクトを開き、エージェントに次のように依頼します。

> dev-container スキルを使って、このプロジェクトに Docker で Python の開発環境を作ってください。VS Code から接続できるようにして、MulmoTerminal の起動と接続も確認してください。

エージェントが既存の設定を調べ、AI CLI以外のツールのバージョンを固定して、コンテナのビルド・起動・動作確認を進めます。Claude Code と Codex CLI はコンテナの起動・再起動時に毎回 npm の最新版（latest）をインストールします。ネットワーク接続が必要で、更新に失敗すると起動は中断します。

完了後は報告された URL をブラウザで開き、必要な CLI にコンテナ内で初回ログインしてください。検証に成功するとコンテナは起動したままになります。

## プロジェクトに追加されるもの

| 場所 | 内容 |
| --- | --- |
| `.devcontainer/` | Containerfile、Compose 設定、ビルド対象の除外設定、ローカル用の `.env` と共有用の `.env.example` |
| `biome.json` | JSON の整形設定。JavaScript・TypeScript を選んだ場合はコードの整形とリントにも使用 |
| `ruff.toml` | Python を選んだ場合の整形とリントの設定 |
| `.devcontainer/devcontainer.json`、`.vscode/`、`.zed/` | 選択したエディタに応じた接続設定やプロジェクト設定 |

既存の設定には必要な変更だけを加えます。アプリの初期化や起動、プロジェクト固有のテストは別途依頼してください。

## 停止と再開

Docker を選んだ場合は、生成先プロジェクトのルートで次のコマンドを実行できます。Podman の場合は構築時に案内された Compose コマンドを使ってください。

```sh
# 停止
docker compose -f .devcontainer/compose.yaml stop

# 再開
docker compose -f .devcontainer/compose.yaml up -d

# 起動ログを確認
docker compose -f .devcontainer/compose.yaml logs dev
```

## セキュリティとデータの保存

- ホストの兄弟ディレクトリ `<repo>` と `<repo>.worktrees` はそれぞれコンテナ内の `/workspace/<repo>`  と `/workspace/<repo>.worktrees` に書き込み可能な状態でマウントされます。コンテナ内の操作はホストのファイルにも反映されるため、信頼できるプロジェクトで使ってください。
- MulmoTerminal のホスト側ポートは `127.0.0.1` に限定します。
- ホストとコンテナの双方で相対パスに対応する Git を使います。共有するリポジトリで `worktree.useRelativePaths=true` を有効にすると、古い Git で開けなくなる場合があります。既存の Worktree は自動移行しません。
- CLI の認証情報はプロジェクト専用の名前付きボリュームに保存します。認証情報を Containerfile や `.env` に書き込まず、`.devcontainer/.env` は Git の管理対象から外してください。
- `COMPOSE_PROJECT_NAME` はプロジェクトごとに固有の値を設定し、再構築時も維持してください。`docker compose down -v` は認証情報を含むボリュームも削除するため、通常の停止には使わないでください。

## スキルの構成

- [SKILL.md](SKILL.md) — 構築手順と検証項目
- [assets/container/](assets/container/) — 設定生成用のテンプレート。使用時に `@@...@@` を環境に合わせて置換します。
- [scripts/](scripts/) — プロジェクトの事前調査と空きポートの確認
- [テンプレートの仕様](references/templates.md) · [エディタ連携](references/editors.md) · [Git worktree の扱い](references/worktrees.md)
