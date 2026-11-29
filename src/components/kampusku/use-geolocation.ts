"use client";

import { useCallback, useEffect, useState } from "react";

export interface GeoState {
  lat: number | null;
  lng: number | null;
  accuracy: number | null;
  status: "idle" | "locating" | "ready" | "error";
  error: string | null;
  refresh: () => void;
}

export function useGeolocation(): GeoState {
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [status, setStatus] = useState<GeoState["status"]>("idle");
  const [error, setError] = useState<string | null>(null);

  const requestOnce = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setStatus("error");
      setError("Browser tidak mendukung HTML5 Geolocation.");
      return;
    }
    setStatus("locating");
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setStatus("ready");
      },
      (err) => {
        setStatus("error");
        if (err.code === err.PERMISSION_DENIED) {
          setError("Izin lokasi GPS ditolak. Aktifkan izin lokasi browser.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setError("Sinyal lokasi tidak tersedia.");
        } else {
          setError("Gagal mendapatkan lokasi GPS (timeout).");
        }
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 5_000 },
    );
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setAccuracy(Math.round(pos.coords.accuracy));
        setStatus("ready");
        setError(null);
      },
      (err) => {
        setStatus("error");
        if (err.code === err.PERMISSION_DENIED) {
          setError("Izin lokasi GPS ditolak.");
        } else {
          setError("Menunggu sinyal GPS akurasi tinggi.");
        }
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 10_000 },
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return { lat, lng, accuracy, status, error, refresh: requestOnce };
}
