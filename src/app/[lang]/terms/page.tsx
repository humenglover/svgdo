import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getDictionary, isLocale, localizePath, SITE_URL, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/seo/JsonLd";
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
  const terms = dict.pages.terms;

  return buildPageMetadata({
    lang: rawLang,
    path: "/terms",
    title: `${terms.title} | ${SITE_NAME}`,
    description: terms.intro.slice(0, 155),
    ogImage: `/seo/${rawLang}/terms.png`,
  });
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const dict = getDictionary(lang);
  const terms = dict.pages.terms;
  const lp = (p: string) => localizePath(lang, p);

  return (
    <div className="flex-1 flex flex-col bg-bg-base text-primary">
      <JsonLd
        id="json-ld-breadcrumb"
        data={buildBreadcrumbJsonLd([
          { name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
          { name: terms.title, url: `${SITE_URL}${lp("/terms")}` },
        ])}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-10 pb-20">
        <Link
          href={lp("")}
          prefetch={false}
          className="inline-flex items-center gap-1 text-[13px] text-secondary hover:text-orange transition-colors mb-6 font-medium"
        >
          <ChevronLeft size={15} />
          {terms.back}
        </Link>

        <header className="pb-6 mb-8 border-b border-border-default/60 space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-primary">
            {terms.title}
          </h1>
          <p className="text-[13px] text-secondary">{terms.lastUpdated}</p>
        </header>

        <p className="text-[15px] text-secondary leading-relaxed mb-10">{terms.intro}</p>

        <div className="space-y-8">
          {terms.sections.map((section, idx) => (
            <section key={idx} className="space-y-2.5">
              <h2 className="text-[19px] font-semibold text-primary tracking-tight">
                {section.title}
              </h2>
              <p className="text-[14.5px] text-secondary leading-relaxed">{section.desc}</p>
            </section>
          ))}
        </div>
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
