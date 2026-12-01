"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Bookmark, CheckCircle2, Tag } from "lucide-react";
import type { AlertsMode } from "@config/app";
import { DEAL_THRESHOLDS } from "@config/deal-thresholds";
import type { ProductFeedItem } from "@/lib/catalog/repository";
import { computeEstimatedPriceAfterPromo, formatPromoLine } from "@/lib/promos";
import { formatCurrency, formatRelativeTime, formatSignedPct } from "@/lib/utils";
import { evaluateLocalPriceTarget, useWatchlist } from "@/lib/watchlist";
import { GarmentEditorialVisual } from "./GarmentEditorialVisual";
import { PriceHistoryChart } from "./PriceHistoryChart";

interface ProductDetailClientProps {
  product: ProductFeedItem;
  alertsMode?: AlertsMode;
}

function getDiscountBlueClasses(pctOff: number): string {
  if (pctOff >= 56) return "bg-[#2563EB] text-white";
  if (pctOff >= 41) return "bg-[#2563EB] text-white";
  if (pctOff >= 26) return "bg-[#93C5FD] text-[#1E3A8A]";
  if (pctOff >= 10) return "bg-[#DBEAFE] text-[#1D4ED8]";
  return "bg-[#F0F9FF] text-[#0369A1]";
}

export function ProductDetailClient({
  product,
  alertsMode = "local",
}: ProductDetailClientProps) {
  const { isSaved, toggle, getTargetPrice, setTargetPrice: saveLocalTargetPrice } = useWatchlist();
  const saved = isSaved(product.id);
  const savedTargetCents = getTargetPrice(product.id);
  const localTargetMet = evaluateLocalPriceTarget(
    product.currentPriceCents,
    product.inStock,
    savedTargetCents
  ).met;

  const [email, setEmail] = useState("");
  const [targetPrice, setTargetPrice] = useState(
    String(Math.max(10, Math.round((product.currentPriceCents * 0.9) / 100)))
  );
  const [targetDiscount, setTargetDiscount] = useState("");
  const [alertStatus, setAlertStatus] = useState<{
    kind: "idle" | "saving" | "ok" | "error";
    text?: string;
  }>({ kind: "idle" });

  const isBuildingHistory = product.historyDays < DEAL_THRESHOLDS.minHistoryDays;
  const hasBrandMarkdown = product.originalPriceCents > product.currentPriceCents;
  const estAfterPromo = product.activePromo
    ? computeEstimatedPriceAfterPromo(product.currentPriceCents, product.activePromo)
    : null;

  async function handleAlertSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAlertStatus({ kind: "saving" });
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          productId: product.id,
          targetPriceDollars: targetPrice || null,
          targetDiscountPct: targetDiscount || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAlertStatus({ kind: "error", text: json.error ?? "Failed to create alert." });
        return;
      }
      setAlertStatus({ kind: "ok", text: json.message });
      setEmail("");
    } catch {
      setAlertStatus({ kind: "error", text: "Network error while saving alert." });
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <nav className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link href="/" className="text-[#1D4ED8] hover:underline">
          ← Deal Desk
        </Link>
        <span>/</span>
        <span>{product.brandName}</span>
        {product.subcategory && (
          <>
            <span>/</span>
            <span>{product.subcategory}</span>
          </>
        )}
      </nav>

      {/* Top Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 items-start">
        <div className="space-y-3">
          <GarmentEditorialVisual
            imageUrl={product.imageUrl}
            name={product.name}
            brandCode={product.brandCode}
            brandSwatchHex={product.brandSwatchHex}
            category={product.category}
            subcategory={product.subcategory}
            colors={product.colors}
            inStock={product.inStock}
            tall
          />

          <button
            type="button"
            onClick={() => toggle(product.id)}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-sm border px-4 py-2 text-xs font-semibold transition-colors ${
              saved
                ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]"
                : "bg-white text-[#2563EB] border-[#CBD5E1] hover:border-[#1D4ED8]"
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${saved ? "fill-[#1D4ED8]" : ""}`} />
            {saved ? "Saved in Watchlist" : "Save to Watchlist"}
          </button>
        </div>

        <div className="space-y-5">
          {/* Heading: Clothing Item -> Brand -> Score */}
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-4">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A] leading-tight">
                {product.name}
              </h1>
              <span className="shrink-0 text-xs font-semibold border border-[#E2E8F0] px-2.5 py-1 rounded-sm text-[#2563EB] tabular-nums">
                Score {product.dealScore}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-[#475569]">
              <span className="font-semibold text-[#1D4ED8]">{product.brandName}</span>
              {!isBuildingHistory && <span>· {product.dealLabel}</span>}
              {isBuildingHistory && (
                <span className="text-xs text-[#64748B]">
                  · {product.historyDays}d of price history
                </span>
              )}
            </div>
          </div>

          {/* Open Price Summary */}
          <div className="border-y border-[#E2E8F0] py-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <div className="text-xs text-[#64748B]">Current Price</div>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-3xl font-bold text-[#0F172A] tabular-nums">
                  {formatCurrency(product.currentPriceCents, product.currency)}
                </span>
                {!isBuildingHistory && product.pctBelowMedian > 0 && (
                  <span
                    className={`rounded-sm px-2 py-0.5 text-xs font-semibold tabular-nums ${getDiscountBlueClasses(product.pctBelowMedian)}`}
                  >
                    {formatSignedPct(product.pctBelowMedian)}
                  </span>
                )}
              </div>
              {!isBuildingHistory && (
                <div className="text-xs text-[#64748B] mt-0.5">
                  vs. {formatCurrency(product.median90dCents)} 90-day median
                </div>
              )}
            </div>

            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5">
              <div className="text-xs text-[#64748B]">Brand List Price</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-xl text-[#94A3B8] line-through tabular-nums">
                  {formatCurrency(product.originalPriceCents, product.currency)}
                </span>
                {hasBrandMarkdown && (
                  <span
                    className={`rounded-sm px-2 py-0.5 text-xs font-semibold tabular-nums ${getDiscountBlueClasses(Math.round(product.pctBelowOriginal))}`}
                  >
                    {Math.round(product.pctBelowOriginal)}% off
                  </span>
                )}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">Retailer reference</div>
            </div>

            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5 space-y-1 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#64748B]">30-Day Median</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatCurrency(product.median30dCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">90-Day Low</span>
                <span className="font-semibold text-[#1D4ED8]">
                  {formatCurrency(product.low90dCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">All-Time Low</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatCurrency(product.allTimeLowCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Times at or below</span>
                <span className="font-semibold text-[#0F172A]">
                  {product.timesAtOrBelowCurrent}x
                </span>
              </div>
            </div>
          </div>

          {/* Active Promo */}
          {product.activePromo && (
            <div className="border border-[#BFDBFE] bg-[#F8FAFC] p-3.5 text-xs text-[#2563EB] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                <Tag className="w-3.5 h-3.5" />
                Checkout Promo ({product.activePromo.appliesTo})
              </div>
              <p>{formatPromoLine(product.activePromo)}</p>
              {estAfterPromo !== null && (
                <p className="font-semibold text-[#1D4ED8]">
                  Estimated after promo: {formatCurrency(estAfterPromo, product.currency)}
                </p>
              )}
            </div>
          )}

          {product.activeSaleEvent && (
            <p className="text-xs text-[#475569]">
              <strong className="text-[#2563EB]">{product.activeSaleEvent.name}:</strong> Sitewide
              sale active. Check the price chart below against prior snapshots.
            </p>
          )}

          {/* Direct Outbound CTA */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={`/go/${product.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm bg-[#2563EB] hover:bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <span>Buy on {product.brandName}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <div className="text-xs text-[#64748B]">
              Checked {formatRelativeTime(product.lastCheckedAt)} · Direct link to{" "}
              {product.brandName}
            </div>
          </div>

          {/* Sizes & Colors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-3 border-t border-[#E2E8F0]">
            <div>
              <div className="text-xs font-semibold text-[#64748B] mb-2">
                Sizes In Stock ({product.sizes.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {product.sizes.length > 0 ? (
                  product.sizes.map((s) => (
                    <span
                      key={s}
                      className="rounded-sm border border-[#E2E8F0] px-2 py-0.5 text-xs text-[#0F172A]"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#B91C1C]">Out of stock</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#64748B] mb-2">Colors</div>
              <div className="flex flex-wrap gap-1.5">
                {product.colors.length > 0 ? (
                  product.colors.map((c) => (
                    <span
                      key={c}
                      className="rounded-sm bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-xs text-[#475569]"
                    >
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#94A3B8]">Not listed</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Other Colorways of the Same Style */}
      {product.siblingVariants && product.siblingVariants.length > 0 && (
        <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
          <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
            Other Colors &amp; Finishes ({product.siblingVariants.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {product.siblingVariants.map((variant) => (
              <Link
                key={variant.id}
                href={`/p/${variant.slug}`}
                className="group border border-[#E2E8F0] hover:border-[#2563EB] rounded-sm p-2 bg-white transition-colors flex flex-col gap-1.5"
              >
                <div className="relative h-20 w-full bg-[#F8FAFC] overflow-hidden">
                  {variant.imageUrl ? (
                    <Image
                      src={variant.imageUrl}
                      alt={variant.name}
                      fill
                      sizes="140px"
                      className="object-contain object-center p-1"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] text-[#94A3B8]">
                      No image
                    </div>
                  )}
                </div>
                <div className="text-xs font-medium text-[#0F172A] group-hover:text-[#1D4ED8] truncate" title={variant.name}>
                  {variant.colors[0] ?? variant.name}
                </div>
                <div className="flex items-baseline gap-1.5 text-xs tabular-nums">
                  <span className="font-semibold text-[#0F172A]">
                    {formatCurrency(variant.currentPriceCents, product.currency)}
                  </span>
                  {variant.originalPriceCents > variant.currentPriceCents && (
                    <span className="text-[10px] text-[#94A3B8] line-through">
                      {formatCurrency(variant.originalPriceCents, product.currency)}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Price Chart */}
      <PriceHistoryChart
        snapshots={product.sparkline}
        currentPriceCents={product.currentPriceCents}
        originalPriceCents={product.originalPriceCents}
        median90dCents={product.median90dCents}
        low90dCents={product.low90dCents}
        historyDays={product.historyDays}
      />

      {/* Score Breakdown Table + Watchlist Target */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-6 border-t border-[#E2E8F0]">
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Deal Score ({product.dealScoreBreakdown.total} / 100)
          </h2>
          <table className="w-full text-xs">
            <tbody className="divide-y divide-[#F1F5F9]">
              {[
                {
                  label: "Below 90-day median (requires 21 days of history)",
                  val: product.dealScoreBreakdown.belowMedian,
                  max: 45,
                },
                {
                  label: "Below brand list price",
                  val: product.dealScoreBreakdown.belowOriginal,
                  max: 20,
                },
                {
                  label: "Recent price drop",
                  val: product.dealScoreBreakdown.recency,
                  max: 20,
                },
                {
                  label: "Size availability",
                  val: product.dealScoreBreakdown.stock,
                  max: 15,
                },
              ].map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 text-[#475569]">{row.label}</td>
                  <td className="py-2.5 text-right font-semibold text-[#0F172A] tabular-nums">
                    {row.val} / {row.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            {alertsMode === "email" ? "Price-Drop Alert" : "Watchlist Price Target"}
          </h2>

          {alertsMode === "local" ? (
            <>
              <p className="text-xs text-[#64748B]">
                Saved in your browser. Items at or below your target appear highlighted on{" "}
                <Link href="/watchlist" className="text-[#1D4ED8] hover:underline">
                  Watchlist
                </Link>
                .
              </p>

              {localTargetMet && savedTargetCents !== null && (
                <div className="flex items-center gap-2 border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-xs font-semibold text-[#1D4ED8]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Target met: {formatCurrency(product.currentPriceCents, product.currency)} is at
                    or below {formatCurrency(savedTargetCents, product.currency)}.
                  </span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = Number(targetPrice);
                  if (!Number.isFinite(num) || num <= 0) {
                    setAlertStatus({ kind: "error", text: "Enter a valid target price." });
                    return;
                  }
                  saveLocalTargetPrice(product.id, Math.round(num * 100));
                  setAlertStatus({
                    kind: "ok",
                    text: `Saved $${Math.round(num)} target to your watchlist.`,
                  });
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Target Price ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    className="w-full rounded-sm border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-sm bg-[#2563EB] hover:bg-[#1D4ED8] py-2 text-xs font-semibold text-white transition-colors"
                  >
                    {savedTargetCents !== null
                      ? `Update Target (${formatCurrency(savedTargetCents, product.currency)})`
                      : "Save Target"}
                  </button>
                  {savedTargetCents !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        saveLocalTargetPrice(product.id, null);
                        setAlertStatus({ kind: "ok", text: "Cleared target price." });
                      }}
                      className="rounded-sm border border-[#CBD5E1] px-3 py-2 text-xs text-[#64748B] hover:text-[#B91C1C]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {alertStatus.kind === "ok" && (
                  <p className="text-xs text-[#1D4ED8]">
                    {alertStatus.text}{" "}
                    <Link href="/watchlist" className="underline font-semibold">
                      Open Watchlist →
                    </Link>
                  </p>
                )}
                {alertStatus.kind === "error" && (
                  <p className="text-xs text-[#B91C1C] font-medium">{alertStatus.text}</p>
                )}
              </form>
            </>
          ) : (
            <form onSubmit={handleAlertSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-sm border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Target Price ($)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    value={targetPrice}
                    onChange={(e) => setTargetPrice(e.target.value)}
                    className="w-full rounded-sm border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Or % Below Median
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    placeholder="e.g. 25"
                    value={targetDiscount}
                    onChange={(e) => setTargetDiscount(e.target.value)}
                    className="w-full rounded-sm border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={alertStatus.kind === "saving"}
                className="w-full rounded-sm bg-[#2563EB] hover:bg-[#1D4ED8] py-2 text-xs font-semibold text-white transition-colors disabled:opacity-50"
              >
                {alertStatus.kind === "saving" ? "Saving..." : "Notify Me on Price Drop"}
              </button>

              {alertStatus.kind === "ok" && (
                <p className="text-xs text-[#1D4ED8]">{alertStatus.text}</p>
              )}
              {alertStatus.kind === "error" && (
                <p className="text-xs text-[#B91C1C] font-medium">{alertStatus.text}</p>
              )}
            </form>
          )}
        </section>
      </div>

      {/* Snapshot Log Table */}
      <section className="pt-6 border-t border-[#E2E8F0] overflow-x-auto space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
          Price Log ({product.sparkline.length})
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="text-[#64748B] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 pr-4 font-semibold">Date</th>
              <th className="py-2.5 pr-4 font-semibold">Price</th>
              <th className="py-2.5 pr-4 font-semibold">List Price</th>
              <th className="py-2.5 pr-4 font-semibold">Gap</th>
              <th className="py-2.5 font-semibold">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {[...product.sparkline].reverse().map((s, i) => (
              <tr key={`${s.capturedAt}-${i}`}>
                <td className="py-2.5 pr-4 text-[#64748B] tabular-nums">
                  {new Date(s.capturedAt).toLocaleString()}
                </td>
                <td className="py-2.5 pr-4 font-semibold text-[#0F172A] tabular-nums">
                  {formatCurrency(s.priceCents, product.currency)}
                </td>
                <td className="py-2.5 pr-4 text-[#64748B] tabular-nums">
                  {s.originalPriceCents
                    ? formatCurrency(s.originalPriceCents, product.currency)
                    : "-"}
                </td>
                <td className="py-2.5 pr-4 tabular-nums text-[#475569]">
                  {s.compareAtGapPct !== null && s.compareAtGapPct !== undefined
                    ? `${s.compareAtGapPct.toFixed(1)}%`
                    : "-"}
                </td>
                <td className="py-2.5 text-[#475569]">
                  {s.inStock === false ? "Out of stock" : "In stock"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
