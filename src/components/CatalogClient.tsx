"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUp,
  ArrowUpDown,
  Camera,
  MessageCircle,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { ProductModal } from "@/components/ProductModal";
import { QrScannerModal } from "@/components/QrScannerModal";
import { buildWhatsAppGeneralUrl, SITE_CONFIG } from "@/config/site";
import {
  BRAND_SUB_CATEGORIES,
  findArticleAndVariantBySku,
} from "@/lib/catalog";
import type {
  BrandSubCategory,
  MainCategory,
  ProductArticle,
} from "@/types/catalog";

interface CatalogClientProps {
  initialArticles: ProductArticle[];
}

interface SelectedModalState {
  article: ProductArticle;
  variantIndex: number;
  fromQrScan: boolean;
}

type SortOption = "default" | "price-asc" | "price-desc" | "name-asc";

const MAIN_CATEGORIES: MainCategory[] = ["Semua", "Brand", "Band"];

export function CatalogClient({ initialArticles }: CatalogClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [mainCategory, setMainCategory] = useState<MainCategory>("Semua");
  const [brandSubCategory, setBrandSubCategory] =
    useState<BrandSubCategory>("Semua");
  const [readyStockOnly, setReadyStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [selectedModal, setSelectedModal] = useState<SelectedModalState | null>(
    null
  );
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 520);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Filter dasar untuk menghitung badge jumlah kategori secara akurat
  const baseFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialArticles.filter((article) => {
      if (readyStockOnly && !article.hasStock) return false;
      if (!q) return true;
      if (article.name.toLowerCase().includes(q)) return true;
      if (article.primarySku.toLowerCase().includes(q)) return true;
      if (article.allSkus.some((sku) => sku.toLowerCase().includes(q))) {
        return true;
      }
      return false;
    });
  }, [initialArticles, searchQuery, readyStockOnly]);

  // Hitung jumlah per kategori utama
  const mainCounts = useMemo(() => {
    let brand = 0;
    let band = 0;
    for (const a of baseFiltered) {
      if (a.mainCategory === "Band") band++;
      else brand++;
    }
    return {
      Semua: baseFiltered.length,
      Brand: brand,
      Band: band,
    };
  }, [baseFiltered]);

  // Hitung jumlah per sub-kategori Brand
  const brandSubCounts = useMemo(() => {
    const counts: Record<BrandSubCategory, number> = {
      Semua: 0,
      Baju: 0,
      Celana: 0,
      Jaket: 0,
      Hoodie: 0,
      Accessories: 0,
      Topi: 0,
    };
    for (const a of baseFiltered) {
      if (a.mainCategory !== "Brand") continue;
      counts.Semua++;
      if (a.subCategory !== "Band") {
        counts[a.subCategory]++;
      }
    }
    return counts;
  }, [baseFiltered]);

  // Artikel terfilter + tersortir untuk grid
  const visibleArticles = useMemo(() => {
    const filtered = baseFiltered.filter((article) => {
      if (mainCategory === "Band") {
        return article.mainCategory === "Band";
      }
      if (mainCategory === "Brand") {
        if (article.mainCategory !== "Brand") return false;
        if (brandSubCategory !== "Semua") {
          return article.subCategory === brandSubCategory;
        }
        return true;
      }
      return true;
    });

    if (sortBy === "default") return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === "price-asc") return a.minPrice - b.minPrice;
      if (sortBy === "price-desc") return b.minPrice - a.minPrice;
      return a.name.localeCompare(b.name, "id");
    });
  }, [baseFiltered, mainCategory, brandSubCategory, sortBy]);

  const handleMainCategoryChange = (cat: MainCategory) => {
    setMainCategory(cat);
    if (cat !== "Brand") {
      setBrandSubCategory("Semua");
    }
  };

  const resetAllFilters = () => {
    setSearchQuery("");
    setMainCategory("Semua");
    setBrandSubCategory("Semua");
    setReadyStockOnly(false);
    setSortBy("default");
  };

  const handleOpenArticle = useCallback((article: ProductArticle) => {
    setSelectedModal({
      article,
      variantIndex: 0,
      fromQrScan: false,
    });
  }, []);

  const handleQrScanCode = useCallback(
    (code: string): boolean => {
      const match = findArticleAndVariantBySku(initialArticles, code);
      if (!match) return false;

      setIsQrOpen(false);
      setSelectedModal({
        article: match.article,
        variantIndex: match.variantIndex,
        fromQrScan: true,
      });
      return true;
    },
    [initialArticles]
  );

  const handleQrFallbackSearch = useCallback((code: string) => {
    setIsQrOpen(false);
    setMainCategory("Semua");
    setBrandSubCategory("Semua");
    setReadyStockOnly(false);
    setSearchQuery(code);
  }, []);

  const readyCount = useMemo(
    () => initialArticles.filter((a) => a.hasStock).length,
    [initialArticles]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#050505] text-zinc-50">
      {/* Sticky Header: Logo, Search + Scan QR, dan Tab Filter Horizontal Scroll */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/90 bg-[#050505]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 pt-2.5 pb-2.5 sm:px-6 sm:pt-3.5 sm:pb-3">
          {/* Baris 1: Logo + Search + Tombol Scan QR */}
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            {/* Brand Logo + Label */}
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex cursor-pointer items-center gap-2.5 text-left focus:outline-none sm:gap-3"
                title="Reset filter & kembali ke semua katalog"
              >
                <img
                  src={SITE_CONFIG.assets.logoText}
                  alt={SITE_CONFIG.brandName}
                  className="logo-on-dark h-5 w-auto sm:h-7"
                />
                <span className="h-3.5 w-px bg-zinc-800 sm:h-4" aria-hidden="true" />
                <span className="rounded border border-zinc-700/90 bg-zinc-900 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-[0.16em] text-zinc-200 uppercase sm:px-2 sm:text-[11px]">
                  {SITE_CONFIG.catalogLabel}
                </span>
              </button>

              {/* Tombol WA ringkas di mobile */}
              <div className="flex items-center gap-1.5 md:hidden">
                <a
                  href={buildWhatsAppGeneralUrl("reseller")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#22c55e] px-2 py-1.5 font-mono text-[10px] font-bold text-black transition active:scale-[0.97]"
                >
                  <MessageCircle className="h-3 w-3 fill-current" />
                  <span>Reseller</span>
                </a>
                <a
                  href={buildWhatsAppGeneralUrl("retail")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 font-mono text-[10px] font-semibold text-zinc-100 transition hover:border-white"
                >
                  <MessageCircle className="h-3 w-3" />
                  <span>Satuan</span>
                </a>
              </div>
            </div>

            {/* Kolom Pencarian Cepat + Tombol Scan QR + Tombol WA Desktop */}
            <div className="flex flex-1 items-center gap-2 md:max-w-xl md:justify-end">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama artikel atau SKU..."
                  aria-label="Cari artikel berdasarkan nama atau SKU"
                  className="h-10 w-full rounded-lg border border-zinc-800 bg-[#0e0e11] pl-9 pr-8 text-sm text-white placeholder-zinc-500 transition focus:border-zinc-400 focus:bg-[#121216] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Tombol Scan QR Kamera HP */}
              <button
                type="button"
                onClick={() => setIsQrOpen(true)}
                aria-label="Scan QR Code SKU"
                className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold tracking-wide text-black transition hover:bg-zinc-200 active:scale-[0.97] sm:px-3.5"
              >
                <Camera className="h-4 w-4" />
                <span>Scan QR</span>
              </button>

              <a
                href={buildWhatsAppGeneralUrl("reseller")}
                target="_blank"
                rel="noopener noreferrer"
                title={`${SITE_CONFIG.whatsapp.reseller.label}: ${SITE_CONFIG.whatsapp.reseller.displayNumber}`}
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#22c55e] px-3 font-mono text-xs font-bold text-black transition hover:bg-[#16a34a] md:inline-flex"
              >
                <MessageCircle className="h-4 w-4 fill-current" />
                <span>WA Reseller</span>
              </a>
              <a
                href={buildWhatsAppGeneralUrl("retail")}
                target="_blank"
                rel="noopener noreferrer"
                title={`${SITE_CONFIG.whatsapp.retail.label}: ${SITE_CONFIG.whatsapp.retail.displayNumber}`}
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 font-mono text-xs font-semibold text-zinc-100 transition hover:border-white hover:bg-white hover:text-black lg:inline-flex"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WA Satuan</span>
              </a>
            </div>
          </div>

          {/* Baris 2: Tab Filter Kategori & Ready Stock (Horizontal Scroll di HP) */}
          <div className="mt-2.5 flex items-center gap-2 border-t border-zinc-900 pt-2.5">
            <div
              role="tablist"
              aria-label="Filter kategori dan stok"
              className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto"
            >
              {MAIN_CATEGORIES.map((category) => {
                const isActive = mainCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleMainCategoryChange(category)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wider uppercase transition-all sm:px-3.5 ${
                      isActive
                        ? "bg-white text-black shadow-sm"
                        : "border border-zinc-800 bg-[#0e0e11] text-zinc-300 hover:border-zinc-600 hover:text-white"
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? "text-zinc-600" : "text-zinc-500"
                      }`}
                    >
                      {mainCounts[category]}
                    </span>
                  </button>
                );
              })}

              <span
                className="mx-0.5 h-4 w-px shrink-0 bg-zinc-800"
                aria-hidden="true"
              />

              {/* Toggle Ready Stock Saja */}
              <button
                type="button"
                role="switch"
                aria-checked={readyStockOnly}
                onClick={() => setReadyStockOnly((prev) => !prev)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  readyStockOnly
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                    : "border-zinc-800 bg-[#0e0e11] text-zinc-300 hover:border-zinc-600"
                }`}
              >
                <span
                  className={`relative inline-flex h-3.5 w-6 items-center rounded-full transition-colors ${
                    readyStockOnly ? "bg-emerald-500" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-block h-2.5 w-2.5 transform rounded-full bg-black transition-transform ${
                      readyStockOnly ? "translate-x-3" : "translate-x-0.5"
                    }`}
                  />
                </span>
                <span>Ready Stock Saja</span>
              </button>

              {/* Sortir (ikut dalam strip scroll horizontal agar ringkas di HP) */}
              <div className="relative inline-flex shrink-0 items-center sm:ml-auto">
                <ArrowUpDown className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Urutkan produk"
                  className="cursor-pointer appearance-none rounded-lg border border-zinc-800 bg-[#0e0e11] py-1.5 pl-8 pr-6 font-mono text-[11px] text-zinc-200 transition hover:border-zinc-600 focus:border-zinc-400 focus:outline-none"
                >
                  <option value="default">Default</option>
                  <option value="price-asc">Termurah</option>
                  <option value="price-desc">Termahal</option>
                  <option value="name-asc">Nama A–Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Baris 3 (Opsional): Sub-filter Brand Horizontal Scroll */}
          {mainCategory === "Brand" && (
            <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto border-t border-zinc-900 pt-2">
              <span className="mr-0.5 inline-flex shrink-0 items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                <SlidersHorizontal className="h-3 w-3" />
                Brand:
              </span>
              {(["Semua", ...BRAND_SUB_CATEGORIES] as BrandSubCategory[]).map(
                (sub) => {
                  const isActive = brandSubCategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setBrandSubCategory(sub)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition-all ${
                        isActive
                          ? "border-white bg-white text-black"
                          : "border-zinc-800 bg-[#0d0d10] text-zinc-300 hover:border-zinc-600 hover:text-white"
                      }`}
                    >
                      <span>{sub === "Semua" ? "Semua Brand" : sub}</span>
                      <span
                        className={`text-[10px] ${
                          isActive ? "text-zinc-600" : "text-zinc-500"
                        }`}
                      >
                        {brandSubCounts[sub]}
                      </span>
                    </button>
                  );
                }
              )}
            </div>
          )}
        </div>
      </header>

      {/* Konten Utama */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
        {/* Banner Info Ringkas Reseller */}
        <section className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-zinc-800/80 bg-[#0b0b0d] px-3.5 py-3 sm:mb-5 sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-[#050505] p-1.5 sm:h-10 sm:w-10">
              <img
                src={SITE_CONFIG.assets.logoEmblem}
                alt="Emblem Hailstorm"
                className="logo-on-dark h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-xs font-bold tracking-wide text-white uppercase sm:text-base">
                Katalog Resmi Reseller Hailstorm
              </h1>
              <p className="text-[11px] text-zinc-400 sm:text-xs">
                Tap produk untuk detail &amp; order WA, atau pakai{" "}
                <strong className="text-zinc-200">Scan QR</strong> untuk cek SKU
                hangtag.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppGeneralUrl("reseller")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-300 transition hover:bg-emerald-500 hover:text-black"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>
                Reseller/Wholesale: {SITE_CONFIG.whatsapp.reseller.displayNumber}
              </span>
            </a>
            <a
              href={buildWhatsAppGeneralUrl("retail")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 font-mono text-[11px] font-medium text-zinc-200 transition hover:border-white hover:bg-white hover:text-black"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>
                Satuan: {SITE_CONFIG.whatsapp.retail.displayNumber}
              </span>
            </a>
            <span className="hidden h-3 w-px bg-zinc-800 sm:inline-block" aria-hidden="true" />
            <div className="flex items-center gap-3 font-mono text-[11px] text-zinc-400">
              <span>
                <span className="text-zinc-500">Artikel:</span>{" "}
                <strong className="text-white">{initialArticles.length}</strong>
              </span>
              <span>
                <span className="text-zinc-500">Ready:</span>{" "}
                <strong className="text-emerald-400">{readyCount}</strong>
              </span>
            </div>
          </div>
        </section>

        {/* Info Jumlah Hasil */}
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-400 sm:mb-4">
          <p className="font-mono text-[11px] sm:text-xs">
            Menampilkan{" "}
            <strong className="text-white">{visibleArticles.length}</strong>{" "}
            artikel
            {mainCategory !== "Semua" && (
              <span>
                {" "}
                · {mainCategory}
                {mainCategory === "Brand" && brandSubCategory !== "Semua"
                  ? ` / ${brandSubCategory}`
                  : ""}
              </span>
            )}
            {searchQuery.trim() && (
              <span> · &ldquo;{searchQuery.trim()}&rdquo;</span>
            )}
          </p>

          {(searchQuery ||
            mainCategory !== "Semua" ||
            brandSubCategory !== "Semua" ||
            readyStockOnly) && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="cursor-pointer font-mono text-[11px] text-zinc-400 underline underline-offset-4 transition hover:text-white"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Grid Kartu Produk (2 kolom rapi di HP) */}
        {visibleArticles.length > 0 ? (
          <section
            aria-label="Daftar produk katalog"
            className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5"
          >
            {visibleArticles.map((article, idx) => (
              <ProductCard
                key={article.id}
                article={article}
                onSelect={handleOpenArticle}
                priority={idx < 8}
              />
            ))}
          </section>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-800/90 bg-[#0b0b0d] px-6 py-16 text-center">
            <img
              src={SITE_CONFIG.assets.logoEmblem}
              alt=""
              aria-hidden="true"
              className="logo-on-dark mb-4 h-12 w-12 object-contain opacity-25"
            />
            <p className="text-sm font-semibold text-zinc-200">
              Artikel tidak ditemukan
            </p>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              Coba ubah kata kunci pencarian, kategori, atau matikan filter
              Ready Stock Saja.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 cursor-pointer rounded-lg bg-white px-4 py-2 font-mono text-xs font-bold tracking-wider text-black uppercase transition hover:bg-zinc-200"
            >
              Tampilkan Semua Artikel
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-900 bg-[#070709]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={SITE_CONFIG.assets.logoEmblem}
              alt="Logo Hailstorm"
              className="logo-on-dark h-8 w-8 object-contain opacity-85"
            />
            <div>
              <p className="font-mono text-xs font-bold tracking-[0.2em] text-zinc-200 uppercase">
                {SITE_CONFIG.brandName} · {SITE_CONFIG.catalogLabel}
              </p>
              <p className="text-[11px] text-zinc-500">
                Official Streetwear &amp; Band Merchandise Reseller Catalog
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <a
              href={buildWhatsAppGeneralUrl("reseller")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#22c55e] px-3.5 py-2 font-mono text-xs font-bold text-black transition hover:bg-[#16a34a]"
            >
              <MessageCircle className="h-4 w-4 fill-current" />
              <span>
                Admin Reseller/Wholesale · {SITE_CONFIG.whatsapp.reseller.displayNumber}
              </span>
            </a>
            <a
              href={buildWhatsAppGeneralUrl("retail")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-[#0f0f12] px-3.5 py-2 font-mono text-xs font-semibold text-zinc-200 transition hover:border-white hover:bg-white hover:text-black"
            >
              <MessageCircle className="h-4 w-4" />
              <span>
                Admin Satuan · {SITE_CONFIG.whatsapp.retail.displayNumber}
              </span>
            </a>
          </div>
        </div>
      </footer>

      {/* Tombol Kembali ke Atas */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Kembali ke atas"
          className="fixed bottom-5 right-5 z-30 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-zinc-700 bg-black/90 text-white shadow-lg backdrop-blur-md transition hover:border-white hover:bg-white hover:text-black"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {/* Modal Scanner QR Code */}
      {isQrOpen && (
        <QrScannerModal
          onClose={() => setIsQrOpen(false)}
          onScanCode={handleQrScanCode}
          onFallbackSearch={handleQrFallbackSearch}
        />
      )}

      {/* Modal Detail Produk (Bottom-Sheet di HP) */}
      {selectedModal && (
        <ProductModal
          key={`${selectedModal.article.id}-${selectedModal.variantIndex}`}
          article={selectedModal.article}
          initialVariantIndex={selectedModal.variantIndex}
          fromQrScan={selectedModal.fromQrScan}
          onClose={() => setSelectedModal(null)}
        />
      )}
    </div>
  );
}
