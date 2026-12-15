import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articles, getTagLabel } from "@/data/articles";
import { getDictionary, isLocale, localizePath, SITE_URL, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { ResourcesListClient } from "@/components/resources/ResourcesListClient";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SITE_NAME } from "@/constants/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) return {};
  const dict = getDictionary(rawLang);
  const res = dict.common.resources;

  return buildPageMetadata({
    lang: rawLang,
    path: "/resources",
    title: `${res.seoTitle} | ${SITE_NAME}`,
    description: res.desc,
    ogImage: `/seo/${rawLang}/resources.png`,
  });
}

export default async function ResourcesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const dict = getDictionary(lang);
  const res = dict.common.resources;
  const lp = (p: string) => localizePath(lang, p);

  const uniqueTagKeys = Array.from(new Set(articles.flatMap((a) => a.tags)));
  const allTags = uniqueTagKeys.map((key) => ({
    key,
    label: getTagLabel(key, lang),
  }));

  const items = articles.map((a) => ({
    slug: a.slug,
    title: a.title[lang] || a.title.en,
    excerpt: a.excerpt[lang] || a.excerpt.en,
    date: a.date,
    tags: a.tags.map((key) => ({ key, label: getTagLabel(key, lang) })),
  }));

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: res.seoTitle,
    description: res.desc,
    url: `${SITE_URL}${lp("/resources")}`,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  return (
    <div className="flex-1 flex flex-col bg-bg-base text-primary">
      <JsonLd id="json-ld-collection" data={collectionSchema} />
      <JsonLd
        id="json-ld-breadcrumb"
        data={buildBreadcrumbJsonLd([
          { name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
          { name: res.hero, url: `${SITE_URL}${lp("/resources")}` },
        ])}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 pt-10 pb-16 sm:pt-14 sm:pb-20">
        <header className="mb-10 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl md:text-[34px] font-semibold text-primary tracking-[-0.025em] mb-3">
            {res.hero}
          </h1>
          <p className="text-[14.5px] text-secondary leading-relaxed">{res.desc}</p>
        </header>

        <ResourcesListClient
          lang={lang}
          items={items}
          allTags={allTags}
          labels={{
            search: res.search,
            all: res.all,
            empty: res.empty,
            read: res.read,
            sortDateDesc: res.sortDateDesc || "Newest first",
            sortDateAsc: res.sortDateAsc || "Oldest first",
            sortTitle: res.sortTitle || "Title A–Z",
          }}
        />
      </main>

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
