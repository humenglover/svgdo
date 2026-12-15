import Link from "next/link";
import { Shield } from "lucide-react";
import { localizePath, type Locale } from "@/lib/i18n";
import { getUiStrings } from "@/lib/uiStrings";
import { TOOL_CATALOG } from "@/config/toolCatalog";
import { SITE_NAME } from "@/constants/site";

interface SiteFooterProps {
  lang: Locale;
  labels: {
    resources: string;
    about: string;
    privacy: string;
    terms: string;
    localTrust: string;
  };
}

export function SiteFooter({ lang, labels }: SiteFooterProps) {
  const lp = (p: string) => localizePath(lang, p);
  const ui = getUiStrings(lang);

  return (
    <footer className="w-full border-t border-border bg-bg-base py-7 px-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-secondary">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-primary">{`© 2026 ${SITE_NAME}`}</span>
          <span className="text-border-strong">·</span>
          <span className="inline-flex items-center gap-1">
            <Shield size={13} className="text-orange" />
            {ui.localTrust}
          </span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          {TOOL_CATALOG.map((tool) => (
            <Link
              key={tool.slug}
              href={lp(tool.path)}
              prefetch={false}
              className="hover:text-orange transition-colors"
            >
              {tool.copy[lang].name}
            </Link>
          ))}
          <span className="hidden sm:inline text-border-strong">·</span>
          <Link href={lp("/resources")} prefetch={false} className="hover:text-orange transition-colors">
            {labels.resources}
          </Link>
          <Link href={lp("/about")} prefetch={false} className="hover:text-orange transition-colors">
            {labels.about}
          </Link>
          <Link href={lp("/privacy")} prefetch={false} className="hover:text-orange transition-colors">
            {labels.privacy}
          </Link>
          <Link href={lp("/terms")} prefetch={false} className="hover:text-orange transition-colors">
            {labels.terms}
          </Link>
          <a
            href="mailto:shengqiangwang666@gmail.com"
            className="hover:text-orange transition-colors"
          >
            {ui.contact}
          </a>
        </nav>
      </div>
    </footer>
  );
}
