# SVG編集をブラウザだけで完結させる理由：リアルタイムAST解析とフロントエンド完結型アーキテクチャ

数か月前、同僚がSVGアイコンを編集する手順を隣で見る機会がありました。線の色を変えるたびにオンラインエディタへファイルをアップロードし、サーバー側の処理完了を待って色を変更し、結果をダウンロードし直す。たった1か所の `stroke="#ff0000"` を書き換えるだけのために、毎回その往復を繰り返していたのです。

その光景をきっかけに、SVGDOの開発を始めました。

最初からプライバシー保護のような大きな目標を掲げていたわけではありません。手元にあるテキストファイルをわざわざ外部サーバーへ送り続ける手順に、単純な違和感と非効率さを覚えたのが出発点でした。ところが解析エンジンを実装していくうちに、この問題は想像以上に根深いことがわかってきました。

---

## 1. オンラインSVGエディタの裏側で起きていること

現在のWeb開発では、すでにブラウザのメモリ上にあるデータを文字列にシリアライズし、HTTPヘッダーで包んで遠方のサーバーへ送信し、XML属性を1つだけ書き換えて同じ経路で送り返す、という流れが当たり前になっています。

一般的なオンラインSVGエディタで実際に何が起きているのか、処理の段階ごとに見てみます。

ステップ1：シリアライズとパッケージング。ブラウザはすでにメモリ上で文字列として持っているSVGデータを `multipart/form-data` 形式にまとめ直します。MIMEバウンダリの構築やエンコード、`Content-Length` の計算が発生するため、4KBのSVGでも2-3KBのオーバーヘッドが加わります。

ステップ2：ネットワーク転送。パケットは端末を出てルーターやISPの設備を経由し、データセンターへ向かいます。光ファイバーの理想的な環境でも、ネットワーク遅延だけで20-80msかかります。サーバーが別の地域や海外にあれば、さらに100-300msが上乗せされます。

ステップ3：サーバー側の処理チェーン。リクエストはロードバランサー（NGINX、HAProxy、AWS ALBなど）を通過してアプリケーションサーバーへ転送され、キューがあれば待機時間が発生します。その後、HTTPストリームから `multipart/form-data` を解析してファイルを取り出し、ようやくSVGの編集処理に入ります。完了後にはレスポンスの再シリアライズも必要です。

ステップ4：見落とされがちなセキュリティリスク。設定を誤ったXMLパーサーは、XXE（XML外部エンティティ）攻撃の侵入口になり得ます。実際に `resolveEntities: true` が有効なまま運用されているツールも見かけます。そのような環境では、攻撃者が次のようなSVGを送り込めます。

```xml
<!DOCTYPE foo [
  <!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<svg>&xxe;</svg>
```

サーバー側のパーサーがこのエンティティを解決すると、`/etc/passwd` の内容がレスポンスに漏洩する恐れがあります。机上の話ではなく、2018年から2023年にかけて画像操作サービスにおける安全でないXML処理に関連するCVEが200件以上報告されています。SVGをアップロードさせるオンラインツールは、いずれも攻撃対象になりやすい構造を抱えています。

セキュリティ面を除いても、もっと根本的な無駄があります。手元の端末にある計算資源がほとんど使われていないことです。現代のブラウザはJavaScriptをネイティブコードへコンパイルするV8のような実行エンジンを備え、GPUによる描画、Web Workersによるマルチコア処理、IndexedDBによるローカル保存、FileReader APIによるファイル読み込みまで標準で対応しています。

それにもかかわらず、文字列を外部サーバーへ送って `element.setAttribute('fill', '#ff0000')` に相当する処理を実行してもらっているのが現状です。

![複雑な構成の模式図](/content/images/this-is-fine-css.gif)
*viewBox属性を変更するためだけに、3ノードのKubernetesクラスターやロードバランサー、Redis、メッセージキューを用意するのは明らかに過剰な構成です。*

---

## 2. フロントエンド完結型アーキテクチャの考え方

SVGDOの設計方針はシンプルです。「データがブラウザ上にあるなら、処理もブラウザ上で完結させる」という前提に立っています。

この構成（ゼロサーバーアーキテクチャ、あるいは物理的分離によるプライバシー設計と呼んでいます）は、3つの柱で成り立っています。

### 柱1：物理的な分離によるプライバシー保護

処理の100%をブラウザのサンドボックス内で完結させれば、プライバシー保護は利用規約上の約束にとどまらず、構造上の保証になります。デザインデータや社内アイコン、未発表製品のモックアップが端末のメモリから外に出ることはありません。DevToolsのNetworkタブを開いて確認しても、編集操作に伴う外部リクエストはゼロです。ネットワークを切断した状態でも、SVGDOは同じように動作します。

サーバーへの送信ロジック自体が存在しないため、意図せずデータが漏洩する経路がありません。

### 柱2：ローカルGPUをそのまま活かす

現代のブラウザはGPUによるハードウェアアクセラレーションを利用できます。DOM上のSVG要素のスタイルや属性を変更すると、ChromeのSkia、FirefoxのWebRender、SafariのCore Animationといったレンダリングエンジンが、変更の影響を受ける領域だけを再計算して描画します。この処理は、60FPSを維持するフレーム予算である16ミリ秒未満で終わります。

一方、サーバー・クライアント型では「リクエスト送信 → 待機 → ビットマップ受信 → デコード → `<canvas>` への描画またはDOM置換」という手順が入るため、結果が反映されるまでに数秒かかり、作業のリズムが途切れやすくなります。

### 柱3：ユーザー増に伴う計算コストが増えない

外部サーバーで処理を行う以上、CPU、メモリ、帯域幅、ストレージのコストが必ず発生します。その負担はいずれ月額料金や利用回数制限などの形でユーザーに返ってきます。

SVGDOでは、編集操作の限界費用はゼロです。各ユーザーのCPUとGPUが計算と描画を担い、結果は本人のストレージに直接保存されます。配信するのは初期のアプリケーションコードだけで済むため、利用者が増えてもサーバー側の計算リソースを拡張する必要はありません。

![SVGDOのローカルレンダリング画面](/content/images/articles/pictkit-local-rendering-preview.png)
*SVGDOのプレビューパネル。SVG描画やノードのハイライト、グリッド表示はすべてローカルGPUで処理され、DevToolsのNetworkタブに通信は記録されません。*

---

## 3. 技術的な実装：ブラウザ内で何が動いているか

ここからは実際のコードを見ながら、解析から描画、変換、書き出しまでの流れを追っていきます。

### 3.1 解析エンジン：XMLからASTへの変換

SVGDOのエントリーポイントはFileReader APIです。SVGファイルがブラウザへドロップされると、`drop` イベントを受け取り、内容を直接 `ArrayBuffer` として読み込みます。

```javascript
const file = event.dataTransfer.files[0];
const reader = new FileReader();

reader.onload = (e) => {
  const rawBytes = new Uint8Array(e.target.result); // すでにRAM上
  const decoder = new TextDecoder('utf-8');
  const xmlString = decoder.decode(rawBytes);
  
  // マジックはここから：メインスレッドでの同期的解析
  const ast = parseSVGToAST(xmlString);
  
  // それからDOMに触れる
  renderASTToDOM(ast);
};

reader.readAsArrayBuffer(file);
```

ここで `readAsText` ではなく `readAsArrayBuffer` を使っているのは、文字エンコーディングの扱いを制御するためです。SVGファイルによっては `<?xml version="1.0" encoding="ISO-8859-1"?>` のような宣言が含まれており、`readAsText` だと意図しない解釈になることがあります。生バイトとして受け取っておけば、デコード方法を明確に指定できます。

中核となる `parseSVGToAST` は、XMLを1文字ずつ走査して抽象構文木（AST）を構築する再帰下降パーサーです。構造解析に正規表現を使うとバックトラッキングによる性能劣化を招きやすいため、有限状態マシンで字句解析を行います。

以下はレクサーの主要部分を簡略化したコードです。

```javascript
function tokenize(xml) {
  const tokens = [];
  let pos = 0;
  
  while (pos < xml.length) {
    // 空白を消費
    if (/\s/.test(xml[pos])) {
      pos++;
      continue;
    }
    
    // 開始タグを検出
    if (xml[pos] === '<') {
      pos++;
      
      // コメント？ <!-- ... -->
      if (xml.slice(pos, pos + 3) === '!--') {
        const end = xml.indexOf('-->', pos);
        tokens.push({ type: 'COMMENT', value: xml.slice(pos + 3, end) });
        pos = end + 3;
        continue;
      }
      
      // 閉じタグ？ </g>
      if (xml[pos] === '/') {
        pos++;
        const nameEnd = xml.indexOf('>', pos);
        tokens.push({ type: 'CLOSE_TAG', name: xml.slice(pos, nameEnd) });
        pos = nameEnd + 1;
        continue;
      }
      
      // 開始タグ：<path d="..." fill="..." />
      const nameEnd = xml.indexOf('>', pos);
      const fullTag = xml.slice(pos, nameEnd);
      const spaceIdx = fullTag.indexOf(' ');
      const name = spaceIdx === -1 ? fullTag : fullTag.slice(0, spaceIdx);
      
      const selfClosing = xml[nameEnd - 1] === '/';
      const attrs = parseAttributes(fullTag.slice(name.length));
      
      tokens.push({
        type: selfClosing ? 'SELF_CLOSING_TAG' : 'OPEN_TAG',
        name,
        attributes: attrs
      });
      
      pos = nameEnd + 1;
      continue;
    }
    
    // タグ間のテキストコンテンツ
    const tagStart = xml.indexOf('<', pos);
    const text = xml.slice(pos, tagStart === -1 ? xml.length : tagStart);
    if (text.trim()) {
      tokens.push({ type: 'TEXT', value: text });
    }
    pos = tagStart === -1 ? xml.length : tagStart;
  }
  
  return tokens;
}
```

このレクサーは、一般的なノートPC環境で5KB程度のSVGを0.3ms未満で処理します。開発中に `performance.now()` で繰り返し計測した値です。ネットワーク越しではないため、マイクロベンチマークも素直に取れます。

トークン化を終えると、パーサーがASTを組み立てます。各ノードには型付き属性、子ノード、元ファイル内の位置情報（エラー箇所の特定に利用）などのメタデータを持たせています。

```javascript
// 簡略化されたASTノード構造
{
  type: 'element',
  tagName: 'path',
  attributes: {
    d: { type: 'path_data', value: 'M 10 10 L 20 20 ...' },
    fill: { type: 'color', value: '#ff0000' },
    stroke: { type: 'color', value: '#000000' },
    'stroke-width': { type: 'number', value: 2, unit: 'px' }
  },
  children: [],
  sourceLocation: { line: 247, column: 4, length: 156 },
  computedBBox: null  // オンデマンド計算
}
```

ブラウザ標準の `DOMParser` ではなく独自ASTを採用した理由は3つあります。

1. エラー位置の特定。`DOMParser` は不正なXMLに対しても自動で修復を試みるため、意図しない結果になる場合があります。自前のパーサーなら、どの行・列で問題が起きたかを正確に報告できます。

2. 元フォーマットの保持。`DOMParser` はXMLを正規化し、属性順の並べ替えや空白の削除、エンティティの展開を行います。元の書式をなるべく維持したいエディタでは扱いづらいため、AST側で元の構造情報を保持しています。

3. 属性の型付け。DOM属性はすべて文字列ですが、AST上では `stroke-width` は単位付き数値、`fill` は解析済みの色表現（hex、rgb、hsl、名前付き色）、`d` はパスコマンドの配列として扱えます。これによりバリデーションや編集処理が組み立てやすくなります。

![SVGDOのコードとAST分割表示](/content/images/articles/pictkit-ast-code-split.png)
*分割ビューの例。左側が構文ハイライト付きのSVGソースコード、右側が解析されたASTのツリー構造です。*

### 3.2 プロパティパネル：対象要素だけの局所更新

SVG上の要素がクリックされると、どのASTノードに対応するかをヒットテストで特定します。各要素のバウンディングボックスを空間インデックス（viewBoxを分割するシンプルなR-tree）に登録して高速化しています。

選択されたノードの編集可能プロパティをAppearanceパネルに表示し、変更時には次のように反映します。

```javascript
function updateNodeProperty(astNode, property, newValue) {
  // 1. プロパティタイプに対して新しい値を検証
  const validator = PROPERTY_VALIDATORS[property];
  if (validator && !validator(newValue)) {
    throw new Error(`${property} の無効な値: ${newValue}`);
  }
  
  // 2. ASTを更新（真実の源泉）
  astNode.attributes[property].value = newValue;
  
  // 3. 影響を受けるDOM要素のみを変更——他はそのまま
  const domElement = astNode._domRef;
  domElement.setAttribute(property, newValue);
  
  // 4. ブラウザが残りを処理：影響ピクセルのみGPU再描画
  
  // 5. Undo履歴にプッシュ
  undoManager.push({
    undo: () => updateNodeProperty(astNode, property, oldValue),
    redo: () => updateNodeProperty(astNode, property, newValue)
  });
}
```

重要なのはステップ3の `domElement.setAttribute(property, newValue)` です。DOMツリーを作り直す必要はなく、ページ全体のレイアウト計算やリフローも起きません。レンダリングエンジンは変更された描画属性だけを検知して局所的な再描画を行います。色の変更程度であれば、対象ピクセルの更新だけで完了します。

そのため、不透明度のスライダーを0から1まで動かしても、途切れずに変化を追えます。値をサーバーへ送って200ms待ち、再生成されたビットマップを受け取って表示する方式とは操作感が大きく異なります。

![SVGDOのプロパティ操作パネル](/content/images/articles/pictkit-node-property-manipulation.png)
*Appearanceパネルでの操作画面。スライダーやカラーピッカー、トグルの変更はメインスレッドで処理され、16ms未満でGPU描画に反映されます。*

### 3.3 アフィン変換：行列演算をブラウザ内で完結させる

「90°回転」のような操作を実行するたびにファイルをサーバーへ送り、ImageMagickやlibrsvgで全座標を再計算させるエディタも少なくありません。しかし、2Dアフィン変換は3×3行列で表せる計算です。

```
| a  c  e |
| b  d  f |
| 0  0  1 |
```

各成分の意味は次のとおりです。
- `a`、`d` はX・Y方向の拡大縮小
- `b`、`c` はスキュー（せん断）
- `e`、`f` はX・Y方向の平行移動

たとえば `transform="matrix(1.04, 0, 0, 1.04, 0.02, 45.20)"` は、104%の均一スケール、スキューなし、X方向に0.02px、Y方向に45.20pxの平行移動を意味します。

中心点 (cx, cy) を基準に点 (x, y) を角度 θ だけ回転させる計算は次のようになります。

```javascript
function rotatePoint(x, y, cx, cy, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  
  // 原点に移動、回転、元に戻す
  const dx = x - cx;
  const dy = y - cy;
  
  return {
    x: dx * cos - dy * sin + cx,
    y: dx * sin + dy * cos + cy
  };
}
```

SVGDOでは多数の座標を毎回個別に回転させるのではなく、要素の変換行列へ新しい変換を合成します。既存の変換 `T1` に回転 `R` を適用する場合、結果は `R × T1`（3×3行列の乗算）になります。

```javascript
function composeMatrices(a, b) {
  // aとbはフラット配列として保存された3x3行列 [a,c,e, b,d,f, 0,0,1]
  return [
    a[0]*b[0] + a[1]*b[3] + a[2]*b[6],  // a
    a[0]*b[1] + a[1]*b[4] + a[2]*b[7],  // c  
    a[0]*b[2] + a[1]*b[5] + a[2]*b[8],  // e
    a[3]*b[0] + a[4]*b[3] + a[5]*b[6],  // b
    a[3]*b[1] + a[4]*b[4] + a[5]*b[7],  // d
    a[3]*b[2] + a[4]*b[5] + a[5]*b[8],  // f
    0, 0, 1
  ];
}
```

必要なのはわずかな浮動小数点演算だけです。サーバーに送信して同じ計算を実行し、結果を受け取る理由はありません。

自由変形や遠近変換のような非アフィン変換については、各パスのベジェ制御点へ直接変換を適用し、`d` 属性を再構築します。計算量は増えますが、数千ノード規模のSVGであればブラウザ上で問題なく処理できます。

### 3.4 ラスター書き出し：CanvasとGPUによるローカル変換

PNGやWebPへの書き出しでは、従来のエディタはサーバー上でHeadless Chrome（200-500MBのメモリを消費）やImageMagick/librsvgを起動してラスタライズし、エンコード結果をストリーミングで返送します。

SVGDOでは以下の流れでローカルに完結させています。

```javascript
async function exportToPNG(svgElement, scale = 2) {
  // 1. SVGをData URIにシリアライズ
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  
  // 2. Imageを作成してSVGを読み込む
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  
  // 3. 目標倍率でcanvasに描画
  const canvas = document.createElement('canvas');
  const bbox = svgElement.getBBox();
  canvas.width = bbox.width * scale;
  canvas.height = bbox.height * scale;
  
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  
  // 4. GPUはすでにdrawImage()でラスタライズを完了している。
  //    あとはバイトを抽出するだけ：
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  
  // 5. クリーンアップ
  URL.revokeObjectURL(url);
  
  return blob;
}
```

この実装のポイントは4点です。

1. `ctx.drawImage()` がGPUパイプラインを利用すること。SVGを2D canvasへ描画する際、ブラウザはWebページ描画と同じハードウェアアクセラレーション経路（ChromeならSkiaとGPU）を使います。1000×1000のSVGを2倍スケールでラスタライズしても10ms未満で終わります。

2. `canvas.toBlob()` が非同期APIであること。PNG圧縮を別スレッドに逃がせるため、UIの応答性を保ちやすくなります。

3. フォーマットや品質の切り替えが容易なこと。`canvas.toBlob()` の引数でMIMEタイプと品質を指定するだけで、輪郭を保ちたい画像にはPNG、写真用途にはWebP、互換性重視ならJPEGとローカルで切り替えられます。

4. ダウンロード処理がシンプルなこと。`<a>` 要素を生成して `href = URL.createObjectURL(blob)` と `download = 'my-file.png'` を設定し、`click()` を呼んでからURLを解放します。ファイルがストレージへ保存されるまで、データが外部へ出ることはありません。

![ローカルGPU書き出しのイメージ](/content/images/mind-blown.gif)
*2x/3x/4x解像度へのラスタライズも、HTTPリクエストが最寄りのサーバーに届く前にローカルGPU上で完了します。*

---

## 4. 実測ベンチマーク

実際の環境で計測した数値を示します。

比較環境は、M1 MacBook Pro（16GB RAM）、Chrome 125、600Mbps対称光回線、AWS us-east-1サーバー（同一大陸、良好なネットワーク条件）です。テスト用SVGには4.7KBのアイコン（`<path>` 要素14個、`<g>` のネスト3層、線形グラデーション1つ）を使用しました。

### テスト1：ファイルオープン時間

| 指標 | 従来のクラウドエディタ | SVGDO |
|:---|:---|:---|
| TTFB（最初のバイトまで） | 0ms（ファイルはすでにローカル） | 0ms（ファイルはすでにローカル） |
| ネットワーク遅延 | 800ms - 2.5s（サーバー負荷に依存） | **0ms**（ネットワークなし、サーバーなし） |
| 解析時間 | バックエンド依存 + レスポンスシリアライズ | 0.3ms（自前パーサー）+ 2ms（DOMマウント） |
| **インタラクティブまでの合計** | **3-5秒** | **< 50ms** |

10%や50%の短縮ではなく、60-100倍の差が出ます。体感としても、読み込み待ちを意識するかどうかの境目になります。

### テスト2：編集遅延（塗り色変更）

カラーピッカーを離してから画面に結果が反映されるまでの時間です。

| 工程 | クラウドエディタ | SVGDO |
|:---|:---|:---|
| ネットワークRTT | 80-150ms | 0ms |
| サーバー処理 | 50-200ms | 0ms |
| DOM更新 | レスポンス形式に依存 | **< 1ms**（`setAttribute`） |
| GPU再描画 | 8-16ms（データ受信後） | **< 16ms**（即時） |
| **体感合計** | **200-500ms** | **瞬間（< 16ms）** |

200-500msは短いように見えても、人間が操作を即時反応と認識する100msの目安を超えています。SVGDOではネイティブアプリに近い応答速度で編集できます。

### テスト3：2倍PNGエクスポート（出力約240KB）

| ステップ | クラウドエディタ | SVGDO |
|:---|:---|:---|
| SVGアップロード | すでにサーバー上 | 不要 |
| レンダリング | 1-3s（Headless Chromeまたはlibrsvg） | **8ms**（GPU経由canvas） |
| PNG圧縮 | 50-200ms | **15ms**（`canvas.toBlob`） |
| ダウンロード | 500ms - 2s（HTTPストリーミング） | **< 1ms**（ローカルblob URL作成） |
| **合計** | **2-5秒** | **< 30ms** |

### インフラコストの比較

アーキテクチャを選定する上で、運用コストの差も無視できません。

| 項目 | クラウドエディタ（月間1万ユーザー） | SVGDO（無制限ユーザー） |
|:---|:---|:---|
| アプリケーションサーバー | $200-600/月 | **$0** |
| ロードバランサー | $30-80/月 | **$0** |
| 一時ストレージ | $50-200/月 | **$0** |
| 出力帯域幅 | $100-500/月 | **$0（初期HTML/JSのみ）** |
| ユーザーあたり限界費用 | 高い | **完全にゼロ** |

フロントエンド完結型は応答速度やプライバシー面だけでなく、スケーリングコストの面でも優位です。新規ユーザーが増えるたびに本人のCPU、GPU、RAMが使われるため、インフラ費用が比例して膨らむことがありません。

---

## 5. トレードオフと制約

もちろん、100%フロントエンド完結型にも制約はあります。良い点だけを切り取って語るのは正確ではないため、SVGDOで直面している課題も整理しておきます。

### 制約1：初期バンドルサイズ

SVGパーサー、行列変換エンジン、Undo履歴管理、ヒットテスト機構などをすべてクライアントに載せると、処理を外出しするエディタよりJavaScriptバンドルは大きくなります。ユーザーが実際にファイルを開くまでパーサーを読み込まないよう、tree-shakingやコード分割を行っていますが、初期ダウンロード量は増えがちです。

対応方針：キャッシュが効く200-300KBのバンドルを一度読み込む方が、毎操作でサーバー通信を要する100KBのクライアントより実用上は有利だと考えています。2回目以降の操作では、待ち時間の差がそのまま効いてきます。

### 制約2：ブラウザサンドボックスの上限

50MBのSVGをメインスレッドでそのまま処理するとUIが固まります。大容量ファイルではWeb Workerへ解析を逃がし、描画もチャンク分割していますが、ブラウザ上で快適に扱えるのは20MBあたりが現実的なラインです。

対応方針：アイコンやイラスト、Webグラフィックなど、ユースケースの99.7%を占めるSVGは1KBから2MBの範囲に収まります。地籍マップのような超大規模ベクターデータにはタイルレンダリングを備えた専用ツールが適しており、SVGDOはそこを対象範囲に含めていません。

### 制約3：ブラウザ間の描画差

Firefox、Chrome、Safariの間には、フォントのアンチエイリアシングや色空間の扱い、`getBBox()` の返り値などに細かな差異があります。そのため、ブラウザごとの挙動差を吸収する正規化レイヤーが必要でした。

対応方針：Playwrightを使ったビジュアルリグレッションテストで各ブラウザのスクリーンショットを比較し、差分を検知しています。手間はかかりますが、リモートサーバー上のレンダリング環境と突き合わせてデバッグするよりは保守しやすい構成です。

---

## 6. まとめ

ギガバイト規模のデータ処理、機械学習の学習処理、数百人規模のリアルタイム共同編集など、サーバーが不可欠な領域は数多くあります。すべての計算をローカルで行うべきだとは考えていません。

ただ、SVGのようなテキストベースのベクターデータを単体で編集する用途にまで、サーバー経由の処理を持ち込む必然性はほとんどありません。

SVGDOを通じて示したかったのは、次のような設計の選択肢です。

- データがある場所でコードを実行する。
- プライバシー保護を規約ではなくシステム構造で担保する。
- 応答性能をサーバーのレスポンス時間ではなくフレーム予算で測る。
- ユーザーが増えるほど計算資源が分散され、インフラ費用が抑えられる。
- ブラウザ上でもネイティブアプリに近い操作感を実現する。

使うツールがSVGDOである必要はありませんが、次にWebツールの構成を設計するときには、「この処理はユーザーのブラウザだけで完結できないか？」と一度立ち止まって検討してみる価値はあるはずです。

---

*SVGDOの詳細は [SVGDO](https://svgdo.com) で公開しています。改善点や設計への意見があれば、ぜひフィードバックをお寄せください。*
