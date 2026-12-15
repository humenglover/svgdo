import type { Locale } from "@/lib/i18n";

export interface UiStrings {
  tools: string;
  palette: string;
  recolorTitle: string;
  transformTitle: string;
  svgColors: string;
  noHexColors: string;
  quickPalettes: string;
  presets: {
    sunset: string;
    appleBlue: string;
    emerald: string;
    violet: string;
    midnight: string;
    coral: string;
  };
  contact: string;
  advertisement: string;
  localTrust: string;
  home: string;
  tocTitle: string;
  relatedGuides: string;
  trySvgdoTitle: string;
  trySvgdoDesc: string;
  minRead: (n: number) => string;
  // Pro Editor Features
  tabEdit: string;
  insertShape: string;
  shapeRect: string;
  shapeCircle: string;
  shapeLine: string;
  shapeText: string;
  duplicate: string;
  fitViewBox: string;
  beautifyCode: string;
  devExport: string;
  copySvg: string;
  copyJsx: string;
  copyDataUri: string;
  copied: string;
  fitSuccess: string;
  beautified: string;
}

const UI_STRINGS: Record<Locale, UiStrings> = {
  en: {
    tools: "Tools",
    palette: "Palette",
    recolorTitle: "Recolor & Palette",
    transformTitle: "Transform & Optimize",
    svgColors: "SVG Colors",
    noHexColors: "No explicit colors detected (uses currentColor).",
    quickPalettes: "1-Tap Palettes",
    presets: {
      sunset: "Sunset Orange",
      appleBlue: "Apple Blue",
      emerald: "Emerald Pro",
      violet: "Royal Violet",
      midnight: "Midnight Mono",
      coral: "Rose Coral",
    },
    contact: "Contact",
    advertisement: "Advertisement",
    localTrust: "100% Client-Side Privacy",
    home: "Home",
    tocTitle: "On this page",
    relatedGuides: "Related Guides",
    trySvgdoTitle: "Try SVGDO Free in Your Browser",
    trySvgdoDesc: "Edit, optimize, and convert SVG to high-res PNG 100% locally with zero uploads.",
    minRead: (n) => `${n} min read`,
    tabEdit: "Edit",
    insertShape: "Insert Shape",
    shapeRect: "Rect",
    shapeCircle: "Circle",
    shapeLine: "Line",
    shapeText: "Text",
    duplicate: "Duplicate",
    fitViewBox: "Auto-Fit Canvas",
    beautifyCode: "Format XML",
    devExport: "Developer Snippets",
    copySvg: "Copy SVG",
    copyJsx: "Copy React JSX",
    copyDataUri: "Copy Data URI",
    copied: "Copied to clipboard",
    fitSuccess: "Canvas viewBox fitted to artwork",
    beautified: "XML formatted",
  },
  zh: {
    tools: "工具",
    palette: "配色",
    recolorTitle: "全局换色与调色盘",
    transformTitle: "变换与压缩优化",
    svgColors: "当前 SVG 颜色",
    noHexColors: "未检测到显式颜色（使用 currentColor）。",
    quickPalettes: "一键预设配色",
    presets: {
      sunset: "日落暖橙",
      appleBlue: "苹果湛蓝",
      emerald: "翡翠清绿",
      violet: "星云紫罗兰",
      midnight: "午夜极简灰",
      coral: "珊瑚绯红",
    },
    contact: "联系我们",
    advertisement: "广告",
    localTrust: "100% 浏览器本地运行",
    home: "首页",
    tocTitle: "目录",
    relatedGuides: "相关延伸阅读",
    trySvgdoTitle: "立即在线免费试用 SVGDO",
    trySvgdoDesc: "100% 本地运行，即时编辑、压缩 SVG 并导出高清透明 PNG。",
    minRead: (n) => `约 ${n} 分钟`,
    tabEdit: "编辑",
    insertShape: "插入图形",
    shapeRect: "矩形",
    shapeCircle: "圆形",
    shapeLine: "直线",
    shapeText: "文字",
    duplicate: "复制元素",
    fitViewBox: "裁剪画布白边",
    beautifyCode: "格式化代码",
    devExport: "开发者快捷复制",
    copySvg: "复制 SVG",
    copyJsx: "复制 React JSX",
    copyDataUri: "复制 Data URI",
    copied: "已复制到剪贴板",
    fitSuccess: "已自动贴合图形边界",
    beautified: "代码已格式化",
  },
  ja: {
    tools: "ツール",
    palette: "配色",
    recolorTitle: "カラー置換＆パレット",
    transformTitle: "変形＆最適化",
    svgColors: "SVG の使用カラー",
    noHexColors: "明示的なカラーが見つかりません（currentColor を使用）。",
    quickPalettes: "ワンタップ配色",
    presets: {
      sunset: "サンセットオレンジ",
      appleBlue: "アップルブルー",
      emerald: "エメラルド",
      violet: "ロイヤルバイオレット",
      midnight: "ミッドナイトモノ",
      coral: "ローズコーラル",
    },
    contact: "お問い合わせ",
    advertisement: "広告",
    localTrust: "100% ブラウザ内ローカル処理",
    home: "ホーム",
    tocTitle: "目次",
    relatedGuides: "関連ガイド",
    trySvgdoTitle: "ブラウザで SVGDO を無料で試す",
    trySvgdoDesc: "アップロード不要・完全ローカルで SVG の編集・最適化・PNG 変換ができます。",
    minRead: (n) => `約 ${n} 分`,
    tabEdit: "編集",
    insertShape: "図形を追加",
    shapeRect: "長方形",
    shapeCircle: "円",
    shapeLine: "線",
    shapeText: "テキスト",
    duplicate: "複製",
    fitViewBox: "余白を自動トリミング",
    beautifyCode: "コード整形",
    devExport: "開発者向けコピー",
    copySvg: "SVG コピー",
    copyJsx: "React JSX コピー",
    copyDataUri: "Data URI コピー",
    copied: "コピーしました",
    fitSuccess: "アートワークに合わせてトリミングしました",
    beautified: "XML を整形しました",
  },
  ko: {
    tools: "도구",
    palette: "색상",
    recolorTitle: "색상 변경 및 팔레트",
    transformTitle: "변형 및 최적화",
    svgColors: "SVG 색상",
    noHexColors: "명시적인 색상이 없습니다 (currentColor 사용).",
    quickPalettes: "원탭 팔레트",
    presets: {
      sunset: "선셋 오렌지",
      appleBlue: "애플 블루",
      emerald: "에메랄드 프로",
      violet: "로열 바이올렛",
      midnight: "미드나잇 모노",
      coral: "로즈 코랄",
    },
    contact: "문의하기",
    advertisement: "광고",
    localTrust: "100% 브라우저 로컬 처리",
    home: "홈",
    tocTitle: "목차",
    relatedGuides: "관련 가이드",
    trySvgdoTitle: "브라우저에서 SVGDO 무료로 사용하기",
    trySvgdoDesc: "서버 업로드 없이 100% 로컬에서 SVG 편집, 최적화 및 고화질 PNG 변환을 지원합니다.",
    minRead: (n) => `약 ${n}분`,
    tabEdit: "편집",
    insertShape: "도형 추가",
    shapeRect: "사각형",
    shapeCircle: "원",
    shapeLine: "선",
    shapeText: "텍스트",
    duplicate: "복제",
    fitViewBox: "여백 자동 자르기",
    beautifyCode: "코드 정렬",
    devExport: "개발자 빠른 복사",
    copySvg: "SVG 복사",
    copyJsx: "React JSX 복사",
    copyDataUri: "Data URI 복사",
    copied: "클립보드에 복사됨",
    fitSuccess: "그래픽에 맞춰 캔버스를 조정했습니다",
    beautified: "XML 코드가 정렬되었습니다",
  },
  es: {
    tools: "Herramientas",
    palette: "Paleta",
    recolorTitle: "Recolorear y Paleta",
    transformTitle: "Transformar y Optimizar",
    svgColors: "Colores del SVG",
    noHexColors: "No se detectaron colores explícitos (usa currentColor).",
    quickPalettes: "Paletas en 1 toque",
    presets: {
      sunset: "Naranja Atardecer",
      appleBlue: "Azul Apple",
      emerald: "Esmeralda Pro",
      violet: "Violeta Real",
      midnight: "Mono Medianoche",
      coral: "Coral Rosa",
    },
    contact: "Contacto",
    advertisement: "Publicidad",
    localTrust: "100% Privacidad Local",
    home: "Inicio",
    tocTitle: "En esta página",
    relatedGuides: "Guías Relacionadas",
    trySvgdoTitle: "Prueba SVGDO Gratis en tu Navegador",
    trySvgdoDesc: "Edita, optimiza y convierte SVG a PNG HD 100% localmente sin subir archivos.",
    minRead: (n) => `${n} min de lectura`,
    tabEdit: "Editar",
    insertShape: "Insertar Forma",
    shapeRect: "Rectángulo",
    shapeCircle: "Círculo",
    shapeLine: "Línea",
    shapeText: "Texto",
    duplicate: "Duplicar",
    fitViewBox: "Ajustar Bordes",
    beautifyCode: "Formatear XML",
    devExport: "Copiar para Desarrolladores",
    copySvg: "Copiar SVG",
    copyJsx: "Copiar React JSX",
    copyDataUri: "Copiar Data URI",
    copied: "Copiado al portapapeles",
    fitSuccess: "Lienzo ajustado al contenido",
    beautified: "XML formateado",
  },
};

export function getUiStrings(lang: string | undefined): UiStrings {
  const key = (lang || "en").slice(0, 2) as Locale;
  return UI_STRINGS[key] || UI_STRINGS.en;
}
