# セキュリティ・プライバシー / Security and privacy

現在の `main` を保守対象とします。旧版への修正提供や対応期限は保証していません。

The current `main` branch is the maintenance target. No backport policy, response SLA or third-party service availability guarantee is established.

## 報告 / Reporting

APIキー、認証情報、被災者・投稿者の非公開情報、悪用可能な脆弱性の詳細を公開Issueに投稿しないでください。[リポジトリのSecurityページ](https://github.com/yuto0101kondo/disaster-archive/security)で非公開の報告機能が利用できる場合は、そこから管理者へ報告してください。利用できない場合は、公開Issueには機微情報を含まない連絡依頼だけを記載し、非公開経路を確認してください。

Do not post credentials, private personal information or exploitable details in public issues. Check the repository's Security page for a private reporting option; this document does not claim that the option has been enabled. If none is available, request a private contact route without including sensitive details.

Report the affected version/commit, component, impact and minimal reproduction. Use synthetic records when possible. Rights/removal requests should identify the relevant public record URL privately if the URL itself exposes sensitive information.

## 開発時の注意 / Development notes

- 外部データをコードとして実行しない。HTMLの文字列・属性をエスケープし、データをインラインイベントのJavaScript引数へ埋め込まない。
- HTTP(S)以外の資料URLや認証情報入りURLを受け入れない。リンク監査のホスト許可リストとリダイレクト制限を維持する。
- `.env`、秘密鍵、サービスアカウントJSON、raw取得物、画像をGitに追加しない。GCSの任意ツールはローカルの認証設定で実行し、キーをコードに書かない。
- CIの権限は読み取りに限定し、信頼できないPRにシークレットを渡さない。依存版・Actionsの固定参照を更新するときは差分と利用条件を確認する。

The site still executes committed data scripts and third-party CDN/widget JavaScript. Only trusted maintainers should approve changes to those assets. SRI protects the pinned map assets against unexpected byte changes, not the dynamic Google widget or all possible supply-chain risks. Automated checks are not a security certification.
