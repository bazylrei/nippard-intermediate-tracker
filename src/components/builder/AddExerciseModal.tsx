"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { ExerciseInfo } from "./constants";
import ExerciseChooser from "./ExerciseChooser";

export default function AddExerciseModal({
  allExercises,
  onAdd,
  onClose,
}: {
  allExercises: ExerciseInfo[];
  onAdd: (exerciseId: string) => Promise<void>;
  onClose: () => void;
}) {
  const [adding, setAdding] = useState(false);

  async function handlePick(exerciseId: string) {
    setAdding(true);
    await onAdd(exerciseId);
    setAdding(false);
  }

  return (
    <div
      className="overlay-backdrop fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* dvh, not vh: a phone's visible height, so the top of the card never sits off-screen. */}
      <div className="overlay-card bg-surface border border-border rounded-2xl w-full max-w-sm p-5 space-y-3 h-[min(75dvh,40rem)] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <h2 className="font-semibold text-fg text-sm">Add Exercise</h2>
          <button onClick={onClose} aria-label="Close" className="text-subtle hover:text-fg"><X size={18} /></button>
        </div>
        <ExerciseChooser exercises={allExercises} disabled={adding} onPick={handlePick} />
      </div>
    </div>
  );
}
