'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Check, ChevronDown, ChevronRight, Globe2, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react'
import { NavigationProgress } from './NavigationProgress'
import { SvgdoLogo } from '../SvgdoLogo'
import { PwaProvider, PwaInstallButton } from '../pwa/PwaSupport'
import { useTheme } from '@/contexts/ThemeContext'
import { LOCALES, LOCALE_CONFIG, localizePath, type Locale } from '@/lib/i18n'

export interface NavToolItem {
  slug: string
  path: string
  name: string
  title: string
}
export interface SiteShellLabels {
  tools: string
  resources: string
  about: string
  privacy: string
  terms: string
  language: string
  theme: string
  light: string
  dark: string
  darkMode: string
  cookieMsg: string
  cookieAccept: string
  cookieLearnMore: string
}
interface SiteCopy {
  lang: Locale
  tools: NavToolItem[]
  labels: SiteShellLabels
}
export interface SiteShellProps {
  lang: Locale
  locales: SiteCopy[]
  children: React.ReactNode
}
const Site = createContext<(SiteCopy & { studio: boolean }) | null>(null)
export const useSiteLocale = () => useContext(Site)!.lang

export function LanguageSwitch() {
  const { lang, labels, studio } = useContext(Site)!
  const path = usePathname() || '/' + lang
  return (
    <label className="language-switch" title={labels.language}>
      <Globe2 />
      <span>{LOCALE_CONFIG[lang].shortLabel}</span>
      <ChevronDown size={13} />
      <select
        aria-label={labels.language}
        value={lang}
        onChange={(event) => {
          const next = event.target.value
          try {
            localStorage.setItem('lang', next)
          } catch {}
          const target = '/' + next + path.slice(lang.length + 1) + location.search + location.hash
          // Localize the open workspace without discarding edits or persisting the drawing.
          if (studio) window.history.replaceState(null, '', target)
          else location.assign(target)
        }}
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_CONFIG[code].label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme()
  const { labels } = useContext(Site)!
  const title = theme === 'dark' ? labels.light : labels.dark
  return (
    <button type="button" className="control" aria-label={title} title={title} onClick={toggleTheme}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  )
}

export function SiteLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { lang, labels, tools } = useContext(Site)!
  const path = usePathname() || '/' + lang
  const links = [
    ...tools.map((t) => [t.path, t.name]),
    ...['resources', 'about', 'privacy', 'terms'].map((k) => ['/' + k, labels[k as keyof SiteShellLabels]]),
  ]
  return (
    <div className="site-links">
      {links.map(([route, title]) => {
        const href = localizePath(lang, route)
        return (
          <a href={href} key={route} onClick={onNavigate}>
            {title}
            {path === href ? <Check /> : <ChevronRight />}
          </a>
        )
      })}
      <PwaInstallButton lang={lang} onDone={onNavigate} />
      <div>
        <LanguageSwitch />
        <ThemeSwitch />
      </div>
    </div>
  )
}

export function SiteShell({ lang: initial, locales, children }: SiteShellProps) {
  const path = usePathname() || '/' + initial
  const current = path.split('/')[1]
  const { lang, tools, labels } =
    locales.find((l) => l.lang === current) || locales.find((l) => l.lang === initial)!
  const [menu, setMenu] = useState(false)
  const [cookie, setCookie] = useState(false)
  const lp = (route: string) => localizePath(lang, route)
  const tool = tools.find((t) => lp(t.path) === path.replace(/\/+$/, ''))
  const studio = !!tool
  useEffect(() => {
    if (tool) {
      document.documentElement.lang = LOCALE_CONFIG[lang].htmlLang
      document.title = tool.title
    }
  }, [lang, tool])
  useEffect(() => {
    try {
      setCookie(!localStorage.getItem('svgdo_cookie_consent'))
    } catch {}
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('studio-lock', studio)
    if (!studio) return
    const resetScroll = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0)
    }
    resetScroll()
    const vv = window.visualViewport
    const syncViewport = () => {
      if (vv) {
        document.documentElement.style.setProperty('--app-h', `${Math.round(vv.height)}px`)
      }
      resetScroll()
    }
    syncViewport()
    vv?.addEventListener('resize', syncViewport)
    vv?.addEventListener('scroll', resetScroll)
    window.addEventListener('scroll', resetScroll, { passive: true })
    window.addEventListener('focusout', resetScroll)
    return () => {
      document.documentElement.classList.remove('studio-lock')
      document.documentElement.style.removeProperty('--app-h')
      vv?.removeEventListener('resize', syncViewport)
      vv?.removeEventListener('scroll', resetScroll)
      window.removeEventListener('scroll', resetScroll)
      window.removeEventListener('focusout', resetScroll)
    }
  }, [studio])
  useEffect(() => setMenu(false), [path])
  function accept() {
    setCookie(false)
    try {
      localStorage.setItem('svgdo_cookie_consent', 'accepted')
    } catch {}
  }
  return (
    <PwaProvider>
      <Site.Provider value={{ lang, tools, labels, studio }}>
        <div className={studio ? 'site studio-site' : 'site reading'}>
        <NavigationProgress />
        {!studio && (
          <header className="masthead">
            <a aria-label="SVGDO" href={lp('')}>
              <SvgdoLogo />
            </a>
            <nav>
              {[
                [tools[0].name, ''],
                [labels.resources, '/resources'],
                [labels.about, '/about'],
              ].map(([title, route]) => (
                <a
                  key={route}
                  href={lp(route)}
                  aria-current={path.startsWith(lp(route)) && route ? 'page' : undefined}
                >
                  {title}
                </a>
              ))}
            </nav>
            <LanguageSwitch />
            <ThemeSwitch />
            <button className="control" aria-label={labels.tools} onClick={() => setMenu(!menu)}>
              {menu ? <X /> : <Menu />}
            </button>
            {menu && (
              <>
                <button className="menu-dismiss" aria-label="Close" onClick={() => setMenu(false)} />
                <SiteLinks onNavigate={() => setMenu(false)} />
              </>
            )}
          </header>
        )}
        {children}
        {cookie && (
          <aside className="consent">
            <ShieldCheck size={16} />
            <p>
              {lang === 'zh'
                ? '我们使用 Cookie（含 Google AdSense）提供个性化内容、投放广告和分析流量。'
                : labels.cookieMsg}{' '}
              <a href={lp('/privacy')} target="_blank" rel="noreferrer">
                {labels.cookieLearnMore}
              </a>
            </p>
            <button onClick={accept}>{labels.cookieAccept}</button>
          </aside>
        )}
      </div>
      </Site.Provider>
    </PwaProvider>
  )
}
