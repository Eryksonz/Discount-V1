import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-14 bg-[#F8FAFC] text-[#475569] border-t border-[#DBEAFE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="font-serif text-lg font-semibold text-[#1E40AF]">Office Rack</div>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
            <Link href="/kits" className="hover:text-[#1D4ED8] transition-colors">
              Outfit Builder
            </Link>
            <Link href="/calendar" className="hover:text-[#1D4ED8] transition-colors">
              Sale Calendar
            </Link>
            <Link href="/watchlist" className="hover:text-[#1D4ED8] transition-colors">
              Watchlist
            </Link>
            <Link href="/about" className="hover:text-[#1D4ED8] transition-colors">
              About
            </Link>
            <Link href="/privacy" className="hover:text-[#1D4ED8] transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-[#1D4ED8] transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            This site has no affiliate links and earns no revenue. Not affiliated with, sponsored
            by, or endorsed by any brand listed.
          </span>
          <span className="shrink-0">&copy; {new Date().getFullYear()} Office Rack</span>
        </div>
      </div>
    </footer>
  );
}
