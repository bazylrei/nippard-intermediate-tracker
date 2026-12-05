import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatCalendarDate } from "@/lib/dates";
import { dayLabel } from "@/lib/day-types";
import { formatTopSet, type ExerciseWorkout } from "@/lib/exercise-progress";
import { workoutDetailHref } from "@/lib/workout-history";
import type { WeightUnit } from "@/lib/units";

/** One workout an exercise was done in: when, its top set and sets. Opens the whole workout. */
export default function ExerciseWorkoutRow({ workout, unit }: { workout: ExerciseWorkout; unit: WeightUnit }) {
  return (
    <Link
      href={workoutDetailHref(workout.sessionId)}
      className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center gap-3 hover:border-primary transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="font-display font-semibold text-sm text-fg">{formatTopSet(workout, unit)}</p>
        <p className="text-xs text-muted mt-0.5">
          {formatCalendarDate(workout.date)} · {workout.setCount} {workout.setCount === 1 ? "set" : "sets"}
        </p>
      </div>
      {workout.dayType && (
        <span className="text-xs font-display font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full shrink-0">
          {dayLabel(workout.dayType)}
        </span>
      )}
      <ChevronRight size={16} className="text-subtle shrink-0" />
    </Link>
  );
}
