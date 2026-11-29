import { z } from "zod";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const courseIdSchema = z.string().uuid();

export const createCourseSchema = z
  .object({
    name: z.string().trim().min(1, "Nama mata kuliah wajib diisi.").max(160),
    dayOfWeek: z.coerce.number().int().min(1).max(7),
    startTime: z.string().regex(hhmmRegex, "Format jam harus HH:MM."),
    endTime: z.string().regex(hhmmRegex, "Format jam harus HH:MM."),
    buildingName: z.string().trim().min(1, "Nama gedung wajib diisi.").max(160),
    latitude: z.coerce.number().finite().min(-90).max(90),
    longitude: z.coerce.number().finite().min(-180).max(180),
    radiusMeters: z.coerce.number().int().min(10).max(2000).default(100),
  })
  .strict()
  .refine(
    (data) => data.endTime > data.startTime,
    "Jam selesai harus lebih lambat dari jam mulai.",
  );

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
