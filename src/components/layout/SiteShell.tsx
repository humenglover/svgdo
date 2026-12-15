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
  Languages,
  Check,
  Sparkles,
  Image as ImageIcon,
  Zap,
  Eye,
} from "lucide-react";
import { cn } from "@/utils";
import { useTheme } from "@/contexts/ThemeContext";
import { SvgdoLogo } from "@/components/SvgdoLogo";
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
  language: string;
  theme: string;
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

function getToolIcon(slug: string) {
  switch (slug) {
    case "svg-to-png":
      return ImageIcon;
    case "svg-optimizer":
      return Zap;
    case "svg-viewer":
      return Eye;
    default:
      return Sparkles;
  }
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
  const [toolsOpen, setToolsOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showCookie, setShowCookie] = useState(false);

  const toolsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToolsOpen(false);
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
  const isToolActive = tools.some((t) => pathname === lp(t.path));

  const openToolsMenu = () => {
    if (toolsTimer.current) clearTimeout(toolsTimer.current);
    setToolsOpen(true);
  };
  const closeToolsMenu = () => {
    toolsTimer.current = setTimeout(() => setToolsOpen(false), 180);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-bg-base text-primary">
      {/* Top Apple Glass Header (56px — identical to PictKit) */}
      <header className="sticky top-0 z-40 h-14 w-full border-b border-border bg-bg-base/80 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Mobile Hamburger + Brand + Primary Nav */}
          <div className="flex items-center gap-3 md:gap-6 h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden emil-press w-9 h-9 -ml-1.5 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <Link
              href={lp("")}
              prefetch={false}
              className="flex items-center text-primary hover:opacity-85 transition-opacity shrink-0"
              aria-label="SVGDO Home"
            >
              <SvgdoLogo className="h-7 w-auto" />
            </Link>

            <nav className="hidden md:flex items-center gap-1 h-full" aria-label="Main navigation">
              {/* Tools Dropdown */}
              <div
                className="relative h-full flex items-center"
                onMouseEnter={openToolsMenu}
                onMouseLeave={closeToolsMenu}
              >
                <button
                  type="button"
                  onClick={() => setToolsOpen((v) => !v)}
                  className={cn(
                    "flex items-center gap-1.5 px-3.5 py-1.5 text-[14px] font-medium rounded-full transition-colors",
                    toolsOpen || isToolActive
                      ? "text-primary bg-bg-subtle"
                      : "text-secondary hover:text-primary hover:bg-bg-subtle"
                  )}
                >
                  {labels.tools}
                  <ChevronDown
                    size={14}
                    className={cn("transition-transform duration-200", toolsOpen && "rotate-180")}
                  />
                </button>

                {toolsOpen && (
                  <div
                    onMouseEnter={openToolsMenu}
                    onMouseLeave={closeToolsMenu}
                    className="absolute left-0 top-full pt-2 w-[340px] z-50"
                  >
                    <div className="rounded-2xl border border-border bg-bg-raised/95 backdrop-blur-xl shadow-xl p-2 space-y-1">
                      {tools.map((tool) => {
                        const Icon = getToolIcon(tool.slug);
                        const href = lp(tool.path);
                        const active = pathname === href;
                        return (
                          <Link
                            key={tool.slug}
                            href={href}
                            prefetch={false}
                            className={cn(
                              "flex items-start gap-3 p-2.5 rounded-xl transition-colors",
                              active
                                ? "bg-orange-muted text-orange"
                                : "hover:bg-bg-subtle text-primary"
                            )}
                          >
                            <div
                              className={cn(
                                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                active ? "bg-orange text-white" : "bg-bg-subtle text-orange"
                              )}
                            >
                              <Icon size={16} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-semibold leading-snug">
                                {tool.name}
                              </div>
                              <div className="text-[12px] text-secondary line-clamp-1 mt-0.5">
                                {tool.shortDesc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <Link
                href={lp("/resources")}
                prefetch={false}
                className={cn(
                  "px-3.5 py-1.5 text-[14px] font-medium rounded-full transition-colors",
                  pathname.startsWith(lp("/resources"))
                    ? "text-primary bg-bg-subtle"
                    : "text-secondary hover:text-primary hover:bg-bg-subtle"
                )}
              >
                {labels.resources}
              </Link>

              <Link
                href={lp("/about")}
                prefetch={false}
                className={cn(
                  "px-3.5 py-1.5 text-[14px] font-medium rounded-full transition-colors",
                  pathname === lp("/about")
                    ? "text-primary bg-bg-subtle"
                    : "text-secondary hover:text-primary hover:bg-bg-subtle"
                )}
              >
                {labels.about}
              </Link>
            </nav>
          </div>

          {/* Right: Language Switcher + Theme Toggle */}
          <div className="flex items-center gap-1.5">
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => setLangOpen((v) => !v)}
                className="emil-press flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[13px] font-medium text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
                aria-label={labels.language}
              >
                <Languages size={15} />
                <span className="hidden sm:inline">{LOCALE_CONFIG[lang].shortLabel}</span>
                <ChevronDown size={12} className={cn("transition-transform", langOpen && "rotate-180")} />
              </button>

              {langOpen && (
                <div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-border bg-bg-raised/95 backdrop-blur-xl shadow-lg p-1.5 z-50">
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
                          "flex items-center justify-between px-3 py-1.5 rounded-lg text-[13px] transition-colors",
                          active
                            ? "bg-orange-muted text-orange font-semibold"
                            : "text-primary hover:bg-bg-subtle"
                        )}
                      >
                        <span>{cfg.label}</span>
                        {active && <Check size={14} />}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              className="emil-press w-8 h-8 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
              aria-label={labels.darkMode}
              title={labels.darkMode}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Apple-Style Slide-In Mobile Drawer (exact PictKit drawer physics) */}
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
          "fixed top-0 left-0 h-[100dvh] w-[290px] max-w-[82vw] bg-bg-surface z-50 shadow-2xl flex flex-col transition-transform md:hidden",
          mobileOpen ? "duration-[360ms] translate-x-0" : "duration-[240ms] -translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-5 h-14 border-b border-border shrink-0">
          <Link href={lp("")} prefetch={false} onClick={() => setMobileOpen(false)}>
            <SvgdoLogo className="h-6 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="emil-press p-1.5 rounded-full hover:bg-bg-subtle text-secondary"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <div className="space-y-1">
            <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-secondary">
              {labels.tools}
            </div>
            {tools.map((tool) => {
              const Icon = getToolIcon(tool.slug);
              const href = lp(tool.path);
              const active = pathname === href;
              return (
                <Link
                  key={tool.slug}
                  href={href}
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "emil-press flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14.5px] font-medium transition-colors",
                    active ? "bg-orange-muted text-orange font-semibold" : "text-primary hover:bg-bg-subtle"
                  )}
                >
                  <Icon size={17} className="text-orange shrink-0" />
                  <span>{tool.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="border-t border-border pt-4 space-y-1">
            <Link
              href={lp("/resources")}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className="emil-press block px-3 py-2.5 rounded-xl text-[14.5px] font-medium text-primary hover:bg-bg-subtle"
            >
              {labels.resources}
            </Link>
            <Link
              href={lp("/about")}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className="emil-press block px-3 py-2.5 rounded-xl text-[14.5px] font-medium text-primary hover:bg-bg-subtle"
            >
              {labels.about}
            </Link>
            <Link
              href={lp("/privacy")}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className="emil-press block px-3 py-2.5 rounded-xl text-[14.5px] font-medium text-secondary hover:bg-bg-subtle"
            >
              Privacy
            </Link>
            <Link
              href={lp("/terms")}
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className="emil-press block px-3 py-2.5 rounded-xl text-[14.5px] font-medium text-secondary hover:bg-bg-subtle"
            >
              Terms
            </Link>
          </div>
        </div>

        <div className="border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] flex items-center justify-between">
          <span className="text-[12.5px] text-secondary">{labels.theme}</span>
          <button
            type="button"
            onClick={toggleTheme}
            className="emil-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-bg-subtle text-[12.5px] font-medium text-primary"
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-0">{children}</div>

      {/* Cookie Consent Banner */}
      {showCookie && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-2xl border border-border bg-bg-raised/95 backdrop-blur-xl shadow-xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="text-[12.5px] text-secondary leading-relaxed mb-3">
            {labels.cookieMsg}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Link
              href={lp("/privacy")}
              prefetch={false}
              className="px-3 py-1.5 rounded-full text-[12px] font-medium text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
            >
              {labels.cookieLearnMore}
            </Link>
            <button
              type="button"
              onClick={acceptCookie}
              className="emil-press px-4 py-1.5 rounded-full bg-orange hover:bg-orange-hover text-white text-[12px] font-semibold transition-colors"
            >
              {labels.cookieAccept}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
