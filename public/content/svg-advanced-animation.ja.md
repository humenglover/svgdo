# SVGストロークアニメーションとパスモーフィング：実践的なモーション設計ガイド

SVGアニメーションというと、アイコンの回転や色変化だけをイメージするケースが少なくありません。しかし、ブランドサイトのオープニングでロゴが一筆書きのように描かれる演出や、データチャートの折れ線が曲線に沿って伸びる表現、スクロールに応じてイラストが描画される効果など、Web上でよく見かける表現の多くは、SVGの高度なアニメーション技術によって実現されています。その中核となるのが、stroke-dashoffsetを使ったストロークアニメーションと、パスモーフィングの2つです。

既存の「SVGアニメーションの落とし穴」記事では、`transform-box: fill-box` のような基本のポイントを解説しました。本記事ではその前提のうえで、ストロークアニメーション、パスモーフィング、スクロール連動、パフォーマンス最適化、技術選定の基準までを順に取り上げます。

![SVGストロークアニメーションのコードデモ](/content/images/svg-advanced-animation-1.jpg)
*dashoffset値を制御してパスを段階的に表示するSVGストロークアニメーション。ビットマップや動画を使わずに、リアルタイムで描画過程を表現できます。*

## ストロークアニメーションの仕組み：「描く」のではなく「表示範囲を広げる」

この手法は一見すると直感に反しています。ブラウザがフレームごとにパスのセグメントを追加しているのではなく、あらかじめ描画した線全体をCSSプロパティで隠し、アニメーションで少しずつ表示しているだけです。

鍵となるのが `stroke-dasharray` です。

`stroke-dasharray` は破線のパターンを定義するプロパティで、実線の長さと空白の長さを交互に指定します。

```
stroke-dasharray: 10, 5;   /* 10pxの実線 + 5pxの空白、繰り返し */
stroke-dasharray: 20;      /* 20pxの実線 + 20pxの空白（単一値=等間隔）*/
stroke-dasharray: 500;     /* 500pxの実線 + 500pxの空白 */
```

ここで `stroke-dasharray` にパスの全長と同じ値を指定すると、パス全体をちょうど覆う1本の実線と、それに続く同じ長さの空白が作られます。空白部分はパスの終点より後ろにくるため、見た目上は連続した1本の実線になります。

次に使うのが2つ目のプロパティ `stroke-dashoffset` です。これは破線パターンの開始位置をずらすオフセット値を指定します。

```
stroke-dashoffset: 0;    /* パターンが先頭から開始 → 線が完全に見える */
stroke-dashoffset: 500;  /* パターンを500px前方にずらす → 実線部分が視野外に押し出される → 完全に不可視！ */
```

JavaScriptでパスの実際の長さを取得し、`dasharray` と `dashoffset` の両方にその値を設定すると、線全体が一度見えなくなります。そこから `dashoffset` を全長から0まで変化させることで、始点から終点に向かって線が描かれるように見えます。

```javascript
// パスの実際の長さを取得（これがアニメーション全体の基盤）
const path = document.querySelector('#my-line');
const length = path.getTotalLength();  // 例：847.3を返す

// 初期状態を設定：線全体を"隠す"
path.style.strokeDasharray = length;
path.style.strokeDashoffset = length;
path.style.transition = 'stroke-dashoffset 2s ease-in-out';

// アニメーションを発火：オフセットをゼロに → 線が"描かれる"
requestAnimationFrame(() => {
  path.style.strokeDashoffset = 0;
});
```

核となる処理はこれだけです。外部ライブラリは必要なく、ブラウザ標準のSVG破線レンダリングを利用しています。また、操作しているのはCSSプロパティであるため、`@keyframes` や `transition`、`requestAnimationFrame` によるフレーム制御、さらにSMILの `<animate>` タグによる宣言的な記述にも対応しています。

### getTotalLength() を使う理由

パスの長さを目測で `stroke-dasharray: 800` のように適当な値で済ませようとすると、精度不足による不具合が起きます。値が小さすぎるとアニメーション終了時に線を描き切れず、終点が途切れた見た目になります。逆に大きすぎると、終了後も余った空白の影響が残り、終点がちらつく原因になります。

`getTotalLength()` はSVG座標系におけるパスの正確な弧長を、すべてのベジェ曲線セグメントを含めて返します。CSS単体では任意のSVGパスの弧長を計算できないため、この値の取得にはJavaScriptを使う必要があります。

レスポンシブ対応でSVGの寸法がビューポートに応じて変化する環境では、パスの長さも変動します。`resize` イベントで長さを再計算するのを忘れないようにしてください。

```javascript
window.addEventListener('resize', () => {
  const newLength = path.getTotalLength();
  path.style.strokeDasharray = newLength;
  path.style.strokeDashoffset = newLength;
});
```

![SVGアニメーションによるデータ可視化](/content/images/svg-advanced-animation-2.jpg)
*SVGアニメーションはデータ可視化チャートでよく使われます。折れ線の伸びやバーの上昇も、dasharrayとdashoffsetの制御で実装されています。*

## 3つの実装アプローチ：CSS、JS、SMILの使い分け

### CSS @keyframes：シンプルだが固定長向き

パスの長さが固定されている場合（特定サイズのロゴなど）は、長さの値をCSSに直接記述できます。

```css
.logo-path {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 2;
  stroke-linecap: round;        /* 端点を丸く */
  stroke-linejoin: round;       /* 角を滑らかに */
  stroke-dasharray: 847;        /* パスの全長（事前に把握）*/
  stroke-dashoffset: 847;
  animation: draw-line 2s ease-in-out forwards;
}

@keyframes draw-line {
  to { stroke-dashoffset: 0; }
}
```

ここで重要なのは `forwards` の指定です。これがないと、アニメーション終了時に `dashoffset` が初期値に戻ってしまい、描画された線が一瞬で消えてしまいます。

CSSのみのアプローチはJavaScriptへの依存がなく、`stroke-dashoffset` の遷移をブラウザ側で効率よく処理できるのが利点です。一方でパス長をCSSに固定値で埋め込むため、レスポンシブな拡大縮小が必要なケースには向いていません。

### JavaScriptによる動的トリガー：本番環境で最も扱いやすい

先ほど紹介したJavaScriptの実装は、本番環境で最もよく採用される方法です。パス長を動的に取得できるため、ページ読み込み時、ビューポート進入時、クリック時など任意のタイミングで発火でき、複数パスの再生タイミングも細かく調整できます。

たとえば複数のパスを順番につなげると、文字を一画ずつ書いていくような表現になります。

```javascript
const paths = document.querySelectorAll('.handwriting-path');
paths.forEach((path, index) => {
  const length = path.getTotalLength();
  path.style.strokeDasharray = length;
  path.style.strokeDashoffset = length;
  path.style.transition = `stroke-dashoffset 0.6s ${index * 0.15}s ease-out`;
  // 各パスを index × 0.15秒遅延 → 文字が順番に現れる
});

// 全パスの準備ができたら一斉に発火
requestAnimationFrame(() => {
  paths.forEach(p => p.style.strokeDashoffset = '0');
});
```

各パスに `index * 0.15s` の遅延を付けることで、順番に描画が進みます。ブランドサイトのヒーローセクションなどで定番の実装パターンです。

### SMIL `<animate>`：自己完結型だが非推奨

SMIL（Synchronized Multimedia Integration Language）はSVGに組み込まれた宣言的アニメーション構文で、SVGマークアップの中に直接書けます。

```html
<path d="M10,80 Q95,10 180,80" fill="none" stroke="#333" stroke-width="3"
      stroke-dasharray="200" stroke-dashoffset="200">
  <animate attributeName="stroke-dashoffset"
           from="200" to="0"
           dur="1.5s"
           fill="freeze"
           begin="0s" />
</path>
```

CSSもJavaScriptも不要で、SVGファイル単体でアニメーションが完結するのが特徴です。そのため、`<img>` タグでの読み込みやCSSの背景画像、メールへの埋め込みなどでも動作します。

ただし現実問題として、Chromeは2025年にSMILのサポートを完全に削除しました。SafariとFirefoxではまだ利用できますが、今後の継続は不透明です。メール内のアニメーションロゴなど限定された環境を前提とする場合を除き、新規プロジェクトでSMILを採用するのは避けたほうが無難です。

![SMILがChromeで動作しない状況を表すGIF](https://i.giphy.com/media/3o7TKzZUoKk4Sdkc1q.gif)
*SMILで実装したアニメーションがChromeで再生されないケースが増えています。*

## 応用パターン：単一の線画から実用UIへ

基本の仕組みを押さえたら、次はそれらを組み合わせてUIパーツや演出に落とし込む段階です。

### ローディングプログレスリング

ストロークアニメーションの代表的な用途が、0%から100%まで満たされる円形のプログレスリングです。`dasharray` に円周の長さを設定し、`dashoffset` を進捗に合わせて更新します。

```css
.progress-ring {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 6;
  stroke-linecap: round;
  /* 円周 = 2πr = 2 × 3.14159 × 45 ≈ 282.7 */
  stroke-dasharray: 282.7;
  /* 初期オフセット 282.7 → 進捗0%；オフセット0 → 進捗100% */
  stroke-dashoffset: 282.7;
  transition: stroke-dashoffset 0.3s ease;
}
```

実際の進捗値から `dashoffset` を計算する関数は以下のとおりです。

```javascript
function setProgress(percent) {
  const circumference = 2 * Math.PI * 45;  // 円周
  const offset = circumference - (percent / 100) * circumference;
  ring.style.strokeDashoffset = offset;
  // percent=0   → offset=circumference → 完全に空
  // percent=100 → offset=0              → 完全なリング
}

setProgress(75);  // リングが75%まで充填
```

`stroke-linecap` の指定によって見た目の印象も変わります。丸みのある端点にしたい場合は `round`（モダンなUI向け）、端をフラットに揃えたい場合は `butt`（ダッシュボード向け）が適しています。

### マーチングアンツ（流れる破線ボーダー）

画像編集ソフトの選択範囲のように破線が流れ続ける表現は、短い破線パターンと連続的に変化する `dashoffset` の組み合わせで実装できます。

```css
@keyframes marching-ants {
  to { stroke-dashoffset: -20; }  /* 負の値で"前方に流れる" */
}

.marching-border {
  stroke-dasharray: 10, 5;  /* 10px実線 + 5px空白 */
  animation: marching-ants 0.5s linear infinite;
}
```

流れる向きを反転させたい場合は `to { stroke-dashoffset: 20; }` に変更します。画像の切り抜き範囲や地図上の境界線のハイライトなどで使いやすい表現です。

### 手書き署名アニメーション

ブランドサイトのヒーローエリアなどでよく見かける手書き風の署名アニメーションも、SVGパスを順番に描画して作られます。

実装手順は次の4ステップです。
1. IllustratorやFigmaでテキストをアウトライン化（Outline Stroke）する
2. 各文字や画が独立した `<path>` になるようにSVGとして書き出す
3. 筆順に沿ってパスを並べ、それぞれの長さを計算する
4. JavaScriptで再生タイミングを連結し、1本目が終わったら次が始まるようにして筆記のリズムを再現する

静的なSVGであればパス形状そのもので筆圧を表現できますが、アニメーション中に変化させやすいのは `stroke-width` です。ストロークアニメーションに `stroke-width` の `@keyframes` を重ねると、書き始めを細く、途中を太くするような強弱を付けられます。

```css
@keyframes write-with-pressure {
  0%   { stroke-dashoffset: var(--len); stroke-width: 1; }
  30%  { stroke-width: 3; }
  70%  { stroke-width: 3; }
  100% { stroke-dashoffset: 0; stroke-width: 1; }
}
```

こうした細かな調整を加えると、単調な線画アニメーションよりも自然な仕上がりになります。

## パスモーフィング：形状そのものを変化させる

ストロークアニメーションが線の見え方を制御するのに対し、パスモーフィングは形状そのものを変形させます。円から四角形、三角形から矢印、あるいは文字Aから文字Bへの変化がこれに該当します。

パスモーフィングの基本は、`<path>` 要素の `d` 属性をアニメーションさせることです。

`d` 属性は、`M`（移動）、`L`（直線）、`C`（3次ベジェ曲線）、`Q`（2次ベジェ曲線）といったコマンドでパスの形状を定義します。開始形状と終了形状のコマンド種別とポイント数が一致していれば、ブラウザは2つの `d` 文字列の間を滑らかに補間します。

### CSSの d 属性アニメーション（2026年時点の対応状況）

数年前まで、`d` 属性はCSSアニメーションの対象外でした。ブラウザが補間できるのは `fill`、`stroke`、`opacity` のような表示系プロパティに限られ、`d` のような幾何属性は直接動かせませんでした。しかし2024年以降、主要ブラウザがCSSでの `d` 属性アニメーションに順次対応しています。

```css
.morph-shape {
  /* 円 → 四角 → 円 */
  animation: morph 3s ease-in-out infinite alternate;
}

@keyframes morph {
  0% {
    d: path("M50,10 A40,40 0 1,1 49.9,10 Z");  /* 近似円 */
  }
  100% {
    d: path("M15,15 L85,15 L85,85 L15,85 Z");   /* 四角形 */
  }
}
```

ここで最も注意すべき点は、開始パスと終了パスのコマンド数と種類を完全に一致させることです。たとえば片方に4点、もう片方に8点ある状態でもエラーは出ませんが、中間フレームの補間が崩れて意図しない変形になります。パスモーフィングで最初にハマりやすいポイントです。

### ポイントマッチングの原則

三角形を矢印に変形させたい場合を例に考えます。三角形は頂点が3つですが、矢印には7つ前後の点が必要です。そのまま補間すると形が破綻するため、三角形のパス側にあらかじめ余分な点を追加します。追加する点を既存の頂点と同じ座標に重ねておけば、三角形の見た目は変わらないまま構造だけを矢印と揃えられます。

```
三角形（視覚的には3点、矢印と合わせるため実際は8点）:
M50,80 L85,20 L15,20 L15,20 L15,20 L15,20 L15,20 Z

矢印（8点）:
M15,40 L50,15 L85,40 L70,40 L70,70 L30,70 L30,40 Z
```

このようにコマンド構造を揃えることで、変形が安定します。SVGDOのエディターでは、コードビューから `d` 属性を直接編集してポイント数を調整できます。

## スクロール連動のSVGアニメーション

スクロールに連動するアニメーションは、2025〜2026年のフロントエンド開発でもよく採用されている手法です。基本的な考え方はシンプルで、スクロール量や要素の表示割合をアニメーションの進捗度に対応させます。

### IntersectionObserverを使う実装

`IntersectionObserver` は、要素がビューポートに入ったかどうかの判定だけでなく、コールバック内の `intersectionRatio`（要素の可視割合）を使ってスクロール位置を進捗度に変換できます。

```javascript
const svgIllustration = document.querySelector('#animated-illustration');
const paths = svgIllustration.querySelectorAll('.draw-on-scroll');

// 全パスのストロークアニメーションパラメータを初期化
paths.forEach(path => {
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    // entry.intersectionRatio: 0（完全に不可視）→ 1（完全に可視）
    const progress = Math.min(1, Math.max(0, entry.intersectionRatio));
    
    paths.forEach(path => {
      const len = parseFloat(path.style.strokeDasharray);
      // スクロールの進行度からdashoffsetを逆算
      path.style.strokeDashoffset = len * (1 - progress);
    });
  });
}, {
  threshold: Array.from({ length: 101 }, (_, i) => i / 100)
  // 1%ごとにコールバック発火 → アニメーションがスクロールに滑らかに追従
});

observer.observe(svgIllustration);
```

ユーザーが下にスクロールするとSVGの線が描画され、上に戻ると逆に巻き戻されます。製品紹介ページやデータレポート、年次まとめなど、読み進めながら視覚的な変化を見せる構成と相性が良い手法です。

### パフォーマンス上の注意点

`threshold` を101段階に設定した状態で、コールバックのたびに全パスに対して `getTotalLength()` を呼び出してはいけません。初期化時に各パスの長さを一度だけ計算して `Map` などに保持し、コールバック内では `length * (1 - progress)` のような数値演算だけを行い、DOM測定APIへのアクセスを避ける設計にします。

## パフォーマンス最適化の4つの原則

### 原則1：transform と opacity を優先してアニメーションさせる

ブラウザが1フレームを描画する処理は、JavaScript、Style、Layout、Paint、Compositeの5段階に分かれます。

- `transform` と `opacity` はComposite段階のみで処理され、LayoutとPaintをスキップできます。
- `stroke-dashoffset` はPaint段階が発生しますが、Layoutの再計算は伴いません。
- `width`、`height`、`top`、`left` は5段階すべてが毎フレーム走るため、負荷が高くなります。

そのため、線画の描画には `stroke-dashoffset` を使い（Paintのみで許容範囲）、移動や拡大縮小には `transform: translate() scale()` を使い（Compositeのみで最適）、レイアウトに影響するプロパティのアニメーションは避けるのが基本です。

### 原則2：同時アニメーション要素数を抑える

ページ内で50個のCSSアニメーションを同時に動かすと、開発マシンでは気にならなくても、ローエンドのスマートフォンではフレームレートが大きく低下します。実測の目安としては、アニメーションの複雑さや端末にもよりますが約30要素前後がひとつのしきい値です。

対策として、`IntersectionObserver` を使ってビューポート内の要素だけを動かし、画面外の要素はクラスを外してアニメーションを一時停止します。画面外のアニメーションは見えていないため、停止してもユーザー体験を損なわずに負荷を下げられます。

### 原則3：will-change は必要な区間だけ付与する

`will-change: stroke-dashoffset` を指定すると、ブラウザはその要素の変化に備えて事前に最適化を行います。ただし、`will-change` を宣言した要素ごとに追加のGPUメモリが確保されるため、無闇に多用するとメモリ消費が増えて逆に遅くなります。

アニメーション開始前に付与し、完了後に `auto` に戻してリソースを解放するのが適切な使い方です。

```css
.animate-in {
  will-change: stroke-dashoffset;
  animation: draw-line 2s ease-out forwards;
}

.animate-done {
  will-change: auto;  /* GPUリソースを解放 */
}
```

### 原則4：prefers-reduced-motion に配慮する

OSには「視差効果を減らす」（`prefers-reduced-motion`）というアクセシビリティ設定があり、画面の動きで酔いやすいユーザーが有効にしている場合があります。アニメーション実装ではこの設定を尊重する必要があります。

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

`animation: none` ではなく極めて短い時間（`0.01ms`）に短縮しているのは、プログレスリングの最終状態のようにアニメーションが伝える情報そのものを失わないためです。

なお、SVGを `<img src="animated-logo.svg">` のように外部ファイルとして読み込むと、ブラウザの隔離仕様によってホストページの `prefers-reduced-motion` 設定がSVG内部の `@media` ルールに届きません。アクセシビリティに対応させる必要があるアニメーションSVGは、HTML内にインラインで埋め込むのが確実です。

## 技術選定の早見表

ユースケースごとの推奨アプローチを以下に整理します。

| シナリオ | 推奨アプローチ | 理由 |
|------|------|------|
| アイコンのホバーマイクロインタラクション | CSS transition | コード量ゼロ、GPU加速、200ms以内 |
| ロゴ表示のストロークアニメーション | JS + stroke-dashoffset | 柔軟なタイミング制御、レスポンシブなパス長対応 |
| スクロールナラティブSVGモーション | IntersectionObserver + JS | スクロール進行度とアニメーション進行度の精密な連動 |
| 複雑なマルチパスタイムライン | WAAPI または GSAP | CSS @keyframes では複雑なシーケンス管理が困難 |
| メール内のアニメーションSVG | SMIL `<animate>` | 自己完結型、外部CSS/JS不要 |
| デザイナー制作の複雑なアニメーション | Lottie | After Effectsから直接出力、手コーディング不要 |
| ページ背景の装飾アニメーション | CSS @keyframes | シンプル、GPU加速、メインスレッドを占有しない |
| データ可視化の動的チャート | JS + requestAnimationFrame | 正確なフレームレベル制御とデータバインディングが必要 |

単一のアプローチですべてを賄うのではなく、実際のプロジェクトではマイクロインタラクションにCSS、ストロークアニメーションにJavaScript、複雑なタイムラインにGSAPといった形で2〜3種類を組み合わせるのが一般的です。

## SVGDOでの検証ワークフロー

原理がわかったら、SVGDO（svgdo.com）のエディター上で実際に動作を確認できます。

エディターにFigmaやIllustratorから書き出したアイコンや手書きのパスを読み込み、分割ビューに切り替えると、左側のキャンバスと右側のコードが連動して表示されます。`stroke-dasharray` や `stroke-dashoffset` の値を変更した結果を、その場で視覚的に確認しながら調整できます。

基本的な確認手順は次のとおりです。
1. コードビューで、アニメーションさせたい `<path>` 要素を `querySelectorAll` で取得する
2. ブラウザのコンソールで `getTotalLength()` を実行し、各パスの長さを調べる
3. 取得した値を各要素の `stroke-dasharray` と `stroke-dashoffset` に設定する
4. CSSで `@keyframes` または `transition` を記述する
5. プレビューモードに切り替えて動きを確認する

パスモーフィングでも、SVGDOのコードエディターにはシンタックスハイライトがあるため、2つの `d` 文字列のコマンド構造を見比べてポイント数が一致しているか確認しやすくなっています。

![開発環境でのSVGアニメーションデバッグ画面](/content/images/svg-advanced-animation-3.jpg)
*コードとライブプレビューを並べたSVGアニメーションのデバッグ風景。dashoffset値を変えながら描画の進み方を確認しています。*

ストロークアニメーションは仕組み自体はシンプルですが、実際にパス長を計測して `dashoffset` を動かしてみると挙動がつかみやすくなります。まずはSVGDO上で1本の `<path>` から試してみてください。

---

### 関連ガイド

- [SVG アニメーション実践ガイド](/resources/svg-animation)
- [JavaScript によるインタラクティブ SVG](/resources/svg-js-interaction)
