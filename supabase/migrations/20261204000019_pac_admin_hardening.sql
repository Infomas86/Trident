-- Hardening login_guard (kebijakan admin_update profiles TIDAK diubah: admin PAC tetap boleh
-- mengelola akun PAC-nya, dan with-check di migrasi 25 sudah mencegah pac dikosongkan sendiri).

-- Normalisasi email di login_guard ke huruf kecil dan tambah indeks pencocokan persis.
update public.login_guard set email = lower(email) where email <> lower(email);
create index if not exists login_guard_email_exact_time on public.login_guard (email, attempted_at desc);

-- Bersihkan catatan login_guard > 24 jam lewat pg_cron agar fungsi login tidak perlu delete setiap request.
create or replace function public.purge_old_login_guard() returns integer
language sql security definer set search_path = public as $$
  with gone as (
    delete from public.login_guard where attempted_at < now() - interval '24 hours' returning 1
  )
  select count(*)::int from gone
$$;
revoke all on function public.purge_old_login_guard() from public, anon, authenticated;
grant execute on function public.purge_old_login_guard() to service_role;

select cron.schedule('purge-old-login-guard', '10 17 * * *', 'select public.purge_old_login_guard()');
