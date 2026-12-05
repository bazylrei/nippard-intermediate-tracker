-- ─── 015: each working set of a slot can have its own rep range ─────────────
-- program_day_exercises.set_targets: one {"min": n, "max": n} per working set,
-- in order. Null means every set uses rep_range_min–rep_range_max, as before.
-- When set, the app writes the summary columns with it in the same update
-- (rep_range_min/max = the lowest and highest of the sets, early_set_count =
-- sets − last_set_count), so a build that doesn't read set_targets still shows
-- the right number of sets and an honest range. Additive: nothing to drop later.

ALTER TABLE public.program_day_exercises
  ADD COLUMN IF NOT EXISTS set_targets jsonb
  CONSTRAINT program_day_exercises_set_targets_array
    CHECK (set_targets IS NULL OR (jsonb_typeof(set_targets) = 'array' AND jsonb_array_length(set_targets) > 0));

-- Duplicating a week copies each slot whole: its per-set ranges, and its
-- alternates (which the previous version left behind).
CREATE OR REPLACE FUNCTION duplicate_program_week(
  p_program_id uuid, p_source_week int, p_target_week int, p_new_total_weeks int
)
RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.program_days
                 WHERE program_id = p_program_id AND week = p_source_week) THEN
    RETURN;
  END IF;

  UPDATE public.programs SET total_weeks = p_new_total_weeks WHERE id = p_program_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'program % not found or not editable', p_program_id USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.program_days (program_id, week, day_index, day_type)
  SELECT program_id, p_target_week, day_index, day_type
  FROM public.program_days
  WHERE program_id = p_program_id AND week = p_source_week;

  INSERT INTO public.program_day_exercises (
    program_day_id, exercise_id, alternate_1_exercise_id, alternate_2_exercise_id, position,
    rep_range_min, rep_range_max, set_targets,
    early_set_count, last_set_count, early_set_rpe_min, early_set_rpe_max,
    last_set_rpe_min, last_set_rpe_max, last_set_target
  )
  SELECT nd.id, e.exercise_id, e.alternate_1_exercise_id, e.alternate_2_exercise_id, e.position,
         e.rep_range_min, e.rep_range_max, e.set_targets,
         e.early_set_count, e.last_set_count, e.early_set_rpe_min, e.early_set_rpe_max,
         e.last_set_rpe_min, e.last_set_rpe_max, e.last_set_target
  FROM public.program_days sd
  JOIN public.program_days nd
    ON nd.program_id = sd.program_id AND nd.day_index = sd.day_index AND nd.week = p_target_week
  JOIN public.program_day_exercises e ON e.program_day_id = sd.id
  WHERE sd.program_id = p_program_id AND sd.week = p_source_week;
END;
$$;
