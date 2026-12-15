# 災害空間変遷アーカイブ・マップ

日本語 | [English](README.en.md)

能登半島地震・東日本大震災に関する写真と記録を、地図と一覧で探すための非公式アーカイブ閲覧サイトです。資料への入口を残し、災害の記憶、復旧・復興の過程をたどれる環境を目指しています。

**[公開サイト](https://yuto0101kondo.github.io/disaster-archive/)** · [参加方法](CONTRIBUTING.md) · [出典と権利](DATA_SOURCES.md) · [調査とロードマップ](docs/quality_review_2026-12-09.md)

> ソースコードはMITライセンス。収録データ・写真・地図等にはMITを適用しません。[適用範囲](LICENSE_SCOPE.md)と資料ごとの原典条件を確認してください。
> 説明・位置情報にはAI推定や補正を含み、事実と異なる場合があります。緊急時の避難判断に使用せず、研究等でも原典と照合してください。

## 目的と活用

- 記録の発見と継承：複数の提供元へのリンク、識別子、位置精度を整理し、資料を再発見しやすくする。
- 研究：地域・被害・復興過程を比較するための資料探索を支援する。網羅性や位置の正確性は保証しない。
- 教育・防災：授業や地域学習で原典を確認しながら記録を読み解くための入口とする。資料利用の許諾は別途確認する。
- 長期保存：メタデータ検証、チェックサム、リンク切れ確認により劣化を把握する。現在のサイトは写真を外部参照しており、写真本体の永続保存を実現したものではない。

これらは活用の可能性・開発目的です。教育機関での採用、研究成果、利用者数等の実績は確認できていません。

## 収録データ

2026-12-09に `disaster_data_1.js` ～ `disaster_data_4.js` を全件検証した件数です。提供元の全収録件数ではありません。

| dataset | 出典 | 件数 |
| --- | --- | ---: |
| `noto` | 石川県 令和6年能登半島地震アーカイブ | 8,872 |
| `shinsai` | 国土交通省 震災伝承館 | 8,479 |
| `yahoo` | Yahoo! JAPAN 東日本大震災 写真保存プロジェクト | 35,969 |
| 合計 | | **53,320** |

座標あり52,614件、座標なし706件。Yahoo!由来の35,889件に「ひなぎく」の識別子・権利フラグが付いています。既存の連携は元写真IDで完全一致を用いています。原画像のURLと、ひなぎくのメタデータ提供先は別です。

| `loc_precision` | 分類の意味 | 件数 |
| --- | --- | ---: |
| `building` | 施設・ランドマーク等の単位として分類された位置 | 40,472 |
| `area-centroid` | 地区・市町村等の代表点 | 11,666 |
| `uncertain` | 位置が不確かな記録（座標なしも含む） | 1,182 |

分類は精度の目安です。`building`もGPS由来や実際の撮影地点を保証しません。推定の記録も既定の「すべて表示」に含まれます。[データ仕様](docs/data_format.md)と[出典・権利条件](DATA_SOURCES.md)を参照してください。

## 現在の機能・技術構成

- 地図・一覧、地名や説明文の検索、提供元・カテゴリ・位置精度の絞り込み、一覧の50件ずつ追加表示。
- 一覧検索では、たとえば「輪島市 避難所」と入力すると、タイトル・説明・場所を通して両方の語を含む資料を表示します。全角・半角どちらのスペースでも区切れます。
- 地図上のクラスタ、同一地点の記録一覧、国土地理院の標準地図・最新／年代別航空写真、現在地表示。
- HTML/CSS/JavaScriptの静的サイト。ビルド・サーバ側処理・データベースは不要。GitHub Pagesが `main` のルートを公開。
- Leaflet **1.9.4**、Leaflet.markercluster **1.4.1**、Leaflet.Locate **0.79.0** をCDNから読み込む。版固定・Subresource Integrityあり。
- 4つのJSON配列をJavaScript変数に代入したデータファイル（合計約55.5MB）。段階読込、画像の遅延読込、地図の遅延初期化、ポップアップの遅延生成を使用。
- 基本の収集・検証処理はPython標準ライブラリのみ。pytestはテスト依存、tqdmは任意。Shapelyは海岸線等の補正用、google-cloud-storageはGCS転送用の任意依存。
- 既存のGoogle検索ウィジェット設定を保持。フォーク先での利用可否・料金・設定は別途確認が必要。通常のローカル検索はこのサービスを使わない。

画面は日本語です。英語の開発・利用ガイドを用意していますが、全UI・全資料の英訳は未実装です。

## セットアップ

Python **3.11以上**。JavaScript単体テストはNode.js **24**。以下はリポジトリのルートで実行します。

```bash
git clone https://github.com/yuto0101kondo/disaster-archive.git
cd disaster-archive
python -m http.server 8765 --bind 127.0.0.1
```

<http://127.0.0.1:8765/index.html> を開きます。起動名が `python3` または `py` の環境は読み替えてください。外部写真・地図・CDN・検索ウィジェットはインターネット接続が必要です。リポジトリにAPIキーは不要です。地図CDNが利用できなくても一覧検索は利用できます。

## テスト・検証

```bash
python -m venv .venv
# macOS/Linux
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q
.venv/bin/python tools/validate_data.py
```

```powershell
# Windows PowerShell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe tools/validate_data.py
```

```bash
node --test tests/archive-core.test.cjs
python -m compileall -q src tools
# 外部に通信する検査。既定は12URL、1秒以上間隔。データは変更しない。
python tools/check_links.py --limit 12 --output reports/links.json
```

Python・JavaScriptの単体テストとデータ検証は、依存の初回インストール後はオフラインで実行できます。[ブラウザテストの導入方法](CONTRIBUTING.md#ブラウザ検証--browser-smoke-test)も用意しています。CIはPython 3.11/3.13（Ubuntu）・3.12（Windows）とChromiumで検証します。

リンク検査は404/410を`broken`、403/429/タイムアウト等を`review`として記録し、いずれも要確認として終了コード1を返します。HTTP 200は内容の完全性を保証しません。`--limit 0` は全URLを調べるため、大量通信の許可と範囲を確認してから実行してください。通常のPR検証では外部画像を巡回せず、別のActionsワークフローからサンプル検査を手動実行できます。

## ディレクトリとデータ処理

```text
index.html / assets/        静的画面・純粋関数
disaster_data_1〜4.js       公開メタデータ（MIT適用外）
src/archive_data.py         実行しないJSON読込・共通検証
src/hinagiku/              API・正規化・ID突合・画像取得・JSONL入出力
tools/                     検証・収集・座標補正CLI
tests/                     ネットワークに依存しない回帰テスト
docs/                      データ仕様・既存調査・品質レビュー
.github/                   品質検証・Issue/PRテンプレート
```

ひなぎく統合の[実行手順](docs/hinagiku_integration.md)、[過去のAPI調査](docs/hinagiku_api_survey.md)、[過去の突合報告](docs/hinagiku_mapping_report.md)があります。内部APIの仕様や収録件数は変わり得ます。取得漏れや検索窓超過時はエラーにし、チェックポイントを残して最終出力の上書きを止めます。

既存の座標補正には、`rebuild_eastjapan.py`、`upgrade_poi_pass.py`、`find_sea_points.py` / `repair_sea_points.py`、`snap_to_town_centroid.py`、`coordinate_audit.py`等があります。これらは原データを書き換えるため、別ブランチ・バックアップ・`--dry-run`・根拠の確認を先に行ってください。`--dry-run`でも外部APIへ通信するツールがあります。基本セットアップでの一括実行は不要です。

**Nominatimの公開サービスは一括収集向けではありません。** [利用ポリシー](https://operations.osmfoundation.org/policies/nominatim/)を事前に確認し、1台・単一スレッド・キャッシュを使用してください。定期／長時間処理は最大4リクエスト/分などの制約があり、コードは最低15秒間隔を設けています。大量処理には自前サービス等の適切な手段を検討してください。

## 参加・保守

不具合・アクセシビリティ・原典に基づく訂正・翻訳の貢献を歓迎します。[CONTRIBUTING.md](CONTRIBUTING.md)を確認し、小さな変更からPRを作成してください。セキュリティや個人情報の報告は [SECURITY.md](SECURITY.md) を参照してください。

確認できた開発履歴、未確認の許諾・来歴、優先順位は[品質レビュー](docs/quality_review_2026-12-09.md)にまとめています。支援プログラムへの申請とは独立して、資料の権利・検証可能性・継続保守を優先します。
