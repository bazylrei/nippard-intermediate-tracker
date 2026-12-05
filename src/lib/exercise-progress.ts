import { localYmd } from "./dates";
import { MUSCLE_GROUPS } from "./exercise-form";
import { kgToDisplay, type WeightUnit } from "./units";

/** A completed workout and its working sets (warm-ups left out), as loaded. */
export interface SessionSets {
  sessionId: string;
  completedAt: string;
  dayType: string;
  sets: { exerciseId: string; weightKg: number; reps: number }[];
}

/** One exercise in one workout: its best working set and how many working sets were done. */
export interface ExerciseWorkout {
  sessionId: string;
  /** The day it was completed, in the device's time zone (YYYY-MM-DD). */
  date: string;
  dayType: string;
  setCount: number;
  topWeightKg: number;
  topReps: number;
}

/** Every workout an exercise was done in, oldest first. */
export interface ExerciseProgress {
  exerciseId: string;
  workouts: ExerciseWorkout[];
}

/** Heavier wins; at the same weight, more reps. */
const isBetter = (a: { weightKg: number; reps: number }, b: { weightKg: number; reps: number }) =>
  a.weightKg > b.weightKg || (a.weightKg === b.weightKg && a.reps > b.reps);

/**
 * Each exercise's workouts, built from completed sessions. Most-trained first
 * (most workouts), then the one trained most recently.
 */
export function progressByExercise(sessions: SessionSets[]): ExerciseProgress[] {
  const byExercise = new Map<string, ExerciseWorkout[]>();
  const ordered = [...sessions].sort((a, b) => a.completedAt.localeCompare(b.completedAt));
  for (const session of ordered) {
    const best = new Map<string, { weightKg: number; reps: number; count: number }>();
    for (const set of session.sets) {
      const current = best.get(set.exerciseId);
      if (!current) best.set(set.exerciseId, { ...set, count: 1 });
      else {
        current.count += 1;
        if (isBetter(set, current)) Object.assign(current, { weightKg: set.weightKg, reps: set.reps });
      }
    }
    for (const [exerciseId, top] of best) {
      const workouts = byExercise.get(exerciseId) ?? [];
      workouts.push({
        sessionId: session.sessionId,
        date: localYmd(new Date(session.completedAt)),
        dayType: session.dayType,
        setCount: top.count,
        topWeightKg: top.weightKg,
        topReps: top.reps,
      });
      byExercise.set(exerciseId, workouts);
    }
  }
  const lastDate = (p: ExerciseProgress) => p.workouts.at(-1)?.date ?? "";
  return Array.from(byExercise, ([exerciseId, workouts]) => ({ exerciseId, workouts }))
    .sort((a, b) => b.workouts.length - a.workouts.length || lastDate(b).localeCompare(lastDate(a)));
}

/** The best top set across these workouts: heaviest, then most reps. Null for none. */
export function bestWorkout(workouts: ExerciseWorkout[]): ExerciseWorkout | null {
  const key = (w: ExerciseWorkout) => ({ weightKg: w.topWeightKg, reps: w.topReps });
  return workouts.reduce<ExerciseWorkout | null>((best, w) => (!best || isBetter(key(w), key(best)) ? w : best), null);
}

/** The muscle groups trained, in the app's usual order; any unknown ones after, alphabetically. */
export function muscleGroupsTrained(progress: ExerciseProgress[], muscleGroupOf: (id: string) => string): string[] {
  const trained = new Set(progress.map((p) => muscleGroupOf(p.exerciseId)));
  const known = MUSCLE_GROUPS.map((g) => g.value).filter((g) => trained.has(g));
  const unknown = [...trained].filter((g) => !known.includes(g as (typeof known)[number])).sort();
  return [...known, ...unknown];
}

/** What to chart: the top set's weight, or its reps for an exercise never loaded (bodyweight only). */
export function chartMetric(workouts: ExerciseWorkout[]): "weight" | "reps" {
  return workouts.some((w) => w.topWeightKg > 0) ? "weight" : "reps";
}

/** "100 kg × 8", or "12 reps" with no added weight. */
export function formatTopSet(workout: Pick<ExerciseWorkout, "topWeightKg" | "topReps">, unit: WeightUnit): string {
  if (workout.topWeightKg <= 0) return `${workout.topReps} reps`;
  return `${kgToDisplay(workout.topWeightKg, unit)} ${unit} × ${workout.topReps}`;
}

/** Each workout's value for the chart, oldest first, in the user's unit. */
export function chartValues(workouts: ExerciseWorkout[], unit: WeightUnit): number[] {
  return chartMetric(workouts) === "weight"
    ? workouts.map((w) => kgToDisplay(w.topWeightKg, unit))
    : workouts.map((w) => w.topReps);
}
