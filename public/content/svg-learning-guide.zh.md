# SVG 核心语法与实战指南：从基础图形、Path 路径到原生动画

做前端开发或 UI 工程的人，大多对 SVG（Scalable Vector Graphics，可缩放矢量图形）有种复杂的心情。

平时用起来确实顺手：不管在什么倍率的屏幕上都清晰锐利，文件体积轻巧，还能直接通过 CSS 控制样式、用 JavaScript 绑定交互。可一旦在编辑器里点开设计软件导出的源码，满屏密密麻麻的 `<path d="M... C... Z">` 往往让人无从下手，想手动改个圆角或对齐偏移都得猜半天。

<div align="center">
  <img src="/content/images/angry-typing.gif" alt="面对复杂 SVG Path 代码时的常见困扰" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

其实把外层的坐标缩略语法拆开看，SVG 的结构非常规整。下面我结合可直接运行的 DOM 代码和浏览器实时渲染结果，把日常开发最常打交道的图形图元、路径指令、坐标系统、滤镜以及原生动画逐一梳理清楚。

## 一、SVG 的本质：为什么不直接用 PNG？

从文件格式上看，SVG 是一份标准的 **XML 文档**。它和 HTML 一样属于纯文本，可以直接在代码编辑器里读写，通过嵌套标签与属性来声明图形结构。

之所以在图标、插画和数据可视化场景优先选 SVG 而非 PNG，核心差异在于记录图形的方式：
- **PNG 属于位图（像素图）**：文件保存的是固定网格上的像素色值。一旦显示尺寸超过原始分辨率，像素格就会放大成肉眼可见的锯齿。
- **SVG 属于矢量图**：文件保存的是几何描述，例如“在坐标 `(10, 10)` 处绘制一个半径为 `5` 的圆”。无论页面缩放多少倍，浏览器都会按当前视口实时重新计算几何边缘并光栅化，线条始终保持清晰。

### 1.1 第一个空白 SVG 画布

先从最基础的根标签开始，在页面中声明一块 `200 × 200` 的画布：

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!-- 我们会在这里画画 -->
</svg>
```

浏览器实际渲染效果：

<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;"></svg>

此时画布里还没有任何图形节点，但它已经建立起了独立的二维坐标空间，后续所有图形都在这个容器内定位。

---

## 二、基础几何图形

SVG 内置了一组语义化的基础图元标签，常见几何形状无需手算复杂路径就能直接声明。

### 2.1 矩形 `<rect>`

`<rect>` 用于绘制直角矩形或圆角矩形，常用属性如下：
- `x`、`y`：矩形左上角坐标（SVG 坐标系原点 `(0, 0)` 位于画布左上角，向右为 X 轴正方向，向下为 Y 轴正方向）
- `width`、`height`：矩形的宽与高
- `fill`：内部填充色
- `rx`、`ry`：水平与垂直方向的圆角半径（只写 `rx` 时，浏览器默认令 `ry` 与其相等）

```html
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>
```

浏览器实际渲染效果：

<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>

只用一行标签就生成了带圆角的橙色矩形，而且它是真实的 DOM 节点，可以直接绑定点击事件或用开发者工具审查。

### 2.2 圆形 `<circle>`

`<circle>` 通过圆心和半径确定位置与尺寸：
- `cx`、`cy`：圆心坐标（Center X、Center Y）
- `r`：圆的半径（Radius）

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>
```

*这里顺带加上了 `stroke`（描边颜色）和 `stroke-width`（描边宽度）。需要注意，SVG 的描边默认以路径轮廓为中心向内外各扩展一半宽度。*

浏览器实际渲染效果：

<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>

第一次不借助设计软件、纯靠几组坐标属性写出标准几何图形时，很容易体会到声明式绘图的直观感。

<div align="center">
  <img src="/content/images/spongebob-rainbow.gif" alt="手写 SVG 基础图形渲染示意" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

### 2.3 椭圆 `<ellipse>`、线条 `<line>` 与多边形 `<polygon>`

其余几个常用基础图元的属性逻辑也很一致：
- `<ellipse>`：与 `<circle>` 类似，区别是把单一半径拆成了水平半径 `rx` 和垂直半径 `ry`。
- `<line>`：连接起点 `(x1, y1)` 与终点 `(x2, y2)` 的直线段（直线没有内部面积，必须指定 `stroke` 才能显示）。
- `<polygon>`：接收一串顶点坐标 `points="x,y x,y x,y"`，依次连线并自动将最后一个点与起点闭合。

把这三种图元放到同一块画布里对比一下：

```html
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px;">
  <!-- 椭圆 -->
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  
  <!-- 线条 -->
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  
  <!-- 多边形 (画个三角形) -->
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>
```

浏览器实际渲染效果：

<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>

以上这几种基础形状足以覆盖日常开发中约 80% 的简单几何需求。不过在实际项目里，只要打开 Figma 或 Illustrator 导出的图标源码，出现频率最高的往往是更通用的 `<path>`。

---

## 三、读懂 `<path>` 路径指令

设计工具导出复杂图标时，为了统一布尔运算和节点编辑结果，通常会把图形转换成 `<path>`。`<path>` 可以表达任意直线、折线、弧线与曲线组合，核心全在 `d` 属性（即 path data）中。

`d` 属性里看似杂乱的字母与数字，本质上是一组顺序执行的画笔指令。阅读时先抓住一条大小写区分规则：
- **大写字母**：使用**绝对坐标**，数值相对于当前坐标系原点 `(0, 0)` 计算。
- **小写字母**：使用**相对坐标**，数值相对于画笔上一个停留点的偏移量计算。

### 3.1 移动（M/m）与直线（L/l/H/V/Z）

直线类路径由以下四个基础命令构成：
- `M x y`（Move to）：抬起画笔移动到 `(x, y)`，只改变起点，不绘制线条。
- `L x y`（Line to）：从当前点向 `(x, y)` 画一条直线。
- `H x` / `V y`（Horizontal / Vertical line to）：沿水平方向画线到 `x`，或沿垂直方向画线到 `y`。
- `Z` / `z`（Close path）：从当前点拉一条直线回到本段子路径的起点，闭合轮廓（闭合命令无坐标参数，大小写效果相同）。

用这几个指令手写一个带屋檐的“房子”图标：

```html
<svg width="200" height="200" style="background: #282c34; border-radius: 12px;">
  <!--
    1. M 100 30 -> 移动到顶点
    2. L 170 100 -> 画线到右边屋檐
    3. L 150 100 -> 退回一点到右墙角
    4. L 150 170 -> 往下画右墙壁
    5. L 50 170 -> 往左画地板
    6. L 50 100 -> 往上画左墙壁
    7. L 30 100 -> 往外挑出左屋檐
    8. Z -> 闭合连回顶点
  -->
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>
```

浏览器实际渲染效果：

<svg width="200" height="200" style="background: #282c34; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>

顺着注释里的 8 个坐标点走一遍，就能看清 `<path>` 其实就是按顺序落点连线，配合 `stroke-linejoin="round"` 还能让折角自动变圆润。

### 3.2 贝塞尔曲线（C/Q）与圆弧（A）

绘制平滑曲线时，`<path>` 主要依赖贝塞尔曲线和椭圆弧命令：
- `C x1 y1, x2 y2, x y`（三次贝塞尔曲线）：分别指定起点控制点 `(x1, y1)`、终点控制点 `(x2, y2)` 和曲线终点 `(x, y)`，灵活性最高，设计软件导出的曲线绝大多数都是 `C`。
- `Q x1 y1, x y`（二次贝塞尔曲线）：共用一个控制点 `(x1, y1)` 牵引起点到终点 `(x, y)` 的弯曲方向，适合对称或单向弧度。
- `A rx ry x-axis-rotation large-arc-flag sweep-flag x y`（椭圆圆弧）：依次包含水平/垂直半径、旋转角、大弧标志位、顺逆时针标志位以及终点共 7 个参数，手写成本较高，通常借助可视化编辑器调整。

下面用两段对称的 `Q`（二次贝塞尔曲线）拼出一片叶子：

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!--
    M 50 150: 起点在左下
    Q 50 50, 150 50: 控制点在左上 (50,50)，终点在右上 (150,50)
    Q 150 150, 50 150: 控制点在右下 (150,150)，终点回起点 (50,150)
  -->
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>
```

浏览器实际渲染效果：

<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>

### 3.3 实战：组合绘制 SVGDO 图标

把前面讲过的三次贝塞尔路径、基础几何图元与 `transform` 几何变换结合起来，我们可以直接用二十来行代码拼出 SVGDO 站点的矢量 Logo（一条带锚点与控制柄的钢笔曲线，加上倾斜的光标箭头）：

```html
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 主连接线 (贝塞尔曲线) -->
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  
  <!-- 橙色中心模块 -->
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  
  <!-- 两端的蓝色节点 -->
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  
  <!-- 鼠标指针图标 (组合与旋转) -->
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>
```

浏览器实际渲染效果：

<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>

再复杂的矢量插画拆到底，也都是这类基础图元、`<path>` 路径和坐标变换的组合。

<div align="center">
  <img src="/content/images/mind-blown.gif" alt="通过 Path 与分组变换组合复杂矢量图标" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

---

## 四、理解 SVG 坐标系与 `viewBox`

不少人在项目里粘贴第三方 SVG 图标时都踩过类似的坑：改了 `width` 和 `height`，结果图形只露出左上角一小块，或者缩在角落里留出大片空白，甚至直接消失在视野外。问题几乎都出在没有区分**视口尺寸**与 `viewBox` **用户坐标系**。

### 4.1 `width` / `height` 与 `viewBox` 的映射关系

最外层 `<svg>` 标签上通常同时存在这两组参数：
- `width` 和 `height`：决定 SVG 元素在网页布局中占据的**实际渲染尺寸（视口 Viewport）**，好比墙上窗户的物理宽高。
- `viewBox="min-x min-y width height"`：定义 SVG 内部绘图所用的**逻辑坐标范围（用户坐标系）**，规定从内部坐标 `(min-x, min-y)` 开始、截取多宽多高的一块区域，等比缩放并铺满外层视口。

看一个具体的映射例子：

```html
<!-- 物理空间是 200x200，但内部坐标系被映射到了 0 到 100 -->
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 在这个内部坐标系中，画一个长宽 50 的矩形 -->
  <!-- 因为内部最大坐标是 100，所以这个矩形会占据物理窗口的一半！ -->
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>
```

浏览器实际渲染效果：

<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>

代码里 `<rect>` 的 `width` 写的是 `50`（不带单位时即内部逻辑单位），由于外层 `200 × 200` 像素的视口对应 `0 0 100 100` 的 `viewBox`，`1` 个内部单位换算为 `2px`，因此矩形最终在屏幕上渲染为 `100 × 100` 像素。组件库里的响应式图标只要保留完整的 `viewBox`，外层无论用 CSS 改成 `16px` 还是 `64px`，内部图形都会自动按比例伸缩。

---

## 五、结构复用：`<g>`、`<defs>` 与 `<use>`

写前端页面时我们会把重复的 UI 封装成组件，SVG 内部也提供了原生的分组与节点复用机制，避免在文档里成段复制相同的 `<path>`。

### 5.1 `<g>` 分组标签

`<g>`（Group）用于将多个图形归为一个逻辑组。除了让层级结构清晰，写在 `<g>` 上的 `fill`、`stroke`、`opacity` 和 `transform` 等属性都会由组内所有子元素继承。前面 3.3 节绘制 Logo 右下角的指针时，就是利用 `<g>` 一次性完成了平移、放大和旋转。

### 5.2 `<defs>` 与 `<use>` 模板复用

`<defs>`（Definitions）专门用来存放可复用的图形模板、渐变或滤镜。写在 `<defs>` 内部的节点不会直接绘制到画布上；需要显示时，通过 `<use href="#id" />` 引用对应的 `id` 即可实例化，并且每个实例都可以单独指定坐标偏移与变换。

绘制网格背景、星空点缀或图表重复标记时，这种写法非常省代码：

```html
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 定义一个星星组件 -->
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>

  <!-- 疯狂召唤星星，并且放置在不同的位置 -->
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>
```

浏览器实际渲染效果：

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

把重复几何体收进 `<defs>` 后，SVG 文件体积能大幅缩减，浏览器通过 Shadow DOM 共享几何定义也能减轻解析开销。这也是前端早期广泛使用的 SVG Sprite 图标方案的底层机制。

---

## 六、SVG 文本排版：`<text>` 与 `<textPath>`

除了几何图形，SVG 也原生支持真实文本节点。与转曲成 `<path>` 的轮廓字或 Canvas 绘制的像素字不同，`<text>` 渲染出来的文字依然保留文本语义：搜索引擎可以正常抓取索引，用户也能直接用鼠标选中复制，同时还能应用矢量描边、渐变填充和曲线排版。

### 6.1 基础文本与基线对齐

使用 `<text>` 时有一处细节容易忽略：`y` 属性对应的位置是字体的**基线（baseline）**，而非文字盒子的顶部；水平居中对齐则通过 `text-anchor="middle"` 控制（与 CSS 的 `text-align: center` 作用相近）：

```html
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 注意：文本的 y 坐标是文字的基线(baseline) -->
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>
```

浏览器实际渲染效果：

<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>

### 6.2 沿路径排布文本（`<textPath>`）

如果要在纯 HTML + CSS 里让一行文字贴合任意曲线排布，通常得把每个字符拆成独立标签逐个计算旋转角；而在 SVG 中，只要在 `<text>` 内嵌套 `<textPath>` 并指向一条 `<path>` 的 `id`，浏览器就会自动计算每个字形的切线角度：

```html
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 定义一条曲线路径，并给它一个 ID -->
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  
  <!-- 把曲线画出来，方便你看到路径 -->
  <use href="#curve" />
  
  <!-- 让文字沿着曲线排布 -->
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      跟着曲线起伏的性感文字
    </textPath>
  </text>
</svg>
```

浏览器实际渲染效果：

<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  <use href="#curve" />
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      跟着曲线起伏的性感文字
    </textPath>
  </text>
</svg>

徽章印章环绕字、地图河流标注以及动态弧形标题，基本都是基于 `<textPath>` 实现的。

---

## 七、渐变与滤镜：`<linearGradient>` 与 `<filter>`

单靠纯色填充很难做出丰富的层次感。现代界面常见的对角渐变、柔和弥散阴影和外发光效果，都可以通过 SVG 的渐变与滤镜基元在矢量层直接合成。

### 7.1 线性渐变 `<linearGradient>`

渐变与复用模板一样声明在 `<defs>` 中，内部用 `<stop>` 指定色标位置（`offset`）和颜色（`stop-color`），之后在目标图形的 `fill` 或 `stroke` 属性上通过 `url(#id)` 引用：

```html
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  
  <!-- 将渐变应用到圆角矩形的 fill 属性上 -->
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>
```

浏览器实际渲染效果：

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

### 7.2 高斯模糊与霓虹发光滤镜 `<filter>`

SVG 的 `<filter>` 支持管线式图像合成：可以把原图（`SourceGraphic`）送入多个滤镜基元分别处理，再把中间结果叠合输出。

下面的例子用两层不同半径的 `<feGaussianBlur>`（`stdDeviation` 分别为 `5` 和 `15`）生成内外两圈光晕，再通过 `<feMerge>` 将两层光晕垫在清晰原图下方，合成自然的霓虹灯发光质感：

```html
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- 定义发光滤镜 -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <!-- 对图形进行高斯模糊 -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      
      <!-- 把原图和模糊结果合并在一起 -->
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- 画一个发光的文本 -->
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>
```

浏览器实际渲染效果：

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

注意 `<filter>` 上设置的 `x="-50%" y="-50%" width="200%" height="200%"`：SVG 滤镜默认的裁剪区域比原图形略大一点（`-10%` 到 `120%`），如果模糊半径较大却不扩大滤镜边界，外圈光晕边缘就会出现生硬的直线裁切痕。

---

## 八、SVG 原生 SMIL 动画

平时给内联 SVG 做动效，很多人的第一反应是写 CSS `@keyframes`。但如果 SVG 需要作为独立资源嵌入（或者希望动效直接封装在 SVG 文件内部），SVG 原生支持的 SMIL（Synchronized Multimedia Integration Language）动画标签非常实用。

### 8.1 基础变换与交互动画（`<animateTransform>` 与 `<set>`）

下面画一个持续自转的太阳图标，并且在鼠标移入中心圆盘时切换填充色。整个过程直接通过 `<animateTransform>` 和 `<set>` 标签声明，零外部 CSS 与 JS 代码：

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

浏览器实际渲染效果（可将鼠标悬停在太阳中心查看变色）：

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

注意 `rotate` 参数里的 `0 100 100` 和 `360 100 100`：后两个数字显式指定了绕画布中心 `(100, 100)` 旋转；如果省略旋转中心，SVG 默认会绕左上角原点 `(0, 0)` 公转。

### 8.2 路径描边动画（`stroke-dasharray` 与 `stroke-dashoffset`）

落地页里常见的“线条一笔一画勾勒出来”的动效，底层其实只用到了两个描边属性：
- `stroke-dasharray`：定义虚线的“实线长度”与“空白间隔”。当把这个值设得大于等于整条路径的总长度（例如 `600`）时，路径就变成了一段足以覆盖全长的实线，紧跟一段同样长的空白。
- `stroke-dashoffset`：控制虚线起点的偏移量。初始把偏移量也设为 `600`，空白段正好盖住整条路径；随着动画把偏移量推进到 `0`，实线段便从头到尾逐步显露出来。

```html
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 一条性感的正弦曲线 -->
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>
```

浏览器实际渲染效果：

<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>

在真实工程里，如果事先不知道复杂 `<path>` 的精确周长，可以在 JS 中调用 `pathElement.getTotalLength()` 读取实际长度，或者直接在路径上设置 `pathLength="1"` 将总长归一化再做偏移。

### 8.3 沿轨迹运动动画 `<animateMotion>`

想让某个节点沿着不规则曲线往复运动（比如拓扑图上的数据流光点、物流轨迹指示器），如果纯靠 JS 逐帧插值计算曲线坐标会相当繁琐。放到 SVG 里，只需用 `<animateMotion>` 搭配 `<mpath>` 绑定目标路径即可：

```html
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- 画出运动轨迹作为参考 -->
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  
  <!-- 这个圆点将沿着轨迹运动 -->
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>
```

浏览器实际渲染效果：

<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>

---

## 九、写在最后

从空白画布、基础图元到 `<path>` 贝塞尔曲线，再到 `viewBox` 坐标映射、`<defs>` 节点复用、滤镜管线与原生 SMIL 动画，把这一套核心机制串起来之后，再打开设计工具导出的 SVG 源码，基本一眼就能看明白每一段标签各自负责什么。

很多日常项目里的轻量图标动效、流程图连线或矢量图形编辑需求，并不一定要引入几十上百 KB 的第三方图形库。依靠浏览器原生的 SVG DOM API 与基础坐标变换，就能写出足够轻量、好维护的矢量交互界面，这也是我们构建 SVGDO 在线编辑器时的底层思路。不妨挑一个手头项目里的图标，试着直接改改它的源码和路径参数，很快就能摸清其中的门道。

<div align="center">
  <img src="/content/images/cat-typing.gif" alt="使用原生 SVG 编写矢量图形与交互动画" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>
