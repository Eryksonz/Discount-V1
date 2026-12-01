import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface SiteHeaderProps {
  source: "postgres" | "demo-fallback";
  isDemoData: boolean;
  unclassifiedCount: number;
  activeNav?: "desk" | "kits" | "calendar" | "students" | "watchlist" | "about" | "admin";
}

export function SiteHeader({
  source,
  isDemoData,
  unclassifiedCount,
  activeNav = "desk",
}: SiteHeaderProps) {
  const linkClass = (key: NonNullable<SiteHeaderProps["activeNav"]>) =>
    activeNav === key
      ? "font-semibold text-[#1D4ED8] border-b-2 border-[#1D4ED8] pb-0.5"
      : "text-[#475569] hover:text-[#0F172A] transition-colors";

  return (
    <header className="bg-white border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-baseline gap-3">
            <Link href="/" className="group flex items-baseline gap-2.5">
              <span className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F2942]">
                Office Rack
              </span>
              <span className="hidden sm:inline-block h-4 w-px bg-[#CBD5E1]" />
              <span className="hidden sm:inline text-xs font-medium tracking-wide text-[#64748B]">
                Menswear Deal Tracker
              </span>
            </Link>
          </div>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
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
            <Link href="/admin" className={`${linkClass("admin")} flex items-center gap-1`}>
              Admin
              {unclassifiedCount > 0 && (
                <span className="text-[11px] font-medium rounded-full bg-[#EFF6FF] px-1.5 py-0.5 text-[#1D4ED8] tabular-nums">
                  {unclassifiedCount}
                </span>
              )}
            </Link>
            <div className="hidden xl:flex items-center gap-2 pl-3 border-l border-[#E2E8F0]">
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  source === "postgres" && !isDemoData
                    ? "text-[#1D4ED8]"
                    : "text-[#B45309]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    source === "postgres" && !isDemoData ? "bg-[#2563EB]" : "bg-[#D97706]"
                  }`}
                />
                {source === "postgres"
                  ? isDemoData
                    ? "Demo Seed"
                    : "Live Prices"
                  : "Demo Mode"}
              </span>
              {unclassifiedCount > 0 && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#0F172A]"
                  title="Review unclassified products in /admin"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {unclassifiedCount}
                </Link>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
