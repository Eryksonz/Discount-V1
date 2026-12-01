"use client";

import type { BrandCodeStat } from "@/lib/catalog/repository";

interface TickerTapeProps {
  items: BrandCodeStat[];
  selectedBrands: string[];
  onToggleBrand: (slug: string) => void;
}

/**
 * Light-blue scrolling brand-index ticker using internal 4-character Brand Codes.
 * Clicking any active brand filters the feed to that retailer.
 */
export function TickerTape({ items, selectedBrands, onToggleBrand }: TickerTapeProps) {
  const doubled = [...items, ...items];

  return (
    <div
      className="w-full overflow-hidden bg-[#EFF6FF] text-[#1E3A8A] border-b border-[#BFDBFE]"
      aria-label="Tracked menswear brand index"
    >
      <div className="flex items-center">
        <div className="shrink-0 z-10 bg-[#DBEAFE] px-3.5 py-2 border-r border-[#BFDBFE] flex items-center gap-2">
          <span className="text-[11px] font-semibold tracking-widest uppercase text-[#1D4ED8]">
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
                  className={`mx-1.5 inline-flex items-center gap-2 rounded-sm px-2.5 py-0.5 text-xs transition-colors border ${
                    isFeedPending
                      ? "bg-white/60 border-[#DBEAFE] text-[#94A3B8] cursor-not-allowed"
                      : active
                        ? "bg-[#2563EB] border-[#2563EB] text-white"
                        : "bg-white border-[#BFDBFE] hover:border-[#2563EB] text-[#1E3A8A]"
                  }`}
                  title={
                    isFeedPending
                      ? `${stat.name}: ${stat.statusNote ?? "Feed pending"}`
                      : `Filter by ${stat.name} (${stat.brandCode})`
                  }
                >
                  <span
                    className={`font-semibold text-[11px] tracking-wider ${
                      active ? "text-[#DBEAFE]" : "text-[#2563EB]"
                    }`}
                  >
                    {stat.brandCode}
                  </span>
                  <span className="text-xs hidden sm:inline">{stat.name}</span>
                  {isFeedPending ? (
                    <span className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      Pending
                    </span>
                  ) : stat.avgBelowMedianPct > 0 ? (
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        active ? "text-white" : "text-[#1D4ED8]"
                      }`}
                    >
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
