import { describe, expect, it } from "vitest";
import type { KitCandidateProduct } from "../index";
import { buildTailoredCloset } from "../closet-builder";

function makeItem(overrides: Partial<KitCandidateProduct> & { id: string }): KitCandidateProduct {
  return {
    slug: overrides.id,
    brandSlug: "bonobos",
    brandName: "Bonobos",
    brandCode: "BNBS",
    name: `Sample ${overrides.id}`,
    category: "dress-shirts-ocbds",
    subcategory: "Non-Iron Dress Shirt",
    currentPriceCents: 9000,
    originalPriceCents: 13000,
    median90dCents: 12000,
    pctBelowMedian: 25,
    dealScore: 80,
    dealLabel: "Real deal",
    inStock: true,
    colors: ["White"],
    sizes: ["M", "L", "32x32", "40R", "10", "34"],
    imageUrl: "https://cdn.shopify.com/sample.jpg",
    productUrl: "https://bonobos.com/products/sample",
    ...overrides,
  };
}

const SAMPLE_CATALOG: KitCandidateProduct[] = [
  makeItem({ id: "suit-1", brandSlug: "brooks-brothers", brandName: "Brooks Brothers", category: "suits", subcategory: "Worsted Wool Suit", name: "Navy Wool Suit", colors: ["Navy"], currentPriceCents: 42000, originalPriceCents: 60000, dealScore: 90 }),
  makeItem({ id: "shirt-1", brandSlug: "ledbury", brandName: "Ledbury", category: "dress-shirts-ocbds", subcategory: "Non-Iron Dress Shirt", name: "White Poplin Dress Shirt", colors: ["White"], currentPriceCents: 9500, originalPriceCents: 14500, dealScore: 85 }),
  makeItem({ id: "shirt-2", brandSlug: "bonobos", brandName: "Bonobos", category: "dress-shirts-ocbds", subcategory: "OCBD", name: "Light Blue Oxford Shirt", colors: ["Light Blue"], currentPriceCents: 7500, originalPriceCents: 10000, dealScore: 82 }),
  makeItem({ id: "polo-1", brandSlug: "holderness-bourne", brandName: "Holderness & Bourne", category: "polos", subcategory: "Performance Polo", name: "Navy Performance Polo", colors: ["Navy"], currentPriceCents: 8000, originalPriceCents: 11000, dealScore: 86 }),
  makeItem({ id: "pant-1", brandSlug: "bonobos", brandName: "Bonobos", category: "chinos-dress-pants", subcategory: "Wool Dress Pant", name: "Charcoal Wool Dress Pant", colors: ["Charcoal"], currentPriceCents: 14000, originalPriceCents: 19500, dealScore: 88 }),
  makeItem({ id: "layer-1", brandSlug: "vineyard-vines", brandName: "Vineyard Vines", category: "quarter-zips-pullovers", subcategory: "Quarter-Zip", name: "Cashmere Quarter-Zip", colors: ["Navy"], currentPriceCents: 12000, originalPriceCents: 19800, dealScore: 92 }),
  makeItem({ id: "shoe-1", brandSlug: "meermin", brandName: "Meermin", category: "shoes-belts", subcategory: "Oxford Dress Shoe", name: "Black Calf Cap-Toe Oxford", colors: ["Black"], currentPriceCents: 21000, originalPriceCents: 25000, dealScore: 84 }),
  makeItem({ id: "belt-1", brandSlug: "grant-stone", brandName: "Grant Stone", category: "shoes-belts", subcategory: "Dress Belt", name: "Black Leather Dress Belt", colors: ["Black"], currentPriceCents: 7000, originalPriceCents: 9500, dealScore: 78 }),
  makeItem({ id: "tie-1", brandSlug: "shibumi-firenze", brandName: "Shibumi Firenze", category: "ties-pocket-squares", subcategory: "Silk Tie", name: "Navy Grenadine Silk Tie", colors: ["Navy"], currentPriceCents: 11000, originalPriceCents: 14000, dealScore: 85 }),
];

describe("buildTailoredCloset survey recommendation engine", () => {
  it("builds a complete Summer Analyst Business Formal rotation within budget and includes silk tie", () => {
    const res = buildTailoredCloset(SAMPLE_CATALOG, {
      role: "summer_analyst",
      dressCode: "business_formal",
      budgetDollars: 1400,
    });

    expect(res.filledCount).toBe(7);
    expect(res.totalPriceCents).toBeLessThanOrEqual(140_000);
    expect(res.slots.some((s) => s.slotId === "tie" && s.item?.brandSlug === "shibumi-firenze")).toBe(true);
    expect(res.slots.find((s) => s.slotId === "shirt")?.alternatives.length).toBeGreaterThanOrEqual(1);
  });

  it("skips pieces the user already owns and respects preferred brand boost", () => {
    const res = buildTailoredCloset(SAMPLE_CATALOG, {
      role: "starter",
      dressCode: "smart_casual",
      budgetDollars: 700,
      alreadyOwn: ["shoes", "belt"],
      preferredBrands: ["holderness-bourne"],
    });

    expect(res.slots.some((s) => s.slotId === "shoes")).toBe(false);
    expect(res.slots.some((s) => s.slotId === "belt")).toBe(false);
    expect(res.slots.find((s) => s.slotId === "polo")?.item?.brandSlug).toBe("holderness-bourne");
    expect(res.totalPriceCents).toBeLessThanOrEqual(70_000);
  });

  it("filters strictly by requested size for availability", () => {
    const res = buildTailoredCloset(SAMPLE_CATALOG, {
      role: "first_year",
      dressCode: "business_casual",
      budgetDollars: 1800,
      sizes: { shoeSize: "13" },
    });

    expect(res.slots.find((s) => s.slotId === "shoes")?.status).toBe("insufficient_inventory");
  });

  it("applies color theory: rejects loud/wack patterns, mismatched navy-on-navy separates, and beachwear", () => {
    const noisyCatalog: KitCandidateProduct[] = [
      ...SAMPLE_CATALOG,
      makeItem({ id: "wack-polo", brandSlug: "southern-tide", brandName: "Southern Tide", category: "polos", subcategory: "Performance Polo", name: "Driver Coral Key Plaid Printed Polo", colors: ["Navy"], currentPriceCents: 3500, dealScore: 99 }),
      makeItem({ id: "wack-tie", brandSlug: "duck-head", brandName: "Duck Head", category: "ties-pocket-squares", subcategory: "Silk Tie", name: "Serenity Blue Nautical Tie", colors: ["Navy"], currentPriceCents: 3000, dealScore: 99 }),
      makeItem({ id: "navy-pant", brandSlug: "bonobos", brandName: "Bonobos", category: "chinos-dress-pants", subcategory: "Wool Dress Pant", name: "Navy Wool Dress Pant", colors: ["Navy"], currentPriceCents: 6000, dealScore: 99 }),
      makeItem({ id: "beach-crew", brandSlug: "vineyard-vines", brandName: "Vineyard Vines", category: "quarter-zips-pullovers", subcategory: "Crewneck Sweater", name: "Folly Beach Garment-Dyed Crewneck", colors: ["Gray"], currentPriceCents: 4500, dealScore: 99 }),
    ];

    const formal = buildTailoredCloset(noisyCatalog, {
      role: "summer_analyst",
      dressCode: "business_formal",
      budgetDollars: 1400,
    });

    // Must reject navy-on-navy trouser (picks charcoal pant instead of higher-scored navy pant!)
    expect(formal.slots.find((s) => s.slotId === "trousers")?.item?.id).toBe("pant-1");
    // Must reject Serenity Blue Nautical tie (picks Shibumi grenadine silk tie!)
    expect(formal.slots.find((s) => s.slotId === "tie")?.item?.id).toBe("tie-1");
    // Must reject Folly Beach garment-dyed crewneck (picks cashmere quarter-zip!)
    expect(formal.slots.find((s) => s.slotId === "layer")?.item?.id).toBe("layer-1");
    expect(formal.colorStory).toContain("60-30-10 tailored palette");

    const smart = buildTailoredCloset(noisyCatalog, {
      role: "starter",
      dressCode: "smart_casual",
      budgetDollars: 900,
    });
    // Must reject Coral Key Plaid Printed Polo even in Smart Casual
    expect(smart.slots.find((s) => s.slotId === "polo")?.item?.id).toBe("polo-1");
  });
});
