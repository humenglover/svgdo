"use client";

import { useState, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ExportPanel } from '@/components/ExportPanel'
import { useDropzone } from 'react-dropzone'
import Editor from 'react-simple-code-editor'
import Prism from 'prismjs'
import 'prismjs/components/prism-markup'
import 'prismjs/themes/prism-tomorrow.css'
import { sanitizeSVG, loadRemoteSVG, getSVGDimensions } from '@/utils/svgSecurity'
import { injectEditorIds, resetIdCounter, describeElement, parseTransform, buildTransform, updateElementAttribute, getElementAttribute, removeSvgElement, moveSvgElementLayer, getSvgScaleRatio, getMousePositionInSVG, type ElementInfo } from '@/utils/svgDom'
import { optimizeSVG } from '@/utils/svgOptimize'
import {
  insertSvgShape,
  duplicateSvgElement,
  autoFitSvgViewBox,
  formatSvgXml,
  extractAllSvgColors,
} from '@/utils/svgTools'
import {
  Upload, Link as LinkIcon, Library, Maximize2, SplitSquareHorizontal,
  Code2, Eye, Undo2, Redo2, ZoomIn, ZoomOut, Maximize,
  Grid, Sun, Moon, Settings, RotateCw, FlipHorizontal, FlipVertical,
  CheckCircle, X, Search, ChevronDown, ChevronUp, Menu, MousePointer2, Sliders, AlertTriangle, Download,
  Palette, Layers, FolderOpen, Trash2, ChevronLeft, ChevronRight,
  Square, Circle, Minus, Type, CopyPlus, Crop, AlignLeft, PlusSquare, Wand2, Copy, ArrowUp, ArrowDown
} from 'lucide-react'
import { cn } from '@/utils'
import toast from 'react-hot-toast'
import { useTheme } from '@/contexts/ThemeContext'
import { ToolArticleBody } from '@/components/ToolArticleDialog'
import { FullLogo } from '@/components/FullLogo'
import PropertiesPanel from '@/components/PropertiesPanel'
import { FALLBACK_ICONS } from '@/constants/icons'
import { getUiStrings } from '@/lib/uiStrings'

type MobileTab = 'insert' | 'transform' | 'export' | 'properties' | 'recolor' | 'import' | null
type DesktopTab = 'edit' | 'optimize' | 'export'
type ViewMode = 'split' | 'preview' | 'code'
export interface SvgEditorFullProps { presetMode?: 'editor' | 'export' | 'optimize' | 'viewer' }
export default function SvgEditorFull({ presetMode = 'editor' }: SvgEditorFullProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const { t, i18n } = useTranslation()
  const ui = getUiStrings(i18n.language)
  const { theme, toggle: toggleTheme } = useTheme()
  // Editor state
  const [svgCode, setSvgCode] = useState<string>('')
  const [originalSvg, setOriginalSvg] = useState<string>('')
  const [viewMode, setViewMode] = useState<ViewMode>(presetMode === 'viewer' ? 'split' : 'preview')
  const [zoom, setZoom] = useState<number>(100)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const isPanningRef = useRef(false)
  const [bgMode, setBgMode] = useState<'grid' | 'light' | 'dark'>('grid')
  const [exportScale, setExportScale] = useState<number>(1)
  const [exportBg, setExportBg] = useState<string>('transparent')
  const [isLoading, setIsLoading] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)
  const [optimizedCode, setOptimizedCode] = useState<string>('')
  const [optimizeMode, setOptimizeMode] = useState<'safe' | 'aggressive' | null>(null)
  const [showLibrary, setShowLibrary] = useState(false)
  const [librarySearch, setLibrarySearch] = useState('')
  const [libraryLimit, setLibraryLimit] = useState(30)
  const [showUrlPrompt, setShowUrlPrompt] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [showCodePrompt, setShowCodePrompt] = useState(false)
  const [codeInput, setCodeInput] = useState('')
  const [showOverwritePrompt, setShowOverwritePrompt] = useState(false)
  const [pendingSvgCode, setPendingSvgCode] = useState<string | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>(presetMode === 'export' ? 'export' : presetMode === 'optimize' ? 'transform' : null)
  const [desktopTab, setDesktopTab] = useState<DesktopTab>(presetMode === 'export' ? 'export' : presetMode === 'optimize' ? 'optimize' : 'edit')

  // 2-Stage Pro Hit-Testing (Figma/Excalidraw style):
  // Stage 1: Exact painted pixel hit via elementsFromPoint (smallest visible shape wins)
  // Stage 2: 14px bounding-box proximity slop so hollow <rect fill="none"> & thin strokes select effortlessly
  const pickElementAtPoint = (clientX: number, clientY: number, fallbackTarget: HTMLElement | null): HTMLElement | null => {
    const rawHits = typeof document !== 'undefined' && document.elementsFromPoint
      ? document.elementsFromPoint(clientX, clientY)
      : [];
    const seen = new Set<string>();
    const candidates: HTMLElement[] = [];

    for (const node of rawHits) {
      const el = (node as HTMLElement).closest?.('[data-editor-id]') as HTMLElement | null;
      if (!el) continue;
      const id = el.getAttribute('data-editor-id');
      if (!id || seen.has(id)) continue;
      if (el.tagName.toLowerCase() === 'g') continue;
      seen.add(id);
      candidates.push(el);
    }

    // Stage 2: Proximity fallback for hollow fill="none" shapes & thin lines
    if (candidates.length === 0 && previewRef.current) {
      const slop = 14;
      const allShapes = previewRef.current.querySelectorAll('[data-editor-id]');
      allShapes.forEach((node) => {
        const el = node as HTMLElement;
        if (el.tagName.toLowerCase() === 'g') return;
        const style = getComputedStyle(el);
        const noFill = style.fill === 'none' || style.fill === 'rgba(0, 0, 0, 0)';
        const noStroke = style.stroke === 'none' || style.stroke === 'rgba(0, 0, 0, 0)' || parseFloat(style.strokeWidth) === 0;
        if (noFill && noStroke) return; // skip invisible background boxes

        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (
          clientX >= r.left - slop &&
          clientX <= r.right + slop &&
          clientY >= r.top - slop &&
          clientY <= r.bottom + slop
        ) {
          candidates.push(el);
        }
      });
    }

    if (candidates.length === 0 && fallbackTarget) {
      const fb = fallbackTarget.closest('[data-editor-id]') as HTMLElement | null;
      if (fb && fb.tagName.toLowerCase() !== 'g') return fb;
      return null;
    }
    if (candidates.length <= 1) return candidates[0] || null;

    // Smallest bounding box area wins so inner/smaller elements are always effortlessly selectable
    candidates.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return ra.width * ra.height - rb.width * rb.height;
    });
    return candidates[0];
  };

  // Extract unique hex + rgb() colors in current SVG for 1-tap Global Recolor
  const svgColors = useMemo(() => extractAllSvgColors(svgCode), [svgCode])

  const handleReplaceColor = (oldRaw: string, oldHex: string, newHex: string) => {
    if (!svgCode || oldHex.toLowerCase() === newHex.toLowerCase()) return
    const escapedRaw = oldRaw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    let next = svgCode.replace(new RegExp(escapedRaw, 'gi'), newHex)
    if (oldRaw.toLowerCase() !== oldHex.toLowerCase()) {
      next = next.replace(new RegExp(oldHex, 'gi'), newHex)
    }
    const shortHex =
      oldHex[1] === oldHex[2] && oldHex[3] === oldHex[4] && oldHex[5] === oldHex[6]
        ? `#${oldHex[1]}${oldHex[3]}${oldHex[5]}`
        : null
    if (shortHex) {
      next = next.replace(new RegExp(`${shortHex}\\b`, 'gi'), newHex)
    }
    handleUpdateSvg(next)
  }

  const handleApplyPaletteTheme = (palette: string[]) => {
    if (!svgCode || svgColors.length === 0) return
    let next = svgCode
    svgColors.forEach((c, idx) => {
      const escapedRaw = c.raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      next = next.replace(new RegExp(escapedRaw, 'gi'), `__TMP_C_${idx}__`)
      if (c.raw.toLowerCase() !== c.hex.toLowerCase()) {
        next = next.replace(new RegExp(c.hex, 'gi'), `__TMP_C_${idx}__`)
      }
    })
    svgColors.forEach((_, idx) => {
      const targetHex = palette[idx % palette.length]
      next = next.replace(new RegExp(`__TMP_C_${idx}__`, 'g'), targetHex)
    })
    handleUpdateSvg(next)
  }

  const handleInsertShape = (shape: 'rect' | 'circle' | 'line' | 'text') => {
    if (!svgCode) return
    const res = insertSvgShape(svgCode, shape)
    if (res.newIndex >= 0) {
      handleUpdateSvg(res.svgCode, res.newIndex)
    }
  }

  const handleDuplicateSelected = () => {
    if (!svgCode || !selectedElement) return
    const res = duplicateSvgElement(svgCode, selectedElement.index)
    handleUpdateSvg(res.svgCode, res.newIndex)
  }

  const handleAutoFitViewBox = () => {
    if (!svgCode) return
    const liveSvg = previewRef.current?.querySelector('svg') as SVGSVGElement | null
    const fitted = autoFitSvgViewBox(svgCode, liveSvg)
    if (fitted) {
      handleUpdateSvg(fitted)
      setPan({ x: 0, y: 0 })
      toast.success(ui.fitSuccess)
    }
  }

  const handleBeautifyCode = () => {
    if (!svgCode) return
    const pretty = formatSvgXml(svgCode)
    handleUpdateSvg(pretty)
    toast.success(ui.beautified)
  }
  const [activePanels, setActivePanels] = useState<string[]>(['transform', 'optimize', 'export'])
  const [nextSelectedIndex, setNextSelectedIndex] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const lastPanPos = useRef<{ x: number, y: number } | null>(null)
  const elementDragState = useRef<{
    id: string;
    el: HTMLElement;
    svgEl: SVGSVGElement;
    ctm: DOMMatrix;
    startXInSVG: number;
    startYInSVG: number;
    lastDx: number;
    lastDy: number;
    lastTx?: number;
    lastTy?: number;
    originalTransform: string;
    paddingX: number;
    paddingY: number;
    isResizing?: boolean;
    resizeDir?: string;
    startDist?: number;
    cx?: number;
    cy?: number;
    anchorX?: number;
    anchorY?: number;
    startScaleX?: number;
    startScaleY?: number;
    startTx?: number;
    startTy?: number;
    lastScaleX?: number;
    lastScaleY?: number;
  } | null>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const workspaceRef = useRef<HTMLDivElement>(null)
  const [selectionBox, setSelectionBox] = useState<{ x: number, y: number, w: number, h: number } | null>(null)

  // 鈹€鈹€ SVG Element Selection State 鈹€鈹€
  const [selectedElement, setSelectedElement] = useState<ElementInfo | null>(null)
  const [allElements, setAllElements] = useState<ElementInfo[]>([])
  const mouseDownPos = useRef<{ x: number, y: number } | null>(null)
  const isPinching = useRef(false)
  const initialPinchDist = useRef<number | null>(null)
  const initialZoom = useRef<number | null>(null)

  // Dynamically load icon list from downloaded index
  const [iconNames, setIconNames] = useState<string[]>(FALLBACK_ICONS)
  useEffect(() => {
    fetch('/icons/_index.json')
      .then(r => r.ok ? r.json() : Promise.reject())
      .then((data: { name: string }[]) => {
        const names = [...new Set(data.map(i => i.name))].sort()
        if (names.length > 0) setIconNames(names)
      })
      .catch(() => { /* use fallback */ })
  }, [])

  // Prevent accidental exit if there is unsaved work in the workspace (Browser reload/close)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (svgCode && svgCode.trim().length > 0) {
        e.preventDefault();
        e.returnValue = ''; // Required for most browsers to show the prompt
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [svgCode])

  // Curated quick-start icons 鈥?first one is the site logo
  const QUICK_START_ICONS = [
    'logo',
    'activity', 'aperture', 'archive', 'arrow-down', 'arrow-left', 'arrow-right', 'arrow-up', 'award',
    'bar-chart', 'battery', 'bell', 'bluetooth', 'bold', 'book', 'bookmark', 'box',
    'briefcase', 'calendar', 'camera', 'cast', 'check', 'chevron-down', 'chevron-up', 'chrome',
    'circle', 'clipboard', 'clock', 'cloud', 'code', 'coffee', 'copy', 'cpu',
    'crop', 'database', 'download', 'eye', 'feather', 'file', 'film', 'filter',
    'flag', 'folder', 'gift', 'globe', 'hard-drive', 'headphones', 'heart', 'home',
    'image', 'inbox', 'info', 'key', 'layers', 'link', 'lock', 'mail',
    'map', 'map-pin', 'maximize', 'menu', 'message-circle', 'mic', 'monitor', 'moon',
    'mouse-pointer', 'move', 'music', 'navigation', 'package', 'paperclip', 'pause', 'phone',
    'pie-chart', 'play', 'plus', 'printer', 'radio', 'refresh-cw', 'save', 'scissors',
    'search', 'send', 'server', 'settings', 'share', 'shield', 'shopping-cart', 'slash',
    'smartphone', 'smile', 'speaker', 'square', 'star', 'sun', 'tablet', 'tag',
    'target', 'terminal', 'thumbs-up', 'trash', 'trending-up', 'truck', 'tv', 'umbrella',
    'upload', 'user', 'users', 'video', 'voicemail', 'watch', 'wifi', 'zap',
    'zoom-in', 'zoom-out',
  ]

  const HOME_ICONS = [
    'logo', 'smile', 'edit', 'envelope', 'database', 'film', 'user', 'zap'
  ]

  const MAX_HISTORY = 200

  const pushToHistory = (code: string) => {
    if (history[historyIndex] === code) return
    let newHistory = history.slice(0, historyIndex + 1)
    newHistory.push(code)
    if (newHistory.length > MAX_HISTORY) newHistory = newHistory.slice(newHistory.length - MAX_HISTORY)
    setHistory(newHistory)
    setHistoryIndex(newHistory.length - 1)
  }

  const handleLoadNewSvg = (code: string) => {
    if (svgCode && svgCode.trim() !== '' && code !== svgCode) {
      setPendingSvgCode(code)
      setShowOverwritePrompt(true)
      return
    }
    executeLoadNewSvg(code)
  }

  const confirmLoadNewSvg = () => {
    if (pendingSvgCode) {
      executeLoadNewSvg(pendingSvgCode)
    }
    setShowOverwritePrompt(false)
    setPendingSvgCode(null)
  }

  const executeLoadNewSvg = (code: string) => {
    const cleanCode = sanitizeSVG(code)
    setSvgCode(cleanCode)
    setOriginalSvg(cleanCode)
    setOptimizedCode('')
    setOptimizeMode(null)
    pushToHistory(cleanCode)

    // Auto scale to fit comfortably
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(cleanCode, 'image/svg+xml')
      const svgEl = doc.querySelector('svg')
      if (svgEl) {
        let w = parseFloat(svgEl.getAttribute('width') || '0')
        let h = parseFloat(svgEl.getAttribute('height') || '0')
        if ((!w || !h) && svgEl.getAttribute('viewBox')) {
          const vb = svgEl.getAttribute('viewBox')?.trim().split(/[\s,]+/)
          if (vb && vb.length >= 4) { w = parseFloat(vb[2]); h = parseFloat(vb[3]) }
        }
        const maxDim = Math.max(w || 100, h || 100)
        let optimalZoom = 100
        if (maxDim <= 24) optimalZoom = 1200
        else if (maxDim <= 32) optimalZoom = 800
        else if (maxDim <= 64) optimalZoom = 400
        else if (maxDim <= 128) optimalZoom = 200
        else if (maxDim > 800) optimalZoom = Math.max(10, Math.round((600 / maxDim) * 100))
        setZoom(optimalZoom)
        setPan({ x: 0, y: 0 })
      }
    } catch (e) {
      setZoom(100)
      setPan({ x: 0, y: 0 })
    }
  }

  useEffect(() => {
    if (svgCode && svgCode !== history[historyIndex]) {
      const timer = setTimeout(() => pushToHistory(svgCode), 500)
      return () => clearTimeout(timer)
    }
  }, [svgCode])

  // 灞炴€ч潰鏉挎洿鏂?SVG 鈫?杩涘巻鍙?
  const handleUpdateSvg = (newCode: string, nextIndex?: number) => {
    setSvgCode(newCode)
    setOptimizedCode('')
    pushToHistory(newCode)
    if (nextIndex !== undefined) setNextSelectedIndex(nextIndex)
  }

  const handleResizeStart = (e: React.MouseEvent | React.PointerEvent, dir: string) => {
    e.stopPropagation();
    if (!selectedElement) return;

    const el = document.querySelector(`[data-editor-id="${selectedElement.id}"]`) as HTMLElement | null;
    const svgEl = (el as any)?.ownerSVGElement as SVGSVGElement | undefined;
    if (!el || !svgEl) return;

    const rect = el.getBoundingClientRect();
    const cx_screen = rect.left + rect.width / 2;
    const cy_screen = rect.top + rect.height / 2;

    const ctm = el.parentNode ? (el.parentNode as SVGGraphicsElement).getScreenCTM() : svgEl.getScreenCTM();
    if (!ctm) return;

    const ptCenter = getMousePositionInSVG(cx_screen, cy_screen, svgEl, ctm);
    const ptMouse = getMousePositionInSVG(e.clientX, e.clientY, svgEl, ctm);

    let anchor_screen_x = cx_screen;
    let anchor_screen_y = cy_screen;
    if (dir.includes('e')) anchor_screen_x = rect.left;
    else if (dir.includes('w')) anchor_screen_x = rect.right;
    if (dir.includes('s')) anchor_screen_y = rect.top;
    else if (dir.includes('n')) anchor_screen_y = rect.bottom;

    const ptAnchor = getMousePositionInSVG(anchor_screen_x, anchor_screen_y, svgEl, ctm);

    const startDist = Math.sqrt(
      Math.pow(ptMouse.x - ptAnchor.x, 2) + Math.pow(ptMouse.y - ptAnchor.y, 2)
    );

    const originalTransform = el.getAttribute('transform') || '';
    const t = parseTransform(originalTransform);

    let paddingX = 0; let paddingY = 0;
    const ratio = getSvgScaleRatio(svgEl)
    const strokeW = parseFloat(getComputedStyle(el).strokeWidth) || 0
    if (strokeW > 0) {
      paddingX = (strokeW * ratio.ratioX) / 2 || 0
      paddingY = (strokeW * ratio.ratioY) / 2 || 0
    }

    elementDragState.current = {
      id: selectedElement.id,
      el, svgEl, ctm,
      startXInSVG: ptMouse.x, startYInSVG: ptMouse.y, lastDx: 0, lastDy: 0,
      isResizing: true,
      resizeDir: dir,
      startDist,
      cx: ptCenter.x,
      cy: ptCenter.y,
      anchorX: ptAnchor.x,
      anchorY: ptAnchor.y,
      startScaleX: t.scaleX || 1,
      startScaleY: t.scaleY || 1,
      startTx: t.tx || 0,
      startTy: t.ty || 0,
      lastScaleX: t.scaleX || 1,
      lastScaleY: t.scaleY || 1,
      originalTransform,
      paddingX, paddingY
    };
  }

  const handleUndo = () => {
    if (historyIndex > 0) { setHistoryIndex(historyIndex - 1); setSvgCode(history[historyIndex - 1]) }
  }
  const handleRedo = () => {
    if (historyIndex < history.length - 1) { setHistoryIndex(historyIndex + 1); setSvgCode(history[historyIndex + 1]) }
  }

  const handleZoomIn = () => { if (svgCode) setZoom(zoom => Math.min(5000, zoom + (zoom < 200 ? 20 : 50))) }
  const handleZoomOut = () => { if (svgCode) setZoom(zoom => Math.max(10, zoom - (zoom < 200 ? 20 : 50))) }
  const handleZoomReset = () => { if (svgCode) { setZoom(100); setPan({ x: 0, y: 0 }); } }

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!svgCode) return
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(prev => Math.max(10, Math.min(5000, prev + (e.deltaY > 0 ? -20 : 20)))) }
    }
    window.addEventListener('wheel', handleWheel, { passive: false })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [svgCode])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts when typing in inputs or code editor
      const tag = (e.target as HTMLElement).tagName
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).closest('.npm__react-simple-code-editor__textarea')

      const ctrl = e.ctrlKey || e.metaKey

      // Undo/Redo 鈥?always work
      if (ctrl && e.key === 'z' && !e.shiftKey) { e.preventDefault(); handleUndo() }
      else if (ctrl && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); handleRedo() }

      if (isEditing) return

      // Zoom
      if (ctrl && (e.key === '+' || e.key === '=')) { e.preventDefault(); handleZoomIn() }
      else if (ctrl && e.key === '-') { e.preventDefault(); handleZoomOut() }
      else if (ctrl && e.key === '0') { e.preventDefault(); handleZoomReset() }

      // File operations (work even without SVG loaded)
      else if (ctrl && e.key === 'o') { e.preventDefault(); fileInputRef.current?.click() }
      else if (ctrl && e.key === 'l') { e.preventDefault(); setShowUrlPrompt(true) }
      else if (ctrl && e.key === 'i') { e.preventDefault(); setShowLibrary(true) }

      if (!svgCode) return

      // Export & copy
      if (ctrl && e.key === 's') { e.preventDefault(); handleDownloadSVG() }
      else if (ctrl && e.key === 'e') { e.preventDefault(); handleExportPNG() }
      else if (ctrl && e.key === 'c') { e.preventDefault(); handleCopySVG() }

      // Edit
      else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedElement) { e.preventDefault(); /* handled by element Drag/Delete */ }
      }
      else if (e.key === 'Escape') {
        setSelectedElement(null)
        const sel = previewRef.current?.querySelector('.svg-element-selected')
        sel?.classList.remove('svg-element-selected')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [svgCode, zoom, selectedElement])

  const syntaxError = useMemo(() => {
    if (!svgCode) return null
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(svgCode, 'image/svg+xml')
      const errorNode = doc.querySelector('parsererror')
      if (errorNode) {
        return errorNode.querySelector('div')?.textContent || errorNode.textContent || t('pages.svgConverter.syntaxError')
      }
    } catch (e) {
      return t('pages.svgConverter.syntaxError')
    }
    return null
  }, [svgCode])

  const sanitizedSVG = useMemo(() => svgCode ? sanitizeSVG(svgCode) : '', [svgCode])

  // 娉ㄥ叆 data-editor-id 鍒?SVG 鍏冪礌
  const processedSVG = useMemo(() => {
    if (!sanitizedSVG) return { html: '', elements: [] as ElementInfo[] }
    const result = injectEditorIds(sanitizedSVG)
    setAllElements(result.elements)
    // 濡傛灉涔嬪墠鐨勯€変腑鍏冪礌宸蹭笉瀛樺湪锛屽苟涓旀病鏈夌瓑寰呴€変腑鐨勭壒瀹?index锛屽垯鍙栨秷閫夋嫨
    if (selectedElement && !result.elements.find(e => e.id === selectedElement.id) && nextSelectedIndex === null) {
      setSelectedElement(null)
    }
    return result
  }, [sanitizedSVG])

  const editableShapes = useMemo(
    () => processedSVG.elements.filter((el) => el.tagName !== 'g'),
    [processedSVG.elements]
  );

  const stepSelectedElement = (delta: -1 | 1) => {
    if (editableShapes.length === 0) return;
    if (!selectedElement) {
      setSelectedElement(editableShapes[0]);
      return;
    }
    const idx = editableShapes.findIndex((el) => el.id === selectedElement.id);
    const nextIdx = idx === -1 ? 0 : (idx + delta + editableShapes.length) % editableShapes.length;
    setSelectedElement(editableShapes[nextIdx]);
  };

  useEffect(() => {
    if (nextSelectedIndex !== null && allElements.length > 0) {
      const el = allElements.find(e => e.index === nextSelectedIndex)
      if (el) setSelectedElement(el)
      setNextSelectedIndex(null)
    }
  }, [allElements, nextSelectedIndex])

  // Dynamically calculate the bounding box for the selection indicator
  useEffect(() => {
    if (!selectedElement || !workspaceRef.current || viewMode === 'code') {
      setSelectionBox(null)
      return
    }

    const updateBox = () => {
      requestAnimationFrame(() => {
        if (!workspaceRef.current) return
        const el = document.querySelector(`[data-editor-id="${selectedElement.id}"]`) as SVGElement | null
        if (!el) {
          setSelectionBox(null)
          return
        }
        const rect = el.getBoundingClientRect()
        const workspaceRect = workspaceRef.current.getBoundingClientRect()

        let w = rect.width
        let h = rect.height
        let x = rect.left - workspaceRect.left
        let y = rect.top - workspaceRect.top

        if (w < 20) { x -= (20 - w) / 2; w = 20; }
        if (h < 20) { y -= (20 - h) / 2; h = 20; }

        setSelectionBox({ x, y, w, h })
      })
    }

    updateBox()
    window.addEventListener('resize', updateBox)
    return () => {
      window.removeEventListener('resize', updateBox)
    }
  }, [selectedElement, processedSVG, pan, zoom, viewMode])

  const onDrop = (acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target?.result as string
        if (text && text.includes('<svg')) handleLoadNewSvg(text)
        else alert('Please upload a valid SVG file.')
      }
      reader.readAsText(file)
    }
  }

  const { getRootProps, isDragActive } = useDropzone({
    onDrop, accept: { 'image/svg+xml': ['.svg'] }, noClick: true
  })

  const handleLoadPreset = async (id: string) => {
    try {
      const res = await fetch(`/icons/svg/${id}.svg`)
      if (res.ok) {
        const text = await res.text()
        if (text.includes('<svg')) { handleLoadNewSvg(text); setShowLibrary(false) }
        else toast.error(t('common.error.loadIconFailed'))
      } else toast.error(t('common.error.loadIconFailed'))
    } catch (e) { console.error(e) }
  }

  const handleLoadFromURL = async () => {
    if (!urlInput) return
    setIsLoading(true)
    try {
      const result = await loadRemoteSVG(urlInput)
      if (result.success && result.data) { handleLoadNewSvg(result.data); setShowUrlPrompt(false); setUrlInput(''); toast.success(t('pages.svgConverter.urlModal.loadSuccess')) }
      else toast.error(result.error || t('common.error.loadSvgFailed'))
    } catch (e: any) { toast.error(e.message || t('common.error.loadSvgFailed')) }
    finally { setIsLoading(false) }
  }

  const handleLoadFromCode = () => {
    if (!codeInput) return
    if (!codeInput.includes('<svg')) {
      toast.error('Not a valid SVG code')
      return
    }
    handleLoadNewSvg(codeInput)
    setShowCodePrompt(false)
    setCodeInput('')
    toast.success(t('pages.svgConverter.urlModal.loadSuccess'))
  }



  const handleOptimize = (mode?: 'safe' | 'aggressive') => {
    if (!svgCode) return
    const targetMode = mode || optimizeMode || 'safe'
    setIsOptimizing(true)
    try {
      const optimized = optimizeSVG(svgCode, targetMode)
      const origLen = originalSvg.length || svgCode.length
      const currentLen = svgCode.length

      // Only apply if we actually saved bytes compared to CURRENT code
      const savedBytesFromCurrent = currentLen - optimized.length

      if (savedBytesFromCurrent > 0) {
        setOptimizedCode(optimized)
        setSvgCode(optimized)
        pushToHistory(optimized)

        // Report savings against the ORIGINAL imported file for better UX
        const totalSavedBytes = origLen - optimized.length
        const percentage = ((totalSavedBytes / origLen) * 100).toFixed(1)
        toast.success(t('pages.svgConverter.optimize.optimizeSuccess', { bytes: totalSavedBytes, percent: percentage }))
      } else {
        toast.success(t('pages.svgConverter.optimize.alreadyOptimized'))
      }
    } catch (e) { toast.error(t('pages.svgConverter.optimize.optimizeFailed')) }
    finally { setIsOptimizing(false) }
  }

  const handleToggleOptimize = (m: 'safe' | 'aggressive') => {
    if (optimizeMode === m) {
      setOptimizeMode(null)
      if (originalSvg) {
        setSvgCode(originalSvg)
        setOptimizedCode('')
        pushToHistory(originalSvg)
        toast.success(t('pages.svgConverter.optimize.restored'))
      }
    } else {
      setOptimizeMode(m)
      handleOptimize(m)
    }
  }

  const handleCopySVG = async () => {
    if (!svgCode) return
    try { await navigator.clipboard.writeText(svgCode); toast.success(t('pages.svgConverter.optimize.copied')) }
    catch { toast.error(t('common.error.copyFailed')) }
  }

  const handleDownloadSVG = () => {
    if (!svgCode) return
    const blob = new Blob([svgCode], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'icon.svg'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 100)
    toast.success(t('pages.svgConverter.export.downloading'))
  }

  const handleTransform = (type: 'rotate90' | 'rotate180' | 'rotate270' | 'flipH' | 'flipV') => {
    if (!svgCode) return
    const parser = new DOMParser()
    const doc = parser.parseFromString(svgCode, 'image/svg+xml')
    const svgEl = doc.querySelector('svg')
    if (!svgEl) return

    let vbStr = svgEl.getAttribute('viewBox')
    let cx = 512, cy = 512
    if (vbStr) {
      const parts = vbStr.trim().split(/[\s,]+/).map(parseFloat)
      if (parts.length === 4) { cx = parts[0] + parts[2] / 2; cy = parts[1] + parts[3] / 2 }
    } else {
      const w = parseFloat(svgEl.getAttribute('width') || '1024')
      const h = parseFloat(svgEl.getAttribute('height') || '1024')
      cx = w / 2; cy = h / 2
    }

    let gEl = Array.from(svgEl.children).find(el => el.tagName.toLowerCase() === 'g' && el.getAttribute('data-svg-editor-transform') === 'true')

    if (!gEl) {
      gEl = doc.createElementNS('http://www.w3.org/2000/svg', 'g')
      gEl.setAttribute('data-svg-editor-transform', 'true')
      while (svgEl.firstChild) {
        gEl.appendChild(svgEl.firstChild)
      }
      svgEl.appendChild(gEl)
    }

    let transform = ''
    if (type === 'rotate90') transform = `rotate(90, ${cx}, ${cy})`
    else if (type === 'rotate180') transform = `rotate(180, ${cx}, ${cy})`
    else if (type === 'rotate270') transform = `rotate(270, ${cx}, ${cy})`
    else if (type === 'flipH') transform = `translate(${cx * 2}, 0) scale(-1, 1)`
    else if (type === 'flipV') transform = `translate(0, ${cy * 2}) scale(1, -1)`

    const oldTransform = gEl.getAttribute('transform') || ''
    gEl.setAttribute('transform', `${transform} ${oldTransform}`.trim())

    const serializer = new XMLSerializer()
    let newCode = serializer.serializeToString(doc).replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '')
    setSvgCode(newCode); pushToHistory(newCode)
  }

  const handleExportPNG = () => {
    if (!svgCode) return
    setIsExporting(true)
    const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d')
    if (!ctx) { setIsExporting(false); return }
    try {
      const parser = new DOMParser(); const doc = parser.parseFromString(svgCode, 'image/svg+xml')
      const svgEl = doc.querySelector('svg')
      if (!svgEl) { setIsExporting(false); return }
      const { width, height } = getSVGDimensions(svgEl as SVGSVGElement)
      canvas.width = width * exportScale; canvas.height = height * exportScale
      if (exportBg === 'white') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height) }
      else if (exportBg === 'black') { ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, canvas.width, canvas.height) }
      const img = new Image()
      const uri = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgCode)))}`
      const timeout = setTimeout(() => { setIsExporting(false); toast.error(t('common.error.exportTimeout')) }, 30000)
      img.onload = () => {
        clearTimeout(timeout); ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const a = document.createElement('a'); a.href = canvas.toDataURL('image/png'); a.download = 'icon.png'; a.click()
        toast.success(t('pages.svgConverter.export.exported')); setIsExporting(false)
      }
      img.onerror = () => { clearTimeout(timeout); toast.error(t('common.error.exportFailed')); setIsExporting(false) }
      img.src = uri
    } catch { toast.error(t('common.error.exportFailed')); setIsExporting(false) }
  }

  const togglePanel = (panel: string) => {
    setActivePanels(prev => prev.includes(panel) ? prev.filter(p => p !== panel) : [...prev, panel])
  }

  const renderToolbar = () => {
    if (!svgCode) return null
    const nextBgMode = bgMode === 'grid' ? 'light' : bgMode === 'light' ? 'dark' : 'grid'

    return (
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08] bg-white dark:bg-[#1c1c1e] shrink-0">
        {/* Left: Mobile Open/New + Undo/Redo */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileTab(mobileTab === 'import' ? null : 'import')}
            title={t('pages.svgConverter.upload')}
            aria-label={t('pages.svgConverter.upload')}
            className={cn(
              "md:hidden emil-press p-1.5 rounded-lg transition-colors",
              mobileTab === 'import' ? "bg-orange-muted text-orange" : "text-secondary hover:text-primary"
            )}
          >
            <FolderOpen size={16} />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            title={t('common.undo')}
            className={cn("emil-press p-1.5 rounded-lg text-primary", historyIndex <= 0 ? "opacity-30" : "hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]")}
          >
            <Undo2 size={15} />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            title={t('common.redo')}
            className={cn("emil-press p-1.5 rounded-lg text-primary", historyIndex >= history.length - 1 ? "opacity-30" : "hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]")}
          >
            <Redo2 size={15} />
          </button>
        </div>

        {/* Center: Primary View Mode Segmented Control (1-tap Canvas <-> Code on Mobile & Desktop!) */}
        <div className="flex items-center bg-[#f5f5f7] dark:bg-white/[0.08] rounded-full p-0.5 shrink-0">
          {(['preview', 'split', 'code'] as ViewMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setViewMode(m)
                if (m === 'code') setMobileTab(null)
              }}
              className={cn(
                "emil-press flex items-center justify-center gap-1 py-1 px-2.5 md:px-3 text-[12px] font-semibold rounded-full transition-all whitespace-nowrap",
                m === 'split' && "hidden md:flex",
                viewMode === m
                  ? "bg-white dark:bg-[#2c2c2e] shadow-sm text-[#1d1d1f] dark:text-white"
                  : "text-secondary hover:text-primary"
              )}
            >
              {m === 'preview' ? <Eye size={13} /> : m === 'split' ? <SplitSquareHorizontal size={13} /> : <Code2 size={13} />}
              <span>{t(`pages.svgConverter.toolbar.${m}`)}</span>
            </button>
          ))}
        </div>

        {/* Right: Context-Aware Controls (Code mode -> Format + Copy | Canvas mode -> Zoom + BG) */}
        {viewMode === 'code' ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBeautifyCode}
              title={ui.beautifyCode}
              className="emil-press flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-[12px] font-medium text-primary whitespace-nowrap"
            >
              <AlignLeft size={13} />
              <span className="hidden sm:inline">{ui.beautifyCode}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySVG}
              title={ui.copySvg}
              className="emil-press flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-[12px] font-semibold whitespace-nowrap"
            >
              <Copy size={13} />
              <span className="hidden sm:inline">{ui.copySvg}</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            {/* Desktop full zoom controls */}
            <div className="hidden sm:flex items-center gap-0.5">
              <button type="button" onClick={handleZoomOut} className="emil-press p-1.5 rounded-lg hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]"><ZoomOut size={14} /></button>
              <span className="text-[11.5px] font-mono font-medium w-10 text-center tabular-nums text-secondary">{zoom}%</span>
              <button type="button" onClick={handleZoomIn} className="emil-press p-1.5 rounded-lg hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]"><ZoomIn size={14} /></button>
            </div>
            <button
              type="button"
              onClick={handleZoomReset}
              title={t('pages.svgConverter.toolbar.reset')}
              className="emil-press p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]"
            >
              <Maximize size={15} />
            </button>
            {/* Mobile single-button BG cycle, Desktop 3-button BG switcher */}
            <button
              type="button"
              onClick={() => setBgMode(nextBgMode)}
              className="md:hidden emil-press p-1.5 rounded-lg text-orange bg-orange-muted"
              aria-label={t('pages.svgConverter.toolbar.canvasBg')}
            >
              {bgMode === 'grid' ? <Grid size={15} /> : bgMode === 'light' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <div className="hidden md:flex items-center gap-0.5">
              {(['grid', 'light', 'dark'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setBgMode(m)}
                  className={cn("emil-press p-1.5 rounded-lg", bgMode === m ? "text-orange bg-orange-muted" : "text-secondary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08]")}
                >
                  {m === 'grid' ? <Grid size={14} /> : m === 'light' ? <Sun size={14} /> : <Moon size={14} />}
                </button>
              ))}
              <div className="w-px h-4 bg-border mx-1" />
              <button
                type="button"
                onClick={handleDownloadSVG}
                title={t('pages.svgConverter.export.downloadSvg')}
                className="emil-press p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.08] transition-colors"
              >
                <Download size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderSidebar = () => (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-white dark:bg-[#1c1c1e]">
      {/* Compact Single-Row Import Bar (Unified Apple Neutral Surfaces) */}
      <div className="p-2.5 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <div className="grid grid-cols-4 gap-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t('pages.svgConverter.upload')}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] text-primary transition-colors"
          >
            <Upload size={14} />
            <span className="text-[10.5px] font-medium truncate w-full text-center">{t('pages.svgConverter.upload')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCodePrompt(true)}
            title={t('pages.svgConverter.pasteCode')}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] text-primary transition-colors"
          >
            <Code2 size={14} />
            <span className="text-[10.5px] font-medium truncate w-full text-center">{t('pages.svgConverter.pasteCode')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowUrlPrompt(true)}
            disabled={isLoading}
            title="URL"
            className={cn("emil-press flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] text-primary transition-colors", isLoading && "opacity-50 cursor-not-allowed")}
          >
            <LinkIcon size={14} />
            <span className="text-[10.5px] font-medium truncate w-full text-center">{isLoading ? '...' : 'URL'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowLibrary(true)}
            title={t('pages.svgConverter.library')}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] text-primary transition-colors"
          >
            <Library size={14} />
            <span className="text-[10.5px] font-medium truncate w-full text-center">{t('pages.svgConverter.library')}</span>
          </button>
        </div>
      </div>

      {/* Pinned 3-Tab Apple Segmented Control — Zero Vertical Scroll Hunting */}
      <div className="px-2.5 pt-2.5 pb-2 border-b border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#f2f2f7] dark:bg-white/[0.08]">
          {([
            { id: 'edit' as DesktopTab, label: ui.tabEdit },
            { id: 'optimize' as DesktopTab, label: t('pages.svgConverter.optimize.title') },
            { id: 'export' as DesktopTab, label: t('pages.svgConverter.export.title') },
          ]).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDesktopTab(tab.id)}
              className={cn(
                "emil-press py-1.5 px-2 rounded-lg text-[12px] font-semibold transition-all truncate",
                desktopTab === tab.id
                  ? "bg-white dark:bg-[#2c2c2e] text-[#1d1d1f] dark:text-white shadow-sm ring-1 ring-black/[0.05] dark:ring-white/[0.08]"
                  : "text-secondary hover:text-primary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Inspector Tab Body (Fits cleanly in single viewport) */}
      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
        {desktopTab === 'edit' && (
          <div className="p-3.5 space-y-4">
            {/* Insert Shapes */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                {ui.insertShape}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button type="button" disabled={!svgCode} onClick={() => handleInsertShape('rect')} className="emil-press flex flex-col items-center gap-1 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[10.5px] font-medium text-primary transition-colors">
                  <Square size={14} /><span>{ui.shapeRect}</span>
                </button>
                <button type="button" disabled={!svgCode} onClick={() => handleInsertShape('circle')} className="emil-press flex flex-col items-center gap-1 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[10.5px] font-medium text-primary transition-colors">
                  <Circle size={14} /><span>{ui.shapeCircle}</span>
                </button>
                <button type="button" disabled={!svgCode} onClick={() => handleInsertShape('line')} className="emil-press flex flex-col items-center gap-1 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[10.5px] font-medium text-primary transition-colors">
                  <Minus size={14} /><span>{ui.shapeLine}</span>
                </button>
                <button type="button" disabled={!svgCode} onClick={() => handleInsertShape('text')} className="emil-press flex flex-col items-center gap-1 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[10.5px] font-medium text-primary transition-colors">
                  <Type size={14} /><span>{ui.shapeText}</span>
                </button>
              </div>
            </div>

            {/* Canvas Transform */}
            <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                {t('pages.svgConverter.transform.title')}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([90, 180, 270] as const).map(deg => (
                  <button key={deg} type="button" disabled={!svgCode} onClick={() => handleTransform(`rotate${deg}` as any)} className="emil-press py-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex items-center justify-center gap-1 transition-colors">
                    <RotateCw size={12} /> {deg}°
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" disabled={!svgCode} onClick={() => handleTransform('flipH')} className="emil-press py-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex items-center justify-center gap-1.5 transition-colors">
                  <FlipHorizontal size={12} /> {t('pages.svgConverter.transform.flipH')}
                </button>
                <button type="button" disabled={!svgCode} onClick={() => handleTransform('flipV')} className="emil-press py-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex items-center justify-center gap-1.5 transition-colors">
                  <FlipVertical size={12} /> {t('pages.svgConverter.transform.flipV')}
                </button>
              </div>
              <button type="button" disabled={!svgCode} onClick={handleAutoFitViewBox} className="emil-press w-full py-2 px-2.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex items-center justify-center gap-1.5 transition-colors">
                <Crop size={13} /> <span>{ui.fitViewBox}</span>
              </button>
            </div>

            {/* Global Palette */}
            {svgCode && svgColors.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  {ui.palette} ({svgColors.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {svgColors.map((c) => (
                    <label
                      key={c.hex}
                      title={c.hex}
                      className="emil-press flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] cursor-pointer transition-colors"
                    >
                      <input
                        type="color"
                        value={c.hex}
                        onChange={(e) => handleReplaceColor(c.raw, c.hex, e.target.value)}
                        className="w-4 h-4 rounded-full border-0 p-0 bg-transparent cursor-pointer"
                      />
                      <span className="text-[10.5px] font-mono text-primary uppercase">{c.hex}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {desktopTab === 'optimize' && (
          <div className="p-3.5 space-y-4">
            <div className="flex items-center justify-between bg-[#f5f5f7] dark:bg-white/[0.06] p-3 rounded-xl">
              <div className="flex flex-col">
                <span className="text-[10px] text-secondary font-semibold uppercase">{t('pages.svgConverter.optimize.original')}</span>
                <span className="text-[13px] font-mono text-primary font-semibold tabular-nums">{originalSvg.length || svgCode.length} B</span>
              </div>
              <div className="h-6 w-px bg-black/[0.08] dark:bg-white/[0.1]" />
              <div className="flex flex-col items-end">
                <span className="text-[10px] text-secondary font-semibold uppercase">{t('pages.svgConverter.optimize.current')}</span>
                <span className={cn("text-[13px] font-mono font-semibold tabular-nums", optimizedCode && originalSvg && optimizedCode.length < originalSvg.length ? "text-green" : "text-primary")}>
                  {svgCode.length} B
                  {optimizedCode && originalSvg && optimizedCode.length < originalSvg.length && (
                    <span className="ml-1 text-[11px]">(-{((1 - svgCode.length / originalSvg.length) * 100).toFixed(1)}%)</span>
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-secondary uppercase tracking-wider">{t('pages.svgConverter.optimize.mode')}</label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f2f2f7] dark:bg-white/[0.08]">
                {(['safe', 'aggressive'] as const).map(m => (
                  <button
                    key={m}
                    type="button"
                    disabled={!svgCode}
                    onClick={() => handleToggleOptimize(m)}
                    className={cn(
                      "emil-press py-1.5 px-2 rounded-lg text-[12px] font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed",
                      optimizeMode === m
                        ? "bg-white dark:bg-[#2c2c2e] text-[#1d1d1f] dark:text-white shadow-sm ring-1 ring-black/[0.05] dark:ring-white/[0.08]"
                        : "text-secondary hover:text-primary"
                    )}
                  >
                    {t(`pages.svgConverter.optimize.mode${m === 'safe' ? 'Safe' : 'Aggressive'}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-black/[0.06] dark:border-white/[0.08]">
              <button type="button" disabled={!svgCode} onClick={handleBeautifyCode} className="emil-press w-full py-2 px-3 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[12px] font-medium text-primary flex items-center justify-center gap-1.5 transition-colors">
                <AlignLeft size={13} /> {ui.beautifyCode}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" disabled={!svgCode} onClick={handleCopySVG} className="emil-press py-2 px-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex justify-center items-center gap-1.5 transition-colors">
                  <Code2 size={12} /> <span className="truncate">{t('pages.svgConverter.optimize.copySvg')}</span>
                </button>
                <button type="button" disabled={!svgCode || !optimizedCode || !originalSvg} onClick={() => { if (originalSvg) { setSvgCode(originalSvg); setOptimizedCode(''); setOptimizeMode(null); pushToHistory(originalSvg); toast.success(t('pages.svgConverter.optimize.restored')) } }} className="emil-press py-2 px-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#e8e8ed] dark:hover:bg-white/[0.12] disabled:opacity-40 disabled:cursor-not-allowed text-[11.5px] font-medium text-primary flex justify-center items-center gap-1.5 transition-colors">
                  <span className="truncate">{t('pages.svgConverter.optimize.copyOriginal')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {desktopTab === 'export' && (
          <ExportPanel svgCode={svgCode} />
        )}
      </div>
    </div>
  )

  const renderEmptyState = () => (
    <div className="flex-1 overflow-y-auto flex flex-col items-center bg-transparent">
      <div className="w-full max-w-3xl px-4 pt-6 pb-12 mx-auto flex flex-col items-center gap-5">
        {/* Upload Dropzone */}
        <div onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-border hover:border-orange/50 rounded-2xl flex flex-col items-center justify-center py-6 px-4 cursor-pointer bg-white dark:bg-bg-surface shadow-sm hover:shadow-md transition-all group">
          <h2 className="text-lg font-bold text-primary mb-1">{t('pages.svgConverter.upload')} SVG</h2>
          <p className="text-xs text-tertiary text-center max-w-[320px]">
            {t('pages.svgConverter.empty.desc')}
          </p>
        </div>

        {/* Actions Area */}
        <div className="w-full grid grid-cols-3 gap-3">
          <button onClick={() => setShowCodePrompt(true)} className="emil-press flex items-center justify-center gap-2 p-3 bg-white dark:bg-bg-surface border border-border rounded-2xl shadow-sm hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06] text-sm font-semibold text-primary transition-all">
            <Code2 size={16} /> <span className="truncate">{t('pages.svgConverter.pasteCode')}</span>
          </button>
          <button onClick={() => setShowUrlPrompt(true)} className="emil-press flex items-center justify-center gap-2 p-3 bg-white dark:bg-bg-surface border border-border rounded-2xl shadow-sm hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06] text-sm font-semibold text-primary transition-all">
            <LinkIcon size={16} /> URL
          </button>
          <button onClick={() => setShowLibrary(true)} className="emil-press flex items-center justify-center gap-2 p-3 bg-white dark:bg-bg-surface border border-border rounded-2xl shadow-sm hover:bg-[#f5f5f7] dark:hover:bg-white/[0.06] text-sm font-semibold text-primary transition-all">
            <Library size={16} /> {t('pages.svgConverter.library')}
          </button>
        </div>
        <div className="w-full bg-white dark:bg-bg-surface rounded-2xl border border-border p-4 shadow-sm">
          <p className="text-sm font-bold text-primary mb-3">{t('pages.svgConverter.empty.startFromExample')}</p>
          <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
            {HOME_ICONS.map(name => (
              <button key={name} onClick={() => handleLoadPreset(name)} className="emil-press flex flex-col items-center gap-1.5 p-2 rounded-xl border border-border hover:border-orange hover:text-orange text-primary transition-all shadow-sm hover:shadow-md">
                <img src={`/icons/svg/${name}.svg`} alt={name} width={20} height={20} className="w-5 h-5 opacity-70 dark:invert transition-all" />
                <span className="text-[10px] text-secondary text-center truncate w-full">{name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 w-full">
          <ToolArticleBody toolKey="svgConverter" />
        </div>
      </div>
    </div>
  )

  return (
    <>
<input type="file" ref={fileInputRef} onChange={e => { if (e.target.files) onDrop(Array.from(e.target.files)) }} accept=".svg" className="hidden" />

      <div className="h-[calc(100dvh-56px)] md:h-[calc(100dvh-60px)] overflow-hidden flex flex-col bg-white dark:bg-black text-[#1d1d1f] dark:text-[#f5f5f7] transition-colors">
<div className="flex-1 flex flex-row overflow-hidden relative">
          {/* Desktop sidebar (Left) — Compact Zero-Scroll Apple macOS 3-Tab Inspector */}
          <div className="hidden md:flex flex-col w-[272px] lg:w-[288px] shrink-0 bg-white dark:bg-[#1c1c1e] border-r border-black/[0.06] dark:border-white/[0.08] z-10 overflow-hidden">
            {renderSidebar()}
          </div>

          <div {...getRootProps()} className={cn("flex-1 flex flex-col relative bg-white dark:bg-bg-surface overflow-hidden outline-none", isDragActive && "ring-4 ring-orange/500 ring-opacity-50")}>
            {renderToolbar()}

            {syntaxError && (
              <div className="absolute top-12 left-0 right-0 z-50 mx-auto max-w-2xl bg-red-500/95 text-white px-4 py-2.5 rounded-b-xl flex items-start gap-2 shadow-lg backdrop-blur-sm animate-in slide-in-from-top-4 duration-300 pointer-events-none">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="text-xs font-bold uppercase tracking-wider">{t('pages.svgConverter.syntaxError')}</span>
                  <span className="text-[11px] opacity-90 break-all leading-tight mt-0.5 font-mono">{syntaxError}</span>
                </div>
              </div>
            )}

            <div className="flex-1 flex overflow-hidden relative">
              {svgCode ? (
                <div className="flex-1 flex w-full h-full">
                  {(viewMode === 'split' || viewMode === 'code') && (
                    <div className={cn("flex flex-col border-r border-border bg-[#1e1e1e] text-[#d4d4d4] font-mono text-sm overflow-hidden", viewMode === 'split' ? "w-1/2" : "w-full")}>
                      <div className="flex items-center justify-between px-4 py-2 border-b border-[#2d2d2d] bg-[#252526] shrink-0">
                        <span className="text-xs font-medium text-white/70">{t('pages.svgConverter.code.title')}</span>
                        <button onClick={handleCopySVG} className="text-xs text-white/50 hover:text-white transition-colors flex items-center gap-1"><Code2 size={12} /> {t('pages.svgConverter.code.copy')}</button>
                      </div>
                      <div className="flex-1 w-full h-full bg-[#1e1e1e] overflow-auto">
                        <Editor
                          value={svgCode}
                          onValueChange={code => { setSvgCode(code); if (optimizedCode) setOptimizedCode('') }}
                          highlight={code => Prism.highlight(code, Prism.languages.markup, 'markup')}
                          padding={16}
                          className="font-mono text-sm min-h-full"
                          style={{ fontFamily: '"Fira Code", "JetBrains Mono", monospace', minHeight: '100%', width: '100%' }}
                        />
                      </div>
                    </div>
                  )}
                  {(viewMode === 'split' || viewMode === 'preview') && (
                    <div ref={workspaceRef} className={cn("flex-1 flex flex-col items-center justify-center overflow-hidden relative p-4", bgMode === 'light' ? "bg-white" : bgMode === 'dark' ? "bg-black" : "", isDragging ? "cursor-grabbing" : "cursor-default")}
                      style={{ touchAction: 'none', ...(bgMode === 'grid' ? { backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Cpath fill='%23000' fill-opacity='0.05' d='M0 0h16v16H0z'/%3E%3Cpath fill='%23000' fill-opacity='0.1' d='M0 0h1v16H0zm0 0h16v1H0z'/%3E%3C/svg%3E")` } : {}) }}
                      onWheel={(e) => {
                        if (e.deltaY > 0) setZoom(z => Math.max(10, z - 10))
                        else setZoom(z => Math.min(5000, z + 10))
                      }}
                      onTouchStart={(e) => {
                        if (e.touches.length >= 2) {
                          isPinching.current = true;
                          mouseDownPos.current = null;
                          elementDragState.current = null;
                          lastPanPos.current = null;
                          setSelectionBox(null);

                          const dist = Math.hypot(
                            e.touches[0].clientX - e.touches[1].clientX,
                            e.touches[0].clientY - e.touches[1].clientY
                          );
                          initialPinchDist.current = dist;
                          initialZoom.current = zoom;
                        }
                      }}
                      onTouchMove={(e) => {
                        if (e.touches.length === 2 && initialPinchDist.current !== null && initialZoom.current !== null) {
                          const dist = Math.hypot(
                            e.touches[0].clientX - e.touches[1].clientX,
                            e.touches[0].clientY - e.touches[1].clientY
                          );
                          const scale = dist / initialPinchDist.current;
                          const newZoom = Math.min(5000, Math.max(10, initialZoom.current * scale));
                          setZoom(Math.round(newZoom));
                        }
                      }}
                      onTouchEnd={(e) => {
                        if (e.touches.length < 2) {
                          initialPinchDist.current = null;
                          initialZoom.current = null;
                          setTimeout(() => { isPinching.current = false; }, 100);
                        }
                      }}
                      onPointerDown={(e) => {
                        if (isPinching.current) return;
                        try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
                        mouseDownPos.current = { x: e.clientX, y: e.clientY }
                        isPanningRef.current = false

                        const target = e.target as HTMLElement
                        if (target.closest('#selection-box-overlay')) return;
                        const el = pickElementAtPoint(e.clientX, e.clientY, target);
                        
                        if (el) {
                          lastPanPos.current = null;

                          // 濡傛灉鐐逛腑鐨勬槸鏂板浘褰紝椤轰究甯敤鎴烽€変腑瀹?
                          const id = el.getAttribute('data-editor-id')!
                          if (!selectedElement || selectedElement.id !== id) {
                            const info = allElements.find(e => e.id === id)
                            if (info) setSelectedElement(info)
                          }

                          const svgEl = (el as any).ownerSVGElement as SVGSVGElement | undefined
                          if (!svgEl) return;

                          let parentCTM = svgEl.getScreenCTM()
                          const parent = el.parentNode as SVGGraphicsElement
                          if (parent && parent.getScreenCTM) {
                            parentCTM = parent.getScreenCTM()
                          }

                          if (parentCTM) {
                            const pt = getMousePositionInSVG(e.clientX, e.clientY, svgEl, parentCTM)

                            let paddingX = 0; let paddingY = 0;
                            const ratio = getSvgScaleRatio(svgEl)
                            const strokeW = parseFloat(getComputedStyle(el).strokeWidth) || 0
                            if (strokeW > 0) {
                              paddingX = (strokeW * ratio.ratioX) / 2 || 0
                              paddingY = (strokeW * ratio.ratioY) / 2 || 0
                            }

                            elementDragState.current = {
                              id, el, svgEl, ctm: parentCTM,
                              startXInSVG: pt.x,
                              startYInSVG: pt.y,
                              lastDx: 0, lastDy: 0,
                              originalTransform: el.getAttribute('transform') || '',
                              paddingX, paddingY
                            }
                          }
                          return;
                        }

                        lastPanPos.current = { x: e.clientX, y: e.clientY };
                      }}
                      onPointerMove={(e) => {
                        if (isPinching.current) return;
                        // 澶勭悊鍥惧舰鎷栨嫿
                        if (elementDragState.current) {
                          const state = elementDragState.current;
                          const currentPt = getMousePositionInSVG(e.clientX, e.clientY, state.svgEl, state.ctm)

                          if (state.isResizing) {
                            let kX = 1; let kY = 1;

                            if (state.resizeDir === 'e' || state.resizeDir === 'w') {
                              let raw = (currentPt.x - state.anchorX!) / (state.startXInSVG - state.anchorX!);
                              kX = isNaN(raw) || Math.abs(raw) < 0.05 ? (raw < 0 ? -0.05 : 0.05) : raw;
                              kY = 1;
                            } else if (state.resizeDir === 'n' || state.resizeDir === 's') {
                              let raw = (currentPt.y - state.anchorY!) / (state.startYInSVG - state.anchorY!);
                              kY = isNaN(raw) || Math.abs(raw) < 0.05 ? (raw < 0 ? -0.05 : 0.05) : raw;
                              kX = 1;
                            } else {
                              const currentDist = Math.sqrt(
                                Math.pow(currentPt.x - state.anchorX!, 2) + Math.pow(currentPt.y - state.anchorY!, 2)
                              );
                              let k = currentDist / state.startDist!;
                              if (isNaN(k) || k <= 0.05) k = 1;
                              kX = k; kY = k;
                            }

                            const newScaleX = state.startScaleX! * kX;
                            const newScaleY = state.startScaleY! * kY;
                            const newTx = state.anchorX! - (state.anchorX! - state.startTx!) * kX;
                            const newTy = state.anchorY! - (state.anchorY! - state.startTy!) * kY;

                            state.lastScaleX = newScaleX;
                            state.lastScaleY = newScaleY;
                            state.lastTx = newTx;
                            state.lastTy = newTy;

                            const t = parseTransform(state.originalTransform);
                            t.scaleX = newScaleX;
                            t.scaleY = newScaleY;
                            t.tx = newTx;
                            t.ty = newTy;
                            state.el.setAttribute('transform', buildTransform(t));
                          } else {
                            // 8px hysteresis (apple-design §10): prevents finger jitter during a tap from dragging the shape
                            if (
                              state.lastDx === 0 &&
                              state.lastDy === 0 &&
                              mouseDownPos.current &&
                              Math.hypot(e.clientX - mouseDownPos.current.x, e.clientY - mouseDownPos.current.y) < 8
                            ) {
                              return;
                            }
                            const dx = currentPt.x - state.startXInSVG;
                            const dy = currentPt.y - state.startYInSVG;
                            state.lastDx = dx;
                            state.lastDy = dy;
                            const t = parseTransform(state.originalTransform)
                            t.tx += dx;
                            t.ty += dy;
                            state.el.setAttribute('transform', buildTransform(t))
                          }

                          // Sync selection box 1:1 with exact bounding rect (no double stroke inflation)
                          const boxEl = document.getElementById('selection-box-overlay')
                          if (boxEl && workspaceRef.current) {
                            const rect = state.el.getBoundingClientRect()
                            const workspaceRect = workspaceRef.current.getBoundingClientRect()

                            let w = rect.width
                            let h = rect.height
                            let x = rect.left - workspaceRect.left
                            let y = rect.top - workspaceRect.top

                            if (w < 20) { x -= (20 - w) / 2; w = 20; }
                            if (h < 20) { y -= (20 - h) / 2; h = 20; }

                            boxEl.style.left = `${x}px`
                            boxEl.style.top = `${y}px`
                            boxEl.style.width = `${w}px`
                            boxEl.style.height = `${h}px`
                          }
                          return;
                        }

                        // Synchronous 1:1 canvas panning (4px hysteresis, zero React state lag)
                        if (!lastPanPos.current) return
                        if (!isPanningRef.current && mouseDownPos.current) {
                          if (Math.hypot(e.clientX - mouseDownPos.current.x, e.clientY - mouseDownPos.current.y) < 4) {
                            return
                          }
                          isPanningRef.current = true
                          setIsDragging(true)
                          lastPanPos.current = { x: e.clientX, y: e.clientY }
                          return
                        }
                        if (isPanningRef.current) {
                          const dx = e.clientX - lastPanPos.current.x
                          const dy = e.clientY - lastPanPos.current.y
                          lastPanPos.current = { x: e.clientX, y: e.clientY }
                          setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }))
                        }
                      }}
                      onPointerUp={(e) => {
                        try { e.currentTarget.releasePointerCapture(e.pointerId); } catch {}
                        isPanningRef.current = false
                        if (isPinching.current) return;
                        if (elementDragState.current) {
                          const state = elementDragState.current;
                          // 鍏佽鏋佸皬鐨勮宸紝闃叉琚瘑鍒负鎷栨嫿
                          if (state.isResizing) {
                            if (state.lastScaleX !== undefined) {
                              const t = parseTransform(state.originalTransform);
                              t.scaleX = state.lastScaleX;
                              t.scaleY = state.lastScaleY!;
                              t.tx = state.lastTx!;
                              t.ty = state.lastTy!;
                              const index = allElements.find(e => e.id === state.id)?.index;
                              if (index !== undefined) {
                                handleUpdateSvg(updateElementAttribute(svgCode, index, 'transform', buildTransform(t)))
                              }
                            }
                          } else if (Math.abs(state.lastDx) > 0.1 || Math.abs(state.lastDy) > 0.1) {
                            const t = parseTransform(state.originalTransform)
                            t.tx += state.lastDx;
                            t.ty += state.lastDy;
                            const finalTransform = buildTransform(t)

                            // 鏌ユ壘鍏冪礌鐨?index
                            const index = allElements.find(e => e.id === state.id)?.index;
                            if (index !== undefined) {
                              // 鎶婄疮绉殑浣嶇Щ鍐欏叆鍒?SVG 骞跺瓨鍏ユ挙閿€鏍?
                              const newCode = updateElementAttribute(svgCode, index, 'transform', finalTransform)
                              handleUpdateSvg(newCode)
                            }
                          }
                          elementDragState.current = null;
                        }

                        setIsDragging(false); lastPanPos.current = null;
                      }}
                      onPointerCancel={() => { isPanningRef.current = false; setIsDragging(false); lastPanPos.current = null; elementDragState.current = null; }}

                      onClick={(e) => {
                        // 闃叉鐪熸鐨勬嫋鎷界粨鏉熷悗璇Е onClick 瀵艰嚧鍙栨秷閫夋嫨
                        if (mouseDownPos.current && (
                          Math.abs(e.clientX - mouseDownPos.current.x) > 10 ||
                          Math.abs(e.clientY - mouseDownPos.current.y) > 10
                        )) {
                          return;
                        }

                        const target = e.target as HTMLElement
                        if (target.closest('#selection-box-overlay')) return;

                        const el = pickElementAtPoint(e.clientX, e.clientY, target);

                        if (el) {
                          const id = el.getAttribute('data-editor-id')!
                          const info = allElements.find(e => e.id === id)
                          if (info) setSelectedElement(info)
                        } else {
                          // 鐐瑰嚮鍒扮┖鐧藉尯鍩燂紝鍙栨秷閫夋嫨
                          setSelectedElement(null)
                        }
                      }}
                    >
                      <div
                        ref={previewRef}
                        className="svg-preview-container flex items-center justify-center origin-center [&>svg]:overflow-visible [&_svg_*]:cursor-pointer"
                        style={{
                          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom / 100})`,
                        }}
                        dangerouslySetInnerHTML={{ __html: processedSVG.html || sanitizedSVG }}
                      />

                      {selectionBox && (
                        <div
                          id="selection-box-overlay"
                          className="absolute pointer-events-none border-[1.5px] border-[#007AFF] z-20"
                          style={{
                            left: selectionBox.x,
                            top: selectionBox.y,
                            width: selectionBox.w,
                            height: selectionBox.h,
                          }}
                        >
                          {/* Floating Canvas Selection Action HUD (Rotate / Duplicate / Layer / Delete) */}
                          {selectedElement && (
                            <div
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => e.stopPropagation()}
                              className={cn(
                                "absolute left-1/2 -translate-x-1/2 pointer-events-auto z-30 flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-white dark:bg-[#2c2c2e] border border-black/[0.08] dark:border-white/[0.12] shadow-lg",
                                selectionBox.y < 52 ? "-bottom-11" : "-top-11"
                              )}
                            >
                              <button
                                type="button"
                                title={t('common.panel.rotate')}
                                onClick={() => {
                                  const tf = parseTransform(getElementAttribute(svgCode, selectedElement.index, 'transform'));
                                  tf.rotate = (tf.rotate + 90) % 360;
                                  handleUpdateSvg(updateElementAttribute(svgCode, selectedElement.index, 'transform', buildTransform(tf)), selectedElement.index);
                                }}
                                className="emil-press w-7 h-7 rounded-full flex items-center justify-center text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.1] transition-colors"
                              >
                                <RotateCw size={13} />
                              </button>
                              <button
                                type="button"
                                title={ui.duplicate}
                                onClick={handleDuplicateSelected}
                                className="emil-press w-7 h-7 rounded-full flex items-center justify-center text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.1] transition-colors"
                              >
                                <CopyPlus size={13} />
                              </button>
                              <button
                                type="button"
                                title={t('common.panel.bringForward')}
                                onClick={() => {
                                  const res = moveSvgElementLayer(svgCode, selectedElement.index, 'forward');
                                  if (res.svgCode !== svgCode) handleUpdateSvg(res.svgCode, res.newIndex);
                                }}
                                className="emil-press w-7 h-7 rounded-full flex items-center justify-center text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.1] transition-colors"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                title={t('common.panel.sendBackward')}
                                onClick={() => {
                                  const res = moveSvgElementLayer(svgCode, selectedElement.index, 'backward');
                                  if (res.svgCode !== svgCode) handleUpdateSvg(res.svgCode, res.newIndex);
                                }}
                                className="emil-press w-7 h-7 rounded-full flex items-center justify-center text-primary hover:bg-[#f5f5f7] dark:hover:bg-white/[0.1] transition-colors"
                              >
                                <ArrowDown size={13} />
                              </button>
                              <div className="w-px h-3.5 bg-black/[0.08] dark:bg-white/[0.12] mx-0.5" />
                              <button
                                type="button"
                                title={t('common.panel.delete')}
                                onClick={() => {
                                  const next = removeSvgElement(svgCode, selectedElement.index);
                                  setSelectedElement(null);
                                  handleUpdateSvg(next);
                                }}
                                className="emil-press w-7 h-7 rounded-full flex items-center justify-center text-red hover:bg-red-muted transition-colors"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          )}


                          {/* 鍥涙潯杈规媺浼告帶鍒舵焺 (杈圭紭鍚搁檮鍖? */}
                          {selectionBox.w > 30 && selectionBox.h > 30 && ['n', 's', 'w', 'e'].map(dir => (
                            <div key={dir}
                              onPointerDown={(e) => { e.stopPropagation(); handleResizeStart(e, dir); }}
                              className={cn(
                                "absolute pointer-events-auto hover:bg-[#007AFF]/20 transition-colors z-[21] touch-none",
                                ['n', 's'].includes(dir) ? "h-[20px] w-[calc(100%-20px)] left-[10px] opacity-0 hover:opacity-100" : "w-[20px] h-[calc(100%-20px)] top-[10px] opacity-0 hover:opacity-100",
                                dir === 'n' ? '-top-[10px]' : '',
                                dir === 's' ? '-bottom-[10px]' : '',
                                dir === 'w' ? '-left-[10px]' : '',
                                dir === 'e' ? '-right-[10px]' : ''
                              )}
                              style={{ cursor: `${dir}-resize` }}
                            />
                          ))}

                          {/* 鍥涗釜瑙掔缉鏀炬帶鍒舵焺 (楂樹寒鏄剧ず) */}
                          {['nw', 'ne', 'sw', 'se'].map(dir => (
                            <div key={dir}
                              onPointerDown={(e) => { e.stopPropagation(); handleResizeStart(e, dir); }}
                              className={cn(
                                "absolute w-[10px] h-[10px] bg-white border-[1.5px] border-[#007AFF] pointer-events-auto hover:bg-[#007AFF] transition-colors z-[22] touch-none",
                                selectionBox.w > 30 && selectionBox.h > 30 ? "after:absolute after:content-[''] after:-inset-[12px]" : "", // 鍙湁鍥惧舰瓒冲澶ф椂鎵嶆坊鍔犲ぇ鐑尯锛岄伩鍏嶉伄鎸″井灏忓厓绱犵殑涓績鎷栨嫿鍖?

                                dir.includes('n') ? '-top-[5px]' : '-bottom-[5px]',
                                dir.includes('w') ? '-left-[5px]' : '-right-[5px]'
                              )}
                              style={{ cursor: `${dir}-resize` }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : renderEmptyState()}
            </div>
          </div>

          {/* Desktop Right Sidebar — Apple macOS Properties Inspector */}
          <div className="hidden md:flex flex-col w-[260px] lg:w-[280px] shrink-0 bg-white dark:bg-[#1c1c1e] border-l border-black/[0.06] dark:border-white/[0.08] z-10">
            {selectedElement ? (
              <PropertiesPanel
                element={selectedElement}
                svgCode={svgCode}
                onUpdateSvg={handleUpdateSvg}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-5 bg-bg-base">
                <div className="w-full h-full border-[1.5px] border-dashed border-border rounded-2xl flex flex-col items-center justify-center p-6 text-center shadow-sm bg-white/30 dark:bg-black/10">
                  <div className="w-12 h-12 mb-4 rounded-full bg-bg-subtle flex items-center justify-center text-secondary shadow-inner">
                    <MousePointer2 size={22} />
                  </div>
                  <h3 className="text-xs font-bold text-primary mb-2 uppercase tracking-widest">
                    {t('common.panel.noSelection')}
                  </h3>
                  <p className="text-[11px] text-secondary leading-relaxed max-w-[160px]">
                    {t('common.panel.noSelectionHint')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Native iOS-Style Editor Controls (Hidden in pure Code view so user gets 100% full-height code editor!) */}
        {svgCode && (
          <div className="md:hidden relative flex flex-col shrink-0 z-30">
            {/* Fixed-Height (48px) Contextual Bar — ONLY in Canvas view */}
            {viewMode !== 'code' && (
              <div className="h-[48px] shrink-0 px-3 bg-white dark:bg-[#1c1c1e] border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2 overflow-hidden">
              {selectedElement ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[12px] font-mono font-semibold text-[#1d1d1f] dark:text-white px-2 py-1 rounded-lg bg-[#f5f5f7] dark:bg-white/[0.08] truncate max-w-[84px]">
                      &lt;{selectedElement.tagName}&gt;
                    </span>

                    {/* 1-Tap Fill Color */}
                    <label className="emil-press flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] cursor-pointer shrink-0 whitespace-nowrap">
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(selectedElement.attributes.fill || '') ? selectedElement.attributes.fill : '#f97316'}
                        onChange={(e) => handleUpdateSvg(updateElementAttribute(svgCode, selectedElement.index, 'fill', e.target.value), selectedElement.index)}
                        className="w-4 h-4 rounded-full border-0 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="text-[11.5px] font-medium text-primary whitespace-nowrap">{t('common.panel.fill', 'Fill')}</span>
                    </label>

                    {/* 1-Tap Stroke Color */}
                    <label className="emil-press flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] cursor-pointer shrink-0 whitespace-nowrap">
                      <input
                        type="color"
                        value={/^#[0-9a-f]{6}$/i.test(selectedElement.attributes.stroke || '') ? selectedElement.attributes.stroke : '#1d1d1f'}
                        onChange={(e) => handleUpdateSvg(updateElementAttribute(svgCode, selectedElement.index, 'stroke', e.target.value), selectedElement.index)}
                        className="w-4 h-4 rounded-full border-0 p-0 bg-transparent cursor-pointer shrink-0"
                      />
                      <span className="text-[11.5px] font-medium text-primary whitespace-nowrap">{t('common.panel.stroke', 'Stroke')}</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      className="emil-press w-8 h-8 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-primary flex items-center justify-center"
                      aria-label={ui.duplicate}
                      title={ui.duplicate}
                    >
                      <CopyPlus size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileTab(mobileTab === 'properties' ? null : 'properties')}
                      className="emil-press h-8 px-3 rounded-full bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] text-[12px] font-semibold flex items-center gap-1"
                      aria-label="More properties"
                    >
                      <Sliders size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = removeSvgElement(svgCode, selectedElement.index);
                        setSelectedElement(null);
                        handleUpdateSvg(next);
                      }}
                      className="emil-press w-8 h-8 rounded-full bg-red-muted text-red flex items-center justify-center"
                      aria-label="Delete element"
                    >
                      <Trash2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedElement(null)}
                      className="emil-press w-8 h-8 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-secondary flex items-center justify-center"
                      aria-label="Deselect"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <Layers size={14} className="text-secondary shrink-0 mr-0.5" />
                  {processedSVG.elements.slice(0, 24).map((el) => (
                    <button
                      key={el.id}
                      type="button"
                      onClick={() => setSelectedElement(el)}
                      className="emil-press shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] text-[11.5px] font-mono text-primary"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{
                          backgroundColor:
                            el.attributes.fill && el.attributes.fill !== 'none'
                              ? el.attributes.fill
                              : el.attributes.stroke || '#f97316',
                        }}
                      />
                      <span>{el.tagName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            )}

            {/* Overlay iOS Bottom Sheet — position: fixed z-50 so it cleanly sits above canvas & selection box */}
            {mobileTab !== null && (
              <div
                className="fixed left-0 right-0 z-50 bg-white dark:bg-[#1c1c1e] border-t border-black/[0.08] dark:border-white/[0.1] rounded-t-3xl shadow-[0_-12px_36px_rgba(0,0,0,0.18)] flex flex-col max-h-[46dvh]"
                style={{ bottom: viewMode === 'code' ? '0px' : 'calc(54px + env(safe-area-inset-bottom))' }}
              >
                {/* iOS Grab Handle + Sheet Header */}
                <div
                  onClick={() => setMobileTab(null)}
                  className="flex flex-col items-center pt-2 pb-2 px-4 border-b border-border shrink-0 cursor-pointer"
                >
                  <div className="w-9 h-1 rounded-full bg-gray-300 dark:bg-gray-600 mb-2" />
                  <div className="w-full flex items-center justify-between gap-2">
                    {mobileTab === 'properties' && editableShapes.length > 0 ? (
                      <div
                        className="flex items-center gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => stepSelectedElement(-1)}
                          className="emil-press w-7 h-7 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] flex items-center justify-center text-primary"
                          aria-label="Previous element"
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <span className="text-[13px] font-mono font-semibold text-primary px-1.5">
                          {selectedElement
                            ? `<${selectedElement.tagName}> ${Math.max(1, editableShapes.findIndex((e) => e.id === selectedElement.id) + 1)}/${editableShapes.length}`
                            : `${t('common.panel.selectedElement', 'Properties')} (${editableShapes.length})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => stepSelectedElement(1)}
                          className="emil-press w-7 h-7 rounded-full bg-[#f5f5f7] dark:bg-white/[0.08] flex items-center justify-center text-primary"
                          aria-label="Next element"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[13.5px] font-semibold text-primary">
                        {mobileTab === 'properties' && (selectedElement ? `<${selectedElement.tagName}>` : t('common.panel.selectedElement', 'Properties'))}
                        {mobileTab === 'insert' && ui.insertShape}
                        {mobileTab === 'recolor' && ui.recolorTitle}
                        {mobileTab === 'transform' && ui.transformTitle}
                        {mobileTab === 'export' && t('common.export', 'Export')}
                        {mobileTab === 'import' && t('pages.svgConverter.upload')}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setMobileTab(null); }}
                      className="emil-press w-7 h-7 rounded-full bg-bg-subtle flex items-center justify-center text-secondary"
                      aria-label="Close panel"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>

                {/* Sheet Body */}
                <div className="overflow-y-auto overscroll-contain flex-1">
                  {mobileTab === 'properties' && (
                    <div className="w-full">
                      {selectedElement ? (
                        <div>
                          {/* 1-Tap Quick Fill Swatches right at thumb level */}
                          <div className="px-4 pt-3 pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-black/[0.06] dark:border-white/[0.08]">
                            {['#1d1d1f', '#ffffff', '#f97316', '#007aff', '#34c759', '#ff3b30', '#af52de', '#ffcc00', 'none'].map((swatch) => (
                              <button
                                key={swatch}
                                type="button"
                                onClick={() =>
                                  handleUpdateSvg(
                                    updateElementAttribute(svgCode, selectedElement.index, 'fill', swatch),
                                    selectedElement.index
                                  )
                                }
                                title={swatch}
                                className={cn(
                                  "emil-press w-7 h-7 rounded-full shrink-0 border transition-transform",
                                  swatch === 'none'
                                    ? "bg-checkerboard border-border"
                                    : "border-black/15 dark:border-white/20",
                                  selectedElement.attributes.fill?.toLowerCase() === swatch && "ring-2 ring-orange ring-offset-2 dark:ring-offset-[#1c1c1e]"
                                )}
                                style={swatch !== 'none' ? { backgroundColor: swatch } : undefined}
                              />
                            ))}
                          </div>
                          <PropertiesPanel
                            element={selectedElement}
                            svgCode={svgCode}
                            onUpdateSvg={handleUpdateSvg}
                            compact
                          />
                        </div>
                      ) : (
                        <div className="p-4 space-y-3">
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-secondary">
                            <Layers size={14} className="text-orange" />
                            <span>{t('common.panel.noSelectionHint')}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {processedSVG.elements.slice(0, 20).map((el) => (
                              <button
                                key={el.id}
                                type="button"
                                onClick={() => setSelectedElement(el)}
                                className="emil-press flex items-center gap-2 px-3 py-2.5 rounded-xl bg-bg-subtle border border-border text-left"
                              >
                                <span
                                  className="w-3.5 h-3.5 rounded-full border border-border shrink-0"
                                  style={{ backgroundColor: el.attributes.fill && el.attributes.fill !== 'none' ? el.attributes.fill : el.attributes.stroke || '#f97316' }}
                                />
                                <span className="text-[12.5px] font-mono text-primary truncate">
                                  {el.tagName} #{el.index + 1}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {mobileTab === 'recolor' && (
                    <div className="p-4 space-y-5">
                      {/* Detected SVG Colors */}
                      <div className="space-y-2.5">
                        <div className="text-[12px] font-semibold text-secondary">
                          {ui.svgColors} ({svgColors.length})
                        </div>
                        {svgColors.length > 0 ? (
                          <div className="flex flex-wrap gap-2.5">
                            {svgColors.map((c) => (
                              <label
                                key={c.hex}
                                className="emil-press flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-bg-subtle border border-border cursor-pointer"
                              >
                                <input
                                  type="color"
                                  value={c.hex}
                                  onChange={(e) => handleReplaceColor(c.raw, c.hex, e.target.value)}
                                  className="w-5 h-5 rounded-full border-0 p-0 bg-transparent cursor-pointer"
                                />
                                <span className="text-[12px] font-mono text-primary uppercase">{c.hex}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[12.5px] text-secondary">
                            {ui.noHexColors}
                          </p>
                        )}
                      </div>

                      {/* 1-Tap Apple / Pro Curated Palettes */}
                      <div className="space-y-2.5 pt-3 border-t border-border">
                        <div className="text-[12px] font-semibold text-secondary">{ui.quickPalettes}</div>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { name: ui.presets.sunset, colors: ['#f97316', '#fbbf24', '#1d1d1f', '#fff7ed'] },
                            { name: ui.presets.appleBlue, colors: ['#007aff', '#5ac8fa', '#1c1c1e', '#f2f2f7'] },
                            { name: ui.presets.emerald, colors: ['#10b981', '#34d399', '#064e3b', '#ecfdf5'] },
                            { name: ui.presets.violet, colors: ['#af52de', '#5856d6', '#1c1c1e', '#f5f3ff'] },
                            { name: ui.presets.midnight, colors: ['#18181b', '#52525b', '#a1a1aa', '#f4f4f5'] },
                            { name: ui.presets.coral, colors: ['#ff2d55', '#ff9500', '#1d1d1f', '#fff1f2'] },
                          ].map((preset) => (
                            <button
                              key={preset.name}
                              type="button"
                              onClick={() => handleApplyPaletteTheme(preset.colors)}
                              className="emil-press flex flex-col gap-1.5 p-2.5 rounded-xl bg-bg-subtle border border-border text-left"
                            >
                              <span className="text-[12px] font-semibold text-primary">{preset.name}</span>
                              <div className="flex h-2.5 w-full rounded-full overflow-hidden">
                                {preset.colors.map((c, i) => (
                                  <span key={i} className="flex-1" style={{ backgroundColor: c }} />
                                ))}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {mobileTab === 'insert' && (
                    <div className="p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button type="button" onClick={() => { handleInsertShape('rect'); setMobileTab(null); }} className="emil-press flex items-center gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[13.5px] font-semibold text-primary">
                          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#2c2c2e] flex items-center justify-center text-orange shadow-sm"><Square size={18} /></div>
                          <span>{ui.shapeRect}</span>
                        </button>
                        <button type="button" onClick={() => { handleInsertShape('circle'); setMobileTab(null); }} className="emil-press flex items-center gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[13.5px] font-semibold text-primary">
                          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#2c2c2e] flex items-center justify-center text-orange shadow-sm"><Circle size={18} /></div>
                          <span>{ui.shapeCircle}</span>
                        </button>
                        <button type="button" onClick={() => { handleInsertShape('line'); setMobileTab(null); }} className="emil-press flex items-center gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[13.5px] font-semibold text-primary">
                          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#2c2c2e] flex items-center justify-center text-orange shadow-sm"><Minus size={18} /></div>
                          <span>{ui.shapeLine}</span>
                        </button>
                        <button type="button" onClick={() => { handleInsertShape('text'); setMobileTab(null); }} className="emil-press flex items-center gap-3 p-3.5 rounded-2xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[13.5px] font-semibold text-primary">
                          <div className="w-9 h-9 rounded-xl bg-white dark:bg-[#2c2c2e] flex items-center justify-center text-orange shadow-sm"><Type size={18} /></div>
                          <span>{ui.shapeText}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {mobileTab === 'transform' && (
                    <div className="p-4 space-y-4">
                      {/* Auto-Fit Canvas & Format XML */}
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={handleAutoFitViewBox} className="emil-press py-2.5 border border-border rounded-xl text-[12.5px] font-medium flex items-center justify-center gap-1.5 bg-bg-base text-primary">
                          <Crop size={14} className="text-orange" /> {ui.fitViewBox}
                        </button>
                        <button type="button" onClick={handleBeautifyCode} className="emil-press py-2.5 border border-border rounded-xl text-[12.5px] font-medium flex items-center justify-center gap-1.5 bg-bg-base text-primary">
                          <AlignLeft size={14} className="text-orange" /> {ui.beautifyCode}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {([90, 180, 270] as const).map(d => (
                          <button key={d} onClick={() => handleTransform(`rotate${d}` as any)} className="emil-press py-2.5 border border-border rounded-xl text-[13px] font-medium flex items-center justify-center gap-1 bg-bg-base text-primary">
                            <RotateCw size={14} /> {d}°
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => handleTransform('flipH')} className="emil-press py-2.5 border border-border rounded-xl text-[13px] font-medium flex items-center justify-center gap-1.5 bg-bg-base text-primary">
                          <FlipHorizontal size={14} /> {t('pages.svgConverter.transform.flipH')}
                        </button>
                        <button onClick={() => handleTransform('flipV')} className="emil-press py-2.5 border border-border rounded-xl text-[13px] font-medium flex items-center justify-center gap-1.5 bg-bg-base text-primary">
                          <FlipVertical size={14} /> {t('pages.svgConverter.transform.flipV')}
                        </button>
                      </div>
                      <div className="space-y-3 pt-3 border-t border-border">
                        <div className="flex items-center justify-between bg-bg-subtle p-3 rounded-xl border border-border">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-secondary font-bold uppercase">{t('pages.svgConverter.optimize.original')}</span>
                            <span className="text-sm font-mono text-primary font-bold">{originalSvg.length || svgCode.length} B</span>
                          </div>
                          <div className="h-4 w-px bg-border" />
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-secondary font-bold uppercase">{t('pages.svgConverter.optimize.current')}</span>
                            <span className={cn("text-sm font-mono font-bold", optimizedCode && originalSvg && optimizedCode.length < originalSvg.length ? "text-green" : "text-primary")}>
                              {svgCode.length} B
                              {optimizedCode && originalSvg && optimizedCode.length < originalSvg.length && (
                                <span className="ml-1.5">(-{((1 - svgCode.length / originalSvg.length) * 100).toFixed(1)}%)</span>
                              )}
                            </span>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#f2f2f7] dark:bg-white/[0.08]">
                          {(['safe', 'aggressive'] as const).map(m => (
                            <button key={m} onClick={() => handleToggleOptimize(m)} className={cn("emil-press py-2 px-3 rounded-lg text-[13px] font-semibold transition-all", optimizeMode === m ? "bg-white dark:bg-[#2c2c2e] text-[#1d1d1f] dark:text-white shadow-sm ring-1 ring-black/[0.05]" : "text-secondary hover:text-primary")}>
                              {t(`pages.svgConverter.optimize.mode${m === 'safe' ? 'Safe' : 'Aggressive'}`)}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {mobileTab === 'export' && (
                    <ExportPanel svgCode={svgCode} />
                  )}

                  {mobileTab === 'import' && (
                    <div className="p-4">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button onClick={() => { setMobileTab(null); fileInputRef.current?.click(); }} className="emil-press flex items-center justify-center gap-2 py-3 px-3 bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] font-semibold rounded-2xl text-[13px]"><Upload size={15} /> {t('pages.svgConverter.upload')}</button>
                        <button onClick={() => { setMobileTab(null); setShowCodePrompt(true); }} className="emil-press flex items-center justify-center gap-2 py-3 px-3 bg-[#f5f5f7] dark:bg-white/[0.08] text-primary font-semibold rounded-2xl text-[13px]"><Code2 size={15} /> {t('pages.svgConverter.pasteCode')}</button>
                        <button onClick={() => { setMobileTab(null); setShowUrlPrompt(true); }} className="emil-press flex items-center justify-center gap-2 py-3 px-3 bg-[#f5f5f7] dark:bg-white/[0.08] text-primary font-semibold rounded-2xl text-[13px]"><LinkIcon size={15} /> URL</button>
                        <button onClick={() => { setMobileTab(null); setShowLibrary(true); }} className="emil-press flex items-center justify-center gap-2 py-3 px-3 bg-[#f5f5f7] dark:bg-white/[0.08] text-primary font-semibold rounded-2xl text-[13px]"><Library size={15} /> {t('pages.svgConverter.library')}</button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Native iOS Frosted Glass Bottom Tab Bar — 5 Clean Editing Tabs (hidden in pure Code mode) */}
            {viewMode !== 'code' && (
              <nav
                aria-label="Editor tools"
                className="relative z-50 grid grid-cols-5 items-center border-t border-black/[0.08] dark:border-white/[0.08] bg-white/95 dark:bg-[#1c1c1e]/95 backdrop-blur-[20px] backdrop-saturate-[180%] px-1.5 pt-1.5 shrink-0"
                style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
              >
                {[
                  { id: 'properties' as const, icon: Sliders, label: t('common.panel.appearance', 'Style') },
                  { id: 'insert' as const, icon: PlusSquare, label: ui.insertShape },
                  { id: 'recolor' as const, icon: Palette, label: ui.palette },
                  { id: 'transform' as const, icon: Wand2, label: t('pages.svgConverter.optimize.mode', 'Tools') },
                  { id: 'export' as const, icon: Download, label: t('common.export', 'Export') },
                ].map((tab) => {
                  const active = mobileTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setMobileTab(active ? null : tab.id)}
                      className={cn(
                        "emil-press flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition-colors",
                        active ? "text-orange" : "text-secondary"
                      )}
                    >
                      <tab.icon size={19} strokeWidth={active ? 2.4 : 1.9} />
                      <span className="text-[10px] font-semibold leading-tight truncate max-w-[64px]">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        )}
      </div>

      {/* Icon Library Modal */}
      {showLibrary && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[85vh] bg-[#f8f9fa] dark:bg-bg-base rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 bg-white dark:bg-bg-surface border-b border-border shrink-0">
              <div className="flex items-center gap-2 text-primary font-bold"><Grid size={18} /> {t('pages.svgConverter.libraryModal.title')}</div>
              <button onClick={() => setShowLibrary(false)} className="p-1.5 text-secondary hover:text-primary rounded-lg hover:bg-bg-subtle"><X size={18} /></button>
            </div>
            <div className="p-4 bg-white dark:bg-bg-surface border-b border-border shrink-0">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
                <input type="text" value={librarySearch} onChange={e => { setLibrarySearch(e.target.value); setLibraryLimit(30) }} placeholder={t('pages.svgConverter.libraryModal.search')} className="w-full pl-9 pr-4 py-2.5 bg-bg-subtle border border-border rounded-xl text-sm outline-none focus:border-orange" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                {iconNames.filter(n => n.includes(librarySearch.toLowerCase())).slice(0, libraryLimit).map(name => (
                  <button key={name} onClick={() => handleLoadPreset(name)} className="flex flex-col items-center justify-center gap-2 aspect-square rounded-xl bg-white dark:bg-bg-surface border border-border hover:border-orange hover:text-orange text-primary transition-all shadow-sm hover:shadow-md">
                    <img src={`/icons/svg/${name}.svg`} alt={name} className="w-6 h-6 opacity-80 dark:invert transition-all" />
                    <span className="text-[10px] text-secondary text-center px-1 truncate w-full">{name}</span>
                  </button>
                ))}
              </div>
              {iconNames.filter(n => n.includes(librarySearch.toLowerCase())).length > libraryLimit && (
                <div className="py-8 flex justify-center">
                  <button onClick={() => setLibraryLimit(l => l + 30)} className="px-6 py-2 bg-white dark:bg-bg-surface border border-border rounded-full text-sm font-bold hover:text-orange hover:border-orange shadow-sm">{t('pages.svgConverter.libraryModal.loadMore')}</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* URL Modal */}
      {showUrlPrompt && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-bg-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2 text-primary font-bold"><LinkIcon size={18} /> {t('pages.svgConverter.urlModal.title')}</div>
              <button onClick={() => setShowUrlPrompt(false)} className="p-1.5 text-secondary hover:text-primary rounded-lg hover:bg-bg-subtle"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-secondary">{t('pages.svgConverter.urlModal.desc')}</p>
              <input type="text" autoFocus placeholder={t('pages.svgConverter.urlModal.placeholder')} value={urlInput} onChange={e => setUrlInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleLoadFromURL() }}
                className="w-full px-4 py-3 bg-bg-subtle border border-border rounded-xl text-sm outline-none focus:border-orange" />
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowUrlPrompt(false)} className="px-5 py-2 text-sm font-medium text-secondary hover:bg-bg-subtle rounded-xl">{t('pages.svgConverter.urlModal.cancel')}</button>
                <button onClick={handleLoadFromURL} disabled={!urlInput || isLoading} className={cn("emil-press px-5 py-2 text-sm font-semibold rounded-full transition-colors", !urlInput || isLoading ? "bg-bg-muted text-tertiary cursor-not-allowed" : "bg-[#1d1d1f] text-white hover:bg-[#333336] dark:bg-white dark:text-[#1d1d1f]")}>
                  {isLoading ? t('common.loading') : t('pages.svgConverter.urlModal.load')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Code Prompt Modal */}
      {showCodePrompt && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-bg-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-2 text-primary font-bold"><Code2 size={18} /> {t('pages.svgConverter.pasteCodeTitle')}</div>
              <button onClick={() => setShowCodePrompt(false)} className="p-1.5 text-secondary hover:text-primary rounded-lg hover:bg-bg-subtle"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              <textarea autoFocus placeholder="<svg>...</svg>" value={codeInput} onChange={e => setCodeInput(e.target.value)} rows={8}
                className="w-full px-4 py-3 bg-bg-subtle border border-border rounded-xl text-sm outline-none focus:border-orange font-mono resize-none" />
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setShowCodePrompt(false)} className="px-5 py-2 text-sm font-medium text-secondary hover:bg-bg-subtle rounded-xl">{t('pages.svgConverter.urlModal.cancel')}</button>
                <button onClick={handleLoadFromCode} disabled={!codeInput} className={cn("emil-press px-5 py-2 text-sm font-semibold rounded-full transition-colors", !codeInput ? "bg-bg-muted text-tertiary cursor-not-allowed" : "bg-[#1d1d1f] text-white hover:bg-[#333336] dark:bg-white dark:text-[#1d1d1f]")}>
                  {t('pages.svgConverter.urlModal.load')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overwrite Confirmation Modal */}
      {showOverwritePrompt && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-bg-surface rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 p-4 border-b border-border text-primary font-bold">
              <AlertTriangle size={18} className="text-orange" />
              {t('common.warning')}
            </div>
            <div className="p-6 space-y-6">
              <p className="text-sm text-secondary font-medium">
                {t('common.confirmOverwrite')}
              </p>
              <div className="flex justify-end gap-2">
                <button onClick={() => { setShowOverwritePrompt(false); setPendingSvgCode(null) }} className="px-5 py-2 text-sm font-medium text-secondary hover:bg-bg-subtle rounded-xl">
                  {t('pages.svgConverter.urlModal.cancel')}
                </button>
                <button onClick={confirmLoadNewSvg} className="emil-press px-5 py-2 text-sm font-semibold bg-[#1d1d1f] text-white hover:bg-[#333336] dark:bg-white dark:text-[#1d1d1f] rounded-full transition-colors">
                  {t('common.confirm')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


    </>
  )
}
