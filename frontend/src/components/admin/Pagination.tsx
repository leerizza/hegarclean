import Link from "next/link";
import { PAGE_SIZE } from "@/server/admin/bookings";

export function Pagination({ basePath, params, page, total }: { basePath: string; params: Record<string, string | undefined>; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  return (
    <nav aria-label="Halaman" className="mt-4 flex items-center justify-between text-sm">
      <span className="text-ink-muted">
        Halaman {page} dari {pages} · {total} data
      </span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="btn-outline min-h-9 px-4">
            ← Sebelumnya
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="btn-outline min-h-9 px-4">
            Berikutnya →
          </Link>
        )}
      </div>
    </nav>
  );
}
