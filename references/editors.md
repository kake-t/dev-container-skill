# エディタとコンテナエンジンの設定

VSCode・Zedのいずれかを使う場合に読む。両方を選択できる。エディタ用に別のコンテナを作らず、同じComposeサービスを使う。

## プロジェクト設定の生成

共通の `.devcontainer/devcontainer.json` を生成する。選択エディタの設定は `.vscode/settings.json` または `.zed/settings.json` に保存し、既存のコメントと無関係の設定を保持して必要なキーだけマージする。

新規ファイルの既定の改行コードはLF（`\n`）にする。VSCodeでは `"files.eol": "\n"`、Zedでは `"line_ending": "prefer_lf"` をマージする。

VSCodeでPodmanを選択した場合は `.vscode/settings.json` に `"dev.containers.dockerPath": "podman"` をマージする。Dockerの場合は `"docker"` にする。`vscode-workspace-settings.json.tmpl` の `CONTAINER_ENGINE` を置換し、言語設定・Worktree設定と併合する。

VSCode・Zedともホストのユーザー設定・グローバル設定はエンジン選択キーを含めて変更しない。ユーザー設定への反映用ファイルは生成せず、変更手順も案内しない。

Zedの `use_podman` をユーザー設定に書き込まない。プロジェクトの `.zed/settings.json` やdevcontainer.jsonに置くだけでエンジンが切り替わると説明しない。既存設定で選択エンジンに接続できるか確認し、プロジェクト単位の接続方法を公式仕様で確認できなければ、設定を推測せず接続未検証の理由を報告する。

VSCodeのみなら `.vscode/` のみ、Zedのみなら `.zed/` のみ、両方指定時のみ両方を生成する。devcontainer.jsonのcustomizationsも選択エディタだけを含める。エディタなしならエディタ用ファイルは生成しない。Biome本体とルートのbiome.jsonはエディタなしでも必須。エディタ起動元のPATHで選択エンジンとComposeが利用可能かも確認する。

## 言語設定と検証

全環境でJSON・JSONCの保存時整形をコンテナ内の固定Biomeで行う設定を生成する。PythonではRuff、JavaScript・TypeScriptではBiomeも設定する。各エディタの現在の公式仕様で実行バイナリのパス指定とフォーマッターの選択方法を確認し、VSCode用のキーをZedへ流用しない。VSCodeのJSON・JSONCにはbiomejs.biomeをフォーマッターとして指定する。ZedはBiome拡張または公式対応の外部フォーマッターを使い、コンテナ内の固定バイナリを参照する。拡張が必要なら共通devcontainer.jsonの `customizations.vscode` と `customizations.zed` に分ける。

生成・変更したJSONはBiomeで整形し、JSONCはコメントを保持する。Git管理対象外の設定がignoreで整形から除外されないことを確認する。未選択エディタの設定やプロジェクトの依存マニフェストは作らない。

`.vscode/`、`.zed/` をGit管理対象外にする。生成したJSONをパースし、エンジン設定・Compose参照・サービス名・非rootユーザーの整合を確認する。実際のエディタからの接続とフォーマットが未検証なら、その旨と再開手順を報告する。

### Pythonの保存時import整理

Pythonを選択した場合、選択したエディタのプロジェクト設定に以下をマージする。既存の言語設定やコードアクションは保持する。

VSCodeの `.vscode/settings.json` では、明示的な保存時にRuffでimportを並べ替える。

```json
{
  "[python]": {
    "editor.codeActionsOnSave": {
      "source.organizeImports.ruff": "explicit"
    }
  }
}
```

Zedの `.zed/settings.json` では、Pythonの保存時フォーマットとRuffのimport整理を有効にする。

```json
{
  "languages": {
    "Python": {
      "format_on_save": "on",
      "code_actions_on_format": {
        "source.organizeImports.ruff": true
      }
    }
  }
}
```

## PodmanでのVS Code Serverの接続検証（Windows・WSL共通）

VSCodeを選択した場合は、Compose単体の起動確認に加え、Dev Containersで開いた後の実コンテナを確認する。WSL内のPodmanを使う場合は同じディストリビューション・同じ一般ユーザーで実行する。接続を試せない場合は未検証と報告する。

Dev Containersが外部Volumeを `/vscode` に追加すると、Containerfileで設定した同名ディレクトリの権限はマウントで隠れる。Composeに同じ宛先を重複指定せず、共有Volumeの削除・一括chown・chmod 777やroot常用で回避しない。

以下はWSLの例。コンテナ名は `podman ps` と接続ログで照合し、`dev` は実際の `remoteUser` に置き換える。

```sh
c=quoteinvoiceautomation_dev_1
podman inspect --format '{{range .Mounts}}{{if eq .Destination "/vscode"}}{{.Type}} {{.Name}} RW={{.RW}}{{end}}{{end}}' "$c"
podman exec -u dev "$c" sh -ec '
  id
  d=/vscode/vscode-server/bin/linux-x64
  while [ ! -d "$d" ] && [ "$d" != /vscode ]; do d=$(dirname "$d"); done
  ls -ldn "$d"
  probe=$(mktemp -d "$d/.write-test.XXXXXXXX")
  rmdir "$probe"
'
```

アーキテクチャやパスはログに合わせる。検査に成功したら再接続し、対象コミットのServerインストール完了とコンテナ内ターミナルの起動を確認する。親ディレクトリの存在だけで成功と判定しない。

コンテナは起動していても、Dev Containersのログに `Installing VS Code Server` と `mkdir: cannot create directory ‘/vscode/vscode-server’: Permission denied` が出ると、VS Codeから接続できない。ログに出たコンテナと、Dev Containersが使うUID・GIDで `/vscode` を確認する。以下は `quote-invoice-automation-dev-1` と `1000:1000` の事例。

```bash
podman exec -u 1000:1000 quote-invoice-automation-dev-1 ls -ld /vscode
podman exec -u 1000:1000 quote-invoice-automation-dev-1 test -w /vscode
podman exec -u 1000:1000 quote-invoice-automation-dev-1 test -x /vscode
podman inspect --format '{{json .Mounts}}' quote-invoice-automation-dev-1
```

`ls -ld` で所有者とモードを確認し、`test -w` の終了コードで同じユーザーが書き込めるかを確認する。書き込めない場合は `podman inspect` で `/vscode` のマウント元と読み取り専用かどうかを確認する。対象ユーザーが所有する書き込み可能なマウントで、ディレクトリのモードだけが原因なら、該当ディレクトリに所有者の書き込み・検索権限を付ける。

```bash
podman exec -u 1000:1000 quote-invoice-automation-dev-1 chmod u+wx /vscode
```

既存の `/vscode/vscode-server` 配下で失敗する場合も、ログが示す親ディレクトリの所有者とモードを同じ方法で確認する。所有者やマウント設定が原因なら、対象マウントの管理元で該当設定を修正する。`test -w` と `test -x` が成功したらVS Codeから接続をやり直し、Serverのインストールが完了するか確認する。

## GUIからのGit Worktree作成

コンテナへ接続したエディタでメインリポジトリ `/workspace/<repo>` を開き、GUIから作成するWorktreeも `/workspace/<repo>.worktrees/<一意な作業名>` に配置する。同じNamed Volumeを利用し、ホスト側や別コンテナへ作成しない。Worktree内から新しいWorktreeを作るときはメインリポジトリを開き直して操作し、`.worktree` を入れ子にしない。既存ブランチの二重checkoutを強制しない。

### Zed

`.zed/settings.json` に次をマージする。`git.worktree_directory` はメインリポジトリからの相対パスであり、`/workspace/<repo>`  から兄弟の `../<repo>.worktrees` を指定する。@@REPO_NAME@@ は生成時に置換する。言語・Biomeの設定も同じファイルへマージし、上書きしない。

```json
{
	"git": {
		"worktree_directory": "../@@REPO_NAME@@.worktrees"
	}
}
```

同梱の `zed-workspace-settings.json.tmpl` を起点にする。ZedのGit Worktree pickerから作成して実保存先を確認する。作成直後にdetached HEADとなる版では、作業を始める前にbranch pickerで一意な作業ブランチを作成・選択する。GUIと設定の対応は利用版で確認する。

### VSCode

標準Git拡張の確認済み実装は、GUIで選んだ親フォルダをリポジトリごとに記憶する方式で、作成先を固定する公開設定はない。架空の `git.worktreePath` 等をsettings.jsonへ追加したり、VSCodeの内部ストレージを書き換えたりしない。

コンテナ内の `/workspace/<repo>` を開き、Source Control Repositories → 対象リポジトリの `...` → `Worktrees` → `Create Worktree` で一意な作業ブランチを指定する。ホストではメインの兄弟 `<repo>.worktrees`、コンテナでは保存先の親フォルダに `/workspace/<repo>.worktrees` を選ぶ。既存Worktreeのフォルダやマウント先自体を1つのWorktreeとして上書きしない。以降は記憶された親フォルダが候補になるが、作成時に最終パスを確認する。この初回選択が未実施なら「保存先の初回GUI選択が必要」と報告し、自動固定済みとは説明しない。

`.vscode/settings.json` には `"git.detectWorktrees": true` をマージし、作成済みWorktreeを検出する。同梱の `vscode-workspace-settings.json.tmpl` を起点とし、言語・Biome設定と併合する。このキーは検出用であり保存先指定ではない。エージェントパネルや追加拡張独自の自動Worktree作成は標準GUIと別経路なので、同じ保存先になると未検証のまま保証しない。

### 検証

選択したエディタごとに、GUIでの作成、`git worktree list --porcelain` の登録パス、`realpath` での `/workspace/<repo>.worktrees` 配下の実体、コンテナ内での開き直しを確認する。Zedの設定確認やVSCodeの `git.detectWorktrees` 設定だけでGUI作成検証を完了としない。GUIを操作できない場合は未検証とし、上記の操作手順を会話で案内する。既存Worktreeは移動・削除しない。

公式参照（生成時にも対象バージョンの対応を確認）：

- [Zed Dev Containers](https://zed.dev/docs/dev-containers)
- [ZedのPodman設定に関するメンテナ説明](https://github.com/zed-industries/zed/issues/51664)
- [VSCodeのPodman設定](https://code.visualstudio.com/remote/advancedcontainers/docker-options)
- [Zed言語設定](https://zed.dev/docs/configuring-languages)
- [Zed Git Worktree](https://zed.dev/docs/git)
- [Zed設定リファレンス](https://zed.dev/docs/reference/all-settings#git-worktree-directory)
- [VSCode Git Worktrees](https://code.visualstudio.com/docs/sourcecontrol/branches-worktrees)
- [VSCode標準Git拡張の作成先選択実装](https://github.com/microsoft/vscode/blob/main/extensions/git/src/commands.ts)
