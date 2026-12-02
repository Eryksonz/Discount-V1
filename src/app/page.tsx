import { queryCatalogFeed } from "@/lib/catalog/repository";
import { DealFeedClient } from "@/components/DealFeedClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const shuffleSeed = Math.floor(Math.random() * 1_000_000) + 1;
  const initialData = await queryCatalogFeed({
    inStockOnly: true,
    sort: "score_desc",
    page: 1,
    pageSize: 24,
    shuffleSeed,
  });

  return <DealFeedClient initialData={initialData} />;
}
