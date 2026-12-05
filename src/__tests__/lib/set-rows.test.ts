import { describe, it, expect } from "vitest";
import { addSetRow, clampLastSets, parseSetRows, removeSetRow, toDrafts, updateSetRow } from "@/components/builder/set-rows";

describe("set rows", () => {
  it("adds a set copying the last one's range, or 8–12 when there are none", () => {
    expect(addSetRow(toDrafts([[6, 8], [10, 12]]))).toEqual(toDrafts([[6, 8], [10, 12], [10, 12]]));
    expect(addSetRow([])).toEqual([{ min: "8", max: "12" }]);
  });

  it("removes a set, but never the last one", () => {
    expect(removeSetRow(toDrafts([[6, 8], [10, 12]]), 0)).toEqual(toDrafts([[10, 12]]));
    expect(removeSetRow(toDrafts([[6, 8]]), 0)).toEqual(toDrafts([[6, 8]]));
  });

  it("changes one field of one set", () => {
    expect(updateSetRow(toDrafts([[6, 8], [10, 12]]), 1, "max", "15")).toEqual([{ min: "6", max: "8" }, { min: "10", max: "15" }]);
  });

  it("keeps the last-set count between 1 and the number of sets", () => {
    expect(clampLastSets(3, 2)).toBe(2);
    expect(clampLastSets(0, 2)).toBe(1);
    expect(clampLastSets(2, 4)).toBe(2);
  });

  it("parses valid rows", () => {
    expect(parseSetRows(toDrafts([[6, 8], [10, 10]]))).toEqual({ ok: true, ranges: [[6, 8], [10, 10]] });
  });

  it.each([
    [[{ min: "", max: "8" }], /Set 1: enter whole numbers/],
    [[{ min: "6", max: "8" }, { min: "0", max: "8" }], /Set 2: enter whole numbers/],
    [[{ min: "6.5", max: "8" }], /whole numbers/],
    [[{ min: "10", max: "8" }], /Set 1: the most reps can't be fewer/],
    [[], /at least one set/],
  ])("says what's wrong with %j", (rows, message) => {
    const parsed = parseSetRows(rows);
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toMatch(message);
  });
});
