"use client";

import { useState } from "react";
import { X, ChevronDown, Check } from "lucide-react";
import type { BuilderExercise } from "@/lib/types";
import type { ExerciseInfo, SlotChanges } from "./constants";
import ExerciseChooser from "./ExerciseChooser";
import SetRowsEditor from "./SetRowsEditor";
import RemoveSlotButton from "./RemoveSlotButton";
import { clampLastSets, parseSetRows, toDrafts } from "./set-rows";

export default function ExerciseEditModal({
  exercise,
  allExercises,
  onSave,
  onRemove,
  onClose,
}: {
  exercise: BuilderExercise;
  allExercises: ExerciseInfo[];
  onSave: (changes: SlotChanges) => Promise<void>;
  /** Removes the slot from its day. */
  onRemove: () => Promise<void>;
  onClose: () => void;
}) {
  const [exerciseId, setExerciseId] = useState(exercise.exerciseId);
  const [showPicker, setShowPicker] = useState(false);
  const [rows, setRows] = useState(() => toDrafts(exercise.setRepRanges));
  const [lastSetCount, setLastSetCount] = useState(() => clampLastSets(exercise.lastSetCount, exercise.setRepRanges.length));
  const [lastSetTarget, setLastSetTarget] = useState(exercise.lastSetTarget);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedName = allExercises.find((e) => e.id === exerciseId)?.name ?? exercise.name;

  async function handleSave() {
    const parsed = parseSetRows(rows);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setSaving(true);
    await onSave({ exerciseId, setRepRanges: parsed.ranges, lastSetCount: clampLastSets(lastSetCount, parsed.ranges.length), lastSetTarget });
    setSaving(false);
  }

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className={`overlay-card bg-surface border border-border rounded-2xl w-full max-w-sm p-5 space-y-4 max-h-[90dvh] flex flex-col ${showPicker ? "h-[min(85dvh,44rem)]" : ""}`}>
        <div className="flex items-center justify-between shrink-0">
          <h2 className="font-semibold text-fg text-sm">Edit Exercise Slot</h2>
          <button onClick={onClose} aria-label="Close" className="text-subtle hover:text-fg"><X size={18} /></button>
        </div>

        {/* Exercise picker toggle */}
        <div className="shrink-0 space-y-1.5">
          <span className="text-xs text-subtle">Exercise</span>
          <button
            onClick={() => setShowPicker((v) => !v)}
            className="w-full flex items-center justify-between bg-elevated border border-border rounded-xl px-3 py-2.5 text-sm text-fg hover:border-primary transition-colors"
          >
            <span className="truncate">{selectedName}</span>
            <ChevronDown size={14} className={`text-subtle transition-transform shrink-0 ml-2 ${showPicker ? "rotate-180" : ""}`} />
          </button>
        </div>

        {showPicker ? (
          <ExerciseChooser
            exercises={allExercises}
            selectedId={exerciseId}
            onPick={(id) => { setExerciseId(id); setShowPicker(false); }}
          />
        ) : (
          <div className="space-y-4 flex-1 overflow-y-auto overscroll-contain -mx-1 px-1">
            <SetRowsEditor
              rows={rows}
              lastSetCount={lastSetCount}
              lastSetTarget={lastSetTarget}
              onRowsChange={(next) => { setRows(next); setError(null); }}
              onLastSetCountChange={setLastSetCount}
              onLastSetTargetChange={setLastSetTarget}
            />

            {error && <p role="alert" className="text-xs text-danger">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                onClick={onClose}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-elevated text-muted hover:bg-border transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-primary text-primary-fg hover:opacity-90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? "Saving…" : <><Check size={15} /> Save</>}
              </button>
            </div>

            <div className="border-t border-border pt-2">
              <RemoveSlotButton name={exercise.name} onRemove={onRemove} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
