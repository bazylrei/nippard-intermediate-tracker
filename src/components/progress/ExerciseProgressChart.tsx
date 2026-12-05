import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { formatCalendarDate } from "@/lib/dates";
import { chartMetric, chartValues, type ExerciseWorkout } from "@/lib/exercise-progress";
import type { WeightUnit } from "@/lib/units";
import { CHART_TOOLTIP_STYLE } from "./chart-style";

interface Props {
  /** Oldest first. */
  workouts: ExerciseWorkout[];
  unit: WeightUnit;
  /** The card's width in pixels; nothing is drawn until it's known. */
  width: number;
}

/** The top set of each workout over time: its weight, or its reps for a bodyweight-only exercise. */
export default function ExerciseProgressChart({ workouts, unit, width }: Props) {
  if (width <= 0) return null;
  const byWeight = chartMetric(workouts) === "weight";
  const values = chartValues(workouts, unit);
  const points = workouts.map((w, i) => ({ date: w.date, value: values[i] }));
  return (
    <div className="bg-surface border border-border rounded-2xl p-3">
      <p className="text-xs text-muted font-display uppercase tracking-wider px-1 pb-2">
        Top set {byWeight ? `weight (${unit})` : "reps"}
      </p>
      <LineChart width={width - 24} height={200} data={points} margin={{ top: 8, right: 12, bottom: 4, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="date" tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={formatCalendarDate} />
        <YAxis tick={{ fill: "var(--muted)", fontSize: 11 }} domain={["auto", "auto"]} />
        <Tooltip
          contentStyle={CHART_TOOLTIP_STYLE}
          labelFormatter={(l) => formatCalendarDate(String(l))}
          formatter={(v) => [byWeight ? `${Number(v)} ${unit}` : `${Number(v)} reps`, "Top set"]}
        />
        <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2} dot={{ fill: "var(--primary)", r: 4 }} isAnimationActive={false} />
      </LineChart>
    </div>
  );
}
