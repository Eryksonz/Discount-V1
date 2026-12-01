import Link from "next/link";
import { Calendar, Clock, Radio, Tag, ArrowRight, CheckCircle2 } from "lucide-react";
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
  triggersHighFrequency: boolean;
  confirmed: boolean;
  confirmedAt: string | null;
}

interface PromoRow {
  id: number;
  brandSlug: string;
  description: string;
  code: string | null;
  percentOff: number | null;
  amountOffCents: number | null;
  appliesTo: string;
  hasExclusions: boolean;
  endsAt: string;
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
  let unclassifiedCount = 0;

  if (sql) {
    const [eventRows, promoRows, countRows] = await Promise.all([
      sql`
        SELECT id, slug, name, brand_slug, starts_at, ends_at, typical_discount_note, triggers_high_frequency, confirmed, confirmed_at
        FROM sale_events
        ORDER BY starts_at ASC
      `,
      sql`
        SELECT id, brand_slug, description, code, percent_off, amount_off_cents, applies_to, has_exclusions, ends_at
        FROM brand_promos
        WHERE active = TRUE AND starts_at <= NOW() AND ends_at >= NOW()
        ORDER BY ends_at ASC
      `,
      sql`
        SELECT count(*) FILTER (WHERE classification_status = 'unclassified')::int AS cnt
        FROM products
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
      triggersHighFrequency: Boolean(r.triggers_high_frequency),
      confirmed: Boolean(r.confirmed),
      confirmedAt: r.confirmed_at ? new Date(String(r.confirmed_at)).toISOString() : null,
    }));

    activePromos = promoRows.map((r) => ({
      id: Number(r.id),
      brandSlug: String(r.brand_slug),
      description: String(r.description),
      code: r.code ? String(r.code) : null,
      percentOff: r.percent_off !== null ? Number(r.percent_off) : null,
      amountOffCents: r.amount_off_cents !== null ? Number(r.amount_off_cents) : null,
      appliesTo: String(r.applies_to ?? "Sitewide"),
      hasExclusions: Boolean(r.has_exclusions),
      endsAt: new Date(String(r.ends_at)).toISOString(),
    }));

    unclassifiedCount = Number(countRows[0]?.cnt ?? 0);
  }

  const now = Date.now();
  const liveEvents = events.filter(
    (e) => new Date(e.startsAt).getTime() <= now && new Date(e.endsAt).getTime() >= now
  );
  const upcomingEvents = events.filter((e) => new Date(e.startsAt).getTime() > now);
  const pastEvents = events.filter((e) => new Date(e.endsAt).getTime() < now);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader
        source={sql ? "postgres" : "demo-fallback"}
        isDemoData={!sql}
        unclassifiedCount={unclassifiedCount}
        activeNav="calendar"
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <header className="space-y-1.5 border-b border-[#E2E8F0] pb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <Calendar className="w-3.5 h-3.5" />
            Sale Schedule
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Menswear Sale Calendar
          </h1>
          <p className="text-sm text-[#475569]">
            Seasonal markdown windows across tracked menswear brands.
          </p>
        </header>

        {/* Live Now */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#1D4ED8]" />
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              Active Now ({liveEvents.length})
            </h2>
          </div>

          {liveEvents.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No major seasonal sale windows are active today. Regular price tracking continues.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {liveEvents.map((ev) => {
                const brand = ev.brandSlug ? BRAND_BY_SLUG[ev.brandSlug] : null;
                return (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full bg-[#1D4ED8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                            Live
                          </span>
                          {ev.confirmed && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirmed
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                          {ev.name}
                        </h3>
                      </div>
                    </div>
                    <div className="text-xs font-medium text-[#475569] tabular-nums">
                      {formatDateRange(ev.startsAt, ev.endsAt)} ·{" "}
                      {brand ? brand.name : "Market-wide"}
                    </div>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {ev.typicalDiscountNote}
                    </p>
                    <div className="pt-1">
                      <Link
                        href={brand ? `/?brands=${brand.slug}` : "/"}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Browse Deal Desk
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Checkout Promos */}
        {activePromos.length > 0 && (
          <section className="space-y-4 pt-2 border-t border-[#E2E8F0]">
            <div className="flex items-center gap-2 pt-4">
              <Tag className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
                Active Checkout Promos ({activePromos.length})
              </h2>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {activePromos.map((pr) => {
                const brand = BRAND_BY_SLUG[pr.brandSlug];
                return (
                  <div key={pr.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-sm text-[#0F172A]">
                          {brand?.name ?? pr.brandSlug}
                        </span>
                        {pr.code && (
                          <span className="rounded bg-[#EFF6FF] px-2 py-0.5 text-xs font-semibold text-[#1D4ED8]">
                            Code: {pr.code}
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

        {/* Upcoming Events (Clean borderless list with hairline dividers) */}
        <section className="space-y-3 pt-2 border-t border-[#E2E8F0]">
          <div className="flex items-center gap-2 pt-4">
            <Clock className="w-4 h-4 text-[#0F2942]" />
            <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
              Upcoming Sales ({upcomingEvents.length})
            </h2>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {upcomingEvents.map((ev) => {
              const brand = ev.brandSlug ? BRAND_BY_SLUG[ev.brandSlug] : null;
              return (
                <div
                  key={ev.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-sm sm:text-base text-[#0F172A]">
                        {ev.name}
                      </h3>
                      {ev.confirmed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#1D4ED8]">
                          <CheckCircle2 className="w-3 h-3" />
                          Confirmed
                        </span>
                      )}
                      <span className="text-xs text-[#64748B]">
                        {brand ? brand.name : "Market-wide"}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">{ev.typicalDiscountNote}</p>
                  </div>
                  <div className="text-xs font-medium text-[#0F2942] tabular-nums shrink-0">
                    {formatDateRange(ev.startsAt, ev.endsAt)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {pastEvents.length > 0 && (
          <section className="space-y-3 pt-2 border-t border-[#E2E8F0]">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] pt-4">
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
