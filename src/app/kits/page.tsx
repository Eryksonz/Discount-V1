import { Briefcase } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { InterviewKitsClient } from "@/components/InterviewKitsClient";
import { loadKitCandidates } from "@/lib/kits/loader";
import { buildInterviewKit } from "@/lib/kits";

export const dynamic = "force-dynamic";

export default async function InterviewKitsPage() {
  const { candidates, source, unclassifiedCount } = await loadKitCandidates();
  const initialKit = buildInterviewKit(candidates, { tierId: "intern", maxItemsPerBrand: 3 });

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
    top: collectSizes(["dress-shirts-ocbds", "quarter-zips-pullovers"]),
    bottom: collectSizes(["chinos-dress-pants", "performance-trousers"]),
    shoes: collectSizes(["shoes-belts"], ["Oxford Dress Shoe", "Derby / Monk Strap", "Penny Loafer"]),
    belt: collectSizes(["shoes-belts"], ["Dress Belt"]),
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader
        source={source}
        isDemoData={source !== "postgres"}
        unclassifiedCount={unclassifiedCount}
        activeNav="kits"
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <header className="space-y-1.5 border-b border-[#E2E8F0] pb-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            <Briefcase className="w-3.5 h-3.5" />
            Workwear Kits
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0F172A]">
            Outfit Builder
          </h1>
          <p className="text-sm text-[#475569]">
            Complete office outfits built automatically from live in-stock deals by budget and size.
          </p>
        </header>

        <InterviewKitsClient initialKit={initialKit} availableSizes={availableSizes} />
      </main>

      <SiteFooter />
    </div>
  );
}
