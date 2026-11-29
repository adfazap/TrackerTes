import { readJson, withApiSession } from "@/lib/api";
import { checkInSession } from "@/services/sessions.service";
import { checkInSessionSchema, sessionIdSchema } from "@/validators/sessions";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = sessionIdSchema.parse((await context.params).id);
    const input = checkInSessionSchema.parse(await readJson(request));
    const updated = await checkInSession(session.user.id, id, input);
    return Response.json({ data: updated });
  });
}
