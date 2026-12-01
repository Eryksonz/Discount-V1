import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Retail product imagery is hotlinked only (never stored locally).
    // Next.js caps remotePatterns at 50 entries; Shopify stores all serve via cdn.shopify.com.
    remotePatterns: [
      { protocol: "https", hostname: "cdn.shopify.com" },
      { protocol: "https", hostname: "**.shopify.com" },
      { protocol: "https", hostname: "**.imgix.net" },
      { protocol: "https", hostname: "**.bynder.com" },
      { protocol: "https", hostname: "**.scene7.com" },
      { protocol: "https", hostname: "**.amplience.net" },
      { protocol: "https", hostname: "**.cloudinary.com" },
      { protocol: "https", hostname: "**.ctfassets.net" },
      { protocol: "https", hostname: "**.vineyardvines.com" },
      { protocol: "https", hostname: "**.brooksbrothers.com" },
      { protocol: "https", hostname: "**.charlestyrwhitt.com" },
      { protocol: "https", hostname: "**.johnnie-o.com" },
      { protocol: "https", hostname: "**.rhoback.com" },
      { protocol: "https", hostname: "**.rmwilliams.com" },
      { protocol: "https", hostname: "**.bonobos.com" },
      { protocol: "https", hostname: "bonobos.com" },
      { protocol: "https", hostname: "**.fahertybrand.com" },
      { protocol: "https", hostname: "**.jcrew.com" },
      { protocol: "https", hostname: "**.gap.com" },
      { protocol: "https", hostname: "**.suitsupply.com" },
      { protocol: "https", hostname: "**.ralphlauren.com" },
      { protocol: "https", hostname: "**.petermillar.com" },
      { protocol: "https", hostname: "**.toddsnyder.com" },
    ],
  },
};

export default nextConfig;
