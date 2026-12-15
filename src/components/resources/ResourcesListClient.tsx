"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Calendar, ChevronRight } from "lucide-react";
import { cn } from "@/utils";
import { localizePath, type Locale } from "@/lib/i18n";

export interface ResourceListItem {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  tags: Array<{ key: string; label: string }>;
}

export function ResourcesListClient({
  lang,
  items,
  allTags,
  labels,
}: {
  lang: Locale;
  items: ResourceListItem[];
  allTags: Array<{ key: string; label: string }>;
  labels: {
    search: string;
    all: string;
    empty: string;
    read: string;
  };
}) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeTag !== "all" && !item.tags.some((t) => t.key === activeTag)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.tags.some((t) => t.label.toLowerCase().includes(q))
      );
    });
  }, [items, query, activeTag]);

  return (
    <div className="space-y-8">
      {/* Search + Tag Pills */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search}
            className="w-full pl-10 pr-4 py-2.5 rounded-full border border-border-default bg-bg-subtle/60 text-[14px] text-primary placeholder:text-secondary focus:outline-none focus:border-orange transition-colors"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTag("all")}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors",
              activeTag === "all"
                ? "bg-orange text-white"
                : "bg-bg-subtle text-secondary hover:text-primary"
            )}
          >
            {labels.all} ({items.length})
          </button>
          {allTags.map((tag) => (
            <button
              key={tag.key}
              type="button"
              onClick={() => setActiveTag(tag.key)}
              className={cn(
                "px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors",
                activeTag === tag.key
                  ? "bg-orange text-white"
                  : "bg-bg-subtle text-secondary hover:text-primary"
              )}
            >
              {tag.label}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center text-secondary text-[14px]">
          {labels.empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <Link
              key={item.slug}
              href={localizePath(lang, `/resources/${item.slug}`)}
              prefetch={false}
              className="emil-tile group flex flex-col justify-between rounded-2xl border border-border-default/70 bg-bg-surface p-6 hover:border-orange/50 transition-all"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="inline-flex items-center gap-1 text-secondary tabular-nums">
                    <Calendar size={12} />
                    <time dateTime={item.date}>{item.date}</time>
                  </span>
                  {item.tags.slice(0, 3).map((t) => (
                    <span
                      key={t.key}
                      className="px-2 py-0.5 rounded-full bg-bg-subtle text-secondary font-medium"
                    >
                      {t.label}
                    </span>
                  ))}
                </div>

                <h2 className="text-[17px] font-semibold text-primary group-hover:text-orange transition-colors leading-snug line-clamp-2">
                  {item.title}
                </h2>

                <p className="text-[13.5px] text-secondary leading-relaxed line-clamp-3">
                  {item.excerpt}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-border-default/50 flex items-center justify-between text-[13px] font-medium text-orange">
                <span>{labels.read}</span>
                <ChevronRight
                  size={15}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
