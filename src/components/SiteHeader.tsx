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
        {/* Centered Editorial Masthead */}
        <div className="pt-5 pb-3 text-center">
          <Link href="/" className="inline-block">
            <span className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#1E40AF]">
              Office Rack
            </span>
          </Link>
        </div>

        {/* Centered Navigation Bar */}
        <nav className="pb-3 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm">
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
