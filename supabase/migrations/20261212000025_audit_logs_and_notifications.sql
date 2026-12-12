-- Feature #4: Log Aktivitas Admin (Audit Trail — append-only, khusus Super Admin)
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_name text,
  actor_role text,
  category text NOT NULL CHECK (category IN ('ukt', 'akun', 'donasi', 'pengaturan')),
  action text NOT NULL,
  summary text NOT NULL,
  detail text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_created_idx ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_logs_cat_idx ON public.admin_audit_logs (category);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_read_super ON public.admin_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_super());

GRANT SELECT ON public.admin_audit_logs TO authenticated;

-- Helper trigger function for recording audit entries safely
CREATE OR REPLACE FUNCTION public.log_admin_audit(
  p_category text,
  p_action text,
  p_summary text,
  p_detail text DEFAULT NULL
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_name text;
  v_role text;
BEGIN
  IF v_uid IS NOT NULL THEN
    SELECT full_name, CASE WHEN is_super THEN 'Super Admin' ELSE COALESCE('Admin PAC ' || pac, role) END
    INTO v_name, v_role
    FROM public.profiles
    WHERE id = v_uid;
  END IF;
  INSERT INTO public.admin_audit_logs (actor_id, actor_name, actor_role, category, action, summary, detail)
  VALUES (v_uid, COALESCE(v_name, 'Sistem'), COALESCE(v_role, 'system'), p_category, p_action, p_summary, p_detail);
END;
$function$;

REVOKE ALL ON FUNCTION public.log_admin_audit(text, text, text, text) FROM PUBLIC, anon, authenticated;

-- Trigger 1: Audit UKT locked grade override by Admin
CREATE OR REPLACE FUNCTION public.trg_audit_ukt_override()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key text;
  v_old text;
  v_new text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  FOR v_key IN SELECT jsonb_object_keys(COALESCE(OLD.predikat, '{}'::jsonb)) LOOP
    v_old := OLD.predikat ->> v_key;
    v_new := NEW.predikat ->> v_key;
    IF v_old IS DISTINCT FROM v_new THEN
      PERFORM public.log_admin_audit(
        'ukt',
        'Koreksi Nilai UKT',
        format('Mengubah nilai terkunci Materi %s untuk %s (%s)', v_key, COALESCE(NEW.name, '-'), COALESCE(NEW.reg_number, '-')),
        format('Materi %s: "%s" -> "%s"', v_key, v_old, COALESCE(v_new, 'kosong'))
      );
    END IF;
  END LOOP;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.trg_audit_ukt_override() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER audit_ukt_override
  AFTER UPDATE OF predikat ON public.ukt_candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_audit_ukt_override();

-- Trigger 2: Audit Donation verification status change
CREATE OR REPLACE FUNCTION public.trg_audit_donation_status()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.log_admin_audit(
      'donasi',
      'Verifikasi Donasi',
      format('Mengubah status donasi %s (Rp %s)', COALESCE(NEW.ref_number, NEW.id::text), COALESCE(NEW.amount::text, '0')),
      format('status: "%s" -> "%s"', OLD.status, NEW.status)
    );
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.trg_audit_donation_status() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER audit_donation_status
  AFTER UPDATE OF status ON public.donations
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_audit_donation_status();

-- Feature #5: Notifikasi Siaran Pengurus (Realtime Web & APK)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 5 AND 1000),
  target_pac text,
  target_role text CHECK (target_role IS NULL OR target_role IN ('anggota', 'penguji', 'admin')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_created_idx ON public.notifications (created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notif_read ON public.notifications
  FOR SELECT TO authenticated
  USING (
    public.is_super()
    OR (
      (target_pac IS NULL OR target_pac = public.my_pac())
      AND (target_role IS NULL OR target_role = public.my_role() OR public.is_admin())
    )
  );

CREATE POLICY notif_insert_admin ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    AND (public.is_super() OR (public.my_pac() IS NOT NULL AND target_pac = public.my_pac()))
  );

CREATE POLICY notif_delete_super ON public.notifications
  FOR DELETE TO authenticated
  USING (public.is_super());

GRANT SELECT, INSERT, DELETE ON public.notifications TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
