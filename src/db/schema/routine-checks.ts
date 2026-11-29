import {
  boolean,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { user } from "./user";

export const routineChecks = pgTable(
  "routine_checks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    routineDate: varchar("routine_date", { length: 10 }).notNull(),
    stepKey: varchar("step_key", { length: 40 }).notNull(),
    completed: boolean("completed").default(false).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("routine_checks_user_date_step_uidx").on(
      table.userId,
      table.routineDate,
      table.stepKey,
    ),
  ],
);
