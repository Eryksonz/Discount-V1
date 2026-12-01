import { BRANDS } from "@config/brands";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { InterviewKitsClient } from "@/components/InterviewKitsClient";
import { buildTailoredCloset } from "@/lib/kits/closet-builder";
import { loadKitCandidates } from "@/lib/kits/loader";

export const dynamic = "force-dynamic";

export default async function InterviewKitsPage() {
  const { candidates } = await loadKitCandidates();
  const initialCloset = buildTailoredCloset(candidates, {
    role: "summer_analyst",
    dressCode: "business_casual",
    budgetDollars: 1100,
    styleProfile: "any",
  });

  const collectSizes = (cats: string[], subs?: string[]) => {
    const set = new Set<string>();
    for (const c of candidates) {
      if (c.category && cats.includes(c.category)) {
        if (subs && (!c.subcategory || !subs.includes(c.subcategory))) continue;
        for (const s of c.sizes) set.add(s);
      }
    }
    return Array.from(set).sort().slice(0, 40);
  };

  const availableSizes = {
    jacket: collectSizes(["suits", "blazers-sport-coats"]),
    top: collectSizes(["dress-shirts-ocbds", "quarter-zips-pullovers", "polos"]),
    bottom: collectSizes(["chinos-dress-pants", "performance-trousers"]),
    shoes: collectSizes(["shoes-belts"], ["Oxford Dress Shoe", "Derby / Monk Strap", "Penny Loafer"]),
    belt: collectSizes(["shoes-belts"], ["Dress Belt"]),
  };

  const brandCounts = new Map<string, number>();
  for (const c of candidates) {
    brandCounts.set(c.brandSlug, (brandCounts.get(c.brandSlug) ?? 0) + 1);
  }

  const availableBrands = BRANDS.filter(
    (b) => b.ingestionStatus === "active" && (brandCounts.get(b.slug) ?? 0) > 0
  )
    .map((b) => ({ slug: b.slug, name: b.name, count: brandCounts.get(b.slug) ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader activeNav="kits" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <header className="space-y-1 border-b border-[#E2E8F0] pb-4">
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Outfit Builder
          </h1>
          <p className="text-sm text-[#475569]">
            Answer a quick closet survey to get a Starter, Summer Analyst, or First-Year rotation built from live in-stock deals.
          </p>
        </header>

        <InterviewKitsClient
          initialCloset={initialCloset}
          availableSizes={availableSizes}
          availableBrands={availableBrands}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
