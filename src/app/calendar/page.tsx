import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRAND_BY_SLUG } from "@config/brands";
import { getSqlClient } from "@/db";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface SaleEventRow {
  id: number;
  slug: string;
  name: string;
  brandSlug: string | null;
  startsAt: string;
  endsAt: string;
  typicalDiscountNote: string;
  confirmed: boolean;
}

interface PromoRow {
  id: number;
  brandSlug: string;
  description: string;
  code: string | null;
  percentOff: number | null;
  amountOffCents: number | null;
  appliesTo: string;
}

function formatDateRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
  return `${s.toLocaleDateString("en-US", opts)} - ${e.toLocaleDateString("en-US", opts)}`;
}

export default async function SaleCalendarPage() {
  const sql = getSqlClient();
  let events: SaleEventRow[] = [];
  let activePromos: PromoRow[] = [];

  if (sql) {
    const [eventRows, promoRows] = await Promise.all([
      sql`
        SELECT id, slug, name, brand_slug, starts_at, ends_at, typical_discount_note, confirmed
        FROM sale_events
        ORDER BY starts_at ASC
      `,
      sql`
        SELECT id, brand_slug, description, code, percent_off, amount_off_cents, applies_to
        FROM brand_promos
        WHERE active = TRUE AND starts_at <= NOW() AND ends_at >= NOW()
        ORDER BY ends_at ASC
      `,
    ]);

    events = eventRows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name: String(r.name),
      brandSlug: r.brand_slug ? String(r.brand_slug) : null,
      startsAt: new Date(String(r.starts_at)).toISOString(),
      endsAt: new Date(String(r.ends_at)).toISOString(),
      typicalDiscountNote: String(r.typical_discount_note ?? ""),
      confirmed: Boolean(r.confirmed),
    }));

    activePromos = promoRows.map((r) => ({
      id: Number(r.id),
      brandSlug: String(r.brand_slug),
      description: String(r.description),
      code: r.code ? String(r.code) : null,
      percentOff: r.percent_off !== null ? Number(r.percent_off) : null,
      amountOffCents: r.amount_off_cents !== null ? Number(r.amount_off_cents) : null,
      appliesTo: String(r.applies_to ?? "Sitewide"),
    }));
  }

  const now = Date.now();
  const liveEvents = events.filter(
    (e) => new Date(e.startsAt).getTime() <= now && new Date(e.endsAt).getTime() >= now
  );
  const upcomingEvents = events.filter((e) => new Date(e.startsAt).getTime() > now);
  const pastEvents = events.filter((e) => new Date(e.endsAt).getTime() < now);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader activeNav="calendar" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <header className="space-y-1.5 border-b border-[#E2E8F0] pb-6">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Sale Calendar
          </h1>
          <p className="text-sm text-[#475569]">
            Major seasonal markdown windows across tracked menswear brands.
          </p>
        </header>

        {/* Live Now */}
        <section className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Active Now ({liveEvents.length})
          </h2>

          {liveEvents.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No major seasonal sale windows are running today.
            </p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
              {liveEvents.map((ev) => {
                const brand = ev.brandSlug ? BRAND_BY_SLUG[ev.brandSlug] : null;
                return (
                  <div
                    key={ev.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-sm bg-[#2563EB]/12 px-2 py-1 text-[10px] leading-none font-semibold uppercase tracking-wider text-[#1D4ED8]">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB] animate-pulse -translate-y-[0.5px]" />
                          <span>Live</span>
                        </span>
                        <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                          {ev.name}
                        </h3>
                        <span className="text-xs text-[#64748B]">
                          · {brand ? brand.name : "Market-wide"}
                        </span>
                      </div>
                      <p className="text-sm text-[#475569]">{ev.typicalDiscountNote}</p>
                      <Link
                        href={brand ? `/?brands=${brand.slug}` : "/"}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline pt-1"
                      >
                        Browse Deal Desk
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                    <div className="text-xs font-medium text-[#1E3A8A] tabular-nums shrink-0">
                      {formatDateRange(ev.startsAt, ev.endsAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Checkout Promos */}
        {activePromos.length > 0 && (
          <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              Active Checkout Codes ({activePromos.length})
            </h2>
            <div className="divide-y divide-[#E2E8F0]">
              {activePromos.map((pr) => {
                const brand = BRAND_BY_SLUG[pr.brandSlug];
                return (
                  <div
                    key={pr.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-sm text-[#0F172A]">
                          {brand?.name ?? pr.brandSlug}
                        </span>
                        {pr.code && (
                          <span className="rounded-sm bg-[#EFF6FF] px-2 py-0.5 text-xs font-semibold text-[#1D4ED8]">
                            {pr.code}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569]">{pr.description}</p>
                    </div>
                    <div className="text-xs text-[#64748B] flex flex-wrap gap-3 tabular-nums">
                      {pr.percentOff && <span>{pr.percentOff}% off</span>}
                      {pr.amountOffCents && <span>{formatCurrency(pr.amountOffCents)} off</span>}
                      <span>{pr.appliesTo}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Upcoming Events */}
        <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Upcoming Sales ({upcomingEvents.length})
          </h2>

          <div className="divide-y divide-[#E2E8F0]">
            {upcomingEvents.map((ev) => {
              const brand = ev.brandSlug ? BRAND_BY_SLUG[ev.brandSlug] : null;
              return (
                <div
                  key={ev.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-sm sm:text-base text-[#0F172A]">
                        {ev.name}
                      </h3>
                      <span className="text-xs text-[#64748B]">
                        {brand ? brand.name : "Market-wide"}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">{ev.typicalDiscountNote}</p>
                  </div>
                  <div className="text-xs font-medium text-[#1E3A8A] tabular-nums shrink-0">
                    {formatDateRange(ev.startsAt, ev.endsAt)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {pastEvents.length > 0 && (
          <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Recent Past Events ({pastEvents.length})
            </h2>
            <div className="divide-y divide-[#F1F5F9]">
              {pastEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="py-3 flex items-center justify-between text-xs text-[#64748B]"
                >
                  <span>{ev.name}</span>
                  <span className="tabular-nums">{formatDateRange(ev.startsAt, ev.endsAt)}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
