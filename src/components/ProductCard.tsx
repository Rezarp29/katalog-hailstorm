"use client";

import { Images } from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { formatPriceRange, formatWarehouseStockStatus } from "@/lib/catalog";
import type { ProductArticle } from "@/types/catalog";

interface ProductCardProps {
  article: ProductArticle;
  onSelect: (article: ProductArticle) => void;
  priority?: boolean;
}

export function ProductCard({
  article,
  onSelect,
  priority = false,
}: ProductCardProps) {
  const categoryLabel =
    article.mainCategory === "Band"
      ? "BAND MERCH"
      : article.subCategory.toUpperCase();

  const stockText = formatWarehouseStockStatus(article.totalStock);

  return (
    <article
      onClick={() => onSelect(article)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(article);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Lihat detail ${article.name}`}
      className="group relative flex cursor-pointer flex-col overflow-hidden rounded-lg border border-zinc-800/90 bg-[#0e0e10] transition-all duration-200 hover:border-zinc-500/80 hover:bg-[#131316] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
    >
      {/* Foto Utama */}
      <div className="relative aspect-[4/5] w-full overflow-hidden border-b border-zinc-800/80 bg-[#0a0a0c]">
        <ProductImage
          src={article.images[0]}
          alt={article.name}
          priority={priority}
          className={`transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
            !article.hasStock ? "opacity-45 grayscale" : ""
          }`}
        />

        {/* Badge Kategori */}
        <div className="absolute left-2 top-2 z-10 flex items-center gap-1.5 sm:left-2.5 sm:top-2.5">
          <span
            className={`inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider uppercase backdrop-blur-md sm:px-2 sm:text-[10px] ${
              article.mainCategory === "Band"
                ? "bg-white text-black"
                : "border border-white/20 bg-black/75 text-zinc-100"
            }`}
          >
            {categoryLabel}
          </span>
        </div>

        {/* Indikator Jumlah Foto */}
        {article.images.length > 1 && (
          <div className="absolute right-2 top-2 z-10 inline-flex items-center gap-1 rounded border border-white/15 bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 backdrop-blur-md sm:right-2.5 sm:top-2.5">
            <Images className="h-3 w-3" />
            <span>{article.images.length}</span>
          </div>
        )}

        {/* Overlay Habis */}
        {!article.hasStock && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
            <span className="border border-white/40 bg-black/85 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.22em] text-zinc-200 uppercase sm:px-3 sm:text-[11px]">
              STOK HABIS
            </span>
          </div>
        )}
      </div>

      {/* Konten Kartu */}
      <div className="flex flex-1 flex-col justify-between gap-2 p-2.5 sm:gap-2.5 sm:p-3.5">
        <div className="space-y-1">
          <p className="truncate font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
            {article.primarySku}
          </p>
          <h3 className="line-clamp-2 text-[12.5px] leading-snug font-semibold tracking-tight text-zinc-100 group-hover:text-white sm:text-sm">
            {article.name}
          </h3>
        </div>

        <div className="space-y-2 pt-1">
          {/* Harga */}
          <p className="font-mono text-[13px] font-bold tracking-tight text-white tabular-nums sm:text-[15px]">
            {formatPriceRange(article.minPrice, article.maxPrice)}
          </p>

          {/* Status Total Stok Gudang Utama */}
          <div
            className={`flex items-start gap-1.5 rounded-md border px-2 py-1.5 text-[10.5px] leading-tight font-medium sm:text-[11px] ${
              article.hasStock
                ? "border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-300"
                : "border-zinc-800 bg-zinc-950/70 text-zinc-500"
            }`}
          >
            <span
              className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                article.hasStock ? "bg-emerald-400" : "bg-zinc-600"
              }`}
              aria-hidden="true"
            />
            <span>{stockText}</span>
          </div>

          {/* Daftar Varian Ukuran + Jumlah Stok per Size */}
          <div className="flex flex-wrap gap-1">
            {article.variants.map((variant) => {
              const isOut = variant.stock <= 0;
              return (
                <span
                  key={`${variant.itemId}-${variant.sku}-${variant.displayLabel}`}
                  title={
                    isOut
                      ? `${variant.displayLabel}: Habis (0 Pcs)`
                      : `${variant.displayLabel}: ${variant.stock} Pcs`
                  }
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums sm:text-[11px] ${
                    isOut
                      ? "border-zinc-800/80 bg-zinc-950/60 text-zinc-600 line-through opacity-45"
                      : "border-zinc-700/80 bg-zinc-900/90 text-zinc-100"
                  }`}
                >
                  <span className="font-semibold">{variant.displayLabel}</span>
                  <span
                    className={
                      isOut ? "text-zinc-600" : "text-emerald-400"
                    }
                  >
                    {variant.stock}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}
