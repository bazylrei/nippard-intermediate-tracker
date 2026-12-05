import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatCalendarDate } from "@/lib/dates";
import { chartMetric, chartValues, formatTopSet, type ExerciseProgress } from "@/lib/exercise-progress";
import { exerciseProgressHref } from "@/lib/progress-routes";
import type { WeightUnit } from "@/lib/units";
import Sparkline from "./Sparkline";

interface Props {
  progress: ExerciseProgress;
  name: string;
  unit: WeightUnit;
}

/** One exercise on the Progress list: how often, its latest top set and its trend. Opens its workouts. */
export default function ExerciseProgressCard({ progress, name, unit }: Props) {
  const { workouts } = progress;
  const latest = workouts.at(-1)!;
  const count = workouts.length;
  return (
    <Link
      href={exerciseProgressHref(progress.exerciseId)}
      className="block bg-surface border border-border rounded-2xl p-4 space-y-2 hover:border-primary transition-colors"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-base text-fg leading-tight truncate">{name}</p>
          <p className="text-xs text-muted mt-0.5">
            {count} {count === 1 ? "workout" : "workouts"} · last {formatCalendarDate(latest.date)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-display font-bold text-sm text-fg">{formatTopSet(latest, unit)}</p>
          <p className="text-[11px] text-subtle">latest top set</p>
        </div>
        <ChevronRight size={16} className="text-subtle shrink-0 self-center" />
      </div>
      <Sparkline
        values={chartValues(workouts, unit)}
        label={`${name}: top set ${chartMetric(workouts) === "weight" ? "weight" : "reps"} over ${count} ${count === 1 ? "workout" : "workouts"}`}
      />
    </Link>
  );
}
