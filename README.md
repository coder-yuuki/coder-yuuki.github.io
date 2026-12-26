# coder-yuuki.github.io

個人開発者 野久知 優希（`@coder_yuuki`）の個人サイト兼、各アプリのサポートページ・ダウンロード・プライバシーポリシーをまとめた静的サイトです。
GitHub Pagesのユーザーサイト（`https://coder-yuuki.github.io/`）として公開しています。

## ページ

| URL | 内容 |
| --- | --- |
| `/` | トップ（プロフィール・作ったもの・お問い合わせ） |
| `/koepost/privacy.html` | こえぽす プライバシーポリシー |
| `/waripair/` | わりペア サポート |
| `/waripair/privacy.html` | わりペア プライバシーポリシー |
| `/shortidea/` | ShortIdea サポート |
| `/shortidea/privacy.html` | ShortIdea プライバシーポリシー |
| `/palettecount/` | PaletteCount サポート |
| `/palettecount/privacy.html` | PaletteCount プライバシーポリシー |
| `/voicetageditor/` | VoiceTagEditor ダウンロード・サポート |
| `/voicetageditor/privacy.html` | VoiceTagEditor プライバシーポリシー |

にゃんボイスは `nyanvoice.com`（別リポジトリ `nyanvoice_site`）、こえぴっくは `koepick.com`（別リポジトリ `voice-discover`）にあります。

## 構成

- `assets/site.css` : 全ページ共通のスタイル。アプリごとの色は `body` の `data-app` で切り替えます
- `assets/home.css` : トップページ専用のスタイル
- `assets/img/` : アプリアイコンとApp Storeの画面画像
- `.nojekyll` : GitHub PagesでJekyllを使わない

## 手元での確認

```bash
python3 -m http.server 4174
```

`http://127.0.0.1:4174/` を開きます。

## 公開

1. GitHubに `coder-yuuki.github.io` という名前のリポジトリを作って push する
2. Settings → Pages で `main` ブランチ / `/(root)` を選ぶ

## 更新するとき

- プライバシーポリシーは、アプリが扱うデータを変えたら必ず見直し、「最終改定」の日付を更新します
- 価格はページに書かず、アプリ内とApp Storeの表示を案内します
