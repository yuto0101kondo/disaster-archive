# 参加方法 / Contributing

日本語・英語のIssue、PRを受け付けます。小さなバグ修正、出典に基づく訂正、ドキュメント、翻訳、アクセシビリティ改善から参加できます。

Issues and pull requests in Japanese or English are welcome. Useful starting points include reproducible bugs, source-backed data corrections, documentation, translation and accessibility barriers. No institutional affiliation is required.

## 開発手順 / Development workflow

1. `main` から作業ブランチを作成する / Create a branch from `main`.
2. [README](README.md) / [English README](README.en.md) の手順でローカル表示とテスト環境を用意する。
3. 既存のデザイン・機能・データを尊重し、目的ごとに小さく変更する。新しい依存は理由を示す / Keep changes focused; explain any new dependency.
4. 下記の検証を行い、変更理由・結果・影響をPRに記載する / Run the checks below and describe behavior and validation in the PR.
5. 意味のある単位で英語のコミットメッセージを付ける（例：`fix: preserve list search when map libraries fail`）。変更前後のスクリーンショットは第三者画像や個人情報に配慮する。

```bash
python -m pytest -q
python tools/validate_data.py
python -m compileall -q src tools
node --test tests/archive-core.test.cjs
git diff --check
```

Use your virtual environment's Python executable. The tests use synthetic fixtures and mocked API responses. Do not replace them with live API calls. UI changes should also run the browser smoke test and include a keyboard/mobile check. CI covers Python on Ubuntu and Windows, plus Chromium.

## ブラウザ検証 / Browser smoke test

Playwrightは検証時だけ使用し、サイトの実行依存にしません。Node.js 24とnpmを使用します。

```bash
npm install --prefix .browser-tools --no-save --package-lock=false --ignore-scripts playwright@1.62.1
```

```bash
# macOS/Linux
.browser-tools/node_modules/.bin/playwright install chromium
NODE_PATH="$PWD/.browser-tools/node_modules" node tools/browser_smoke.cjs
```

```powershell
# Windows PowerShell
.\.browser-tools\node_modules\.bin\playwright.cmd install chromium
$env:NODE_PATH = Join-Path $PWD '.browser-tools/node_modules'
node tools/browser_smoke.cjs
```

An installed Chromium-family browser can be used via `CHROMIUM_PATH` (absolute executable path). The script serves only this checkout on a loopback port, loads the full archive, checks search, keyboard controls, map counts and filters, popup expansion, mobile overflow, image fallback, untrusted URL quoting, partial loading and map-CDN outages. It fetches the pinned map scripts/styles once; provider photographs, map tiles and the Google widget are blocked in the test. Screenshots go to ignored `reports/`. They do not verify real imagery availability, the cloud widget or screen-reader behavior.

## データの訂正 / Data corrections

- 対象ID、現在値、修正案、根拠となる原典URL、確認方法を示す。施設名だけから座標を推測しない。代表点を施設単位に格上げする場合は根拠が必要 / Include record IDs, before/after values and primary-source evidence. Never guess coordinates.
- `id`、提供元、出典リンク、権利情報を維持する。データを再生成しただけの巨大差分を避ける / Preserve identifiers, provenance and rights fields; avoid unrelated bulk reformatting.
- `disaster_data_*.js` はコード用MITの対象外。[出典と権利](DATA_SOURCES.md)と[適用範囲](LICENSE_SCOPE.md)を確認する。
- 取得・補正ツールは別ブランチでバックアップ後に使用し、`--dry-run`と差分を先に確認する。`--dry-run`が無通信とは限らない。自動検証に合格しても、実際の場所の正しさは別途確認する。
- 写真本体、私的な作者情報、未確認のデータセット、認証情報をコミットしない / Do not commit images, private author information, unreviewed datasets or credentials.
- 外部APIの規約と負荷を守る。公開Nominatimの制約は[ポリシー](https://operations.osmfoundation.org/policies/nominatim/)を確認する。重い処理、複数台・並列実行、定期収集は既存ツールがあることだけを根拠に行わない。

## レビューと対話 / Review and conduct

Explain a concrete user problem, the resulting behavior, evidence, tests and any remaining limitations. Discuss breaking changes and uncertain licensing before changing behavior or redistributing content. Maintainers review contributions; no response time or acceptance guarantee is promised.

Treat disaster survivors, contributors and source institutions with respect. Do not publish identifiable or distressing material unnecessarily. Focus disagreement on evidence and code. Security/privacy concerns should follow [SECURITY.md](SECURITY.md), not a public issue containing sensitive details.

Contributions to original code/documentation use MIT within [LICENSE_SCOPE.md](LICENSE_SCOPE.md). Only contribute material you have the right to submit. Third-party content retains its original terms; submitting a PR does not relicense it.
