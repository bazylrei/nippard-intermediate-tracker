"use client";

import { Minus, Plus, X } from "lucide-react";
import { FAILURE_TECHNIQUES } from "./constants";
import { addSetRow, clampLastSets, removeSetRow, updateSetRow, type SetRowDraft } from "./set-rows";

const numberClass =
  "w-12 bg-elevated border border-border rounded-lg px-1 py-1.5 text-sm text-fg text-center focus:outline-none focus:border-primary";

/**
 * One row per working set with its own rep range, "Add set" copying the last one, and the
 * technique for the final set(s), which are tagged in the list.
 */
export default function SetRowsEditor({
  rows, lastSetCount, lastSetTarget, onRowsChange, onLastSetCountChange, onLastSetTargetChange,
}: {
  rows: SetRowDraft[];
  lastSetCount: number;
  lastSetTarget: string;
  onRowsChange: (rows: SetRowDraft[]) => void;
  onLastSetCountChange: (count: number) => void;
  onLastSetTargetChange: (target: string) => void;
}) {
  const techniqueLabel = FAILURE_TECHNIQUES.find((f) => f.value === lastSetTarget)?.label ?? lastSetTarget;
  const lastSets = clampLastSets(lastSetCount, rows.length);

  function changeRows(next: SetRowDraft[]) {
    onRowsChange(next);
    if (clampLastSets(lastSetCount, next.length) !== lastSetCount) onLastSetCountChange(clampLastSets(lastSetCount, next.length));
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <span className="text-xs text-subtle">Sets</span>
        <ol className="space-y-1.5">
          {rows.map((row, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-11 shrink-0 text-xs font-semibold text-muted">Set {i + 1}</span>
              <input
                type="number" inputMode="numeric" min={1}
                aria-label={`Set ${i + 1} least reps`}
                value={row.min}
                onChange={(e) => changeRows(updateSetRow(rows, i, "min", e.target.value))}
                className={numberClass}
              />
              <span className="text-subtle text-xs">–</span>
              <input
                type="number" inputMode="numeric" min={1}
                aria-label={`Set ${i + 1} most reps`}
                value={row.max}
                onChange={(e) => changeRows(updateSetRow(rows, i, "max", e.target.value))}
                className={numberClass}
              />
              <span className="text-xs text-subtle">reps</span>
              <span className="flex-1 min-w-0 truncate text-xs text-primary text-right">
                {i >= rows.length - lastSets ? techniqueLabel : ""}
              </span>
              <button
                type="button"
                onClick={() => changeRows(removeSetRow(rows, i))}
                disabled={rows.length <= 1}
                aria-label={`Remove set ${i + 1}`}
                className="p-1 text-subtle hover:text-danger transition-colors disabled:opacity-30 disabled:hover:text-subtle"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => changeRows(addSetRow(rows))}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-dashed border-border text-xs font-medium text-muted hover:text-primary hover:border-primary transition-colors"
        >
          <Plus size={13} /> Add set
        </button>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3 items-end">
        <label className="block space-y-1">
          <span className="text-xs text-subtle">Last set technique</span>
          <select
            value={lastSetTarget}
            onChange={(e) => onLastSetTargetChange(e.target.value)}
            className="w-full bg-elevated border border-border rounded-xl px-3 py-2 text-sm text-fg focus:outline-none focus:border-primary"
          >
            {FAILURE_TECHNIQUES.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
        </label>
        <div className="space-y-1">
          <span className="block text-xs text-subtle">On the last</span>
          <div className="flex items-center gap-1 bg-elevated border border-border rounded-xl px-1 py-1">
            <button
              type="button"
              aria-label="Fewer sets with the technique"
              onClick={() => onLastSetCountChange(clampLastSets(lastSets - 1, rows.length))}
              disabled={lastSets <= 1}
              className="p-1 text-muted hover:text-fg disabled:opacity-30"
            >
              <Minus size={14} />
            </button>
            <span className="w-14 text-center text-sm text-fg" aria-live="polite">
              {lastSets} {lastSets === 1 ? "set" : "sets"}
            </span>
            <button
              type="button"
              aria-label="More sets with the technique"
              onClick={() => onLastSetCountChange(clampLastSets(lastSets + 1, rows.length))}
              disabled={lastSets >= rows.length}
              className="p-1 text-muted hover:text-fg disabled:opacity-30"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
