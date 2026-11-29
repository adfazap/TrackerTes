"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  formatRupiah,
  getNowJakartaTime,
  type ExpenseCategory,
} from "@/lib/kampusku";
import type {
  ExpenseRecord,
  ExpenseSummary,
} from "@/services/expenses.service";

interface PengeluaranClientProps {
  todayDate: string;
  initialExpenses: ExpenseRecord[];
  summary: ExpenseSummary;
}

export function PengeluaranClient({
  todayDate,
  initialExpenses,
  summary,
}: PengeluaranClientProps) {
  const router = useRouter();
  const [expenses, setExpenses] = useState(initialExpenses);
  const [categoryFilter, setCategoryFilter] = useState<"all" | ExpenseCategory>(
    "all",
  );
  const [dateFilter, setDateFilter] = useState("");

  // Form Input Cepat (EXP-01)
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Transport");
  const [description, setDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState(todayDate);
  const [expenseTime, setExpenseTime] = useState(getNowJakartaTime());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = expenses.filter((tx) => {
    if (categoryFilter !== "all" && tx.category !== categoryFilter)
      return false;
    if (dateFilter && tx.expenseDate !== dateFilter) return false;
    return true;
  });

  const topCategory = [...summary.byCategory].sort(
    (a, b) => b.amount - a.amount,
  )[0];

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          category,
          description,
          expenseDate,
          expenseTime,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(
          body?.error?.details?.[0]?.message ??
            body?.error?.message ??
            "Gagal menyimpan transaksi.",
        );
        return;
      }
      setExpenses((prev) => [body.data, ...prev]);
      setAmount("");
      setDescription("");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      if (!res.ok) {
        setError("Gagal menghapus transaksi.");
        return;
      }
      setExpenses((prev) => prev.filter((item) => item.id !== id));
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server.");
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-col gap-2.5 border-b border-slate-200 bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            Modul 3 (EXP-01, EXP-02, EXP-03) &bull; Tabel expenses
          </p>
          <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Daily Expense Tracker Mahasiswa
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter tanggal transaksi"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter("")}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-600"
            >
              Reset
            </button>
          )}
        </div>
      </header>

      {/* Strip KPI Keuangan Flush */}
      <section className="grid grid-cols-2 border-b border-slate-200 bg-white lg:grid-cols-4">
        <article className="border-r border-b border-slate-200 p-4 lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Pengeluaran Hari Ini
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {formatRupiah(summary.todayTotal)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {summary.todayCount} transaksi tercatat hari ini
          </p>
        </article>
        <article className="border-b border-slate-200 p-4 lg:border-r lg:border-b-0">
          <span className="text-xs font-semibold text-slate-500">
            Total Bulan Berjalan
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {formatRupiah(summary.monthTotal)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {summary.monthCount} transaksi bulan ini
          </p>
        </article>
        <article className="border-r border-slate-200 p-4">
          <span className="text-xs font-semibold text-slate-500">
            Rata-rata Harian
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {formatRupiah(summary.dailyAverage)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            Estimasi pengeluaran per hari
          </p>
        </article>
        <article className="p-4">
          <span className="text-xs font-semibold text-slate-500">
            Kategori Terbesar
          </span>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900">
            {topCategory && topCategory.amount > 0 ? topCategory.category : "—"}
          </p>
          <p className="mt-0.5 text-[11.5px] text-slate-500">
            {topCategory && topCategory.amount > 0
              ? `${formatRupiah(topCategory.amount)} (${topCategory.percent}%)`
              : "Belum ada transaksi"}
          </p>
        </article>
      </section>

      {/* Grid 2 Kolom Flush */}
      <div className="grid flex-1 grid-cols-1 items-stretch lg:grid-cols-[minmax(0,1.38fr)_minmax(320px,1fr)]">
        {/* Kolom Kiri: Breakdown Kategori & Riwayat */}
        <div className="flex flex-col lg:border-r lg:border-slate-200">
          <section className="border-b border-slate-200 bg-white p-4 sm:p-6">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Rincian Persentase per Kategori
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Distribusi pengeluaran bulan berjalan (EXP-02 &amp; EXP-03)
            </p>

            <div className="mb-3 flex h-2.5 overflow-hidden rounded-full bg-slate-200">
              {summary.byCategory.map((c) => (
                <span
                  key={c.category}
                  className={`h-full ${EXPENSE_CATEGORY_META[c.category].colorClass}`}
                  style={{ width: `${c.percent}%` }}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-slate-200">
              {summary.byCategory.map((c) => (
                <article
                  key={c.category}
                  className="border-b border-slate-200 bg-white p-3.5 odd:border-r nth-last-[-n+2]:border-b-0"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <span
                      className={`size-2.5 rounded-xs ${EXPENSE_CATEGORY_META[c.category].colorClass}`}
                      aria-hidden="true"
                    />
                    <span>{EXPENSE_CATEGORY_META[c.category].label}</span>
                  </div>
                  <p className="mt-1.5 font-mono text-base font-bold text-slate-900">
                    {formatRupiah(c.amount)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {c.percent}% &bull; {EXPENSE_CATEGORY_META[c.category].hint}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="flex-1 border-b border-slate-200 bg-white p-4 sm:p-6 lg:border-b-0">
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Riwayat Transaksi
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Filter berdasarkan kategori atau tanggal di bilah atas
            </p>

            <div className="mb-3 flex flex-wrap overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setCategoryFilter("all")}
                className={`border-r border-slate-200 px-3 py-1.5 text-xs font-bold ${
                  categoryFilter === "all"
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                Semua
              </button>
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`border-r border-slate-200 px-3 py-1.5 text-xs font-bold last:border-r-0 ${
                    categoryFilter === cat
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  {EXPENSE_CATEGORY_META[cat].label}
                </button>
              ))}
            </div>

            {filtered.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                Belum ada transaksi pengeluaran yang cocok dengan filter ini.
              </p>
            ) : (
              <ul className="overflow-hidden rounded-lg border border-slate-200">
                {filtered.map((tx) => (
                  <li
                    key={tx.id}
                    className="flex items-center gap-3 border-b border-slate-200 bg-white px-3.5 py-2.5 last:border-b-0"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-slate-100 text-[11px] font-extrabold text-slate-700">
                      {EXPENSE_CATEGORY_META[tx.category].short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong className="block truncate text-[13px] font-bold text-slate-900">
                        {tx.description ||
                          EXPENSE_CATEGORY_META[tx.category].label}
                      </strong>
                      <span className="block text-[11.5px] text-slate-500">
                        {EXPENSE_CATEGORY_META[tx.category].label} &bull;{" "}
                        {tx.expenseDate} &bull; {tx.expenseTime}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-rose-600">
                      -{formatRupiah(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDelete(tx.id)}
                      aria-label={`Hapus transaksi ${tx.description || tx.category}`}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Kolom Kanan: Form Input Cepat */}
        <section className="bg-white p-4 sm:p-6">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Catat Pengeluaran Baru (EXP-01)
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Input cepat satu tangan saat di stasiun atau di dalam KRL
          </p>

          <form
            onSubmit={(e) => void handleCreate(e)}
            className="flex flex-col gap-3"
          >
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-slate-700">
                Nominal (Rp)
              </span>
              <input
                type="number"
                min={100}
                step={100}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Contoh: 15000"
                className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </label>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-xs font-bold text-slate-700">
                Kategori Pengeluaran
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                      category === cat
                        ? "border-blue-700 bg-blue-50 text-blue-700"
                        : "border-slate-300 bg-slate-50 text-slate-600 hover:bg-white"
                    }`}
                  >
                    {EXPENSE_CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-slate-700">
                Catatan / Deskripsi Singkat
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Contoh: Tap KRL pulang atau beli makan siang"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">
                  Tanggal
                </span>
                <input
                  type="date"
                  required
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-bold text-slate-700">Waktu</span>
                <input
                  type="time"
                  required
                  value={expenseTime}
                  onChange={(e) => setExpenseTime(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? "Menyimpan..." : "Simpan Pengeluaran"}
            </button>
          </form>

          <div className="mt-4 rounded-lg border-l-4 border-blue-700 bg-blue-50 p-3 text-xs text-blue-950">
            <strong>Tips Komuter:</strong> Catat langsung tap KRL, ojek online,
            makan siang, atau print tugas segera setelah transaksi agar laporan
            bulanan selalu akurat.
          </div>
        </section>
      </div>
    </div>
  );
}
