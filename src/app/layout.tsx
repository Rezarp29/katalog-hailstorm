import type { Metadata, Viewport } from "next";
import { SITE_CONFIG } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE_CONFIG.brandName} — ${SITE_CONFIG.catalogLabel}`,
  description: SITE_CONFIG.tagline,
  icons: {
    icon: SITE_CONFIG.assets.logoEmblem,
  },
};

export const viewport: Viewport = {
  themeColor: "#050505",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-[#050505] text-zinc-50 antialiased selection:bg-white selection:text-black">
        {children}
      </body>
    </html>
  );
}
