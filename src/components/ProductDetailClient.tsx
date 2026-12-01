"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, Bookmark, CheckCircle2, Clock, Tag } from "lucide-react";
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
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
        <Link href="/" className="text-[#1D4ED8] font-medium hover:underline">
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

      {/* Top Grid: Uncropped Garment Visual + Clean Open Pricing */}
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
            className={`w-full inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-colors ${
              saved
                ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#93C5FD]"
                : "bg-white text-[#0F2942] border-[#CBD5E1] hover:border-[#1D4ED8]"
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? "fill-[#1D4ED8]" : ""}`} />
            {saved ? "Saved in Watchlist" : "Save to Watchlist"}
          </button>
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold text-[#1D4ED8]">{product.brandName}</span>
            <span className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#F1F5F9] text-[#0F2942]">
              {isBuildingHistory
                ? `Building history (${product.historyDays}/${DEAL_THRESHOLDS.minHistoryDays}d)`
                : product.dealLabel}
            </span>
            <span className="ml-auto text-xs font-semibold rounded-full bg-[#0F2942] text-white px-3 py-1 tabular-nums">
              Score {product.dealScore}/100
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A] leading-tight">
            {product.name}
          </h1>

          {/* Open Price Comparison Row (minimal hairlines instead of nested boxes) */}
          <div className="border-y border-[#E2E8F0] py-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <div className="text-xs text-[#64748B]">Current Price</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-[#0F172A] tabular-nums">
                  {formatCurrency(product.currentPriceCents, product.currency)}
                </span>
                {!isBuildingHistory && product.pctBelowMedian > 0 && (
                  <span className="text-sm font-semibold text-[#1D4ED8] tabular-nums">
                    {formatSignedPct(product.pctBelowMedian)}
                  </span>
                )}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {isBuildingHistory
                  ? "Building 21d baseline"
                  : `vs. ${formatCurrency(product.median90dCents)} 90d median`}
              </div>
            </div>

            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5">
              <div className="text-xs text-[#64748B]">Brand-Listed</div>
              <div className="mt-1 text-xl text-[#94A3B8] line-through tabular-nums">
                {formatCurrency(product.originalPriceCents, product.currency)}
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {hasBrandMarkdown
                  ? `${Math.round(product.pctBelowOriginal)}% below list price`
                  : "Retailer reference price"}
              </div>
            </div>

            <div className="sm:border-l sm:border-[#E2E8F0] sm:pl-5 space-y-1 text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#64748B]">30d Median</span>
                <span className="font-semibold text-[#0F172A]">
                  {formatCurrency(product.median30dCents)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">90d Low</span>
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

          {/* Active Checkout Promo */}
          {product.activePromo && (
            <div className="rounded-lg bg-[#EFF6FF] p-3.5 text-xs text-[#0F2942] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                <Tag className="w-3.5 h-3.5" />
                Active Checkout Promo ({product.activePromo.appliesTo})
              </div>
              <p>{formatPromoLine(product.activePromo)}</p>
              {estAfterPromo !== null && (
                <p className="font-semibold text-[#1D4ED8]">
                  Estimated after promo: {formatCurrency(estAfterPromo, product.currency)}
                </p>
              )}
            </div>
          )}

          {/* Active Sale Event Note */}
          {product.activeSaleEvent && (
            <p className="text-xs text-[#475569]">
              <strong className="text-[#1D4ED8]">{product.activeSaleEvent.name}:</strong> Prices
              reflect a sitewide sale. Compare against price history, not brand list price.
            </p>
          )}

          <p className="text-sm text-[#475569] leading-relaxed">{product.dealBlurb}</p>
          {product.dataNote && (
            <p className="text-xs text-[#475569] pl-3 border-l-2 border-[#93C5FD]">
              {product.dataNote}
            </p>
          )}

          {/* Direct Outbound Retailer CTA */}
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={`/go/${product.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] hover:bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white transition-colors"
            >
              <span>Buy on {product.brandName}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <div className="text-xs text-[#64748B] space-y-0.5">
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>Checked {formatRelativeTime(product.lastCheckedAt)}</span>
              </div>
              <div>
                Direct link, no affiliate tracking. Checkout is on {product.brandName}&apos;s site.
              </div>
            </div>
          </div>

          {/* Available Sizes & Colors (open, borderless) */}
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
                      className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] px-2 py-0.5 text-xs text-[#0F172A]"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#B91C1C]">Currently out of stock</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-[#64748B] mb-2">
                Occasions &amp; Colors
              </div>
              <div className="flex flex-wrap gap-1.5">
                {product.occasions.map((occ) => (
                  <span
                    key={occ}
                    className="rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8]"
                  >
                    {occ}
                  </span>
                ))}
                {product.colors.map((c) => (
                  <span
                    key={c}
                    className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs text-[#475569]"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Step Price Chart */}
      <PriceHistoryChart
        snapshots={product.sparkline}
        currentPriceCents={product.currentPriceCents}
        originalPriceCents={product.originalPriceCents}
        median90dCents={product.median90dCents}
        low90dCents={product.low90dCents}
        historyDays={product.historyDays}
      />

      {/* Two-Column Bottom: Score Breakdown + Watchlist Target */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-[#E2E8F0]">
        <section className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Deal Score Breakdown ({product.dealScoreBreakdown.total} / 100)
          </h2>
          <div className="space-y-3 text-xs">
            {[
              {
                label: "Below 90-day median (unlocks at 21d history)",
                val: product.dealScoreBreakdown.belowMedian,
                max: 45,
              },
              {
                label: "Below brand-listed price",
                val: product.dealScoreBreakdown.belowOriginal,
                max: 20,
              },
              {
                label: "Recency of latest price drop",
                val: product.dealScoreBreakdown.recency,
                max: 20,
              },
              {
                label: "Stock & size depth",
                val: product.dealScoreBreakdown.stock,
                max: 15,
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#475569]">{row.label}</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {row.val} / {row.max}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] rounded-full"
                    style={{ width: `${Math.round((row.val / row.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Price-Drop Target Section */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              {alertsMode === "email" ? "Set a Price-Drop Alert" : "Watchlist Price Target"}
            </h2>
          </div>

          {alertsMode === "local" ? (
            <>
              <p className="text-xs text-[#64748B]">
                Saved in your browser with no account required. Items meeting your target highlight
                automatically on{" "}
                <Link href="/watchlist" className="font-medium text-[#1D4ED8] hover:underline">
                  /watchlist
                </Link>
                .
              </p>

              {localTargetMet && savedTargetCents !== null && (
                <div className="flex items-center gap-2 rounded-lg bg-[#EFF6FF] p-3 text-xs font-semibold text-[#1D4ED8]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    Target met: {formatCurrency(product.currentPriceCents, product.currency)} is at
                    or below your {formatCurrency(savedTargetCents, product.currency)} target.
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
                    text: `Saved $${Math.round(num)} target in your browser watchlist.`,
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
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] py-2.5 text-xs font-semibold text-white transition-colors"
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
                      className="rounded-lg border border-[#CBD5E1] px-3 py-2.5 text-xs text-[#64748B] hover:text-[#B91C1C]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {alertStatus.kind === "ok" && (
                  <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] p-2.5 text-xs text-[#1D4ED8]">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {alertStatus.text}{" "}
                      <Link href="/watchlist" className="underline font-semibold">
                        Open Watchlist →
                      </Link>
                    </span>
                  </div>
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
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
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
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] mb-1">
                    Or % Below 90d Med.
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={90}
                    placeholder="e.g. 25"
                    value={targetDiscount}
                    onChange={(e) => setTargetDiscount(e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={alertStatus.kind === "saving"}
                className="w-full rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] py-2.5 text-xs font-semibold text-white transition-colors disabled:opacity-50"
              >
                {alertStatus.kind === "saving" ? "Saving Alert..." : "Notify Me on Price Drop"}
              </button>

              {alertStatus.kind === "ok" && (
                <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] p-2.5 text-xs text-[#1D4ED8]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{alertStatus.text}</span>
                </div>
              )}
              {alertStatus.kind === "error" && (
                <p className="text-xs text-[#B91C1C] font-medium">{alertStatus.text}</p>
              )}
            </form>
          )}
        </section>
      </div>

      {/* Snapshot History Table */}
      <section className="pt-6 border-t border-[#E2E8F0] overflow-x-auto space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
          Recorded Snapshots ({product.sparkline.length})
        </h2>
        <table className="w-full text-left text-xs">
          <thead className="text-[#64748B] border-b border-[#E2E8F0]">
            <tr>
              <th className="py-2.5 pr-4 font-semibold">Captured</th>
              <th className="py-2.5 pr-4 font-semibold">Tracked Price</th>
              <th className="py-2.5 pr-4 font-semibold">Brand-Listed</th>
              <th className="py-2.5 pr-4 font-semibold">List Gap</th>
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
