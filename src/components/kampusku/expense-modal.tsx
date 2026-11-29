"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_META,
  getNowJakartaTime,
  getTodayJakartaDate,
  type ExpenseCategory,
} from "@/lib/kampusku";

interface ExpenseModalProps {
  onClose: () => void;
  onCreated: () => void;
}

export function ExpenseModal({ onClose, onCreated }: ExpenseModalProps) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Transport");
  const [description, setDescription] = useState("");
  const [expenseDate, setExpenseDate] = useState(getTodayJakartaDate());
  const [expenseTime, setExpenseTime] = useState(getNowJakartaTime());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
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
      aria-labelledby="expense-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
              EXP-01 • Input Cepat
            </span>
            <h2
              id="expense-modal-title"
              className="mt-1 text-lg font-extrabold tracking-tight text-slate-900"
            >
              Catat Pengeluaran Harian
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form pengeluaran"
            className="grid size-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col gap-3"
        >
          <label className="flex flex-col gap-1">
            <span className="text-xs font-bold text-slate-700">Nominal (Rp)</span>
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
              Catatan Singkat
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Misal: Tap KRL Depok - UI atau sarapan"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-bold text-slate-700">Tanggal</span>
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
              {submitting ? "Menyimpan..." : "Simpan Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
