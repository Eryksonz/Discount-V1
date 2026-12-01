import type { Metadata } from "next";
import { isSiteIndexingEnabled } from "@config/app";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const indexing = isSiteIndexingEnabled();
  return {
    title: "Tape & Tailor — Menswear Price Terminal & Verified Deal Feed",
    description:
      "Deterministic price tracking across curated menswear brands for students and young professionals. Real deals benchmarked against 90-day medians.",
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
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600;6..72,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#FAF8F3] text-[#0F1D32] font-sans selection:bg-[#14532D] selection:text-[#FAF8F3]">
        {children}
      </body>
    </html>
  );
}
