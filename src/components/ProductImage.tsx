"use client";

import { useState } from "react";
import { SITE_CONFIG } from "@/config/site";

interface ProductImageProps {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  watermarkSize?: "sm" | "md" | "lg";
}

/**
 * Menampilkan gambar produk dengan watermark halus logo emblem Hailstorm
 * selama gambar dimuat atau jika artikel belum memiliki foto.
 */
export function ProductImage({
  src,
  alt,
  className = "",
  priority = false,
  watermarkSize = "md",
}: ProductImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  const sizeClass =
    watermarkSize === "sm"
      ? "w-8 h-8"
      : watermarkSize === "lg"
        ? "w-20 h-20"
        : "w-14 h-14";

  const showImage = Boolean(src) && !hasError;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c0c0e]">
      {/* Watermark emblem Hailstorm saat loading atau fallback */}
      <div
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 transition-opacity duration-300 ${
          loaded && showImage ? "opacity-0" : "opacity-100"
        }`}
      >
        <img
          src={SITE_CONFIG.assets.logoEmblem}
          alt=""
          aria-hidden="true"
          className={`logo-on-dark object-contain opacity-20 ${sizeClass} ${
            showImage && !loaded ? "animate-pulse" : ""
          }`}
        />
        {!showImage && (
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-600">
            No Preview
          </span>
        )}
      </div>

      {showImage && (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setHasError(true)}
          className={`h-full w-full object-cover transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${className}`}
        />
      )}
    </div>
  );
}
