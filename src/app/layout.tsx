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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600;6..72,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-white text-[#0F172A] font-sans selection:bg-[#1D4ED8] selection:text-white">
        {children}
      </body>
    </html>
  );
}
