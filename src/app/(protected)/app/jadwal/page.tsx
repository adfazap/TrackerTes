import type { Metadata } from "next";
import { getTodayJakartaDate } from "@/lib/kampusku";
import { requireSession } from "@/lib/session";
import { listCourses } from "@/services/courses.service";
import {
  listAllSessions,
  listSessionsByDate,
} from "@/services/sessions.service";
import { JadwalClient } from "@/components/kampusku/jadwal-client";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Jadwal & Absensi — KampusKu" };

export default async function JadwalPage() {
  const { user } = await requireSession();
  const todayDate = getTodayJakartaDate();

  const [courses, todaySessions, allSessions] = await Promise.all([
    listCourses(user.id),
    listSessionsByDate(user.id, todayDate),
    listAllSessions(user.id, 100),
  ]);

  const proofSessions = allSessions.filter(
    (s) => s.status === "attended" && Boolean(s.selfieUrl),
  );

  return (
    <JadwalClient
      todayDate={todayDate}
      initialCourses={courses}
      initialTodaySessions={todaySessions}
      proofSessions={proofSessions}
    />
  );
}
