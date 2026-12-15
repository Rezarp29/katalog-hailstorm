"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  Package,
  QrCode,
  X,
} from "lucide-react";
import { ProductImage } from "@/components/ProductImage";
import { buildWhatsAppOrderUrl, SITE_CONFIG } from "@/config/site";
import { formatRupiah, formatWarehouseStockStatus } from "@/lib/catalog";
import type { ProductArticle } from "@/types/catalog";

interface ProductModalProps {
  article: ProductArticle;
  initialVariantIndex?: number;
  fromQrScan?: boolean;
  onClose: () => void;
}

export function ProductModal({
  article,
  initialVariantIndex = 0,
  fromQrScan = false,
  onClose,
}: ProductModalProps) {
  const safeInitialIdx =
    initialVariantIndex >= 0 && initialVariantIndex < article.variants.length
      ? initialVariantIndex
      : 0;

  const [selectedVariantIdx, setSelectedVariantIdx] =
    useState<number>(safeInitialIdx);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [copiedSku, setCopiedSku] = useState<boolean>(false);

  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const selectedVariant =
    article.variants[selectedVariantIdx] ?? article.variants[0];
  const images = article.images;
  const hasMultipleImages = images.length > 1;
  const stockStatusText = formatWarehouseStockStatus(article.totalStock);

  const goPrevImage = useCallback(() => {
    if (!hasMultipleImages) return;
    setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
  }, [hasMultipleImages, images.length]);

  const goNextImage = useCallback(() => {
    if (!hasMultipleImages) return;
    setActiveImageIdx((prev) => (prev + 1) % images.length);
  }, [hasMultipleImages, images.length]);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goPrevImage();
      if (e.key === "ArrowRight") goNextImage();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, goPrevImage, goNextImage]);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartX.current = touch?.clientX ?? null;
    touchStartY.current = touch?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !hasMultipleImages) return;
    const touch = e.changedTouches[0];
    const endX = touch?.clientX ?? touchStartX.current;
    const endY = touch?.clientY ?? (touchStartY.current ?? 0);
    const diffX = touchStartX.current - endX;
    const diffY = Math.abs((touchStartY.current ?? endY) - endY);

    // Hanya geser foto jika gerakan dominan horizontal
    if (Math.abs(diffX) > 36 && Math.abs(diffX) > diffY) {
      if (diffX > 0) goNextImage();
      else goPrevImage();
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleCopySku = async () => {
    if (!selectedVariant?.sku) return;
    try {
      await navigator.clipboard.writeText(selectedVariant.sku);
      setCopiedSku(true);
      setTimeout(() => setCopiedSku(false), 1800);
    } catch {
      // Abaikan jika clipboard API tidak diizinkan browser
    }
  };

  const whatsappResellerUrl = buildWhatsAppOrderUrl({
    name: article.name,
    sku: selectedVariant?.sku || article.primarySku,
    variation: selectedVariant?.displayLabel || "All Size",
    type: "reseller",
  });

  const whatsappRetailUrl = buildWhatsAppOrderUrl({
    name: article.name,
    sku: selectedVariant?.sku || article.primarySku,
    variation: selectedVariant?.displayLabel || "All Size",
    type: "retail",
  });

  const categoryLabel =
    article.mainCategory === "Band"
      ? "BAND MERCHANDISE"
      : `BRAND · ${article.subCategory.toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl border border-zinc-800 bg-[#0b0b0d] shadow-2xl sm:max-h-[90vh] sm:rounded-xl md:grid md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle Mobile Bottom-Sheet */}
        <div className="flex shrink-0 items-center justify-center border-b border-zinc-900 bg-[#09090b] py-2 md:hidden">
          <span className="h-1 w-11 rounded-full bg-zinc-700" />
        </div>

        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="absolute right-3 top-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-zinc-700/90 bg-black/85 text-zinc-100 backdrop-blur-md transition-colors hover:border-white hover:bg-white hover:text-black"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Area Scroll Mobile (Gabungan Galeri + Detail) / Split 2 Kolom di Desktop */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:col-span-12 md:grid md:grid-cols-12 md:overflow-hidden">
          {/* Kolom Kiri: Slider Galeri Foto */}
          <div className="flex shrink-0 flex-col border-b border-zinc-800/80 bg-[#070709] md:col-span-6 md:border-b-0 md:border-r">
            <div
              className="relative aspect-square w-full touch-pan-y overflow-hidden sm:aspect-[4/4] md:aspect-[4/5]"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              <ProductImage
                key={images[activeImageIdx] ?? "empty"}
                src={images[activeImageIdx]}
                alt={`${article.name} — Foto ${activeImageIdx + 1}`}
                priority
                watermarkSize="lg"
                className="select-none bg-[#070709] object-contain"
              />

              {/* Navigasi Slider */}
              {hasMultipleImages && (
                <>
                  <button
                    type="button"
                    onClick={goPrevImage}
                    aria-label="Foto sebelumnya"
                    className="absolute left-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition hover:bg-white hover:text-black"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNextImage}
                    aria-label="Foto berikutnya"
                    className="absolute right-2.5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/75 text-white backdrop-blur-md transition hover:bg-white hover:text-black"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Indikator Dots & Counter */}
                  <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 backdrop-blur-md">
                    {images.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`Pilih foto ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                          idx === activeImageIdx
                            ? "w-4 bg-white"
                            : "w-1.5 bg-zinc-500"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="absolute bottom-3 right-3 z-20 rounded border border-white/15 bg-black/80 px-2 py-0.5 font-mono text-[11px] text-zinc-200 backdrop-blur-md">
                    {activeImageIdx + 1} / {images.length}
                  </div>
                </>
              )}
            </div>

            {/* Strip Thumbnail */}
            {hasMultipleImages && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-zinc-800/80 bg-[#09090b] p-2.5">
                {images.map((imgUrl, idx) => (
                  <button
                    key={imgUrl}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`Lihat foto ${idx + 1}`}
                    className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-md border transition-all ${
                      idx === activeImageIdx
                        ? "border-white ring-1 ring-white"
                        : "border-zinc-800 opacity-55 hover:opacity-100"
                    }`}
                  >
                    <ProductImage
                      src={imgUrl}
                      alt=""
                      watermarkSize="sm"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Kolom Kanan: Info Detail, Varian & Sticky CTA WhatsApp */}
          <div className="flex flex-col md:col-span-6 md:min-h-0 md:max-h-[90vh]">
            <div className="space-y-5 p-4 sm:p-6 md:flex-1 md:overflow-y-auto">
              {/* Header Artikel */}
              <div className="space-y-2 md:pr-8">
                <div className="flex flex-wrap items-center gap-2">
                  {fromQrScan && (
                    <span className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-300 uppercase">
                      <QrCode className="h-3 w-3" />
                      Hasil Scan QR
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${
                      article.mainCategory === "Band"
                        ? "bg-white text-black"
                        : "border border-zinc-700 bg-zinc-900 text-zinc-200"
                    }`}
                  >
                    {categoryLabel}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {article.rawCategory}
                  </span>
                </div>

                <h2
                  id="product-modal-title"
                  className="text-lg leading-snug font-bold tracking-tight text-white sm:text-xl"
                >
                  {article.name}
                </h2>

                {/* SKU, Barcode & Copy */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-zinc-400">
                      SKU:{" "}
                      <strong className="font-semibold text-zinc-100">
                        {selectedVariant?.sku || article.primarySku}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySku}
                      className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 font-mono text-[10px] text-zinc-300 transition hover:border-zinc-600 hover:text-white"
                    >
                      {copiedSku ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          <span className="text-emerald-400">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Salin SKU</span>
                        </>
                      )}
                    </button>
                  </div>

                  {selectedVariant?.barcode && (
                    <span className="inline-flex items-center gap-1 rounded border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                      <span className="text-zinc-500">Barcode:</span>
                      <strong className="font-semibold text-zinc-100">
                        {selectedVariant.barcode}
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Harga & Total Stok Gudang Utama */}
              <div className="space-y-3 rounded-xl border border-zinc-800/90 bg-[#111114] p-4">
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                    Harga Jual
                  </p>
                  <p className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                    {formatRupiah(selectedVariant?.sellPrice ?? article.minPrice)}
                  </p>
                </div>

                <div
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                    article.hasStock
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-zinc-800 bg-zinc-950/80 text-zinc-400"
                  }`}
                >
                  <Package className="h-4 w-4 shrink-0" />
                  <span>{stockStatusText}</span>
                </div>
              </div>

              {/* Pilihan Varian Ukuran + Detail Stok per Size */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold tracking-wider text-zinc-300 uppercase">
                    Pilih Ukuran / Stok per Size
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {selectedVariant?.displayLabel || "All Size"}:{" "}
                    <strong
                      className={
                        (selectedVariant?.stock ?? 0) > 0
                          ? "text-emerald-400"
                          : "text-zinc-500"
                      }
                    >
                      {(selectedVariant?.stock ?? 0) > 0
                        ? `${selectedVariant.stock} Pcs`
                        : "Habis"}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {article.variants.map((variant, idx) => {
                    const isSelected = idx === selectedVariantIdx;
                    const isOut = variant.stock <= 0;
                    return (
                      <button
                        key={`${variant.itemId}-${variant.sku}-${idx}`}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`flex min-h-[54px] cursor-pointer flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center font-mono transition-all active:scale-[0.97] ${
                          isSelected
                            ? "border-white bg-white text-black shadow-md"
                            : isOut
                              ? "border-zinc-800/80 bg-zinc-950/60 text-zinc-600 hover:border-zinc-700"
                              : "border-zinc-700/90 bg-zinc-900/90 text-zinc-100 hover:border-zinc-400"
                        }`}
                      >
                        <span
                          className={`text-sm font-bold leading-tight ${
                            isOut && !isSelected
                              ? "line-through opacity-60"
                              : ""
                          }`}
                        >
                          {variant.displayLabel}
                        </span>
                        <span
                          className={`mt-0.5 text-[10.5px] font-semibold tabular-nums ${
                            isSelected
                              ? isOut
                                ? "text-zinc-600"
                                : "text-emerald-700"
                              : isOut
                                ? "text-zinc-600"
                                : "text-emerald-400"
                          }`}
                        >
                          {isOut ? "Habis (0)" : `${variant.stock} Pcs`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deskripsi Produk */}
              {article.description && (
                <div className="space-y-2 border-t border-zinc-800/80 pt-4 pb-2">
                  <h3 className="font-mono text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
                    Deskripsi Produk
                  </h3>
                  <div className="whitespace-pre-line text-xs leading-relaxed text-zinc-300 sm:text-[13px]">
                    {article.description}
                  </div>
                </div>
              )}
            </div>

            {/* Footer CTA WhatsApp Desktop */}
            <div className="hidden border-t border-zinc-800 bg-[#09090b] p-4 sm:px-6 md:block">
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={whatsappResellerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center rounded-xl bg-[#22c55e] px-3 py-2.5 text-center text-black transition-all hover:bg-[#16a34a] active:scale-[0.99]"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide">
                    <MessageCircle className="h-4 w-4 fill-current" />
                    <span>Order Reseller</span>
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] font-semibold text-black/75">
                    Wholesale · {SITE_CONFIG.whatsapp.reseller.displayNumber}
                  </span>
                </a>
                <a
                  href={whatsappRetailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-center text-white transition-all hover:border-white hover:bg-white hover:text-black active:scale-[0.99]"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide">
                    <MessageCircle className="h-4 w-4" />
                    <span>Order Satuan</span>
                  </span>
                  <span className="mt-0.5 font-mono text-[10px] opacity-75">
                    Eceran · {SITE_CONFIG.whatsapp.retail.displayNumber}
                  </span>
                </a>
              </div>
              <p className="mt-2 truncate text-center font-mono text-[10px] text-zinc-500">
                Size terpilih: {selectedVariant?.displayLabel || "All Size"} ·{" "}
                {selectedVariant?.sku || article.primarySku}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Bottom CTA WhatsApp Khusus Layar HP (Selalu Menempel di Bawah Layar) */}
        <div className="shrink-0 border-t border-zinc-800 bg-[#09090b]/95 px-3.5 pt-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
          <div className="grid grid-cols-2 gap-2">
            <a
              href={whatsappResellerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-center rounded-xl bg-[#22c55e] px-2.5 py-2.5 text-center text-black shadow-lg transition-all active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <MessageCircle className="h-4 w-4 fill-current" />
                <span>WA Reseller</span>
              </span>
              <span className="mt-0.5 font-mono text-[9.5px] font-semibold text-black/75">
                Wholesale
              </span>
            </a>
            <a
              href={whatsappRetailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-2.5 py-2.5 text-center text-white transition-all active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <MessageCircle className="h-4 w-4" />
                <span>WA Satuan</span>
              </span>
              <span className="mt-0.5 font-mono text-[9.5px] text-zinc-400">
                Pembelian Ecer
              </span>
            </a>
          </div>
          <p className="mt-1.5 truncate text-center font-mono text-[10px] text-zinc-400">
            Size:{" "}
            <strong className="text-zinc-200">
              {selectedVariant?.displayLabel || "All Size"}
            </strong>{" "}
            · SKU: {selectedVariant?.sku || article.primarySku}
          </p>
        </div>
      </div>
    </div>
  );
}
