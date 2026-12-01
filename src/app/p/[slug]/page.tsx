import { notFound } from "next/navigation";
import { getAlertsMode } from "@config/app";
import { getProductDetailBySlug } from "@/lib/catalog/repository";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);
  if (!product) {
    notFound();
  }

  const alertsMode = getAlertsMode();

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F172A]">
      <SiteHeader source="postgres" isDemoData={false} unclassifiedCount={0} activeNav="desk" />
      <div className="flex-1">
        <ProductDetailClient product={product} alertsMode={alertsMode} />
      </div>
      <SiteFooter />
    </div>
  );
}
