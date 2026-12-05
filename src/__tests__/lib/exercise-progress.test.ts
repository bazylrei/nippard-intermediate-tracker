import { describe, it, expect } from "vitest";
import {
  bestWorkout, chartMetric, chartValues, formatTopSet, muscleGroupsTrained, progressByExercise, type SessionSets,
} from "@/lib/exercise-progress";

const session = (sessionId: string, completedAt: string, sets: [string, number, number][], dayType = "upper-a"): SessionSets => ({
  sessionId, completedAt, dayType, sets: sets.map(([exerciseId, weightKg, reps]) => ({ exerciseId, weightKg, reps })),
});

describe("progressByExercise", () => {
  it("gives each workout's top set (heaviest, then most reps) and how many working sets", () => {
    const [bench] = progressByExercise([
      session("s1", "2026-11-01T10:00:00Z", [["bench", 100, 8], ["bench", 105, 5], ["bench", 105, 6]]),
    ]);
    expect(bench.workouts).toEqual([
      { sessionId: "s1", date: "2026-11-01", dayType: "upper-a", setCount: 3, topWeightKg: 105, topReps: 6 },
    ]);
  });

  it("lists an exercise's workouts oldest first, whatever order they arrive in", () => {
    const [bench] = progressByExercise([
      session("late", "2026-11-08T10:00:00Z", [["bench", 102, 8]]),
      session("early", "2026-11-01T10:00:00Z", [["bench", 100, 8]]),
    ]);
    expect(bench.workouts.map((w) => w.sessionId)).toEqual(["early", "late"]);
  });

  it("puts the most-trained exercises first, then the one trained most recently", () => {
    const progress = progressByExercise([
      session("s1", "2026-11-01T10:00:00Z", [["bench", 100, 8], ["curl", 15, 10]]),
      session("s2", "2026-11-03T10:00:00Z", [["bench", 100, 8], ["row", 60, 10]]),
      session("s3", "2026-11-05T10:00:00Z", [["squat", 120, 5]]),
    ]);
    expect(progress.map((p) => p.exerciseId)).toEqual(["bench", "squat", "row", "curl"]);
  });

  it("leaves out workouts with no working sets", () => {
    expect(progressByExercise([session("s1", "2026-11-01T10:00:00Z", [])])).toEqual([]);
  });
});

describe("muscleGroupsTrained", () => {
  const groupOf = (id: string) => ({ bench: "chest", curl: "biceps", row: "back", odd: "forearms", mystery: "" })[id] ?? "";

  it("lists only the groups trained, in the app's usual order, unknown ones last", () => {
    const progress = ["curl", "odd", "bench", "row", "bench"].map((exerciseId) => ({ exerciseId, workouts: [] }));
    expect(muscleGroupsTrained(progress, groupOf)).toEqual(["chest", "back", "biceps", "forearms"]);
  });

  it("keeps exercises with no known group findable, under an empty group", () => {
    expect(muscleGroupsTrained([{ exerciseId: "mystery", workouts: [] }], groupOf)).toEqual([""]);
  });
});

const workout = (topWeightKg: number, topReps: number) =>
  ({ sessionId: "s", date: "2026-11-01", dayType: "", setCount: 1, topWeightKg, topReps });

describe("charting and showing a top set", () => {
  it("charts weight in the user's unit, or reps for an exercise never loaded", () => {
    expect(chartMetric([workout(0, 10), workout(20, 8)])).toBe("weight");
    expect(chartValues([workout(100, 8)], "lbs")).toEqual([220.5]);
    expect(chartMetric([workout(0, 10), workout(0, 12)])).toBe("reps");
    expect(chartValues([workout(0, 10), workout(0, 12)], "kg")).toEqual([10, 12]);
  });

  it("shows weight × reps in the user's unit, or just reps with no added weight", () => {
    expect(formatTopSet(workout(100, 8), "kg")).toBe("100 kg × 8");
    expect(formatTopSet(workout(100, 8), "lbs")).toBe("220.5 lbs × 8");
    expect(formatTopSet(workout(0, 12), "kg")).toBe("12 reps");
  });

  it("finds the best top set: heaviest, then most reps", () => {
    expect(bestWorkout([workout(100, 8), workout(105, 3), workout(105, 5), workout(90, 12)])).toMatchObject({ topWeightKg: 105, topReps: 5 });
    expect(bestWorkout([])).toBeNull();
  });
});
