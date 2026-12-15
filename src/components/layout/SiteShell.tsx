"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  Globe,
  Check,
  Sparkles,
  BookOpen,
  Info,
} from "lucide-react";
import { cn } from "@/utils";
import { useTheme } from "@/contexts/ThemeContext";
import { SvgdoLogo } from "@/components/SvgdoLogo";
import { NavigationProgress } from "@/components/layout/NavigationProgress";
import { LOCALES, LOCALE_CONFIG, localizePath, type Locale } from "@/lib/i18n";

export interface NavToolItem {
  slug: string;
  path: string;
  name: string;
  shortDesc: string;
}

export interface SiteShellLabels {
  tools: string;
  resources: string;
  about: string;
  privacy: string;
  terms: string;
  language: string;
  theme: string;
  light: string;
  dark: string;
  darkMode: string;
  cookieMsg: string;
  cookieAccept: string;
  cookieLearnMore: string;
}

export interface SiteShellProps {
  lang: Locale;
  tools: NavToolItem[];
  labels: SiteShellLabels;
  children: React.ReactNode;
}

function getLangHref(pathname: string, targetLang: Locale): string {
  const stripped = pathname
    .replace(/^\/(en|zh|ja|ko|es)(?=\/|$)/, "")
    .replace(/\/+$/, "");
  return stripped ? `/${targetLang}${stripped}` : `/${targetLang}`;
}

export function SiteShell({ lang, tools, labels, children }: SiteShellProps) {
  const pathname = usePathname() || `/${lang}`;
  const { theme, toggleTheme } = useTheme();
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showCookie, setShowCookie] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLangOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    try {
      const accepted = localStorage.getItem("svgdo_cookie_consent");
      if (!accepted) setShowCookie(true);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const acceptCookie = () => {
    setShowCookie(false);
    try {
      localStorage.setItem("svgdo_cookie_consent", "accepted");
    } catch {
      // ignore
    }
  };

  const lp = (p: string) => localizePath(lang, p);
  const primaryToolName = tools[0]?.name || labels.tools;
  const isEditorActive =
    pathname === lp("") ||
    pathname === lp("/svg-to-png") ||
    pathname === lp("/svg-optimizer") ||
    pathname === lp("/svg-viewer");

  return (
    <div className="min-h-[100dvh] flex flex-col bg-white dark:bg-black text-[#1d1d1f] dark:text-[#f5f5f7] font-sans">
      <NavigationProgress />
      {/* Apple Translucent Frosted Glass Header */}
      <header className="sticky top-0 z-40 h-[56px] md:h-[60px] w-full bg-white/80 dark:bg-black/80 backdrop-blur-[20px] backdrop-saturate-[180%] border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <div className="max-w-7xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-4">
          {/* Left: Brand + Clean 3-Item Nav */}
          <div className="flex items-center gap-3 md:gap-8 h-full">
            <Link
              href={lp("")}
              prefetch={false}
              className="flex items-center text-[#1d1d1f] dark:text-white hover:opacity-85 transition-opacity shrink-0"
              aria-label="SVGDO Home"
            >
              <SvgdoLogo className="h-[24px] md:h-[26px] w-auto" />
            </Link>

            <nav className="hidden md:flex items-center gap-1.5 h-full" aria-label="Main navigation">
              <Link
                href={lp("")}
                prefetch={false}
                className={cn(
                  "px-3.5 py-1.5 text-[14px] font-semibold rounded-full transition-colors",
                  isEditorActive
                    ? "text-[#1d1d1f] dark:text-white bg-[#f5f5f7] dark:bg-white/[0.08]"
                    : "text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
                )}
              >
                {primaryToolName}
              </Link>

              <Link
                href={lp("/resources")}
                prefetch={false}
                className={cn(
                  "px-3.5 py-1.5 text-[14px] font-semibold rounded-full transition-colors",
                  pathname.startsWith(lp("/resources"))
                    ? "text-[#1d1d1f] dark:text-white bg-[#f5f5f7] dark:bg-white/[0.08]"
                    : "text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
                )}
              >
                {labels.resources}
              </Link>

              <Link
                href={lp("/about")}
                prefetch={false}
                className={cn(
                  "px-3.5 py-1.5 text-[14px] font-semibold rounded-full transition-colors",
                  pathname === lp("/about")
                    ? "text-[#1d1d1f] dark:text-white bg-[#f5f5f7] dark:bg-white/[0.08]"
                    : "text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
                )}
              >
                {labels.about}
              </Link>
            </nav>
          </div>

          {/* Right: Language Switcher + Theme Toggle + Mobile Menu */}
          <div className="flex items-center gap-1.5">
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => setLangOpen((v) => !v)}
                className="emil-press flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08] transition-colors"
                aria-label={labels.language}
              >
                <Globe size={15} />
                <span className="text-[12.5px] font-semibold">{LOCALE_CONFIG[lang].shortLabel}</span>
                <ChevronDown size={12} className={cn("transition-transform", langOpen && "rotate-180")} />
              </button>

              {langOpen && (
                <div className="absolute right-0 top-full mt-2 w-40 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1c1c1e] shadow-[0_12px_36px_rgba(0,0,0,0.16)] p-1.5 z-50">
                  {LOCALES.map((loc) => {
                    const cfg = LOCALE_CONFIG[loc];
                    const active = loc === lang;
                    return (
                      <Link
                        key={loc}
                        href={getLangHref(pathname, loc)}
                        prefetch={false}
                        onClick={() => {
                          try {
                            localStorage.setItem("lang", loc);
                          } catch {
                            // ignore
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between px-3 py-2 rounded-xl text-[13px] transition-colors",
                          active
                            ? "bg-[#f5f5f7] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white font-semibold"
                            : "text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
                        )}
                      >
                        <span>{cfg.label}</span>
                        {active && <Check size={14} className="text-orange" />}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="emil-press w-9 h-9 rounded-full flex items-center justify-center text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08] transition-colors"
              aria-label={labels.darkMode}
              title={labels.darkMode}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden emil-press w-9 h-9 rounded-full flex items-center justify-center text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08] transition-colors"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Clean Minimal Apple Slide-In Mobile Drawer */}
      <div
        style={{ transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)" }}
        className={cn(
          "fixed inset-0 bg-black/35 backdrop-blur-[2px] z-50 transition-opacity md:hidden",
          mobileOpen ? "duration-300 opacity-100 pointer-events-auto" : "duration-200 opacity-0 pointer-events-none"
        )}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        style={{ transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)" }}
        className={cn(
          "fixed top-0 left-0 h-[100dvh] w-[270px] max-w-[80vw] bg-white dark:bg-[#1c1c1e] z-50 shadow-2xl flex flex-col transition-transform md:hidden",
          mobileOpen ? "duration-300 translate-x-0" : "duration-200 -translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-5 h-14 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
          <Link href={lp("")} prefetch={false} onClick={() => setMobileOpen(false)}>
            <SvgdoLogo className="h-6 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="emil-press w-8 h-8 rounded-full bg-[#f5f5f7] dark:bg-white/10 flex items-center justify-center text-secondary"
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
          <Link
            href={lp("")}
            prefetch={false}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "emil-press flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium transition-colors",
              isEditorActive
                ? "bg-[#f5f5f7] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white font-semibold"
                : "text-[#1d1d1f] dark:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
            )}
          >
            <Sparkles size={17} className="text-orange shrink-0" />
            <span>{primaryToolName}</span>
          </Link>

          <Link
            href={lp("/resources")}
            prefetch={false}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "emil-press flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium transition-colors",
              pathname.startsWith(lp("/resources"))
                ? "bg-[#f5f5f7] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white font-semibold"
                : "text-[#1d1d1f] dark:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
            )}
          >
            <BookOpen size={17} className="text-secondary shrink-0" />
            <span>{labels.resources}</span>
          </Link>

          <Link
            href={lp("/about")}
            prefetch={false}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "emil-press flex items-center gap-3 px-3.5 py-3 rounded-xl text-[15px] font-medium transition-colors",
              pathname === lp("/about")
                ? "bg-[#f5f5f7] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white font-semibold"
                : "text-[#1d1d1f] dark:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
            )}
          >
            <Info size={17} className="text-secondary shrink-0" />
            <span>{labels.about}</span>
          </Link>

          <div className="my-3 border-t border-black/[0.06] dark:border-white/[0.08]" />

          <Link
            href={lp("/privacy")}
            prefetch={false}
            onClick={() => setMobileOpen(false)}
            className="emil-press block px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-secondary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
          >
            {labels.privacy}
          </Link>
          <Link
            href={lp("/terms")}
            prefetch={false}
            onClick={() => setMobileOpen(false)}
            className="emil-press block px-3.5 py-2.5 rounded-xl text-[14px] font-medium text-secondary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06]"
          >
            {labels.terms}
          </Link>
        </nav>

        <div className="border-t border-black/[0.06] dark:border-white/[0.08] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center justify-between">
          <span className="text-[12.5px] text-secondary">{labels.theme}</span>
          <button
            type="button"
            onClick={toggleTheme}
            className="emil-press inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f5f5f7] dark:bg-white/[0.1] text-[12.5px] font-semibold text-[#1d1d1f] dark:text-white"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === "dark" ? labels.light : labels.dark}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">{children}</div>

      {/* Solid Opaque Apple Cookie Consent Bar */}
      {showCookie && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-2xl border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-[#1c1c1e] shadow-[0_16px_48px_rgba(0,0,0,0.16)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="text-[12.5px] text-secondary leading-relaxed mb-3">
            {labels.cookieMsg}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Link
              href={lp("/privacy")}
              prefetch={false}
              className="px-3.5 py-1.5 rounded-full text-[12px] font-medium text-secondary hover:text-[#1d1d1f] dark:hover:text-white hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08] transition-colors"
            >
              {labels.cookieLearnMore}
            </Link>
            <button
              type="button"
              onClick={acceptCookie}
              className="emil-press px-4 py-1.5 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-[12px] font-semibold transition-opacity hover:opacity-90"
            >
              {labels.cookieAccept}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
