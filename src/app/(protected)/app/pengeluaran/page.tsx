import type { Metadata } from "next";
import { getTodayJakartaDate } from "@/lib/kampusku";
import { requireSession } from "@/lib/session";
import {
  getExpenseSummary,
  listExpenses,
} from "@/services/expenses.service";
import { PengeluaranClient } from "@/components/kampusku/pengeluaran-client";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Pengeluaran Harian — KampusKu" };

export default async function PengeluaranPage() {
  const { user } = await requireSession();
  const todayDate = getTodayJakartaDate();

  const [expenses, summary] = await Promise.all([
    listExpenses(user.id, {}),
    getExpenseSummary(user.id, todayDate),
  ]);

  return (
    <PengeluaranClient
      todayDate={todayDate}
      initialExpenses={expenses}
      summary={summary}
    />
  );
}
