import { describe, it, expect } from "vitest";
import { filterExercises, groupByMuscle, muscleGroupsOf } from "@/components/builder/exercise-filter";
import type { ExerciseInfo } from "@/components/builder/constants";

const ex = (id: string, name: string, muscleGroup: string): ExerciseInfo => ({ id, name, muscleGroup, warmupProtocol: "none" });
const all = [ex("bench", "Bench Press", "Chest"), ex("row", "Cable Row", "Back"), ex("fly", "Cable Fly", "Chest")];

describe("exercise-filter", () => {
  it("lists each muscle group once, in catalogue order", () => {
    expect(muscleGroupsOf(all)).toEqual(["Chest", "Back"]);
  });

  it("matches the search anywhere in the name, case ignored, and ignores surrounding spaces", () => {
    expect(filterExercises(all, "  CABLE ", null).map((e) => e.id)).toEqual(["row", "fly"]);
  });

  it("narrows to one muscle group, together with the search", () => {
    expect(filterExercises(all, "", "Chest").map((e) => e.id)).toEqual(["bench", "fly"]);
    expect(filterExercises(all, "cable", "Chest").map((e) => e.id)).toEqual(["fly"]);
  });

  it("groups by muscle group, keeping order", () => {
    expect(groupByMuscle(all).map(([g, list]) => [g, list.map((e) => e.id)])).toEqual([
      ["Chest", ["bench", "fly"]],
      ["Back", ["row"]],
    ]);
  });
});
