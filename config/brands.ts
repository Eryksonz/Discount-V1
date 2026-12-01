export type CrawlMethod =
  | "json-ld"
  | "shopify-json"
  | "rakuten-feed"
  | "internal-api"
  | "playwright";

export type BrandIngestionStatus = "active" | "feed_pending" | "blocked" | "planned";

export type AffiliateNetwork =
  | "rakuten"
  | "impact"
  | "cj"
  | "awin"
  | "shareasale"
  | "direct";

export interface BrandConfig {
  slug: string;
  name: string;
  /** Unambiguous 4-character internal brand code (intentionally avoids NYSE/NASDAQ 2-letter tickers) */
  code: string;
  domain: string;
  /** Strict host allowlist enforced by /go/[id] outbound redirects */
  allowedHosts: string[];
  baseUrl: string;
  priceTier: "accessible" | "mid-premium" | "luxury-tailored";
  /** Hex accent used only for editorial swatches / charts */
  swatchHex: string;
  /** Operational ingestion state used by crawler & UI */
  ingestionStatus: BrandIngestionStatus;
  /** Human-readable operational explanation shown in UI / admin when non-active */
  statusNote?: string;
  studentDiscount?: {
    provider: "UNiDAYS" | "Student Beans" | "SheerID" | "Direct .edu";
    offer: string;
  };
  affiliate: {
    network: AffiliateNetwork;
    /** Optional template where {url} is encoded target URL */
    urlTemplate?: string;
    active: boolean;
  };
  crawler: {
    preferredMethods: CrawlMethod[];
    rateLimitMs: number;
    sitemapUrls: string[];
    salePaths: string[];
    shopifyCollections?: string[];
    /** Expected minimum active catalog size used to log coverage vs. expected */
    expectedMinProducts?: number;
    /** High configurable safety cap preventing runaway pagination (default 5000) */
    maxProductsSafetyCap?: number;
  };
}

/** Allowlisted affiliate redirect hosts for /go/[id] verification */
export const ALLOWED_AFFILIATE_HOSTS: ReadonlySet<string> = new Set([
  "click.linksynergy.com", // Rakuten
  "www.kqzyfj.com", // CJ
  "www.jdoqocy.com", // CJ
  "www.tkqlhce.com", // CJ
  "www.anrdoezrs.net", // CJ
  "www.awin1.com", // Awin
  "www.shareasale.com", // ShareASale
  "goto.target.com",
  "imp.i123456.net", // Impact placeholder pattern checked via suffix below
]);

/**
 * Curated v1 brand registry for Office Rack.
 * Adding a brand requires only appending one entry here.
 * Office Rack is independent and not affiliated with or endorsed by any listed brand.
 */
export const BRANDS: readonly BrandConfig[] = [
  {
    slug: "peter-millar",
    name: "Peter Millar",
    code: "PMLR",
    domain: "www.petermillar.com",
    allowedHosts: ["www.petermillar.com", "petermillar.com"],
    baseUrl: "https://www.petermillar.com",
    priceTier: "mid-premium",
    swatchHex: "#1B365D",
    ingestionStatus: "feed_pending",
    statusNote:
      "Not tracked yet: direct automated requests are blocked by the brand's site. Visit the brand's site directly.",
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["rakuten-feed"],
      rateLimitMs: 2000,
      sitemapUrls: [],
      salePaths: ["/c/men/sale"],
    },
  },
  {
    slug: "vineyard-vines",
    name: "Vineyard Vines",
    code: "VYNV",
    domain: "www.vineyardvines.com",
    allowedHosts: ["www.vineyardvines.com", "vineyardvines.com"],
    baseUrl: "https://www.vineyardvines.com",
    priceTier: "mid-premium",
    swatchHex: "#204068",
    ingestionStatus: "active",
    studentDiscount: {
      provider: "SheerID",
      offer: "15% student discount program",
    },
    affiliate: { network: "cj", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.vineyardvines.com/sitemap_0.xml"],
      salePaths: ["/category/sale/mens"],
      expectedMinProducts: 1000,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "brooks-brothers",
    name: "Brooks Brothers",
    code: "BRKS",
    domain: "www.brooksbrothers.com",
    allowedHosts: ["www.brooksbrothers.com", "brooksbrothers.com"],
    baseUrl: "https://www.brooksbrothers.com",
    priceTier: "mid-premium",
    swatchHex: "#14263D",
    ingestionStatus: "active",
    studentDiscount: {
      provider: "Student Beans",
      offer: "15% student discount program",
    },
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2500,
      sitemapUrls: ["https://www.brooksbrothers.com/sitemap_index.xml"],
      salePaths: ["/mens/sale"],
      expectedMinProducts: 1500,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "johnnie-o",
    name: "Johnnie-O",
    code: "JHNO",
    domain: "www.johnnie-o.com",
    allowedHosts: ["www.johnnie-o.com", "johnnie-o.com"],
    baseUrl: "https://www.johnnie-o.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "impact", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.johnnie-o.com/sitemap.xml"],
      salePaths: ["/collections/mens-sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 1500,
    },
  },
  {
    slug: "faherty",
    name: "Faherty",
    code: "FHRT",
    domain: "fahertybrand.com",
    allowedHosts: ["fahertybrand.com", "www.fahertybrand.com"],
    baseUrl: "https://fahertybrand.com",
    priceTier: "mid-premium",
    swatchHex: "#3C5248",
    ingestionStatus: "active",
    studentDiscount: {
      provider: "SheerID",
      offer: "20% student discount program",
    },
    affiliate: { network: "impact", active: false },
    crawler: {
      preferredMethods: ["shopify-json", "json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://fahertybrand.com/sitemap.xml"],
      salePaths: ["/collections/mens-sale"],
      shopifyCollections: ["mens-sale", "mens-shirts", "mens-sweaters"],
      expectedMinProducts: 2000,
      maxProductsSafetyCap: 5000,
    },
  },
  {
    slug: "mizzen-main",
    name: "Mizzen+Main",
    code: "MZMN",
    domain: "www.mizzenandmain.com",
    allowedHosts: ["www.mizzenandmain.com", "mizzenandmain.com"],
    baseUrl: "https://www.mizzenandmain.com",
    priceTier: "mid-premium",
    swatchHex: "#1E3A5F",
    ingestionStatus: "blocked",
    statusNote: "Direct requests rate-limited (HTTP 429); awaiting Impact affiliate feed.",
    affiliate: { network: "impact", active: false },
    crawler: {
      preferredMethods: ["shopify-json", "json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.mizzenandmain.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      shopifyCollections: ["sale", "dress-shirts", "pants"],
    },
  },
  {
    slug: "rhone",
    name: "Rhone",
    code: "RHNE",
    domain: "www.rhone.com",
    allowedHosts: ["www.rhone.com", "rhone.com"],
    baseUrl: "https://www.rhone.com",
    priceTier: "mid-premium",
    swatchHex: "#2F3E46",
    ingestionStatus: "blocked",
    statusNote: "Direct requests blocked (HTTP 403); awaiting Impact affiliate feed.",
    affiliate: { network: "impact", active: false },
    crawler: {
      preferredMethods: ["shopify-json", "json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.rhone.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      shopifyCollections: ["sale", "commuter"],
    },
  },
  {
    slug: "bonobos",
    name: "Bonobos",
    code: "BNBS",
    domain: "bonobos.com",
    allowedHosts: ["bonobos.com", "www.bonobos.com"],
    baseUrl: "https://bonobos.com",
    priceTier: "mid-premium",
    swatchHex: "#2A4365",
    ingestionStatus: "active",
    studentDiscount: {
      provider: "SheerID",
      offer: "20% student discount program",
    },
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["shopify-json", "json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://bonobos.com/sitemap.xml"],
      salePaths: ["/shop/final-sale"],
      shopifyCollections: [],
      expectedMinProducts: 2500,
      maxProductsSafetyCap: 5000,
    },
  },
  {
    slug: "ralph-lauren",
    name: "Ralph Lauren",
    code: "RLPH",
    domain: "www.ralphlauren.com",
    allowedHosts: ["www.ralphlauren.com", "ralphlauren.com"],
    baseUrl: "https://www.ralphlauren.com",
    priceTier: "luxury-tailored",
    swatchHex: "#0F1D32",
    ingestionStatus: "blocked",
    statusNote: "Direct requests blocked (HTTP 403); awaiting Rakuten affiliate feed.",
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["rakuten-feed"],
      rateLimitMs: 2500,
      sitemapUrls: [],
      salePaths: ["/sale-men"],
    },
  },
  {
    slug: "j-crew",
    name: "J.Crew",
    code: "JCRW",
    domain: "www.jcrew.com",
    allowedHosts: ["www.jcrew.com", "jcrew.com"],
    baseUrl: "https://www.jcrew.com",
    priceTier: "accessible",
    swatchHex: "#324A5E",
    ingestionStatus: "planned",
    statusNote: "Catalog adapter planned.",
    studentDiscount: {
      provider: "SheerID",
      offer: "15% student discount program",
    },
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["json-ld", "internal-api"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.jcrew.com/sitemap_index.xml"],
      salePaths: ["/sale/men"],
    },
  },
  {
    slug: "charles-tyrwhitt",
    name: "Charles Tyrwhitt",
    code: "CTYR",
    domain: "www.charlestyrwhitt.com",
    allowedHosts: ["www.charlestyrwhitt.com", "charlestyrwhitt.com"],
    baseUrl: "https://www.charlestyrwhitt.com",
    priceTier: "accessible",
    swatchHex: "#1D4ED8",
    ingestionStatus: "planned",
    statusNote: "Product pages did not return parseable schema.org JSON-LD during polite crawl pilot.",
    studentDiscount: {
      provider: "UNiDAYS",
      offer: "15% student discount program",
    },
    affiliate: { network: "awin", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.charlestyrwhitt.com/us/sitemap_index.xml"],
      salePaths: ["/us/clearance/"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 1500,
    },
  },
  {
    slug: "banana-republic",
    name: "Banana Republic",
    code: "BNRP",
    domain: "bananarepublic.gap.com",
    allowedHosts: ["bananarepublic.gap.com", "www.bananarepublic.com", "bananarepublic.com"],
    baseUrl: "https://bananarepublic.gap.com",
    priceTier: "accessible",
    swatchHex: "#4A4238",
    ingestionStatus: "planned",
    statusNote: "Catalog adapter planned.",
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["json-ld", "internal-api"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://bananarepublic.gap.com/sitemap_index.xml"],
      salePaths: ["/browse/category.do?cid=1014757"],
    },
  },
  {
    slug: "todd-snyder",
    name: "Todd Snyder",
    code: "TSNY",
    domain: "www.toddsnyder.com",
    allowedHosts: ["www.toddsnyder.com", "toddsnyder.com"],
    baseUrl: "https://www.toddsnyder.com",
    priceTier: "luxury-tailored",
    swatchHex: "#1E2D24",
    ingestionStatus: "blocked",
    statusNote: "Direct requests blocked (HTTP 403); awaiting Rakuten affiliate feed.",
    affiliate: { network: "rakuten", active: false },
    crawler: {
      preferredMethods: ["rakuten-feed"],
      rateLimitMs: 2000,
      sitemapUrls: [],
      salePaths: ["/collections/sale"],
      shopifyCollections: ["sale", "suits-tailoring", "sweaters"],
    },
  },
  {
    slug: "suitsupply",
    name: "Suitsupply",
    code: "STSP",
    domain: "suitsupply.com",
    allowedHosts: ["suitsupply.com", "www.suitsupply.com"],
    baseUrl: "https://suitsupply.com",
    priceTier: "luxury-tailored",
    swatchHex: "#16202A",
    ingestionStatus: "planned",
    statusNote: "Catalog adapter planned.",
    affiliate: { network: "cj", active: false },
    crawler: {
      preferredMethods: ["json-ld", "internal-api"],
      rateLimitMs: 2500,
      sitemapUrls: ["https://suitsupply.com/en-us/sitemap_index.xml"],
      salePaths: ["/en-us/men/suits"],
    },
  },
  {
    slug: "spier-mackay",
    name: "Spier & Mackay",
    code: "SPMK",
    domain: "www.spierandmackay.com",
    allowedHosts: ["www.spierandmackay.com", "spierandmackay.com"],
    baseUrl: "https://www.spierandmackay.com",
    priceTier: "accessible",
    swatchHex: "#243B53",
    ingestionStatus: "blocked",
    statusNote: "Direct requests blocked (HTTP 403); awaiting affiliate feed.",
    affiliate: { network: "shareasale", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: [],
      salePaths: ["/collection/sale"],
    },
  },
  {
    slug: "public-rec",
    name: "Public Rec",
    code: "PREC",
    domain: "www.publicrec.com",
    allowedHosts: ["www.publicrec.com", "publicrec.com"],
    baseUrl: "https://www.publicrec.com",
    priceTier: "mid-premium",
    swatchHex: "#364152",
    ingestionStatus: "planned",
    statusNote: "Catalog adapter planned.",
    studentDiscount: {
      provider: "SheerID",
      offer: "15% student discount program",
    },
    affiliate: { network: "impact", active: false },
    crawler: {
      preferredMethods: ["shopify-json", "json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.publicrec.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      shopifyCollections: ["sale", "pants", "tops"],
    },
  },
  {
    slug: "holderness-bourne",
    name: "Holderness & Bourne",
    code: "HNBR",
    domain: "holdernessandbourne.com",
    allowedHosts: ["holdernessandbourne.com", "www.holdernessandbourne.com"],
    baseUrl: "https://holdernessandbourne.com",
    priceTier: "mid-premium",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://holdernessandbourne.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "greyson",
    name: "Greyson Clothiers",
    code: "GRYS",
    domain: "greysonclothiers.com",
    allowedHosts: ["greysonclothiers.com", "www.greysonclothiers.com"],
    baseUrl: "https://greysonclothiers.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://greysonclothiers.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 150,
      maxProductsSafetyCap: 3500,
    },
  },
  {
    slug: "state-and-liberty",
    name: "State & Liberty",
    code: "STLB",
    domain: "stateandliberty.com",
    allowedHosts: ["stateandliberty.com", "www.stateandliberty.com"],
    baseUrl: "https://stateandliberty.com",
    priceTier: "mid-premium",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://stateandliberty.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "twillory",
    name: "Twillory",
    code: "TWLR",
    domain: "www.twillory.com",
    allowedHosts: ["www.twillory.com", "twillory.com"],
    baseUrl: "https://www.twillory.com",
    priceTier: "accessible",
    swatchHex: "#3B82F6",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.twillory.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "meermin",
    name: "Meermin",
    code: "MRMN",
    domain: "meermin.com",
    allowedHosts: ["meermin.com", "www.meermin.com"],
    baseUrl: "https://meermin.com",
    priceTier: "mid-premium",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://meermin.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "grant-stone",
    name: "Grant Stone",
    code: "GRST",
    domain: "www.grantstoneshoes.com",
    allowedHosts: ["www.grantstoneshoes.com", "grantstoneshoes.com"],
    baseUrl: "https://www.grantstoneshoes.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.grantstoneshoes.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "shibumi-firenze",
    name: "Shibumi Firenze",
    code: "SHBM",
    domain: "shibumi-firenze.com",
    allowedHosts: ["shibumi-firenze.com", "www.shibumi-firenze.com"],
    baseUrl: "https://shibumi-firenze.com",
    priceTier: "luxury-tailored",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://shibumi-firenze.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "trickers",
    name: "Tricker's",
    code: "TRCK",
    domain: "www.trickers.com",
    allowedHosts: ["www.trickers.com", "trickers.com"],
    baseUrl: "https://www.trickers.com",
    priceTier: "luxury-tailored",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.trickers.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 50,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "untuckit",
    name: "Untuckit",
    code: "UNTK",
    domain: "www.untuckit.com",
    allowedHosts: ["www.untuckit.com", "untuckit.com"],
    baseUrl: "https://www.untuckit.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.untuckit.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "southern-tide",
    name: "Southern Tide",
    code: "STTD",
    domain: "southerntide.com",
    allowedHosts: ["southerntide.com", "www.southerntide.com"],
    baseUrl: "https://southerntide.com",
    priceTier: "mid-premium",
    swatchHex: "#3B82F6",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://southerntide.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "collars-and-co",
    name: "Collars & Co",
    code: "CLRC",
    domain: "collarsandco.com",
    allowedHosts: ["collarsandco.com", "www.collarsandco.com"],
    baseUrl: "https://collarsandco.com",
    priceTier: "accessible",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://collarsandco.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 50,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "ledbury",
    name: "Ledbury",
    code: "LDBR",
    domain: "www.ledbury.com",
    allowedHosts: ["www.ledbury.com", "ledbury.com"],
    baseUrl: "https://www.ledbury.com",
    priceTier: "mid-premium",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.ledbury.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 50,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "b-draddy",
    name: "B. Draddy",
    code: "BDRD",
    domain: "bdraddy.com",
    allowedHosts: ["bdraddy.com", "www.bdraddy.com"],
    baseUrl: "https://bdraddy.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://bdraddy.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "criquet",
    name: "Criquet Shirts",
    code: "CRQT",
    domain: "criquetshirts.com",
    allowedHosts: ["criquetshirts.com", "www.criquetshirts.com"],
    baseUrl: "https://criquetshirts.com",
    priceTier: "mid-premium",
    swatchHex: "#3B82F6",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://criquetshirts.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 50,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "gh-bass",
    name: "G.H. Bass",
    code: "GHBS",
    domain: "www.ghbass.com",
    allowedHosts: ["www.ghbass.com", "ghbass.com"],
    baseUrl: "https://www.ghbass.com",
    priceTier: "accessible",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.ghbass.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "thursday-boots",
    name: "Thursday Boot Co.",
    code: "THRS",
    domain: "thursdayboots.com",
    allowedHosts: ["thursdayboots.com", "www.thursdayboots.com"],
    baseUrl: "https://thursdayboots.com",
    priceTier: "mid-premium",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://thursdayboots.com/sitemap.xml"],
      salePaths: ["/collections/mens-boots"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "marine-layer",
    name: "Marine Layer",
    code: "MRLY",
    domain: "www.marinelayer.com",
    allowedHosts: ["www.marinelayer.com", "marinelayer.com"],
    baseUrl: "https://www.marinelayer.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.marinelayer.com/sitemap.xml"],
      salePaths: ["/collections/mens-sale"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "duck-head",
    name: "Duck Head",
    code: "DKHD",
    domain: "www.duckhead.com",
    allowedHosts: ["www.duckhead.com", "duckhead.com"],
    baseUrl: "https://www.duckhead.com",
    priceTier: "accessible",
    swatchHex: "#3B82F6",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.duckhead.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "taylor-stitch",
    name: "Taylor Stitch",
    code: "TYST",
    domain: "www.taylorstitch.com",
    allowedHosts: ["www.taylorstitch.com", "taylorstitch.com"],
    baseUrl: "https://www.taylorstitch.com",
    priceTier: "mid-premium",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.taylorstitch.com/sitemap.xml"],
      salePaths: ["/collections/mens-last-call"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 3000,
    },
  },
  {
    slug: "linksoul",
    name: "Linksoul",
    code: "LNKS",
    domain: "linksoul.com",
    allowedHosts: ["linksoul.com", "www.linksoul.com"],
    baseUrl: "https://linksoul.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://linksoul.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "stitch-golf",
    name: "Stitch Golf",
    code: "STCH",
    domain: "stitchgolf.com",
    allowedHosts: ["stitchgolf.com", "www.stitchgolf.com"],
    baseUrl: "https://stitchgolf.com",
    priceTier: "mid-premium",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://stitchgolf.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 50,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "bad-birdie",
    name: "Bad Birdie",
    code: "BDBR",
    domain: "badbirdie.com",
    allowedHosts: ["badbirdie.com", "www.badbirdie.com"],
    baseUrl: "https://badbirdie.com",
    priceTier: "accessible",
    swatchHex: "#3B82F6",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://badbirdie.com/sitemap.xml"],
      salePaths: ["/collections/sale"],
      expectedMinProducts: 80,
      maxProductsSafetyCap: 2500,
    },
  },
  {
    slug: "beckett-simonon",
    name: "Beckett Simonon",
    code: "BKSM",
    domain: "www.beckettsimonon.com",
    allowedHosts: ["www.beckettsimonon.com", "beckettsimonon.com"],
    baseUrl: "https://www.beckettsimonon.com",
    priceTier: "mid-premium",
    swatchHex: "#1D4ED8",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["shopify-json"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.beckettsimonon.com/sitemap.xml"],
      salePaths: ["/collections/mens"],
      expectedMinProducts: 40,
      maxProductsSafetyCap: 2000,
    },
  },
  {
    slug: "rhoback",
    name: "Rhoback",
    code: "RHBC",
    domain: "rhoback.com",
    allowedHosts: ["rhoback.com", "www.rhoback.com"],
    baseUrl: "https://rhoback.com",
    priceTier: "mid-premium",
    swatchHex: "#2563EB",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://rhoback.com/sitemap.xml"],
      salePaths: ["/collections/mens-polos"],
      expectedMinProducts: 100,
      maxProductsSafetyCap: 1500,
    },
  },
  {
    slug: "rm-williams",
    name: "R.M. Williams",
    code: "RMWL",
    domain: "www.rmwilliams.com",
    allowedHosts: ["www.rmwilliams.com", "rmwilliams.com"],
    baseUrl: "https://www.rmwilliams.com",
    priceTier: "luxury-tailored",
    swatchHex: "#1E40AF",
    ingestionStatus: "active",
    affiliate: { network: "direct", active: false },
    crawler: {
      preferredMethods: ["json-ld"],
      rateLimitMs: 2000,
      sitemapUrls: ["https://www.rmwilliams.com/sitemap_index.xml"],
      salePaths: ["/footwear/men/chelsea-boots"],
      expectedMinProducts: 40,
      maxProductsSafetyCap: 1000,
    },
  },
] as const;

export const BRAND_BY_SLUG: Record<string, BrandConfig> = Object.fromEntries(
  BRANDS.map((brand) => [brand.slug, brand])
);

export const ACTIVE_BRAND_SLUGS: ReadonlySet<string> = new Set(
  BRANDS.filter((b) => b.ingestionStatus === "active").map((b) => b.slug)
);

export const FEED_PENDING_BRAND_SLUGS: ReadonlySet<string> = new Set(
  BRANDS.filter((b) => b.ingestionStatus === "feed_pending").map((b) => b.slug)
);

export type OutboundValidationResult =
  | { ok: true; url: string; targetHost: string; isAffiliate: boolean }
  | { ok: false; reason: string };

/**
 * Strictly validates a stored product URL against the brand's allowlisted hosts
 * and returns the direct brand product URL (no affiliate wrapping). Prevents open-redirect abuse.
 */
export function validateAndBuildOutboundUrl(
  brandSlug: string,
  storedProductUrl: string
): OutboundValidationResult {
  const brand = BRAND_BY_SLUG[brandSlug];
  if (!brand) {
    return { ok: false, reason: `Unknown brand slug: ${brandSlug}` };
  }

  let parsed: URL;
  try {
    parsed = new URL(storedProductUrl);
  } catch {
    return { ok: false, reason: "Malformed product URL" };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, reason: `Disallowed URL protocol: ${parsed.protocol}` };
  }

  const host = parsed.hostname.toLowerCase();
  const isAllowlisted = brand.allowedHosts.some((allowed) => allowed.toLowerCase() === host);
  if (!isAllowlisted) {
    return {
      ok: false,
      reason: `Host "${host}" is not on the allowlist for brand "${brandSlug}"`,
    };
  }

  // Non-commercial direct redirect: never wrap with affiliate links
  return { ok: true, url: parsed.toString(), targetHost: host, isAffiliate: false };
}
