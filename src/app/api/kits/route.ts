import { NextResponse } from "next/server";
import {
  buildInterviewKit,
  type BudgetTierId,
  type KitSizePreferences,
} from "@/lib/kits";
import {
  buildTailoredCloset,
  type ClosetRoleId,
  type ClosetSlotId,
  type OfficeDressCode,
  type StyleProfileId,
} from "@/lib/kits/closet-builder";
import { loadKitCandidates } from "@/lib/kits/loader";

export const dynamic = "force-dynamic";

const VALID_ROLES = new Set<ClosetRoleId>(["starter", "summer_analyst", "first_year"]);
const VALID_DRESS_CODES = new Set<OfficeDressCode>([
  "business_formal",
  "business_casual",
  "smart_casual",
]);
const VALID_STYLE_PROFILES = new Set<StyleProfileId>(["any", "classic", "performance", "heritage"]);
const VALID_SLOTS = new Set<ClosetSlotId>([
  "tailoring",
  "shirt",
  "polo",
  "trousers",
  "layer",
  "shoes",
  "belt",
  "tie",
]);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sizes: KitSizePreferences = {
      topSize: searchParams.get("topSize") || undefined,
      bottomSize: searchParams.get("bottomSize") || undefined,
      jacketSize: searchParams.get("jacketSize") || undefined,
      shoeSize: searchParams.get("shoeSize") || searchParams.get("footwearSize") || undefined,
      beltSize: searchParams.get("beltSize") || undefined,
    };

    const { candidates } = await loadKitCandidates();

    // New tailored closet survey mode
    if (searchParams.has("role") || searchParams.has("dressCode") || searchParams.has("budget")) {
      const roleRaw = searchParams.get("role") as ClosetRoleId | null;
      const role: ClosetRoleId = roleRaw && VALID_ROLES.has(roleRaw) ? roleRaw : "summer_analyst";

      const dressRaw = searchParams.get("dressCode") as OfficeDressCode | null;
      const dressCode: OfficeDressCode =
        dressRaw && VALID_DRESS_CODES.has(dressRaw) ? dressRaw : "business_casual";

      const styleRaw = searchParams.get("styleProfile") as StyleProfileId | null;
      const styleProfile: StyleProfileId =
        styleRaw && VALID_STYLE_PROFILES.has(styleRaw) ? styleRaw : "any";

      const budgetRaw = Number(searchParams.get("budget"));
      const budgetDollars =
        Number.isFinite(budgetRaw) && budgetRaw >= 200 ? Math.round(budgetRaw) : 1100;

      const preferredBrands = (searchParams.get("preferredBrands") ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const alreadyOwn = (searchParams.get("alreadyOwn") ?? "")
        .split(",")
        .map((s) => s.trim() as ClosetSlotId)
        .filter((s) => VALID_SLOTS.has(s));

      const strictBrandsOnly = searchParams.get("strictBrands") === "true";
      const dealsOnly = searchParams.get("dealsOnly") === "true";

      const closet = buildTailoredCloset(candidates, {
        role,
        dressCode,
        budgetDollars,
        sizes,
        preferredBrands,
        strictBrandsOnly,
        styleProfile,
        dealsOnly,
        alreadyOwn,
      });

      return NextResponse.json(closet);
    }

    // Backward-compatible legacy tier mode
    const tierParam = (searchParams.get("tier") ?? "intern") as BudgetTierId;
    const tierId: BudgetTierId =
      tierParam === "student" || tierParam === "intern" || tierParam === "full_time"
        ? tierParam
        : "intern";

    const kit = buildInterviewKit(candidates, { tierId, sizes, maxItemsPerBrand: 3 });

    return NextResponse.json(kit);
  } catch (err) {
    console.error("[GET /api/kits] Error:", err);
    return NextResponse.json(
      { error: "Failed to build outfit recommendation" },
      { status: 500 }
    );
  }
}
