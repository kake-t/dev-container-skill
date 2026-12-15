# エディタとコンテナエンジンの設定

VSCode・Zedのいずれかを使う場合に読む。両方を選択できる。エディタ用に別のコンテナを作らず、同じComposeサービスを使う。

## 生成とホストへの反映

共通の `.devcontainer/devcontainer.json` を生成する。選択エディタの言語設定は `.vscode/settings.json` または `.zed/settings.json` に保存する。既存ファイルは必要なキーだけマージし、コメントと無関係の設定を保持する。

VSCodeのみなら `.vscode/` のみ、Zedのみなら `.zed/` のみ、両方指定時のみ両方を生成する。ホスト設定の反映用ファイルとdevcontainer.jsonのcustomizationsも選択エディタだけを含める。エディタなしならこれらのエディタ用ファイルは生成しない。Biome本体とルートのbiome.jsonはエディタなしでも必須。

ホスト側のエンジン選択は次の表に従う。同梱テンプレートから選択エディタの `.devcontainer/editor-settings/<editor>/settings.json` を生成する。このファイルは反映用であり、エディタが自動で読む場所ではない。

| エンジン | エディタ | ホストのユーザーsettings.jsonへ反映するキー |
| --- | --- | --- |
| Docker | Zed | `"use_podman": false` |
| Podman | Zed | `"use_podman": true` |
| Docker | VSCode | `"dev.containers.dockerPath": "docker"` |
| Podman | VSCode | `"dev.containers.dockerPath": "podman"` |

ホスト設定が参照できる場合は対象エディタのユーザー設定に上記キーだけをマージする。既存値が選択エンジンと異なる場合は、他プロジェクトの接続にも影響することを説明して調整を確認する。Zedは `zed: open settings file`、VSCodeは `Preferences: Open User Settings (JSON)` で適用先を確認できる。OS・プロファイル・Stable/Insiders等で異なる実際のパスを確認し、推測した場所に新規作成しない。

ホスト設定にアクセスできなければ反映用ファイルを残し、会話で該当キーをユーザー設定へマージする手順を案内する。ユーザー設定全体を反映用ファイルで上書きしない。Zedの `use_podman` をdevcontainer.jsonに書いたり、プロジェクトの `.zed/settings.json` に置くだけでエンジンが切り替わると説明しない。エディタ起動元のPATHで選択エンジンとComposeが利用可能かも確認する。

## 言語設定と検証

全環境でJSON・JSONCの保存時整形をコンテナ内の固定Biomeで行う設定を生成する。PythonではRuff、JavaScript・TypeScriptではBiomeも設定する。各エディタの現在の公式仕様で実行バイナリのパス指定とフォーマッターの選択方法を確認し、VSCode用のキーをZedへ流用しない。VSCodeのJSON・JSONCにはbiomejs.biomeをフォーマッターとして指定する。ZedはBiome拡張または公式対応の外部フォーマッターを使い、コンテナ内の固定バイナリを参照する。拡張が必要なら共通devcontainer.jsonの `customizations.vscode` と `customizations.zed` に分ける。

生成・変更したJSONはBiomeで整形し、JSONCはコメントを保持する。Git管理対象外の設定がignoreで整形から除外されないことを確認する。未選択エディタの設定やプロジェクトの依存マニフェストは作らない。

`.vscode/`、`.zed/`、`.devcontainer/editor-settings/` をGit管理対象外にする。生成したJSONをパースし、エンジン設定・Compose参照・サービス名・非rootユーザーの整合を確認する。実際のエディタからの接続とフォーマットが未検証なら、その旨と再開手順を報告する。

公式参照（生成時にも対象バージョンの対応を確認）：

- [Zed Dev Containers](https://zed.dev/docs/dev-containers)
- [ZedのPodman設定に関するメンテナ説明](https://github.com/zed-industries/zed/issues/51664)
- [VSCodeのPodman設定](https://code.visualstudio.com/remote/advancedcontainers/docker-options)
- [Zed言語設定](https://zed.dev/docs/configuring-languages)
