"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/utils";

export function FaqAccordion({
  items,
}: {
  items: Array<{ question: string; answer: string }>;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-border-default/60 border-y border-border-default/60">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="w-full flex items-center justify-between gap-4 py-4 px-1 text-left group"
            >
              <span className="text-[14.5px] font-medium text-primary group-hover:text-blue transition-colors">
                {item.question}
              </span>
              <ChevronDown
                size={16}
                className={cn(
                  "shrink-0 text-secondary transition-transform duration-200",
                  isOpen && "rotate-180 text-blue"
                )}
              />
            </button>
            <div
              className={cn(
                "overflow-hidden transition-all duration-200",
                isOpen ? "max-h-96 pb-4" : "max-h-0"
              )}
            >
              <p className="px-1 text-[13.5px] text-secondary leading-relaxed">
                {item.answer}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
