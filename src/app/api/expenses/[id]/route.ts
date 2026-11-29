import { ApiError, withApiSession } from "@/lib/api";
import { deleteExpense } from "@/services/expenses.service";
import { expenseIdSchema } from "@/validators/expenses";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export function DELETE(request: Request, context: Context) {
  return withApiSession(request, async (session) => {
    const id = expenseIdSchema.parse((await context.params).id);
    if (!(await deleteExpense(session.user.id, id))) {
      throw new ApiError(404, "NOT_FOUND", "Transaksi tidak ditemukan.");
    }
    return new Response(null, { status: 204 });
  });
}
