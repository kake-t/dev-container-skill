# コンテナテンプレートの使用

`assets/container/` を生成の起点に使う。既存構成がある場合は必要な部分だけ取り込む。テンプレートそのものは未完成であり、ビルドや起動の成功を保証する構成ではない。

| 元ファイル | 生成先 |
| --- | --- |
| `Containerfile.tmpl` | `.devcontainer/Containerfile` |
| `compose.yaml.tmpl` | `.devcontainer/compose.yaml` |
| `devcontainer.json.tmpl` | VSCodeまたはZedを選択した場合の `.devcontainer/devcontainer.json` |
| `zed-settings.json.tmpl` | `.devcontainer/editor-settings/zed/settings.json` |
| `vscode-settings.json.tmpl` | `.devcontainer/editor-settings/vscode/settings.json` |
| `zed-workspace-settings.json.tmpl` | Zed選択時の `.zed/settings.json` の起点。言語・Biome設定を追加する |
| `vscode-workspace-settings.json.tmpl` | VSCode選択時の `.vscode/settings.json` の起点。選択エンジンを設定し、言語・Biome設定を追加する |
| `biome.json.tmpl` | 全環境で必須のプロジェクトルート `biome.json` |
| `env.example.tmpl` | `.devcontainer/.env.example` と、未作成時の `.devcontainer/.env` |
| `build.ignore` | Dockerは `.devcontainer/.dockerignore`、Podmanは `.devcontainer/.containerignore` |

テンプレートはNode.js公式のDebian系イメージと、その既存の非rootユーザー `node` を利用する形。別ベースイメージが必要ならユーザー作成・ホーム・インストール方法を含めて調整する。

`devcontainer.json.tmpl` は同じComposeの `dev` サービスへ接続する設定。サービス名・ユーザー・作業ディレクトリを変更した場合は合わせて調整する。エディタ用の別サービスやイメージは追加しない。選択エンジンでの接続方法は生成時に公式仕様を確認し、会話で案内する。

## 置換する値

- `USE_PODMAN`：Zedのホスト設定用。Podmanは `true`、Dockerは `false`（JSONのboolean）。
- `CONTAINER_ENGINE`：VSCodeのホスト設定と `.vscode/settings.json` 用。`podman` または `docker`。適用方法とプロジェクト側の言語設定は [editors.md](editors.md) に従う。

- `NODE_BASE_IMAGE`：確認済みのNode.js具体的バージョンとDebian派生タグ。`latest`、メジャー番号のみの可変指定を使わない。
- `COMMON_TOOL_INSTALL_INSTRUCTIONS`：Git、固定したGitHub CLI・Claude Code・Codex CLI・MulmoTerminal・Biomeの導入命令。BiomeはPythonのみ等の環境でもJSON整形用に必須。公式の導入方法、対象CPU、依存パッケージを確認して完成したContainerfile命令を挿入する。
- `LANGUAGE_TOOL_INSTALL_INSTRUCTIONS`：選択した言語と固定した管理ツール・Linterの導入命令。不要なら空文字列にする。
- `VERIFIED_TOOL_ENV_INSTRUCTIONS`：公式仕様で確認したPATHやツール保存先、待受設定のENV命令。不要なら空文字列にする。
- プラグイン利用の指定がない16.0.0の構成では `ENV MULMOTERMINAL_SKIP_INSTALLED_PLUGINS=1` を含める。この版の `runtime-plugins.js` と `installedPluginWatcher.js` で読込・監視を止め、起動時の `/workspace/plugins` 作成を防ぐ実装を確認済み。別版では再確認する。
- MulmoTerminal用の `CODEX_BIN`・`CLAUDE_BIN` は実CLIの確認済み絶対パスを指定する。直接CLI用のWorktreeラッパーを指さない。管理ルートとNamed Volumeの接続は [worktrees.md](worktrees.md) に従い、生成後に作成・一覧・起動を検証する。
- `PERSISTENCE_DIRECTORY_INSTRUCTIONS`：各マウント先をビルド時に作り `node` 所有にする命令。保存先が別ディレクトリ・単独ファイルにも分かれるツールは、その永続化も構成に加える。ホーム全体をVolumeにすると導入済みツールを隠すため、安易にまとめない。
- `MULMOTERMINAL_COMMAND_JSON`：確認済みの起動コマンドをJSON配列で挿入する。ホストから到達できるコンテナ内待受を設定する。
- 16.0.0の `--cwd` は開発対象 `/workspace` ではなく状態用Volume内の専用ディレクトリ（例：`/home/node/.mulmoterminal/launcher`）にする。`PERSISTENCE_DIRECTORY_INSTRUCTIONS` で非rootユーザーが利用できるよう準備し、開発対象は既存設定を保持してcwdPresetsに登録する。[worktrees.md](worktrees.md) の画面表示条件と検証に従う。
- `MULMOTERMINAL_CONTAINER_PORT`：その起動設定に対応したポート。
- `CLAUDE_STATE_DIRECTORY`、`CODEX_STATE_DIRECTORY`、`GITHUB_STATE_DIRECTORY`、`MULMOTERMINAL_STATE_DIRECTORY`：選択バージョンで確認したコンテナ内の絶対ディレクトリ。Claude Code・Codexのログイン情報が別ファイルに保存される場合も専用Named Volumeで保持し、再作成後も利用できるようにする。ホストの設定・スキル・認証情報は共有しない。上書き関係のあるマウントを避ける。
- Worktreeのマウント先は `/workspace/.worktree` に固定する。[worktrees.md](worktrees.md) に従い、各CLIとMulmoTerminalの配置設定、Git除外、メタデータの整合、自動作成を構成する。
- `.env` の `COMPOSE_PROJECT_NAME`：他プロジェクトと重複しない安定したCompose名。既存の値を維持する。`MULMOTERMINAL_HOST_PORT`：既存値または空き確認したポート。これらの確定値は `.env` のみに設定し、`.env.example` は追加キーも含めてすべて `KEY=` の空欄にする。サンプル値やプレースホルダーも入れない。

`@@名前@@` は生成時の置換箇所、`${名前:?...}` は残すComposeの実行時変数。既存.envはテンプレートで置き換えない。シェル・YAML・JSONごとの引用規則を守り、秘密値は挿入しない。

## 生成後

全環境でルートのbiome.jsonを用意し、既存設定があれば保持する。同梱の最小テンプレートはformatterを有効にするだけで、独自のスタイル規約は追加しない。使用版の仕様に合わせて必要なJSONC設定等を調整する。生成したdevcontainer.json・選択エディタのsettings.json・反映用JSON・biome.jsonを、固定Biomeの `format --write --config-path=<ルートのbiome.json> <対象...>` で整形する。対象がGit管理対象外でも実際に整形されたことを確認する。アプリ初期化、README、plugins、依存マニフェストは生成しない。

1. 未解決の `@@...@@` が残っていないことを確認する。
2. 必要な開発ポート、RootlessのUID/GIDやSELinux対応を選択エンジンに合わせて調整する。ソースとVolumeの書き込み権限は実機で確認する。
3. `COPY` が必要な導入方法に変更した場合だけ、その対象ファイルをbuild.ignore由来のallowlistに追加する。.envは除外したままにする。
4. SKILL.mdの必須検証を行う。テンプレートの確認のみでCompose互換性、ビルド、HTTP到達性、永続化の検証を済ませたと扱わない。

構文の参照先：[Compose services](https://docs.docker.com/reference/compose-file/services/)、[Dockerfile](https://docs.docker.com/reference/dockerfile/)、[Node.js image](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md)。ツールの導入方法・保存先は生成時に確認する。
