# Worktreeの配置とGit管理

## 配置と自動作成

### 事前確認

1. メインのディレクトリ名を <repo> とする。inspect の repoName を使い、単純な英数字・ドット・ハイフン・アンダースコア以外はシェル、JSON、YAMLの各構文に合わせて引用・エスケープし、直接埋め込まない。linked worktreeからはメインを特定し直す。
2. ホストとイメージの両方で Git 2.48 以降かつ git worktree add -h が --relative-paths に対応することを確認する。エディタのGitも確認する。非対応なら作成前に止める。古いGitが extensions.relativeWorktrees を読めなくなる影響を説明する。
3. git worktree list --porcelain と旧 .worktree、旧Volume、兄弟の既存内容を確認する。既存の絶対参照は自動変換されない。旧環境で変更を保全し、移行の合意後に必要なツリーだけ git worktree move と git worktree repair --relative-paths で調整する。Volumeを跨ぐ場合は旧環境で別途バックアップとコピーを行い両側の参照を検証する。無断の移動・削除・prune・Volume初期化は禁止。
4. ホストのメインで git config --local worktree.useRelativePaths true を実行する。グローバル設定は変更しない。兄弟の <repo>.worktrees がなければ作成する。リンクや無関係な既存ディレクトリとの競合は上書きせず報告する。
5. .devcontainer から .. と ../../<repo>.worktrees をそれぞれ /workspace/<repo> と /workspace/<repo>.worktrees にBind Mountする。親全体は共有しない。非rootでの書込みと再作成後の保持を確認する。

選択したClaude Code・Codex CLI・MulmoTerminalの公式仕様を調査し、作業開始時のWorktree作成と作業ディレクトリ切替を、対応する設定・hook・起動方法で構成する。管理用シェルスクリプトは生成しない。存在しないオプションや共通の設定キーを捏造しない。直接CLIを使う経路も対象とし、一方のツールの設定で他方まで対応済みとは扱わない。利用できる仕組みでは自動化できない場合は、その経路を未対応として報告し、指示ファイルだけで自動化済みとしない。

### MulmoTerminalからの作成・選択

16.0.0ではデフォルトcwdでWorktree欄が隠れる。起動は `--cwd /workspace` とし、画面で `/workspace/<repo>` とエージェントを選択する。管理パスは選択したメインの絶対パスから求める。

別バージョンでは実際の表示条件を確認し、同じ制約がなければ不要な回避策を追加しない。アプリ本体やバンドルJSを改変して欄を表示させない。

MulmoTerminalの画面でタスク名を入力してWorktreeを作成し、既存Worktreeを選択してセッションを開ける構成にする。MulmoTerminalが選んだWorktreeとは別のWorktreeをCLIのラッパーで作成しない。`CODEX_BIN`・`CLAUDE_BIN` に確認済みの実CLIの絶対パスを設定し、直接CLI利用向けの自動作成ラッパーがある場合もMulmoTerminal経由では迂回する。これらはMulmoTerminalサーバーの起動環境へ設定し、ユーザー設定JSONの未対応キーとして書かない。

16.0.0の公式npmパッケージでは、管理先は `<MULMOTERMINAL_HOME または ~/.mulmoterminal>/worktrees/<リポジトリ名>-<絶対パスのSHA-1先頭8文字>/<タスク名>`。任意のWorktree保存先を直接指定する設定キーはない。`MULMOTERMINAL_HOME=/workspace/<repo>.worktrees` とするだけでは要求する配置にならず、アプリ設定・履歴の保存先まで変わるため使用しない。

ContainerfileのENTRYPOINTで `~/.mulmoterminal/worktrees/<repo>-<hash>` から `/workspace/<repo>.worktrees` へリンクする。同じリンクは再利用し、異なるリンク・実ディレクトリなら停止する。管理先や版を変更した場合は実装に合わせて調整する。リンクだけを状態用Volumeに保持する。

初回コミットがない状態では `git worktree add` は利用できない。起動前にHEADの有無を確認し、未作成なら初回コミットが必要と案内する。ユーザーの指示なしにコミットしない。画面での作成・選択手順、実保存先、初回コミットの前提は会話で案内する。

生成先に既存のAGENTS.mdまたはCLAUDE.mdがある場合のみ、既存記述を保持して次の運用指示を追記する。いずれも新規作成しない。ファイルがなければ会話で運用を案内する。矛盾する既存指示がある場合は調整を確認する。

- 実装開始前にメインリポジトリを特定し、既存のWorktree内ならそれを再利用する。
- メインで開始した作業は、一意なブランチと `<メインルート>.worktrees/<一意な作業名>` を `git worktree add` で作り、そのディレクトリへ移ってから変更する。基点は依頼・既存運用に従い、未コミット変更を自動移動しない。
- Worktree親ディレクトリ内で `git init` せず、Worktreeの作成をcloneやフォルダコピーで代用しない。別作業のブランチ・ファイルを変更しない。
- 削除・マージはユーザーの指示に従う。

## Git管理の混在防止

- 兄弟ディレクトリ用のGit除外は不要。既存の除外は保持する。
- 既存プロジェクト自体がlinked worktreeの場合は、共通Gitディレクトリと参照先がコンテナから到達可能か確認する。対象外プロジェクトのマウントで解決せず、未解決なら構築を検証完了としない。
- GitのHEADとindexはWorktreeごとに分かれるが、ブランチ・履歴・オブジェクトは共有される。独立したリポジトリとは説明しない。
- ホストとコンテナから各1件作り、双方の git worktree list --porcelain と各ツリーの git status を照合する。Worktreeの .git と管理側の gitdir が両方とも相対参照であることを確認する。

## 構築時の検証

初回認証不要の範囲で、一時ブランチ・Worktreeを使い、配置先、専用ブランチ、メインと別のHEAD/index、メインの `git status` にWorktree内の変更が現れないことを確認する。`git worktree list --porcelain` も確認する。コンテナ再作成後にファイル保持だけでなくWorktree側のGit操作ができることを確認する。検証用に自分で作った変更・Worktree・ブランチだけを後始末し、既存の作業には触れない。

CLIごとの自動作成経路と既存Worktree再利用も検証する。認証が必要で実施できない場合はその項目を未検証とし、静的な設定確認と分けて報告する。

MulmoTerminal経由ではアプリのWorktree作成機構で一時Worktreeを作り、一覧に表示されること、実体が `/workspace/<repo>.worktrees` 配下であること、そのWorktreeを選択した起動で別のWorktreeが増えないことも確認する。シンボリックリンクの別名パスと実パスの両方を考慮し、パス文字列の不一致だけで既存Worktreeを拒否しない。CLIバージョン確認だけでは画面からのセッション起動の検証としない。

API の `cwd` と画面を確認し、初期ディレクトリが `/workspace`、選択先が `/workspace/<repo>` であることを検証する。Worktree の API 作成・画面表示・対話セッション起動はそれぞれ結果を報告する。画面を確認できなければ表示検証は未実施とする。過去の権限エラーは別途ログ等で確認する。

Git仕様の参照先：[git-worktree](https://git-scm.com/docs/git-worktree)。ツール固有の起動設定は生成時に公式仕様で確認する。
