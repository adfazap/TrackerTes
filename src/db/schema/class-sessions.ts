import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { courses } from "./courses";
import { user } from "./user";

export const classSessions = pgTable(
  "class_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    sessionDate: varchar("session_date", { length: 10 }).notNull(),
    startTime: varchar("start_time", { length: 5 }).notNull(),
    endTime: varchar("end_time", { length: 5 }).notNull(),
    buildingName: varchar("building_name", { length: 160 }).notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    radiusMeters: integer("radius_meters").default(100).notNull(),
    isReplacement: boolean("is_replacement").default(false).notNull(),
    status: varchar("status", { length: 20 }).default("scheduled").notNull(),
    notes: text("notes").default("").notNull(),
    checkinTime: timestamp("checkin_time", { withTimezone: true }),
    checkinLat: doublePrecision("checkin_lat"),
    checkinLng: doublePrecision("checkin_lng"),
    checkinDistanceMeters: integer("checkin_distance_meters"),
    selfieUrl: text("selfie_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("class_sessions_user_date_start_idx").on(
      table.userId,
      table.sessionDate,
      table.startTime,
    ),
    index("class_sessions_user_course_idx").on(table.userId, table.courseId),
  ],
);
