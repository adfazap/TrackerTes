import { z } from "zod";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const sessionIdSchema = z.string().uuid();

export const listSessionsQuerySchema = z
  .object({
    date: z.string().regex(dateRegex).optional(),
    scope: z.enum(["date", "all"]).default("date"),
  })
  .strict();

export const createReplacementSessionSchema = z
  .object({
    courseId: z.string().uuid(),
    sessionDate: z.string().regex(dateRegex, "Format tanggal harus YYYY-MM-DD."),
    startTime: z.string().regex(hhmmRegex, "Format jam harus HH:MM."),
    endTime: z.string().regex(hhmmRegex, "Format jam harus HH:MM."),
    buildingName: z.string().trim().min(1).max(160).optional(),
    latitude: z.coerce.number().finite().min(-90).max(90).optional(),
    longitude: z.coerce.number().finite().min(-180).max(180).optional(),
    radiusMeters: z.coerce.number().int().min(10).max(2000).optional(),
  })
  .strict()
  .refine(
    (data) => data.endTime > data.startTime,
    "Jam selesai harus lebih lambat dari jam mulai.",
  );

export const updateSessionStatusSchema = z
  .object({
    status: z.enum(["scheduled", "absent", "excused", "empty_class"]),
    notes: z.string().trim().max(500).default(""),
  })
  .strict();

export const checkInSessionSchema = z
  .object({
    checkinLat: z.coerce.number().finite().min(-90).max(90),
    checkinLng: z.coerce.number().finite().min(-180).max(180),
    selfieUrl: z
      .string()
      .min(30, "Swafoto wajib diambil melalui kamera.")
      .max(650_000, "Ukuran gambar swafoto terlalu besar.")
      .refine(
        (v) =>
          v.startsWith("data:image/jpeg;base64,") ||
          v.startsWith("data:image/webp;base64,") ||
          v.startsWith("data:image/png;base64,"),
        "Swafoto harus berupa gambar valid hasil tangkapan kamera.",
      ),
  })
  .strict();

export type ListSessionsQuery = z.infer<typeof listSessionsQuerySchema>;
export type CreateReplacementSessionInput = z.infer<
  typeof createReplacementSessionSchema
>;
export type UpdateSessionStatusInput = z.infer<typeof updateSessionStatusSchema>;
export type CheckInSessionInput = z.infer<typeof checkInSessionSchema>;
