# Admin: waktu masuk dan pengukurannya

## Alur yang diukur

**A. Membuka /admin/login sampai form tampil (anonim).**
`proxy.ts` → `getUser()` tanpa cookie sesi (langsung selesai, tanpa panggilan jaringan) → halaman login → `getAuthState()` (juga tanpa jaringan).

**B. Klik "Masuk" sampai daftar booking tampil.** Satu request server action:

| Langkah | Sebelum (8a6137b) | Sesudah |
|---|---|---|
| Proxy `getUser()` (belum ada cookie) | tanpa jaringan | sama |
| `signInWithPassword` (Supabase Auth) | 1 panggilan Auth | sama |
| Cari staf aktif | 1 kueri | sama |
| Catat `last_login_at` | 1 kueri, **ditunggu** | 1 kueri, lewat `after()` setelah respons |
| Render daftar booking: verifikasi sesi | `getUser()`: **1 panggilan Auth lagi** | `getClaims()`: verifikasi JWT lokal* |
| Render: cari staf | 1 kueri | sama |
| Daftar booking | count, **lalu** baris, paralel dengan jumlah per status | count, baris, dan jumlah per status **paralel** |

**C. Setiap navigasi admin berikutnya:** sebelumnya ada 2 panggilan ke Supabase Auth (proxy dan halaman).
Sekarang hanya proxy yang memanggil server Auth, sedangkan halaman memverifikasi JWT secara lokal*.

\* Lokal bila project Supabase memakai JWT signing key asimetris (Project Settings → JWT Keys).
Dengan legacy JWT secret (HS256), `getClaims()` otomatis memanggil `getUser()` ke server Auth.
Hasilnya sama seperti sebelumnya, tidak lebih lemah, tetapi juga tidak lebih cepat.

## Keamanan yang tetap dipertahankan

- Verifikasi sesi di server Auth plus refresh cookie: `proxy.ts`, di setiap request `/admin/*`, termasuk server action.
- Otorisasi staf: tetap dibaca dari `staff_members` di setiap request (`resolveStaff`).
- Audit log tidak berubah. Halaman admin tetap `Cache-Control: private, no-store`. Redirect proxy ke /admin/login kini juga `private, no-store` (sebelumnya `public, max-age=0`).

## Cara mengukur (sebelum dan sesudah dengan cara yang sama)

Setiap request admin menulis satu baris log tanpa data pribadi (angka di bawah hanya contoh format, bukan hasil ukur):

```
[timing] {"flow":"admin_proxy","outcome":"signed_in","get_user_ms":41,"total_ms":41}
[timing] {"flow":"signin","outcome":"ok","auth_ms":180,"staff_ms":6,"total_ms":187}
[timing] {"flow":"admin_auth","outcome":"staff","verify_ms":2,"staff_ms":5,"total_ms":8}
[timing] {"flow":"bookings_list","outcome":"ok","queries_ms":9,"total_ms":9}
```

1. Vercel → project `hegarclean-wgcr` → Logs, filter `[timing]`.
2. Masuk dengan akun uji (staging), lalu buka daftar booking 5×.
3. Bandingkan `signin.total_ms` + `admin_auth.total_ms` + `bookings_list.total_ms` (alur B),
   dan `admin_proxy` + `admin_auth` + `bookings_list` (alur C).
4. Waktu sampai form tampil (alur A) diukur terpisah, dari browser atau `curl -w "%{time_starttransfer}"`.

Yang tidak pernah dicatat: email, password, cookie, token, ID pengguna, dan data pelanggan (dicek oleh `tests/integration/admin-auth.test.ts`).

## Rollback

Hanya kode, tanpa migrasi. Di Vercel: Deployments → deployment sebelumnya → Promote.
Atau revert commit `perf(admin)` di branch ini.
