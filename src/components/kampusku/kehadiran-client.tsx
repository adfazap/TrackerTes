"use client";

import { useState } from "react";
import Link from "next/link";
import { SESSION_STATUS_LABELS, type SessionStatus } from "@/lib/kampusku";
import type {
  AttendanceSummary,
  SessionWithCourse,
} from "@/services/sessions.service";

interface KehadiranClientProps {
  summary: AttendanceSummary;
  sessions: SessionWithCourse[];
}

export function KehadiranClient({ summary, sessions }: KehadiranClientProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | SessionStatus>(
    "all",
  );

  const filtered =
    statusFilter === "all"
      ? sessions
      : sessions.filter((s) => s.status === statusFilter);

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Modul 2 (ATT-03 &amp; ATT-04) &bull; Kalkulator Kehadiran Real-Time
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Rekap &amp; Persentase Kehadiran
          </h1>
        </div>
        <Link
          href="/app/jadwal"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          Buka Jadwal &amp; Absensi
        </Link>
      </header>

      {/* Strip KPI Kehadiran Flush */}
      <section className="grid grid-cols-2 border-b border-slate-200 bg-white lg:grid-cols-4">
        <article className="border-r border-b border-slate-200 p-4 lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Persentase Total
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-700">
            {summary.percentage !== null
              ? `${summary.percentage.toString().replace(".", ",")}%`
              : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {summary.attended} Hadir dari {summary.totalActive} sesi aktif
          </p>
        </article>
        <article className="border-b border-slate-200 p-4 lg:border-r lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Hadir (GPS + Selfie)
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {summary.attended} Sesi
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Status attended tervalidasi
          </p>
        </article>
        <article className="border-r border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">
            Izin &amp; Bolos
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {summary.excused} / {summary.absent}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {summary.excused} Izin/Sakit &bull; {summary.absent} Bolos
          </p>
        </article>
        <article className="p-4">
          <span className="text-xs font-semibold text-slate-500">
            Kelas Kosong
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {summary.emptyClass} Sesi
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Netral (tidak mengurangi persentase)
          </p>
        </article>
      </section>

      {/* Grid 2 Kolom Flush */}
      <div className="grid flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1.38fr)_minmax(320px,1fr)]">
        {/* Kolom Kiri: Log Pertemuan */}
        <section className="border-b border-slate-200 bg-white p-4 sm:p-6 lg:border-r lg:border-b-0">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Log Pertemuan (Tabel class_sessions)
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Riwayat seluruh sesi perkuliahan beserta status kehadiran
          </p>

          <div className="mb-3 flex flex-wrap overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            {(
              [
                ["all", "Semua"],
                ["attended", "Hadir"],
                ["excused", "Izin / Sakit"],
                ["absent", "Bolos"],
                ["empty_class", "Kelas Kosong"],
                ["scheduled", "Terjadwal"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`border-r border-slate-200 px-3 py-1.5 text-xs font-bold last:border-r-0 ${
                  statusFilter === val
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
              Belum ada catatan pertemuan pada filter ini.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Tanggal
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Mata Kuliah
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Jam
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Status
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Keterangan
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5 font-mono">
                        {row.sessionDate}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900">
                        {row.courseName}
                        {row.isReplacement && (
                          <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800">
                            Pengganti
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {row.startTime}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            row.status === "attended"
                              ? "bg-emerald-100 text-emerald-800"
                              : row.status === "excused"
                                ? "bg-amber-100 text-amber-800"
                                : row.status === "absent"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {SESSION_STATUS_LABELS[row.status]}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {row.status === "attended"
                          ? `GPS ${row.checkinDistanceMeters ?? 0} m + Swafoto`
                          : row.notes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Kolom Kanan: Rincian Per Matkul + Rumus */}
        <div className="flex flex-col">
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Persentase per Mata Kuliah
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Target aman minimal kehadiran semester: 75%
            </p>

            {summary.perCourse.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
                Belum ada mata kuliah yang terdaftar.
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                {summary.perCourse.map((c) => (
                  <article
                    key={c.courseId}
                    className="border-b border-slate-200 bg-white p-3.5 last:border-b-0"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-[13px] font-bold text-slate-900">
                        {c.courseName}
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        {c.percentage !== null ? `${c.percentage}%` : "—"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${c.percentage ?? 0}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {c.attended} Hadir &bull; {c.absent} Bolos &bull;{" "}
                      {c.excused} Izin &bull; {c.emptyClass} Kosong
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="flex-1 bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Rumus Kalkulator (ATT-04)
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Aturan bisnis perhitungan kehadiran sesuai PRD
            </p>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-mono text-xs font-bold text-blue-700">
                Persentase = (Hadir / (Hadir + Bolos + Izin)) &times; 100%
              </p>
              <p className="mt-1.5 text-xs text-slate-600">
                Sesi berstatus <strong>Kelas Kosong</strong> (ditiadakan dosen)
                tidak masuk ke pembagi sehingga persentase kehadiran Anda tidak
                berkurang.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
