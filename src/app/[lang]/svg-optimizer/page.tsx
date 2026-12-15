import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { buildToolMetadata } from "@/config/toolCatalog";
import { ToolPageShell } from "@/components/tools/ToolPageShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return buildToolMetadata(lang, "svg-optimizer");
}

export default async function SvgOptimizerPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <ToolPageShell lang={lang} slug="svg-optimizer" />;
}
