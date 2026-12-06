"use client";

import { Minus, Plus, X } from "lucide-react";
import { FAILURE_TECHNIQUES } from "./constants";
import { addSetRow, clampLastSets, removeSetRow, updateSetRow, type SetRowDraft } from "./set-rows";
import { FIELD, SECTION_LABEL } from "./sheet-styles";

// 16px text on phones: smaller text makes iOS zoom the page when the field is tapped.
const numberClass =
  "w-14 min-h-11 bg-elevated border border-border rounded-xl px-1 text-base md:text-sm text-fg text-center focus:outline-none focus:border-primary";
const iconButton = "w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-muted hover:text-fg hover:bg-elevated disabled:opacity-30 disabled:hover:bg-transparent";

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
      <div className="space-y-2">
        <span className={SECTION_LABEL}>Sets</span>
        <ol className="space-y-2">
          {rows.map((row, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-sm font-semibold text-muted">Set {i + 1}</span>
              <input
                type="number" inputMode="numeric" min={1}
                aria-label={`Set ${i + 1} least reps`}
                value={row.min}
                onChange={(e) => changeRows(updateSetRow(rows, i, "min", e.target.value))}
                className={numberClass}
              />
              <span className="text-subtle">–</span>
              <input
                type="number" inputMode="numeric" min={1}
                aria-label={`Set ${i + 1} most reps`}
                value={row.max}
                onChange={(e) => changeRows(updateSetRow(rows, i, "max", e.target.value))}
                className={numberClass}
              />
              <span className="flex-1 min-w-0 truncate text-xs text-primary text-right">
                {i >= rows.length - lastSets ? techniqueLabel : ""}
              </span>
              <button
                type="button"
                onClick={() => changeRows(removeSetRow(rows, i))}
                disabled={rows.length <= 1}
                aria-label={`Remove set ${i + 1}`}
                className={`${iconButton} hover:text-danger`}
              >
                <X size={16} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => changeRows(addSetRow(rows))}
          className="w-full min-h-11 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-sm font-medium text-muted hover:text-primary hover:border-primary transition-colors"
        >
          <Plus size={15} /> Add set
        </button>
      </div>

      <label className="block space-y-2">
        <span className={SECTION_LABEL}>Last set technique</span>
        <select value={lastSetTarget} onChange={(e) => onLastSetTargetChange(e.target.value)} className={FIELD}>
          {FAILURE_TECHNIQUES.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
      </label>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-muted">Applies to the last</span>
        <div className="flex items-center gap-1 bg-elevated border border-border rounded-xl">
          <button
            type="button"
            aria-label="Fewer sets with the technique"
            onClick={() => onLastSetCountChange(clampLastSets(lastSets - 1, rows.length))}
            disabled={lastSets <= 1}
            className={iconButton}
          >
            <Minus size={16} />
          </button>
          <span className="w-16 text-center text-sm text-fg" aria-live="polite">
            {lastSets} {lastSets === 1 ? "set" : "sets"}
          </span>
          <button
            type="button"
            aria-label="More sets with the technique"
            onClick={() => onLastSetCountChange(clampLastSets(lastSets + 1, rows.length))}
            disabled={lastSets >= rows.length}
            className={iconButton}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
