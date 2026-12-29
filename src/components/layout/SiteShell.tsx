'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { words, tools as toolPages } from '../toolkit/words'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Check,
  ChevronLeft,
  ChevronDown,
  ChevronRight,
  Globe2,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { NavigationProgress } from './NavigationProgress'
import { SvgdoLogo } from '../SvgdoLogo'
import { PwaProvider, PwaInstallButton } from '../pwa/PwaSupport'
import { SelectMenu } from '../ui/SelectMenu'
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
    <SelectMenu
      ariaLabel={labels.language}
      value={lang}
      align="right"
      className="language-switch-menu"
      options={LOCALES.map((code) => ({
        value: code,
        label: LOCALE_CONFIG[code].label,
      }))}
      triggerContent={
        <span className="language-switch" title={labels.language}>
          <Globe2 />
          <span>{LOCALE_CONFIG[lang].shortLabel}</span>
          <ChevronDown size={13} />
        </span>
      }
      onChange={(next) => {
        if (next === lang) return
        try {
          localStorage.setItem('lang', next)
        } catch {}
        const target = '/' + next + path.slice(lang.length + 1) + location.search + location.hash
        // Localize the open workspace without discarding edits or persisting the drawing.
        if (studio || Object.hasOwn(toolPages, path.split('/')[2] || ''))
          window.history.replaceState({ svgdoView: window.history.state?.svgdoView }, '', target)
        else location.assign(target)
      }}
    />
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
    ['', words(lang)('home')],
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
  const studio = tool?.slug === 'svg-editor'
  const utility = toolPages[path.split('/')[2] as keyof typeof toolPages]
  useEffect(() => {
    const page = toolPages[path.split('/')[2] as keyof typeof toolPages]
    if (page) {
      document.documentElement.lang = LOCALE_CONFIG[lang].htmlLang
      document.title = page[lang].name + ' - ' + page[lang].summary + ' | SVGDO'
    } else if (tool) {
      document.documentElement.lang = LOCALE_CONFIG[lang].htmlLang
      document.title = tool.title
    }
  }, [lang, tool, path])
  useEffect(() => {
    try {
      setCookie(!localStorage.getItem('svgdo_cookie_consent'))
    } catch {}
  }, [])
  useEffect(() => {
    const mobileUtility = Boolean(utility) && window.matchMedia('(max-width: 800px)').matches
    document.documentElement.classList.toggle('studio-lock', studio)
    if (!studio && !mobileUtility) return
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
  }, [studio, utility])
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
            <header className={'masthead' + (utility ? ' has-utility' : '')}>
              {utility && (
                <Link prefetch={false} className="kit-nav-title" href={lp('')} aria-label={words(lang)('home')}>
                  <ChevronLeft />
                  <strong>{utility[lang].name}</strong>
                </Link>
              )}
              <a aria-label="SVGDO" href={lp('')}>
                <SvgdoLogo />
              </a>
              <nav>
                {[
                  [words(lang)('home'), ''],
                  [tools[0].name, '/svg-editor'],
                  [labels.resources, '/resources'],
                  [labels.about, '/about'],
                ].map(([title, route]) => (
                  <a
                    key={route}
                    href={lp(route)}
                    aria-current={(route ? path.startsWith(lp(route)) : path === lp('')) ? 'page' : undefined}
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
