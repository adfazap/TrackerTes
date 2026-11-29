import { z } from "zod";
import { EXPENSE_CATEGORIES } from "@/lib/kampusku";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const expenseIdSchema = z.string().uuid();

export const createExpenseSchema = z
  .object({
    amount: z.coerce
      .number()
      .int("Nominal harus bilangan bulat Rupiah.")
      .min(100, "Nominal minimal Rp 100.")
      .max(100_000_000),
    category: z.enum(EXPENSE_CATEGORIES),
    description: z.string().trim().max(240).default(""),
    expenseDate: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
    expenseTime: z.string().regex(hhmmRegex, "Format jam harus HH:MM.").default("08:00"),
  })
  .strict();

export const listExpensesQuerySchema = z
  .object({
    date: z.string().regex(dateRegex).optional(),
    month: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
  })
  .strict();

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ListExpensesQuery = z.infer<typeof listExpensesQuerySchema>;
