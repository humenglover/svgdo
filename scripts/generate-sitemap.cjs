/**
 * Generates public/sitemap.xml with all pages & articles in en, zh-CN, ja, ko, es.
 * - Real lastmod dates (article.date for articles, git log date for pages)
 * - Strictly non-trailing-slash URLs with reciprocal hreflang + x-default (-> /en)
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://svgdo.com").replace(/\/+$/, "");
const LANGS = [
  { code: "en", hreflang: "en" },
  { code: "zh", hreflang: "zh-CN" },
  { code: "ja", hreflang: "ja" },
  { code: "ko", hreflang: "ko" },
  { code: "es", hreflang: "es" },
];
const DEFAULT_LANG = "en";
const FALLBACK_DATE = new Date().toISOString().slice(0, 10);

function getGitLastMod(relPath) {
  try {
    const out = execSync(`git log -1 --format=%cs -- "${relPath}"`, {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // ignore
  }
  return FALLBACK_DATE;
}

const PAGES = [
  { path: "", priority: "1.0", file: "src/app/[lang]/page.tsx" },
  { path: "svg-to-png", priority: "0.95", file: "src/app/[lang]/svg-to-png/page.tsx" },
  { path: "svg-optimizer", priority: "0.95", file: "src/app/[lang]/svg-optimizer/page.tsx" },
  { path: "svg-viewer", priority: "0.9", file: "src/app/[lang]/svg-viewer/page.tsx" },
  { path: "resources", priority: "0.85", file: "src/data/articles.ts" },
  { path: "about", priority: "0.6", file: "src/app/[lang]/about/page.tsx" },
  { path: "privacy", priority: "0.4", file: "src/app/[lang]/privacy/page.tsx" },
  { path: "terms", priority: "0.4", file: "src/app/[lang]/terms/page.tsx" },
];

// Extract article slugs + real dates from src/data/articles.ts
const articlesPath = path.resolve(__dirname, "..", "src", "data", "articles.ts");
const articlesContent = fs.readFileSync(articlesPath, "utf-8");
const articleRegex = /slug:\s*['"]([^'"]+)['"][\s\S]*?date:\s*['"](\d{4}-\d{2}-\d{2})['"]/g;
let match;
while ((match = articleRegex.exec(articlesContent)) !== null) {
  PAGES.push({
    path: `resources/${match[1]}`,
    priority: "0.75",
    lastmod: match[2],
  });
}

function generate() {
  const urls = [];

  for (const page of PAGES) {
    const pagePath = page.path ? `/${page.path}` : "";
    const lastmod = page.lastmod || getGitLastMod(page.file);

    for (const currentLang of LANGS) {
      const locUrl = `${SITE_URL}/${currentLang.code}${pagePath}`;
      const alternates = LANGS.map(
        (lang) =>
          `    <xhtml:link rel="alternate" hreflang="${lang.hreflang}" href="${SITE_URL}/${lang.code}${pagePath}"/>`
      );
      alternates.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/${DEFAULT_LANG}${pagePath}"/>`
      );

      urls.push(`  <url>
    <loc>${locUrl}</loc>
${alternates.join("\n")}
    <changefreq>weekly</changefreq>
    <priority>${page.priority}</priority>
    <lastmod>${lastmod}</lastmod>
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;

  const outPath = path.resolve(__dirname, "..", "public", "sitemap.xml");
  fs.writeFileSync(outPath, xml, "utf-8");
  console.log(`✓ Generated sitemap.xml with ${urls.length} URLs (${PAGES.length} routes × ${LANGS.length} locales)`);
}

generate();
