import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Shield, Zap, Sparkles, Mail, ArrowRight } from "lucide-react";
import { getDictionary, isLocale, localizePath, SITE_URL, type Locale } from "@/lib/i18n";
import { buildPageMetadata } from "@/lib/seo";
import { JsonLd, buildBreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { SiteFooter } from "@/components/layout/SiteFooter";
import ParticleBackground from "@/components/ParticleBackground";
import TechConstellation from "@/components/TechConstellation";
import { SITE_NAME } from "@/constants/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) return {};
  const dict = getDictionary(rawLang);
  const about = dict.pages.about;

  return buildPageMetadata({
    lang: rawLang,
    path: "/about",
    title: `${about.title} | ${SITE_NAME}`,
    description: about.subtitle,
    ogImage: `/seo/${rawLang}/about.png`,
  });
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const dict = getDictionary(lang);
  const about = dict.pages.about;
  const lp = (p: string) => localizePath(lang, p);

  const aboutSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: about.title,
    description: about.subtitle,
    url: `${SITE_URL}${lp("/about")}`,
    mainEntity: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      email: "mailto:shengqiangwang666@gmail.com",
    },
  };

  return (
    <div className="relative flex-1 flex flex-col bg-bg-base text-primary overflow-hidden">
      <ParticleBackground />
      <JsonLd id="json-ld-about" data={aboutSchema} />
      <JsonLd
        id="json-ld-breadcrumb"
        data={buildBreadcrumbJsonLd([
          { name: lang === "zh" ? "首页" : "Home", url: `${SITE_URL}${lp("")}` },
          { name: about.title, url: `${SITE_URL}${lp("/about")}` },
        ])}
      />

      <main className="relative z-10 flex-1 w-full max-w-4xl mx-auto px-4 pt-12 pb-20 space-y-12">
        <header className="space-y-3 border-b border-border pb-8">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-primary">
            {about.title}
          </h1>
          <p className="text-[16px] text-secondary leading-relaxed max-w-2xl">
            {about.subtitle}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-6 space-y-2.5 shadow-sm">
            <h2 className="text-[18px] font-semibold text-primary">{about.intent.title}</h2>
            <p className="text-[14px] text-secondary leading-relaxed">{about.intent.desc}</p>
          </div>
          <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-6 space-y-2.5 shadow-sm">
            <h2 className="text-[18px] font-semibold text-primary">{about.process.title}</h2>
            <p className="text-[14px] text-secondary leading-relaxed">{about.process.desc}</p>
          </div>
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="text-[20px] font-semibold text-primary mb-1.5">{about.tech.title}</h2>
            <p className="text-[14px] text-secondary">{about.tech.desc}</p>
          </div>

          {/* Restored Original Interactive Tech Constellation */}
          <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-4 shadow-sm overflow-hidden">
            <TechConstellation />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-5 space-y-2 shadow-sm">
              <Shield size={20} className="text-orange" />
              <h3 className="text-[15px] font-semibold text-primary">{about.features.privacy}</h3>
              <p className="text-[13px] text-secondary leading-relaxed">{about.features.privacyDesc}</p>
            </div>
            <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-5 space-y-2 shadow-sm">
              <Zap size={20} className="text-orange" />
              <h3 className="text-[15px] font-semibold text-primary">{about.features.performance}</h3>
              <p className="text-[13px] text-secondary leading-relaxed">{about.features.performanceDesc}</p>
            </div>
            <div className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-5 space-y-2 shadow-sm">
              <Sparkles size={20} className="text-orange" />
              <h3 className="text-[15px] font-semibold text-primary">{about.features.design}</h3>
              <p className="text-[13px] text-secondary leading-relaxed">{about.features.designDesc}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-bg-surface/85 backdrop-blur-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1.5">
            <h2 className="text-[18px] font-semibold text-primary">{about.contact.title}</h2>
            <p className="text-[13.5px] text-secondary max-w-xl leading-relaxed">
              {about.contact.desc}
            </p>
            <a
              href="mailto:shengqiangwang666@gmail.com"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-orange hover:underline pt-1"
            >
              <Mail size={15} />
              shengqiangwang666@gmail.com
            </a>
          </div>
          <Link
            href={lp("")}
            prefetch={false}
            className="emil-press shrink-0 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-orange hover:bg-orange-hover text-white text-[13.5px] font-semibold"
          >
            {dict.common.nav.backToEditor}
            <ArrowRight size={15} />
          </Link>
        </section>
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
