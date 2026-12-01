"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, ChevronDown, ChevronUp, Clock, Info, Tag } from "lucide-react";
import { DEAL_THRESHOLDS } from "@config/deal-thresholds";
import type { ProductFeedItem } from "@/lib/catalog/repository";
import { computeEstimatedPriceAfterPromo, formatPromoLine } from "@/lib/promos";
import { formatCurrency, formatRelativeTime, formatSignedPct } from "@/lib/utils";
import { useWatchlist } from "@/lib/watchlist";
import { PriceSparkline } from "./PriceSparkline";
import { GarmentEditorialVisual } from "./GarmentEditorialVisual";

interface DealCardProps {
  item: ProductFeedItem;
}

function getDiscountBlueClasses(pctOff: number): string {
  if (pctOff >= 56) {
    return "bg-[#0F2942] text-white";
  }
  if (pctOff >= 41) {
    return "bg-[#2563EB] text-white";
  }
  if (pctOff >= 26) {
    return "bg-[#93C5FD] text-[#1E3A8A]";
  }
  if (pctOff >= 10) {
    return "bg-[#DBEAFE] text-[#1D4ED8]";
  }
  return "bg-[#F0F9FF] text-[#0369A1]";
}

function getSignalStyles(
  dealLabel: string,
  historyDays: number,
  pctBelowOriginal: number,
  pctBelowMedian: number
) {
  if (historyDays < DEAL_THRESHOLDS.minHistoryDays) {
    if (pctBelowOriginal >= 5) {
      const pct = Math.round(pctBelowOriginal);
      return {
        text: `${pct}% off brand list`,
        className: getDiscountBlueClasses(pct),
      };
    }
    return {
      text: `Tracking (${historyDays}/${DEAL_THRESHOLDS.minHistoryDays}d)`,
      className: "text-[#64748B] bg-[#F8FAFC]",
    };
  }
  switch (dealLabel) {
    case "Lowest in 90 days":
      return {
        text: "Lowest in 90 Days",
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 56)),
      };
    case "Real deal":
      return {
        text: "Real Deal",
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 26)),
      };
    case "Below 90-day median":
      return {
        text: "Below 90d Median",
        className: getDiscountBlueClasses(Math.max(pctBelowMedian, 10)),
      };
    default:
      return {
        text: "Brand-Listed Only",
        className: "bg-[#FEF2F2] text-[#B91C1C]",
      };
  }
}

export function DealCard({ item }: DealCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showDataNote, setShowDataNote] = useState(false);
  const { isSaved, toggle } = useWatchlist();
  const saved = isSaved(item.id);

  const isBuildingHistory = item.historyDays < DEAL_THRESHOLDS.minHistoryDays;
  const signal = getSignalStyles(
    item.dealLabel,
    item.historyDays,
    item.pctBelowOriginal,
    item.pctBelowMedian
  );
  const hasGenuineMedianDiscount = !isBuildingHistory && item.pctBelowMedian > 0;
  const hasBrandMarkdown = item.originalPriceCents > item.currentPriceCents;
  const estAfterPromo = item.activePromo
    ? computeEstimatedPriceAfterPromo(item.currentPriceCents, item.activePromo)
    : null;

  return (
    <article className="bg-white rounded-xl border border-[#E2E8F0] hover:border-[#93C5FD] transition-colors flex flex-col justify-between p-4 gap-3">
      <div className="flex flex-col gap-3">
        {/* Card Heading: Clothing Item -> Brand -> Bookmark -> Score */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <Link href={`/p/${item.slug}`} className="group block">
              <h3 className="font-serif text-[17px] font-semibold leading-snug text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors line-clamp-2">
                {item.name}
              </h3>
            </Link>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-[#1D4ED8] truncate">
                {item.brandName}
              </span>
              {item.dataSource === "demo" && (
                <span className="shrink-0 rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#92400E]">
                  Demo
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => toggle(item.id)}
              className={`rounded-full p-1.5 transition-colors ${
                saved
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "text-[#94A3B8] hover:text-[#0F2942] hover:bg-[#F8FAFC]"
              }`}
              title={saved ? "Remove from watchlist" : "Save to watchlist"}
              aria-label={saved ? "Remove from watchlist" : "Save to watchlist"}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-[#1D4ED8]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                item.dealScore >= 75
                  ? "bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]"
                  : "bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
              }`}
              title="Inspect deterministic 0-100 Deal Score formula breakdown"
            >
              <span>Score {item.dealScore}</span>
              <Info className="w-3 h-3 opacity-70" />
            </button>
          </div>
        </div>

        {/* Deterministic Deal Score Breakdown Drawer */}
        {showBreakdown && (
          <div className="rounded-lg bg-[#0F2942] text-white p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between border-b border-white/15 pb-1 text-[#93C5FD] font-semibold">
              <span>Score Breakdown</span>
              <span className="tabular-nums">{item.dealScoreBreakdown.total} / 100</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-[#CBD5E1]">Below 90d median (max 45)</span>
              <span className="tabular-nums font-semibold">
                {item.dealScoreBreakdown.belowMedian}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-[#CBD5E1]">Below brand-listed (max 20)</span>
              <span className="tabular-nums font-semibold">
                {item.dealScoreBreakdown.belowOriginal}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-[#CBD5E1]">Price-drop recency (max 20)</span>
              <span className="tabular-nums font-semibold">{item.dealScoreBreakdown.recency}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-[#CBD5E1]">Stock &amp; size depth (max 15)</span>
              <span className="tabular-nums font-semibold">{item.dealScoreBreakdown.stock}</span>
            </div>
          </div>
        )}

        {/* Uncropped Full-Fit Product Visual */}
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

        {/* Color-Coded Discount Pill + Occasion */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${signal.className}`}
          >
            {signal.text}
          </span>
          {item.occasions[0] && (
            <span className="text-[11px] text-[#64748B]">{item.occasions[0]}</span>
          )}
        </div>

        {/* Clean Open Pricing Row (no nested box) */}
        <div className="flex items-end justify-between gap-2 pt-0.5">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-[#0F172A] tabular-nums">
                {formatCurrency(item.currentPriceCents, item.currency)}
              </span>
              {hasBrandMarkdown && (
                <span className="text-sm text-[#94A3B8] line-through tabular-nums">
                  {formatCurrency(item.originalPriceCents, item.currency)}
                </span>
              )}
              {hasGenuineMedianDiscount && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${getDiscountBlueClasses(item.pctBelowMedian)}`}
                >
                  {formatSignedPct(item.pctBelowMedian)}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#64748B] tabular-nums">
              {isBuildingHistory
                ? hasBrandMarkdown
                  ? "Brand-listed markdown · building 21d baseline"
                  : "Building 21d price baseline"
                : `vs. ${formatCurrency(item.median90dCents)} 90d median`}
            </div>
          </div>

          <div className="text-[11px] text-[#64748B] tabular-nums shrink-0">
            {item.inStock
              ? `${item.sizes.length} size${item.sizes.length === 1 ? "" : "s"}`
              : "Sold out"}
          </div>
        </div>

        {/* Active Brand Checkout Promo */}
        {item.activePromo && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#1D4ED8] pt-1 border-t border-[#F1F5F9]">
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">{formatPromoLine(item.activePromo)}</span>
            {estAfterPromo !== null && (
              <span className="font-semibold tabular-nums">
                (Est. {formatCurrency(estAfterPromo, item.currency)})
              </span>
            )}
          </div>
        )}

        {/* Active Sitewide Sale Neutral Note */}
        {item.activeSaleEvent && (
          <p className="text-[11px] leading-snug text-[#64748B]">
            Sitewide sale active. Compare against price history, not brand list price.
          </p>
        )}

        {/* Mini Price Trend Sparkline */}
        <PriceSparkline
          points={item.sparkline}
          median90dCents={item.median90dCents}
          low90dCents={item.low90dCents}
          currentPriceCents={item.currentPriceCents}
          dealLabel={item.dealLabel}
        />

        {/* Expandable History Summary */}
        {item.dataNote && (
          <div className="border-t border-[#F1F5F9] pt-2">
            <button
              type="button"
              onClick={() => setShowDataNote((v) => !v)}
              className="flex items-center justify-between w-full text-left text-xs font-medium text-[#1D4ED8] hover:text-[#0F2942]"
            >
              <span>Price history note</span>
              {showDataNote ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
            {showDataNote && (
              <p className="mt-1.5 text-xs text-[#475569] leading-relaxed pl-2.5 border-l-2 border-[#BFDBFE]">
                {item.dataNote}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer: Freshness Timestamp + Chart + Shop */}
      <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1 text-[11px] text-[#94A3B8]"
          title={`Last checked ${new Date(item.lastCheckedAt).toLocaleString()}. Prices may change on the retailer's site.`}
        >
          <Clock className="w-3 h-3 shrink-0" />
          <span>{formatRelativeTime(item.lastCheckedAt)}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/p/${item.slug}`}
            className="text-xs font-semibold text-[#475569] hover:text-[#1D4ED8] px-2 py-1 transition-colors"
          >
            Chart
          </Link>
          <a
            href={`/go/${item.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0F2942] hover:bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            <span>Shop</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}
