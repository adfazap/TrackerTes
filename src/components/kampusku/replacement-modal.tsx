"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { getTodayJakartaDate } from "@/lib/kampusku";

interface CourseOption {
  id: string;
  name: string;
  buildingName: string;
}

interface ReplacementModalProps {
  courses: CourseOption[];
  defaultDate?: string;
  onClose: () => void;
  onCreated: () => void;
}

export function ReplacementModal({
  courses,
  defaultDate,
  onClose,
  onCreated,
}: ReplacementModalProps) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [sessionDate, setSessionDate] = useState(
    defaultDate ?? getTodayJakartaDate(),
  );
  const [startTime, setStartTime] = useState("13:30");
  const [endTime, setEndTime] = useState("15:30");
  const [buildingName, setBuildingName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId) {
      setError("Tambahkan jadwal master mata kuliah terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        courseId,
        sessionDate,
        startTime,
        endTime,
      };
      if (buildingName.trim()) {
        payload.buildingName = buildingName.trim();
      }
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(
          body?.error?.details?.[0]?.message ??
            body?.error?.message ??
            "Gagal menambahkan kelas pengganti.",
        );
        return;
      }
      onCreated();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="replacement-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-violet-50 px-2.5 py-0.5 text-[11px] font-bold text-violet-700">
              SCH-04 • Jadwal Insidental
            </span>
            <h2
              id="replacement-modal-title"
              className="mt-1 text-lg font-extrabold tracking-tight text-slate-900"
            >
              Tambah Kelas Pengganti
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form kelas pengganti"
            className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        {courses.length === 0 ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            Belum ada mata kuliah di jadwal master. Tambahkan jadwal master
            terlebih dahulu sebelum membuat kelas pengganti.
          </p>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="flex flex-col gap-3"
          >
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-slate-700">
                Mata Kuliah
              </span>
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.buildingName})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">
                  Tanggal Pengganti
                </span>
                <input
                  type="date"
                  required
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">
                  Gedung (Opsional)
                </span>
                <input
                  type="text"
                  value={buildingName}
                  onChange={(e) => setBuildingName(e.target.value)}
                  placeholder="Default gedung matkul"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">
                  Jam Mulai
                </span>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">
                  Jam Selesai
                </span>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            <p className="text-xs text-slate-500">
              Jadwal pengganti hanya berlaku pada tanggal terpilih dan tidak
              mengubah jadwal master mingguan.
            </p>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
              >
                {error}
              </p>
            )}

            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {submitting ? "Menambahkan..." : "Tambahkan Sesi"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
