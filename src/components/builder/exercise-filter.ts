import type { ExerciseInfo } from "./constants";

/** The muscle groups present in the catalogue, in the order they first appear. */
export function muscleGroupsOf(exercises: ExerciseInfo[]): string[] {
  return [...new Set(exercises.map((e) => e.muscleGroup))];
}

/** Exercises whose name contains `query` (case ignored) and, when `group` is given, in that muscle group. */
export function filterExercises(exercises: ExerciseInfo[], query: string, group: string | null): ExerciseInfo[] {
  const needle = query.trim().toLowerCase();
  return exercises.filter(
    (e) => (group === null || e.muscleGroup === group) && (!needle || e.name.toLowerCase().includes(needle)),
  );
}

/** Exercises grouped by muscle group, groups in the order they first appear. */
export function groupByMuscle(exercises: ExerciseInfo[]): [string, ExerciseInfo[]][] {
  const groups = new Map<string, ExerciseInfo[]>();
  for (const e of exercises) {
    const list = groups.get(e.muscleGroup);
    if (list) list.push(e);
    else groups.set(e.muscleGroup, [e]);
  }
  return [...groups];
}
