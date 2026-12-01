"use client";

import type { BrandCodeStat } from "@/lib/catalog/repository";

interface TickerTapeProps {
  items: BrandCodeStat[];
  selectedBrands: string[];
  onToggleBrand: (slug: string) => void;
}

/**
 * Clean static brand filter bar showing active tracked retailers.
 */
export function TickerTape({ items, selectedBrands, onToggleBrand }: TickerTapeProps) {
  const activeBrands = items.filter((b) => b.ingestionStatus !== "feed_pending");
  if (activeBrands.length === 0) return null;

  return (
    <div
      className="w-full bg-[#0F2942] text-white border-b border-[#1E3A5F]"
      aria-label="Tracked brands"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        <span className="text-[#93C5FD] uppercase tracking-widest text-[11px]">
          Tracked Brands
        </span>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {activeBrands.map((stat) => {
            const active = selectedBrands.includes(stat.slug);
            return (
              <button
                key={stat.slug}
                type="button"
                onClick={() => onToggleBrand(stat.slug)}
                className={`transition-colors ${
                  active
                    ? "text-white font-semibold underline underline-offset-4"
                    : "text-[#CBD5E1] hover:text-white"
                }`}
              >
                {stat.name}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
