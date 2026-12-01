import { describe, expect, it } from "vitest";
import { computeStyleKey } from "../style-key";

describe("computeStyleKey", () => {
  it("collapses hyphen-delimited colorways (Faherty, Duck Head, Trickers, Southern Tide)", () => {
    expect(computeStyleKey("Beach Chino Pant - Abyss Navy")).toBe("beach chino pant");
    expect(computeStyleKey("Beach Chino Pant - Light Pine")).toBe("beach chino pant");
    expect(computeStyleKey("Atherton Down Quilted Jacket")).toBe("atherton down quilted jacket");
    expect(computeStyleKey("Atherton Down Quilted Jacket - Carbon Navy")).toBe(
      "atherton down quilted jacket"
    );
    expect(computeStyleKey("Adam Penny Loafer - Coffee Suede")).toBe("adam penny loafer");
    expect(computeStyleKey("Adam Penny Loafer - Navy Suede")).toBe("adam penny loafer");
  });

  it("collapses pipe, double-slash, colon, and 'in' colorways", () => {
    expect(computeStyleKey("Alpha M Bomber | Army Green")).toBe("alpha m bomber");
    expect(computeStyleKey("Alpha M Bomber | Black")).toBe("alpha m bomber");
    expect(computeStyleKey("AIR 3 Button Polo Solid // Black")).toBe("air 3 button polo");
    expect(computeStyleKey("AIR 3 Button Polo Solid // Navy")).toBe("air 3 button polo");
    expect(computeStyleKey("Auburn University Anderson Shirt: White")).toBe(
      "auburn university anderson shirt"
    );
    expect(computeStyleKey("The Abel Pant in Army Green")).toBe("the abel pant");
    expect(computeStyleKey("The Abel Pant in Camel")).toBe("the abel pant");
  });

  it("collapses Shibumi hand-rolled ties, Meermin widths, and Beckett Simonon Men's suffixes", () => {
    expect(computeStyleKey("40oz Ancient Madder Silk Tie - Brown - Hand-Rolled")).toBe(
      "40oz ancient madder silk tie"
    );
    expect(computeStyleKey("40oz Ancient Madder Silk Tie - Madder Blue - Hand-Rolled")).toBe(
      "40oz ancient madder silk tie"
    );
    expect(computeStyleKey("101198 - BLACK CALF - E")).toBe("101198");
    expect(computeStyleKey("101198 - DARK BROWN CALF - G")).toBe("101198");
    expect(computeStyleKey("Archie Belted Loafer - Men’s Pebbled Leather")).toBe(
      "archie belted loafer"
    );
    expect(computeStyleKey("Archie Belted Loafer - Men’s Water-Repellent Suede")).toBe(
      "archie belted loafer"
    );
    expect(computeStyleKey("Asher Oxfords - Suede - Men´s")).toBe("asher oxfords");
    expect(computeStyleKey("Asher Oxfords - Men´s")).toBe("asher oxfords");
  });

  it("collapses trailing color words when a garment noun precedes them (Collars & Co)", () => {
    expect(computeStyleKey("Alta Wool Down Knit Jacket Light Grey")).toBe(
      "alta wool down knit jacket"
    );
    expect(computeStyleKey("Alta Wool Down Knit Jacket Navy")).toBe("alta wool down knit jacket");
  });

  it("keeps distinct garments separate when a delimiter precedes a garment noun", () => {
    expect(computeStyleKey("2025 PGA Championship | Cool Glaser Polo")).not.toBe(
      computeStyleKey("2025 PGA Championship | Cool Hand Luke Polo")
    );
    expect(computeStyleKey("Air Force - Coach's Shacket - AF Interlock - Charcoal")).not.toBe(
      computeStyleKey("Air Force - Quilted Shacket - Interlock - Black")
    );
    expect(computeStyleKey("G.H.BASS for Buck Mason - Larson Weejuns Loafer")).toBe(
      "g.h.bass for buck mason - larson weejuns loafer"
    );
  });
});
