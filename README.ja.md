# 呼び出し番号 / Queue Board

[![GitHub Pages](https://github.com/ttomohisa/htmlapps-queue-board/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/ttomohisa/htmlapps-queue-board/actions/workflows/deploy-pages.yml)
[![MIT License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) · [English](README.md)

イベントの受付や商品受け渡しで整理番号を発行し、空いた窓口から順番に呼び出すアプリです。1台のブラウザーで最大4窓口を扱えます。登録も、お客さまの名前や電話番号の入力も不要です。

**[呼び出し番号を開く](https://ttomohisa.github.io/htmlapps-queue-board/)** · [オフライン用HTMLをダウンロード](https://github.com/ttomohisa/htmlapps-queue-board/releases/latest)

[![受付画面。整理番号の発行と窓口ごとの呼び出し](assets/screenshot.png)](https://ttomohisa.github.io/htmlapps-queue-board/)

## 受付を始める

1. 開始番号と窓口数を選びます。001番から1窓口で始めるなら、初期値のまま受付を開始できます。窓口名、チャイム、待合画面の設定は必要なときだけ変更してください。
2. 到着した人に **「001 番を発行」**（番号は順次変わります）を押し、**「最後に発行した番号」** を渡します。ボタンに出ているのは、次の人に発行する番号です。すでに紙の整理券を渡している場合は、その番号を手動で追加します。**紙の番号札を印刷しただけでは、待ち列には入りません。**
3. 空いた窓口で **「001 番を呼ぶ」** のように番号が書かれたボタンを押します。どの窓口も同じ待ち列の先頭から呼び出します。聞こえなかったときは再度呼び、見当たらない場合は不在にします。戻ってきた人は不在一覧から待ち列の末尾に戻せます。対応を終えたら完了にします。
4. お客さまに番号を見せるには、待合用の表示画面を開いて外部モニターへ移します。操作ボタンは表示されず、番号と窓口が大きく出ます。受付を操作するタブは**1つだけ**にしてください。複数のタブで同時に受付を操作すると、後から保存した内容で上書きされます。待合画面は受付タブのボタンから、**同じ端末・同じブラウザープロファイル**に開きます。
5. 最後の人の対応が終わったら **「受付の管理」** を開いて受付を終了し、集計を確認します。「リセット」は終了とは異なり、進行中の受付を破棄します。どちらも確認をキャンセルすれば受付を続けられます。

呼び出し音はオフにもできます。全画面表示と画面のスリープ防止は対応ブラウザーでのみ利用できます。番号は0〜999999。連番は上限で止まり、000には戻りません。未使用の番号は引き続き手動で追加できます。

[待合画面の表示例：呼び出し番号と窓口](assets/display.png)

### スマートフォンで使う

下部の **「操作」** で発券・呼び出しを行い、**「待ち列」** と **「履歴」** で一覧を確認します。PCでは画面を広く使って窓口と待ち列を確認できます。

![スマートフォンの受付画面](assets/screenshot-mobile.png)

ヘッダーの **「？」** で「使い方と注意事項」が開きます。×、Escキー、ダイアログの外側で閉じられます。バージョン、MITライセンス、配布HTMLのビルド日時（UTC）はヘルプの末尾にあります。**EN / JA** で言語を切り替えても、待ち列やCSVの設定は変わりません。

### 紙の番号札を用意する

ヘッダーのプリンターアイコンを開き、番号の範囲、表示桁数（1〜6桁）、札のタイトル、用紙（A4・Letter）、1ページあたりの枚数（1〜20枚）を選びます。プレビューを確認して印刷してください。**1回につき最大1000枚**。受付開始前でも用意でき、印刷を実行しても取り消しても待ち列は変わりません。

### 履歴を残す

「履歴」では全件、または今の絞り込み結果をCSVに保存できます。件数とファイル名を確認してください。該当する番号が0件のときは保存できません。受付終了後の集計からは常に**全件**を保存します。形式はUTF-8（BOM付き）です。同じ受付では履歴と集計でファイル名を引き継ぎます。ファイル名と保存範囲は再読み込みや新しい受付で初期値に戻ります。CSVは記録用で、受付を復元するファイルではありません。

進行中の受付はこのブラウザーに自動保存され、再読み込み後に再開できます。通常の保存先に書き込めないときは同じブラウザーの予備領域に保存を試みます。予備領域の内容が新しい場合、通常の保存先に古い記録が残っていても、新しいほうから再開します。サイトデータの削除、プライベートブラウズ、端末の故障などで失われることがあります。受付の終了・リセット・保存済み受付の破棄では、保存が終わるまで番号操作を一時停止します。失敗した場合はページを閉じずに再試行してください。通常は1回の受付で約1000件までを想定しています。

## オフラインとプライバシー

オフラインでは[最新リリース](https://github.com/ttomohisa/htmlapps-queue-board/releases/latest)から通常版HTMLをダウンロードし、そのファイルを直接開いてください（`file://`）。小さい自己展開版も選べます。Web版は最初の表示時と、待合画面を開く際にHTMLを取得することがありますが、その通信に受付データは含まれません。

外部ライブラリやフォントのダウンロード、分析、外部APIは使いません。番号、窓口設定、履歴はこのブラウザー内で扱います。待合画面の同期には `postMessage` と `BroadcastChannel` を使い、外部通信はCSPの `connect-src 'none'` で制限しています。別の端末のブラウザーとの同期、SMS、オンライン受付、予約、クラウドへのバックアップには対応していません。主な対象はChrome・Edgeで、Firefox・Safariは可能な範囲で対応しています。

## 開発とテスト

ソースは `src/index.template.html`、版情報は `app.config.json` にあります。Windowsでは `build-standalone.bat`、PowerShellでは `build-standalone.ps1` でビルドします。通常版の `dist/index.html`、自己展開版の `dist/index.self-extract.html`、通常版と同内容の `queue-board.html` が生成されます。生成済みHTMLは直接編集しないでください。

検証にはNode.js 24とPowerShellを使用します。アプリの実行にnpmや外部パッケージは不要です。

```powershell
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-powershell-syntax.ps1
pwsh -NoLogo -NoProfile -File .\scripts\check-repository.ps1
```

### マージ後の公開

`app.config.json` のバージョン変更が `main` に入ると、ビルド成功後、そのコミットにタグ（例：`v1.0.4`）を付け、通常版HTML・自己展開版HTML・ZIP・`SHA256SUMS.txt` をGitHub Releaseに公開します。同名タグが別のコミットにある場合は上書きしません。PRや手動の検証実行だけではReleaseは作成されません。GitHub Pagesは別のジョブで公開され、browser-kitty.com本体への反映も別です。

[オフライン確認手順](VERIFY_OFFLINE.md) · [仕様書](APP_SPEC.md) · [変更履歴](CHANGELOG.md) · [開発に参加する](CONTRIBUTING.md) · [サードパーティ表記](THIRD_PARTY_NOTICES.md)

Copyright © 2026 ttomohisa. [MIT License](LICENSE).
