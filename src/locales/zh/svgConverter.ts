export default {
  title: 'SVG 编辑器',
  upload: '上传',
  url: 'URL',
  pasteCode: '粘贴代码',
  pasteCodeTitle: '粘贴 SVG 代码',
  syntaxError: 'SVG 语法错误',
  library: '图标库',
  empty: {
    welcome: '欢迎使用 SVG 编辑器',
    desc: '拖拽 SVG 文件到页面，或点击"上传/图标库"，也可 Ctrl/Cmd+V 粘贴代码',
    pastePlaceholder: '在此粘贴原始 SVG 代码...',
    startFromExample: '先从示例图标开始',
    startFromExampleDesc: '可先点击下方图标，也可以上传你自己的 SVG。',
    keyboardHint: '快捷键: Ctrl + 滚轮缩放 | Ctrl+± 放大缩小 | Ctrl+0 重置'
  },
  toolbar: {
    undo: '撤销', redo: '重做', zoomIn: '放大', zoomOut: '缩小',
    fit: '适应屏幕', reset: '重置缩放', canvasBg: '画布背景',
    preview: '预览', split: '分屏', code: '代码'
  },
  transform: {
    title: '变换', rotate: '旋转', flip: '翻转',
    flipH: '水平', flipV: '垂直', scale: '缩放',
  },
  optimize: {
    title: '优化', original: '原始', current: '当前', mode: '模式',
    modeSafe: '常规优化', modeAggressive: '深度压缩',
    btnOptimize: '优化',
    copySvg: '复制 SVG', copyOptimized: '复制优化后',
    copyOriginal: '恢复原始',
    optimizeSuccess: '优化成功！减少了 {{bytes}} 字节 ({{percent}}%)',
    alreadyOptimized: '已经很优化了！',
    optimizeFailed: '优化失败',
    restored: '已恢复原始代码',
    copied: '已复制'
  },
  export: {
    title: '导出',
    exportPng: '导出 PNG',
    bgTransparent: '透明', bgWhite: '纯白', bgBlack: '纯黑',
    btnExportPng: '导出 PNG',
    downloadSvg: '下载 SVG',
    downloading: '已开始下载',
    exported: '已导出 PNG'
  },
  code: { title: 'SVG 源码', copy: '复制', copied: '已复制' },
  libraryModal: {
    title: '图标库', search: '搜索图标...',
    results: '{{count}} 个结果', loadMore: '向下加载更多',
  },
  urlModal: {
    title: '加载远程 SVG',
    desc: '请输入远程公开 SVG 文件的直链 URL 进行即刻加载解析。',
    placeholder: 'https://example.com/icon.svg',
    cancel: '取消', load: '立即加载', loadSuccess: 'SVG 加载成功'
  },
  article: {
    introTitle: '关于 SVGDO 在线编辑器',
    introDesc: '无需安装桌面软件，直接拖入 SVG 文件或粘贴源码即可实时预览、可视化编辑、压缩优化并导出多种格式。',
    principle: '所有解析、渲染、压缩与转换均在您的浏览器本地内存中完成，矢量文件不会上传至任何远程服务器，充分保障商业素材与设计稿隐私。',
    howToUse: '使用流程',
    whatIs: '常见问题与快捷操作',
    whatIsDesc1: '以下是常用功能与键盘快捷键说明：',
    whatIsDesc2: '',
    badges: ['100% 本地运行', '可视化与源码同步', '无损压缩导出'],
    steps: [
      { title: '导入矢量文件', desc: '拖拽本地 .svg 文件、按 Ctrl/Cmd+V 粘贴代码、输入远程链接，或从内置图标库直接载入。' },
      { title: '画布与代码双向编辑', desc: '在画布中直接点选、拖拽与调整图形属性，或在代码视图中精确修改 XML，两侧实时同步。' },
      { title: '压缩与精简体积', desc: '支持常规无损优化与深度压缩，自动清理编辑器冗余元数据、注释与过长小数精度。' },
      { title: '多格式与开发者导出', desc: '一键导出 SVG、高清多倍图 PNG/WebP/JPEG，或直接复制 React JSX 与 CSS Data URI。' },
    ],
    features: [
      { title: '支持哪些常用快捷键？', desc: '支持以下效率快捷键：\n- Ctrl+Z：撤销 | Ctrl+Y：重做\n- Ctrl+O：打开文件 | Ctrl+L：加载远程链接\n- Ctrl+I：图标库 | Ctrl+K：粘贴代码\n- Ctrl+S：下载 SVG | Ctrl+E：导出 PNG\n- Ctrl+C：复制代码 | Delete：删除选中元素\n- Ctrl+滚轮：缩放画布 | Ctrl+0：重置视图\n- Escape：取消选中' },
      { title: '画布变换会同步写入 SVG 源码吗？', desc: '会。所有的旋转、翻转、缩放、位移与配色调整都会实时写回规范的 SVG 属性与路径数据中，导出即所见。' },
      { title: 'SVG 优化如何减小文件体积？', desc: '设计工具导出的 SVG 常包含隐藏元数据、空分组与冗余小数位。优化引擎会安全清理无用节点并精简路径精度，在不影响显示效果的前提下显著降低体积。' }
    ],
  },
  mobile: { canvas: '预览', transform: '变换', optimize: '优化', export: '导出' },
  exportPanel: {
    title: '导出', format: '格式', background: '背景',
    transparent: '透明', white: '白色', custom: '自定义',
    scaleSize: '尺寸与缩放', widthPx: '宽度 (px)', heightPx: '高度 (px)',
    exportBtn: '导出 ', formatSVG: 'SVG', formatPNG: 'PNG', formatWEBP: 'WebP', formatJPEG: 'JPEG',
  },
}
