import type { Viewport } from "next";
import "../globals.css";
import { notFound } from "next/navigation";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { DocumentHeadAssets, AdSenseScript } from "@/components/layout/DocumentHeadScripts";
import { SiteShell } from "@/components/layout/SiteShell";
import { TOOL_CATALOG } from "@/config/toolCatalog";
import { getUiStrings } from "@/lib/uiStrings";
import { LOCALES, isLocale, getDictionary, getHtmlLang, type Locale } from "@/lib/i18n";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export default async function LangLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  if (!isLocale(rawLang)) notFound();
  const lang: Locale = rawLang;
  const locales = LOCALES.map((lang) => {
    const dict = getDictionary(lang);

    const tools = TOOL_CATALOG.map((t) => ({
      slug: t.slug,
      path: t.path,
      name: t.copy[lang].name,
      title: t.copy[lang].title,
    }));

    const ui = getUiStrings(lang);
    const labels = {
      tools: ui.tools,
      resources: dict.common.nav.resources || "Resources",
      about: dict.common.nav.about || "About",
      privacy: dict.common.nav.privacy || "Privacy Policy",
      terms: dict.common.nav.terms || "Terms of Service",
      language: dict.common.language || "Language",
      theme: dict.common.theme || "Theme",
      light: dict.common.light || "Light",
      dark: dict.common.dark || "Dark",
      darkMode: dict.common.darkMode || "Dark Mode",
      cookieMsg: dict.common.cookieConsent.msg,
      cookieAccept: dict.common.cookieConsent.accept,
      cookieLearnMore: dict.common.cookieConsent.learnMore,
    };

    return { lang, tools, labels };
  });
  return (
    <html lang={getHtmlLang(lang)} suppressHydrationWarning>
      <head>
        <DocumentHeadAssets />
      </head>
      <body className="bg-bg-base text-primary font-sans antialiased">
        <AdSenseScript />
        <ThemeProvider>
          <SiteShell lang={lang} locales={locales}>
            {children}
          </SiteShell>
          <Toaster
            position="top-center"
            containerStyle={{ top: "calc(66px + env(safe-area-inset-top))" }}
            toastOptions={{
              duration: 2200,
              style: { background: "var(--ink)", color: "var(--paper)", fontSize: 14 },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
