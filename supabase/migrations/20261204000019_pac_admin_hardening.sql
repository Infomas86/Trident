-- Keamanan: bedakan Admin PAC (pac terisi) vs Admin Pusat (pac null) pada tabel profiles.
-- Tanpa ini, Admin PAC bisa mengosongkan pac miliknya sendiri menjadi null (naik jadi Admin Pusat).

create or replace function public.is_central_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() and public.my_pac() is null
$$;

drop policy if exists admin_update on public.profiles;
create policy admin_update on public.profiles for update to authenticated
  using (public.is_central_admin()) with check (public.is_central_admin());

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
