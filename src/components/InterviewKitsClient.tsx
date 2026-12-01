"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Briefcase,
  AlertCircle,
  ExternalLink,
  CheckCircle2,
  SlidersHorizontal,
  RefreshCw,
} from "lucide-react";
import {
  KIT_BUDGET_TIERS,
  type BudgetTierId,
  type BuiltInterviewKit,
} from "@/lib/kits";
import { formatCurrency } from "@/lib/utils";

interface InterviewKitsClientProps {
  initialKit: BuiltInterviewKit;
  availableSizes: {
    top: string[];
    bottom: string[];
    jacket: string[];
    shoes: string[];
    belt: string[];
  };
}

export function InterviewKitsClient({
  initialKit,
  availableSizes,
}: InterviewKitsClientProps) {
  const [tier, setTier] = useState<BudgetTierId>(initialKit.tier.id);
  const [topSize, setTopSize] = useState("");
  const [bottomSize, setBottomSize] = useState("");
  const [jacketSize, setJacketSize] = useState("");
  const [shoeSize, setShoeSize] = useState("");
  const [beltSize, setBeltSize] = useState("");
  const [kit, setKit] = useState<BuiltInterviewKit>(initialKit);
  const [loading, setLoading] = useState(false);

  async function recompute(next: {
    tier: BudgetTierId;
    topSize: string;
    bottomSize: string;
    jacketSize: string;
    shoeSize: string;
    beltSize: string;
  }) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ tier: next.tier });
      if (next.topSize) params.set("topSize", next.topSize);
      if (next.bottomSize) params.set("bottomSize", next.bottomSize);
      if (next.jacketSize) params.set("jacketSize", next.jacketSize);
      if (next.shoeSize) params.set("shoeSize", next.shoeSize);
      if (next.beltSize) params.set("beltSize", next.beltSize);
      const res = await fetch(`/api/kits?${params.toString()}`);
      if (res.ok) {
        setKit((await res.json()) as BuiltInterviewKit);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Budget Tier Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {KIT_BUDGET_TIERS.map((t) => {
          const active = tier === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTier(t.id);
                void recompute({ tier: t.id, topSize, bottomSize, jacketSize, shoeSize, beltSize });
              }}
              className={`text-left rounded-xl p-4 border transition-colors ${
                active
                  ? "bg-[#0F2942] text-white border-[#0F2942]"
                  : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#93C5FD]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-lg font-semibold">{t.label}</span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums ${
                    active ? "bg-[#1D4ED8] text-white" : "bg-[#EFF6FF] text-[#1D4ED8]"
                  }`}
                >
                  Up to {formatCurrency(t.budgetCapCents)}
                </span>
              </div>
              <p className={`text-xs mt-1.5 ${active ? "text-[#CBD5E1]" : "text-[#64748B]"}`}>
                {t.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Size Filters (open horizontal row, no heavy box) */}
      <div className="border-y border-[#E2E8F0] py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Size Filters
          </div>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#1D4ED8]">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Updating kit...
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            {
              label: "Jacket / Blazer",
              value: jacketSize,
              options: availableSizes.jacket,
              onChange: (v: string) => {
                setJacketSize(v);
                void recompute({ tier, topSize, bottomSize, jacketSize: v, shoeSize, beltSize });
              },
            },
            {
              label: "Shirt & Layer",
              value: topSize,
              options: availableSizes.top,
              onChange: (v: string) => {
                setTopSize(v);
                void recompute({ tier, topSize: v, bottomSize, jacketSize, shoeSize, beltSize });
              },
            },
            {
              label: "Trousers / Chinos",
              value: bottomSize,
              options: availableSizes.bottom,
              onChange: (v: string) => {
                setBottomSize(v);
                void recompute({ tier, topSize, bottomSize: v, jacketSize, shoeSize, beltSize });
              },
            },
            {
              label: "Dress Shoes",
              value: shoeSize,
              options: availableSizes.shoes,
              onChange: (v: string) => {
                setShoeSize(v);
                void recompute({ tier, topSize, bottomSize, jacketSize, shoeSize: v, beltSize });
              },
            },
            {
              label: "Belt (Optional)",
              value: beltSize,
              options: availableSizes.belt,
              onChange: (v: string) => {
                setBeltSize(v);
                void recompute({ tier, topSize, bottomSize, jacketSize, shoeSize, beltSize: v });
              },
            },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                {f.label}
              </label>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="">Any in-stock</option>
                {f.options.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Inline Summary Strip (no 4 boxes) */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <div className="text-xs text-[#64748B]">Kit Total</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(kit.totalPriceCents)}
          </div>
          <div className="text-xs text-[#1D4ED8]">
            {formatCurrency(kit.remainingBudgetCents)} under cap
          </div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Required Slots</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {kit.requiredFilledCount} / {kit.requiredTotalCount}
          </div>
          <div className="text-xs text-[#64748B]">{kit.filledCount} total incl. belt</div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Avg Deal Score</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {kit.averageDealScore} / 100
          </div>
          <div className="text-xs text-[#64748B]">{kit.totalDealScore} total pts</div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Brands</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {Object.keys(kit.brandCounts).length}
          </div>
          <div className="text-xs text-[#64748B]">Max {kit.maxItemsPerBrand} / brand</div>
        </div>
      </div>

      {/* Graceful Degradation Notice */}
      {kit.degraded && (
        <div className="rounded-lg bg-[#EFF6FF] p-4 flex items-start gap-3 text-xs text-[#0F2942]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
          <div>
            <strong>Partial kit:</strong> One or more slots lacked compliant in-stock inventory
            under this budget cap. Office Rack leaves those slots open rather than relaxing
            formality or color rules.
          </div>
        </div>
      )}

      {/* Slot Rows */}
      <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
        {kit.slots.map((entry) => (
          <div key={entry.slot.id} className="py-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#1D4ED8]" />
                  <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                    {entry.slot.label}
                  </h2>
                  <span className="text-xs text-[#64748B]">
                    {entry.slot.required ? "Required" : "Optional"} · {entry.minFormality}+
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">{entry.slot.description}</p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-center">
                <Link
                  href={`/?categories=${entry.slot.categories.join(",")}`}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Browse options →
                </Link>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    entry.status === "filled"
                      ? "bg-[#EFF6FF] text-[#1D4ED8]"
                      : "bg-[#F1F5F9] text-[#64748B]"
                  }`}
                >
                  {entry.status === "filled" ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Selected ({entry.eligibleCount} eligible)
                    </>
                  ) : (
                    "Not enough inventory yet"
                  )}
                </span>
              </div>
            </div>

            {entry.item ? (
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="relative w-28 h-32 rounded-lg bg-[#F8FAFC] overflow-hidden shrink-0">
                  {entry.item.imageUrl ? (
                    <Image
                      src={entry.item.imageUrl}
                      alt={entry.item.name}
                      fill
                      sizes="112px"
                      className="object-contain object-center p-1.5"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#94A3B8]">
                      {entry.item.brandCode}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-semibold text-[#1D4ED8]">{entry.item.brandName}</span>
                    {entry.item.subcategory && <span>· {entry.item.subcategory}</span>}
                    {entry.matchedColor && <span>· {entry.matchedColor}</span>}
                  </div>

                  <Link
                    href={`/p/${entry.item.slug}`}
                    className="block font-serif text-lg font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                  >
                    {entry.item.name}
                  </Link>

                  <p className="text-xs text-[#475569]">{entry.selectionReason}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-lg font-bold text-[#0F172A] tabular-nums">
                        {formatCurrency(entry.item.currentPriceCents)}
                      </span>
                      {entry.item.originalPriceCents > entry.item.currentPriceCents && (
                        <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                          {formatCurrency(entry.item.originalPriceCents)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <Link
                        href={`/p/${entry.item.slug}`}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Price chart →
                      </Link>
                      <a
                        href={`/go/${entry.item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2942] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
                      >
                        Shop at {entry.item.brandName}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">{entry.selectionReason}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
