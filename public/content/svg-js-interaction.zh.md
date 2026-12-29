# SVG + JavaScript 交互实战：实现矢量图形的点击、拖拽与高亮

接到机房拓扑图、剧院选座系统或轻量在线海报编辑器这类交互图形需求时，很多前端开发者的第一反应是直接上 Canvas，或者引入 Fabric.js、Konva 这类图形库。

其实如果核心诉求只是图形元素的点击选中、拖拽移动和状态高亮，原生 SVG 配合原生 JavaScript 就足够了。SVG 本身就是 DOM 的一部分，不需要维护独立的渲染上下文，也不必背负庞大的第三方依赖。

下面结合实际开发经验，拆解一套轻量 SVG 交互层的关键实现细节。

---

## 前提：将 SVG 内联到 DOM

平时我们习惯用 `<img src="logo.svg" />` 引入矢量图。但在这种加载方式下，浏览器会把 SVG 当作一张封闭的位图资源处理，外部脚本无法访问内部节点，也无法给某条路径绑定鼠标事件。

要实现交互，第一步是把 SVG 代码直接内联（Inline）到 HTML 文档中：

```html
<div id="editor">
  <svg viewBox="0 0 800 600">
    <circle cx="100" cy="100" r="50" fill="red" />
    <path d="M..." fill="blue" />
  </svg>
</div>
```

内联进 DOM 树之后，`<circle>` 和 `<path>` 在事件机制上与普通的 `<div>` 或 `<button>` 一致。我们可以直接用 `document.querySelector('circle')` 获取节点，用 `addEventListener` 监听指针事件，或者通过 CSS 控制悬停样式。

---

## 元素标识：为图形节点生成唯一 ID

设计师从 Figma 导出的复杂 SVG 文件往往包含几百条路径。这些节点大多没有 `id`，即便有，也常是 `Rectangle_12_copy` 这类缺乏语义且容易冲突的图层名。

为了让编辑器准确识别用户点击的目标，在将 SVG 挂载到画布容器前，可以先遍历一次 DOM 树，为所有实际参与渲染的图形标签（如 `path`、`rect`、`circle`、`ellipse`、`polygon`、`line`）注入唯一的自定义属性，例如 `data-editor-id`。

![为可视 SVG 节点注入 data-editor-id 属性](/content/images/interaction-code.png)

> **注意：** 遍历时要跳过 `<defs>`、`<clipPath>` 和 `<mask>` 内部的节点。它们属于渲染定义层，并不是画布上可直接拖拽的图形实体。同时要留意 `<g>` 分组标签，许多复合图形的 `transform` 变换直接挂载在分组上，拖拽时通常需要连同整个 `<g>` 一起移动。

---

## 点击选中：事件冒泡与细线热区处理

既然 SVG 元素就是 DOM 节点，绑定点击事件的代码非常直观：

```javascript
element.addEventListener('pointerdown', (e) => {
  console.log('我被选中了！', e.target);
});
```

但在实际落地时，通常需要处理两个问题：

1. **事件冒泡导致选中立即失效**：点击一条 `<path>` 时，事件会依次向父级 `<g>` 和根元素 `<svg>` 冒泡。编辑器通常会在根级 `<svg>` 上监听点击事件，用于“点击空白处取消选中”。如果在图形节点上没有调用 `e.stopPropagation()` 阻止冒泡，事件传到顶层后会立刻触发取消选中逻辑。
2. **细线难以点中**：当路径的 `stroke-width="1"` 时，1 像素宽的线条很难被鼠标精准点中。SVG 中常用的解法是在原路径上方叠加一条完全透明（`stroke="transparent"`）但描边较宽（例如 `stroke-width="20"`）的辅助路径，专门用来扩大鼠标事件的捕获热区。

![通过透明宽描边扩展细线的点击热区](/content/images/svg-interaction.png)

---

## 拖拽实现：用 getScreenCTM() 转换坐标系

标准拖拽无非三步：`pointerdown` 记录起始位置，`pointermove` 计算位移差值（delta），`pointerup` 结束交互。

但在 SVG 里，如果直接把鼠标在屏幕上的像素位移（Screen Coordinate）加到元素的 `x`、`y` 属性上，元素往往会瞬间偏离鼠标位置，甚至飞出可视区域。

原因在于屏幕像素坐标系与 SVG 内部用户坐标系并不等价。SVG 自身带有 `viewBox` 缩放，页面可能经过浏览器缩放，目标元素还可能嵌套在多层带有 `transform: scale(0.5)` 的 `<g>` 分组内。

处理这种坐标映射的标准 API 是 `getScreenCTM()`（Current Transform Matrix，当前变换矩阵）。通过读取元素到屏幕坐标系的变换矩阵，可以把屏幕上的像素位移换算为 SVG 内部坐标系的真实位移：

```javascript
// 获取当前元素的变换矩阵
const ctm = element.getScreenCTM();
// 将屏幕移动量转换为 SVG 坐标系的真实移动量
const svgDx = screenDx / ctm.a;
const svgDy = screenDy / ctm.d;
```

这也是我们在开发 [SVGDO](/zh) 时采用的核心拖拽换算逻辑。只要基于当前变换矩阵做映射，无论画布如何缩放、分组嵌套多少层，拖拽时的图形都能准确跟随鼠标指针。

---

## 选中高亮：独立绘制外层包围盒

用户点中某个图形后，界面需要给出清晰的选中态反馈。

![在图形顶层独立绘制选中包围盒与控制点](/content/images/clean-highlight-demo.png)

直接修改目标元素的 `stroke` 为亮蓝色虽然省事，但会覆盖图形原有的描边样式，取消选中时还得额外维护状态去还原旧值。

更稳妥的做法是在外层独立绘制包围盒（Bounding Box）。选中元素后，调用 `getBoundingClientRect()` 获取其几何边界，再动态生成一个无填充色、仅带亮蓝色描边的 `<rect>` 覆盖在顶层作为选框。顺着这个思路，在选框四角加上四个小圆点，就构成了常见的缩放控制柄。

## 原生方案的工程边界

拆解下来可以看到，点击、拖拽与选中框这三项基础交互，依靠标准 DOM 事件、`getBoundingClientRect()` 和 `getScreenCTM()` 矩阵换算就能闭环。在节点规模适中、无需高频像素级重绘的场景下，直接基于原生 SVG 与 JavaScript 构建交互层，往往比引入重型图形库更轻量，代码也更容易掌控。

---

### 相关延伸阅读

- [SVG 描边动画与路径变形进阶指南](/resources/svg-advanced-animation)
- [SVG 滤镜与视觉特效指南](/resources/svg-filters-and-effects)
