import fs from "fs";
import path from "path";
import { parseCatalogCsv } from "@/lib/catalog";
import type { ProductArticle } from "@/types/catalog";

/**
 * Membaca public/data/katalog.csv dan public/data/barcode.csv di sisi server
 * lalu menyinkronkannya menggunakan PapaParse.
 */
export function loadCatalogFromPublicCsv(): ProductArticle[] {
  const csvFilePath = path.join(process.cwd(), "public", "data", "katalog.csv");
  const barcodeFilePath = path.join(
    process.cwd(),
    "public",
    "data",
    "barcode.csv"
  );

  const csvContent = fs.readFileSync(csvFilePath, "utf8");
  const barcodeContent = fs.existsSync(barcodeFilePath)
    ? fs.readFileSync(barcodeFilePath, "utf8")
    : undefined;

  return parseCatalogCsv(csvContent, barcodeContent);
}
