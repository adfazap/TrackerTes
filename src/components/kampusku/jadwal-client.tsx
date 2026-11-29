"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  calculateHaversineMeters,
  DAY_NAMES_ID,
  formatIndonesianDate,
  SESSION_STATUS_LABELS,
} from "@/lib/kampusku";
import type { CourseRecord } from "@/services/courses.service";
import type { SessionWithCourse } from "@/services/sessions.service";
import { useGeolocation } from "@/components/kampusku/use-geolocation";
import { CheckInModal } from "@/components/kampusku/checkin-modal";
import { CourseModal } from "@/components/kampusku/course-modal";
import { ReplacementModal } from "@/components/kampusku/replacement-modal";

interface JadwalClientProps {
  todayDate: string;
  initialCourses: CourseRecord[];
  initialTodaySessions: SessionWithCourse[];
  proofSessions: SessionWithCourse[];
}

export function JadwalClient({
  todayDate,
  initialCourses,
  initialTodaySessions,
  proofSessions,
}: JadwalClientProps) {
  const router = useRouter();
  const geo = useGeolocation();

  const [tab, setTab] = useState<"sesi" | "master" | "bukti">("sesi");
  const [courses, setCourses] = useState(initialCourses);
  const [sessions, setSessions] = useState(initialTodaySessions);
  const [checkInTarget, setCheckInTarget] = useState<SessionWithCourse | null>(
    null,
  );
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showReplacementModal, setShowReplacementModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const firstSession = sessions.find((s) => s.status !== "empty_class") ?? null;
  const firstDistance =
    firstSession && geo.lat !== null && geo.lng !== null
      ? calculateHaversineMeters(
          geo.lat,
          geo.lng,
          firstSession.latitude,
          firstSession.longitude,
        )
      : null;

  async function handleDeleteCourse(courseId: string) {
    setBusyId(courseId);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Gagal menghapus jadwal master.");
        return;
      }
      setCourses((prev) => prev.filter((c) => c.id !== courseId));
      setSessions((prev) => prev.filter((s) => s.courseId !== courseId));
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleStatusChange(
    sessionId: string,
    status: "scheduled" | "absent" | "excused" | "empty_class",
    notes = "",
  ) {
    setBusyId(sessionId);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body?.error?.message ?? "Gagal mengubah status sesi.");
        return;
      }
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? body.data : s)),
      );
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Modul 1 &amp; 2 (SCH-01, SCH-03, SCH-04, ATT-01&ndash;03)
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Jadwal Kuliah &amp; Presensi Mandiri
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowReplacementModal(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Kelas Pengganti
          </button>
          <button
            type="button"
            onClick={() => setShowCourseModal(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Jadwal Master
          </button>
        </div>
      </header>

      {/* Strip KPI Flush */}
      <section className="grid grid-cols-2 border-b border-slate-200 bg-white lg:grid-cols-4">
        <article className="border-r border-b border-slate-200 p-4 lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Jadwal Master
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {courses.length} Matkul
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Tersimpan di tabel courses
          </p>
        </article>
        <article className="border-b border-slate-200 p-4 lg:border-r lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Sesi Hari Ini
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {sessions.length} Sesi
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {formatIndonesianDate(todayDate)}
          </p>
        </article>
        <article className="border-r border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">
            Jarak Geofencing
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {firstDistance !== null ? `${firstDistance} m` : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {geo.status === "ready"
              ? `Akurasi GPS ±${geo.accuracy ?? "?"} m`
              : geo.error ?? "Menunggu izin GPS"}
          </p>
        </article>
        <article className="p-4">
          <span className="text-xs font-semibold text-slate-500">
            Bukti Swafoto
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {proofSessions.length} Foto
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Real-time watermark + GPS
          </p>
        </article>
      </section>

      {error && (
        <div
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-6 py-2.5 text-xs font-semibold text-rose-800"
        >
          {error}
        </div>
      )}

      {/* Tab Bar Flush */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50">
        {[
          ["sesi", "Sesi Hari Ini & Geofencing"],
          ["master", `Jadwal Master Mingguan (${courses.length})`],
          ["bukti", `Log Bukti Swafoto (${proofSessions.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id as "sesi" | "master" | "bukti")}
            className={`border-r border-b-2 border-r-slate-200 px-4 py-3 text-xs font-bold transition-colors ${
              tab === id
                ? "border-b-blue-700 bg-white text-blue-700"
                : "border-b-transparent text-slate-600 hover:bg-white hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: Sesi Hari Ini & Geofencing */}
      {tab === "sesi" && (
        <div className="grid flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1.38fr)_minmax(320px,1fr)]">
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6 lg:border-r lg:border-b-0">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Daftar Sesi &mdash; {formatIndonesianDate(todayDate)}
                </h2>
                <p className="text-xs text-slate-500">
                  Presensi hanya aktif bila jarak Haversine &le; radius gedung
                </p>
              </div>
              <button
                type="button"
                onClick={geo.refresh}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Cek GPS
              </button>
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <p className="text-sm font-bold text-slate-800">
                  Belum ada jadwal sesi untuk hari ini
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Klik <strong>+ Jadwal Master</strong> untuk mendaftarkan mata
                  kuliah mingguan atau <strong>+ Kelas Pengganti</strong> untuk
                  jadwal insidental hari ini.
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
                  const isBusy = busyId === session.id;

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
                              {dist !== null &&
                                session.status !== "empty_class" && (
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
                          <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                            {SESSION_STATUS_LABELS[session.status]}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          {session.buildingName} &bull;{" "}
                          <span className="font-mono">
                            {session.latitude.toFixed(4)},{" "}
                            {session.longitude.toFixed(4)} (r ={" "}
                            {session.radiusMeters} m)
                          </span>
                        </p>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {session.status !== "empty_class" &&
                            session.status !== "attended" && (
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
                                <Camera className="size-3.5" />
                                Absen Hadir
                              </button>
                            )}
                          {session.status !== "excused" &&
                            session.status !== "attended" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleStatusChange(
                                    session.id,
                                    "excused",
                                    "Izin / Sakit",
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                              >
                                Izin / Sakit
                              </button>
                            )}
                          {session.status !== "absent" &&
                            session.status !== "attended" && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleStatusChange(
                                    session.id,
                                    "absent",
                                    "Tidak hadir",
                                  )
                                }
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                              >
                                Tandai Bolos
                              </button>
                            )}
                          {session.status !== "empty_class" ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleStatusChange(
                                  session.id,
                                  "empty_class",
                                  "Ditiadakan dosen",
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                            >
                              Kelas Kosong
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleStatusChange(session.id, "scheduled")
                              }
                              className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                            >
                              Aktifkan Sesi
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Status Geofencing Real-Time
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              HTML5 Geolocation API (enableHighAccuracy: true)
            </p>
            <div className="relative grid h-40 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <div className="grid size-28 place-items-center rounded-full border-2 border-dashed border-emerald-600 bg-emerald-500/15">
                <div className="size-4 rounded-full border-2 border-white bg-blue-700 shadow" />
              </div>
              <span className="absolute bottom-2 left-2 rounded-md bg-slate-900/85 px-2.5 py-1 font-mono text-[11px] text-white">
                {geo.lat !== null && geo.lng !== null
                  ? `Anda: ${geo.lat.toFixed(5)}, ${geo.lng.toFixed(5)} (±${geo.accuracy ?? "?"} m)`
                  : geo.error ?? "Menunggu izin GPS browser..."}
              </span>
            </div>

            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <p className="font-mono text-xs font-bold text-blue-700">
                d = 2r &middot; arcsin(&radic;(sin&sup2;(&Delta;&phi;/2) +
                cos(&phi;&sub1;)cos(&phi;&sub2;)sin&sup2;(&Delta;&lambda;/2)))
              </p>
              <p className="mt-1.5 text-xs text-slate-600">
                Validasi jarak Haversine dijalankan di browser maupun di server
                (<code className="font-mono">/api/sessions/[id]/checkin</code>)
                agar presensi di luar radius selalu ditolak.
              </p>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Jadwal Master Mingguan */}
      {tab === "master" && (
        <section className="flex-1 bg-white p-4 sm:p-6">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                Jadwal Kuliah Master Mingguan (Tabel courses)
              </h2>
              <p className="text-xs text-slate-500">
                Acuan jadwal rutin mingguan &amp; titik koordinat gedung
                geofencing
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCourseModal(true)}
              className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
            >
              + Tambah Mata Kuliah
            </button>
          </div>

          {courses.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-sm font-bold text-slate-800">
                Belum ada mata kuliah di jadwal master
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Tambahkan jadwal kuliah semester ini beserta titik koordinat GPS
                gedungnya.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Mata Kuliah
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Hari
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Jam
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Gedung / Ruangan
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Koordinat GPS
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Radius
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr
                      key={course.id}
                      className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5 font-bold text-slate-900">
                        {course.name}
                      </td>
                      <td className="px-3 py-2.5">
                        {DAY_NAMES_ID[course.dayOfWeek] ?? course.dayOfWeek}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {course.startTime} &ndash; {course.endTime}
                      </td>
                      <td className="px-3 py-2.5">{course.buildingName}</td>
                      <td className="px-3 py-2.5 font-mono text-slate-600">
                        {course.latitude.toFixed(4)},{" "}
                        {course.longitude.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {course.radiusMeters} m
                      </td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          disabled={busyId === course.id}
                          onClick={() => void handleDeleteCourse(course.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Log Bukti Swafoto */}
      {tab === "bukti" && (
        <section className="flex-1 bg-white p-4 sm:p-6">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Arsip Bukti Swafoto Presensi (Real-Time Watermark)
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Foto bukti kehadiran hasil tangkapan kamera langsung dengan metadata
            GPS
          </p>

          {proofSessions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-sm font-bold text-slate-800">
                Belum ada bukti swafoto presensi
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Lakukan <strong>Absen Hadir</strong> pada sesi kuliah aktif saat
                berada di dalam radius gedung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-slate-200 sm:grid-cols-2">
              {proofSessions.map((item) => (
                <article
                  key={item.id}
                  className="border-b border-slate-200 bg-white sm:odd:border-r"
                >
                  {item.selfieUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.selfieUrl}
                      alt={`Bukti swafoto ${item.courseName}`}
                      className="h-44 w-full object-cover"
                    />
                  ) : (
                    <div className="grid h-44 place-items-center bg-slate-900 text-xs text-slate-300">
                      Bukti Swafoto Tersimpan
                    </div>
                  )}
                  <div className="p-3.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      {item.courseName}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.sessionDate} &bull; {item.buildingName} &bull; Jarak{" "}
                      <span className="font-mono">
                        {item.checkinDistanceMeters ?? 0} m
                      </span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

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
    </div>
  );
}
