"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Tag } from "lucide-react";
import { DEAL_THRESHOLDS } from "@config/deal-thresholds";
import type { ProductFeedItem } from "@/lib/catalog/repository";
import { computeEstimatedPriceAfterPromo, formatPromoLine } from "@/lib/promos";
import { formatCurrency, formatSignedPct } from "@/lib/utils";
import { useWatchlist } from "@/lib/watchlist";
import { PriceSparkline } from "./PriceSparkline";
import { GarmentEditorialVisual } from "./GarmentEditorialVisual";

interface DealCardProps {
  item: ProductFeedItem;
}

function getDiscountBlueClasses(pctOff: number): string {
  if (pctOff >= 56) {
    return "bg-[#1D4ED8] text-white";
  }
  if (pctOff >= 41) {
    return "bg-[#3B82F6] text-white";
  }
  if (pctOff >= 26) {
    return "bg-[#93C5FD] text-[#1E40AF]";
  }
  if (pctOff >= 10) {
    return "bg-[#DBEAFE] text-[#1D4ED8]";
  }
  return "bg-[#F0F9FF] text-[#0284C7]";
}

function getDiscountBadge(
  dealLabel: string,
  historyDays: number,
  pctBelowOriginal: number,
  pctBelowMedian: number
): { text: string; className: string } | null {
  const roundedListPct = Math.round(pctBelowOriginal);
  if (historyDays < DEAL_THRESHOLDS.minHistoryDays) {
    if (roundedListPct >= 1) {
      return {
        text: `${roundedListPct}% off list`,
        className: getDiscountBlueClasses(roundedListPct),
      };
    }
    return null;
  }
  switch (dealLabel) {
    case "Lowest in 90 days":
      return {
        text: "90-Day Low",
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 56)),
      };
    case "Real deal":
      return {
        text: `${Math.round(pctBelowMedian)}% below median`,
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 26)),
      };
    case "Below 90-day median":
      return {
        text: `${Math.round(pctBelowMedian)}% below median`,
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 10)),
      };
    default:
      return roundedListPct >= 1
        ? {
            text: `${roundedListPct}% off list`,
            className: getDiscountBlueClasses(roundedListPct),
          }
        : null;
  }
}

export function DealCard({ item }: DealCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const { isSaved, toggle } = useWatchlist();
  const saved = isSaved(item.id);

  const isBuildingHistory = item.historyDays < DEAL_THRESHOLDS.minHistoryDays;
  const effectivePctBelowOriginal =
    item.pctBelowOriginal > 0
      ? item.pctBelowOriginal
      : item.originalPriceCents > item.currentPriceCents && item.originalPriceCents > 0
        ? ((item.originalPriceCents - item.currentPriceCents) / item.originalPriceCents) * 100
        : 0;
  const badge = getDiscountBadge(
    item.dealLabel,
    item.historyDays,
    effectivePctBelowOriginal,
    item.pctBelowMedian
  );
  const hasGenuineMedianDiscount = !isBuildingHistory && item.pctBelowMedian > 0;
  const hasBrandMarkdown = item.originalPriceCents > item.currentPriceCents;
  const hasMultiSnapshots = item.sparkline.length >= 2;
  const estAfterPromo = item.activePromo
    ? computeEstimatedPriceAfterPromo(item.currentPriceCents, item.activePromo)
    : null;

  return (
    <article className="bg-white border-b border-[#E2E8F0] pb-5 flex flex-col justify-between gap-3">
      <div className="flex flex-col gap-2.5">
        {/* Heading Format: Clothing Item -> Brand -> Bookmark -> Score */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1 space-y-0.5">
            <Link href={`/p/${item.slug}`} className="group block" title={item.name}>
              <h3 className="font-serif text-[17px] font-semibold leading-snug text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors truncate">
                {item.name}
              </h3>
            </Link>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs text-[#475569] truncate">{item.brandName}</span>
              {item.dataSource === "demo" && (
                <span className="shrink-0 bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#92400E]">
                  Demo
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => toggle(item.id)}
              className={`p-1 transition-colors ${
                saved ? "text-[#1D4ED8]" : "text-[#94A3B8] hover:text-[#1D4ED8]"
              }`}
              title={saved ? "Remove from watchlist" : "Save to watchlist"}
              aria-label={saved ? "Remove from watchlist" : "Save to watchlist"}
            >
              <Bookmark className={`w-4 h-4 ${saved ? "fill-[#1D4ED8]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="text-xs font-semibold text-[#1E40AF] hover:text-[#2563EB] tabular-nums border border-[#DBEAFE] bg-[#F8FAFC] px-2 py-0.5 rounded-sm transition-colors"
              title="View score breakdown"
            >
              {item.dealScore}
            </button>
          </div>
        </div>

        {/* Score Breakdown Drawer (flat editorial table) */}
        {showBreakdown && (
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs space-y-1 text-[#334155]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-1 font-semibold text-[#0F172A]">
              <span>Deal Score</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.total} / 100</span>
            </div>
            <div className="flex justify-between">
              <span>Below 90-day median</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.belowMedian} / 45</span>
            </div>
            <div className="flex justify-between">
              <span>Below list price</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.belowOriginal} / 20</span>
            </div>
            <div className="flex justify-between">
              <span>Recent price drop</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.recency} / 20</span>
            </div>
            <div className="flex justify-between">
              <span>Size availability</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.stock} / 15</span>
            </div>
          </div>
        )}

        {/* Uncropped Full-Fit Garment Visual */}
        <Link href={`/p/${item.slug}`} className="block group">
          <GarmentEditorialVisual
            imageUrl={item.imageUrl}
            name={item.name}
            brandCode={item.brandCode}
            brandSwatchHex={item.brandSwatchHex}
            category={item.category}
            subcategory={item.subcategory}
            colors={item.colors}
            inStock={item.inStock}
          />
        </Link>

        {/* Price Row + Color-Coded Blue Discount Tag */}
        <div className="flex items-baseline justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-xl font-bold text-[#0F172A] tabular-nums">
              {formatCurrency(item.currentPriceCents, item.currency)}
            </span>
            {hasBrandMarkdown && (
              <span className="text-sm text-[#94A3B8] line-through tabular-nums">
                {formatCurrency(item.originalPriceCents, item.currency)}
              </span>
            )}
            {badge && (
              <span
                className={`inline-block rounded-sm px-2 py-0.5 text-[11px] font-semibold tabular-nums ${badge.className}`}
              >
                {badge.text}
              </span>
            )}
            {hasGenuineMedianDiscount && !badge && (
              <span
                className={`inline-block rounded-sm px-2 py-0.5 text-[11px] font-semibold tabular-nums ${getDiscountBlueClasses(item.pctBelowMedian)}`}
              >
                {formatSignedPct(item.pctBelowMedian)}
              </span>
            )}
          </div>

          <span className="text-xs text-[#64748B] tabular-nums shrink-0">
            {item.inStock
              ? `${item.sizes.length} size${item.sizes.length === 1 ? "" : "s"}`
              : "Sold out"}
            {item.colorVariantCount && item.colorVariantCount > 1
              ? ` · ${item.colorVariantCount} colors`
              : ""}
          </span>
        </div>

        {/* Active Brand Checkout Promo */}
        {item.activePromo && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#1D4ED8]">
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>{formatPromoLine(item.activePromo)}</span>
            {estAfterPromo !== null && (
              <span className="font-semibold tabular-nums">
                (Est. {formatCurrency(estAfterPromo, item.currency)})
              </span>
            )}
          </div>
        )}

        {/* Only render sparkline when there is actual multi-point price history */}
        {hasMultiSnapshots && (
          <PriceSparkline
            points={item.sparkline}
            median90dCents={item.median90dCents}
            low90dCents={item.low90dCents}
            currentPriceCents={item.currentPriceCents}
            dealLabel={item.dealLabel}
          />
        )}
      </div>

      {/* Clean Card Footer */}
      <div className="pt-2 flex items-center justify-between gap-2 text-xs">
        <Link
          href={`/p/${item.slug}`}
          className="font-medium text-[#475569] hover:text-[#1D4ED8] transition-colors"
        >
          Price History
        </Link>

        <a
          href={`/go/${item.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-sm border border-[#94A3B8] bg-white hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 hover:text-[#1D4ED8] px-3 py-1 text-xs font-semibold text-[#0F172A] transition-colors"
        >
          <span>Shop</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      </div>
    </article>
  );
}
