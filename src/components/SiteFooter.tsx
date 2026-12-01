import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-[#0F2942] text-[#CBD5E1] border-t border-[#1E3A5F]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="font-serif text-xl font-semibold text-white">Office Rack</div>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              A free, independent menswear price tracker. Zero paid placements and zero AI
              recommendations. Every deal signal is calculated directly from stored price snapshots.
            </p>
            <p className="text-xs font-medium text-[#93C5FD] pt-1">
              Office Rack is not affiliated with, sponsored by, or endorsed by any of the brands
              listed.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
              Non-Commercial &amp; Pricing Notice
            </div>
            <p className="text-xs leading-relaxed text-[#94A3B8]">
              This site has no affiliate links and earns no revenue. Office Rack does not sell
              clothing. Every outbound button links directly to the brand&apos;s official product
              page. Prices and stock are checked periodically and may change at checkout.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
              Explore &amp; Policies
            </div>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/kits" className="hover:text-white transition-colors">
                  Interview &amp; Internship Kits
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-white transition-colors">
                  Menswear Sale Calendar
                </Link>
              </li>
              <li>
                <Link href="/students" className="hover:text-white transition-colors">
                  Student Discounts
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Office Rack
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition-colors">
                  Terms of Use &amp; Non-Affiliation Notice
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <span>
            &copy; {new Date().getFullYear()} Office Rack. Brand codes are internal identifiers, not
            stock quotes. All trademarks belong to their respective owners.
          </span>
          <span>This site has no affiliate links and earns no revenue.</span>
        </div>
      </div>
    </footer>
  );
}
