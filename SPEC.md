# 開発コンテナ構築Skill 仕様書

## 1. 目的

Claude CodeおよびCodexで利用可能な、プロジェクト単位の開発コンテナを構築するAgent Skillを作成する。

最終成果物は `SKILL.md` および必要な関連ファイルとする。

Skillの責務は開発環境のコンテナ構築とその検証までとする。アプリケーションの開発や、プロジェクト固有の動作保証は責務に含めない。

ユーザーの実装開始指示に基づき、SKILL.mdの初版を作成する段階に進んだ。未決定事項は引き続き検討し、確定前の独自の既定値は追加しない。

## 2. 基本アーキテクチャ

- 1プロジェクトにつき1コンテナとする。
- コンテナ内でMulmoTerminalを動作させる。
- Claude CodeおよびCodex CLIをコンテナ内にインストールする。
- ホストOSのブラウザからMulmoTerminalに接続する。
- 複数のAIエージェントによる並列開発にはGit Worktreeを利用する。
- Windows 11、WSL2環境を主な利用環境とする。

## 3. コンテナ実行環境

構築時にユーザーに以下のどちらを使用するか確認する。

- Docker
- Podman

選択された環境に応じて設定ファイルおよび操作手順を調整する。

構築前に、ホストOSと実行場所（Windowsネイティブ・WSL内など）、Docker・Podman、使用エディタ（VSCode・Zed・両方・なし）、使用言語・パッケージ管理、バージョン方針、開発サーバー用ポートの要否・手動指定を確認する。会話や既存設定で確定済みの事項は再質問せず、未確定事項をまとめて質問し、使用者の回答を待つ。

未回答の間は読み取り調査のみを行い、コンテナ・エディタ設定ファイルの生成や変更、Git初期化、ホスト設定の反映、イメージのビルド、コンテナの作成・起動は行わない。一部回答の場合も残る未確定事項の回答を待つ。時間の経過や利用可能なツールの検出を選択への同意とみなさず、推奨値の採用も回答を待つ。使用者が明示的に自動選択を委ねた項目のみ、その委任範囲で決定できる。

ホスト側の前提ツールが不足している場合、Skillはホストへのインストールを行わず、必要なツールをインストールするよう案内する。詳細なインストール手順の案内は不要とする。

## 4. 対応プログラミング言語

標準対応言語は以下とする。

| 言語 | パッケージ管理 | Linter | Formatter |
|---|---|---|---|
| Python | uv | Ruff | Ruff |
| JavaScript | pnpm | Biome | Biome |
| TypeScript | pnpm | Biome | Biome |

- コンテナ構築時に使用言語を確認する。
- 複数言語の選択を可能にする。
- その他の言語はユーザーの指定に応じて動的に構成する。
- 使用しない言語の開発ツールは原則インストールしない。ただしJSON整形用のBiomeは全環境で必須とする。
- MulmoTerminalなどの実行に必要なNode.jsは共通環境として導入する。
- パッケージマネージャーはユーザーによる変更を可能にする。
- ロックファイルはGitで管理する。

## 5. バージョン管理

以下を含む主要なツールおよびランタイムのバージョンを固定する。

- ベースコンテナイメージ
- Node.js
- Python
- uv
- pnpm
- Ruff
- Biome
- Claude Code
- Codex CLI
- MulmoTerminal

### バージョン選択ルール

- 最新安定版を使用するか、バージョンを指定するか確認する。
- 確認は原則一括で行う。
- ツール単位で個別指定できるようにする。
- 最新版を選択した場合も、生成時に公式の配布元から具体的なバージョン番号を取得する。
- Containerfileで具体的なバージョンを固定する。
- latestタグやバージョン未指定でのインストールは禁止する。
- プレリリース版は明示的に指定された場合のみ使用する。
- バージョンを確認できない場合は推測しない。

## 6. Ruff・Biome

### Ruff

- Pythonを使用する場合のみインストールする。
- 設定ファイルは `ruff.toml` とする。
- プロジェクトルートに配置する。
- pyproject.tomlにRuffの設定を記述しない。
- LinterおよびFormatterとして利用する。

### Biome

- 使用言語・エディタ・エンジンによらず、JSON整形用に固定バージョンをインストールする。
- 設定ファイルは `biome.json` とする。
- プロジェクトルートに配置する。
- `biome.json` は全環境で必須とし、CLIと選択したエディタで共通の設定を利用する。
- 生成・変更したJSONは、固定したBiomeの `format --write` で整形する。`.devcontainer/` とエディタ設定を含め、Gitのignoreによる未処理を確認する。既存JSONCのコメントを保持する。
- JSON整形だけのためにpackage.jsonやロックファイルを生成しない。
- LinterおよびFormatterとして利用する。

選択したツールのバージョンに対応する設定ファイルを生成する。

## 7. ディレクトリ構成

コンテナ関連ファイルは `.devcontainer/` に集約する。

    project/
    ├── .devcontainer/
    │   ├── Containerfile
    │   ├── compose.yaml
    │   ├── devcontainer.json
    │   ├── .containerignore
    │   ├── .env
    │   └── .env.example
    ├── .vscode/                 # VSCode選択時のみ
    │   ├── settings.json
    │   └── extensions.json
    ├── .zed/                    # Zed選択時のみ
    │   └── settings.json
    ├── .gitignore
    ├── ruff.toml                # Python選択時のみ
    └── biome.json               # 全環境で必須

- Dockerを選択した場合は `.dockerignore` を使用する。
- ContainerfileはDocker・Podmanともに使用する。
- ビルドコンテキストは原則 `.devcontainer/` とする。
- ソースコードはBind Mountする。
- 言語別の設定ファイルはプロジェクトルートに配置する。
- 生成対象は `.devcontainer/` と、選択エディタの設定、`.gitignore`、Python選択時のruff.toml、全環境のbiome.jsonに限定する。`.worktree/` は既定のNamed Volumeのマウント先として使用する。
- `.python-version`、`pyproject.toml`、`package.json`、新規ロックファイル、`README.md`、`plugins/`、src・tests等の雛形は生成しない。既存ファイルは保持し、使用言語の選択だけでアプリ初期化を行わない。
- ツール起動による不要ディレクトリの作成も検証する。MulmoTerminal 16.0.0の標準構成では、確認済みの `MULMOTERMINAL_SKIP_INSTALLED_PLUGINS=1` でインストール済みプラグインの読込・監視を無効にし、pluginsディレクトリの自動作成を防ぐ。利用中のプラグインがある既存構成は無断で無効化しない。別バージョンでは実装の対応を確認する。
- AGENTS.md・CLAUDE.mdは新規作成しない。既存指示ファイルへの変更が必要な場合は既存記述を保持する。

### Git管理対象外

- `.vscode/`
- `.devcontainer/.env`
- 認証情報
- 言語固有の一時ファイル、キャッシュ、依存パッケージディレクトリ

`.env.example`、Containerfile、compose.yaml、ruff.toml、biome.json、ロックファイルはGit管理対象とする。

`.env.example` は設定キーのみを記載し、値はすべて空欄（`KEY=`）とする。サンプル値やプレースホルダーも入れない。確定したプロジェクト名やポートなどの値は `.devcontainer/.env` のみに保存する。

## 8. 新規・既存プロジェクトへの対応

新規プロジェクトの立ち上げと既存プロジェクトのコンテナ化の両方に対応する。

### 新規プロジェクト

- 使用言語を確認する。
- 第7節のコンテナ関連設定のみ生成する。`uv init`・`npm init` 等のアプリ初期化は行わない。
- Gitリポジトリを初期化する。

### 既存プロジェクト

- 既存の使用言語、ランタイム、ロックファイルを調査する。
- 既存のバージョン指定や設定を優先する。
- 既存ファイルを無断で上書きしない。
- 設定の競合がある場合はユーザーに確認する。
- AGENTS.md、CLAUDE.mdなどは既存の記述を維持する。CLAUDE.mdは新規作成しない。

## 9. 認証情報・データの永続化

すべての認証情報および永続化領域をプロジェクト単位で分離する。

対象：

- Claude Codeの認証情報・設定・履歴
- Codexの認証情報・設定・履歴
- GitHub CLIの認証情報・設定
- MulmoTerminalの設定
- Git Worktree

### 管理ルール

- プロジェクト専用のNamed Volumeを利用する。
- コンテナ間でVolumeを共有しない。
- 初回起動時にコンテナ内でユーザー自身がログインする。
- コンテナを再作成してもデータを維持する。
- Claude Code・Codexのログイン情報を含むすべての認証保存先を専用Named Volumeに保持する。通常の停止・再起動・再ビルド・コンテナ再作成で再ログインを不要にする。認証の失効やサービス側で再認証が必要な場合は除く。
- 認証情報をContainerfileや.envに記述しない。
- Skillは認証情報の取得・コピーを行わない。

認証情報の保存先は各ツールの公式仕様を確認する。

### ホストからの設定共有

- ホストのClaude Code・Codexの設定、指示ファイル、スキル、認証情報はコンテナに共有・コピーしない。
- コンテナ内で独立した設定を利用する。

## 10. ポート管理

- 使用されていないポートを自動で割り当てる。
- ユーザーによる手動指定も可能にする。
- 割り当てたポートは `.devcontainer/.env` に保存する。
- コンテナ再起動時にポートを変更しない。
- ポート競合時はユーザーに確認する。
- ホスト側へのポート公開は127.0.0.1に限定する。
- 不要なポートは公開しない。

MulmoTerminalおよび必要な開発サーバーのポートを管理する。

## 11. Git Worktree

- Claude Code・Codex CLIで実装作業を開始すると、作業専用のWorktreeとブランチを自動作成し、その中で作業する構成をSkillが生成する。MulmoTerminal経由と直接CLI利用の両方を対象とする。
- 配置先はメインプロジェクト直下の `.worktree/<一意な作業名>` に統一する。既存Worktree内では再利用し、入れ子にしない。
- Worktreeはプロジェクト専用のNamed Volumeを `/workspace/.worktree` にマウントして保存する。メインリポジトリのGitメタデータも保持し、再作成時のパスを固定する。
- MulmoTerminalの画面からWorktreeを作成・選択できるようにし、アプリの管理先を `/workspace/.worktree` の実体へ接続する。未対応の保存先設定キーを生成せず、固定した版の公式実装に基づく方法を使う。16.0.0ではリポジトリ別の管理ルートを同Named Volumeへのリンクにする。既存データを上書きしない。
- 16.0.0ではサーバーのデフォルトcwdと同じ場所でWorktree欄が非表示になるため、サーバーのデフォルトを状態用Volume内の専用ディレクトリ（例：`/home/node/.mulmoterminal/launcher`）に設定し、開発対象 `/workspace` はcwdPresetsに登録して選択する。Compose・エディタの作業ディレクトリとWorktree実体は変更しない。別版では表示条件を再確認する。
- API作成成功に加え、開発対象で作成・再利用欄が画面に表示されることも検証する。画面未確認なら未検証として報告し、権限エラーと表示条件の問題を混同しない。
- MulmoTerminalの `CODEX_BIN`・`CLAUDE_BIN` は確認済みの実CLIを指し、アプリが選んだWorktreeをそのまま利用する。直接CLI用のラッパーによる別Worktreeの作成をMulmoTerminal経由では行わない。画面の作成・選択と保存先の整合を検証する。
- Worktree作成前に初回コミットの存在を確認し、なければ使用者へ案内する。無断でコミットしない。
- `.gitignore` と共通Gitディレクトリの `info/exclude` で `/.worktree/` を除外し、メインのGit管理に混入させない。追跡済みファイルや既存配置との競合は無断変更しない。
- 既存のAGENTS.md・CLAUDE.mdにのみWorktree運用指示を追記し、いずれも新規作成しない。いずれも既存記述を保持する。自動作成は各ツールの公式対応機構で構成し、指示ファイルのみで自動化を保証したとは扱わない。未対応・未検証の経路は明示する。
- 各WorktreeのHEAD・indexは分離し、ブランチ・履歴は共有する。ホストとコンテナのパス差を考慮し、ホストからの誤ったprune・削除を避ける運用を会話で案内する。
- コンテナ再作成時もWorktreeを維持する。
- 依存パッケージはWorktreeごとに管理する。
- Worktreeの削除やブランチのマージはユーザーの指示に従う。

各ツールの配置先設定・自動作成方法は生成時に公式仕様で確認する。配置、Git除外、専用ブランチ、自動作成・再利用、再作成後のGit操作を検証する。詳細は `references/worktrees.md` に従う。

## 12. エディタ連携（VSCode・Zed）

- 使用エディタはVSCode・Zed・両方・なしから選択し、既に確定している場合は再質問しない。
- コンテナ接続中のVSCode・ZedのGUIから作成するGit Worktreeも `/workspace/.worktree/<一意な作業名>` に保存し、同じNamed Volumeを利用する。メインリポジトリから操作し、Worktree内への入れ子作成を避ける。
- Zedの `.zed/settings.json` に `git.worktree_directory: ".worktree"` をマージする。VSCodeの `.vscode/settings.json` には `git.detectWorktrees: true` をマージし、標準GUIの初回保存先選択で親フォルダ `/workspace/.worktree` を選び、その記憶を利用する。VSCodeに保存先を固定する架空の設定キーや内部ストレージの直接変更は追加しない。
- 各エディタのGUI作成・実保存先・登録パス・開き直しを検証する。VSCodeの初回保存先選択やGUI検証が未実施なら明記する。エージェントパネルや拡張独自の作成経路は別途確認する。
- VSCodeまたはZedの選択時に共通の `.devcontainer/devcontainer.json` を生成する。
- VSCodeには `.vscode/settings.json`、Zedには `.zed/settings.json` を生成し、選択言語に対応するコンテナ内の固定ツールと保存時フォーマットを設定する。両方の選択時は両方を生成する。
- VSCodeの `.vscode/settings.json` にも `dev.containers.dockerPath` を設定し、Podman選択時は `"podman"`、Docker選択時は `"docker"` とする。既存の他の設定は保持する。
- 指定していないエディタの設定ディレクトリや拡張設定は生成しない。エディタなしの場合はどちらも生成しない。全環境でJSON・JSONCの保存時整形にコンテナ内のBiomeを設定する。
- 選択したエンジンとエディタに応じ、`.devcontainer/editor-settings/<vscode または zed>/settings.json` にホスト側設定の反映用ファイルを生成する。Docker＋Zedは `use_podman: false`、Podman＋Zedは `use_podman: true`、Docker＋VSCodeは `dev.containers.dockerPath: "docker"`、Podman＋VSCodeは `dev.containers.dockerPath: "podman"` とする。
- ホストのユーザー設定に必要なエンジン選択キーのみをマージすることを、グローバル設定を変更しない方針の例外とする。既存の他のキー・コメントを保持し、競合する既存値は変更案を示して確認する。ホスト設定へアクセスできない場合も反映用ファイルを作成し、未反映のキーと適用先・手順を会話で案内する。プロジェクト側のファイル生成だけでホスト設定済みとは扱わない。
- `.zed/` とホスト設定の反映用ファイルは `.vscode/` と同様にGit管理対象外とする。ホスト設定や認証情報のコピーは行わない。
- 設定の配置・検証・公式情報は `references/editors.md` に従う。

- VSCodeの利用は任意とする。
- VSCodeまたはZedを選択した場合は `.devcontainer/devcontainer.json` を生成し、Git管理対象とする。
- `dockerComposeFile` で同じ `compose.yaml` を参照し、`service` に開発サービス、`workspaceFolder` にコンテナ内のプロジェクトルート、`remoteUser` に構成済みの非rootユーザーを指定する。
- `overrideCommand: false` でMulmoTerminalの起動を維持し、`shutdownAction: "none"` でエディタ終了時もコンテナを稼働させる。
- Dev Containersで既存の開発コンテナに接続する。
- VSCode専用の別コンテナは作成しない。
- 使用言語に応じた拡張機能の推奨設定を生成する。
- Ruff拡張機能は `charliermarsh.ruff` を利用する。
- Biome拡張機能は `biomejs.biome` を利用する。
- Containerfileで固定したRuff・Biomeを使用するよう設定する。
- 保存時の自動フォーマットを有効にする。
- .vscodeディレクトリはGit管理対象外とする。
- エディタのグローバル設定は、エンジン選択キーのマージを除き変更しない。
- Docker・Podmanそれぞれの接続方法を案内する。

## 13. セキュリティ

- PodmanはRootlessで利用する。
- DockerもRootlessを推奨する。
- コンテナ内では非rootユーザーを使用する。
- privilegedモードは禁止する。
- Docker・Podmanの管理ソケットをマウントしない。
- ホストのホームディレクトリ全体をマウントしない。
- SSH秘密鍵は原則マウントしない。
- 対象プロジェクト以外のソースコードをマウントしない。
- Linux Capabilitiesは必要最小限とする。
- ネットワーク通信は許可する。

### AIエージェントの内部サンドボックス

検討対象外とする。

Claude CodeおよびCodexの標準設定を変更しない。

## 14. コンテナのライフサイクル管理

管理用シェルスクリプトは生成しない。

Composeの標準コマンドのみで操作できるようにする。

### Podman

    cd .devcontainer
    podman compose up -d

### Docker

    cd .devcontainer
    docker compose up -d

### その他の要件

- Composeからイメージをビルドできるようにする。
- コンテナ起動時にMulmoTerminalを自動起動する。
- 停止、再起動、再ビルド、ログ確認はComposeで行う。
- 通常のコンテナ削除ではNamed Volumeを維持する。
- 操作方法は会話で案内し、README.mdは作成・追記しない。

## 15. Skillの実行フロー案

1. 新規・既存プロジェクトの判定
2. Docker・Podmanの選択
3. 使用言語の確認
4. パッケージマネージャーの確認
5. バージョンの確認
   ホストOS・実行場所・使用エディタ・ポート要件も確認し、未確定事項の回答が揃うまで構成の生成・ビルド・起動へ進まない。
6. 既存環境・ポート競合の調査
7. コンテナ構成の決定
8. 設定ファイルの生成
9. ビルド・起動・動作検証
10. 構築結果・操作方法・初回認証手順の案内

## 16. 未決定事項

以下は引き続きユーザーと検討する。

### 16.1 動作検証

Skillは設定ファイルの生成に加え、実際のイメージのビルド、コンテナの起動、動作検証まで担当する。

- 初回ログインはユーザー自身が行い、Skillによる動作検証は初回認証を必要としない範囲で行う。
- 実行環境の制約で検証できない項目がある場合は、実施できた検証結果と、未実施の項目・理由を報告する。
- 未実施の必須検証が残る場合は、全体の結果を「検証未完了」と表示する。
- 未実施の検証について、再開に必要な前提条件と実行手順を案内する。
- 検証結果は会話上で報告し、専用の検証レポートファイルは生成しない。

ホスト側の前提ツール不足については、第3節の方針に従い、必要なツールのインストールを案内するだけとし、詳細なインストール手順は案内しない。

以下を必須の検証項目とする：

- Composeの構文
- イメージのビルド
- コンテナの起動
- ホスト側からMulmoTerminalへのHTTP接続
- 導入対象の各CLIの起動確認
- 導入したツールと固定バージョンの一致
- 全環境でのBiomeのJSON整形と、選択言語に応じたRuff・Biomeの動作
- 非rootユーザーによる必要な領域への読み書き
- コンテナ再作成後のNamed Volumeのデータ保持

認証が必要な操作は検証対象に含めない。Named Volumeの永続化は検証用ファイルで確認する。

既存の開発コンテナを永続化検証のために再作成する場合は、作業を中断する可能性があるため、事前にユーザーへ確認する。

標準の検証範囲は開発コンテナと導入ツールまでとする。プロジェクト固有のテスト・アプリ起動は、ユーザーが指定した場合に実施する。

すべての検証に成功した場合は、コンテナとMulmoTerminalを起動したままにし、接続URLを案内する。

検証が失敗・未完了で終了した場合は、原因調査や検証再開のために起動中のコンテナをそのまま残し、現在の状態と停止方法を案内する。

#### 検証失敗時の修正範囲

- Skillが生成・変更したコンテナ構成に原因がある場合は、Skillが修正して再検証する。
- 既存のアプリコードやホスト環境の変更が必要な場合は、原因と対応案を説明してユーザーに確認する。

### 16.2 Skill自体の構成

SKILL.mdと、スキル側で実行する `scripts/preflight.mjs` を配置する。共通の設定ファイル探索、選択エンジンの利用確認、ホストの空きポート確認を依存パッケージなしで実行する。生成先プロジェクトに管理スクリプトを配置するものではない。補助スクリプトの動作は `node --test scripts/preflight.test.mjs` で検証する。

Claude Code・Codex双方で利用できる形式を検討する。

`assets/container/` にContainerfile・Compose・env・build ignoreのテンプレートを同梱し、`references/templates.md` に置換方法を置く。固定バージョン、導入命令、保存先、起動引数は生成時に公式仕様を確認して埋める。テンプレートは実行可能な検証済み構成としては扱わない。

### 16.3 コーディング規約

- 行幅
- インデント幅
- クォート形式
- Linterのルール
- 保存時のリント自動修正
- AIエージェントへのコーディング規約の伝達方法

### 16.4 その他

- コンテナ構築後の更新方法
- バージョンアップ時の既存Volumeの扱い
- エラー発生時の処理
- Skillのテスト方法

## 17. 実装時の技術調査

以下は公式ドキュメントおよびソースコードを確認すること。

- MulmoTerminalのコンテナ内起動方法
- MulmoTerminalの起動引数・環境変数
- MulmoTerminalのWorktree管理仕様
- Claude Code・Codexの認証情報保存先
- Docker・Podman Composeの互換性
- Rootless環境でのUID・GID管理
- WSL2からWindowsへのポート転送
- VSCode Dev ContainersとPodmanの互換性
- Ruff・Biome拡張機能の実行バイナリ指定方法

未確認の仕様を推測で実装しないこと。

## 18. 参考資料

- MulmoTerminal
  https://github.com/receptron/mulmoterminal
- MulmoTerminal公式ドキュメント
  https://www.mulmoterminal.com/
- Podman
  https://docs.podman.io/
- Docker
  https://docs.docker.com/
- WSL
  https://learn.microsoft.com/ja-jp/windows/wsl/
- Codex
  https://developers.openai.com/codex/
- Claude Code
  https://code.claude.com/docs/
- Agent Skills
  https://agentskills.io/
- Ruff
  https://docs.astral.sh/ruff/
- Biome
  https://biomejs.dev/
- uv
  https://docs.astral.sh/uv/
- pnpm
  https://pnpm.io/
- VSCode Dev Containers
  https://code.visualstudio.com/docs/devcontainers/containers

## 19. 引き継ぎ時の注意事項

- 現在はSKILL.mdの初版作成段階である。実際のコンテナ構築・実機検証は未実施。
- 確定済みの仕様を無断で変更しない。
- 未決定事項についてユーザーに一つずつ質問する。
- ユーザーの回答を仕様書に反映する。
- 技術的な問題を発見した場合はユーザーに説明する。
- ユーザーから実装開始の指示があるまでSKILL.mdや実装ファイルの生成を開始しない。
- 実機検証していない構成を動作確認済みとして扱わない。
