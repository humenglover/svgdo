import { SITE_NAME } from "@/constants/site";
import { type Locale, SITE_URL, getHtmlLang, localizePath } from "@/lib/i18n";

export function JsonLd({
  data,
  id,
}: {
  data: Record<string, unknown> | Record<string, unknown>[];
  id?: string;
}) {
  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function buildWebSiteJsonLd(lang: Locale, title: string, description: string) {
  const url = `${SITE_URL}${localizePath(lang, "")}`;
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${url}#website`,
    name: title,
    url,
    description,
    inLanguage: getHtmlLang(lang),
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon-192.png`,
        width: 192,
        height: 192,
      },
    },
  };
}

export function buildWebApplicationJsonLd(params: {
  lang: Locale;
  path: string;
  name: string;
  description: string;
  featureList?: string[];
}) {
  const url = `${SITE_URL}${localizePath(params.lang, params.path)}`;
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: params.name,
    description: params.description,
    url,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires a modern browser with JavaScript enabled",
    inLanguage: getHtmlLang(params.lang),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    ...(params.featureList ? { featureList: params.featureList } : {}),
  };
}

export function buildFaqJsonLd(faqs: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildArticleJsonLd(params: {
  lang: Locale;
  slug: string;
  title: string;
  description: string;
  date: string;
  image?: string;
}) {
  const url = `${SITE_URL}${localizePath(params.lang, `/resources/${params.slug}`)}`;
  const imageUrl = params.image
    ? params.image.startsWith("http")
      ? params.image
      : `${SITE_URL}${params.image}`
    : `${SITE_URL}/seo/${params.lang}/home.png`;

  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: params.title,
    description: params.description,
    url,
    image: imageUrl,
    datePublished: params.date,
    dateModified: params.date,
    inLanguage: getHtmlLang(params.lang),
    author: {
      "@type": "Organization",
      name: params.lang === "zh" ? "SVGDO 团队" : "SVGDO Editorial Team",
      url: `${SITE_URL}${localizePath(params.lang, "/about")}`,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon-192.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
  };
}
