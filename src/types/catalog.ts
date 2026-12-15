export type MainCategory = "Semua" | "Brand" | "Band";

export type BrandSubCategory =
  | "Semua"
  | "Baju"
  | "Celana"
  | "Jaket"
  | "Hoodie"
  | "Accessories"
  | "Topi";

export type ProductSubCategory =
  | Exclude<BrandSubCategory, "Semua">
  | "Band";

export interface RawCsvRow {
  "Item ID"?: string;
  "Item Group ID"?: string;
  Name?: string;
  SKU?: string;
  "Category Name"?: string;
  Variation?: string;
  Description?: string;
  "Sell Price"?: string;
  "Image 1"?: string;
  "Image 2"?: string;
  "Image 3"?: string;
  "Image 4"?: string;
  "Image 5"?: string;
  Stock?: string;
}

export interface RawBarcodeRow {
  No?: string;
  Category?: string;
  Artikel?: string;
  Size?: string;
  SKU?: string;
  Barcode?: string;
  Qty?: string;
  Total?: string;
  Status?: string;
  Catatan?: string;
}

export interface ProductVariant {
  itemId: string;
  sku: string;
  barcode?: string;
  altCodes?: string[];
  variation: string;
  displayLabel: string;
  sellPrice: number;
  stock: number;
}

export interface ProductArticle {
  id: string;
  itemGroupId: string;
  name: string;
  primarySku: string;
  allSkus: string[];
  allBarcodes: string[];
  rawCategory: string;
  mainCategory: "Brand" | "Band";
  subCategory: ProductSubCategory;
  description: string;
  minPrice: number;
  maxPrice: number;
  images: string[];
  variants: ProductVariant[];
  totalStock: number;
  hasStock: boolean;
}
