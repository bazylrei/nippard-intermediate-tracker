import { describe, it, expect } from "vitest";
import { checkSlot, type SlotDraft } from "@/components/builder/slot-form";

const draft = (over: Partial<SlotDraft> = {}): SlotDraft => ({
  exerciseId: "bench", rows: [{ min: "6", max: "8" }, { min: "8", max: "10" }], lastSetCount: 1, lastSetTarget: "failure",
  earlySetRpe: [7, 8], lastSetRpe: [8, 9], alternateIds: ["db-bench", null], ...over,
});

describe("checkSlot", () => {
  it("turns a valid draft into the changes to save", () => {
    expect(checkSlot(draft())).toEqual({
      ok: true,
      changes: {
        exerciseId: "bench", setRepRanges: [[6, 8], [8, 10]], lastSetCount: 1, lastSetTarget: "failure",
        earlySetRpe: [7, 8], lastSetRpe: null, alternateIds: ["db-bench", null],
      },
    });
  });

  it("saves the last set's RPE only for the RPE technique", () => {
    const checked = checkSlot(draft({ lastSetTarget: "rpe" }));
    expect(checked.ok && checked.changes.lastSetRpe).toEqual([8, 9]);
  });

  it.each([
    ["a bad set", { rows: [{ min: "10", max: "8" }] }, /Set 1/],
    ["a working RPE upside down", { earlySetRpe: [9, 7] as [number, number] }, /RPE/],
    ["a last-set RPE upside down, for the RPE technique", { lastSetTarget: "rpe", lastSetRpe: [9, 8] as [number, number] }, /RPE/],
    ["the same alternate twice", { alternateIds: ["dips", "dips"] as [string, string] }, /different exercise/],
    ["the main exercise as its own alternate", { alternateIds: ["bench", null] as [string, null] }, /different exercise/],
  ])("refuses %s", (_, over, message) => {
    const checked = checkSlot(draft(over));
    expect(checked.ok).toBe(false);
    if (!checked.ok) expect(checked.error).toMatch(message);
  });

  it("ignores an upside-down last-set RPE when the technique doesn't use it", () => {
    expect(checkSlot(draft({ lastSetRpe: [9, 8] })).ok).toBe(true);
  });
});
