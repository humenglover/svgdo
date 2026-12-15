import fs from "fs";
import path from "path";
import { marked } from "marked";
import GithubSlugger from "github-slugger";
import { articles, type Article } from "@/data/articles";
import type { Locale } from "@/lib/i18n";

export interface ArticleHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface RenderedArticle {
  article: Article;
  html: string;
  headings: ArticleHeading[];
  readingMinutes: number;
  firstImage?: string;
}

const CONTENT_DIR = path.join(process.cwd(), "public", "content");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const dimCache = new Map<string, { width: number; height: number } | null>();

/**
 * Fast synchronous build-time image dimension reader for PNG, GIF, JPEG, WebP, and SVG.
 * Injects explicit width/height attributes onto every article <img> to prevent CLS.
 */
function getLocalImageDimensions(href: string): { width: number; height: number } | null {
  if (!href || !href.startsWith("/")) return null;
  if (dimCache.has(href)) return dimCache.get(href) ?? null;

  const cleanHref = href.split("?")[0].split("#")[0];
  const filePath = path.join(PUBLIC_DIR, decodeURIComponent(cleanHref));
  if (!fs.existsSync(filePath)) {
    dimCache.set(href, null);
    return null;
  }

  try {
    const ext = path.extname(filePath).toLowerCase();
    const buf = fs.readFileSync(filePath);
    let result: { width: number; height: number } | null = null;

    // Sniff magic bytes directly (handles misnamed extensions like WebP/PNG saved as .gif)
    if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      result = { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    } else if (buf.length >= 10 && buf.toString("ascii", 0, 3) === "GIF") {
      result = { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    } else if (buf.length >= 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
      const chunk = buf.toString("ascii", 12, 16);
      if (chunk === "VP8X") {
        const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        result = { width: w, height: h };
      } else if (chunk === "VP8 " && buf.length >= 30) {
        result = { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      } else if (chunk === "VP8L" && buf.length >= 25) {
        const bits = buf.readUInt32LE(21);
        result = { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    } else if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) {
          i++;
          continue;
        }
        const marker = buf[i + 1];
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          result = { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
          break;
        }
        if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
          i += 2;
          continue;
        }
        const len = buf.readUInt16BE(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    } else if (ext === ".svg") {
      const text = buf.toString("utf-8", 0, Math.min(buf.length, 4096));
      const vb = text.match(/viewBox=["'][\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)["']/i);
      const wMatch = text.match(/\bwidth=["']([\d.]+)/i);
      const hMatch = text.match(/\bheight=["']([\d.]+)/i);
      const w = wMatch ? Math.round(parseFloat(wMatch[1])) : vb ? Math.round(parseFloat(vb[1])) : 0;
      const h = hMatch ? Math.round(parseFloat(hMatch[1])) : vb ? Math.round(parseFloat(vb[2])) : 0;
      if (w > 0 && h > 0) result = { width: w, height: h };
    }

    if (result && (result.width <= 0 || result.height <= 0)) result = null;
    dimCache.set(href, result);
    return result;
  } catch {
    dimCache.set(href, null);
    return null;
  }
}

export function getAllArticles(): Article[] {
  return articles;
}

export function getArticleBySlug(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}

/**
 * Reads markdown from public/content/*.md at build time using fs.readFileSync,
 * strips duplicate top-level H1, extracts H2/H3 headings with deterministic IDs,
 * injects explicit width/height on local images to prevent CLS,
 * and returns static HTML for zero-client-fetch Server Component rendering.
 */
export function getRenderedArticle(slug: string, lang: Locale): RenderedArticle | null {
  const article = getArticleBySlug(slug);
  if (!article) return null;

  const localizedFile =
    lang === "en"
      ? path.join(CONTENT_DIR, `${slug}.md`)
      : path.join(CONTENT_DIR, `${slug}.${lang}.md`);
  const fallbackFile = path.join(CONTENT_DIR, `${slug}.md`);
  const filePath = fs.existsSync(localizedFile) ? localizedFile : fallbackFile;
  if (!fs.existsSync(filePath)) return null;

  let raw = fs.readFileSync(filePath, "utf-8");
  // Remove optional leading horizontal rule and single H1 if present (page renders H1 from article metadata)
  raw = raw.replace(/^\s*(?:---[\r\n]+\s*)?#\s+[^\r\n]+[\r\n]+/, "");

  const headings: ArticleHeading[] = [];
  const slugger = new GithubSlugger();
  let firstImage: string | undefined;

  const renderer = new marked.Renderer();
  renderer.heading = function ({ tokens, depth }) {
    const htmlText = this.parser.parseInline(tokens);
    const plainText = htmlText.replace(/<[^>]+>/g, "").trim();
    const id = slugger.slug(plainText);
    if (depth === 2 || depth === 3) {
      headings.push({ id, text: plainText, level: depth });
    }
    return `<h${depth} id="${id}">${htmlText}</h${depth}>\n`;
  };

  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    let finalHref = href || "#";
    // Localize root-relative /resources/... or /about links so internal links preserve locale without 301s
    if (/^\/(resources|about|privacy|terms|svg-to-png|svg-optimizer|svg-viewer)(\/|$)/.test(finalHref)) {
      finalHref = `/${lang}${finalHref.replace(/\/+$/, "")}`;
    } else if (finalHref === "/") {
      finalHref = `/${lang}`;
    }
    const titleAttr = title ? ` title="${title.replace(/"/g, "&quot;")}"` : "";
    const isExternal = /^https?:\/\//i.test(finalHref);
    const extAttrs = isExternal ? ` target="_blank" rel="noopener noreferrer"` : "";
    return `<a href="${finalHref}"${titleAttr}${extAttrs}>${text}</a>`;
  };

  renderer.image = function ({ href, title, text }) {
    if (!firstImage && href && href.startsWith("/")) {
      firstImage = href;
    }
    const dims = getLocalImageDimensions(href);
    const dimAttrs = dims
      ? ` width="${dims.width}" height="${dims.height}"`
      : ` width="800" height="450"`;
    const titleAttr = title ? ` title="${title.replace(/"/g, "&quot;")}"` : "";
    const altText = (text || "").replace(/"/g, "&quot;");
    return `<img src="${href}" alt="${altText}"${titleAttr}${dimAttrs} loading="lazy" decoding="async" class="rounded-xl my-6 mx-auto max-h-[520px] w-auto h-auto object-contain shadow-md" />\n`;
  };

  const html = marked.parse(raw, {
    gfm: true,
    breaks: false,
    renderer,
  }) as string;

  const isCjk = lang === "zh" || lang === "ja" || lang === "ko";
  const wordCount = isCjk
    ? raw.replace(/\s+/g, "").length
    : raw.trim().split(/\s+/).length;
  const readingMinutes = Math.max(2, Math.round(wordCount / (isCjk ? 400 : 220)));

  return {
    article,
    html,
    headings,
    readingMinutes,
    firstImage,
  };
}
