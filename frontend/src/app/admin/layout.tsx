import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAuthState } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin Hegar Clean" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const state = await getAuthState();
  // Signed-out visitors only reach /admin/login (proxy.ts + requireStaff in each page).
  if (state.kind !== "staff") return <main className="min-h-screen bg-slate-50">{children}</main>;
  return <AdminShell staff={state.staff}>{children}</AdminShell>;
}
