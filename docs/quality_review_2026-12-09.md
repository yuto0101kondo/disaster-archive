# OSS品質レビュー・改善報告（2026-12-09）

対象：[リポジトリ](https://github.com/yuto0101kondo/disaster-archive) / [公開サイト](https://yuto0101kondo.github.io/disaster-archive/)。調査の基準は作業前の `main`、コミット [`d5a13fe6851eb94a99da1b090d9aeedd4827579c`](https://github.com/yuto0101kondo/disaster-archive/commit/d5a13fe6851eb94a99da1b090d9aeedd4827579c) です。以下の活動件数は作業前のスナップショットであり、将来の利用・申請実績を示しません。

## 1. 現状と確認した活動

- 既存履歴56コミット。最初のコミットは2026-03-11、最新は **2026-07-21 21:14:52 JST**。3月の画面公開、7月の位置補正・位置精度分類・ひなぎく連携・出典修正が主な履歴。
- GitHub公開APIでスター0、フォーク0、未解決Issue0、未解決PR0、過去PR11件すべてマージ済みと確認。`git shortlog`の作者名は3種類あり、独立した人間の開発者数とはみなさない。複数保守者の体制や継続的な利用の実績は未確認。
- [直近のPagesデプロイ](https://github.com/yuto0101kondo/disaster-archive/actions/runs/29829314477) は基準SHAで成功。既存の品質検証用Actionsはなく、Pagesのビルド成功だけでは機能・データ品質を検証していなかった。
- [APIのリポジトリ情報](https://api.github.com/repos/yuto0101kondo/disaster-archive)、[PR一覧](https://api.github.com/repos/yuto0101kondo/disaster-archive/pulls?state=all&per_page=100)、ローカルGit履歴を確認。GitHubプラグインは当初未接続だったが、その後、対象リポジトリへの読み書き権限を確認できた。
- 利用者数、教育・研究機関での採用、長期保存の達成、支援プログラムへの採択・適格性は確認していない。

## 2. 構成・データ・公開内容の照合

ビルド不要の単一HTMLにJavaScriptを内包し、Leaflet等をCDNで読む静的サイト。4データファイルは計53,320レコード、55,538,785バイト。Python共通パッケージと26個の既存ツール、既存pytestファイルがある。コア処理は標準ライブラリ、任意でtqdm、Shapely、google-cloud-storageを使用する。既存のクラスタ・段階読込・ID突合・再開・画像フォールバックは再利用した。

全4ファイルを構文解析し、ID重複、必須メタデータ、dataset、位置精度、座標範囲、`has_coord`整合性、URL形式等を確認した。**53,320件、エラー0・警告0**。内訳は能登8,872・国交省8,479・Yahoo!35,969。座標あり52,614・なし706。構造上の正常は、歴史的事実や撮影地点の正確性を意味しない。

公開サイトから同名ファイルを取得し、データ4ファイルはSHA-256まで一致。`index.html`はWindowsチェックアウトのCRLFと配信LFの差だけで、LFに正規化すると一致した。今回のコード変更後もデータ4ファイルを変更していない。

| 公開データ | 作業前・公開共通 SHA-256 |
| --- | --- |
| `disaster_data_1.js` | `0aea48ff9b0379b976b4500a787f8864dc58a8f663399d4650219ea0ef4729a8` |
| `disaster_data_2.js` | `aaf9232edfba2c09b40c36c5dc93cb46557fad8b9c519868680a4ab16b78ca66` |
| `disaster_data_3.js` | `15ad4ee15d55359c9651f04ce9889942dbd9641075b68f8fa2aa1141b843ae91` |
| `disaster_data_4.js` | `4f6ac6a384a188aa09cd418dd175a6ecd667883f1e0010980ca5be55487e2f4e` |

## 3. 発見した課題と対応

| 課題 | 実施した改善 |
| --- | --- |
| LICENSE・参加手順・英語案内がない | 独自コード・文書用MIT、適用範囲、日英README、CONTRIBUTING、Issue/PRテンプレート、SECURITYを追加 |
| 第三者資料の権利とコードの利用条件が不明瞭 | データ4ファイル・写真・地理参照値等をMITから明示除外。原典の規約と未確認の許諾・来歴を文書化。公開資料を一括でオープンデータと呼ぶ表現を修正 |
| データ全体の自動検証がない | JavaScriptを実行しないJSON読込・共通検証、CLI、異常ケースのテストを追加 |
| 収穫漏れ・検索窓超過が警告だけで完了し得る | API形式・入力・件数を検証。不完全なスライスを完了扱いにせず、最終出力の上書きを停止。補完収穫も期待件数一致を要求 |
| JSONL書出し中断で旧ファイルが失われる | 一時ファイルからの置換。中断時に旧ファイルが残ることをテスト |
| 画像再開がサイズ>0だけで判定される、IDからパスを構築する | manifestのURL・サイズ・SHA-256による再開確認、ID・variant・URL検証、失敗時の非0終了コード |
| 外部データをHTMLのインラインイベント引数へ埋め込む | データ属性・イベント委譲・通常のリンクへ変更。引用符を含むURLの実ブラウザ回帰テスト |
| 地図CDN失敗が一覧読込も停止させ得る | 一覧読込を独立、地図初期化は表示時に実行。部分読込の状態・復旧案内も表示 |
| 全件のポップアップHTMLを地図更新ごとに作成 | 必要時のみ生成、マーカー再利用、500件ずつ処理し古い絞り込み処理を中断。初期一覧では地図を生成しない |
| divの絞り込み、ラベル・画像alt・状態通知不足 | ネイティブbutton、aria-pressed/expanded、関連ラベル、読み上げ用状態表示、スキップリンク、フォーカス表示、動きの抑制、狭い画面での折返し |
| 外部ライブラリの内容固定がない | 既存の7つの地図JS/CSSにSHA-384 SRIとcrossoriginを付与。依存を増やさず既存版を維持 |
| geocoderの通信失敗を永続キャッシュ、公開Nominatimの間隔0.9秒 | 失敗はキャッシュせず再取得可能に変更。時計にmonotonicを使用。公開Nominatimは最低15秒間隔にし利用制約を明記 |
| 分類ツールに固定Linuxパス | リポジトリ相対パスとdry-runを追加。データ自体は再分類していない |
| CI不在、外部リンク検査不在 | Python/JavaScript/全件検証/Chromiumの品質CI、許可ホスト制限・低負荷サンプルの手動リンク検査を追加。ActionsはSHA固定・読取権限・資格情報を残さないcheckout |

サイトのデザイン・機能を維持しながら操作と表示処理を改善した。カテゴリ・位置精度の値、データ件数、出典URLは変更していない。Googleウィジェットの設定IDは公開設定として既存のものを維持した。確認した現行ソースにAPIキー・秘密鍵の典型的な形式は見つからなかったが、全履歴や全種類の秘密情報を保証する検査ではない。

OSV APIで上記Leaflet関連3パッケージ、検証用Playwright 1.62.1、pytest 9.2.0の版を照会したところ、当日時点で該当する登録脆弱性は返らなかった。動的ウィジェット、任意依存・推移依存を含む完全な監査ではなく、未知の問題がないことを保証しない。

## 4. テスト・公開サイトへの影響

| 検証 | 結果 |
| --- | --- |
| 作業前のpytest | 9件合格 |
| 改善後のpytest（Windows、Python 3.12.14） | 55件合格。API形式変化・取得漏れ・中断・破損再開・パストラバーサル・geocoder再試行等 |
| Node.js 24の単体テスト | 4件合格。HTML/URL安全性・座標・画像リンク |
| 全データ検証 | 53,320件、エラー0・警告0 |
| compileall / node --check / git diff --check | 合格 |
| Playwright 1.62.1＋ローカルChrome | 全件読込、50→100件追加、検索、キーボード、52,614マーカー、絞り込み、ポップアップ、390px画面、画像フォールバック、不正なURL引用、部分読込、CDN障害を確認 |
| 外部リンク検査 | 12 URL中10到達・2件404。サンプルのみ。後述 |

ブラウザ検証はローカルのHTTP配信で実施し、既存7ライブラリを読み込んだ。提供元写真・地図タイル・Googleウィジェットへのリクエストはテストでブロックし、第三者画像を新たに保存・転載していない。画像のフォールバックとURL引用は合成fixtureで検証した。画面キャプチャはGit管理対象外の `reports/desktop.png`、`mobile.png`、`map.png` に保存し表示を確認した。これらは写真・タイルの実表示やクラウド検索の正常動作の証明ではない。

通常のGitHub Actions品質CIは追加した設定であり、このローカル検証だけでGitHub上の実行成功とは扱わない。PR／push後に別途実行結果を確認する。基準サイトとのデータ整合は確認済み。公開反映前の変更は公開サイトの挙動を変えず、`main`へ反映されると画面コードと上記操作性が変わる。

### 検出したリンク切れ

2026-12-09の既定12URLサンプルで、能登の `R06_900_001_00014` と `R06_900_001_00007` の `/sae/api/item/{id}/image.jpg` はHTTP 404。一方、両者の資料ページと `thumbnail.jpg` は到達可能だった。構造を推測して原画像URLを書き換えず、サムネイルへの切替を維持した。`reports/links.json` に時刻・HTTP状態・URLを保存（Git管理対象外）。HTTP 200でも資料本文の完全性は別途確認が必要。

## 5. 変更ファイル

- 共通検証・通信：`src/archive_data.py`、`src/hinagiku/api.py`、`download.py`、`utils.py`。
- CLI：`tools/validate_data.py`、`check_links.py`、`browser_smoke.cjs`、`harvest_hinagiku.py`、`harvest_hinagiku_fill.py`、`download_yahoo_images.py`、`regeocode.py`、`classify_precision.py`。
- 画面：`index.html`、`assets/archive-core.js`、`assets/app.js`。
- テスト・環境：`tests/conftest.py`、`test_archive_data.py`、`test_ingestion_safety.py`、`test_geocoder.py`、`archive-core.test.cjs`、`pytest.ini`、`requirements-dev.txt`、`.gitignore`。
- OSS・文書：`LICENSE`、`LICENSE_SCOPE.md`、`DATA_SOURCES.md`、`README.md`、`README.en.md`、`CONTRIBUTING.md`、`SECURITY.md`、`docs/data_format.md`、本報告、既存のひなぎく文書3ファイル。
- GitHub：`.github/workflows/quality.yml`、`check-links.yml`、`.github/ISSUE_TEMPLATE/bug_report.md`、`data_correction.md`、`.github/pull_request_template.md`。

## 6. 残る課題とロードマップ（提案）

日付・費用・外部協力を確約しない優先順位案。

1. **最優先：権利と来歴**。既存資料の申請・許諾記録、資料別クレジット・二次利用条件、座標補正の出典を管理者が確認する。[石川県規約](https://noto-archive.pref.ishikawa.lg.jp/terms.html)と[震災伝承館ポリシー](https://www.infra-archive311.thr.mlit.go.jp/sitepolicy.html)には個別条件・手続がある。MITコード公開を、資料転載の許諾の代替にしない。[ひなぎく](https://kn.ndl.go.jp/about)の連携先条件、[OSM](https://www.openstreetmap.org/copyright)等の地理データ条件も確認する。
2. **データ品質**。404画像を原典で確認し、権利を守った更新方針を決める。各レコードの取得日時・原典版・加工履歴・精度根拠をsidecar等で残す。AI説明の人手照合と訂正履歴を整備。広い日本域の範囲チェックだけでは同名地名・海上誤配置・撮影地点の誤認は防げない。
3. **収集の保守**。内部APIを安定APIとみなさず、提供元と利用方法を確認する。今回、全件収穫・実画像保存・GCS転送・全補正ツールの実行は行っていない。厳密件数チェックで停止したスライスは手動の分割・復旧が必要。JSONL最終ファイルの置換は原子的だが、複数ファイルを一括で置換するトランザクションではない。
4. **性能**。まだ全メタデータ約55.5MBと大量マーカーをブラウザに保持する。低速回線・低メモリ端末で測定後、検索索引、JSON取得、Web Worker、表示範囲単位の処理を比較する。今回の遅延生成の効果を、未測定の速度倍率・メモリ削減率で宣伝しない。
5. **国際化・アクセシビリティ**。英語UIの辞書化、原文と翻訳の区別、NVDA/VoiceOver、Safari/Firefox、200%以上の拡大、色覚・コントラストの体系的検証へ進む。現時点でWCAG適合を認証・宣言しない。
6. **継続運営**。私的な脆弱性・削除申出窓口、レビュー担当、リリース方針、依存更新、許諾済みスナップショットの保存・復元手順を整備する。動的Google検索への依存・設定公開範囲、バージョン固定したCDNの更新方法も見直す。

Claude for Open Source Programへの申請では、この調査で確認した機能・件数・テスト・実際の開発履歴を記載できる。一方、採択可能性、利用実績、コミュニティ規模を推測で補わない。権利確認と継続的な品質改善を申請と独立して進める。

## 7. コミット・公開状況

ローカルの `improve/oss-quality` に、データ検証、収集保護、画面、CI、文書の5つの論理単位で英語メッセージのコミットを作成した。作業ツリーは検証後にクリーンで、収録データ4ファイルは基準コミットと同一。

変更とテスト結果をpush前に報告した後、公開用の接続を確認した。Gitのdry-runはローカル認証情報が利用できず終了。GitHubプラグインは読み取りできるが、Git treeの作成とブランチ作成がいずれもGitHub APIの **403 `Resource not accessible by integration`** で拒否された。ChatGPT側の許可モードは既定の「Allow low-risk actions」、接続スコープは記録なしだった。スコープの記録なしを権限不存在の証明とは扱わず、正確な拒否原因は接続・GitHub側設定の追加確認が必要としている。権限設定は変更していない。

リモートのブランチ一覧を再読込し、新規ブランチが作成されていないこと、`main`が基準SHAのままであることを確認した。**push相当の公開、Draft PR作成、mainへの反映、GitHub上の新CI実行は未完了**。公開サイトへ今回の変更は反映していない。ローカルの成果物と5コミットは保存し、持ち運び用のGit bundleとパッチをGit管理対象外の `reports/` に出力した。
