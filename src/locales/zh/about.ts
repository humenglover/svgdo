export default {
  title: '关于 SVGDO',
  subtitle: '在浏览器里绘制矢量图形、调整路径，或直接编辑 SVG 源码。',
  intent: {
    title: '从一条路径开始',
    desc: '打开 SVG，或从空白画布开始。选中路径后，拖动方形锚点改变轮廓，拖动圆形控制柄调整曲线。试试首页蜂鸟的翅膀，就能看到两者的区别。',
  },
  process: {
    title: '在画布和代码之间切换',
    desc: '分屏时，画布和源码会同步更新。如果输入的 XML 暂时不完整，画布会保留上一次有效的预览，方便你继续修改。',
  },
  tech: {
    title: '编辑器技术',
    desc: 'SVGDO 通过浏览器的 SVG DOM 显示图形，用 Canvas 导出位图。',
  },
  features: {
    privacy: '本地处理',
    privacyDesc: '文件在当前标签页中处理。关闭或刷新前，记得导出 SVG，保留可继续编辑的图层与路径。',
    performance: '路径与图层',
    performanceDesc: '锁定背景，逐层调整位置和颜色。矩形、圆形等基础图形可以转成路径继续编辑。',
    design: '按用途导出',
    designDesc: '保留 SVG 用于网页，或导出 PNG、WebP 和 JPEG。开发时还可以复制 JSX 和 CSS Data URI。',
  },
  contact: { title: '联系我们', desc: '遇到问题时，请告诉我们使用的设备、浏览器和复现步骤。' },
}
