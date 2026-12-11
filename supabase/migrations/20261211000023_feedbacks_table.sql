-- Kotak Saran & Kritik (public/member submit, admin-only inbox, super-admin delete)
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name text,
  sender_contact text,
  is_anonymous boolean NOT NULL DEFAULT false,
  category text NOT NULL DEFAULT 'saran' CHECK (category IN ('saran', 'kritik', 'apresiasi', 'lainnya')),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 5 AND 2000),
  status text NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'dibaca', 'selesai')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS feedbacks_created_at_idx ON public.feedbacks (created_at DESC);
CREATE INDEX IF NOT EXISTS feedbacks_status_idx ON public.feedbacks (status);

ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS feedbacks_insert_all ON public.feedbacks;
CREATE POLICY feedbacks_insert_all ON public.feedbacks
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'baru'
    AND admin_note IS NULL
    AND (
      (auth.uid() IS NULL AND user_id IS NULL)
      OR (auth.uid() IS NOT NULL AND (user_id IS NULL OR user_id = auth.uid()))
    )
  );

DROP POLICY IF EXISTS feedbacks_read_admin_or_own ON public.feedbacks;
CREATE POLICY feedbacks_read_admin_or_own ON public.feedbacks
  FOR SELECT TO authenticated
  USING (public.is_admin() OR user_id = auth.uid());

DROP POLICY IF EXISTS feedbacks_update_admin ON public.feedbacks;
CREATE POLICY feedbacks_update_admin ON public.feedbacks
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS feedbacks_delete_super ON public.feedbacks;
CREATE POLICY feedbacks_delete_super ON public.feedbacks
  FOR DELETE TO authenticated
  USING (public.is_super());

GRANT INSERT ON public.feedbacks TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.feedbacks TO authenticated;
