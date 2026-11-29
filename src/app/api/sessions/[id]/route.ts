import { ApiError, readJson, withApiSession } from "@/lib/api";
import {
  deleteSession,
  updateSessionStatus,
} from "@/services/sessions.service";
import {
  sessionIdSchema,
  updateSessionStatusSchema,
} from "@/validators/sessions";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function PATCH(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = sessionIdSchema.parse((await context.params).id);
    const input = updateSessionStatusSchema.parse(await readJson(request));
    const updated = await updateSessionStatus(session.user.id, id, input);
    if (!updated) {
      throw new ApiError(404, "NOT_FOUND", "Sesi kuliah tidak ditemukan.");
    }
    return Response.json({ data: updated });
  });
}

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = sessionIdSchema.parse((await context.params).id);
    if (!(await deleteSession(session.user.id, id))) {
      throw new ApiError(404, "NOT_FOUND", "Sesi kuliah tidak ditemukan.");
    }
    return new Response(null, { status: 204 });
  });
}
