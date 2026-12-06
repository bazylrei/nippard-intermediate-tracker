import type { SlotChanges } from "./constants";
import { clampLastSets, parseSetRows, type SetRowDraft } from "./set-rows";

/** Everything the exercise sheet edits, as typed. */
export interface SlotDraft {
  exerciseId: string;
  rows: SetRowDraft[];
  lastSetCount: number;
  lastSetTarget: string;
  earlySetRpe: [number, number];
  lastSetRpe: [number, number];
  alternateIds: [string | null, string | null];
}

export type CheckedSlot = { ok: true; changes: SlotChanges } | { ok: false; error: string };

/** The draft as the changes to save, or what's wrong with it. */
export function checkSlot(draft: SlotDraft): CheckedSlot {
  const sets = parseSetRows(draft.rows);
  if (!sets.ok) return sets;
  const usesLastRpe = draft.lastSetTarget === "rpe";
  if (draft.earlySetRpe[0] > draft.earlySetRpe[1] || (usesLastRpe && draft.lastSetRpe[0] > draft.lastSetRpe[1])) {
    return { ok: false, error: "An RPE target's lowest can't be above its highest." };
  }
  const [first, second] = draft.alternateIds;
  if ((first && first === second) || first === draft.exerciseId || second === draft.exerciseId) {
    return { ok: false, error: "An alternate must be a different exercise from the main one and the other alternate." };
  }
  return {
    ok: true,
    changes: {
      exerciseId: draft.exerciseId,
      setRepRanges: sets.ranges,
      lastSetCount: clampLastSets(draft.lastSetCount, sets.ranges.length),
      lastSetTarget: draft.lastSetTarget,
      earlySetRpe: draft.earlySetRpe,
      lastSetRpe: usesLastRpe ? draft.lastSetRpe : null,
      alternateIds: draft.alternateIds,
    },
  };
}
