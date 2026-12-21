# 日本の鉄軌道事業者の Storyline 可視化

日本の全鉄軌道事業者（国土交通省「鉄軌道事業者一覧」2026年4月1日現在の216事業者）と、その前身の会社の合併・分割を、1枚の Storyline 可視化で描いたウェブページである。セッション（線を近づける集まり）の定義を切り替えると、同じ会社の線が別の束に入る。

![トップページの画面](og.png)

## リンク

<!-- readme-links:start -->
- 公開サイト：[文豪19人の関係の Storyline](https://on6848.github.io/railway-storyline/bungo/)
<!-- readme-links:end -->

公開ページ：https://on6848.github.io/railway-storyline/

研究のスライド：https://on6848.github.io/railway-storyline/slides/

## ページの構成

公開ページは、以下の5つのページから構成されている。いずれのページも、ブラウザーが同じフォルダーの生成済みのデータ（`data*.js`）を読み込んで描画する。

```mermaid
flowchart LR
  subgraph pages[ページ]
    index["index.html<br>Storyline 可視化（図1）"]
    tree["tree.html<br>企業グループ・会社・路線のツリー"]
    branch["branch.html<br>枝分かれする線の試作"]
    bungo["bungo/<br>文豪19人の関係"]
    slides["slides/<br>研究のスライド"]
  end
  subgraph data[生成済みのデータ]
    d1["data.js・data-auto.js・data-defunct.js<br>会社・出来事・出典"]
    d2["data-relations.js<br>セッションの定義 A〜D"]
    d3["data-order*.js<br>交差を減らした線の並び"]
    d4["data-size.js<br>営業キロ"]
    d8["data-colors.js<br>会社の色"]
    d5["data-geo.js<br>路線図の座標"]
    d6["data-tree.js"]
    d7["data-branch.js"]
  end
  d1 & d2 & d3 & d4 & d8 & d5 --> index
  d6 --> tree
  d1 & d2 & d8 & d7 --> branch
  index -- "同じ描画のプログラム" --> bungo
```

| ページ | 内容 |
|---|---|
| `index.html` | 全事業者の Storyline 可視化。セッションの定義の切り替え、路線図（現在）、表1〜3、参考文献 |
| `tree.html` | 企業グループ＞会社＞路線の階層を1本のツリーにまとめ、路線の長さ（km）を棒で示す |
| `branch.html` | 1社が同時に複数の集まりに属する期間を、線の枝分かれで描く試作（直通運転・IC カード） |
| `bungo/` | `index.html` と同じ描画のプログラムを、文豪19人の関係に適用した図 |
| `slides/` | セッションの定義ごとの Storyline 可視化についての研究のスライド（中間整理） |

## 図の読み方

- 1本の線：1つの会社の系譜
- 横軸：年（1872〜2026年）
- 線どうしの近さ：同じセッション（集まり）に属する期間
- 線の太さ：営業キロ（10倍ごとの4段階）
- 図の一番上の段：同時期の日本の情勢

セッションの定義は、図の上のボタンで切り替える。

- 法人別：合併して1つの法人になっていた期間
- 資本による支配関係：親会社・子会社の関係でつながる会社
- 直通運転：列車が相手の会社の線路に乗り入れる会社
- 上下分離の組：列車を運行する会社と、その施設を持つ会社・自治体
- IC カードの圏：同じ IC カード乗車券に加盟する会社
- E. 色相：会社の色の色相（色相環を30度ずつ12区間に分けたもの）が同じ会社

「路線図（現在）」のボタンを押すと、Storyline 可視化の代わりに現在の路線図を表示する。

![直通運転のセッションで描いた図](docs/storyline-through.png)

図1　セッションの定義を「直通運転」にした Storyline 可視化（一部）

## ほかのページ

![企業グループ・会社・路線のツリー](docs/tree.png)

図2　企業グループ・会社・路線のツリー（`tree.html`）

![枝分かれする線の試作](docs/branch.png)

図3　枝分かれする線の試作（`branch.html`）

![文豪19人の関係](slides/img/bungo-A.png)

図4　文豪19人の関係（`bungo/`、セッションの定義：結社・同人誌・会）

## 出典と未確認の項目

年月日の出典は、`index.html` の表1・表2と参考文献に示している。出典で確かめられなかった項目には、表1で「未確認」の印を付けている。路線図と `tree.html` の路線の長さは「国土数値情報（鉄道データ）」（国土交通省）、線の太さは「鉄道統計年報」（国土交通省、令和6年度）の営業キロをもとに作成した。

## ロゴについて

ロゴの画像は Wikimedia Commons から取得した。ロゴは各社の商標であり、本ページは各社と関係がない。
