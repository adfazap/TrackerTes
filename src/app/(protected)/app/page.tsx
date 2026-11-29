import type { Metadata } from "next";
import { getTodayJakartaDate } from "@/lib/kampusku";
import { requireSession } from "@/lib/session";
import { listCourses } from "@/services/courses.service";
import {
  getAttendanceSummary,
  listSessionsByDate,
} from "@/services/sessions.service";
import {
  getExpenseSummary,
  listExpenses,
} from "@/services/expenses.service";
import { getRoutineChecksMap } from "@/services/routine.service";
import { DashboardClient } from "@/components/kampusku/dashboard-client";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Beranda — KampusKu" };

export default async function AppDashboardPage() {
  const { user } = await requireSession();
  const todayDate = getTodayJakartaDate();

  const [
    courses,
    todaySessions,
    attendanceSummary,
    routineChecks,
    todayExpenses,
    expenseSummary,
  ] = await Promise.all([
    listCourses(user.id),
    listSessionsByDate(user.id, todayDate),
    getAttendanceSummary(user.id),
    getRoutineChecksMap(user.id, todayDate),
    listExpenses(user.id, { date: todayDate }),
    getExpenseSummary(user.id, todayDate),
  ]);

  return (
    <DashboardClient
      userName={user.name}
      todayDate={todayDate}
      courses={courses}
      initialSessions={todaySessions}
      attendanceSummary={attendanceSummary}
      initialRoutineChecks={routineChecks}
      todayExpenses={todayExpenses}
      expenseSummary={expenseSummary}
    />
  );
}
