import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Calendar, Tag, Clock, User } from "lucide-react";
import { articles, getTagLabel } from "@/data/articles";
import { getRenderedArticle } from "@/lib/articles";
import {
  LOCALES,
  isLocale,
  getDictionary,
  localizePath,
  SITE_URL,
  type Locale,
} from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import {
  JsonLd,
  buildArticleJsonLd,
  buildBreadcrumbJsonLd,
} from "@/components/seo/JsonLd";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AdSenseUnit } from "@/components/AdSenseUnit";
import { SITE_NAME } from "@/constants/site";
import { cn } from "@/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  const params: Array<{ lang: string; slug: string }> = [];
  for (const lang of LOCALES) {
    for (const a of articles) {
      params.push({ lang, slug: a.slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang: rawLang, slug } = await params;
  if (!isLocale(rawLang)) return {};
  const article = articles.find((a) => a.slug === slug);
  if (!article) return {};

  const rendered = getRenderedArticle(slug, rawLang);
  const rawTitle = article.title[rawLang] || article.title.en;
  const seoTitle =
    rawTitle.length > 56 ? `${rawTitle.slice(0, 55).trim()}… | ${SITE_NAME}` : `${rawTitle} | ${SITE_NAME}`;
  const description = article.excerpt[rawLang] || article.excerpt.en;

  return buildPageMetadata({
    lang: rawLang,
    path: `/resources/${slug}`,
    title: seoTitle,
    description,
    keywords: article.tags.map((t) => getTagLabel(t, rawLang)),
    ogImage: rendered?.firstImage || `/seo/${rawLang}/home.png`,
    type: "article",
    publishedTime: article.date,
  });
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang: rawLang, slug } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;

  const rendered = getRenderedArticle(slug, lang);
  if (!rendered) notFound();

  const dict = getDictionary(lang);
  const { article, html, headings, readingMinutes, firstImage } = rendered;
  const lp = (p: string) => localizePath(lang, p);
  const articleTitle = article.title[lang] || article.title.en;
  const articleExcerpt = article.excerpt[lang] || article.excerpt.en;

  // Topic-cluster related articles: rank by shared tags
  const relatedArticles = articles
    .filter((a) => a.slug !== slug)
    .map((a) => ({
      article: a,
      score: a.tags.filter((t) => article.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.article);

  return (
    <div className="flex-1 flex flex-col bg-bg-base text-primary selection:bg-orange/20">
      <JsonLd
        id="json-ld-article"
        data={buildArticleJsonLd({
          lang,
          slug,
          title: articleTitle,
          description: articleExcerpt,
          date: article.date,
          image: firstImage,
        })}
      />
      <JsonLd
        id="json-ld-breadcrumb"
        data={buildBreadcrumbJsonLd([
          { name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
          {
            name: dict.common.nav.resources,
            url: `${SITE_URL}${lp("/resources")}`,
          },
          {
            name: articleTitle,
            url: `${SITE_URL}${lp(`/resources/${slug}`)}`,
          },
        ])}
      />

      <div className="flex-1 w-full max-w-5xl mx-auto px-4 pt-8 pb-16 sm:pt-12 sm:pb-20 flex flex-col lg:flex-row gap-10 xl:gap-14">
        {/* Sticky Desktop TOC */}
        {headings.length > 0 && (
          <aside className="hidden lg:block w-[220px] shrink-0">
            <nav
              aria-label="Table of contents"
              className="sticky top-20 max-h-[calc(100vh-110px)] overflow-y-auto"
            >
              <h2 className="text-[11px] font-semibold text-secondary/70 mb-3 uppercase tracking-wider">
                {lang === "zh" ? "目录" : "On this page"}
              </h2>
              <ul className="space-y-2.5 text-[13px] pb-10 pr-3 border-l border-border-default/60 pl-3.5">
                {headings.map((h) => (
                  <li
                    key={h.id}
                    className={cn(
                      "line-clamp-2 leading-snug",
                      h.level === 3 && "pl-3 text-[12px]"
                    )}
                  >
                    <a
                      href={`#${h.id}`}
                      className="text-secondary hover:text-orange transition-colors"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}

        {/* Article Column */}
        <div className="flex-1 max-w-3xl w-full mx-auto lg:mx-0">
          <Link
            href={lp("/resources")}
            prefetch={false}
            className="inline-flex items-center gap-1 text-[13px] text-secondary hover:text-orange transition-colors mb-6 font-medium"
          >
            <ChevronLeft size={15} />
            {dict.common.resources.back}
          </Link>

          <header className="pb-6 mb-8 border-b border-border-default/60">
            <h1 className="text-2xl sm:text-3xl md:text-[34px] font-semibold text-primary mb-3.5 tracking-[-0.025em] leading-tight">
              {articleTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-secondary/80">
              <Link
                href={lp("/about")}
                prefetch={false}
                className="flex items-center gap-1 hover:text-orange transition-colors"
              >
                <User size={13} />
                <span>SVGDO Team</span>
              </Link>
              <span className="flex items-center gap-1 tabular-nums">
                <Calendar size={13} />
                <time dateTime={article.date}>{article.date}</time>
              </span>
              <span className="flex items-center gap-1 tabular-nums">
                <Clock size={13} />
                {lang === "zh"
                  ? `约 ${readingMinutes} 分钟`
                  : `${readingMinutes} min read`}
              </span>
              {article.tags.slice(0, 3).map((t) => (
                <span key={t} className="flex items-center gap-1 text-orange">
                  <Tag size={12} />
                  {getTagLabel(t, lang)}
                </span>
              ))}
            </div>
          </header>

          {/* SSR Rendered Markdown Body */}
          <article
            className="prose prose-slate dark:prose-invert max-w-none prose-headings:scroll-mt-20 prose-headings:tracking-tight prose-a:text-orange prose-pre:rounded-xl prose-img:rounded-xl"
            dangerouslySetInnerHTML={{ __html: html }}
          />

          {/* Google AdSense Unit (restored from original ArticlePage) */}
          <AdSenseUnit adSlot="2586065619" />

          {/* Bottom Editor CTA */}
          <div className="my-12 rounded-2xl border border-border-default/80 bg-bg- p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-semibold text-primary mb-1">
                {lang === "zh" ? "立即在线免费试用 SVGDO" : "Try SVGDO Free in Your Browser"}
              </h2>
              <p className="text-[13px] text-secondary">
                {lang === "zh"
                  ? "100% 本地运行，即时编辑、压缩 SVG 并导出高清透明 PNG。"
                  : "Edit, optimize, and convert SVG to high-res PNG 100% locally with zero uploads."}
              </p>
            </div>
            <Link
              href={lp("")}
              prefetch={false}
              className="emil-press shrink-0 px-5 py-2.5 rounded-full bg-orange hover:bg-orange-hover text-white text-[13.5px] font-semibold transition-colors"
            >
              {dict.common.nav.backToEditor}
            </Link>
          </div>

          {/* Topic-Cluster Related Articles */}
          {relatedArticles.length > 0 && (
            <section className="pt-8 border-t border-border-default/60">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[13px] font-semibold uppercase tracking-wider text-secondary/80">
                  {lang === "zh" ? "相关延伸阅读" : "Related Guides"}
                </h2>
                <Link
                  href={lp("/resources")}
                  prefetch={false}
                  className="text-[13px] font-medium text-orange hover:underline"
                >
                  {dict.common.resources.browse}
                </Link>
              </div>
              <div className="divide-y divide-border-default/60 border-y border-border-default/60">
                {relatedArticles.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={lp(`/resources/${rel.slug}`)}
                    prefetch={false}
                    className="group flex items-center justify-between gap-4 py-3.5 hover:text-orange transition-colors"
                  >
                    <span className="text-[14px] font-medium text-primary group-hover:text-orange truncate">
                      {rel.title[lang] || rel.title.en}
                    </span>
                    <ChevronRight
                      size={15}
                      className="shrink-0 text-secondary group-hover:text-orange group-hover:translate-x-0.5 transition-all"
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <SiteFooter
        lang={lang}
        labels={{
          resources: dict.common.nav.resources,
          about: dict.common.nav.about,
          privacy: dict.common.nav.privacy,
          terms: dict.common.nav.terms,
          localTrust: lang === "zh" ? "100% 浏览器本地运行" : "100% Client-Side Privacy",
        }}
      />
    </div>
  );
}
