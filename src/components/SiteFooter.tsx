import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-14 bg-[#F8FAFC] text-[#475569] border-t border-[#DBEAFE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2">
            <svg
              width="20"
              height="16"
              viewBox="0 0 36 26"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M18 3.5C18 2.1 19.2 1 20.6 1C22 1 23.1 2 23.1 3.3C23.1 4.9 21.4 5.7 18 7.5V9.5"
                stroke="#2563EB"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M18 9.5L4.2 19.6C3.2 20.3 3.7 22 5 22H31C32.3 22 32.8 20.3 31.8 19.6L18 9.5Z"
                stroke="#1E3A8A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-serif text-base uppercase tracking-[0.14em]">
              <span className="font-bold text-[#1E3A8A]">OFFICE</span>{" "}
              <span className="font-normal text-[#2563EB]">RACK</span>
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
