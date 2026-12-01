import { getAlertsMode } from "@config/app";
import { WatchlistClient } from "@/components/WatchlistClient";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default function WatchlistPage() {
  const alertsMode = getAlertsMode();
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="watchlist" />
      <div className="flex-1">
        <WatchlistClient alertsMode={alertsMode} />
      </div>
      <SiteFooter />
    </div>
  );
}
