import type { BuilderDay } from "@/lib/types";
import { dayLabel } from "@/lib/day-types";

/** "DAY 1 — Push — Hypertrophy" in a day's header. */
export default function DayTitle({ day }: { day: BuilderDay }) {
  return (
    <span className="flex-1 min-w-0 truncate text-sm font-semibold text-muted">
      DAY {day.dayIndex + 1}
      {day.dayType && <span className="ml-1.5 font-normal text-subtle">— {dayLabel(day.dayType)}</span>}
    </span>
  );
}
