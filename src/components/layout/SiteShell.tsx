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
    <div className="min-h-screen flex flex-col bg-bg-base text-primary">
      {/* Top Glass Header — PictKit Apple-style */}
      <header className="sticky top-0 z-40 h-14 w-full border-b border-border-default/70 bg-bg-base/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Brand + Primary Nav */}
          <div className="flex items-center gap-6 h-full">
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
                    <div className="rounded-2xl border border-border-default/80 bg-bg-raised/95 backdrop-blur-xl shadow-xl p-2 space-y-1">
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
                                ? "bg-blue-muted text-blue"
                                : "hover:bg-bg-subtle text-primary"
                            )}
                          >
                            <div className="w-8 h-8 rounded-lg bg-bg-subtle flex items-center justify-center shrink-0 mt-0.5 text-blue">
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

          {/* Right: Language Switcher + Theme Toggle + Mobile Menu */}
          <div className="flex items-center gap-1.5">
            {/* 5-Language Switcher */}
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
                <div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-border-default/80 bg-bg-raised/95 backdrop-blur-xl shadow-lg p-1.5 z-50">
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
                            ? "bg-blue-muted text-blue font-semibold"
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

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="emil-press w-8 h-8 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
              aria-label={labels.darkMode}
              title={labels.darkMode}
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="md:hidden emil-press w-8 h-8 rounded-full flex items-center justify-center text-secondary hover:text-primary hover:bg-bg-subtle transition-colors"
              aria-label="Menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-b border-border-default bg-bg-base px-4 py-4 space-y-4 shadow-xl">
            <div className="space-y-1">
              <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                {labels.tools}
              </div>
              {tools.map((tool) => {
                const Icon = getToolIcon(tool.slug);
                return (
                  <Link
                    key={tool.slug}
                    href={lp(tool.path)}
                    prefetch={false}
                    className="flex items-center gap-3 px-2.5 py-2 rounded-xl hover:bg-bg-subtle text-[14px] font-medium text-primary"
                  >
                    <Icon size={16} className="text-blue" />
                    <span>{tool.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="border-t border-border-default/60 pt-3 flex flex-col gap-1">
              <Link
                href={lp("/resources")}
                prefetch={false}
                className="px-2.5 py-2 rounded-xl hover:bg-bg-subtle text-[14px] font-medium text-primary"
              >
                {labels.resources}
              </Link>
              <Link
                href={lp("/about")}
                prefetch={false}
                className="px-2.5 py-2 rounded-xl hover:bg-bg-subtle text-[14px] font-medium text-primary"
              >
                {labels.about}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">{children}</div>

      {/* Lightweight Cookie Consent Banner */}
      {showCookie && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 rounded-2xl border border-border-default bg-bg-raised/95 backdrop-blur-xl shadow-xl p-4">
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
              className="emil-press px-4 py-1.5 rounded-full bg-blue hover:bg-blue-hover text-white text-[12px] font-semibold transition-colors"
            >
              {labels.cookieAccept}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
