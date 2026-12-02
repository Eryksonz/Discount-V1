import "dotenv/config";
import { config } from "dotenv";
config({ path: ".env.local", override: true });
import postgres from "postgres";

const SHOPIFY_CADENCE_HOURS = Number(process.env.SHOPIFY_CADENCE_HOURS ?? "5.5");
const SITEMAP_CADENCE_HOURS = Number(process.env.SITEMAP_CADENCE_HOURS ?? "23");

const SITEMAP_SLUGS = [
  "brooks-brothers",
  "vineyard-vines",
  "rhoback",
  "johnnie-o",
  "rm-williams",
];

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log("RUN_SHOPIFY=true");
    console.log("RUN_SITEMAP=false");
    return;
  }

  const sql = postgres(dbUrl, { ssl: "require", max: 1 });
  try {
    const [shopifyRow] = await sql`
      SELECT MAX(cr.finished_at) AS last_finished
      FROM crawl_runs cr
      JOIN brands b ON b.id = cr.brand_id
      WHERE cr.status = 'completed'
        AND NOT (b.slug = ANY(${SITEMAP_SLUGS}::text[]))
    `;

    const [sitemapRow] = await sql`
      SELECT MAX(cr.finished_at) AS last_finished
      FROM crawl_runs cr
      JOIN brands b ON b.id = cr.brand_id
      WHERE cr.status = 'completed'
        AND b.slug = ANY(${SITEMAP_SLUGS}::text[])
    `;

    const nowMs = Date.now();
    const shopifyAgeHrs = shopifyRow?.last_finished
      ? (nowMs - new Date(String(shopifyRow.last_finished)).getTime()) / 3_600_000
      : Infinity;
    const sitemapAgeHrs = sitemapRow?.last_finished
      ? (nowMs - new Date(String(sitemapRow.last_finished)).getTime()) / 3_600_000
      : Infinity;

    const runShopify = shopifyAgeHrs >= SHOPIFY_CADENCE_HOURS;
    const runSitemap = sitemapAgeHrs >= SITEMAP_CADENCE_HOURS;

    console.error(
      `[Crawl Gate] shopifyAge=${Number.isFinite(shopifyAgeHrs) ? shopifyAgeHrs.toFixed(2) : "inf"}h (need >=${SHOPIFY_CADENCE_HOURS}h -> ${runShopify}) | sitemapAge=${Number.isFinite(sitemapAgeHrs) ? sitemapAgeHrs.toFixed(2) : "inf"}h (need >=${SITEMAP_CADENCE_HOURS}h -> ${runSitemap})`
    );
    console.log(`RUN_SHOPIFY=${runShopify}`);
    console.log(`RUN_SITEMAP=${runSitemap}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error("[Crawl Gate] Error checking schedule, defaulting to run:", err);
  console.log("RUN_SHOPIFY=true");
  console.log("RUN_SITEMAP=false");
});
