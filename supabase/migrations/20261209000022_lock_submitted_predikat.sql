-- Lock submitted UKT predikat per materi: once a materi is graded,
-- only an Admin who can manage the event (Admin PAC of that event or Super Admin)
-- can modify or clear it. Examiners can still submit ungraded materi for the same candidate.

CREATE OR REPLACE FUNCTION public.set_predikat(
  p_id uuid,
  p_materi text,
  p_grade text,
  p_expected_grade text DEFAULT NULL::text,
  p_check_conflict boolean DEFAULT false
)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event_id uuid;
  v_cur_grade text;
  v_cur_examiner_name text;
BEGIN
  SELECT c.event_id, c.predikat ->> p_materi, c.examiner_name
  INTO v_event_id, v_cur_grade, v_cur_examiner_name
  FROM public.ukt_candidates c
  WHERE c.id = p_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'peserta tidak ditemukan atau tidak diizinkan';
  END IF;

  -- Sekali materi sudah dinilai, terkunci bagi Penguji; hanya Admin PAC (event-nya) / Super Admin yang boleh mengubah.
  IF v_cur_grade IS NOT NULL AND NOT public.can_manage_event(v_event_id) THEN
    RAISE EXCEPTION 'TERKUNCI_PREDIKAT:Materi % sudah dinilai "%" oleh %. Hanya Admin yang dapat mengubah nilai yang sudah disubmit.',
      p_materi, v_cur_grade, coalesce(v_cur_examiner_name, 'penguji lain');
  END IF;

  IF p_check_conflict
     AND v_cur_grade IS NOT NULL
     AND v_cur_grade IS DISTINCT FROM p_expected_grade
     AND v_cur_grade IS DISTINCT FROM p_grade THEN
    RAISE EXCEPTION 'KONFLIK_PREDIKAT:Materi % sudah dinilai "%" oleh %',
      p_materi, v_cur_grade, coalesce(v_cur_examiner_name, 'penguji lain');
  END IF;

  UPDATE public.ukt_candidates c SET
    predikat = CASE WHEN p_grade IS NULL THEN c.predikat - p_materi
                    ELSE c.predikat || jsonb_build_object(p_materi, p_grade) END,
    examiner_id = auth.uid(),
    examiner_name = (SELECT full_name FROM public.profiles WHERE id = auth.uid()),
    exam_date = coalesce(
      (SELECT e.exam_date FROM public.ukt_events e WHERE e.id = c.event_id),
      (now() AT TIME ZONE 'Asia/Jakarta')::date)
  WHERE c.id = p_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'peserta tidak ditemukan atau tidak diizinkan';
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public.set_predikat(uuid, text, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_predikat(uuid, text, text, text, boolean) TO authenticated, service_role;

-- Anti-bypass trigger: prevent non-admin examiners from overwriting or deleting
-- already-submitted predikat keys via direct PostgREST UPDATE on ukt_candidates.
CREATE OR REPLACE FUNCTION public.guard_locked_predikat()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_key text;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role') THEN
    RETURN NEW;
  END IF;
  IF public.can_manage_event(NEW.event_id) THEN
    RETURN NEW;
  END IF;
  FOR v_key IN SELECT jsonb_object_keys(COALESCE(OLD.predikat, '{}'::jsonb)) LOOP
    IF (NEW.predikat ->> v_key) IS DISTINCT FROM (OLD.predikat ->> v_key) THEN
      RAISE EXCEPTION 'TERKUNCI_PREDIKAT:Materi % sudah dikunci. Hanya Admin yang dapat mengubah nilai yang sudah disubmit.', v_key;
    END IF;
  END LOOP;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.guard_locked_predikat() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_locked_predikat ON public.ukt_candidates;
CREATE TRIGGER trg_guard_locked_predikat
  BEFORE UPDATE OF predikat ON public.ukt_candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_locked_predikat();
