/**
 * Pro SVG Editing Utilities:
 * - Insert Shapes (rect, circle, line, text)
 * - Duplicate Element
 * - Auto-Fit ViewBox (trim whitespace)
 * - Format / Beautify XML
 * - Convert SVG to React JSX & CSS Data URI
 * - Extract hex + rgb() colors
 */

import { parseTransform, buildTransform } from "./svgDom";

const SUPPORTED_TAGS = new Set([
  "path", "rect", "circle", "ellipse", "polygon", "polyline",
  "line", "g", "use", "text", "tspan", "image",
]);

function getViewBoxRect(svgEl: Element): { x: number; y: number; w: number; h: number } {
  const vb = svgEl.getAttribute("viewBox");
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).map(Number);
    if (parts.length >= 4 && parts.every((n) => !Number.isNaN(n)) && parts[2] > 0 && parts[3] > 0) {
      return { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
    }
  }
  const w = parseFloat(svgEl.getAttribute("width") || "240") || 240;
  const h = parseFloat(svgEl.getAttribute("height") || "240") || 240;
  return { x: 0, y: 0, w, h };
}

function countSupportedElements(svgEl: Element): number {
  let count = 0;
  const walk = (el: Element) => {
    if (SUPPORTED_TAGS.has(el.tagName.toLowerCase())) count++;
    for (const c of Array.from(el.children)) walk(c);
  };
  walk(svgEl);
  return count;
}

export function insertSvgShape(
  svgCode: string,
  shape: "rect" | "circle" | "line" | "text"
): { svgCode: string; newIndex: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgCode, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) return { svgCode, newIndex: -1 };

  const NS = "http://www.w3.org/2000/svg";
  const vb = getViewBoxRect(svgEl);
  const cx = +(vb.x + vb.w / 2).toFixed(2);
  const cy = +(vb.y + vb.h / 2).toFixed(2);
  const unit = Math.min(vb.w, vb.h);

  let el: Element;
  if (shape === "rect") {
    const w = +(unit * 0.32).toFixed(2);
    const h = +(unit * 0.24).toFixed(2);
    el = doc.createElementNS(NS, "rect");
    el.setAttribute("x", String(+(cx - w / 2).toFixed(2)));
    el.setAttribute("y", String(+(cy - h / 2).toFixed(2)));
    el.setAttribute("width", String(w));
    el.setAttribute("height", String(h));
    el.setAttribute("rx", String(+(unit * 0.04).toFixed(2)));
    el.setAttribute("fill", "#f97316");
    el.setAttribute("stroke", "#1d1d1f");
    el.setAttribute("stroke-width", String(Math.max(1, +(unit * 0.015).toFixed(2))));
  } else if (shape === "circle") {
    const r = +(unit * 0.16).toFixed(2);
    el = doc.createElementNS(NS, "circle");
    el.setAttribute("cx", String(cx));
    el.setAttribute("cy", String(cy));
    el.setAttribute("r", String(r));
    el.setAttribute("fill", "#007aff");
    el.setAttribute("stroke", "#1d1d1f");
    el.setAttribute("stroke-width", String(Math.max(1, +(unit * 0.015).toFixed(2))));
  } else if (shape === "line") {
    const half = +(unit * 0.22).toFixed(2);
    el = doc.createElementNS(NS, "line");
    el.setAttribute("x1", String(+(cx - half).toFixed(2)));
    el.setAttribute("y1", String(cy));
    el.setAttribute("x2", String(+(cx + half).toFixed(2)));
    el.setAttribute("y2", String(cy));
    el.setAttribute("stroke", "#1d1d1f");
    el.setAttribute("stroke-width", String(Math.max(1.5, +(unit * 0.03).toFixed(2))));
    el.setAttribute("stroke-linecap", "round");
  } else {
    el = doc.createElementNS(NS, "text");
    el.setAttribute("x", String(cx));
    el.setAttribute("y", String(cy));
    el.setAttribute("text-anchor", "middle");
    el.setAttribute("dominant-baseline", "central");
    el.setAttribute("font-size", String(Math.max(10, Math.round(unit * 0.16))));
    el.setAttribute("font-family", "sans-serif");
    el.setAttribute("font-weight", "700");
    el.setAttribute("fill", "#1d1d1f");
    el.textContent = "SVG";
  }

  const newIndex = countSupportedElements(svgEl);
  svgEl.appendChild(el);
  const serialized = new XMLSerializer()
    .serializeToString(svgEl)
    .replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"\s?/g, "");

  return { svgCode: serialized, newIndex };
}

export function duplicateSvgElement(
  svgCode: string,
  elementIndex: number
): { svgCode: string; newIndex: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgCode, "image/svg+xml");
  const svgEl = doc.querySelector("svg");
  if (!svgEl) return { svgCode, newIndex: elementIndex };

  let current = 0;
  let target: Element | null = null;
  const walk = (el: Element) => {
    if (target) return;
    if (SUPPORTED_TAGS.has(el.tagName.toLowerCase())) {
      if (current === elementIndex) {
        target = el;
        return;
      }
      current++;
    }
    for (const c of Array.from(el.children)) walk(c);
  };
  walk(svgEl);

  if (!target || !(target as Element).parentNode) {
    return { svgCode, newIndex: elementIndex };
  }

  const vb = getViewBoxRect(svgEl);
  const offset = Math.max(2, +(Math.min(vb.w, vb.h) * 0.05).toFixed(2));
  const clone = (target as Element).cloneNode(true) as Element;
  clone.removeAttribute("id");

  const t = parseTransform(clone.getAttribute("transform") || "");
  t.tx += offset;
  t.ty += offset;
  clone.setAttribute("transform", buildTransform(t));

  (target as Element).parentNode!.insertBefore(clone, (target as Element).nextSibling);

  // Find new traversal index of cloned node
  let newIdx = elementIndex;
  let idxCounter = 0;
  const findClone = (el: Element) => {
    if (SUPPORTED_TAGS.has(el.tagName.toLowerCase())) {
      if (el === clone) newIdx = idxCounter;
      idxCounter++;
    }
    for (const c of Array.from(el.children)) findClone(c);
  };
  findClone(svgEl);

  const serialized = new XMLSerializer()
    .serializeToString(svgEl)
    .replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"\s?/g, "");

  return { svgCode: serialized, newIndex: newIdx };
}

export function autoFitSvgViewBox(svgCode: string, liveSvgEl: SVGSVGElement | null): string | null {
  if (!liveSvgEl) return null;
  try {
    const bbox = liveSvgEl.getBBox();
    if (!bbox || bbox.width <= 0 || bbox.height <= 0) return null;

    const pad = Math.max(1, +(Math.max(bbox.width, bbox.height) * 0.04).toFixed(2));
    const vx = +(bbox.x - pad).toFixed(2);
    const vy = +(bbox.y - pad).toFixed(2);
    const vw = +(bbox.width + pad * 2).toFixed(2);
    const vh = +(bbox.height + pad * 2).toFixed(2);

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgCode, "image/svg+xml");
    const svgEl = doc.querySelector("svg");
    if (!svgEl) return null;

    svgEl.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
    svgEl.setAttribute("width", String(Math.round(vw)));
    svgEl.setAttribute("height", String(Math.round(vh)));

    return new XMLSerializer()
      .serializeToString(svgEl)
      .replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"\s?/g, "");
  } catch {
    return null;
  }
}

export function formatSvgXml(svgCode: string): string {
  const cleaned = svgCode.replace(/>\s*</g, "><").trim();
  const tokens = cleaned.replace(/(>)(<)(\/*)/g, "$1\n$2$3").split("\n");
  let indent = 0;
  const lines: string[] = [];

  for (const raw of tokens) {
    const line = raw.trim();
    if (!line) continue;
    if (/^<\/\w/.test(line)) {
      indent = Math.max(0, indent - 1);
    }
    lines.push(`${"  ".repeat(indent)}${line}`);
    if (/^<\w[^>]*[^/]>$/.test(line) && !/<\/[^>]+>$/.test(line)) {
      indent++;
    }
  }
  return lines.join("\n");
}

export function svgToReactJsx(svgCode: string): string {
  const attrMap: Record<string, string> = {
    class: "className",
    "stroke-width": "strokeWidth",
    "stroke-linecap": "strokeLinecap",
    "stroke-linejoin": "strokeLinejoin",
    "stroke-dasharray": "strokeDasharray",
    "stroke-dashoffset": "strokeDashoffset",
    "stroke-miterlimit": "strokeMiterlimit",
    "stroke-opacity": "strokeOpacity",
    "fill-rule": "fillRule",
    "fill-opacity": "fillOpacity",
    "clip-rule": "clipRule",
    "clip-path": "clipPath",
    "stop-color": "stopColor",
    "stop-opacity": "stopOpacity",
    "font-family": "fontFamily",
    "font-size": "fontSize",
    "font-weight": "fontWeight",
    "text-anchor": "textAnchor",
    "dominant-baseline": "dominantBaseline",
    "xmlns:xlink": "xmlnsXlink",
    "xlink:href": "xlinkHref",
  };

  let jsx = formatSvgXml(svgCode).replace(/<!--[\s\S]*?-->/g, "");
  for (const [k, v] of Object.entries(attrMap)) {
    jsx = jsx.replace(new RegExp(`\\b${k}=`, "g"), `${v}=`);
  }
  return jsx.trim();
}

export function svgToDataUri(svgCode: string): string {
  const compact = svgCode
    .replace(/\r?\n|\r/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const encoded = encodeURIComponent(compact)
    .replace(/'/g, "%27")
    .replace(/"/g, "%22");
  return `url("data:image/svg+xml,${encoded}")`;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0"))
      .join("")
  );
}

export function extractAllSvgColors(svgCode: string): Array<{ raw: string; hex: string }> {
  if (!svgCode) return [];
  const seen = new Set<string>();
  const results: Array<{ raw: string; hex: string }> = [];

  // 1. Hex colors (#rgb or #rrggbb)
  const hexMatches = svgCode.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  for (const raw of hexMatches) {
    const lower = raw.toLowerCase();
    const hex =
      lower.length === 4
        ? `#${lower[1]}${lower[1]}${lower[2]}${lower[2]}${lower[3]}${lower[3]}`
        : lower;
    if (!seen.has(hex)) {
      seen.add(hex);
      results.push({ raw, hex });
    }
  }

  // 2. rgb(r, g, b) colors
  const rgbRegex = /rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)/gi;
  let m: RegExpExecArray | null;
  while ((m = rgbRegex.exec(svgCode)) !== null) {
    const hex = rgbToHex(Number(m[1]), Number(m[2]), Number(m[3]));
    if (!seen.has(hex)) {
      seen.add(hex);
      results.push({ raw: m[0], hex });
    }
  }

  return results.slice(0, 14);
}
