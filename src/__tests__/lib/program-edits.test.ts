import { describe, it, expect } from "vitest";
import {
  addSlot, applySlotChanges, moveSlot, removeDay, removeSlot, removeWeek, setDayType, slotPlace,
} from "@/components/builder/program-edits";
import type { BuilderDay, BuilderExercise, BuilderProgram } from "@/lib/types";

const slot = (pdeId: string, position: number, over: Partial<BuilderExercise> = {}): BuilderExercise => ({
  pdeId, exerciseId: pdeId, name: pdeId, position, setRepRanges: [[8, 12]], lastSetCount: 1,
  earlySetRpeMin: 7, earlySetRpeMax: 8, lastSetRpeMin: null, lastSetRpeMax: null, lastSetTarget: "failure",
  warmupProtocol: "2-set", alternates: [null, null], ...over,
});
const day = (pdId: string, week: number, exercises: BuilderExercise[]): BuilderDay => ({ pdId, week, dayIndex: 0, dayType: "push", exercises });
const program = (days: BuilderDay[], totalWeeks = 2): BuilderProgram => ({
  id: "p", name: "Plan", description: null, category: null, isPublic: false, createdBy: "u", totalWeeks, days, userCount: 0,
});
const ids = (p: BuilderProgram, pdId = "d1") => p.days.find((d) => d.pdId === pdId)!.exercises.map((e) => `${e.pdeId}@${e.position}`);

const catalog = [
  { id: "db-bench", name: "DB Bench Press", muscleGroup: "Chest", warmupProtocol: "2-set" },
  { id: "dips", name: "Dips", muscleGroup: "Chest", warmupProtocol: "2-set" },
];

describe("program edits", () => {
  const base = program([day("d1", 1, [slot("a", 0), slot("b", 1), slot("c", 2)]), day("d2", 2, [slot("x", 0)])]);

  it("moves a slot down, up, and clamps past either end, renumbering positions", () => {
    expect(ids(moveSlot(base, "a", 1))).toEqual(["b@0", "a@1", "c@2"]);
    expect(ids(moveSlot(base, "c", 0))).toEqual(["c@0", "a@1", "b@2"]);
    expect(ids(moveSlot(base, "b", 9))).toEqual(["a@0", "c@1", "b@2"]);
  });

  it("is the same move however often it's repeated (moving to an index, not by one)", () => {
    expect(ids(moveSlot(moveSlot(base, "a", 1), "a", 1))).toEqual(ids(moveSlot(base, "a", 1)));
  });

  it("applies saved changes, naming the new exercise and alternates from the catalogue", () => {
    const next = applySlotChanges(base, "a", {
      exerciseId: "dips", setRepRanges: [[6, 8], [8, 10]], lastSetCount: 1, lastSetTarget: "rpe",
      earlySetRpe: [7, 8], lastSetRpe: [8.5, 9.5], alternateIds: ["db-bench", null],
    }, catalog);
    expect(slotPlace(next, "a")!.exercise).toMatchObject({
      exerciseId: "dips", name: "Dips", setRepRanges: [[6, 8], [8, 10]], lastSetRpeMin: 8.5, lastSetRpeMax: 9.5,
      alternates: [{ id: "db-bench", name: "DB Bench Press" }, null],
    });
  });

  it("keeps an alternate's name when it isn't in the catalogue (someone else's exercise)", () => {
    const withAlt = program([day("d1", 1, [slot("a", 0, { alternates: [{ id: "theirs", name: "Their Row" }, null] })])]);
    const next = applySlotChanges(withAlt, "a", {
      exerciseId: "a", setRepRanges: [[8, 12]], lastSetCount: 1, lastSetTarget: "failure",
      earlySetRpe: [7, 8], lastSetRpe: null, alternateIds: ["theirs", null],
    }, catalog);
    expect(slotPlace(next, "a")!.exercise.alternates[0]).toEqual({ id: "theirs", name: "Their Row" });
  });

  it("adds and removes slots, and finds where one sits", () => {
    expect(ids(addSlot(base, "d1", slot("n", 3)))).toEqual(["a@0", "b@1", "c@2", "n@3"]);
    expect(ids(removeSlot(base, "b"))).toEqual(["a@0", "c@2"]);
    expect(slotPlace(base, "b")).toMatchObject({ index: 1, count: 3 });
    expect(slotPlace(base, "missing")).toBeNull();
  });

  it("changes a day's type and removes a day", () => {
    expect(setDayType(base, "d1", "legs").days[0].dayType).toBe("legs");
    expect(removeDay(base, "d1").days.map((d) => d.pdId)).toEqual(["d2"]);
  });

  it("deleting the last week shortens the program; an earlier week keeps the count", () => {
    expect(removeWeek(base, 2)).toMatchObject({ totalWeeks: 1 });
    expect(removeWeek(base, 1)).toMatchObject({ totalWeeks: 2 });
  });
});
