"use client";

import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import type { BuilderExercise, ExerciseRef } from "@/lib/types";
import type { ExerciseInfo, SlotChanges, SlotView } from "./constants";
import ExerciseChooser from "./ExerciseChooser";
import SetRowsEditor from "./SetRowsEditor";
import RpeRangeField from "./RpeRangeField";
import AlternatesField from "./AlternatesField";
import MoveSlotControls from "./MoveSlotControls";
import ConfirmDeleteButton from "./ConfirmDeleteButton";
import { clampLastSets, toDrafts } from "./set-rows";
import { checkSlot } from "./slot-form";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, ROW_BUTTON, SECTION_LABEL } from "./sheet-styles";

/**
 * An exercise's settings, inside the exercise sheet. `view` (owned by the sheet, which shows the
 * matching title and back arrow) switches between the form and a chooser for the exercise or an alternate.
 */
export default function SlotEditor({
  exercise, allExercises, index, count, view, onView, onSave, onRemove, onMove, onClose,
}: {
  exercise: BuilderExercise;
  allExercises: ExerciseInfo[];
  /** Its 0-based position in the day, and how many exercises the day has. */
  index: number;
  count: number;
  view: SlotView;
  onView: (view: SlotView) => void;
  onSave: (changes: SlotChanges) => Promise<void>;
  onRemove: () => Promise<void>;
  onMove: (toIndex: number) => Promise<void>;
  onClose: () => void;
}) {
  const [main, setMain] = useState<ExerciseRef>({ id: exercise.exerciseId, name: exercise.name });
  const [rows, setRows] = useState(() => toDrafts(exercise.setRepRanges));
  const [lastSetCount, setLastSetCount] = useState(() => clampLastSets(exercise.lastSetCount, exercise.setRepRanges.length));
  const [lastSetTarget, setLastSetTarget] = useState(exercise.lastSetTarget);
  const [earlySetRpe, setEarlySetRpe] = useState<[number, number]>([exercise.earlySetRpeMin, exercise.earlySetRpeMax]);
  const [lastSetRpe, setLastSetRpe] = useState<[number, number]>([exercise.lastSetRpeMin ?? 8, exercise.lastSetRpeMax ?? 9]);
  const [alternates, setAlternates] = useState(exercise.alternates);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refOf = (id: string): ExerciseRef => ({ id, name: allExercises.find((e) => e.id === id)?.name ?? id });

  async function handleSave() {
    const checked = checkSlot({
      exerciseId: main.id, rows, lastSetCount, lastSetTarget, earlySetRpe, lastSetRpe,
      alternateIds: [alternates[0]?.id ?? null, alternates[1]?.id ?? null],
    });
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);
    setSaving(true);
    await onSave(checked.changes);
    setSaving(false);
  }

  if (view === "exercise") {
    return <ExerciseChooser exercises={allExercises} selectedId={main.id} onPick={(id) => { setMain(refOf(id)); onView("form"); }} />;
  }

  if (view === "alternate-0" || view === "alternate-1") {
    const i = view === "alternate-0" ? 0 : 1;
    const other = alternates[1 - i]?.id;
    const setAlternate = (ref: ExerciseRef | null) => {
      setAlternates((current) => (i === 0 ? [ref, current[1]] : [current[0], ref]));
      onView("form");
    };
    return (
      <div className="flex flex-col flex-1 min-h-0 gap-3">
        {alternates[i] && (
          <button type="button" onClick={() => setAlternate(null)} className={`${BUTTON_SECONDARY} shrink-0`}>No alternate</button>
        )}
        <ExerciseChooser
          exercises={allExercises.filter((e) => e.id !== main.id && e.id !== other)}
          selectedId={alternates[i]?.id}
          onPick={(id) => setAlternate(refOf(id))}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span className={SECTION_LABEL}>Exercise</span>
        <button type="button" onClick={() => onView("exercise")} aria-label={`Change exercise, ${main.name}`} className={ROW_BUTTON}>
          <span className="flex-1 min-w-0 truncate">{main.name}</span>
          <ChevronRight size={16} className="text-subtle shrink-0" />
        </button>
      </div>

      <SetRowsEditor
        rows={rows}
        lastSetCount={lastSetCount}
        lastSetTarget={lastSetTarget}
        onRowsChange={(next) => { setRows(next); setError(null); }}
        onLastSetCountChange={setLastSetCount}
        onLastSetTargetChange={setLastSetTarget}
      />

      <RpeRangeField label="Working sets RPE" value={earlySetRpe} onChange={setEarlySetRpe} />
      {lastSetTarget === "rpe" && <RpeRangeField label="Last set RPE" value={lastSetRpe} onChange={setLastSetRpe} />}

      <AlternatesField alternates={alternates} onPick={(i) => onView(i === 0 ? "alternate-0" : "alternate-1")} />

      <MoveSlotControls index={index} count={count} onMove={onMove} />

      <ConfirmDeleteButton label="Remove from day" question={`Remove ${exercise.name} from this day?`} confirmLabel="Remove" onConfirm={onRemove} />

      {/* Save stays in reach at the bottom of the sheet while the form scrolls. */}
      {/* Sticky stops at the sheet body's bottom padding, so the bar reaches down over that padding
          (negative bottom + margin, matching padding) and nothing scrolls into view beneath it. */}
      <div className="sticky -mx-5 px-5 pt-3 bottom-[calc(-1*max(1.25rem,env(safe-area-inset-bottom)))] -mb-[max(1.25rem,env(safe-area-inset-bottom))] pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-surface border-t border-border space-y-2">
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onClose} className={BUTTON_SECONDARY}>Cancel</button>
          <button type="button" onClick={handleSave} disabled={saving} className={BUTTON_PRIMARY}>
            {saving ? "Saving…" : <><Check size={16} /> Save</>}
          </button>
        </div>
      </div>
    </div>
  );
}
