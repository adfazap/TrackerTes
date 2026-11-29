import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    category: varchar("category", { length: 32 }).notNull(),
    description: varchar("description", { length: 240 }).default("").notNull(),
    expenseDate: varchar("expense_date", { length: 10 }).notNull(),
    expenseTime: varchar("expense_time", { length: 5 })
      .default("00:00")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("expenses_user_date_created_idx").on(
      table.userId,
      table.expenseDate,
      table.createdAt.desc(),
    ),
  ],
);
