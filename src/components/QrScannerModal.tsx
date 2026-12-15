"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Flashlight,
  FlashlightOff,
  Loader2,
  ScanLine,
  Search,
  X,
  ZoomIn,
} from "lucide-react";
import type QrScannerType from "qr-scanner";

interface QrScannerModalProps {
  onClose: () => void;
  onScanCode: (code: string) => boolean;
  onFallbackSearch: (code: string) => void;
}

type ZoomLevel = 1 | 2;

interface ExtendedMediaTrackCapabilities extends MediaTrackCapabilities {
  zoom?: {
    min: number;
    max: number;
    step?: number;
  };
}

export function QrScannerModal({
  onClose,
  onScanCode,
  onFallbackSearch,
}: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const zoomRef = useRef<ZoomLevel>(1);
  const hardwareZoomRangeRef = useRef<{ min: number; max: number } | null>(
    null
  );
  const processingScanRef = useRef(false);

  const [cameraStatus, setCameraStatus] = useState<
    "starting" | "ready" | "error"
  >("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(1);
  const [usesDigitalZoom, setUsesDigitalZoom] = useState(false);
  const [hasFlash, setHasFlash] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [isScanningPhoto, setIsScanningPhoto] = useState(false);
  const [notFoundCode, setNotFoundCode] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const handleDecodedText = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || processingScanRef.current) return;

      processingScanRef.current = true;
      setPhotoError(null);

      const matched = onScanCode(cleaned);
      if (matched) {
        // Cocok dengan SKU -> hentikan kamera dan tutup modal scanner
        scannerRef.current?.stop();
        scannerRef.current?.destroy();
        scannerRef.current = null;
        return;
      }

      // Tidak cocok -> tampilkan info kode yang terbaca & pause sebentar
      setNotFoundCode(cleaned);
      scannerRef.current?.pause();
    },
    [onScanCode]
  );

  const applyCameraZoom = useCallback(async (target: ZoomLevel) => {
    zoomRef.current = target;
    setZoomLevel(target);

    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    const track = stream?.getVideoTracks?.()[0];
    const range = hardwareZoomRangeRef.current;

    if (track && range) {
      const desired = Math.min(range.max, Math.max(range.min, target));
      try {
        await track.applyConstraints({
          advanced: [{ zoom: desired } as MediaTrackConstraintSet],
        });
        setUsesDigitalZoom(false);
        return;
      } catch {
        // Fallback ke zoom digital jika perangkat menolak applyConstraints
      }
    }

    setUsesDigitalZoom(target === 2);
  }, []);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    let cancelled = false;

    async function initScanner() {
      const video = videoRef.current;
      if (!video) return;

      try {
        const QrScanner = (await import("qr-scanner")).default;
        if (cancelled) return;

        const scanner = new QrScanner(
          video,
          (result) => {
            handleDecodedText(result.data);
          },
          {
            preferredCamera: "environment",
            maxScansPerSecond: 15,
            highlightScanRegion: false,
            highlightCodeOutline: true,
            returnDetailedScanResult: true,
            onDecodeError: () => {
              // Normal saat kamera belum fokus ke QR
            },
            calculateScanRegion: (v) => {
              const smallest = Math.min(v.videoWidth, v.videoHeight);
              // Jika 2x aktif tanpa hardware zoom, fokuskan area scan lebih rapat di tengah
              const ratio =
                zoomRef.current === 2 && !hardwareZoomRangeRef.current
                  ? 0.44
                  : 0.68;
              const size = Math.round(smallest * ratio);
              return {
                x: Math.round((v.videoWidth - size) / 2),
                y: Math.round((v.videoHeight - size) / 2),
                width: size,
                height: size,
                downScaledWidth: 640,
                downScaledHeight: 640,
              };
            },
          }
        );

        // Dukung QR hitam-di-putih maupun putih-di-hitam (hangtag dark)
        scanner.setInversionMode("both");
        scannerRef.current = scanner;

        await scanner.start();
        if (cancelled) {
          scanner.stop();
          scanner.destroy();
          return;
        }

        // Cek kemampuan zoom hardware dan flash pada track kamera aktif
        const stream = video.srcObject as MediaStream | null;
        const track = stream?.getVideoTracks?.()[0];
        const caps = track?.getCapabilities?.() as
          | ExtendedMediaTrackCapabilities
          | undefined;

        if (caps?.zoom && caps.zoom.max > caps.zoom.min) {
          hardwareZoomRangeRef.current = {
            min: caps.zoom.min,
            max: caps.zoom.max,
          };
        } else {
          hardwareZoomRangeRef.current = null;
        }

        try {
          const flashAvailable = await scanner.hasFlash();
          if (!cancelled) setHasFlash(flashAvailable);
        } catch {
          if (!cancelled) setHasFlash(false);
        }

        setCameraStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        const isInsecure =
          typeof window !== "undefined" && !window.isSecureContext;

        setCameraStatus("error");
        if (isInsecure) {
          setCameraError(
            "Kamera langsung membutuhkan koneksi HTTPS (aktif otomatis di Vercel). Gunakan tombol \"Jepret Foto QR (Kamera HP)\" di bawah untuk langsung scan lewat foto."
          );
        } else if (/permission|denied|notallowed/i.test(msg)) {
          setCameraError(
            "Izin kamera ditolak oleh browser. Izinkan akses kamera di pengaturan browser atau gunakan tombol \"Jepret Foto QR (Kamera HP)\" di bawah."
          );
        } else {
          setCameraError(
            "Kamera tidak dapat diakses pada perangkat ini. Gunakan tombol \"Jepret Foto QR (Kamera HP)\" di bawah sebagai alternatif."
          );
        }
      }
    }

    initScanner();

    return () => {
      cancelled = true;
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (scannerRef.current) {
        scannerRef.current.stop();
        scannerRef.current.destroy();
        scannerRef.current = null;
      }
    };
  }, [onClose, handleDecodedText]);

  const handleToggleFlash = async () => {
    if (!scannerRef.current || !hasFlash) return;
    try {
      await scannerRef.current.toggleFlash();
      setFlashOn(scannerRef.current.isFlashOn());
    } catch {
      // Abaikan jika gagal menyalakan flash
    }
  };

  const handleResumeScan = async () => {
    setNotFoundCode(null);
    setPhotoError(null);
    processingScanRef.current = false;
    if (scannerRef.current && cameraStatus === "ready") {
      try {
        await scannerRef.current.start();
      } catch {
        // Biarkan tetap terbuka
      }
    }
  };

  const handlePhotoCapture = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    // Reset input agar file yang sama bisa dipilih ulang
    e.target.value = "";
    if (!file) return;

    setIsScanningPhoto(true);
    setPhotoError(null);
    setNotFoundCode(null);
    processingScanRef.current = false;

    try {
      const QrScanner = (await import("qr-scanner")).default;
      const result = await QrScanner.scanImage(file, {
        returnDetailedScanResult: true,
        alsoTryWithoutScanRegion: true,
      });
      handleDecodedText(result.data);
    } catch {
      setPhotoError(
        "QR Code tidak terbaca di foto tersebut. Pastikan QR pada hangtag terlihat jelas, cukup cahaya, dan fokus."
      );
    } finally {
      setIsScanningPhoto(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/90 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-zinc-800 bg-[#0b0b0d] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle mobile */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <span className="h-1 w-10 rounded-full bg-zinc-700" />
        </div>

        {/* Header Modal Scanner */}
        <div className="flex items-center justify-between border-b border-zinc-800/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-white">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="qr-scanner-title"
                className="text-sm font-bold tracking-wide text-white uppercase"
              >
                Scan QR Hangtag
              </h2>
              <p className="font-mono text-[10px] text-zinc-400">
                Arahkan kamera ke QR Code Barcode / SKU produk
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup scanner QR"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-zinc-700/90 bg-zinc-900 text-zinc-200 transition hover:border-white hover:bg-white hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Area Viewfinder Kamera */}
        <div className="overflow-y-auto p-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-zinc-800 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`h-full w-full object-cover transition-transform duration-300 ${
                usesDigitalZoom ? "scale-[1.75]" : "scale-100"
              } ${cameraStatus === "ready" ? "opacity-100" : "opacity-0"}`}
            />

            {/* Overlay Area Bidik Aktif */}
            {cameraStatus === "ready" && !notFoundCode && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                {/* Mask gelap halus di pinggir */}
                <div className="relative h-[68%] w-[68%] rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                  {/* Sudut bidik putih tajam */}
                  <span className="absolute -left-0.5 -top-0.5 h-7 w-7 rounded-tl-lg border-l-[3px] border-t-[3px] border-white" />
                  <span className="absolute -right-0.5 -top-0.5 h-7 w-7 rounded-tr-lg border-r-[3px] border-t-[3px] border-white" />
                  <span className="absolute -bottom-0.5 -left-0.5 h-7 w-7 rounded-bl-lg border-b-[3px] border-l-[3px] border-white" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-7 w-7 rounded-br-lg border-b-[3px] border-r-[3px] border-white" />

                  {/* Garis laser animasi */}
                  <div className="animate-qr-scan absolute inset-x-3 top-0 h-0.5 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.95)]" />
                </div>
              </div>
            )}

            {/* Kontrol Zoom 1x / 2x & Flash di atas viewfinder */}
            {cameraStatus === "ready" && (
              <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
                <div className="flex items-center rounded-full border border-white/20 bg-black/80 p-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => applyCameraZoom(1)}
                    className={`cursor-pointer rounded-full px-3 py-1 font-mono text-xs font-bold transition ${
                      zoomLevel === 1
                        ? "bg-white text-black"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    1x
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCameraZoom(2)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 font-mono text-xs font-bold transition ${
                      zoomLevel === 2
                        ? "bg-white text-black"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                    <span>2x</span>
                  </button>
                </div>

                {hasFlash && (
                  <button
                    type="button"
                    onClick={handleToggleFlash}
                    aria-label={flashOn ? "Matikan lampu flash" : "Nyalakan lampu flash"}
                    className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition ${
                      flashOn
                        ? "border-amber-400 bg-amber-400 text-black"
                        : "border-white/20 bg-black/80 text-white hover:bg-white hover:text-black"
                    }`}
                  >
                    {flashOn ? (
                      <FlashlightOff className="h-4 w-4" />
                    ) : (
                      <Flashlight className="h-4 w-4" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Status Memuat Kamera */}
            {cameraStatus === "starting" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 p-6 text-center">
                <Loader2 className="h-7 w-7 animate-spin text-white" />
                <p className="font-mono text-xs text-zinc-300">
                  Membuka kamera belakang...
                </p>
              </div>
            )}

            {/* Status Error Kamera */}
            {cameraStatus === "error" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  {cameraError}
                </p>
              </div>
            )}
          </div>

          {/* Info Tip Hangtag */}
          {cameraStatus === "ready" && !notFoundCode && !photoError && (
            <p className="mt-2.5 text-center text-[11px] text-zinc-400">
              QR hangtag kecil? Tekan <strong className="text-white">2x</strong>{" "}
              untuk memperbesar fokus kamera.
            </p>
          )}

          {/* Pesan jika SKU tidak ditemukan */}
          {notFoundCode && (
            <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs font-semibold text-amber-200">
                    Barcode / SKU tidak ditemukan di katalog
                  </p>
                  <p className="break-all rounded bg-black/50 px-2 py-1 font-mono text-[11px] text-zinc-200">
                    {notFoundCode}
                  </p>
                  <div className="flex gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={handleResumeScan}
                      className="flex-1 cursor-pointer rounded-lg bg-white px-3 py-2 font-mono text-[11px] font-bold text-black uppercase transition hover:bg-zinc-200"
                    >
                      Scan Ulang
                    </button>
                    <button
                      type="button"
                      onClick={() => onFallbackSearch(notFoundCode)}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-[11px] font-semibold text-zinc-100 uppercase transition hover:border-white"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>Cari Teks</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Pesan error jepret foto */}
          {photoError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{photoError}</span>
            </div>
          )}
        </div>

        {/* Tombol Cadangan: Jepret Foto QR (Kamera HP) */}
        <div className="border-t border-zinc-800 bg-[#08080a] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoCapture}
            className="hidden"
          />
          <button
            type="button"
            disabled={isScanningPhoto}
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 text-sm font-bold text-white transition hover:border-white hover:bg-white hover:text-black active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isScanningPhoto ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Membaca QR dari Foto...</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                <span>Jepret Foto QR (Kamera HP)</span>
              </>
            )}
          </button>
          <p className="mt-2 text-center font-mono text-[10px] text-zinc-500">
            Alternatif jika kamera live kurang fokus pada QR hangtag kecil
          </p>
        </div>
      </div>
    </div>
  );
}
