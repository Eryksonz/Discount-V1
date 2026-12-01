"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, ExternalLink, RefreshCw, SlidersHorizontal } from "lucide-react";
import {
  CLOSET_ROLES,
  OFFICE_DRESS_CODES,
  STYLE_PROFILE_BRANDS,
  type BuiltTailoredCloset,
  type ClosetRoleId,
  type ClosetSlotId,
  type OfficeDressCode,
  type StyleProfileId,
} from "@/lib/kits/closet-builder";
import type { KitCandidateProduct } from "@/lib/kits";
import { formatCurrency } from "@/lib/utils";

interface InterviewKitsClientProps {
  initialCloset: BuiltTailoredCloset;
  availableSizes: {
    top: string[];
    bottom: string[];
    jacket: string[];
    shoes: string[];
    belt: string[];
  };
  availableBrands: Array<{ slug: string; name: string; count: number }>;
}

const BUDGET_PRESETS = [450, 650, 1100, 1800, 2500] as const;

const OWNABLE_SLOTS: Array<{ id: ClosetSlotId; label: string }> = [
  { id: "tailoring", label: "Suit / Blazer" },
  { id: "shirt", label: "Dress Shirt" },
  { id: "polo", label: "Polo" },
  { id: "trousers", label: "Trousers" },
  { id: "layer", label: "Quarter-Zip / Layer" },
  { id: "shoes", label: "Dress Shoes" },
  { id: "belt", label: "Dress Belt" },
  { id: "tie", label: "Silk Tie" },
];

export function InterviewKitsClient({
  initialCloset,
  availableSizes,
  availableBrands,
}: InterviewKitsClientProps) {
  const [view, setView] = useState<"survey" | "results">("survey");
  const [loading, setLoading] = useState(false);

  // Survey state
  const [role, setRole] = useState<ClosetRoleId>(initialCloset.survey.role.id);
  const [dressCode, setDressCode] = useState<OfficeDressCode>(initialCloset.survey.dressCode.id);
  const [budgetDollars, setBudgetDollars] = useState<number>(
    Math.round(initialCloset.survey.budgetCents / 100)
  );
  const [styleProfile, setStyleProfile] = useState<StyleProfileId>(
    initialCloset.survey.styleProfile
  );
  const [preferredBrands, setPreferredBrands] = useState<string[]>([]);
  const [strictBrandsOnly, setStrictBrandsOnly] = useState(false);
  const [dealsOnly, setDealsOnly] = useState(false);
  const [alreadyOwn, setAlreadyOwn] = useState<ClosetSlotId[]>([]);
  const [topSize, setTopSize] = useState("");
  const [bottomSize, setBottomSize] = useState("");
  const [jacketSize, setJacketSize] = useState("");
  const [shoeSize, setShoeSize] = useState("");
  const [beltSize, setBeltSize] = useState("");
  const [showBrandPicker, setShowBrandPicker] = useState(false);

  // Active recommendation & live user swaps per slot
  const [closet, setCloset] = useState<BuiltTailoredCloset>(initialCloset);
  const [swappedBySlot, setSwappedBySlot] = useState<
    Partial<Record<ClosetSlotId, { item: KitCandidateProduct; matchedColor: string }>>
  >({});

  const toggleBrand = (slug: string) => {
    setPreferredBrands((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const toggleOwned = (slotId: ClosetSlotId) => {
    setAlreadyOwn((prev) =>
      prev.includes(slotId) ? prev.filter((s) => s !== slotId) : [...prev, slotId]
    );
  };

  async function buildRecommendation() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        role,
        dressCode,
        budget: String(Math.max(200, Math.round(budgetDollars || 1100))),
        styleProfile,
      });
      if (preferredBrands.length > 0) params.set("preferredBrands", preferredBrands.join(","));
      if (strictBrandsOnly && preferredBrands.length > 0) params.set("strictBrands", "true");
      if (dealsOnly) params.set("dealsOnly", "true");
      if (alreadyOwn.length > 0) params.set("alreadyOwn", alreadyOwn.join(","));
      if (topSize) params.set("topSize", topSize);
      if (bottomSize) params.set("bottomSize", bottomSize);
      if (jacketSize) params.set("jacketSize", jacketSize);
      if (shoeSize) params.set("shoeSize", shoeSize);
      if (beltSize) params.set("beltSize", beltSize);

      const res = await fetch(`/api/kits?${params.toString()}`);
      if (res.ok) {
        const next = (await res.json()) as BuiltTailoredCloset;
        setCloset(next);
        setSwappedBySlot({});
        setView("results");
      }
    } finally {
      setLoading(false);
    }
  }

  // Recompute displayed totals when the user swaps any slot option
  const liveSummary = useMemo(() => {
    let totalPriceCents = 0;
    let totalOriginalPriceCents = 0;
    let filledCount = 0;
    const brands = new Set<string>();

    for (const slot of closet.slots) {
      const activeItem = swappedBySlot[slot.slotId]?.item ?? slot.item;
      if (activeItem) {
        filledCount += 1;
        totalPriceCents += activeItem.currentPriceCents;
        totalOriginalPriceCents += Math.max(
          activeItem.originalPriceCents,
          activeItem.currentPriceCents
        );
        brands.add(activeItem.brandSlug);
      }
    }

    return {
      filledCount,
      totalSlots: closet.totalSlots,
      totalPriceCents,
      totalSavingsCents: Math.max(0, totalOriginalPriceCents - totalPriceCents),
      remainingBudgetCents: closet.survey.budgetCents - totalPriceCents,
      brandCount: brands.size,
    };
  }, [closet, swappedBySlot]);

  if (view === "survey") {
    return (
      <div className="space-y-8">
        {/* Step 1: Role / Stage */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              1. What stage are you building for?
            </h2>
            <span className="text-xs text-[#64748B]">Sets closet rotation targets</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {CLOSET_ROLES.map((r) => {
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRole(r.id);
                    setBudgetDollars(r.defaultBudgetDollars);
                  }}
                  className={`text-left rounded-sm p-4 border transition-colors ${
                    active
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-lg font-semibold">{r.label}</span>
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        active ? "text-[#DBEAFE]" : "text-[#1D4ED8]"
                      }`}
                    >
                      ~${r.defaultBudgetDollars.toLocaleString()}
                    </span>
                  </div>
                  <p className={`text-xs mt-1.5 leading-relaxed ${active ? "text-[#EFF6FF]" : "text-[#64748B]"}`}>
                    {r.summary}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Office Dress Code */}
        <section className="space-y-3 pt-6 border-t border-[#E2E8F0]">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            2. What is your office dress code?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {OFFICE_DRESS_CODES.map((d) => {
              const active = dressCode === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDressCode(d.id)}
                  className={`text-left rounded-sm p-4 border transition-colors ${
                    active
                      ? "bg-[#EFF6FF] text-[#1E3A8A] border-[#2563EB]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]"
                  }`}
                >
                  <div className="font-serif text-base font-semibold">{d.label}</div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{d.summary}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 3: Budget & What You Already Own */}
        <section className="space-y-4 pt-6 border-t border-[#E2E8F0]">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            3. Set your budget &amp; skip pieces you already own
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {BUDGET_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setBudgetDollars(amt)}
                className={`rounded-sm px-3 py-1.5 text-xs font-semibold border tabular-nums transition-colors ${
                  budgetDollars === amt
                    ? "bg-[#2563EB] text-white border-[#2563EB]"
                    : "bg-white text-[#334155] border-[#CBD5E1] hover:border-[#2563EB]"
                }`}
              >
                ${amt.toLocaleString()}
              </button>
            ))}
            <div className="inline-flex items-center gap-1.5 ml-1">
              <label htmlFor="custom-budget" className="text-xs text-[#64748B]">
                Custom ($):
              </label>
              <input
                id="custom-budget"
                type="number"
                min={200}
                max={10000}
                step={50}
                value={budgetDollars}
                onChange={(e) => setBudgetDollars(Number(e.target.value))}
                className="w-24 rounded-sm border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer sm:ml-auto">
              <input
                type="checkbox"
                checked={dealsOnly}
                onChange={(e) => setDealsOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#1D4ED8]"
              />
              <span>On-sale items only</span>
            </label>
          </div>

          <div className="space-y-2">
            <div className="text-xs text-[#64748B]">
              Already own any of these? Click to skip them so more budget goes to your gaps:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {OWNABLE_SLOTS.map((slot) => {
                const owned = alreadyOwn.includes(slot.id);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => toggleOwned(slot.id)}
                    className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs border transition-colors ${
                      owned
                        ? "bg-[#F1F5F9] text-[#64748B] border-[#94A3B8] line-through"
                        : "bg-white text-[#334155] border-[#E2E8F0] hover:border-[#2563EB]"
                    }`}
                  >
                    {owned && <Check className="w-3 h-3 text-[#2563EB]" />}
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Step 4: Sizes for Live Stock Availability */}
        <section className="space-y-3 pt-6 border-t border-[#E2E8F0]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              4. Your sizes (optional)
            </h2>
            <span className="text-xs text-[#64748B]">Filters to items actually in stock in your size</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: "Jacket / Suit", value: jacketSize, options: availableSizes.jacket, set: setJacketSize },
              { label: "Shirt & Layer", value: topSize, options: availableSizes.top, set: setTopSize },
              { label: "Trousers", value: bottomSize, options: availableSizes.bottom, set: setBottomSize },
              { label: "Shoes", value: shoeSize, options: availableSizes.shoes, set: setShoeSize },
              { label: "Belt", value: beltSize, options: availableSizes.belt, set: setBeltSize },
            ].map((field) => (
              <div key={field.label}>
                <label className="block text-xs text-[#64748B] mb-1">{field.label}</label>
                <select
                  value={field.value}
                  onChange={(e) => field.set(e.target.value)}
                  className="w-full rounded-sm border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="">Any in-stock</option>
                  {field.options.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </section>

        {/* Step 5: Style & Brand Preferences */}
        <section className="space-y-3 pt-6 border-t border-[#E2E8F0]">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            5. Brand &amp; style preference
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(Object.keys(STYLE_PROFILE_BRANDS) as StyleProfileId[]).map((key) => {
              const info = STYLE_PROFILE_BRANDS[key];
              const active = styleProfile === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStyleProfile(key)}
                  className={`text-left rounded-sm p-3 border transition-colors ${
                    active
                      ? "bg-[#EFF6FF] text-[#1E3A8A] border-[#2563EB]"
                      : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#2563EB]"
                  }`}
                >
                  <div className="text-xs font-semibold">{info.label}</div>
                  <div className="text-[11px] text-[#64748B] mt-0.5 leading-snug">{info.summary}</div>
                </button>
              );
            })}
          </div>

          <div className="pt-1 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowBrandPicker((v) => !v)}
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                {showBrandPicker
                  ? "Hide specific brand picker"
                  : `Pick specific favorite brands${preferredBrands.length > 0 ? ` (${preferredBrands.length} selected)` : ""}`}
              </button>

              {preferredBrands.length > 0 && (
                <label className="inline-flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strictBrandsOnly}
                    onChange={(e) => setStrictBrandsOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#1D4ED8]"
                  />
                  <span>Only use my selected brands</span>
                </label>
              )}
            </div>

            {showBrandPicker && (
              <div className="flex flex-wrap gap-1.5 p-3 border border-[#E2E8F0] bg-[#F8FAFC] rounded-sm">
                {availableBrands.map((b) => {
                  const picked = preferredBrands.includes(b.slug);
                  return (
                    <button
                      key={b.slug}
                      type="button"
                      onClick={() => toggleBrand(b.slug)}
                      className={`rounded-sm px-2.5 py-1 text-xs border transition-colors ${
                        picked
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-white text-[#334155] border-[#CBD5E1] hover:border-[#2563EB]"
                      }`}
                    >
                      {b.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Submit Bar */}
        <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            disabled={loading}
            onClick={() => void buildRecommendation()}
            className="inline-flex items-center gap-2 rounded-sm bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 px-6 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Building your closet...
              </>
            ) : (
              <>
                Build My Recommendation
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setView("results")}
            className="text-xs font-medium text-[#64748B] hover:text-[#1D4ED8]"
          >
            Skip survey &amp; view default Summer Analyst picks →
          </button>
        </div>
      </div>
    );
  }

  // RESULTS VIEW
  return (
    <div className="space-y-8">
      {/* Top Profile Bar + Edit Survey Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#1D4ED8] font-semibold">
            <span>{closet.survey.role.label}</span>
            <span>·</span>
            <span>{closet.survey.dressCode.label}</span>
            <span>·</span>
            <span>Budget {formatCurrency(closet.survey.budgetCents)}</span>
            {closet.survey.dealsOnly && (
              <>
                <span>·</span>
                <span>On-Sale Only</span>
              </>
            )}
          </div>
          <p className="text-xs text-[#475569] mt-1">{closet.survey.role.summary}</p>
        </div>

        <button
          type="button"
          onClick={() => setView("survey")}
          className="inline-flex items-center gap-1.5 rounded-sm border border-[#94A3B8] bg-white hover:border-[#2563EB] hover:text-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Edit Survey
        </button>
      </div>

      {/* Live Cost & Savings Summary */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <div className="text-xs text-[#64748B]">Selected Total</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatCurrency(liveSummary.totalPriceCents)}
          </div>
          <div
            className={`text-xs tabular-nums ${
              liveSummary.remainingBudgetCents >= 0 ? "text-[#1D4ED8]" : "text-[#B91C1C]"
            }`}
          >
            {liveSummary.remainingBudgetCents >= 0
              ? `${formatCurrency(liveSummary.remainingBudgetCents)} under budget`
              : `${formatCurrency(Math.abs(liveSummary.remainingBudgetCents))} over budget`}
          </div>
        </div>
        <div className="h-10 w-px bg-[#E2E8F0]" />
        <div>
          <div className="text-xs text-[#64748B]">Pieces Matched</div>
          <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
            {liveSummary.filledCount} / {liveSummary.totalSlots}
          </div>
          <div className="text-xs text-[#64748B]">{liveSummary.brandCount} brands</div>
        </div>
        {liveSummary.totalSavingsCents > 0 && (
          <>
            <div className="h-10 w-px bg-[#E2E8F0]" />
            <div>
              <div className="text-xs text-[#64748B]">Savings vs. List</div>
              <div className="font-serif text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                {formatCurrency(liveSummary.totalSavingsCents)}
              </div>
              <div className="text-xs text-[#64748B]">on current picks</div>
            </div>
          </>
        )}
      </div>

      {/* Forum-Backed Closet Rules & Color Harmony for This Stage */}
      <section className="rounded-sm border border-[#DBEAFE] bg-[#EFF6FF]/60 p-4 space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
          {closet.survey.role.label} Closet Playbook
        </div>
        {closet.colorStory && (
          <p className="text-xs font-semibold text-[#1E3A8A]">{closet.colorStory}</p>
        )}
        <ul className="space-y-1.5 text-xs text-[#334155] list-disc pl-4">
          {closet.survey.role.tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      {/* Recommended Slot Rows + Live Swap Alternatives */}
      <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
        {closet.slots.map((slot) => {
          const activeOverride = swappedBySlot[slot.slotId];
          const activeItem = activeOverride?.item ?? slot.item;
          const activeColor = activeOverride?.matchedColor ?? slot.matchedColor;

          // Build swap options list (original winner + alternatives, excluding whatever is currently active)
          const allOptions = [
            ...(slot.item && slot.matchedColor
              ? [{ item: slot.item, matchedColor: slot.matchedColor }]
              : []),
            ...slot.alternatives,
          ].filter((opt) => !activeItem || opt.item.id !== activeItem.id);

          return (
            <div key={slot.slotId} className="py-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                      {slot.label}
                    </h2>
                    <span className="rounded-sm bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                      Target: {slot.targetQty}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">{slot.why}</p>
                </div>
                <Link
                  href={`/?categories=${slot.categories.join(",")}`}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline self-start sm:self-center shrink-0"
                >
                  Browse all →
                </Link>
              </div>

              {activeItem ? (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row gap-5 items-start">
                    <div className="relative w-28 h-32 bg-[#F8FAFC] overflow-hidden shrink-0">
                      {activeItem.imageUrl ? (
                        <Image
                          src={activeItem.imageUrl}
                          alt={activeItem.name}
                          fill
                          sizes="112px"
                          className="object-contain object-center p-1.5"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-[#94A3B8]">
                          {activeItem.brandName}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <Link
                          href={`/p/${activeItem.slug}`}
                          className="block font-serif text-lg font-semibold text-[#0F172A] hover:text-[#1D4ED8]"
                        >
                          {activeItem.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-0.5">
                          <span className="font-semibold text-[#1D4ED8]">
                            {activeItem.brandName}
                          </span>
                          {activeColor && <span>· {activeColor}</span>}
                          <span>· {activeItem.sizes.length} sizes in stock</span>
                          <span>· Score {activeItem.dealScore}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-[#0F172A] tabular-nums">
                            {formatCurrency(activeItem.currentPriceCents)}
                          </span>
                          {activeItem.originalPriceCents > activeItem.currentPriceCents && (
                            <>
                              <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                                {formatCurrency(activeItem.originalPriceCents)}
                              </span>
                              <span className="rounded-sm bg-[#DBEAFE] px-1.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                                {Math.round(
                                  ((activeItem.originalPriceCents - activeItem.currentPriceCents) /
                                    activeItem.originalPriceCents) *
                                    100
                                )}
                                % off
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-4">
                          <Link
                            href={`/p/${activeItem.slug}`}
                            className="text-xs font-medium text-[#475569] hover:text-[#1D4ED8]"
                          >
                            Price history →
                          </Link>
                          <a
                            href={`/go/${activeItem.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-sm border border-[#94A3B8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 hover:text-[#1D4ED8] transition-colors"
                          >
                            Shop
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Swap Alternatives */}
                  {allOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[11px] text-[#64748B]">Swap:</span>
                      {allOptions.map((alt) => (
                        <button
                          key={alt.item.id}
                          type="button"
                          onClick={() =>
                            setSwappedBySlot((prev) => ({
                              ...prev,
                              [slot.slotId]: alt,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 rounded-sm border border-[#E2E8F0] hover:border-[#2563EB] bg-[#F8FAFC] hover:bg-[#EFF6FF] px-2.5 py-1 text-[11px] text-[#334155] hover:text-[#1D4ED8] transition-colors"
                          title={`Swap to ${alt.item.name} (${alt.item.brandName})`}
                        >
                          <span className="font-medium truncate max-w-[170px]">
                            {alt.item.brandName}: {alt.item.name}
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatCurrency(alt.item.currentPriceCents)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#64748B]">{slot.note}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
