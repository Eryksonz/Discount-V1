import { ExternalLink } from "lucide-react";
import { BRANDS } from "@config/brands";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AboutPage() {
  const untrackedBrands = BRANDS.filter((b) => b.ingestionStatus !== "active");

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="about" />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <header className="space-y-1.5 border-b border-[#E2E8F0] pb-6">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            About Office Rack
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Transparent price history for men&apos;s officewear.
          </h1>
        </header>

        <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
          <p>
            Office Rack is a free, non-commercial price tracker for men&apos;s officewear across
            popular brands. We do not sell clothing. Every link sends you directly to the
            brand&apos;s official website for checkout.
          </p>
          <p>
            <strong className="text-[#0F172A]">Why 90-day medians matter:</strong> Brand-listed
            compare-at prices can stay inflated year-round. Office Rack logs change-only price
            snapshots and computes time-weighted 30-day and 90-day medians. Verified &ldquo;Real
            deal&rdquo; and &ldquo;Lowest in 90 days&rdquo; badges unlock after 21 days of stored
            history, while current markdowns are browseable under <em>On Sale Now</em>.
          </p>
          <p>
            <strong className="text-[#0F172A]">Rule-based, zero paid placement:</strong> Every
            category, Deal Score, and Interview Kit pick is computed deterministically from stored
            snapshots, with no sponsored placements or AI guesses.
          </p>
          <p className="pl-4 border-l-2 border-[#1D4ED8] text-xs text-[#0F2942] py-1">
            <strong>Non-Commercial &amp; Non-Affiliation Notice:</strong> This site has no
            affiliate links and earns no revenue. Office Rack is an independent project and is not
            affiliated with, sponsored by, or endorsed by any of the brands listed.
          </p>
        </div>

        <section className="pt-6 border-t border-[#E2E8F0] space-y-3">
          <h2 className="font-serif text-2xl font-semibold text-[#0F172A]">
            Brands Not Tracked Yet
          </h2>
          <p className="text-xs text-[#64748B] leading-relaxed">
            These brands block automated requests or do not have an active adapter yet. Use the
            direct links below to browse them on their own sites.
          </p>
          <div className="divide-y divide-[#E2E8F0]">
            {untrackedBrands.map((brand) => (
              <div
                key={brand.slug}
                className="py-3 flex items-center justify-between gap-3 text-xs"
              >
                <span className="font-semibold text-[#0F172A]">{brand.name}</span>
                <a
                  href={brand.baseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline shrink-0"
                >
                  {brand.domain}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
