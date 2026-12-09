# データの出典・権利 / Sources and rights

確認日 / Reviewed: 2026-12-09。以下は確認先と未確認事項の整理であり、資料ごとの利用許諾を代替するものではありません。**ソースコードのMITと収録データの利用条件を区別してください。**

| データ / Dataset | 原典・利用条件 / Primary source and terms | このリポジトリでの扱い / Handling |
| --- | --- | --- |
| `noto` | [石川県アーカイブ](https://noto-archive.pref.ishikawa.lg.jp/)、[利用規約](https://noto-archive.pref.ishikawa.lg.jp/terms.html)、[利用ガイド](https://noto-archive.pref.ishikawa.lg.jp/guide) | 規約は資料別の二次利用条件、クレジット、改変等の制約を指定。個々の資料の条件は未収録のため、原典で確認する。CC BY-NC-SA / CC BY-NC-ND等を一律のCC BYと解釈しない。ダウンロード時の手続も原典に従う。 |
| `shinsai` | [国土交通省 震災伝承館](https://infra-archive311.thr.mlit.go.jp/)、[サイトポリシー](https://www.infra-archive311.thr.mlit.go.jp/sitepolicy.html)、[English policy](https://infra-archive311.thr.mlit.go.jp/en/sitepolicy.html) | 転載前の申請と所有者名の表示を求めている。既存収録分の申請・許諾記録は今回の調査では確認できていない。新たな転載・再配布前に管理者が確認する。 |
| `yahoo` | [Yahoo! JAPAN 写真保存プロジェクト](https://archive-shinsai.yahoo.co.jp/)、[ひなぎく](https://kn.ndl.go.jp/)、[ひなぎくの利用条件](https://kn.ndl.go.jp/about) | 35,969件中35,889件にひなぎくID・権利フラグあり。`others` / `internet` はオープンライセンスではない。ひなぎく内の連携先メタデータ・サムネイルにも連携先条件が適用される。画像保存・再公開の許諾は別途確認する。 |
| 地図・航空写真 / Maps and aerial imagery | [国土地理院タイル一覧・利用案内](https://maps.gsi.go.jp/development/ichiran.html) | 使用タイルの出典リンクを表示。タイル別の注記と最新の利用条件を確認する。 |
| 位置補正用 / Geocoding references | [OpenStreetMap著作権](https://www.openstreetmap.org/copyright)、[Nominatim利用ポリシー](https://operations.osmfoundation.org/policies/nominatim/)、[Geolonia住所データ](https://github.com/geolonia/japanese-addresses)、[駅データ](https://github.com/Seo-4d696b75/station_database)、[行政区域](https://github.com/smartnews-smri/japan-topography) | ツールに利用記述がある。元データのバージョン・個別レコードへの来歴は十分に残っていない。ODbL等の条件や各リポジトリのライセンスを確認し、今後取得時に出典・版・条件を記録する。 |

## English reuse guidance

- The software is MIT-licensed; the archive records, photographs, geographic references and third-party materials are **not** licensed under MIT. See [license scope](LICENSE_SCOPE.md).
- Check the original item page for its author, credit, permitted uses and restrictions. Ishikawa's terms include item-specific noncommercial/share-alike or no-derivatives conditions. MLIT's policy requests an application before reproduction and identification of the copyright owner. Hinagiku directs reuse of partner content, including metadata and thumbnails, to each partner's terms.
- The repository does not establish that past reuse permissions have been obtained. Do not infer permission from an accessible image URL or from the project's research purpose.
- Geocoding tools also reference OSM and other geographic datasets. Attribution and database obligations require a separate provenance review; using GSI as the basemap does not remove obligations for other coordinate sources.
- Never bypass access controls, missing download forms or withdrawn content. Download utilities provide technical mechanisms, not authorization. Do not commit downloaded images, private author details or raw responses. Preserve rights fields and original identifiers when preparing an authorized local copy.

## 継承・訂正・プライバシー

位置や説明にはAI推定・ジオコーディング・手動補正を含みます。施設単位の分類も正確性やGPS由来の保証ではありません。研究・教育で利用する場合は、原典・確認日・位置精度・加工の有無を併記し、誤りは根拠URLとレコードIDで報告してください。

被災者の氏名、顔、私有地、避難先等に配慮してください。削除・権利侵害の申出に個人情報が含まれる場合は、公開Issueに詳細を投稿せず、GitHubの非公開連絡手段が利用可能か確認してください。非公開の窓口が不明な場合、公開Issueには個人情報を含まない連絡依頼のみを記載してください。
