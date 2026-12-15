/**
 * Generates 1200x630 PNG OG images for each core page in each language.
 * Output: public/seo/{lang}/{key}.png
 */

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const seoData = {
  en: {
    home: "SVGDO - Free Online SVG Editor",
    svgToPng: "SVG to PNG Converter",
    svgOptimizer: "SVG Optimizer & Minifier",
    svgViewer: "Online SVG Viewer",
    resources: "SVG Guides & Tutorials",
    about: "About SVGDO",
    privacy: "Privacy Policy",
    terms: "Terms of Service",
  },
  zh: {
    home: "SVGDO - 免费在线 SVG 编辑器",
    svgToPng: "在线 SVG 转 PNG 工具",
    svgOptimizer: "在线 SVG 压缩优化工具",
    svgViewer: "在线 SVG 查看器",
    resources: "SVG 技术指南与教程",
    about: "关于 SVGDO",
    privacy: "隐私政策",
    terms: "服务条款",
  },
  ja: {
    home: "SVGDO - 無料オンライン SVG エディタ",
    svgToPng: "SVG から PNG 変換",
    svgOptimizer: "SVG 最適化・圧縮ツール",
    svgViewer: "オンライン SVG ビューア",
    resources: "SVG ガイド＆チュートリアル",
    about: "SVGDO について",
    privacy: "プライバシーポリシー",
    terms: "利用規約",
  },
  ko: {
    home: "SVGDO - 무료 온라인 SVG 편집기",
    svgToPng: "SVG PNG 변환기",
    svgOptimizer: "SVG 최적화 도구",
    svgViewer: "온라인 SVG 뷰어",
    resources: "SVG 가이드 및 튜토리얼",
    about: "SVGDO 소개",
    privacy: "개인정보처리방침",
    terms: "이용약관",
  },
  es: {
    home: "SVGDO - Editor SVG Online Gratis",
    svgToPng: "Convertidor SVG a PNG",
    svgOptimizer: "Optimizador SVG Online",
    svgViewer: "Visor SVG Online",
    resources: "Guías y Tutoriales SVG",
    about: "Acerca de SVGDO",
    privacy: "Política de Privacidad",
    terms: "Términos de Servicio",
  },
};

function escapeXml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function buildSvg(title) {
  return `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0b1016"/>
      <stop offset="100%" stop-color="#1c1c1e"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316"/>
      <stop offset="100%" stop-color="#fbbf24"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="64" y="64" width="1072" height="502" rx="32" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)" stroke-width="2"/>
  <text x="600" y="235" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="36" font-weight="800" fill="url(#accent)">SVGDO.COM</text>
  <text x="600" y="335" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="52" font-weight="700" fill="#ffffff">${escapeXml(title)}</text>
  <text x="600" y="420" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="24" fill="rgba(235,235,245,0.65)">100% Local Browser-Based Vector Toolkit · Zero Uploads</text>
</svg>`;
}

async function main() {
  let count = 0;
  for (const [lang, pages] of Object.entries(seoData)) {
    const dir = path.resolve(__dirname, "..", "public", "seo", lang);
    fs.mkdirSync(dir, { recursive: true });
    for (const [key, title] of Object.entries(pages)) {
      const outFile = path.join(dir, `${key}.png`);
      await sharp(Buffer.from(buildSvg(title))).png().toFile(outFile);
      count++;
    }
  }
  console.log(`✓ Generated ${count} OG images in public/seo/{lang}/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
