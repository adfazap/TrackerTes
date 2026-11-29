import { ApiError, withApiSession } from "@/lib/api";
import { deleteCourse } from "@/services/courses.service";
import { courseIdSchema } from "@/validators/courses";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = courseIdSchema.parse((await context.params).id);
    if (!(await deleteCourse(session.user.id, id))) {
      throw new ApiError(404, "NOT_FOUND", "Mata kuliah tidak ditemukan.");
    }
    return new Response(null, { status: 204 });
  });
}
