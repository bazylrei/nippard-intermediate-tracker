import type { RepRange } from "@/lib/set-targets";

/** One set's rep range as typed in the editor. */
export interface SetRowDraft {
  min: string;
  max: string;
}

/** The range a brand-new slot's first set starts with. */
const NEW_SET: SetRowDraft = { min: "8", max: "12" };

export function toDrafts(ranges: RepRange[]): SetRowDraft[] {
  return ranges.map(([min, max]) => ({ min: String(min), max: String(max) }));
}

/** Adds a set at the end, copying the last one's range. */
export function addSetRow(rows: SetRowDraft[]): SetRowDraft[] {
  return [...rows, { ...(rows[rows.length - 1] ?? NEW_SET) }];
}

/** Removes set `index`; the last remaining set stays. */
export function removeSetRow(rows: SetRowDraft[], index: number): SetRowDraft[] {
  return rows.length <= 1 ? rows : rows.filter((_, i) => i !== index);
}

export function updateSetRow(rows: SetRowDraft[], index: number, field: keyof SetRowDraft, value: string): SetRowDraft[] {
  return rows.map((row, i) => (i === index ? { ...row, [field]: value } : row));
}

/** How many final sets use the last-set technique, kept within 1…number of sets. */
export function clampLastSets(lastSetCount: number, setCount: number): number {
  return Math.min(Math.max(lastSetCount, 1), setCount);
}

export type ParsedSetRows = { ok: true; ranges: RepRange[] } | { ok: false; error: string };

/** The typed rows as rep ranges, or what's wrong with the first bad one. */
export function parseSetRows(rows: SetRowDraft[]): ParsedSetRows {
  const ranges: RepRange[] = [];
  for (const [i, row] of rows.entries()) {
    const min = Number(row.min);
    const max = Number(row.max);
    if (!Number.isInteger(min) || !Number.isInteger(max) || row.min.trim() === "" || row.max.trim() === "" || min < 1) {
      return { ok: false, error: `Set ${i + 1}: enter whole numbers of reps, 1 or more.` };
    }
    if (max < min) return { ok: false, error: `Set ${i + 1}: the most reps can't be fewer than the least.` };
    ranges.push([min, max]);
  }
  return ranges.length > 0 ? { ok: true, ranges } : { ok: false, error: "Add at least one set." };
}
