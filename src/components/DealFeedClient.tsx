"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Search, Shuffle, SlidersHorizontal, X, RotateCcw, AlertTriangle } from "lucide-react";
import { BRANDS } from "@config/brands";
import { OCCASIONS, PRODUCT_CATEGORIES } from "@config/categories";
import type { CatalogFeedResponse } from "@/lib/catalog/repository";
import { formatRelativeTime } from "@/lib/utils";
import { TickerTape } from "./TickerTape";
import { SiteHeader } from "./SiteHeader";
import { DealCard } from "./DealCard";
import { SiteFooter } from "./SiteFooter";

interface DealFeedClientProps {
  initialData: CatalogFeedResponse;
}

type SignalFilter = "all" | "on_sale" | "verified_only" | "lowest_90d" | "real_deal";
type SortOption = "score_desc" | "discount_desc" | "price_asc" | "price_desc" | "newest_drop";

export function DealFeedClient({ initialData }: DealFeedClientProps) {
  const [data, setData] = useState<CatalogFeedResponse>(initialData);
  const [loading, setLoading] = useState(false);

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
  const [shuffleSeed, setShuffleSeed] = useState<number>(initialData.shuffleSeed ?? 1);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const isFirstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const lastFetchedAtRef = useRef<number>(Date.now());

  const fetchFeed = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = Boolean(opts?.silent);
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
    params.set("seed", String(shuffleSeed));
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));

    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/products?${params.toString()}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (res.ok) {
        const json: CatalogFeedResponse = await res.json();
        setData(json);
        lastFetchedAtRef.current = Date.now();
        setNowTick(Date.now());
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error("Failed to fetch deal feed:", err);
      }
    } finally {
      if (!silent) setLoading(false);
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
    shuffleSeed,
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

  // Silently refresh live prices when returning to an open tab (>= 2m idle) or every 10m while visible,
  // and keep the relative "Updated Xm ago" label ticking every 60s.
  useEffect(() => {
    const refreshIfStale = (minAgeMs: number) => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastFetchedAtRef.current >= minAgeMs) {
        void fetchFeed({ silent: true });
      }
    };

    const onVisibilityOrFocus = () => refreshIfStale(2 * 60 * 1000);
    document.addEventListener("visibilitychange", onVisibilityOrFocus);
    window.addEventListener("focus", onVisibilityOrFocus);

    const interval = setInterval(() => {
      setNowTick(Date.now());
      refreshIfStale(10 * 60 * 1000);
    }, 60 * 1000);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityOrFocus);
      window.removeEventListener("focus", onVisibilityOrFocus);
      clearInterval(interval);
    };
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
      {/* Occasion */}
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
                className={`rounded-sm px-2.5 py-1 text-xs border transition-colors ${
                  active
                    ? "bg-[#2563EB] text-white border-[#2563EB]"
                    : "bg-white text-[#334155] border-[#E2E8F0] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                }`}
              >
                {occ}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price & Discount */}
      <div
        className={`grid ${
          data.marketStats.verifiedDealsCount > 0 ? "grid-cols-2" : "grid-cols-1"
        } gap-2.5 pt-5 border-t border-[#E2E8F0]`}
      >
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
            className="w-full rounded-sm border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        {data.marketStats.verifiedDealsCount > 0 && (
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
              className="w-full rounded-sm border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
            >
              <option value="">Any</option>
              <option value="10">10%+ below</option>
              <option value="15">15%+ below</option>
              <option value="25">25%+ below</option>
              <option value="35">35%+ below</option>
            </select>
          </div>
        )}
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
            className="w-full rounded-sm border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="">All Sizes</option>
            {data.facets.availableSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#334155] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setPage(1);
              setInStockOnly(e.target.checked);
            }}
            className="h-3.5 w-3.5 shrink-0 accent-[#1D4ED8]"
          />
          <span>In-stock items only</span>
        </label>
      </div>

      {/* Categories */}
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
                className="flex items-center justify-between gap-2 text-xs text-[#334155] hover:text-[#1D4ED8] cursor-pointer py-0.5"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      toggleItem(selectedCategories, cat.slug, setSelectedCategories)
                    }
                    className="h-3.5 w-3.5 shrink-0 accent-[#1D4ED8]"
                  />
                  <span className="truncate">{cat.shortLabel}</span>
                </span>
                <span className="text-[11px] text-[#94A3B8] tabular-nums shrink-0">{count}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Brands */}
      <div className="pt-5 border-t border-[#E2E8F0]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
          Brands
        </h3>
        <div className="space-y-1.5">
          {[...BRANDS]
            .filter((b) => b.ingestionStatus === "active")
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((brand) => {
              const count = data.facets.brandCounts[brand.slug] ?? 0;
              const checked = selectedBrands.includes(brand.slug);
              return (
                <label
                  key={brand.slug}
                  className="flex items-center justify-between gap-2 text-xs py-0.5 text-[#334155] hover:text-[#1D4ED8] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(selectedBrands, brand.slug, setSelectedBrands)}
                      className="h-3.5 w-3.5 shrink-0 accent-[#1D4ED8]"
                    />
                    <span className="truncate">{brand.name}</span>
                  </span>
                  <span className="text-[11px] text-[#94A3B8] tabular-nums shrink-0">{count}</span>
                </label>
              );
            })}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-sm border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#2563EB] transition-colors"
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
              <span>Preview data enabled.</span>
            </div>
          </div>
        </div>
      )}

      <TickerTape
        items={data.brandStrip}
        selectedBrands={selectedBrands}
        onToggleBrand={(slug) => toggleItem(selectedBrands, slug, setSelectedBrands)}
      />
      <SiteHeader />

      {data.activeSaleEvents.length > 0 && (
        <div
          role="status"
          className="w-full bg-[#2563EB]/10 text-[#1E40AF] border-b border-[#2563EB]/20 py-2"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#2563EB]/15 px-2 py-1 text-[10px] leading-none font-bold uppercase tracking-widest text-[#1D4ED8]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB] animate-pulse -translate-y-[0.5px]" />
                <span>Sale Live</span>
              </span>
              <span className="font-semibold text-[#1E3A8A] leading-none">
                {data.activeSaleEvents.map((e) => e.name).join(" · ")}
              </span>
            </div>
            <span className="text-[#1D4ED8]/80 tabular-nums leading-none">
              {data.marketStats.onSaleCount.toLocaleString()} styles on sale
            </span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        {/* Search, Filter Tabs & Sort */}
        <section className="pb-4 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setPage(1);
                  setQuery(e.target.value);
                }}
                placeholder="Search brand or item (e.g. Vineyard Vines quarter zip, Brooks oxford, Thursday chelsea)..."
                className="h-9 w-full rounded-sm border border-[#CBD5E1] bg-white pl-9 pr-9 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setQuery("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[#94A3B8] hover:text-[#0F172A]"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden h-9 inline-flex items-center gap-1.5 rounded-sm border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#2563EB]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filters
                {activeFilterCount > 0 && (
                  <span className="bg-[#1D4ED8] text-white px-1.5 py-0.5 text-[10px]">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2 flex-1 md:flex-none">
                <label
                  htmlFor="sort-select"
                  className="text-xs text-[#64748B] hidden sm:inline"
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
                  className="h-9 w-full md:w-auto rounded-sm border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="score_desc">Featured Mix</option>
                  <option value="discount_desc">Biggest Discount</option>
                  <option value="newest_drop">Newest Price Drop</option>
                  <option value="price_asc">Price (Low to High)</option>
                  <option value="price_desc">Price (High to Low)</option>
                </select>
                {sort === "score_desc" && !query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setShuffleSeed(Math.floor(Math.random() * 1_000_000) + 1);
                    }}
                    title="Shuffle top officewear picks"
                    className="h-9 inline-flex items-center gap-1.5 rounded-sm border border-[#CBD5E1] bg-white hover:border-[#2563EB] hover:text-[#1D4ED8] px-3 text-xs font-semibold text-[#334155] transition-colors shrink-0"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Shuffle</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {query.trim() && data.searchInterpretation && (
            <div className="text-xs text-[#475569]">
              Showing results for{" "}
              <span className="font-semibold text-[#1D4ED8]">{data.searchInterpretation}</span>
            </div>
          )}

          {/* Compact Filter Tabs + Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Styles", count: data.totalCatalog },
                  { id: "on_sale", label: "On Sale", count: data.marketStats.onSaleCount },
                  ...(data.marketStats.verifiedDealsCount > 0
                    ? [
                        {
                          id: "verified_only" as const,
                          label: "90-Day Deals",
                          count: data.marketStats.verifiedDealsCount,
                        },
                        {
                          id: "lowest_90d" as const,
                          label: "90-Day Lows",
                          count: data.marketStats.lowest90dCount,
                        },
                        {
                          id: "real_deal" as const,
                          label: "15%+ Below Median",
                          count: data.marketStats.realDealCount,
                        },
                      ]
                    : []),
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSignal(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-medium border transition-colors ${
                    signal === tab.id
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-white text-[#334155] border-[#E2E8F0] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      signal === tab.id ? "text-[#DBEAFE]" : "text-[#94A3B8]"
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
                  <strong className="text-[#0F172A]">{data.totalMatched.toLocaleString()}</strong>{" "}
                  styles · Updated {formatRelativeTime(data.marketStats.lastCheckedAt, new Date(nowTick))}
                </span>
              )}
              <select
                aria-label="Items per page"
                value={pageSize}
                onChange={(e) => {
                  setPage(1);
                  setPageSize(Number(e.target.value));
                }}
                className="rounded-sm border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0F172A]"
              >
                <option value={24}>24 / page</option>
                <option value={36}>36 / page</option>
                <option value={48}>48 / page</option>
              </select>
            </div>
          </div>
        </section>

        {/* Main Two-Column Layout: Independently Scrollable Filter Rail (with left padding so checkboxes never clip) */}
        <div className="grid grid-cols-1 lg:grid-cols-[256px_1fr] gap-8 items-start pt-2">
          <aside className="hidden lg:block sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto overscroll-contain filter-scroll lg:border-r lg:border-[#E2E8F0] pl-2 pr-5 pb-6">
            <div className="sticky top-0 z-10 bg-white flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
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
                    ? "90-day deal signals unlock after 21 days of price history."
                    : "No items match those filters."}
                </p>
                <p className="text-sm text-[#64748B] max-w-md mx-auto">
                  {isWaitingFor21dHistory
                    ? `Browse ${data.marketStats.onSaleCount.toLocaleString()} current retailer markdowns under On Sale while history builds.`
                    : "Try adjusting your price cap or clearing selected filters."}
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {isWaitingFor21dHistory && data.marketStats.onSaleCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPage(1);
                        setSignal("on_sale");
                      }}
                      className="rounded-sm bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
                    >
                      View On Sale ({data.marketStats.onSaleCount.toLocaleString()})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#2563EB] hover:bg-[#F8FAFC]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Filters
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-8">
                  {data.items.map((item) => (
                    <DealCard key={item.id} item={item} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-between border-t border-[#E2E8F0] pt-5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-sm border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#2563EB] disabled:opacity-40 hover:border-[#1D4ED8]"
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
                      className="rounded-sm border border-[#CBD5E1] bg-white px-4 py-1.5 text-xs font-semibold text-[#2563EB] disabled:opacity-40 hover:border-[#1D4ED8]"
                    >
                      Next →
                    </button>
                  </div>
                )}
              </>
            )}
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
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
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
