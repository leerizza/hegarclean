import { redirect } from "next/navigation";
import { site } from "@/config/site";
import { getAuthState } from "@/server/auth/session";
import { signOut } from "../actions";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  const state = await getAuthState();
  if (state.kind === "staff") redirect("/admin/bookings");

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-12">
      <p className="eyebrow">{site.name}</p>
      <h1 className="mt-1 text-3xl font-bold">Dashboard admin</h1>
      <div className="card mt-6">
        {state.kind === "not_configured" ? (
          <p className="text-sm text-ink-muted" role="status">
            Dashboard belum diaktifkan di server ini. Lihat langkah aktivasi di <code>docs/ADMIN_SETUP.md</code>.
          </p>
        ) : state.kind === "not_staff" ? (
          <div className="space-y-4 text-sm">
            <p role="alert">
              Akun <strong>{state.email}</strong> belum terdaftar sebagai staf aktif. Minta owner menambahkan email ini di menu Staf.
            </p>
            <form action={signOut}>
              <button type="submit" className="btn-outline w-full">
                Keluar
              </button>
            </form>
          </div>
        ) : (
          <LoginForm />
        )}
      </div>
    </div>
  );
}
