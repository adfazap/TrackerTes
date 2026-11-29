import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { classSessions, courses } from "@/db/schema";
import { ApiError } from "@/lib/api";
import {
  calculateAttendancePercentage,
  calculateHaversineMeters,
  getDayOfWeekFromDate,
  type SessionStatus,
} from "@/lib/kampusku";
import type {
  CheckInSessionInput,
  CreateReplacementSessionInput,
  UpdateSessionStatusInput,
} from "@/validators/sessions";

export type SessionWithCourse = {
  id: string;
  courseId: string;
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  isReplacement: boolean;
  status: SessionStatus;
  notes: string;
  checkinTime: string | null;
  checkinLat: number | null;
  checkinLng: number | null;
  checkinDistanceMeters: number | null;
  selfieUrl: string | null;
};

const sessionSelect = {
  id: classSessions.id,
  courseId: classSessions.courseId,
  courseName: courses.name,
  sessionDate: classSessions.sessionDate,
  startTime: classSessions.startTime,
  endTime: classSessions.endTime,
  buildingName: classSessions.buildingName,
  latitude: classSessions.latitude,
  longitude: classSessions.longitude,
  radiusMeters: classSessions.radiusMeters,
  isReplacement: classSessions.isReplacement,
  status: classSessions.status,
  notes: classSessions.notes,
  checkinTime: classSessions.checkinTime,
  checkinLat: classSessions.checkinLat,
  checkinLng: classSessions.checkinLng,
  checkinDistanceMeters: classSessions.checkinDistanceMeters,
  selfieUrl: classSessions.selfieUrl,
};

function serializeSession(
  row: Omit<SessionWithCourse, "status" | "checkinTime"> & {
    status: string;
    checkinTime: Date | null;
  },
): SessionWithCourse {
  return {
    ...row,
    status: row.status as SessionStatus,
    checkinTime: row.checkinTime ? row.checkinTime.toISOString() : null,
  };
}

/**
 * Memastikan sesi reguler hari tersebut terbentuk dari jadwal master (`courses`)
 * tanpa menimpa status sesi yang sudah ada.
 */
export async function ensureDailySessionsFromMaster(
  userId: string,
  sessionDate: string,
) {
  const dayOfWeek = getDayOfWeekFromDate(sessionDate);
  const masterCourses = await db
    .select()
    .from(courses)
    .where(and(eq(courses.userId, userId), eq(courses.dayOfWeek, dayOfWeek)));

  if (masterCourses.length === 0) return;

  const existing = await db
    .select({
      courseId: classSessions.courseId,
      isReplacement: classSessions.isReplacement,
    })
    .from(classSessions)
    .where(
      and(
        eq(classSessions.userId, userId),
        eq(classSessions.sessionDate, sessionDate),
      ),
    );

  const existingRegularCourseIds = new Set(
    existing.filter((s) => !s.isReplacement).map((s) => s.courseId),
  );

  const toInsert = masterCourses
    .filter((c) => !existingRegularCourseIds.has(c.id))
    .map((c) => ({
      userId,
      courseId: c.id,
      sessionDate,
      startTime: c.startTime,
      endTime: c.endTime,
      buildingName: c.buildingName,
      latitude: c.latitude,
      longitude: c.longitude,
      radiusMeters: c.radiusMeters,
      isReplacement: false,
      status: "scheduled" as const,
      notes: "",
    }));

  if (toInsert.length > 0) {
    await db.insert(classSessions).values(toInsert);
  }
}

export async function listSessionsByDate(
  userId: string,
  sessionDate: string,
): Promise<SessionWithCourse[]> {
  await ensureDailySessionsFromMaster(userId, sessionDate);

  const rows = await db
    .select(sessionSelect)
    .from(classSessions)
    .innerJoin(courses, eq(courses.id, classSessions.courseId))
    .where(
      and(
        eq(classSessions.userId, userId),
        eq(classSessions.sessionDate, sessionDate),
      ),
    )
    .orderBy(asc(classSessions.startTime), asc(courses.name));

  return rows.map(serializeSession);
}

export async function listAllSessions(
  userId: string,
  limit = 100,
): Promise<SessionWithCourse[]> {
  const rows = await db
    .select(sessionSelect)
    .from(classSessions)
    .innerJoin(courses, eq(courses.id, classSessions.courseId))
    .where(eq(classSessions.userId, userId))
    .orderBy(desc(classSessions.sessionDate), desc(classSessions.startTime))
    .limit(limit);

  return rows.map(serializeSession);
}

export async function createReplacementSession(
  userId: string,
  input: CreateReplacementSessionInput,
): Promise<SessionWithCourse> {
  const [course] = await db
    .select()
    .from(courses)
    .where(and(eq(courses.id, input.courseId), eq(courses.userId, userId)))
    .limit(1);

  if (!course) {
    throw new ApiError(404, "COURSE_NOT_FOUND", "Mata kuliah tidak ditemukan.");
  }

  const [inserted] = await db
    .insert(classSessions)
    .values({
      userId,
      courseId: course.id,
      sessionDate: input.sessionDate,
      startTime: input.startTime,
      endTime: input.endTime,
      buildingName: input.buildingName ?? course.buildingName,
      latitude: input.latitude ?? course.latitude,
      longitude: input.longitude ?? course.longitude,
      radiusMeters: input.radiusMeters ?? course.radiusMeters,
      isReplacement: true,
      status: "scheduled",
      notes: "",
    })
    .returning();

  return {
    id: inserted.id,
    courseId: inserted.courseId,
    courseName: course.name,
    sessionDate: inserted.sessionDate,
    startTime: inserted.startTime,
    endTime: inserted.endTime,
    buildingName: inserted.buildingName,
    latitude: inserted.latitude,
    longitude: inserted.longitude,
    radiusMeters: inserted.radiusMeters,
    isReplacement: inserted.isReplacement,
    status: inserted.status as SessionStatus,
    notes: inserted.notes,
    checkinTime: inserted.checkinTime
      ? inserted.checkinTime.toISOString()
      : null,
    checkinLat: inserted.checkinLat,
    checkinLng: inserted.checkinLng,
    checkinDistanceMeters: inserted.checkinDistanceMeters,
    selfieUrl: inserted.selfieUrl,
  };
}

export async function updateSessionStatus(
  userId: string,
  id: string,
  input: UpdateSessionStatusInput,
): Promise<SessionWithCourse | null> {
  const [updated] = await db
    .update(classSessions)
    .set({
      status: input.status,
      notes: input.notes,
    })
    .where(and(eq(classSessions.id, id), eq(classSessions.userId, userId)))
    .returning();

  if (!updated) return null;

  const [course] = await db
    .select({ name: courses.name })
    .from(courses)
    .where(and(eq(courses.id, updated.courseId), eq(courses.userId, userId)))
    .limit(1);

  return serializeSession({
    ...updated,
    courseName: course?.name ?? "Mata Kuliah",
  });
}

export async function checkInSession(
  userId: string,
  id: string,
  input: CheckInSessionInput,
): Promise<SessionWithCourse> {
  const [existing] = await db
    .select(sessionSelect)
    .from(classSessions)
    .innerJoin(courses, eq(courses.id, classSessions.courseId))
    .where(and(eq(classSessions.id, id), eq(classSessions.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new ApiError(404, "SESSION_NOT_FOUND", "Sesi kuliah tidak ditemukan.");
  }

  if (existing.status === "empty_class") {
    throw new ApiError(
      422,
      "EMPTY_CLASS",
      "Kelas berstatus kosong tidak memerlukan presensi.",
    );
  }

  const distanceMeters = calculateHaversineMeters(
    input.checkinLat,
    input.checkinLng,
    existing.latitude,
    existing.longitude,
  );

  if (distanceMeters > existing.radiusMeters) {
    throw new ApiError(
      422,
      "OUT_OF_RADIUS",
      `Lokasi Anda berjarak ${distanceMeters} meter dari gedung (batas maksimal ${existing.radiusMeters} meter).`,
    );
  }

  const now = new Date();
  const [updated] = await db
    .update(classSessions)
    .set({
      status: "attended",
      checkinTime: now,
      checkinLat: input.checkinLat,
      checkinLng: input.checkinLng,
      checkinDistanceMeters: distanceMeters,
      selfieUrl: input.selfieUrl,
    })
    .where(and(eq(classSessions.id, id), eq(classSessions.userId, userId)))
    .returning();

  return serializeSession({
    ...updated,
    courseName: existing.courseName,
  });
}

export async function deleteSession(userId: string, id: string) {
  const [deleted] = await db
    .delete(classSessions)
    .where(and(eq(classSessions.id, id), eq(classSessions.userId, userId)))
    .returning({ id: classSessions.id });
  return Boolean(deleted);
}

export interface CourseAttendanceStat {
  courseId: string;
  courseName: string;
  attended: number;
  absent: number;
  excused: number;
  emptyClass: number;
  totalActive: number;
  percentage: number | null;
}

export interface AttendanceSummary {
  attended: number;
  absent: number;
  excused: number;
  emptyClass: number;
  totalActive: number;
  percentage: number | null;
  perCourse: CourseAttendanceStat[];
}

export async function getAttendanceSummary(
  userId: string,
): Promise<AttendanceSummary> {
  const userCourses = await db
    .select({ id: courses.id, name: courses.name })
    .from(courses)
    .where(eq(courses.userId, userId))
    .orderBy(asc(courses.name));

  const sessions = await db
    .select({
      courseId: classSessions.courseId,
      status: classSessions.status,
    })
    .from(classSessions)
    .where(eq(classSessions.userId, userId));

  const statsMap = new Map<string, CourseAttendanceStat>();
  for (const c of userCourses) {
    statsMap.set(c.id, {
      courseId: c.id,
      courseName: c.name,
      attended: 0,
      absent: 0,
      excused: 0,
      emptyClass: 0,
      totalActive: 0,
      percentage: null,
    });
  }

  let attended = 0;
  let absent = 0;
  let excused = 0;
  let emptyClass = 0;

  for (const s of sessions) {
    const stat = statsMap.get(s.courseId);
    if (s.status === "attended") {
      attended += 1;
      if (stat) stat.attended += 1;
    } else if (s.status === "absent") {
      absent += 1;
      if (stat) stat.absent += 1;
    } else if (s.status === "excused") {
      excused += 1;
      if (stat) stat.excused += 1;
    } else if (s.status === "empty_class") {
      emptyClass += 1;
      if (stat) stat.emptyClass += 1;
    }
  }

  const perCourse = Array.from(statsMap.values()).map((stat) => {
    const totalActive = stat.attended + stat.absent + stat.excused;
    return {
      ...stat,
      totalActive,
      percentage: calculateAttendancePercentage(
        stat.attended,
        stat.absent,
        stat.excused,
      ),
    };
  });

  const totalActive = attended + absent + excused;
  return {
    attended,
    absent,
    excused,
    emptyClass,
    totalActive,
    percentage: calculateAttendancePercentage(attended, absent, excused),
    perCourse,
  };
}
