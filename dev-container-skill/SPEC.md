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
- 使用しない言語の開発ツールは原則インストールしない。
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

- JavaScriptまたはTypeScriptを使用する場合にインストールする。
- 設定ファイルは `biome.json` とする。
- プロジェクトルートに配置する。
- CLIおよびVSCode拡張機能で共通の設定を利用する。
- LinterおよびFormatterとして利用する。

選択したツールのバージョンに対応する設定ファイルを生成する。

## 7. ディレクトリ構成

コンテナ関連ファイルは `.container/` に集約する。

    project/
    ├── .container/
    │   ├── Containerfile
    │   ├── compose.yaml
    │   ├── .containerignore
    │   ├── .env
    │   └── .env.example
    ├── .vscode/
    │   ├── settings.json
    │   └── extensions.json
    ├── src/
    ├── tests/
    ├── .gitignore
    ├── AGENTS.md
    ├── CLAUDE.md
    └── README.md

- Dockerを選択した場合は `.dockerignore` を使用する。
- ContainerfileはDocker・Podmanともに使用する。
- ビルドコンテキストは原則 `.container/` とする。
- ソースコードはBind Mountする。
- 言語別の設定ファイルはプロジェクトルートに配置する。

### Git管理対象外

- `.vscode/`
- `.container/.env`
- 認証情報
- 言語固有の一時ファイル、キャッシュ、依存パッケージディレクトリ

`.env.example`、Containerfile、compose.yaml、ruff.toml、biome.json、ロックファイルはGit管理対象とする。

## 8. 新規・既存プロジェクトへの対応

新規プロジェクトの立ち上げと既存プロジェクトのコンテナ化の両方に対応する。

### 新規プロジェクト

- 使用言語を確認する。
- 必要な設定ファイルを生成する。
- Gitリポジトリを初期化する。

### 既存プロジェクト

- 既存の使用言語、ランタイム、ロックファイルを調査する。
- 既存のバージョン指定や設定を優先する。
- 既存ファイルを無断で上書きしない。
- 設定の競合がある場合はユーザーに確認する。
- AGENTS.md、CLAUDE.mdなどは既存の記述を維持する。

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
- 初回起動時にユーザー自身がログインする。
- コンテナを再作成してもデータを維持する。
- 認証情報をContainerfileや.envに記述しない。
- Skillは認証情報の取得・コピーを行わない。

認証情報の保存先は各ツールの公式仕様を確認する。

### 任意のホスト設定・スキル共有

- ユーザーの依頼がある場合、ホストのCodex・Claude Code設定、関連する指示ファイル、スキルを個別の読み取り専用Bind Mountで利用する。
- ホーム全体、認証情報、履歴は共有せず、プロジェクト専用Volumeに保持する。
- ホストのホームパスはGit管理外の.envに保存する。
- Windows専用パス・実行ファイル・ホストアプリへの依存はLinuxへの単純マウントでは解消しない。制約を説明し、設定の変換やホスト側変更は別途依頼に従う。

## 10. ポート管理

- 使用されていないポートを自動で割り当てる。
- ユーザーによる手動指定も可能にする。
- 割り当てたポートは `.container/.env` に保存する。
- コンテナ再起動時にポートを変更しない。
- ポート競合時はユーザーに確認する。
- ホスト側へのポート公開は127.0.0.1に限定する。
- 不要なポートは公開しない。

MulmoTerminalおよび必要な開発サーバーのポートを管理する。

## 11. Git Worktree

- Claude Code・Codex CLIで実装作業を開始すると、作業専用のWorktreeとブランチを自動作成し、その中で作業する構成をSkillが生成する。MulmoTerminal経由と直接CLI利用の両方を対象とする。
- 配置先はメインプロジェクト直下の `.worktree/<一意な作業名>` に統一する。既存Worktree内では再利用し、入れ子にしない。
- Worktreeはプロジェクト専用のNamed Volumeを `/workspace/.worktree` にマウントして保存する。メインリポジトリのGitメタデータも保持し、再作成時のパスを固定する。
- `.gitignore` と共通Gitディレクトリの `info/exclude` で `/.worktree/` を除外し、メインのGit管理に混入させない。追跡済みファイルや既存配置との競合は無断変更しない。
- AGENTS.md・CLAUDE.mdの既存記述を保持してWorktree運用指示を追記する。自動作成は各ツールの公式対応機構で構成し、指示ファイルのみで自動化を保証したとは扱わない。未対応・未検証の経路は明示する。
- 各WorktreeのHEAD・indexは分離し、ブランチ・履歴は共有する。ホストとコンテナのパス差を考慮し、ホストからの誤ったprune・削除を避ける運用をREADMEに記載する。
- コンテナ再作成時もWorktreeを維持する。
- 依存パッケージはWorktreeごとに管理する。
- Worktreeの削除やブランチのマージはユーザーの指示に従う。

各ツールの配置先設定・自動作成方法は生成時に公式仕様で確認する。配置、Git除外、専用ブランチ、自動作成・再利用、再作成後のGit操作を検証する。詳細は `references/worktrees.md` に従う。

## 12. VSCode連携

- VSCodeの利用は任意とする。
- Dev Containersで既存の開発コンテナに接続する。
- VSCode専用の別コンテナは作成しない。
- 使用言語に応じた拡張機能の推奨設定を生成する。
- Ruff拡張機能は `charliermarsh.ruff` を利用する。
- Biome拡張機能は `biomejs.biome` を利用する。
- Containerfileで固定したRuff・Biomeを使用するよう設定する。
- 保存時の自動フォーマットを有効にする。
- .vscodeディレクトリはGit管理対象外とする。
- VSCodeのグローバル設定を変更しない。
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

    cd .container
    podman compose up -d

### Docker

    cd .container
    docker compose up -d

### その他の要件

- Composeからイメージをビルドできるようにする。
- コンテナ起動時にMulmoTerminalを自動起動する。
- 停止、再起動、再ビルド、ログ確認はComposeで行う。
- 通常のコンテナ削除ではNamed Volumeを維持する。
- 操作方法はREADME.mdに記載する。

## 15. Skillの実行フロー案

1. 新規・既存プロジェクトの判定
2. Docker・Podmanの選択
3. 使用言語の確認
4. パッケージマネージャーの確認
5. バージョンの確認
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
- 選択言語に応じたRuff・Biomeの動作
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
