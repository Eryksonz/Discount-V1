/**
 * Computes a deterministic canonical style key for a product name so repeated
 * colorways / widths / fabric finishes of the same garment collapse into one
 * listing on the Deal Desk while preserving distinct styles.
 */

const GARMENT_NOUN_RE =
  /\b(polo|shirt|shirts|pullover|quarter[- ]?zip|1\/4[- ]?zip|half[- ]?zip|1\/2[- ]?zip|q[- ]?zip|sweater|crewneck|v[- ]?neck|hoodie|jacket|coat|overcoat|topcoat|trench|blazer|sport\s*coat|vest|pant|pants|chino|chinos|trouser|trousers|slack|slacks|short|shorts|suit|tuxedo|tie|ties|necktie|bowtie|bow\s*tie|belt|belts|loafer|loafers|boot|boots|oxford|oxfords|derby|derbies|brogue|brogues|monk|sneaker|sneakers|shoe|shoes|shacket|cardigan|turtleneck|henley|tee|t[- ]?shirt|pocket\s*square|scarf|pack|bag|bomber|parka|anorak|overshirt|workshirt|flannel|weejuns?)\b/i;

const COLOR_MODIFIERS = [
  "light",
  "dark",
  "deep",
  "pale",
  "soft",
  "bright",
  "heather",
  "heathered",
  "faded",
  "washed",
  "vintage",
  "classic",
  "brilliant",
  "midnight",
  "french",
  "royal",
  "steel",
  "marine",
  "ash",
  "warm",
  "cool",
  "dusty",
  "burnt",
  "muted",
  "true",
  "pure",
  "optic",
  "british",
  "new",
  "antique",
  "pebbled",
  "waxed",
  "water[- ]?repellent",
  "waterproof",
  "solid",
  "micro",
  "mini",
  "fine",
];

const COLOR_TOKENS = [
  "black",
  "white",
  "navy",
  "blue",
  "grey",
  "gray",
  "charcoal",
  "olive",
  "green",
  "khaki",
  "tan",
  "brown",
  "beige",
  "stone",
  "sand",
  "cream",
  "ivory",
  "ecru",
  "oatmeal",
  "camel",
  "cognac",
  "walnut",
  "chestnut",
  "mahogany",
  "espresso",
  "chocolate",
  "coffee",
  "earth",
  "cuoio",
  "havana",
  "burgundy",
  "maroon",
  "wine",
  "red",
  "crimson",
  "rust",
  "coral",
  "pink",
  "rose",
  "yellow",
  "gold",
  "mustard",
  "orange",
  "purple",
  "lilac",
  "lavender",
  "plum",
  "mint",
  "sage",
  "pine",
  "forest",
  "teal",
  "slate",
  "cobalt",
  "sky",
  "ice",
  "powder",
  "indigo",
  "denim",
  "silver",
  "taupe",
  "coyote",
  "pewter",
  "chalk",
  "bone",
  "moss",
  "spruce",
  "cedar",
  "terracotta",
  "ochre",
  "sienna",
  "copper",
  "bronze",
  "suede",
  "calf",
  "calfskin",
  "leather",
  "chromexcel",
  "cordovan",
  "nubuck",
  "plaid",
  "stripe",
  "striped",
  "check",
  "checked",
  "gingham",
  "twill",
  "herringbone",
  "windowpane",
  "square",
  "houndstooth",
  "floral",
  "print",
  "dot",
  "dots",
  "dotted",
  "madder",
  "beech",
];

const TRAILING_COLOR_PHRASE_RE = new RegExp(
  `\\s+(?:(?:${COLOR_MODIFIERS.join("|")}|${COLOR_TOKENS.join("|")}|&|and|with|\\/)(?:\\s+|$)){1,4}$`,
  "i"
);

function stripTrailingSeparatorVariant(input: string): string {
  // Match the LAST delimiter (" - ", " | ", " // ", ": ") so multi-part titles like
  // "Air Force - Coach's Shacket - Charcoal" only strip "- Charcoal" and keep the style intact.
  const sepRe = /^(.*?)(\s+(?:-|–|—|\||\/\/)\s+|:\s+)([^|]+)$/;
  const match = input.match(sepRe);
  if (!match) return input;

  const left = match[1].trim();
  const right = match[3].trim();

  // Never strip if the left side is too short (e.g. a brand prefix or year)
  if (left.length < 4) return input;

  // Never strip if the right side contains a garment noun (e.g. "2025 PGA Championship | Cool Glaser Polo"
  // or "G.H.BASS for Buck Mason - Larson Weejuns Loafer").
  if (GARMENT_NOUN_RE.test(right)) return input;

  return left;
}

export function computeStyleKey(rawName: string): string {
  let s = rawName
    .normalize("NFKC")
    .replace(/[’‘´`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

  if (!s) return "";

  // 1. Strip trailing finish / gender / width / sale markers
  s = s.replace(/\s*-\s*hand[- ]?rolled$/i, "");
  s = s.replace(/\s*-\s*men's(?:\s+[^-]+)?$/i, "");
  s = s.replace(/\s*-\s*(?:e|ee|eee|d|f|g|w|wide|narrow)$/i, "");
  s = s.replace(/\s+(?:final\s+)?sale$/i, "");
  s = s.trim();

  // 2. Strip trailing parenthetical colorway e.g. "Classic Polo (Navy)"
  const parenMatch = s.match(/^(.{8,}?)\s*\(([^)]+)\)$/);
  if (parenMatch && !GARMENT_NOUN_RE.test(parenMatch[2])) {
    s = parenMatch[1].trim();
  }

  // 3. Strip up to two trailing delimiter variant segments (" - Color", " | Color", " // Color", ": Color")
  for (let i = 0; i < 2; i++) {
    const next = stripTrailingSeparatorVariant(s);
    if (next === s) break;
    s = next;
  }

  // 4. Strip trailing " in <Color/Fabric>" (e.g., Taylor Stitch "The Abel Pant in Army Green")
  const inMatch = s.match(/^(.{8,}?)\s+in\s+([a-z0-9 &/'-]+)$/i);
  if (inMatch && !GARMENT_NOUN_RE.test(inMatch[2])) {
    s = inMatch[1].trim();
  }

  // 5. Strip trailing ", <Color>" (e.g., "Non-Iron Dress Shirt, White")
  const commaMatch = s.match(/^(.{8,}?),\s*([a-z0-9 &/'-]+)$/i);
  if (commaMatch && !GARMENT_NOUN_RE.test(commaMatch[2])) {
    s = commaMatch[1].trim();
  }

  // 6. Strip trailing standalone color/material tokens (e.g., "Alta Wool Down Knit Jacket Light Grey")
  const colorStripped = s.replace(TRAILING_COLOR_PHRASE_RE, "").trim();
  if (
    colorStripped.length >= 10 &&
    colorStripped !== s &&
    GARMENT_NOUN_RE.test(colorStripped)
  ) {
    s = colorStripped;
  }

  return s
    .toLowerCase()
    .replace(/["®™]/g, "")
    .replace(/[-:|/,]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
