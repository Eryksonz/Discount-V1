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
      : "text-[#475569] hover:text-[#1D4ED8] border-b-2 border-transparent pb-1 transition-colors";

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
            <svg
              width="56"
              height="36"
              viewBox="0 0 64 42"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden="true"
            >
              <path
                d="M32 6.5C32 3.8 34.3 2 37 2C39.8 2 41.8 3.9 41.8 6.4C41.8 9.6 38.4 11.2 32 14.5V17.5"
                stroke="#2563EB"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M32 17.5L6.5 34.2C4.5 35.5 5.4 38.5 7.8 38.5H56.2C58.6 38.5 59.5 35.5 57.5 34.2L32 17.5Z"
                stroke="#1E3A8A"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <line
                x1="17"
                y1="38.5"
                x2="47"
                y2="38.5"
                stroke="#2563EB"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>

            <span className="font-serif text-3xl sm:text-[38px] font-bold leading-none uppercase tracking-[0.14em] pl-[0.14em] text-[#1E3A8A]">
              OFFICE RACK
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
