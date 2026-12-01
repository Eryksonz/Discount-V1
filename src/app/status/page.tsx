import Link from "next/link";
import { Lock, Activity, CheckCircle2, AlertTriangle } from "lucide-react";
import { BRANDS } from "@config/brands";
import { getSqlClient } from "@/db";
import { isAdminAuthenticated } from "@/lib/admin/auth";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const dynamic = "force-dynamic";

export default async function AdminStatusPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
        <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="admin" />
        <main className="flex-1 max-w-lg w-full mx-auto px-4 py-20">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center space-y-4">
            <div className="mx-auto w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#1D4ED8]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#0F172A]">
              Admin Authentication Required
            </h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Sign in via /admin to inspect crawler and catalog coverage status.
            </p>
            <Link
              href="/admin"
              className="inline-block rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              Sign in at /admin
            </Link>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const sql = getSqlClient();
  let totalProducts = 0;
  let crawlerProducts = 0;
  let demoProducts = 0;
  let totalSnapshots = 0;
  let unclassifiedCount = 0;

  const brandRows: Array<{
    slug: string;
    name: string;
    code: string;
    ingestionStatus: string;
    lastSuccessfulCrawlAt: string | null;
    fetchedLast24h: number;
    coverage24hPct: number | null;
    coverageWarning: boolean;
    lastRunDiscovered: number | null;
    lastRunSelected: number | null;
    lastRunFetched: number | null;
    lastRunParsed: number | null;
    lastRunQuarantined: number | null;
    lastRunBatchOffset: number | null;
    lastRunBatchMax: number | null;
    lastRunForced: boolean;
    totalProducts: number;
    publicProducts: number;
    snapshotsCount: number;
  }> = [];

  if (sql) {
    const [totalsRes, prodRes, snapRes, crawlRes] = await Promise.all([
      sql`
        SELECT
          count(*)::int AS total_products,
          count(*) FILTER (WHERE data_source = 'crawler')::int AS crawler_products,
          count(*) FILTER (WHERE data_source = 'demo')::int AS demo_products,
          count(*) FILTER (WHERE classification_status = 'unclassified')::int AS unclassified_products
        FROM products
      `,
      sql`
        SELECT
          brand_slug,
          count(*)::int AS total_products,
          count(*) FILTER (WHERE last_checked_at >= NOW() - INTERVAL '24 hours')::int AS fetched_last_24h,
          count(*) FILTER (WHERE classification_status IN ('classified', 'manual'))::int AS public_products
        FROM products
        GROUP BY brand_slug
      `,
      sql`
        SELECT p.brand_slug, count(ps.id)::int AS snapshot_count
        FROM price_snapshots ps
        INNER JOIN products p ON p.id = ps.product_id
        GROUP BY p.brand_slug
      `,
      sql`
        SELECT
          b.slug AS brand_slug,
          MAX(cr.finished_at) FILTER (WHERE cr.status = 'completed') AS last_successful_crawl_at,
          latest.urls_discovered,
          latest.urls_selected,
          latest.urls_fetched,
          latest.urls_parsed,
          latest.urls_quarantined,
          latest.batch_offset,
          latest.batch_max_products,
          latest.forced_refresh
        FROM brands b
        LEFT JOIN crawl_runs cr ON cr.brand_id = b.id
        LEFT JOIN LATERAL (
          SELECT
            urls_discovered, urls_selected, urls_fetched, urls_parsed,
            urls_quarantined, batch_offset, batch_max_products, forced_refresh
          FROM crawl_runs
          WHERE brand_id = b.id
          ORDER BY started_at DESC
          LIMIT 1
        ) latest ON TRUE
        GROUP BY
          b.id, b.slug, latest.urls_discovered, latest.urls_selected, latest.urls_fetched,
          latest.urls_parsed, latest.urls_quarantined, latest.batch_offset,
          latest.batch_max_products, latest.forced_refresh
      `,
    ]);

    totalProducts = Number(totalsRes[0]?.total_products ?? 0);
    crawlerProducts = Number(totalsRes[0]?.crawler_products ?? 0);
    demoProducts = Number(totalsRes[0]?.demo_products ?? 0);
    unclassifiedCount = Number(totalsRes[0]?.unclassified_products ?? 0);

    const prodMap = new Map(prodRes.map((r) => [String(r.brand_slug), r]));
    const snapMap = new Map(snapRes.map((r) => [String(r.brand_slug), Number(r.snapshot_count)]));
    const crawlMap = new Map(crawlRes.map((r) => [String(r.brand_slug), r]));

    for (const b of BRANDS) {
      const p = prodMap.get(b.slug);
      const c = crawlMap.get(b.slug);
      const snaps = snapMap.get(b.slug) ?? 0;
      totalSnapshots += snaps;

      const fetchedLast24h = Number(p?.fetched_last_24h ?? 0);
      const discovered =
        c?.urls_discovered !== null && c?.urls_discovered !== undefined
          ? Number(c.urls_discovered)
          : null;
      const lastRunForced = Boolean(c?.forced_refresh);
      const coverage24hPct =
        discovered !== null && discovered > 0
          ? Math.round((fetchedLast24h / discovered) * 1000) / 10
          : null;
      const coverageWarning = Boolean(
        lastRunForced && coverage24hPct !== null && coverage24hPct < 95
      );

      brandRows.push({
        slug: b.slug,
        name: b.name,
        code: b.code,
        ingestionStatus: b.ingestionStatus,
        lastSuccessfulCrawlAt: c?.last_successful_crawl_at
          ? new Date(String(c.last_successful_crawl_at)).toISOString()
          : null,
        fetchedLast24h,
        coverage24hPct,
        coverageWarning,
        lastRunDiscovered: discovered,
        lastRunSelected:
          c?.urls_selected !== null && c?.urls_selected !== undefined
            ? Number(c.urls_selected)
            : null,
        lastRunFetched:
          c?.urls_fetched !== null && c?.urls_fetched !== undefined
            ? Number(c.urls_fetched)
            : null,
        lastRunParsed:
          c?.urls_parsed !== null && c?.urls_parsed !== undefined ? Number(c.urls_parsed) : null,
        lastRunQuarantined:
          c?.urls_quarantined !== null && c?.urls_quarantined !== undefined
            ? Number(c.urls_quarantined)
            : null,
        lastRunBatchOffset:
          c?.batch_offset !== null && c?.batch_offset !== undefined
            ? Number(c.batch_offset)
            : null,
        lastRunBatchMax:
          c?.batch_max_products !== null && c?.batch_max_products !== undefined
            ? Number(c.batch_max_products)
            : null,
        lastRunForced,
        totalProducts: Number(p?.total_products ?? 0),
        publicProducts: Number(p?.public_products ?? 0),
        snapshotsCount: snaps,
      });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader
        source={sql ? "postgres" : "demo-fallback"}
        isDemoData={demoProducts > 0}
        unclassifiedCount={unclassifiedCount}
        activeNav="admin"
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <Activity className="w-3.5 h-3.5" />
              Operational Status
            </div>
            <h1 className="font-serif text-3xl font-semibold text-[#0F172A]">
              Crawler &amp; Catalog Coverage
            </h1>
          </div>
          <Link href="/admin" className="text-xs font-semibold text-[#1D4ED8] hover:underline">
            ← Back to /admin
          </Link>
        </header>

        {/* Inline Summary Strip */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div>
            <div className="text-xs text-[#64748B]">Live Crawled SKUs</div>
            <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
              {crawlerProducts.toLocaleString()}
            </div>
            <div className="text-xs text-[#64748B]">of {totalProducts.toLocaleString()} total</div>
          </div>
          <div className="h-10 w-px bg-[#E2E8F0]" />
          <div>
            <div className="text-xs text-[#64748B]">Demo Rows</div>
            <div
              className={`font-serif text-2xl font-semibold tabular-nums flex items-center gap-2 ${
                demoProducts === 0 ? "text-[#1D4ED8]" : "text-[#B45309]"
              }`}
            >
              {demoProducts}
              {demoProducts === 0 ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <div className="text-xs text-[#64748B]">
              {demoProducts === 0 ? "Clean DB" : "Remove demo rows"}
            </div>
          </div>
          <div className="h-10 w-px bg-[#E2E8F0]" />
          <div>
            <div className="text-xs text-[#64748B]">Price Snapshots</div>
            <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
              {totalSnapshots.toLocaleString()}
            </div>
            <div className="text-xs text-[#64748B]">Change-only history</div>
          </div>
          <div className="h-10 w-px bg-[#E2E8F0]" />
          <div>
            <div className="text-xs text-[#64748B]">Unclassified Queue</div>
            <div className="font-serif text-2xl font-semibold text-[#0F172A] tabular-nums">
              {unclassifiedCount.toLocaleString()}
            </div>
            <div className="text-xs text-[#64748B]">Review in /admin</div>
          </div>
        </div>

        {/* Per-Brand Table */}
        <div className="border-t border-[#E2E8F0] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="py-3 pr-4 font-semibold">Brand</th>
                <th className="py-3 pr-4 font-semibold">Status</th>
                <th className="py-3 pr-4 font-semibold">Last Successful Crawl</th>
                <th className="py-3 pr-4 text-right font-semibold">24h Coverage</th>
                <th className="py-3 pr-4 text-right font-semibold">Last Run (S/F/P/Q)</th>
                <th className="py-3 pr-4 text-right font-semibold">Total / Public</th>
                <th className="py-3 text-right font-semibold">Snapshots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {brandRows.map((b) => (
                <tr key={b.slug} className="hover:bg-[#F8FAFC]">
                  <td className="py-3 pr-4 font-medium text-[#0F172A]">
                    <span className="text-[11px] text-[#1D4ED8] mr-2 font-semibold">{b.code}</span>
                    {b.name}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        b.ingestionStatus === "active"
                          ? "bg-[#EFF6FF] text-[#1D4ED8]"
                          : "bg-[#F1F5F9] text-[#64748B]"
                      }`}
                    >
                      {b.ingestionStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[#475569] tabular-nums">
                    {b.lastSuccessfulCrawlAt
                      ? new Date(b.lastSuccessfulCrawlAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZoneName: "short",
                        })
                      : "-"}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {b.coverage24hPct !== null ? (
                      <div className="flex flex-col items-end gap-0.5">
                        <span
                          className={
                            b.coverageWarning
                              ? "font-bold text-[#B91C1C]"
                              : "font-semibold text-[#0F172A]"
                          }
                        >
                          {b.coverage24hPct.toFixed(1)}%{" "}
                          <span className="font-normal text-[#64748B]">
                            ({b.fetchedLast24h}/{b.lastRunDiscovered})
                          </span>
                        </span>
                        {b.coverageWarning && (
                          <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            &lt;95% after forced pass
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[#94A3B8]">-</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums text-[#475569]">
                    {b.lastRunDiscovered !== null ? (
                      <div>
                        <span>
                          {b.lastRunSelected ?? "-"} / {b.lastRunFetched ?? "-"} /{" "}
                          {b.lastRunParsed ?? "-"} / {b.lastRunQuarantined ?? 0}
                        </span>
                        {(b.lastRunBatchOffset !== null || b.lastRunBatchMax !== null) && (
                          <div className="text-[10px] text-[#94A3B8]">
                            batch off={b.lastRunBatchOffset ?? 0} max={b.lastRunBatchMax ?? "all"}
                          </div>
                        )}
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {b.totalProducts.toLocaleString()}{" "}
                    <span className="text-[#1D4ED8]">/ {b.publicProducts.toLocaleString()}</span>
                  </td>
                  <td className="py-3 text-right font-semibold tabular-nums text-[#0F172A]">
                    {b.snapshotsCount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
