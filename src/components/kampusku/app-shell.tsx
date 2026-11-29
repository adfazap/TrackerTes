"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Camera,
  CheckSquare,
  Clock,
  Home,
  ShieldCheck,
  TrainFront,
  Wallet,
} from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import { useGeolocation } from "@/components/kampusku/use-geolocation";

interface KampusKuShellProps {
  userName: string;
  userEmail: string;
  isAdmin: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/app", label: "Beranda", mobileLabel: "Beranda", icon: Home },
  {
    href: "/app/rutinitas",
    label: "Rutinitas KRL",
    mobileLabel: "Rutinitas",
    icon: Clock,
  },
  {
    href: "/app/jadwal",
    label: "Jadwal & Absensi",
    mobileLabel: "Jadwal",
    icon: CalendarDays,
  },
  {
    href: "/app/kehadiran",
    label: "Rekap Kehadiran",
    mobileLabel: "Kehadiran",
    icon: CheckSquare,
  },
  {
    href: "/app/pengeluaran",
    label: "Pengeluaran",
    mobileLabel: "Keuangan",
    icon: Wallet,
  },
] as const;

export function KampusKuShell({
  userName,
  userEmail,
  isAdmin,
  children,
}: KampusKuShellProps) {
  const pathname = usePathname();
  const geo = useGeolocation();

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 lg:flex-row">
      {/* Sidebar Desktop (Sticky, Seamless Flush) */}
      <aside
        className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[256px] lg:shrink-0 lg:flex-col lg:gap-4 lg:border-r lg:border-slate-200 lg:bg-white lg:p-4"
        aria-label="Navigasi utama KampusKu"
      >
        <Link href="/app" className="flex items-center gap-2.5 px-1 py-0.5">
          <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-blue-900 text-white">
            <TrainFront className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col">
            <span className="text-[17px] font-extrabold tracking-tight leading-tight text-slate-900">
              KampusKu
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              PWA Komuter v1.0
            </span>
          </span>
        </Link>

        <nav className="flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] font-semibold transition-colors ${
                  active
                    ? "bg-blue-50 font-bold text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2.5">
          {/* Sensor Status Card */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Status Sensor Perangkat
            </p>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-800">
              <span
                className={`size-2 rounded-full ${
                  geo.status === "ready"
                    ? "bg-emerald-600"
                    : geo.status === "error"
                      ? "bg-rose-500"
                      : "bg-amber-500"
                }`}
                aria-hidden="true"
              />
              <span>GPS High-Accuracy</span>
              <span className="ml-auto font-mono text-[11px] text-emerald-700">
                {geo.status === "ready" && geo.accuracy !== null
                  ? `±${geo.accuracy} m`
                  : geo.status === "error"
                    ? "Off"
                    : "..."}
              </span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-snug text-slate-500">
              Radius geofencing default: <strong>&le; 100 meter</strong> dari
              koordinat gedung kuliah.
            </p>
          </div>

          {/* Akun & Admin */}
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="truncate text-xs font-bold text-slate-900">
              {userName}
            </p>
            <p className="mt-0.5 break-all text-[11px] text-slate-500">
              Signed in as {userEmail}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <SignOutButton />
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Open admin
                </Link>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Area Konten Utama (Full Flush, Zero Empty Margins) */}
      <div className="flex min-h-screen flex-1 flex-col pb-[68px] lg:pb-0">
        {/* Bar Akun Ringkas Khusus Mobile */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
          <Link href="/app" className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-md bg-gradient-to-br from-blue-600 to-blue-900 text-xs font-extrabold text-white">
              K
            </span>
            <span className="text-[15px] font-extrabold tracking-tight text-slate-900">
              KampusKu
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700"
              >
                <ShieldCheck className="size-3.5" aria-hidden="true" />
                Open admin
              </Link>
            )}
            <SignOutButton />
          </div>
        </div>

        <main id="main-content" className="flex flex-1 flex-col">
          {children}
        </main>
      </div>

      {/* Navigasi Bawah Mobile (Satu Tangan di KRL) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid h-[68px] grid-cols-5 items-center border-t border-slate-200 bg-white/95 px-1.5 backdrop-blur lg:hidden"
        aria-label="Navigasi bawah mobile"
      >
        <Link
          href="/app"
          aria-current={pathname === "/app" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/app" ? "text-blue-700" : "text-slate-500"
          }`}
        >
          <Home className="size-5" aria-hidden="true" />
          <span>Beranda</span>
        </Link>
        <Link
          href="/app/rutinitas"
          aria-current={pathname === "/app/rutinitas" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/app/rutinitas" ? "text-blue-700" : "text-slate-500"
          }`}
        >
          <Clock className="size-5" aria-hidden="true" />
          <span>Rutinitas</span>
        </Link>
        <Link
          href="/app/jadwal"
          aria-label="Buka Presensi GPS dan Swafoto"
          className="mx-auto -mt-5 grid size-12 place-items-center rounded-full border-4 border-white bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-lg"
        >
          <Camera className="size-5" aria-hidden="true" />
        </Link>
        <Link
          href="/app/jadwal"
          aria-current={pathname === "/app/jadwal" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/app/jadwal" ? "text-blue-700" : "text-slate-500"
          }`}
        >
          <CalendarDays className="size-5" aria-hidden="true" />
          <span>Jadwal</span>
        </Link>
        <Link
          href="/app/pengeluaran"
          aria-current={pathname === "/app/pengeluaran" ? "page" : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
            pathname === "/app/pengeluaran" ? "text-blue-700" : "text-slate-500"
          }`}
        >
          <Wallet className="size-5" aria-hidden="true" />
          <span>Keuangan</span>
        </Link>
      </nav>
    </div>
  );
}
