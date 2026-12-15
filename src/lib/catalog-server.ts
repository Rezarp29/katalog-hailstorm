import fs from "fs";
import path from "path";
import { parseCatalogCsv } from "@/lib/catalog";
import type { ProductArticle } from "@/types/catalog";

/**
 * Membaca file public/data/katalog.csv di sisi server dan mem-parse-nya dengan PapaParse.
 */
export function loadCatalogFromPublicCsv(): ProductArticle[] {
  const csvFilePath = path.join(process.cwd(), "public", "data", "katalog.csv");
  const csvContent = fs.readFileSync(csvFilePath, "utf8");
  return parseCatalogCsv(csvContent);
}
