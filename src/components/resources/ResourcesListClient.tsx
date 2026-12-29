"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import { SelectMenu } from "@/components/ui/SelectMenu";
import { cn } from "@/utils";
import { localizePath, type Locale } from "@/lib/i18n";

export interface ResourceListItem {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  tags: Array<{ key: string; label: string }>;
}

const PAGE_SIZE = 8;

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
    sortDateDesc: string;
    sortDateAsc: string;
    sortTitle: string;
  };
}) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "title">("date-desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, activeTag, sortBy]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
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

    return [...list].sort((a, b) => {
      if (sortBy === "date-asc") return a.date.localeCompare(b.date);
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return b.date.localeCompare(a.date);
    });
  }, [items, query, activeTag, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6 guide-list">
      {/* Row 1: Search + Sort */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={labels.search}
            className="w-full pl-10 pr-4 py-2.5 rounded-md bg-bg-subtle border border-transparent focus:border-orange text-[14px] text-primary placeholder:text-secondary focus:outline-none transition-colors"
          />
        </div>

        <SelectMenu
          ariaLabel="Sort articles"
          value={sortBy}
          align="right"
          className="shrink-0"
          options={[
            { value: "date-desc", label: labels.sortDateDesc },
            { value: "date-asc", label: labels.sortDateAsc },
            { value: "title", label: labels.sortTitle },
          ]}
          triggerContent={
            <span className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-bg-subtle border border-border text-[13px] font-medium text-primary whitespace-nowrap">
              <ArrowUpDown size={14} className="text-secondary" />
              <span>
                {sortBy === "date-desc"
                  ? labels.sortDateDesc
                  : sortBy === "date-asc"
                  ? labels.sortDateAsc
                  : labels.sortTitle}
              </span>
            </span>
          }
          onChange={(val) => setSortBy(val)}
        />
      </div>

      {/* Row 2: Single-line horizontally scrollable category strip (never wraps into messy rows) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setActiveTag("all")}
          className={cn(
            "emil-press shrink-0 px-3.5 py-1.5 rounded-md text-[12.5px] font-semibold transition-colors whitespace-nowrap",
            activeTag === "all"
              ? "brand-cta"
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
              "emil-press shrink-0 px-3.5 py-1.5 rounded-md text-[12.5px] font-medium transition-colors whitespace-nowrap",
              activeTag === tag.key
                ? "brand-cta font-semibold"
                : "bg-bg-subtle text-secondary hover:text-primary"
            )}
          >
            {tag.label}
          </button>
        ))}
      </div>

      {/* Filter results */}
      {pageItems.length === 0 ? (
        <div className="py-16 text-center text-secondary text-[14px]">{labels.empty}</div>
      ) : (
        <div className="guide-grid">
          {pageItems.map((item) => (
            <Link
              key={item.slug}
              href={localizePath(lang, `/resources/${item.slug}`)}
              prefetch={false}
              className="group guide-item"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-secondary">
                  <time dateTime={item.date} className="tabular-nums font-mono">
                    {item.date}
                  </time>
                  <span>·</span>
                  {item.tags.slice(0, 3).map((t) => (
                    <span
                      key={t.key}
                      className="px-2 py-0.5 rounded-md bg-bg-subtle text-secondary font-medium"
                    >
                      {t.label}
                    </span>
                  ))}
                </div>

                <h2 className="text-[16px] sm:text-[17px] font-semibold text-primary group-hover:text-orange transition-colors leading-snug tracking-[-0.015em]">
                  {item.title}
                </h2>

                <p className="text-[14px] text-secondary leading-relaxed line-clamp-2 max-w-2xl">
                  {item.excerpt}
                </p>
              </div>

              <ChevronRight
                size={18}
                className="shrink-0 mt-1 text-tertiary group-hover:text-orange group-hover:translate-x-0.5 transition-all"
              />
            </Link>
          ))}
        </div>
      )}

      {/* Row 4: Clean Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="emil-press inline-flex items-center gap-1 px-4 py-2 rounded-md bg-bg-subtle text-[13px] font-medium text-primary disabled:opacity-35"
          >
            <ChevronLeft size={15} />
            <span>{safePage > 1 ? safePage - 1 : 1}</span>
          </button>

          <span className="text-[13px] font-mono text-secondary tabular-nums">
            {safePage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="emil-press inline-flex items-center gap-1 px-4 py-2 rounded-md bg-bg-subtle text-[13px] font-medium text-primary disabled:opacity-35"
          >
            <span>{safePage < totalPages ? safePage + 1 : totalPages}</span>
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
