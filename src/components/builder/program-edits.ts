import type { BuilderDay, BuilderExercise, BuilderProgram, ExerciseRef } from "@/lib/types";
import type { ExerciseInfo, SlotChanges } from "./constants";

/** How the editor's copy of a program changes once a save succeeds. Pure: each returns a new program. */

function mapDays(program: BuilderProgram, change: (day: BuilderDay) => BuilderDay): BuilderProgram {
  return { ...program, days: program.days.map(change) };
}

function refOf(id: string | null, catalog: ExerciseInfo[], known: (ExerciseRef | null)[]): ExerciseRef | null {
  if (!id) return null;
  const name = catalog.find((e) => e.id === id)?.name ?? known.find((k) => k?.id === id)?.name ?? id;
  return { id, name };
}

export function applySlotChanges(program: BuilderProgram, pdeId: string, changes: SlotChanges, catalog: ExerciseInfo[]): BuilderProgram {
  return mapDays(program, (day) => ({
    ...day,
    exercises: day.exercises.map((ex): BuilderExercise => {
      if (ex.pdeId !== pdeId) return ex;
      const known = [...ex.alternates, { id: ex.exerciseId, name: ex.name }];
      return {
        ...ex,
        exerciseId: changes.exerciseId,
        name: refOf(changes.exerciseId, catalog, known)?.name ?? ex.name,
        setRepRanges: changes.setRepRanges,
        lastSetCount: changes.lastSetCount,
        lastSetTarget: changes.lastSetTarget,
        earlySetRpeMin: changes.earlySetRpe[0],
        earlySetRpeMax: changes.earlySetRpe[1],
        lastSetRpeMin: changes.lastSetRpe?.[0] ?? null,
        lastSetRpeMax: changes.lastSetRpe?.[1] ?? null,
        alternates: [refOf(changes.alternateIds[0], catalog, known), refOf(changes.alternateIds[1], catalog, known)],
      };
    }),
  }));
}

export function addSlot(program: BuilderProgram, pdId: string, slot: BuilderExercise): BuilderProgram {
  return mapDays(program, (day) => (day.pdId === pdId ? { ...day, exercises: [...day.exercises, slot] } : day));
}

export function removeSlot(program: BuilderProgram, pdeId: string): BuilderProgram {
  return mapDays(program, (day) => ({ ...day, exercises: day.exercises.filter((ex) => ex.pdeId !== pdeId) }));
}

/** Puts a slot at `toIndex` in its day and renumbers positions, as the database does. */
export function moveSlot(program: BuilderProgram, pdeId: string, toIndex: number): BuilderProgram {
  return mapDays(program, (day) => {
    const from = day.exercises.findIndex((ex) => ex.pdeId === pdeId);
    if (from === -1) return day;
    const to = Math.max(0, Math.min(toIndex, day.exercises.length - 1));
    const exercises = [...day.exercises];
    const [moved] = exercises.splice(from, 1);
    exercises.splice(to, 0, moved);
    return { ...day, exercises: exercises.map((ex, position) => ({ ...ex, position })) };
  });
}

export function setDayType(program: BuilderProgram, pdId: string, dayType: string): BuilderProgram {
  return mapDays(program, (day) => (day.pdId === pdId ? { ...day, dayType } : day));
}

export function removeDay(program: BuilderProgram, pdId: string): BuilderProgram {
  return { ...program, days: program.days.filter((d) => d.pdId !== pdId) };
}

/** Removes a week's days; deleting the last week shortens the program to the last week that still has days. */
export function removeWeek(program: BuilderProgram, week: number): BuilderProgram {
  const remaining = program.days.filter((d) => d.week !== week);
  const maxRemaining = remaining.length > 0 ? Math.max(...remaining.map((d) => d.week)) : 0;
  const totalWeeks = week === program.totalWeeks ? Math.max(week - 1, maxRemaining) : program.totalWeeks;
  return { ...program, days: remaining, totalWeeks };
}

/** Where a slot sits in its day, for the exercise sheet. */
export function slotPlace(program: BuilderProgram, pdeId: string): { exercise: BuilderExercise; index: number; count: number } | null {
  for (const day of program.days) {
    const index = day.exercises.findIndex((ex) => ex.pdeId === pdeId);
    if (index !== -1) return { exercise: day.exercises[index], index, count: day.exercises.length };
  }
  return null;
}
