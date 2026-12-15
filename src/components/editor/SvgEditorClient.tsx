"use client";

import dynamic from "next/dynamic";
import { ToolI18nProvider } from "@/components/tools/ToolI18nProvider";
import type { EditorPresetMode } from "@/config/toolCatalog";
import type { Locale } from "@/lib/i18n";

const SvgEditorFull = dynamic(() => import("./SvgEditorFull"), {
  ssr: false,
  loading: () => (
    <div className="h-[calc(100dvh-56px)] flex items-center justify-center bg-bg-base">
      <div className="w-8 h-8 rounded-full border-2 border-orange/30 border-t-orange animate-spin" />
    </div>
  ),
});

export function SvgEditorClient({
  lang,
  resources,
  presetMode = "editor",
}: {
  lang: Locale;
  resources: Record<string, unknown>;
  presetMode?: EditorPresetMode;
}) {
  return (
    <ToolI18nProvider lang={lang} resources={resources}>
      <SvgEditorFull presetMode={presetMode} />
    </ToolI18nProvider>
  );
}
