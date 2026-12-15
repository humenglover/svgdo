import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import type { Locale } from "@/lib/i18n";

export type EditorPresetMode = "editor" | "export" | "optimize" | "viewer";

export interface ToolLocalizedCopy {
  name: string;
  shortDesc: string;
  title: string;
  h1: string;
  description: string;
  keywords: string[];
  stepsTitle: string;
  steps: Array<{ title: string; desc: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

export interface ToolCatalogEntry {
  slug: string;
  /** Route path without lang prefix: "" for home, "/svg-to-png", etc. */
  path: string;
  presetMode: EditorPresetMode;
  ogKey: string;
  priority: string;
  relatedSlugs: string[];
  copy: Record<Locale, ToolLocalizedCopy>;
}

export const TOOL_CATALOG: ToolCatalogEntry[] = [
  {
    slug: "svg-editor",
    path: "",
    presetMode: "editor",
    ogKey: "home",
    priority: "1.0",
    relatedSlugs: ["svg-to-png", "svg-optimizer", "svg-viewer"],
    copy: {
      en: {
        name: "SVG Editor",
        shortDesc: "Visual & code SVG editor in your browser",
        title: "Free Online SVG Editor & Vector Tool | SVGDO",
        h1: "Free Online SVG Editor",
        description:
          "Edit SVG paths, colors, strokes, and XML code directly in your browser. 100% local, zero uploads, instant PNG export and optimization.",
        keywords: ["SVG editor", "online SVG editor", "free SVG editor", "vector editor", "edit SVG online"],
        stepsTitle: "How to Edit SVG Online",
        steps: [
          { title: "Upload or Paste SVG", desc: "Drop an .svg file, paste raw XML markup, or pick a built-in vector icon." },
          { title: "Edit Visually or in Code", desc: "Click any path or shape to adjust fill, stroke, opacity, transform, or edit code live." },
          { title: "Export Clean SVG or PNG", desc: "Download optimized SVG markup or crisp high-DPI PNG images with one click." },
        ],
        faqs: [
          { question: "Is SVGDO free and private?", answer: "Yes. SVGDO is 100% free and runs entirely in your browser memory. Your SVG files are never uploaded to any server." },
          { question: "Can I edit both visual shapes and XML code?", answer: "Yes. Switch seamlessly between Visual Preview, Split View, and Code Editor with real-time two-way synchronization." },
          { question: "Can I export my edited SVG to high-resolution PNG?", answer: "Yes. Open the Export panel to render crisp 1x to 4x PNG images with transparent or custom backgrounds." },
        ],
      },
      zh: {
        name: "SVG 编辑器",
        shortDesc: "可视化画布与源码同步的在线 SVG 编辑器",
        title: "免费在线 SVG 编辑器 - 矢量图编辑与转换 | SVGDO",
        h1: "免费在线 SVG 编辑器",
        description:
          "在浏览器中直接编辑 SVG 路径、颜色、描边与 XML 代码。100% 纯本地运行零上传，支持实时预览、无损压缩与高清 PNG 导出。",
        keywords: ["SVG 编辑器", "在线 SVG 编辑", "免费矢量图编辑", "SVG 转 PNG", "SVG 优化"],
        stepsTitle: "如何在线编辑 SVG",
        steps: [
          { title: "上传或粘贴 SVG", desc: "拖拽本地 .svg 文件、直接粘贴代码，或从内置图标库一键载入。" },
          { title: "可视化与代码双模式编辑", desc: "点击画布元素修改填充、描边、透明度与变换，或直接编辑源码实时同步。" },
          { title: "导出 SVG 或高清 PNG", desc: "一键下载精简后的 SVG 文件，或导出透明背景的高清多倍图 PNG。" },
        ],
        faqs: [
          { question: "SVGDO 会上传我的文件到服务器吗？", answer: "完全不会。所有解析、渲染、压缩与导出均在您的浏览器本地内存中完成，零服务器上传，100% 保护隐私。" },
          { question: "支持同时查看源码和可视化修改吗？", answer: "支持。您可以在画布预览、分屏双视图和纯代码模式之间自由切换，任何修改即时同步。" },
          { question: "支持将 SVG 导出为高清 PNG 吗？", answer: "支持。在导出面板可自由选择 1x 至 4x 缩放倍率与透明背景，一键生成高清 PNG。" },
        ],
      },
      ja: {
        name: "SVG エディタ",
        shortDesc: "ブラウザ完結のビジュアル＆コード SVG エディタ",
        title: "無料オンライン SVG エディタ | SVGDO",
        h1: "無料オンライン SVG エディタ",
        description:
          "ブラウザ上で SVG のパス、色、線、XML コードを直接編集。完全ローカル処理でアップロード不要、PNG 変換や最適化にも対応。",
        keywords: ["SVG エディタ", "オンライン SVG 編集", "SVG 変換", "ベクター編集"],
        stepsTitle: "オンラインで SVG を編集する方法",
        steps: [
          { title: "SVG を読み込む", desc: "SVG ファイルをドロップ、コードを貼り付け、またはサンプルアイコンを選択します。" },
          { title: "ビジュアルとコードで編集", desc: "要素をクリックして色・線幅・変形を調整、またはコードを直接編集します。" },
          { title: "SVG / PNG で書き出し", desc: "最適化された SVG または高解像度 PNG をワンクリックでダウンロードできます。" },
        ],
        faqs: [
          { question: "ファイルはサーバーにアップロードされますか？", answer: "いいえ。すべての処理はお使いのブラウザ内で完結し、外部サーバーには一切送信されません。" },
          { question: "コード編集とプレビューは同期しますか？", answer: "はい。分割ビューでコードとビジュアルプレビューがリアルタイムに双方向同期します。" },
        ],
      },
      ko: {
        name: "SVG 편집기",
        shortDesc: "브라우저에서 바로 쓰는 비주얼 & 코드 SVG 편집기",
        title: "무료 온라인 SVG 편집기 | SVGDO",
        h1: "무료 온라인 SVG 편집기",
        description:
          "브라우저에서 SVG 경로, 색상, 테두리 및 XML 코드를 직접 편집하세요. 100% 로컬 처리로 업로드 없이 안전하게 PNG 변환 및 최적화까지 지원합니다.",
        keywords: ["SVG 편집기", "온라인 SVG 편집", "SVG PNG 변환", "벡터 편집기"],
        stepsTitle: "온라인으로 SVG 편집하기",
        steps: [
          { title: "SVG 불러오기", desc: "SVG 파일을 드래그하거나 코드를 붙여넣고, 기본 아이콘을 선택할 수 있습니다." },
          { title: "비주얼 및 코드 편집", desc: "요소를 클릭해 색상·선·변형을 조정하거나 코드를 직접 수정하세요." },
          { title: "SVG 또는 PNG 내보내기", desc: "최적화된 SVG 또는 고해상도 투명 PNG로 즉시 다운로드합니다." },
        ],
        faqs: [
          { question: "파일이 서버에 업로드되나요?", answer: "아니요. 모든 작업은 브라우저 로컬 메모리에서만 실행되며 서버로 전송되지 않습니다." },
          { question: "코드와 화면을 동시에 편집할 수 있나요?", answer: "네, 분할 보기 모드에서 코드와 캔버스가 실시간으로 양방향 동기화됩니다." },
        ],
      },
      es: {
        name: "Editor SVG",
        shortDesc: "Editor SVG visual y de código en tu navegador",
        title: "Editor SVG Online Gratis | SVGDO",
        h1: "Editor SVG Online Gratis",
        description:
          "Edita trazados, colores, bordes y código XML de tus SVG directamente en el navegador. 100% local, sin subidas, con exportación a PNG y optimización.",
        keywords: ["editor SVG", "editor SVG online", "convertir SVG a PNG", "optimizar SVG"],
        stepsTitle: "Cómo editar SVG en línea",
        steps: [
          { title: "Sube o pega tu SVG", desc: "Arrastra un archivo .svg, pega el código XML o elige un icono de ejemplo." },
          { title: "Edita visualmente o en código", desc: "Haz clic en cualquier elemento para cambiar relleno, trazo y transformación en tiempo real." },
          { title: "Exporta SVG o PNG HD", desc: "Descarga tu SVG limpio u obtén un PNG nítido con fondo transparente." },
        ],
        faqs: [
          { question: "¿Se suben mis archivos a algún servidor?", answer: "No. Todo se procesa 100% en tu navegador local sin enviar datos a la nube." },
          { question: "¿Puedo exportar SVG a PNG en alta resolución?", answer: "Sí, puedes exportar PNG de 1x a 4x con fondo transparente o personalizado." },
        ],
      },
    },
  },
  {
    slug: "svg-to-png",
    path: "/svg-to-png",
    presetMode: "export",
    ogKey: "svgToPng",
    priority: "0.95",
    relatedSlugs: ["svg-editor", "svg-optimizer", "svg-viewer"],
    copy: {
      en: {
        name: "SVG to PNG",
        shortDesc: "Convert SVG to crisp high-DPI transparent PNG",
        title: "SVG to PNG Converter - High-Res & Transparent | SVGDO",
        h1: "Free Online SVG to PNG Converter",
        description:
          "Convert SVG files to ultra-sharp PNG images up to 4x Retina resolution with transparent or custom backgrounds. 100% local in your browser.",
        keywords: ["SVG to PNG", "convert SVG to PNG", "SVG to PNG transparent", "high resolution SVG to PNG"],
        stepsTitle: "How to Convert SVG to PNG",
        steps: [
          { title: "Load Your SVG", desc: "Drag and drop any .svg file or paste SVG code directly into the workspace." },
          { title: "Choose Scale & Background", desc: "Pick 1x, 2x, 3x, or 4x resolution and keep transparency or set a solid background." },
          { title: "Download Crisp PNG", desc: "Click Export PNG to render and save a razor-sharp raster image locally." },
        ],
        faqs: [
          { question: "Does SVG to PNG preserve transparent backgrounds?", answer: "Yes. By default, SVGDO exports PNG with a clean alpha-transparent background unless you explicitly choose a fill color." },
          { question: "How do I avoid blurry PNG exports?", answer: "Use the 2x, 3x, or 4x scale selector before exporting to rasterize your vector directly at Retina or print-ready pixel dimensions." },
        ],
      },
      zh: {
        name: "SVG 转 PNG",
        shortDesc: "高清无损 SVG 转透明背景 PNG 转换器",
        title: "在线 SVG 转 PNG 工具 - 透明背景与高清倍率 | SVGDO",
        h1: "免费在线 SVG 转 PNG 转换器",
        description:
          "一键将矢量 SVG 转换为 1x–4x 高清视网膜分辨率 PNG 图片，完整保留透明通道，支持自定义尺寸与背景色，纯浏览器本地运行零上传。",
        keywords: ["SVG 转 PNG", "SVG 转透明 PNG", "高清 SVG 转换", "矢量图转图片"],
        stepsTitle: "如何将 SVG 转换为高清 PNG",
        steps: [
          { title: "导入 SVG 文件或代码", desc: "拖拽本地 SVG 文件或直接粘贴矢量源码到工作区。" },
          { title: "设置倍率与背景", desc: "在右侧导出面板选择 1x–4x 清晰度倍率，保持透明背景或自定义底色。" },
          { title: "一键导出高清 PNG", desc: "点击导出 PNG，浏览器本地即时光栅化并下载清晰无锯齿图片。" },
        ],
        faqs: [
          { question: "转换后的 PNG 会保留透明背景吗？", answer: "会的。默认保留完整的 Alpha 透明通道，非常适合 Logo、图标和 UI 素材导出。" },
          { question: "导出的 PNG 模糊怎么办？", answer: "在导出设置中选择 2x、3x 或 4x 高清倍率，即可直接按视网膜屏或高清打印尺寸渲染输出。" },
        ],
      },
      ja: {
        name: "SVG から PNG 変換",
        shortDesc: "透過背景・高解像度対応の SVG→PNG 変換",
        title: "SVG から PNG 変換 - 透過＆高解像度 | SVGDO",
        h1: "無料オンライン SVG から PNG 変換",
        description:
          "SVG ファイルを最大 4x の高解像度 PNG に変換。透過背景を保持したままブラウザ内で安全・高速に書き出せます。",
        keywords: ["SVG PNG 変換", "SVG 透過 PNG", "高解像度 PNG 変換"],
        stepsTitle: "SVG を PNG に変換する手順",
        steps: [
          { title: "SVG を読み込む", desc: "ファイルをドロップするか SVG コードを貼り付けます。" },
          { title: "解像度と背景を設定", desc: "1x〜4x の倍率と透過背景の有無を選択します。" },
          { title: "PNG をダウンロード", desc: "ワンクリックで鮮明な PNG 画像を保存します。" },
        ],
        faqs: [
          { question: "透過背景は維持されますか？", answer: "はい、デフォルトで透過 PNG として書き出されます。" },
        ],
      },
      ko: {
        name: "SVG PNG 변환",
        shortDesc: "투명 배경 고해상도 SVG to PNG 변환기",
        title: "무료 SVG PNG 변환기 - 투명 배경 고화질 | SVGDO",
        h1: "무료 온라인 SVG PNG 변환기",
        description:
          "SVG 벡터 파일을 최대 4배 고해상도 투명 PNG 이미지로 즉시 변환하세요. 서버 업로드 없이 브라우저에서 안전하게 처리됩니다.",
        keywords: ["SVG PNG 변환", "투명 PNG 변환", "고해상도 SVG 변환"],
        stepsTitle: "SVG를 PNG로 변환하는 방법",
        steps: [
          { title: "SVG 파일 열기", desc: "SVG 파일을 드래그하거나 코드를 붙여넣으세요." },
          { title: "배율 및 배경 선택", desc: "1x~4x 해상도와 투명 배경 옵션을 설정합니다." },
          { title: "PNG 다운로드", desc: "버튼 한 번으로 선명한 PNG 파일을 저장하세요." },
        ],
        faqs: [
          { question: "투명 배경이 유지되나요?", answer: "네, 기본적으로 알파 투명 채널이 그대로 유지됩니다." },
        ],
      },
      es: {
        name: "SVG a PNG",
        shortDesc: "Convierte SVG a PNG HD con fondo transparente",
        title: "Convertidor de SVG a PNG - HD y Transparente | SVGDO",
        h1: "Convertidor Online de SVG a PNG Gratis",
        description:
          "Convierte archivos SVG a imágenes PNG nítidas hasta resolución 4x Retina con fondo transparente. 100% local en tu navegador.",
        keywords: ["SVG a PNG", "convertir SVG a PNG", "SVG a PNG transparente"],
        stepsTitle: "Cómo convertir SVG a PNG",
        steps: [
          { title: "Carga tu SVG", desc: "Arrastra un archivo .svg o pega el código directamente." },
          { title: "Elige escala y fondo", desc: "Selecciona resolución 1x–4x y fondo transparente o sólido." },
          { title: "Descarga tu PNG", desc: "Exporta una imagen PNG nítida al instante sin subir archivos." },
        ],
        faqs: [
          { question: "¿Mantiene el fondo transparente?", answer: "Sí, por defecto exporta PNG con canal alfa transparente." },
        ],
      },
    },
  },
  {
    slug: "svg-optimizer",
    path: "/svg-optimizer",
    presetMode: "optimize",
    ogKey: "svgOptimizer",
    priority: "0.95",
    relatedSlugs: ["svg-editor", "svg-to-png", "svg-viewer"],
    copy: {
      en: {
        name: "SVG Optimizer",
        shortDesc: "Compress and clean bloated SVG markup locally",
        title: "SVG Optimizer & Minifier - Compress SVG Online | SVGDO",
        h1: "Free Online SVG Optimizer & Compressor",
        description:
          "Shrink SVG file size up to 60% by removing metadata, comments, and redundant precision. Compare visual output live with zero quality loss.",
        keywords: ["SVG optimizer", "compress SVG", "minify SVG", "clean SVG code", "SVGOMG alternative"],
        stepsTitle: "How to Optimize SVG Files",
        steps: [
          { title: "Upload Bloated SVG", desc: "Import SVG exported from Figma, Illustrator, or Sketch." },
          { title: "Run Safe or Aggressive Compression", desc: "Strip editor metadata, empty groups, and excessive decimal digits." },
          { title: "Copy or Download Minified SVG", desc: "Verify visual fidelity in real time and save your lightweight SVG." },
        ],
        faqs: [
          { question: "Will SVG optimization degrade visual quality?", answer: "No. Safe optimization only removes invisible metadata, comments, and redundant attributes while keeping paths pixel-identical." },
          { question: "How much smaller can my SVG become?", answer: "Design tool exports from Illustrator or Figma typically shrink by 30% to 70% after cleanup." },
        ],
      },
      zh: {
        name: "SVG 压缩优化",
        shortDesc: "在线无损精简 SVG 代码体积，去除冗余元数据",
        title: "在线 SVG 压缩优化工具 - 无损精简代码体积 | SVGDO",
        h1: "免费在线 SVG 压缩与优化器",
        description:
          "一键清理 Figma、Illustrator 导出的冗余元数据、注释和多余小数精度，将 SVG 文件体积最高缩减 60%，实时预览零画质损失。",
        keywords: ["SVG 压缩", "SVG 优化", "SVG 代码精简", "减小 SVG 体积"],
        stepsTitle: "如何在线压缩优化 SVG",
        steps: [
          { title: "导入需要瘦身的 SVG", desc: "上传或粘贴来自 Figma、AI、Sketch 导出的 SVG 文件。" },
          { title: "执行安全或深度压缩", desc: "自动清理编辑器注释、空分组与冗余小数位，实时对比压缩率。" },
          { title: "复制或下载精简代码", desc: "确认画布效果完全一致后，一键复制代码或下载优化后的 SVG。" },
        ],
        faqs: [
          { question: "SVG 压缩会导致图形失真吗？", answer: "安全模式仅移除不可见的注释、编辑器元数据与冗余属性，视觉渲染效果 100% 一致。" },
          { question: "一般能减少多少文件体积？", answer: "设计软件直接导出的 SVG 通常可缩减 30%–70% 的体积，显著提升网页加载速度。" },
        ],
      },
      ja: {
        name: "SVG 最適化",
        shortDesc: "不要なメタデータを削除して SVG を軽量化",
        title: "SVG 最適化・圧縮ツール - オンライン軽量化 | SVGDO",
        h1: "無料オンライン SVG 最適化・圧縮ツール",
        description:
          "メタデータやコメント、冗長な小数点精度を削除して SVG ファイルサイズを大幅に削減。ブラウザ内で安全にプレビューしながら軽量化できます。",
        keywords: ["SVG 最適化", "SVG 圧縮", "SVG 軽量化"],
        stepsTitle: "SVG を最適化する方法",
        steps: [
          { title: "SVG を読み込む", desc: "Figma や Illustrator から書き出した SVG をドロップします。" },
          { title: "圧縮を実行", desc: "不要なタグやメタデータを自動除去します。" },
          { title: "軽量 SVG を保存", desc: "見た目を確認してすぐにダウンロードできます。" },
        ],
        faqs: [
          { question: "画質は劣化しますか？", answer: "いいえ。不要なメタデータと冗長な記述のみを削除するため見た目は変わりません。" },
        ],
      },
      ko: {
        name: "SVG 최적화",
        shortDesc: "불필요한 메타데이터 제거 및 SVG 용량 압축",
        title: "무료 온라인 SVG 최적화 및 압축 도구 | SVGDO",
        h1: "무료 온라인 SVG 최적화 및 압축기",
        description:
          "불필요한 주석, 메타데이터, 과도한 소수점을 제거해 SVG 파일 용량을 최대 60%까지 줄이세요. 브라우저에서 실시간으로 안전하게 압축합니다.",
        keywords: ["SVG 최적화", "SVG 압축", "SVG 용량 줄이기"],
        stepsTitle: "SVG 파일 최적화 방법",
        steps: [
          { title: "SVG 업로드", desc: "Figma나 Illustrator에서 내보낸 SVG를 불러오세요." },
          { title: "압축 실행", desc: "불필요한 속성과 공백을 자동으로 정리합니다." },
          { title: "최적화된 SVG 저장", desc: "실시간 미리보기 확인 후 바로 다운로드합니다." },
        ],
        faqs: [
          { question: "압축하면 화질이 떨어지나요?", answer: "아니요. 보이지 않는 메타데이터와 중복 코드만 정리하므로 시각적 품질은 동일합니다." },
        ],
      },
      es: {
        name: "Optimizador SVG",
        shortDesc: "Comprime y limpia código SVG localmente",
        title: "Optimizador y Compresor SVG Online Gratis | SVGDO",
        h1: "Optimizador y Compresor SVG Online Gratis",
        description:
          "Reduce el peso de tus archivos SVG hasta un 60% eliminando metadatos, comentarios y decimales redundantes sin perder calidad visual.",
        keywords: ["optimizar SVG", "comprimir SVG", "minificar SVG"],
        stepsTitle: "Cómo optimizar archivos SVG",
        steps: [
          { title: "Carga tu SVG", desc: "Importa un SVG exportado desde Figma o Illustrator." },
          { title: "Comprime el código", desc: "Elimina metadatos ocultos y atributos innecesarios." },
          { title: "Descarga el SVG ligero", desc: "Verifica el resultado en vivo y guarda tu archivo optimizado." },
        ],
        faqs: [
          { question: "¿Se pierde calidad al optimizar?", answer: "No. El modo seguro solo elimina metadatos invisibles y atributos redundantes." },
        ],
      },
    },
  },
  {
    slug: "svg-viewer",
    path: "/svg-viewer",
    presetMode: "viewer",
    ogKey: "svgViewer",
    priority: "0.9",
    relatedSlugs: ["svg-editor", "svg-to-png", "svg-optimizer"],
    copy: {
      en: {
        name: "SVG Viewer",
        shortDesc: "Inspect SVG markup, viewBox, and DOM safely",
        title: "Online SVG Viewer & Code Inspector | SVGDO",
        h1: "Free Online SVG Viewer & Code Inspector",
        description:
          "Open, zoom, and inspect SVG files and raw XML source side by side. Built-in XSS sanitization keeps untrusted SVG files safe to preview.",
        keywords: ["SVG viewer", "view SVG online", "SVG code inspector", "preview SVG file"],
        stepsTitle: "How to View & Inspect SVG",
        steps: [
          { title: "Drop or Paste SVG", desc: "Open any local .svg file or paste markup to inspect it safely." },
          { title: "Inspect Canvas & XML Side-by-Side", desc: "Zoom in on vector details while checking paths, IDs, and viewBox attributes." },
          { title: "Copy Clean Code or Convert", desc: "Copy formatted SVG markup or switch directly to editing and PNG export." },
        ],
        faqs: [
          { question: "Is it safe to preview unknown SVG files here?", answer: "Yes. SVGDO runs DOMPurify sanitization to strip malicious scripts and event handlers before rendering." },
        ],
      },
      zh: {
        name: "SVG 查看器",
        shortDesc: "安全预览 SVG 图形并同步检查 DOM 与源码",
        title: "在线 SVG 查看器与代码检查工具 | SVGDO",
        h1: "免费在线 SVG 查看器与源码检查器",
        description:
          "在线打开、缩放预览 SVG 文件并同步查看格式化 XML 源码与节点属性。内置 DOMPurify XSS 防护，安全查看未知来源的 SVG。",
        keywords: ["SVG 查看器", "在线预览 SVG", "SVG 代码查看", "打开 SVG 文件"],
        stepsTitle: "如何在线安全查看 SVG",
        steps: [
          { title: "打开或粘贴 SVG", desc: "拖入本地 .svg 文件或粘贴代码，自动净化潜在脚本风险。" },
          { title: "分屏检查画布与源码", desc: "无级缩放检查矢量细节，同步浏览 viewBox、路径和图层属性。" },
          { title: "复制代码或继续编辑", desc: "一键复制格式化代码，或无缝切换至编辑与高清 PNG 导出。" },
        ],
        faqs: [
          { question: "在线预览陌生来源的 SVG 安全吗？", answer: "安全。SVGDO 内置 DOMPurify 安全净化引擎，渲染前会自动剔除恶意脚本和危险事件属性。" },
        ],
      },
      ja: {
        name: "SVG ビューア",
        shortDesc: "SVG の安全なプレビューと XML コード検査",
        title: "オンライン SVG ビューア＆コード検査 | SVGDO",
        h1: "無料オンライン SVG ビューア",
        description:
          "SVG ファイルと XML ソースコードを並べて安全にプレビュー・拡大確認。DOMPurify によるサニタイズで安心です。",
        keywords: ["SVG ビューア", "SVG プレビュー", "SVG コード確認"],
        stepsTitle: "SVG を安全に表示する方法",
        steps: [
          { title: "SVG を開く", desc: "ファイルをドロップするかコードを貼り付けます。" },
          { title: "プレビューとコードを確認", desc: "拡大表示しながらパスや属性をチェックできます。" },
          { title: "コピーまたは編集へ", desc: "整形済みコードをコピーしたりそのまま編集可能です。" },
        ],
        faqs: [
          { question: "不明な SVG を開いても安全ですか？", answer: "はい。DOMPurify が悪意のあるスクリプトをレンダリング前に除去します。" },
        ],
      },
      ko: {
        name: "SVG 뷰어",
        shortDesc: "안전한 SVG 미리보기 및 XML 코드 검사기",
        title: "무료 온라인 SVG 뷰어 및 코드 검사기 | SVGDO",
        h1: "무료 온라인 SVG 뷰어",
        description:
          "SVG 이미지와 XML 소스 코드를 나란히 안전하게 확인하고 확대해 보세요. DOMPurify 보안 필터로 악성 스크립트를 차단합니다.",
        keywords: ["SVG 뷰어", "SVG 미리보기", "SVG 코드 보기"],
        stepsTitle: "SVG 파일 안전하게 보기",
        steps: [
          { title: "SVG 열기", desc: "로컬 SVG 파일을 놓거나 코드를 붙여넣으세요." },
          { title: "화면과 코드 동시 확인", desc: "벡터 디테일을 확대하고 viewBox 및 경로를 검사합니다." },
          { title: "복사 또는 바로 편집", desc: "정리된 코드를 복사하거나 즉시 편집 모드로 전환할 수 있습니다." },
        ],
        faqs: [
          { question: "출처를 모르는 SVG도 안전한가요?", answer: "네, 렌더링 전 DOMPurify가 악성 스크립트와 위험 속성을 자동 제거합니다." },
        ],
      },
      es: {
        name: "Visor SVG",
        shortDesc: "Previsualiza SVG e inspecciona el código XML",
        title: "Visor SVG Online e Inspector de Código | SVGDO",
        h1: "Visor SVG Online Gratis",
        description:
          "Abre, amplía e inspecciona archivos SVG junto a su código XML en pantalla dividida. Incluye sanitización XSS con DOMPurify.",
        keywords: ["visor SVG", "ver SVG online", "inspector código SVG"],
        stepsTitle: "Cómo ver e inspeccionar SVG",
        steps: [
          { title: "Abre o pega tu SVG", desc: "Arrastra cualquier .svg local o pega el código XML." },
          { title: "Inspecciona lienzo y código", desc: "Haz zoom en los vectores y revisa viewBox y rutas en paralelo." },
          { title: "Copia o edita al instante", desc: "Copia el código limpio o pásalo al editor y exportador PNG." },
        ],
        faqs: [
          { question: "¿Es seguro abrir archivos SVG desconocidos?", answer: "Sí. DOMPurify elimina scripts maliciosos antes de renderizar la vista previa." },
        ],
      },
    },
  },
];

export function getToolBySlug(slug: string): ToolCatalogEntry | undefined {
  return TOOL_CATALOG.find((t) => t.slug === slug);
}

export function buildToolMetadata(lang: Locale, slug: string): Metadata {
  const entry = getToolBySlug(slug) || TOOL_CATALOG[0];
  const copy = entry.copy[lang] || entry.copy.en;
  return buildPageMetadata({
    lang,
    path: entry.path,
    title: copy.title,
    description: copy.description,
    keywords: copy.keywords,
    ogImage: `/seo/${lang}/${entry.ogKey}.png`,
  });
}
