"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  AlertTriangle,
} from "lucide-react";
import { BRANDS } from "@config/brands";
import { OCCASIONS, PRODUCT_CATEGORIES } from "@config/categories";
import { DEAL_SCORE_WEIGHTS, DEAL_THRESHOLDS } from "@config/deal-thresholds";
import type { CatalogFeedResponse } from "@/lib/catalog/repository";
import { formatRelativeTime } from "@/lib/utils";
import { TickerTape } from "./TickerTape";
import { SiteHeader } from "./SiteHeader";
import { DealCard } from "./DealCard";
import { SiteFooter } from "./SiteFooter";

interface DealFeedClientProps {
  initialData: CatalogFeedResponse;
}

type SignalFilter =
  | "all"
  | "on_sale"
  | "verified_only"
  | "lowest_90d"
  | "real_deal";
type SortOption = "score_desc" | "discount_desc" | "price_asc" | "price_desc" | "newest_drop";

export function DealFeedClient({ initialData }: DealFeedClientProps) {
  const [data, setData] = useState<CatalogFeedResponse>(initialData);
  const [loading, setLoading] = useState(false);

  // Filter state
  const [query, setQuery] = useState("");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([]);
  const [selectedSize, setSelectedSize] = useState("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [minDiscount, setMinDiscount] = useState<string>("");
  const [signal, setSignal] = useState<SignalFilter>("all");
  const [inStockOnly, setInStockOnly] = useState(true);
  const [sort, setSort] = useState<SortOption>("score_desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const fetchFeed = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (selectedBrands.length > 0) params.set("brands", selectedBrands.join(","));
    if (selectedCategories.length > 0) params.set("categories", selectedCategories.join(","));
    if (selectedOccasions.length > 0) params.set("occasions", selectedOccasions.join(","));
    if (selectedSize) params.set("size", selectedSize);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (minDiscount) params.set("minDiscount", minDiscount);
    if (signal !== "all") params.set("signal", signal);
    if (inStockOnly) params.set("inStockOnly", "true");
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));

    setLoading(true);
    try {
      const res = await fetch(`/api/products?${params.toString()}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const json: CatalogFeedResponse = await res.json();
        setData(json);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Failed to fetch deal feed:", err);
      }
    } finally {
      setLoading(false);
    }
  }, [
    query,
    selectedBrands,
    selectedCategories,
    selectedOccasions,
    selectedSize,
    maxPrice,
    minDiscount,
    signal,
    inStockOnly,
    sort,
    page,
    pageSize,
  ]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      void fetchFeed();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchFeed]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setPage(1);
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const resetAllFilters = () => {
    setQuery("");
    setSelectedBrands([]);
    setSelectedCategories([]);
    setSelectedOccasions([]);
    setSelectedSize("");
    setMaxPrice("");
    setMinDiscount("");
    setSignal("all");
    setInStockOnly(true);
    setSort("score_desc");
    setPage(1);
  };

  const activeFilterCount =
    selectedBrands.length +
    selectedCategories.length +
    selectedOccasions.length +
    (selectedSize ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (minDiscount ? 1 : 0) +
    (signal !== "all" ? 1 : 0) +
    (!inStockOnly ? 1 : 0);

  const totalPages = Math.max(1, Math.ceil(data.totalMatched / data.pageSize));
  const isWaitingFor21dHistory =
    (signal === "verified_only" || signal === "lowest_90d" || signal === "real_deal") &&
    data.marketStats.verifiedDealsCount === 0;

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Occasion Tags */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
          Occasion
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {OCCASIONS.map((occ) => {
            const active = selectedOccasions.includes(occ);
            return (
              <button
                key={occ}
                type="button"
                onClick={() => toggleItem(selectedOccasions, occ, setSelectedOccasions)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#1D4ED8] text-white"
                    : "bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                }`}
              >
                {occ}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price & Discount Bounds */}
      <div className="grid grid-cols-2 gap-2.5 pt-5 border-t border-[#E2E8F0]">
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
            Max Price ($)
          </label>
          <input
            type="number"
            min={20}
            step={10}
            placeholder="e.g. 150"
            value={maxPrice}
            onChange={(e) => {
              setPage(1);
              setMaxPrice(e.target.value);
            }}
            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
            Min % Off Med.
          </label>
          <select
            value={minDiscount}
            onChange={(e) => {
              setPage(1);
              setMinDiscount(e.target.value);
            }}
            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="">Any</option>
            <option value="10">10%+ below</option>
            <option value="15">15%+ (Real)</option>
            <option value="25">25%+ deep</option>
            <option value="35">35%+ steep</option>
          </select>
        </div>
      </div>

      {/* Size + Stock */}
      <div className="space-y-2.5 pt-5 border-t border-[#E2E8F0]">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
            Size
          </label>
          <select
            value={selectedSize}
            onChange={(e) => {
              setPage(1);
              setSelectedSize(e.target.value);
            }}
            className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="">All Sizes</option>
            {data.facets.availableSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setPage(1);
              setInStockOnly(e.target.checked);
            }}
            className="rounded border-[#CBD5E1] accent-[#1D4ED8]"
          />
          <span>In-stock items only</span>
        </label>
      </div>

      {/* Product Categories */}
      <div className="pt-5 border-t border-[#E2E8F0]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Category
        </h3>
        <div className="space-y-1.5">
          {PRODUCT_CATEGORIES.map((cat) => {
            const count = data.facets.categoryCounts[cat.slug] ?? 0;
            const checked = selectedCategories.includes(cat.slug);
            return (
              <label
                key={cat.slug}
                className="flex items-center justify-between text-xs text-[#334155] hover:text-[#1D4ED8] cursor-pointer py-0.5"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      toggleItem(selectedCategories, cat.slug, setSelectedCategories)
                    }
                    className="rounded border-[#CBD5E1] accent-[#1D4ED8]"
                  />
                  <span>{cat.shortLabel}</span>
                </span>
                <span className="text-[11px] text-[#94A3B8] tabular-nums">{count}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Curated Brands */}
      <div className="pt-5 border-t border-[#E2E8F0]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Brands ({BRANDS.length})
        </h3>
        <div className="space-y-1.5">
          {BRANDS.map((brand) => {
            const isFeedPending = brand.ingestionStatus === "feed_pending";
            const count = isFeedPending ? 0 : (data.facets.brandCounts[brand.slug] ?? 0);
            const checked = selectedBrands.includes(brand.slug);
            return (
              <label
                key={brand.slug}
                title={isFeedPending ? brand.statusNote : undefined}
                className={`flex items-center justify-between text-xs py-0.5 ${
                  isFeedPending
                    ? "text-[#94A3B8] cursor-not-allowed"
                    : "text-[#334155] hover:text-[#1D4ED8] cursor-pointer"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    disabled={isFeedPending}
                    checked={checked}
                    onChange={() => {
                      if (!isFeedPending) toggleItem(selectedBrands, brand.slug, setSelectedBrands);
                    }}
                    className="rounded border-[#CBD5E1] accent-[#1D4ED8] disabled:opacity-40"
                  />
                  <span className="truncate">{brand.name}</span>
                </span>
                {isFeedPending ? (
                  <span className="text-[10px] text-[#94A3B8] shrink-0">Pending</span>
                ) : (
                  <span className="text-[11px] text-[#94A3B8] tabular-nums">{count}</span>
                )}
              </label>
            );
          })}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F2942] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {data.isDemoData && (
        <div
          role="status"
          className="w-full bg-[#FEF3C7] border-b border-[#F59E0B] text-[#78350F] px-4 py-2"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#B45309]" />
              <span>
                <strong>Demo Data:</strong>{" "}
                {data.liveCrawledCount > 0
                  ? `Showing ${data.liveCrawledCount} live crawled products alongside ${data.demoSeededCount} demo items.`
                  : "Simulated preview data, not live retailer prices."}
              </span>
            </div>
          </div>
        </div>
      )}

      <TickerTape
        items={data.brandStrip}
        selectedBrands={selectedBrands}
        onToggleBrand={(slug) => toggleItem(selectedBrands, slug, setSelectedBrands)}
      />
      <SiteHeader
        source={data.source}
        isDemoData={data.isDemoData}
        unclassifiedCount={data.unclassifiedCount}
      />

      {data.activeSaleEvents.length > 0 && (
        <div
          role="status"
          className="w-full bg-[#EFF6FF] text-[#0F2942] border-b border-[#BFDBFE] px-4 py-2"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
              <span className="font-semibold">
                Sale Live: {data.activeSaleEvents.map((e) => e.name).join(" · ")}
              </span>
            </div>
            <span className="text-[#475569]">
              Compare against 90-day price history, not brand list price.
            </span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Concise Editorial Header + Clean Inline Stats */}
        <section className="pb-6 border-b border-[#E2E8F0]">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div className="max-w-xl">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] leading-tight">
                Deals trading today
              </h1>
              <p className="mt-1.5 text-sm text-[#475569]">
                Live prices tracked directly on menswear brand sites, measured against 90-day history.
              </p>
            </div>

            {/* Open Inline Metrics (no clunky KPI boxes) */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm shrink-0">
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">On Sale Now</div>
                <div className="font-serif text-2xl font-semibold text-[#1D4ED8] tabular-nums">
                  {data.marketStats.onSaleCount.toLocaleString()}
                </div>
              </div>
              <div className="h-8 w-px bg-[#E2E8F0]" />
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">Tracked Items</div>
                <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {data.totalCatalog.toLocaleString()}
                </div>
              </div>
              <div className="h-8 w-px bg-[#E2E8F0]" />
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">Verified 90d Deals</div>
                <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
                  {data.marketStats.verifiedDealsCount.toLocaleString()}
                </div>
              </div>
              <div className="h-8 w-px bg-[#E2E8F0]" />
              <div>
                <div className="text-[11px] font-medium text-[#64748B]">Last Updated</div>
                <div className="text-sm font-semibold text-[#0F172A] tabular-nums pt-1">
                  {formatRelativeTime(data.marketStats.lastCheckedAt)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Search, Signal Pills & Sort */}
        <section className="py-5 flex flex-col gap-3.5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setPage(1);
                  setQuery(e.target.value);
                }}
                placeholder="Search quarter-zips, polos, chinos, dress shirts..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F2942]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-[#1D4ED8] text-white px-1.5 py-0.5 text-[10px]">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 flex-1 md:flex-none">
                <label
                  htmlFor="sort-select"
                  className="text-xs font-medium text-[#64748B] hidden sm:inline"
                >
                  Sort
                </label>
                <select
                  id="sort-select"
                  value={sort}
                  onChange={(e) => {
                    setPage(1);
                    setSort(e.target.value as SortOption);
                  }}
                  className="w-full md:w-auto rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="score_desc">Deal Score (High to Low)</option>
                  <option value="discount_desc">% Below 90d Median</option>
                  <option value="newest_drop">Newest Price Drop</option>
                  <option value="price_asc">Price (Low to High)</option>
                  <option value="price_desc">Price (High to Low)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Signal Quick-Filter Pills + Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Tracked", count: data.totalCatalog },
                  { id: "on_sale", label: "On Sale Now", count: data.marketStats.onSaleCount },
                  {
                    id: "verified_only",
                    label: "Verified Deals",
                    count: data.marketStats.verifiedDealsCount,
                  },
                  {
                    id: "lowest_90d",
                    label: "Lowest in 90 Days",
                    count: data.marketStats.lowest90dCount,
                  },
                  {
                    id: "real_deal",
                    label: "Real Deal",
                    count: data.marketStats.realDealCount,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSignal(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    signal === tab.id
                      ? "bg-[#0F2942] text-white"
                      : "bg-[#F8FAFC] text-[#334155] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      signal === tab.id ? "text-[#93C5FD]" : "text-[#94A3B8]"
                    }`}
                  >
                    {tab.count.toLocaleString()}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-[#64748B] tabular-nums">
              {loading ? (
                <span>Updating...</span>
              ) : (
                <span>
                  Showing <strong className="text-[#0F172A]">{data.items.length}</strong> of{" "}
                  <strong className="text-[#0F172A]">{data.totalMatched.toLocaleString()}</strong>
                </span>
              )}
              <select
                aria-label="Items per page"
                value={pageSize}
                onChange={(e) => {
                  setPage(1);
                  setPageSize(Number(e.target.value));
                }}
                className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0F172A]"
              >
                <option value={24}>24 / page</option>
                <option value={36}>36 / page</option>
                <option value={48}>48 / page</option>
              </select>
            </div>
          </div>
        </section>

        {/* Main Two-Column Layout: Independently Scrollable Sticky Filter Rail + Deal Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-8 items-start pt-2">
          <aside className="hidden lg:block sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto overscroll-contain filter-scroll lg:border-r lg:border-[#E2E8F0] lg:pr-5 pb-6">
            <div className="sticky top-0 z-10 bg-white flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                Filters
              </span>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Clear ({activeFilterCount})
                </button>
              )}
            </div>
            {filterPanelContent}
          </aside>

          {/* Feed Grid */}
          <div>
            {data.items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="font-serif text-xl text-[#0F172A]">
                  {isWaitingFor21dHistory
                    ? "Verified 90-day badges unlock after 21 days of price history."
                    : "No tracked menswear matches those filters."}
                </p>
                <p className="text-sm text-[#64748B] max-w-md mx-auto">
                  {isWaitingFor21dHistory
                    ? `We are currently building the 21-day baseline. Browse ${data.marketStats.onSaleCount.toLocaleString()} current retailer markdowns under On Sale Now.`
                    : "Try widening your max price or clearing selected filters."}
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {isWaitingFor21dHistory && data.marketStats.onSaleCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPage(1);
                        setSignal("on_sale");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      View On Sale Now ({data.marketStats.onSaleCount.toLocaleString()})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#0F2942] hover:bg-[#F8FAFC]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Filters
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {data.items.map((item) => (
                    <DealCard key={item.id} item={item} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-between border-t border-[#E2E8F0] pt-5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F2942] disabled:opacity-40 hover:border-[#1D4ED8]"
                    >
                      ← Prev
                    </button>
                    <span className="text-xs text-[#64748B] tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F2942] disabled:opacity-40 hover:border-[#1D4ED8]"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Clean Borderless Methodology Section */}
            <section id="methodology" className="mt-14 pt-8 border-t border-[#E2E8F0] space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
                  How deals are verified
                </h2>
                <span className="text-xs font-medium text-[#1D4ED8]">
                  Rule-based · Zero AI
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#475569] leading-relaxed">
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#0F172A]">1. 90-Day Median Baseline</div>
                  <p>
                    Snapshots log whenever price or stock changes. Each price is weighted by how
                    many days it held over the past 90 days so perpetual promos never pass as real
                    deals.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#0F172A]">2. Explicit Deal Thresholds</div>
                  <ul className="space-y-1">
                    <li>
                      <strong className="text-[#0F2942]">Lowest in 90d:</strong> at or below 90d
                      low with {DEAL_THRESHOLDS.minHistoryDays}+ days tracked
                    </li>
                    <li>
                      <strong className="text-[#1D4ED8]">Real deal:</strong> 15%+ below 90d
                      median with {DEAL_THRESHOLDS.minHistoryDays}+ days tracked
                    </li>
                    <li>
                      <strong className="text-[#64748B]">On Sale Now:</strong> current retailer
                      markdown below brand list price
                    </li>
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#0F172A]">3. Transparent 0 to 100 Score</div>
                  <p>
                    Click any item&apos;s Score badge to view its exact points: up to{" "}
                    {DEAL_SCORE_WEIGHTS.belowMedian.maxPoints} below 90d median,{" "}
                    {DEAL_SCORE_WEIGHTS.belowOriginal.maxPoints} below brand list,{" "}
                    {DEAL_SCORE_WEIGHTS.recency.maxPoints} for recent drops, and{" "}
                    {DEAL_SCORE_WEIGHTS.stock.maxPoints} for size availability.
                  </p>
                </div>
              </div>
            </section>

            {/* Brands Not Tracked Yet */}
            <section className="mt-8 pt-6 border-t border-[#E2E8F0] space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif text-lg font-semibold text-[#0F172A]">
                  Brands not tracked yet
                </h2>
                <a href="/about" className="text-xs font-medium text-[#1D4ED8] hover:underline">
                  Full list on /about →
                </a>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed">
                <strong>Peter Millar</strong> blocks automated requests, so we exclude it rather
                than show unverified prices.{" "}
                <a
                  href="https://www.petermillar.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1D4ED8] hover:underline"
                >
                  Visit petermillar.com directly
                </a>{" "}
                (plain link, no affiliate tracking).
              </p>
            </section>
          </div>
        </div>
      </main>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                Filters
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#0F172A]"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
