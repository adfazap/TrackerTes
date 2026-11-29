"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, RefreshCw, X } from "lucide-react";
import {
  calculateHaversineMeters,
  getNowJakartaTime,
} from "@/lib/kampusku";
import type { SessionWithCourse } from "@/services/sessions.service";
import type { GeoState } from "@/components/kampusku/use-geolocation";

interface CheckInModalProps {
  session: SessionWithCourse;
  geo: GeoState;
  onClose: () => void;
  onSuccess: (updated: SessionWithCourse) => void;
}

export function CheckInModal({
  session,
  geo,
  onClose,
  onSuccess,
}: CheckInModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const distance =
    geo.lat !== null && geo.lng !== null
      ? calculateHaversineMeters(
          geo.lat,
          geo.lng,
          session.latitude,
          session.longitude,
        )
      : null;

  const isWithinRadius =
    distance !== null && distance <= session.radiusMeters;

  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let cancelled = false;

    async function startCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError("Browser tidak mendukung akses kamera langsung.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        activeStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch {
        setCameraError(
          "Akses kamera depan ditolak atau perangkat tidak memiliki kamera.",
        );
      }
    }

    if (!capturedUrl) {
      void startCamera();
    }

    return () => {
      cancelled = true;
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [capturedUrl]);

  function captureSelfie() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);

    // Watermark otomatis (PRD ATT-02: tanggal, jam, nama matkul, koordinat)
    const boxHeight = 76;
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(10, height - boxHeight - 10, width - 20, boxHeight);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 14px monospace";
    const timeNow = getNowJakartaTime();
    ctx.fillText(
      `${session.sessionDate} • ${timeNow} WIB`,
      20,
      height - boxHeight + 14,
    );
    ctx.fillText(
      `${session.courseName} — ${session.buildingName}`,
      20,
      height - boxHeight + 36,
    );
    const coordText =
      geo.lat !== null && geo.lng !== null
        ? `GPS: ${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)} (${distance ?? "?"} m)`
        : "GPS tidak tersedia";
    ctx.fillText(coordText, 20, height - boxHeight + 58);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    setCapturedUrl(dataUrl);
  }

  async function submitCheckIn() {
    if (!capturedUrl || geo.lat === null || geo.lng === null) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`/api/sessions/${session.id}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkinLat: geo.lat,
          checkinLng: geo.lng,
          selfieUrl: capturedUrl,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setSubmitError(body?.error?.message ?? "Gagal menyimpan presensi.");
        return;
      }
      onSuccess(body.data);
    } catch {
      setSubmitError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                isWithinRadius
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-rose-50 text-rose-800"
              }`}
            >
              {distance !== null
                ? isWithinRadius
                  ? `GPS Valid • ${distance} m ≤ ${session.radiusMeters} m`
                  : `Di Luar Radius • ${distance} m > ${session.radiusMeters} m`
                : "Menunggu Lokasi GPS..."}
            </span>
            <h2
              id="checkin-modal-title"
              className="mt-1.5 text-lg font-extrabold tracking-tight text-slate-900"
            >
              Presensi Mandiri — {session.courseName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela presensi"
            className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Camera / Captured Preview */}
        <div className="relative aspect-4/3 w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
          {capturedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={capturedUrl}
              alt="Hasil swafoto presensi dengan watermark"
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              {!cameraReady && (
                <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-slate-300">
                  {cameraError ?? "Mengaktifkan kamera depan (getUserMedia)..."}
                </div>
              )}
              <span className="absolute top-3 left-3 rounded-full bg-rose-600/90 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white">
                LIVE • KAMERA DEPAN
              </span>
              <div className="absolute inset-x-2.5 bottom-2.5 rounded-lg bg-slate-900/80 px-3 py-2 font-mono text-[11px] leading-snug text-slate-200">
                <div>
                  {session.sessionDate} • {getNowJakartaTime()} WIB
                </div>
                <div>
                  {session.courseName} — {session.buildingName}
                </div>
                <div>
                  {geo.lat !== null && geo.lng !== null
                    ? `GPS: ${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)} (${distance ?? "?"} m)`
                    : geo.error ?? "Mencari koordinat GPS..."}
                </div>
              </div>
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <p className="mt-2.5 text-xs text-slate-500">
          Unggah foto dari galeri dinonaktifkan (ATT-02). Swafoto diambil
          langsung dari kamera perangkat dan otomatis diberi <em>watermark</em>{" "}
          tanggal, jam, mata kuliah, dan koordinat GPS.
        </p>

        {submitError && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
          >
            {submitError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={geo.refresh}
            className="mr-auto inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="size-3.5" />
            Refresh GPS
          </button>

          {capturedUrl ? (
            <>
              <button
                type="button"
                onClick={() => setCapturedUrl(null)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Ulangi Foto
              </button>
              <button
                type="button"
                disabled={!isWithinRadius || submitting}
                onClick={() => void submitCheckIn()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {submitting ? "Menyimpan..." : "Konfirmasi Hadir"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!cameraReady || !isWithinRadius}
                onClick={captureSelfie}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Camera className="size-4" />
                Ambil Swafoto
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
