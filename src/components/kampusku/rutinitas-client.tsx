"use client";

import { useState } from "react";
import Link from "next/link";
import {
  computeReverseTimeSchedule,
  DAY_NAMES_ID,
  formatIndonesianDate,
} from "@/lib/kampusku";
import type { CourseRecord } from "@/services/courses.service";
import type { SessionWithCourse } from "@/services/sessions.service";

interface RutinitasClientProps {
  todayDate: string;
  courses: CourseRecord[];
  todaySessions: SessionWithCourse[];
  initialChecks: Record<string, boolean>;
}

const KRL_GEAR_ITEMS = [
  {
    key: "krl_kmt",
    title: "Kartu Multi Trip (KMT) / E-Money",
    desc: "Pastikan saldo cukup untuk perjalanan pulang-pergi Commuter Line",
  },
  {
    key: "krl_battery",
    title: "Baterai HP ≥ 80% & GPS Siap",
    desc: "Dibutuhkan untuk validasi geofencing & swafoto presensi",
  },
  {
    key: "krl_laptop",
    title: "Laptop, Charger & Materi Kuliah",
    desc: "Periksa tugas dan perlengkapan sesuai jadwal mata kuliah hari ini",
  },
  {
    key: "krl_umbrella",
    title: "Botol Minum & Payung Lipat",
    desc: "Antisipasi perubahan cuaca saat berangkat maupun pulang naik KRL",
  },
] as const;

export function RutinitasClient({
  todayDate,
  courses,
  todaySessions,
  initialChecks,
}: RutinitasClientProps) {
  const [checks, setChecks] = useState(initialChecks);
  const [scenario, setScenario] = useState<"live" | "skip_first" | "all_empty">(
    "live",
  );

  const activeSessions = todaySessions.filter(
    (s) => s.status !== "empty_class",
  );
  const targetSession =
    scenario === "live"
      ? activeSessions[0] ?? null
      : scenario === "skip_first"
        ? activeSessions[1] ?? null
        : null;

  const steps = targetSession
    ? computeReverseTimeSchedule(targetSession.startTime)
    : [];

  const krlStep = steps.find((s) => s.key === "krl");
  const eatStep = steps.find((s) => s.key === "eat");
  const sleepStep = steps.find((s) => s.key === "sleep");

  // Ringkasan jadwal mundur mingguan (Senin - Sabtu) dari tabel master courses
  const weeklySummary = [1, 2, 3, 4, 5, 6].map((day) => {
    const dayCourses = courses
      .filter((c) => c.dayOfWeek === day)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const first = dayCourses[0] ?? null;
    const sched = first ? computeReverseTimeSchedule(first.startTime) : [];
    return {
      day,
      dayName: DAY_NAMES_ID[day],
      firstCourse: first,
      sleep: sched.find((s) => s.key === "sleep")?.time ?? "—",
      eat: sched.find((s) => s.key === "eat")?.time ?? "—",
      krl: sched.find((s) => s.key === "krl")?.time ?? "—",
    };
  });

  async function toggleCheck(stepKey: string) {
    const nextValue = !checks[stepKey];
    setChecks((prev) => ({ ...prev, [stepKey]: nextValue }));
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
      setChecks((prev) => ({ ...prev, [stepKey]: !nextValue }));
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Modul 1 (SCH-02) &bull; Reverse-Time Scheduler &bull;{" "}
            {formatIndonesianDate(todayDate)}
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Rutinitas Harian &amp; Keberangkatan KRL
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/app/jadwal"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Kelola Kelas Kosong
          </Link>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="flex flex-col gap-4 border-b border-blue-900 bg-gradient-to-br from-blue-700 via-blue-900 to-slate-950 px-4 py-5 text-white sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-900">
              {targetSession ? "Reverse-Time Aktif" : "Rutinitas Nonaktif"}
            </span>
            <span className="rounded-full border border-white/20 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-blue-100">
              Commuter Line 1 Jam &bull; Tidur Min. 6 Jam
            </span>
          </div>
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
            {targetSession
              ? `Acuan Kelas Pertama: ${targetSession.startTime} WIB (${targetSession.courseName})`
              : "Tidak ada kelas aktif untuk dihitung mundur"}
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            {targetSession && sleepStep && eatStep && krlStep
              ? `Batas tidur malam sebelumnya ${sleepStep.time}, bangun & makan ${eatStep.time}, lalu berangkat KRL ${krlStep.time}.`
              : "Tambahkan jadwal kuliah di menu Jadwal & Absensi atau aktifkan kembali kelas kosong."}
          </p>
        </div>

        <div className="border-t border-white/15 pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6 lg:text-right">
          <span className="block text-[11px] font-semibold text-blue-200">
            Target Naik Commuter Line
          </span>
          <span className="font-mono text-2xl font-bold">
            {krlStep ? `${krlStep.time} WIB` : "—"}
          </span>
          <span className="block text-[11.5px] text-slate-300">
            {targetSession ? targetSession.buildingName : "Semua kelas libur"}
          </span>
        </div>
      </section>

      {/* KPI 4 Kolom Flush */}
      <section className="grid grid-cols-2 border-b border-slate-200 bg-white lg:grid-cols-4">
        <article className="border-r border-b border-slate-200 p-4 lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Kelas Pertama (T)
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {targetSession ? targetSession.startTime : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {targetSession ? targetSession.buildingName : "Tidak ada sesi"}
          </p>
        </article>
        <article className="border-b border-slate-200 p-4 lg:border-r lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Berangkat KRL (T - 1 jam)
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-700">
            {krlStep ? krlStep.time : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Estimasi perjalanan 1 jam
          </p>
        </article>
        <article className="border-r border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">
            Bangun &amp; Makan (T - 4 jam)
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {eatStep ? eatStep.time : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Makan &rarr; Mandi &rarr; Persiapan
          </p>
        </article>
        <article className="p-4">
          <span className="text-xs font-semibold text-slate-500">
            Batas Tidur (T - 10 jam)
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-violet-700">
            {sleepStep ? sleepStep.time : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Minimal durasi tidur 6 jam
          </p>
        </article>
      </section>

      {/* Grid 2 Kolom Flush */}
      <div className="grid flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1.38fr)_minmax(320px,1fr)]">
        <div className="flex flex-col lg:border-r lg:border-slate-200">
          {/* Simulasi Logika Dinamis + Checklist */}
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Timeline &amp; Simulasi Logika Dinamis
                </h2>
                <p className="text-xs text-slate-500">
                  Uji pergeseran jadwal mundur jika kelas pertama kosong
                </p>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setScenario("live")}
                className={`border-r border-slate-200 px-3 py-2 text-xs font-bold ${
                  scenario === "live"
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                Jadwal Aktif Hari Ini
              </button>
              <button
                type="button"
                onClick={() => setScenario("skip_first")}
                className={`border-r border-slate-200 px-3 py-2 text-xs font-bold ${
                  scenario === "skip_first"
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                Simulasi Kelas 1 Kosong
              </button>
              <button
                type="button"
                onClick={() => setScenario("all_empty")}
                className={`px-3 py-2 text-xs font-bold ${
                  scenario === "all_empty"
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                Simulasi Semua Kosong
              </button>
            </div>

            {steps.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  Rutinitas Dinonaktifkan
                </span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                  Tidak Ada Kelas Aktif Pada Skenario Ini
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Sesuai catatan logika dinamis PRD, seluruh jadwal bangun dan
                  keberangkatan KRL otomatis dinonaktifkan saat tidak ada kelas
                  aktif.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                {steps.map((step) => {
                  const checked = Boolean(checks[step.key]);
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
                        onChange={() => void toggleCheck(step.key)}
                        className="mt-0.5 size-4 rounded border-slate-300 accent-emerald-600"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-blue-700">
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
          </section>

          {/* Ringkasan Mingguan */}
          <section className="flex-1 border-b border-slate-200 bg-white p-4 sm:p-6 lg:border-b-0">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Ringkasan Jadwal Mundur Mingguan
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Dihitung otomatis dari kelas paling awal per hari di jadwal master
              Anda
            </p>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Hari
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Kelas Pertama
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Tidur H-1
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Bangun
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2.5">
                      Naik KRL
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {weeklySummary.map((row) => (
                    <tr
                      key={row.day}
                      className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50"
                    >
                      <td className="px-3 py-2.5 font-bold text-slate-900">
                        {row.dayName}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700">
                        {row.firstCourse ? (
                          <>
                            {row.firstCourse.name} (
                            <span className="font-mono">
                              {row.firstCourse.startTime}
                            </span>
                            )
                          </>
                        ) : (
                          <span className="text-slate-400">
                            Tidak ada kelas reguler
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700">
                        {row.sleep}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700">
                        {row.eat}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700">
                        {row.krl}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Kolom Kanan: Rumus + Checklist KRL */}
        <div className="flex flex-col">
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Aturan Perhitungan Mundur
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Standar durasi komuter berdasarkan jam mulai kelas pertama (T)
            </p>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                  <tr>
                    <th className="border-b border-slate-200 px-3 py-2">
                      Offset
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2">
                      Tahapan
                    </th>
                    <th className="border-b border-slate-200 px-3 py-2">
                      Durasi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["T - 10 jam", "Batas Maksimal Mulai Tidur", "6 jam"],
                    ["T - 4 jam", "Bangun & Makan", "1 jam"],
                    ["T - 3 jam", "Mandi", "1 jam"],
                    ["T - 2 jam", "Persiapan Berangkat Kuliah", "1 jam"],
                    ["T - 1 jam", "Berangkat Naik Commuter Line", "1 jam"],
                    ["T", "Tiba di Kampus & Siap Absen", "Target"],
                  ].map(([off, title, dur]) => (
                    <tr
                      key={off}
                      className="border-b border-slate-200 last:border-b-0"
                    >
                      <td className="px-3 py-2 font-mono font-bold text-blue-700">
                        {off}
                      </td>
                      <td className="px-3 py-2 text-slate-800">{title}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">
                        {dur}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="flex-1 bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Checklist Perlengkapan KRL
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Tersimpan otomatis ke PostgreSQL per tanggal hari ini
            </p>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              {KRL_GEAR_ITEMS.map((item) => {
                const checked = Boolean(checks[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-start gap-3 border-b border-slate-200 bg-white p-3 last:border-b-0 hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => void toggleCheck(item.key)}
                      className="mt-0.5 size-4 rounded border-slate-300 accent-emerald-600"
                    />
                    <div>
                      <strong
                        className={`block text-[13px] font-bold ${
                          checked
                            ? "text-slate-400 line-through"
                            : "text-slate-900"
                        }`}
                      >
                        {item.title}
                      </strong>
                      <span className="block text-[11.5px] text-slate-500">
                        {item.desc}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
