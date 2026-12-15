import Papa from "papaparse";
import type {
  BrandSubCategory,
  ProductArticle,
  ProductSubCategory,
  ProductVariant,
  RawBarcodeRow,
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

interface BarcodeEntry {
  sku: string;
  skuLower: string;
  barcode: string;
  barcodeLower: string;
  size: string;
  artikel: string;
  category: string;
  trailingNum: string | null;
}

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

function extractSizeToken(label: string): string {
  const upper = label.toUpperCase().trim();
  const parts = upper.split(",").map((p) => p.trim());
  return parts[parts.length - 1] || upper;
}

function extractTrailingDigits(code: string): string | null {
  const match = code.match(/(\d+)$/);
  return match ? match[1] : null;
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w.length >= 3 && w !== "hailstorm" && w !== "original");
}

function getVariationSortScore(label: string): [number, number, string] {
  const upper = label.toUpperCase();
  if (upper in SIZE_ORDER) {
    return [0, SIZE_ORDER[upper], upper];
  }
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
  description: string,
  barcodeCategory?: string
): { mainCategory: "Brand" | "Band"; subCategory: ProductSubCategory } {
  const n = name.toLowerCase();
  const c = rawCategory.toLowerCase();
  const d = description.toLowerCase();
  const bc = (barcodeCategory ?? "").toLowerCase();

  let isBand: boolean;
  if (bc.includes("band")) {
    isBand = true;
  } else if (bc.includes("clothing")) {
    isBand = false;
  } else {
    isBand =
      c.includes("band") ||
      c.includes("cd") ||
      c.includes("musik") ||
      d.includes("band merchandise") ||
      d.includes("band merch") ||
      BAND_KEYWORDS.some((kw) => n.includes(kw));
  }

  if (isBand) {
    return { mainCategory: "Band", subCategory: "Band" };
  }

  if (
    c.includes("kaos") ||
    c.includes("tshirt") ||
    c.includes("t-shirt") ||
    c.includes("baju") ||
    c.includes("longsleeve")
  ) {
    return { mainCategory: "Brand", subCategory: "Baju" };
  }

  if (
    c.includes("jogger") ||
    c.includes("celana") ||
    c.includes("pants") ||
    n.includes("pants") ||
    n.includes("celana")
  ) {
    return { mainCategory: "Brand", subCategory: "Celana" };
  }

  if (
    c.includes("jaket") ||
    c.includes("jacket") ||
    n.includes("jacket") ||
    n.includes("jaket")
  ) {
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

function buildBarcodeIndex(barcodeCsvText?: string) {
  const entries: BarcodeEntry[] = [];
  const bySku = new Map<string, BarcodeEntry>();
  const byBarcode = new Map<string, BarcodeEntry[]>();

  if (!barcodeCsvText) {
    return { entries, bySku, byBarcode };
  }

  const parsed = Papa.parse<RawBarcodeRow>(barcodeCsvText, {
    header: true,
    skipEmptyLines: "greedy",
  });

  for (const row of parsed.data) {
    const sku = cleanText(row.SKU);
    const barcode = cleanText(row.Barcode);
    if (!sku && !barcode) continue;

    const entry: BarcodeEntry = {
      sku,
      skuLower: sku.toLowerCase(),
      barcode,
      barcodeLower: barcode.toLowerCase(),
      size: cleanText(row.Size).toUpperCase(),
      artikel: cleanText(row.Artikel),
      category: cleanText(row.Category),
      trailingNum: extractTrailingDigits(sku),
    };

    entries.push(entry);
    if (entry.skuLower && !bySku.has(entry.skuLower)) {
      bySku.set(entry.skuLower, entry);
    }
    if (entry.barcodeLower) {
      const list = byBarcode.get(entry.barcodeLower) ?? [];
      list.push(entry);
      byBarcode.set(entry.barcodeLower, list);
    }
  }

  return { entries, bySku, byBarcode };
}

function findMatchingBarcodeEntry(
  sku: string,
  articleName: string,
  displayLabel: string,
  index: ReturnType<typeof buildBarcodeIndex>,
  usedEntries: Set<BarcodeEntry>
): BarcodeEntry | undefined {
  const skuLower = sku.toLowerCase();
  const sizeToken = extractSizeToken(displayLabel);

  // 1. Exact match SKU katalog === SKU barcode.csv
  const exact = index.bySku.get(skuLower);
  if (exact) {
    usedEntries.add(exact);
    return exact;
  }

  // 2. Match SKU katalog === Barcode di barcode.csv (misal HAI-LON-UNL-FRO-HEA-M)
  const crossList = index.byBarcode.get(skuLower);
  if (crossList && crossList.length > 0) {
    const exactSizeMatch =
      crossList.find((e) => !usedEntries.has(e) && e.size === sizeToken) ??
      crossList.find((e) => !usedEntries.has(e));
    if (exactSizeMatch) {
      usedEntries.add(exactSizeMatch);
      return exactSizeMatch;
    }
  }

  // 3. Prefix match (contoh: katalog HSTXDCBWM <-> barcode HSTXDCBWM347)
  const prefixMatch = index.entries.find(
    (e) =>
      !usedEntries.has(e) &&
      skuLower.length >= 6 &&
      e.skuLower.startsWith(skuLower) &&
      /^\d+$/.test(e.skuLower.slice(skuLower.length))
  );
  if (prefixMatch) {
    usedEntries.add(prefixMatch);
    return prefixMatch;
  }

  // 4. Trailing SKU number + size + kemiripan nama artikel (contoh: Iron Voltage, Bonga Bonga, Fraud)
  const trailingNum = extractTrailingDigits(sku);
  if (trailingNum && trailingNum.length >= 2) {
    const articleWords = new Set(tokenizeWords(articleName));
    const numMatch = index.entries.find((e) => {
      if (usedEntries.has(e)) return false;
      if (e.trailingNum !== trailingNum) return false;
      if (e.size && sizeToken && e.size !== sizeToken) return false;
      const bcWords = tokenizeWords(e.artikel);
      const overlap = bcWords.filter((w) => articleWords.has(w)).length;
      return overlap >= 2;
    });
    if (numMatch) {
      usedEntries.add(numMatch);
      return numMatch;
    }
  }

  // 5. Fallback nama artikel + size untuk kasus typo suffix pada barcode.csv (misal Unleash From Heaven XXL)
  const articleWords = new Set(tokenizeWords(articleName));
  if (sizeToken && articleWords.size >= 3) {
    let best: BarcodeEntry | undefined;
    let bestScore = 0;
    for (const e of index.entries) {
      if (usedEntries.has(e)) continue;
      if (e.size !== sizeToken) continue;
      const bcWords = tokenizeWords(e.artikel);
      const overlap = bcWords.filter((w) => articleWords.has(w)).length;
      if (overlap >= 3 && overlap > bestScore) {
        best = e;
        bestScore = overlap;
      }
    }
    if (best) {
      usedEntries.add(best);
      return best;
    }
  }

  return undefined;
}

/**
 * Parse teks CSV katalog (export Jubelio) menggunakan PapaParse,
 * sinkronkan dengan barcode.csv (opsional), dan kelompokkan menjadi daftar artikel produk.
 */
export function parseCatalogCsv(
  csvText: string,
  barcodeCsvText?: string
): ProductArticle[] {
  const parsed = Papa.parse<RawCsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
  });

  const barcodeIndex = buildBarcodeIndex(barcodeCsvText);
  const usedBarcodeEntries = new Set<BarcodeEntry>();

  const groupMap = new Map<
    string,
    {
      itemGroupId: string;
      name: string;
      rawCategory: string;
      barcodeCategory?: string;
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

    const matchedBarcode = findMatchingBarcodeEntry(
      sku,
      name,
      displayLabel,
      barcodeIndex,
      usedBarcodeEntries
    );

    const altCodes: string[] = [];
    if (matchedBarcode) {
      if (
        matchedBarcode.sku &&
        matchedBarcode.skuLower !== sku.toLowerCase()
      ) {
        altCodes.push(matchedBarcode.sku);
      }
    }

    let group = groupMap.get(groupKey);
    if (!group) {
      group = {
        itemGroupId,
        name,
        rawCategory,
        barcodeCategory: matchedBarcode?.category || undefined,
        description,
        images: [],
        variants: [],
      };
      groupMap.set(groupKey, group);
    }

    if (!group.barcodeCategory && matchedBarcode?.category) {
      group.barcodeCategory = matchedBarcode.category;
    }

    if (description.length > group.description.length) {
      group.description = description;
    }

    for (const imgUrl of rowImages) {
      if (!group.images.includes(imgUrl)) {
        group.images.push(imgUrl);
      }
    }

    group.variants.push({
      itemId,
      sku,
      barcode: matchedBarcode?.barcode || undefined,
      altCodes: altCodes.length > 0 ? altCodes : undefined,
      variation: rawVariation || displayLabel,
      displayLabel,
      sellPrice,
      stock,
    });
  }

  const articles: ProductArticle[] = [];

  for (const [groupKey, group] of groupMap.entries()) {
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

    const allSkus = Array.from(
      new Set(
        sortedVariants.flatMap((v) => [v.sku, ...(v.altCodes ?? [])]).filter(Boolean)
      )
    );
    const allBarcodes = Array.from(
      new Set(
        sortedVariants
          .map((v) => v.barcode)
          .filter((b): b is string => Boolean(b))
      )
    );

    const { mainCategory, subCategory } = classifyArticle(
      group.name,
      group.rawCategory,
      group.description,
      group.barcodeCategory
    );

    articles.push({
      id: groupKey,
      itemGroupId: group.itemGroupId,
      name: group.name,
      primarySku,
      allSkus,
      allBarcodes,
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
 * Mencocokkan hasil scan QR Code / Barcode secara case-insensitive
 * terhadap kode Barcode (dari barcode.csv), SKU utama, maupun alias SKU varian.
 */
export function findArticleAndVariantBySku(
  articles: ProductArticle[],
  rawCode: string
): { article: ProductArticle; variantIndex: number } | null {
  const normalized = rawCode.trim().toLowerCase();
  if (!normalized) return null;

  // 1. Exact case-insensitive match terhadap Barcode (HS-2026-xxxxx, HSR-2026-xxxxx, dll.)
  for (const article of articles) {
    const idx = article.variants.findIndex(
      (v) => v.barcode && v.barcode.trim().toLowerCase() === normalized
    );
    if (idx !== -1) {
      return { article, variantIndex: idx };
    }
  }

  // 2. Exact case-insensitive match terhadap SKU utama atau altCodes varian
  for (const article of articles) {
    const idx = article.variants.findIndex((v) => {
      if (v.sku.trim().toLowerCase() === normalized) return true;
      return (v.altCodes ?? []).some(
        (code) => code.trim().toLowerCase() === normalized
      );
    });
    if (idx !== -1) {
      return { article, variantIndex: idx };
    }
  }

  // 3. Fallback: jika QR berisi URL/teks multi-baris yang memuat Barcode atau SKU di dalamnya
  let bestMatch: {
    article: ProductArticle;
    variantIndex: number;
    len: number;
  } | null = null;

  for (const article of articles) {
    for (let idx = 0; idx < article.variants.length; idx++) {
      const v = article.variants[idx];
      const candidates = [v.barcode, v.sku, ...(v.altCodes ?? [])]
        .filter((c): c is string => Boolean(c))
        .map((c) => c.trim().toLowerCase());

      for (const candidate of candidates) {
        if (
          candidate.length >= 4 &&
          normalized.includes(candidate) &&
          (!bestMatch || candidate.length > bestMatch.len)
        ) {
          bestMatch = { article, variantIndex: idx, len: candidate.length };
        }
      }
    }
  }

  return bestMatch
    ? { article: bestMatch.article, variantIndex: bestMatch.variantIndex }
    : null;
}
