# データ仕様 / Data contract

`disaster_data_1.js` ～ `disaster_data_4.js` は、それぞれ `var DATA_1 = [ ... ];` のようにJSON配列を代入します。配列の要素を式・関数・コメントに変えないでください。Python検証はJavaScriptを実行せず、代入の形とJSONを解析します。

## 必須項目 / Required fields

| 項目 | 型・条件 / Type and constraints |
| --- | --- |
| `id` | 空でない文字列。英数字・`_`・`-`。全4ファイルを通じて一意、dataset接頭辞付き |
| `dataset` | `noto` / `shinsai` / `yahoo` |
| `title`, `desc`, `spot`, `phase`, `category`, `category_norm` | 文字列。空文字列可 / Strings; empty allowed |
| `link`, `image_thumb`, `image_full` | 空文字列または認証情報を含まないHTTP(S) URL / Empty or HTTP(S), without credentials |
| `has_coord` | boolean |
| `lat`, `lon` | `has_coord=true`なら有限の数値。緯度-90～90、経度-180～180。falseなら両方null |
| `loc_precision` | `building` / `area-centroid` / `uncertain`。座標なしは`uncertain` |

## 任意項目 / Optional fields

`taken_at`（原典の撮影日時）、`tags`（文字列配列）、`author`、`provider`、`rights_type`、`rights_access`、`hinagiku_id`があります。追加した項目の定義と来歴をPRで説明してください。欠落を推測で埋めないでください。表示用の`phase`は正確な撮影日ではありません。

The `building` classification combines source coordinates and subsequent geocoding/corrections. It does not establish a universal accuracy radius. `area-centroid` is a representative area point; `uncertain` can have coordinates or none. Classification and source rights must be preserved independently.

## 検証の範囲 / Validation limits

`python tools/validate_data.py` は全4ファイルの形式、必須項目、ID重複、dataset、位置精度、座標とフラグ、URLの形、タグを検証します。広い日本域（緯度24～46・経度122～146）外は警告にし、データを自動削除・移動しません。0度は数値として有効です。

The checks establish structural consistency, not historical truth, correct geocoding, coastline placement, copyright permission or accurate AI descriptions. Existing sea-point and gazetteer tools remain available for evidence-based geographic review; they are not run automatically against the public data.

リンク検査はHTTP到達性のサンプル検査です。403・429・通信失敗は削除確定ではありません。`image_full`に問題があれば画面は`image_thumb`へ切替え、両方が利用できなければ提供元への案内を表示します。HTTP 200で代替ページが返る問題は現時点では自動判定しません。

## 更新・保全 / Updating and preservation

Record source URLs, original IDs, retrieval time, upstream version/checksum and rights when preparing future authorized imports. Keep the original locally, work in a branch, inspect a dry run, validate all chunks and review the diff. The repository currently lacks a complete record-level history of earlier coordinate transformations. Do not infer it from the latest precision label.

The JS wrapper is retained for compatibility with the static site. A future move to separately fetched JSON, indexes or a provenance sidecar requires a reviewed migration and measurements; it is not part of this change.
