"use client";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  ChevronRight,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  ArrowDownToLine,
} from "lucide-react";
import { cn } from "@/utils";
import {
  updateElementAttribute,
  getElementAttribute,
  parseTransform,
  buildTransform,
  removeSvgElement,
  moveSvgElementLayer,
  type ElementInfo,
} from "@/utils/svgDom";

interface Props {
  element: ElementInfo;
  svgCode: string;
  onUpdateSvg: (newCode: string, nextIndex?: number) => void;
  compact?: boolean;
}

export default function PropertiesPanel({
  element,
  svgCode,
  onUpdateSvg,
  compact = false,
}: Props) {
  const { t } = useTranslation();

  const [computedStyle, setComputedStyle] = useState<{
    fill: string;
    stroke: string;
    strokeWidth: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const el = document.querySelector(`[data-editor-id="${element.id}"]`) as SVGElement;
      if (el) {
        const style = window.getComputedStyle(el);
        setComputedStyle({
          fill: style.fill,
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
        });
      } else {
        setComputedStyle(null);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [element, svgCode]);

  const getAttr = (name: string) => getElementAttribute(svgCode, element.index, name);

  const getDisplayValue = (name: "fill" | "stroke" | "stroke-width") => {
    const raw = getAttr(name);
    if (raw) return raw;
    if (computedStyle) {
      if (name === "fill") return computedStyle.fill === "none" ? "none" : computedStyle.fill;
      if (name === "stroke") return computedStyle.stroke === "none" ? "none" : computedStyle.stroke;
      if (name === "stroke-width") {
        return computedStyle.strokeWidth && parseFloat(computedStyle.strokeWidth) > 0
          ? parseFloat(computedStyle.strokeWidth).toString()
          : "";
      }
    }
    return "";
  };

  const handleChange = (attr: string, value: string) => {
    const newCode = updateElementAttribute(svgCode, element.index, attr, value);
    if (newCode !== svgCode) onUpdateSvg(newCode);
  };

  const handleTransformChange = (key: "tx" | "ty" | "rotate" | "scale", val: string) => {
    const tf = parseTransform(getAttr("transform"));
    tf[key] = parseFloat(val) || (key === "scale" ? 1 : 0);
    handleChange("transform", buildTransform(tf));
  };

  const handleDelete = () => {
    const newCode = removeSvgElement(svgCode, element.index);
    if (newCode !== svgCode) onUpdateSvg(newCode);
  };

  const handleLayerMove = (action: "forward" | "backward" | "front" | "back") => {
    const result = moveSvgElementLayer(svgCode, element.index, action);
    if (result.svgCode !== svgCode) onUpdateSvg(result.svgCode, result.newIndex);
  };

  // Compact 2-column zero-whitespace layout for Mobile Bottom Sheet
  if (compact) {
    const tf = parseTransform(getAttr("transform"));
    const opacityNum = isNaN(parseFloat(getAttr("opacity"))) ? 1 : parseFloat(getAttr("opacity"));

    return (
      <div className="px-4 py-3 space-y-2.5 bg-white dark:bg-[#1c1c1e]">
        {/* Row 1: Fill + Stroke side by side */}
        <div className="grid grid-cols-2 gap-2.5">
          <ColorField
            label={t("common.panel.fill")}
            value={getDisplayValue("fill")}
            onChange={(v) => handleChange("fill", v)}
          />
          <ColorField
            label={t("common.panel.stroke")}
            value={getDisplayValue("stroke")}
            onChange={(v) => handleChange("stroke", v)}
          />
        </div>

        {/* Row 2: Stroke Width + Opacity side by side */}
        <div className="grid grid-cols-2 gap-2.5 items-center">
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06]">
            <label className="text-[11px] font-medium text-secondary shrink-0">
              {t("common.panel.strokeWidth")}
            </label>
            <input
              type="number"
              value={getDisplayValue("stroke-width") || ""}
              placeholder="0"
              min={0}
              max={50}
              step={0.5}
              onChange={(e) => handleChange("stroke-width", e.target.value)}
              className="w-12 bg-transparent text-[12px] font-mono font-semibold text-primary text-right focus:outline-none"
            />
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] space-y-0.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-medium text-secondary">{t("common.panel.opacity")}</span>
              <span className="font-mono font-semibold text-primary">
                {Math.round(opacityNum * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={opacityNum}
              onChange={(e) => handleChange("opacity", e.target.value)}
              className="w-full h-1.5 rounded-full accent-orange cursor-pointer"
            />
          </div>
        </div>

        {/* Row 3: Rotate + Scale side by side */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06]">
            <label className="text-[11px] font-medium text-secondary shrink-0">
              {t("common.panel.rotate")}
            </label>
            <input
              type="number"
              value={String(Number(tf.rotate.toFixed(1)))}
              min={-360}
              max={360}
              onChange={(e) => handleTransformChange("rotate", e.target.value)}
              className="w-14 bg-transparent text-[12px] font-mono font-semibold text-primary text-right focus:outline-none"
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06]">
            <label className="text-[11px] font-medium text-secondary shrink-0">
              {t("common.panel.scale")}
            </label>
            <input
              type="number"
              value={String(Number(tf.scale.toFixed(2)))}
              min={0.1}
              max={10}
              step={0.1}
              onChange={(e) => handleTransformChange("scale", e.target.value)}
              className="w-14 bg-transparent text-[12px] font-mono font-semibold text-primary text-right focus:outline-none"
            />
          </div>
        </div>

        {/* Row 4: Layer Ordering + Delete on one single compact row */}
        <div className="flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => handleLayerMove("front")}
            title={t("common.panel.bringToFront")}
            className="emil-press flex-1 h-9 flex items-center justify-center rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-primary"
          >
            <ArrowUpToLine size={15} />
          </button>
          <button
            type="button"
            onClick={() => handleLayerMove("forward")}
            title={t("common.panel.bringForward")}
            className="emil-press flex-1 h-9 flex items-center justify-center rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-primary"
          >
            <ArrowUp size={15} />
          </button>
          <button
            type="button"
            onClick={() => handleLayerMove("backward")}
            title={t("common.panel.sendBackward")}
            className="emil-press flex-1 h-9 flex items-center justify-center rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-primary"
          >
            <ArrowDown size={15} />
          </button>
          <button
            type="button"
            onClick={() => handleLayerMove("back")}
            title={t("common.panel.sendToBack")}
            className="emil-press flex-1 h-9 flex items-center justify-center rounded-xl bg-[#f5f5f7] dark:bg-white/[0.06] text-primary"
          >
            <ArrowDownToLine size={15} />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            title={t("common.panel.delete")}
            className="emil-press flex-1 h-9 flex items-center justify-center rounded-xl bg-red-muted text-red"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-bg-surface">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-bg-subtle flex items-center justify-between gap-2 overflow-hidden">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-2 h-2 rounded-full bg-orange" />
          <span className="text-[13px] font-bold text-primary">
            {t("common.panel.selectedElement")}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs min-w-0">
          <span className="px-2 py-0.5 rounded-md bg-orange-muted text-orange font-bold uppercase shrink-0">
            {element.tagName}
          </span>
          <span className="text-tertiary font-mono text-[11px] truncate">{element.id}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Appearance */}
        <CollapseSection title={t("common.panel.appearance")} defaultOpen>
          <ColorField
            label={t("common.panel.fill")}
            value={getDisplayValue("fill")}
            onChange={(v) => handleChange("fill", v)}
          />
          <ColorField
            label={t("common.panel.stroke")}
            value={getDisplayValue("stroke")}
            onChange={(v) => handleChange("stroke", v)}
          />
          <NumberField
            label={t("common.panel.strokeWidth")}
            value={getDisplayValue("stroke-width")}
            onChange={(v) => handleChange("stroke-width", v)}
            min={0}
            max={50}
            step={0.5}
          />
          <SliderField
            label={t("common.panel.opacity")}
            value={getAttr("opacity")}
            onChange={(v) => handleChange("opacity", v)}
          />
        </CollapseSection>

        {/* Transform */}
        <CollapseSection title={t("common.panel.transform")} defaultOpen>
          <NumberField
            label="X"
            value={parseTransform(getAttr("transform")).tx.toString()}
            onChange={(v) => handleTransformChange("tx", v)}
          />
          <NumberField
            label="Y"
            value={parseTransform(getAttr("transform")).ty.toString()}
            onChange={(v) => handleTransformChange("ty", v)}
          />
          <NumberField
            label={t("common.panel.rotate")}
            value={parseTransform(getAttr("transform")).rotate.toString()}
            onChange={(v) => handleTransformChange("rotate", v)}
            min={-360}
            max={360}
          />
          <NumberField
            label={t("common.panel.scale")}
            value={parseTransform(getAttr("transform")).scale.toString()}
            onChange={(v) => handleTransformChange("scale", v)}
            min={0.1}
            max={10}
            step={0.1}
          />
        </CollapseSection>

        {/* Layer & Actions */}
        <CollapseSection title={t("common.panel.layerActions")} defaultOpen>
          <div className="grid grid-cols-4 gap-1.5 mb-2">
            <button
              onClick={() => handleLayerMove("front")}
              title={t("common.panel.bringToFront")}
              className="flex items-center justify-center p-2 rounded-lg bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#1d1d1f] hover:text-white dark:hover:bg-white dark:hover:text-[#1d1d1f] text-secondary transition-colors"
            >
              <ArrowUpToLine size={14} />
            </button>
            <button
              onClick={() => handleLayerMove("forward")}
              title={t("common.panel.bringForward")}
              className="flex items-center justify-center p-2 rounded-lg bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#1d1d1f] hover:text-white dark:hover:bg-white dark:hover:text-[#1d1d1f] text-secondary transition-colors"
            >
              <ArrowUp size={14} />
            </button>
            <button
              onClick={() => handleLayerMove("backward")}
              title={t("common.panel.sendBackward")}
              className="flex items-center justify-center p-2 rounded-lg bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#1d1d1f] hover:text-white dark:hover:bg-white dark:hover:text-[#1d1d1f] text-secondary transition-colors"
            >
              <ArrowDown size={14} />
            </button>
            <button
              onClick={() => handleLayerMove("back")}
              title={t("common.panel.sendToBack")}
              className="flex items-center justify-center p-2 rounded-lg bg-[#f5f5f7] dark:bg-white/[0.06] hover:bg-[#1d1d1f] hover:text-white dark:hover:bg-white dark:hover:text-[#1d1d1f] text-secondary transition-colors"
            >
              <ArrowDownToLine size={14} />
            </button>
          </div>
          <button
            onClick={handleDelete}
            className="w-full flex items-center justify-center gap-2 p-2 mt-2 rounded-lg bg-red-muted text-red hover:bg-red hover:text-white text-xs font-bold transition-colors"
          >
            <Trash2 size={14} />
            {t("common.panel.delete")}
          </button>
        </CollapseSection>
      </div>
    </div>
  );
}

function CollapseSection({
  title,
  children,
  defaultOpen,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-2.5 hover:bg-bg-subtle transition-colors text-left"
      >
        <span className="text-[11px] font-extrabold text-secondary uppercase tracking-wider">
          {title}
        </span>
        {open ? (
          <ChevronDown size={13} className="text-tertiary" />
        ) : (
          <ChevronRight size={13} className="text-tertiary" />
        )}
      </button>
      {open && <div className="px-4 pb-3 space-y-2.5">{children}</div>}
    </div>
  );
}

function parseColorToHex(color: string): string {
  if (!color || color === "none" || color === "transparent") return "#000000";
  if (color.startsWith("#")) {
    if (color.length === 4) {
      return "#" + color[1] + color[1] + color[2] + color[2] + color[3] + color[3];
    }
    return color.substring(0, 7);
  }
  if (color.startsWith("rgb")) {
    const match = color.match(/\d+/g);
    if (match && match.length >= 3) {
      return (
        "#" +
        [match[0], match[1], match[2]]
          .map((x) => parseInt(x).toString(16).padStart(2, "0"))
          .join("")
      );
    }
  }
  return "#000000";
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const { t } = useTranslation();
  const isNone = value === "none" || value === "transparent" || !value;
  const hexValue = parseColorToHex(value);

  return (
    <div className="space-y-1">
      <label className="text-[10.5px] font-medium text-secondary block">{label}</label>
      <div className="flex items-center gap-1.5">
        <div className="relative w-7 h-7 rounded-lg border border-border bg-checkerboard shrink-0 overflow-hidden cursor-pointer">
          {!isNone && (
            <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: value }} />
          )}
          <input
            type="color"
            value={hexValue}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-[-4px] w-10 h-10 opacity-0 cursor-pointer"
          />
        </div>

        <input
          type="text"
          value={value || ""}
          placeholder={t("common.panel.placeholder")}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 w-0 px-2 py-1.5 text-[11px] font-mono rounded-lg border border-border bg-[#f5f5f7] dark:bg-white/[0.06] text-primary focus:outline-none focus:border-orange"
        />

        <button
          type="button"
          title={t("common.panel.clearColor")}
          onClick={() => onChange("none")}
          className="w-6 h-6 rounded-md border border-border bg-checkerboard shrink-0 hover:border-orange transition-colors"
        />
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label className="text-[10.5px] font-medium text-secondary shrink-0">{label}</label>
      <input
        type="number"
        value={value || ""}
        placeholder="—"
        min={min}
        max={max}
        step={step || 1}
        onChange={(e) => onChange(e.target.value)}
        className="w-20 px-2 py-1 text-[11px] font-mono rounded-lg border border-border bg-[#f5f5f7] dark:bg-white/[0.06] text-primary text-right focus:outline-none focus:border-orange"
      />
    </div>
  );
}

function SliderField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const num = parseFloat(value);
  const opacity = isNaN(num) ? 1 : num;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-[10.5px] font-medium text-secondary">{label}</label>
        <span className="text-[10.5px] font-mono text-secondary">{Math.round(opacity * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={opacity}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full h-1.5 rounded-full appearance-none cursor-pointer",
          "bg-bg-muted accent-orange",
          "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-orange [&::-webkit-slider-thumb]:shadow-sm"
        )}
      />
    </div>
  );
}
