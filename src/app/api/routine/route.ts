import { readJson, withApiSession } from "@/lib/api";
import { getTodayJakartaDate } from "@/lib/kampusku";
import {
  getRoutineChecksMap,
  upsertRoutineCheck,
} from "@/services/routine.service";
import {
  routineQuerySchema,
  toggleRoutineCheckSchema,
} from "@/validators/routine";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const query = routineQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const date = query.date ?? getTodayJakartaDate();
    const data = await getRoutineChecksMap(session.user.id, date);
    return Response.json({ data, date });
  });
}

export function PUT(request: Request) {
  return withApiSession(request, async (session) => {
    const input = toggleRoutineCheckSchema.parse(await readJson(request));
    const saved = await upsertRoutineCheck(session.user.id, input);
    return Response.json({ data: saved });
  });
}
