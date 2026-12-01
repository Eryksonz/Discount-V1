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
  const activeItems = items.filter((b) => b.ingestionStatus === "active");
  if (activeItems.length === 0) return null;
  const doubled = [...activeItems, ...activeItems];

  return (
    <div
      className="w-full overflow-hidden bg-[#EFF6FF] text-[#1E3A8A] border-b border-[#BFDBFE]"
      aria-label="Tracked menswear brand index"
    >
      <div className="flex items-stretch">
        <div className="shrink-0 z-10 self-stretch bg-[#DBEAFE] px-3.5 py-2 border-r border-[#BFDBFE] flex items-center gap-2">
          <span className="text-[11px] leading-none font-semibold tracking-widest uppercase text-[#1D4ED8]">
            Brands
          </span>
        </div>
        <div className="overflow-hidden flex-1">
          <div
            className="ticker-track py-1.5"
            style={{ animationDuration: `${Math.max(48, activeItems.length * 3.5)}s` }}
          >
            {doubled.map((stat, idx) => {
              const active = selectedBrands.includes(stat.slug);
              return (
                <button
                  key={`${stat.slug}-${idx}`}
                  type="button"
                  onClick={() => onToggleBrand(stat.slug)}
                  className={`mx-1.5 inline-flex items-center gap-2 rounded-sm px-2.5 py-0.5 text-xs transition-colors border ${
                    active
                      ? "bg-[#2563EB] border-[#2563EB] text-white"
                      : "bg-white border-[#BFDBFE] hover:border-[#2563EB] text-[#1E3A8A]"
                  }`}
                  title={`Filter by ${stat.name} (${stat.brandCode})`}
                >
                  <span
                    className={`font-semibold text-[11px] tracking-wider ${
                      active ? "text-[#DBEAFE]" : "text-[#2563EB]"
                    }`}
                  >
                    {stat.brandCode}
                  </span>
                  <span className="text-xs hidden sm:inline">{stat.name}</span>
                  {stat.avgBelowMedianPct > 0 ? (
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
