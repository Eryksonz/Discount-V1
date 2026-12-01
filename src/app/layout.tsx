import type { Metadata } from "next";
import { isSiteIndexingEnabled } from "@config/app";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const indexing = isSiteIndexingEnabled();
  return {
    title: "Office Rack | Men's Officewear Price Tracker",
    description:
      "Track real discounts on men's officewear across top brands, benchmarked against 90-day price history.",
    robots: indexing
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-[#0F172A] font-serif selection:bg-[#1D4ED8] selection:text-white">
        {children}
      </body>
    </html>
  );
}
