"use client";
import React, { useState, useEffect } from "react";
import { Download, RefreshCw, Copy, Code2, Link2, Check } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/utils";
import { useTranslation } from "react-i18next";
import { getUiStrings } from "@/lib/uiStrings";
import { svgToReactJsx, svgToDataUri } from "@/utils/svgTools";

interface ExportPanelProps {
  svgCode: string;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({ svgCode }) => {
  const { t, i18n } = useTranslation();
  const ui = getUiStrings(i18n.language);

  const [format, setFormat] = useState<"svg" | "png" | "webp" | "jpeg">("svg");
  const [bg, setBg] = useState<"transparent" | "white" | "black" | "custom">("transparent");
  const [customBg, setCustomBg] = useState("#ffffff");
  const [scale, setScale] = useState(1);
  const [baseWidth, setBaseWidth] = useState(0);
  const [baseHeight, setBaseHeight] = useState(0);
  const [targetWidth, setTargetWidth] = useState(0);
  const [targetHeight, setTargetHeight] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!svgCode) return;
    const wrapper = document.createElement("div");
    wrapper.innerHTML = svgCode.trim();
    const svgEl = wrapper.querySelector("svg");
    if (svgEl) {
      let w = parseFloat(svgEl.getAttribute("width") || "0");
      let h = parseFloat(svgEl.getAttribute("height") || "0");

      if (!w || !h) {
        const viewBox = svgEl.getAttribute("viewBox");
        if (viewBox) {
          const parts = viewBox.trim().split(/[ ,]+/);
          if (parts.length >= 4) {
            w = parseFloat(parts[2]);
            h = parseFloat(parts[3]);
          }
        }
      }
      if (!w) w = 800;
      if (!h) h = 800;
      setBaseWidth(w);
      setBaseHeight(h);
      setTargetWidth(Math.round(w * scale));
      setTargetHeight(Math.round(h * scale));
      setAspectRatio(w / h);
    }
  }, [svgCode]);

  const handleScaleChange = (s: number) => {
    setScale(s);
    setTargetWidth(Math.round(baseWidth * s));
    setTargetHeight(Math.round(baseHeight * s));
  };

  const handleWidthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const w = parseInt(e.target.value) || 0;
    setTargetWidth(w);
    setTargetHeight(Math.round(w / aspectRatio));
    setScale(w / baseWidth);
  };

  const handleHeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const h = parseInt(e.target.value) || 0;
    setTargetHeight(h);
    setTargetWidth(Math.round(h * aspectRatio));
    setScale(h / baseHeight);
  };

  const handleCopySnippet = async (kind: "svg" | "jsx" | "uri") => {
    if (!svgCode) return;
    const payload =
      kind === "jsx"
        ? svgToReactJsx(svgCode)
        : kind === "uri"
        ? svgToDataUri(svgCode)
        : svgCode;
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedKey(kind);
      toast.success(ui.copied);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      toast.error(t("common.error.copyFailed", "Copy failed"));
    }
  };

  const handleExport = async () => {
    if (format === "svg") {
      const blob = new Blob([svgCode], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `svgdo-export.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return;
    }

    try {
      const wrapper = document.createElement("div");
      wrapper.innerHTML = svgCode.trim();
      const svgEl = wrapper.querySelector("svg");
      if (!svgEl) throw new Error("Invalid SVG");

      svgEl.setAttribute("width", targetWidth.toString());
      svgEl.setAttribute("height", targetHeight.toString());

      const svgString = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);

      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = url;
      });

      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");

      const bgColor =
        format === "jpeg" && bg === "transparent"
          ? "#ffffff"
          : bg === "custom"
          ? customBg
          : bg;

      if (bgColor !== "transparent") {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      URL.revokeObjectURL(url);

      const mimeType =
        format === "png" ? "image/png" : format === "webp" ? "image/webp" : "image/jpeg";
      const dataUrl = canvas.toDataURL(mimeType, 0.95);

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `svgdo-${targetWidth}x${targetHeight}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Export failed:", e);
      toast.error(t("common.error.exportFailed", "Export failed"));
    }
  };

  return (
    <div className="p-4 space-y-5">
      {/* Format Selector */}
      <div className="space-y-2">
        <label className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
          {t("pages.svgConverter.exportPanel.format")}
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {(["svg", "png", "webp", "jpeg"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFormat(f)}
              className={cn(
                "emil-press py-2 rounded-xl font-semibold text-[12px] uppercase border transition-colors",
                format === f
                  ? "bg-orange text-white border-orange"
                  : "bg-[#f5f5f7] dark:bg-white/[0.06] border-transparent text-primary"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Raster Options */}
      {format !== "svg" && (
        <>
          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
              {t("pages.svgConverter.exportPanel.bg")}
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={format === "jpeg"}
                onClick={() => setBg("transparent")}
                className={cn(
                  "emil-press py-2 rounded-xl text-[12px] font-medium border transition-colors",
                  format === "jpeg" && "opacity-40 cursor-not-allowed",
                  bg === "transparent"
                    ? "bg-orange-muted text-orange border-orange"
                    : "bg-[#f5f5f7] dark:bg-white/[0.06] border-transparent text-primary"
                )}
              >
                {t("pages.svgConverter.exportPanel.transparent")}
              </button>
              <button
                type="button"
                onClick={() => setBg("white")}
                className={cn(
                  "emil-press py-2 rounded-xl text-[12px] font-medium border transition-colors",
                  bg === "white"
                    ? "bg-orange-muted text-orange border-orange"
                    : "bg-[#f5f5f7] dark:bg-white/[0.06] border-transparent text-primary"
                )}
              >
                {t("pages.svgConverter.exportPanel.white")}
              </button>
              <label
                className={cn(
                  "emil-press flex items-center justify-center gap-1 border rounded-xl overflow-hidden px-1.5 py-1.5 cursor-pointer transition-colors",
                  bg === "custom"
                    ? "bg-orange-muted text-orange border-orange"
                    : "bg-[#f5f5f7] dark:bg-white/[0.06] border-transparent text-primary"
                )}
              >
                <input
                  type="color"
                  value={customBg}
                  onChange={(e) => {
                    setCustomBg(e.target.value);
                    setBg("custom");
                  }}
                  className="w-5 h-5 border-0 p-0 cursor-pointer bg-transparent"
                />
                <span className="text-[12px] font-medium truncate">
                  {t("pages.svgConverter.exportPanel.custom")}
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
              {t("pages.svgConverter.exportPanel.scaleSize")}
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 4, 8].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleScaleChange(s)}
                  className={cn(
                    "emil-press py-1.5 rounded-xl font-semibold text-[12px] border transition-colors",
                    scale === s
                      ? "bg-orange-muted text-orange border-orange"
                      : "bg-[#f5f5f7] dark:bg-white/[0.06] border-transparent text-primary"
                  )}
                >
                  {s}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <div className="flex flex-col flex-1">
                <span className="text-[10px] text-secondary font-medium mb-1">
                  {t("pages.svgConverter.exportPanel.widthPx")}
                </span>
                <input
                  type="number"
                  value={targetWidth}
                  onChange={handleWidthChange}
                  className="w-full px-3 py-2 border border-border rounded-xl text-sm font-mono bg-bg-base focus:outline-none focus:border-orange"
                />
              </div>
              <div className="mt-4 text-secondary">
                <RefreshCw size={14} />
              </div>
              <div className="flex flex-col flex-1">
                <span className="text-[10px] text-secondary font-medium mb-1">
                  {t("pages.svgConverter.exportPanel.heightPx")}
                </span>
                <input
                  type="number"
                  value={targetHeight}
                  onChange={handleHeightChange}
                  className="w-full px-3 py-2 border border-border rounded-xl text-sm font-mono bg-bg-base focus:outline-none focus:border-orange"
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Primary Download CTA (Apple High-Contrast Pill) */}
      <button
        type="button"
        onClick={handleExport}
        className="emil-press w-full py-3 bg-[#1d1d1f] text-white dark:bg-white dark:text-[#1d1d1f] hover:opacity-90 font-semibold rounded-full flex justify-center items-center gap-2 text-[13.5px] transition-opacity"
      >
        <Download size={16} />
        {t("pages.svgConverter.exportPanel.exportBtn") +
          t(`pages.svgConverter.exportPanel.format${format.toUpperCase()}`)}
      </button>

      {/* Developer Quick Copy Snippets (SVG / React JSX / CSS Data URI) */}
      <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2">
        <div className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
          {ui.devExport}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => handleCopySnippet("svg")}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[11px] font-medium text-primary"
          >
            {copiedKey === "svg" ? <Check size={14} className="text-green" /> : <Copy size={14} />}
            <span className="truncate w-full text-center">{ui.copySvg}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopySnippet("jsx")}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[11px] font-medium text-primary"
          >
            {copiedKey === "jsx" ? <Check size={14} className="text-green" /> : <Code2 size={14} />}
            <span className="truncate w-full text-center">{ui.copyJsx}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopySnippet("uri")}
            className="emil-press flex flex-col items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-[11px] font-medium text-primary"
          >
            {copiedKey === "uri" ? <Check size={14} className="text-green" /> : <Link2 size={14} />}
            <span className="truncate w-full text-center">{ui.copyDataUri}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
