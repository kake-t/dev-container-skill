# コンテナテンプレートの使用

`assets/container/` を生成の起点に使う。既存構成がある場合は必要な部分だけ取り込む。テンプレートそのものは未完成であり、ビルドや起動の成功を保証する構成ではない。

| 元ファイル | 生成先 |
| --- | --- |
| `Containerfile.tmpl` | `.devcontainer/Containerfile` |
| `compose.yaml.tmpl` | `.devcontainer/compose.yaml` |
| `env.example.tmpl` | `.devcontainer/.env.example` と、未作成時の `.devcontainer/.env` |
| `build.ignore` | Dockerは `.devcontainer/.dockerignore`、Podmanは `.devcontainer/.containerignore` |

テンプレートはNode.js公式のDebian系イメージと、その既存の非rootユーザー `node` を利用する形。別ベースイメージが必要ならユーザー作成・ホーム・インストール方法を含めて調整する。

## 置換する値

- `NODE_BASE_IMAGE`：確認済みのNode.js具体的バージョンとDebian派生タグ。`latest`、メジャー番号のみの可変指定を使わない。
- `COMMON_TOOL_INSTALL_INSTRUCTIONS`：Git、固定したGitHub CLI・Claude Code・Codex CLI・MulmoTerminalの導入命令。公式の導入方法、対象CPU、依存パッケージを確認して完成したContainerfile命令を挿入する。
- `LANGUAGE_TOOL_INSTALL_INSTRUCTIONS`：選択した言語と固定した管理ツール・Linterの導入命令。不要なら空文字列にする。
- `VERIFIED_TOOL_ENV_INSTRUCTIONS`：公式仕様で確認したPATHやツール保存先、待受設定のENV命令。不要なら空文字列にする。
- `PERSISTENCE_DIRECTORY_INSTRUCTIONS`：各マウント先をビルド時に作り `node` 所有にする命令。保存先が別ディレクトリ・単独ファイルにも分かれるツールは、その永続化も構成に加える。ホーム全体をVolumeにすると導入済みツールを隠すため、安易にまとめない。
- `MULMOTERMINAL_COMMAND_JSON`：確認済みの起動コマンドをJSON配列で挿入する。ホストから到達できるコンテナ内待受を設定する。
- `MULMOTERMINAL_CONTAINER_PORT`：その起動設定に対応したポート。
- `CLAUDE_STATE_DIRECTORY`、`CODEX_STATE_DIRECTORY`、`GITHUB_STATE_DIRECTORY`、`MULMOTERMINAL_STATE_DIRECTORY`：選択バージョンで確認したコンテナ内の絶対ディレクトリ。Claude Code・Codexのログイン情報が別ファイルに保存される場合も専用Named Volumeで保持し、再作成後も利用できるようにする。ホストの設定・スキル・認証情報は共有しない。上書き関係のあるマウントを避ける。
- Worktreeのマウント先は `/workspace/.worktree` に固定する。[worktrees.md](worktrees.md) に従い、各CLIとMulmoTerminalの配置設定、Git除外、メタデータの整合、自動作成を構成する。
- `PROJECT_NAME`：他プロジェクトと重複しない安定したCompose名。既存の値を維持する。`MULMOTERMINAL_HOST_PORT`：既存値または空き確認したポート。

`@@名前@@` は生成時の置換箇所、`${名前:?...}` は残すComposeの実行時変数。既存.envはテンプレートで置き換えない。シェル・YAML・JSONごとの引用規則を守り、秘密値は挿入しない。

## 生成後

1. 未解決の `@@...@@` が残っていないことを確認する。
2. 必要な開発ポート、RootlessのUID/GIDやSELinux対応を選択エンジンに合わせて調整する。ソースとVolumeの書き込み権限は実機で確認する。
3. `COPY` が必要な導入方法に変更した場合だけ、その対象ファイルをbuild.ignore由来のallowlistに追加する。.envは除外したままにする。
4. SKILL.mdの必須検証を行う。テンプレートの確認のみでCompose互換性、ビルド、HTTP到達性、永続化の検証を済ませたと扱わない。

構文の参照先：[Compose services](https://docs.docker.com/reference/compose-file/services/)、[Dockerfile](https://docs.docker.com/reference/dockerfile/)、[Node.js image](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md)。ツールの導入方法・保存先は生成時に確認する。
