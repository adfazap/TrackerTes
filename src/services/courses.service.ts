import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses } from "@/db/schema";
import type { CreateCourseInput } from "@/validators/courses";

const courseFields = {
  id: courses.id,
  name: courses.name,
  dayOfWeek: courses.dayOfWeek,
  startTime: courses.startTime,
  endTime: courses.endTime,
  buildingName: courses.buildingName,
  latitude: courses.latitude,
  longitude: courses.longitude,
  radiusMeters: courses.radiusMeters,
  createdAt: courses.createdAt,
  updatedAt: courses.updatedAt,
};

export type CourseRecord = {
  id: string;
  name: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  createdAt: Date;
  updatedAt: Date;
};

export async function listCourses(userId: string): Promise<CourseRecord[]> {
  return db
    .select(courseFields)
    .from(courses)
    .where(eq(courses.userId, userId))
    .orderBy(asc(courses.dayOfWeek), asc(courses.startTime), asc(courses.name));
}

export async function getCourse(userId: string, id: string) {
  const [row] = await db
    .select(courseFields)
    .from(courses)
    .where(and(eq(courses.id, id), eq(courses.userId, userId)))
    .limit(1);
  return row ?? null;
}

export async function createCourse(userId: string, input: CreateCourseInput) {
  const [row] = await db
    .insert(courses)
    .values({
      userId,
      name: input.name,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      buildingName: input.buildingName,
      latitude: input.latitude,
      longitude: input.longitude,
      radiusMeters: input.radiusMeters,
    })
    .returning(courseFields);
  return row;
}

export async function deleteCourse(userId: string, id: string) {
  const [deleted] = await db
    .delete(courses)
    .where(and(eq(courses.id, id), eq(courses.userId, userId)))
    .returning({ id: courses.id });
  return Boolean(deleted);
}
