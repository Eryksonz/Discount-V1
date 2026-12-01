import Link from "next/link";

interface SiteHeaderProps {
  source?: "postgres" | "demo-fallback";
  isDemoData?: boolean;
  unclassifiedCount?: number;
  activeNav?: "desk" | "kits" | "calendar" | "watchlist" | "about" | "admin";
}

export function SiteHeader({ activeNav = "desk" }: SiteHeaderProps) {
  const linkClass = (key: NonNullable<SiteHeaderProps["activeNav"]>) =>
    activeNav === key
      ? "font-semibold text-[#1D4ED8] border-b-2 border-[#2563EB] pb-1"
      : "text-[#475569] hover:text-[#1D4ED8] pb-1 transition-colors";

  return (
    <header className="bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Branded Company Masthead */}
        <div className="pt-4 pb-3.5 text-center">
          <Link
            href="/"
            className="group inline-flex flex-col items-center gap-1.5"
            aria-label="Office Rack Home"
          >
            <span className="inline-flex items-center gap-2.5" aria-hidden="true">
              <span className="w-10 sm:w-14 h-px bg-[#BFDBFE] group-hover:bg-[#93C5FD] transition-colors" />
              <svg
                width="26"
                height="20"
                viewBox="0 0 36 26"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="shrink-0"
              >
                <path
                  d="M18 3.5C18 2.1 19.2 1 20.6 1C22 1 23.1 2 23.1 3.3C23.1 4.9 21.4 5.7 18 7.5V9.5"
                  stroke="#2563EB"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M18 9.5L4.2 19.6C3.2 20.3 3.7 22 5 22H31C32.3 22 32.8 20.3 31.8 19.6L18 9.5Z"
                  stroke="#1E3A8A"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <line
                  x1="11"
                  y1="22"
                  x2="25"
                  y2="22"
                  stroke="#2563EB"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              <span className="w-10 sm:w-14 h-px bg-[#BFDBFE] group-hover:bg-[#93C5FD] transition-colors" />
            </span>

            <span className="font-serif text-3xl sm:text-[38px] leading-none uppercase tracking-[0.14em] pl-[0.14em]">
              <span className="font-bold text-[#1E3A8A]">OFFICE</span>{" "}
              <span className="font-normal text-[#2563EB]">RACK</span>
            </span>
          </Link>
        </div>

        {/* Centered Navigation Bar */}
        <nav className="border-t border-[#DBEAFE] pt-2.5 pb-3 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm">
          <Link href="/" className={linkClass("desk")}>
            Deal Desk
          </Link>
          <Link href="/kits" className={linkClass("kits")}>
            Outfit Builder
          </Link>
          <Link href="/calendar" className={linkClass("calendar")}>
            Sale Calendar
          </Link>
          <Link href="/watchlist" className={linkClass("watchlist")}>
            Watchlist
          </Link>
          <Link href="/about" className={linkClass("about")}>
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
