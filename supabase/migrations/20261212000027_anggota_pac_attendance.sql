-- Allow authenticated members (anggota, penguji, admin) to record & view attendance
-- strictly within their own PAC, while keeping Super Admin global and profiles RLS intact.

CREATE OR REPLACE FUNCTION public.can_access_attendance_member(target_member_id uuid)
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
        SELECT 1 FROM public.profiles p
        WHERE p.id = target_member_id
          AND p.pac = public.my_pac()
      )
    )
$function$;

REVOKE ALL ON FUNCTION public.can_access_attendance_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_attendance_member(uuid) TO authenticated, service_role;

-- Safe RPC returning minimal member info strictly for caller's own PAC (or all PACs for Super Admin)
CREATE OR REPLACE FUNCTION public.list_pac_attendance_members()
 RETURNS TABLE (
   id uuid,
   full_name text,
   belt text,
   reg_number text,
   pac text,
   role text
 )
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.id, p.full_name, p.belt, p.reg_number, p.pac, p.role
  FROM public.profiles p
  WHERE public.is_super()
     OR (public.my_pac() IS NOT NULL AND p.pac = public.my_pac())
  ORDER BY p.full_name ASC
  LIMIT 500;
$function$;

REVOKE ALL ON FUNCTION public.list_pac_attendance_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_pac_attendance_members() TO authenticated, service_role;
