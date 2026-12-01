import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-[#F8FAFC] text-[#475569] border-t border-[#DBEAFE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <div className="font-serif text-xl font-semibold text-[#1E40AF]">Office Rack</div>
            <p className="text-xs leading-relaxed text-[#475569]">
              An independent men&apos;s clothing price tracker. Prices are checked directly on each
              brand&apos;s website and compared against past history.
            </p>
            <p className="text-xs text-[#1D4ED8] pt-1">
              Office Rack is not affiliated with, sponsored by, or endorsed by any of the brands
              listed.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
              Pricing &amp; Independence
            </div>
            <p className="text-xs leading-relaxed text-[#475569]">
              This site has no affiliate links and earns no revenue. Office Rack does not sell
              clothing. Every product link goes directly to the brand&apos;s official site, where
              final prices and stock are confirmed at checkout.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1E40AF]">
              Pages
            </div>
            <ul className="space-y-1.5 text-xs">
              <li>
                <Link href="/kits" className="hover:text-[#1D4ED8] transition-colors">
                  Outfit Builder
                </Link>
              </li>
              <li>
                <Link href="/calendar" className="hover:text-[#1D4ED8] transition-colors">
                  Sale Calendar
                </Link>
              </li>
              <li>
                <Link href="/watchlist" className="hover:text-[#1D4ED8] transition-colors">
                  Watchlist
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#1D4ED8] transition-colors">
                  About Office Rack
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#1D4ED8] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1D4ED8] transition-colors">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            &copy; {new Date().getFullYear()} Office Rack. All trademarks belong to their respective
            owners.
          </span>
          <span>This site has no affiliate links and earns no revenue.</span>
        </div>
      </div>
    </footer>
  );
}
