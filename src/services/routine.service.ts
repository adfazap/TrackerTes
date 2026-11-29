import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { routineChecks } from "@/db/schema";
import type { ToggleRoutineCheckInput } from "@/validators/routine";

export async function getRoutineChecksMap(
  userId: string,
  routineDate: string,
): Promise<Record<string, boolean>> {
  const rows = await db
    .select({
      stepKey: routineChecks.stepKey,
      completed: routineChecks.completed,
    })
    .from(routineChecks)
    .where(
      and(
        eq(routineChecks.userId, userId),
        eq(routineChecks.routineDate, routineDate),
      ),
    );

  const map: Record<string, boolean> = {};
  for (const row of rows) {
    map[row.stepKey] = row.completed;
  }
  return map;
}

export async function upsertRoutineCheck(
  userId: string,
  input: ToggleRoutineCheckInput,
) {
  const [row] = await db
    .insert(routineChecks)
    .values({
      userId,
      routineDate: input.routineDate,
      stepKey: input.stepKey,
      completed: input.completed,
    })
    .onConflictDoUpdate({
      target: [
        routineChecks.userId,
        routineChecks.routineDate,
        routineChecks.stepKey,
      ],
      set: { completed: input.completed },
    })
    .returning({
      routineDate: routineChecks.routineDate,
      stepKey: routineChecks.stepKey,
      completed: routineChecks.completed,
    });

  return row;
}
