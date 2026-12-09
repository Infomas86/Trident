-- Remove the "Admin Pusat" (non-super admin without PAC) tier.
-- Only two admin tiers remain:
--   1. Super Admin (role = 'admin', is_super = true, global access)
--   2. Admin PAC   (role = 'admin', is_super = false, pac IS NOT NULL, scoped to own PAC)

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_admin_pac_required;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_admin_pac_required
  CHECK (NOT (role = 'admin' AND NOT is_super AND (pac IS NULL OR btrim(pac) = '')));

CREATE OR REPLACE FUNCTION public.can_manage_event(eid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.is_admin() and exists (
    select 1 from public.ukt_events e
    where e.id = eid
      and (public.is_super() or (public.my_pac() is not null and e.pac = public.my_pac()))
  )
$function$;

-- profiles: admin_update
DROP POLICY IF EXISTS admin_update ON public.profiles;
CREATE POLICY admin_update ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())))
  WITH CHECK (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

-- registration_codes
DROP POLICY IF EXISTS regcode_read ON public.registration_codes;
CREATE POLICY regcode_read ON public.registration_codes
  FOR SELECT TO authenticated
  USING (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

DROP POLICY IF EXISTS regcode_insert ON public.registration_codes;
CREATE POLICY regcode_insert ON public.registration_codes
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

DROP POLICY IF EXISTS regcode_update ON public.registration_codes;
CREATE POLICY regcode_update ON public.registration_codes
  FOR UPDATE TO authenticated
  USING (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())))
  WITH CHECK (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

DROP POLICY IF EXISTS regcode_delete ON public.registration_codes;
CREATE POLICY regcode_delete ON public.registration_codes
  FOR DELETE TO authenticated
  USING (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

-- ukt_events
DROP POLICY IF EXISTS event_read ON public.ukt_events;
CREATE POLICY event_read ON public.ukt_events
  FOR SELECT TO authenticated
  USING (
    (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())))
    OR EXISTS (SELECT 1 FROM public.ukt_examiners x WHERE x.event_id = ukt_events.id AND x.user_id = auth.uid())
  );

DROP POLICY IF EXISTS event_insert ON public.ukt_events;
CREATE POLICY event_insert ON public.ukt_events
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac())));

DROP POLICY IF EXISTS event_update ON public.ukt_events;
CREATE POLICY event_update ON public.ukt_events
  FOR UPDATE TO authenticated
  USING (public.can_manage_event(id))
  WITH CHECK (public.is_super() OR (public.my_pac() IS NOT NULL AND pac = public.my_pac()));
