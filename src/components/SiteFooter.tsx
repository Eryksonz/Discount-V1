import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-14 bg-[#F8FAFC] text-[#475569] border-t border-[#DBEAFE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <svg
              width="28"
              height="19"
              viewBox="0 0 64 42"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M32 6.5C32 3.8 34.3 2 37 2C39.8 2 41.8 3.9 41.8 6.4C41.8 9.6 38.4 11.2 32 14.5V17.5"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M32 17.5L6.5 34.2C4.5 35.5 5.4 38.5 7.8 38.5H56.2C58.6 38.5 59.5 35.5 57.5 34.2L32 17.5Z"
                stroke="#1E3A8A"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <line
                x1="17"
                y1="38.5"
                x2="47"
                y2="38.5"
                stroke="#2563EB"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
            </svg>
            <span className="font-serif text-base font-bold uppercase tracking-[0.14em] text-[#1E3A8A]">
              OFFICE RACK
            </span>
          </Link>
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
