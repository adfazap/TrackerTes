export const DAY_NAMES_ID: Record<number, string> = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
  7: "Minggu",
};

export const EXPENSE_CATEGORIES = [
  "Transport",
  "Makan",
  "Kuliah",
  "Lainnya",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  { label: string; short: string; hint: string; colorClass: string }
> = {
  Makan: {
    label: "Makan & Minum",
    short: "MK",
    hint: "Sarapan, makan siang, kopi, air mineral",
    colorClass: "bg-amber-500",
  },
  Transport: {
    label: "Transportasi",
    short: "TR",
    hint: "Tiket KRL, ojek online, angkot, parkir",
    colorClass: "bg-blue-600",
  },
  Kuliah: {
    label: "Akademik & Kuliah",
    short: "AK",
    hint: "Print tugas, fotokopi, buku, alat tulis",
    colorClass: "bg-violet-500",
  },
  Lainnya: {
    label: "Lain-lain",
    short: "LN",
    hint: "Kebutuhan mendadak atau hiburan",
    colorClass: "bg-slate-500",
  },
};

export const SESSION_STATUSES = [
  "scheduled",
  "attended",
  "absent",
  "excused",
  "empty_class",
] as const;

export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  scheduled: "Terjadwal",
  attended: "Hadir",
  absent: "Bolos",
  excused: "Izin / Sakit",
  empty_class: "Kelas Kosong",
};

/**
 * Rumus Haversine (PRD 4.2) — jarak permukaan bumi dalam meter.
 */
export function calculateHaversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const EARTH_RADIUS_M = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(a)));
  return Math.round(EARTH_RADIUS_M * c);
}

export interface RoutineStep {
  key: string;
  time: string;
  isPreviousDay: boolean;
  offsetLabel: string;
  title: string;
  description: string;
  highlight?: "krl" | "target";
}

function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 8 * 60;
  return h * 60 + m;
}

function formatOffsetTime(
  baseMinutes: number,
  minusHours: number,
): { time: string; isPreviousDay: boolean } {
  const raw = baseMinutes - minusHours * 60;
  const isPreviousDay = raw < 0;
  const wrapped = ((raw % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const hhmm = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  return { time: isPreviousDay ? `${hhmm} (H-1)` : hhmm, isPreviousDay };
}

/**
 * Reverse-Time Scheduler (PRD Bagian 2):
 * T      = Tiba di Kampus & Siap Absen
 * T - 1  = Berangkat naik Commuter Line (1 jam)
 * T - 2  = Persiapan Berangkat (1 jam)
 * T - 3  = Mandi (1 jam)
 * T - 4  = Bangun & Makan (1 jam)
 * T - 10 = Batas Maksimal Mulai Tidur (minimal 6 jam tidur)
 */
export function computeReverseTimeSchedule(
  firstClassStartTime: string,
): RoutineStep[] {
  const base = parseTimeToMinutes(firstClassStartTime);
  const defs: Array<{
    key: string;
    minusHours: number;
    offsetLabel: string;
    title: string;
    description: string;
    highlight?: "krl" | "target";
  }> = [
    {
      key: "sleep",
      minusHours: 10,
      offsetLabel: "T - 10 jam",
      title: "Batas Maksimal Mulai Tidur",
      description: "Minimal durasi tidur 6 jam menuju waktu bangun",
    },
    {
      key: "eat",
      minusHours: 4,
      offsetLabel: "T - 4 jam",
      title: "Bangun & Makan",
      description: "Durasi 1 jam sebelum mandi",
    },
    {
      key: "shower",
      minusHours: 3,
      offsetLabel: "T - 3 jam",
      title: "Mandi",
      description: "Durasi 1 jam sebelum persiapan berangkat",
    },
    {
      key: "prep",
      minusHours: 2,
      offsetLabel: "T - 2 jam",
      title: "Persiapan Berangkat Kuliah",
      description: "Cek kartu KMT, charger, laptop, dan kebutuhan kuliah",
    },
    {
      key: "krl",
      minusHours: 1,
      offsetLabel: "T - 1 jam",
      title: "Berangkat Naik Commuter Line (KRL)",
      description: "Estimasi perjalanan rumah menuju kampus 1 jam",
      highlight: "krl",
    },
    {
      key: "arrive",
      minusHours: 0,
      offsetLabel: "T (Target)",
      title: "Tiba di Kampus & Siap Absen",
      description: "Verifikasi GPS dalam radius gedung & swafoto real-time",
      highlight: "target",
    },
  ];

  return defs.map((def) => {
    const formatted = formatOffsetTime(base, def.minusHours);
    return {
      key: def.key,
      time: formatted.time,
      isPreviousDay: formatted.isPreviousDay,
      offsetLabel: def.offsetLabel,
      title: def.title,
      description: def.description,
      highlight: def.highlight,
    };
  });
}

/**
 * Rumus Persentase Kehadiran (PRD ATT-04):
 * Persentase = (Hadir / (Hadir + Bolos + Izin)) * 100%
 * Kelas Kosong bersifat netral (tidak masuk pembagi).
 */
export function calculateAttendancePercentage(
  attended: number,
  absent: number,
  excused: number,
): number | null {
  const totalActive = attended + absent + excused;
  if (totalActive <= 0) return null;
  return Math.round((attended / totalActive) * 1000) / 10;
}

export function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(amount))}`;
}

/**
 * Mengembalikan tanggal hari ini (YYYY-MM-DD) dalam zona waktu WIB (Asia/Jakarta)
 * agar konsisten bagi mahasiswa komuter Indonesia.
 */
export function getTodayJakartaDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getNowJakartaTime(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "08";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour}:${minute}`;
}

/**
 * Mengonversi tanggal YYYY-MM-DD menjadi nomor hari ISO (1 = Senin .. 7 = Minggu).
 */
export function getDayOfWeekFromDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
  return utcDay === 0 ? 7 : utcDay;
}

export function formatIndonesianDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
