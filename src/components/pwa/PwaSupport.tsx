'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Download } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Locale } from '@/lib/i18n'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

interface LaunchParams {
  files?: Array<{ getFile: () => Promise<File> }>
}

declare global {
  interface Window {
    launchQueue?: { setConsumer: (consumer: (params: LaunchParams) => void) => void }
    __svgdoPendingFile?: { code: string; name: string }
  }
}

interface PwaContextValue {
  canInstall: boolean
  isStandalone: boolean
  isIosSafari: boolean
  install: (lang: Locale) => Promise<void>
}

const PwaContext = createContext<PwaContextValue>({
  canInstall: false,
  isStandalone: false,
  isIosSafari: false,
  install: async () => {},
})

const INSTALL_COPY: Record<Locale, { label: string; iosHint: string; installed: string }> = {
  en: {
    label: 'Install App',
    iosHint: 'Tap Safari Share → "Add to Home Screen" to install SVGDO.',
    installed: 'SVGDO installed',
  },
  zh: {
    label: '安装到桌面 (PWA)',
    iosHint: '点击 Safari 底部分享按钮 → 选择“添加到主屏幕”即可安装。',
    installed: 'SVGDO 已安装',
  },
  ja: {
    label: 'アプリをインストール',
    iosHint: 'Safari の共有ボタン →「ホーム画面に追加」でインストールできます。',
    installed: 'SVGDO をインストールしました',
  },
  ko: {
    label: '앱 설치 (PWA)',
    iosHint: 'Safari 공유 버튼 → "홈 화면에 추가"를 눌러 설치하세요.',
    installed: 'SVGDO 앱이 설치되었습니다',
  },
  es: {
    label: 'Instalar App',
    iosHint: 'Pulsa Compartir en Safari → "Añadir a la pantalla de inicio".',
    installed: 'SVGDO instalado',
  },
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIosSafari, setIsIosSafari] = useState(false)

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    setIsStandalone(standalone)

    const ua = navigator.userAgent || ''
    const ios = /iPad|iPhone|iPod/.test(ua) && !('MSStream' in window)
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
    setIsIosSafari(ios && safari && !standalone)

    // Register Service Worker for offline editing & PWA installability
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {})
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setDeferred(null)
      setIsStandalone(true)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)

    // Handle OS file_handlers (.svg opened directly into installed PWA)
    if (window.launchQueue?.setConsumer) {
      window.launchQueue.setConsumer(async (params) => {
        const handle = params.files?.[0]
        if (!handle) return
        try {
          const file = await handle.getFile()
          const code = await file.text()
          const detail = { code, name: file.name }
          window.__svgdoPendingFile = detail
          window.dispatchEvent(new CustomEvent('svgdo:open-file', { detail }))
        } catch {}
      })
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async (lang: Locale) => {
    const copy = INSTALL_COPY[lang] || INSTALL_COPY.en
    if (deferred) {
      await deferred.prompt()
      const result = await deferred.userChoice
      if (result.outcome === 'accepted') {
        setDeferred(null)
        toast.success(copy.installed)
      }
      return
    }
    if (isIosSafari) {
      toast(copy.iosHint, { duration: 4200 })
    }
  }

  return (
    <PwaContext.Provider
      value={{
        canInstall: !isStandalone && (deferred !== null || isIosSafari),
        isStandalone,
        isIosSafari,
        install,
      }}
    >
      {children}
    </PwaContext.Provider>
  )
}

export function PwaInstallButton({ lang, onDone }: { lang: Locale; onDone?: () => void }) {
  const { canInstall, install } = useContext(PwaContext)
  if (!canInstall) return null
  const copy = INSTALL_COPY[lang] || INSTALL_COPY.en
  return (
    <button
      type="button"
      className="pwa-install-btn"
      onClick={() => {
        void install(lang)
        onDone?.()
      }}
    >
      <Download size={16} />
      <span>{copy.label}</span>
    </button>
  )
}
