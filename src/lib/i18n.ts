import en from "@/locales/en";
import zh from "@/locales/zh";
import ja from "@/locales/ja";
import ko from "@/locales/ko";
import es from "@/locales/es";

export type Locale = "en" | "zh" | "ja" | "ko" | "es";
export const LOCALES: readonly Locale[] = ["en", "zh", "ja", "ko", "es"] as const;
export const DEFAULT_LOCALE: Locale = "en";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://svgdo.com").replace(/\/+$/, "");

export type Dictionary = typeof en;

const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  zh: zh as unknown as Dictionary,
  ja: ja as unknown as Dictionary,
  ko: ko as unknown as Dictionary,
  es: es as unknown as Dictionary,
};

export const LOCALE_CONFIG: Record<
  Locale,
  {
    code: Locale;
    label: string;
    shortLabel: string;
    htmlLang: string;
    hreflang: string;
    ogLocale: string;
  }
> = {
  en: { code: "en", label: "English", shortLabel: "EN", htmlLang: "en", hreflang: "en", ogLocale: "en_US" },
  zh: { code: "zh", label: "简体中文", shortLabel: "中文", htmlLang: "zh-CN", hreflang: "zh-CN", ogLocale: "zh_CN" },
  ja: { code: "ja", label: "日本語", shortLabel: "日本語", htmlLang: "ja", hreflang: "ja", ogLocale: "ja_JP" },
  ko: { code: "ko", label: "한국어", shortLabel: "한국어", htmlLang: "ko", hreflang: "ko", ogLocale: "ko_KR" },
  es: { code: "es", label: "Español", shortLabel: "ES", htmlLang: "es", hreflang: "es", ogLocale: "es_ES" },
};

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

export function getDictionary(lang: Locale): Dictionary {
  return DICTIONARIES[lang] || DICTIONARIES.en;
}

/**
 * Returns a canonical localized path WITHOUT trailing slash.
 * e.g. localizePath("en", "/") -> "/en"
 *      localizePath("zh", "/svg-to-png") -> "/zh/svg-to-png"
 */
export function localizePath(lang: Locale, routePath: string = ""): string {
  const clean = routePath.replace(/^\/+|\/+$/g, "");
  return clean ? `/${lang}/${clean}` : `/${lang}`;
}

export function getHtmlLang(lang: Locale): string {
  return LOCALE_CONFIG[lang].htmlLang;
}

export function getOgLocale(lang: Locale): string {
  return LOCALE_CONFIG[lang].ogLocale;
}
