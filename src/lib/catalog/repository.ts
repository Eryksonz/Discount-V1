import { BRANDS, BRAND_BY_SLUG, FEED_PENDING_BRAND_SLUGS, type BrandIngestionStatus } from "@config/brands";
import { getSqlClient, isDatabaseConfigured } from "@/db";
import { generateSeedCatalog, type SeededProductRecord } from "@/db/seed-data";
import type { ActiveBrandPromo, ActiveSaleEvent } from "@/lib/promos";
import { parseSearchQuery } from "@/lib/search/query";
import { computeStyleKey } from "./style-key";

export interface CatalogQueryParams {
  q?: string;
  brands?: string[];
  categories?: string[];
  occasions?: string[];
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  minDiscountVsMedian?: number;
  dealSignal?: "all" | "on_sale" | "price_dropped" | "lowest_90d" | "real_deal" | "verified_only";
  inStockOnly?: boolean;
  sort?: "score_desc" | "discount_desc" | "price_asc" | "price_desc" | "newest_drop";
  page?: number;
  pageSize?: number;
  /** Per-refresh seed for the default Featured Mix discovery shuffle */
  shuffleSeed?: number;
}

export interface ProductFeedItem {
  id: string;
  slug: string;
  brandSlug: string;
  brandName: string;
  brandCode: string;
  brandSwatchHex: string;
  name: string;
  dataSource: "demo" | "crawler";
  category: string | null;
  subcategory: string | null;
  occasions: string[];
  colors: string[];
  sizes: string[];
  matchedRuleId: string | null;
  currentPriceCents: number;
  originalPriceCents: number;
  currency: string;
  productUrl: string;
  imageUrl: string | null;
  inStock: boolean;
  dataNote: string | null;
  lastCheckedAt: string;
  median30dCents: number;
  median90dCents: number;
  low90dCents: number;
  allTimeLowCents: number;
  timesAtOrBelowCurrent: number;
  lastPriceChangeCents: number;
  lastPriceChangeAt: string | null;
  pctBelowMedian: number;
  pctBelowOriginal: number;
  historyDays: number;
  dealLabel: string;
  dealScore: number;
  dealScoreBreakdown: {
    belowMedian: number;
    belowOriginal: number;
    recency: number;
    stock: number;
    total: number;
  };
  dealBlurb: string;
  sparkline: Array<{
    priceCents: number;
    originalPriceCents?: number;
    compareAtGapPct?: number | null;
    inStock?: boolean;
    capturedAt: string;
  }>;
  activePromo?: ActiveBrandPromo | null;
  activeSaleEvent?: ActiveSaleEvent | null;
  /** Number of colorway/variant listings collapsed into this canonical style */
  colorVariantCount?: number;
  /** Sibling colorway variants in the same style group (populated on /p/[slug]) */
  siblingVariants?: Array<{
    id: string;
    slug: string;
    name: string;
    imageUrl: string | null;
    currentPriceCents: number;
    originalPriceCents: number;
    inStock: boolean;
    colors: string[];
  }>;
}

export interface BrandCodeStat {
  slug: string;
  name: string;
  brandCode: string;
  swatchHex: string;
  ingestionStatus: BrandIngestionStatus;
  statusNote?: string;
  activeDeals: number;
  avgBelowMedianPct: number;
  topDealScore: number;
}

export interface CatalogFeedResponse {
  source: "postgres" | "demo-fallback";
  isDemoData: boolean;
  liveCrawledCount: number;
  demoSeededCount: number;
  totalMatched: number;
  totalCatalog: number;
  unclassifiedCount: number;
  page: number;
  pageSize: number;
  shuffleSeed?: number;
  queryDurationMs?: number;
  searchInterpretation?: string | null;
  activeSaleEvents: ActiveSaleEvent[];
  activePromosByBrand: Record<string, ActiveBrandPromo>;
  items: ProductFeedItem[];
  marketStats: {
    onSaleCount: number;
    priceDroppedCount: number;
    verifiedDealsCount: number;
    lowest90dCount: number;
    realDealCount: number;
    medianVerifiedSavingsPct: number;
    brandsTracked: number;
    lastCheckedAt: string;
  };
  brandStrip: BrandCodeStat[];
  facets: {
    brandCounts: Record<string, number>;
    categoryCounts: Record<string, number>;
    availableSizes: string[];
  };
}

let cachedFallbackCatalog: SeededProductRecord[] | null = null;

export function isDemoModeEnabled(): boolean {
  return process.env.DEMO_MODE === "true";
}

function assertDemoFallbackAllowed(reason: string): void {
  if (!isDemoModeEnabled()) {
    throw new Error(
      `[Office Rack] ${reason}. Refusing silent fallback to demo data. Configure DATABASE_URL for PostgreSQL or explicitly set DEMO_MODE=true for local demo previews.`
    );
  }
}

function getFallbackCatalog(): SeededProductRecord[] {
  if (!cachedFallbackCatalog) {
    cachedFallbackCatalog = generateSeedCatalog();
  }
  return cachedFallbackCatalog;
}

function trigrams(text: string): Set<string> {
  const padded = `  ${text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()}  `;
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a: string, b: string): number {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let intersection = 0;
  for (const gram of ta) {
    if (tb.has(gram)) intersection += 1;
  }
  return intersection / (ta.size + tb.size - intersection);
}

function matchesSearchFallback(item: SeededProductRecord, query: string): boolean {
  const parsed = parseSearchQuery(query);
  if (!parsed.raw) return true;
  if (
    parsed.matchedBrandSlugs.length > 0 &&
    !parsed.matchedBrandSlugs.includes(item.brandSlug)
  ) {
    return false;
  }
  const normCorpus = `${item.name} ${item.brandName} ${item.brandCode} ${item.subcategory ?? ""} ${item.category ?? ""} ${item.colors.join(" ")}`
    .toLowerCase()
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ");
  const words = normCorpus.split(/\s+/);

  return parsed.termGroups.every((group) => {
    if (group.categorySlugs.length > 0 && item.category && group.categorySlugs.includes(item.category)) {
      return true;
    }
    if (group.patterns.some((pat) => normCorpus.includes(pat))) {
      return true;
    }
    if (group.fuzzyToken) {
      return (
        words.some((w) => trigramSimilarity(group.fuzzyToken!, w) >= 0.34) ||
        trigramSimilarity(group.fuzzyToken, item.name) >= 0.24
      );
    }
    return false;
  });
}

function toFeedItem(item: SeededProductRecord): ProductFeedItem {
  return {
    id: item.id,
    slug: item.slug,
    brandSlug: item.brandSlug,
    brandName: item.brandName,
    brandCode: item.brandCode,
    brandSwatchHex: item.brandSwatchHex,
    name: item.name,
    dataSource: item.dataSource,
    category: item.category,
    subcategory: item.subcategory,
    occasions: item.occasions,
    colors: item.colors,
    sizes: item.sizes,
    matchedRuleId: item.matchedRuleId,
    currentPriceCents: item.currentPriceCents,
    originalPriceCents: item.originalPriceCents,
    currency: item.currency,
    productUrl: item.productUrl,
    imageUrl: item.imageUrl,
    inStock: item.inStock,
    dataNote: item.dataNote,
    lastCheckedAt: item.lastCheckedAt.toISOString(),
    median30dCents: item.median30dCents,
    median90dCents: item.median90dCents,
    low90dCents: item.low90dCents,
    allTimeLowCents: item.allTimeLowCents,
    timesAtOrBelowCurrent: item.timesAtOrBelowCurrent,
    lastPriceChangeCents: item.lastPriceChangeCents,
    lastPriceChangeAt: item.lastPriceChangeAt ? item.lastPriceChangeAt.toISOString() : null,
    pctBelowMedian: item.pctBelowMedian,
    pctBelowOriginal: item.pctBelowOriginal,
    historyDays: item.historyDays,
    dealLabel: item.dealLabel,
    dealScore: item.dealScore,
    dealScoreBreakdown: item.dealScoreBreakdown,
    dealBlurb: item.dealBlurb,
    sparkline: item.snapshots.map((s) => ({
      priceCents: s.priceCents,
      originalPriceCents: s.originalPriceCents,
      inStock: s.inStock,
      capturedAt: s.capturedAt.toISOString(),
    })),
  };
}

function mapPgProductRow(
  row: Record<string, unknown>,
  snapMap: Map<string, ProductFeedItem["sparkline"]>,
  promosByBrand: Record<string, ActiveBrandPromo>,
  saleEvents: ActiveSaleEvent[]
): ProductFeedItem {
  const brandSlug = String(row.brand_slug);
  const brand = BRAND_BY_SLUG[brandSlug];
  const matchingSale =
    saleEvents.find((e) => e.brandSlug === brandSlug) ??
    saleEvents.find((e) => e.brandSlug === null) ??
    null;

  return {
    id: String(row.id),
    slug: String(row.slug),
    brandSlug,
    brandName: brand?.name ?? brandSlug,
    brandCode: brand?.code ?? brandSlug.slice(0, 4).toUpperCase(),
    brandSwatchHex: brand?.swatchHex ?? "#1B365D",
    name: String(row.name),
    dataSource: row.data_source === "demo" ? "demo" : "crawler",
    category: row.category ? String(row.category) : null,
    subcategory: row.subcategory ? String(row.subcategory) : null,
    occasions: Array.isArray(row.occasions) ? (row.occasions as string[]) : [],
    colors: Array.isArray(row.colors) ? (row.colors as string[]) : [],
    sizes: Array.isArray(row.sizes) ? (row.sizes as string[]) : [],
    matchedRuleId: row.matched_rule_id ? String(row.matched_rule_id) : null,
    currentPriceCents: Number(row.current_price_cents),
    originalPriceCents: Number(row.original_price_cents),
    currency: String(row.currency ?? "USD"),
    productUrl: String(row.product_url),
    imageUrl: row.image_url ? String(row.image_url) : null,
    inStock: Boolean(row.in_stock),
    dataNote: row.data_note ? String(row.data_note) : null,
    lastCheckedAt: new Date(String(row.last_checked_at)).toISOString(),
    median30dCents: Number(row.median_30d_cents),
    median90dCents: Number(row.median_90d_cents),
    low90dCents: Number(row.low_90d_cents),
    allTimeLowCents: Number(row.all_time_low_cents),
    timesAtOrBelowCurrent: Number(row.times_at_or_below_current),
    lastPriceChangeCents: Number(row.last_price_change_cents),
    lastPriceChangeAt: row.last_price_change_at
      ? new Date(String(row.last_price_change_at)).toISOString()
      : null,
    pctBelowMedian: Number(row.pct_below_median),
    pctBelowOriginal: Number(row.pct_below_original),
    historyDays: Number(row.history_days),
    dealLabel: String(row.deal_label),
    dealScore: Number(row.deal_score),
    dealScoreBreakdown: row.deal_score_breakdown as ProductFeedItem["dealScoreBreakdown"],
    dealBlurb: String(row.deal_blurb ?? ""),
    sparkline: snapMap.get(String(row.id)) ?? [],
    activePromo: promosByBrand[brandSlug] ?? null,
    activeSaleEvent: matchingSale,
    colorVariantCount:
      row.color_variant_count !== undefined && row.color_variant_count !== null
        ? Number(row.color_variant_count)
        : 1,
  };
}

/**
 * Loads the deal feed using indexed SQL filtering, Postgres FTS + pg_trgm search, and SQL LIMIT/OFFSET pagination.
 * Fetches snapshots ONLY for the current page's product IDs (typically 24-48 rows).
 */
export async function queryCatalogFeed(
  params: CatalogQueryParams = {}
): Promise<CatalogFeedResponse> {
  const t0 = Date.now();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, params.pageSize ?? 24));
  const offset = (page - 1) * pageSize;

  if (!isDatabaseConfigured()) {
    assertDemoFallbackAllowed("DATABASE_URL is not configured");
  }

  const sql = getSqlClient();
  if (sql) {
    try {
      const q = params.q?.trim() ?? "";
      const parsedQuery = q ? parseSearchQuery(q) : null;
      const feedPendingList = Array.from(FEED_PENDING_BRAND_SLUGS);
      const whereClauses: string[] = [`p.classification_status IN ('classified', 'manual')`];
      const bindValues: unknown[] = [];

      const pushParam = (val: unknown): string => {
        bindValues.push(val);
        return `$${bindValues.length}`;
      };

      if (feedPendingList.length > 0) {
        const pendingRef = pushParam(feedPendingList);
        whereClauses.push(`NOT (p.brand_slug = ANY(${pendingRef}::text[]))`);
      }

      const normTitleExpr = `regexp_replace(lower(p.name), '[-_]+', ' ', 'g')`;
      const normCorpusExpr = `regexp_replace(lower(p.name || ' ' || COALESCE(p.subcategory, '') || ' ' || COALESCE(p.category, '') || ' ' || COALESCE(p.raw_breadcrumb, '') || ' ' || COALESCE(p.colors::text, '')), '[-_]+', ' ', 'g')`;

      const rankParts: string[] = [];
      if (parsedQuery && parsedQuery.raw) {
        if (parsedQuery.matchedBrandSlugs.length > 0) {
          const brandRef = pushParam(parsedQuery.matchedBrandSlugs);
          whereClauses.push(`p.brand_slug = ANY(${brandRef}::text[])`);
          rankParts.push("3.0");
        }

        for (const group of parsedQuery.termGroups) {
          const groupOr: string[] = [];
          const titleBoostOr: string[] = [];

          for (const pat of group.patterns) {
            const patLike = pushParam(`%${pat}%`);
            groupOr.push(`${normCorpusExpr} LIKE ${patLike}`);
            titleBoostOr.push(`${normTitleExpr} LIKE ${patLike}`);
          }

          if (group.categorySlugs.length > 0) {
            const catRef = pushParam(group.categorySlugs);
            groupOr.push(`p.category = ANY(${catRef}::text[])`);
            rankParts.push(`CASE WHEN p.category = ANY(${catRef}::text[]) THEN 2.0 ELSE 0 END`);
          }

          if (group.fuzzyToken) {
            const tokRef = pushParam(group.fuzzyToken);
            groupOr.push(`word_similarity(${tokRef}, ${normTitleExpr}) >= 0.55`);
            rankParts.push(`(word_similarity(${tokRef}, ${normTitleExpr}) * 2.5)`);
          }

          if (titleBoostOr.length > 0) {
            rankParts.push(`CASE WHEN (${titleBoostOr.join(" OR ")}) THEN 5.0 ELSE 0 END`);
          }

          if (groupOr.length > 0) {
            whereClauses.push(`(${groupOr.join(" OR ")})`);
          }
        }
      }
      const searchRankExpr = rankParts.length > 0 ? `(${rankParts.join(" + ")})` : "0";

      if (params.brands && params.brands.length > 0) {
        const pRef = pushParam(params.brands);
        whereClauses.push(`p.brand_slug = ANY(${pRef}::text[])`);
      }

      if (params.categories && params.categories.length > 0) {
        const pRef = pushParam(params.categories);
        whereClauses.push(`p.category = ANY(${pRef}::text[])`);
      }

      if (params.occasions && params.occasions.length > 0) {
        const pRef = pushParam(params.occasions);
        whereClauses.push(`p.occasions ?| ${pRef}::text[]`);
      }

      if (params.size?.trim()) {
        const pRef = pushParam(params.size.trim().toUpperCase());
        whereClauses.push(`p.sizes ? ${pRef}`);
      }

      if (typeof params.minPrice === "number" && Number.isFinite(params.minPrice)) {
        const pRef = pushParam(Math.round(params.minPrice * 100));
        whereClauses.push(`p.current_price_cents >= ${pRef}`);
      }

      if (typeof params.maxPrice === "number" && Number.isFinite(params.maxPrice)) {
        const pRef = pushParam(Math.round(params.maxPrice * 100));
        whereClauses.push(`p.current_price_cents <= ${pRef}`);
      }

      if (typeof params.minDiscountVsMedian === "number" && params.minDiscountVsMedian > 0) {
        const pRef = pushParam(params.minDiscountVsMedian);
        whereClauses.push(`p.pct_below_median >= ${pRef}`);
      }

      if (params.dealSignal === "on_sale") {
        whereClauses.push(`p.original_price_cents > p.current_price_cents`);
      } else if (params.dealSignal === "price_dropped") {
        whereClauses.push(`p.last_price_change_cents < 0`);
      } else if (params.dealSignal === "lowest_90d") {
        whereClauses.push(`p.deal_label = 'Lowest in 90 days'`);
      } else if (params.dealSignal === "real_deal") {
        whereClauses.push(`p.deal_label = 'Real deal'`);
      } else if (params.dealSignal === "verified_only") {
        whereClauses.push(`p.deal_label IN ('Lowest in 90 days', 'Real deal')`);
      }

      if (params.inStockOnly) {
        whereClauses.push(`p.in_stock = TRUE`);
      }

      const whereSql = whereClauses.join(" AND ");

      const useFeaturedShuffle =
        !q &&
        (!params.sort || params.sort === "score_desc") &&
        typeof params.shuffleSeed === "number" &&
        Number.isFinite(params.shuffleSeed);

      let discoveryBaseExpr = "0::double precision";
      if (useFeaturedShuffle) {
        const safeSeed = Math.abs(Math.trunc(params.shuffleSeed!)) % 1_000_000_000;
        // Research-backed young-professional officewear priority + real markdown/drop signals + seeded jitter
        discoveryBaseExpr = `(
          (p.deal_score * 0.45)
          + CASE
              WHEN p.category IN ('quarter-zips-pullovers', 'dress-shirts-ocbds', 'chinos-dress-pants', 'performance-trousers') THEN 22.0
              WHEN p.category = 'shoes-belts' AND p.subcategory IN ('Penny Loafer', 'Oxford Dress Shoe', 'Derby / Monk Strap') THEN 22.0
              WHEN p.category IN ('polos', 'blazers-sport-coats', 'suits') THEN 15.0
              ELSE 4.0
            END
          + CASE WHEN p.original_price_cents > p.current_price_cents THEN 16.0 ELSE 0.0 END
          + CASE WHEN p.pct_below_original >= 25 OR p.pct_below_median >= 15 THEN 8.0 ELSE 0.0 END
          + CASE WHEN p.last_price_change_cents < 0 AND p.last_price_change_at >= NOW() - INTERVAL '7 days' THEN 14.0 ELSE 0.0 END
          + CASE WHEN p.image_url IS NOT NULL AND p.image_url <> '' THEN 6.0 ELSE 0.0 END
          + CASE WHEN jsonb_typeof(p.sizes) = 'array' AND jsonb_array_length(p.sizes) >= 3 THEN 4.0 ELSE 0.0 END
          + (((hashtext(p.id || ':${safeSeed}')::bigint & 2147483647)::double precision / 2147483647.0) * 26.0)
        )`;
      }

      let orderBySql = `p.deal_score DESC, p.pct_below_median DESC, p.id ASC`;
      switch (params.sort) {
        case "discount_desc":
          orderBySql = `p.pct_below_median DESC, p.pct_below_original DESC, p.deal_score DESC, p.id ASC`;
          break;
        case "price_asc":
          orderBySql = `p.current_price_cents ASC, p.deal_score DESC, p.id ASC`;
          break;
        case "price_desc":
          orderBySql = `p.current_price_cents DESC, p.deal_score DESC, p.id ASC`;
          break;
        case "newest_drop":
          orderBySql = `CASE WHEN p.last_price_change_cents < 0 THEN p.last_price_change_at ELSE NULL END DESC NULLS LAST, p.deal_score DESC`;
          break;
        case "score_desc":
        default:
          orderBySql = q
            ? `p._search_rank DESC, p.deal_score DESC, p.pct_below_median DESC, p.pct_below_original DESC`
            : useFeaturedShuffle
              ? `(p._discovery_base - ((p._brand_rank - 1) * 14.0)) DESC, p.deal_score DESC, p.id ASC`
              : `p.deal_score DESC, p.pct_below_median DESC, p.pct_below_original DESC, p.id ASC`;
          break;
      }

      const limitRef = `$${bindValues.length + 1}`;
      const offsetRef = `$${bindValues.length + 2}`;

      // Run deduplicated paginated page query, deduplicated total count, market aggregates, active promos, and active sale events in parallel
      const [
        pageRows,
        countRows,
        summaryRows,
        brandAggRows,
        categoryAggRows,
        sizeRows,
        promoRows,
        saleEventRows,
      ] = await Promise.all([
        sql.unsafe(
          `WITH matched AS (
             SELECT
               p.*,
               COALESCE(NULLIF(p.style_key, ''), lower(trim(p.name))) AS _style_key,
               (${searchRankExpr})::double precision AS _search_rank,
               (${discoveryBaseExpr})::double precision AS _discovery_base
             FROM products p
             WHERE ${whereSql}
           ),
           deduped AS (
             SELECT
               m.*,
               COUNT(*) OVER (PARTITION BY m.brand_slug, m._style_key)::int AS color_variant_count,
               ROW_NUMBER() OVER (
                 PARTITION BY m.brand_slug, m._style_key
                 ORDER BY
                   m._search_rank DESC,
                   m.in_stock DESC,
                   (m.original_price_cents > m.current_price_cents) DESC,
                   m.deal_score DESC,
                   m.pct_below_median DESC,
                   m.pct_below_original DESC,
                   (m.image_url IS NOT NULL) DESC,
                   m.id ASC
               ) AS _style_rn
             FROM matched m
           ),
           ranked AS (
             SELECT
               d.*,
               ROW_NUMBER() OVER (
                 PARTITION BY d.brand_slug
                 ORDER BY d._discovery_base DESC, d.deal_score DESC, d.id ASC
               ) AS _brand_rank
             FROM deduped d
             WHERE d._style_rn = 1
           )
           SELECT p.*
           FROM ranked p
           ORDER BY ${orderBySql}
           LIMIT ${limitRef} OFFSET ${offsetRef}`,
          [...bindValues, pageSize, offset] as never[]
        ),
        sql.unsafe(
          `SELECT count(DISTINCT (p.brand_slug, COALESCE(NULLIF(p.style_key, ''), lower(trim(p.name)))))::int AS total
           FROM products p
           WHERE ${whereSql}`,
          bindValues as never[]
        ),
        sql`
          WITH deduped AS (
            SELECT DISTINCT ON (brand_slug, COALESCE(NULLIF(style_key, ''), lower(trim(name))))
              classification_status,
              data_source,
              original_price_cents,
              current_price_cents,
              last_price_change_cents,
              deal_label,
              pct_below_median,
              last_checked_at
            FROM products
            WHERE classification_status IN ('classified', 'manual')
            ORDER BY
              brand_slug,
              COALESCE(NULLIF(style_key, ''), lower(trim(name))),
              in_stock DESC,
              (original_price_cents > current_price_cents) DESC,
              deal_score DESC,
              pct_below_median DESC,
              pct_below_original DESC,
              (image_url IS NOT NULL) DESC,
              id ASC
          )
          SELECT
            count(*)::int AS total_catalog,
            (SELECT count(*)::int FROM products WHERE classification_status = 'unclassified') AS unclassified_count,
            count(*) FILTER (WHERE data_source = 'crawler')::int AS live_count,
            count(*) FILTER (WHERE data_source = 'demo')::int AS demo_count,
            count(*) FILTER (WHERE original_price_cents > current_price_cents)::int AS on_sale_count,
            count(*) FILTER (WHERE last_price_change_cents < 0)::int AS price_dropped_count,
            count(*) FILTER (WHERE deal_label IN ('Lowest in 90 days', 'Real deal'))::int AS verified_deals,
            count(*) FILTER (WHERE deal_label = 'Lowest in 90 days')::int AS lowest_90d,
            count(*) FILTER (WHERE deal_label = 'Real deal')::int AS real_deal_count,
            COALESCE(
              ROUND(
                percentile_cont(0.5) WITHIN GROUP (ORDER BY pct_below_median)
                FILTER (WHERE deal_label IN ('Lowest in 90 days', 'Real deal') AND pct_below_median > 0)
              ),
              0
            )::int AS med_savings,
            MAX(last_checked_at) AS last_checked_at
          FROM deduped
        `,
        sql`
          WITH deduped AS (
            SELECT DISTINCT ON (brand_slug, COALESCE(NULLIF(style_key, ''), lower(trim(name))))
              brand_slug,
              deal_label,
              pct_below_median,
              deal_score
            FROM products
            WHERE classification_status IN ('classified', 'manual')
            ORDER BY
              brand_slug,
              COALESCE(NULLIF(style_key, ''), lower(trim(name))),
              in_stock DESC,
              (original_price_cents > current_price_cents) DESC,
              deal_score DESC,
              pct_below_median DESC,
              pct_below_original DESC,
              (image_url IS NOT NULL) DESC,
              id ASC
          )
          SELECT
            brand_slug,
            count(*)::int AS total_count,
            count(*) FILTER (WHERE deal_label IN ('Lowest in 90 days', 'Real deal'))::int AS active_deals,
            COALESCE(
              ROUND(AVG(pct_below_median) FILTER (WHERE deal_label IN ('Lowest in 90 days', 'Real deal') AND pct_below_median > 0)),
              0
            )::int AS avg_below_median,
            COALESCE(MAX(deal_score), 0)::int AS top_score
          FROM deduped
          GROUP BY brand_slug
        `,
        sql`
          WITH deduped AS (
            SELECT DISTINCT ON (brand_slug, COALESCE(NULLIF(style_key, ''), lower(trim(name))))
              category
            FROM products
            WHERE classification_status IN ('classified', 'manual') AND category IS NOT NULL
            ORDER BY
              brand_slug,
              COALESCE(NULLIF(style_key, ''), lower(trim(name))),
              in_stock DESC,
              (original_price_cents > current_price_cents) DESC,
              deal_score DESC,
              pct_below_median DESC,
              pct_below_original DESC,
              (image_url IS NOT NULL) DESC,
              id ASC
          )
          SELECT category, count(*)::int AS cnt
          FROM deduped
          GROUP BY category
        `,
        sql`
          SELECT DISTINCT s.val AS size
          FROM products p, LATERAL jsonb_array_elements_text(
            CASE WHEN jsonb_typeof(p.sizes) = 'array' THEN p.sizes ELSE '[]'::jsonb END
          ) AS s(val)
          WHERE p.classification_status IN ('classified', 'manual')
          ORDER BY s.val
          LIMIT 80
        `,
        sql`
          SELECT id, brand_slug, description, code, percent_off, amount_off_cents, min_spend_cents, applies_to, has_exclusions, starts_at, ends_at, source_url
          FROM brand_promos
          WHERE active = TRUE AND starts_at <= NOW() AND ends_at >= NOW()
          ORDER BY verified_at DESC
        `,
        sql`
          SELECT id, slug, name, brand_slug, starts_at, ends_at, typical_discount_note
          FROM sale_events
          WHERE starts_at <= NOW() AND ends_at >= NOW()
          ORDER BY starts_at DESC
        `,
      ]);

      // Fetch snapshots ONLY for the current page's product IDs (24-48 IDs instead of all 6,589!)
      const pageProductIds = pageRows.map((r) => String(r.id));
      const snapMap = new Map<string, ProductFeedItem["sparkline"]>();
      if (pageProductIds.length > 0) {
        const pageSnapshots = await sql`
          SELECT product_id, price_cents, original_price_cents, compare_at_gap_pct, in_stock, captured_at
          FROM price_snapshots
          WHERE product_id = ANY(${pageProductIds}::text[])
          ORDER BY captured_at ASC
        `;
        for (const s of pageSnapshots) {
          const pid = String(s.product_id);
          const list = snapMap.get(pid) ?? [];
          list.push({
            priceCents: Number(s.price_cents),
            originalPriceCents: Number(s.original_price_cents),
            compareAtGapPct:
              s.compare_at_gap_pct !== null && s.compare_at_gap_pct !== undefined
                ? Number(s.compare_at_gap_pct)
                : null,
            inStock: Boolean(s.in_stock),
            capturedAt: new Date(String(s.captured_at)).toISOString(),
          });
          snapMap.set(pid, list);
        }
      }

      const activePromosByBrand: Record<string, ActiveBrandPromo> = {};
      for (const pr of promoRows) {
        const bSlug = String(pr.brand_slug);
        if (!activePromosByBrand[bSlug]) {
          activePromosByBrand[bSlug] = {
            id: Number(pr.id),
            brandSlug: bSlug,
            description: String(pr.description),
            code: pr.code ? String(pr.code) : null,
            percentOff: pr.percent_off !== null ? Number(pr.percent_off) : null,
            amountOffCents: pr.amount_off_cents !== null ? Number(pr.amount_off_cents) : null,
            minSpendCents: pr.min_spend_cents !== null ? Number(pr.min_spend_cents) : null,
            appliesTo: String(pr.applies_to ?? "Sitewide"),
            hasExclusions: Boolean(pr.has_exclusions),
            startsAt: new Date(String(pr.starts_at)).toISOString(),
            endsAt: new Date(String(pr.ends_at)).toISOString(),
            sourceUrl: pr.source_url ? String(pr.source_url) : null,
          };
        }
      }

      const activeSaleEvents: ActiveSaleEvent[] = saleEventRows.map((ev) => ({
        id: Number(ev.id),
        slug: String(ev.slug),
        name: String(ev.name),
        brandSlug: ev.brand_slug ? String(ev.brand_slug) : null,
        startsAt: new Date(String(ev.starts_at)).toISOString(),
        endsAt: new Date(String(ev.ends_at)).toISOString(),
        typicalDiscountNote: String(ev.typical_discount_note ?? ""),
      }));

      const items = pageRows.map((row) =>
        mapPgProductRow(row, snapMap, activePromosByBrand, activeSaleEvents)
      );

      const summary = summaryRows[0];
      const brandAggMap = new Map(
        brandAggRows.map((r) => [String(r.brand_slug), r])
      );
      const brandCounts: Record<string, number> = {};
      const brandStrip: BrandCodeStat[] = BRANDS.map((brand) => {
        const isPending = brand.ingestionStatus === "feed_pending";
        const agg = isPending ? undefined : brandAggMap.get(brand.slug);
        brandCounts[brand.slug] = Number(agg?.total_count ?? 0);
        return {
          slug: brand.slug,
          name: brand.name,
          brandCode: brand.code,
          swatchHex: brand.swatchHex,
          ingestionStatus: brand.ingestionStatus,
          statusNote: brand.statusNote,
          activeDeals: Number(agg?.active_deals ?? 0),
          avgBelowMedianPct: Number(agg?.avg_below_median ?? 0),
          topDealScore: Number(agg?.top_score ?? 0),
        };
      });

      const categoryCounts: Record<string, number> = {};
      for (const c of categoryAggRows) {
        categoryCounts[String(c.category)] = Number(c.cnt);
      }

      const demoCount = Number(summary?.demo_count ?? 0);
      const liveCount = Number(summary?.live_count ?? 0);

      return {
        source: "postgres",
        isDemoData: demoCount > 0,
        liveCrawledCount: liveCount,
        demoSeededCount: demoCount,
        totalMatched: Number(countRows[0]?.total ?? 0),
        totalCatalog: Number(summary?.total_catalog ?? 0),
        unclassifiedCount: Number(summary?.unclassified_count ?? 0),
        page,
        pageSize,
        shuffleSeed: params.shuffleSeed,
        queryDurationMs: Date.now() - t0,
        searchInterpretation: parsedQuery?.interpretation ?? null,
        activeSaleEvents,
        activePromosByBrand,
        items,
        marketStats: {
          onSaleCount: Number(summary?.on_sale_count ?? 0),
          priceDroppedCount: Number(summary?.price_dropped_count ?? 0),
          verifiedDealsCount: Number(summary?.verified_deals ?? 0),
          lowest90dCount: Number(summary?.lowest_90d ?? 0),
          realDealCount: Number(summary?.real_deal_count ?? 0),
          medianVerifiedSavingsPct: Number(summary?.med_savings ?? 0),
          brandsTracked: BRANDS.length,
          lastCheckedAt: summary?.last_checked_at
            ? new Date(String(summary.last_checked_at)).toISOString()
            : new Date().toISOString(),
        },
        brandStrip,
        facets: {
          brandCounts,
          categoryCounts,
          availableSizes: sizeRows.map((r) => String(r.size)),
        },
      };
    } catch (err) {
      if (process.env.NODE_ENV === "production" || !isDemoModeEnabled()) {
        throw new Error(`[Office Rack] PostgreSQL query failed: ${(err as Error).message}`);
      }
    }
  }

  // Fallback path (strictly gated behind DEMO_MODE=true)
  assertDemoFallbackAllowed("PostgreSQL unavailable");
  const allRaw = getFallbackCatalog();
  const classified = allRaw
    .filter(
      (i) =>
        i.classificationStatus === "classified" &&
        !FEED_PENDING_BRAND_SLUGS.has(i.brandSlug)
    )
    .map(toFeedItem);
  const unclassifiedCount = allRaw.filter((i) => i.classificationStatus === "unclassified").length;

  const parsedFallbackQuery = params.q?.trim() ? parseSearchQuery(params.q) : null;
  let filtered = classified;
  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    const byId = new Map(allRaw.map((r) => [r.id, r]));
    filtered = filtered.filter((item) => {
      const rec = byId.get(item.id);
      return rec ? matchesSearchFallback(rec, q) : item.name.toLowerCase().includes(q);
    });
  }
  if (params.brands?.length) {
    const set = new Set(params.brands);
    filtered = filtered.filter((i) => set.has(i.brandSlug));
  }
  if (params.categories?.length) {
    const set = new Set(params.categories);
    filtered = filtered.filter((i) => i.category && set.has(i.category));
  }
  if (params.occasions?.length) {
    const set = new Set(params.occasions);
    filtered = filtered.filter((i) => i.occasions.some((o) => set.has(o)));
  }
  if (params.size?.trim()) {
    const target = params.size.trim().toUpperCase();
    filtered = filtered.filter((i) => i.sizes.some((s) => s.toUpperCase() === target));
  }
  if (typeof params.minPrice === "number") {
    filtered = filtered.filter((i) => i.currentPriceCents >= params.minPrice! * 100);
  }
  if (typeof params.maxPrice === "number") {
    filtered = filtered.filter((i) => i.currentPriceCents <= params.maxPrice! * 100);
  }
  if (typeof params.minDiscountVsMedian === "number" && params.minDiscountVsMedian > 0) {
    filtered = filtered.filter((i) => i.pctBelowMedian >= params.minDiscountVsMedian!);
  }
  if (params.dealSignal === "on_sale") {
    filtered = filtered.filter((i) => i.originalPriceCents > i.currentPriceCents);
  } else if (params.dealSignal === "price_dropped") {
    filtered = filtered.filter((i) => i.lastPriceChangeCents < 0);
  } else if (params.dealSignal === "lowest_90d") {
    filtered = filtered.filter((i) => i.dealLabel === "Lowest in 90 days");
  } else if (params.dealSignal === "real_deal") {
    filtered = filtered.filter((i) => i.dealLabel === "Real deal");
  } else if (params.dealSignal === "verified_only") {
    filtered = filtered.filter(
      (i) => i.dealLabel === "Lowest in 90 days" || i.dealLabel === "Real deal"
    );
  }
  if (params.inStockOnly) {
    filtered = filtered.filter((i) => i.inStock);
  }

  filtered = [...filtered].sort((a, b) => {
    switch (params.sort) {
      case "discount_desc":
        return b.pctBelowMedian - a.pctBelowMedian || b.dealScore - a.dealScore;
      case "price_asc":
        return a.currentPriceCents - b.currentPriceCents;
      case "price_desc":
        return b.currentPriceCents - a.currentPriceCents;
      case "newest_drop": {
        const at = a.lastPriceChangeCents < 0 && a.lastPriceChangeAt ? new Date(a.lastPriceChangeAt).getTime() : 0;
        const bt = b.lastPriceChangeCents < 0 && b.lastPriceChangeAt ? new Date(b.lastPriceChangeAt).getTime() : 0;
        return bt - at || b.dealScore - a.dealScore;
      }
      default:
        return b.dealScore - a.dealScore || b.pctBelowMedian - a.pctBelowMedian;
    }
  });

  // Deduplicate demo-fallback results by canonical style key (keep highest-ranked variant)
  const dedupedFiltered: ProductFeedItem[] = [];
  const styleCounts = new Map<string, number>();
  for (const item of filtered) {
    const key = `${item.brandSlug}::${computeStyleKey(item.name)}`;
    styleCounts.set(key, (styleCounts.get(key) ?? 0) + 1);
  }
  const seenStyles = new Set<string>();
  for (const item of filtered) {
    const key = `${item.brandSlug}::${computeStyleKey(item.name)}`;
    if (seenStyles.has(key)) continue;
    seenStyles.add(key);
    dedupedFiltered.push({ ...item, colorVariantCount: styleCounts.get(key) ?? 1 });
  }
  filtered = dedupedFiltered;

  const onSale = classified.filter((i) => i.originalPriceCents > i.currentPriceCents);
  const priceDropped = classified.filter((i) => i.lastPriceChangeCents < 0);
  const verified = classified.filter(
    (i) => i.dealLabel === "Lowest in 90 days" || i.dealLabel === "Real deal"
  );
  const lowest90d = classified.filter((i) => i.dealLabel === "Lowest in 90 days");
  const realDeals = classified.filter((i) => i.dealLabel === "Real deal");
  const brandCounts: Record<string, number> = {};
  const categoryCounts: Record<string, number> = {};
  const sizeSet = new Set<string>();
  for (const item of classified) {
    brandCounts[item.brandSlug] = (brandCounts[item.brandSlug] ?? 0) + 1;
    if (item.category) categoryCounts[item.category] = (categoryCounts[item.category] ?? 0) + 1;
    for (const s of item.sizes) sizeSet.add(s);
  }

  return {
    source: "demo-fallback",
    isDemoData: true,
    liveCrawledCount: 0,
    demoSeededCount: classified.length,
    totalMatched: filtered.length,
    totalCatalog: classified.length,
    unclassifiedCount,
    page,
    pageSize,
    queryDurationMs: Date.now() - t0,
    searchInterpretation: parsedFallbackQuery?.interpretation ?? null,
    activeSaleEvents: [],
    activePromosByBrand: {},
    items: filtered.slice(offset, offset + pageSize),
    marketStats: {
      onSaleCount: onSale.length,
      priceDroppedCount: priceDropped.length,
      verifiedDealsCount: verified.length,
      lowest90dCount: lowest90d.length,
      realDealCount: realDeals.length,
      medianVerifiedSavingsPct: 24,
      brandsTracked: BRANDS.length,
      lastCheckedAt: new Date().toISOString(),
    },
    brandStrip: BRANDS.map((brand) => ({
      slug: brand.slug,
      name: brand.name,
      brandCode: brand.code,
      swatchHex: brand.swatchHex,
      ingestionStatus: brand.ingestionStatus,
      statusNote: brand.statusNote,
      activeDeals:
        brand.ingestionStatus === "feed_pending"
          ? 0
          : verified.filter((v) => v.brandSlug === brand.slug).length,
      avgBelowMedianPct: 0,
      topDealScore: 0,
    })),
    facets: {
      brandCounts,
      categoryCounts,
      availableSizes: Array.from(sizeSet).sort(),
    },
  };
}

export async function getProductDetailBySlug(slug: string): Promise<ProductFeedItem | null> {
  const sql = getSqlClient();
  if (sql) {
    const rows = await sql`SELECT * FROM products WHERE slug = ${slug} LIMIT 1`;
    if (!rows[0]) return null;
    const row = rows[0];
    if (FEED_PENDING_BRAND_SLUGS.has(String(row.brand_slug))) return null;
    const effectiveStyleKey =
      (row.style_key ? String(row.style_key) : null) || computeStyleKey(String(row.name));
    const [snaps, promos, events, variantRows] = await Promise.all([
      sql`
        SELECT product_id, price_cents, original_price_cents, compare_at_gap_pct, in_stock, captured_at
        FROM price_snapshots
        WHERE product_id = ${String(row.id)}
        ORDER BY captured_at ASC
      `,
      sql`
        SELECT id, brand_slug, description, code, percent_off, amount_off_cents, min_spend_cents, applies_to, has_exclusions, starts_at, ends_at, source_url
        FROM brand_promos
        WHERE brand_slug = ${String(row.brand_slug)} AND active = TRUE AND starts_at <= NOW() AND ends_at >= NOW()
        ORDER BY verified_at DESC
        LIMIT 1
      `,
      sql`
        SELECT id, slug, name, brand_slug, starts_at, ends_at, typical_discount_note
        FROM sale_events
        WHERE (brand_slug IS NULL OR brand_slug = ${String(row.brand_slug)})
          AND starts_at <= NOW() AND ends_at >= NOW()
        ORDER BY starts_at DESC
      `,
      sql`
        SELECT id, slug, name, image_url, current_price_cents, original_price_cents, in_stock, colors
        FROM products
        WHERE brand_slug = ${String(row.brand_slug)}
          AND COALESCE(NULLIF(style_key, ''), lower(trim(name))) = ${effectiveStyleKey}
          AND id <> ${String(row.id)}
          AND classification_status IN ('classified', 'manual')
        ORDER BY in_stock DESC, current_price_cents ASC, id ASC
        LIMIT 24
      `,
    ]);

    const snapMap = new Map<string, ProductFeedItem["sparkline"]>();
    snapMap.set(
      String(row.id),
      snaps.map((s) => ({
        priceCents: Number(s.price_cents),
        originalPriceCents: Number(s.original_price_cents),
        compareAtGapPct:
          s.compare_at_gap_pct !== null && s.compare_at_gap_pct !== undefined
            ? Number(s.compare_at_gap_pct)
            : null,
        inStock: Boolean(s.in_stock),
        capturedAt: new Date(String(s.captured_at)).toISOString(),
      }))
    );

    const promosByBrand: Record<string, ActiveBrandPromo> = {};
    if (promos[0]) {
      const pr = promos[0];
      promosByBrand[String(row.brand_slug)] = {
        id: Number(pr.id),
        brandSlug: String(pr.brand_slug),
        description: String(pr.description),
        code: pr.code ? String(pr.code) : null,
        percentOff: pr.percent_off !== null ? Number(pr.percent_off) : null,
        amountOffCents: pr.amount_off_cents !== null ? Number(pr.amount_off_cents) : null,
        minSpendCents: pr.min_spend_cents !== null ? Number(pr.min_spend_cents) : null,
        appliesTo: String(pr.applies_to ?? "Sitewide"),
        hasExclusions: Boolean(pr.has_exclusions),
        startsAt: new Date(String(pr.starts_at)).toISOString(),
        endsAt: new Date(String(pr.ends_at)).toISOString(),
        sourceUrl: pr.source_url ? String(pr.source_url) : null,
      };
    }

    const activeEvents: ActiveSaleEvent[] = events.map((ev) => ({
      id: Number(ev.id),
      slug: String(ev.slug),
      name: String(ev.name),
      brandSlug: ev.brand_slug ? String(ev.brand_slug) : null,
      startsAt: new Date(String(ev.starts_at)).toISOString(),
      endsAt: new Date(String(ev.ends_at)).toISOString(),
      typicalDiscountNote: String(ev.typical_discount_note ?? ""),
    }));

    const mapped = mapPgProductRow(row, snapMap, promosByBrand, activeEvents);
    mapped.colorVariantCount = 1 + variantRows.length;
    mapped.siblingVariants = variantRows.map((v) => ({
      id: String(v.id),
      slug: String(v.slug),
      name: String(v.name),
      imageUrl: v.image_url ? String(v.image_url) : null,
      currentPriceCents: Number(v.current_price_cents),
      originalPriceCents: Number(v.original_price_cents),
      inStock: Boolean(v.in_stock),
      colors: Array.isArray(v.colors) ? (v.colors as string[]) : [],
    }));
    return mapped;
  }

  assertDemoFallbackAllowed("DATABASE_URL required for /p/[slug]");
  const found = getFallbackCatalog().find((p) => p.slug === slug);
  return found ? toFeedItem(found) : null;
}

export async function getProductsByIds(ids: string[]): Promise<ProductFeedItem[]> {
  if (ids.length === 0) return [];
  const sql = getSqlClient();
  if (sql) {
    const [rows, promoRows, saleEventRows] = await Promise.all([
      sql`SELECT * FROM products WHERE id = ANY(${ids.slice(0, 50)}::text[])`,
      sql`
        SELECT id, brand_slug, description, code, percent_off, amount_off_cents, min_spend_cents, applies_to, has_exclusions, starts_at, ends_at, source_url
        FROM brand_promos
        WHERE active = TRUE AND starts_at <= NOW() AND ends_at >= NOW()
      `,
      sql`
        SELECT id, slug, name, brand_slug, starts_at, ends_at, typical_discount_note
        FROM sale_events
        WHERE starts_at <= NOW() AND ends_at >= NOW()
      `,
    ]);
    const promosByBrand: Record<string, ActiveBrandPromo> = {};
    for (const pr of promoRows) {
      promosByBrand[String(pr.brand_slug)] = {
        id: Number(pr.id),
        brandSlug: String(pr.brand_slug),
        description: String(pr.description),
        code: pr.code ? String(pr.code) : null,
        percentOff: pr.percent_off !== null ? Number(pr.percent_off) : null,
        amountOffCents: pr.amount_off_cents !== null ? Number(pr.amount_off_cents) : null,
        minSpendCents: pr.min_spend_cents !== null ? Number(pr.min_spend_cents) : null,
        appliesTo: String(pr.applies_to ?? "Sitewide"),
        hasExclusions: Boolean(pr.has_exclusions),
        startsAt: new Date(String(pr.starts_at)).toISOString(),
        endsAt: new Date(String(pr.ends_at)).toISOString(),
        sourceUrl: pr.source_url ? String(pr.source_url) : null,
      };
    }
    const events: ActiveSaleEvent[] = saleEventRows.map((ev) => ({
      id: Number(ev.id),
      slug: String(ev.slug),
      name: String(ev.name),
      brandSlug: ev.brand_slug ? String(ev.brand_slug) : null,
      startsAt: new Date(String(ev.starts_at)).toISOString(),
      endsAt: new Date(String(ev.ends_at)).toISOString(),
      typicalDiscountNote: String(ev.typical_discount_note ?? ""),
    }));
    const snapMap = new Map<string, ProductFeedItem["sparkline"]>();
    return rows.map((r) => mapPgProductRow(r, snapMap, promosByBrand, events));
  }

  assertDemoFallbackAllowed("DATABASE_URL required for watchlist lookup");
  const set = new Set(ids);
  return getFallbackCatalog()
    .filter((p) => set.has(p.id))
    .map(toFeedItem);
}

export async function findProductForRedirect(id: string): Promise<{
  id: string;
  brandSlug: string;
  productUrl: string;
  inDatabase: boolean;
} | null> {
  const sql = getSqlClient();
  if (sql) {
    const rows = await sql`
      SELECT id, brand_slug, product_url
      FROM products
      WHERE id = ${id}
      LIMIT 1
    `;
    if (rows[0]) {
      return {
        id: String(rows[0].id),
        brandSlug: String(rows[0].brand_slug),
        productUrl: String(rows[0].product_url),
        inDatabase: true,
      };
    }
    return null;
  }

  assertDemoFallbackAllowed("DATABASE_URL is required for /go/[id] redirects");
  const found = getFallbackCatalog().find((p) => p.id === id);
  return found
    ? { id: found.id, brandSlug: found.brandSlug, productUrl: found.productUrl, inDatabase: false }
    : null;
}

export async function recordOutboundClick(params: {
  productId: string;
  brandSlug: string;
  targetHost: string;
  isAffiliate: boolean;
  referer: string | null;
}): Promise<void> {
  const sql = getSqlClient();
  if (!sql) return;
  try {
    await sql`
      INSERT INTO outbound_clicks (product_id, brand_slug, target_host, is_affiliate, referer)
      VALUES (${params.productId}, ${params.brandSlug}, ${params.targetHost}, ${params.isAffiliate}, ${params.referer})
    `;
  } catch (err) {
    console.error("[/go] Failed to record outbound click:", err);
  }
}
