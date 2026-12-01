"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";

export interface VerifiedStudentPromo {
  id: number;
  brandSlug: string;
  brandName: string;
  brandCode: string;
  brandUrl: string;
  ingestionStatus: string;
  provider: string;
  offerText: string;
  promoCode: string | null;
  terms: string;
  sourceUrl: string | null;
  verifiedAt: string;
}

export interface UnverifiedStudentBrand {
  brandSlug: string;
  brandName: string;
  brandCode: string;
  brandUrl: string;
  ingestionStatus: string;
  provider: string;
}

interface StudentDiscountsClientProps {
  verifiedPromos: VerifiedStudentPromo[];
  unverifiedBrands: UnverifiedStudentBrand[];
}

export function StudentDiscountsClient({
  verifiedPromos,
  unverifiedBrands,
}: StudentDiscountsClientProps) {
  const [providerFilter, setProviderFilter] = useState<string>("all");

  const providers = useMemo(() => {
    const set = new Set([
      ...verifiedPromos.map((p) => p.provider),
      ...unverifiedBrands.map((u) => u.provider),
    ]);
    return ["all", ...Array.from(set).sort()];
  }, [verifiedPromos, unverifiedBrands]);

  const filteredVerified = useMemo(() => {
    if (providerFilter === "all") return verifiedPromos;
    return verifiedPromos.filter((p) => p.provider === providerFilter);
  }, [verifiedPromos, providerFilter]);

  const filteredUnverified = useMemo(() => {
    if (providerFilter === "all") return unverifiedBrands;
    return unverifiedBrands.filter((u) => u.provider === providerFilter);
  }, [unverifiedBrands, providerFilter]);

  return (
    <div className="space-y-10">
      {/* Provider Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {providers.map((prov) => (
          <button
            key={prov}
            type="button"
            onClick={() => setProviderFilter(prov)}
            className={`rounded-sm px-3 py-1.5 text-xs font-medium border transition-colors ${
              providerFilter === prov
                ? "bg-[#0F2942] text-white border-[#0F2942]"
                : "bg-white text-[#334155] border-[#E2E8F0] hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
            }`}
          >
            {prov === "all" ? "All Platforms" : prov}
          </button>
        ))}
      </div>

      {/* Confirmed Offers */}
      {filteredVerified.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Confirmed Offers ({filteredVerified.length})
          </h2>
          <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {filteredVerified.map((item) => (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                      {item.brandName}
                    </h3>
                    <span className="text-xs text-[#64748B]">· {item.provider}</span>
                  </div>
                  <div className="text-sm font-semibold text-[#1D4ED8]">{item.offerText}</div>
                  {item.promoCode && (
                    <div className="text-xs text-[#0F2942]">
                      Code: <span className="font-semibold">{item.promoCode}</span>
                    </div>
                  )}
                  <p className="text-xs text-[#475569]">{item.terms}</p>
                </div>

                <div className="flex flex-col sm:items-end gap-1.5 text-xs shrink-0">
                  <span className="text-[#64748B]">
                    Checked{" "}
                    {new Date(item.verifiedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                  <div className="flex items-center gap-3">
                    {item.ingestionStatus === "active" && (
                      <Link
                        href={`/?brands=${item.brandSlug}`}
                        className="font-semibold text-[#1D4ED8] hover:underline"
                      >
                        Tracked items
                      </Link>
                    )}
                    <a
                      href={item.sourceUrl || item.brandUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0F2942] hover:text-[#1D4ED8]"
                    >
                      Brand site
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Brand Verification Portals */}
      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
          Brand Verification Portals ({filteredUnverified.length})
        </h2>
        <p className="text-xs text-[#64748B]">
          Check current student eligibility and exclusions directly on each brand&apos;s website.
        </p>

        <div className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
          {filteredUnverified.map((item) => (
            <div
              key={`${item.brandSlug}-${item.provider}`}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm text-[#0F172A]">{item.brandName}</span>
                <span className="text-xs text-[#64748B]">· {item.provider}</span>
              </div>

              <div className="flex items-center gap-4 text-xs">
                {item.ingestionStatus === "active" && (
                  <Link
                    href={`/?brands=${item.brandSlug}`}
                    className="font-medium text-[#1D4ED8] hover:underline"
                  >
                    View prices
                  </Link>
                )}
                <a
                  href={item.brandUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#0F2942] hover:text-[#1D4ED8]"
                >
                  Check site
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
