"use client";

import { useState, useRef, useMemo, useCallback, useEffect } from "react";
import toast from "react-hot-toast";
import { saveAs } from "file-saver";
import {
  Upload,
  Code2,
  Eye,
  Columns2,
  Sliders,
  Zap,
  Download,
  Copy,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  ArrowUp,
  ArrowDown,
  FileCode2,
  Check,
  Sparkles,
  Image as ImageIcon,
  X,
} from "lucide-react";
import { cn } from "@/utils";
import { sanitizeSVG, getSVGDimensions } from "@/utils/svgSecurity";
import {
  injectEditorIds,
  updateElementAttribute,
  removeSvgElement,
  moveSvgElementLayer,
  parseTransform,
  buildTransform,
  describeElement,
  type ElementInfo,
} from "@/utils/svgDom";
import { optimizeSVG } from "@/utils/svgOptimize";
import type { EditorPresetMode } from "@/config/toolCatalog";
import type { Locale } from "@/lib/i18n";

const SAMPLE_ICONS = [
  "sparkles",
  "rocket",
  "camera",
  "compass",
  "feather",
  "globe",
  "heart",
  "layers",
  "shield",
  "star",
  "sun",
  "zap",
];

const FALLBACK_SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <defs>
    <linearGradient id="svgdo-g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#007AFF"/>
      <stop offset="100%" stop-color="#AF52DE"/>
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="200" height="200" rx="48" fill="url(#svgdo-g)"/>
  <circle cx="120" cy="105" r="38" fill="#ffffff" fill-opacity="0.92"/>
  <path d="M68 176 C84 148, 156 148, 172 176" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round"/>
</svg>`;

export interface WorkbenchLabels {
  uploadTitle: string;
  uploadHint: string;
  pasteBtn: string;
  sampleHint: string;
  visual: string;
  split: string;
  code: string;
  properties: string;
  optimize: string;
  exportTab: string;
  undo: string;
  redo: string;
  copyCode: string;
  exportSvg: string;
  exportPng: string;
  clearWorkspace: string;
  fill: string;
  stroke: string;
  strokeWidth: string;
  opacity: string;
  rotate: string;
  scale: string;
  noSelection: string;
  noSelectionHint: string;
  deleteElement: string;
  safeOptimize: string;
  aggressiveOptimize: string;
  originalSize: string;
  optimizedSize: string;
  saved: string;
  pngScale: string;
  pngBg: string;
  transparent: string;
  white: string;
  dark: string;
}

interface SvgWorkbenchProps {
  lang: Locale;
  presetMode: EditorPresetMode;
  h1: string;
  subtitle: string;
  labels: WorkbenchLabels;
}

export function SvgWorkbench({
  presetMode,
  h1,
  subtitle,
  labels,
}: SvgWorkbenchProps) {
  const [svgCode, setSvgCode] = useState<string>("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [viewMode, setViewMode] = useState<"visual" | "split" | "code">(
    presetMode === "viewer" ? "split" : "visual"
  );
  const [rightTab, setRightTab] = useState<"properties" | "optimize" | "export">(
    presetMode === "export"
      ? "export"
      : presetMode === "optimize"
      ? "optimize"
      : "properties"
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [canvasBg, setCanvasBg] = useState<"checker" | "light" | "dark">("checker");
  const [isDragging, setIsDragging] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteDraft, setPasteDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [pngScale, setPngScale] = useState<number>(2);
  const [pngBg, setPngBg] = useState<"transparent" | "white" | "dark">("transparent");
  const [originalBytes, setOriginalBytes] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const commitCode = useCallback(
    (nextCode: string, resetOrigin = false) => {
      const clean = sanitizeSVG(nextCode);
      setSvgCode(clean);
      if (resetOrigin) {
        setOriginalBytes(new Blob([clean]).size);
        setHistory([clean]);
        setHistoryIdx(0);
        setSelectedIndex(null);
        setZoom(1);
      } else {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIdx + 1);
          const next = [...sliced, clean].slice(-40);
          setHistoryIdx(next.length - 1);
          return next;
        });
      }
    },
    [historyIdx]
  );

  const handleUndo = () => {
    if (historyIdx > 0) {
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setSvgCode(history[nextIdx]);
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      setSvgCode(history[nextIdx]);
    }
  };

  const parsed = useMemo(() => {
    if (!svgCode.trim()) return { html: "", elements: [] as ElementInfo[], error: undefined };
    if (typeof window === "undefined") return { html: svgCode, elements: [] as ElementInfo[], error: undefined };
    return injectEditorIds(svgCode);
  }, [svgCode]);

  const selectedElement: ElementInfo | null = useMemo(() => {
    if (selectedIndex === null) return null;
    return parsed.elements.find((el) => el.index === selectedIndex) || null;
  }, [parsed.elements, selectedIndex]);

  // Highlight selected element on canvas
  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container) return;
    container.querySelectorAll("[data-editor-selected]").forEach((node) => {
      node.removeAttribute("data-editor-selected");
      (node as HTMLElement).style.outline = "";
    });
    if (selectedElement) {
      const target = container.querySelector(`[data-editor-id="${selectedElement.id}"]`) as HTMLElement | null;
      if (target) {
        target.setAttribute("data-editor-selected", "true");
        target.style.outline = "2px solid #007AFF";
        target.style.outlineOffset = "2px";
      }
    }
  }, [selectedElement, parsed.html]);

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".svg") && file.type !== "image/svg+xml") {
      toast.error("Please select a valid .svg file");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "");
      if (!text.includes("<svg")) {
        toast.error("Invalid SVG file");
        return;
      }
      commitCode(text, true);
      toast.success(file.name);
    };
    reader.readAsText(file);
  };

  const loadSampleIcon = async (iconName: string) => {
    try {
      const res = await fetch(`/icons/${iconName}.svg`);
      if (!res.ok) throw new Error("Icon not found");
      const text = await res.text();
      if (!text.includes("<svg")) throw new Error("Invalid SVG");
      commitCode(text, true);
    } catch {
      commitCode(FALLBACK_SAMPLE_SVG, true);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = (e.target as Element | null)?.closest("[data-editor-id]");
    if (!target) {
      setSelectedIndex(null);
      return;
    }
    const id = target.getAttribute("data-editor-id");
    const found = parsed.elements.find((el) => el.id === id);
    if (found) {
      setSelectedIndex(found.index);
      if (rightTab !== "properties") setRightTab("properties");
    }
  };

  const updateAttr = (attr: string, value: string | null) => {
    if (selectedIndex === null) return;
    const updated = updateElementAttribute(svgCode, selectedIndex, attr, value ?? "");
    commitCode(updated);
  };

  const updateTransformField = (field: "rotate" | "scale", val: number) => {
    if (!selectedElement) return;
    const current = parseTransform(selectedElement.attributes.transform || "");
    const nextStr = buildTransform({
      tx: current.tx,
      ty: current.ty,
      rotate: field === "rotate" ? val : current.rotate,
      scale: field === "scale" ? val : current.scale,
    });
    updateAttr("transform", nextStr || null);
  };

  const handleDeleteElement = () => {
    if (selectedIndex === null) return;
    const next = removeSvgElement(svgCode, selectedIndex);
    setSelectedIndex(null);
    commitCode(next);
  };

  const handleLayerMove = (action: "front" | "forward" | "backward" | "back") => {
    if (selectedIndex === null) return;
    const res = moveSvgElementLayer(svgCode, selectedIndex, action);
    setSelectedIndex(res.newIndex);
    commitCode(res.svgCode);
  };

  const handleOptimize = (mode: "safe" | "aggressive") => {
    if (!svgCode) return;
    const optimized = optimizeSVG(svgCode, mode);
    commitCode(optimized);
    toast.success(mode === "safe" ? labels.safeOptimize : labels.aggressiveOptimize);
  };

  const handleCopyCode = async () => {
    if (!svgCode) return;
    try {
      await navigator.clipboard.writeText(svgCode);
      setCopied(true);
      toast.success(labels.copyCode);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy failed");
    }
  };

  const handleExportSvg = () => {
    if (!svgCode) return;
    const blob = new Blob([svgCode], { type: "image/svg+xml;charset=utf-8" });
    saveAs(blob, "svgdo-export.svg");
  };

  const handleExportPng = () => {
    if (!svgCode) return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgCode, "image/svg+xml");
    const svgEl = doc.querySelector("svg") as SVGSVGElement | null;
    if (!svgEl) {
      toast.error("Invalid SVG");
      return;
    }
    const { width, height } = getSVGDimensions(svgEl);
    const outW = Math.max(1, Math.round(width * pngScale));
    const outH = Math.max(1, Math.round(height * pngScale));

    const svgBlob = new Blob([svgCode], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (pngBg === "white") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, outW, outH);
      } else if (pngBg === "dark") {
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, outW, outH);
      }
      ctx.drawImage(img, 0, 0, outW, outH);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (blob) saveAs(blob, `svgdo-${outW}x${outH}.png`);
      }, "image/png");
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error("PNG export failed");
    };
    img.src = url;
  };

  const currentBytes = useMemo(() => (svgCode ? new Blob([svgCode]).size : 0), [svgCode]);
  const savedPercent =
    originalBytes > 0 && currentBytes < originalBytes
      ? Math.round(((originalBytes - currentBytes) / originalBytes) * 100)
      : 0;

  const transformVals = selectedElement
    ? parseTransform(selectedElement.attributes.transform || "")
    : { tx: 0, ty: 0, rotate: 0, scale: 1 };

  return (
    <section className="w-full px-4 pt-6 pb-10 sm:pt-8 sm:pb-12">
      <div className="max-w-7xl mx-auto">
        {/* Clean Apple-style Title Header (Single H1 per page) */}
        <div className="text-center max-w-2xl mx-auto mb-6 emil-enter">
          <h1 className="text-2xl sm:text-3xl md:text-[34px] font-semibold text-primary tracking-[-0.025em] leading-tight mb-2">
            {h1}
          </h1>
          <p className="text-[14px] text-secondary leading-relaxed">{subtitle}</p>
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        {/* Empty State: Dropzone + Sample Icons */}
        {!svgCode ? (
          <div className="max-w-3xl mx-auto space-y-6 emil-enter" style={{ animationDelay: "40ms" }}>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "cursor-pointer rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center transition-all duration-200",
                isDragging
                  ? "border-blue bg-blue-muted/40 scale-[1.01]"
                  : "border-border-default bg-bg-subtle/60 hover:border-blue/60 hover:bg-bg-subtle"
              )}
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-muted text-blue mx-auto mb-4 flex items-center justify-center">
                <Upload size={22} />
              </div>
              <p className="text-[16px] font-semibold text-primary mb-1.5">
                {labels.uploadTitle}
              </p>
              <p className="text-[13px] text-secondary mb-5">{labels.uploadHint}</p>

              <div
                className="flex flex-wrap items-center justify-center gap-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="emil-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue hover:bg-blue-hover text-white text-[13.5px] font-medium"
                >
                  <Upload size={15} />
                  {labels.uploadTitle}
                </button>
                <button
                  type="button"
                  onClick={() => setPasteOpen(true)}
                  className="emil-press inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-bg-raised border border-border-default hover:bg-bg-muted text-primary text-[13.5px] font-medium"
                >
                  <FileCode2 size={15} />
                  {labels.pasteBtn}
                </button>
                <button
                  type="button"
                  onClick={() => commitCode(FALLBACK_SAMPLE_SVG, true)}
                  className="emil-press inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-bg-raised border border-border-default hover:bg-bg-muted text-primary text-[13.5px] font-medium"
                >
                  <Sparkles size={15} className="text-orange" />
                  Demo SVG
                </button>
              </div>
            </div>

            {/* Sample Icons Bar (p tag instead of h4 — zero heading hierarchy jump!) */}
            <div className="rounded-2xl border border-border-default/70 bg-bg-surface p-5">
              <p className="text-[12.5px] font-semibold text-secondary mb-3.5">
                {labels.sampleHint}
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
                {SAMPLE_ICONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => loadSampleIcon(icon)}
                    title={icon}
                    className="emil-press aspect-square rounded-xl border border-border-default/60 bg-bg-subtle/60 hover:border-blue/50 hover:bg-blue-muted/30 flex items-center justify-center p-2.5 transition-colors"
                  >
                    <img
                      src={`/icons/${icon}.svg`}
                      alt={icon}
                      width={24}
                      height={24}
                      className="w-6 h-6 dark:invert opacity-80"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Workbench */
          <div className="rounded-2xl border border-border-default/80 bg-bg-surface shadow-md overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-border-default/70 bg-bg-subtle/60">
              <div className="flex items-center gap-1.5">
                {/* View Mode Segmented Control */}
                <div className="inline-flex rounded-xl bg-bg-base border border-border-default/70 p-0.5">
                  {(
                    [
                      { id: "visual", icon: Eye, label: labels.visual },
                      { id: "split", icon: Columns2, label: labels.split },
                      { id: "code", icon: Code2, label: labels.code },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setViewMode(m.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12.5px] font-medium transition-colors",
                          viewMode === m.id
                            ? "bg-blue text-white"
                            : "text-secondary hover:text-primary"
                        )}
                      >
                        <Icon size={14} />
                        <span className="hidden sm:inline">{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Undo / Redo */}
                <div className="inline-flex items-center gap-0.5 ml-1">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={historyIdx <= 0}
                    title={labels.undo}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-base disabled:opacity-35"
                  >
                    <Undo2 size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={historyIdx >= history.length - 1}
                    title={labels.redo}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-base disabled:opacity-35"
                  >
                    <Redo2 size={15} />
                  </button>
                </div>

                {/* Zoom Controls */}
                <div className="hidden sm:inline-flex items-center gap-1 ml-1 pl-2 border-l border-border-default/60">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-base"
                    aria-label="Zoom out"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-[12px] font-mono text-secondary w-11 text-center tabular-nums">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-base"
                    aria-label="Zoom in"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-bg-base"
                    aria-label="Reset zoom"
                  >
                    <RotateCcw size={13} />
                  </button>
                </div>
              </div>

              {/* Right Quick Actions */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="emil-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-default/70 bg-bg-base text-[12.5px] font-medium text-primary hover:bg-bg-muted"
                >
                  <Upload size={13} />
                  <span className="hidden md:inline">Open</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="emil-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-default/70 bg-bg-base text-[12.5px] font-medium text-primary hover:bg-bg-muted"
                >
                  {copied ? <Check size={13} className="text-green" /> : <Copy size={13} />}
                  <span className="hidden md:inline">{labels.copyCode}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="emil-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue hover:bg-blue-hover text-white text-[12.5px] font-medium"
                >
                  <Download size={13} />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSvgCode("");
                    setSelectedIndex(null);
                  }}
                  title={labels.clearWorkspace}
                  className="p-1.5 rounded-lg text-secondary hover:text-red hover:bg-red-muted/40"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Main Grid: Canvas/Code + Right Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
              {/* Left: Visual / Code Area */}
              <div
                className={cn(
                  "lg:col-span-8 border-b lg:border-b-0 lg:border-r border-border-default/70 grid",
                  viewMode === "split" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1"
                )}
              >
                {viewMode !== "code" && (
                  <div className="relative flex flex-col min-h-[420px]">
                    {/* Canvas Background Switcher */}
                    <div className="absolute top-3 right-3 z-10 inline-flex rounded-lg border border-border-default/70 bg-bg-raised/90 backdrop-blur p-0.5 text-[11px]">
                      {(["checker", "light", "dark"] as const).map((bg) => (
                        <button
                          key={bg}
                          type="button"
                          onClick={() => setCanvasBg(bg)}
                          className={cn(
                            "px-2 py-0.5 rounded-md capitalize",
                            canvasBg === bg
                              ? "bg-blue text-white"
                              : "text-secondary hover:text-primary"
                          )}
                        >
                          {bg}
                        </button>
                      ))}
                    </div>

                    <div
                      ref={previewContainerRef}
                      onClick={handleCanvasClick}
                      className={cn(
                        "flex-1 flex items-center justify-center p-8 overflow-auto select-none cursor-crosshair",
                        canvasBg === "light" && "bg-white",
                        canvasBg === "dark" && "bg-[#111827]",
                        canvasBg === "checker" &&
                          "bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]"
                      )}
                    >
                      <div
                        style={{ transform: `scale(${zoom})`, transformOrigin: "center" }}
                        className="transition-transform duration-150 max-w-full [&>svg]:max-w-[420px] [&>svg]:max-h-[420px] [&>svg]:w-auto [&>svg]:h-auto"
                        dangerouslySetInnerHTML={{ __html: parsed.html }}
                      />
                    </div>
                  </div>
                )}

                {viewMode !== "visual" && (
                  <div className="flex flex-col border-t md:border-t-0 md:border-l border-border-default/70 bg-bg-base min-h-[420px]">
                    <textarea
                      value={svgCode}
                      onChange={(e) => commitCode(e.target.value)}
                      spellCheck={false}
                      aria-label="SVG XML source code"
                      className="flex-1 w-full p-4 font-mono text-[12.5px] leading-relaxed bg-transparent text-primary resize-none focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Right: Inspector Panel */}
              <div className="lg:col-span-4 flex flex-col bg-bg-surface">
                {/* Inspector Tabs */}
                <div className="grid grid-cols-3 border-b border-border-default/70 bg-bg-subtle/40 p-1.5 gap-1">
                  {(
                    [
                      { id: "properties", icon: Sliders, label: labels.properties },
                      { id: "optimize", icon: Zap, label: labels.optimize },
                      { id: "export", icon: ImageIcon, label: labels.exportTab },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setRightTab(t.id)}
                        className={cn(
                          "flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors",
                          rightTab === t.id
                            ? "bg-bg-base text-primary shadow-sm"
                            : "text-secondary hover:text-primary"
                        )}
                      >
                        <Icon size={13} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <div className="p-4 flex-1 overflow-y-auto space-y-5">
                  {rightTab === "properties" && (
                    selectedElement ? (
                      <div className="space-y-4">
                        <div className="px-3 py-2 rounded-xl bg-bg-subtle text-[12px] font-mono text-primary truncate">
                          {describeElement(selectedElement)}
                        </div>

                        {/* Colors */}
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1.5">
                            <span className="text-[12px] font-medium text-secondary block">{labels.fill}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-f]{6}$/i.test(selectedElement.attributes.fill || "")
                                    ? selectedElement.attributes.fill
                                    : "#007AFF"
                                }
                                onChange={(e) => updateAttr("fill", e.target.value)}
                                className="w-8 h-8 rounded-lg border border-border-default cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedElement.attributes.fill || ""}
                                placeholder="none"
                                onChange={(e) => updateAttr("fill", e.target.value || null)}
                                className="w-full px-2 py-1 text-[12px] font-mono rounded-lg border border-border-default bg-bg-base"
                              />
                            </div>
                          </label>

                          <label className="space-y-1.5">
                            <span className="text-[12px] font-medium text-secondary block">{labels.stroke}</span>
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-f]{6}$/i.test(selectedElement.attributes.stroke || "")
                                    ? selectedElement.attributes.stroke
                                    : "#000000"
                                }
                                onChange={(e) => updateAttr("stroke", e.target.value)}
                                className="w-8 h-8 rounded-lg border border-border-default cursor-pointer"
                              />
                              <input
                                type="text"
                                value={selectedElement.attributes.stroke || ""}
                                placeholder="none"
                                onChange={(e) => updateAttr("stroke", e.target.value || null)}
                                className="w-full px-2 py-1 text-[12px] font-mono rounded-lg border border-border-default bg-bg-base"
                              />
                            </div>
                          </label>
                        </div>

                        {/* Stroke Width & Opacity */}
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1">
                            <span className="text-[12px] font-medium text-secondary block">{labels.strokeWidth}</span>
                            <input
                              type="number"
                              min={0}
                              max={64}
                              step={0.5}
                              value={parseFloat(selectedElement.attributes["stroke-width"] || "0")}
                              onChange={(e) => updateAttr("stroke-width", e.target.value)}
                              className="w-full px-2.5 py-1.5 text-[12.5px] rounded-lg border border-border-default bg-bg-base"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[12px] font-medium text-secondary block">
                              {labels.opacity} ({Math.round(parseFloat(selectedElement.attributes.opacity || "1") * 100)}%)
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={1}
                              step={0.05}
                              value={parseFloat(selectedElement.attributes.opacity || "1")}
                              onChange={(e) => updateAttr("opacity", e.target.value)}
                              className="w-full accent-blue mt-2"
                            />
                          </label>
                        </div>

                        {/* Rotate & Scale */}
                        <div className="grid grid-cols-2 gap-3">
                          <label className="space-y-1">
                            <span className="text-[12px] font-medium text-secondary block">
                              {labels.rotate} ({Math.round(transformVals.rotate)}°)
                            </span>
                            <input
                              type="range"
                              min={-180}
                              max={180}
                              value={transformVals.rotate}
                              onChange={(e) => updateTransformField("rotate", Number(e.target.value))}
                              className="w-full accent-blue"
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="text-[12px] font-medium text-secondary block">
                              {labels.scale} ({transformVals.scale.toFixed(2)}x)
                            </span>
                            <input
                              type="range"
                              min={0.2}
                              max={3}
                              step={0.05}
                              value={transformVals.scale}
                              onChange={(e) => updateTransformField("scale", Number(e.target.value))}
                              className="w-full accent-blue"
                            />
                          </label>
                        </div>

                        {/* Layer Actions */}
                        <div className="pt-2 border-t border-border-default/60 space-y-2.5">
                          <div className="grid grid-cols-4 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLayerMove("front")}
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-subtle flex justify-center"
                              title="Bring to Front"
                            >
                              <ArrowUpToLine size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLayerMove("forward")}
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-subtle flex justify-center"
                              title="Bring Forward"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLayerMove("backward")}
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-subtle flex justify-center"
                              title="Send Backward"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLayerMove("back")}
                              className="p-2 rounded-lg border border-border-default hover:bg-bg-subtle flex justify-center"
                              title="Send to Back"
                            >
                              <ArrowDownToLine size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={handleDeleteElement}
                            className="w-full py-2 rounded-xl bg-red-muted text-red hover:bg-red hover:text-white text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Trash2 size={14} />
                            {labels.deleteElement}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="py-12 text-center space-y-1.5">
                        <p className="text-[13.5px] font-semibold text-primary">{labels.noSelection}</p>
                        <p className="text-[12.5px] text-secondary">{labels.noSelectionHint}</p>
                      </div>
                    )
                  )}

                  {rightTab === "optimize" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-bg-subtle p-3">
                          <div className="text-[11px] text-secondary">{labels.originalSize}</div>
                          <div className="text-[14px] font-semibold font-mono mt-0.5">
                            {(originalBytes / 1024).toFixed(2)} KB
                          </div>
                        </div>
                        <div className="rounded-xl bg-bg-subtle p-3">
                          <div className="text-[11px] text-secondary">{labels.optimizedSize}</div>
                          <div className="text-[14px] font-semibold font-mono mt-0.5">
                            {(currentBytes / 1024).toFixed(2)} KB
                          </div>
                        </div>
                        <div className="rounded-xl bg-green-muted p-3">
                          <div className="text-[11px] text-green">{labels.saved}</div>
                          <div className="text-[14px] font-semibold font-mono text-green mt-0.5">
                            -{savedPercent}%
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() => handleOptimize("safe")}
                          className="emil-press w-full py-2.5 px-4 rounded-xl bg-blue hover:bg-blue-hover text-white text-[13px] font-semibold"
                        >
                          {labels.safeOptimize}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOptimize("aggressive")}
                          className="emil-press w-full py-2.5 px-4 rounded-xl border border-border-default hover:bg-bg-subtle text-primary text-[13px] font-semibold"
                        >
                          {labels.aggressiveOptimize}
                        </button>
                      </div>
                    </div>
                  )}

                  {rightTab === "export" && (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <span className="text-[12px] font-medium text-secondary block">
                          {labels.pngScale}
                        </span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 2, 3, 4].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setPngScale(s)}
                              className={cn(
                                "py-1.5 rounded-lg text-[12.5px] font-semibold border transition-colors",
                                pngScale === s
                                  ? "border-blue bg-blue-muted text-blue"
                                  : "border-border-default text-secondary hover:text-primary"
                              )}
                            >
                              {s}x
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-[12px] font-medium text-secondary block">
                          {labels.pngBg}
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "transparent", label: labels.transparent },
                              { id: "white", label: labels.white },
                              { id: "dark", label: labels.dark },
                            ] as const
                          ).map((bg) => (
                            <button
                              key={bg.id}
                              type="button"
                              onClick={() => setPngBg(bg.id)}
                              className={cn(
                                "py-1.5 rounded-lg text-[12px] font-medium border transition-colors",
                                pngBg === bg.id
                                  ? "border-blue bg-blue-muted text-blue"
                                  : "border-border-default text-secondary hover:text-primary"
                              )}
                            >
                              {bg.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2 pt-2">
                        <button
                          type="button"
                          onClick={handleExportPng}
                          className="emil-press w-full py-2.5 px-4 rounded-xl bg-blue hover:bg-blue-hover text-white text-[13px] font-semibold flex items-center justify-center gap-2"
                        >
                          <ImageIcon size={15} />
                          {labels.exportPng} ({pngScale}x)
                        </button>
                        <button
                          type="button"
                          onClick={handleExportSvg}
                          className="emil-press w-full py-2.5 px-4 rounded-xl border border-border-default hover:bg-bg-subtle text-primary text-[13px] font-semibold flex items-center justify-center gap-2"
                        >
                          <Download size={15} />
                          {labels.exportSvg}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Paste SVG Modal */}
        {pasteOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-2xl border border-border-default bg-bg-raised shadow-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-primary">{labels.pasteBtn}</h2>
                <button
                  type="button"
                  onClick={() => setPasteOpen(false)}
                  className="p-1 rounded-lg text-secondary hover:text-primary"
                >
                  <X size={16} />
                </button>
              </div>
              <textarea
                value={pasteDraft}
                onChange={(e) => setPasteDraft(e.target.value)}
                rows={8}
                placeholder="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>...</svg>"
                className="w-full p-3 rounded-xl border border-border-default bg-bg-base font-mono text-[12.5px] focus:outline-none focus:border-blue"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasteOpen(false)}
                  className="px-4 py-2 rounded-full text-[13px] font-medium text-secondary hover:bg-bg-subtle"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!pasteDraft.includes("<svg")) {
                      toast.error("Please paste valid <svg> markup");
                      return;
                    }
                    commitCode(pasteDraft, true);
                    setPasteDraft("");
                    setPasteOpen(false);
                  }}
                  className="emil-press px-5 py-2 rounded-full bg-blue hover:bg-blue-hover text-white text-[13px] font-semibold"
                >
                  Load SVG
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
