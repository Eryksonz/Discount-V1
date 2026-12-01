"use client";

import type { BrandCodeStat } from "@/lib/catalog/repository";

interface TickerTapeProps {
  items: BrandCodeStat[];
  selectedBrands: string[];
  onToggleBrand: (slug: string) => void;
}

/**
 * Editorial brand-index strip using internal 4-character Brand Codes (not stock quotes).
 * Clicking any active brand filters the feed to that retailer.
 */
export function TickerTape({ items, selectedBrands, onToggleBrand }: TickerTapeProps) {
  const doubled = [...items, ...items];

  return (
    <div
      className="w-full overflow-hidden bg-[#0F2942] text-white border-b border-[#1E3A5F]"
      aria-label="Tracked menswear brand index"
    >
      <div className="flex items-center">
        <div className="shrink-0 z-10 bg-[#0B1E33] px-3.5 py-2 border-r border-white/10 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
          <span className="text-[11px] font-semibold tracking-wider uppercase text-[#BFDBFE]">
            Brands
          </span>
        </div>
        <div className="overflow-hidden flex-1">
          <div className="ticker-track py-1.5">
            {doubled.map((stat, idx) => {
              const active = selectedBrands.includes(stat.slug);
              const isFeedPending = stat.ingestionStatus === "feed_pending";
              return (
                <button
                  key={`${stat.slug}-${idx}`}
                  type="button"
                  disabled={isFeedPending}
                  onClick={() => {
                    if (!isFeedPending) onToggleBrand(stat.slug);
                  }}
                  className={`mx-1.5 inline-flex items-center gap-2 rounded-full px-3 py-0.5 text-xs transition-colors ${
                    isFeedPending
                      ? "text-[#94A3B8] cursor-not-allowed opacity-70"
                      : active
                        ? "bg-[#2563EB] text-white"
                        : "hover:bg-white/10 text-[#E2E8F0]"
                  }`}
                  title={
                    isFeedPending
                      ? `${stat.name}: ${stat.statusNote ?? "Feed pending"}`
                      : `Filter by ${stat.name}`
                  }
                >
                  <span className="font-semibold text-[11px] tracking-wide text-[#93C5FD]">
                    {stat.brandCode}
                  </span>
                  <span className="text-xs text-white/95 hidden sm:inline">{stat.name}</span>
                  {isFeedPending ? (
                    <span className="text-[10px] text-[#94A3B8]">Pending</span>
                  ) : stat.avgBelowMedianPct > 0 ? (
                    <span className="text-[11px] text-[#60A5FA] font-semibold tabular-nums">
                      -{stat.avgBelowMedianPct}%
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
