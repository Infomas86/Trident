-- Harden join_ukt_by_code so only staff (penguji or admin) can join an UKT event via examiner_code.
CREATE OR REPLACE FUNCTION public.join_ukt_by_code(p_code text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  me uuid := auth.uid();
  v_event uuid;
begin
  if me is null then
    raise exception 'Harus masuk terlebih dahulu';
  end if;
  if not public.is_staff() then
    raise exception 'Hanya penguji atau admin yang boleh bergabung dengan kode penguji';
  end if;
  select id into v_event from ukt_events
    where examiner_code = upper(trim(p_code))
      and exam_date >= (now() at time zone 'Asia/Jakarta')::date - 7;
  if v_event is null then
    raise exception 'Kode penguji tidak valid atau UKT sudah berakhir';
  end if;
  insert into ukt_examiners (event_id, user_id) values (v_event, me) on conflict do nothing;
  return v_event;
end;
$function$;

REVOKE ALL ON FUNCTION public.join_ukt_by_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_ukt_by_code(text) TO authenticated, service_role;
