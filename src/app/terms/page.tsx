import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="about" />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Link href="/" className="text-xs font-medium text-[#1D4ED8] hover:underline">
          ← Deal Desk
        </Link>
        <h1 className="font-serif text-3xl font-semibold text-[#0F172A]">
          Terms of Use &amp; Notices
        </h1>
        <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
          <p className="pl-4 border-l-2 border-[#1D4ED8] py-1 font-medium text-[#0F2942]">
            Non-Affiliation &amp; Non-Commercial Notice: This site has no affiliate links and earns
            no revenue. Office Rack is an independent price-tracking project and is not affiliated
            with, sponsored by, or endorsed by any of the brands listed on this site. All brand
            names and trademarks remain the sole property of their respective owners. Four-character
            brand codes shown on this site are internal catalog identifiers, not stock quotes.
          </p>
          <p>
            Office Rack does not sell clothing, process payments, or fulfill orders. Clicking any
            retailer button sends you directly to the brand&apos;s official website after domain
            allowlist verification.
          </p>
          <p>
            <strong className="text-[#0F172A]">Price accuracy:</strong> Every listing displays when
            its price was last checked. Retailers may change prices, promo exclusions, or size
            availability at any time without notice. Always confirm final pricing at checkout on the
            brand&apos;s site.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
