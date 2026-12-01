"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { GraduationCap, ExternalLink, CheckCircle2, HelpCircle } from "lucide-react";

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
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              providerFilter === prov
                ? "bg-[#0F2942] text-white"
                : "bg-[#F8FAFC] text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1D4ED8]"
            }`}
          >
            {prov === "all" ? "All Platforms" : prov}
          </button>
        ))}
      </div>

      {/* Verified Section */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1D4ED8]" />
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Verified Student Offers ({filteredVerified.length})
          </h2>
        </div>

        {filteredVerified.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No student offers are marked verified yet. Use the direct links below to confirm live
            student terms on each brand&apos;s site.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredVerified.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#BFDBFE] bg-[#F8FAFC] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-lg font-semibold text-[#0F172A]">
                      {item.brandName}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-xs font-medium text-[#1D4ED8]">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {item.provider}
                    </span>
                  </div>

                  <div className="text-base font-semibold text-[#1D4ED8]">{item.offerText}</div>
                  {item.promoCode && (
                    <div className="text-xs text-[#0F2942]">
                      Code: <span className="font-semibold">{item.promoCode}</span>
                    </div>
                  )}
                  <p className="text-xs text-[#475569] leading-relaxed">{item.terms}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#64748B]">
                    Verified{" "}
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
                      className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A]"
                    >
                      Brand site
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Unverified Brand Links */}
      <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#64748B]" />
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            Check Directly ({filteredUnverified.length})
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">
          Confirm current student eligibility and exclusions directly on each retailer&apos;s site.
        </p>

        <div className="divide-y divide-[#E2E8F0]">
          {filteredUnverified.map((item) => (
            <div
              key={`${item.brandSlug}-${item.provider}`}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-semibold text-sm text-[#0F172A]">{item.brandName}</span>
                <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs text-[#475569]">
                  {item.provider}
                </span>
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
