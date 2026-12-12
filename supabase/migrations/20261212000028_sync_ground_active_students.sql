-- Strictly verify a training_ground belongs to caller's PAC (via training_units hierarchy or parent_pr text)
-- and provide a safe RPC to update active_students from the Attendance screen without opening full UPDATE on training_grounds.

CREATE OR REPLACE FUNCTION public.norm_pac_text(s text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT regexp_replace(
    regexp_replace(upper(coalesce(s, '')), '\mPAC\M', '', 'g'),
    '[^A-Z0-9]', '', 'g'
  );
$function$;

CREATE OR REPLACE FUNCTION public.ground_matches_my_pac(p_ground_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_super()
    OR (
      auth.uid() IS NOT NULL
      AND public.my_pac() IS NOT NULL
      AND EXISTS (
        SELECT 1
        FROM public.training_grounds g
        LEFT JOIN public.training_units r ON r.id = g.ranting_id
        LEFT JOIN public.training_units p ON p.id = r.parent_id
        WHERE g.id = p_ground_id
          AND (
            public.norm_pac_text(p.name) = public.norm_pac_text(public.my_pac())
            OR public.norm_pac_text(g.parent_pr) LIKE '%' || public.norm_pac_text(public.my_pac()) || '%'
          )
      )
    );
$function$;

CREATE OR REPLACE FUNCTION public.sync_ground_active_students(
  p_ground_id uuid,
  p_active_students integer
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Harus masuk terlebih dahulu';
  END IF;
  IF p_active_students IS NULL OR p_active_students < 0 OR p_active_students > 5000 THEN
    RAISE EXCEPTION 'Jumlah siswa harus antara 0 sampai 5000';
  END IF;
  IF NOT public.ground_matches_my_pac(p_ground_id) THEN
    RAISE EXCEPTION 'Anda hanya dapat memperbarui jumlah siswa pada tempat latihan di PAC Anda sendiri';
  END IF;

  UPDATE public.training_grounds
  SET active_students = p_active_students
  WHERE id = p_ground_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.ground_matches_my_pac(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ground_matches_my_pac(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.sync_ground_active_students(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_ground_active_students(uuid, integer) TO authenticated, service_role;
