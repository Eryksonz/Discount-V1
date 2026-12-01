import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="about" />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Link href="/" className="text-xs font-medium text-[#1D4ED8] hover:underline">
          ← Deal Desk
        </Link>
        <h1 className="font-serif text-3xl font-semibold text-[#0F172A]">Privacy Policy</h1>
        <div className="space-y-4 text-sm text-[#475569] leading-relaxed">
          <p>
            Office Rack is a free, non-commercial price tracker. This site has no affiliate links,
            earns no revenue, runs no third-party ad trackers, and never sells personal data.
          </p>
          <p>
            <strong className="text-[#0F172A]">Local Watchlist &amp; Target Prices:</strong> Your
            saved watchlist items and target prices are stored locally in your browser&apos;s{" "}
            <code className="text-xs bg-[#F8FAFC] px-1 py-0.5 rounded">localStorage</code> and are
            not sent to our servers or tied to an email address.
          </p>
          <p>
            <strong className="text-[#0F172A]">Outbound Links:</strong> Clicking a product link
            redirects directly to the brand&apos;s official website with no affiliate parameters.
            Optional aggregate click counters record only the product ID, brand, destination domain,
            and timestamp, with no IP addresses, user agents, cookies, or personal identifiers.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
