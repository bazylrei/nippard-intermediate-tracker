import { createClient } from "../supabase";
import type { TablesUpdate } from "../database.types";
import { slotSetColumns, type RepRange } from "../set-targets";
import { unwrap } from "./result";

/** What can change about a slot; anything left out stays as it is. */
export interface SlotUpdate {
  exerciseId?: string;
  /** Saved together with `lastSetCount`: each set's rep range. */
  sets?: { setRepRanges: RepRange[]; lastSetCount: number };
  earlySetRpe?: RepRange;
  /** The last set(s)' RPE target; null when the technique isn't an RPE target. */
  lastSetRpe?: RepRange | null;
  lastSetTarget?: string;
  /** Both alternates, either of which may be empty. */
  alternateIds?: [string | null, string | null];
}

/** The `program_day_exercises` columns for an update. */
export function slotUpdateColumns(fields: SlotUpdate): TablesUpdate<"program_day_exercises"> {
  const columns: TablesUpdate<"program_day_exercises"> = fields.sets
    ? slotSetColumns(fields.sets.setRepRanges, fields.sets.lastSetCount)
    : {};
  if (fields.exerciseId !== undefined) columns.exercise_id = fields.exerciseId;
  if (fields.earlySetRpe !== undefined) [columns.early_set_rpe_min, columns.early_set_rpe_max] = fields.earlySetRpe;
  if (fields.lastSetRpe !== undefined) [columns.last_set_rpe_min, columns.last_set_rpe_max] = fields.lastSetRpe ?? [null, null];
  if (fields.lastSetTarget !== undefined) columns.last_set_target = fields.lastSetTarget;
  if (fields.alternateIds !== undefined) [columns.alternate_1_exercise_id, columns.alternate_2_exercise_id] = fields.alternateIds;
  return columns;
}

export async function updateProgramDayExercise(pdeId: string, fields: SlotUpdate): Promise<void> {
  const sb = createClient();
  unwrap("updateProgramDayExercise", await sb.from("program_day_exercises").update(slotUpdateColumns(fields)).eq("id", pdeId));
}

/** Puts a slot at `toIndex` (0-based) in its day; the day's slots are renumbered in the same statement. */
export async function moveProgramDayExercise(pdeId: string, toIndex: number): Promise<void> {
  const sb = createClient();
  unwrap("moveProgramDayExercise", await sb.rpc("move_program_day_exercise", { p_id: pdeId, p_to_index: toIndex }));
}

export async function updateProgramDayType(pdId: string, dayType: string): Promise<void> {
  const sb = createClient();
  unwrap("updateProgramDayType", await sb.from("program_days").update({ day_type: dayType }).eq("id", pdId));
}
