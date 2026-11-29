import { readJson, withApiSession } from "@/lib/api";
import { getTodayJakartaDate } from "@/lib/kampusku";
import {
  createReplacementSession,
  getAttendanceSummary,
  listAllSessions,
  listSessionsByDate,
} from "@/services/sessions.service";
import {
  createReplacementSessionSchema,
  listSessionsQuerySchema,
} from "@/validators/sessions";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const query = listSessionsQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const date = query.date ?? getTodayJakartaDate();
    const data =
      query.scope === "all"
        ? await listAllSessions(session.user.id)
        : await listSessionsByDate(session.user.id, date);
    const summary = await getAttendanceSummary(session.user.id);
    return Response.json({ data, summary, date });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createReplacementSessionSchema.parse(await readJson(request));
    const created = await createReplacementSession(session.user.id, input);
    return Response.json(
      { data: created },
      { status: 201, headers: { Location: `/api/sessions/${created.id}` } },
    );
  });
}
