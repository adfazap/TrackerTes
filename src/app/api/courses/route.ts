import { readJson, withApiSession } from "@/lib/api";
import { createCourse, listCourses } from "@/services/courses.service";
import { createCourseSchema } from "@/validators/courses";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const data = await listCourses(session.user.id);
    return Response.json({ data });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createCourseSchema.parse(await readJson(request));
    const course = await createCourse(session.user.id, input);
    return Response.json(
      { data: course },
      { status: 201, headers: { Location: `/api/courses/${course.id}` } },
    );
  });
}
