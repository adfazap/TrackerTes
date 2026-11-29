import type { Metadata } from "next";
import { requireSession } from "@/lib/session";
import {
  getAttendanceSummary,
  listAllSessions,
} from "@/services/sessions.service";
import { KehadiranClient } from "@/components/kampusku/kehadiran-client";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Rekap Kehadiran — KampusKu" };

export default async function KehadiranPage() {
  const { user } = await requireSession();
  const [summary, sessions] = await Promise.all([
    getAttendanceSummary(user.id),
    listAllSessions(user.id, 150),
  ]);

  return <KehadiranClient summary={summary} sessions={sessions} />;
}
