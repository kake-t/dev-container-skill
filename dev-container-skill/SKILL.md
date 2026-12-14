---
name: dev-container
description: MulmoTerminal、Claude Code、Codex CLIを利用するプロジェクト単位の開発コンテナをDockerまたはPodmanで構築し、ビルド・起動・動作検証を行う。新規プロジェクトの開発環境作成や既存プロジェクトのコンテナ化に使用する。
---

# 開発コンテナの構築

1プロジェクトにつき1つの開発コンテナを構築する。コンテナ内でMulmoTerminal、Claude Code、Codex CLIを実行し、ホストのブラウザからMulmoTerminalへ接続できる状態にする。主な対象環境はWindows 11とWSL2。

責務は開発環境の構築と検証まで。アプリ開発、プロジェクト固有のテストやアプリ起動は依頼された場合に行う。

## 1. 対象調査と選択

共通調査は同梱の `scripts/preflight.mjs` を実行し、実装を毎回読み込んだり同等コードを書き直したりしない。Node.js標準機能のみを使用する。`<skill>` はこのSKILL.mdの所在ディレクトリに置き換える。

```sh
node "<skill>/scripts/preflight.mjs" inspect "<project>" docker
node "<skill>/scripts/preflight.mjs" ports
node "<skill>/scripts/preflight.mjs" ports 3000 8080
```

`inspect` は設定ファイルのパス一覧と、指定エンジンのCLI・Compose・デーモンの利用可否を簡潔なJSONで返す。エンジン未選択なら第3引数を省略する。内容は出力しないため、見つかった指示・言語・バージョン設定のうち必要なファイルを別途読む。探索はルートから3階層下まで、最大10,000エントリで、依存・ビルドディレクトリとシンボリックリンクを除外する。`truncated` や `warnings` があれば必要な範囲を追加調査する。Gitの有無はルートの `.git` の目安であり、親リポジトリやWorktreeの構成は別途確認する。Rootlessの判定やCompose互換性の検証は含まない。

`ports` は127.0.0.1へのbindで指定ポートを確認し、省略時はOSが選んだ空きポートを返す。ポートを公開するホスト側で実行する。既存.envの値は必要なキーだけ別途確認して維持する。空き確認は予約ではないため起動時の競合も確認する。ファイル保存や既存値の変更は行わない。Node.jsがホストで利用できない場合は、その導入を必須とせず同等の調査を利用可能なツールで行う。

対象ディレクトリと既存の指示ファイルを確認し、新規・既存プロジェクトを判定する。既存の言語、ランタイム指定、ロックファイル、コンテナ設定、Linter・Formatter設定、Git構成を調査する。

会話や既存設定で確定している事項は再質問しない。未確定の事項を確認する。

- DockerまたはPodman。PodmanはRootlessを使用し、DockerもRootlessを推奨する。
- 使用言語。複数選択可能。PythonはuvとRuff、JavaScript・TypeScriptはpnpmとBiomeを標準とし、パッケージマネージャーの変更や他言語の指定を受け付ける。
- バージョンは最新安定版か個別指定かを原則一括で確認する。既存プロジェクトの指定を優先する。
- VSCode連携の要否、開発サーバー用ポートの要否、手動指定ポート。

ホストの実行環境とComposeが利用可能か確認する。不足する前提ツールは名前を挙げてインストールを案内する。ホストへのインストールや詳細なインストール手順の案内は行わない。生成可能な設定は作成し、実行できない検証を報告する。

既存ファイルを無断で置き換えない。既存のバージョンや設定と要件が競合する場合は、具体的な競合と変更案を示して確認する。AGENTS.mdとCLAUDE.mdの既存記述を維持する。

## 2. 構成前の技術確認

選択したバージョンに対応する公式ドキュメント・配布元・必要に応じたソースコードを調べ、次を確定してから設定へ反映する。未確認の引数、環境変数、保存先を推測しない。

- MulmoTerminalのインストール方法、起動コマンド、待受アドレスとポート、設定・Worktreeの保存先。
- Claude Code、Codex CLI、GitHub CLIのインストール方法と認証情報・設定・履歴の保存先。
- 選択したCompose実装の互換性、RootlessでのUID・GIDとマウント領域の権限。
- WSL2からホストのブラウザへの接続方法。
- VSCodeを使う場合、選択エンジンの既存コンテナへの接続方法とRuff・Biome拡張の実行バイナリ指定方法。

公式情報の入口：

- [MulmoTerminalソース](https://github.com/receptron/mulmoterminal)、[ドキュメント](https://www.mulmoterminal.com/)
- [Docker](https://docs.docker.com/)、[Podman](https://docs.podman.io/)、[WSL](https://learn.microsoft.com/ja-jp/windows/wsl/)
- [Claude Code](https://code.claude.com/docs/)、[Codex](https://developers.openai.com/codex/)、[GitHub CLI](https://cli.github.com/manual/)
- [uv](https://docs.astral.sh/uv/)、[pnpm](https://pnpm.io/)、[Ruff](https://docs.astral.sh/ruff/)、[Biome](https://biomejs.dev/)
- [VSCode Dev Containers](https://code.visualstudio.com/docs/devcontainers/containers)

ベースイメージ、Node.js、選択言語のランタイム、パッケージマネージャー、Ruff・Biome、Claude Code、Codex CLI、GitHub CLI、MulmoTerminalなど導入する主要ツールの具体的なバージョンを固定する。最新版の選択でも公式配布元から具体的な番号を取得する。latestタグとバージョン未指定インストールを使用しない。プレリリースは明示指定時のみ使用する。取得できないバージョンは推測せず、必要な確認ができるまで該当設定の確定を保留する。

## 3. ファイル生成

新規構成は同梱の `assets/container/` のContainerfile・Compose・env・build ignoreテンプレートを起点にする。この段階でのみ [references/templates.md](references/templates.md) を読み、確認済みの値で置換して必要な差分を加える。テンプレートの固定バージョン・導入方法・保存先は生成時に確定する。既存ファイルはコピーで上書きせず、必要な差分を適用する。

コンテナ関連ファイルをプロジェクトの `.container/` に集約する。

| ファイル | 用途 |
| --- | --- |
| `.container/Containerfile` | 固定バージョンの導入、非rootユーザー、MulmoTerminalの起動 |
| `.container/compose.yaml` | ビルド、Bind Mount、Named Volume、ポート公開 |
| `.container/.dockerignore` または `.container/.containerignore` | DockerまたはPodmanのビルド対象の除外 |
| `.container/.env` | 確定したホスト側ポートなど、認証情報を含まないローカル設定 |
| `.container/.env.example` | 共有可能な設定例 |
| `ruff.toml` | Python選択時のLinter・Formatter設定 |
| `biome.json` | JavaScript・TypeScript選択時のLinter・Formatter設定 |
| `.vscode/settings.json`、`.vscode/extensions.json` | VSCode連携を選択した場合の設定 |
| `README.md` | 接続、認証、Composeでの操作方法 |

ビルドコンテキストは原則 `.container/` とし、両エンジンでファイル名はContainerfileを使う。ソースはBind Mountする。共通実行環境としてNode.jsを導入し、使用しない言語の開発ツールは原則導入しない。生成先プロジェクトに管理用シェルスクリプトは生成しない。同梱の調査スクリプトはスキル側から実行する。

新規プロジェクトはGitを初期化し、選択言語の必要な設定を作成する。空のsrcやtestsなど、今回の環境構築に不要なアプリ用ファイルは生成しない。

### 言語とエディタ設定

Ruffの設定はルートのruff.tomlに置き、pyproject.tomlには追加しない。Biomeの設定はルートのbiome.jsonに置く。選択したツールのバージョンに適合する設定を生成する。

行幅、インデント、クォート、Linterルール、保存時のリント自動修正は既存設定を優先する。新規で未指定の規約が必要な場合はユーザーに確認し、勝手な独自規約を加えない。AI向け規約の追記が必要な場合も、追記先と内容を確認して既存の指示を保持する。

VSCodeはDev Containersで同じ開発コンテナに接続し、別コンテナを作らない。Pythonにはcharliermarsh.ruff、JavaScript・TypeScriptにはbiomejs.biomeを推奨し、コンテナで固定したツールを使うよう設定する。保存時の自動フォーマットを有効にし、ホストのグローバル設定は変更しない。

`.vscode/`、`.container/.env`、認証情報、言語固有の一時ファイル・キャッシュ・依存ディレクトリをGit管理対象外にする。既存の.gitignoreを保持して必要な項目を追加する。Containerfile、Compose、ignoreファイル、.env.example、言語設定、ロックファイルはGitで管理できる状態にする。

### 永続化とWorktree

Claude Code、Codex CLI、GitHub CLI、MulmoTerminalの認証情報・設定・履歴、およびGit Worktreeを、公式仕様で確認した保存先にプロジェクト専用のNamed Volumeで永続化する。他プロジェクト・コンテナとVolumeを共有しない。再作成後も同じVolumeを利用できる識別子にする。

初回ログインはユーザー自身が行う。ホストの認証情報を取得・コピーせず、Containerfile、.env、共有ファイルやイメージへ埋め込まない。

ホストの設定・スキルの利用を依頼された場合は、必要な設定ファイル、指示ファイル、スキルディレクトリを個別に読み取り専用でBind Mountする。ホーム全体や認証・履歴ディレクトリは共有しない。ホストのホームパスはGit管理外の.envで指定し、存在する共有元のみ構成する。Codex・Claude Codeの選択バージョンが読むスキル配置を公式仕様で確認する。設定が参照するhook・ステータス表示の関連ファイルと実行ツールも確認する。Windows専用コマンド・パス・ホストアプリに依存する機能は、マウントだけでLinuxに移植できたと扱わず、利用できない部分を説明する。設定の自動変換やホスト側の書き換えは依頼された場合に行う。

Claude Code・Codex CLIで実装作業を始める際は、作業専用のGit Worktreeを自動作成し、その中で作業する構成を生成する。MulmoTerminal経由でもCLIの直接利用でも、配置先をメインプロジェクト直下の `.worktree/<一意な作業名>`（標準では `/workspace/.worktree/<作業名>`）に統一する。すでにWorktree内で起動した場合は再利用し、入れ子の `.worktree` を作らない。作業ごとに専用ブランチを使用し、既存ブランチの二重checkoutや `--force` による強制利用をしない。

構成生成時に [references/worktrees.md](references/worktrees.md) を読み、Git除外、Named VolumeとGitメタデータの整合、エージェント向け指示、選択バージョンで利用できる自動作成の仕組みを構成・検証する。指示ファイルを置くだけで自動作成を保証したとは扱わない。依存パッケージはWorktreeごとに管理する。削除・マージはユーザーの指示なしに行わない。

### ポートと権限

未指定のホスト側ポートは空きを調べて割り当て、.container/.envに保存する。再実行・再起動時は既存値を維持する。競合時は変更案を示して確認する。公開先は127.0.0.1に限定し、必要なポートだけ公開する。コンテナ内の待受設定は公式仕様とホストからの到達性に基づいて決める。

コンテナは非rootユーザーで実行し、必要な領域の読み書きを可能にする。privilegedを使用せず、Linux Capabilitiesは必要最小限にする。エンジンの管理ソケット、ホストのホーム全体、対象外プロジェクトをマウントしない。SSH秘密鍵は原則マウントしない。ネットワーク通信は許可する。Claude CodeとCodexの標準サンドボックス設定は変更しない。

## 4. ビルド・起動・検証

`.container/` で選択したエンジンのComposeを使用する。以下の `<engine>` はdockerまたはpodmanに置き換える。

```sh
<engine> compose config
<engine> compose build
<engine> compose up -d
```

初回認証を必要としない範囲で、次の必須項目を実際に検証する。

1. Composeの構文が有効である。
2. イメージをビルドできる。
3. コンテナとMulmoTerminalが起動し、ホストからHTTP接続できる。
4. 導入対象の各CLIが起動し、実際のバージョンが固定値と一致する。
5. 選択したRuff・Biomeが、一時的な検証用入力でlintとformatを実行できる。
6. 非rootユーザーがソースと必要な永続化領域を読み書きできる。
7. Named Volumeごとに検証用ファイルを作り、コンテナ再作成後も同じユーザーで読み取れる。検証用ファイルは確認後に削除する。

既存の稼働中コンテナを再作成して永続化を検証する場合は、作業が中断する可能性を説明して事前に確認する。Volumeを削除する操作は検証に使わない。認証を要する操作と、依頼されていないプロジェクト固有のテスト・アプリ起動は検証に含めない。

生成・変更したコンテナ構成に原因がある失敗は修正し、影響する項目を再検証する。既存アプリやホスト環境の変更が必要なら、原因と対応案を示して確認する。バージョン更新やVolume移行が必要と判明しても、既存Volumeを削除・初期化せず、影響と対応案を確認する。

## 5. 引き渡し

README.mdに、選択エンジンでのビルド、起動、停止、再起動、再ビルド、ログ確認、コンテナ内CLIの実行、初回認証、任意のVSCode接続を記載する。通常の停止・削除でVolumeを維持する操作を案内し、`down -v`を通常手順に含めない。

会話上で以下を報告する。専用の検証レポートファイルは生成しない。

- 生成・変更したファイルと固定したバージョン。
- 必須検証の実施結果。未実施の必須項目があれば全体を「検証未完了」とし、項目・理由・再開の前提条件と手順を示す。失敗した項目は失敗として明記する。
- コンテナの現在の状態、MulmoTerminalの接続URL、初回ログイン手順、停止方法。

成功時はコンテナとMulmoTerminalを起動したままにする。失敗・未完了の場合も調査・再開のため起動中のコンテナを残し、その状態を説明する。実施していない検証を成功と扱わない。
