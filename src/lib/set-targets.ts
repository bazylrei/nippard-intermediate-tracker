import type { Json } from "./database.types";

/** A rep target, [min, max]. */
export type RepRange = [number, number];

/** What a slot stores about its sets (`program_day_exercises` columns). */
export interface SlotSetColumns {
  set_targets: Json;
  rep_range_min: number;
  rep_range_max: number;
  early_set_count: number;
  last_set_count: number;
}

function isTarget(value: unknown): value is { min: number; max: number } {
  if (typeof value !== "object" || value === null) return false;
  const { min, max } = value as Record<string, unknown>;
  return Number.isInteger(min) && Number.isInteger(max) && (min as number) >= 1 && (max as number) >= (min as number);
}

/**
 * Each working set's rep range. `stored` is the slot's `set_targets`; it's used only when it is
 * well formed and has one entry per set (`count`). Otherwise every set gets the slot's `range`,
 * which is also how slots saved before per-set ranges existed read.
 */
export function setRepRangesFrom(stored: unknown, range: RepRange, count: number): RepRange[] {
  if (Array.isArray(stored) && stored.length === count && stored.every(isTarget)) {
    return stored.map(({ min, max }) => [min, max]);
  }
  return Array.from({ length: count }, () => [range[0], range[1]]);
}

/**
 * The columns to save for a slot's sets. The summary columns are kept in step with the per-set
 * ranges so anything reading only them still sees the right number of sets and range.
 */
export function slotSetColumns(ranges: RepRange[], lastSetCount: number): SlotSetColumns {
  if (ranges.length === 0) throw new Error("A slot needs at least one set");
  if (lastSetCount < 0 || lastSetCount > ranges.length) throw new Error(`lastSetCount ${lastSetCount} out of range`);
  return {
    set_targets: ranges.map(([min, max]) => ({ min, max })),
    rep_range_min: Math.min(...ranges.map(([min]) => min)),
    rep_range_max: Math.max(...ranges.map(([, max]) => max)),
    early_set_count: ranges.length - lastSetCount,
    last_set_count: lastSetCount,
  };
}

/** "8–12" when every set shares a range, otherwise each in order: "6–8, 8–10, 10–12". */
export function repRangesLabel(ranges: RepRange[]): string {
  const labels = ranges.map(([min, max]) => (min === max ? `${min}` : `${min}–${max}`));
  return new Set(labels).size === 1 ? labels[0] : labels.join(", ");
}

/** "3 sets · 8–12 reps", or with differing ranges "3 sets · 6–8, 8–10, 10–12 reps". */
export function setsSummary(ranges: RepRange[]): string {
  const sets = `${ranges.length} ${ranges.length === 1 ? "set" : "sets"}`;
  return ranges.length === 0 ? sets : `${sets} · ${repRangesLabel(ranges)} reps`;
}
