"use client";

import { useState } from "react";
import { Check, ChevronRight, X } from "lucide-react";
import type { SetLog } from "@/lib/types";
import { kgToDisplay, displayToKg, type WeightUnit } from "@/lib/units";

interface Props {
  set: SetLog;
  /** 1-based position shown in the badge. */
  number: number;
  editing: boolean;
  unit: WeightUnit;
  /** Weight in kg. */
  onSave: (weightKg: number, reps: number) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

type Mode = "view" | "edit" | "confirm-delete";

const inputClass = "bg-surface border border-border rounded-lg px-2 py-1 text-fg text-sm text-center focus:outline-none focus:border-primary";

export default function SetRow({ set, number, editing, unit, onSave, onDelete }: Props) {
  const [mode, setMode] = useState<Mode>("view");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const [busy, setBusy] = useState(false);
  const label = `${kgToDisplay(set.weight, unit)}${unit} × ${set.reps} reps`;

  async function run(action: () => Promise<boolean>) {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) setMode("view");
  }

  function save() {
    const w = parseFloat(weight);
    const r = parseInt(reps, 10);
    if (isNaN(w) || isNaN(r) || w < 0 || r <= 0) return;
    void run(() => onSave(displayToKg(w, unit), r));
  }

  const summary = (
    <div className="flex items-center gap-2">
      <span className="text-xs px-1.5 py-0.5 rounded-md font-display font-semibold bg-elevated text-muted">{number}</span>
      <span className="text-sm text-fg font-medium">{label}</span>
      {set.rpe != null && <span className="text-xs text-subtle">@ RPE {set.rpe}</span>}
    </div>
  );

  if (editing && mode !== "view") return (
    <div className="bg-elevated border border-border rounded-xl px-3 py-2 space-y-2">
      <div className="flex items-center gap-2">
        <input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} step="any" min="0" aria-label={`Weight (${unit})`} className={`w-20 ${inputClass}`} />
        <span className="text-muted text-xs">{unit} ×</span>
        <input type="number" value={reps} onChange={(e) => setReps(e.target.value)} min="1" aria-label="Reps" className={`w-16 ${inputClass}`} />
        <span className="text-muted text-xs flex-1">reps</span>
        <button onClick={save} disabled={busy} aria-label="Save set" className="text-accent hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer"><Check size={16} /></button>
        <button onClick={() => setMode("view")} aria-label="Cancel" className="text-muted hover:text-fg transition-colors cursor-pointer"><X size={16} /></button>
      </div>
      {mode === "confirm-delete" ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-danger">Delete this set?</span>
          <div className="flex items-center gap-3">
            <button onClick={() => void run(onDelete)} disabled={busy} className="text-xs font-display font-semibold text-danger hover:opacity-80 transition-opacity disabled:opacity-50 cursor-pointer">
              {busy ? "…" : "Delete"}
            </button>
            <button onClick={() => setMode("edit")} className="text-xs text-muted hover:text-fg cursor-pointer">Keep</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setMode("confirm-delete")} className="text-xs text-danger hover:opacity-80 cursor-pointer">
          Delete set
        </button>
      )}
    </div>
  );

  if (editing) return (
    <button
      onClick={() => { setWeight(String(kgToDisplay(set.weight, unit))); setReps(String(set.reps)); setMode("edit"); }}
      aria-label={`Edit set ${number}`}
      className="w-full flex items-center justify-between px-1 py-1 rounded-lg text-left hover:bg-elevated transition-colors cursor-pointer"
    >
      {summary}
      <ChevronRight size={14} className="text-subtle shrink-0" />
    </button>
  );

  return <div className="flex items-center justify-between px-1 py-1">{summary}</div>;
}
