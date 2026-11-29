import { readJson, withApiSession } from "@/lib/api";
import { getTodayJakartaDate } from "@/lib/kampusku";
import {
  createExpense,
  getExpenseSummary,
  listExpenses,
} from "@/services/expenses.service";
import {
  createExpenseSchema,
  listExpensesQuerySchema,
} from "@/validators/expenses";

export const runtime = "nodejs";

export function GET(request: Request) {
  return withApiSession(request, async (session) => {
    const query = listExpensesQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const today = query.date ?? getTodayJakartaDate();
    const [data, summary] = await Promise.all([
      listExpenses(session.user.id, query),
      getExpenseSummary(session.user.id, today),
    ]);
    return Response.json({ data, summary });
  });
}

export function POST(request: Request) {
  return withApiSession(request, async (session) => {
    const input = createExpenseSchema.parse(await readJson(request));
    const created = await createExpense(session.user.id, input);
    return Response.json(
      { data: created },
      { status: 201, headers: { Location: `/api/expenses/${created.id}` } },
    );
  });
}
