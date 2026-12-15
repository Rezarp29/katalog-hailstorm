/**
 * Konfigurasi utama Katalog Resmi Reseller Hailstorm.
 * Ubah nomor WhatsApp admin di bawah ini (format 628... atau 08...)
 * atau set melalui Vercel Environment Variables:
 * - NEXT_PUBLIC_WHATSAPP_RESELLER
 * - NEXT_PUBLIC_WHATSAPP_RETAIL
 */
export const SITE_CONFIG = {
  brandName: "HAILSTORM",
  catalogLabel: "RESELLER CATALOG",
  tagline:
    "Official Reseller & Stockist Catalog — Streetwear & Band Merchandise",
  /**
   * Kontak WhatsApp Admin Hailstorm
   */
  whatsapp: {
    reseller: {
      label: "Admin Reseller / Wholesale",
      shortLabel: "Reseller / Wholesale",
      displayNumber: "0823-1777-7741",
      number: process.env.NEXT_PUBLIC_WHATSAPP_RESELLER || "6282317777741",
    },
    retail: {
      label: "Admin Pembelian Satuan",
      shortLabel: "Pembelian Satuan",
      displayNumber: "0823-1777-7710",
      number:
        process.env.NEXT_PUBLIC_WHATSAPP_RETAIL ||
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ||
        "6282317777710",
    },
  },
  /**
   * Path aset & data di dalam folder public/
   */
  assets: {
    logoText: "/assets/logo-text.svg",
    logoEmblem: "/assets/logo-gs.svg",
    csvPath: "/data/katalog.csv",
    barcodeCsvPath: "/data/barcode.csv",
  },
} as const;

export type WhatsAppContactType = "reseller" | "retail";

function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Membangun URL WhatsApp order/cek stok untuk artikel & varian terpilih.
 */
export function buildWhatsAppOrderUrl(params: {
  name: string;
  sku: string;
  variation: string;
  type?: WhatsAppContactType;
}): string {
  const type = params.type ?? "reseller";
  const cleanPhone = normalizeWhatsAppNumber(SITE_CONFIG.whatsapp[type].number);
  const message =
    type === "reseller"
      ? `Halo Hailstorm, saya mau cek/order reseller untuk artikel ${params.name} (SKU: ${params.sku}) size ${params.variation}`
      : `Halo Hailstorm, saya mau cek/order pembelian satuan untuk artikel ${params.name} (SKU: ${params.sku}) size ${params.variation}`;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Membangun URL WhatsApp umum untuk menghubungi admin reseller/wholesale atau pembelian satuan.
 */
export function buildWhatsAppGeneralUrl(
  type: WhatsAppContactType = "reseller"
): string {
  const cleanPhone = normalizeWhatsAppNumber(SITE_CONFIG.whatsapp[type].number);
  const message =
    type === "reseller"
      ? "Halo Hailstorm, saya tertarik untuk info pricelist & pemesanan reseller / wholesale."
      : "Halo Hailstorm, saya mau tanya/order pembelian satuan.";
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
