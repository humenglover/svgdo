import Link from "next/link";
import { getDictionary, localizePath, SITE_URL, type Locale } from "@/lib/i18n";
import { getToolBySlug, TOOL_CATALOG, type ToolCatalogEntry } from "@/config/toolCatalog";
import {
  JsonLd,
  buildWebSiteJsonLd,
  buildWebApplicationJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
} from "@/components/seo/JsonLd";
import { SvgEditorClient } from "@/components/editor/SvgEditorClient";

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

  // Pass only the needed translation slice to the client editor (PictKit pattern)
  const editorResources = {
    common: dict.common,
    pages: {
      svgConverter: dict.pages.svgConverter,
    },
  };

  const breadcrumbItems = isHome
    ? [{ name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` }]
    : [
        { name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
        { name: copy.h1, url: `${SITE_URL}${lp(entry.path)}` },
      ];

  return (
    <div className="relative w-full flex-1 flex flex-col min-h-0 bg-bg-base">
      {/* Structured Data (JSON-LD) */}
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

      {/* Lightweight semantic SSR SEO outline (exact PictKit ToolPageShell pattern) */}
      <article className="sr-only">
        <nav aria-label="Breadcrumb">
          <Link href={lp("")} prefetch={false}>
            {lang === "zh" ? "首页" : "Home"}
          </Link>
          {!isHome && (
            <>
              <span> / </span>
              <span>{copy.h1}</span>
            </>
          )}
        </nav>

        <h1>{copy.h1}</h1>
        <p>{copy.description}</p>

        <section>
          <h2>{copy.stepsTitle}</h2>
          {copy.steps.map((step, idx) => (
            <div key={idx}>
              <h3>{step.title}</h3>
              <p>{step.desc}</p>
            </div>
          ))}
        </section>

        {copy.faqs.length > 0 && (
          <section>
            <h2>{lang === "zh" ? "常见问题" : "Frequently Asked Questions"}</h2>
            {copy.faqs.map((faq, idx) => (
              <div key={idx}>
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </section>
        )}

        {relatedTools.length > 0 && (
          <section>
            <h2>{lang === "zh" ? "相关 SVG 工具" : "Related SVG Tools"}</h2>
            <ul>
              {relatedTools.map((rel) => (
                <li key={rel.slug}>
                  <Link href={lp(rel.path)} prefetch={false}>
                    {rel.copy[lang].name}
                  </Link>
                  <span> - {rel.copy[lang].shortDesc}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      {/* Full Original Apple-Style Interactive SVGDO Editor */}
      <SvgEditorClient
        lang={lang}
        resources={editorResources}
        presetMode={entry.presetMode}
      />
    </div>
  );
}
