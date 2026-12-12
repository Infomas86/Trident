-- Daftar siswa per Tempat Latihan (tidak wajib punya akun login) + auto-sync active_students di training_grounds
CREATE TABLE IF NOT EXISTS public.training_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ground_id uuid NOT NULL REFERENCES public.training_grounds(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  belt text NOT NULL DEFAULT 'Sabuk Hijau Strip Putih',
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS training_students_ground_idx ON public.training_students (ground_id, name);

ALTER TABLE public.training_students ENABLE ROW LEVEL SECURITY;

CREATE POLICY ts_read ON public.training_students
  FOR SELECT TO authenticated
  USING (public.ground_matches_my_pac(ground_id));

CREATE POLICY ts_insert ON public.training_students
  FOR INSERT TO authenticated
  WITH CHECK (public.ground_matches_my_pac(ground_id));

CREATE POLICY ts_update ON public.training_students
  FOR UPDATE TO authenticated
  USING (public.ground_matches_my_pac(ground_id))
  WITH CHECK (public.ground_matches_my_pac(ground_id));

CREATE POLICY ts_delete ON public.training_students
  FOR DELETE TO authenticated
  USING (public.ground_matches_my_pac(ground_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_students TO authenticated;

-- Auto-sync training_grounds.active_students whenever a student is added or deleted
CREATE OR REPLACE FUNCTION public.trg_sync_ground_student_count()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ground_id uuid := COALESCE(NEW.ground_id, OLD.ground_id);
BEGIN
  UPDATE public.training_grounds
  SET active_students = (SELECT count(*)::integer FROM public.training_students WHERE ground_id = v_ground_id)
  WHERE id = v_ground_id;
  RETURN COALESCE(NEW, OLD);
END;
$function$;

REVOKE ALL ON FUNCTION public.trg_sync_ground_student_count() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER sync_ground_student_count
  AFTER INSERT OR DELETE ON public.training_students
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_sync_ground_student_count();

-- Absensi per siswa di Tempat Latihan (anti-dobel per ground_id + session_date + student_id)
CREATE TABLE IF NOT EXISTS public.training_student_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ground_id uuid NOT NULL REFERENCES public.training_grounds(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  student_id uuid NOT NULL REFERENCES public.training_students(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpa')),
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ground_id, session_date, student_id)
);

CREATE INDEX IF NOT EXISTS tsa_ground_date_idx ON public.training_student_attendance (ground_id, session_date DESC);

ALTER TABLE public.training_student_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY tsa_read ON public.training_student_attendance
  FOR SELECT TO authenticated
  USING (public.ground_matches_my_pac(ground_id));

CREATE POLICY tsa_insert ON public.training_student_attendance
  FOR INSERT TO authenticated
  WITH CHECK (public.ground_matches_my_pac(ground_id));

CREATE POLICY tsa_update ON public.training_student_attendance
  FOR UPDATE TO authenticated
  USING (public.ground_matches_my_pac(ground_id))
  WITH CHECK (public.ground_matches_my_pac(ground_id));

CREATE POLICY tsa_delete ON public.training_student_attendance
  FOR DELETE TO authenticated
  USING (public.ground_matches_my_pac(ground_id));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_student_attendance TO authenticated;
