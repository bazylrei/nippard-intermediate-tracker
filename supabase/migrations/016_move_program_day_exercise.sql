-- ─── 016: reorder a day's exercises ─────────────────────────────────────────
-- move_program_day_exercise(slot, to_index) puts one slot at a 0-based index
-- in its day and renumbers the day's slots 0…n-1 in one statement. Moving to
-- an index (not "up one") makes a retried call land in the same place, and
-- renumbering repairs positions that drifted (deletes leave gaps; an add after
-- a delete could repeat a position). Additive: nothing reads it until the
-- editor calls it.

CREATE OR REPLACE FUNCTION move_program_day_exercise(p_id uuid, p_to_index int)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  v_day uuid;
  v_count int;
  v_to int;
BEGIN
  SELECT program_day_id INTO v_day FROM public.program_day_exercises WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'slot % not found', p_id USING ERRCODE = '42501';
  END IF;

  SELECT count(*) INTO v_count FROM public.program_day_exercises WHERE program_day_id = v_day;
  v_to := greatest(0, least(p_to_index, v_count - 1));

  WITH others AS (
    SELECT id, row_number() OVER (ORDER BY position, id) - 1 AS rn
    FROM public.program_day_exercises
    WHERE program_day_id = v_day AND id <> p_id
  ), ordered AS (
    SELECT id, CASE WHEN rn >= v_to THEN rn + 1 ELSE rn END AS pos FROM others
    UNION ALL
    SELECT p_id, v_to
  )
  UPDATE public.program_day_exercises e SET position = o.pos
  FROM ordered o WHERE e.id = o.id;

  -- RLS hides nothing it can update for the owner; anyone else updates no rows.
  IF NOT FOUND THEN
    RAISE EXCEPTION 'slot % not editable', p_id USING ERRCODE = '42501';
  END IF;
END;
$$;

REVOKE EXECUTE ON FUNCTION move_program_day_exercise(uuid, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION move_program_day_exercise(uuid, int) TO authenticated;
