"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import type { AlertsMode } from "@config/app";
import type { ProductFeedItem } from "@/lib/catalog/repository";
import { formatCurrency } from "@/lib/utils";
import { evaluateLocalPriceTarget, useWatchlist } from "@/lib/watchlist";
import { DealCard } from "./DealCard";

interface WatchlistClientProps {
  alertsMode?: AlertsMode;
}

export function WatchlistClient({ alertsMode = "local" }: WatchlistClientProps) {
  const { ids, getTargetPrice, setTargetPrice } = useWatchlist();
  const [items, setItems] = useState<ProductFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (ids.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/watchlist?ids=${encodeURIComponent(ids.join(","))}`)
      .then((r) => r.json())
      .then((json) => setItems(json.items ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [ids.join(",")]);

  const droppedItems = useMemo(() => {
    return items.filter((item) => {
      const target = getTargetPrice(item.id);
      return evaluateLocalPriceTarget(item.currentPriceCents, item.inStock, target).met;
    });
  }, [items, getTargetPrice]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="space-y-1.5 border-b border-[#E2E8F0] pb-6">
        <Link href="/" className="text-xs font-medium text-[#1D4ED8] hover:underline">
          ← Deal Desk
        </Link>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
          Watchlist ({ids.length})
        </h1>
        <p className="text-sm text-[#475569]">
          {alertsMode === "local"
            ? "Saved items in your browser with live prices and optional target price checks."
            : "Saved items in your browser with live prices."}
        </p>
      </header>

      {droppedItems.length > 0 && (
        <div className="border border-[#BFDBFE] bg-[#EFF6FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#0F2942]">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Target Met ({droppedItems.length})
            </div>
            <p className="text-xs text-[#334155]">
              {droppedItems.map((d) => d.name).join(" · ")}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[#64748B]">Loading saved items...</p>
      ) : items.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <p className="font-serif text-xl text-[#0F172A]">Your watchlist is empty.</p>
          <p className="text-sm text-[#64748B]">
            Bookmark any item on the Deal Desk to keep track of it here.
          </p>
          <Link
            href="/"
            className="inline-block rounded-sm bg-[#0F2942] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            Browse Deal Desk
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
          {items.map((item) => {
            const targetCents = getTargetPrice(item.id);
            const targetCheck = evaluateLocalPriceTarget(
              item.currentPriceCents,
              item.inStock,
              targetCents
            );
            const draftVal =
              drafts[item.id] ?? (targetCents !== null ? String(Math.round(targetCents / 100)) : "");

            return (
              <div key={item.id} className="flex flex-col gap-2">
                {targetCheck.met && targetCents !== null && (
                  <div className="bg-[#1D4ED8] text-white px-3 py-1.5 text-xs font-semibold flex items-center justify-between gap-2 rounded-sm">
                    <span>Target Met</span>
                    <span className="tabular-nums">
                      {formatCurrency(item.currentPriceCents, item.currency)} vs{" "}
                      {formatCurrency(targetCents, item.currency)}
                    </span>
                  </div>
                )}

                <DealCard item={item} />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const num = Number(draftVal);
                    if (Number.isFinite(num) && num > 0) {
                      setTargetPrice(item.id, Math.round(num * 100));
                    }
                  }}
                  className="flex items-center gap-2 text-xs"
                >
                  <label className="text-xs text-[#64748B] shrink-0">Target $</label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    placeholder={String(Math.max(10, Math.round((item.currentPriceCents * 0.9) / 100)))}
                    value={draftVal}
                    onChange={(e) =>
                      setDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="w-20 rounded-sm border border-[#CBD5E1] px-2 py-1 text-xs text-[#0F172A] tabular-nums"
                  />
                  <button
                    type="submit"
                    className="rounded-sm bg-[#0F2942] hover:bg-[#1D4ED8] px-3 py-1 text-xs font-semibold text-white transition-colors"
                  >
                    {targetCents !== null ? "Update" : "Set"}
                  </button>
                  {targetCents !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetPrice(item.id, null);
                        setDrafts((prev) => ({ ...prev, [item.id]: "" }));
                      }}
                      className="ml-auto text-[#94A3B8] hover:text-[#B91C1C]"
                      title="Clear target price"
                      aria-label="Clear target price"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </form>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
