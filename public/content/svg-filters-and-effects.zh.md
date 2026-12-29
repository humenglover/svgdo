# SVG 滤镜实战：用声明式代码实现辉光、粘滞融合与噪点纹理

写 CSS 久了，总会遇到几个让前端犯难的视觉需求：普通阴影模拟不出真实的灯管辉光，两个元素靠近时的液体粘连动画更是无从下手。过去遇到这类设计稿，要么拿 `box-shadow` 勉强凑合，要么让设计师直接导出大体积 GIF，再或者引入 Canvas 写一堆渲染逻辑，结果往往是包体积和帧率两头受罪。

其实浏览器原生就内置了一套现成的图像处理管线：SVG 滤镜（SVG Filters）。

它远不止用来修饰几个矢量图标。从底层机制看，SVG 滤镜相当于在浏览器里提供了一套节点式的图像合成引擎，思路很像图形软件里的滤镜节点编排：你可以把模糊、色彩矩阵、噪点生成和通道混合串联起来，作用于任意 SVG 甚至普通 HTML 元素。整套效果全靠几 KB 的声明式代码描述，不需要请求任何外部图片资源。

下面跳过枯燥的 W3C 规范条文，直接拆解四个在实际项目里最常用的滤镜配方。你可以一边看原理，一边把代码贴进 [SVGDO](/zh/) 在线编辑器里实时调参验证。

---

## 1. 用多层高斯模糊实现真实霓虹辉光

做霓虹灯发光效果时，很多人第一反应是写一行 `box-shadow: 0 0 10px #f00`。但单层阴影渲染出来只是一圈发灰的色晕，缺乏真实光源由近及远的能量衰减层次。

真实物理世界里的辉光，核心亮、外围散，需要用多个不同半径的模糊层叠加模拟。在 SVG 中，配合 `<feGaussianBlur>` 和 `<feMerge>` 就能把这种层次做出来：

![多层高斯模糊叠加的霓虹辉光效果](/content/images/filter-neon.png)

```xml
<filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
  <!-- 创建三种不同强度的模糊层 -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur1" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur2" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur3" />
  
  <!-- 将它们与原图叠加合并 -->
  <feMerge>
    <feMergeNode in="blur3" />
    <feMergeNode in="blur2" />
    <feMergeNode in="blur1" />
    <feMergeNode in="SourceGraphic" />
  </feMerge>
</filter>
```

**注意滤镜裁剪区域：** `<filter>` 标签上的 `x="-50%"`、`y="-50%"`、`width="200%"` 和 `height="200%"` 很容易漏掉。如果不显式扩大作用区域，浏览器默认只按原图形外扩 10% 的边界框裁剪滤镜，大半径的光晕四边会被齐刷刷截断。初次写 SVG 滤镜时，十有八九会踩这个坑。把这段代码放到 SVGDO 编辑器里，试着删掉这几个属性对比一下预览画面，一眼就能看清裁剪边界在哪里。

---

## 2. 利用 Alpha 通道阈值实现粘滞融合（Gooey）

早年交互设计里很流行一种 Gooey 粘滞效果，比如两个水滴靠近时边缘会自动吸附、拉丝融合。单靠常规 CSS 属性几乎做不出这种边缘拓扑变化，但用 SVG 滤镜只需十几行代码。

![基于高斯模糊与色彩矩阵的粘滞融合效果](/content/images/filter-gooey.png)

实现思路很巧妙：先用 `feGaussianBlur` 把图形边缘大幅模糊，让两个靠近的图形在半透明区域产生交叠；接着用 `feColorMatrix` 拉高透明度通道（Alpha channel）的对比度，把原本平缓过渡的半透明区域直接截断成实色边界。

```xml
<filter id="gooey">
  <!-- 第一步：强力模糊 -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
  <!-- 第二步：暴力提纯 Alpha 通道 -->
  <feColorMatrix in="blur" mode="matrix" values="
    1 0 0 0 0  
    0 1 0 0 0  
    0 0 1 0 0  
    0 0 0 20 -9" result="gooey" />
  <!-- 第三步：把原图盖回上面，保持颜色清晰 -->
  <feBlend in="SourceGraphic" in2="gooey" operator="atop" />
</filter>
```

矩阵最后一行末尾的 `20 -9`，意思是把每个像素的 Alpha 值乘以 20，再减去 9。这样一来，原先透明度低于 0.45 的边缘像素直接归零，高于 0.5 的交叠区域迅速饱和为不透明，原本发虚的模糊交界处就收紧成了平滑的液体张力曲线。最后再用 `<feBlend>` 的 `operator="atop"` 把清晰的原图叠回上方，避免内部文字或细节跟着变糊。

---

## 3. 用噪点与置换贴图做故障风（Glitch）撕裂

做赛博朋克（Cyberpunk）风格的 Glitch 故障错位特效，如果上 Canvas 写 WebGL 着色器未免杀鸡用牛刀，拿多层 CSS `clip-path` 手动切片又太繁琐。

SVG 滤镜里有一对专门处理空间形变的原语组合：先用 `<feTurbulence>` 生成高频条纹噪点信号，再交给 `<feDisplacementMap>`（置换贴图）按噪点的色值偏移原图像素，直接把画面“错位撕开”。

![基于噪点与置换贴图的故障风撕裂效果](/content/images/filter-glitch.png)

```xml
<filter id="glitch">
  <!-- 生成频率极高的条纹噪点 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.05 0.95" numOctaves="1" result="noise" />
  <!-- 把噪点压得更死一些 -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -1" result="band" />
  <!-- 最核心的一步：用噪点去水平撕扯原图 -->
  <feDisplacementMap in="SourceGraphic" in2="band" scale="30" xChannelSelector="R" yChannelSelector="G" />
</filter>
```

这里 `baseFrequency="0.05 0.95"` 分别控制水平和垂直方向的噪声频率，x 轴低频、y 轴高频，生成的正好是横向扫描线式的条纹。在 SVGDO 里改动 `scale="30"` 的数值，就能直接控制像素横向拉扯的剧烈程度，配合简单的动画关键帧切换 `baseFrequency` 或 `seed`，就能做出屏幕信号接触不良的闪烁故障感。

---

## 4. 用柏林噪声生成无损纸张颗粒纹理

网页背景要做细腻的纸张肌理或胶片颗粒感时，传统的做法是让设计师切一张 2MB 左右的 JPG 纹理大图平铺。这种方案既拖慢首屏加载，在高分屏（Retina）上放大后还容易露怯发虚。

利用 `<feTurbulence>` 内置的柏林噪声（Perlin Noise）算法，几行代码就能实时算出任意尺寸、缩放不失真的颗粒纹理：

![利用分形噪声生成的纸张颗粒纹理](/content/images/filter-paper.png)

```xml
<filter id="paper-texture">
  <!-- 生成绵密的颗粒噪声 -->
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
  <!-- 降低噪声的不透明度，避免太脏 -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0.15 0" result="coloredNoise" />
  <!-- 以正片叠底的方式和背景融合 -->
  <feBlend mode="multiply" in="SourceGraphic" in2="coloredNoise" />
</filter>
```

`numOctaves="5"` 决定了噪声叠加的细节层级，数值越高颗粒越绵密丰富；紧接着通过 `<feColorMatrix>` 把噪声转成灰度并将 Alpha 压低到 `0.15`，避免画面显得脏乱；最后用 `<feBlend>` 的 `multiply`（正片叠底）模式叠到底色上，纸张的纤维质感就出来了。

## 性能边界与调试建议

SVG 滤镜虽然表达力强，但在生产环境里要克制使用范围。像高阶数的 `<feTurbulence>`（比如较大的 `numOctaves`）和大半径的 `<feGaussianBlur>` 都是逐像素计算，大面积铺在全屏容器或高频滚动区域上，会明显推高 GPU 与光栅化开销。通常建议将滤镜限制在局部视觉焦点上，或者在静态背景渲染完成后避免频繁触发重绘。

另外，滤镜矩阵和频率参数靠肉眼读代码很难猜出最终画面，不要在庞大的业务工程里一边改数值一边等热更新盲调。平时调效果时，直接打开 [SVGDO](/zh/)，左边改矩阵和模糊半径，右边实时看渲染反馈，调准参数后再拷回项目，效率会高得多。

---

### 相关延伸阅读

- [SVG 动画实战指南](/resources/svg-animation)
- [SVG 性能工程：十万节点流畅渲染实战](/resources/svg-performance-engineering)
