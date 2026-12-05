import { describe, it, expect } from "vitest";
import { repRangesLabel, setRepRangesFrom, setsSummary, slotSetColumns } from "@/lib/set-targets";
import { repRangeForSet } from "@/lib/workout-helpers";
import type { Exercise } from "@/lib/types";

describe("setRepRangesFrom", () => {
  it("repeats the slot's range for each set when nothing is stored", () => {
    expect(setRepRangesFrom(null, [8, 12], 2)).toEqual([[8, 12], [8, 12]]);
  });

  it("reads one range per set", () => {
    expect(setRepRangesFrom([{ min: 6, max: 8 }, { min: 10, max: 12 }], [6, 12], 2)).toEqual([[6, 8], [10, 12]]);
  });

  it.each([
    ["the wrong number of sets", [{ min: 6, max: 8 }]],
    ["a max below its min", [{ min: 8, max: 6 }, { min: 8, max: 10 }]],
    ["zero reps", [{ min: 0, max: 6 }, { min: 8, max: 10 }]],
    ["not a list", { min: 6, max: 8 }],
    ["non-numbers", [{ min: "6", max: 8 }, { min: 8, max: 10 }]],
  ])("falls back to the slot's range on %s", (_, stored) => {
    expect(setRepRangesFrom(stored, [8, 12], 2)).toEqual([[8, 12], [8, 12]]);
  });
});

describe("slotSetColumns", () => {
  it("stores each set and keeps the summary columns in step", () => {
    expect(slotSetColumns([[6, 8], [8, 10], [10, 12]], 1)).toEqual({
      set_targets: [{ min: 6, max: 8 }, { min: 8, max: 10 }, { min: 10, max: 12 }],
      rep_range_min: 6, rep_range_max: 12, early_set_count: 2, last_set_count: 1,
    });
  });

  it("refuses no sets, or more last sets than sets", () => {
    expect(() => slotSetColumns([], 0)).toThrow();
    expect(() => slotSetColumns([[8, 12]], 2)).toThrow();
  });
});

describe("labels", () => {
  it("shows one range when every set shares it", () => {
    expect(repRangesLabel([[8, 12], [8, 12]])).toBe("8–12");
    expect(setsSummary([[8, 12], [8, 12], [8, 12]])).toBe("3 sets · 8–12 reps");
  });

  it("lists each set's range when they differ, and a fixed count as one number", () => {
    expect(setsSummary([[5, 5], [8, 10]])).toBe("2 sets · 5, 8–10 reps");
    expect(setsSummary([[10, 12]])).toBe("1 set · 10–12 reps");
  });
});

describe("repRangeForSet", () => {
  const ex = { repRange: [6, 12], setRepRanges: [[6, 8], [10, 12]] } as unknown as Exercise;
  it("is the set's own range, and the last set's past the planned sets", () => {
    expect(repRangeForSet(ex, 0)).toEqual([6, 8]);
    expect(repRangeForSet(ex, 1)).toEqual([10, 12]);
    expect(repRangeForSet(ex, 4)).toEqual([10, 12]);
  });
});
