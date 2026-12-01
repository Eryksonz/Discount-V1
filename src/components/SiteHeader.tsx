import Link from "next/link";

interface SiteHeaderProps {
  source?: "postgres" | "demo-fallback";
  isDemoData?: boolean;
  unclassifiedCount?: number;
  activeNav?: "desk" | "kits" | "calendar" | "students" | "watchlist" | "about" | "admin";
}

export function SiteHeader({ activeNav = "desk" }: SiteHeaderProps) {
  const linkClass = (key: NonNullable<SiteHeaderProps["activeNav"]>) =>
    activeNav === key
      ? "font-semibold text-[#0F2942] border-b border-[#1D4ED8] pb-0.5"
      : "text-[#475569] hover:text-[#0F172A] transition-colors";

  return (
    <header className="bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="inline-block">
            <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F2942]">
              Office Rack
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link href="/" className={linkClass("desk")}>
              Deal Desk
            </Link>
            <Link href="/kits" className={linkClass("kits")}>
              Outfit Builder
            </Link>
            <Link href="/calendar" className={linkClass("calendar")}>
              Sale Calendar
            </Link>
            <Link href="/students" className={linkClass("students")}>
              Students
            </Link>
            <Link href="/watchlist" className={linkClass("watchlist")}>
              Watchlist
            </Link>
            <Link href="/about" className={linkClass("about")}>
              About
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
