# Supabase Setup — Quiztion

Skema dan seed data ini sudah diterapkan ke project Supabase **Quiztion** (`rrfezecdtazrxpzcyany`, region `ap-southeast-1`) dan terhubung dari `src/app/config/supabase.config.ts`.

## File di folder ini
- `schema.sql` — definisi tabel (`profiles`, `categories`, `questions`, `game_history`), trigger `handle_new_user()`, helper `private.is_admin()`, dan seluruh policy RLS.
- `seed.sql` — 6 kategori dan 60 soal kuis (10 soal per kategori).

## Menjadikan akun sebagai Admin
Semua pendaftaran lewat halaman `/register` otomatis mendapat `role = 'player'`. Setelah mendaftarkan akun admin di `/register`, jalankan query berikut di **Supabase Dashboard → SQL Editor**:

```sql
update public.profiles
set role = 'admin'
where lower(email) = 'email-admin@domain.com';
```

## Menghubungkan ke project Supabase lain (opsional)
1. Buat project Supabase baru.
2. Jalankan `schema.sql`, lalu `seed.sql` di SQL Editor.
3. Ganti `url` dan `publishableKey` di `src/app/config/supabase.config.ts`.
