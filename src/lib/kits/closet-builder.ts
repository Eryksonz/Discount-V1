import {
  checkKitColorPairing,
  FORMALITY_RANK,
  type FormalityLevel,
  type KitSizeGroup,
  type KitSlotId,
} from "@config/kit-rules";
import { deriveProductFormality } from "@/lib/classify";
import { formatCurrency } from "@/lib/utils";
import {
  resolveAllowedNeutralColors,
  type KitCandidateProduct,
  type KitSizePreferences,
} from "./index";

export type ClosetRoleId = "starter" | "summer_analyst" | "first_year";
export type OfficeDressCode = "business_formal" | "business_casual" | "smart_casual";
export type StyleProfileId = "any" | "classic" | "performance" | "heritage";
export type ClosetSlotId = KitSlotId | "polo" | "tie";

export interface ClosetRoleMeta {
  id: ClosetRoleId;
  label: string;
  shortLabel: string;
  summary: string;
  defaultBudgetDollars: number;
  tips: readonly string[];
}

export const CLOSET_ROLES: readonly ClosetRoleMeta[] = [
  {
    id: "starter",
    label: "Starter Closet",
    shortLabel: "Starter",
    summary: "Campus recruiting, coffee chats, and superday interviews.",
    defaultBudgetDollars: 650,
    tips: [
      "Start with solid navy tailoring and crisp white or light blue shirts before buying patterns.",
      "Spend on tailoring fit first: a well-fitted $300 jacket beats an untailored $1,000 suit.",
      "Match belt leather to shoe leather (black with black, dark brown with brown).",
    ],
  },
  {
    id: "summer_analyst",
    label: "Summer Analyst",
    shortLabel: "Summer Analyst",
    summary: "10-week internship rotation built for summer commutes and cold office AC.",
    defaultBudgetDollars: 1100,
    tips: [
      "Wear a full suit and tie on Day 1, then match the floor by Day 3.",
      "Keep a blazer and conservative silk tie at your desk for last-minute client meetings.",
      "Rotate at least 2 pairs of leather shoes and 5+ dress shirts so leather dries and laundry waits for the weekend.",
    ],
  },
  {
    id: "first_year",
    label: "First-Year Analyst",
    shortLabel: "First-Year",
    summary: "Full-time 5-day desk and client rotation built to last across seasons.",
    defaultBudgetDollars: 1800,
    tips: [
      "Build around 2 suits (navy and charcoal, not black) plus extra wool trousers, since pants wear out twice as fast at a desk.",
      "Stick to non-iron cotton or crisp poplin shirts in white and light blue; replace collared shirts once collars fray.",
      "Invest in Goodyear-welted shoes (black cap-toe oxford plus dark brown loafer or suede boot) with cedar shoe trees.",
    ],
  },
] as const;

export interface DressCodeMeta {
  id: OfficeDressCode;
  label: string;
  summary: string;
}

export const OFFICE_DRESS_CODES: readonly DressCodeMeta[] = [
  {
    id: "business_formal",
    label: "Business Formal",
    summary: "IB, elite boutique, or law: suit/blazer, dress shirt, wool trousers, oxfords, silk tie.",
  },
  {
    id: "business_casual",
    label: "Business Casual",
    summary: "Corporate finance, consulting, or asset mgmt: blazer, dress shirt/OCBD, trousers, quarter-zip, loafers.",
  },
  {
    id: "smart_casual",
    label: "Smart Casual & Golf-Office",
    summary: "Modern office, Fridays, or client golf: polo, button-down, performance chinos, quarter-zip, loafers.",
  },
] as const;

export const STYLE_PROFILE_BRANDS: Record<StyleProfileId, { label: string; summary: string; brands: readonly string[] }> = {
  any: {
    label: "All 30 Brands",
    summary: "Best deals across every tracked brand",
    brands: [],
  },
  classic: {
    label: "Classic Tailoring",
    summary: "Brooks Brothers, Ledbury, Bonobos, Shibumi, Meermin, Beckett Simonon",
    brands: [
      "brooks-brothers",
      "ledbury",
      "bonobos",
      "shibumi-firenze",
      "meermin",
      "beckett-simonon",
      "trickers",
    ],
  },
  performance: {
    label: "Performance & Golf-Office",
    summary: "Holderness & Bourne, B. Draddy, Vineyard Vines, Twillory, State & Liberty, Rhoback",
    brands: [
      "holderness-bourne",
      "b-draddy",
      "vineyard-vines",
      "twillory",
      "state-and-liberty",
      "rhoback",
      "johnnie-o",
      "collars-and-co",
      "southern-tide",
      "greyson",
      "linksoul",
      "stitch-golf",
      "bad-birdie",
    ],
  },
  heritage: {
    label: "Heritage Menswear & Boots",
    summary: "Grant Stone, Meermin, Thursday Boots, R.M. Williams, Taylor Stitch, Faherty",
    brands: [
      "grant-stone",
      "meermin",
      "thursday-boots",
      "rm-williams",
      "taylor-stitch",
      "faherty",
      "trickers",
      "duck-head",
      "gh-bass",
      "shibumi-firenze",
    ],
  },
};

export interface ClosetSurveyInput {
  role: ClosetRoleId;
  dressCode: OfficeDressCode;
  budgetDollars: number;
  sizes?: KitSizePreferences;
  preferredBrands?: string[];
  strictBrandsOnly?: boolean;
  styleProfile?: StyleProfileId;
  dealsOnly?: boolean;
  alreadyOwn?: ClosetSlotId[];
}

interface BlueprintSlotSpec {
  id: ClosetSlotId;
  label: string;
  targetQtyByRole: Record<ClosetRoleId, string>;
  why: string;
  required: boolean;
  categories: readonly string[];
  allowedSubcategories?: readonly string[];
  excludeSubcategories?: readonly string[];
  sizeGroup: KitSizeGroup | "none";
  minFormality: FormalityLevel;
  allowedPalette: readonly string[];
  /** Relative share of remaining budget used to guide initial allocation */
  budgetWeight: number;
}

const SLOT_SPECS: Record<ClosetSlotId, BlueprintSlotSpec> = {
  tailoring: {
    id: "tailoring",
    label: "Suit or Blazer",
    targetQtyByRole: {
      starter: "1 navy suit or blazer",
      summer_analyst: "1 navy suit/blazer (Day 1 + desk go-bag)",
      first_year: "2 suits (navy + charcoal)",
    },
    why: "Solid navy or charcoal tailoring anchors Day 1, superdays, and surprise client meetings.",
    required: true,
    categories: ["suits", "blazers-sport-coats"],
    excludeSubcategories: ["Tuxedo"],
    sizeGroup: "jacket",
    minFormality: "medium",
    allowedPalette: ["Navy", "Charcoal", "Gray"],
    budgetWeight: 0.34,
  },
  shirt: {
    id: "shirt",
    label: "Dress Shirt / OCBD",
    targetQtyByRole: {
      starter: "3 shirts (white + light blue)",
      summer_analyst: "5 to 6 shirts (full workweek)",
      first_year: "6 to 7 shirts (white + light blue)",
    },
    why: "Crisp white and light blue spread-collar shirts carry every weekday without mid-week laundry.",
    required: true,
    categories: ["dress-shirts-ocbds"],
    sizeGroup: "top",
    minFormality: "medium",
    allowedPalette: ["White", "Light Blue", "Blue", "Navy", "Gray", "Light Pink"],
    budgetWeight: 0.14,
  },
  polo: {
    id: "polo",
    label: "Office / Golf Polo",
    targetQtyByRole: {
      starter: "2 solid polos",
      summer_analyst: "3 breathable polos",
      first_year: "3 to 4 structured polos",
    },
    why: "A crisp collar polo works for smart-casual desks, summer Fridays, and client golf outings.",
    required: true,
    categories: ["polos"],
    sizeGroup: "top",
    minFormality: "low",
    allowedPalette: ["Navy", "White", "Light Blue", "Blue", "Gray", "Charcoal", "Forest Green", "Olive", "Slate", "Burgundy"],
    budgetWeight: 0.14,
  },
  trousers: {
    id: "trousers",
    label: "Trousers / Chinos",
    targetQtyByRole: {
      starter: "2 pairs (charcoal + navy/khaki)",
      summer_analyst: "3 lightweight pairs",
      first_year: "4 wool trousers (charcoal, mid-grey, navy)",
    },
    why: "Trousers wear out twice as fast as jackets from long desk hours; neutral wool or tailored chinos pair with everything.",
    required: true,
    categories: ["chinos-dress-pants", "performance-trousers"],
    sizeGroup: "bottom",
    minFormality: "medium",
    allowedPalette: ["Navy", "Charcoal", "Gray", "Light Gray", "Black", "Tan", "Khaki", "Stone", "Olive"],
    budgetWeight: 0.18,
  },
  layer: {
    id: "layer",
    label: "Office Layer",
    targetQtyByRole: {
      starter: "1 quarter-zip or crewneck",
      summer_analyst: "1 to 2 lightweight knits (office AC)",
      first_year: "2 merino/cashmere layers",
    },
    why: "A clean quarter-zip or fine merino sweater handles freezing office AC and business-casual Fridays.",
    required: true,
    categories: ["quarter-zips-pullovers"],
    sizeGroup: "top",
    minFormality: "medium",
    allowedPalette: ["Navy", "Charcoal", "Gray", "Light Gray", "Black", "Cream", "Oatmeal", "Stone", "Tan", "Olive", "Forest Green", "Burgundy", "Blue"],
    budgetWeight: 0.16,
  },
  shoes: {
    id: "shoes",
    label: "Dress Shoes / Loafers",
    targetQtyByRole: {
      starter: "1 versatile pair (black or dark brown)",
      summer_analyst: "2 pairs to rotate (oxford + loafer)",
      first_year: "2 to 3 Goodyear-welted pairs",
    },
    why: "Alternating leather shoes lets moisture dry out between wears and doubles their lifespan.",
    required: true,
    categories: ["shoes-belts"],
    allowedSubcategories: ["Oxford Dress Shoe", "Derby / Monk Strap", "Penny Loafer"],
    sizeGroup: "shoes",
    minFormality: "medium",
    allowedPalette: ["Black", "Brown", "Dark Brown", "Cognac", "Tan"],
    budgetWeight: 0.28,
  },
  belt: {
    id: "belt",
    label: "Dress Belt",
    targetQtyByRole: {
      starter: "1 leather belt matched to shoes",
      summer_analyst: "1 to 2 belts (black + brown)",
      first_year: "2 leather belts (black + dark brown)",
    },
    why: "Keep the buckle subtle and match the leather family directly to your shoes.",
    required: false,
    categories: ["shoes-belts"],
    allowedSubcategories: ["Dress Belt"],
    sizeGroup: "belt",
    minFormality: "medium",
    allowedPalette: ["Black", "Brown", "Dark Brown", "Cognac", "Tan"],
    budgetWeight: 0.08,
  },
  tie: {
    id: "tie",
    label: "Silk Tie",
    targetQtyByRole: {
      starter: "1 conservative tie (navy or burgundy)",
      summer_analyst: "2 ties (Day 1 + desk backup)",
      first_year: "3 to 4 silk ties (solid, madder, repp)",
    },
    why: "Skip shiny polyester; one quality silk tie in navy or burgundy covers Day 1 and client pitches.",
    required: false,
    categories: ["ties-pocket-squares"],
    allowedSubcategories: ["Silk Tie", "Grenadine Tie"],
    sizeGroup: "none",
    minFormality: "medium",
    allowedPalette: ["Navy", "Burgundy", "Forest Green", "Blue", "Brown", "Dark Brown", "Charcoal", "Black", "Gold", "Gray"],
    budgetWeight: 0.09,
  },
};

function getSlotsForDressCode(dressCode: OfficeDressCode): ClosetSlotId[] {
  switch (dressCode) {
    case "business_formal":
      return ["tailoring", "shirt", "trousers", "shoes", "tie", "belt", "layer"];
    case "smart_casual":
      return ["polo", "shirt", "trousers", "layer", "shoes", "belt"];
    case "business_casual":
    default:
      return ["tailoring", "shirt", "trousers", "layer", "shoes", "belt", "tie"];
  }
}

export interface ClosetSlotRecommendation {
  slotId: ClosetSlotId;
  label: string;
  targetQty: string;
  why: string;
  required: boolean;
  categories: readonly string[];
  status: "filled" | "insufficient_inventory" | "over_budget";
  eligibleCount: number;
  item: KitCandidateProduct | null;
  matchedColor: string | null;
  alternatives: Array<{
    item: KitCandidateProduct;
    matchedColor: string;
  }>;
  note: string;
}

export interface BuiltTailoredCloset {
  survey: {
    role: ClosetRoleMeta;
    dressCode: DressCodeMeta;
    budgetCents: number;
    styleProfile: StyleProfileId;
    preferredBrands: string[];
    strictBrandsOnly: boolean;
    dealsOnly: boolean;
    alreadyOwn: ClosetSlotId[];
    sizes: KitSizePreferences;
  };
  slots: ClosetSlotRecommendation[];
  filledCount: number;
  totalSlots: number;
  totalPriceCents: number;
  totalOriginalPriceCents: number;
  totalSavingsCents: number;
  remainingBudgetCents: number;
  averageDealScore: number;
  brandCounts: Record<string, number>;
}

function matchesSize(sizes: string[], requested?: string): boolean {
  const target = requested?.trim().toUpperCase();
  if (!target) return true;
  if (sizes.length === 0) return false;
  return sizes.some((s) => s.trim().toUpperCase() === target);
}

function getSizeForGroup(group: KitSizeGroup | "none", prefs: KitSizePreferences): string | undefined {
  switch (group) {
    case "jacket":
      return prefs.jacketSize;
    case "top":
      return prefs.topSize;
    case "bottom":
      return prefs.bottomSize;
    case "shoes":
      return prefs.shoeSize ?? prefs.footwearSize;
    case "belt":
      return prefs.beltSize;
    case "none":
      return undefined;
  }
}

function getEffectivePalette(
  slotId: ClosetSlotId,
  dressCode: OfficeDressCode,
  role: ClosetRoleId
): readonly string[] {
  if (slotId === "shirt" && (dressCode === "business_formal" || role !== "starter")) {
    return ["White", "Light Blue"];
  }
  if (slotId === "trousers" && dressCode === "business_formal") {
    return ["Navy", "Charcoal", "Gray", "Light Gray", "Black"];
  }
  if (slotId === "shoes" && dressCode === "business_formal") {
    return ["Black", "Brown", "Dark Brown"];
  }
  if (slotId === "belt" && dressCode === "business_formal") {
    return ["Black", "Brown", "Dark Brown"];
  }
  return SLOT_SPECS[slotId].allowedPalette;
}

function getEffectiveMinFormality(
  slotId: ClosetSlotId,
  dressCode: OfficeDressCode,
  role: ClosetRoleId
): FormalityLevel {
  if (dressCode === "business_formal") {
    if (slotId === "tailoring" || slotId === "shirt" || slotId === "shoes") return "high";
    if (slotId === "trousers" && role === "first_year") return "high";
  }
  if (dressCode === "business_casual") {
    if (slotId === "shirt") return "high";
    if (slotId === "tailoring" && role === "first_year") return "high";
  }
  if (dressCode === "smart_casual") {
    if (slotId === "shirt" || slotId === "trousers" || slotId === "polo") return "low";
  }
  return SLOT_SPECS[slotId].minFormality;
}

export function buildTailoredCloset(
  products: KitCandidateProduct[],
  input: ClosetSurveyInput
): BuiltTailoredCloset {
  const roleMeta = CLOSET_ROLES.find((r) => r.id === input.role) ?? CLOSET_ROLES[1];
  const dressCodeMeta =
    OFFICE_DRESS_CODES.find((d) => d.id === input.dressCode) ?? OFFICE_DRESS_CODES[1];
  const budgetDollars = Math.max(200, Math.min(10000, Math.round(input.budgetDollars || roleMeta.defaultBudgetDollars)));
  const budgetCents = budgetDollars * 100;
  const sizes = input.sizes ?? {};
  const styleProfile: StyleProfileId = input.styleProfile ?? "any";
  const alreadyOwn = input.alreadyOwn ?? [];
  const ownedSet = new Set<ClosetSlotId>(alreadyOwn);
  const dealsOnly = Boolean(input.dealsOnly);

  const explicitBrands = new Set(input.preferredBrands ?? []);
  const profileBrands = new Set(STYLE_PROFILE_BRANDS[styleProfile]?.brands ?? []);
  const strictBrandsOnly = Boolean(input.strictBrandsOnly && explicitBrands.size > 0);

  const slotIds = getSlotsForDressCode(input.dressCode).filter((id) => !ownedSet.has(id));
  const tierForColorCheck =
    input.dressCode === "business_formal" && input.role === "first_year" ? "full_time" : "intern";

  interface ScoredCandidate {
    product: KitCandidateProduct;
    allowedColors: string[];
    rankScore: number;
  }

  // Build filtered, scored candidate pools per slot
  const pools = slotIds.map((slotId) => {
    const spec = SLOT_SPECS[slotId];
    const reqSize = getSizeForGroup(spec.sizeGroup, sizes);
    const minFormality = getEffectiveMinFormality(slotId, input.dressCode, input.role);
    const minFormalityRank = FORMALITY_RANK[minFormality];
    const allowedPalette = getEffectivePalette(slotId, input.dressCode, input.role);

    const eligible: ScoredCandidate[] = [];
    for (const p of products) {
      if (!p.inStock || p.currentPriceCents <= 0) continue;
      if (/\b(add[- ]?on|extended\s+sizes?|gift\s*card|tuxedo)\b/i.test(p.name)) continue;
      if (/^\[W\]\s*/i.test(p.name)) continue;
      if (slotId === "tie" && /\bbow\s*tie\b/i.test(p.name)) continue;
      if (dealsOnly && p.originalPriceCents <= p.currentPriceCents) continue;
      if (strictBrandsOnly && !explicitBrands.has(p.brandSlug)) continue;
      if (!p.category || !spec.categories.includes(p.category)) continue;
      if (spec.allowedSubcategories && (!p.subcategory || !spec.allowedSubcategories.includes(p.subcategory))) {
        continue;
      }
      if (spec.excludeSubcategories && p.subcategory && spec.excludeSubcategories.includes(p.subcategory)) {
        continue;
      }
      // For Business Formal shoes, keep out casual nubuck/suede loafers and prefer smooth leather oxfords/derbies/loafers
      if (
        slotId === "shoes" &&
        input.dressCode === "business_formal" &&
        /\b(nubuck|suede|canvas|espadrille|driver|boat)\b/i.test(p.name)
      ) {
        continue;
      }
      if (!matchesSize(p.sizes, reqSize)) continue;

      const { formalityScore } = deriveProductFormality({
        category: p.category,
        subcategory: p.subcategory,
        title: p.name,
      });
      if (formalityScore < minFormalityRank) continue;

      const allowedColors = resolveAllowedNeutralColors(p, allowedPalette);
      if (allowedColors.length === 0) continue;

      // Compute tailored ranking score: deal score + discount bonus + brand/style preference boost
      const discountPct =
        p.originalPriceCents > p.currentPriceCents
          ? ((p.originalPriceCents - p.currentPriceCents) / p.originalPriceCents) * 100
          : 0;
      const explicitBoost = explicitBrands.has(p.brandSlug) ? 35 : 0;
      const profileBoost = profileBrands.has(p.brandSlug) ? 14 : 0;
      const imageBoost = p.imageUrl ? 6 : 0;
      const rankScore = p.dealScore + Math.min(20, discountPct * 0.4) + explicitBoost + profileBoost + imageBoost;

      eligible.push({ product: p, allowedColors, rankScore });
    }

    eligible.sort(
      (a, b) =>
        b.rankScore - a.rankScore ||
        a.product.currentPriceCents - b.product.currentPriceCents ||
        a.product.id.localeCompare(b.product.id)
    );

    return { slotId, spec, reqSize, minFormality, eligible };
  });

  // Compute minimum feasible cost per slot so earlier picks reserve enough budget for remaining required slots
  const minPriceByIndex = pools.map((pool) =>
    pool.eligible.length > 0
      ? Math.min(...pool.eligible.map((c) => c.product.currentPriceCents))
      : 0
  );

  const chosenColors: Partial<Record<KitSlotId, string>> = {};
  const brandCounts: Record<string, number> = {};
  const maxPerBrand = strictBrandsOnly && explicitBrands.size <= 2 ? 7 : 3;

  let spentCents = 0;
  const selections: Array<{
    pool: (typeof pools)[number];
    picked: { item: KitCandidateProduct; color: string } | null;
    alternatives: Array<{ item: KitCandidateProduct; matchedColor: string }>;
  }> = [];

  for (let i = 0; i < pools.length; i++) {
    const pool = pools[i];
    if (pool.eligible.length === 0) {
      selections.push({ pool, picked: null, alternatives: [] });
      continue;
    }

    // Reserve minimum cost for remaining required slots so an expensive jacket doesn't starve shirts/shoes
    let reservedForRest = 0;
    for (let j = i + 1; j < pools.length; j++) {
      if (pools[j].spec.required && pools[j].eligible.length > 0) {
        reservedForRest += minPriceByIndex[j];
      }
    }

    const maxAllowedForSlot = Math.max(0, budgetCents - spentCents - reservedForRest);

    // Filter to candidates that fit budget, brand cap, and color harmony
    const compatible: Array<{ cand: ScoredCandidate; color: string }> = [];
    for (const cand of pool.eligible) {
      if (cand.product.currentPriceCents > maxAllowedForSlot) continue;
      if ((brandCounts[cand.product.brandSlug] ?? 0) >= maxPerBrand) continue;

      let validColor: string | null = null;
      for (const color of cand.allowedColors) {
        if (pool.slotId === "polo" || pool.slotId === "tie") {
          validColor = color;
          break;
        }
        const testColors = { ...chosenColors, [pool.slotId]: color };
        if (checkKitColorPairing(testColors, tierForColorCheck).ok) {
          validColor = color;
          break;
        }
      }
      if (!validColor) continue;

      compatible.push({ cand, color: validColor });
    }

    if (compatible.length === 0) {
      selections.push({ pool, picked: null, alternatives: [] });
      continue;
    }

    // Soft budget pacing: prefer items within 1.5x of this slot's target share if available, otherwise cheapest compatible
    const remainingWeight = pools
      .slice(i)
      .filter((p) => p.eligible.length > 0)
      .reduce((acc, p) => acc + p.spec.budgetWeight, 0);
    const targetShareCents =
      remainingWeight > 0
        ? Math.round(((budgetCents - spentCents) * pool.spec.budgetWeight) / remainingWeight)
        : maxAllowedForSlot;

    const paced = compatible.filter((c) => c.cand.product.currentPriceCents <= targetShareCents * 1.45);
    const pickPool = paced.length > 0 ? paced : [...compatible].sort(
      (a, b) => a.cand.product.currentPriceCents - b.cand.product.currentPriceCents
    );

    const winner = pickPool[0];
    spentCents += winner.cand.product.currentPriceCents;
    brandCounts[winner.cand.product.brandSlug] = (brandCounts[winner.cand.product.brandSlug] ?? 0) + 1;
    if (pool.slotId !== "polo" && pool.slotId !== "tie") {
      chosenColors[pool.slotId] = winner.color;
    }

    // Pick up to 3 diverse runner-up alternatives so the user can swap live
    const alternatives: Array<{ item: KitCandidateProduct; matchedColor: string }> = [];
    const seenAltIds = new Set<string>([winner.cand.product.id]);
    const seenAltBrands = new Set<string>([winner.cand.product.brandSlug]);

    // First pass: prefer different brands for variety
    for (const c of compatible) {
      if (alternatives.length >= 3) break;
      if (seenAltIds.has(c.cand.product.id)) continue;
      if (seenAltBrands.has(c.cand.product.brandSlug)) continue;
      seenAltIds.add(c.cand.product.id);
      seenAltBrands.add(c.cand.product.brandSlug);
      alternatives.push({ item: c.cand.product, matchedColor: c.color });
    }
    // Second pass: fill remaining up to 3 regardless of brand
    for (const c of compatible) {
      if (alternatives.length >= 3) break;
      if (seenAltIds.has(c.cand.product.id)) continue;
      seenAltIds.add(c.cand.product.id);
      alternatives.push({ item: c.cand.product, matchedColor: c.color });
    }

    selections.push({
      pool,
      picked: { item: winner.cand.product, color: winner.color },
      alternatives,
    });
  }

  let totalPriceCents = 0;
  let totalOriginalPriceCents = 0;
  let totalScore = 0;
  let filledCount = 0;

  const slots: ClosetSlotRecommendation[] = selections.map(({ pool, picked, alternatives }) => {
    const targetQty = pool.spec.targetQtyByRole[input.role];
    if (picked) {
      filledCount += 1;
      totalPriceCents += picked.item.currentPriceCents;
      totalOriginalPriceCents += Math.max(picked.item.originalPriceCents, picked.item.currentPriceCents);
      totalScore += picked.item.dealScore;
      return {
        slotId: pool.slotId,
        label: pool.spec.label,
        targetQty,
        why: pool.spec.why,
        required: pool.spec.required,
        categories: pool.spec.categories,
        status: "filled",
        eligibleCount: pool.eligible.length,
        item: picked.item,
        matchedColor: picked.color,
        alternatives,
        note: `${picked.color} · Deal Score ${picked.item.dealScore}/100`,
      };
    }

    const sizeMsg = pool.reqSize ? ` in size ${pool.reqSize.toUpperCase()}` : "";
    if (pool.eligible.length === 0) {
      return {
        slotId: pool.slotId,
        label: pool.spec.label,
        targetQty,
        why: pool.spec.why,
        required: pool.spec.required,
        categories: pool.spec.categories,
        status: "insufficient_inventory",
        eligibleCount: 0,
        item: null,
        matchedColor: null,
        alternatives: [],
        note: `No in-stock ${pool.spec.label.toLowerCase()} matched your filters${sizeMsg}. Try relaxing size, brand lock, or deals-only.`,
      };
    }

    return {
      slotId: pool.slotId,
      label: pool.spec.label,
      targetQty,
      why: pool.spec.why,
      required: pool.spec.required,
      categories: pool.spec.categories,
      status: "over_budget",
      eligibleCount: pool.eligible.length,
      item: null,
      matchedColor: null,
      alternatives: [],
      note: `Could not fit a ${pool.spec.label.toLowerCase()} inside your ${formatCurrency(budgetCents)} budget with color pairing (${pool.eligible.length} in-stock options available at higher budgets).`,
    };
  });

  return {
    survey: {
      role: roleMeta,
      dressCode: dressCodeMeta,
      budgetCents,
      styleProfile,
      preferredBrands: input.preferredBrands ?? [],
      strictBrandsOnly,
      dealsOnly,
      alreadyOwn,
      sizes,
    },
    slots,
    filledCount,
    totalSlots: slots.length,
    totalPriceCents,
    totalOriginalPriceCents,
    totalSavingsCents: Math.max(0, totalOriginalPriceCents - totalPriceCents),
    remainingBudgetCents: Math.max(0, budgetCents - totalPriceCents),
    averageDealScore: filledCount > 0 ? Math.round(totalScore / filledCount) : 0,
    brandCounts,
  };
}
