# SVGの基礎から応用まで：コードで理解するベクター描画とアニメーション

*実際のコードとブラウザ上での描画結果を並べながら、SVGの仕組みを順を追って確認していきます。*

フロントエンド開発やUI実装に関わっていると、SVG（Scalable Vector Graphics）はとても頼りになる存在です。解像度に依存せずシャープに表示でき、ファイルも軽量で、CSSやJavaScriptから直接制御できます。

一方で、SVGファイルを開いたときに並ぶ `<path d="M... C... Z">` のような文字列は、初めて見ると意図を読み取りにくく、苦手意識を持つ人も少なくありません。

<div align="center">
  <img src="/content/images/angry-typing.gif" alt="複雑なpath属性に戸惑う開発者のGIF" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

この記事では、基本的な図形から `viewBox`、再利用、テキスト、フィルター、SMILアニメーションまでをコード付きで整理します。手元で数値を変えながら試す際の基礎リファレンスとして活用してください。

## 1. SVGとは何か：PNG（ビットマップ）との違い

SVGの本質はXMLファイルです。HTMLと同じようにテキストエディタで直接開いて編集でき、タグと属性で図形の構造を記述します。

PNGなどのビットマップ画像と大きく異なるのは、描画データの持ち方です。PNGは各ピクセルの色情報を保存しているため、拡大するとピクセルの輪郭が目立ち、ぼやけて見えます。一方、SVGは「座標 (10, 10) に半径 5 の円を描く」といった計算式に近い情報を記録します。拡大・縮小してもブラウザがその都度再計算してレンダリングするため、どの倍率でも鮮明さを保てます。

まずは最小構成のコードから見てみましょう。

### 1.1 最初のSVGキャンバスを作る

描画の土台となる `<svg>` 要素を用意します。

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!-- ここに描画します -->
</svg>
```

**描画結果**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;"></svg>

この時点ではまだ何も描かれていない空のキャンバスです。ここから基本図形を順番に配置していきます。

---

## 2. 基本図形の描き方

SVGには、よく使う幾何学図形を簡潔に記述するための専用要素が用意されています。

### 2.1 長方形 `<rect>`

`<rect>` 要素で長方形を描きます。主に使う属性は次のとおりです。
- `x`, `y`：左上隅の座標（SVGでは左上が (0, 0)）
- `width`, `height`：幅と高さ
- `fill`：塗りつぶし色
- `rx`, `ry`：角丸の半径

```html
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>

たった1行のマークアップで、角丸の長方形が表示されました。Canvas APIでコンテキストを取得して描画する手順と比べると、かなり直感的です。

### 2.2 円 `<circle>`

円を描く場合は、中心座標と半径だけを指定します。
- `cx`, `cy`：円の中心座標（Center X, Center Y）
- `r`：半径（Radius）

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>
```

*ここでは枠線を描くために `stroke`（線色）と `stroke-width`（線幅）を追加しています。*

**描画結果**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>

シンプルな属性の組み合わせだけでも、塗りつぶしと太い枠線を持つ図形を手軽に作れます。

<div align="center">
  <img src="/content/images/spongebob-rainbow.gif" alt="円を描画できた場面のリアクションGIF" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>


### 2.3 楕円 `<ellipse>`、多角形 `<polygon>`、線 `<line>`

ほかの基本図形も考え方は同じです。
- `ellipse` は円の半径を水平方向の `rx` と垂直方向の `ry` に分けた要素です。
- `line` は始点 `(x1, y1)` と終点 `(x2, y2)` を指定して直線を引きます。
- `polygon` は `points="x,y x,y x,y"` に並べた頂点を結び、自動で閉じた図形にします。

3つを同じキャンバスに並べて確認してみましょう。

```html
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px;">
  <!-- 楕円 -->
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  
  <!-- 線 -->
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  
  <!-- 多角形 (三角形) -->
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>
```

**描画結果**
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>

ここまでで、日常的に扱うSVGの基本図形の大半は押さえられます。続いて、複雑な形状を表現するために避けて通れない `<path>` を見ていきます。

---

## 3. `<path>` 要素の読み方と書き方

Figmaなどからアイコンやイラストを書き出すと、`rect` や `circle` よりも `<path>` が中心に出力されるケースが多くあります。`<path>` は直線や曲線を自由に組み合わせられる汎用要素で、形状の本体は `d` 属性（data）に記述します。

`d` 属性の文字列は一連の描画コマンドです。まず大文字と小文字のルールを覚えておくと読みやすくなります。
- 大文字：絶対座標（キャンバスの原点 `0,0` を基準）
- 小文字：相対座標（現在のペン位置を基準）

### 3.1 移動（M/m）と直線（L/l）

直線ベースのパスでよく使うコマンドは次のとおりです。
- `M x y`（Move to）：ペンを持ち上げて座標 `(x,y)` へ移動します。線は引きません。
- `L x y`（Line to）：現在の位置から座標 `(x,y)` まで直線を引きます。
- `H x` / `V y`：水平方向 / 垂直方向の直線を引きます。
- `Z` / `z`（Close path）：現在の点と始点を結んでパスを閉じます。

これらを使って「家」のシルエットを書いてみます。

```html
<svg width="200" height="200" style="background: #282c34; border-radius: 12px;">
  <!--
    1. M 100 30 -> 頂点に移動
    2. L 170 100 -> 右の軒先まで線
    3. L 150 100 -> 少し戻って右壁際へ
    4. L 150 170 -> 右壁を下へ
    5. L 50 170 -> 左に床を引く
    6. L 50 100 -> 左壁を上へ
    7. L 30 100 -> 左の軒先に出る
    8. Z -> 閉じて頂点に戻る
  -->
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>
```

**描画結果**
<svg width="200" height="200" style="background: #282c34; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>

座標を1つずつ追ってみると、紙の上で一筆書きをしているのと同じ手順だとわかります。

### 3.2 ベジェ曲線（C/Q）と円弧（A）

滑らかな輪郭を描くには曲線コマンドを使います。
- `C x1 y1, x2 y2, x y`（三次ベジェ曲線）：2つの制御点で曲率を指定します。
- `Q x1 y1, x y`（二次ベジェ曲線）：1つの制御点で曲率を指定します。
- `A rx ry x-axis-rotation large-arc-flag sweep-flag x y`（円弧）：楕円の一部を描くコマンドで、引数が多い分慣れが必要です。

ここでは扱いやすい `Q`（二次ベジェ曲線）を使って葉の形を描きます。

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!--
    M 50 150: 左下が始点
    Q 50 50, 150 50: 制御点が左上 (50,50)、終点が右上 (150,50)
    Q 150 150, 50 150: 制御点が右下 (150,150)、終点が始点 (50,150) に戻る
  -->
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>
```

**描画結果**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>

### 3.3 実践例：SVGDOのロゴを組み立てる

ここまでのパス、基本図形、`transform` を組み合わせて、実際にSVGDOのロゴを記述してみます。

```html
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- メインの接続線 (ベジェ曲線) -->
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  
  <!-- オレンジの中央モジュール -->
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  
  <!-- 両端の青いノード -->
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  
  <!-- マウスポインターアイコン (グループ化と回転) -->
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>
```

**描画結果**
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>

パスとグループ化、座標変換を押さえておくと、ロゴやアイコンレベルの表現はコードベースで自在に調整できます。

<div align="center">
  <img src="/content/images/mind-blown.gif" alt="パスとグループ化の組み合わせに驚くリアクションGIF" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

---

## 4. 座標系と `viewBox` の仕組み

外部からSVGをプロジェクトにコピーしたとき、「異常に大きく表示される」「端が切れる」「何も見えない」といったトラブルがよく起きます。原因の大半は、表示領域のサイズと `viewBox` の関係を誤解していることにあります。

### 4.1 `width` / `height` と `viewBox` の関係

最外層の `<svg>` に指定する `width` と `height` は、ページ上で占有する表示領域（ビューポート）の大きさです。窓枠そのもののサイズとイメージすると分かりやすくなります。

一方、`viewBox="min-x min-y width height"` はSVG内部の仮想座標系を定義します。窓からどの範囲を切り出して、どの倍率で映すかを決める設定です。

```html
<!-- 物理スペースは200x200だが、内部座標系が0〜100にマッピングされている -->
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- この内部座標系で、幅50の長方形を描く -->
  <!-- 内部の最大座標が100なので、この長方形は物理ウィンドウの半分を占める！ -->
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>
```

**描画結果**
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>

`rect` の幅は `50` と指定していますが、`viewBox` の幅が `100` で、表示幅が `200px` あるため、画面上では `100px` 分の幅として描画されます。この仕組みを理解して `viewBox` を正しく設定しておけば、アイコンや図版をレスポンシブに伸縮させられます。

---

## 5. 要素のグループ化と再利用：`<g>`、`<defs>`、`<use>`

HTMLやフロントエンド開発で共通部分をコンポーネント化するのと同じように、SVGにも図形を整理・再利用するための仕組みがあります。同じ `<path>` を何度もコピペする必要はありません。

### 5.1 `<g>` によるグループ化

`<g>` は複数の要素をひとまとめにするコンテナです。コードの見通しが良くなるだけでなく、`transform`・塗りつぶし・透明度といった属性をグループ全体に一括適用できます。先ほどのSVGDOロゴでも、ポインター部分の移動・拡大・回転を `<g>` でまとめて指定しています。

### 5.2 `<defs>` と `<use>` による定義の再利用

`<defs>`（Definitions）は描画しないリソースを格納しておく領域です。この中に置いた図形は単体では画面に表示されず、`<use>` から `href="#id"` で参照したときに初めて描画されます。

グリッド、星空、背景パターンなど、同じ形状を繰り返し配置したい場合に有効です。

```html
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 星のコンポーネントを定義 -->
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>

  <!-- 星を瘋狂召喚！違う位置に配置 -->
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>

定義を一箇所にまとめることでマークアップ量が減り、保守性も上がります。

---

## 6. SVGでのテキスト描画：`<text>` と `<textPath>`

SVGは図形専用ではなく、テキストもネイティブに扱えます。SVG内のテキストは検索エンジンのクロール対象になり、ブラウザ上で選択・コピーもできるため、アクセシビリティやSEOの面でも画像化した文字より有利です。

### 6.1 基本的なテキスト配置

```html
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 注意：テキストの y 座標はベースライン(baseline)です -->
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>
```

**描画結果**
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>

### 6.2 パスに沿ったテキスト配置

SVGならではの機能として、任意の `<path>` に沿って文字を並べる `<textPath>` があります。HTMLとCSSだけで曲線上に文字を配置するのは手間がかかりますが、SVGなら数行で記述できます。

```html
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 曲線パスを定義し、IDを付ける -->
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  
  <!-- 曲線を描画（パスがわかるように） -->
  <use href="#curve" />
  
  <!-- テキストを曲線に沿わせる -->
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      曲線に沿ってうねるセクシーなテキスト
    </textPath>
  </text>
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  <use href="#curve" />
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      曲線に沿ってうねるセクシーなテキスト
    </textPath>
  </text>
</svg>

---

## 7. グラデーションとフィルター：`<linearGradient>` と `<filter>`

単色の塗りつぶしだけでなく、グラデーションやぼかし・発光といった質感表現もSVG標準の要素で実装できます。

### 7.1 線形グラデーション `<linearGradient>`

グラデーションも `<defs>` 内で定義し、対象要素の `fill` などから `url(#id)` で参照します。

```html
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  
  <!-- 角丸長方形の fill 属性にグラデーションを適用 -->
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>
```

**描画結果**
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>

### 7.2 発光表現をつくる `<filter>`

`<feGaussianBlur>` で複数のぼかしレイヤーを作り、`<feMerge>` で元の図形と重ね合わせることで、ネオンのような発光効果を実現できます。

```html
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 発光フィルターを定義 -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <!-- 図形にガウシアンブラーを適用 -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      
      <!-- 元の図形とブラー結果をマージ -->
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- 発光するテキストを描画 -->
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>


---

## 8. SMILによるSVGネイティブのアニメーション

CSSアニメーションとは別に、SVGはSMIL（Synchronized Multimedia Integration Language）によるアニメーションを標準で備えています。

### 8.1 属性アニメーション（`<animateTransform>` と `<set>`）

次の例では、`<animateTransform>` で太陽全体を回転させつつ、中央の円にマウスホバーしたときの色変化を `<set>` で切り替えています。CSSやJavaScriptは使っていません。

```html
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>
```

**描画結果（太陽の中心にマウスカーソルを重ねてみてください）**
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>

外部のJavaScriptライブラリや追加のスタイルシートを読み込まなくても、SVGファイル単体でインタラクティブな状態変化を完結できます。

### 8.2 ストロークアニメーション（`stroke-dasharray` / `stroke-dashoffset`）

SVGアニメーションの定番表現として、線が少しずつ描かれていくストロークアニメーションがあります。

使うのは次の2つの属性だけです。
- `stroke-dasharray`：実線を破線に変換します。パス全体より長い値を指定すると、「全長分の実線」と「全長分の空白」が交互に並ぶ状態になります。
- `stroke-dashoffset`：破線の開始位置をずらします。この値を連続的に変化させると、線が描画されたり消えたりする動きになります。

```html
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- セクシーな正弦曲線 -->
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>

### 8.3 パスに沿った移動アニメーション `<animateMotion>`

要素を任意の軌道に沿って動かしたい場合、JavaScriptで座標を毎フレーム計算する代わりに、`<animateMotion>` を使えば宣言的に記述できます。

```html
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 運動軌道を参照用に描画 -->
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  
  <!-- この円が軌道に沿って動く -->
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>
```

**描画結果**
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>


---

## 9. まとめ

空のキャンバスから始めて、基本図形、`<path>` のベジェ曲線、`viewBox` の座標系、`<defs>` / `<use>` による再利用、テキスト配置、グラデーションとフィルター、そしてSMILアニメーションまでを順に見てきました。

こうした表現やインタラクションは、数十〜数百KBの外部アニメーションライブラリを追加しなくても、ブラウザ標準のDOMとSVG仕様だけで実装できます。`<path>` や `viewBox` の構造が読めるようになると、デザインツールから書き出したSVGの調整や軽量化、あるいはブラウザ上でのベクターエディタ実装の土台としても役立ちます。

まずは気になるサンプルの座標や色、`dur` の値を書き換えて、動きの違いを確かめてみてください。

<div align="center">
  <img src="/content/images/cat-typing.gif" alt="キーボードを操作する猫のGIF" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>
