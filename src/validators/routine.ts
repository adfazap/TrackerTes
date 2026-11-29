import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const ALLOWED_ROUTINE_STEP_KEYS = [
  "sleep",
  "eat",
  "shower",
  "prep",
  "krl",
  "arrive",
  "krl_kmt",
  "krl_battery",
  "krl_laptop",
  "krl_umbrella",
] as const;

export const routineQuerySchema = z
  .object({
    date: z.string().regex(dateRegex).optional(),
  })
  .strict();

export const toggleRoutineCheckSchema = z
  .object({
    routineDate: z.string().regex(dateRegex),
    stepKey: z.enum(ALLOWED_ROUTINE_STEP_KEYS),
    completed: z.boolean(),
  })
  .strict();

export type ToggleRoutineCheckInput = z.infer<typeof toggleRoutineCheckSchema>;
