import { BRANDS } from "@config/brands";

export interface SearchTermGroup {
  /** Normalized display label for this concept/token */
  label: string;
  /** Literal substrings / normalized phrases (OR-matched against normalized product text) */
  patterns: string[];
  /** Optional category slugs that also satisfy this concept */
  categorySlugs: string[];
  /** Primary token for pg_trgm word_similarity fuzzy fallback (length >= 4) */
  fuzzyToken: string | null;
}

export interface ParsedSearchQuery {
  raw: string;
  /** Brands explicitly or fuzzily named in the query */
  matchedBrandSlugs: string[];
  /** Display names of matched brands (for UI feedback when typo-corrected) */
  matchedBrandNames: string[];
  /** Remaining item concept groups (AND-matched across groups, OR-matched within each group) */
  termGroups: SearchTermGroup[];
  /** True when a typo, brand abbreviation, or shorthand was normalized */
  wasNormalized: boolean;
  /** Optional short summary like "Vineyard Vines · quarter-zip" when normalized */
  interpretation: string | null;
}

/** Explicit abbreviations and common spellings mapped to brand slugs */
const BRAND_ALIASES: Record<string, string[]> = {
  "vineyard-vines": ["vineyard vines", "vinyard vines", "vineyard", "vinyard", "vv"],
  "brooks-brothers": ["brooks brothers", "brooks bros", "brooks", "bb"],
  "holderness-bourne": ["holderness & bourne", "holderness and bourne", "holderness bourne", "holderness", "h&b", "hb"],
  "state-and-liberty": ["state & liberty", "state and liberty", "state liberty", "s&l"],
  "b-draddy": ["b. draddy", "b draddy", "draddy"],
  "collars-and-co": ["collars & co", "collars and co", "collars co"],
  "johnnie-o": ["johnnie-o", "johnnie o", "johnny-o", "johnny o", "johny o", "johnnieo"],
  "rm-williams": ["r.m. williams", "rm williams", "rmwilliams", "rmw"],
  "gh-bass": ["g.h. bass", "gh bass", "weejuns"],
  "thursday-boots": ["thursday boot co.", "thursday boot co", "thursday boots", "thursday boot", "thursday"],
  "shibumi-firenze": ["shibumi firenze", "shibumi"],
  "beckett-simonon": ["beckett simonon", "beckett"],
  "southern-tide": ["southern tide"],
  "taylor-stitch": ["taylor stitch"],
  "marine-layer": ["marine layer"],
  "duck-head": ["duck head"],
  "bad-birdie": ["bad birdie"],
  "stitch-golf": ["stitch golf"],
  "grant-stone": ["grant stone"],
  "criquet": ["criquet shirts", "criquet"],
  "greyson": ["greyson clothiers", "greyson"],
  "trickers": ["tricker's", "trickers"],
  "meermin": ["meermin"],
  "twillory": ["twillory"],
  "ledbury": ["ledbury"],
  "untuckit": ["untuckit", "untuck it"],
  "linksoul": ["linksoul"],
  "rhoback": ["rhoback"],
  "faherty": ["faherty"],
  "bonobos": ["bonobos"],
};

interface PhraseSynonymSpec {
  /** Input phrases (normalized lowercase, spaces instead of hyphens) */
  triggers: string[];
  label: string;
  patterns: string[];
  categorySlugs?: string[];
  /** When true, only match triggers exactly (prevents e.g. "shirt" fuzzy-matching "tshirt") */
  exactOnly?: boolean;
}

/** Multi-word & single-word menswear synonym groups (longest triggers matched first) */
const PHRASE_SYNONYMS: PhraseSynonymSpec[] = [
  {
    triggers: [
      "quarter zip",
      "quarter zips",
      "quarterzip",
      "quarterzips",
      "1/4 zip",
      "1/4 zips",
      "1/4zip",
      "q zip",
      "qzip",
      "qzips",
      "q zips",
      "shep shirt",
    ],
    label: "quarter-zip",
    patterns: ["quarter zip", "1/4 zip", "q zip", "shep shirt", "zip pullover"],
    categorySlugs: ["quarter-zips-pullovers"],
  },
  {
    triggers: ["half zip", "half zips", "halfzip", "1/2 zip", "1/2zip"],
    label: "half-zip",
    patterns: ["half zip", "1/2 zip", "quarter zip"],
  },
  {
    triggers: ["button down", "button downs", "buttondown", "ocbd", "ocbds"],
    label: "button-down",
    patterns: ["button down", "oxford", "ocbd", "sport shirt", "dress shirt"],
  },
  {
    triggers: ["dress shirt", "dress shirts"],
    label: "dress shirt",
    patterns: ["dress shirt", "oxford", "poplin", "twill shirt", "button down"],
    categorySlugs: ["dress-shirts-ocbds"],
  },
  {
    triggers: ["sport coat", "sport coats", "sportcoat", "sportcoats", "blazer", "blazers"],
    label: "blazer",
    patterns: ["blazer", "sport coat", "sportcoat", "suit jacket"],
    categorySlugs: ["blazers-sport-coats"],
  },
  {
    triggers: ["dress pant", "dress pants", "trouser", "trousers", "slack", "slacks"],
    label: "dress pants",
    patterns: ["dress pant", "trouser", "slack", "wool pant"],
    categorySlugs: ["chinos-dress-pants", "performance-trousers"],
  },
  {
    triggers: ["five pocket", "5 pocket", "chino", "chinos", "khaki", "khakis"],
    label: "chinos",
    patterns: ["chino", "khaki", "5 pocket", "five pocket"],
    categorySlugs: ["chinos-dress-pants", "performance-trousers"],
  },
  {
    triggers: ["dress shoe", "dress shoes"],
    label: "dress shoes",
    patterns: ["oxford", "derby", "loafer", "monk", "brogue", "dress shoe"],
    categorySlugs: ["shoes-belts"],
  },
  {
    triggers: ["chelsea boot", "chelsea boots", "chelsea"],
    label: "chelsea boot",
    patterns: ["chelsea", "cavalier", "duke", "legend", "craftsman"],
  },
  {
    triggers: ["t shirt", "t shirts", "tshirt", "tshirts", "tee", "tees"],
    label: "t-shirt",
    patterns: ["t shirt", "tee"],
    exactOnly: true,
  },
  {
    triggers: ["shirt", "shirts"],
    label: "shirt",
    patterns: ["shirt", "oxford", "ocbd", "button down"],
    exactOnly: true,
  },
  {
    triggers: ["pocket square", "pocket squares"],
    label: "pocket square",
    patterns: ["pocket square"],
  },
  {
    triggers: ["polo", "polos", "golf shirt", "golf shirts"],
    label: "polo",
    patterns: ["polo"],
    categorySlugs: ["polos"],
  },
  {
    triggers: ["pullover", "pullovers"],
    label: "pullover",
    patterns: ["pullover", "quarter zip", "1/4 zip", "half zip", "crewneck"],
    categorySlugs: ["quarter-zips-pullovers"],
  },
  {
    triggers: ["sweater", "sweaters"],
    label: "sweater",
    patterns: ["sweater", "crewneck", "v neck", "cardigan", "cashmere", "merino"],
    categorySlugs: ["quarter-zips-pullovers"],
  },
  {
    triggers: ["loafer", "loafers"],
    label: "loafer",
    patterns: ["loafer", "weejun", "moc"],
  },
  {
    triggers: ["necktie", "neckties", "tie", "ties"],
    label: "tie",
    patterns: ["tie", "necktie"],
    categorySlugs: ["ties-pocket-squares"],
  },
  {
    triggers: ["belt", "belts"],
    label: "belt",
    patterns: ["belt"],
    categorySlugs: ["shoes-belts"],
  },
  {
    triggers: ["suit", "suits"],
    label: "suit",
    patterns: ["suit"],
    categorySlugs: ["suits"],
  },
  {
    triggers: ["vest", "vests"],
    label: "vest",
    patterns: ["vest"],
  },
  {
    triggers: ["boot", "boots"],
    label: "boot",
    patterns: ["boot", "chelsea", "chukka"],
  },
  {
    triggers: ["jacket", "jackets"],
    label: "jacket",
    patterns: ["jacket", "coat", "bomber", "shacket", "overshirt"],
  },
  {
    triggers: ["pant", "pants"],
    label: "pants",
    patterns: ["pant", "chino", "trouser", "slack"],
  },
  {
    triggers: ["short", "shorts"],
    label: "shorts",
    patterns: ["short"],
  },
];

const STOPWORDS = new Set([
  "men",
  "mens",
  "men's",
  "for",
  "the",
  "a",
  "an",
  "of",
  "and",
  "in",
  "on",
  "by",
]);

function normalizeText(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘´`]/g, "'")
    .replace(/[-_]+/g, " ")
    .replace(/[^a-z0-9/'&.\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Damerau-Levenshtein edit distance (treats adjacent transpositions as 1 edit) */
export function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 3) return Math.abs(m - n);

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function fuzzyWordsMatch(inputWords: string[], candidateWords: string[]): { matched: boolean; exact: boolean } {
  if (inputWords.length !== candidateWords.length) return { matched: false, exact: false };
  let allExact = true;
  let totalDist = 0;

  for (let i = 0; i < inputWords.length; i++) {
    const a = inputWords[i].replace(/['.]/g, "");
    const b = candidateWords[i].replace(/['.]/g, "");
    if (a === b) continue;
    allExact = false;

    // Never fuzzy-match very short tokens (<= 3 chars); require exact for abbreviations like "vv", "bb"
    if (a.length <= 3 || b.length <= 3) {
      return { matched: false, exact: false };
    }

    const d = editDistance(a, b);
    const maxAllowed = b.length >= 7 ? 2 : 1;
    if (d > maxAllowed) return { matched: false, exact: false };
    totalDist += d;
  }

  // For multi-word brand names, keep total edit distance tight (at most 2 across the whole phrase)
  if (inputWords.length > 1 && totalDist > 2) {
    return { matched: false, exact: false };
  }

  return { matched: true, exact: allExact };
}

interface BrandCandidate {
  slug: string;
  name: string;
  alias: string;
  words: string[];
}

const ACTIVE_BRAND_CANDIDATES: BrandCandidate[] = (() => {
  const list: BrandCandidate[] = [];
  const activeBrands = BRANDS.filter((b) => b.ingestionStatus === "active");
  for (const brand of activeBrands) {
    const aliases = new Set<string>([
      normalizeText(brand.name),
      normalizeText(brand.slug),
      ...(BRAND_ALIASES[brand.slug] ?? []).map(normalizeText),
    ]);
    for (const alias of aliases) {
      const words = alias.split(" ").filter(Boolean);
      if (words.length > 0) {
        list.push({ slug: brand.slug, name: brand.name, alias, words });
      }
    }
  }
  // Longest multi-word aliases first so "taylor stitch" beats "stitch", "vineyard vines" beats "vineyard"
  return list.sort((a, b) => b.words.length - a.words.length || b.alias.length - a.alias.length);
})();

export function parseSearchQuery(rawInput: string): ParsedSearchQuery {
  const raw = rawInput.trim();
  if (!raw) {
    return {
      raw: "",
      matchedBrandSlugs: [],
      matchedBrandNames: [],
      termGroups: [],
      wasNormalized: false,
      interpretation: null,
    };
  }

  const normalized = normalizeText(raw);
  const tokens = normalized.split(" ").filter(Boolean);
  const consumed = new Array<boolean>(tokens.length).fill(false);

  const matchedBrandSlugs: string[] = [];
  const matchedBrandNames: string[] = [];
  let wasNormalized = false;

  // 1. Greedy longest-match brand detection (exact pass first, then fuzzy pass)
  for (const pass of ["exact", "fuzzy"] as const) {
    for (const cand of ACTIVE_BRAND_CANDIDATES) {
      if (matchedBrandSlugs.includes(cand.slug)) continue;
      const len = cand.words.length;
      if (len > tokens.length) continue;

      for (let start = 0; start <= tokens.length - len; start++) {
        let anyConsumed = false;
        for (let k = 0; k < len; k++) {
          if (consumed[start + k]) {
            anyConsumed = true;
            break;
          }
        }
        if (anyConsumed) continue;

        const slice = tokens.slice(start, start + len);
        const res = fuzzyWordsMatch(slice, cand.words);
        if (res.matched && (pass === "fuzzy" || res.exact)) {
          for (let k = 0; k < len; k++) consumed[start + k] = true;
          matchedBrandSlugs.push(cand.slug);
          matchedBrandNames.push(cand.name);
          if (!res.exact || cand.alias !== normalizeText(cand.name)) {
            wasNormalized = true;
          }
          break;
        }
      }
    }
  }

  // 2. Remaining non-brand tokens (drop generic stopwords unless everything is a stopword)
  let remaining = tokens.filter((_, idx) => !consumed[idx]);
  const nonStop = remaining.filter((t) => !STOPWORDS.has(t));
  if (nonStop.length > 0) {
    remaining = nonStop;
  }

  // 3. Match menswear synonym phrases (longest triggers first)
  const termGroups: SearchTermGroup[] = [];
  const remConsumed = new Array<boolean>(remaining.length).fill(false);

  const sortedTriggers: Array<{ words: string[]; spec: PhraseSynonymSpec; trigger: string }> = [];
  for (const spec of PHRASE_SYNONYMS) {
    for (const trigger of spec.triggers) {
      const words = normalizeText(trigger).split(" ").filter(Boolean);
      sortedTriggers.push({ words, spec, trigger });
    }
  }
  sortedTriggers.sort((a, b) => b.words.length - a.words.length || b.trigger.length - a.trigger.length);

  for (const pass of ["exact", "fuzzy"] as const) {
    for (const entry of sortedTriggers) {
      if (pass === "fuzzy" && entry.spec.exactOnly) continue;
      const len = entry.words.length;
      if (len > remaining.length) continue;

      for (let start = 0; start <= remaining.length - len; start++) {
        let anyUsed = false;
        for (let k = 0; k < len; k++) {
          if (remConsumed[start + k]) {
            anyUsed = true;
            break;
          }
        }
        if (anyUsed) continue;

        const slice = remaining.slice(start, start + len);
        const res = fuzzyWordsMatch(slice, entry.words);
        if (res.matched && (pass === "fuzzy" || res.exact)) {
          for (let k = 0; k < len; k++) remConsumed[start + k] = true;
          if (!res.exact) wasNormalized = true;
          termGroups.push({
            label: entry.spec.label,
            patterns: Array.from(new Set(entry.spec.patterns.map(normalizeText))),
            categorySlugs: entry.spec.categorySlugs ?? [],
            fuzzyToken: null,
          });
          break;
        }
      }
    }
  }

  // 4. Any remaining individual tokens (e.g. "cashmere", "navy", "clubhouse", "flannel")
  for (let i = 0; i < remaining.length; i++) {
    if (remConsumed[i]) continue;
    const tok = remaining[i].replace(/^'+|'+$/g, "");
    if (!tok) continue;

    // Basic plural singularization (e.g. "oxfords" -> also match "oxford")
    const patterns = new Set<string>([tok]);
    if (tok.length >= 4 && tok.endsWith("s") && !tok.endsWith("ss")) {
      patterns.add(tok.slice(0, -1));
    }

    termGroups.push({
      label: tok,
      patterns: Array.from(patterns),
      categorySlugs: [],
      fuzzyToken: tok.length >= 4 ? tok : null,
    });
  }

  let interpretation: string | null = null;
  if (wasNormalized && (matchedBrandNames.length > 0 || termGroups.length > 0)) {
    const parts = [
      ...matchedBrandNames,
      ...termGroups.map((g) => g.label),
    ];
    interpretation = parts.join(" · ");
  }

  return {
    raw,
    matchedBrandSlugs,
    matchedBrandNames,
    termGroups,
    wasNormalized,
    interpretation,
  };
}
