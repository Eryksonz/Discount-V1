"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ExternalLink, RefreshCw } from "lucide-react";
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
              className={`text-left rounded-sm p-4 border transition-colors ${
                active
                  ? "bg-[#2563EB] text-white border-[#2563EB]"
                  : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#1D4ED8]"
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-serif text-lg font-semibold">{t.label}</span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    active ? "text-[#93C5FD]" : "text-[#1D4ED8]"
                  }`}
                >
                  Under {formatCurrency(t.budgetCapCents)}
                </span>
              </div>
              <p className={`text-xs mt-1 ${active ? "text-[#CBD5E1]" : "text-[#64748B]"}`}>
                {t.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Size Filters */}
      <div className="border-y border-[#E2E8F0] py-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Filter by Size
          </span>
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#1D4ED8]">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Updating...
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
              <label className="block text-xs text-[#64748B] mb-1">{f.label}</label>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                className="w-full rounded-sm border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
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

      {/* Inline Summary */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <div className="text-xs text-[#64748B]">Outfit Total</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(kit.totalPriceCents)}
          </div>
          <div className="text-xs text-[#1D4ED8]">
            {formatCurrency(kit.remainingBudgetCents)} under budget
          </div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Pieces Included</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {kit.filledCount} / {kit.totalSlots}
          </div>
          <div className="text-xs text-[#64748B]">
            {kit.requiredFilledCount} of {kit.requiredTotalCount} core pieces
          </div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Avg Score</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {kit.averageDealScore} / 100
          </div>
          <div className="text-xs text-[#64748B]">
            {Object.keys(kit.brandCounts).length} brands
          </div>
        </div>
      </div>

      {kit.degraded && (
        <p className="text-xs text-[#475569] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
          Some pieces could not be filled in the selected size or budget without breaking color or
          formality pairing. Try relaxing a size filter or selecting a higher budget tier.
        </p>
      )}

      {/* Slot Rows */}
      <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
        {kit.slots.map((entry) => (
          <div key={entry.slot.id} className="py-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                  {entry.slot.label}
                  {!entry.slot.required && (
                    <span className="ml-2 text-xs font-normal text-[#64748B]">(Optional)</span>
                  )}
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">{entry.slot.description}</p>
              </div>
              <Link
                href={`/?categories=${entry.slot.categories.join(",")}`}
                className="text-xs font-medium text-[#1D4ED8] hover:underline self-start sm:self-center"
              >
                Browse options →
              </Link>
            </div>

            {entry.item ? (
              <div className="flex flex-col sm:flex-row gap-5 items-start">
                <div className="relative w-28 h-32 bg-[#F8FAFC] overflow-hidden shrink-0">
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
                      {entry.item.brandName}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <div>
                    <Link
                      href={`/p/${entry.item.slug}`}
                      className="block font-serif text-lg font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                    >
                      {entry.item.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-0.5">
                      <span className="font-semibold text-[#1D4ED8]">{entry.item.brandName}</span>
                      {entry.matchedColor && <span>· {entry.matchedColor}</span>}
                      <span>· Score {entry.item.dealScore}</span>
                    </div>
                  </div>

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

                    <div className="flex items-center gap-4">
                      <Link
                        href={`/p/${entry.item.slug}`}
                        className="text-xs font-medium text-[#475569] hover:text-[#1D4ED8]"
                      >
                        Price history →
                      </Link>
                      <a
                        href={`/go/${entry.item.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-sm border border-[#94A3B8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 hover:text-[#1D4ED8] transition-colors"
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
