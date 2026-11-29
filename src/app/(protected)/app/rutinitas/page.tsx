import type { Metadata } from "next";
import { getTodayJakartaDate } from "@/lib/kampusku";
import { requireSession } from "@/lib/session";
import { listCourses } from "@/services/courses.service";
import { listSessionsByDate } from "@/services/sessions.service";
import { getRoutineChecksMap } from "@/services/routine.service";
import { RutinitasClient } from "@/components/kampusku/rutinitas-client";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Rutinitas KRL — KampusKu" };

export default async function RutinitasPage() {
  const { user } = await requireSession();
  const todayDate = getTodayJakartaDate();

  const [courses, todaySessions, routineChecks] = await Promise.all([
    listCourses(user.id),
    listSessionsByDate(user.id, todayDate),
    getRoutineChecksMap(user.id, todayDate),
  ]);

  return (
    <RutinitasClient
      todayDate={todayDate}
      courses={courses}
      todaySessions={todaySessions}
      initialChecks={routineChecks}
    />
  );
}
