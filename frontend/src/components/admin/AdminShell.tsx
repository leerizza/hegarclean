import Link from "next/link";
import { signOut } from "@/app/admin/actions";
import { site } from "@/config/site";
import type { Staff } from "@/server/admin/staff";
import { can, roleLabels } from "@/server/admin/workflow";

export function AdminShell({ staff, children }: { staff: Staff; children: React.ReactNode }) {
  const nav = [
    { href: "/admin/bookings", label: "Booking" },
    { href: "/admin/jadwal", label: "Jadwal" },
    { href: "/admin/leads", label: "Leads korporat" },
    ...(can(staff.role, "manage_team") ? [{ href: "/admin/tim", label: "Tim" }] : []),
    ...(can(staff.role, "manage_staff") ? [{ href: "/admin/staff", label: "Staf" }] : []),
  ];
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/admin/bookings" className="font-heading text-lg font-bold text-brand">
            {site.name} <span className="font-sans text-sm font-medium text-ink-muted">Admin</span>
          </Link>
          <nav aria-label="Menu admin" className="flex flex-wrap gap-1">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink hover:bg-slate-100">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-ink-muted">
              {staff.name} · {roleLabels[staff.role]}
            </span>
            <form action={signOut}>
              <button type="submit" className="rounded-lg px-3 py-1.5 font-medium text-ink hover:bg-slate-100">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="konten" className="mx-auto max-w-7xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
