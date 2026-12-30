# BUZZ or BURST 21

〜 選べ。バズるか、燃えるか。〜

SNS の「バズ」と「炎上」をカードにした、2〜4人用のカードゲームです。2025年に中学生に遊んでもらうために作りました。ここには、ブラウザで遊べる体験版と、カードの元データを置いています。

**体験版で遊ぶ → https://imaeakira.github.io/buzz-or-burst-21/**

![カード一覧](print/cards.jpg)

## カードを印刷して遊ぶ

| ファイル | 内容 |
|---|---|
| [カードの印刷用 PDF](https://imaeakira.github.io/buzz-or-burst-21/print/buzz-or-burst-21_cards_A4.pdf)（19MB） | A4・両面で8枚。切り取り線つき。切ると 63×88mm のカードが72枚できます。1ページ目に印刷のしかたがあります |
| [ルール説明 PDF](https://imaeakira.github.io/buzz-or-burst-21/print/buzz-or-burst-21_rules.pdf) | 遊び方・役・ルールカード・イベントカード |
| [カードの一覧（CSV）](print/cards.csv) | 数字カード18種類の名前・投稿例・説明 |
| [カードの画像（PNG・600dpi）](https://github.com/imaeakira/buzz-or-burst-21/releases/latest) | 表30種類と裏7種類の画像（ZIP・68MB） |

ルール説明には、同点のときの決め方が書かれていません。体験版では「引き分け、トロフィーなし」にしています。

## 体験版について

- 登録なし・広告なし・無料。相手はコンピューターです。
- 1つの HTML ファイルと画像だけで動きます。遊んだ記録をどこかへ送ることはありません。
- `index.html` がゲームの本体、`rules.test.mjs` がルールの試験です（`node rules.test.mjs`）。

数字や役はゲームのルールで、現実の SNS で炎上や特定が起きる確率ではありません。

カードの絵には画像生成 AI（Google Gemini など）を、体験版づくりには Anthropic Claude と OpenAI ChatGPT の支援を使いました。

原作・制作：今江暁（個人の取り組みで、特定の団体の公式のものではありません）
