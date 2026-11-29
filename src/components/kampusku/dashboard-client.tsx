"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Plus, RefreshCw } from "lucide-react";
import {
  calculateHaversineMeters,
  computeReverseTimeSchedule,
  EXPENSE_CATEGORY_META,
  formatIndonesianDate,
  formatRupiah,
  SESSION_STATUS_LABELS,
} from "@/lib/kampusku";
import type { CourseRecord } from "@/services/courses.service";
import type {
  AttendanceSummary,
  SessionWithCourse,
} from "@/services/sessions.service";
import type {
  ExpenseRecord,
  ExpenseSummary,
} from "@/services/expenses.service";
import { useGeolocation } from "@/components/kampusku/use-geolocation";
import { CheckInModal } from "@/components/kampusku/checkin-modal";
import { CourseModal } from "@/components/kampusku/course-modal";
import { ReplacementModal } from "@/components/kampusku/replacement-modal";
import { ExpenseModal } from "@/components/kampusku/expense-modal";

interface DashboardClientProps {
  userName: string;
  todayDate: string;
  courses: CourseRecord[];
  initialSessions: SessionWithCourse[];
  attendanceSummary: AttendanceSummary;
  initialRoutineChecks: Record<string, boolean>;
  todayExpenses: ExpenseRecord[];
  expenseSummary: ExpenseSummary;
}

export function DashboardClient({
  userName,
  todayDate,
  courses,
  initialSessions,
  attendanceSummary,
  initialRoutineChecks,
  todayExpenses,
  expenseSummary,
}: DashboardClientProps) {
  const router = useRouter();
  const geo = useGeolocation();

  const [sessions, setSessions] = useState(initialSessions);
  const [routineChecks, setRoutineChecks] = useState(initialRoutineChecks);
  const [checkInTarget, setCheckInTarget] = useState<SessionWithCourse | null>(
    null,
  );
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showReplacementModal, setShowReplacementModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reverse-Time Scheduler dinamis: ambil kelas paling awal yang BUKAN empty_class
  const activeSessions = sessions.filter((s) => s.status !== "empty_class");
  const firstActiveSession = activeSessions[0] ?? null;
  const routineSteps = firstActiveSession
    ? computeReverseTimeSchedule(firstActiveSession.startTime)
    : [];

  const firstClassDistance =
    firstActiveSession && geo.lat !== null && geo.lng !== null
      ? calculateHaversineMeters(
          geo.lat,
          geo.lng,
          firstActiveSession.latitude,
          firstActiveSession.longitude,
        )
      : null;

  async function toggleRoutineStep(stepKey: string) {
    const nextValue = !routineChecks[stepKey];
    setRoutineChecks((prev) => ({ ...prev, [stepKey]: nextValue }));
    try {
      await fetch("/api/routine", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routineDate: todayDate,
          stepKey,
          completed: nextValue,
        }),
      });
    } catch {
      setRoutineChecks((prev) => ({ ...prev, [stepKey]: !nextValue }));
    }
  }

  async function changeSessionStatus(
    sessionId: string,
    status: "scheduled" | "absent" | "excused" | "empty_class",
    notes = "",
  ) {
    setBusySessionId(sessionId);
    setActionError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
      });
      const body = await res.json();
      if (!res.ok) {
        setActionError(body?.error?.message ?? "Gagal mengubah status sesi.");
        return;
      }
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? body.data : s)),
      );
      router.refresh();
    } catch {
      setActionError("Gagal terhubung ke server.");
    } finally {
      setBusySessionId(null);
    }
  }

  const krlStep = routineSteps.find((s) => s.key === "krl");
  const sleepStep = routineSteps.find((s) => s.key === "sleep");
  const topCategory = [...expenseSummary.byCategory].sort(
    (a, b) => b.amount - a.amount,
  )[0];

  return (
    <div className="flex flex-1 flex-col">
      {/* Topbar Flush */}
      <header className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {formatIndonesianDate(todayDate)} &bull; KampusKu Komuter
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Welcome, {userName}.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={geo.refresh}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              geo.status === "ready"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-slate-50 text-slate-700"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                geo.status === "ready" ? "bg-emerald-600" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            {geo.status === "ready"
              ? firstClassDistance !== null
                ? `GPS Aktif • ${firstClassDistance} m`
                : `GPS Aktif (±${geo.accuracy ?? "?"} m)`
              : "Aktifkan GPS"}
            <RefreshCw className="size-3" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setShowExpenseModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Catat Pengeluaran
          </button>
        </div>
      </header>

      {/* Hero Banner Flush */}
      <section
        className="flex flex-col gap-4 border-b border-blue-900 bg-gradient-to-br from-blue-700 via-blue-900 to-slate-950 px-4 py-5 text-white sm:px-6 lg:flex-row lg:items-center lg:justify-between"
        aria-label="Ringkasan kelas pertama dan keberangkatan KRL"
      >
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-900">
              {firstActiveSession
                ? "Kelas Pertama Aktif"
                : "Jadwal Kosong Hari Ini"}
            </span>
            <span className="rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-blue-100">
              Commuter Line &bull; Estimasi 1 Jam
            </span>
          </div>

          {firstActiveSession ? (
            <>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
                {firstActiveSession.courseName} &mdash;{" "}
                <span className="font-mono">
                  {firstActiveSession.startTime} WIB
                </span>
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {firstActiveSession.buildingName} &bull; Koordinat{" "}
                <span className="font-mono">
                  {firstActiveSession.latitude.toFixed(4)},{" "}
                  {firstActiveSession.longitude.toFixed(4)}
                </span>{" "}
                &bull; Radius &le; {firstActiveSession.radiusMeters} m
                {firstClassDistance !== null && (
                  <>
                    {" "}
                    &bull; Jarak saat ini{" "}
                    <strong className="text-white">
                      {firstClassDistance} m
                    </strong>
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
                Belum ada kelas aktif hari ini
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Tambahkan jadwal kuliah master agar mesin Reverse-Time otomatis
                menghitung waktu tidur dan keberangkatan KRL Anda.
              </p>
            </>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-white/15 pt-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <div className="lg:text-right">
            <span className="block text-[11px] font-semibold text-blue-200">
              Berangkat KRL (T - 1 jam)
            </span>
            <span className="font-mono text-xl font-bold">
              {krlStep ? `${krlStep.time} WIB` : "Nonaktif"}
            </span>
            <span className="block text-[11.5px] text-slate-300">
              {sleepStep
                ? `Batas tidur H-1: ${sleepStep.time}`
                : "Tambahkan mata kuliah untuk mulai"}
            </span>
          </div>

          {firstActiveSession && firstActiveSession.status !== "attended" ? (
            <button
              type="button"
              onClick={() => setCheckInTarget(firstActiveSession)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-50"
            >
              <Camera className="size-4" aria-hidden="true" />
              Absen Hadir (GPS + Selfie)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowCourseModal(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2.5 text-xs font-bold text-blue-800 hover:bg-blue-50"
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Jadwal Master
            </button>
          )}
        </div>
      </section>

      {/* Strip KPI 4 Kartu Rapat (Flush Hairline Grid) */}
      <section
        className="grid grid-cols-2 border-b border-slate-200 bg-white lg:grid-cols-4"
        aria-label="Ringkasan metrik harian"
      >
        <article className="border-r border-b border-slate-200 p-4 lg:border-b-0">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Kehadiran Semester
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
              {attendanceSummary.percentage === null
                ? "Baru"
                : attendanceSummary.percentage >= 75
                  ? "Aman"
                  : "Perhatian"}
            </span>
          </div>
          <p className="font-mono text-xl font-bold text-slate-900">
            {attendanceSummary.percentage !== null
              ? `${attendanceSummary.percentage.toString().replace(".", ",")}%`
              : "—"}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {attendanceSummary.attended} Hadir &bull;{" "}
            {attendanceSummary.excused} Izin &bull; {attendanceSummary.absent}{" "}
            Bolos &bull; {attendanceSummary.emptyClass} Kosong
          </p>
        </article>

        <article className="border-b border-slate-200 p-4 lg:border-r lg:border-b-0">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Kelas Hari Ini
            </span>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
              {activeSessions.length} Aktif
            </span>
          </div>
          <p className="font-mono text-xl font-bold text-slate-900">
            {sessions.length} Sesi
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {courses.length} mata kuliah tersimpan di jadwal master
          </p>
        </article>

        <article className="border-r border-slate-200 p-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Pengeluaran Hari Ini
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
              {expenseSummary.todayCount} Transaksi
            </span>
          </div>
          <p className="font-mono text-xl font-bold text-slate-900">
            {formatRupiah(expenseSummary.todayTotal)}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            Tercatat untuk {todayDate}
          </p>
        </article>

        <article className="p-4">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Total Bulan Ini
            </span>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              {topCategory && topCategory.amount > 0
                ? `${topCategory.category} ${topCategory.percent}%`
                : "0%"}
            </span>
          </div>
          <p className="font-mono text-xl font-bold text-slate-900">
            {formatRupiah(expenseSummary.monthTotal)}
          </p>
          <p className="mt-1 text-[11.5px] text-slate-500">
            Rata-rata {formatRupiah(expenseSummary.dailyAverage)}/hari
          </p>
        </article>
      </section>

      {actionError && (
        <div
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-6 py-2.5 text-xs font-semibold text-rose-800"
        >
          {actionError}
        </div>
      )}

      {/* Grid Utama 2 Kolom Rapat & Full-Height Stretch */}
      <div className="grid flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1.38fr)_minmax(320px,1fr)]">
        {/* Kolom Kiri */}
        <div className="flex flex-col lg:border-r lg:border-slate-200">
          {/* Panel Jadwal & Presensi Hari Ini */}
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Jadwal Kuliah &amp; Presensi Hari Ini
                </h2>
                <p className="text-xs text-slate-500">
                  Validasi jarak Haversine &le; radius gedung + swafoto kamera
                  langsung
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(true)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  + Jadwal Master
                </button>
                <button
                  type="button"
                  onClick={() => setShowReplacementModal(true)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  + Kelas Pengganti
                </button>
              </div>
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-bold text-slate-800">
                  Belum ada sesi kuliah untuk hari ini
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tambahkan jadwal kuliah master (SCH-01) atau jadwal pengganti
                  (SCH-04) untuk memulai absensi GPS &amp; rutinitas otomatis.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                {sessions.map((session) => {
                  const dist =
                    geo.lat !== null && geo.lng !== null
                      ? calculateHaversineMeters(
                          geo.lat,
                          geo.lng,
                          session.latitude,
                          session.longitude,
                        )
                      : null;
                  const withinRadius =
                    dist !== null && dist <= session.radiusMeters;
                  const isBusy = busySessionId === session.id;

                  return (
                    <article
                      key={session.id}
                      className={`grid grid-cols-[56px_1fr] gap-3 border-b border-slate-200 p-3.5 last:border-b-0 ${
                        session.status === "empty_class"
                          ? "border-l-4 border-l-slate-300 bg-slate-50 opacity-85"
                          : session.status === "attended"
                            ? "border-l-4 border-l-emerald-600 bg-emerald-50/40"
                            : session.isReplacement
                              ? "border-l-4 border-l-violet-600 bg-violet-50/30"
                              : withinRadius
                                ? "border-l-4 border-l-emerald-500 bg-emerald-50/30"
                                : "bg-white"
                      }`}
                    >
                      <div className="flex flex-col items-center pt-0.5 font-mono">
                        <span className="text-[13px] font-bold text-slate-900">
                          {session.startTime}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {session.endTime}
                        </span>
                      </div>

                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="mb-1 flex flex-wrap gap-1.5">
                              {session.isReplacement && (
                                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-800">
                                  Kelas Pengganti
                                </span>
                              )}
                              {session.status !== "empty_class" &&
                                dist !== null && (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                      withinRadius
                                        ? "bg-emerald-100 text-emerald-800"
                                        : "bg-rose-100 text-rose-800"
                                    }`}
                                  >
                                    {withinRadius
                                      ? `Dalam Radius • ${dist} m`
                                      : `Di Luar Radius • ${dist} m`}
                                  </span>
                                )}
                            </div>
                            <h3 className="text-[15px] font-bold text-slate-900">
                              {session.courseName}
                            </h3>
                          </div>

                          <span
                            className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                              session.status === "attended"
                                ? "bg-emerald-100 text-emerald-800"
                                : session.status === "excused"
                                  ? "bg-amber-100 text-amber-800"
                                  : session.status === "absent"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-slate-200 text-slate-700"
                            }`}
                          >
                            {SESSION_STATUS_LABELS[session.status]}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-600">
                          {session.buildingName} &bull;{" "}
                          <span className="font-mono">
                            {session.latitude.toFixed(4)},{" "}
                            {session.longitude.toFixed(4)} (maks.{" "}
                            {session.radiusMeters} m)
                          </span>
                        </p>

                        {session.status === "empty_class" ? (
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-xs text-slate-500">
                              Netral — tidak wajib absen &amp; tidak mengurangi
                              persentase.
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void changeSessionStatus(
                                  session.id,
                                  "scheduled",
                                )
                              }
                              className="text-xs font-bold text-blue-700 hover:underline"
                            >
                              Aktifkan Lagi
                            </button>
                          </div>
                        ) : session.status === "attended" ? (
                          <p className="mt-2 text-xs font-semibold text-emerald-700">
                            Presensi tercatat dengan swafoto &amp; GPS (jarak{" "}
                            {session.checkinDistanceMeters ?? 0} m).
                          </p>
                        ) : (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setCheckInTarget(session)}
                              disabled={dist !== null && !withinRadius}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                                dist !== null && !withinRadius
                                  ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              <Camera className="size-3.5" aria-hidden="true" />
                              {dist !== null && !withinRadius
                                ? `Terkunci (${dist} m > ${session.radiusMeters} m)`
                                : "Absen Hadir"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void changeSessionStatus(
                                  session.id,
                                  "excused",
                                  "Izin / Sakit",
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                            >
                              Izin / Sakit
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void changeSessionStatus(
                                  session.id,
                                  "empty_class",
                                  "Ditiadakan dosen",
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                            >
                              Kelas Kosong
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Panel Persentase Kehadiran per Mata Kuliah (Flex-1 agar rapat sampai bawah) */}
          <section className="flex-1 border-b border-slate-200 bg-white p-4 sm:p-6 lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Persentase Kehadiran per Mata Kuliah
                </h2>
                <p className="text-xs text-slate-500">
                  Rumus: Hadir &divide; (Hadir + Bolos + Izin) &times; 100%
                  &mdash; Kelas kosong netral
                </p>
              </div>
              <Link
                href="/app/kehadiran"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Lihat Rekap
              </Link>
            </div>

            {attendanceSummary.perCourse.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
                Persentase per mata kuliah akan muncul setelah Anda menambahkan
                jadwal kuliah.
              </p>
            ) : (
              <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-slate-200 sm:grid-cols-2">
                {attendanceSummary.perCourse.map((item) => (
                  <article
                    key={item.courseId}
                    className="border-b border-slate-200 bg-white p-3.5 sm:odd:border-r"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-bold text-slate-900">
                        {item.courseName}
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-700">
                        {item.percentage !== null ? `${item.percentage}%` : "—"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${item.percentage ?? 0}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {item.attended} Hadir &bull; {item.absent} Bolos &bull;{" "}
                      {item.excused} Izin &bull; {item.emptyClass} Kosong
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan */}
        <div className="flex flex-col">
          {/* Panel Rutinitas Otomatis (Reverse-Time Scheduler) */}
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Rutinitas Otomatis
                </h2>
                <p className="text-xs text-slate-500">
                  {firstActiveSession
                    ? `Hitung mundur dari kelas pertama ${firstActiveSession.startTime} WIB`
                    : "Tidak ada kelas aktif hari ini"}
                </p>
              </div>
              <Link
                href="/app/rutinitas"
                className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
              >
                Reverse-Time
              </Link>
            </div>

            {routineSteps.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
                <p className="text-xs font-bold text-slate-700">
                  Rutinitas Keberangkatan Nonaktif
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Aktif otomatis begitu ada jadwal kuliah aktif hari ini.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                {routineSteps.map((step) => {
                  const checked = Boolean(routineChecks[step.key]);
                  return (
                    <label
                      key={step.key}
                      className={`flex cursor-pointer items-start gap-3 border-b border-slate-200 p-3 last:border-b-0 ${
                        step.highlight === "target"
                          ? "bg-blue-50/70"
                          : step.highlight === "krl"
                            ? "bg-blue-50/30"
                            : "bg-white hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => void toggleRoutineStep(step.key)}
                        className="mt-0.5 size-4 rounded border-slate-300 accent-emerald-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-xs font-bold ${
                              checked ? "text-emerald-700" : "text-blue-700"
                            }`}
                          >
                            {step.time}
                          </span>
                          <span className="rounded-full bg-slate-900/5 px-2 py-0.5 font-mono text-[10.5px] text-slate-500">
                            {step.offsetLabel}
                          </span>
                        </div>
                        <strong
                          className={`mt-0.5 block text-[13px] font-bold ${
                            checked
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {step.title}
                        </strong>
                        <span className="block text-[11.5px] text-slate-500">
                          {step.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            <div className="mt-3 rounded-lg border-l-4 border-blue-700 bg-blue-50 p-3 text-xs text-blue-950">
              <strong>Logika Dinamis:</strong> Jika kelas pertama ditandai{" "}
              <em>Kelas Kosong</em>, timeline mundur otomatis dihitung ulang ke
              kelas aktif berikutnya.
            </div>
          </section>

          {/* Panel Pengeluaran Harian (Flex-1 agar rapat sampai bawah) */}
          <section className="flex-1 bg-white p-4 sm:p-6">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Pengeluaran Harian
                </h2>
                <p className="text-xs text-slate-500">
                  Ringkasan kategori &amp; riwayat hari ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExpenseModal(true)}
                className="rounded-lg bg-blue-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
              >
                + Tambah
              </button>
            </div>

            <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="mb-2.5 flex items-end justify-between gap-2">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Hari Ini
                  </span>
                  <strong className="font-mono text-lg font-bold text-slate-900">
                    {formatRupiah(expenseSummary.todayTotal)}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Bulan Ini
                  </span>
                  <strong className="font-mono text-sm font-bold text-slate-700">
                    {formatRupiah(expenseSummary.monthTotal)}
                  </strong>
                </div>
              </div>

              <div className="mb-2.5 flex h-2.5 overflow-hidden rounded-full bg-slate-200">
                {expenseSummary.byCategory.map((c) => (
                  <span
                    key={c.category}
                    className={`h-full ${EXPENSE_CATEGORY_META[c.category].colorClass}`}
                    style={{ width: `${c.percent}%` }}
                  />
                ))}
              </div>

              <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                {expenseSummary.byCategory.map((c) => (
                  <li
                    key={c.category}
                    className="flex items-center gap-1.5 text-xs text-slate-600"
                  >
                    <span
                      className={`size-2.5 rounded-xs ${EXPENSE_CATEGORY_META[c.category].colorClass}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {EXPENSE_CATEGORY_META[c.category].label}
                    </span>
                    <strong className="ml-auto font-mono text-slate-900">
                      {c.percent}%
                    </strong>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                Transaksi Hari Ini
              </span>
              <Link
                href="/app/pengeluaran"
                className="text-xs font-bold text-blue-700 hover:underline"
              >
                Kelola Semua &rarr;
              </Link>
            </div>

            {todayExpenses.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Belum ada pengeluaran tercatat hari ini.
              </p>
            ) : (
              <ul className="overflow-hidden rounded-lg border border-slate-200">
                {todayExpenses.slice(0, 5).map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-3 py-2.5 last:border-b-0"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-slate-100 text-[11px] font-extrabold text-slate-700">
                      {EXPENSE_CATEGORY_META[tx.category].short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-[13px] font-bold text-slate-900">
                        {tx.description ||
                          EXPENSE_CATEGORY_META[tx.category].label}
                      </strong>
                      <span className="block text-[11px] text-slate-500">
                        {EXPENSE_CATEGORY_META[tx.category].label} &bull;{" "}
                        {tx.expenseTime}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-rose-600">
                      -{formatRupiah(tx.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Modals */}
      {checkInTarget && (
        <CheckInModal
          session={checkInTarget}
          geo={geo}
          onClose={() => setCheckInTarget(null)}
          onSuccess={(updated) => {
            setSessions((prev) =>
              prev.map((s) => (s.id === updated.id ? updated : s)),
            );
            setCheckInTarget(null);
            router.refresh();
          }}
        />
      )}

      {showCourseModal && (
        <CourseModal
          geo={geo}
          onClose={() => setShowCourseModal(false)}
          onCreated={() => {
            setShowCourseModal(false);
            router.refresh();
          }}
        />
      )}

      {showReplacementModal && (
        <ReplacementModal
          courses={courses}
          defaultDate={todayDate}
          onClose={() => setShowReplacementModal(false)}
          onCreated={() => {
            setShowReplacementModal(false);
            router.refresh();
          }}
        />
      )}

      {showExpenseModal && (
        <ExpenseModal
          onClose={() => setShowExpenseModal(false)}
          onCreated={() => {
            setShowExpenseModal(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
