import type { Metadata } from "next";
import Link from "next/link";
import { buildToolMetadata } from "@/config/toolCatalog";
import { LOCALES, LOCALE_CONFIG } from "@/lib/i18n";

export function generateMetadata(): Metadata {
  return buildToolMetadata("en", "svg-editor");
}

export default function RootGatewayPage() {
  return (
    <main className="min-h-screen bg-bg-base text-primary">
      <noscript>
        <div className="min-h-screen flex flex-col items-center justify-center px-6 py-16 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-4">
            SVGDO — Free Online SVG Editor & Vector Toolkit
          </h1>
          <p className="text-secondary max-w-xl mb-8">
            Edit, optimize, inspect, and convert SVG to PNG 100% locally in your browser with zero uploads.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {LOCALES.map((loc) => (
              <Link
                key={loc}
                href={`/${loc}`}
                hrefLang={LOCALE_CONFIG[loc].hreflang}
                className="px-5 py-2.5 rounded-full border border-border-default hover:bg-bg-subtle font-medium text-sm"
              >
                {LOCALE_CONFIG[loc].label}
              </Link>
            ))}
          </div>
        </div>
      </noscript>
    </main>
  );
}
