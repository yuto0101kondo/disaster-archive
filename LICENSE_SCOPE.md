# ライセンスの適用範囲 / License scope

[MIT License](LICENSE) は、このプロジェクトが権利を有する独自のソースコードと独自の説明文書に適用します。第三者が権利を有する部分の利用許諾を、本プロジェクトが代わりに与えるものではありません。

The MIT license covers the project's original software and original documentation only, to the extent the project holds the relevant rights. It grants no rights to third-party material.

| 対象 / Material | 適用 / Terms |
| --- | --- |
| `index.html` の独自HTML/CSS、`assets/`、`src/`、`tools/` の独自処理、テスト・CI・独自文書 | MIT。ただし第三者のデータ・引用・外部ライブラリを除く / MIT, excluding third-party data, quotations and external libraries |
| `disaster_data_1.js` ～ `disaster_data_4.js` | **MIT適用外**。元の写真情報・説明・座標・権利情報を含む混在データ。プロジェクト独自の加工が含まれていても、一括で再許諾しない / **Excluded from MIT**; mixed-source records are not relicensed as a database |
| 写真・映像・サムネイル、リンク先資料、地図・航空写真 | 各権利者・提供元の条件 / Respective owners' and providers' terms |
| 原典由来の地名・座標、ツール内の地理参照値、原資料の引用 | 原典の条件を別途確認。コードのMIT表示はデータへの許諾ではない / Check source terms separately; code licensing does not license embedded reference data |
| CDNのライブラリ・アイコン、任意のPython/npm依存 | 各ライブラリ固有のライセンス / Their own licenses |
| `raw/`, `images/` 等のローカル取得物 | 取得先の条件。Git管理対象外であっても再公開許諾を意味しない / Source terms apply even when excluded from Git |

提供元ごとの確認先は [DATA_SOURCES.md](DATA_SOURCES.md) を参照してください。公開URLの存在、教育・研究目的、`rights_access=internet`、`rights_type=others` は、それだけで画像・メタデータを自由に再配布できる根拠にはなりません。

Public availability, educational intent and access/rights flags do not themselves establish permission to redistribute images or metadata. Permission records for existing material have not been verified by this repository audit. Any unclear third-party provenance remains outside the MIT grant and requires maintainer review before reuse.
