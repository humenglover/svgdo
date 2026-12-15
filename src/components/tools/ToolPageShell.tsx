import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getDictionary, localizePath, SITE_URL, type Locale } from "@/lib/i18n";
import { getToolBySlug, TOOL_CATALOG, type ToolCatalogEntry } from "@/config/toolCatalog";
import { articles } from "@/data/articles";
import {
  JsonLd,
  buildWebSiteJsonLd,
  buildWebApplicationJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
} from "@/components/seo/JsonLd";
import { SvgWorkbench, type WorkbenchLabels } from "./SvgWorkbench";
import { FaqAccordion } from "./FaqAccordion";
import { SiteFooter } from "@/components/layout/SiteFooter";

export function ToolPageShell({
  lang,
  slug,
}: {
  lang: Locale;
  slug: string;
}) {
  const entry = getToolBySlug(slug) || TOOL_CATALOG[0];
  const copy = entry.copy[lang] || entry.copy.en;
  const dict = getDictionary(lang);
  const lp = (p: string) => localizePath(lang, p);
  const isHome = entry.path === "";

  const relatedTools: ToolCatalogEntry[] = entry.relatedSlugs
    .map((s) => getToolBySlug(s))
    .filter((t): t is ToolCatalogEntry => Boolean(t));

  const isZh = lang === "zh";

  const workbenchLabels: WorkbenchLabels = {
    uploadTitle: isZh ? "上传 SVG 文件" : "Upload SVG File",
    uploadHint: isZh ? "拖拽 .svg 文件到此处，或点击选择（100% 本地处理零上传）" : "Drop an .svg file here or click to browse (100% local, zero uploads)",
    pasteBtn: isZh ? "粘贴 SVG 代码" : "Paste SVG Code",
    sampleHint: isZh ? "或者从示例矢量图标开始：" : "Or start from a sample vector icon:",
    visual: isZh ? "画布" : "Visual",
    split: isZh ? "分屏" : "Split",
    code: isZh ? "代码" : "Code",
    properties: isZh ? "属性" : "Properties",
    optimize: isZh ? "优化" : "Optimize",
    exportTab: isZh ? "导出" : "Export",
    undo: dict.common.undo || "Undo",
    redo: dict.common.redo || "Redo",
    copyCode: dict.common.copyCode || "Copy Code",
    exportSvg: dict.common.exportSvg || "Export SVG",
    exportPng: dict.common.exportPng || "Export PNG",
    clearWorkspace: isZh ? "清空画布" : "Clear workspace",
    fill: dict.common.panel.fill || "Fill",
    stroke: dict.common.panel.stroke || "Stroke",
    strokeWidth: dict.common.panel.strokeWidth || "Stroke Width",
    opacity: dict.common.panel.opacity || "Opacity",
    rotate: dict.common.panel.rotate || "Rotate",
    scale: dict.common.panel.scale || "Scale",
    noSelection: dict.common.panel.noSelection || "No element selected",
    noSelectionHint: dict.common.panel.noSelectionHint || "Click any shape on the SVG canvas to inspect and edit it.",
    deleteElement: dict.common.panel.delete || "Delete Element",
    safeOptimize: isZh ? "安全无损压缩" : "Safe Lossless Optimize",
    aggressiveOptimize: isZh ? "深度极限压缩" : "Aggressive Minify",
    originalSize: isZh ? "原始大小" : "Original",
    optimizedSize: isZh ? "当前大小" : "Current",
    saved: isZh ? "已节省" : "Saved",
    pngScale: isZh ? "导出清晰度倍率" : "Export Scale (Retina)",
    pngBg: isZh ? "背景填充" : "Background",
    transparent: isZh ? "透明" : "Transparent",
    white: isZh ? "纯白" : "White",
    dark: isZh ? "深色" : "Dark",
  };

  const breadcrumbItems = isHome
    ? [{ name: isZh ? "首页" : "Home", url: `${SITE_URL}${lp("")}` }]
    : [
        { name: isZh ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
        { name: copy.h1, url: `${SITE_URL}${lp(entry.path)}` },
      ];

  return (
    <div className="flex-1 flex flex-col bg-bg-base text-primary">
      {/* Structured Data */}
      {isHome && (
        <JsonLd
          id="json-ld-website"
          data={buildWebSiteJsonLd(lang, copy.title, copy.description)}
        />
      )}
      <JsonLd
        id="json-ld-webapp"
        data={buildWebApplicationJsonLd({
          lang,
          path: entry.path,
          name: copy.title,
          description: copy.description,
          featureList: copy.steps.map((s) => s.title),
        })}
      />
      <JsonLd id="json-ld-breadcrumb" data={buildBreadcrumbJsonLd(breadcrumbItems)} />
      {copy.faqs.length > 0 && (
        <JsonLd id="json-ld-faq" data={buildFaqJsonLd(copy.faqs)} />
      )}

      {/* 1. Interactive SVG Workbench */}
      <SvgWorkbench
        lang={lang}
        presetMode={entry.presetMode}
        h1={copy.h1}
        subtitle={copy.description}
        labels={workbenchLabels}
      />

      {/* 2. 3-Step Guide Section (PictKit Quiet Apple Style) */}
      <section className="w-full border-t border-border-default/60 bg-[#f5f5f7]/60 dark:bg-white/[0.02] py-12 sm:py-14 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-secondary/80 mb-5 px-1">
            {copy.stepsTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {copy.steps.map((step, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-bg-surface border border-border-default/60 p-5 space-y-2"
              >
                <div className="text-[12px] font-mono font-bold text-blue">0{idx + 1}</div>
                <h3 className="text-[15px] font-semibold text-primary">{step.title}</h3>
                <p className="text-[13px] text-secondary leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Dedicated SVG Tools Cluster */}
      <section className="w-full py-12 sm:py-14 px-4">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-[12px] font-semibold uppercase tracking-wider text-secondary/80 mb-4 px-1">
            {isZh ? "更多 SVG 专用工具" : "More SVG Tools"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {relatedTools.map((tool) => (
              <Link
                key={tool.slug}
                href={lp(tool.path)}
                prefetch={false}
                className="emil-tile emil-press group flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#ebebf0] dark:hover:bg-white/[0.11]"
              >
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-primary group-hover:text-blue transition-colors">
                    {tool.copy[lang].name}
                  </div>
                  <div className="text-[12.5px] text-secondary truncate mt-0.5">
                    {tool.copy[lang].shortDesc}
                  </div>
                </div>
                <ChevronRight size={16} className="shrink-0 text-secondary group-hover:text-blue group-hover:translate-x-0.5 transition-all" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Guides — PictKit Clean Single-Line List */}
      <section className="w-full bg-[#f5f5f7]/60 dark:bg-white/[0.02] border-t border-border-default/60 py-12 sm:py-14 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-secondary/80">
              {isZh ? "SVG 深度指南" : "SVG Guides & Tutorials"}
            </h2>
            <Link
              href={lp("/resources")}
              prefetch={false}
              className="group inline-flex items-center gap-0.5 text-[13px] font-medium text-blue hover:underline"
            >
              {isZh ? "全部文章" : "All guides"}
              <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="divide-y divide-border-default/60 border-y border-border-default/60">
            {articles.slice(0, 5).map((art) => (
              <Link
                key={art.slug}
                href={lp(`/resources/${art.slug}`)}
                prefetch={false}
                className="group flex items-center justify-between gap-4 py-3.5 px-1 hover:text-blue transition-colors"
              >
                <span className="text-[14px] font-medium text-primary group-hover:text-blue truncate transition-colors">
                  {art.title[lang] || art.title.en}
                </span>
                <div className="flex items-center gap-2 shrink-0 text-secondary/70">
                  <time dateTime={art.date} className="hidden sm:inline text-[12px] tabular-nums">
                    {art.date}
                  </time>
                  <ChevronRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Compact FAQ Accordion */}
      {copy.faqs.length > 0 && (
        <section className="w-full bg-bg-base py-12 sm:py-14 px-4">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-[12px] font-semibold uppercase tracking-wider text-secondary/80 mb-4 px-1">
              {isZh ? "常见问题" : "Frequently Asked Questions"}
            </h2>
            <FaqAccordion items={copy.faqs} />
          </div>
        </section>
      )}

      {/* 6. Minimal Footer */}
      <SiteFooter
        lang={lang}
        labels={{
          resources: dict.common.nav.resources,
          about: dict.common.nav.about,
          privacy: dict.common.nav.privacy,
          terms: dict.common.nav.terms,
          localTrust: isZh ? "100% 浏览器本地运行" : "100% Client-Side Privacy",
        }}
      />
    </div>
  );
}
