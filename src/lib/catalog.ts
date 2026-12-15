import Papa from "papaparse";
import type {
  BrandSubCategory,
  ProductArticle,
  ProductSubCategory,
  ProductVariant,
  RawCsvRow,
} from "@/types/catalog";

export const BRAND_SUB_CATEGORIES: Exclude<BrandSubCategory, "Semua">[] = [
  "Baju",
  "Celana",
  "Jaket",
  "Hoodie",
  "Accessories",
  "Topi",
];

/**
 * Daftar nama band untuk deteksi otomatis merchandise Band selain kata kunci di deskripsi/kategori.
 */
const BAND_KEYWORDS = [
  "alice",
  "amorphous",
  "beside",
  "billfold",
  "blackramstein",
  "blind to see",
  "blindtosee",
  "bonga bonga",
  "bulldog brigade",
  "cloath",
  "daging",
  "dead vertical",
  "deadsquad",
  "death vomit",
  "devdan",
  "fatality",
  "fraud",
  "gore infamous",
  "hegemony of god",
  "iron voltage",
  "jeruji",
  "kenya",
  "keparat",
  "koil",
  "krass kepala",
  "pemuda harapan bangsa",
  "phb",
  "pourriture",
  "repton",
  "strawberry pills",
  "sukses lancar rejeki",
  "sweet mother god",
  "tigerwork",
  "trojan",
  "turbidity",
  "turtles jr",
];

const SIZE_ORDER: Record<string, number> = {
  XXS: 1,
  XS: 2,
  S: 3,
  M: 4,
  L: 5,
  XL: 6,
  XXL: 7,
  "2XL": 7,
  XXXL: 8,
  "3XL": 8,
  "4XL": 9,
  "ALL SIZE": 20,
  "SEMUA UKURAN": 20,
};

function cleanText(value?: string): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function cleanDescription(value?: string): string {
  return (value ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseNumber(value?: string): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^\d.-]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function normalizeVariationLabel(raw: string): string {
  const trimmed = cleanText(raw);
  if (!trimmed) return "All Size";
  if (/^semua ukuran$/i.test(trimmed)) return "All Size";
  if (/^int:/i.test(trimmed)) return trimmed.replace(/^int:/i, "").trim();
  return trimmed;
}

function getVariationSortScore(label: string): [number, number, string] {
  const upper = label.toUpperCase();
  if (upper in SIZE_ORDER) {
    return [0, SIZE_ORDER[upper], upper];
  }
  // Handle compound variations like "TS, M", "LS, XL", "MERAH, L"
  const parts = upper.split(",").map((p) => p.trim());
  if (parts.length === 2) {
    const [prefix, size] = parts;
    const prefixWeight = prefix === "TS" ? 1 : prefix === "LS" ? 2 : 3;
    const sizeScore = SIZE_ORDER[size] ?? 50;
    return [prefixWeight, sizeScore, upper];
  }
  return [10, 99, upper];
}

function classifyArticle(
  name: string,
  rawCategory: string,
  description: string
): { mainCategory: "Brand" | "Band"; subCategory: ProductSubCategory } {
  const n = name.toLowerCase();
  const c = rawCategory.toLowerCase();
  const d = description.toLowerCase();

  const isBand =
    c.includes("band") ||
    c.includes("cd") ||
    c.includes("musik") ||
    d.includes("band merchandise") ||
    d.includes("band merch") ||
    BAND_KEYWORDS.some((kw) => n.includes(kw));

  if (isBand) {
    return { mainCategory: "Band", subCategory: "Band" };
  }

  if (c.includes("kaos") || c.includes("tshirt") || c.includes("t-shirt") || c.includes("baju") || c.includes("longsleeve")) {
    return { mainCategory: "Brand", subCategory: "Baju" };
  }

  if (c.includes("jogger") || c.includes("celana") || c.includes("pants") || n.includes("pants") || n.includes("celana")) {
    return { mainCategory: "Brand", subCategory: "Celana" };
  }

  if (c.includes("jaket") || c.includes("jacket") || n.includes("jacket") || n.includes("jaket")) {
    return { mainCategory: "Brand", subCategory: "Jaket" };
  }

  if (c.includes("hoodie") || n.includes("hoodie")) {
    return { mainCategory: "Brand", subCategory: "Hoodie" };
  }

  if (
    c.includes("topi") ||
    c.includes("kupluk") ||
    c.includes("fedora") ||
    c.includes("beanie") ||
    n.includes("cap") ||
    n.includes("hat") ||
    n.includes("beanie")
  ) {
    return { mainCategory: "Brand", subCategory: "Topi" };
  }

  return { mainCategory: "Brand", subCategory: "Accessories" };
}

/**
 * Parse teks CSV (format export Jubelio) menggunakan PapaParse
 * dan kelompokkan baris menjadi daftar artikel produk siap tampil.
 */
export function parseCatalogCsv(csvText: string): ProductArticle[] {
  const parsed = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
  });

  const groupMap = new Map<
    string,
    {
      itemGroupId: string;
      name: string;
      rawCategory: string;
      description: string;
      images: string[];
      variants: ProductVariant[];
    }
  >();

  for (const row of parsed.data) {
    const name = cleanText(row.Name);
    const sku = cleanText(row.SKU);
    if (!name && !sku) continue;

    const itemGroupId = cleanText(row["Item Group ID"]);
    const groupKey = itemGroupId || name;

    const rawCategory = cleanText(row["Category Name"]) || "Lainnya";
    const description = cleanDescription(row.Description);
    const sellPrice = parseNumber(row["Sell Price"]);
    const stock = Math.max(0, Math.floor(parseNumber(row.Stock)));
    const rawVariation = cleanText(row.Variation);
    const displayLabel = normalizeVariationLabel(rawVariation);
    const itemId = cleanText(row["Item ID"]) || sku;

    const rowImages = [
      row["Image 1"],
      row["Image 2"],
      row["Image 3"],
      row["Image 4"],
      row["Image 5"],
    ]
      .map((u) => cleanText(u))
      .filter((u) => u.length > 0 && /^https?:\/\//i.test(u));

    let group = groupMap.get(groupKey);
    if (!group) {
      group = {
        itemGroupId,
        name,
        rawCategory,
        description,
        images: [],
        variants: [],
      };
      groupMap.set(groupKey, group);
    }

    // Simpan deskripsi terpanjang jika ada baris yang deskripsinya lebih lengkap
    if (description.length > group.description.length) {
      group.description = description;
    }

    // Gabungkan galeri foto Image 1 - Image 5 tanpa duplikat
    for (const imgUrl of rowImages) {
      if (!group.images.includes(imgUrl)) {
        group.images.push(imgUrl);
      }
    }

    group.variants.push({
      itemId,
      sku,
      variation: rawVariation || displayLabel,
      displayLabel,
      sellPrice,
      stock,
    });
  }

  const articles: ProductArticle[] = [];

  for (const [groupKey, group] of groupMap.entries()) {
    // Urutkan varian ukuran secara natural (S, M, L, XL, XXL, dst.)
    const sortedVariants = [...group.variants].sort((a, b) => {
      const sa = getVariationSortScore(a.displayLabel);
      const sb = getVariationSortScore(b.displayLabel);
      if (sa[0] !== sb[0]) return sa[0] - sb[0];
      if (sa[1] !== sb[1]) return sa[1] - sb[1];
      return sa[2].localeCompare(sb[2]);
    });

    const prices = sortedVariants
      .map((v) => v.sellPrice)
      .filter((p) => p > 0);
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
    const totalStock = sortedVariants.reduce((sum, v) => sum + v.stock, 0);
    const firstInStock = sortedVariants.find((v) => v.stock > 0);
    const primarySku =
      firstInStock?.sku || sortedVariants[0]?.sku || "";

    const { mainCategory, subCategory } = classifyArticle(
      group.name,
      group.rawCategory,
      group.description
    );

    articles.push({
      id: groupKey,
      itemGroupId: group.itemGroupId,
      name: group.name,
      primarySku,
      allSkus: sortedVariants.map((v) => v.sku).filter(Boolean),
      rawCategory: group.rawCategory,
      mainCategory,
      subCategory,
      description: group.description,
      minPrice,
      maxPrice,
      images: group.images,
      variants: sortedVariants,
      totalStock,
      hasStock: totalStock > 0,
    });
  }

  // Urutkan default: produk ready stock & punya gambar tampil lebih dulu, lalu alfabetis
  return articles.sort((a, b) => {
    if (a.hasStock !== b.hasStock) return a.hasStock ? -1 : 1;
    if (a.images.length > 0 !== b.images.length > 0) {
      return a.images.length > 0 ? -1 : 1;
    }
    return a.name.localeCompare(b.name, "id");
  });
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPriceRange(minPrice: number, maxPrice: number): string {
  if (minPrice === maxPrice) return formatRupiah(minPrice);
  return `${formatRupiah(minPrice)} – ${formatRupiah(maxPrice)}`;
}

/**
 * Format status stok gudang utama sesuai standar tampilan katalog.
 */
export function formatWarehouseStockStatus(totalStock: number): string {
  if (totalStock <= 0) {
    return "Stok di gudang utama habis";
  }
  return `Stok di gudang utama tersedia ${totalStock} Pcs`;
}

/**
 * Mencocokkan hasil scan QR Code secara case-insensitive dengan SKU varian.
 */
export function findArticleAndVariantBySku(
  articles: ProductArticle[],
  rawCode: string
): { article: ProductArticle; variantIndex: number } | null {
  const normalized = rawCode.trim().toLowerCase();
  if (!normalized) return null;

  // 1. Exact case-insensitive match dengan SKU varian
  for (const article of articles) {
    const idx = article.variants.findIndex(
      (v) => v.sku.trim().toLowerCase() === normalized
    );
    if (idx !== -1) {
      return { article, variantIndex: idx };
    }
  }

  // 2. Fallback: jika QR berisi teks/URL yang memuat kode SKU di dalamnya (pilih SKU terpanjang agar akurat)
  let bestMatch: {
    article: ProductArticle;
    variantIndex: number;
    len: number;
  } | null = null;

  for (const article of articles) {
    for (let idx = 0; idx < article.variants.length; idx++) {
      const v = article.variants[idx];
      const skuLower = v.sku.trim().toLowerCase();
      if (
        skuLower.length >= 4 &&
        normalized.includes(skuLower) &&
        (!bestMatch || skuLower.length > bestMatch.len)
      ) {
        bestMatch = { article, variantIndex: idx, len: skuLower.length };
      }
    }
  }

  return bestMatch
    ? { article: bestMatch.article, variantIndex: bestMatch.variantIndex }
    : null;
}
