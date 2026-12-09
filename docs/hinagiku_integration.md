# ひなぎく統合ガイド (Yahoo!アーカイブ閉鎖対策)

> 2026-12-09追記：この連携は外部画像・内部APIに依存します。以下の件数・時間は過去の目安であり、現在のサービス継続・画像の永続保存・GPS精度を保証しません。画像取得前に [出典と権利](../DATA_SOURCES.md) を確認してください。保全ツールの存在は取得・転載の許諾ではありません。

## 目的

Yahoo!写真保存プロジェクトの閉鎖に備え、NDL東日本大震災アーカイブ「ひなぎく」を
yahooデータの正式メタデータソースとして統合する。

1. ひなぎくから取得可能なメタデータを原典ID付きで整理する（再取得可能性や恒久保存は保証しない）
2. 原典の座標が利用できる場合に取り込む（座標の存在だけでGPS精度とは判断しない）
3. 画像本体を閉鎖前にローカル保全できる状態にする (画像URLはYahooストレージ
   直リンクのため閉鎖で消滅する)

## データフロー

```
ひなぎくAPI (kn.ndl.go.jp/api/item/search-so/hina-cross)
   │  tools/harvest_hinagiku.py   県別+年代別スライス収穫 (1req/秒)
   ▼
raw/hinagiku/yahoo_shinsai_meta.jsonl.gz         … API生レコード
raw/hinagiku/yahoo_shinsai_normalized.jsonl.gz   … 正規化済み (photo_id付き)
   │
   ├─ tools/download_yahoo_images.py → images/yahoo/{photo_id}/{tn,sr,full}.jpg
   │     (SHA256 manifest / failed.csv / リジューム可)
   │
   └─ tools/apply_hinagiku_coords.py → disaster_data_1〜4.js を更新
         ・lat/lon = 原座標 (loc_precision='building')
         ・taken_at / title / tags / author / provider / rights_* を付与
   │
   ▼
tools/verify_hinagiku_mapping.py → docs/hinagiku_mapping_report.md
```

## ID突合 (曖昧検索禁止)

- 当アーカイブ: `yahoo_{N}_sr` または `yahoo_{N}`
- ひなぎく: `yahoo_shinsai-96-s` フィールド = 元写真ID `N`
- `src/hinagiku/mapping.py` の正規表現でIDから `N` を抽出し **完全一致のみ** で対応付ける

## 実行方法

```bash
# 1. 収穫 (約47,000件 / 20〜30分 / 中断再開可)
python3 tools/harvest_hinagiku.py --dry-run    # スライス計画の確認
python3 tools/harvest_hinagiku.py

# 2. 画像保全 (variants: tn=サムネ, sr=スクリーン, full=原寸)
python3 tools/download_yahoo_images.py --dry-run --variants tn,sr
python3 tools/download_yahoo_images.py --limit 50 --variants tn,sr   # サンプル
python3 tools/download_yahoo_images.py --variants tn,sr              # 全件

# 3. メタデータ適用 (disaster_data_*.js を書き換える)
python3 tools/apply_hinagiku_coords.py --dry-run
python3 tools/apply_hinagiku_coords.py

# 4. 検証レポート
python3 tools/verify_hinagiku_mapping.py
```

## 注意事項

- **取得漏れ時は停止**：検索窓超過、重複等による件数不足、API形式の変化はエラーになります。通常収穫は状態ファイルに取得済みレコードを残し、不完全なスライスを完了扱いにしません。最終raw/normalizedの上書きは行いません。
- **復旧**：状態ファイルをバックアップし、分割軸・API件数を確認してから再実行してください。既存の `harvest_hinagiku_fill.py` はGeolonia CSVを別途必要とする補完処理です。補完後もAPIの期待件数に一致しなければ最終出力を止めます。件数一致もデータの意味や同一時点性を保証しません。
- **書出し・再開**：JSONL最終ファイルは一時ファイルから置換します。画像のスキップにはmanifestのURL・サイズ・SHA-256の一致が必要です。既存画像が未登録・破損の場合は再取得対象になります。実行前に取得条件を確認してください。

- **APIは内部API** (公式ドキュメントの旧APIは廃止済み)。予告なく変更されうるため
  収穫は早めに。仕様変更時は `src/hinagiku/api.py` の定数を更新する
- **レート**: 1リクエスト/秒厳守。並列化しない。User-Agentに連絡先を明示
- **2,000件窓**: `from+size ≦ 2000`。超えるクエリは県別 (`f-prefectures`) →
  年代別 (`f-tempo_group`) で自動分割される
- **重複**: ソートが不安定なためページ間重複が出る。ID重複排除は実装済み
- **ライセンス**: `contentsRightsType` は `others` (明示CCなし)。権利は投稿者・
  ヤフー株式会社に帰属。収集・保全のみ行い、rights情報をレコードに保存する。
  保全画像の再公開は別途権利判断が必要
- **画像量の目安**: tn+sr 全件で約8〜10GB / 原寸込みで数十GB。`--variants` で調整
- raw/ と images/ は gitignore 対象 (リポジトリにはコミットしない)
