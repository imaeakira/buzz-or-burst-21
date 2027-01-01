# BUZZ or BURST 21

SNS の「バズ」と「炎上」を、遊びながら学べる2〜4人用のカードゲームです。

**▶ ブラウザで遊ぶ：https://imaeakira.github.io/buzz-or-burst-21/** （登録なし・広告なし・無料。スマホでもパソコンでも）

![体験版の画面](img/preview.jpg)

## どんなゲーム？

- SNS の投稿のカードを、3つの山（LOW・MID・HIGH）から引いて、数字の合計がいちばん大きい人の勝ちです。
- ただし、21を超えると、炎上して失格（BURST）。
- 「制服の写真」と「名前」のように、重なると危ない投稿がそろうと、合計に関係なく失格（BAN）。
- 安全で楽しい投稿がそろうと、ボーナス（BUZZ）。
- 勝つとトロフィーが1枚。3枚集めたら優勝です。

## 体験版の遊び方

| | |
|---|---|
| **ひとりで** | 強さのちがう3人（よわい・ふつう・つよい）のコンピューターと対戦 |
| **みんなで** | 1台のスマホを順番に回して対戦 |
| **ネット対戦** | それぞれのスマホで対戦。友だちを QR コードで招待するか、居合わせた人と遊ぶ |

ネット対戦の名前は「ねこ」「いぬ」などから選び、やり取りはスタンプだけです。文字や写真は送れません。

## 印刷して遊ぶ

A4 の紙8枚に両面で印刷して切ると、72枚のカードになります。

<a href="print/cards.jpg"><img src="print/cards.jpg" width="360" alt="カード一覧"></a>

- [カードの印刷用 PDF](https://imaeakira.github.io/buzz-or-burst-21/print/buzz-or-burst-21_cards_A4.pdf)（19MB・印刷のしかたつき）
- [ルール説明 PDF](https://imaeakira.github.io/buzz-or-burst-21/print/buzz-or-burst-21_rules.pdf)
- [カードの画像](https://github.com/imaeakira/buzz-or-burst-21/releases/latest)（PNG・600dpi・68MB の ZIP）
- [数字カードの一覧](print/cards.csv)（CSV）

## できるまで

2025年に、ZEN大学とセガ エックスディーの企業連携プログラムで作りました。同じ年の12月に、N中等部の新宿キャンパスで中学生に遊んでもらい、その様子が[電ファミニコゲーマーの記事](https://news.denfaminicogamer.jp/kikakuthetower/251224f)で紹介されました。

体験版は2026年の年末に作り、家族で遊びながら直しています。

<details>
<summary>体験版のくわしい話（紙のルールに無い決まり・送る情報・ファイル）</summary>

**紙のルールに書かれていない所の決め方**

- 同点は、引き分け（トロフィーなし）。
- 場に出す札は表、手札は裏。投稿削除で消した札は、全員に見えます。
- 21を超えても BAN がそろっても、途中では自分にしか分かりません。最後に全員の手札を開いたときに決まります。

**送る情報**

- 「ひとりで」「みんなで」は、遊んだ記録をどこへも送りません。音などの設定だけが、お使いのブラウザの中に残ります。
- 「ネット対戦」は、選んだ名前とゲームの進み具合を、対戦用のサーバー（Cloudflare）に送ります。つなぎすぎを防ぐために IP アドレスごとの回数を数えますが、部屋の記録には残しません。部屋は、全員がやめるか、優勝が決まって10分で消えます（長くても6時間）。

**ファイル**

- `index.html` がゲームの本体、`rules.test.mjs` がルールの試験です（`node rules.test.mjs`）。
- 書体は Dela Gothic One・RocknRoll One・Zen Maru Gothic（SIL Open Font License 1.1）。ライセンスの文は `fonts/` にあります。

</details>

---

原作・制作：今江暁。体験版づくりには Anthropic Claude・OpenAI ChatGPT・Google Gemini の支援を使いました。個人の取り組みで、特定の団体の公式のものではありません。
