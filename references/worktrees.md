# Worktreeの配置とGit管理

## 配置と自動作成

メインリポジトリは `/workspace`、Worktreeの親は `/workspace/.worktree` とする。Composeのプロジェクト専用 `worktrees` Named Volumeをこの親にマウントし、非rootユーザーが書き込めるようにする。メインリポジトリの `.git` はソースのBind Mountで永続化される。両方を保持し、コンテナ再作成時も絶対パスを維持する。既存の `.worktree` にデータがある場合はVolumeで隠さず、既存構成との調整を確認する。

選択したClaude Code・Codex CLI・MulmoTerminalの公式仕様を調査し、作業開始時のWorktree作成と作業ディレクトリ切替を、対応する設定・hook・起動方法で構成する。管理用シェルスクリプトは生成しない。存在しないオプションや共通の設定キーを捏造しない。直接CLIを使う経路も対象とし、一方のツールの設定で他方まで対応済みとは扱わない。利用できる仕組みでは自動化できない場合は、その経路を未対応として報告し、指示ファイルだけで自動化済みとしない。

### MulmoTerminalからの作成・選択

16.0.0の画面 `CellLaunchForm` は、Gitリポジトリかつエージェント選択中かつ選択ディレクトリがサーバーのデフォルトcwdと異なる場合にWorktree欄を表示する。したがって `--cwd /workspace` で起動すると、開発対象 `/workspace` では作成・再利用欄が非表示になる。APIで作成できてもこの表示問題の解決にはならない。

この版ではサーバーのデフォルトを開発リポジトリと分離する。例えば状態用Named Volume内の `/home/node/.mulmoterminal/launcher` を作成し、`--cwd /home/node/.mulmoterminal/launcher` で起動する。実際のHOME・MULMOTERMINAL_HOMEに合わせて配置する。開発対象とCompose・devcontainer.jsonの作業ディレクトリは `/workspace` のままにし、MulmoTerminalの既存config.jsonを保持して `cwdPresets` に `/workspace` を登録する。画面のWORKING DIRECTORYで `/workspace` を選び、Codex等のエージェントを選択する手順を会話で案内する。管理ルートのハッシュは引き続き開発リポジトリ `/workspace` を基準にする。

別バージョンでは実際の表示条件を確認し、同じ制約がなければ不要な回避策を追加しない。アプリ本体やバンドルJSを改変して欄を表示させない。

MulmoTerminalの画面でタスク名を入力してWorktreeを作成し、既存Worktreeを選択してセッションを開ける構成にする。MulmoTerminalが選んだWorktreeとは別のWorktreeをCLIのラッパーで作成しない。`CODEX_BIN`・`CLAUDE_BIN` に確認済みの実CLIの絶対パスを設定し、直接CLI利用向けの自動作成ラッパーがある場合もMulmoTerminal経由では迂回する。これらはMulmoTerminalサーバーの起動環境へ設定し、ユーザー設定JSONの未対応キーとして書かない。

16.0.0の公式npmパッケージでは、管理先は `<MULMOTERMINAL_HOME または ~/.mulmoterminal>/worktrees/<リポジトリ名>-<絶対パスのSHA-1先頭8文字>/<タスク名>`。任意のWorktree保存先を直接指定する設定キーはない。`MULMOTERMINAL_HOME=/workspace/.worktree` とするだけでは要求する配置にならず、アプリ設定・履歴の保存先まで変わるため使用しない。

この版では `/workspace` 用の管理ルート `~/.mulmoterminal/worktrees/workspace-8af22c44` を `/workspace/.worktree` へのシンボリックリンクにして、アプリの管理パスをNamed Volumeに接続できる。コンテナ内で実際のリポジトリ絶対パスと管理ルートを確認し、対応する場所だけに設定する。アプリ本体は改変しない。既存の実ディレクトリや別のリンクは上書き・移動せず競合を報告する。リンクはMulmoTerminal状態用Volumeに、実体はWorktree用Volumeに保持する。新規構成では起動用管理スクリプトを追加せず、初回起動時の設定または確認済みの起動方法でリンクを準備する。異なる版では固定した版の管理パス・正規化・安全性判定を再確認する。

初回コミットがない状態では `git worktree add` は利用できない。起動前にHEADの有無を確認し、未作成なら初回コミットが必要と案内する。ユーザーの指示なしにコミットしない。画面での作成・選択手順、実保存先、初回コミットの前提は会話で案内する。

生成先に既存のAGENTS.mdまたはCLAUDE.mdがある場合のみ、既存記述を保持して次の運用指示を追記する。いずれも新規作成しない。ファイルがなければ会話で運用を案内する。矛盾する既存指示がある場合は調整を確認する。

- 実装開始前にメインリポジトリを特定し、既存のWorktree内ならそれを再利用する。
- メインで開始した作業は、一意なブランチと `<メインルート>/.worktree/<一意な作業名>` を `git worktree add` で作り、そのディレクトリへ移ってから変更する。基点は依頼・既存運用に従い、未コミット変更を自動移動しない。
- `.worktree` 内で `git init` せず、Worktreeの作成をcloneやフォルダコピーで代用しない。別作業のブランチ・ファイルを変更しない。
- 削除・マージはユーザーの指示に従う。

## Git管理の混在防止

- メインの `.gitignore` に `/.worktree/` を追加する。既存の追跡済みファイルがあれば勝手に追跡解除せず、競合を報告する。
- 新規WorktreeのHEADに除外設定がまだ含まれない場合も考慮し、共通Gitディレクトリの `info/exclude` に `/.worktree/` を重複なく追加する。`git rev-parse --git-common-dir` で場所を確認し、`.git` がディレクトリと決めつけない。
- 既存プロジェクト自体がlinked worktreeの場合は、共通Gitディレクトリと参照先がコンテナから到達可能か確認する。対象外プロジェクトのマウントで解決せず、未解決なら構築を検証完了としない。
- GitのHEADとindexはWorktreeごとに分かれるが、ブランチ・履歴・オブジェクトは共有される。独立したリポジトリとは説明しない。
- コンテナのWorktreeはコンテナ内で管理する。ホストとは絶対パスが異なり、Named Volume内の作業ファイルもホストの `.worktree` から直接見えるとは限らない。ホスト側での `git worktree prune` や削除を通常手順に含めない。必要に応じてコンテナ内から `git worktree lock --reason ...` で保護し、正規の削除前にunlockする。会話でこの制約と、`compose exec dev git -C /workspace worktree list` による確認方法を案内する。

## 構築時の検証

初回認証不要の範囲で、一時ブランチ・Worktreeを使い、配置先、専用ブランチ、メインと別のHEAD/index、メインの `git status` にWorktree内の変更が現れないことを確認する。`git check-ignore` と `git worktree list --porcelain` も確認する。コンテナ再作成後にファイル保持だけでなくWorktree側のGit操作ができることを確認する。検証用に自分で作った変更・Worktree・ブランチだけを後始末し、既存の作業には触れない。

CLIごとの自動作成経路と既存Worktree再利用も検証する。認証が必要で実施できない場合はその項目を未検証とし、静的な設定確認と分けて報告する。

MulmoTerminal経由ではアプリのWorktree作成機構で一時Worktreeを作り、一覧に表示されること、実体が `/workspace/.worktree` 配下であること、そのWorktreeを選択した起動で別のWorktreeが増えないことも確認する。シンボリックリンクの別名パスと実パスの両方を考慮し、パス文字列の不一致だけで既存Worktreeを拒否しない。CLIバージョン確認だけでは画面からのセッション起動の検証としない。

APIの `cwd` と画面のWORKING DIRECTORYを確認し、開発対象 `/workspace` でWorktreeの作成・既存一覧が画面に表示されることも検証する。API作成・画面表示・対話セッション起動はそれぞれ結果を報告する。画面を確認できなければ表示検証は未実施とする。過去の権限エラーは別途ログ等で確認し、非表示条件から権限エラーの原因を断定しない。

Git仕様の参照先：[git-worktree](https://git-scm.com/docs/git-worktree)。ツール固有の起動設定は生成時に公式仕様で確認する。
