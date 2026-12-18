---
name: dev-container
description: MulmoTerminal、Claude Code、Codex CLIを利用するプロジェクト単位の開発コンテナをDockerまたはPodmanで構築し、ビルド・起動・動作検証を行う。新規プロジェクトの開発環境作成や既存プロジェクトのコンテナ化に使用する。
---

# 開発コンテナの構築

1プロジェクトにつき1つの開発コンテナを構築する。コンテナ内でMulmoTerminal、Claude Code、Codex CLIを実行し、ホストのブラウザからMulmoTerminalへ接続できる状態にする。主な対象環境はWindows 11とWSL2。

責務は開発環境の構築と検証まで。アプリ開発、プロジェクト固有のテストやアプリ起動は依頼された場合に行う。

変更範囲は対象プロジェクト内のファイル、専用コンテナ・イメージ、およびプロジェクト専用のNamed Volume・ネットワークに限定する。ホストのユーザー設定、Gitのglobal/system設定、シェルプロファイル、永続的な環境変数・PATH、Docker・Podman・WSLの共通設定、他プロジェクトの設定・リソースは変更しない。ツールの導入とホーム配下の設定変更はコンテナ内だけで行う。ホスト側の変更が必要な場合は実施せず、制約と未完了の項目を報告する。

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

会話や既存設定で確定している事項は再質問しない。未確定の事項をまとめて質問し、使用者の回答を待つ。

- DockerまたはPodman。PodmanはRootlessを使用し、DockerもRootlessを推奨する。
- 使用言語。複数選択可能。PythonはuvとRuff、JavaScript・TypeScriptはpnpmとBiomeを標準とし、パッケージマネージャーの変更や他言語の指定を受け付ける。
- AI CLI以外のバージョンは最新安定版か個別指定かを原則一括で確認する。既存プロジェクトの指定を優先する。
- 使用エディタ（VSCode・Zed・両方・なし）、開発サーバー用ポートの要否、手動指定ポート。

ホストOSと実行場所（Windowsネイティブ・WSL内など）も確認し、エディタとコンテナエンジンをどこから使うかを明らかにする。環境の選択が未回答の間は読み取り調査までにとどめ、コンテナ・エディタ設定ファイルの生成や変更、Git初期化、イメージのビルド、コンテナの作成・起動を行わない。回答が一部のみなら残る未確定事項を確認して待つ。経過時間やツールの検出結果を使用者の選択への同意とみなさず、推奨値を示す場合も採用の回答を待つ。使用者が明示的に自動選択を委ねた項目のみ、その委任範囲で決定して進める。

ホストの実行環境とComposeが利用可能か確認する。不足する前提ツールは名前を挙げてインストールを案内する。ホストへのインストールや詳細なインストール手順の案内は行わない。生成可能な設定は作成し、実行できない検証を報告する。

既存ファイルを無断で置き換えない。既存のバージョンや設定と要件が競合する場合は、具体的な競合と変更案を示して確認する。AGENTS.mdとCLAUDE.mdの既存記述を維持する。AGENTS.md・CLAUDE.mdはいずれも新規作成しない。

## 2. 構成前の技術確認

選択したバージョンに対応する公式ドキュメント・配布元・必要に応じたソースコードを調べ、次を確定してから設定へ反映する。未確認の引数、環境変数、保存先を推測しない。

- MulmoTerminalのインストール方法、起動コマンド、待受アドレスとポート、設定・Worktreeの保存先。
- Claude Code、Codex CLI、GitHub CLIのインストール方法と認証情報・設定・履歴の保存先。
- 選択したCompose実装の互換性、RootlessでのUID・GIDとマウント領域の権限。
- WSL2からホストのブラウザへの接続方法。
- WindowsでWSLgを使う場合は、コンテナエンジン側で表示ソケットを確認し、MulmoTerminalのフォルダ選択ボタンからコンテナ内のディレクトリを選べるようにする。構成と検証は [references/templates.md](references/templates.md) の「WSLgのフォルダ選択」に従う。
- VSCodeを使う場合、選択エンジンの既存コンテナへの接続方法とRuff・Biome拡張の実行バイナリ指定方法。

公式情報の入口：

- [MulmoTerminalソース](https://github.com/receptron/mulmoterminal)、[ドキュメント](https://www.mulmoterminal.com/)
- [Docker](https://docs.docker.com/)、[Podman](https://docs.podman.io/)、[WSL](https://learn.microsoft.com/ja-jp/windows/wsl/)
- [Claude Code](https://code.claude.com/docs/)、[Codex](https://developers.openai.com/codex/)、[GitHub CLI](https://cli.github.com/manual/)
- [uv](https://docs.astral.sh/uv/)、[pnpm](https://pnpm.io/)、[Ruff](https://docs.astral.sh/ruff/)、[Biome](https://biomejs.dev/)
- [VSCode Dev Containers](https://code.visualstudio.com/docs/devcontainers/containers)

Claude CodeとCodex CLIはバージョン選択の対象外とし、既存Volumeでも起動ごとにnpmのlatestを導入する。更新失敗時は起動を中止して原因を報告する。下記の固定ルールはAI CLIには適用しない。

ベースイメージ、Node.js、選択言語のランタイム、パッケージマネージャー、Ruff・Biome、GitHub CLI、MulmoTerminalなど導入する主要ツールの具体的なバージョンを固定する。最新版の選択でも公式配布元から具体的な番号を取得する。latestタグとバージョン未指定インストールを使用しない。プレリリースは明示指定時のみ使用する。取得できないバージョンは推測せず、必要な確認ができるまで該当設定の確定を保留する。

## 3. ファイル生成

新規構成は同梱の `assets/container/` のContainerfile・Compose・env・build ignoreテンプレートを起点にする。この段階でのみ [references/templates.md](references/templates.md) を読み、確認済みの値で置換して必要な差分を加える。テンプレートの固定バージョン・導入方法・保存先は生成時に確定する。既存ファイルはコピーで上書きせず、必要な差分を適用する。

コンテナ関連ファイルをプロジェクトの `.devcontainer/` に集約する。

生成対象はコンテナ関連設定と、以下の関連設定だけに限定する。`.python-version`、`pyproject.toml`、`package.json`、新規ロックファイル、`README.md`、`plugins/`、アプリの雛形は生成しない。言語の選択はコンテナ内のツール導入を決めるもので、アプリプロジェクトの初期化を許可するものではない。既存のこれらのファイルは保持する。操作・接続・認証手順は会話で案内する。

起動したツール自身による不要ディレクトリの作成も確認する。MulmoTerminal 16.0.0は起動時に `<cwd>/plugins/` を作成するため、プラグイン利用を依頼されていない標準構成では、実装で確認済みの `MULMOTERMINAL_SKIP_INSTALLED_PLUGINS=1` をサーバーの起動環境に設定してインストール済みプラグインの読込・監視を無効にする。別バージョンでは対応を確認し、未確認のキーを生成しない。既存pluginsを削除せず、利用中の構成への適用は影響を説明して確認する。

| ファイル | 用途 |
| --- | --- |
| `.devcontainer/Containerfile` | ツール導入とAI CLIの起動時更新、非rootユーザー、MulmoTerminalの起動 |
| `.devcontainer/compose.yaml` | ビルド、Bind Mount、Named Volume、ポート公開 |
| `.devcontainer/devcontainer.json` | VSCodeまたはZedを選択した場合に、同じComposeサービスへ接続する共通設定 |
| `.devcontainer/.dockerignore` または `.devcontainer/.containerignore` | DockerまたはPodmanのビルド対象の除外 |
| `.devcontainer/.env` | 確定したホスト側ポートなど、認証情報を含まないローカル設定 |
| `.devcontainer/.env.example` | 設定キー一覧。値はすべて空欄（`KEY=`）とし、サンプル値やプレースホルダーも入れない |
| `ruff.toml` | Python選択時のLinter・Formatter設定 |
| `biome.json` | 全環境で必須。JSON整形用。JavaScript・TypeScript選択時はそのLinter・Formatterにも使用 |
| `.vscode/settings.json`、`.vscode/extensions.json` | VSCode連携を選択した場合の設定 |
| `.zed/settings.json` | Zedを選択した場合の言語・フォーマット設定 |

ビルドコンテキストは原則 `.devcontainer/` とし、両エンジンでファイル名はContainerfileを使う。ソースはBind Mountする。共通実行環境としてNode.jsを導入し、使用しない言語の開発ツールは原則導入しない。ただしJSON整形用のBiomeは全環境で導入する。生成先プロジェクトに管理用シェルスクリプトは生成しない。同梱の調査スクリプトはスキル側から実行する。

新規プロジェクトは必要なGit初期化とコンテナ関連設定の作成までとし、`uv init`・`npm init` 等のアプリ初期化は行わない。空のsrcやtestsなど、今回の環境構築に不要なアプリ用ファイルは生成しない。

### 言語とエディタ設定

VSCodeでPodmanを選択した場合は、プロジェクトの `.vscode/settings.json` に `"dev.containers.dockerPath": "podman"` をマージする。Dockerの場合は `"docker"` を設定する。

VSCodeまたはZedを選択した場合は [references/editors.md](references/editors.md) に従い、共通のdevcontainer.json、選択したエディタのsettings.jsonを構成する。Zedも同じComposeサービスに接続する。エディタなしの場合はエディタ用ファイルを生成しない。ホストのユーザー設定・グローバル設定はエンジン選択キーを含めて変更しない。反映用ファイルや変更手順も生成・案内しない。

エディタのGUIから作成するGit Worktreeも、コンテナ内の `/workspace/<repo>.worktrees/<一意な作業名>` に揃える。Zedはプロジェクト設定の `git.worktree_directory: "../@@REPO_NAME@@.worktrees"`、VSCode標準GUIは初回の親フォルダ選択とその記憶を利用する。GUI作成はメインリポジトリから行い、入れ子を避ける。VSCodeに未対応の保存先設定キーを生成せず、初回選択と実際のGUI検証が未実施ならその旨を報告する。詳細は同資料の「GUIからのGit Worktree作成」に従う。

Python選択時にRuffの既存設定がなければ、`assets/container/ruff.toml.tmpl` を起点にルートの `ruff.toml` を生成する。既存のRuff設定は保持する。Biomeの設定はルートのbiome.jsonに置く。選択したツールのバージョンに適合する設定を生成する。

Biomeは使用言語・エディタ・エンジンによらず具体的なバージョンを固定してコンテナに導入し、`biome.json` を必ず用意する。JSON整形のためにpackage.jsonや依存ロックファイルを生成しない。生成・変更したJSONは固定したBiomeで `biome format --write --config-path=<プロジェクトルートのbiome.json> <対象ファイル...>` を実行する。`.devcontainer/` とGit管理対象外のエディタ設定も対象とし、ignoreで対象外になっていないことを確認する。既存JSONCのコメントを保持し、必要なparser設定は固定版の仕様で確認する。選択エディタではJSON・JSONCの保存時整形にコンテナ内のBiomeを使用する。`.vscode/` はVSCode選択時のみ、`.zed/` はZed選択時のみ生成し、両方を指定された場合だけ両方作る。

行幅、インデント、クォート、Linterルール、保存時のリント自動修正は既存設定を優先する。新規で未指定の規約が必要な場合はユーザーに確認し、勝手な独自規約を加えない。AI向け規約の追記が必要な場合も、追記先と内容を確認して既存の指示を保持する。

VSCode連携を選択した場合は `.devcontainer/devcontainer.json` を生成する。Dev Containersで同じComposeサービスに接続し、別コンテナを作らない。`dockerComposeFile` は `compose.yaml`、`service` は既存の開発サービス名、`workspaceFolder` はコンテナ内のプロジェクトルート、`remoteUser` は構成済みの非rootユーザーとする。`overrideCommand: false` でMulmoTerminalの起動を維持し、`shutdownAction: "none"` でエディタ終了時もコンテナを稼働させる。Pythonにはcharliermarsh.ruff、JavaScript・TypeScriptにはbiomejs.biomeを推奨し、コンテナで固定したツールを使うよう設定する。保存時の自動フォーマットを有効にし、ホストのユーザー設定・グローバル設定は変更しない。

`.vscode/`、`.devcontainer/.env`、認証情報、言語固有の一時ファイル・キャッシュ・依存ディレクトリをGit管理対象外にする。既存の.gitignoreを保持して必要な項目を追加する。Containerfile、Compose、ignoreファイル、.env.example、言語設定、ロックファイルはGitで管理できる状態にする。

### 永続化とWorktree

生成前に [references/worktrees.md](references/worktrees.md) の事前確認を行う。<repo> はホストのメインディレクトリ名。メインと兄弟の <repo>.worktrees を個別にBind Mountし、双方のGitで相対パスを使う。

MulmoTerminalの画面からWorktreeを作成・選択でき、作成先の実体が `/workspace/<repo>.worktrees` のBind Mountになるよう構成する。MulmoTerminalには確認済みの `CODEX_BIN`・`CLAUDE_BIN` で実CLIを指定し、アプリが選んだWorktreeを直接開く。CLIラッパーによる別Worktreeの追加作成を避ける。具体的な管理パスの接続と検証は [references/worktrees.md](references/worktrees.md) に従う。

MulmoTerminal 16.0.0は `--cwd /workspace` で起動し、画面で `/workspace/<repo>` を選んでWorktree欄を表示する。

Claude Code、Codex CLI、GitHub CLI、MulmoTerminalの認証情報・設定・履歴を、公式仕様で確認した保存先にプロジェクト専用のNamed Volumeで永続化する。他プロジェクト・コンテナとVolumeを共有しない。再作成後も同じVolumeを利用できる識別子にする。

初回ログインはコンテナ内でユーザー自身が行う。Claude Code・Codexのログイン情報を含むすべての認証保存先を専用Named Volumeに保持し、通常の停止・再起動・再ビルド・コンテナ再作成で再ログインが不要な構成にする。認証の失効やサービス側で再認証が必要な場合は除く。ホストの認証情報を取得・コピーせず、Containerfile、.env、共有ファイルやイメージへ埋め込まない。

ホストのClaude Code・Codexの設定、指示ファイル、スキル、認証情報はコンテナに共有・コピーしない。コンテナ内で独立した設定を利用する。

Claude Code・Codex CLIで実装作業を始める際は、作業専用のGit Worktreeを自動作成し、その中で作業する構成を生成する。MulmoTerminal経由でもCLIの直接利用でも、配置先を兄弟の `../<repo>.worktrees/<一意な作業名>`（コンテナでは `/workspace/<repo>.worktrees/<作業名>`）に統一する。すでにWorktree内で起動した場合は再利用し、入れ子のWorktree を作らない。作業ごとに専用ブランチを使用し、既存ブランチの二重checkoutや `--force` による強制利用をしない。

構成生成時に [references/worktrees.md](references/worktrees.md) を読み、Bind MountとGitメタデータの整合、エージェント向け指示、選択バージョンで利用できる自動作成の仕組みを構成・検証する。指示ファイルを置くだけで自動作成を保証したとは扱わない。依存パッケージはWorktreeごとに管理する。削除・マージはユーザーの指示なしに行わない。

### ポートと権限

MulmoTerminalの公開ポートは、34567より大きくIANAがサービスに割り当てない動的・プライベート範囲（49152–65535）から選ぶ。Windowsでは公開ホストのPowerShellで `& "<skill>/scripts/find-free-port.ps1"` を実行する。Linuxでは公開ホストのシェルで `sh "<skill>/scripts/find-free-port.sh"` を実行する。Linux版はNode.jsを使う。どちらも公開ホストのTCP予約・除外範囲を避け、127.0.0.1でbindできる最初のポート番号を返す。確認したポートを `.devcontainer/.env` に保存する。

再実行・再起動時は条件を満たす既存値を再利用し、競合時は変更案を示して確認する。公開先は127.0.0.1に限定し、必要なポートだけ公開する。MulmoTerminalのコンテナ内待受ポートにも34567は使わず、公開ポートに選んだ番号を起点に、コンテナ内で空いているポートと公式の待受設定を確認する。

コンテナは非rootユーザーで実行し、必要な領域の読み書きを可能にする。privilegedを使用せず、Linux Capabilitiesは必要最小限にする。エンジンの管理ソケット、ホストのホーム全体、対象外プロジェクトをマウントしない。SSH秘密鍵は原則マウントしない。ネットワーク通信は許可する。Claude CodeとCodexの標準サンドボックス設定は変更しない。

## 4. ビルド・起動・検証

`.devcontainer/` で選択したエンジンのComposeを使用する。以下の `<engine>` はdockerまたはpodmanに置き換える。

```sh
<engine> compose config
<engine> compose build
<engine> compose up -d
```

初回認証を必要としない範囲で、次の必須項目を実際に検証する。

1. Composeの構文が有効である。
2. イメージをビルドできる。
3. コンテナとMulmoTerminalが起動し、ホストからHTTP接続できる。
4. 各CLIの起動を確認する。両AI CLIは新規・既存Volumeで起動時の実バージョンを各パッケージの `npm view <package> dist-tags.latest --prefer-online` と照合し、他のツールは固定値と照合する。イメージの `CODEX_BIN` をComposeで重複指定しない。起動後に [Codexのパス確認](references/templates.md#codexのパス確認) を行い、CLIと画面からの起動結果を分けて報告する。専用npm prefixを使う構成では、prefixのbin、lib/node_modules/@openai、npmキャッシュに書き込めることを確認する。更新通知では「Update now」を選択する。更新後はCodexを開き直し、同じVolumeでのコンテナ再作成後にも更新版が起動することを確認する。
5. 全環境でBiomeのJSON整形と生成JSONの整形結果を確認する。Python選択時はRuff、JavaScript・TypeScript選択時はBiomeのlintとformatも一時的な入力で確認する。
6. 非rootユーザーがソースと必要な永続化領域を読み書きできる。
7. Named Volumeごとに検証用ファイルを作り、コンテナ再作成後も同じユーザーで読み取れる。検証用ファイルは確認後に削除する。

既存の稼働中コンテナを再作成して永続化を検証する場合は、作業が中断する可能性を説明して事前に確認する。Volumeを削除する操作は検証に使わない。認証を要する操作と、依頼されていないプロジェクト固有のテスト・アプリ起動は検証に含めない。

生成・変更したコンテナ構成に原因がある失敗は修正し、影響する項目を再検証する。既存アプリの変更が必要なら、原因と対応案を示して確認する。ホストのグローバル設定変更は実施せず、原因と未完了の項目を報告する。バージョン更新やVolume移行が必要と判明しても、既存Volumeを削除・初期化せず、影響と対応案を確認する。

VSCode＋Podmanでは、[接続検証手順](references/editors.md) に従い、Dev Containers接続時の `/vscode` のマウント、非rootの `remoteUser` によるディレクトリ作成、VS Code Serverの起動も確認する。Compose単体での起動結果と区別して報告する。

## 5. 引き渡し

選択エンジンでのビルド、起動、停止、再起動、再ビルド、ログ確認、コンテナ内CLIの実行、初回認証、選択したVSCode・Zedの接続とプロジェクト設定の適用状況を会話で案内する。README.mdは作成・追記しない。通常の停止・削除でVolumeを維持する操作を案内し、`down -v`を通常手順に含めない。

会話上で以下を報告する。専用の検証レポートファイルは生成しない。

- 生成・変更したファイル、AI CLIの実バージョンと他のツールの固定バージョン。
- 必須検証の実施結果。未実施の必須項目があれば全体を「検証未完了」とし、項目・理由・再開の前提条件と手順を示す。失敗した項目は失敗として明記する。
- コンテナの現在の状態、MulmoTerminalの接続URL、初回ログイン手順、停止方法。

成功時はコンテナとMulmoTerminalを起動したままにする。失敗・未完了の場合も調査・再開のため起動中のコンテナを残し、その状態を説明する。実施していない検証を成功と扱わない。
