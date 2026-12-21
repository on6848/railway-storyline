# 日本の鉄軌道事業者の Storyline 可視化

日本の全鉄軌道事業者と前身の会社の合併・分割を、1枚の Storyline 可視化で描いたウェブページである。

**公開ページとリンク**

<!-- readme-links:start -->
- サイト：[日本の鉄道会社の合併と分割：Storyline 可視化](https://on6848.github.io/railway-storyline/)
- 公開サイト：[文豪19人の関係の Storyline](https://on6848.github.io/railway-storyline/bungo/)
- スライド：[関係の種類ごとの Storyline 可視化（中間整理）](https://on6848.github.io/railway-storyline/slides/)
<!-- readme-links:end -->

![トップページの画面](og.png)

## 概要

- **課題**：鉄道会社の合併・分割・資本関係は、会社ごとの沿革のページに分かれて書かれている。そのため、150年分の会社の系譜を横断して読むには、多数の資料を突き合わせる必要がある。
- **作ったもの**：1本の線が1つの会社を表し、同じ集まりに属する期間だけ線どうしが近づく年表の図である。集まり（セッション）の定義を「法人別」「資本による支配関係」「直通運転」などに切り替えると、同じ会社の線が別の束に入る。会社名で線を検索でき、全ての出来事に出典を付けている。
- **工夫した点**：線の並びは、交差の数を目的関数とする局所探索（隣どうしの入れ替えと、1本を別の位置へ移す操作）で決めている。初期の並びには StoryFlow [1] の階層つきの貪欲な挿入を使う。さらに、定義を切り替えても線の上下の順が大きく変わらないよう、各図の交差の数と図どうしの並び順の距離（正規化した Kendall の τ 距離）の重み付き和を最小にする並び方式を選べる。1社が同時に複数の集まりに属する期間は、線を枝分かれさせて描く [2]。
- **規模・成果**：線は774本（現存する会社215本、現存しない会社559本）、期間は1872〜2026年、出典は603件である。セッションの定義は6種類、線の並びの方式は5種類を画面で切り替えられる。

## 使った技術

```mermaid
flowchart LR
  subgraph src["元のデータ"]
    s1["各社の調査結果"]
    s2["国土数値情報<br>鉄道データ"]
    s3["鉄道統計年報"]
  end
  subgraph pc["手元の PC"]
    py["Python の生成スクリプト<br>（非収録）"]
  end
  subgraph gh["GitHub Pages"]
    data["data*.js"]
    html["HTML・CSS"]
  end
  subgraph br["ブラウザ"]
    js["JavaScript<br>線の配置・交差の数の計算"] --> svg["SVG の図"]
  end
  s1 & s2 & s3 --> py --> data --> js
  html --> js
```

| 技術 | 用途 |
|---|---|
| JavaScript（ライブラリなし） | 線の配置、交差の数の計算、並びの探索、画面の操作 |
| SVG | 図の描画 |
| HTML・CSS | ページの構成、スライド（`slides/`） |
| Python | 調査結果から `data*.js` を生成（生成スクリプトはこのリポジトリに含まない） |
| GitHub Pages | 公開 |
| 国土数値情報（鉄道データ）、鉄道統計年報 | 路線図の座標、線の太さ（営業キロ） |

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

## 参考文献

[1] S. Liu, Y. Wu, E. Wei, M. Liu, and Y. Liu, "StoryFlow: Tracking the Evolution of Stories," *IEEE Trans. Vis. Comput. Graph.*, vol. 19, no. 12, pp. 2436–2445, 2013.

[2] E. Di Giacomo, W. Didimo, G. Liotta, F. Montecchiani, and A. Tappini, "Storyline Visualizations with Ubiquitous Actors," in *Proc. Graph Drawing and Network Visualization (GD 2020)*, LNCS 12590, pp. 324–332, 2020.
