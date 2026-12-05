"use client";

import { useState } from "react";
import { ChevronRight, X } from "lucide-react";
import type { SetLog } from "@/lib/types";
import type { WeightUnit } from "@/lib/units";
import type { ExerciseOption } from "@/hooks/useExerciseCatalog";
import ExercisePicker from "./ExercisePicker";
import SetRow from "./SetRow";

interface Props {
  exerciseId: string;
  name: string;
  sets: SetLog[];
  editing: boolean;
  unit: WeightUnit;
  options: ExerciseOption[];
  onSwap: (toExerciseId: string) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
  onSaveSet: (setId: string, weight: number, reps: number, rpe: number | null) => Promise<boolean>;
  onDeleteSet: (setId: string) => Promise<boolean>;
}

type Mode = "view" | "swap" | "confirm-remove";

export default function ExerciseSetsBlock({
  exerciseId, name, sets, editing, unit, options, onSwap, onRemove, onSaveSet, onDeleteSet,
}: Props) {
  const [mode, setMode] = useState<Mode>("view");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) setMode("view");
  }

  return (
    <section className="glass gloss rounded-2xl p-4" aria-label={name}>
      {editing && mode !== "view" ? (
        <div className="mb-2 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">Replace <span className="text-fg">{name}</span> with…</p>
            <button onClick={() => setMode("view")} aria-label="Cancel" className="text-muted hover:text-fg cursor-pointer"><X size={14} /></button>
          </div>
          <ExercisePicker options={options} selectedId={exerciseId} onPick={(e) => void run(() => onSwap(e.id))} />
          {mode === "confirm-remove" ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2">
              <span className="text-xs text-danger">Remove {name} and its sets?</span>
              <div className="flex items-center gap-3 shrink-0">
                <button onClick={() => void run(onRemove)} disabled={busy} className="text-xs font-display font-semibold text-danger hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer">
                  {busy ? "…" : "Remove"}
                </button>
                <button onClick={() => setMode("swap")} className="text-xs text-muted hover:text-fg cursor-pointer">Keep</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setMode("confirm-remove")} className="text-xs text-danger hover:opacity-80 cursor-pointer">
              Remove from this workout
            </button>
          )}
        </div>
      ) : editing ? (
        <button
          onClick={() => setMode("swap")}
          aria-label={`Change ${name}`}
          className="w-full flex items-center justify-between mb-2 -mx-1 px-1 rounded-lg text-left hover:bg-elevated transition-colors cursor-pointer"
        >
          <span className="text-xs font-display font-semibold text-muted uppercase tracking-wider">{name}</span>
          <ChevronRight size={14} className="text-subtle shrink-0" />
        </button>
      ) : (
        <h3 className="text-xs font-display font-semibold text-muted uppercase tracking-wider mb-2">{name}</h3>
      )}

      <div className="space-y-1">
        {sets.map((set, i) => (
          <SetRow
            key={set.id}
            set={set}
            number={i + 1}
            editing={editing}
            unit={unit}
            onSave={(weight, reps) => onSaveSet(set.id, weight, reps, set.rpe)}
            onDelete={() => onDeleteSet(set.id)}
          />
        ))}
      </div>
    </section>
  );
}
