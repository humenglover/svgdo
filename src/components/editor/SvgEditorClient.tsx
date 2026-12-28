'use client'

import { useSiteLocale } from '../layout/SiteShell'
import dynamic from 'next/dynamic'
import { ToolI18nProvider } from '@/components/tools/ToolI18nProvider'
import type { EditorPresetMode } from '@/config/toolCatalog'
import type { Locale } from '@/lib/i18n'

const SvgEditorFull = dynamic(() => import('./SvgEditorFull'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-bg-base">
      <div className="w-8 h-8 rounded-full border-2 border-border border-t-primary animate-spin" />
    </div>
  ),
})

export function SvgEditorClient({
  resources,
  presetMode = 'editor',
}: {
  resources: { locale: Locale; strings: Record<string, unknown> }[]
  presetMode?: EditorPresetMode
}) {
  const lang = useSiteLocale()
  const strings = resources.find((item) => item.locale === lang)!.strings
  return (
    <ToolI18nProvider lang={lang} resources={strings}>
      <SvgEditorFull presetMode={presetMode} />
    </ToolI18nProvider>
  )
}
