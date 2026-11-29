import "server-only";
import { and, desc, eq, like } from "drizzle-orm";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/kampusku";
import type {
  CreateExpenseInput,
  ListExpensesQuery,
} from "@/validators/expenses";

export type ExpenseRecord = {
  id: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  expenseDate: string;
  expenseTime: string;
  createdAt: string;
};

const expenseFields = {
  id: expenses.id,
  amount: expenses.amount,
  category: expenses.category,
  description: expenses.description,
  expenseDate: expenses.expenseDate,
  expenseTime: expenses.expenseTime,
  createdAt: expenses.createdAt,
};

function serializeExpense(row: {
  id: string;
  amount: number;
  category: string;
  description: string;
  expenseDate: string;
  expenseTime: string;
  createdAt: Date;
}): ExpenseRecord {
  return {
    ...row,
    category: row.category as ExpenseCategory,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listExpenses(
  userId: string,
  query: ListExpensesQuery = {},
): Promise<ExpenseRecord[]> {
  const conditions = [eq(expenses.userId, userId)];
  if (query.date) {
    conditions.push(eq(expenses.expenseDate, query.date));
  } else if (query.month) {
    conditions.push(like(expenses.expenseDate, `${query.month}-%`));
  }
  if (query.category) {
    conditions.push(eq(expenses.category, query.category));
  }

  const rows = await db
    .select(expenseFields)
    .from(expenses)
    .where(and(...conditions))
    .orderBy(
      desc(expenses.expenseDate),
      desc(expenses.expenseTime),
      desc(expenses.createdAt),
    )
    .limit(200);

  return rows.map(serializeExpense);
}

export async function createExpense(
  userId: string,
  input: CreateExpenseInput,
): Promise<ExpenseRecord> {
  const [row] = await db
    .insert(expenses)
    .values({
      userId,
      amount: input.amount,
      category: input.category,
      description: input.description,
      expenseDate: input.expenseDate,
      expenseTime: input.expenseTime,
    })
    .returning(expenseFields);

  return serializeExpense(row);
}

export async function deleteExpense(userId: string, id: string) {
  const [deleted] = await db
    .delete(expenses)
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId)))
    .returning({ id: expenses.id });
  return Boolean(deleted);
}

export interface ExpenseSummary {
  todayTotal: number;
  todayCount: number;
  monthTotal: number;
  monthCount: number;
  dailyAverage: number;
  byCategory: Array<{
    category: ExpenseCategory;
    amount: number;
    percent: number;
  }>;
}

export async function getExpenseSummary(
  userId: string,
  todayDate: string,
): Promise<ExpenseSummary> {
  const monthPrefix = todayDate.slice(0, 7);
  const monthRows = await db
    .select({
      amount: expenses.amount,
      category: expenses.category,
      expenseDate: expenses.expenseDate,
    })
    .from(expenses)
    .where(
      and(
        eq(expenses.userId, userId),
        like(expenses.expenseDate, `${monthPrefix}-%`),
      ),
    );

  let todayTotal = 0;
  let todayCount = 0;
  let monthTotal = 0;

  const totals = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) totals.set(cat, 0);

  for (const row of monthRows) {
    monthTotal += row.amount;
    if (row.expenseDate === todayDate) {
      todayTotal += row.amount;
      todayCount += 1;
    }
    const cat = row.category as ExpenseCategory;
    if (totals.has(cat)) {
      totals.set(cat, (totals.get(cat) ?? 0) + row.amount);
    }
  }

  const dayOfMonth = Math.max(1, Number(todayDate.slice(8, 10)) || 1);
  const byCategory = EXPENSE_CATEGORIES.map((category) => {
    const amount = totals.get(category) ?? 0;
    const percent =
      monthTotal > 0 ? Math.round((amount / monthTotal) * 100) : 0;
    return { category, amount, percent };
  });

  return {
    todayTotal,
    todayCount,
    monthTotal,
    monthCount: monthRows.length,
    dailyAverage: Math.round(monthTotal / dayOfMonth),
    byCategory,
  };
}
