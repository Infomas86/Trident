-- Feature #2: Absensi Latihan Rutin (Rekap Per Bulan, anti-dobel per tempat + tanggal + peserta)
CREATE TABLE IF NOT EXISTS public.training_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ground_id uuid NOT NULL REFERENCES public.training_grounds(id) ON DELETE CASCADE,
  session_date date NOT NULL,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('hadir', 'izin', 'sakit', 'alpa')),
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ground_id, session_date, member_id)
);

CREATE INDEX IF NOT EXISTS training_attendance_ground_date_idx ON public.training_attendance (ground_id, session_date DESC);
CREATE INDEX IF NOT EXISTS training_attendance_member_date_idx ON public.training_attendance (member_id, session_date DESC);

ALTER TABLE public.training_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY attendance_read ON public.training_attendance
  FOR SELECT TO authenticated
  USING (public.is_staff() OR member_id = auth.uid());

CREATE POLICY attendance_insert ON public.training_attendance
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

CREATE POLICY attendance_update ON public.training_attendance
  FOR UPDATE TO authenticated
  USING (public.is_staff())
  WITH CHECK (public.is_staff());

CREATE POLICY attendance_delete ON public.training_attendance
  FOR DELETE TO authenticated
  USING (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_attendance TO authenticated;
