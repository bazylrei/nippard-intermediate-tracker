import { formatTopSet, type ExerciseWorkout } from "@/lib/exercise-progress";
import type { WeightUnit } from "@/lib/units";

/** How often an exercise was done and its best top set, side by side. */
export default function ExerciseStats({ count, best, unit }: { count: number; best: ExerciseWorkout; unit: WeightUnit }) {
  const stats = [
    { label: count === 1 ? "Workout" : "Workouts", value: String(count) },
    { label: "Best top set", value: formatTopSet(best, unit) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-2.5">
      {stats.map(({ label, value }) => (
        <div key={label} className="bg-surface border border-border rounded-2xl px-4 py-3">
          <dt className="text-xs text-muted font-display uppercase tracking-wider">{label}</dt>
          <dd className="font-display font-bold text-xl text-fg mt-0.5">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
