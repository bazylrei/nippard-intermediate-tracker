"use client";

import { useState } from "react";
import type { BuilderExercise } from "@/lib/types";
import type { ExerciseInfo, SlotChanges, SlotView } from "./constants";
import EditorSheet from "./EditorSheet";
import ExerciseChooser from "./ExerciseChooser";
import SlotEditor from "./SlotEditor";

/** What the sheet is for: adding an exercise to a day, or editing one (at `index` of the day's `count`). */
export type SlotTarget =
  | { kind: "add"; pdId: string }
  | { kind: "edit"; exercise: BuilderExercise; index: number; count: number };

const TITLES: Record<Exclude<SlotView, "form">, string> = {
  exercise: "Change exercise",
  "alternate-0": "Alternate 1",
  "alternate-1": "Alternate 2",
};

/**
 * One sheet for an exercise in a day. Adding picks the exercise and then shows its settings in the
 * same sheet (the caller swaps `target` to the new slot), so nothing closes and reopens in between.
 */
export default function SlotSheet({
  target, allExercises, onAdd, onSave, onRemove, onMove, onClose,
}: {
  target: SlotTarget;
  allExercises: ExerciseInfo[];
  onAdd: (pdId: string, exerciseId: string) => Promise<void>;
  onSave: (pdeId: string, changes: SlotChanges) => Promise<void>;
  onRemove: (pdeId: string) => Promise<void>;
  onMove: (pdeId: string, toIndex: number) => Promise<void>;
  onClose: () => void;
}) {
  const [view, setView] = useState<SlotView>("form");
  const [adding, setAdding] = useState(false);

  if (target.kind === "add") {
    return (
      <EditorSheet title="Add exercise" onClose={onClose} tall>
        <ExerciseChooser
          exercises={allExercises}
          disabled={adding}
          onPick={async (exerciseId) => {
            setAdding(true);
            await onAdd(target.pdId, exerciseId);
            setAdding(false);
          }}
        />
      </EditorSheet>
    );
  }

  const { exercise } = target;
  return (
    <EditorSheet
      title={view === "form" ? exercise.name : TITLES[view]}
      onClose={onClose}
      onBack={view === "form" ? undefined : () => setView("form")}
      tall={view !== "form"}
    >
      <SlotEditor
        key={exercise.pdeId}
        exercise={exercise}
        allExercises={allExercises}
        index={target.index}
        count={target.count}
        view={view}
        onView={setView}
        onSave={(changes) => onSave(exercise.pdeId, changes)}
        onRemove={() => onRemove(exercise.pdeId)}
        onMove={(toIndex) => onMove(exercise.pdeId, toIndex)}
        onClose={onClose}
      />
    </EditorSheet>
  );
}
