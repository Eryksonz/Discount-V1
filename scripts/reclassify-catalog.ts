import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import postgres from "postgres";
import { classifyProduct } from "../src/lib/classify";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!);

  // 1. Load custom rules
  const customRuleRows = await sql`
    SELECT rule_id, category, subcategory, keywords, priority
    FROM custom_classification_rules
    ORDER BY priority ASC
  `;
  const customRules = customRuleRows.map((r) => ({
    ruleId: String(r.rule_id),
    category: String(r.category) as never,
    subcategory: String(r.subcategory),
    keywords: Array.isArray(r.keywords) ? (r.keywords as string[]) : [],
    priority: Number(r.priority),
  }));

  // 2. Reclassify non-manual products whose classification changes under new rules
  const rows = await sql`
    SELECT id, brand_slug, name, raw_breadcrumb, category, subcategory, classification_status, matched_rule_id
    FROM products
    WHERE classification_status != 'manual'
  `;

  let updatedCount = 0;
  let movedToPolos = 0;

  for (const r of rows) {
    const res = classifyProduct(
      {
        title: String(r.name),
        breadcrumb: String(r.raw_breadcrumb ?? ""),
        brandSlug: String(r.brand_slug),
      },
      customRules
    );

    const nextCategory = res.category ?? null;
    const nextSubcategory = res.subcategory ?? null;
    const nextStatus = res.status;
    const nextRuleId = res.matchedRuleId ?? null;

    if (
      nextCategory !== r.category ||
      nextSubcategory !== r.subcategory ||
      nextStatus !== r.classification_status ||
      nextRuleId !== r.matched_rule_id
    ) {
      await sql`
        UPDATE products
        SET
          category = ${nextCategory},
          subcategory = ${nextSubcategory},
          occasions = ${JSON.stringify(res.occasions)}::jsonb,
          classification_status = ${nextStatus},
          matched_rule_id = ${nextRuleId}
        WHERE id = ${String(r.id)}
      `;
      updatedCount += 1;
      if (nextCategory === "polos" && r.category !== "polos") {
        movedToPolos += 1;
      }
    }
  }

  // 3. Clean any em dashes in stored deal_blurb or data_note
  const cleanedBlurbs = await sql`
    UPDATE products
    SET
      deal_blurb = REPLACE(deal_blurb, '—', ', '),
      data_note = CASE WHEN data_note IS NOT NULL THEN REPLACE(data_note, '—', ', ') ELSE NULL END
    WHERE deal_blurb LIKE '%—%' OR data_note LIKE '%—%'
    RETURNING id
  `;

  // 4. Reset transient circuit breaker on bonobos so scheduled crawls can resume cleanly
  await sql`
    UPDATE brands
    SET circuit_state = 'closed', consecutive_errors = 0
    WHERE slug = 'bonobos' AND circuit_state = 'open'
  `;

  const counts = await sql`
    SELECT
      count(*) FILTER (WHERE classification_status IN ('classified','manual'))::int AS total_pub,
      count(*) FILTER (WHERE classification_status IN ('classified','manual') AND category = 'polos')::int AS polos_total,
      count(*) FILTER (WHERE classification_status IN ('classified','manual') AND subcategory = 'Collared Short-Sleeve')::int AS collared_ss,
      count(*) FILTER (WHERE classification_status = 'unclassified')::int AS unclassified_left
    FROM products
  `;

  console.log({
    scanned: rows.length,
    updatedCount,
    movedToPolos,
    cleanedEmDashRows: cleanedBlurbs.length,
    counts: counts[0],
  });

  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
