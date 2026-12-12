-- Strictly scope training_attendance RLS per PAC:
-- - Super Admin: all PACs
-- - Admin PAC & Penguji: ONLY members in their own PAC (my_pac())
-- - Anggota: ONLY their own attendance records (SELECT)

CREATE OR REPLACE FUNCTION public.can_access_attendance_member(target_member_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_super()
    OR (
      public.is_staff()
      AND public.my_pac() IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = target_member_id
          AND p.pac = public.my_pac()
      )
    )
$function$;

REVOKE ALL ON FUNCTION public.can_access_attendance_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_attendance_member(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS attendance_read ON public.training_attendance;
CREATE POLICY attendance_read ON public.training_attendance
  FOR SELECT TO authenticated
  USING (member_id = auth.uid() OR public.can_access_attendance_member(member_id));

DROP POLICY IF EXISTS attendance_insert ON public.training_attendance;
CREATE POLICY attendance_insert ON public.training_attendance
  FOR INSERT TO authenticated
  WITH CHECK (public.can_access_attendance_member(member_id));

DROP POLICY IF EXISTS attendance_update ON public.training_attendance;
CREATE POLICY attendance_update ON public.training_attendance
  FOR UPDATE TO authenticated
  USING (public.can_access_attendance_member(member_id))
  WITH CHECK (public.can_access_attendance_member(member_id));

DROP POLICY IF EXISTS attendance_delete ON public.training_attendance;
CREATE POLICY attendance_delete ON public.training_attendance
  FOR DELETE TO authenticated
  USING (public.is_admin() AND public.can_access_attendance_member(member_id));
