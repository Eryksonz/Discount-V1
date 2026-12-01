import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "../query";

describe("parseSearchQuery", () => {
  it("resolves misspelled 'Vinyard vines quarter zip' into Vineyard Vines + quarter-zip", () => {
    const parsed = parseSearchQuery("Vinyard vines quarter zip");
    expect(parsed.matchedBrandSlugs).toEqual(["vineyard-vines"]);
    expect(parsed.termGroups).toHaveLength(1);
    expect(parsed.termGroups[0].label).toBe("quarter-zip");
    expect(parsed.termGroups[0].patterns).toContain("quarter zip");
    expect(parsed.termGroups[0].patterns).toContain("1/4 zip");
    expect(parsed.termGroups[0].categorySlugs).toContain("quarter-zips-pullovers");
    expect(parsed.wasNormalized).toBe(true);
    expect(parsed.interpretation).toBe("Vineyard Vines · quarter-zip");
  });

  it("handles brand abbreviations like 'vv qzip' and 'h&b 1/4 zip'", () => {
    const vv = parseSearchQuery("vv qzip");
    expect(vv.matchedBrandSlugs).toEqual(["vineyard-vines"]);
    expect(vv.termGroups[0].label).toBe("quarter-zip");

    const hb = parseSearchQuery("h&b 1/4 zip");
    expect(hb.matchedBrandSlugs).toEqual(["holderness-bourne"]);
    expect(hb.termGroups[0].label).toBe("quarter-zip");
  });

  it("handles typos in other brand names and strips generic menswear stopwords", () => {
    const ts = parseSearchQuery("mens taylor stich jacket");
    expect(ts.matchedBrandSlugs).toEqual(["taylor-stitch"]);
    expect(ts.termGroups.map((g) => g.label)).toEqual(["jacket"]);

    const jo = parseSearchQuery("johnny o polo");
    expect(jo.matchedBrandSlugs).toEqual(["johnnie-o"]);
    expect(jo.termGroups.map((g) => g.label)).toEqual(["polo"]);

    const bb = parseSearchQuery("brooks bros ocbd");
    expect(bb.matchedBrandSlugs).toEqual(["brooks-brothers"]);
    expect(bb.termGroups[0].patterns).toContain("oxford");
  });

  it("preserves general non-brand queries and fuzzy tokens", () => {
    const q = parseSearchQuery("navy cashmere quarter-zip");
    expect(q.matchedBrandSlugs).toEqual([]);
    expect(q.termGroups.map((g) => g.label)).toEqual(["quarter-zip", "navy", "cashmere"]);
    expect(q.termGroups[2].fuzzyToken).toBe("cashmere");
  });

  it("supports brand-only queries cleanly", () => {
    const q = parseSearchQuery("vinyard vines");
    expect(q.matchedBrandSlugs).toEqual(["vineyard-vines"]);
    expect(q.termGroups).toEqual([]);
  });
});
