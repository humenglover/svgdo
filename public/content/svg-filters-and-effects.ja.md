# SVGフィルター実践ガイド：CSSだけでは難しい4つの視覚エフェクト

CSSだけでリアルな光の表現や質感を作ろうとすると、どうしても制約にぶつかります。発光表現を `box-shadow` で組んでも単調になりがちですし、液体のように要素同士が溶け合う動きを再現しようとすれば、大きなGIF画像やCanvasに頼るしかなくなります。パフォーマンス面を考えると、どちらも選びにくいケースが多いはずです。

そうした場面で有効なのが、標準仕様として長らくブラウザに実装されているSVGフィルター（SVG Filters）です。SVGというとベクター図形の描画用途を思い浮かべがちですが、フィルター機能を使えば、ノードベースの画像処理に近い合成を宣言的なマークアップだけで記述できます。外部画像を用意する必要もなく、コードサイズも数KBに収まります。

この記事では、実務で応用しやすい4つのSVGフィルターの仕組みと実装例を紹介します。パラメータの調整には、[SVGDO](/ja/) のようなリアルタイムプレビュー付きのエディタを使うと挙動を把握しやすくなります。

---

## 1. 複数のぼかしを重ねたネオン発光

ネオンのような発光を作る際、まずは `box-shadow: 0 0 10px #f00` のような指定を試すことが多いと思います。ただ、単一のぼかし半径では光が広がる奥行きが出ず、輪郭のにじんだ影に見えやすくなります。

自然な発光表現にするには、半径の異なるぼかしレイヤーを複数重ね合わせる必要があります。SVGでは `<feGaussianBlur>` と `<feMerge>` を組み合わせることで、この段階的な光の広がりを表現できます。

![ネオン発光フィルターの適用例](/content/images/filter-neon.png)

```xml
<filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
  <!-- 異なる強度の3つのぼかしレイヤーを作成 -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur1" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur2" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur3" />
  
  <!-- 元のグラフィックの上にそれらを重ねて結合 -->
  <feMerge>
    <feMergeNode in="blur3" />
    <feMergeNode in="blur2" />
    <feMergeNode in="blur1" />
    <feMergeNode in="SourceGraphic" />
  </feMerge>
</filter>
```

実装時に見落としやすいのが、`x="-50%"` や `width="200%"` といったフィルター領域の指定です。これを省くとブラウザの既定範囲で効果が切り抜かれてしまい、発光が要素の境界で不自然に途切れます。初めてSVGフィルターを書く人がつまずきやすいポイントです。まずはこのコードをSVGDOのエディタに貼り付け、左側で `stdDeviation` などを変えながら右側で広がり方を確かめてみてください。

---

## 2. 要素が溶け合うGooeyエフェクト

2つの円が近づいたときに液体のように滑らかにつながるGooeyエフェクトは、UIのアクセントとしてよく見かける表現です。CSSだけで綺麗に組むのは難しく、SVGフィルターが定番の手法になっています。

![要素同士が融合するGooeyエフェクト](/content/images/filter-gooey.png)

仕組みはシンプルです。まず `feGaussianBlur` で要素の輪郭を大きくぼかし、重なり合った部分が半透明のグラデーションになるようにします。続いて `feColorMatrix` でアルファチャンネルのコントラストを極端に高め、ぼやけた中間領域をくっきりした輪郭に二値化します。

```xml
<filter id="gooey">
  <!-- ステップ1：強力なぼかし -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
  <!-- ステップ2：アルファチャンネルを力技で純化 -->
  <feColorMatrix in="blur" mode="matrix" values="
    1 0 0 0 0  
    0 1 0 0 0  
    0 0 1 0 0  
    0 0 0 20 -9" result="gooey" />
  <!-- ステップ3：元のグラフィックを上にかぶせて色をクリアに保つ -->
  <feBlend in="SourceGraphic" in2="gooey" operator="atop" />
</filter>
```

行列の末尾にある `20 -9` は、アルファ値を20倍したあとに9を引く指定です。これによって半透明のエッジが急峻に切り詰められ、表面張力でつながっているような形状が生まれます。

---

## 3. ノイズによるグリッチエフェクト

映像が乱れたようなグリッチ表現をWeb上で実装する場合、Canvasでシェーダーを書くのは大げさになりやすく、CSSの `clip-path` を何枚も重ねて制御するのは保守が大変です。

SVGフィルターなら、`<feTurbulence>` でノイズ信号を生成し、その値を `<feDisplacementMap>` の変位マップとして渡すだけで元の描画を横に歪められます。

![ノイズで歪みを加えたグリッチエフェクト](/content/images/filter-glitch.png)

```xml
<filter id="glitch">
  <!-- 高周波のストライプノイズを生成 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.05 0.95" numOctaves="1" result="noise" />
  <!-- ノイズをさらに押しつぶす -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -1" result="band" />
  <!-- コアステップ：ノイズを使って元の画像を水平に歪める -->
  <feDisplacementMap in="SourceGraphic" in2="band" scale="30" xChannelSelector="R" yChannelSelector="G" />
</filter>
```

このコードをSVGDOで開き、`scale="30"` の数値を増減させると、水平方向のズレ幅がどのように変化するかすぐに確認できます。

---

## 4. パーリンノイズによる紙の質感表現

背景に紙のような細かな粒状感を出したいとき、デザイナーから2MBほどのJPG画像が渡ってくることがあります。ただ、高解像度テクスチャはページの読み込み負荷になりますし、Retinaディスプレイでは拡大率や圧縮の影響で粗く見えがちです。

`<feTurbulence>` で生成するパーリンノイズ（Perlin Noise）を使えば、数行のコードで解像度に依存しない紙の質感を表現できます。

![パーリンノイズを使った紙の質感テクスチャ](/content/images/filter-paper.png)

```xml
<filter id="paper-texture">
  <!-- 密度の高い粒状ノイズを生成 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
  <!-- ノイズが汚くなりすぎないように不透明度を下げる -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0.15 0" result="coloredNoise" />
  <!-- 乗算を使って背景とブレンドする -->
  <feBlend mode="multiply" in="SourceGraphic" in2="coloredNoise" />
</filter>
```

---

## 実装とデバッグ時の注意点

SVGフィルターは表現の幅が広い反面、GPUの計算負荷が高くなりやすいため、適用する範囲や数は必要最小限に抑えるのが無難です。特に広い領域へ `<feTurbulence>` や大きな `stdDeviation` のぼかしを常時アニメーションさせると、描画フレームレートが落ちやすくなります。

また、属性名や行列の値が複雑になりやすいので、アプリケーションの大きなソースコードの中で直接微調整するよりも、専用の確認環境で切り分けて検証するほうが効率的です。パラメータを試す際は [SVGDO](/ja/) にスニペットを貼り付け、左側のコードと右側のプレビューを並べて調整してみてください。

---

### 関連ガイド

- [SVG アニメーション実践ガイド](/resources/svg-animation)
- [SVG パフォーマンスエンジニアリング](/resources/svg-performance-engineering)
